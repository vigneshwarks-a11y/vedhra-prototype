import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KaiBuilder, type BuilderAnswers } from '@/components/kai/KaiBuilder';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { Button } from '@/components/Button';
import { Dialog, EmptyState, SidePanel } from '@/components/controls';
import { Avatar, Badge, type BadgeTone } from '@/components/primitives';
import t from '@/components/table.module.css';
import type { Course } from '@/data/courses.sample';
import { copyPairs, draftFeedback, type Assessment, type Assignment, type FeedbackTone, type Quiz } from '@/data/courseAssessments.sample';
import { assessmentTitle, evaluatePath, formatDay, rubricTotal, submissionTotal, updateSubmission, type SubmissionState } from './assessmentStore';
import { initialsOf, notificationRows, resultsOf, type NotificationRow } from './quizAttempts';
import { useChartTip } from '@/components/ChartTip';
import l from './lms.module.css';
import p from './AssessmentPanels.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/* ───────────────────────── Notification log ───────────────────────── */

/**
 * Notification log (KAI LMS reference): proof that students were told. One row per message with sent, delivered,
 * opened, attempted or submitted and failed; Details lists each student, and failed deliveries can be resent.
 */
export function NotificationLog({ items, course, submitted, onClose, onResend }: { items: Assessment[]; course: Course; submitted: (a: Assessment) => number; onClose: () => void; onResend: (n: number) => void }) {
  const rows = notificationRows(items, course, submitted);
  const [detail, setDetail] = useState<NotificationRow | null>(null);
  const failed = detail?.students.filter((s) => s.email !== 'Delivered').length ?? 0;
  return (
    <Dialog
      open
      onClose={onClose}
      width={880}
      title="Notification log"
      description={
        detail
          ? undefined
          : 'Proof that students were told. When a quiz opens or an assignment is published, Vedhra sends a notification and an email. This log shows, per message, how many students got it, how many opened it, and who didn’t receive it, so you can resend to just those students. Sample data.'
      }
      footer={
        <>
          {detail && failed > 0 && (
            <Button
              onClick={() => {
                onResend(failed);
                setDetail(null);
              }}
            >
              Resend to failed only
            </Button>
          )}
          <Button variant="primary" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      {detail ? (
        <div className={l.dialogBody}>
          <div>
            <Button size="sm" icon="chevron-left" onClick={() => setDetail(null)}>
              All notifications
            </Button>
          </div>
          <p className="label-md text-primary">
            {detail.title} · {detail.when} · {detail.to}
          </p>
          <div className={l.tableWrap}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th scope="col">Student</th>
                  <th scope="col">Vedhra notification</th>
                  <th scope="col">Email</th>
                  <th scope="col">Opened</th>
                  <th scope="col">{detail.verb}</th>
                </tr>
              </thead>
              <tbody>
                {detail.students.map((s) => (
                  <tr key={s.name}>
                    <td className="label-md">{s.name}</td>
                    <td>{s.app}</td>
                    <td>{s.email === 'Delivered' ? s.email : <Badge tone="danger">{s.email}</Badge>}</td>
                    <td>{s.opened ? 'Yes' : 'Not yet'}</td>
                    <td>{s.acted ? 'Yes' : 'Not yet'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="body-xs text-secondary">
            Showing the {detail.students.length} students in this section.{failed > 0 ? ' Failed deliveries are retried once; you can resend to them only.' : ''}
          </p>
        </div>
      ) : rows.length === 0 ? (
        <EmptyState icon="bell" title="No notifications sent yet" body="Students are notified when a quiz opens or an assignment is published. Drafts are never announced." />
      ) : (
        <div className={l.tableWrap}>
          <table className={t.table}>
            <thead>
              <tr>
                <th scope="col">When</th>
                <th scope="col">Notification</th>
                <th scope="col">To</th>
                <th scope="col" className={t.num}>
                  Sent
                </th>
                <th scope="col" className={t.num}>
                  Delivered
                </th>
                <th scope="col" className={t.num}>
                  Opened
                </th>
                <th scope="col">Attempted / submitted</th>
                <th scope="col" className={t.num}>
                  Failed
                </th>
                <th scope="col">
                  <span className="visually-hidden">Details</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td className={cx('tabular', l.nowrap)}>{r.when}</td>
                  <td className="label-md">{r.title}</td>
                  <td className={l.nowrap}>{r.to}</td>
                  <td className={t.num}>{r.sent}</td>
                  <td className={t.num}>{r.delivered}</td>
                  <td className={t.num}>{r.opened}</td>
                  <td className={l.nowrap}>{r.acted}</td>
                  <td className={t.num}>{r.failed ? <Badge tone="danger">{r.failed}</Badge> : 0}</td>
                  <td>
                    <Button size="sm" onClick={() => setDetail(r)}>
                      Details
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Dialog>
  );
}

/* ───────────────────────── Quiz results (inline) ───────────────────────── */

const OUTCOME_TONE: Record<string, BadgeTone> = { Pass: 'success', 'Needs support': 'warning', Absent: 'neutral' };

/** Results (KAI LMS reference): results by student, ranked by total, with Export results and the score distribution. */
export function QuizResults({ quiz, course, saved, onExport }: { quiz: Quiz; course: Course; saved?: Record<string, Record<string, number>>; onExport: () => void }) {
  const { bind, tipEl } = useChartTip();
  const { rows, max, objMax, descMax } = resultsOf(quiz, course, saved);
  const attempted = rows.filter((r) => r.total !== null);
  const bins = [
    { label: '90 – 100%', test: (x: number) => x >= 0.9 },
    { label: '70 – 89%', test: (x: number) => x >= 0.7 && x < 0.9 },
    { label: '50 – 69%', test: (x: number) => x >= 0.5 && x < 0.7 },
    { label: '0 – 49%', test: (x: number) => x < 0.5 },
  ].map((b) => ({ ...b, n: attempted.filter((r) => b.test((r.total ?? 0) / max)).length }));
  const fmt = (v: number | null, of: number) => (v === null || of === 0 ? '—' : `${Number.isInteger(v) ? v : v.toFixed(1)} / ${of}`);
  let rank = 0;
  return (
    <div className={p.panel} aria-label={`Results for ${assessmentTitle(quiz)}`}>
      <div className={p.panelHead}>
        <div className={p.panelTitle}>
          <h3 className="label-lg text-primary">Results by student</h3>
          <p className="body-xs text-secondary">{rows.length} students · ranked by total, descriptive marks included once published</p>
        </div>
        <Button size="sm" icon="download" onClick={onExport} disabled={attempted.length === 0}>
          Export results
        </Button>
      </div>
      {rows.length === 0 ? (
        <p className="body-sm text-secondary">No attempts yet. Results appear here once students attempt the quiz.</p>
      ) : (
        <div className={l.tableWrap}>
          <table className={t.table}>
            <thead>
              <tr>
                <th scope="col">Rank</th>
                <th scope="col">Student</th>
                <th scope="col" className={t.num}>
                  Objective
                </th>
                <th scope="col" className={t.num}>
                  Descriptive
                </th>
                <th scope="col" className={t.num}>
                  Total
                </th>
                <th scope="col">Outcome</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.student.id}>
                  <td className="tabular">{r.total === null ? '—' : `#${++rank}`}</td>
                  <th scope="row">
                    <div className={l.person}>
                      <Avatar initials={initialsOf(r.student.name)} size="sm" />
                      <div className={l.titleCell}>
                        <span className="label-md">{r.student.name}</span>
                        <span className="body-xs text-tertiary">{r.student.roll}</span>
                      </div>
                    </div>
                  </th>
                  <td className={t.num}>{fmt(r.objective, objMax)}</td>
                  <td className={t.num}>{fmt(r.descriptive, descMax)}</td>
                  <td className={cx(t.num, 'label-md')}>{fmt(r.total, max)}</td>
                  <td>
                    <Badge tone={OUTCOME_TONE[r.outcome]}>{r.outcome}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {attempted.length > 0 && (
        <div className={p.box}>
          <h4 className="label-md text-primary">Score distribution</h4>
          <div className={p.dist}>
            {tipEl}
            {bins.map((b) => (
              <div
                key={b.label}
                className={p.distRow}
                {...bind(b.label, {
                  title: `Score ${b.label}`,
                  rows: [
                    { label: 'Students', value: String(b.n), color: 'var(--brand-600, #173b9b)' },
                    { label: 'Share', value: `${Math.round((b.n / attempted.length) * 100)}%` },
                  ],
                })}
              >
                <span className="body-sm text-secondary tabular">{b.label}</span>
                <span className={p.distTrack}>
                  <span className={p.distFill} style={{ width: `${(b.n / attempted.length) * 100}%` }} />
                </span>
                <span className="body-sm text-primary tabular">
                  {b.n} {b.n === 1 ? 'student' : 'students'}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────── Assignment detail (inline) ───────────────────────── */

type QueueStatus = { label: string; tone: BadgeTone };
const dayNum = (s: string) => Number(s.split(' ')[0]);

/**
 * Open on an assignment row (KAI LMS reference): instructions, files attached for students, briefs, due and weight,
 * submitted and graded, then Hide queue · ✦ Copy check · Edit · Delete, the copy check between students and the
 * submission queue with Grade / Revise (grade drawer with ✦ Draft feedback).
 */
export function AssignmentDetail({ course, a, subs, onEdit, onDelete, onToast }: { course: Course; a: Assignment; subs: SubmissionState[]; onEdit: () => void; onDelete: () => void; onToast: (message: string) => void }) {
  const [queue, setQueue] = useState(true);
  const [copy, setCopy] = useState(false);
  const navigate = useNavigate();
  const [grading, setGrading] = useState<string | null>(null);
  const [compare, setCompare] = useState<number | null>(null);
  const max = rubricTotal(a);
  const total = course.roster.length;
  const graded = subs.filter((x) => x.status === 'confirmed' || x.released);
  const released = subs.filter((x) => x.released).length;
  const pairs = copyPairs[course.id]?.[a.id] ?? [];
  const nameOf = (id: string) => course.roster.find((r) => r.id === id)?.name ?? id;
  const dueDay = dayNum(formatDay(a.due.date).split(' ').slice(1).join(' '));
  const fileOf = (x: SubmissionState) => `${x.name.split(' ')[0].toLowerCase()}_${a.id}.zip`;
  const statusOf = (x?: SubmissionState): QueueStatus =>
    !x
      ? { label: 'Missing', tone: 'danger' }
      : x.status === 'confirmed' || x.released
        ? { label: 'Graded', tone: 'success' }
        : dayNum(x.submittedOn) > dueDay
          ? { label: 'Late', tone: 'warning' }
          : { label: 'Awaiting', tone: 'info' };
  const awaiting = subs.filter((x) => !(x.status === 'confirmed' || x.released)).length;
  const sub = a.status === 'evaluating' ? 'Grading in progress' : a.status === 'open' ? 'Open for submission' : a.status === 'scheduled' ? 'Not open yet' : a.status === 'draft' ? 'Not published' : 'Closed';
  const paper = (i: number) => `Paper ${String.fromCharCode(65 + (i % 6))}`;
  const sel = subs.find((x) => x.studentId === grading);

  return (
    <div className={p.panel} aria-label={`${a.label} details`}>
      <div className={p.meta}>
        <Badge tone="neutral">{sub}</Badge>
        <Badge tone="neutral">{a.mode ?? 'Individual'}</Badge>
        {a.outcomes.map((co) => (
          <Badge key={co} tone="info">
            {co.split(' ')[0]}
          </Badge>
        ))}
      </div>
      <p className="body-sm text-primary">{a.brief}</p>
      {a.files && a.files.length > 0 && (
        <div className={p.statusCol}>
          <span className={cx('label-sm text-secondary', p.eyebrow)}>
            {a.files.length} {a.files.length === 1 ? 'file' : 'files'} attached for students
          </span>
          <div className={p.files}>
            {a.files.map((f) => (
              <button key={f.name} type="button" className={p.file} onClick={() => onToast(`${f.name} opened in a new tab (sample)`)}>
                <span className={cx('label-sm', p.fileType)}>{f.type}</span>
                <span className={p.fileText}>
                  <span className="label-md">{f.name}</span>
                  <span className="body-xs text-tertiary">
                    {f.type} · {f.size}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
      {a.individualBriefs && (
        <p className={p.facts}>
          <Badge tone="info">{total} individual briefs</Badge>
          <span className="body-sm text-secondary">Each student gets their own brief; marks are individual</span>
        </p>
      )}
      <p className={cx('body-sm text-secondary', p.facts)}>
        <span className="label-md text-primary">
          Due {formatDay(a.due.date)}, {a.due.time}
        </span>
        <span>Weight {a.weight ?? '—'}</span>
        {a.individualBriefs && <span>{total} unique papers · one per student, drawn from the bank</span>}
      </p>
      <div className={p.statsRow}>
        <span className={p.stat}>
          <span className="heading-sm text-primary tabular">
            {subs.length} / {total}
          </span>
          <span className="body-xs text-tertiary">Submitted</span>
        </span>
        <span className={p.stat}>
          <span className="heading-sm text-primary tabular">
            {graded.length} / {total}
          </span>
          <span className="body-xs text-tertiary">Graded</span>
        </span>
        <span className={p.buttons}>
          {subs.length > 0 ? (
            <>
              <Button size="sm" variant="primary" icon={null} onClick={() => setQueue((v) => !v)} aria-expanded={queue}>
                {queue ? 'Hide queue' : 'Show queue'}
              </Button>
              <Button size="sm" variant="ai" onClick={() => setCopy(true)}>
                Copy check
              </Button>
            </>
          ) : (
            <Button size="sm" disabled title="No submissions yet">
              Grade submissions
            </Button>
          )}
          <Button icon="edit" size="sm" onClick={onEdit}>
            Edit
          </Button>
          <Button icon="delete" size="sm" variant="secondary" onClick={onDelete}>
            Delete
          </Button>
        </span>
      </div>

      {copy && (
        <KaiTaskPanel
          open
          onClose={() => setCopy(false)}
          title={`Copy check · ${a.label}`}
          context={`${course.code} · uses the ${subs.length} submissions for ${a.label}`}
          command={`Check ${a.label} for copying between students.`}
          steps={[
            { text: `Compared ${subs.length} submissions with each other` },
            { text: 'Left out quotations, references and template text' },
            pairs.length
              ? { text: `${pairs.length} ${pairs.length === 1 ? 'pair is' : 'pairs are'} above 5%. Check them before you confirm marks`, warn: pairs.some((pr) => pr.match >= 15) }
              : { text: 'No pairs above 5%' },
          ]}
          resultTitle="Pairs to look at"
          preview={
            <>
              <p className="body-xs text-secondary">Green under 15%, amber 15–30%, red over 30%. A match never changes a mark. To confirm: similarity engine and licensed sources.</p>
              {pairs.length === 0 ? (
                <p className="body-sm text-secondary">No pairs above 5% in this assignment.</p>
              ) : (
                <div className={l.tableWrap}>
                  <table className={t.table}>
                    <thead>
                      <tr>
                        <th scope="col">Students</th>
                        <th scope="col">Match</th>
                        <th scope="col">What matches</th>
                        <th scope="col">
                          <span className="visually-hidden">Actions</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {pairs.map((pr, i) => (
                        <tr key={pr.a + pr.b}>
                          <td>
                            <span className="label-md">{nameOf(pr.a)}</span> and <span className="label-md">{nameOf(pr.b)}</span>
                          </td>
                          <td>
                            <Badge tone={pr.match > 30 ? 'danger' : pr.match >= 15 ? 'warning' : 'success'} className={p.match}>
                              {pr.match}%
                            </Badge>
                          </td>
                          <td className="body-sm">{pr.what}</td>
                          <td>
                            <Button size="sm" onClick={() => setCompare(i)}>
                              Compare
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          }
          followUps={[
            {
              label: 'How is the match worked out?',
              reply:
                'I compare passages of 8 words or more between every pair of submissions, after removing quotations, references and template text. The percentage is the share of the shorter submission that matches.',
            },
            { label: 'Does it change marks?', reply: 'No. A match never changes a mark. You decide what to do after comparing the passages.' },
          ]}
          confirmLabel="Open full copy check"
          confirmIcon="arrow-right"
          onConfirm={() => {
            setCopy(false);
            navigate(`${evaluatePath(course.id, a.id)}?flow=copy`);
          }}
          footnote="A match never changes a mark. Nothing is shared with students."
        />
      )}

      {queue && subs.length > 0 && (
        <div className={p.statusCol}>
          <h4 className="label-lg text-primary">Submission queue</h4>
          <p className="body-xs text-secondary">
            {awaiting} awaiting · {graded.length} graded in this batch{released ? ` · ${released} marks released` : ''}
          </p>
          <div className={l.tableWrap} style={{ alignSelf: 'stretch' }}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th scope="col">Student</th>
                  <th scope="col">Submitted</th>
                  <th scope="col">File</th>
                  <th scope="col">Status</th>
                  <th scope="col" className={t.num}>
                    Mark
                  </th>
                  <th scope="col">
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {course.roster.map((r, i) => {
                  const x = subs.find((s) => s.studentId === r.id);
                  const st = statusOf(x);
                  const done = st.label === 'Graded';
                  return (
                    <tr key={r.id}>
                      <th scope="row">
                        <div className={l.person}>
                          <Avatar initials={initialsOf(r.name)} size="sm" />
                          <div className={l.titleCell}>
                            <span className="label-md">{r.name}</span>
                            <span className="body-xs text-tertiary">{r.roll}</span>
                          </div>
                        </div>
                      </th>
                      <td>
                        <div className={l.titleCell}>
                          <span className="body-sm tabular">{x ? x.submittedOn : 'Not submitted'}</span>
                          {a.individualBriefs && <span className="body-xs text-tertiary">{paper(i)}</span>}
                        </div>
                      </td>
                      <td className="body-sm">
                        {x ? (
                          <button type="button" className={l.link} onClick={() => onToast(`${fileOf(x)} opened (sample)`)}>
                            {fileOf(x)}
                          </button>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <Badge tone={st.tone}>{st.label}</Badge>
                      </td>
                      <td className={t.num}>{x && done ? `${submissionTotal(x)} / ${max}` : '—'}</td>
                      <td>
                        {x && (
                          <Button size="sm" variant={done ? 'secondary' : 'primary'} icon={null} onClick={() => setGrading(x.studentId)}>
                            {done ? 'Revise' : 'Grade'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {compare !== null && pairs[compare] && (
        <Dialog
          open
          onClose={() => setCompare(null)}
          width={760}
          title={`Compare · ${nameOf(pairs[compare].a)} and ${nameOf(pairs[compare].b)}`}
          description={`${pairs[compare].match}% match · ${pairs[compare].what} A match never changes a mark; you decide what to do.`}
          footer={
            <>
              <Button to={`${evaluatePath(course.id, a.id)}?flow=copy`}>Open copy check</Button>
              <Button variant="primary" onClick={() => setCompare(null)}>
                Close
              </Button>
            </>
          }
        >
          <div className={l.dialogBody}>
            <div className={p.passages}>
              <span className="label-sm text-secondary">{nameOf(pairs[compare].a)}</span>
              <span className="label-sm text-secondary">{nameOf(pairs[compare].b)}</span>
              {pairs[compare].passages.map((ps, i) => (
                <PassagePair key={i} a={ps.a} b={ps.b} />
              ))}
            </div>
          </div>
        </Dialog>
      )}

      {sel && (
        <GradeDrawer
          key={sel.studentId}
          course={course}
          a={a}
          sel={sel}
          fileName={fileOf(sel)}
          onClose={() => setGrading(null)}
          onSaved={(next) => {
            onToast(`${sel.name} · mark saved. Release marks from Evaluate when the batch is ready.`);
            if (next) {
              const order = subs.filter((x) => !(x.status === 'confirmed' || x.released) && x.studentId !== sel.studentId);
              setGrading(order[0]?.studentId ?? null);
            } else setGrading(null);
          }}
        />
      )}
    </div>
  );
}

function PassagePair({ a, b }: { a: string; b: string }) {
  return (
    <>
      <span className={cx('body-sm text-primary', p.passage)}>{a}</span>
      <span className={cx('body-sm text-primary', p.passage)}>{b}</span>
    </>
  );
}

/* ───────────────────────── Grade drawer ───────────────────────── */

const TONES: FeedbackTone[] = ['Encouraging', 'Direct', 'Detailed'];

/** Spread a total over the rubric in proportion to each criterion, in half marks. */
function spread(total: number, rubric: Assignment['rubric']) {
  const max = rubric.reduce((n, r) => n + r.marks, 0) || 1;
  const out = rubric.map((r) => Math.round(((total * r.marks) / max) * 2) / 2);
  const diff = total - out.reduce((n, x) => n + x, 0);
  out[out.length - 1] = Math.max(0, out[out.length - 1] + diff);
  return out;
}

/**
 * Grade drawer (KAI LMS reference): the submitted file, the mark out of the rubric total, and feedback to the student
 * with ✦ Draft from the rubric in the faculty's tone. KAI drafts; Save confirms the mark. Marks reach students only
 * when the faculty releases them.
 */
function GradeDrawer({ course, a, sel, fileName, onClose, onSaved }: { course: Course; a: Assignment; sel: SubmissionState; fileName: string; onClose: () => void; onSaved: (next: boolean) => void }) {
  const max = rubricTotal(a);
  const confirmed = sel.status === 'confirmed' || sel.released;
  const [mark, setMark] = useState(confirmed ? String(submissionTotal(sel)) : '');
  const [tone, setTone] = useState<FeedbackTone>('Encouraging');
  const [variant, setVariant] = useState(-1);
  const [fill, setFill] = useState(true);
  const [feedback, setFeedback] = useState(sel.overall ?? '');
  const entered = mark.trim() === '' ? null : Number(mark);
  const basis = entered !== null && Number.isFinite(entered) && entered !== submissionTotal(sel) ? spread(entered, a.rubric) : sel.scores;
  const valid = entered !== null && Number.isFinite(entered) && entered >= 0 && entered <= max && Math.round(entered * 2) === entered * 2;

  // Draft feedback opens a KAI chat: tone → fill the mark? → KAI drafts from the rubric → Use it (fills the feedback box)
  const [chat, setChat] = useState(false);
  const runDraft = (v = variant + 1) => {
    setVariant(Math.max(0, v));
    setChat(true);
  };
  const toneOf = (x: BuilderAnswers) => (x.tone?.[0] as FeedbackTone) ?? tone;
  const fillOf = (x: BuilderAnswers) => (x.fill?.[0] ?? (fill ? 'yes' : 'no')) === 'yes';
  const draftOf = (x: BuilderAnswers) => draftFeedback(sel.name, a.rubric, basis, toneOf(x), Math.max(0, variant));

  const save = (next: boolean) => {
    if (!valid || entered === null) return;
    updateSubmission(course.id, a.id, sel.studentId, {
      scores: entered === submissionTotal(sel) ? sel.scores : spread(entered, a.rubric),
      status: 'confirmed',
      overall: feedback.trim() || sel.overall,
      edited: a.rubric.map(() => true),
    });
    onSaved(next);
  };

  return (
    <>
      {chat && (
        <KaiBuilder
          open
          onClose={() => setChat(false)}
          title={`Draft feedback · ${sel.name}`}
          context={`${a.label} · uses the rubric, the file and any mark you entered`}
          intro={`I’ll draft feedback for ${sel.name} from the rubric${entered !== null ? ` and your mark of ${entered}` : ''}. You edit it before anything is saved.`}
          steps={[
            { id: 'tone', label: 'Tone', ask: 'What tone should the feedback have?', options: TONES.map((x) => ({ value: x, label: x })), suggest: [tone] },
            ...(entered === null
              ? [
                  {
                    id: 'fill',
                    label: 'Mark',
                    ask: 'Should I also fill the mark from the rubric?',
                    options: [
                      { value: 'yes', label: 'Yes, fill the mark' },
                      { value: 'no', label: 'No, I’ll enter it' },
                    ],
                    suggest: ['yes'],
                  },
                ]
              : []),
          ]}
          skipSummary
          persist={false}
          working={(x) => ['Reading the rubric and the submission', `Writing ${a.rubric.length} criterion comments in a ${toneOf(x).toLowerCase()} tone`, 'Writing the overall note']}
          resultTitle={`Feedback for ${sel.name}`}
          renderResult={(x) => {
            const d = draftOf(x);
            return (
              <>
                {a.rubric.map((r, i) => {
                  const got = basis[i] ?? 0;
                  const ratio = r.marks ? got / r.marks : 0;
                  return (
                    <div key={r.id} className={p.criterion}>
                      <div className={p.critRow}>
                        <span className="label-md text-primary">{r.criterion}</span>
                        <span className={p.grow} />
                        <span className="label-sm text-secondary tabular">
                          {got} / {r.marks}
                        </span>
                      </div>
                      <span className={p.bar} aria-hidden="true">
                        <span className={cx(p.barFill, ratio < 0.55 ? p.barBad : ratio < 0.85 ? p.barWarn : undefined)} style={{ width: `${Math.round(ratio * 100)}%` }} />
                      </span>
                      <p className="body-sm text-secondary">{d.lines[i]}</p>
                    </div>
                  );
                })}
                <p className="body-sm text-primary">{d.overall}</p>
                <p className="body-xs text-secondary">
                  Total {d.total} / {d.max}
                  {entered === null && fillOf(x) ? ' · fills the mark' : ''}
                </p>
              </>
            );
          }}
          followUps={[{ label: 'Why this feedback?', reply: 'Each comment follows the rubric level the score reaches: strengths first, then one concrete next step for criteria below full marks.' }]}
          secondary={{ label: 'Redraft', icon: 'refresh', onClick: () => setVariant((v) => v + 1) }}
          confirmLabel={() => 'Use this feedback'}
          onConfirm={(x) => {
            const d = draftOf(x);
            setTone(toneOf(x));
            setFill(fillOf(x));
            setFeedback(d.overall);
            if (fillOf(x) && entered === null) setMark(String(d.total));
            setChat(false);
          }}
          footnote="Fills the feedback box. Nothing is saved until you choose Save."
        />
      )}
      <SidePanel
        open
        onClose={onClose}
        title={
          <span className={p.statusCol}>
            <span className={cx('label-sm text-secondary', p.eyebrow)}>{a.label} · Grading</span>
            <span>{sel.name}</span>
            <span className="body-xs text-tertiary">{course.roster.find((r) => r.id === sel.studentId)?.roll}</span>
          </span>
        }
        footer={
          <>
            <span className="body-xs text-secondary">Saving confirms the mark. Students see it after you release marks.</span>
            <Button onClick={() => save(false)} disabled={!valid}>
              Save
            </Button>
            <Button variant="primary" icon={null} onClick={() => save(true)} disabled={!valid}>
              Save & next student →
            </Button>
          </>
        }
      >
        <div className={p.drawer}>
          <div className={p.box}>
            <div className={p.critRow}>
              <span className={cx('label-sm', p.fileType)}>ZIP</span>
              <span className={cx(p.fileText, p.grow)}>
                <span className="label-md text-link">{fileName}</span>
                <span className="body-xs text-tertiary">
                  Submitted {sel.submittedOn} · {sel.words} words
                </span>
              </span>
              <Button size="sm" to={evaluatePath(course.id, a.id)}>
                Open
              </Button>
            </div>
          </div>

          <label className={p.statusCol}>
            <span className={cx('label-sm text-secondary', p.eyebrow)}>Mark out of {max}</span>
            <input className={cx(p.markInput, p.markInputLarge, 'tabular')} inputMode="decimal" placeholder={`0 – ${max}`} value={mark} onChange={(e) => setMark(e.target.value)} aria-invalid={mark !== '' && !valid} />
            <span className="body-xs text-secondary">{a.rubric.map((r) => `${r.criterion.replace(/^Q\d+ · /, '')} ${r.marks}`).join(' · ')}</span>
            {mark !== '' && !valid && <span className="body-xs text-danger">Enter a mark from 0 to {max}, in whole or half marks.</span>}
          </label>

          <div className={p.statusCol}>
            <span className={cx('label-sm text-secondary', p.eyebrow)}>Feedback to the student</span>
            <div className={cx(p.box, p.boxAi)} style={{ alignSelf: 'stretch' }}>
              <p className="label-md text-ai">✦ Draft from the rubric</p>
              <p className="body-sm text-secondary">
                {variant >= 0
                  ? `Drafted by KAI in a ${tone.toLowerCase()} tone. Edit it below, or ask KAI to redraft.`
                  : 'Reads the rubric, the file and any mark you have entered, then drafts feedback in your tone. You edit it before anything is saved.'}
              </p>
              <div>
                <Button size="sm" variant="ai" onClick={() => runDraft(variant >= 0 ? variant + 1 : 0)}>
                  {variant >= 0 ? 'Redraft' : 'Draft feedback'}
                </Button>
              </div>
            </div>
            <textarea className={p.textarea} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="What was strong, and the one thing to fix next time…" aria-label="Feedback to the student" />
          </div>
        </div>
      </SidePanel>
    </>
  );
}
