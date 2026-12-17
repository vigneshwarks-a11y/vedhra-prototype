import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, IconButton, Progress } from '@/components/primitives';
import { Card } from '@/components/composites';
import { dayLabel, type Goal, type PlanTask } from '@/data/student/learn.sample';
import { learn } from '@/screens/student/learn/store';
import { actionsOf, createdLabel, focusAcross, measureOf, shownStatus, suggestSlot, topFocusOf, whereIStand, type Ctx, type FocusPick } from './model';
import { cx, GoalBar, KaiTag, KindIcon, StatusPill } from './GoalParts';
import type { StudentGoal } from './types';
import { useGoals } from './useGoals';
import { uid } from '@/screens/student/learn/store';
import s from './goals.module.css';

export const NEW_GOAL = '/student/progress/goals/new';
export const goalPath = (id: string) => `/student/progress/goals/${id}`;

/** Adds one focus action to My Study Plan (its goal’s plan), in KAI’s suggested slot. */
export function addFocusToPlan(p: FocusPick, tasks: PlanTask[]) {
  const a = p.a;
  const slot = suggestSlot(a, tasks, p.goal.deadline);
  const t: PlanTask = { id: uid('gk'), title: a.title, iso: slot.iso, time: slot.time, mins: a.mins || 60, kind: 'goal', goalId: p.goal.id, to: a.to, kai: true, type: a.type };
  learn.addTasks([t]);
  learn.updateMyGoal(p.goal.id, (g) => ({ ...g, actions: actionsOf(g).map((x) => (x.id === a.id ? { ...x, included: true, slotIso: slot.iso, slotTime: slot.time, taskId: t.id } : x)), step: g.step === 'set' || g.step === 'path' ? 'track' : g.step }));
  return `Added to My Study Plan · ${dayLabel(slot.iso)}, ${slot.time}`;
}

/** “This week, focus on”: top actions across every active goal, de-duplicated, tagged Planned vs ✦ KAI. */
export function FocusThisWeek({ picks, ctx, onToast, compact }: { picks: FocusPick[]; ctx: Ctx; onToast: (m: string) => void; compact?: boolean }) {
  if (!picks.length) return null;
  return (
    <Card aria-labelledby="gw-focus" className={s.card}>
      <div className={s.sectionHead}>
        <div className={s.grow}>
          <h2 id="gw-focus" className="heading-sm text-primary">
            This week, focus on
          </h2>
        </div>
      </div>
      <ol className={s.focusList}>
        {picks.map((p, i) => (
          <li key={p.a.catId} className={s.focusRow}>
            <span className={s.focusN} aria-hidden="true">
              {i + 1}
            </span>
            <span className={s.focusText}>
              <span className="label-md text-primary">
                {p.a.title} {p.planned ? <Badge tone="neutral">Planned</Badge> : <KaiTag />}
              </span>
              {!compact && (
                <span className="body-xs text-secondary">
                  <strong>Why:</strong> {p.a.why}
                </span>
              )}
              <span className="body-xs text-tertiary">
                {p.whenLabel} · {p.a.counts} · for {p.goals.map((g) => g.title).join(' and ')}
              </span>
            </span>
            <span className={s.focusActions}>
              <Button size="sm" to={p.a.to}>
                {p.a.label}
              </Button>
              {!p.planned && (
                <Button size="sm" icon="calendar" onClick={() => onToast(addFocusToPlan(p, ctx.tasks))}>
                  Add to my study plan
                </Button>
              )}
            </span>
          </li>
        ))}
      </ol>
    </Card>
  );
}

const TYPE_LABEL: Record<StudentGoal['kind'], string> = { sgpa: 'SGPA', grade: 'Subject grade', attendance: 'Attendance', topic: 'Skill', habit: 'Habit', placement: 'Placement', custom: 'Custom' };

