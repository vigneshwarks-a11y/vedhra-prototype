import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { EmptyState } from '@/components/controls';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { courses, type Course } from '@/data/courses.sample';
import { coursePlans } from '@/data/courseSessions.sample';
import { discussionThreads } from '@/data/courseDiscussion.sample';
import { usePlan } from './CourseSessions.store';
import { useCourseAssessments } from './assessmentStore';
import { resourceCount, useCourseResources } from './resourcesStore';
import { participantsOf, sectionOf } from './participants';
import { WorkspaceMenu } from './WorkspaceMenu';
import { CourseIndex, useCourseIndexOpen } from './CourseIndex';
import { Menu01Icon } from '@hugeicons/core-free-icons';
import { IconButton } from '@/components/primitives';
import s from './CourseShell.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/**
 * The course workspace tabs, in the KAI LMS reference order: Course home · Lesson Planning · Resources · Quiz ·
 * Assignment · Discussion Forum · Participants · ✦ AI insights · Grades · Report. Course settings, Message
 * students and Plan Course with KAI live in the ☰ course menu at the left of the tab bar.
 */
export type CourseTab = 'home' | 'planning' | 'resources' | 'quiz' | 'assignment' | 'forum' | 'participants' | 'insights' | 'grades' | 'report' | 'settings';

export const COURSE_TABS: { id: CourseTab; label: string; path: string }[] = [
  { id: 'home', label: 'Course home', path: '' },
  { id: 'planning', label: 'Lesson Planning', path: '/lesson-planning' },
  { id: 'resources', label: 'Resources', path: '/resources' },
  { id: 'quiz', label: 'Quiz', path: '/quiz' },
  { id: 'assignment', label: 'Assignment', path: '/assignment' },
  { id: 'forum', label: 'Discussion Forum', path: '/forum' },
  { id: 'participants', label: 'Participants', path: '/participants' },
  { id: 'insights', label: '✦ AI insights', path: '/insights' },
  { id: 'grades', label: 'Grades', path: '/grades' },
  { id: 'report', label: 'Report', path: '/report' },
];

const SETTINGS_PATH = '/settings';

export const coursePath = (courseId: string, tab: CourseTab = 'home') =>
  `/courses/${courseId}${tab === 'settings' ? SETTINGS_PATH : COURSE_TABS.find((t) => t.id === tab)!.path}`;

export function findCourse(courseId: string | undefined): Course | undefined {
  return courses.find((c) => c.id === courseId);
}

/** Item counts beside the tab labels (sessions, resources, quizzes, assignments, threads, participants). */
function useTabCounts(course: Course): Partial<Record<CourseTab, number>> {
  const plan = usePlan(course.id);
  const { items } = useCourseAssessments(course.id);
  const res = useCourseResources(course.id);
  const delivered = coursePlans[course.id]?.delivered.length ?? 0;
  return {
    planning: delivered + (plan && plan.status !== 'none' ? plan.rows.length : 0),
    resources: resourceCount(res),
    quiz: items.filter((i) => i.kind === 'quiz').length,
    assignment: items.filter((i) => i.kind === 'assignment').length,
    forum: discussionThreads[course.id]?.length ?? 0,
    participants: participantsOf(course).length,
    report: course.roster.length,
  };
}

type CourseShellProps = {
  course: Course;
  tab: CourseTab;
  /** Buttons at the right of the header card (editors, Evaluate). Course-level actions live in the ☰ menu. */
  actions?: ReactNode;
  /** Overrides the course title (e.g. "Evaluate · Assignment 1" on F02.10) */
  title?: ReactNode;
  /** Overrides the meta line under the title */
  meta?: ReactNode;
  /** Extra breadcrumb segment after "Courses / PSY-301" */
  crumb?: string;
  children: ReactNode;
};

/**
 * Shared frame for every course tab page, following the KAI LMS faculty portal: a header card (course · section,
 * faculty · students enrolled, ← My courses, credits · participants · term) and a tab card with the ☰ course menu
 * and the ten tabs with count pills. Each tab is its own route, so links and the browser back button work.
 */
