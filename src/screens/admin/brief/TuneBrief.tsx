import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { BackLink, Chip, InfoTip, PageHeader, SegmentedControl, SelectField, Switch } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { CATEGORIES, INDICATORS, type Category } from '@/data/admin/brief.sample';
import { useAdminRole } from '@/screens/admin/adminRole';
import { catLabel, passesPrefs, prefsOf, rankedFor, resetPrefs, setPrefs, undoLowered, useBrief, type Prefs } from './briefStore';
import { cx, Panel } from './parts';
import s from './brief.module.css';

const TIMES = ['06:00', '07:00', '08:00', '09:00', '18:00'];

/** Business priorities KAI suggests for each admin role. Picking one moves its category to the top of the brief. */
type GoalSuggestion = { id: string; label: string; cat: Category; why: string };
const GOAL_SUGGESTIONS: Record<'super' | 'admin' | 'dept', GoalSuggestion[]> = {
  super: [
    { id: 'collect-95', label: 'Collect 95% of fees by 31 March', cat: 'fees', why: 'Group collections are at 81% with 15 weeks to go' },
    { id: 'nirf-top100', label: 'Enter the NIRF top 100', cat: 'rankings', why: 'Two institutions are within 6 points of the cut-off' },
    { id: 'naac-a-plus', label: 'Get NAAC A+ at the next visit', cat: 'rankings', why: 'Ken42 University is up for review in 2027' },
    { id: 'retention', label: 'Keep first-year dropout under 3%', cat: 'student', why: 'Dropout rose to 4.1% last year' },
    { id: 'support-sla', label: 'Answer 80% of questions without staff', cat: 'support', why: 'KAI answers 64% today' },
  ],
  admin: [
    { id: 'collect-95', label: 'Collect 95% of fees by 31 March', cat: 'fees', why: 'Collections are at 83% with 15 weeks to go' },
    { id: 'results-on-time', label: 'Publish every result within 30 days', cat: 'exams', why: 'Two programmes missed it last term' },
    { id: 'attendance-75', label: 'Bring every student above 75% attendance', cat: 'student', why: '212 students are below 75% this term' },
    { id: 'naac-ready', label: 'Have NAAC data ready by January', cat: 'rankings', why: '38 of 96 metrics still need proof' },
    { id: 'support-sla', label: 'Close every request within its SLA', cat: 'support', why: '14 requests are past SLA today' },
  ],
  dept: [
    { id: 'attendance-75', label: 'Bring every student above 75% attendance', cat: 'student', why: '46 students in the school are below 75%' },
    { id: 'marks-on-time', label: 'Get internal marks in before the deadline', cat: 'faculty', why: '5 courses have not entered marks yet' },
    { id: 'pass-90', label: 'Raise the pass rate to 90%', cat: 'student', why: 'Last term it was 86%' },
    { id: 'co-po', label: 'Meet CO–PO attainment in every course', cat: 'rankings', why: '3 courses are below target' },
    { id: 'feedback', label: 'Lift faculty feedback above 4 out of 5', cat: 'faculty', why: '2 faculty scored below 3.5 last term' },
  ],
};

