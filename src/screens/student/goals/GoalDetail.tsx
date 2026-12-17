import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { useChartTip } from '@/components/ChartTip';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { WorkspaceMenu, type WorkspaceMenuItem } from '@/screens/faculty/courses/workspace/WorkspaceMenu';
import { Badge } from '@/components/primitives';
import { Card, KaiNote } from '@/components/composites';
import { BackLink, Input, TextArea, Toast } from '@/components/controls';
import { AgentLoader } from '@/components/kai/AgentWorkspace';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKaiLauncher } from '@/layout/KaiContext';
import { addDays, dayLabel, TODAY_ISO } from '@/data/student/learn.sample';
import { learnedFromResults, marksOf } from '@/data/student/goals.sample';
import { learn } from '@/screens/student/learn/store';
import {
  actionsOf,
  candidatesFor,
  daysUntil,
  draftActions,
  fmt1,
  habitDoneThisWeek,
  KIND_META,
  kaiSim,
  linkedOwner,
  measureOf,
  planTasks,
  plural,
  proposeGrades,
  scenario,
  shownStatus,
  simulates,
  suggestSlot,
  taskDone,
  titleOf,
  unitsOf,
  courseState,
} from './model';
import { cx, ContextRow, FixedVsOpen, GoalBar, KaiTag, KindIcon, StatusPill, UnitCards } from './GoalParts';
import { NEW_GOAL } from './GoalsHub';
import type { LifeStep, StudentGoal } from './types';
import { removal, useGoals } from './useGoals';
import { courseMarks } from '@/data/student/goals.sample';
import s from './goals.module.css';
import { DateField } from '@/components/DateField';

const STEPS: { id: LifeStep; label: string }[] = [
  { id: 'set', label: 'Set goal' },
  { id: 'path', label: 'Recommended path' },
  { id: 'simulate', label: 'Try it out' },
  { id: 'plan', label: 'Add to my plan' },
  { id: 'track', label: 'Track progress' },
];
const ORDER = STEPS.map((x) => x.id);
const HUB = '/student/progress?tab=goals';
const stamp = () => TODAY_ISO;

/** /student/progress/goals/:goalId?step=… · one goal: Set goal → Recommended path → Try it out → Add to my plan → Track progress. */
export function GoalDetail() {
  const { goalId } = useParams();
  const { myGoals } = useGoals();
  const g = myGoals.find((x) => x.id === goalId);
  usePageBreadcrumb(`My progress / Goals / ${g?.title ?? 'Goal'}`);
  useKaiLauncher({ context: 'About this goal', suggestions: ['What should I do first for this goal?', 'Is this target realistic?'], offset: 72 });
  if (!g)
    return (
      <div className={s.page}>
        <BackLink to={HUB}>Goals</BackLink>
        <Card className={s.empty}>
          <h1 className="heading-md text-primary">This goal isn’t here any more</h1>
          <p className="body-sm text-secondary">It may have been removed. Your other goals are on the Goals tab.</p>
          <Button to={HUB}>Back to goals</Button>
        </Card>
      </div>
    );
  return <Detail key={g.id} g={g} />;
}

