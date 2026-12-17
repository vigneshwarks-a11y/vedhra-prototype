import { InfoTip } from '@/components/InfoTip';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { QrCode } from '@/components/QrCode';
import { Icon } from '@/components/Icon';
import { Badge, Progress } from '@/components/primitives';
import { Card, CardHeader, KaiInsight, KaiNote, StatStrip } from '@/components/composites';
import { KaiPromptBar, PageHeader, Toast } from '@/components/controls';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { coverage, examPapers, readiness, studyWeek, totalExamMinutes } from '@/data/student/exams.sample';
import { PrepareView } from './PrepareView';
import { KaiChat } from '@/screens/student/kai/KaiChat';
import { useLearn } from '@/screens/student/learn/store';
import { dayLabel } from '@/data/student/learn.sample';
import { useStudyDrafts } from '@/screens/student/learn/plan/studyGuide.store';
import s from './exams.module.css';
import t from '@/screens/student/timetable/timetable.module.css';
import { CAL_TODAY, dateOf, monthWeeks, weekNo } from '@/screens/student/timetable/calendarEvents';

type View = 'list' | 'planner' | 'calendar' | 'prepare';
type ToastState = { message: string; undo?: () => void } | null;

const LAUNCHER = { context: 'About your mid-sems', suggestions: ['Which paper should I start revising first?', 'What’s covered in the Data Structures mid-sem?'] as [string, string] };
const PLANNER_LAUNCHER = { context: 'About your study plan', suggestions: ['Am I on track for Discrete Mathematics?', 'Can I swap Thursday and Friday?'] as [string, string] };
const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const hours = `${Math.floor(totalExamMinutes / 60)}h ${totalExamMinutes % 60}m`;

/** S06 Exams: list (177:3172), calendar (196:20112, `?view=calendar`), study planner (177:3566, `?view=planner`), practice paper task (190:12085). */
export function StudentExams() {
  const [params, setParams] = useSearchParams();
  const view = ((params.get('view') as View) ?? 'list') as View;
  const t = params.get('tab');
  const tab: ExamTab = view === 'calendar' ? 'schedule' : t === 'register' || t === 'schedule' || t === 'ticket' ? t : 'exams';
  const setTab = (v: ExamTab) => setParams(v === 'exams' ? {} : { tab: v });
  if (view === 'prepare') return <PrepareView paperId={params.get('paper') ?? 'ds'} />;
  return view === 'planner' ? <StudyPlanner onBack={() => setParams({})} /> : <ExamSchedule tab={tab} setTab={setTab} />;
}

/** Ken42 My exams: My exams / Registration / Schedule / Hall ticket (the sidebar links open each one with `?tab=`). */
type ExamTab = 'exams' | 'register' | 'schedule' | 'ticket';
const HALL_TICKET = 'VED-HT-26-0418';
const seat = (i: number) => `R${Math.floor(i / 3) + 1}-C${(i % 3) + 1}`;

const TAB_TITLES: Record<ExamTab, string> = { exams: 'My exams', register: 'Exam registration', schedule: 'Exam schedule', ticket: 'Hall ticket' };

