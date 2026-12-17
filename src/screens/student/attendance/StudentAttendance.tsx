import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon } from '@/components/Icon';
import { Badge, Progress } from '@/components/primitives';
import { Card, CardHeader, StatStrip } from '@/components/composites';
import { InfoTip, KaiPromptBar, PageHeader, SelectField, Tabs, Toast } from '@/components/controls';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { studentCourses } from '@/data/student/courses.sample';
import { GUIDE, canMiss, needInRow, osUpcoming, overall, recentSessions, type PlanClass } from '@/data/student/attendance.sample';
import { AcademicsTabs } from '../shared/AcademicsTabs';
import { KaiChat } from '@/screens/student/kai/KaiChat';
import { getLeaves } from '@/data/student/attendanceLog.sample';
import { CalendarView, LeaveTab } from './AttendanceViews';
import s from './attendance.module.css';

const p1 = (a: number, h: number) => (a / h) * 100;
const f1 = (a: number, h: number) => `${p1(a, h).toFixed(1)}%`;
const DUTY_DRAFT = 'Draft a duty leave request for the debate';
const LAUNCHER = { context: 'About your attendance', suggestions: ['If I miss Friday, where does Operating Systems land?', 'How many classes can I miss in each course?'] as [string, string] };
const PLAN_LAUNCHER = { context: 'About this plan', suggestions: ['What if I also miss Monday?', 'When do I get back above 75%?'] as [string, string] };
type ToastState = { message: string; undo?: () => void } | null;

const DUTY_FORM = '/student/attendance/leave/new?kai=duty';
const pendingDuty = () => getLeaves().some((l) => l.type === 'Duty / OD' && l.status === 'Pending');

function useToast() {
  const [toast, setToast] = useState<ToastState>(null);
  const closeToast = useCallback(() => setToast(null), []);
  return { toast, setToast, closeToast };
}

type TabId = 'overview' | 'calendar' | 'leave';
const TABS: { id: TabId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'leave', label: 'Leave' },
];

export function StudentAttendance() {
  const [params] = useSearchParams();
  return params.get('view') === 'planner' ? <AttendancePlanner /> : <AttendanceOverview />;
}

