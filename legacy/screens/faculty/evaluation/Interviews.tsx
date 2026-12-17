import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Avatar, Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { EmptyState, PageHeader, SidePanel, Tabs, TextArea, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { KaiLauncher } from '@/layout/KaiLauncher';
import {
  sampleApplicants,
  sampleConflict as conflict,
  sampleCriteria as CRITERIA,
  sampleDraftScores,
  type Applicant,
  type InterviewStage,
} from '@/data/interviews.sample';
import { KaiSource, SelectMenu, cx } from './shared';
import s from './Interviews.module.css';

type Recording = { state: 'idle' } | { state: 'recording'; seconds: number } | { state: 'recorded'; seconds: number };
type Proposal = 'idle' | 'draft' | 'sent';

const STAGE_TABS: { id: InterviewStage; label: string }[] = [
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'pending', label: 'Pending evaluation' },
  { id: 'completed', label: 'Completed' },
  { id: 'absent', label: 'Absent' },
];

const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

/** 15 Interviews (Figma 22:2972) */
export function Interviews() {
  usePageBreadcrumb('Exams / Interviews');
  const [applicants, setApplicants] = useState<Applicant[]>(sampleApplicants);
  const [tab, setTab] = useState<InterviewStage>('scheduled');
  const [program, setProgram] = useState('all');
  const [selectedId, setSelectedId] = useState('a1');
  const [recordings, setRecordings] = useState<Record<string, Recording>>({});
  const [proposal, setProposal] = useState<Proposal>('idle');
  const [sheetFor, setSheetFor] = useState<Applicant | null>(null);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const [rescheduled, setRescheduled] = useState<Set<string>>(new Set());

  const inProgram = applicants.filter((a) => program === 'all' || a.program === program);
  const tabs = STAGE_TABS.map((x) => ({ ...x, count: inProgram.filter((a) => a.stage === x.id).length }));
  const rows = inProgram.filter((a) => a.stage === tab);
  const selected = rows.find((a) => a.id === selectedId) ?? rows[0];
  const rec: Recording = (selected && recordings[selected.id]) || { state: 'idle' };

  // Recording timer
  const recordingId = Object.entries(recordings).find(([, r]) => r.state === 'recording')?.[0];
  useEffect(() => {
    if (!recordingId) return;
    const id = setInterval(
      () =>
        setRecordings((prev) => {
          const r = prev[recordingId];
          return r?.state === 'recording' ? { ...prev, [recordingId]: { state: 'recording', seconds: r.seconds + 1 } } : prev;
        }),
      1000,
    );
    return () => clearInterval(id);
  }, [recordingId]);

  const toggleRecording = () => {
    if (!selected) return;
    setRecordings((prev) => {
      const cur = prev[selected.id];
      if (cur?.state === 'recording') return { ...prev, [selected.id]: { state: 'recorded', seconds: Math.max(1, cur.seconds) } };
      // Only one recording at a time: stop any other.
      const next: Record<string, Recording> = {};
      for (const [k, r] of Object.entries(prev)) next[k] = r.state === 'recording' ? { state: 'recorded', seconds: r.seconds } : r;
      next[selected.id] = { state: 'recording', seconds: 0 };
      return next;
    });
  };

  const saveScores = (a: Applicant, total: number) => {
    const before = a;
    setApplicants((prev) => prev.map((x) => (x.id === a.id ? { ...x, stage: 'completed', score: total } : x)));
    setSheetFor(null);
    setToast({
      message: `Scoresheet saved for ${a.name} · ${total} of 20. Moved to Completed.`,
      undo: () => {
        setApplicants((prev) => prev.map((x) => (x.id === before.id ? before : x)));
        setToast(null);
      },
    });
  };

  const showConflict = tab === 'scheduled' && rows.some((a) => a.id === conflict.applicantId);

  return (
    <>
      <PageHeader
        title="Interviews"
        subtitle="Admission interviews for the 2026 intake"
        actions={
          <SelectMenu
            label="Filter by program"
            value={program}
            onChange={setProgram}
            options={[
              { value: 'all', label: 'All programs' },
              ...[...new Set(sampleApplicants.map((a) => a.program))].map((p) => ({ value: p, label: p })),
            ]}
          />
        }
      />

      <Tabs items={tabs} value={tab} onChange={setTab} label="Interview stages" />

      <div className={s.columns}>
        <div className={s.left}>
          <div className={t.wrap}>
            {rows.length === 0 ? (
              <EmptyState
                icon="interview"
                title={`No ${STAGE_TABS.find((x) => x.id === tab)!.label.toLowerCase()} interviews`}
                body={program === 'all' ? 'Applicants show up here as the admissions office schedules them.' : `Nothing for ${program} in this stage.`}
                action={
                  program !== 'all' ? (
                    <Button size="sm" onClick={() => setProgram('all')}>
                      Show all programs
                    </Button>
                  ) : undefined
                }
              />
            ) : (
              <table className={t.table}>
                <caption className="visually-hidden">Applicants, {tab}. Select a row to see the applicant brief.</caption>
                <thead>
                  <tr>
                    <th scope="col">Applicant</th>
                    <th scope="col">Program</th>
                    <th scope="col">When</th>
                    <th scope="col">{tab === 'completed' ? 'Score' : 'Mode'}</th>
                    <th scope="col" className={s.colAction}>
                      <span className="visually-hidden">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((a) => {
                    const isSel = selected?.id === a.id;
                    return (
                      <tr
                        key={a.id}
                        className={cx(t.clickable, isSel && t.selected)}
                        aria-selected={isSel}
                        tabIndex={0}
                        onClick={() => setSelectedId(a.id)}
                        onKeyDown={(e) => {
                          if (e.target === e.currentTarget && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            setSelectedId(a.id);
                          }
                        }}
                      >
                        <th scope="row">
                          <span className="label-md text-primary" style={{ display: 'block' }}>
                            {a.name}
                          </span>
                          <span className="body-xs text-tertiary">{a.appId}</span>
                        </th>
                        <td>
                          <span style={{ display: 'block' }}>{a.program}</span>
                          <span className="body-xs text-tertiary">{a.place}</span>
                        </td>
                        <td className="tabular">
                          {a.id === conflict.applicantId && proposal === 'sent' ? (
                            <>
                              <span style={{ display: 'block' }}>{a.when}</span>
                              <span className="body-xs text-tertiary">{conflict.proposal} requested</span>
                            </>
                          ) : (
                            a.when
                          )}
                        </td>
                        <td>
                          {tab === 'completed' ? (
                            <span className="label-md tabular">{a.score} / 20</span>
                          ) : (
                            <Badge tone={a.mode === 'Virtual' ? 'info' : 'neutral'}>{a.mode}</Badge>
                          )}
                        </td>
                        <td className={s.colAction} onClick={(e) => e.stopPropagation()}>
                          {tab === 'absent' ? (
                            rescheduled.has(a.id) ? (
                              <Badge tone="info">Request sent</Badge>
                            ) : (
                              <Button
                                size="sm"
                                icon={null}
                                onClick={() => {
                                  setRescheduled((prev) => new Set(prev).add(a.id));
                                  setToast({ message: `Reschedule request for ${a.name} sent to the admissions office.` });
                                }}
                              >
                                Ask to reschedule
                              </Button>
                            )
                          ) : (
                            <Button
                              size="sm"
                              icon={null}
                              aria-label={`${tab === 'completed' ? 'View scores' : 'Scoresheet'} for ${a.name}`}
                              onClick={() => {
                                setSelectedId(a.id);
                                setSheetFor(a);
                              }}
                            >
                              {tab === 'completed' ? 'View scores' : 'Scoresheet'}
                            </Button>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>

          {showConflict && (
            <div className={s.kaiNote} aria-live="polite">
              <span className="text-ai">
                <Icon name="sparkles" size={14} />
              </span>
              {proposal === 'idle' && (
                <>
                  <p className="body-sm text-primary">{conflict.note}</p>
                  <button type="button" className={cx('label-sm', s.textLink)} onClick={() => setProposal('draft')}>
                    Propose {conflict.proposal}
                  </button>
                </>
              )}
              {proposal === 'draft' && (
                <>
                  <div className={s.noteBody}>
                    <p className="body-sm text-primary">
                      Draft to the admissions office: “Could Neel Banerjee’s PhD interview on Thu 26 Nov move from 14:00 to {conflict.proposal}? It clashes with the department meeting.”
                    </p>
                    <p className="body-xs text-tertiary">{conflict.source} · not sent yet</p>
                  </div>
                  <div className={s.noteActions}>
                    <Button size="sm" onClick={() => setProposal('idle')}>
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      icon={null}
                      onClick={() => {
                        setProposal('sent');
                        setToast({
                          message: 'Request sent to the admissions office.',
                          undo: () => {
                            setProposal('draft');
                            setToast(null);
                          },
                        });
                      }}
                    >
                      Send request
                    </Button>
                  </div>
                </>
              )}
              {proposal === 'sent' && (
                <p className="body-sm text-primary">
                  Request to move Neel’s interview to {conflict.proposal} sent to the admissions office. Waiting for a reply.
                </p>
              )}
            </div>
          )}
        </div>

        <div className={s.right}>
          {selected ? (
            <Card aria-labelledby="brief-name">
              <div className={s.briefHead}>
                <Avatar initials={selected.initials} size="lg" />
                <div className={s.briefHeadText}>
                  <h2 id="brief-name" className="heading-sm text-primary">
                    {selected.name}
                  </h2>
                  <p className="body-xs text-tertiary">
                    {selected.program} · {selected.whenShort}
                  </p>
                </div>
              </div>

              <section className={s.brief} aria-label="Applicant brief">
                <span className={s.briefLabel}>
                  <Icon name="sparkles" size={14} />
                  <span className="caption-overline">Applicant brief</span>
                </span>
                <p className="body-sm text-primary">{selected.brief}</p>
                <span className="body-xs text-tertiary">from the application form, statement and transcripts</span>
              </section>

              <h3 className="label-md text-primary">Suggested questions</h3>
              <ul className={s.questions}>
                {selected.questions.map((q) => (
                  <li key={q.text} className={s.question}>
                    <p className="body-sm text-primary">{q.text}</p>
                    <Badge>{q.tag}</Badge>
                  </li>
                ))}
              </ul>

              {(selected.stage === 'scheduled' || selected.stage === 'pending') && (
                <>
                  <div className={s.briefActions}>
                    <Button size="sm" width={148} icon="mic" onClick={toggleRecording} aria-pressed={rec.state === 'recording'}>
                      {rec.state === 'recording' ? `Stop · ${mmss(rec.seconds)}` : rec.state === 'recorded' ? 'Record more' : 'Record notes'}
                    </Button>
                    <Button size="sm" width={148} variant="primary" icon="edit" onClick={() => setSheetFor(selected)}>
                      Start scoresheet
                    </Button>
                  </div>
                  <p className="body-xs text-tertiary" aria-live="polite">
                    {rec.state === 'recording'
                      ? 'Recording. Notes stay private to you until you save the scoresheet.'
                      : rec.state === 'recorded'
                        ? `Notes recorded · ${mmss(rec.seconds)}. KAI drafted scores from them. You confirm every score.`
                        : 'KAI turns your spoken notes into a draft scoresheet. You confirm every score.'}
                  </p>
                </>
              )}
            </Card>
          ) : (
            <Card>
              <EmptyState icon="interview" title="No applicant selected" body="Pick an applicant to see their brief." />
            </Card>
          )}
        </div>
      </div>

      {sheetFor && (
        <ScoresheetPanel
          applicant={sheetFor}
          drafted={recordings[sheetFor.id]?.state === 'recorded'}
          onClose={() => setSheetFor(null)}
          onSave={(total) => saveScores(sheetFor, total)}
        />
      )}

      {toast && <Toast message={toast.message} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} onClose={() => setToast(null)} />}
      <KaiLauncher />
    </>
  );
}

/** Scoresheet. If notes were recorded, KAI suggests scores; each one needs the faculty's click to count. */
function ScoresheetPanel({
  applicant,
  drafted,
  onClose,
  onSave,
}: {
  applicant: Applicant;
  drafted: boolean;
  onClose: () => void;
  onSave: (total: number) => void;
}) {
  const readOnly = applicant.stage === 'completed';
  const [scores, setScores] = useState<(number | null)[]>(() => CRITERIA.map(() => null));
  const [notes, setNotes] = useState('');
  const confirmed = scores.filter((x) => x !== null).length;
  const total = scores.reduce<number>((n, x) => n + (x ?? 0), 0);

  return (
    <SidePanel
      open
      onClose={onClose}
      title={
        <span className={s.panelTitle}>
          <span className="heading-md text-primary">Scoresheet</span>
          <span className="body-xs text-tertiary">
            {applicant.name} · {applicant.program}
          </span>
        </span>
      }
      footer={
        readOnly ? (
          <Button onClick={onClose}>Close scoresheet</Button>
        ) : (
          <>
            <span className={cx('body-xs text-tertiary', s.footerNote)}>
              {confirmed === CRITERIA.length ? `Total ${total} of 20` : `Score ${CRITERIA.length - confirmed} more to save`}
            </span>
            <Button variant="primary" icon="check" disabled={confirmed < CRITERIA.length} onClick={() => onSave(total)}>
              Save scoresheet
            </Button>
          </>
        )
      }
    >
      <div className={s.sheet}>
        {readOnly ? (
          <p className="body-sm text-secondary">
            Saved score: <span className="label-md text-primary tabular">{applicant.score} / 20</span>
          </p>
        ) : drafted ? (
          <KaiSource>suggested from your recorded notes · tap a score to confirm it</KaiSource>
        ) : (
          <p className="body-xs text-tertiary">Score each criterion from 1 (weak) to 5 (strong).</p>
        )}
        {!readOnly &&
          CRITERIA.map((c, i) => {
            const suggestion = drafted ? sampleDraftScores[i] : null;
            return (
              <fieldset key={c} className={s.criterion}>
                <legend className="label-md text-primary">
                  {c}
                  {suggestion !== null && scores[i] === null && <span className="body-xs text-ai"> · KAI suggests {suggestion}</span>}
                </legend>
                <div className={s.scoreRow} role="radiogroup" aria-label={c}>
                  {[1, 2, 3, 4, 5].map((v) => (
                    <button
                      key={v}
                      type="button"
                      role="radio"
                      aria-checked={scores[i] === v}
                      className={cx(
                        'label-md tabular',
                        s.score,
                        scores[i] === v && s.scoreOn,
                        scores[i] === null && suggestion === v && s.scoreSuggested,
                      )}
                      onClick={() => setScores((prev) => prev.map((x, j) => (j === i ? v : x)))}
                    >
                      {v}
                    </button>
                  ))}
                </div>
              </fieldset>
            );
          })}
        {!readOnly && (
          <label className={s.notes}>
            <span className="label-md text-primary">Notes</span>
            <TextArea aria-label="Interview notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Anything the panel should know" />
          </label>
        )}
      </div>
    </SidePanel>
  );
}
