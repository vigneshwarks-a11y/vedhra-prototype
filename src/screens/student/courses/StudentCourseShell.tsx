import { useEffect, useRef, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Menu01Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/primitives';
import type { StudentCourse } from '@/data/student/courses.sample';
import { courseMeta } from '@/data/student/lms.sample';
import { WorkspaceMenu } from '@/screens/faculty/courses/workspace/WorkspaceMenu';
import { StudentCourseIndex, useStudentIndexOpen } from './StudentCourseIndex';
// Same frame and styles as the faculty course workspace (CourseShell), so both portals look alike.
import s from '@/screens/faculty/courses/workspace/CourseShell.module.css';
import m from './mirror.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

export type StudentCourseTab = 'home' | 'learning' | 'resources' | 'quiz' | 'assignment' | 'forum' | 'grades' | 'insights';

export const STUDENT_COURSE_TABS: { id: StudentCourseTab; label: string }[] = [
  { id: 'home', label: 'Course home' },
  { id: 'learning', label: 'My Learning' },
  { id: 'resources', label: 'Resources' },
  { id: 'quiz', label: 'Quiz' },
  { id: 'assignment', label: 'Assignment' },
  { id: 'forum', label: 'Discussion Forum' },
  { id: 'grades', label: 'Grades' },
  { id: 'insights', label: 'AI Insights' },
];

export const studentTabPath = (courseId: string, tab: StudentCourseTab = 'home') => `/student/courses/${courseId}${tab === 'home' ? '' : `?tab=${tab}`}`;

/**
 * Student course workspace frame, mirroring the faculty CourseShell: a header card (course · section, lecturer ·
 * classmates, ← My courses, credits · type · code · term, ⋯ menu with Course tutor) and a tab card with the ☰ Course
 * index and the eight tabs with count pills. Tabs stay on `?tab=` so older links keep working.
 */
export function StudentCourseShell({
  course: c,
  tab,
  counts,
  onTutor,
  kai,
  children,
}: {
  course: StudentCourse;
  tab: StudentCourseTab;
  counts: Partial<Record<StudentCourseTab, number>>;
  onTutor: () => void;
  /** This tab's task-named KAI button, top right of the header (like the faculty course tabs) */
  kai?: { label: string; run: () => void };
  children: ReactNode;
}) {
  const meta = courseMeta(c);
  const navRef = useRef<HTMLElement>(null);
  const [indexOpen, setIndexOpen] = useStudentIndexOpen();
  useEffect(() => {
    const nav = navRef.current;
    const el = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !el) return;
    if (el.offsetLeft + el.offsetWidth > nav.scrollLeft + nav.clientWidth) nav.scrollLeft = el.offsetLeft + el.offsetWidth - nav.clientWidth + 16;
    else if (el.offsetLeft < nav.scrollLeft) nav.scrollLeft = Math.max(0, el.offsetLeft - 16);
  }, [tab]);

  return (
    <div className={s.shell}>
      {/* Student header is a compact version of the faculty one: lecturer on the title line, meta row tighter */}
      <header className={cx(s.headCard, m.studentHead)}>
        <div className={cx(s.titleBlock, m.studentTitleBlock)}>
          <div className={m.studentTitleRow}>
            <h1 className={cx('heading-xl text-primary', s.title)}>{c.title} · Section A</h1>
            <p className="body-md text-secondary">
              {c.faculty} · {meta.participants - 1} classmates
            </p>
          </div>
          <div className={cx(s.metaRow, m.studentMetaRow)}>
            <Link to="/student/courses" className={cx('label-md', s.backPill, m.studentBack)}>
              <Icon name="arrow-right" size={14} className={s.backIcon} />
              All courses
            </Link>
            <span className="body-sm text-secondary">
              {c.credits} credits · {meta.type} · {c.code} · {c.schedule}
            </span>
          </div>
        </div>
        <div className={s.actions}>
          {kai && (
            <Button variant="ai" icon="sparkles" onClick={kai.run}>
              {kai.label}
            </Button>
          )}
          <WorkspaceMenu
            trigger="dots"
            label={`${c.code} course actions`}
            items={[
              { label: 'Course tutor', icon: 'sparkles', onClick: onTutor },
              { label: 'Message lecturer', icon: 'message', to: '/student/faculty' },
              { label: 'My Study Plan', icon: 'calendar', to: '/student/study-plan' },
              { label: 'Timetable', icon: 'clock', to: '/student/timetable' },
              { label: 'My progress', icon: 'chart', to: '/student/progress' },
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
        <nav ref={navRef} aria-label={`${c.title} sections`} className={s.tabs}>
          {STUDENT_COURSE_TABS.map((t) => {
            const active = t.id === tab;
            const count = counts[t.id];
            return (
              <Link key={t.id} to={studentTabPath(c.id, t.id)} replace aria-current={active ? 'page' : undefined} className={cx('label-md', s.tab, m.studentTab, active && s.tabActive)}>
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
              <StudentCourseIndex course={c} onClose={() => setIndexOpen(false)} />
            </div>
          </>
        )}
        <div className={s.content}>{children}</div>
      </div>
    </div>
  );
}
