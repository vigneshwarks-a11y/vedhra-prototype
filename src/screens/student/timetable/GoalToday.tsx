import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card, CardHeader } from '@/components/composites';
import { TODAY_ISO, dayLabel } from '@/data/student/learn.sample';
import { learn, useLearn } from '@/screens/student/learn/store';
import s from './timetable.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/**
 * Timetable right rail: the study tasks planned today for the student’s goals (tasks carrying a goalId).
 * Raw arrays are selected and filtered outside the selector. Ticking a task off never changes a grade.
 */
export function GoalToday({ max = 4 }: { max?: number }) {
  const [all, setAll] = useState(false);
  const tasks = useLearn((st) => st.tasks);
  const myGoals = useLearn((st) => st.myGoals);
  const planGoals = useLearn((st) => st.goals);

  const { today, next, nameOf } = useMemo(() => {
    const names = new Map<string, { title: string; to: string }>();
    myGoals.forEach((g) => names.set(g.id, { title: g.title, to: `/student/progress/goals/${g.id}?step=track` }));
    planGoals.forEach((g) => names.set(g.id, { title: g.title, to: '/student/study-plan' }));
    const forGoal = tasks.filter((t) => t.goalId && names.has(t.goalId));
    const todayT = forGoal.filter((t) => t.iso === TODAY_ISO).sort((a, b) => a.time.localeCompare(b.time));
    const nextT = forGoal.filter((t) => !t.done && t.iso > TODAY_ISO).sort((a, b) => (a.iso + a.time).localeCompare(b.iso + b.time))[0];
    return { today: todayT, next: nextT, nameOf: (id?: string) => (id ? names.get(id) : undefined) };
  }, [tasks, myGoals, planGoals]);

  const done = today.filter((t) => t.done).length;
  const mins = today.filter((t) => !t.done).reduce((n, t) => n + t.mins, 0);

  return (
    <Card aria-labelledby="tt-goal-today">
      <div className={s.stack}>
        <CardHeader id="tt-goal-today" title="Today for your goals" link={{ label: 'My goals', to: '/student/progress?tab=goals' }} />
        {today.length > 0 ? (
          <>
            <div className={s.goalSum}>
              <span className="label-sm text-primary tabular">{done} of {today.length} done</span>
              <span className="body-xs text-secondary">{mins ? `about ${mins} min left` : 'all done for today'}</span>
            </div>
            <div className={s.goalBar} aria-hidden="true"><i style={{ width: `${(done / today.length) * 100}%` }} /></div>
            <p className="body-xs text-secondary">Do these today to stay on track for your goals.</p>
            <ul className={s.goalList}>
              {(all ? today : [...today.filter((t) => !t.done), ...today.filter((t) => t.done)].slice(0, max)).map((t) => {
                const g = nameOf(t.goalId);
                return (
                  <li key={t.id} className={cx(s.goalTask, t.done && s.goalDone)}>
                    <input
                      type="checkbox"
                      checked={!!t.done}
                      onChange={() => learn.updateTask(t.id, { done: !t.done })}
                      aria-label={`Mark ${t.title} ${t.done ? 'not done' : 'done'}`}
                    />
                    <span className={s.grow}>
                      {t.to ? (
                        <Link to={t.to} className="label-md text-primary">{t.title}</Link>
                      ) : (
                        <span className="label-md text-primary">{t.title}</span>
                      )}
                      <span className="body-xs text-secondary tabular">
                        {t.time} · {t.mins} min{g ? ` · for ` : ''}
                        {g && <Link to={g.to} className="text-link">{g.title}</Link>}
                      </span>
                    </span>
                  </li>
                );
              })}
            </ul>
            {today.length > max && (
              <button type="button" className={cx('label-sm', s.linkBtn)} onClick={() => setAll((v) => !v)}>
                {all ? 'Show fewer' : `Show all ${today.length} tasks`}
              </button>
            )}
            <p className="body-xs text-tertiary">Ticking a task off doesn’t change your marks; it keeps your plan on track.</p>
          </>
        ) : (
          <>
            <p className="body-sm text-secondary">No goal tasks planned for today.</p>
            {next && (
              <p className="body-xs text-secondary">
                Next: <span className="label-sm text-primary">{next.title}</span> · {dayLabel(next.iso)}, {next.time}
              </p>
            )}
            <Button size="sm" to="/student/progress?tab=goals">Plan goal tasks</Button>
          </>
        )}
      </div>
    </Card>
  );
}