function Detail({ g }: { g: StudentGoal }) {
  const { myGoals, ctx } = useGoals();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const step: LifeStep = (ORDER.includes(params.get('step') as LifeStep) ? params.get('step') : g.step) as LifeStep;
  const go = (st: LifeStep) => {
    setParams({ step: st }, { replace: false });
    if (ORDER.indexOf(st) > ORDER.indexOf(g.step)) learn.updateMyGoal(g.id, (x) => ({ ...x, step: st }));
    window.scrollTo({ top: 0 });
  };
  const [toast, setToast] = useState<{ m: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const m = measureOf(g, ctx);
  const st = shownStatus(g, ctx);
  const sim = g.sim ?? kaiSim(g);
  const proj = simulates(g) ? scenario(g, sim) : null;
  const save = (fn: (x: StudentGoal) => StudentGoal) => learn.updateMyGoal(g.id, (x) => ({ ...fn(x), updatedAt: stamp() }));

  const remove = () => {
    const r = learn.removeMyGoal(g.id);
    removal.last = r;
    navigate(HUB, { state: { removed: g.title } });
  };

  const [confirmRemove, setConfirmRemove] = useState(false);
  const menuItems: WorkspaceMenuItem[] = [
    g.state === 'paused'
      ? { label: 'Resume', icon: 'play', onClick: () => save((x) => ({ ...x, state: 'active', history: [...x.history, { at: stamp(), text: 'Resumed' }] })) }
      : {
          label: 'Pause',
          icon: 'pause',
          disabled: g.state !== 'active',
          onClick: () => (
            save((x) => ({ ...x, state: 'paused', history: [...x.history, { at: stamp(), text: 'Paused' }] })),
            setToast({ m: 'Goal paused · it stays on the Goals tab', undo: () => save((x) => ({ ...x, state: 'active' })) })
          ),
        },
    g.state !== 'achieved'
      ? {
          label: 'Mark achieved',
          icon: 'check',
          onClick: () => (
            save((x) => ({ ...x, state: 'achieved', history: [...x.history, { at: stamp(), text: 'Marked achieved' }] })),
            setToast({ m: 'Marked achieved. Well done.', undo: () => save((x) => ({ ...x, state: 'active' })) })
          ),
        }
      : { label: 'Reopen', icon: 'refresh', onClick: () => save((x) => ({ ...x, state: 'active' })) },
    { label: 'Remove', icon: 'delete', danger: true, onClick: () => setConfirmRemove(true) },
  ];
  const steps = STEPS.filter((x) => !(x.id === 'simulate' && !simulates(g)));
  const back = (to: LifeStep | 'hub') => () => (to === 'hub' ? navigate(HUB) : go(to));
  let body: ReactNode;
  if (step === 'set') body = <SetStep g={g} onBack={back('hub')} onDone={() => go('path')} />;
  else if (step === 'path') body = <PathStep g={g} all={myGoals} onBack={back('set')} go={go} />;
  else if (step === 'simulate') body = <SimStep g={g} onBack={back('path')} onApply={(v) => (save((x) => ({ ...x, sim: v })), go('plan'))} />;
  else if (step === 'plan')
    body = (
      <PlanStep
        g={g}
        all={myGoals}
        onBack={back(simulates(g) ? 'simulate' : 'path')}
        onSaved={(n) => (setToast({ m: `${plural(n, 'task')} added to My Study Plan · they show in Study Plan and on Home` }), go('track'))}
      />
    );
  else body = <TrackStep g={g} all={myGoals} onBack={back('plan')} onSaved={() => setToast({ m: 'Check-in saved · KAI will use it next week' })} />;

  return (
    <div className={s.page}>
      <BackLink to={HUB}>Goals</BackLink>
      <div className={s.detailHead}>
        <KindIcon kind={g.kind} size={20} />
        <div className={s.grow}>
          <p className="caption-overline text-tertiary">
            {KIND_META[g.kind].label}
            {g.parentId ? ` · linked to ${myGoals.find((x) => x.id === g.parentId)?.title ?? 'a removed goal'}` : ''}
          </p>
          <h1 className="heading-xl text-primary">
            {g.title} {g.by === 'kai' && <KaiTag />} <StatusPill status={st.status} />
          </h1>
          <p className="body-sm text-secondary">
            {st.why} · {g.hoursWeek} h a week · set {dayLabel(g.createdAt)}
          </p>
        </div>
        <div className={s.headActions}>
          <Button size="sm" variant="ai" icon="edit" to={`${NEW_GOAL}?edit=${g.id}`}>
            Change goal with KAI
          </Button>
          <WorkspaceMenu label="Goal actions" trigger="dots" items={menuItems} />
        </div>
      </div>

      {confirmRemove && (
        <div className={s.confirmBar} role="alert">
          <Icon name="delete" size={16} />
          <span className={cx('label-md text-primary', s.grow)}>Remove this goal?</span>
          <Button size="sm" onClick={() => setConfirmRemove(false)}>
            Cancel
          </Button>
          <Button size="sm" variant="danger" icon="delete" onClick={remove}>
            Remove
          </Button>
        </div>
      )}

      {g.revised && !g.revised.reviewed && (
        <KaiNote
          actions={
            <Button size="sm" onClick={() => save((x) => ({ ...x, revised: x.revised && { ...x.revised, reviewed: true } }))}>
              Mark reviewed
            </Button>
          }
          source="History is kept under Track progress. Review the recommended path and your plan, since some actions may have changed."
        >
          Revised {dayLabel(g.revised.at)}: {g.revised.from} → {g.revised.to}
        </KaiNote>
      )}

      <nav aria-label="Goal steps">
        <ol className={s.life}>
          {steps.map((x, i) => {
            const cur = x.id === step;
            const reached = ORDER.indexOf(x.id) <= ORDER.indexOf(g.step);
            return (
              <li key={x.id} className={cx(s.lifeStep, cur && s.lifeCur, reached && !cur && s.lifeDone)}>
                <button type="button" aria-current={cur ? 'step' : undefined} onClick={() => go(x.id)}>
                  <span className={s.lifeN} aria-hidden="true">
                    {reached && !cur ? '✓' : i + 1}
                  </span>
                  <span className="label-md">{x.label}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <ContextRow m={m} deadline={g.deadline} projected={proj && step !== 'set' ? proj.value : undefined} />

      {body}

      {toast && <Toast tone="success" message={toast.m} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} onClose={closeToast} />}
    </div>
  );
}

/** Sticky bottom bar: Back plus one primary next action. */
function StepBar({ onBack, primary, extra }: { onBack: () => void; primary: ReactNode; extra?: ReactNode }) {
  return (
    <div className={s.stickyBar} role="region" aria-label="Next step">
      <Button icon="chevron-left" onClick={onBack}>
        Back
      </Button>
      <span className={s.grow} />
      {extra}
      {primary}
    </div>
  );
}

/* ════════════ 2 · Recommended path ════════════ */

function PathStep({ g, all, onBack, go }: { g: StudentGoal; all: StudentGoal[]; onBack: () => void; go: (s: LifeStep) => void }) {
  const actions = actionsOf(g);
  const units = useMemo(() => unitsOf(g), [g]);
  const included = actions.filter((a) => a.included && !linkedOwner(g, a, all));
  const weekMins = included.filter((a) => daysUntil(a.iso) <= 7).reduce((n, a) => n + a.mins, 0);
  const toggle = (id: string) => learn.updateMyGoal(g.id, (x) => ({ ...x, actions: actionsOf(x).map((a) => (a.id === id ? { ...a, included: !a.included } : a)), updatedAt: TODAY_ISO }));
  return (
    <>
      <Card className={s.card}>
        <div className={s.sectionHead}>
          <div className={s.grow}>
            <h2 className="heading-sm text-primary">What to focus on</h2>
            <p className="body-xs text-tertiary">
              One card per {g.kind === 'sgpa' ? 'course, weighted by credits' : g.kind === 'grade' ? 'part of the grade' : g.kind === 'attendance' ? 'course below target' : 'part of this goal'} · ordered by weighted gap
              · tick the actions you will do
            </p>
          </div>
          <Badge tone="ai">
            <Icon name="sparkles" size={12} /> Drafted by KAI
          </Badge>
        </div>
        <UnitCards goal={g} units={units} actions={actions} all={all} onToggle={toggle} />
        <FixedVsOpen units={units} />
        <p className={cx('body-sm', weekMins > g.hoursWeek * 60 ? 'text-warning' : 'text-secondary')}>
          {plural(included.length, 'action')} included · {Math.round(weekMins / 6) / 10} h due in the next 7 days of your {g.hoursWeek} h a week
          {weekMins > g.hoursWeek * 60 ? '. That is more than your weekly time: untick one or raise your hours on Set goal.' : '.'}
        </p>
      </Card>
      {g.kind === 'sgpa' && (
        <Card className={s.card}>
          <h2 className="heading-sm text-primary">What KAI learned from your results</h2>
          <ul className={s.lessons}>
            {learnedFromResults.map((x) => (
              <li key={x.title}>
                <span className="label-sm text-ai">
                  <Icon name="sparkles" size={12} /> {x.title}
                </span>
                <span className="body-xs text-secondary">{x.body}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <StepBar
        onBack={onBack}
        extra={<Button onClick={() => go('plan')}>Skip, use KAI’s suggestion</Button>}
        primary={
          simulates(g) ? (
            <Button variant="primary" onClick={() => go('simulate')}>
              Try it out
            </Button>
          ) : (
            <Button variant="primary" onClick={() => go('plan')}>
              Continue to my plan
            </Button>
          )
        }
      />
    </>
  );
}

/* ════════════ 1 · Set goal ════════════ */

function SetStep({ g, onDone, onBack }: { g: StudentGoal; onDone: () => void; onBack: () => void }) {
  const cands = candidatesFor(g);
  const [target, setTarget] = useState(g.target);
  const [custom, setCustom] = useState('');
  const [date, setDate] = useState(g.deadline);
  const [hours, setHours] = useState(g.hoursWeek);
  const [busy, setBusy] = useState(false);
  const scale = g.kind === 'sgpa' ? [0, 10] : g.kind === 'topic' ? [0, 10] : g.kind === 'habit' ? [1, 7] : g.kind === 'placement' ? [1, 5] : [0, 100];
  const customNum = custom ? Number(custom) : NaN;
  const customErr =
    custom && (Number.isNaN(customNum) || customNum < scale[0] || customNum > scale[1])
      ? `Enter a number between ${scale[0]} and ${scale[1]}`
      : g.kind === 'sgpa' && g.term !== 7 && custom && !proposeGrades(customNum).reachable
        ? `${custom} is not reachable from released marks, even with 100% on everything left`
        : '';
  const dateErr = date < TODAY_ISO ? 'Pick a date from today on' : '';
  const reason =
    g.kind === 'sgpa' && g.term !== 7
      ? (() => {
          const p = proposeGrades(target);
          return `Your Semester 6 SGPA on released marks is ${proposeGrades(0).sgpa.toFixed(2)}. ${target.toFixed(2)} ${p.reachable ? `needs ${p.raises.length ? p.raises.map((r) => `${marksOf(r.id)?.short} to ${r.to} (${Math.round(r.need)}% on what is left)`).join(', ') : 'no change on released marks'}` : 'is not reachable from released marks'}.`;
        })()
      : (cands.find((c) => c.value === target)?.why ?? '');
  const apply = () => {
    const changed = target !== g.target || date !== g.deadline;
    learn.updateMyGoal(g.id, (x) => {
      const next: StudentGoal = { ...x, target, deadline: date, hoursWeek: hours, subjects: x.kind === 'sgpa' && target !== x.target ? undefined : x.subjects, updatedAt: TODAY_ISO };
      next.title = x.kind === 'custom' ? x.title : titleOf(next);
      const fresh = draftActions(next);
      const old = new Map(actionsOf(x).map((a) => [a.catId, a]));
      next.actions = fresh.map((a) => (old.has(a.catId) ? { ...a, included: old.get(a.catId)!.included, slotIso: old.get(a.catId)!.slotIso, slotTime: old.get(a.catId)!.slotTime, taskId: old.get(a.catId)!.taskId } : a));
      next.sim = undefined;
      if (changed) {
        const from = `${fmtTarget(x)} by ${dayLabel(x.deadline)}`;
        const to = `${fmtTarget(next)} by ${dayLabel(date)}`;
        next.history = [...x.history, { at: TODAY_ISO, text: `Changed from ${from} to ${to}` }];
        if (x.actions.some((a) => a.taskId)) next.revised = { at: TODAY_ISO, from, to };
      }
      return next;
    });
    onDone();
  };
  const body = (
    <Card className={s.card}>
      <h2 className="heading-sm text-primary">KAI proposes, you decide</h2>
      {cands.length > 0 && (
        <div className={s.candGrid} role="radiogroup" aria-label="Target">
          {cands.map((c) => (
            <button
              key={c.label}
              type="button"
              role="radio"
              aria-checked={target === c.value}
              disabled={c.tag === 'Not reachable'}
              className={cx(s.cand, target === c.value && s.candOn)}
              onClick={() => (setTarget(c.value), setCustom(''))}
            >
              <span className={s.candTop}>
                <span className="label-md text-primary">{c.label}</span>
                {c.tag && (
                  <Badge tone={c.tag === 'KAI pick' ? 'ai' : c.tag === 'Stretch' ? 'warning' : 'neutral'}>
                    {c.tag === 'KAI pick' ? (
                      <>
                        <Icon name="sparkles" size={12} /> KAI pick
                      </>
                    ) : (
                      c.tag
                    )}
                  </Badge>
                )}
              </span>
              <span className="body-xs text-secondary">{c.needs}</span>
            </button>
          ))}
        </div>
      )}
      {reason && (
        <p className="body-sm text-primary">
          <Icon name="sparkles" size={14} /> {reason}
        </p>
      )}
      <div className={s.fields}>
        {g.kind !== 'custom' && (
          <label className={s.field}>
            <span className="label-sm text-secondary">
              Or type a target ({scale[0]} to {scale[1]})
            </span>
            <Input
              aria-label="Your own target"
              type="number"
              step={g.kind === 'sgpa' ? 0.05 : 1}
              value={custom}
              width={140}
              aria-invalid={!!customErr}
              onChange={(e) => (setCustom(e.target.value), !Number.isNaN(Number(e.target.value)) && e.target.value && setTarget(Number(e.target.value)))}
            />
            {customErr && <span className="body-xs text-danger">{customErr}</span>}
          </label>
        )}
        <label className={s.field}>
          <span className="label-sm text-secondary">By date</span>
          <DateField label="By date" value={date} min={TODAY_ISO} onChange={setDate} />
          {dateErr && <span className="body-xs text-danger">{dateErr}</span>}
        </label>
        <div className={s.field}>
          <span className="label-sm text-secondary">Weekly hours</span>
          <div className={s.hourChips} role="radiogroup" aria-label="Weekly hours">
            {[2, 4, 6, 8, 10].map((h) => (
              <button key={h} type="button" role="radio" aria-checked={hours === h} className={cx('label-sm', s.hourChip, hours === h && s.hourOn)} onClick={() => setHours(h)}>
                {h} h
              </button>
            ))}
          </div>
        </div>
      </div>
      {busy && (
        <AgentLoader
          title="KAI is working out your path"
          steps={['Reading your released marks', 'Checking what is still open, with dates', 'Ranking subjects by credits and gap', 'Picking actions from your records']}
          seconds={2.6}
          source="Released marks · attendance · timetable · exam dates"
          onDone={apply}
        />
      )}
    </Card>
  );
  return (
    <>
      {body}
      <StepBar
        onBack={onBack}
        primary={
          <Button variant="primary" icon="sparkles" disabled={busy || !!customErr || !!dateErr} onClick={() => setBusy(true)}>
            Generate my path
          </Button>
        }
      />
    </>
  );
}
const fmtTarget = (x: StudentGoal) =>
  x.kind === 'sgpa' ? `SGPA ${x.target.toFixed(2)}` : x.kind === 'grade' ? `${x.target}%` : x.kind === 'attendance' ? `${x.target}%` : x.kind === 'topic' ? `${x.target}/10` : String(x.target);

/* ════════════ 3 · Try it out ════════════ */

function SimStep({ g, onApply, onBack }: { g: StudentGoal; onApply: (v: Record<string, number>) => void; onBack: () => void }) {
  const plan = useMemo(() => kaiSim(g), [g]);
  const [v, setV] = useState<Record<string, number>>(() => g.sim ?? plan);
  const r = scenario(g, v);
  const cs = g.kind === 'grade' ? [marksOf(g.courseId)!] : g.kind === 'sgpa' ? courseMarks : [];
  const body = (
    <div className={s.simLayout}>
      <Card className={s.card}>
        <div className={s.sectionHead}>
          <div className={s.grow}>
            <h2 className="heading-sm text-primary">Try different marks</h2>
          </div>
          <Button size="sm" icon="refresh" onClick={() => setV(plan)}>
            Reset to KAI’s plan
          </Button>
        </div>
        {g.kind === 'attendance' ? (
          <label className={s.slider}>
            <span className="label-md text-primary">Classes you attend of the next 4 (Thu 26, Fri 27 lab, Mon 30, Wed 2 Dec)</span>
            <input type="range" min={0} max={4} value={v.attend ?? 4} onChange={(e) => setV({ attend: Number(e.target.value) })} />
            <span className="label-md tabular">{v.attend ?? 4} of 4</span>
          </label>
        ) : (
          <div className={s.simGroups}>
            {cs.map((c) => {
              const stt = courseState(c);
              if (!stt.open.length) return null;
              return (
                <fieldset key={c.id} className={s.simGroup}>
                  <legend className="label-md text-primary">
                    {c.code} · {c.title}{' '}
                    <span className="body-xs text-tertiary">
                      ({c.credits} credits · {fmt1(stt.nowPct)}% now)
                    </span>
                  </legend>
                  {stt.open.map((x) => {
                    const k = `${c.id}:${x.id}`;
                    return (
                      <label key={k} className={s.slider}>
                        <span className="body-sm text-primary">
                          {x.title.split(' · ')[0]} · {x.date} · {x.weight}%
                        </span>
                        <input type="range" min={0} max={100} step={1} value={v[k] ?? 70} onChange={(e) => setV((p) => ({ ...p, [k]: Number(e.target.value) }))} />
                        <span className="label-md tabular">{v[k] ?? 70}%</span>
                      </label>
                    );
                  })}
                </fieldset>
              );
            })}
          </div>
        )}
      </Card>
      <Card className={cx(s.card, s.simResult)} aria-live="polite">
        <p className="caption-overline text-tertiary">This scenario</p>
        <p className="numeric-lg text-primary tabular">{r.value}</p>
        <dl className={s.simRows}>
          <div>
            <dt className="body-sm text-secondary">Target</dt>
            <dd className="label-md text-primary tabular">{r.target}</dd>
          </div>
          <div>
            <dt className="body-sm text-secondary">Remaining gap</dt>
            <dd className={cx('label-md tabular', r.gap > 0.005 ? 'text-warning' : 'text-success')}>{r.gap > 0.005 ? (g.kind === 'sgpa' ? r.gap.toFixed(2) : `${fmt1(r.gap)} pts`) : 'None · target met'}</dd>
          </div>
        </dl>
        <details className={s.disclosure}>
          <summary className="label-md text-primary">
            <Icon name="chevron-right" size={14} /> How this is calculated
          </summary>
          <p className="body-xs text-secondary">
            Course % = released marks + your mark on each open assessment × its weight. Grade points: O 10 · A+ 9 · A 8 · B+ 7 · B 6 · C 5. SGPA = Σ credits × grade points ÷ 21 credits.
          </p>
          <ul className={cx('body-xs text-secondary tabular', s.calc)}>
            {r.lines.map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </details>
      </Card>
    </div>
  );
  return (
    <>
      {body}
      <StepBar
        onBack={onBack}
        primary={
          <Button variant="primary" onClick={() => onApply(v)}>
            Apply & continue
          </Button>
        }
      />
    </>
  );
}

/* ════════════ 4 · Add to my plan ════════════ */

function PlanStep({ g, all, onSaved, onBack }: { g: StudentGoal; all: StudentGoal[]; onSaved: (n: number) => void; onBack: () => void }) {
  const { tasks } = useGoals();
  const acts = actionsOf(g).filter((a) => a.included && !linkedOwner(g, a, all));
  const [slots, setSlots] = useState<Record<string, { iso: string; time: string }>>(() => Object.fromEntries(acts.map((a) => [a.id, a.slotIso ? { iso: a.slotIso, time: a.slotTime ?? '19:00' } : { iso: '', time: '' }])));
  const [tried, setTried] = useState(false);
  const errs = acts.filter((a) => !slots[a.id]?.iso || slots[a.id].iso > g.deadline || slots[a.id].iso < TODAY_ISO);
  const acceptAll = () => setSlots(Object.fromEntries(acts.map((a) => [a.id, a.taskId && slots[a.id]?.iso ? slots[a.id] : suggestSlot(a, tasks, g.deadline)])));
  const saveAll = () => {
    setTried(true);
    if (errs.length) return;
    const withSlots: StudentGoal = { ...g, actions: actionsOf(g).map((a) => (slots[a.id] ? { ...a, slotIso: slots[a.id].iso, slotTime: slots[a.id].time } : a)) };
    withSlots.actions.forEach((a) => a.taskId && slots[a.id] && learn.updateTask(a.taskId, { iso: slots[a.id].iso, time: slots[a.id].time }));
    const r = planTasks(withSlots, all, tasks);
    learn.addTasks(r.tasks);
    learn.updateMyGoal(g.id, (x) => ({ ...x, actions: r.actions, step: 'track', updatedAt: TODAY_ISO }));
    onSaved(r.tasks.length);
  };
  const body = (
    <Card className={s.tableCard}>
      <div className={s.sectionHead}>
        <div className={s.grow}>
          <h2 className="heading-sm text-primary">Add to my plan</h2>
          <p className="body-xs text-tertiary">Each action needs a date before {dayLabel(g.deadline)}. KAI suggests free evenings around your classes. Linked actions are planned in the goal that owns them.</p>
        </div>
        <Button size="sm" variant="ai" onClick={acceptAll}>
          Accept all KAI suggestions
        </Button>
      </div>
      <div className={s.tableWrap}>
        <table className={s.table}>
          <thead>
            <tr>
              <th className="caption-overline text-tertiary">Action</th>
              <th className="caption-overline text-tertiary">Type</th>
              <th className="caption-overline text-tertiary">Length</th>
              <th className="caption-overline text-tertiary">Date</th>
              <th className="caption-overline text-tertiary">Time</th>
              <th className="caption-overline text-tertiary">Status</th>
            </tr>
          </thead>
          <tbody>
            {acts.map((a) => {
              const sl = slots[a.id] ?? { iso: '', time: '' };
              const bad = tried && errs.includes(a);
              return (
                <tr key={a.id}>
                  <td>
                    <span className="label-md text-primary">{a.title}</span>
                    <br />
                    <span className="body-xs text-tertiary">{a.counts}</span>
                  </td>
                  <td className="body-sm text-primary">{a.type}</td>
                  <td className="body-sm text-primary tabular">{a.mins ? `${a.mins} min` : 'Class'}</td>
                  <td>
                    <DateField label={`Date for ${a.title}`} value={sl.iso} min={TODAY_ISO} max={g.deadline} onChange={(iso) => setSlots((p) => ({ ...p, [a.id]: { ...sl, iso, time: sl.time || '19:00' } }))} />
                    {bad && <span className="body-xs text-danger">{!sl.iso ? 'Pick a date' : `Before ${dayLabel(g.deadline)}`}</span>}
                  </td>
                  <td>
                    <Input type="time" aria-label={`Time for ${a.title}`} value={sl.time} width={110} onChange={(e) => setSlots((p) => ({ ...p, [a.id]: { ...sl, time: e.target.value } }))} />
                  </td>
                  <td>{a.taskId ? <Badge tone="success">In your plan</Badge> : sl.iso ? <Badge tone="ai">✦ Suggested</Badge> : <Badge>Not planned</Badge>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {tried && errs.length > 0 && (
        <p className="body-sm text-danger" role="alert">
          {plural(errs.length, 'action')} still need a date on or before {dayLabel(g.deadline)}.
        </p>
      )}
    </Card>
  );
  return (
    <>
      {body}
      <StepBar
        onBack={onBack}
        primary={
          <Button variant="primary" icon="calendar" onClick={saveAll} disabled={!acts.length}>
            Save to my plan
          </Button>
        }
      />
    </>
  );
}

/* ════════════ 5 · Track progress ════════════ */

function TrackStep({ g, all, onSaved, onBack }: { g: StudentGoal; all: StudentGoal[]; onSaved: () => void; onBack: () => void }) {
  const { bind, tipEl } = useChartTip();
  const { ctx } = useGoals();
  const m = measureOf(g, ctx);
  const units = unitsOf(g);
  const acts = actionsOf(g).filter((a) => a.included);
  const own = acts.filter((a) => !linkedOwner(g, a, all));
  const done = own.filter((a) => taskDone(a, ctx));
  const overdue = own.filter((a) => a.taskId && !taskDone(a, ctx) && (a.slotIso ?? '9') < TODAY_ISO);
  const nextCheck = addDays(g.checkins.length ? g.checkins[g.checkins.length - 1].at : g.createdAt, 7);
  const gap = m.bar.target - m.bar.now;
  const elapsed = Math.max(0, Math.min(1, daysUntil(TODAY_ISO, g.createdAt) / Math.max(1, daysUntil(g.deadline, g.createdAt))));
  const notes: string[] = [];
  if (overdue.length) notes.push(`${plural(overdue.length, 'action')} overdue: ${overdue[0].title}`);
  if (own.length && done.length / own.length < elapsed - 0.15) notes.push(`Behind schedule: ${done.length} of ${own.length} actions done`);
  if (g.kind === 'sgpa' || (g.kind === 'grade' && g.courseId === 'cs-602')) notes.push('New low mark: OS Quiz 3, 4 of 10');
  if (g.kind === 'topic' || (g.kind === 'grade' && g.courseId === 'cs-601')) notes.push('Quiz 3: 2 of 4 B-tree answers wrong');
  if (!own.some((a) => a.taskId)) notes.push('No actions in your plan yet');
  const [ci, setCi] = useState(() => ({
    progress: `${done.length} of ${own.length} actions done. ${m.score ? `Released marks: ${m.now.value} (no new marks since you set this goal).` : `${m.now.value} now.`}`,
    change: overdue.length ? `Move “${overdue[0].title}” to a free evening this week.` : 'Keep the plan as it is.',
    risks: g.kind === 'sgpa' || g.courseId === 'cs-602' ? 'OS attendance 71.4% and mid-sems from Wed 9 Dec.' : 'Mid-sems from Wed 9 Dec.',
  }));
  // Planned vs measured: planned is a straight line from where you started to the target; measured only moves with released marks
  const W = 320;
  const H = 96;
  const startV = m.bar.now;
  const y = (v: number) => H - 8 - ((v - Math.min(startV, m.bar.target) + 2) / (Math.abs(m.bar.target - startV) + 4)) * (H - 16);
  const xNow = 8 + elapsed * (W - 16);
  const checkpoints = [...new Map(own.map((a) => [a.counts, a])).values()].sort((a, b) => a.iso.localeCompare(b.iso));
  const isHabit = g.kind === 'habit';
  const thisWk = isHabit ? habitDoneThisWeek(ctx) : 0;
  const lastWk = 2;
  const nextSession = own.filter((a) => a.slotIso && a.slotIso >= TODAY_ISO && !taskDone(a, ctx)).sort((a, b) => (a.slotIso ?? '').localeCompare(b.slotIso ?? ''))[0];
  const weeksHit = [lastWk, thisWk].reduceRight((n, v, i, arr) => (arr.slice(i + 1).every((w) => w >= g.target) && v >= g.target ? n + 1 : n), 0);
  const weekBars = [
    { k: 'Last week', v: lastWk },
    { k: 'This week', v: thisWk },
  ];
  const barMax = Math.max(g.target, ...weekBars.map((w) => w.v)) + 1;
  const body = (
    <>
      {isHabit ? (
        <dl className={s.kpis}>
          <div className={s.kpi}>
            <dt className="body-xs text-secondary">Sessions this week</dt>
            <dd className="numeric-md text-primary tabular">
              {thisWk} of {g.target}
            </dd>
          </div>
          <div className={s.kpi}>
            <dt className="body-xs text-secondary">Last week</dt>
            <dd className="numeric-md text-primary tabular">{lastWk}</dd>
          </div>
          <div className={s.kpi}>
            <dt className="body-xs text-secondary">Weeks hit</dt>
            <dd className="numeric-md text-primary tabular">{weeksHit}</dd>
          </div>
          <div className={s.kpi}>
            <dt className="body-xs text-secondary">Next session</dt>
            <dd className="numeric-md text-primary">{nextSession?.slotIso ? dayLabel(nextSession.slotIso) : '—'}</dd>
          </div>
          <div className={s.kpi}>
            <dt className="body-xs text-secondary">Overdue</dt>
            <dd className={cx('numeric-md tabular', overdue.length ? 'text-danger' : 'text-primary')}>{overdue.length}</dd>
          </div>
        </dl>
      ) : (
        <dl className={s.kpis}>
          <div className={s.kpi}>
            <dt className="body-xs text-secondary">Actions done</dt>
            <dd className="numeric-md text-primary tabular">
              {done.length} of {own.length}
            </dd>
          </div>
          <div className={s.kpi}>
            <dt className={cx('body-xs text-secondary', s.kpiLabel)}>
              Measured change
              <InfoTip size={14}>Completing tasks never changes your grade. Only released marks do, so “Measured change” moves when a lecturer releases a mark.</InfoTip>
            </dt>
            <dd className="numeric-md text-primary tabular">+0.0</dd>
            <dd className="body-xs text-tertiary">{m.score ? 'Released marks only · none new since you set this' : 'From your records since you set this'}</dd>
          </div>
          <div className={s.kpi}>
            <dt className="body-xs text-secondary">Remaining gap</dt>
            <dd className="numeric-md text-primary tabular">{gap > 0 ? `${fmt1(gap)} / 100` : 'None'}</dd>
          </div>
          <div className={s.kpi}>
            <dt className="body-xs text-secondary">Overdue</dt>
            <dd className={cx('numeric-md tabular', overdue.length ? 'text-danger' : 'text-primary')}>{overdue.length}</dd>
          </div>
          <div className={s.kpi}>
            <dt className="body-xs text-secondary">Next check-in</dt>
            <dd className="numeric-md text-primary">{dayLabel(nextCheck)}</dd>
          </div>
        </dl>
      )}
      {notes.length > 0 && (
        <div className={s.notes}>
          <KaiNote source={notes.length > 1 ? notes.slice(1).join(' · ') : undefined}>{notes[0]}</KaiNote>
        </div>
      )}
      <div className={s.trackCols}>
        <Card className={s.card}>
          {isHabit ? (
            <>
              <h2 className="heading-sm text-primary">Sessions per week</h2>
              <div className={s.weekBars}>
                {tipEl}
                <span className={s.weekTarget} style={{ bottom: `${(g.target / barMax) * 100}%` }}>
                  <span className="body-xs text-secondary">Target {g.target}</span>
                </span>
                {weekBars.map((w) => (
                  <div
                    key={w.k}
                    className={s.weekCol}
                    {...bind(w.k, {
                      title: w.k,
                      rows: [
                        { label: 'Sessions', value: String(w.v), color: 'var(--brand-600, #173b9b)' },
                        { label: 'Target', value: String(g.target) },
                        { label: w.v >= g.target ? 'Ahead by' : 'Short by', value: String(Math.abs(w.v - g.target)) },
                      ],
                    })}
                  >
                    <span className="body-xs text-primary tabular">{w.v}</span>
                    <span className={cx(s.weekBar, w.v >= g.target && s.weekBarHit)} style={{ height: `${(w.v / barMax) * 100}%` }} />
                    <span className="body-xs text-secondary">{w.k}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <>
              <h2 className="heading-sm text-primary">Planned vs measured</h2>
              <svg viewBox={`0 0 ${W} ${H}`} className={s.chart}>
                {tipEl}
                <line x1={8} y1={y(startV)} x2={W - 8} y2={y(m.bar.target)} className={s.chartPlan} />
                <line x1={8} y1={y(startV)} x2={xNow} y2={y(m.bar.now)} className={s.chartMeasured} />
                <circle cx={xNow} cy={y(m.bar.now)} r={4} className={s.chartDot} />
                {[
                  { id: 'start', x: 8, v: startV, title: 'Start', rows: [{ label: 'Planned', value: fmt1(startV), color: 'var(--neutral-400)' }] },
                  {
                    id: 'now',
                    x: xNow,
                    v: m.bar.now,
                    title: 'Today',
                    rows: [
                      { label: 'Planned', value: fmt1(startV + elapsed * (m.bar.target - startV)), color: 'var(--neutral-400)' },
                      { label: 'Measured', value: fmt1(m.bar.now), color: 'var(--brand-600, #173b9b)' },
                    ],
                  },
                  { id: 'end', x: W - 8, v: m.bar.target, title: dayLabel(g.deadline), rows: [{ label: 'Target', value: fmt1(m.bar.target), color: 'var(--neutral-400)' }] },
                ].map((pt) => (
                  <circle key={pt.id} cx={pt.x} cy={y(pt.v)} r={8} fill="transparent" {...bind(pt.id, { title: pt.title, rows: pt.rows })} />
                ))}
              </svg>
              <p className="body-xs text-secondary">
                <span className={s.keyPlan} /> Planned · <span className={s.keyMeasured} /> Measured ({m.score ? 'released marks' : 'your records'}) · out of 100
              </p>
            </>
          )}
          <h3 className="label-md text-primary">By {g.kind === 'sgpa' ? 'course' : 'part'}</h3>
          <ul className={s.unitMini}>
            {units.map((u) => (
              <li key={u.id}>
                <span className="body-sm text-primary">{u.label.split(' · ')[0]}</span>
                <GoalBar now={u.now} target={u.target} label={`${u.label}: ${u.nowLabel}, target ${u.targetLabel}`} compact />
                <span className="body-xs text-tertiary tabular">
                  {u.nowLabel} → {u.targetLabel}
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card className={s.card}>
          <h2 className="heading-sm text-primary">Checkpoints</h2>
          <ol className={s.checks}>
            {g.kind === 'attendance' && (
              <li className={s.check}>
                <Badge tone="danger">Missed</Badge>
                <span className={s.grow}>
                  <span className="label-md text-primary">Mon 30 Nov · OS lecture</span>
                  <span className="body-xs text-secondary">Absent: 74.1% → 71.4%</span>
                </span>
              </li>
            )}
            {checkpoints.map((c, i) => {
              const items = own.filter((a) => a.counts === c.counts);
              const allDone = items.every((a) => taskDone(a, ctx));
              const past = c.iso < TODAY_ISO;
              return (
                <li key={c.counts} className={s.check}>
                  <Badge tone={allDone ? 'success' : past ? 'danger' : i === 0 ? 'info' : 'neutral'}>{allDone ? 'Passed' : past ? 'Missed' : i === 0 ? 'Next' : 'Upcoming'}</Badge>
                  <span className={s.grow}>
                    <span className="label-md text-primary">{c.counts.replace(/^Counts (in|at|for) (the )?/, '')}</span>
                    <span className="body-xs text-secondary">{items.map((a) => `${taskDone(a, ctx) ? '✓ ' : ''}${a.title}`).join(' · ')}</span>
                  </span>
                </li>
              );
            })}
          </ol>
        </Card>
      </div>
      <Card className={s.tableCard}>
        <h2 className="heading-sm text-primary">Actions</h2>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th className="caption-overline text-tertiary">Action</th>
                <th className="caption-overline text-tertiary">When</th>
                <th className="caption-overline text-tertiary">Counts</th>
                <th className="caption-overline text-tertiary">Status</th>
                <th>
                  <span className="visually-hidden">Open</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {acts.map((a) => {
                const owner = linkedOwner(g, a, all);
                const dn = taskDone(a, ctx);
                const od = a.taskId && !dn && (a.slotIso ?? '9') < TODAY_ISO;
                return (
                  <tr key={a.id}>
                    <td className="label-md text-primary">{a.title}</td>
                    <td className="body-sm text-primary">{a.slotIso ? `${dayLabel(a.slotIso)}, ${a.slotTime}` : '—'}</td>
                    <td className="body-xs text-secondary">{a.counts}</td>
                    <td>
                      {owner ? (
                        <Badge>Linked · {owner.title}</Badge>
                      ) : dn ? (
                        <Badge tone="success">Done</Badge>
                      ) : od ? (
                        <Badge tone="danger">Overdue</Badge>
                      ) : a.taskId ? (
                        <Badge tone="info">Planned</Badge>
                      ) : (
                        <Badge>Not planned</Badge>
                      )}
                    </td>
                    <td>
                      <Link className="label-sm text-link" to={a.to}>
                        {a.label}
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <Card className={s.card} aria-labelledby="gd-checkin">
        <div className={s.sectionHead}>
          <div className={s.grow}>
            <h2 id="gd-checkin" className="heading-sm text-primary">
              Weekly check-in
            </h2>
            <p className="body-xs text-tertiary">
              <Icon name="sparkles" size={12} /> KAI filled this in from your plan and records. Edit anything, then save.
            </p>
          </div>
        </div>
        <div className={s.checkinGrid}>
          {(['progress', 'change', 'risks'] as const).map((k) => (
            <label key={k} className={s.field}>
              <span className="label-sm text-secondary">{k === 'progress' ? 'Progress' : k === 'change' ? 'What to change' : 'Risks'}</span>
              <TextArea aria-label={k} rows={3} value={ci[k]} onChange={(e) => setCi((p) => ({ ...p, [k]: e.target.value }))} />
            </label>
          ))}
        </div>
        {(g.checkins.length > 0 || g.history.length > 0) && (
          <details className={s.disclosure}>
            <summary className="label-md text-primary">
              <Icon name="chevron-right" size={14} /> History ({g.checkins.length + g.history.length})
            </summary>
            <ul className="body-xs text-secondary">
              {[...g.history.map((h) => `${dayLabel(h.at)} · ${h.text}`), ...g.checkins.map((c) => `${dayLabel(c.at)} · Check-in: ${c.progress}`)].map((x, i) => (
                <li key={i}>{x}</li>
              ))}
            </ul>
          </details>
        )}
      </Card>
    </>
  );
  return (
    <>
      {body}
      <StepBar
        onBack={onBack}
        primary={
          <Button variant="primary" icon="check" onClick={() => (learn.updateMyGoal(g.id, (x) => ({ ...x, checkins: [...x.checkins, { at: TODAY_ISO, ...ci }] })), onSaved())}>
            Save check-in
          </Button>
        }
      />
    </>
  );
}