/** ⋯ row menu: one Delete item. Closes on outside click and Esc. */
function RowMenu({ label, onDelete }: { label: string; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; right: number } | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const toggle = () => {
    if (open) return setOpen(false);
    // Fixed position, so the table card's overflow never clips the menu; flips up near the bottom of the screen.
    const r = ref.current!.getBoundingClientRect();
    const below = window.innerHeight - r.bottom > 60;
    setPos({ top: below ? r.bottom + 4 : r.top - 48, right: window.innerWidth - r.right });
    setOpen(true);
  };
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const close = () => setOpen(false);
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    window.addEventListener('scroll', close, true);
    window.addEventListener('resize', close);
    return () => {
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key);
      window.removeEventListener('scroll', close, true);
      window.removeEventListener('resize', close);
    };
  }, [open]);
  return (
    <div className={s.menuWrap} ref={ref} onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
      <IconButton icon="more" iconSize={16} aria-label={`More actions for ${label}`} aria-haspopup="menu" aria-expanded={open} onClick={toggle} />
      {open && (
        <div className={s.menu} role="menu" style={pos ? { top: pos.top, right: pos.right } : undefined}>
          <button type="button" role="menuitem" className={cx('label-md', s.menuItem)} onClick={() => (setOpen(false), onDelete())}>
            <Icon name="delete" size={16} /> Delete
          </button>
        </div>
      )}
    </div>
  );
}

type Row = { key: string; to: string; name: string; sub: string; kai: boolean; bar: ReactNode; progress: string; caption: string; nowTarget: string; due: string; status: ReactNode; onDelete: () => void; deleteOlder?: () => void };

