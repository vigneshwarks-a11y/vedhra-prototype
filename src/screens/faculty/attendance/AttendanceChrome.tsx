import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { KaiPromptBar, PageHeader, type KaiPrompt } from '@/components/controls';
import { courseOrder, courses, demoNow, todaySessions, type CourseId } from '@/data/attendance.sample';
import { pendingSessions, useAttendanceState } from './attendanceStore';
import { CourseSwitcher } from './CourseSwitcher';
import s from './attendance.module.css';
// Same tab bar as the course workspace (CourseShell), so Attendance views read like course tabs.
import t from '@/screens/faculty/courses/workspace/CourseShell.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

export type AttendanceView = 'today' | 'pending' | 'trend' | 'overview' | 'history';

const VIEWS: { id: AttendanceView; label: string; to: string }[] = [
  { id: 'today', label: 'Today', to: '/attendance' },
  { id: 'pending', label: 'Pending', to: '/attendance?view=pending' },
  { id: 'trend', label: 'Trend', to: '/attendance?view=trend' },
  { id: 'overview', label: 'Overview', to: '/attendance?view=overview' },
  { id: 'history', label: 'History', to: '/attendance/history' },
];

/** Tab link that keeps the selected course: "?view=x" and "?course=y" merge into one query string. */
const tabHref = (to: string, query: string) => {
  if (!query) return to;
  return to.includes('?') ? `${to}&${query.slice(1)}` : `${to}${query}`;
};

/**
 * Page header + toolbar shared by every attendance view (Figma "Page header" + "Toolbar"):
 * title, subtitle, optional KAI prompt bar, course switcher and the Today / Pending / Trend / Overview / History tabs (course-page tab bar, course picker on the right).
 * The mark / edit session frames (F03.1, F03.2) have no page header: pass `withTitle={false}`.
 */
export function AttendanceHeader({
  view,
  courseId,
  onCourseChange,
  query,
  withTitle = true,
  prompts,
  onAsk,
}: {
  view: AttendanceView;
  courseId: CourseId;
  onCourseChange: (id: CourseId) => void;
  /** "?course=…" to keep the selected course when switching views */
  query: string;
  withTitle?: boolean;
  /** KAI prompt bar suggestions (Overview only in Figma) */
  prompts?: KaiPrompt[];
  onAsk?: (q: string) => void;
}) {
  const st = useAttendanceState();
  const pendingAll = courseOrder.reduce((n, id) => n + pendingSessions(courses[id], st).length, 0);
  // The one session to mark now: today's class that has started and is not marked, else the oldest pending one.
  const todayDue = todaySessions.find((x) => !x.seedMarked && !st.saved[x.id] && x.start <= demoNow);
  const oldest = courseOrder.flatMap((id) => pendingSessions(courses[id], st).map((p) => ({ ...p, courseId: id }))).sort((a, b) => a.date.localeCompare(b.date))[0];
  const next = oldest ?? todayDue;
  const waiting = pendingAll + (todayDue ? 1 : 0);
  const nextHref = next ? `/attendance/session/${next.id}${next.courseId === 'psy301' ? '' : `?course=${next.courseId}`}` : null;
  return (
    <>
      {withTitle && (
        <PageHeader
          title="Attendance"
          subtitle={waiting ? `${waiting} ${waiting === 1 ? 'session' : 'sessions'} to mark` : 'All your sessions are marked'}
          actions={
            nextHref && (
              <Button variant="primary" icon="check" to={nextHref}>
                Mark attendance
              </Button>
            )
          }
        />
      )}
      {prompts && onAsk && <KaiPromptBar prompts={prompts} onAsk={onAsk} />}
      <div className={t.tabCard}>
        <nav aria-label="Attendance views" className={t.tabs}>
          {VIEWS.map((v) => {
            const active = v.id === view;
            const count = v.id === 'pending' ? pendingAll : undefined;
            return (
              <Link key={v.id} to={tabHref(v.to, query)} aria-current={active ? 'page' : undefined} className={cx('label-md', t.tab, active && t.tabActive)}>
                {v.label}
                {!!count && <span className={cx('label-sm tabular', t.count)}>{count}</span>}
              </Link>
            );
          })}
        </nav>
        <div className={s.tabCourse}>
          <span className="body-sm text-secondary" aria-hidden="true">
            Course
          </span>
          <CourseSwitcher value={courseId} onChange={onCourseChange} />
        </div>
      </div>
    </>
  );
}

/** Demo / local notice strip. */
export function Notice({ tone, children }: { tone: 'warning' | 'info' | 'success'; children: ReactNode }) {
  return (
    <div className={cx(s.notice, s[`notice_${tone}`])} role="note">
      {children}
    </div>
  );
}
