import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Link01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import { Alert } from '@/components/composites';
import { BackLink, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import {
  interviewCriteria,
  SCORESHEET_MAX,
  type Applicant,
  type CriterionId,
  type InterviewTranscript,
  type Recommendation,
} from '@/data/interview.sample';
import { interviewActions, parseScore, sheetTotals, useInterviewStore, type Sheet, type TranscriptInfo } from './store';
import { sheetSubtitle } from './parts';
import s from './interview.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

const KAI_MAX = interviewCriteria.reduce((n, c) => n + c.max, 0);

function sourceCopy(info: TranscriptInfo, t: InterviewTranscript) {
  const tail = 'KAI scored each criterion from the rubric. Check each score, edit it if you disagree, then approve.';
  const panel = `${t.panel} panel member${t.panel === 1 ? '' : 's'}`;
  switch (info.source) {
    case 'meet':
    case 'zoom': {
      const app = info.source === 'meet' ? 'Google Meet' : 'Zoom';
      return {
        icon: Link01Icon,
        banner: `Transcript received from ${app} · ${t.minutes} min · ${panel}. ${tail}`,
        badge: { label: `${info.source === 'meet' ? 'Meet' : 'Zoom'} connected`, tone: 'success' as BadgeTone },
        sub: `${app} · auto-captured`,
        app,
      };
    }
    case 'recording':
      return {
        icon: 'mic' as const,
        banner: `Transcribed from your recording in the room · ${t.minutes} min · ${panel}. ${tail}`,
        badge: { label: 'Recorded in the room', tone: 'success' as BadgeTone },
        sub: 'Recorded in the room · transcribed by KAI',
        app: null,
      };
    case 'upload':
      return {
        icon: 'upload' as const,
        banner: `Transcribed from ${info.fileName ?? 'your upload'} · ${t.minutes} min · ${panel}. ${tail}`,
        badge: { label: 'File uploaded', tone: 'success' as BadgeTone },
        sub: `${info.fileName ?? 'Upload'} · transcribed by KAI`,
        app: null,
      };
  }
}

const kaiScores = (t: InterviewTranscript) =>
  Object.fromEntries(interviewCriteria.map((c) => [c.id, String(t.scores[c.id].score)])) as Sheet['scores'];

/**
 * F08.1b Interview · KAI scores from transcript (Figma 125:17220).
 * KAI pre-fills each criterion with a suggested score and the transcript moment it is based on.
 * The panelist approves or edits each score and chooses the recommendation; nothing is final until "Approve scores".
 */
export function TranscriptSheet({ applicant, info }: { applicant: Applicant; info: TranscriptInfo }) {
  const t = applicant.transcriptSample!;
  const store = useInterviewStore();
  const navigate = useNavigate();
  const copy = sourceCopy(info, t);

  useKaiLauncher({
    context: 'About this transcript',
    suggestions: [`Why did KAI score ${interviewCriteria[2].label} ${t.scores.knowledge.score}?`, 'Summarise the transcript in 3 lines'],
  });

  const stored = store.sheets[applicant.id];
  const [sheet, setSheet] = useState<Sheet>(() => {
    const base: Sheet = stored ?? { scores: {}, recommendation: null, notes: '' };
    const empty = !base.submittedAt && Object.values(base.scores).every((v) => !v);
    // KAI's suggestions fill the inputs as drafts. Each one still needs the panelist's approval.
    return empty ? { ...base, scores: kaiScores(t), approved: {} } : { ...base, approved: base.approved ?? {} };
  });
  const [active, setActive] = useState<CriterionId>('reasoning');
  const [flash, setFlash] = useState(0);
  const [blocked, setBlocked] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone?: 'success'; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const listRef = useRef<HTMLOListElement>(null);
  const cardRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (stored) setSheet((cur) => ({ ...cur, submittedAt: stored.submittedAt }));
  }, [stored?.submittedAt]); // eslint-disable-line react-hooks/exhaustive-deps

  const submitted = !!sheet.submittedAt;
  const approved = sheet.approved ?? {};
  const totals = sheetTotals(sheet);
  const activeLine = t.scores[active].lineId;

  /* Scroll the transcript list (not the page) so the active moment is visible. */
  const scrollToLine = useCallback((lineId: string, smooth: boolean) => {
    const list = listRef.current;
    const el = list?.querySelector<HTMLElement>(`[data-line="${lineId}"]`);
    if (!list || !el) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    list.scrollTo({ top: el.offsetTop - 8, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }, []);
  useEffect(() => {
    scrollToLine(activeLine, false);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const jumpTo = (id: CriterionId) => {
    setActive(id);
    setFlash((n) => n + 1);
    const lineId = t.scores[id].lineId;
    scrollToLine(lineId, true);
    // On narrow layouts the transcript sits below: bring the card into view too.
    const card = cardRef.current;
    if (card) {
      const r = card.getBoundingClientRect();
      if (r.top < 0 || r.top > window.innerHeight - 120) card.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    window.setTimeout(() => listRef.current?.querySelector<HTMLElement>(`[data-line="${lineId}"]`)?.focus({ preventScroll: true }), 0);
  };

  /* ── Edits ── */
  const setScore = (id: CriterionId, v: string) =>
    setSheet((cur) => ({ ...cur, scores: { ...cur.scores, [id]: v }, approved: { ...cur.approved, [id]: true } }));
  const toggleApprove = (id: CriterionId) => setSheet((cur) => ({ ...cur, approved: { ...cur.approved, [id]: !cur.approved?.[id] } }));
  const setRec = (r: Recommendation) => setSheet((cur) => ({ ...cur, recommendation: cur.recommendation === r ? null : r }));
  const resetToKai = () => {
    const prev = sheet;
    setSheet((cur) => ({ ...cur, scores: kaiScores(t), approved: {} }));
    setBlocked(false);
    setToast({ message: 'Scores reset to KAI’s suggestions. Approve each one again.', undo: () => { setSheet(prev); setToast(null); } });
  };

  /* ── Approve (submit) rules ── */
  const invalid = interviewCriteria.filter((c) => parseScore(sheet.scores[c.id], c.max) === null);
  const unapproved = interviewCriteria.filter((c) => !approved[c.id] && !invalid.includes(c));
  const approvedCount = interviewCriteria.filter((c) => approved[c.id]).length;
  const missingRec = !sheet.recommendation;
  const parts: string[] = [];
  if (invalid.length) parts.push(`enter a valid score for ${invalid.length} criteri${invalid.length === 1 ? 'on' : 'a'}`);
  if (unapproved.length) parts.push(`approve or edit ${unapproved.length} more score${unapproved.length === 1 ? '' : 's'}`);
  if (missingRec) parts.push('choose a recommendation');
  const joined = parts.length < 3 ? parts.join(' and ') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
  const missingText = joined ? `${joined.charAt(0).toUpperCase()}${joined.slice(1)} before approving.` : '';
  const showBlocked = blocked && !!missingText;

  const save = () => {
    const savedAt = new Date().toISOString();
    interviewActions.saveSheet(applicant.id, { ...sheet, savedAt });
    setSheet((cur) => ({ ...cur, savedAt }));
    setToast({ message: `Draft saved with ${approvedCount + (sheet.recommendation ? 1 : 0)} of ${totals.steps} items approved. Nothing is final until you approve.`, tone: 'success' });
  };
  const approve = () => {
    if (missingText) {
      setBlocked(true);
      return;
    }
    interviewActions.submitSheet(applicant.id, sheet);
    navigate('/interview', {
      state: { tab: 'completed', toast: `Scores for ${applicant.name} approved and submitted (local). Total ${totals.total} / ${SCORESHEET_MAX}.` },
    });
  };
  const reopen = () => {
    interviewActions.reopenSheet(applicant.id);
    setSheet((cur) => ({ ...cur, submittedAt: undefined }));
    setToast({ message: `Scoresheet reopened. ${applicant.name} is back in Pending Evaluations.` });
  };

  const download = () => {
    const body = [`${applicant.name} · ${applicant.appNo} · ${applicant.program}`, copy.sub, '', ...t.lines.map((l) => `${l.at} · ${l.speaker}: ${l.text}`)].join('\n');
    const url = URL.createObjectURL(new Blob([body], { type: 'text/plain' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `${applicant.appNo}-transcript.txt`;
    a.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const kaiTotal = useMemo(() => interviewCriteria.reduce((n, c) => n + t.scores[c.id].score, 0), [t]);
  const lineById = useMemo(() => Object.fromEntries(t.lines.map((l) => [l.id, l])), [t]);

  return (
    <>
      <BackLink to="/interview">Back to Interviews</BackLink>
      <div className={s.headerRow}>
        <div className={s.titleBlock}>
          <h1 className="heading-xl text-primary">Interview Scoresheet</h1>
          <p className="body-sm text-secondary">{sheetSubtitle(applicant)}</p>
        </div>
        <div className={s.headerActions}>
          {submitted ? (
            <>
              <Button to="/interview">Back to Interviews</Button>
              <Button onClick={reopen}>Reopen scoresheet</Button>
            </>
          ) : (
            <>
              <Button onClick={save}>Save draft</Button>
              <Button variant="primary" icon="check" onClick={approve}>
                Approve scores
              </Button>
            </>
          )}
        </div>
      </div>

      {showBlocked && <Alert title="Can't approve yet">{missingText}</Alert>}

      <div className={s.sourceBanner}>
        <Icon name={copy.icon} size={16} />
        <p className="body-sm text-primary">{copy.banner}</p>
        <Badge tone={copy.badge.tone}>{copy.badge.label}</Badge>
      </div>

      <div className={s.transcriptColumns}>
        {/* ── Evaluation · KAI suggested ── */}
        <section className={s.evalCard} aria-labelledby="eval-title">
          <div className={s.evalCardHead}>
            <div className={s.cardHeadText}>
              <h2 id="eval-title" className="heading-sm text-primary">
                Evaluation · KAI suggested
              </h2>
              <p className="body-xs text-secondary">Approved scores are saved to the scoresheet. KAI never submits on its own.</p>
            </div>
            <div className={s.headLinks}>
              {!submitted && (
                <button type="button" className={cx('label-sm', s.textButton)} onClick={resetToKai}>
                  Reset to KAI scores
                </button>
              )}
              <span className="body-xs text-secondary tabular" aria-live="polite">
                {submitted ? `Submitted · ${totals.total} / ${SCORESHEET_MAX}` : `${approvedCount} of ${interviewCriteria.length} approved`}
              </span>
            </div>
          </div>

          {submitted && (
            <div className={s.noticeInfo}>
              <p className="body-sm text-primary">Submitted (local). Scores are read-only.</p>
              <Badge tone="success">Completed</Badge>
            </div>
          )}

          {interviewCriteria.map((c) => {
            const ev = t.scores[c.id];
            const raw = sheet.scores[c.id] ?? '';
            const bad = parseScore(raw, c.max) === null;
            const isKai = raw !== '' && Number(raw) === ev.score;
            const isApproved = !!approved[c.id];
            const line = lineById[ev.lineId];
            const inputId = `kai-score-${c.id}`;
            const isActive = active === c.id;
            return (
              <div key={c.id} className={cx(s.kaiRow, isActive && s.kaiRowActive)}>
                <div className={s.kaiRowText}>
                  <label htmlFor={inputId} className="label-md text-primary">
                    {c.label}
                  </label>
                  <p className="body-xs text-secondary">Why: {ev.why}</p>
                  <button
                    type="button"
                    className={cx('label-sm', s.evidence)}
                    onClick={() => jumpTo(c.id)}
                    aria-label={`Show transcript at ${line.at}: ${line.speaker}, “${ev.quote}”`}
                  >
                    <Icon name="clock" size={14} />
                    <span>
                      Transcript {line.at}
                      {isActive && ` “${ev.quote}”`}
                    </span>
                  </button>
                  {bad && raw.trim() !== '' && (
                    <p className={cx('body-xs', s.errorText)}>Enter a whole number from 0 to {c.max}.</p>
                  )}
                </div>
                <div className={s.scoreGroup}>
                  {isKai ? <Badge tone="ai">✦ KAI</Badge> : <Badge tone="neutral">Edited</Badge>}
                  <input
                    id={inputId}
                    className={cx(s.scoreSmall, isKai && !submitted && s.scoreKai, ((showBlocked && bad) || (bad && raw.trim() !== '')) && s.scoreInvalid)}
                    inputMode="numeric"
                    value={raw}
                    disabled={submitted}
                    aria-invalid={bad || undefined}
                    aria-describedby={`${inputId}-max`}
                    onChange={(e) => setScore(c.id, e.target.value.replace(/[^\d]/g, '').slice(0, 2))}
                  />
                  <span id={`${inputId}-max`} className={cx('body-sm', s.scoreMaxSmall)}>
                    / {c.max}
                  </span>
                  <button
                    type="button"
                    className={cx(s.approveButton, isApproved && s.approveOn, showBlocked && !isApproved && !bad && s.approveMissing)}
                    aria-pressed={isApproved}
                    aria-label={`${isApproved ? 'Approved' : 'Approve'} ${c.label} score`}
                    title={isApproved ? 'Approved. Click to undo' : 'Approve this score'}
                    disabled={submitted || bad}
                    onClick={() => toggleApprove(c.id)}
                  >
                    <Icon name="check" size={16} />
                  </button>
                </div>
              </div>
            );
          })}

          <div className={s.kaiRow} style={{ alignItems: 'center' }}>
            <div className={s.kaiRowText} style={{ gap: 'var(--space-2)' }}>
              <span id="kai-rec-label" className="label-md text-primary">
                Recommend for admission
              </span>
              <span className="body-xs text-secondary">
                KAI suggests {t.recommendation === 'yes' ? 'Yes' : 'No'} · total {kaiTotal} / {KAI_MAX} before recommendation
              </span>
            </div>
            <div className={cx(s.recButtons, showBlocked && missingRec && s.recMissing)} role="radiogroup" aria-labelledby="kai-rec-label">
              {(['yes', 'no'] as Recommendation[]).map((r) => (
                <button
                  key={r}
                  type="button"
                  role="radio"
                  aria-checked={sheet.recommendation === r}
                  disabled={submitted}
                  className={cx(s.recButton, sheet.recommendation === r && s.recButtonOn)}
                  onClick={() => setRec(r)}
                >
                  {r === 'yes' ? 'Yes' : 'No'}
                </button>
              ))}
            </div>
          </div>
        </section>

        {/* ── Right column ── */}
        <div className={s.rightCol}>
          <section ref={cardRef} className={cx(s.card, s.transcriptCard)} aria-labelledby="transcript-title">
            <div className={s.cardHeader}>
              <div className={s.cardHeadText}>
                <h2 id="transcript-title" className="heading-sm text-primary">
                  Transcript
                </h2>
                <p className="body-xs text-secondary">{copy.sub}</p>
              </div>
              <button type="button" className={cx('label-sm', s.textButton, s.iconTextButton)} onClick={download}>
                <Icon name="download" size={16} />
                Download
              </button>
            </div>
            <ol ref={listRef} className={s.transcriptList} aria-label="Transcript lines">
              {t.lines.map((l) => {
                const on = l.id === activeLine;
                return (
                  <li
                    key={on ? `${l.id}-${flash}` : l.id}
                    data-line={l.id}
                    tabIndex={-1}
                    className={cx(s.line, on && s.lineActive, on && flash > 0 && s.lineFlash)}
                    aria-current={on || undefined}
                  >
                    <span className="label-sm text-secondary tabular">
                      {l.at} · {l.speaker}
                      {on && <span className="visually-hidden"> (evidence for {interviewCriteria.find((c) => c.id === active)?.label})</span>}
                    </span>
                    <span className="body-sm text-primary">{l.text}</span>
                  </li>
                );
              })}
            </ol>
          </section>

          <section className={cx(s.card, s.otherWays)} aria-labelledby="other-ways-title">
            <h2 id="other-ways-title" className="heading-sm text-primary">
              No meeting link? Add it another way
            </h2>
            <button
              type="button"
              className={s.wayRow}
              onClick={() =>
                setToast({
                  message: copy.app
                    ? `${copy.app} is already connected. Transcripts arrive automatically after each interview.`
                    : 'Zoom and Google Meet are connected by your admin. Nothing was changed (local).',
                })
              }
            >
              <span className={s.iconTile}>
                <Icon name={Link01Icon} size={16} />
              </span>
              <span className={s.stack}>
                <span className={cx('label-md text-primary', s.wayTitle)}>Connect Zoom or Google Meet</span>
                <span className="body-xs text-secondary">Transcripts arrive automatically after each interview</span>
              </span>
            </button>
            <button type="button" className={s.wayRow} disabled={submitted} onClick={() => navigate(`/interview/${applicant.id}?source=record`)}>
              <span className={s.iconTile}>
                <Icon name="mic" size={16} />
              </span>
              <span className={s.stack}>
                <span className={cx('label-md text-primary', s.wayTitle)}>Record in the room</span>
                <span className="body-xs text-secondary">KAI transcribes the recording when you stop</span>
              </span>
            </button>
            <button
              type="button"
              className={s.wayRow}
              disabled={submitted}
              onClick={() => navigate(`/interview/${applicant.id}?source=record`, { state: { focusUpload: true } })}
            >
              <span className={s.iconTile}>
                <Icon name="upload" size={16} />
              </span>
              <span className={s.stack}>
                <span className={cx('label-md text-primary', s.wayTitle)}>Upload a recording or notes</span>
                <span className="body-xs text-secondary">MP3, M4A, MP4 or PDF</span>
              </span>
            </button>
            <p className="body-xs text-secondary">
              Prefer your own notes?{' '}
              <Link to={`/interview/${applicant.id}?source=manual`} className={cx('label-sm', s.link)}>
                Score by hand
              </Link>
            </p>
          </section>
        </div>
      </div>

      {toast && <Toast message={toast.message} tone={toast.tone} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} onClose={closeToast} />}
    </>
  );
}
