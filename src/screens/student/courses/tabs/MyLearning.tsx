import { Fragment, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, Progress } from '@/components/primitives';
import type { StudentCourse } from '@/data/student/courses.sample';
import { sessionsFor } from '@/data/student/learn.sample';
import { unitTopics } from '@/data/student/lms.sample';
import { sessionName } from '@/screens/student/learn/StudentSession';
import { useLearn } from '@/screens/student/learn/store';
import { sessionDone } from '../summary';
import s from '../lms.module.css';
import l from '@/screens/faculty/courses/workspace/lms.module.css';
import r from '@/screens/faculty/courses/workspace/CourseResources.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/** My Learning: unit table that expands into sessions; Continue / Review / Open goes to the session screen. */
export function MyLearning({ course: c }: { course: StudentCourse }) {
  const [params] = useSearchParams();
  const completed = useLearn((st) => st.completed);
  const sessions = sessionsFor(c.id);
  const doneAll = sessions.filter((x) => sessionDone(c.id, x, completed)).length;
  const firstOpen = sessions.find((x) => !sessionDone(c.id, x, completed));
  const initial = Number(params.get('unit')) || firstOpen?.unit || 1;
  const [open, setOpen] = useState<Record<number, boolean>>({ [initial]: true });

  return (
    <section className={l.listCard} aria-labelledby="ml-h">
      <div className={r.head}>
        <div className={l.listHeadText}>
          <h2 id="ml-h" className="heading-md text-primary">
            My Learning
          </h2>
          <p className="body-sm text-secondary">
            {doneAll} of {sessions.length} sessions completed · open a unit to see its sessions
          </p>
        </div>
        <Button size="sm" icon="calendar" to="/student/study-plan">
          My Study Plan
        </Button>
      </div>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th className="caption-overline text-tertiary">Unit</th>
              <th className="caption-overline text-tertiary">Topics</th>
              <th className="caption-overline text-tertiary">Sessions</th>
              <th className="caption-overline text-tertiary">Completed</th>
              <th className="caption-overline text-tertiary">Progress</th>
              <th>
                <span className="visually-hidden">Open</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {c.units.map((u, i) => {
              const n = i + 1;
              const list = sessions.filter((x) => x.unit === n);
              const done = list.filter((x) => sessionDone(c.id, x, completed)).length;
              const pct = list.length ? Math.round((done / list.length) * 100) : 0;
              const isOpen = !!open[n];
              const toggle = () => setOpen((o) => ({ ...o, [n]: !o[n] }));
              return (
                <Fragment key={u.title}>
                  <tr className={s.unitHead} onClick={toggle}>
                    <td>
                      <button type="button" className={cx('label-md text-primary', s.unitToggle)} aria-expanded={isOpen} onClick={(e) => { e.stopPropagation(); toggle(); }}>
                        Unit {n} · {u.title}
                      </button>
                    </td>
                    <td className="body-sm text-secondary" style={{ maxWidth: 260 }}>
                      {list.length ? unitTopics(c, i) : <span className="text-tertiary">Not scheduled yet</span>}
                    </td>
                    <td className="body-sm text-primary tabular">{list.length}</td>
                    <td className="body-sm text-primary tabular">
                      {done}/{list.length}
                    </td>
                    <td>
                      <span className={s.barCell}>
                        <Progress value={pct} tone={pct === 100 ? 'success' : 'neutral'} label={`Unit ${n} progress`} />
                        <span className="body-xs text-tertiary tabular">{pct}%</span>
                      </span>
                    </td>
                    <td className={s.right}>
                      <Icon name={isOpen ? 'chevron-down' : 'chevron-right'} size={16} />
                    </td>
                  </tr>
                  {isOpen && list.length === 0 && (
                    <tr className={s.sessRow}>
                      <td colSpan={6} className="body-sm text-secondary">
                        {c.facultyShort} hasn’t scheduled sessions for this unit yet.
                      </td>
                    </tr>
                  )}
                  {isOpen &&
                    list.map((x) => {
                      const isDone = !!sessionDone(c.id, x, completed);
                      const st = isDone ? { label: 'Completed', tone: 'success' as const } : x.status === 'progress' ? { label: 'In progress', tone: 'info' as const } : { label: 'Not started', tone: 'neutral' as const };
                      const items = x.resources.length;
                      return (
                        <tr key={x.id} className={s.sessRow}>
                          <td colSpan={2}>
                            <span className={s.sessName}>
                              <span className={cx(s.dot, isDone && s.dotDone, !isDone && x.status === 'progress' && s.dotProg)} aria-hidden="true" />
                              <span className={s.col}>
                                <span className="label-md text-primary">{sessionName(x)}</span>
                                <span className="body-xs text-tertiary">
                                  {x.date} · {x.venue} {x.recorded ? '· recorded' : ''}
                                </span>
                              </span>
                            </span>
                          </td>
                          <td className="body-sm text-primary tabular">{x.kind === 'Lab' ? '2 h' : '1 h'}</td>
                          <td>
                            <Badge tone={st.tone}>{st.label}</Badge>
                          </td>
                          <td className="body-sm text-secondary">
                            {items} item{items === 1 ? '' : 's'}
                            {x.recorded ? ' · recording' : ''}
                          </td>
                          <td className={s.right}>
                            <Button size="sm" variant={!isDone && x.status === 'progress' ? 'primary' : 'secondary'} to={`/student/courses/${c.id}/sessions/${x.id}`}>
                              {isDone ? 'Review' : x.status === 'progress' ? 'Continue' : 'Open'}
                            </Button>
                          </td>
                        </tr>
                      );
                    })}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
