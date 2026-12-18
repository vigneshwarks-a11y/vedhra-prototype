import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, Progress } from '@/components/primitives';
import { Card } from '@/components/composites';
import { PageHeader, Tabs, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { NEW_GOAL, OverviewGoals } from '@/screens/student/goals/GoalsHub';
import { removal } from '@/screens/student/goals/useGoals';
import { learn } from '@/screens/student/learn/store';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { studentCourses } from '@/data/student/courses.sample';
import { fmtClock, practiceTopics } from '@/data/student/learn.sample';
import { TopicStrengths } from '@/screens/student/learn/PracticeWithKai';
import { useLearn } from '@/screens/student/learn/store';
import { sessionName } from '@/screens/student/learn/StudentSession';
import { useLms } from '@/screens/student/courses/lmsStore';
import { courseSummary } from '@/screens/student/courses/summary';
import { gradeFor } from '@/data/student/courseInsights.sample';
import { StatCard } from '@/screens/student/courses/tabs/CourseHome';
import { GradeDetails } from '@/screens/student/learn/CourseGrades';
import s from '@/screens/student/courses/lms.module.css';
import { GoalToday } from '@/screens/student/timetable/GoalToday';
import pm from './progress.module.css';
import { FocusHero } from './FocusHero';

type Tab = 'overview' | 'course' | 'kai';
const round1 = (n: number) => Math.round(n * 10) / 10;

/** My progress: Overview (all courses + your goals) · By course (marks, insights, gradebook) · KAI practice (ungraded history). Goals live on their own page, /student/goals; old `?tab=goal(s)` links go there and `&setup=1` opens the KAI goal chat. */
export function MyProgress() {
  usePageBreadcrumb('My progress');
  useKaiLauncher({ context: 'About your progress', suggestions: ['Which course needs me most this week?', 'What should I practise next?'] });
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const rawTab = params.get('tab');
  const tab: Tab = rawTab === 'course' || rawTab === 'kai' ? rawTab : 'overview';
  const location = useLocation();
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const courseId = params.get('course') ?? 'cs-601';
  const completed = useLearn((st) => st.completed);
  const position = useLearn((st) => st.position);
  const practice = useLearn((st) => st.practice);
  // A goal removed on its own page comes back here with Undo
  useEffect(() => {
    const removed = (location.state as { removed?: string } | null)?.removed;
    if (!removed || !removal.last) return;
    const r = removal.last;
    setToast({ message: `“${removed}” removed${r.tasks.length ? ` with its ${r.tasks.length} study-plan tasks` : ''}`, undo: () => learn.restoreMyGoal(r) });
    navigate({ search: location.search }, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);
  const attempts = useLms((st) => st.attempts);
  const drafts = useLms((st) => st.drafts);
  const rows = useMemo(() => studentCourses.map((c) => ({ c, sum: courseSummary(c, completed, attempts, drafts) })), [completed, attempts, drafts]);

  const go = (t: Tab, extra?: Record<string, string>) => setParams(t === 'overview' ? {} : { tab: t, ...extra }, { replace: true });

  if (rawTab === 'goal' && params.get('setup') === '1') return <Navigate to={NEW_GOAL} replace />;
  // Goals is its own page now (Plan & Goals › Grade goals); old tab links go there
  if (rawTab === 'goal' || rawTab === 'goals') return <Navigate to="/student/goals" replace state={location.state} />;
  return (
    <div className={s.stack}>
      <PageHeader
        title="My progress"
        subtitle="Learning progress, released marks and your own practice, across this term’s courses"
        actions={
          <>
            <Button icon="chart" to="/student/results">
              Results and CGPA
            </Button>
          </>
        }
      />
      <Tabs<Tab>
        label="My progress sections"
        value={tab}
        onChange={(t) => go(t)}
        items={[
          { id: 'overview', label: 'Overview' },
          { id: 'course', label: 'By course' },
          { id: 'kai', label: 'KAI practice' },
        ]}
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
          onClose={closeToast}
        />
      )}

      {tab === 'overview' && (
        <>
          <FocusHero
            rows={rows}
            onCourse={(id) => setParams({ tab: 'course', course: id }, { replace: true })}
            onPractise={(k) => navigate(`/student/courses/cs-601/practice?topic=${k}`)}
            onAll={() => setParams({ tab: 'course' }, { replace: true })}
          />
          <div className={pm.goalsRow}>
            <div className={pm.mainCol}>
              <OverviewGoals />
              <Card className={s.tableCard} aria-labelledby="mp-courses">
                <div className={s.head}>
                  <h2 id="mp-courses" className="heading-sm text-primary">
                    Courses this term
                  </h2>
                </div>
                <div className={s.tableWrap}>
                  <table className={s.table}>
                    <thead>
                      <tr>
                        <th className="caption-overline text-tertiary">Course</th>
                        <th className="caption-overline text-tertiary">Learning progress</th>
                        <th className="caption-overline text-tertiary">Running total</th>
                        <th className="caption-overline text-tertiary">Next due</th>
                        <th>
                          <span className="visually-hidden">Details</span>
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {rows.map(({ c, sum }) => (
                        <tr key={c.id}>
                          <td>
                            <span className="label-md text-primary">{c.code}</span>
                            <br />
                            <span className="body-xs text-tertiary">{c.title}</span>
                          </td>
                          <td>
                            <span className={s.row} style={{ flexWrap: 'nowrap' }}>
                              <Progress value={sum.learningPct} width={90} label={`${c.title} learning progress`} />
                              <span className="body-xs text-tertiary tabular">{sum.learningPct}%</span>
                            </span>
                          </td>
                          <td className="tabular">
                            <span className="label-md text-primary">{sum.assessed ? `${round1(sum.runningPct)}%` : '—'}</span>
                            <br />
                            <span className="body-xs text-tertiary">{sum.assessed}% assessed</span>
                          </td>
                          <td>
                            {sum.next ? (
                              <>
                                <span className="body-sm text-primary">{sum.next.title.split(' · ')[0]}</span>
                                <br />
                                <span className="body-xs text-tertiary" style={{ whiteSpace: 'nowrap' }}>
                                  {sum.next.meta.split(' · ')[1]?.replace(/^Due /, '') ?? ''}
                                </span>
                              </>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className={s.right}>
                            <Button size="sm" onClick={() => go('course', { course: c.id })}>
                              Details
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </Card>
            </div>
            <GoalToday max={3} />
          </div>
        </>
      )}

      {tab === 'course' && (
        <ByCourse
          courseId={courseId}
          rows={rows}
          setCourse={(id) => setParams({ tab: 'course', course: id }, { replace: true })}
          practise={(k) => navigate(`/student/courses/cs-601/practice?topic=${k}`)}
          resumeAt={(cid, sid, fallback) => position[`${cid}:${sid}`] ?? fallback}
        />
      )}

      {tab === 'kai' && (
        <>
          <div className={s.hero}>
            <span className={s.heroMark} aria-hidden="true">
              <Icon name="sparkles" size={20} />
            </span>
            <span className={s.col} style={{ flex: 1 }}>
              <span className="heading-sm text-primary">Practice with KAI</span>
              <span className="body-sm text-secondary">Ungraded practice</span>
            </span>
            <Button variant="secondary" to="/student/courses/cs-601?tab=quiz&view=practice">
              Open practice
            </Button>
          </div>
          <Card className={s.tableCard} aria-labelledby="mp-hist">
            <div className={s.head}>
              <h2 id="mp-hist" className="heading-sm text-primary">
                Practice history
              </h2>
              <span className="body-xs text-tertiary">
                {practice.length} session{practice.length === 1 ? '' : 's'} across courses
              </span>
            </div>
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th className="caption-overline text-tertiary">Topic</th>
                    <th className="caption-overline text-tertiary">Course</th>
                    <th className="caption-overline text-tertiary">Unit</th>
                    <th className="caption-overline text-tertiary">Score</th>
                    <th className="caption-overline text-tertiary">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {practice.map((h) => (
                    <tr key={h.id}>
                      <td>
                        <Link className="label-md text-link" to={`/student/courses/${h.courseId}/practice?run=${h.id}`}>
                          {practiceTopics.find((t) => t.key === h.topic)?.label ?? 'All topics'}
                        </Link>
                      </td>
                      <td className="body-sm text-primary">{studentCourses.find((c) => c.id === h.courseId)?.code}</td>
                      <td className="body-sm text-primary">Unit {h.unit}</td>
                      <td className="body-sm text-primary tabular">
                        <strong>{Math.round((h.score / h.n) * 100)}%</strong>{' '}
                        <span className="body-xs text-tertiary">
                          {h.score}/{h.n}
                        </span>
                      </td>
                      <td className="body-sm text-primary">{h.when}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

type Row = { c: (typeof studentCourses)[number]; sum: ReturnType<typeof courseSummary> };

/**
 * “What to expect”: KAI’s projected course grade if the student keeps scoring at their running total in what is left,
 * a range (10 points lower to 8 higher in the pending work), and the end-sem mark that moves them up one grade.
 * An estimate only, never shown as an official grade.
 */
const NEXT_AT = [40, 50, 60, 70, 80, 90];
function expectFor(grades: { id: string; weight: number; status: string }[], run: number, assessed: number) {
  if (!assessed) return null;
  const total = grades.reduce((n, g) => n + g.weight, 0) || 100;
  const left = total - assessed;
  const earned = (run / 100) * assessed;
  const at = (p: number) => ((earned + (Math.min(100, Math.max(0, p)) / 100) * left) / total) * 100;
  const mid = grades.find((g) => g.id === 'end' && g.status !== 'released');
  const projected = at(run);
  const next = NEXT_AT.find((n) => n > projected);
  let need = 'Already on course for the top grade';
  if (next !== undefined && mid) {
    const rest = left - mid.weight;
    const pct = (((next / 100) * total - earned - (run / 100) * rest) / mid.weight) * 100;
    need = pct > 100 ? `${gradeFor(next).g} is out of reach through the end-sem alone` : `${Math.max(0, Math.ceil(pct))}% in the end-sem gets you ${gradeFor(next).g}`;
  }
  return { grade: gradeFor(projected).g, low: gradeFor(at(run - 10)).g, high: gradeFor(at(run + 8)).g, need };
}

function ByCourse({
  courseId,
  rows,
  setCourse,
  practise,
  resumeAt,
}: {
  courseId: string;
  rows: Row[];
  setCourse: (id: string) => void;
  practise: (k: string) => void;
  resumeAt: (c: string, s: string, f?: number) => number | undefined;
}) {
  const row = rows.find((r) => r.c.id === courseId) ?? rows[0];
  const { c, sum } = row;
  const released = sum.grades.filter((g) => g.status === 'released' && g.mine !== undefined);
  const pending = sum.grades.filter((g) => g.status === 'open');
  const assigns = released.filter((g) => g.type === 'Assignment' || g.type === 'Quiz');
  const last = assigns.slice(-2);
  const current = sum.sessions.find((x) => x.status === 'progress') ?? sum.sessions.find((x) => x.status === 'todo');
  const at = current ? resumeAt(c.id, current.id, current.resumeAt) : undefined;
  const improving =
    last.length === 2
      ? `${last[1].title.split(' · ')[0]}: ${round1(((last[1].mine ?? 0) / last[1].of) * 100)}% vs ${last[0].title.split(' · ')[0]}: ${round1(((last[0].mine ?? 0) / last[0].of) * 100)}%. One result per unit, so read it as a trend to watch.`
      : 'Not enough released results yet to see a trend.';
  const weak = released.filter((g) => (g.mine ?? 0) / g.of < 0.6);
  const expect = expectFor(sum.grades, sum.runningPct, sum.assessed);

  return (
    <>
      {c.id === 'cs-601' && <TopicStrengths onPractise={practise} readiness />}
      <Tabs<string> label="Course" value={c.id} onChange={setCourse} items={rows.map((r) => ({ id: r.c.id, label: r.c.code }))} />
      <div className={s.stats}>
        <StatCard icon="check" value={`${sum.learningPct}%`} label="Learning progress" meta={`${sum.done} sessions completed`} />
        <StatCard icon="chart" value={sum.assessed ? `${round1(sum.runningPct)}%` : '—'} label="Running total" meta={`Weighted by assessment weight · ${sum.assessed}% of 100% assessed`} />
        <StatCard
          icon="sparkles"
          value={expect ? `${expect.grade} likely` : '—'}
          label="What to expect"
          meta={expect ? `KAI estimate, not your official grade · range ${expect.low} to ${expect.high} · ${expect.need}` : 'KAI needs at least one released result to estimate'}
        />
        <StatCard icon="check" value={String(sum.released.length)} label="Results released" meta={`Released by ${c.faculty}`} />
      </div>
      <Card aria-label="What your results say">
        <div className={s.insights}>
          <div className={s.stack} style={{ gap: 4 }}>
            <p className="label-sm text-secondary">What is improving</p>
            <p className="body-sm text-primary">{improving}</p>
          </div>
          <div className={s.stack} style={{ gap: 4 }}>
            <p className="label-sm text-secondary">What needs attention</p>
            <p className="body-sm text-primary">{weak.length ? `${weak.map((g) => g.title.split(' · ')[0]).join(', ')} below 60%. Review the released answers first.` : 'No released result below 60% so far.'}</p>
          </div>
          <div className={s.stack} style={{ gap: 4 }}>
            <p className="label-sm text-secondary">What we know so far</p>
            <ul className="body-sm text-primary">
              <li>
                <strong>{sum.released.length}</strong> released results
              </li>
              <li>
                <strong>{pending.length}</strong> pending{pending.length ? `: ${pending.map((g) => g.title.split(' · ')[0]).join(', ')}` : ''}
              </li>
            </ul>
          </div>
          <div className={s.stack} style={{ gap: 6 }}>
            <p className="label-sm text-secondary">What to do next</p>
            <Link className={`label-sm ${s.nextLink}`} to={`${NEW_GOAL}?q=${encodeURIComponent(`A in ${c.code}`)}`}>
              <Icon name="plus" size={14} /> New goal for {c.code}
            </Link>
            {current && (
              <Link className={`label-sm ${s.nextLink}`} to={`/student/courses/${c.id}/sessions/${current.id}`}>
                <Icon name="video" size={14} /> {current.recorded && at ? `Watch ${sessionName(current).split(' · ')[0]} from ${fmtClock(at)}` : `Prepare for ${sessionName(current).split(' · ')[0]}`}
              </Link>
            )}
          </div>
        </div>
      </Card>
      {c.id === 'cs-601' && <GradeDetails course={c} />}
      <Card className={s.tableCard} aria-labelledby="mp-gb">
        <div className={s.head}>
          <h2 id="mp-gb" className={`heading-sm text-primary ${s.grow}`}>
            {c.code} gradebook
          </h2>
          <Button size="sm" to={`/student/courses/${c.id}?tab=grades`}>
            Open course grades
          </Button>
        </div>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th className="caption-overline text-tertiary">Item</th>
                <th className="caption-overline text-tertiary">Type</th>
                <th className="caption-overline text-tertiary">Weight</th>
                <th className="caption-overline text-tertiary">Due</th>
                <th className="caption-overline text-tertiary">Your mark</th>
                <th className="caption-overline text-tertiary">Status</th>
              </tr>
            </thead>
            <tbody>
              {sum.grades.map((g) => (
                <tr key={g.id}>
                  <td className="body-sm text-primary">{g.title}</td>
                  <td className="body-sm text-primary">{g.type}</td>
                  <td className="body-sm text-primary tabular">{g.weight}%</td>
                  <td className="body-sm text-primary">{g.due}</td>
                  <td className="body-sm text-primary tabular">
                    {g.status === 'released' && g.mine !== undefined ? (
                      <>
                        <strong>{g.mine}</strong> / {g.of}
                      </>
                    ) : (
                      '—'
                    )}
                  </td>
                  <td>
                    <Badge tone={g.status === 'released' ? 'success' : g.status === 'open' ? 'info' : 'neutral'}>{g.status === 'released' ? 'Released' : g.status === 'open' ? 'Open' : 'Upcoming'}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