/** S03 Attendance (176:2160) */
function AttendanceOverview() {
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const duty = useToast();
  // Old Week and Date-wise links open the Calendar
  const rawTab = params.get('tab') === 'week' || params.get('tab') === 'date' ? 'calendar' : params.get('tab');
  const tab = (TABS.find((t) => t.id === rawTab)?.id ?? 'overview') as TabId;
  const dutySent = pendingDuty();
  const [planChat, setPlanChat] = useState(() => params.get('kai') === 'plan');
  const kaiParam = params.get('kai');
  useEffect(() => {
    if (kaiParam === 'plan') setPlanChat(true);
  }, [kaiParam]);
  const closePlan = () => {
    setPlanChat(false);
    if (params.get('kai')) setParams({}, { replace: true });
  };
  const planOf = (a: Record<string, string[]>) => {
    const course = studentCourses.find((c) => c.id === (a.course?.[0] ?? 'cs-602')) ?? studentCourses[0];
    const classes = upcomingFor(course.id);
    const miss = (a[`miss-${course.id}`] ?? []).filter((x) => x !== 'none');
    const attended = course.attended + classes.length - miss.length;
    const held = course.held + classes.length;
    return { course, classes, miss, attended, held, v: p1(attended, held), last: classes[classes.length - 1].day };
  };
  const [allSessions, setAllSessions] = useState(false);
  const below = studentCourses.filter((c) => p1(c.attended, c.held) < GUIDE);
  const onAsk = (q: string) => (q === DUTY_DRAFT ? navigate(DUTY_FORM) : ask(q));
  const sessions = allSessions ? recentSessions : recentSessions.slice(0, 4);
  const closeToast = duty.closeToast;
  const goTab = (id: TabId) => setParams(id === 'overview' ? {} : { tab: id });
  useEffect(() => {
    const m = (location.state as { toast?: string } | null)?.toast;
    if (m) {
      duty.setToast({ message: m });
      navigate(location.pathname + location.search, { replace: true, state: null });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  return (
    <div className={s.page}>
      <PageHeader
        title="Attendance"
        actions={
          <>
            <Button variant="primary" icon="calendar" to="/student/attendance/leave/new">
              Apply for leave
            </Button>
            {tab === 'leave' ? (
              <Button variant="ai" icon="sparkles" to={DUTY_FORM}>
                Apply for leave with KAI
              </Button>
            ) : (
              <Button variant="ai" icon="sparkles" onClick={() => setPlanChat(true)}>
                Plan my attendance with KAI
              </Button>
            )}
          </>
        }
      />
      {tab === 'overview' && (
        <KaiPromptBar topic="attendance" onAsk={onAsk} prompts={['If I miss Friday, where does Operating Systems land?', 'How many classes can I miss in each course?', { label: DUTY_DRAFT, kind: 'draft' }]} />
      )}
      <AcademicsTabs current="attendance" />
      <Tabs label="Attendance views" items={TABS} value={tab} onChange={goTab} />
      {tab === 'calendar' && <CalendarView />}
      {tab === 'leave' && <LeaveTab />}
      {tab === 'overview' && (
        <>
          <StatStrip
            label="Attendance this term"
            variant="compact"
            stats={[
              { label: 'Overall', value: `${Math.round(p1(overall.attended, overall.held))}%`, bar: p1(overall.attended, overall.held), tone: 'success', meta: `${overall.attended} of ${overall.held} classes` },
              { label: 'Buffer', value: `${canMiss(overall.attended, overall.held)} classes`, meta: 'above 75% overall' },
              { label: 'Below 75%', value: `${below.length} ${below.length === 1 ? 'course' : 'courses'}`, meta: below.map((c) => c.title).join(', '), tone: 'warning' },
              { label: 'Leave', value: '1 day', meta: dutySent ? 'approved · 1 duty leave pending' : 'approved this term' },
            ]}
          />
          <div className={s.columns}>
            <div className={s.left}>
              <div className={s.note}>
                <Icon name="sparkles" size={14} />
                <p className="body-sm text-primary">{dutySent ? 'Duty leave for Fri 4 Dec is with Dr. Rao' : 'Operating Systems 71.4%: attend next 4'}</p>
                <button type="button" className={`label-sm ${s.linkBtn}`} onClick={() => setParams({ view: 'planner' })}>
                  Open planner
                </button>
              </div>
              <Card>
                <CardHeader
                  title={
                    <>
                      By course <InfoTip>75% is a planning guide. Your department handbook sets the official rule.</InfoTip>
                    </>
                  }
                />
                <table className={s.table}>
                  <thead>
                    <tr className="caption-overline text-tertiary">
                      <th>Course</th>
                      <th>Present / held</th>
                      <th>Attendance</th>
                      <th>Plan</th>
                      <th>
                        <span className="visually-hidden">History</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentCourses.map((c) => {
                      const low = p1(c.attended, c.held) < GUIDE;
                      return (
                        <tr key={c.id}>
                          <td>
                            <div className={s.courseCell}>
                              <span className="label-md text-primary">{c.title}</span>
                              <span className="body-xs text-tertiary">{c.code}</span>
                            </div>
                          </td>
                          <td className="body-sm text-primary tabular">
                            {c.attended} / {c.held}
                          </td>
                          <td>
                            <div className={s.bar}>
                              <Progress value={p1(c.attended, c.held)} tone={low ? 'warning' : 'neutral'} width={80} label={`${c.title} attendance`} />
                              <span className={`body-sm tabular ${low ? 'text-warning' : 'text-primary'}`}>{f1(c.attended, c.held)}</span>
                            </div>
                          </td>
                          <td>
                            {low && dutySent ? (
                              <Badge tone="info">Duty leave pending</Badge>
                            ) : low ? (
                              <Badge tone="warning">Need {needInRow(c.attended, c.held)} in a row</Badge>
                            ) : (
                              <Badge>Can miss {canMiss(c.attended, c.held)}</Badge>
                            )}
                          </td>
                          <td>
                            <button type="button" className={`label-sm ${s.linkBtn}`} onClick={() => setParams({ tab: 'calendar' })}>
                              History
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </Card>
            </div>
            <div className={s.right}>
              <Card>
                <div className={s.whatIf}>
                  <CardHeader title="What if…" />
                  <button type="button" className={s.linkBtn} onClick={() => ask('If I miss Friday, where does Operating Systems land?')}>
                    <div className={s.scenario}>
                      <p className="body-sm text-primary">I miss Friday’s Operating Systems class</p>
                      <p className="label-md text-danger">71.4% → {f1(20, 29)}</p>
                    </div>
                  </button>
                  <button type="button" className={s.linkBtn} onClick={() => setParams({ view: 'planner' })}>
                    <div className={s.scenario}>
                      <p className="body-sm text-primary">I attend all 6 classes before Fri 4 Dec</p>
                      <p className="label-md text-success">71.4% → {f1(26, 34)}</p>
                    </div>
                  </button>
                  <button type="button" className={s.linkBtn} onClick={() => ask('What happens if I take leave on Mon 7 Dec?')}>
                    <div className={s.scenario}>
                      <p className="body-sm text-primary">I take leave on Mon 7 Dec (2 classes)</p>
                      <p className="label-md text-primary">82% overall → {f1(139, 172)}</p>
                    </div>
                  </button>
                </div>
              </Card>
              <Card>
                <div className={s.whatIf}>
                  <div className={s.row}>
                    <h2 className="heading-sm text-primary">Recent sessions</h2>
                    <button type="button" className={`label-sm ${s.linkBtn}`} onClick={() => setAllSessions((v) => !v)}>
                      {allSessions ? 'Show fewer' : 'All 170'}
                    </button>
                  </div>
                  <div>
                    {sessions.map((r, i) => (
                      <div key={i} className={s.session}>
                        <div className={s.grow}>
                          <span className="label-md text-primary">{r.course}</span>
                          <span className="body-xs text-tertiary">{r.when}</span>
                        </div>
                        <Badge tone={r.status === 'Absent' ? 'danger' : 'success'}>{r.status}</Badge>
                      </div>
                    ))}
                  </div>
                  <button type="button" className={`label-sm ${s.linkBtn} ${s.wrong}`} onClick={() => ask('Something looks wrong in my attendance record. Help me raise it.')}>
                    <Icon name="alert" size={14} /> Something looks wrong? Raise it with KAI
                  </button>
                </div>
              </Card>
            </div>
          </div>
        </>
      )}
      <KaiChat
        open={planChat}
        onClose={closePlan}
        title="Plan my attendance"
        context="Attendance · uses your recorded sessions, timetable and Events"
        intro="Let’s plan the next two weeks. Tell me which course and which classes you might miss, and I’ll show where your attendance lands before you decide. 75% is a planning guide; your department handbook sets the official rule."
        pulled={{ lead: 'Where you are now:', bullets: studentCourses.map((c) => `${c.title}: ${f1(c.attended, c.held)}${p1(c.attended, c.held) < GUIDE ? ' · below 75%' : ''}`) }}
        steps={[
          {
            id: 'course',
            ask: 'Which course should we plan?',
            label: 'Course',
            options: studentCourses.map((c) => ({ value: c.id, label: c.title, hint: f1(c.attended, c.held) })),
            suggest: [below[0]?.id ?? studentCourses[0].id],
            why: below.length ? `${below[0].title} is the only course below 75%.` : undefined,
          },
          ...studentCourses.map((c) => ({
            id: `miss-${c.id}`,
            ask: 'Which upcoming classes might you miss? Pick any, or none.',
            label: 'Might miss',
            multi: true,
            when: (a: Record<string, string[]>) => (a.course?.[0] ?? '') === c.id,
            options: [...upcomingFor(c.id).map((x) => ({ value: x.id, label: x.day, hint: x.note ?? x.meta })), { value: 'none', label: 'None, I’ll attend all' }],
            suggest: c.id === 'cs-602' ? ['fri27'] : ['none'],
            why: c.id === 'cs-602' ? 'Your Events show the inter-college debate on Friday afternoon.' : undefined,
          })),
        ]}
        working={(a) => {
          const p = planOf(a);
          return [
            `Read ${p.course.held} recorded ${p.course.title} sessions`,
            `Counted ${p.classes.length} upcoming classes to ${p.last}`,
            p.v >= GUIDE ? 'Worked out your attendance: at or above 75%' : { text: 'Worked out your attendance: still below 75%', warn: true },
          ];
        }}
        resultTitle="If you follow this plan"
        renderResult={(a) => {
          const p = planOf(a);
          const ok = p.v >= GUIDE;
          return (
            <div className={s.summary}>
              <div className={s.big}>
                <span className={`heading-xl ${ok ? 'text-success' : 'text-warning'}`}>{p.v.toFixed(1)}%</span>
                <span className="body-xs text-secondary">
                  by {p.last} · {ok ? 'at or above 75%' : 'still below 75%'}
                </span>
              </div>
              <Progress value={p.v} tone={ok ? 'success' : 'warning'} label="Projected attendance" />
              <div className={s.row}>
                <span className="body-sm text-secondary">Classes attended</span>
                <span className="label-md text-primary tabular">
                  {p.attended} of {p.held}
                </span>
              </div>
              {p.miss.length > 0 && (
                <div className={s.row}>
                  <span className="body-sm text-secondary">Missing</span>
                  <span className="label-md text-warning">
                    {p.classes
                      .filter((x) => p.miss.includes(x.id))
                      .map((x) => x.day)
                      .join(', ')}
                  </span>
                </div>
              )}
            </div>
          );
        }}
        followUps={[
          {
            label: 'When do I get back above 75%?',
            reply: (a) => {
              const p = planOf(a);
              const n = needInRow(p.course.attended, p.course.held);
              return n
                ? `Attend ${n} ${p.course.title} classes in a row without a miss and you are back at 75%.`
                : `${p.course.title} is already at or above 75%. You have a buffer of ${canMiss(p.course.attended, p.course.held)} classes.`;
            },
          },
          {
            label: 'Ask about duty leave',
            reply: 'Duty leave is for university events like the inter-college debate. If Dr. Rao approves it, the class doesn’t count as an absence. Use “Apply for leave” at the top of Attendance and I’ll draft it.',
          },
        ]}
        confirmLabel={(a) => `Set reminders for ${planOf(a).classes.length - planOf(a).miss.length} classes`}
        confirmIcon="bell"
        onConfirm={(a) => {
          const p = planOf(a);
          closePlan();
          duty.setToast({ message: `Reminders set for ${p.classes.length - p.miss.length} ${p.course.title} classes` });
        }}
        secondary={{ label: 'Open the what-if planner', icon: 'calendar', onClick: () => setParams({ view: 'planner' }) }}
        footnote="Reminders only. Nothing about your attendance record changes."
      />
      {duty.toast && <Toast tone="success" message={duty.toast.message} onClose={closeToast} action={duty.toast.undo ? { label: 'Undo', onClick: duty.toast.undo } : undefined} />}
    </div>
  );
}

/** Generic upcoming classes for courses other than OS (the frame only shows OS). */
function upcomingFor(id: string): PlanClass[] {
  if (id === 'cs-602') return osUpcoming;
  return ['Thu 3 Dec', 'Mon 7 Dec', 'Tue 8 Dec', 'Thu 3 Dec'].map((d, i) => ({ id: `${id}-${i}`, day: d, meta: '09:00 · lecture' }));
}

/** S03.1 What-if planner (176:2555) */
function AttendancePlanner() {
  usePageBreadcrumb('Attendance / Planner');
  useKaiLauncher(PLAN_LAUNCHER);
  const { ask } = useKai();
  const navigate = useNavigate();
  const duty = useToast();
  const dutySent = pendingDuty();
  const [courseId, setCourseId] = useState('cs-602');
  const course = studentCourses.find((c) => c.id === courseId)!;
  const classes = useMemo(() => upcomingFor(courseId), [courseId]);
  const [skipped, setSkipped] = useState<Set<string>>(new Set(['fri27']));
  const [reminders, setReminders] = useState(false);
  const closeToast = duty.closeToast;

  const toggle = (id: string) =>
    setSkipped((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const changeCourse = (id: string) => {
    setCourseId(id);
    setSkipped(new Set(id === 'cs-602' ? ['fri27'] : []));
  };
  const attend = classes.filter((c) => !skipped.has(c.id)).length;
  const a = course.attended + attend;
  const h = course.held + classes.length;
  const v = p1(a, h);
  const ok = v >= GUIDE;
  const last = classes[classes.length - 1].day;
  const allA = course.attended + classes.length;
  const short = course.title === 'Operating Systems' ? 'OS' : course.title;

  const onAsk = (q: string) => {
    if (q.startsWith('Set reminders')) {
      setReminders(true);
      duty.setToast({ message: `Reminders set for ${attend} ${short} classes`, undo: () => setReminders(false) });
    } else ask(q);
  };

  return (
    <div className={s.page}>
      <PageHeader title="Attendance planner" actions={<SelectField label="Course" value={courseId} onChange={changeCourse} options={studentCourses.map((c) => ({ value: c.id, label: c.title }))} />} />
      <KaiPromptBar topic="this plan" onAsk={onAsk} prompts={['What if I also miss Monday?', 'When do I get back above 75%?', { label: `Set reminders for every ${short} class`, kind: 'draft' }]} />
      <div className={s.plannerCols}>
        <Card>
          <CardHeader title={`Upcoming ${course.title} classes`} />
          <ul className={s.classList}>
            {classes.map((c) => {
              const going = !skipped.has(c.id);
              return (
                <li key={c.id}>
                  <label className={`${s.classRow} ${!going ? s.miss : ''}`}>
                    <Checkbox checked={going} onChange={() => toggle(c.id)} aria-label={`Attend ${c.day}`} />
                    <span className={s.grow}>
                      <span className="label-md text-primary">{c.day}</span>
                      <span className="body-xs text-secondary">{c.meta}</span>
                      {c.note && !going && <span className="body-xs text-warning">{c.note}</span>}
                    </span>
                    {going ? <Badge tone="success">Attend</Badge> : <span className="label-sm text-warning">Miss</span>}
                  </label>
                </li>
              );
            })}
          </ul>
        </Card>
        <div className={s.right}>
          <Card>
            <div className={s.summary}>
              <h2 className="heading-sm text-primary">If you follow this plan</h2>
              <div className={s.big}>
                <span className={`heading-xl ${ok ? 'text-success' : 'text-warning'}`}>{v.toFixed(1)}%</span>
                <span className="body-xs text-secondary">
                  by {last} · {ok ? 'at or above 75%' : 'still below 75%'}
                </span>
              </div>
              <Progress value={v} tone={ok ? 'success' : 'warning'} label="Projected attendance" />
              <div className={`${s.row} body-xs text-tertiary`}>
                <span>Now {f1(course.attended, course.held)}</span>
                <span>Guide 75%</span>
              </div>
              <div className={s.row}>
                <span className="body-sm text-secondary">Classes attended</span>
                <span className="label-md text-primary tabular">
                  {a} of {h}
                </span>
              </div>
              {skipped.size > 0 && (
                <div className={s.row}>
                  <span className="body-sm text-secondary">If you attend every class</span>
                  <span className="label-md text-success">
                    {f1(allA, h)} by {last}
                  </span>
                </div>
              )}
            </div>
          </Card>
          {courseId === 'cs-602' && skipped.has('fri27') && (
            <div className={s.kaiBox}>
              <Icon name="sparkles" size={14} />
              <p className="body-sm text-primary">{dutySent ? 'Duty leave for Friday is with Dr. Rao' : 'Missing Friday’s lab keeps you under 75% until 7 Dec'}</p>
              {!dutySent && (
                <button type="button" className={`label-sm ${s.linkBtn}`} onClick={() => navigate(DUTY_FORM)}>
                  Ask about duty leave
                </button>
              )}
            </div>
          )}
          <Button
            variant="primary"
            icon="bell"
            className={s.full}
            onClick={() => {
              setReminders(true);
              duty.setToast({ message: `Reminders set for ${attend} ${short} classes`, undo: () => setReminders(false) });
            }}
          >
            {reminders ? 'Update class reminders' : 'Set class reminders'}
          </Button>
        </div>
      </div>
      {duty.toast && <Toast tone="success" message={duty.toast.message} onClose={closeToast} action={duty.toast.undo ? { label: 'Undo', onClick: duty.toast.undo } : undefined} />}
    </div>
  );
}
