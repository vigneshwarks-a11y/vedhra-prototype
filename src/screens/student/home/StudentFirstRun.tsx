import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Card } from '@/components/composites';
import { PageHeader } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { usePortal } from '@/layout/PortalContext';
// Same layout as the faculty first login, so both portals start the same way
import s from '@/screens/faculty/home/firstRun.module.css';

/**
 * New student, first login (Rubina, 17 Dec 2026: “stages”). Courses are already there (the student was enrolled), but
 * there are no marks, attendance or goals yet. Home is four setup steps; each opens the real screen. When all are done
 * (or skipped) Home becomes the normal KAI home. Demo: Demo settings → account → New, or `?stage=new`.
 */
type StepId = 'goal' | 'courses' | 'timetable' | 'profile';
const STEPS: { id: StepId; icon: IconName; title: string; why: string; cta: string; to: string }[] = [
  { id: 'goal', icon: 'target', title: 'Set your goal for the term', why: 'Top grades, getting placed, clubs and sports, or extra courses. KAI builds your daily brief around it.', cta: 'Set my goal', to: '/student/brief/tune' },
  { id: 'courses', icon: 'book', title: 'Meet your courses', why: 'You are enrolled in 6 courses. Each one has its syllabus, faculty and first materials ready in Learn.', cta: 'Open Learn', to: '/student/courses' },
  { id: 'timetable', icon: 'calendar', title: 'Check your time table', why: 'Your classes, rooms and labs for the week. Attendance starts from your first class.', cta: 'Open time table', to: '/student/timetable' },
  { id: 'profile', icon: 'file', title: 'Finish your profile and documents', why: 'Add your photo, guardian contact and ID proof so the hall ticket and fee receipts can be issued.', cta: 'Open profile', to: '/student/profile' },
];
const KEY = 'vedhra.student.firstRun.v1';
const load = (): StepId[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as StepId[];
  } catch {
    return [];
  }
};

export function StudentFirstRun() {
  usePageBreadcrumb('Welcome');
  const { set } = usePortal();
  const [done, setDone] = useState<StepId[]>(load);
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(done));
    } catch {
      /* lasts for this visit only */
    }
  }, [done]);
  const mark = (id: StepId) => setDone((d) => (d.includes(id) ? d : [...d, id]));
  const next = STEPS.find((x) => !done.includes(x.id));
  const finish = () => {
    setDone([]);
    set('account', 'existing');
  };

  return (
    <div className={s.page}>
      <PageHeader
        title="Welcome to Vedhra, Arjun"
        subtitle="Four steps before your first class. Your marks, attendance and progress appear here once classes start."
        actions={
          <Button variant="secondary" onClick={finish}>
            Skip for now
          </Button>
        }
      />

      <div className={s.progress} role="progressbar" aria-valuemin={0} aria-valuemax={STEPS.length} aria-valuenow={done.length} aria-label="Setup progress">
        <span className="label-md text-primary">
          {done.length} of {STEPS.length} done
        </span>
        <span className={s.track}>
          <span className={s.fill} style={{ width: `${(done.length / STEPS.length) * 100}%` }} />
        </span>
      </div>

      <ol className={s.steps}>
        {STEPS.map((st, i) => {
          const isDone = done.includes(st.id);
          const isNext = next?.id === st.id;
          return (
            <li key={st.id}>
              <Card className={s.step} data-state={isDone ? 'done' : isNext ? 'next' : 'later'}>
                <span className={s.num} aria-hidden="true">
                  {isDone ? <Icon name="check" size={16} /> : i + 1}
                </span>
                <span className={s.tile} aria-hidden="true">
                  <Icon name={st.icon} size={20} />
                </span>
                <div className={s.text}>
                  <h2 className="label-lg text-primary">{st.title}</h2>
                  <p className="body-sm text-secondary">{st.why}</p>
                </div>
                <div className={s.actions}>
                  {isDone ? (
                    <span className="label-md text-success">Done</span>
                  ) : (
                    <Button variant={isNext ? 'primary' : 'secondary'} to={st.to} onClick={() => mark(st.id)}>
                      {st.cta}
                    </Button>
                  )}
                </div>
              </Card>
            </li>
          );
        })}
      </ol>

      {!next && (
        <Card className={s.finish}>
          <p className="label-lg text-primary">You’re set up. Your daily brief starts tomorrow at 07:00.</p>
          <Button variant="primary" icon="arrow-right" onClick={finish}>
            Go to my home
          </Button>
        </Card>
      )}
    </div>
  );
}
