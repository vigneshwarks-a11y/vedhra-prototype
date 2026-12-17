import { useCallback, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PendingView, TodayView, TrendView } from './AttendanceViews';
import { Button } from '@/components/Button';
import { useChartTip } from '@/components/ChartTip';
import { Checkbox } from '@/components/Checkbox';
import { Icon } from '@/components/Icon';
import { Progress } from '@/components/primitives';
import { TextArea, Toast, type KaiPrompt } from '@/components/controls';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { courseOrder, courses, lastSevenDays, type CourseId } from '@/data/attendance.sample';
import { KaiInsight, StatStrip } from '@/components/composites';
import { AttendanceHeader } from './AttendanceChrome';
import { countStatuses, courseStats, pct, useAttendanceState, useCourseParam } from './attendanceStore';
import a from './attendance.module.css';
import s from './AttendanceOverview.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/* KAI prompt bar (Figma 99:12120) */
const PROMPTS: KaiPrompt[] = [
  { label: 'Who is close to the 75% line?', kind: 'ask' },
  { label: 'Draft a note to students below 75%', kind: 'draft' },
  { label: 'If a student misses Friday, where do they land?', kind: 'ask' },
];
const LAUNCHER = {
  context: 'About Attendance',
  suggestions: ['Who is close to the 75% line?', 'Draft a note to students below 75%'] as [string, string],
};

/** Insights dismissed or acted on stay hidden while the app is open (not persisted). */
const hiddenInsights = { dismissed: new Set<CourseId>(), handled: new Set<CourseId>() };

type ToastState = { message: string; undo?: () => void } | null;

/** F03 Attendance · Today / Pending / Trend / Overview (Figma 62:319 is the Overview tab) */
export function AttendanceOverview() {
  const [params] = useSearchParams();
  const view = params.get('view');
  if (view === 'pending') return <PendingView />;
  if (view === 'trend') return <TrendView />;
  if (view === 'overview') return <OverviewTab />;
  return <TodayView />;
}

