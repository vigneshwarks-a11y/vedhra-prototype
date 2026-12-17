import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Avatar, Badge } from '@/components/primitives';
import { Alert, KaiBusy, KaiNote } from '@/components/composites';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { BackLink, Dialog, EmptyState, TextArea, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { interviewCriteria, rubricQuestions, SCORESHEET_MAX, type CriterionId, type Recommendation } from '@/data/interview.sample';
import { applicantById, formatDate, interviewActions, parseScore, sheetTotals, useInterviewStore, type Sheet } from './store';
import s from './interview.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type DictState = 'idle' | 'listening' | 'transcribing';
type DraftState = 'idle' | 'working' | 'done' | 'discarded';
const DICTATION_SECONDS = 6;

const clock = () => new Date().toTimeString().slice(0, 5);

/**
 * F08.1 Scoresheet 79:4617: manual scoring with panel notes (`/interview/:applicantId?source=manual`).
 * Shown by default for applicants with notes and no transcript, absent applicants and older submitted sheets.
 */
export function ManualSheet() {
  const { applicantId } = useParams();
  const applicant = applicantById(applicantId);
  const store = useInterviewStore();
  const navigate = useNavigate();
  const location = useLocation();

  const launcher = useMemo(
    () => ({
      context: 'About this scoresheet',
      suggestions: ['Summarise my notes into a scoresheet', `Suggest questions for ${applicant?.name ?? 'this applicant'}`] as [string, string],
    }),
    [applicant?.name],
  );
  useKaiLauncher(launcher);

  const stored = applicant ? store.sheets[applicant.id] : undefined;
  const [sheet, setSheet] = useState<Sheet>(() => stored ?? { scores: {}, recommendation: null, notes: '' });
  const [touched, setTouched] = useState<Partial<Record<CriterionId, boolean>>>({});
  const [toast, setToast] = useState<{ message: string; tone?: 'success'; undo?: () => void } | null>(null);
  /** Submit pressed with items missing: Alert under the title + missing items outlined (DESIGN §10 validation pattern). */
  const [blocked, setBlocked] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [dict, setDict] = useState<DictState>('idle');
  const [elapsed, setElapsed] = useState(0);
  const [transcriptAdded, setTranscriptAdded] = useState(false);
  const [draft, setDraft] = useState<DraftState>(() => (applicant && store.drafted.includes(applicant.id) ? 'done' : 'idle'));
  const [draftAt, setDraftAt] = useState<string | null>(null);
  const [addedQuestions, setAddedQuestions] = useState<string[]>([]);
  const closeToast = useCallback(() => setToast(null), []);
  const autoStarted = useRef(false);

  // Keep local copy in sync if the store changes underneath (e.g. reopen / undo absent).
  useEffect(() => {
    if (stored) setSheet((cur) => ({ ...cur, submittedAt: stored.submittedAt }));
  }, [stored?.submittedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const status = applicant ? store.status[applicant.id] ?? applicant.status : 'scheduled';
  const submitted = !!sheet.submittedAt;
  const absent = status === 'absent';
  const locked = submitted || absent;
  const totals = sheetTotals(sheet);
  const hasTranscript = !!(applicant && store.transcripts[applicant.id]);

  /* ── Dictation (simulated with timers, driven by state so StrictMode re-runs are safe) ── */
  useEffect(() => {
    if (dict !== 'listening') return;
    const iv = window.setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => window.clearInterval(iv);
  }, [dict]);
  useEffect(() => {
    if (dict === 'listening' && elapsed >= DICTATION_SECONDS) setDict('transcribing');
  }, [dict, elapsed]);
  useEffect(() => {
    if (dict !== 'transcribing' || !applicant) return;
    const id = window.setTimeout(() => {
      setDict('idle');
      setSheet((cur) => ({ ...cur, notes: cur.notes.trim() ? `${cur.notes.trim()}\n\n${applicant.transcript}` : applicant.transcript }));
      setTranscriptAdded(true);
    }, 1000);
    return () => window.clearTimeout(id);
  }, [dict, applicant]);
  /** Draft scores from notes runs as a KAI chat; scores show on the sheet only after you say so */
  const [draftBefore, setDraftBefore] = useState<DraftState>('idle');
  const applyDraft = () => {
    if (!applicant) return;
    interviewActions.markDrafted([applicant.id]);
    setDraftAt(clock());
    setDraft('done');
  };

  const finishDictation = () => setDict('transcribing');
  const startDictation = useCallback(() => {
    setElapsed(0);
    setDict('listening');
  }, []);

  // "Record notes" on /interview opens this page and starts dictation.
  useEffect(() => {
    const st = location.state as { dictate?: boolean } | null;
    if (st?.dictate && !autoStarted.current && applicant && !locked) {
      autoStarted.current = true;
      navigate({ pathname: location.pathname, search: location.search }, { replace: true, state: null });
      startDictation();
    }
  }, [location.state, location.pathname, applicant, locked, navigate, startDictation]);

  if (!applicant) {
    return (
      <>
        <BackLink to="/interview">Back to Interviews</BackLink>
        <h1 className="visually-hidden">Interview scoresheet</h1>
        <section className={s.card}>
          <EmptyState icon="search" title="Applicant not found" body="This scoresheet does not exist or was removed." action={<Button size="sm" to="/interview">Back to Interviews</Button>} />
        </section>
      </>
    );
  }

  const questions = rubricQuestions[applicant.program] ?? [];
  const showSuggestions = draft === 'done' && !locked;

  /* ── Sheet edits ── */
  const setScore = (id: CriterionId, v: string) => setSheet((cur) => ({ ...cur, scores: { ...cur.scores, [id]: v } }));
  const setRec = (r: Recommendation) => setSheet((cur) => ({ ...cur, recommendation: cur.recommendation === r ? null : r }));

  const acceptAll = () => {
    const prev = sheet.scores;
    setSheet((cur) => ({
      ...cur,
      scores: { ...cur.scores, ...Object.fromEntries(interviewCriteria.map((c) => [c.id, String(applicant.draft[c.id].score)])) },
    }));
    setToast({ message: 'Accepted KAI’s 4 suggested scores. Review them before you submit.', undo: () => { setSheet((cur) => ({ ...cur, scores: prev })); setToast(null); } });
  };

  const startDraft = () => {
    setDraftBefore(draft === 'working' ? 'idle' : draft);
    setDraft('working');
  };

  /* ── Submit rules ── */
  const missingCriteria = interviewCriteria.filter((c) => parseScore(sheet.scores[c.id], c.max) === null).length;
  const missingRec = !sheet.recommendation;
  const absentReason = absent ? 'Marked absent. Undo absent to score this interview.' : '';
  let missingText = '';
  if (missingCriteria && missingRec)
    missingText = `Score ${missingCriteria} more criteri${missingCriteria === 1 ? 'on' : 'a'} and choose a recommendation before submitting.`;
  else if (missingCriteria) missingText = `Score ${missingCriteria} more criteri${missingCriteria === 1 ? 'on' : 'a'} before submitting.`;
  else if (missingRec) missingText = 'Choose a recommendation before submitting.';
  const showBlocked = blocked && !!missingText && !absent;

  const save = () => {
    interviewActions.saveSheet(applicant.id, { ...sheet, savedAt: new Date().toISOString() });
    setSheet((cur) => ({ ...cur, savedAt: new Date().toISOString() }));
    // Figma F08.1a (93:10747)
    setToast({ message: `Draft saved with ${totals.done} of ${totals.steps} items. Stays in Pending Evaluations.`, tone: 'success' });
  };
  const submit = () => {
    if (absent) return;
    if (missingText) {
      setBlocked(true);
      return;
    }
    interviewActions.submitSheet(applicant.id, sheet);
    navigate('/interview', {
      state: { tab: 'completed', toast: `Scoresheet for ${applicant.name} submitted (local). Total ${totals.total} / ${SCORESHEET_MAX}.` },
    });
  };
  const reopen = () => {
    interviewActions.reopenSheet(applicant.id);
    setSheet((cur) => ({ ...cur, submittedAt: undefined }));
    setToast({ message: `Scoresheet reopened. ${applicant.name} is back in Pending Evaluations.` });
  };
  const undoAbsent = () => {
    interviewActions.undoAbsent(applicant.id);
    setToast({ message: `${applicant.name} marked present.`, undo: () => { interviewActions.markAbsent(applicant.id); setToast(null); } });
  };

  const addQuestion = (q: string) => {
    if (locked) return;
    setSheet((cur) => ({ ...cur, notes: cur.notes.trim() ? `${cur.notes.trim()}\nQ: ${q}` : `Q: ${q}` }));
    setAddedQuestions((l) => (l.includes(q) ? l : [...l, q]));
  };

  const statusLabel = submitted ? 'Submitted (local)' : absent ? 'Absent' : sheet.savedAt ? 'Draft saved' : 'Not scored';
  const notesEmpty = !sheet.notes.trim();

  return (
    <>
      <BackLink to="/interview">Back to Interviews</BackLink>
      <div className={s.titleBlock}>
        <h1 className="heading-xl text-primary">Interview Scoresheet</h1>
        <p className="body-sm text-secondary">
          {applicant.name} · {applicant.appNo} · {applicant.program}
        </p>
      </div>
      {!absent && applicant.transcriptSample && (applicant.consentOnFile ?? true) && (!submitted || hasTranscript) && (
        <p className="body-sm text-secondary">
          {hasTranscript ? 'A transcript is available for this interview. ' : 'No transcript yet. '}
          <Link to={`/interview/${applicant.id}?source=${hasTranscript ? 'transcript' : 'record'}`} className={cx('label-md', s.link)}>
            {hasTranscript ? 'Review KAI’s scores from the transcript' : 'Record or upload the interview'}
          </Link>
        </p>
      )}

      {showBlocked && <Alert title="Can't submit yet">{missingText}</Alert>}

      <div className={s.columns}>
        {/* ── Evaluation ── */}
        <section className={s.evalCard} aria-labelledby="eval-title">
          <div className={s.evalHead}>
            <h2 id="eval-title" className="heading-md text-primary">
              Evaluation
            </h2>
            <span className="body-xs text-secondary tabular">
              {totals.done} of {totals.steps} completed
            </span>
            <Badge tone="info" className="tabular">
              {totals.total} / {SCORESHEET_MAX}
            </Badge>
          </div>

          {submitted && (
            <div className={s.noticeInfo}>
              <p className="body-sm text-primary">Submitted (local). Scores are read-only.</p>
              <Badge tone="success">Completed</Badge>
            </div>
          )}
          {absent && (
            <div className={s.noticeInfo}>
              <p className="body-sm text-primary">{applicant.name} is marked absent. Undo absent to score this interview.</p>
              <Button size="sm" onClick={undoAbsent}>
                Undo absent
              </Button>
            </div>
          )}

          {showSuggestions && (
            <div className={s.criterion}>
              <div className={s.kaiNote}>
                <span className={s.aiIcon}>
                  <Icon name="sparkles" size={14} />
                </span>
                <div className={s.stack} style={{ flex: 1 }}>
                  <p className="body-sm text-primary">KAI suggested a score for each criterion from your panel notes. Accept or change each one. The recommendation is yours.</p>
                  <p className="body-xs text-tertiary">from your panel notes · {draftAt ?? 'earlier today'}</p>
                </div>
                <div className={s.actions}>
                  <Button size="sm" onClick={acceptAll}>
                    Accept all
                  </Button>
                  <Button size="sm" onClick={() => setDraft('discarded')}>
                    Discard
                  </Button>
                </div>
              </div>
            </div>
          )}

          {interviewCriteria.map((c) => {
            const raw = sheet.scores[c.id] ?? '';
            const invalid = raw.trim() !== '' && parseScore(raw, c.max) === null;
            const sug = applicant.draft[c.id];
            const accepted = raw !== '' && Number(raw) === sug.score;
            const inputId = `score-${c.id}`;
            return (
              <div key={c.id} className={s.criterion}>
                <div className={s.criterionMain}>
                  <div className={s.criterionText}>
                    <label htmlFor={inputId} className="label-md text-primary">
                      {c.label}
                    </label>
                    <span id={`${inputId}-hint`} className="body-xs text-secondary">
                      Score 0 to {c.max}
                    </span>
                  </div>
                  <input
                    id={inputId}
                    className={cx(s.scoreInput, ((invalid && touched[c.id]) || (showBlocked && raw.trim() === '')) && s.scoreInvalid)}
                    inputMode="numeric"
                    value={raw}
                    disabled={locked}
                    aria-describedby={`${inputId}-hint${invalid ? ` ${inputId}-err` : ''}`}
                    aria-invalid={invalid || undefined}
                    onChange={(e) => setScore(c.id, e.target.value.replace(/[^\d]/g, '').slice(0, 2))}
                    onBlur={() => setTouched((t) => ({ ...t, [c.id]: true }))}
                  />
                  <span className={cx('body-sm', s.scoreMax)}>/ {c.max}</span>
                </div>
                {invalid && (
                  <p id={`${inputId}-err`} className={cx('body-xs', s.errorText)}>
                    Enter a whole number from 0 to {c.max}.
                  </p>
                )}
                {showSuggestions && (
                  <div className={cx(s.suggestion, accepted && s.suggestionAccepted)}>
                    <Icon name="sparkles" size={14} className="text-ai" />
                    <p className="body-xs text-primary">
                      <span className="label-sm text-ai">
                        Suggested {sug.score} / {c.max}
                      </span>
                      {sug.why && <span className="text-secondary"> · {sug.why}</span>}
                    </p>
                    {accepted ? (
                      <Badge tone="success">Accepted</Badge>
                    ) : (
                      <Button size="sm" onClick={() => setScore(c.id, String(sug.score))} aria-label={`Accept ${sug.score} for ${c.label}`}>
                        Accept
                      </Button>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          <div className={s.criterion}>
            <div className={s.criterionMain}>
              <div className={s.criterionText}>
                <span className="caption-overline text-tertiary">Recommendation</span>
                <span id="rec-label" className="label-md text-primary">
                  Recommend for admission
                </span>
                <span className="body-xs text-secondary">Yes adds 5, No adds 0. Required.</span>
              </div>
              <div className={cx(s.choice, showBlocked && missingRec && s.choiceMissing)} role="radiogroup" aria-labelledby="rec-label">
                {(['yes', 'no'] as Recommendation[]).map((r) => (
                  <button
                    key={r}
                    type="button"
                    role="radio"
                    aria-checked={sheet.recommendation === r}
                    disabled={locked}
                    className={cx(s.choiceButton, sheet.recommendation === r && s.choiceSelected)}
                    onClick={() => setRec(r)}
                  >
                    {r === 'yes' ? 'Yes' : 'No'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className={s.notes}>
            <label htmlFor="panel-notes" className="label-md text-primary">
              Panel notes (optional)
            </label>
            <TextArea
              id="panel-notes"
              aria-label="Panel notes"
              className={s.notesArea}
              placeholder="Type or dictate notes during the interview"
              value={sheet.notes}
              readOnly={locked}
              rows={4}
              onChange={(e) => {
                setSheet((cur) => ({ ...cur, notes: e.target.value }));
              }}
            />
            {transcriptAdded && dict === 'idle' && (
              <p className="body-xs text-tertiary">
                <Badge tone="ai">Transcript draft</Badge> Dictated text was added to your notes. Edit it before you save.
              </p>
            )}
            {dict === 'listening' && (
              <div className={s.recording} role="status">
                <span className={s.recDot} aria-hidden="true" />
                <span className="label-sm">Listening… 0:{String(elapsed).padStart(2, '0')}</span>
                <span className="body-xs text-secondary">Speak your notes. KAI turns them into text you can edit.</span>
              </div>
            )}
            {dict === 'transcribing' && <KaiBusy>Transcribing your notes…</KaiBusy>}
            <KaiTaskPanel
              open={draft === 'working'}
              onClose={() => setDraft(draftBefore)}
              title={`Draft scores · ${applicant.name}`}
              context="Interviews · uses your panel notes and the interview rubric"
              command="Draft scores from my notes."
              steps={[{ text: 'Read your panel notes' }, { text: `Matched them to the ${interviewCriteria.length} rubric criteria` }, { text: 'Suggested a score and a reason per criterion' }, { text: 'The recommendation stays yours to choose', warn: true }]}
              resultTitle="Suggested scores"
              rows={interviewCriteria.map((c) => ({ label: c.label, value: `${applicant.draft[c.id].score} / ${c.max}${applicant.draft[c.id].why ? ` · ${applicant.draft[c.id].why}` : ''}` }))}
              confirmLabel="Show suggestions on the scoresheet"
              onConfirm={applyDraft}
              footnote="Suggestions only. Accept or change each score; nothing is saved until you submit."
            />
            {!locked && (
              <div className={s.actions}>
                {dict === 'listening' ? (
                  <Button size="sm" variant="ai" icon="mic" onClick={finishDictation}>
                    Stop dictation
                  </Button>
                ) : (
                  <Button size="sm" variant="ai" icon="mic" onClick={startDictation} disabled={dict !== 'idle'}>
                    Dictate notes
                  </Button>
                )}
                {/* Enabled as in Figma F08.1a; with no notes it explains why instead of drafting */}
                <Button
                  size="sm"
                  variant="ai"
                  onClick={() => {
                    if (notesEmpty) {
                      document.getElementById('panel-notes')?.focus();
                      setToast({ message: 'Add or dictate notes first. KAI drafts scores only from your notes.' });
                      return;
                    }
                    startDraft();
                  }}
                  disabled={dict !== 'idle' || draft === 'working'}
                >
                  {draft === 'done' ? 'Redraft scores from notes' : 'Draft scores from notes'}
                </Button>
              </div>
            )}
          </div>

          <div className={s.footer}>
            {submitted ? (
              <>
                <span className={cx('body-xs', s.footerReason)}>Scoresheet submitted.</span>
                <Button to="/interview">Back to Interviews</Button>
                <Button onClick={reopen}>Reopen scoresheet</Button>
              </>
            ) : (
              <>
                {absentReason && (
                  <span id="submit-reason" className={cx('body-xs', s.footerReason)}>
                    {absentReason}
                  </span>
                )}
                <Button to="/interview">Cancel</Button>
                <Button onClick={save} disabled={absent}>
                  Save draft
                </Button>
                <Button variant="primary" onClick={submit} disabled={absent} aria-describedby={absentReason ? 'submit-reason' : undefined}>
                  Submit (local)
                </Button>
              </>
            )}
          </div>
        </section>

        {/* ── Right column ── */}
        <div className={s.rightCol}>
          <section className={s.card} aria-label="Applicant">
            <div className={s.applicantHead}>
              <Avatar initials={applicant.initials} size="lg" />
              <div className={s.stack}>
                <p className="heading-md text-primary">{applicant.name}</p>
                <p className="body-xs text-secondary">{applicant.appNo}</p>
              </div>
            </div>
            <dl className={s.facts}>
              <div>
                <dt>Program</dt>
                <dd>{applicant.program}</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{formatDate(applicant.date)}</dd>
              </div>
              <div>
                <dt>Time</dt>
                <dd className="tabular">{applicant.time}</dd>
              </div>
              <div>
                <dt>Mode</dt>
                <dd>{applicant.mode}</dd>
              </div>
              <div>
                <dt>Location</dt>
                <dd>{applicant.location}</dd>
              </div>
              <div>
                <dt>Status</dt>
                <dd>{statusLabel}</dd>
              </div>
            </dl>
            <button type="button" className={cx('label-md', s.profileButton)} onClick={() => setProfileOpen(true)}>
              <Icon name="user" size={16} />
              Candidate profile
            </button>
          </section>

          <section className={s.card} aria-labelledby="wat-title">
            <h2 id="wat-title" className="heading-sm text-primary">
              Written Ability Test (WAT)
            </h2>
            {applicant.wat ? (
              <>
                <p className="heading-md text-primary tabular">
                  {applicant.wat.score} / {applicant.wat.max}
                </p>
                <p className="body-xs text-secondary">Shown for reference. It is not counted in the interview total.</p>
              </>
            ) : (
              <>
                <p className="heading-md text-secondary">Unavailable</p>
                <p className="body-xs text-secondary">No WAT result was supplied for this applicant. It is not counted in the interview total.</p>
              </>
            )}
          </section>

          <section className={s.kaiCard} aria-labelledby="brief-title">
            <div className={s.kaiMeta}>
              <span className={s.aiIcon}>
                <Icon name="sparkles" size={14} />
              </span>
              <h2 id="brief-title" className="label-sm text-ai">
                Applicant brief
              </h2>
            </div>
            <p className="body-xs text-secondary">Questions to consider, based on the program’s interview rubric. KAI does not score the applicant.</p>
            <ul className={s.briefList}>
              {questions.map((q) => {
                const added = addedQuestions.includes(q);
                return (
                  <li key={q}>
                    <button
                      type="button"
                      className={cx(s.briefQuestion, added && s.briefAdded)}
                      onClick={() => addQuestion(q)}
                      disabled={locked}
                      aria-label={`${q} ${added ? '(added to notes)' : 'Add to panel notes'}`}
                    >
                      <span>{q}</span>
                      {!locked && (
                        <span className={s.briefAdd} aria-hidden="true">
                          <Icon name={added ? 'check' : 'plus'} size={12} />
                          {added ? 'Added' : 'Add to notes'}
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="body-xs text-tertiary">from the {applicant.program} rubric</p>
          </section>
        </div>
      </div>


      <Dialog
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title={applicant.name}
        description={`${applicant.appNo} · ${applicant.program}`}
        footer={<Button onClick={() => setProfileOpen(false)}>Close</Button>}
      >
        <div className={s.stack}>
          <p className="caption-overline text-tertiary">Statement of purpose</p>
          <p className="body-sm text-primary">{applicant.statement}</p>
        </div>
        <KaiNote source={`from the application file · ${applicant.appNo}`}>{applicant.brief}</KaiNote>
        <p className="body-xs text-secondary">
          Interview {formatDate(applicant.date)}, {applicant.time} · {applicant.mode} · {applicant.location}
        </p>
      </Dialog>

      {toast && <Toast message={toast.message} tone={toast.tone} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} onClose={closeToast} />}
    </>
  );
}
