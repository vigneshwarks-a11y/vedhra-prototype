import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Badge, IconButton, Progress } from '@/components/primitives';
import { Card } from '@/components/composites';
import { Chip, Dialog, Input, KaiWorking, PageHeader, SegmentedControl, SelectField, Stepper, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { KaiChat } from '@/screens/student/kai/KaiChat';
import {
  addDays,
  dayLabel,
  deadlines,
  draftTasksFor,
  goalSuggestions,
  mondayOf,
  TODAY_ISO,
  toDate,
  weekdayOf,
  type DraftTask,
  type Goal,
  type GoalSuggestion,
  type PlanTask,
  type TaskKind,
} from '@/data/student/learn.sample';
import { classesOn, freeEveningSlot, isMissed, learn, uid, useLearn } from './store';
import s from './learn.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOURS = Array.from({ length: 14 }, (_, i) => 8 + i); // 08:00–21:00
const ROW = 60;
const KIND: Record<TaskKind, string> = { exam: 'Exam prep', goal: 'Supports your goal', other: 'Other study task' };
const classTone = (k: string) => (k === 'lab' ? s.cLab : k === 'tutorial' ? s.cTutorial : '');
const hm = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h + m / 60;
};
const mmToClock = (h: number) => `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

const PLAN_NEW = '/student/study-plan/new';
/** Old `?add=` ids → Study planning with KAI goals */
const ADD_TO_GOAL: Record<string, string> = { exam: 'midsem', btree: 'weak', avl: 'weak', perf: 'weak', assign: 'assignment', custom: 'other' };

type Proposal = { id: string; title: string; from: string; to: string; time: string; old: { iso: string; time: string } }[];

/** My study plan: learning goals, week / day view, Reschedule tasks with KAI, Add goal wizard. */
export function StudyPlan() {
  usePageBreadcrumb('My Study Plan');
  useKaiLauncher({ context: 'About your study plan', suggestions: ['What should I study tonight?', 'Move my missed tasks'] });
  const [params, setParams] = useSearchParams();
  const tasks = useLearn((st) => st.tasks);
  const goals = useLearn((st) => st.goals);
  const [week, setWeek] = useState(mondayOf(TODAY_ISO));
  const [mode, setMode] = useState<'week' | 'day'>('week');
  const [day, setDay] = useState(TODAY_ISO);
  const [reOpen, setReOpen] = useState(false);
  const [open, setOpen] = useState<PlanTask | null>(null);
  const [manage, setManage] = useState<Goal | null>(null);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const add = params.get('add');
  const wizard = params.get('wizard');

  const days = DAYS.map((_, i) => addDays(week, i));
  const inWeek = tasks.filter((t) => t.iso >= days[0] && t.iso <= days[6]);
  const doneN = inWeek.filter((t) => t.done).length;
  const hours = Math.round((inWeek.reduce((n, t) => n + t.mins, 0) / 60) * 10) / 10;
  const active = goals.filter((g) => g.status === 'active');

  const missed = tasks.filter(isMissed).sort((a, b) => (a.iso + a.time).localeCompare(b.iso + b.time));
  /** KAI's proposal: each missed task in the next free evening slot from `start`, one a day */
  const propose = (start: string): Proposal => {
    const placed: PlanTask[] = [...tasks];
    const out: Proposal = [];
    let d = start;
    missed.forEach((t) => {
      for (let i = 0; i < 14; i++) {
        const iso = addDays(d, i);
        const time = freeEveningSlot(iso, t.mins, placed, t.id);
        if (time) {
          out.push({ id: t.id, title: t.title, from: t.iso, to: iso, time, old: { iso: t.iso, time: t.time } });
          placed.push({ ...t, id: `${t.id}-p`, iso, time });
          d = addDays(iso, 1);
          break;
        }
      }
    });
    return out;
  };
  const startOf = (a: Record<string, string[]>) => (a.from?.[0] === 'tomorrow' ? addDays(TODAY_ISO, 1) : TODAY_ISO);
  const apply = (moved: Proposal) => {
    if (!moved.length) return;
    moved.forEach((p) => learn.updateTask(p.id, { iso: p.to, time: p.time }));
    setToast({ msg: `${moved.length} task${moved.length === 1 ? '' : 's'} moved · study plan updated`, undo: () => moved.forEach((p) => learn.updateTask(p.id, p.old)) });
  };

  // Old links (?add=<goal>) now open Study planning with KAI; the 3-step goal form stays at ?wizard=<goal>
  if (add) return <Navigate to={`/student/study-plan/new${ADD_TO_GOAL[add] ? `?goal=${ADD_TO_GOAL[add]}` : ''}`} replace />;
  if (wizard) {
    return (
      <GoalWizard
        initial={wizard}
        onCancel={() => setParams({}, { replace: true })}
        onAccepted={(g, ts) => {
          setParams({}, { replace: true });
          setWeek(mondayOf(ts[0]?.iso ?? TODAY_ISO));
          setDay(ts[0]?.iso ?? TODAY_ISO);
          setMode('day');
          setToast({ msg: `Plan accepted: ${ts.length} tasks added to My Study Plan`, undo: () => learn.removeGoal(g.id) });
        }}
      />
    );
  }

  return (
    <div className={s.page}>
      <PageHeader
        title="My Study Plan"
        subtitle="Learning goals and personal study tasks, planned around your classes"
        actions={
          <>
            <Button icon="plus" to={PLAN_NEW}>
              Add goal
            </Button>
            <Button variant="ai" icon="sparkles" to={PLAN_NEW}>
              Plan with KAI
            </Button>
          </>
        }
      />

      {active.length === 0 ? (
        <div className={s.noGoal}>
          <span className="heading-sm text-primary">No active learning goal</span>
          <span className="body-sm text-secondary">Set a goal to get a dated plan.</span>
          <span className={s.grow} />
          <Button icon="plus" to={PLAN_NEW}>
            Add goal
          </Button>
        </div>
      ) : (
        active.map((g) => <GoalCard key={g.id} goal={g} tasks={tasks.filter((t) => t.goalId === g.id)} onManage={() => setManage(g)} />)
      )}

      <Card className={s.planCard} aria-label="Study plan calendar">
        <div className={s.planBar}>
          <IconButton icon="chevron-left" aria-label="Previous week" onClick={() => setWeek(addDays(week, -7))} />
          <span className="heading-sm text-primary">
            {dayLabel(days[0])} – {dayLabel(days[6])}
          </span>
          <IconButton icon="chevron-right" aria-label="Next week" onClick={() => setWeek(addDays(week, 7))} />
          <span className="body-xs text-tertiary">
            {doneN} of {inWeek.length} tasks done this week, {hours} h planned
          </span>
          <span className={s.grow} />
          <SegmentedControl<'day' | 'week'>
            label="View"
            value={mode}
            onChange={(m) => {
              setMode(m);
              if (m === 'day' && (day < days[0] || day > days[6])) setDay(days[0]);
            }}
            items={[
              { id: 'day', label: 'Day' },
              { id: 'week', label: 'Week' },
            ]}
          />
          <Button variant="ai" onClick={() => setReOpen(true)}>
            Reschedule tasks with KAI
          </Button>
        </div>

        <ul className={s.legend} aria-label="Legend">
          <li className="body-xs text-secondary">
            <span className={cx(s.sw, s.swExam)} /> Exam prep
          </li>
          <li className="body-xs text-secondary">
            <span className={cx(s.sw, s.swGoal)} /> Supports your goal
          </li>
          <li className="body-xs text-secondary">
            <span className={cx(s.sw, s.swOther)} /> Other study task
          </li>
          <li className="body-xs text-secondary">
            <span className={cx(s.sw, s.swClass)} /> Class
          </li>
          <li className="body-xs text-secondary">
            <span className={cx(s.sw, s.swDeadline)} /> Deadline
          </li>
          <li className="body-xs text-secondary">
            <span className={cx(s.sw, s.swDone)} /> Completed
          </li>
          <li className="body-xs text-secondary">
            <span className={cx(s.sw, s.swMissed)} /> Missed
          </li>
        </ul>

        {mode === 'week' ? (
          <div className={s.weekScroll}>
            <div className={s.week}>
              <div className={s.weekCorner} />
              {days.map((d) => (
                <div key={d} className={cx(s.weekHead, d === TODAY_ISO && s.todayHead)}>
                  <button
                    type="button"
                    className={s.dayBtn}
                    onClick={() => {
                      setDay(d);
                      setMode('day');
                    }}
                    aria-label={`Open ${dayLabel(d)}`}
                  >
                    <span className={cx('label-md', s.dayNum, d === TODAY_ISO && s.todayNum)}>{toDate(d).getDate()}</span>
                    <span className={cx('body-sm', d === TODAY_ISO ? 'text-link' : 'text-primary')}>{weekdayOf(d)}</span>
                  </button>
                  {deadlines
                    .filter((x) => x.iso === d)
                    .map((x) => (
                      <span key={x.label} className={cx('body-xs', s.deadline)}>
                        {x.label}
                      </span>
                    ))}
                </div>
              ))}
              <div className={s.hoursCol}>
                {HOURS.map((h) => (
                  <span key={h} className="body-xs text-secondary">
                    {mmToClock(h)}
                  </span>
                ))}
              </div>
              {days.map((d) => (
                <div key={d} className={cx(s.dayCol, d === TODAY_ISO && s.todayCol)}>
                  {HOURS.map((h) => (
                    <div key={h} style={{ height: ROW, borderBottom: '1px solid var(--border-subtle)' }} aria-hidden="true" />
                  ))}
                  {classesOn(d)
                    .filter(() => toDate(d).getDay() !== 0 && toDate(d).getDay() !== 6)
                    .map((c) => (
                      <div key={c.id} className={cx(s.classBlock, classTone(c.kind))} style={{ top: (c.start - 8) * ROW + 4, height: (c.end - c.start) * ROW - 8 }}>
                        <span className="label-sm text-primary">{c.title}</span>
                        <span className="body-xs text-secondary">
                          {mmToClock(c.start)} · {c.room}
                        </span>
                      </div>
                    ))}
                  {tasks
                    .filter((t) => t.iso === d)
                    .map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        className={cx(s.taskBlock, s[`k_${t.kind}`], t.done && s.taskDone, isMissed(t) && s.taskMissed)}
                        style={{ top: (hm(t.time) - 8) * ROW + 4, height: Math.max(40, (t.mins / 60) * ROW - 8) }}
                        onClick={() => setOpen(t)}
                        aria-label={`${t.time} ${t.title}${t.kai ? ', planned with KAI' : ''}${t.done ? ', done' : isMissed(t) ? ', missed' : ''}`}
                      >
                        <span className={cx('label-sm text-primary', s.tTitle)}>{t.title}</span>
                        <span className="body-xs text-secondary">
                          {t.time} · {t.course ?? 'Personal'}
                        </span>
                      </button>
                    ))}
                </div>
              ))}
            </div>
          </div>
        ) : (
          <DayView
            days={days}
            day={day}
            setDay={setDay}
            tasks={tasks}
            onOpen={setOpen}
            onDone={(t) => {
              learn.updateTask(t.id, { done: true });
              setToast({ msg: `Done: ${t.title}`, undo: () => learn.updateTask(t.id, { done: false }) });
            }}
          />
        )}
      </Card>

      <TaskDialog
        task={open}
        onClose={() => setOpen(null)}
        onToggle={(t) => {
          learn.updateTask(t.id, { done: !t.done });
          setOpen(null);
          setToast(t.done ? { msg: 'Marked as not done' } : { msg: `Done: ${t.title}`, undo: () => learn.updateTask(t.id, { done: false }) });
        }}
        onRemove={(t) => {
          learn.removeTasks([t.id]);
          setOpen(null);
          setToast({ msg: 'Task removed from your plan', undo: () => learn.addTasks([t]) });
        }}
      />
      <Dialog
        open={!!manage}
        onClose={() => setManage(null)}
        title="Manage goal"
        description={manage ? `${manage.title} · target ${dayLabel(manage.target)}` : ''}
        footer={
          <>
            <Button
              variant="danger"
              onClick={() => {
                if (!manage) return;
                const g = manage;
                const ts = tasks.filter((t) => t.goalId === g.id);
                learn.removeGoal(g.id);
                setManage(null);
                setToast({
                  msg: 'Goal and its tasks removed',
                  undo: () => {
                    learn.addGoal(g);
                    learn.addTasks(ts);
                  },
                });
              }}
            >
              Remove goal
            </Button>
            <Button variant="primary" onClick={() => setManage(null)}>
              Keep goal
            </Button>
          </>
        }
      >
        {manage && (
          <ul className={s.plainList}>
            {tasks
              .filter((t) => t.goalId === manage.id)
              .map((t) => (
                <li key={t.id} className={s.stillRow}>
                  <Icon name={t.done ? 'check' : 'clock'} size={14} className={t.done ? s.okIcon : undefined} />
                  <span className="body-sm text-primary">{t.title}</span>
                  <span className="body-xs text-tertiary">
                    {dayLabel(t.iso)}, {t.time}
                  </span>
                </li>
              ))}
            <li className="body-xs text-tertiary">How you’ll know: {manage.crit}</li>
          </ul>
        )}
      </Dialog>
      <KaiChat
        open={reOpen}
        onClose={() => setReOpen(false)}
        title="Reschedule tasks with KAI"
        context="My Study Plan · uses your timetable, classes and study plan"
        intro={
          missed.length
            ? `You have ${missed.length} missed task${missed.length === 1 ? '' : 's'}. I’ll move ${missed.length === 1 ? 'it' : 'them'} into free evenings after your classes, one a day, and show you the new dates before anything changes. Missing a task never changes your grades.`
            : 'You have no missed tasks right now, so there is nothing to move. Your study plan stays as it is.'
        }
        pulled={missed.length ? { lead: 'Missed tasks I found:', bullets: missed.map((t) => `${t.title} · was ${dayLabel(t.iso)}, ${t.time}`) } : undefined}
        steps={
          missed.length
            ? [
                {
                  id: 'from',
                  ask: 'From when should I start placing them?',
                  label: 'Start from',
                  options: [
                    { value: 'today', label: 'Today', hint: `${dayLabel(TODAY_ISO)} evening` },
                    { value: 'tomorrow', label: 'Tomorrow', hint: `${dayLabel(addDays(TODAY_ISO, 1))} evening` },
                  ],
                  suggest: ['today'],
                  why: 'Starting today keeps you closest to your original plan.',
                },
              ]
            : []
        }
        working={(a) =>
          missed.length
            ? ['Read your timetable and classes for the next 2 weeks', `Looked for free evening slots from ${dayLabel(startOf(a))}`, `Placed ${propose(startOf(a)).length} of ${missed.length} tasks, one evening each`]
            : ['Checked your study plan for missed tasks']
        }
        resultTitle={missed.length ? 'KAI’s reschedule proposal' : 'Nothing to reschedule'}
        renderResult={(a) => {
          const p = propose(startOf(a));
          if (!missed.length) return <p className="body-sm text-secondary">No missed tasks. Your plan is up to date.</p>;
          return (
            <div className={s.proposal} role="region" aria-label="KAI’s reschedule proposal">
              {p.map((x) => (
                <p key={x.id} className="body-sm text-primary">
                  {x.title}: {dayLabel(x.from)} →{' '}
                  <strong>
                    {dayLabel(x.to)}, {x.time}
                  </strong>
                </p>
              ))}
            </div>
          );
        }}
        followUps={
          missed.length
            ? [
                { label: 'Why evenings?', reply: 'Your classes end by 16:00 on most days, and your evenings have the longest free blocks. I keep one task per evening so no day gets heavy.' },
                { label: 'Does this change my grades?', reply: 'No. Study tasks are personal. Missing or moving one never changes your marks or attendance.' },
              ]
            : undefined
        }
        confirmLabel={(a) => (missed.length ? `Move ${propose(startOf(a)).length} task${propose(startOf(a)).length === 1 ? '' : 's'}` : 'Done')}
        onConfirm={(a) => {
          setReOpen(false);
          apply(propose(startOf(a)));
        }}
        secondary={
          missed.length
            ? {
                label: 'Keep as is',
                icon: 'close',
                onClick: () => {
                  setReOpen(false);
                  setToast({ msg: 'Kept as is. Missed tasks stay where they were.' });
                },
              }
            : undefined
        }
        footnote="Nothing moves until you confirm. You can undo from the message that follows."
      />
      {toast && (
        <Toast
          tone="success"
          message={toast.msg}
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => {
                    toast.undo?.();
                    setToast(null);
                  },
                }
              : undefined
          }
          onClose={closeToast}
        />
      )}
    </div>
  );
}

function GoalCard({ goal, tasks, onManage }: { goal: Goal; tasks: PlanTask[]; onManage: () => void }) {
  const done = tasks.filter((t) => t.done).length;
  const next = [...tasks].filter((t) => !t.done).sort((a, b) => (a.iso + a.time).localeCompare(b.iso + b.time))[0];
  return (
    <section className={s.goalCard} aria-label={`Active learning goal: ${goal.title}`}>
      <div className={s.navRow}>
        <Badge tone="info">Active learning goal</Badge>
        <span className="heading-sm text-primary">{goal.title}</span>
        <span className="body-xs text-tertiary">
          {[...new Set(tasks.map((t) => t.course).filter(Boolean))].join(', ') || 'CS-601'} · target {dayLabel(goal.target)}
        </span>
        {goal.format === 'Planned with KAI' && <Badge tone="ai">Planned with KAI</Badge>}
        <span className={s.grow} />
        <Button size="sm" onClick={onManage}>
          Manage goal
        </Button>
      </div>
      <div className={s.goalGrid}>
        <div>
          <span className="label-sm text-secondary">Next task</span>
          <p className="body-sm text-primary">{next ? `${next.title} · ${dayLabel(next.iso)}, ${next.time}` : 'All tasks done'}</p>
        </div>
        <div>
          <span className="label-sm text-secondary">Goal tasks completed</span>
          <p className="label-md text-primary tabular">
            {done} of {tasks.length}
          </p>
          <Progress value={tasks.length ? (done / tasks.length) * 100 : 0} tone="success" label="Goal tasks completed" />
        </div>
        <div>
          <span className="label-sm text-secondary">Goal achievement</span>
          <p className="body-sm text-primary">Not checked yet. {goal.crit}.</p>
        </div>
      </div>
    </section>
  );
}

function DayView({ days, day, setDay, tasks, onOpen, onDone }: { days: string[]; day: string; setDay: (d: string) => void; tasks: PlanTask[]; onOpen: (t: PlanTask) => void; onDone: (t: PlanTask) => void }) {
  const wd = toDate(day).getDay();
  const classes = wd === 0 || wd === 6 ? [] : classesOn(day);
  const items = [
    ...classes.map((c) => ({
      key: c.id,
      t: c.start,
      el: (
        <div key={c.id} className={cx(s.dayItem, s.dayClass, classTone(c.kind))}>
          <span className={s.dayTime}>
            <span className="label-md text-primary tabular">{mmToClock(c.start)}</span>
            <span className="body-xs text-secondary tabular">{mmToClock(c.end)}</span>
          </span>
          <span className={s.col}>
            <span className="label-md text-primary">{c.title}</span>
            <span className="body-xs text-secondary">
              {c.room} · {c.kind === 'lab' ? 'Lab' : 'Class'} · {c.who}
            </span>
          </span>
          <Button size="sm" to="/student/timetable">
            Open
          </Button>
        </div>
      ),
    })),
    ...tasks
      .filter((t) => t.iso === day)
      .map((t) => ({
        key: t.id,
        t: hm(t.time),
        el: (
          <div key={t.id} className={cx(s.dayItem, s[`k_${t.kind}`], t.done && s.taskDone, isMissed(t) && s.taskMissed)}>
            <span className={s.dayTime}>
              <span className="label-md text-primary tabular">{t.time}</span>
              <span className="body-xs text-secondary tabular">{mmToClock(hm(t.time) + t.mins / 60)}</span>
            </span>
            <span className={s.col}>
              <span className={cx('label-md text-primary', s.tTitle)}>{t.title}</span>
              <span className="body-xs text-secondary">
                {KIND[t.kind]} · {t.course ?? 'Personal'} · {t.mins} min · {t.done ? 'Done' : isMissed(t) ? 'Missed' : 'To do'}
              </span>
              {t.kai && (
                <span className={cx('label-sm', s.kaiTag)}>
                  <Icon name="sparkles" size={12} /> Planned with KAI{t.type ? ` · ${t.type}` : ''}
                </span>
              )}
            </span>
            <Button size="sm" icon={t.done ? null : 'check'} onClick={() => (t.done ? onOpen(t) : onDone(t))}>
              {t.done ? 'Details' : 'Mark done'}
            </Button>
          </div>
        ),
      })),
  ].sort((a, b) => a.t - b.t);
  return (
    <div className={s.col} style={{ gap: 12 }}>
      <div className={s.dayChips} role="tablist" aria-label="Day">
        {days.map((d) => (
          <button key={d} type="button" role="tab" aria-selected={d === day} className={cx(s.dayChip, d === day && s.dayChipOn)} onClick={() => setDay(d)}>
            <span className="label-sm">{weekdayOf(d)}</span>
            <span className="heading-sm">{toDate(d).getDate()}</span>
          </button>
        ))}
      </div>
      {deadlines
        .filter((x) => x.iso === day)
        .map((x) => (
          <p key={x.label} className={cx('body-xs', s.deadline)}>
            Deadline · {x.label}
          </p>
        ))}
      {items.length ? <div className={s.dayList}>{items.map((i) => i.el)}</div> : <p className="body-sm text-secondary">Nothing planned for {dayLabel(day)}.</p>}
    </div>
  );
}

function TaskDialog({ task, onClose, onToggle, onRemove }: { task: PlanTask | null; onClose: () => void; onToggle: (t: PlanTask) => void; onRemove: (t: PlanTask) => void }) {
  if (!task) return null;
  return (
    <Dialog
      open
      onClose={onClose}
      title={task.title}
      description={`${dayLabel(task.iso)}, ${task.time} · ${task.mins} min · ${KIND[task.kind]}${task.course ? ` · ${task.course}` : ''}${task.kai ? ' · Planned with KAI' : ''}`}
      footer={
        <>
          <Button onClick={() => onRemove(task)}>Remove</Button>
          {task.to && (
            <Button to={task.to} onClick={onClose}>
              Open
            </Button>
          )}
          <Button variant="primary" icon={task.done ? null : 'check'} onClick={() => onToggle(task)}>
            {task.done ? 'Mark as not done' : 'Mark done'}
          </Button>
        </>
      }
    >
      <p className="body-sm text-secondary">{task.done ? 'Done.' : isMissed(task) ? 'Missed. Reschedule tasks with KAI moves it to a free evening.' : 'To do.'} Missing one never changes your grades.</p>
    </Dialog>
  );
}

/* ───────────── Add goal: 3 steps ───────────── */

const ICON: Record<GoalSuggestion['icon'], IconName> = { exam: 'exam', book: 'book', task: 'task', 'trend-up': 'trend-up', plus: 'plus' };
const FORMATS = ['Mixed', 'Reading', 'Video', 'Worked examples', 'Practice'];

function GoalWizard({ initial, onCancel, onAccepted }: { initial: string; onCancel: () => void; onAccepted: (g: Goal, tasks: PlanTask[]) => void }) {
  const preset = goalSuggestions.find((g) => g.id === initial);
  const [step, setStep] = useState(preset ? 1 : 0);
  const [sug, setSug] = useState<GoalSuggestion | null>(preset ?? null);
  const [title, setTitle] = useState(preset && preset.kind !== 'custom' ? preset.title : '');
  const [target, setTarget] = useState(preset?.target ?? '2026-12-02');
  const [mins, setMins] = useState(45);
  const [daysSel, setDaysSel] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Sat']);
  const [format, setFormat] = useState('Mixed');
  const [crit, setCrit] = useState(preset?.crit ?? '');
  const [draft, setDraft] = useState<DraftTask[]>([]);
  const [working, setWorking] = useState(-1);
  const all = useLearn((st) => st.tasks);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'start' });
  }, [step]);

  const choose = (g: GoalSuggestion) => {
    setSug(g);
    setTitle(g.kind === 'custom' ? '' : g.title);
    setTarget(g.target);
    setCrit(g.crit);
    setStep(1);
  };

  const dateOptions = useMemo(() => Array.from({ length: 21 }, (_, i) => addDays(TODAY_ISO, i + 1)), []);
  const candidates = useMemo(() => {
    const out: string[] = [];
    for (let i = 1; i <= 30; i++) {
      const iso = addDays(TODAY_ISO, i);
      if (iso > target) break;
      out.push(iso);
    }
    return out;
  }, [target]);
  const preferred = candidates.filter((d) => daysSel.includes(weekdayOf(d)));
  const fill = preferred.length < 3;
  const useDays = fill ? candidates : preferred;

  const build = () => {
    if (!sug) return;
    const base = draftTasksFor(sug, title);
    const n = base.length;
    setDraft(base.map((b, i) => ({ ...b, iso: useDays[Math.min(useDays.length - 1, Math.floor((i * useDays.length) / n))] ?? target })));
    setWorking(0);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const tick = (k: number) => {
      if (k >= 3) {
        setWorking(-1);
        setStep(2);
        return;
      }
      setWorking(k);
      timer.current = window.setTimeout(() => tick(k + 1), reduce ? 150 : 450);
    };
    tick(0);
  };

  const busyDays = [...new Set(draft.map((d) => d.iso))].filter((d) => {
    const wd = toDate(d).getDay();
    return wd !== 0 && wd !== 6 && classesOn(d).length > 0;
  });

  const accept = () => {
    if (!sug) return;
    const g: Goal = {
      id: uid('g'),
      title: title.trim(),
      courseId: 'cs-601',
      kind: sug.kind,
      target,
      mins,
      days: daysSel,
      format,
      crit: crit.trim() || 'Answer at least 4 of 5 questions correctly in a final check',
      status: 'active',
    };
    const placed: PlanTask[] = [...all];
    const ts: PlanTask[] = draft.map((d) => {
      const time = freeEveningSlot(d.iso, d.mins, placed) ?? '19:00';
      const t: PlanTask = {
        id: uid('gt'),
        title: d.title,
        iso: d.iso,
        time,
        mins: d.mins,
        kind: sug.kind === 'exam' ? 'exam' : 'goal',
        course: 'CS-601',
        goalId: g.id,
        to: /Practise|Final check/.test(d.title) ? `/student/courses/cs-601/practice?topic=${sug.topic ?? 'avl'}` : undefined,
      };
      placed.push(t);
      return t;
    });
    learn.addGoal(g);
    learn.addTasks(ts);
    onAccepted(g, ts);
  };

  const canNext = title.trim().length > 0 && daysSel.length > 0;

  return (
    <div className={s.page} ref={ref}>
      <PageHeader title="Add goal" subtitle="KAI plans dated tasks around your classes. Nothing is added until you accept." />
      <Card className={s.wizard} aria-label="Add goal">
        <Stepper steps={['Choose a goal', 'Preferences', 'Review KAI’s plan']} current={step} />

        {step === 0 && (
          <>
            <p className="body-sm text-secondary">Pick a suggestion or create your own.</p>
            <div className={s.sugGrid}>
              {goalSuggestions.map((g) => (
                <button key={g.id} type="button" className={cx(s.sug, g.kind === 'custom' && s.sugCustom)} onClick={() => choose(g)}>
                  <span className={cx('label-sm text-ai', s.sugCat)}>
                    <Icon name={ICON[g.icon]} size={14} />
                    {g.category}
                  </span>
                  <span className="label-md text-primary">{g.title}</span>
                  <span className="body-xs text-secondary">
                    {g.kind !== 'custom' && <strong>Why: </strong>}
                    {g.why}
                  </span>
                </button>
              ))}
            </div>
            <div className={s.navRow}>
              <Button onClick={onCancel}>Back to plan</Button>
            </div>
          </>
        )}

        {step === 1 && (
          <>
            {working >= 0 ? (
              <KaiWorking
                title="KAI is planning your tasks"
                steps={['Reading your timetable and free evenings', 'Checking deadlines before the target', `Placing ${sug ? draftTasksFor(sug, title).length : 6} tasks`]}
                current={working}
                source="From your timetable, deadlines and results"
              />
            ) : (
              <div className={s.prefGrid}>
                <div className={cx(s.field, s.wide)}>
                  <span className="label-md text-primary">Goal</span>
                  <Input aria-label="Goal" value={title} placeholder="e.g. Understand B-tree deletion" onChange={(e) => setTitle(e.target.value)} />
                </div>
                <div className={s.field}>
                  <span className="label-md text-primary">Target date</span>
                  <SelectField label="Target date" value={target} onChange={setTarget} options={dateOptions.map((d) => ({ value: d, label: dayLabel(d) }))} />
                </div>
                <div className={s.field}>
                  <span className="label-md text-primary">Time per study day</span>
                  <div className={s.chips} role="group" aria-label="Time per study day">
                    {[30, 45, 60, 90].map((m) => (
                      <Chip key={m} solid selected={mins === m} onClick={() => setMins(m)}>
                        {m} min
                      </Chip>
                    ))}
                  </div>
                </div>
                <div className={s.field}>
                  <span className="label-md text-primary">Preferred days</span>
                  <div className={s.chips} role="group" aria-label="Preferred days">
                    {DAYS.map((d) => (
                      <Chip key={d} solid selected={daysSel.includes(d)} onClick={() => setDaysSel((v) => (v.includes(d) ? v.filter((x) => x !== d) : [...v, d]))}>
                        {d}
                      </Chip>
                    ))}
                  </div>
                  {daysSel.length === 0 && <span className="body-xs text-danger">Pick at least one day.</span>}
                </div>
                <div className={s.field}>
                  <span className="label-md text-primary">Preferred format</span>
                  <div className={s.chips} role="group" aria-label="Preferred format">
                    {FORMATS.map((f) => (
                      <Chip key={f} solid selected={format === f} onClick={() => setFormat(f)}>
                        {f}
                      </Chip>
                    ))}
                  </div>
                </div>
                <div className={cx(s.field, s.wide)}>
                  <span className="label-md text-primary">How you’ll know you’ve reached it</span>
                  <Input
                    aria-label="How you’ll know you’ve reached it"
                    value={crit}
                    placeholder="e.g. Answer at least 4 of 5 questions on B-tree insert correctly in a final check"
                    onChange={(e) => setCrit(e.target.value)}
                  />
                  <span className="body-xs text-tertiary">Watching a video alone doesn’t count as understanding.</span>
                </div>
              </div>
            )}
            <div className={s.navRow}>
              <Button onClick={() => (preset ? onCancel() : setStep(0))} disabled={working >= 0}>
                Back
              </Button>
              <span className={s.grow} />
              <Button variant="primary" disabled={!canNext || working >= 0} onClick={build}>
                Review KAI’s plan
              </Button>
            </div>
          </>
        )}

        {step === 2 && sug && (
          <>
            <div className={s.navRow}>
              <Badge>Not active yet</Badge>
              <span className="heading-sm text-primary">{title}</span>
              <span className="body-xs text-tertiary">
                Target {dayLabel(target)} · {mins} min per study day · {daysSel.join(', ')} · {format}
              </span>
            </div>
            <div className={s.why}>
              <div>
                <span className="caption-overline text-tertiary">Why this goal</span>
                <p className="body-sm text-primary">{sug.why}</p>
              </div>
              <div>
                <span className="caption-overline text-tertiary">Evidence considered</span>
                <ul className={s.tight}>
                  {sug.evidence.map((e) => (
                    <li key={e} className="body-sm text-primary">
                      {e}
                    </li>
                  ))}
                </ul>
              </div>
              <div>
                <span className="caption-overline text-tertiary">How completion is measured</span>
                <p className="body-sm text-primary">{crit.trim() || 'Answer at least 4 of 5 questions correctly in a final check'}</p>
              </div>
            </div>
            {fill && (
              <p className={cx('body-sm', s.warnRow)}>
                <Icon name="calendar" size={14} /> Your preferred days leave fewer than three study days before the target, so KAI also used the other days until {dayLabel(target)}. Change the target date or days to
                spread it out.
              </p>
            )}
            {busyDays.length > 0 && (
              <p className={cx('body-sm', s.warnRow)}>
                <Icon name="calendar" size={14} />{' '}
                {busyDays
                  .slice(0, 2)
                  .map(
                    (d) =>
                      `${dayLabel(d)} already has ${classesOn(d).length} class${classesOn(d).length > 1 ? 'es' : ''} (${classesOn(d)
                        .map((c) => `${c.title} ${mmToClock(c.start)}`)
                        .join(', ')})`,
                  )
                  .join('; ')}
                {busyDays.length > 2 ? ` and ${busyDays.length - 2} more days have classes` : ''}. KAI placed tasks in the evening.
              </p>
            )}
            <ol className={s.draftList}>
              {draft.map((d, i) => (
                <li key={`${i}-${d.title}`} className={s.draftRow}>
                  <span className={cx('label-sm', s.num)}>{i + 1}</span>
                  <span className={s.col}>
                    <span className="label-md text-primary">{d.title}</span>
                    <span className="body-xs text-tertiary">{d.mins} min</span>
                  </span>
                  <SelectField
                    size="sm"
                    label={`Date for task ${i + 1}`}
                    value={d.iso}
                    onChange={(v) => setDraft((x) => x.map((t, j) => (j === i ? { ...t, iso: v } : t)))}
                    options={candidates.map((c) => ({ value: c, label: dayLabel(c) }))}
                  />
                  {d.alts.length > 0 ? (
                    <SelectField
                      size="sm"
                      label={`Use instead for task ${i + 1}`}
                      value=""
                      onChange={(v) => v && setDraft((x) => x.map((t, j) => (j === i ? { ...t, title: v.replace(/ instead$/, ''), alts: [`${t.title} instead`, ...t.alts.filter((a) => a !== v)] } : t)))}
                      options={[{ value: '', label: 'Use instead…' }, ...d.alts.map((a) => ({ value: a, label: a }))]}
                    />
                  ) : (
                    <span />
                  )}
                  <Button size="sm" onClick={() => setDraft((x) => x.filter((_, j) => j !== i))}>
                    Remove
                  </Button>
                </li>
              ))}
              {draft.length === 0 && <p className="body-sm text-secondary">No tasks left. Go back to change your preferences.</p>}
            </ol>
            <div className={s.navRow}>
              <Button onClick={() => setStep(1)}>Back</Button>

              <span className={s.grow} />
              <Button variant="primary" disabled={draft.length === 0} onClick={accept}>
                Accept plan
              </Button>
            </div>
          </>
        )}
      </Card>
      <p className="body-xs text-tertiary">
        Goals are personal. <Link to="/student/settings/kai">KAI Settings</Link> lists what KAI can use.
      </p>
    </div>
  );
}