export function CourseShell({ course, tab, actions, title, meta, crumb, children }: CourseShellProps) {
  usePageBreadcrumb(`Courses / ${course.code}${crumb ? ` / ${crumb}` : ''}`);
  const hasRoster = course.roster.length > 0;
  const counts = useTabCounts(course);
  const n = course.roster.length;
  // Keep the active tab visible when the tab row scrolls sideways (narrow windows)
  const navRef = useRef<HTMLElement>(null);
  const [indexOpen, setIndexOpen] = useCourseIndexOpen();
  useEffect(() => {
    const nav = navRef.current;
    const el = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !el) return;
    if (el.offsetLeft + el.offsetWidth > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = el.offsetLeft + el.offsetWidth - nav.clientWidth + 16;
    else if (el.offsetLeft < nav.scrollLeft) nav.scrollLeft = Math.max(0, el.offsetLeft - 16);
  }, [tab]);
  return (
    <div className={s.shell}>
      <header className={s.headCard}>
        <div className={s.titleBlock}>
          {/* Lecturer and enrolment sit on the title line (wraps under it on narrow windows) */}
          <div className={s.titleRow}>
            <h1 className={cx('heading-xl text-primary', s.title)}>{title ?? `${course.title} · ${sectionOf(course)}`}</h1>
            <p className="body-md text-secondary">
              {title ? course.title : 'Dr. Mallika K'} · {n === 0 ? 'no students enrolled yet' : `${n} ${n === 1 ? 'student' : 'students'} enrolled`}
            </p>
          </div>
          <div className={s.metaRow}>
            <Link to="/courses" className={cx('label-md', s.backPill)}>
              <Icon name="arrow-right" size={14} className={s.backIcon} />
              My courses
            </Link>
            <span className="body-sm text-secondary">
              {meta ?? `${course.code} · ${course.credits} · ${counts.participants ?? 0} participants`}
            </span>
          </div>
        </div>
        <div className={s.actions}>
          {actions}
          <WorkspaceMenu
            trigger="dots"
            label={`${course.code} course actions`}
            items={[
              { label: 'Course settings', icon: 'settings', to: coursePath(course.id, 'settings') },
              hasRoster
                ? { label: 'Message students', icon: 'message', to: `/students/${course.id}/message` }
                : { label: 'Message students', icon: 'message', disabled: true, hint: 'No students enrolled yet' },
              { label: 'Plan Course with KAI', icon: 'sparkles', ai: true, to: `/courses/${course.id}/plan-course` },
            ]}
          />
        </div>
      </header>
      <div className={s.tabCard}>
        <IconButton
          icon={Menu01Icon}
          aria-label={indexOpen ? 'Hide course index' : 'Show course index'}
          aria-expanded={indexOpen}
          aria-controls="course-index"
          className={cx(s.indexButton, indexOpen && s.indexButtonOn)}
          onClick={() => setIndexOpen((v) => !v)}
        />
        <nav ref={navRef} aria-label={`${course.title} sections`} className={s.tabs}>
          {COURSE_TABS.map((t) => {
            const active = t.id === tab;
            const count = counts[t.id];
            return (
              <Link key={t.id} to={`/courses/${course.id}${t.path}`} aria-current={active ? 'page' : undefined} className={cx('label-md', s.tab, active && s.tabActive)}>
                {t.label}
                {count !== undefined && <span className={cx('label-sm tabular', s.count)}>{count}</span>}
              </Link>
            );
          })}
        </nav>
      </div>
      <div className={cx(s.body, indexOpen && s.bodyWithIndex)}>
        {indexOpen && (
          <>
            <button type="button" className={s.scrim} aria-label="Close course index" tabIndex={-1} onClick={() => setIndexOpen(false)} />
            <div id="course-index" className={s.index}>
              <CourseIndex course={course} onClose={() => setIndexOpen(false)} />
            </div>
          </>
        )}
        <div className={s.content}>
          {children}
        </div>
      </div>
    </div>
  );
}

/** Shown by any course page when the :courseId is unknown. */
export function CourseNotFound() {
  usePageBreadcrumb('Courses');
  return (
    <>
      <h1 className="visually-hidden">Course not found</h1>
      <EmptyState
        icon="book"
        title="Course not found"
        body="This course is not assigned to you, or the link is out of date."
        action={<Button to="/courses">All courses</Button>}
      />
    </>
  );
}