/** Your goals as one table: every goal and every study plan; a whole row opens it (Enter or Space too). */
function GoalsTable({ rows }: { rows: Row[] }) {
  const navigate = useNavigate();
  return (
    <div className={s.tableWrap}>
      <table className={cx(s.table, s.goalTable)}>
        <thead>
          <tr>
            <th className="caption-overline text-tertiary">Goal</th>
            <th className="caption-overline text-tertiary">Progress</th>
            <th className="caption-overline text-tertiary">Now → Target</th>
            <th className="caption-overline text-tertiary">Due</th>
            <th className="caption-overline text-tertiary">Status</th>
            <th className={s.right}>
              <span className="visually-hidden">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr
              key={r.key}
              className={s.rowLink}
              tabIndex={0}
              aria-label={`Open ${r.name}`}
              onClick={() => navigate(r.to)}
              onKeyDown={(e) => {
                if (e.target !== e.currentTarget || (e.key !== 'Enter' && e.key !== ' ')) return;
                e.preventDefault();
                navigate(r.to);
              }}
            >
              <td data-label="Goal">
                <span className={s.cellStack}>
                  <span className="label-md text-primary">{r.name}</span>
                  <span className={s.typeLine}>
                    <span className="body-xs text-tertiary">{r.sub}</span>
                    {r.kai && <KaiTag />}
                  </span>
                </span>
              </td>
              <td data-label="Progress">
                <span className={s.cellStack}>
                  <span className={s.progressCell}>
                    {r.bar}
                    <span className="body-xs text-primary tabular">{r.progress}</span>
                  </span>
                  <span className="body-xs text-tertiary">{r.caption}</span>
                </span>
              </td>
              <td data-label="Now → Target" className="body-sm text-primary tabular">
                {r.nowTarget}
              </td>
              <td data-label="Due" className={cx("body-sm text-primary", s.nowrap)}>
                {r.due}
              </td>
              <td data-label="Status">{r.status}</td>
              <td className={s.right}>
                <span className={s.rowActions}>
                  {r.deleteOlder && (
                    <Button
                      size="sm"
                      icon="delete"
                      onClick={(e) => {
                        e.stopPropagation();
                        r.deleteOlder?.();
                      }}
                    >
                      Delete older plan
                    </Button>
                  )}
                  <Button size="sm" to={r.to}>
                    Open
                  </Button>
                  <RowMenu label={r.name} onDelete={r.onDelete} />
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** My progress › Goals: the hub. Empty state, or This week · goal cards · Where I stand. */
export function GoalsHub({ onToast }: { onToast: (m: string, undo?: () => void) => void }) {
  const { myGoals, activePlans, tasks, ctx } = useGoals();
  const navigate = useNavigate();
  const picks = useMemo(() => focusAcross(myGoals, ctx, 5), [myGoals, ctx]);
  const stand = useMemo(() => whereIStand(myGoals), [myGoals]);
  const ordered = useMemo(() => {
    const rank = { 'At risk': 0, 'Needs work': 1, Draft: 2, 'On track': 3, Paused: 4, Achieved: 5 };
    return [...myGoals].sort((a, b) => rank[shownStatus(a, ctx).status] - rank[shownStatus(b, ctx).status]);
  }, [myGoals, ctx]);

  if (!myGoals.length && !activePlans.length) {
    return (
      <Card className={s.empty} aria-labelledby="gh-empty">
        <span className={s.emptyIcon} aria-hidden="true">
          <Icon name="target" size={24} />
        </span>
        <h2 id="gh-empty" className="heading-md text-primary">
          Set a goal and KAI will tell you what to focus on
        </h2>
        <p className="body-sm text-secondary">Set a goal and KAI lists what to do this week.</p>
        <Button variant="ai" icon="plus" to={NEW_GOAL}>
          New goal
        </Button>
      </Card>
    );
  }

  const removeGoal = (g: StudentGoal) => {
    const r = learn.removeMyGoal(g.id);
    if (r) onToast(`“${g.title}” deleted${r.tasks.length ? ` with its ${r.tasks.length} study-plan tasks` : ''}`, () => learn.restoreMyGoal(r));
  };
  const removePlan = (p: Goal, older: boolean) => {
    const ts = tasks.filter((t) => t.goalId === p.id);
    learn.removeGoal(p.id);
    onToast(`${older ? 'Older ' : ''}“${p.title}” plan deleted with its ${ts.length} tasks`, () => {
      learn.addGoal(p);
      learn.addTasks(ts);
    });
  };
  const rows: Row[] = [
    ...ordered.map((g) => {
      const m = measureOf(g, ctx);
      const st = shownStatus(g, ctx);
      const acts = actionsOf(g).filter((a) => a.included);
      return {
        key: g.id,
        to: goalPath(g.id),
        name: g.title,
        sub: `${TYPE_LABEL[g.kind]}${g.revised && !g.revised.reviewed ? ' · revised, review changes' : ''}`,
        kai: g.by === 'kai',
        bar: <GoalBar now={m.bar.now} target={m.bar.target} label={`${g.title}: ${m.short}`} compact />,
        progress: st.status === 'Draft' ? 'Plan not added yet' : m.now.value,
        caption: m.score ? 'from released marks' : g.kind === 'sgpa' ? 'estimate from Sem 6' : g.kind === 'custom' ? `${acts.length} steps` : m.now.label.toLowerCase().includes('practice') ? 'from KAI practice' : 'from your records',
        nowTarget: `${m.now.value} → ${m.target.value}`,
        due: dayLabel(g.deadline),
        status: <StatusPill status={st.status} />,
        onDelete: () => removeGoal(g),
      };
    }),
    ...activePlans.map((p) => {
      const ts = tasks.filter((t) => t.goalId === p.id);
      const done = ts.filter((t) => t.done).length;
      const same = activePlans.filter((x) => x.title === p.title);
      const dup = same.length > 1;
      const older = dup && same.indexOf(p) === 0;
      const made = createdLabel(p.id);
      return {
        key: p.id,
        to: '/student/study-plan',
        name: `${p.title}${dup ? (made ? ` · created ${made}` : ` · plan ${same.indexOf(p) + 1}`) : ''}`,
        sub: 'Study plan',
        kai: p.format === 'Planned with KAI',
        bar: <Progress value={ts.length ? (done / ts.length) * 100 : 0} label={`${p.title}: ${done} of ${ts.length} tasks done`} />,
        progress: `${done} of ${ts.length} tasks`,
        caption: 'tasks, not marks',
        nowTarget: '—',
        due: p.target ? dayLabel(p.target) : 'No date',
        status: <Badge tone={ts.length && done === ts.length ? 'success' : 'info'}>{ts.length && done === ts.length ? 'Done' : 'In progress'}</Badge>,
        onDelete: () => removePlan(p, false),
        deleteOlder: older ? () => removePlan(p, true) : undefined,
      };
    }),
  ];
  return (
    <>
      <FocusThisWeek picks={picks} ctx={ctx} onToast={onToast} />
      <Card className={s.tableCard} aria-labelledby="gh-goals">
        <div className={s.sectionHead}>
          <div className={s.grow}>
            <h2 id="gh-goals" className="heading-sm text-primary">
              Your goals · {myGoals.length + activePlans.length}
            </h2>
          </div>
          <Button variant="ai" icon="plus" to={NEW_GOAL}>
            New goal
          </Button>
        </div>
        <GoalsTable rows={rows} />
      </Card>
      <Card className={s.tableCard} aria-labelledby="gh-stand">
        <div className={s.sectionHead}>
          <div className={s.grow}>
            <h2 id="gh-stand" className="heading-sm text-primary">
              Where I stand
            </h2>
          </div>
        </div>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th className="caption-overline text-tertiary">Course</th>
                <th className="caption-overline text-tertiary">Previous</th>
                <th className="caption-overline text-tertiary">Now</th>
                <th className="caption-overline text-tertiary">Target</th>
                <th className="caption-overline text-tertiary">Status</th>
                <th className="caption-overline text-tertiary">Why</th>
              </tr>
            </thead>
            <tbody>
              {stand.map((r) => (
                <tr key={r.id} className={s.rowLink} onClick={() => navigate(`/student/progress?tab=course&course=${r.id}`)}>
                  <td className="label-md text-primary">{r.label}</td>
                  <td className="body-sm text-secondary tabular">{r.prev}</td>
                  <td className="body-sm text-primary tabular">{r.now}</td>
                  <td className="body-sm text-primary tabular">{r.target}</td>
                  <td>
                    <Badge tone={r.status === 'Safe' ? 'success' : r.status === 'Needs work' ? 'warning' : 'danger'}>{r.status}</Badge>
                  </td>
                  <td className="body-xs text-secondary">{r.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

/** Overview tab: one line per goal plus its single top focus item. */
export function OverviewGoals() {
  const { myGoals, activePlans, ctx } = useGoals();
  const shown = myGoals.filter((g) => g.state !== 'achieved').slice(0, 4);
  return (
    <Card aria-labelledby="mp-goals" className={s.card}>
      <div className={s.sectionHead}>
        <h2 id="mp-goals" className={cx('heading-sm text-primary', s.grow)}>
          Your goals
        </h2>
        {(myGoals.length > 0 || activePlans.length > 0) && (
          <Button size="sm" to="/student/progress?tab=goals">
            View all goals
          </Button>
        )}
        <Button size="sm" variant="ai" icon="plus" to={NEW_GOAL}>
          New goal
        </Button>
      </div>
      {!shown.length ? (
        <p className="body-sm text-secondary">Set a goal and KAI will tell you what to focus on.{activePlans.length ? ` ${activePlans.length} study plan${activePlans.length === 1 ? '' : 's'} in My Study Plan.` : ''}</p>
      ) : (
        <ul className={s.stripList}>
          {shown.map((g) => {
            const m = measureOf(g, ctx);
            const st = shownStatus(g, ctx);
            const f = topFocusOf(g, ctx);
            return (
              <li key={g.id}>
                <Link to={goalPath(g.id)} className={s.stripRow}>
                  <KindIcon kind={g.kind} />
                  <span className={s.stripName}>
                    <span className="label-md text-primary">{g.title}</span>
                    <span className="body-xs text-tertiary tabular">
                      {m.now.value} → {m.target.value}
                    </span>
                  </span>
                  <span className={s.stripBar}>
                    <GoalBar now={m.bar.now} target={m.bar.target} label={`${g.title}: ${m.short}`} compact />
                  </span>
                  <StatusPill status={st.status} />
                  <span className={cx('body-sm text-secondary', s.stripNext)}>
                    {st.status === 'Draft' ? (
                      'Plan not added yet · Finish setting up'
                    ) : f ? (
                      <>
                        <span className="label-sm text-tertiary">Next</span>
                        <span>
                          <span className="text-primary">{f.a.title}</span> · {f.whenLabel}
                        </span>
                      </>
                    ) : (
                      'Nothing due in two weeks'
                    )}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}

/** Student Home: slim “My goals” card, up to 3 goals by urgency. */
export function HomeGoals() {
  const { myGoals, ctx } = useGoals();
  const top = useMemo(() => {
    const rank = { 'At risk': 0, 'Needs work': 1, Draft: 2, 'On track': 3, Paused: 9, Achieved: 9 };
    return myGoals
      .filter((g) => g.state === 'active')
      .map((g) => ({ g, st: shownStatus(g, ctx), f: topFocusOf(g, ctx), m: measureOf(g, ctx) }))
      .sort((a, b) => rank[a.st.status] - rank[b.st.status] || (a.f ? a.f.a.iso : '9').localeCompare(b.f ? b.f.a.iso : '9'))
      .slice(0, 3);
  }, [myGoals, ctx]);
  return (
    <Card aria-labelledby="sh-goals" className={s.homeCard}>
      <div className={s.homeHead}>
        <h2 id="sh-goals" className="heading-sm text-primary">
          <Icon name="target" size={14} /> My goals
        </h2>
        {top.length > 0 && (
          <Link className="label-sm text-link" to="/student/progress?tab=goals">
            View all
          </Link>
        )}
        <span className={s.grow} />
        <Button size="sm" variant="ai" icon="plus" to={NEW_GOAL}>
          New goal
        </Button>
      </div>
      {!top.length ? (
        <p className="body-sm text-secondary">Set a goal and KAI will tell you what to focus on.</p>
      ) : (
        <ul className={s.homeGrid}>
          {top.map(({ g, st, f, m }) => (
            <li key={g.id}>
              <Link to={goalPath(g.id)} className={s.homeRow}>
                <span className={s.homeRowTop}>
                  <span className={cx('label-md text-primary', s.ellipsis)}>{g.title}</span>
                  <StatusPill status={st.status} />
                </span>
                <span className="body-xs text-secondary tabular">
                  {m.short} · {m.score ? 'score from released marks' : m.now.label}
                </span>
                <GoalBar now={m.bar.now} target={m.bar.target} label={`${g.title}: ${m.short}`} compact />
                <span className={cx('body-xs text-secondary', s.ellipsis)}>
                  {st.status === 'Draft' ? (
                    <>
                      Plan not added yet · <span className="label-sm text-link">Finish setting up</span>
                    </>
                  ) : f ? (
                    <>
                      <strong>Next:</strong> {f.a.title} · {f.whenLabel}
                    </>
                  ) : (
                    'Nothing due in the next two weeks'
                  )}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/**
 * Home › Recommended next steps: `shown` = links of the next actions already in the My goals card (not repeated);
 * `top` = the top goal action across all goals when the card does not show it (more than 3 goals).
 */
export function useHomeGoalFocus() {
  const { myGoals, ctx } = useGoals();
  return useMemo(() => {
    const active = myGoals.filter((g) => g.state === 'active');
    const rank = { 'At risk': 0, 'Needs work': 1, Draft: 2, 'On track': 3, Paused: 9, Achieved: 9 };
    const inCard = active
      .map((g) => ({ g, st: shownStatus(g, ctx), f: topFocusOf(g, ctx) }))
      .sort((a, b) => rank[a.st.status] - rank[b.st.status] || (a.f ? a.f.a.iso : '9').localeCompare(b.f ? b.f.a.iso : '9'))
      .slice(0, 3);
    const shown = inCard.map((x) => x.f?.a.to).filter(Boolean) as string[];
    const best = focusAcross(myGoals, ctx, 1)[0] ?? null;
    return { shown, top: best && !shown.includes(best.a.to) ? best : null };
  }, [myGoals, ctx]);
}
