import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Card } from '@/components/composites';
import { PageHeader } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { usePortal } from '@/layout/PortalContext';
import { ConnectSources } from '@/screens/shared/kaiHome/ConnectSources';
import s from './firstRun.module.css';

/**
 * New faculty, first login (Rubina, 17 Dec 2026: “stages”, a new user starts from an empty state and sets things up).
 * Nothing exists yet, so Home is four setup steps in order. Each step opens the real screen; when all are done (or the
 * person skips), Home becomes the normal KAI home. Demo: Demo settings → Faculty account → New, or `?stage=new`.
 */
type StepId = 'connect' | 'brief' | 'courses' | 'timetable';
const STEPS: { id: StepId; icon: IconName; title: string; why: string; cta: string; to?: string }[] = [
  { id: 'connect', icon: 'mail', title: 'Connect your email and calendar', why: 'KAI reads deadlines and meeting invites so your daily brief starts full, not empty.', cta: 'Connect' },
  { id: 'brief', icon: 'sparkles', title: 'Tell KAI what matters to you', why: 'Pick what your daily brief puts first: classes, marking, students to follow up, research.', cta: 'Tune my brief', to: '/brief/tune' },
  { id: 'courses', icon: 'book', title: 'Set up your courses', why: 'Your HOD assigned your courses. KAI drafts each outline and lesson plan from the syllabus, as a draft for you to check.', cta: 'Open my courses', to: '/courses' },
  { id: 'timetable', icon: 'calendar', title: 'Check your timetable', why: 'Confirm your class slots and rooms. Clashes show here before the first class.', cta: 'Open timetable', to: '/timetable' },
];
const KEY = 'vedhra.faculty.firstRun.v1';
const load = (): StepId[] => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '[]') as StepId[];
  } catch {
    return [];
  }
};

export function FacultyFirstRun() {
  usePageBreadcrumb('Welcome');
  const { set } = usePortal();
  const [done, setDone] = useState<StepId[]>(load);
  const [connectOpen, setConnectOpen] = useState(false);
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
        title="Welcome to Vedhra, Dr. Mallika"
        subtitle="Four steps before your first class. KAI fills in what it can; nothing is sent until you confirm."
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
                  {st.id === 'connect' && connectOpen && !isDone && (
                    <div className={s.inline}>
                      <ConnectSources portal="faculty" />
                    </div>
                  )}
                </div>
                <div className={s.actions}>
                  {isDone ? (
                    <span className="label-md text-success">Done</span>
                  ) : st.id === 'connect' ? (
                    connectOpen ? (
                      <Button variant="primary" icon="check" onClick={() => mark('connect')}>
                        I’m connected
                      </Button>
                    ) : (
                      <Button variant={isNext ? 'primary' : 'secondary'} onClick={() => setConnectOpen(true)}>
                        {st.cta}
                      </Button>
                    )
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
          <p className="label-lg text-primary">You’re set up. Your daily brief starts tomorrow at 08:00.</p>
          <Button variant="primary" icon="arrow-right" onClick={finish}>
            Go to my home
          </Button>
        </Card>
      )}
    </div>
  );
}