function ExamSchedule({ tab, setTab }: { tab: ExamTab; setTab: (v: ExamTab) => void }) {
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();
  const [selected, setSelected] = useState('ds');
  const [, setParams] = useSearchParams();
  const [paperOpen, setPaperOpen] = useState(false);
  const [paperStarted, setPaperStarted] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const paper = examPapers.find((p) => p.id === selected)!;
  const cov = coverage[selected];
  const onAsk = (q: string) => (/practice paper/i.test(q) ? setPaperOpen(true) : ask(q));

  // Revision plan: saved by the Study planning chat into My Study Plan (exam goal + tasks); unfinished ones are drafts
  const allGoals = useLearn((st) => st.goals);
  const examGoals = allGoals.filter((g) => g.kind === 'exam' && g.status === 'active');
  const allTasks = useLearn((st) => st.tasks);
  const goalIds = new Set(examGoals.map((g) => g.id));
  const planTasks = allTasks.filter((x) => x.goalId && goalIds.has(x.goalId)).sort((a, b) => (a.iso + a.time).localeCompare(b.iso + b.time));
  const nextTask = planTasks.find((x) => !x.done);
  const doneCount = planTasks.filter((x) => x.done).length;
  const draft = useStudyDrafts().find((d) => d.answers.goal === 'midsem');
  const plan = planTasks.length > 0 ? 'ready' : draft ? 'draft' : 'none';
  const lastIso = planTasks[planTasks.length - 1]?.iso;

  const confirmPaper = () => {
    setPaperOpen(false);
    setPaperStarted(true);
    setToast({ message: 'Practice paper ready · Operating Systems, 50 marks', undo: () => setPaperStarted(false) });
  };

  return (
    <div className={s.page}>
      <PageHeader
        overline="Exam window · 9 to 18 Dec"
        title={TAB_TITLES[tab]}
        actions={
          <>
            <Button icon="download" onClick={() => setToast({ message: 'Hall ticket downloaded · Semester 6 mid-sems' })}>
              Download hall ticket
            </Button>
            {plan === 'ready' ? (
              <Button variant="primary" icon="calendar" to="/student/study-plan">
                Open my revision plan
              </Button>
            ) : (
              <Button variant="ai" icon="sparkles" to={draft ? `/student/study-plan/new?draft=${draft.id}&from=exams` : '/student/study-plan/new?goal=midsem&from=exams'}>
                {draft ? 'Continue revision plan' : 'Make a revision plan'}
              </Button>
            )}
          </>
        }
      />
      <KaiPromptBar
        topic="exams"
        onAsk={onAsk}
        prompts={['What’s covered in the Data Structures mid-sem?', 'Which paper should I start revising first?', { label: 'Make a practice paper for Operating Systems', kind: 'draft' }]}
      />
      <StatStrip
        label="Mid-sem summary"
        variant="compact"
        stats={[
          { label: 'Next exam', value: 'In 7 days', meta: 'Data Structures · Wed 9 Dec' },
          { label: 'Registered', value: `${examPapers.length} of ${examPapers.length}`, meta: 'Closed 16 Nov' },
          { label: 'Hall ticket', value: 'Ready', tone: 'success', meta: HALL_TICKET },
          plan === 'ready'
            ? { label: 'Revision plan', value: `${doneCount} of ${planTasks.length} done`, tone: 'success', meta: `Until ${lastIso ? dayLabel(lastIso) : 'the exams'}` }
            : plan === 'draft'
              ? { label: 'Revision plan', value: 'Not finished', meta: 'Draft saved' }
              : { label: 'Revision plan', value: 'Not made yet', meta: 'Around your timetable' },
        ]}
      />
      {tab === 'register' && <RegistrationTab />}
      {tab === 'schedule' && <ScheduleTab selected={selected} onPick={setSelected} />}
      {tab === 'ticket' && <HallTicketTab onDownload={() => setToast({ message: 'Hall ticket downloaded · Semester 6 mid-sems' })} />}
      {tab === 'exams' && (
        <div className={s.columns}>
          <Card aria-labelledby="ex-sched" className={s.left}>
            <div className={s.headRow}>
              <h2 id="ex-sched" className="heading-sm text-primary">
                Your exams
              </h2>
              <button type="button" className={`label-sm text-link ${s.link}`} onClick={() => setTab('schedule')}>
                Calendar
              </button>
            </div>
            <>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th className="caption-overline text-tertiary">Date and time</th>
                    <th className="caption-overline text-tertiary">Paper</th>
                    <th className="caption-overline text-tertiary">Type</th>
                    <th className="caption-overline text-tertiary">Venue</th>
                    <th>
                      <span className="visually-hidden">Prepare</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {examPapers.map((p) => (
                    <tr key={p.id} className={p.id === selected ? s.selected : undefined}>
                      <td>
                        <span className={s.stack}>
                          <span className="body-sm text-primary">{p.date}</span>
                          <span className="body-xs text-tertiary">{p.time}</span>
                        </span>
                      </td>
                      <td>
                        <span className={s.stack}>
                          <span className="label-md text-primary">{p.title}</span>
                          <span className="body-xs text-tertiary">{p.code}</span>
                        </span>
                      </td>
                      <td>
                        <Badge tone={p.type === 'Lab exam' ? 'success' : 'neutral'}>{p.type}</Badge>
                      </td>
                      <td className="body-sm text-primary">{p.venue}</td>
                      <td>
                        <button
                          type="button"
                          className={`label-sm text-link ${s.link}`}
                          aria-pressed={p.id === selected}
                          onClick={() => {
                            setSelected(p.id);
                            setParams({ view: 'prepare', paper: p.id });
                          }}
                        >
                          How to prepare
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className={`body-xs text-tertiary ${s.foot}`} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                Subject to change
                <InfoTip label="About these dates" size={14}>
                  Dates and venues follow your course records. The department notice board has the final word if anything changes.
                </InfoTip>
              </p>
            </>
          </Card>
          <div className={s.right}>
            {plan === 'ready' ? (
              <KaiInsight
                headingLevel={2}
                source="your revision plan · My Study Plan"
                title={`${planTasks.length} revision tasks saved in My Study Plan`}
                body={nextTask ? `Next: ${nextTask.title} · ${dayLabel(nextTask.iso)}` : 'All revision tasks are done.'}
                action={{ label: 'Open my revision plan', kind: 'plain', to: '/student/study-plan' }}
                secondaryAction={{ label: 'Change it with KAI', to: '/student/study-plan/new?goal=midsem&from=exams' }}
              />
            ) : plan === 'draft' ? (
              <KaiInsight
                headingLevel={2}
                source="Study planning with KAI. Not in My Study Plan until you add it."
                title="Your revision plan isn’t finished"
                body={`Started ${draft?.savedAt ?? 'earlier'}`}
                action={{ label: 'Continue with KAI', to: `/student/study-plan/new?draft=${draft?.id}&from=exams` }}
              />
            ) : (
              <KaiInsight
                headingLevel={2}
                source="Your timetable, results and exam dates. Operating Systems and Discrete Mathematics have the most unread material and the lowest quiz scores. KAI can fit revision into your free evenings."
                title="No revision plan yet"
                body="OS and Discrete Maths need the most time."
                action={{ label: 'Make a revision plan', to: '/student/study-plan/new?goal=midsem&from=exams' }}
              />
            )}
            <Card aria-labelledby="ex-cov">
              <CardHeader id="ex-cov" title={`What’s covered · ${paper.title}`} />
              <dl className={s.kv}>
                <div>
                  <dt className="body-sm text-secondary">{cov.units[0]}</dt>
                  <dd className="body-sm text-primary">{cov.units[1]}</dd>
                </div>
                <div>
                  <dt className="body-sm text-secondary">Format</dt>
                  <dd className="body-sm text-primary">{cov.format}</dd>
                </div>
                <div>
                  <dt className="body-sm text-secondary">Allowed</dt>
                  <dd className="body-sm text-primary">{cov.allowed}</dd>
                </div>
              </dl>
              {cov.weakest ? (
                <div className={s.note}>
                  <Icon name="sparkles" size={14} />
                  <p className="body-sm text-primary">Your weakest topic here is {cov.weakest}.</p>
                  <button type="button" className={`label-sm text-link ${s.link}`} onClick={() => (paper.id === 'os' ? setPaperOpen(true) : ask(`Quiz me on ${cov.weakest?.split(' (')[0]} for ${paper.title}`))}>
                    Practise it
                  </button>
                </div>
              ) : (
                <KaiNote source="From the published syllabus and your quiz scores">No weak spots flagged for this paper yet.</KaiNote>
              )}
            </Card>
            {paperStarted && (
              <KaiNote
                source="Practice only · not graded"
                actions={
                  <Button size="sm" onClick={() => ask('Show my Operating Systems practice paper')}>
                    Open
                  </Button>
                }
              >
                Practice paper is in your study kit
              </KaiNote>
            )}
          </div>
        </div>
      )}
      <KaiTaskPanel
        open={paperOpen}
        onClose={() => setPaperOpen(false)}
        context="Exams · uses the syllabus, your quizzes and past papers"
        command="Make me a practice paper for Operating Systems."
        steps={[{ text: 'Used units 1 to 4 from the published syllabus' }, { text: 'Built questions from Quizzes 1 to 3 and Week 1 to 7 notes' }, { text: 'Gave deadlocks extra weight: your weakest topic' }]}
        resultTitle="Practice paper · 50 marks · 90 minutes"
        resultIcon="quiz"
        rows={[
          { label: 'Section A', value: '5 short answers · 2 marks each' },
          { label: 'Section B', value: '3 long answers · 40 marks · 1 on deadlocks' },
          { label: 'After you finish', value: 'Each answer explained with its source' },
        ]}
        confirmLabel="Start practice paper"
        onConfirm={confirmPaper}
        editLabel="Download PDF"
        onEdit={() => {
          setPaperOpen(false);
          setToast({ message: 'Practice paper PDF downloaded' });
        }}
        footnote="Practice only. Not graded."
      />
      {toast && (
        <Toast
          tone="success"
          message={toast.message}
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => {
                    toast.undo?.();
                    setToast(null);
                  },
                }
              : undefined
          }
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}

/** Registration (Ken42 · My exams › Registration): every paper this cycle, attempt, fee and status. Window closed, so read-only. */
function RegistrationTab() {
  return (
    <Card aria-labelledby="ex-reg">
      <div className={s.headRow}>
        <h2 id="ex-reg" className="heading-sm text-primary">
          Mid-sem registration
        </h2>
        <span className={s.inline}>
          <Badge tone="neutral">Closed 16 Nov</Badge>
          <InfoTip label="Missed a paper?" size={14}>
            Registration for this cycle is closed. For a supplementary or improvement attempt, raise a request with the exam office from Get help.
          </InfoTip>
        </span>
      </div>
      <table className={s.table}>
        <thead>
          <tr>
            <th className="caption-overline text-tertiary">Paper</th>
            <th className="caption-overline text-tertiary">Type</th>
            <th className="caption-overline text-tertiary">Attempt</th>
            <th className="caption-overline text-tertiary">Fee</th>
            <th className="caption-overline text-tertiary">Status</th>
          </tr>
        </thead>
        <tbody>
          {examPapers.map((p) => (
            <tr key={p.id}>
              <td>
                <span className={s.stack}>
                  <span className="label-md text-primary">{p.title}</span>
                  <span className="body-xs text-tertiary">{p.code}</span>
                </span>
              </td>
              <td>
                <Badge tone={p.type === 'Lab exam' ? 'success' : 'neutral'}>{p.type}</Badge>
              </td>
              <td className="body-sm text-primary">Regular</td>
              <td className="body-sm text-secondary">No fee</td>
              <td>
                <Badge tone="success">Registered</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}

/** Schedule (Ken42 · My exams › Schedule): month calendar plus the day-by-day list. */
function ScheduleTab({ selected, onPick }: { selected: string; onPick: (id: string) => void }) {
  return (
    <div className={s.columns}>
      <Card aria-labelledby="ex-cal" className={s.left}>
        <div className={s.headRow}>
          <h2 id="ex-cal" className="heading-sm text-primary">
            December 2026
          </h2>
          <span className="body-xs text-tertiary">
            {examPapers.length} papers · {hours}
          </span>
        </div>
        <MonthGrid selected={selected} onPick={onPick} />
      </Card>
      <Card aria-labelledby="ex-days" className={s.right}>
        <h2 id="ex-days" className="heading-sm text-primary">
          Day by day
        </h2>
        <ul className={s.dayList}>
          {examPapers.map((p) => (
            <li key={p.id} className={p.id === selected ? s.dayOn : undefined}>
              <button type="button" className={s.dayRow} onClick={() => onPick(p.id)}>
                <span className={s.dayDate}>
                  <span className="label-md text-primary">{p.day}</span>
                  <span className="caption-overline text-tertiary">Dec</span>
                </span>
                <span className={s.stack}>
                  <span className="label-md text-primary">{p.short}</span>
                  <span className="body-xs text-tertiary">
                    {p.time} · {p.minutes} min
                  </span>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
}

/** Hall ticket (Ken42 · My exams › Hall ticket): ticket number, candidate, centre and seat per paper. */
function HallTicketTab({ onDownload }: { onDownload: () => void }) {
  return (
    <Card aria-labelledby="ex-ticket">
      <div className={s.headRow}>
        <h2 id="ex-ticket" className="heading-sm text-primary">
          Hall ticket · Semester 6 mid-sems
        </h2>
        <span className={s.inline}>
          <Badge tone="success">Ready</Badge>
          <Button size="sm" icon="download" onClick={onDownload}>
            Download
          </Button>
        </span>
      </div>
      <div className={s.ticket}>
        <span className={s.ticketPhoto} aria-hidden="true">
          AR
        </span>
        <dl className={s.ticketFacts}>
          {[
            ['Ticket no.', HALL_TICKET],
            ['Name', 'Arjun R'],
            ['Roll no.', 'CS23-018'],
            ['Programme', 'B.Tech CS · Semester 6'],
            ['Centre', 'Exam Hall A · CS Block'],
            ['Report by', '30 min before each paper'],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="caption-overline text-tertiary">{k}</dt>
              <dd className="label-md text-primary">{v}</dd>
            </div>
          ))}
        </dl>
        <figure className={s.ticketQr}>
          <QrCode value={HALL_TICKET} size={112} label={`Hall ticket QR code ${HALL_TICKET}`} />
          <figcaption className="body-xs text-tertiary">Show at the exam hall</figcaption>
        </figure>
      </div>
      <table className={s.table}>
        <thead>
          <tr>
            <th className="caption-overline text-tertiary">Date and time</th>
            <th className="caption-overline text-tertiary">Paper</th>
            <th className="caption-overline text-tertiary">Room</th>
            <th className="caption-overline text-tertiary">Seat</th>
          </tr>
        </thead>
        <tbody>
          {examPapers.map((p, i) => (
            <tr key={p.id}>
              <td>
                <span className={s.stack}>
                  <span className="body-sm text-primary">{p.date}</span>
                  <span className="body-xs text-tertiary">{p.time}</span>
                </span>
              </td>
              <td>
                <span className={s.stack}>
                  <span className="label-md text-primary">{p.title}</span>
                  <span className="body-xs text-tertiary">
                    {p.code} · {p.type}
                  </span>
                </span>
              </td>
              <td className="body-sm text-primary">{p.type === 'Lab exam' ? 'Lab 3' : 'EH-A'}</td>
              <td className="label-md text-primary tabular">{p.type === 'Lab exam' ? `PC-${12 + i}` : seat(i)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={`body-xs text-tertiary ${s.foot} ${s.inline}`}>
        Bring this and your college ID
        <InfoTip label="Exam-day rules" size={14}>
          Phones and smartwatches stay in your bag at the front. Only a non-programmable calculator is allowed where the paper says so.
        </InfoTip>
      </p>
    </Card>
  );
}

/** December 2026, drawn with the Timetable month styles so every calendar looks the same. */
const MONTH_ISO = '2026-12';
function MonthGrid({ selected, onPick }: { selected: string; onPick: (id: string) => void }) {
  const weeks = monthWeeks(2026, 11);
  return (
    <div className={t.month} role="grid" aria-label="December 2026">
      <div className={t.monthHead} role="row">
        <span className={t.weekCol} aria-hidden="true" />
        {WEEKDAYS.map((d) => (
          <span key={d} role="columnheader" className={`caption-overline ${d === 'Sat' || d === 'Sun' ? 'text-tertiary' : 'text-secondary'}`}>
            {d}
          </span>
        ))}
      </div>
      {weeks.map((w, i) => {
        const firstIso = w.find(Boolean) as string;
        return (
          <div key={i} className={t.monthRow} role="row">
            <span className={`caption-overline text-tertiary ${t.weekCol}`}>W{weekNo(firstIso)}</span>
            {w.map((iso, j) => {
              if (!iso) return <span key={j} className={`${t.monthCell} ${t.monthCellOut}`} role="gridcell" />;
              const d = dateOf(iso).getDate();
              const today = iso === CAL_TODAY;
              const ps = examPapers.filter((x) => x.day === d && iso.startsWith(MONTH_ISO));
              const on = ps.some((x) => x.id === selected);
              return (
                <div key={iso} role="gridcell" className={`${t.monthCell} ${today ? t.monthToday : ''} ${ps.length && !today ? s.examCell : ''} ${on && !today ? s.pickedCell : ''}`}>
                  <span className={`label-sm tabular ${t.monthDate}`}>
                    <span className={t.monthNum}>{d}</span>
                    {ps.length > 0 && <span className="body-xs text-tertiary tabular">{ps.length}</span>}
                  </span>
                  {ps.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      aria-pressed={p.id === selected}
                      aria-label={`${p.date}: ${p.title} ${p.type}, ${p.time}`}
                      className={`body-xs ${t.monthEvent} ${t.catExam}`}
                      onClick={() => onPick(p.id)}
                      title={`${p.time} ${p.title}`}
                    >
                      {p.short} · {p.code}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

/** S06.1 Study planner (177:3566). */
function StudyPlanner({ onBack }: { onBack: () => void }) {
  usePageBreadcrumb('Exams / Study plan');
  useKaiLauncher(PLANNER_LAUNCHER);
  const { ask } = useKai();
  const [added, setAdded] = useState(false);
  const [taskOpen, setTaskOpen] = useState(false);
  const [version, setVersion] = useState(1);
  const [regen, setRegen] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const blocks = studyWeek.reduce((n, d) => n + d.blocks.filter((b) => !b.free).length, 0);

  const add = () => {
    setTaskOpen(false);
    setAdded(true);
    setToast({ message: `${blocks} study blocks added to your timetable`, undo: () => setAdded(false) });
  };
  const onAsk = (q: string) => (/add the plan/i.test(q) ? setTaskOpen(true) : ask(q));

  return (
    <div className={s.page}>
      <PageHeader
        title="Mid-sem study plan"
        subtitle={`12 days · built from your timetable, syllabus coverage and quiz scores${version > 1 ? ` · version ${version}` : ''}`}
        actions={
          <>
            <Button variant="ai" icon="refresh" onClick={() => setRegen(true)}>
              Regenerate with KAI
            </Button>
            <Button variant="primary" icon={added ? 'check' : 'calendar'} disabled={added} onClick={() => setTaskOpen(true)}>
              {added ? 'Added to timetable' : 'Add to timetable'}
            </Button>
          </>
        }
      />
      <KaiChat
        open={regen}
        onClose={() => setRegen(false)}
        title="Regenerate the mid-sem study plan"
        context="Exams · uses your timetable, syllabus coverage and quiz scores"
        intro={`This is version ${version} of your 12-day plan. Tell me what should change and I’ll rebuild it. Your timetable doesn’t change until you add the plan.`}
        steps={[
          {
            id: 'change',
            ask: 'What should change?',
            label: 'Changes',
            multi: true,
            options: [
              { value: 'scores', label: 'Use my latest quiz scores', hint: 'Re-weights subjects by your newest marks' },
              { value: 'sunday', label: 'Keep Sunday free' },
              { value: 'dm', label: 'More time for Discrete Mathematics' },
              { value: 'swap', label: 'Swap Thursday and Friday' },
            ],
            suggest: ['scores'],
            why: 'You had 2 new quiz marks since this plan was built.',
          },
        ]}
        working={(a) => [
          'Read your timetable and free evenings',
          ...(a.change ?? []).map(
            (c) => `Applied: ${({ scores: 'Use my latest quiz scores', sunday: 'Keep Sunday free', dm: 'More time for Discrete Mathematics', swap: 'Swap Thursday and Friday' } as Record<string, string>)[c] ?? c}`,
          ),
          'Checked coverage of every unit before the first paper',
        ]}
        resultTitle={`Version ${version + 1} · 12 days`}
        renderResult={(a) => (
          <ul className={s.chatList}>
            <li className="body-sm text-primary">{blocks} study blocks across 12 days, around your classes</li>
            {(a.change ?? []).includes('scores') && <li className="body-sm text-primary">Operating Systems and Discrete Mathematics keep the most time: lowest quiz scores</li>}
            {(a.change ?? []).includes('sunday') && <li className="body-sm text-primary">Sundays left free; their blocks moved to weekday evenings</li>}
            {(a.change ?? []).includes('dm') && <li className="body-sm text-primary">Discrete Mathematics gets 2 extra blocks</li>}
            {(a.change ?? []).includes('swap') && <li className="body-sm text-primary">Thursday and Friday swapped</li>}
            <li className="body-sm text-secondary">Every unit is covered before its paper</li>
          </ul>
        )}
        followUps={[
          { label: 'Explain choices', reply: 'Subjects with the most unread material and the lowest quiz scores get the most time. Each day keeps at least one free evening, and nothing is planned during classes.' },
        ]}
        confirmLabel={`Use version ${version + 1}`}
        onConfirm={() => {
          setRegen(false);
          setVersion((v) => v + 1);
          setAdded(false);
          setToast({ message: `Plan rebuilt · version ${version + 1}. Your timetable has not changed.` });
        }}
        footnote="Timetable unchanged until you add it."
      />
      <KaiPromptBar topic="your study plan" onAsk={onAsk} prompts={['Can I swap Thursday and Friday?', 'Am I on track for Discrete Mathematics?', { label: 'Add the plan to my timetable', kind: 'draft' }]} />
      <div className={s.columns}>
        <Card aria-labelledby="sp-week" className={s.left}>
          <div className={s.headRow}>
            <h2 id="sp-week" className="heading-sm text-primary">
              This week
            </h2>
            <button type="button" className={`label-sm text-link ${s.link}`} onClick={onBack}>
              Back to exams
            </button>
          </div>
          {studyWeek.map((d) => (
            <section key={d.day} className={s.day} aria-label={d.day}>
              <h3 className="label-md text-primary">{d.day}</h3>
              {d.blocks.map((b) =>
                b.free ? (
                  <div key={b.time} className={`${s.block} ${s.free}`}>
                    <span className={`body-xs text-tertiary ${s.time}`}>{b.time}</span>
                    <span className="body-sm text-primary">{b.title}</span>
                  </div>
                ) : (
                  <button key={b.time} type="button" className={s.block} onClick={() => ask(`Help me with my study block: ${b.title}`)}>
                    <span className={`body-sm text-link ${s.time}`}>{b.time}</span>
                    <span className={s.stack}>
                      <span className="label-md text-primary">{b.title}</span>
                      <span className="body-xs text-secondary">{b.meta}</span>
                    </span>
                  </button>
                ),
              )}
            </section>
          ))}
        </Card>
        <div className={s.right}>
          <Card aria-labelledby="sp-ready">
            <CardHeader id="sp-ready" title="Readiness by subject" />
            <ul className={s.readyList}>
              {readiness.map((r) => (
                <li key={r.subject} className={s.ready}>
                  <div>
                    <span className="body-sm text-primary">{r.subject}</span>
                    <span className="body-xs text-secondary tabular">{r.value}%</span>
                  </div>
                  <Progress value={r.value} tone={r.value < 50 ? 'warning' : r.value >= 80 ? 'success' : 'neutral'} label={`${r.subject} readiness`} />
                </li>
              ))}
            </ul>
            <p className="body-xs text-tertiary" style={{ margin: 0 }}>
              Readiness = material you’ve opened plus quiz scores. It’s a guide for planning, not a prediction of your marks.
            </p>
          </Card>
          <KaiNote source="Move any block and KAI rebalances the rest.">Saturday and Tuesday evenings kept free.</KaiNote>
        </div>
      </div>
      <KaiTaskPanel
        open={taskOpen}
        onClose={() => setTaskOpen(false)}
        context="Exams · uses your timetable and study plan"
        command="Add the study plan to my timetable."
        steps={[{ text: 'Checked each block against your classes and labs' }, { text: 'Kept Saturday and Tuesday evenings free' }, { text: 'Set a reminder 15 minutes before each block' }]}
        resultTitle={`${blocks} study blocks this week`}
        resultIcon="calendar"
        rows={studyWeek.flatMap((d) => d.blocks.filter((b) => !b.free).map((b) => ({ label: `${d.day.split(' ').slice(0, 2).join(' ')} ${b.time}`, value: b.title })))}
        confirmLabel="Add all to my timetable"
        onConfirm={add}
        footnote="Nothing is added until you confirm. You can move any block later."
      />
      {toast && (
        <Toast
          tone="success"
          message={toast.message}
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => {
                    toast.undo?.();
                    setToast(null);
                  },
                }
              : undefined
          }
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