export function TuneBrief() {
  const role = useAdminRole();
  const st = useBrief();
  const p = prefsOf(st, role.id);
  const patch = (x: Partial<Prefs>) => setPrefs(role.id, x);

  const all = rankedFor(st, role.id);
  const reach = all.filter((r) => passesPrefs(r, p)).length;

  // Priorities: drag a row by its grip (or focus the grip and press ↑ / ↓) to change the order, as on the faculty and student pages
  const [dragging, setDragging] = useState<number | null>(null);
  const moveTo = (from: number, to: number) => {
    if (to < 0 || to >= p.priorities.length || from === to) return;
    const a = [...p.priorities];
    const [it] = a.splice(from, 1);
    a.splice(to, 0, it);
    patch({ priorities: a });
  };
  const toggleInd = (id: string) => patch({ indicators: p.indicators.includes(id) ? p.indicators.filter((x) => x !== id) : p.indicators.length < 4 ? [...p.indicators, id] : p.indicators });
  const label = (c: Category) => CATEGORIES.find((x) => x.id === c)!;
  const suggestions = GOAL_SUGGESTIONS[role.id as keyof typeof GOAL_SUGGESTIONS] ?? [];
  const goals = p.goals ?? [];
  const toggleGoal = (g: GoalSuggestion) => {
    if (goals.includes(g.id)) return patch({ goals: goals.filter((x) => x !== g.id) });
    // Picking a priority lifts its category to the top, so its recommendations rank first
    patch({ goals: [...goals, g.id], priorities: [g.cat, ...p.priorities.filter((c) => c !== g.cat)] });
  };
  const pickedFor = (c: Category) => suggestions.filter((g) => g.cat === c && goals.includes(g.id));

  return (
    <div className={cx(s.page, s.narrow)}>
      <BackLink to="/admin">My daily brief</BackLink>
      <PageHeader
        title="Tune my brief"
        subtitle={`${role.level} · ${role.scopeShort}`}
        kaiLine={false}
        actions={
          <>
            <Button variant="secondary" onClick={() => resetPrefs(role.id)}>
              Reset
            </Button>
            <Button variant="primary" to="/admin">
              Done
            </Button>
          </>
        }
      />

      {p.lowered.length > 0 && (
        <div className={s.banner}>
          <span className={s.bannerText}>
            <span className={cx(s.tile, s.tileAi)}>
              <Icon name="sparkles" size={16} />
            </span>
            <span className="body-md">KAI lowered {p.lowered.map(catLabel).join(', ')} for you after two dismissals.</span>
          </span>
          <div className={s.row}>
            {p.lowered.map((c) => (
              <Button key={c} size="sm" variant="secondary" onClick={() => undoLowered(role.id, c)}>
                Undo {catLabel(c)}
              </Button>
            ))}
          </div>
        </div>
      )}

      <Panel
        title={
          <>
            Suggested for you
            <InfoTip label="About suggestions">KAI suggests these from your role and this term’s data. Pick the ones you are working towards and your brief puts them first.</InfoTip>
          </>
        }
        icon="sparkles"
      >
        <div className={s.goalList}>
          {suggestions.map((g) => {
            const on = goals.includes(g.id);
            return (
              <button key={g.id} type="button" className={s.goal} aria-pressed={on} onClick={() => toggleGoal(g)}>
                <span className={s.goalCheck} aria-hidden>
                  {on && <Icon name="check" size={14} />}
                </span>
                <span className={s.goalText}>
                  <span className="label-md">{g.label}</span>
                  <span className="body-sm text-secondary">{g.why}</span>
                </span>
                <Badge>{label(g.cat).label}</Badge>
              </button>
            );
          })}
        </div>
      </Panel>

      <Panel
        title={
          <>
            Business priorities
            <InfoTip label="About priorities">Higher priorities rank first in What matters today. Risk and compliance is always delivered, wherever it sits.</InfoTip>
          </>
        }
        icon="target"
      >
        <ol className={s.prioList} aria-label="Business priorities, highest first">
          {p.priorities.map((c, i) => (
            <li
              key={c}
              className={s.prio}
              data-dragging={dragging === i || undefined}
              draggable
              onDragStart={(e) => {
                setDragging(i);
                e.dataTransfer.effectAllowed = 'move';
                e.dataTransfer.setData('text/plain', c);
              }}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragging !== null && dragging !== i) {
                  moveTo(dragging, i);
                  setDragging(i);
                }
              }}
              onDragEnd={() => setDragging(null)}
              onDrop={(e) => e.preventDefault()}
            >
              <button
                type="button"
                className={s.grip}
                aria-label={`${label(c).label}, position ${i + 1} of ${p.priorities.length}. Press up or down arrow to move.`}
                onKeyDown={(e) => {
                  const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
                  if (!d) return;
                  e.preventDefault();
                  moveTo(i, i + d);
                  const btn = e.currentTarget;
                  requestAnimationFrame(() => (btn.closest('ol')?.children[i + d]?.querySelector('button') as HTMLButtonElement | null)?.focus());
                }}
              >
                <Icon name="drag" size={16} />
              </button>
              <span className={s.rank}>{i + 1}</span>
              <span className={s.catName}>
                <span className="label-md">{label(c).label}</span>
                <InfoTip label={label(c).label}>{label(c).hint}</InfoTip>
                {c === 'risk' && <Badge tone="warning">Always delivered</Badge>}
                {pickedFor(c).map((g) => (
                  <Badge key={g.id} tone="info">
                    {g.label}
                  </Badge>
                ))}
              </span>
            </li>
          ))}
        </ol>
      </Panel>

      <Panel
        title={
          <>
            Indicators on my brief
            <Badge>{`${p.indicators.length} of 4`}</Badge>
          </>
        }
        icon="chart"
      >
        <div className={s.picks}>
          {INDICATORS.map((i) => (
            <span key={i.id} style={!p.indicators.includes(i.id) && p.indicators.length >= 4 ? { opacity: 0.45, pointerEvents: 'none' } : undefined}>
              <Chip selected={p.indicators.includes(i.id)} onClick={() => toggleInd(i.id)}>
                {i.label}
              </Chip>
            </span>
          ))}
        </div>
      </Panel>

      <Panel title="Delivery" icon="mail">
        <div className={s.fields}>
          <div className={s.param}>
            <span className="label-md">Frequency</span>
            <SegmentedControl label="Frequency" value={p.frequency} onChange={(v) => patch({ frequency: v })} items={(['Daily', 'Weekly', 'Monthly'] as const).map((x) => ({ id: x, label: x }))} />
          </div>
          <div className={s.param}>
            <span className="label-md">Channel</span>
            <SegmentedControl label="Channel" value={p.channel} onChange={(v) => patch({ channel: v })} items={(['In app', 'Email', 'WhatsApp'] as const).map((x) => ({ id: x, label: x }))} />
          </div>
          <div className={s.param}>
            <span className="label-md">Time</span>
            <SelectField label="Time" value={p.time} onChange={(v) => patch({ time: v })} options={TIMES.map((t) => ({ value: t, label: t }))} />
          </div>
        </div>
      </Panel>

      <Panel title="Alert thresholds" icon="bell">
        <div className={s.slider}>
          <label htmlFor="imp" className="label-md">
            Minimum impact
          </label>
          <input id="imp" type="range" min={0} max={100} step={1} value={p.minImpactLakh} onChange={(e) => patch({ minImpactLakh: Number(e.target.value) })} />
          <span className="label-md tabular">₹{p.minImpactLakh} lakh</span>
        </div>
        <div className={s.slider}>
          <label htmlFor="conf" className="label-md">
            Minimum confidence
          </label>
          <input id="conf" type="range" min={0} max={95} step={5} value={p.minConfidence} onChange={(e) => patch({ minConfidence: Number(e.target.value) })} />
          <span className="label-md tabular">{p.minConfidence}%</span>
        </div>
        <div className={s.reach} aria-live="polite">
          <span className={s.tile}>
            <Icon name="idea" size={16} />
          </span>
          <span className="body-md">
            <strong className="tabular">{reach}</strong> of <span className="tabular">{all.length}</span> recommendations reach your brief
          </span>
        </div>
      </Panel>

      <Panel title="Recommendation categories" icon="layers">
        <div>
          {CATEGORIES.map((c) => (
            <div key={c.id} className={s.catRow}>
              <span className={s.catName}>
                <span className="label-md">{c.label}</span>
                <InfoTip label={c.label}>{c.hint}</InfoTip>
                {c.id === 'risk' && <Icon name="lock" size={14} />}
              </span>
              <Switch label={c.label} checked={c.id === 'risk' ? true : p.categories[c.id]} locked={c.id === 'risk'} onChange={(v) => patch({ categories: { ...p.categories, [c.id]: v } })} />
            </div>
          ))}
        </div>
      </Panel>

      <Panel title="My responsibility" icon="user">
        <div className={s.kvGrid}>
          <span className="body-sm text-secondary">Role</span>
          <span className="body-md">
            {role.level} · {role.title}
          </span>
          <span className="body-sm text-secondary">Scope</span>
          <span className="body-md">{role.scope}</span>
          <span className="body-sm text-secondary">Institutions</span>
          <span className="body-md">{role.institutions.join(', ')}</span>
          <span className="body-sm text-secondary">Rights</span>
          <span className="body-md">{role.rights}</span>
          <span className="body-sm text-secondary">Approval limit</span>
          <span className="body-md">{Number.isFinite(role.approveLimitLakh) ? `₹${role.approveLimitLakh} lakh` : 'No limit'}</span>
        </div>
      </Panel>
    </div>
  );
}