function OverviewTab() {
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();
  const { course, setCourse, query } = useCourseParam();
  const st = useAttendanceState();
  const stats = useMemo(() => courseStats(course, st), [course, st]);
  const allStats = useMemo(() => courseOrder.map((id) => ({ id, ...courseStats(courses[id], st) })), [st]);

  const [dismissed, setDismissedState] = useState<Set<CourseId>>(() => new Set(hiddenInsights.dismissed));
  const [handled, setHandledState] = useState<Set<CourseId>>(() => new Set(hiddenInsights.handled));
  const setDismissed = (fn: (d: Set<CourseId>) => Set<CourseId>) => setDismissedState((d) => (hiddenInsights.dismissed = fn(d)));
  const setHandled = (fn: (d: Set<CourseId>) => Set<CourseId>) => setHandledState((d) => (hiddenInsights.handled = fn(d)));
  const [draftsOpen, setDraftsOpen] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const insight = course.insight && !dismissed.has(course.id) && !handled.has(course.id) ? course.insight : null;

  const dismiss = () => {
    const id = course.id;
    setDismissed((d) => new Set(d).add(id));
    setToast({
      message: 'Insight hidden for now',
      undo: () => {
        setDismissed((d) => {
          const n = new Set(d);
          n.delete(id);
          return n;
        });
        setToast(null);
      },
    });
  };

  return (
    <>
      <AttendanceHeader view="overview" courseId={course.id} onCourseChange={setCourse} query={query} prompts={PROMPTS} onAsk={ask} />

      <StatStrip
        variant="compact"
        label={`${course.name} attendance summary`}
        stats={[
          { label: 'Students', value: String(course.roster.length) },
          { label: 'Class average', value: pct(stats.average) },
          { label: 'Below 75%', value: String(stats.below.length), tone: stats.below.length ? 'danger' : undefined },
          { label: 'Pending sessions', value: String(stats.pending.length), tone: stats.pending.length ? 'warning' : undefined },
        ]}
      />

      {insight && <KaiInsight headingLevel={2} source={insight.source} title={insight.title} action={{ label: insight.action, onClick: () => setDraftsOpen(true) }} dismissLabel="Not now" onDismiss={dismiss} />}

      <div className={s.columns}>
        <LastSevenDays courseId={course.id} query={query} />
        <section className={s.card} aria-labelledby="att-class-summary">
          <div className={a.twoLine}>
            <h2 id="att-class-summary" className="heading-sm text-primary">
              Class summary
            </h2>
          </div>
          <table className={s.summaryTable}>
            <thead>
              <tr>
                <th scope="col">Course</th>
                <th scope="col" className={s.avgCol}>
                  Avg
                </th>
                <th scope="col" className={s.riskCol}>
                  At risk
                </th>
              </tr>
            </thead>
            <tbody>
              {allStats.map((row) => {
                const c = courses[row.id];
                const avg = row.average ?? 0;
                const selected = row.id === course.id;
                return (
                  <tr key={row.id}>
                    <th scope="row">
                      <button type="button" className={s.rowButton} onClick={() => setCourse(row.id)} aria-pressed={selected} aria-label={`Show ${c.name}`}>
                        <span className="label-md text-primary">{c.name}</span>
                        <span className="body-xs text-secondary">{c.roster.length} students</span>
                      </button>
                    </th>
                    <td className={s.avgCol}>
                      <span className={s.avgCell}>
                        <Progress value={avg * 100} width={120} tone={avg >= 0.85 ? 'success' : avg >= 0.75 ? 'warning' : 'danger'} label={`${c.name} average attendance`} />
                        <span className="label-sm text-primary tabular">{pct(row.average)}</span>
                      </span>
                    </td>
                    <td className={cx(s.riskCol, 'label-md tabular', row.below.length ? 'text-danger' : 'text-secondary')}>{row.below.length}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      </div>

      <div className={s.columns}>
        <section className={s.card} aria-labelledby="att-today">
          <h2 id="att-today" className={cx('heading-sm text-primary', s.iconTitle)}>
            <Icon name="clock" size={16} />
            Today&apos;s sessions
          </h2>
          {course.today.length === 0 ? (
            <p className="body-sm text-secondary">No class for this course today.</p>
          ) : (
            <ul className={s.list}>
              {course.today.map((t) => (
                <li key={t.time} className={s.listRow}>
                  <div className={a.twoLine}>
                    <p className="label-md text-primary">
                      {t.time} · {t.title}
                    </p>
                    <p className="body-xs text-secondary">{t.meta}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className={s.card} aria-labelledby="att-pending">
          <h2 id="att-pending" className={cx('heading-sm text-primary', s.iconTitle)}>
            <Icon name="calendar" size={16} />
            Pending sessions
          </h2>
          {stats.pending.length === 0 ? (
            <p className="body-sm text-secondary">
              All sessions are marked.{' '}
              <Link to={`/attendance/history${query}`} className={cx('label-md', a.textLink)}>
                View history
              </Link>
            </p>
          ) : (
            <ul className={s.list}>
              {stats.pending.map((p) => (
                <li key={p.id} className={s.listRow}>
                  <div className={a.twoLine}>
                    <p className="label-md text-primary">
                      {p.dateLabel} · {p.start}-{p.end}
                    </p>
                    <p className="body-xs text-secondary">
                      {p.kind} · {p.room} · Not marked
                    </p>
                  </div>
                  <Button size="sm" variant="primary" to={`/attendance/mark${query}`}>
                    Mark
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {course.insight && (
        <DraftsPanel
          key={course.id}
          open={draftsOpen}
          courseId={course.id}
          onClose={() => setDraftsOpen(false)}
          onSend={(n) => {
            setDraftsOpen(false);
            const id = course.id;
            setHandled((h) => new Set(h).add(id));
            setToast({ message: `${n} check-in ${n === 1 ? 'note' : 'notes'} marked as sent (demo, students are not notified)` });
          }}
        />
      )}

      {toast && <Toast message={toast.message} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} onClose={closeToast} />}
    </>
  );
}

/** "Last 7 days": share of the roster marked present per class day. Bars link to the session. */
function LastSevenDays({ courseId, query }: { courseId: CourseId; query: string }) {
  const st = useAttendanceState();
  const course = courses[courseId];
  const { sessions, pending } = courseStats(course, st);
  const { bind, tipEl } = useChartTip();
  return (
    <section className={s.card} aria-labelledby="att-7days">
      {tipEl}
      <div className={a.twoLine}>
        <h2 id="att-7days" className="heading-sm text-primary">
          Last 7 days
        </h2>
      </div>
      <ol className={s.bars}>
        {lastSevenDays.map((d) => {
          const session = sessions.find((x) => x.date === d.date);
          const due = pending.find((x) => x.date === d.date);
          const share = session ? countStatuses(session.statuses).present / course.roster.length : null;
          const body = (
            <>
              <span className={cx(s.track, due && s.trackDue)}>{share !== null && <span className={s.bar} style={{ height: `${share * 100}%` }} />}</span>
              <span className={cx('label-sm tabular', due ? 'text-warning' : 'text-primary')}>{share !== null ? pct(share) : due ? 'Due' : '-'}</span>
              <span className="body-xs text-secondary">{d.label}</span>
            </>
          );
          return (
            <li
              key={d.date}
              className={s.barItem}
              {...bind(d.date, {
                title: session?.dateLabel ?? d.label,
                rows: session
                  ? (() => {
                      const c = countStatuses(session.statuses);
                      return [
                        { label: 'Present', value: String(c.present), color: 'var(--status-success)' },
                        { label: 'Late', value: String(c.late), color: 'var(--status-warning)' },
                        { label: 'Absent', value: String(c.absent), color: 'var(--status-danger)' },
                        { label: 'On leave', value: String(c.leave), color: 'var(--neutral-400)' },
                      ];
                    })()
                  : [{ label: 'Status', value: due ? 'Not marked' : 'No class' }],
                total: session ? { label: 'Present share', value: pct(share) } : undefined,
              })}
              role="listitem"
            >
              {session ? (
                <Link to={`/attendance/session/${session.id}${query}`} className={s.barLink} aria-label={`${session.dateLabel}: ${pct(share)} present. View or edit session`}>
                  {body}
                </Link>
              ) : due ? (
                <Link to={`/attendance/mark${query}`} className={s.barLink} aria-label={`${due.dateLabel}: not marked. Mark session`}>
                  {body}
                </Link>
              ) : (
                <span className={s.barStatic} aria-label={`${d.label}: no class`}>
                  {body}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/** Review KAI's drafted check-in notes. Nothing is sent until the faculty member clicks Send. */
function DraftsPanel({ open, courseId, onClose, onSend }: { open: boolean; courseId: CourseId; onClose: () => void; onSend: (count: number) => void }) {
  const course = courses[courseId];
  const st = useAttendanceState();
  const { sessions } = courseStats(course, st);
  const drafts = course.insight?.drafts ?? [];
  const [bodies, setBodies] = useState<Record<string, string>>(() => Object.fromEntries(drafts.map((d) => [d.studentId, d.body])));
  const [included, setIncluded] = useState<Set<string>>(() => new Set(drafts.map((d) => d.studentId)));
  const count = included.size;

  const below = drafts.length;
  return (
    <KaiTaskPanel
      open={open}
      onClose={onClose}
      title={`Check-in notes · ${course.code}`}
      context={`Attendance · uses each student’s attendance in ${course.code}`}
      command="Draft a note to students below 75%."
      steps={[
        { text: `Read ${sessions.length} marked sessions for ${course.roster.length} students` },
        { text: `${below} ${below === 1 ? 'student is' : 'students are'} below 75%`, warn: true },
        { text: 'Wrote one short, supportive note per student, with their own numbers' },
      ]}
      resultTitle="Check-in drafts"
      preview={
        <>
          <p className="body-sm text-secondary">Edit any note, or untick a student to leave them out. Nothing goes out until you send it.</p>
          {drafts.map((d) => {
            const stu = course.roster.find((r) => r.id === d.studentId)!;
            const present = sessions.filter((x) => x.statuses[stu.id] === 'present').length;
            const on = included.has(stu.id);
            return (
              <div key={stu.id} className={cx(s.draft, on && s.draftOn)}>
                <label className={s.draftHead}>
                  <Checkbox
                    checked={on}
                    aria-label={`Include note to ${stu.name}`}
                    onChange={() =>
                      setIncluded((prev) => {
                        const n = new Set(prev);
                        if (n.has(stu.id)) n.delete(stu.id);
                        else n.add(stu.id);
                        return n;
                      })
                    }
                  />
                  <span className={a.twoLine}>
                    <span className="label-md text-primary">{stu.name}</span>
                    <span className="body-xs text-secondary">
                      {stu.roll} · {present} of {sessions.length} sessions · {pct(sessions.length ? present / sessions.length : null, 1)}
                    </span>
                  </span>
                </label>
                <TextArea aria-label={`Note to ${stu.name}`} rows={4} value={bodies[stu.id]} disabled={!on} onChange={(e) => setBodies((b) => ({ ...b, [stu.id]: e.target.value }))} />
              </div>
            );
          })}
        </>
      }
      confirmLabel={`Send ${count} ${count === 1 ? 'note' : 'notes'}`}
      confirmIcon="send"
      blocked={count === 0}
      onConfirm={() => onSend(count)}
      footnote={count === 0 ? 'Select at least one note to send.' : 'Demo: students are not notified.'}
    />
  );
}
