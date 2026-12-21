import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { BackLink, Chip, InfoTip, PageHeader, SegmentedControl, SelectField, Switch } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { CATEGORIES, INDICATORS, type Category } from '@/data/admin/brief.sample';
import { GOAL_SUGGESTIONS, PERSONA_GOALS, type GoalSuggestion } from '@/data/admin/goals.sample';
import { inFocus } from '@/screens/admin/roleAccess';
import { ADMIN_ROLES, useAdminRole } from '@/screens/admin/adminRole';
import { CH_LABEL, type Channel } from '@/screens/admin/kit/actionCatalogue';
import { RECIPIENT_LIMIT } from '@/screens/admin/kit/approval';
import { ROUTINE_KINDS, resetRoutinePrefs, setRoutinePrefs, useRoutinePrefs } from './routineStore';
import { BRIEF_CHANNELS, catLabel, passesPrefs, prefsOf, rankedFor, resetPersonaChannel, resetPrefs, setPersonaChannel, setPrefs, undoLowered, useBrief, usePersonaChannel, type Prefs } from './briefStore';
import { attentionFeed } from '@/screens/admin/chair/cockpitFeed';
import { cx, Panel } from './parts';
import { goalSubjects } from '@/data/admin/followSubjects';
import { follows, useFollows } from '@/store/follows';
import s from './brief.module.css';

const TIMES = ['06:00', '07:00', '08:00', '09:00', '18:00'];

export function TuneBrief() {
  const role = useAdminRole();
  const st = useBrief();
  const p = prefsOf(st, role.id);
  const rp = useRoutinePrefs(role.id);
  // Delivery is this person's own (KAI pushes their alerts there); before they choose, it shows the tier's saved brief channel
  const where = usePersonaChannel(role.key) ?? p.channel;
  const patch = (x: Partial<Prefs>) => setPrefs(role.id, x);

  const all = rankedFor(st, role.id);
  const reach = all.filter((r) => passesPrefs(r, p)).length;
  // The Chairman has no separate morning brief: these settings shape the KAI brief on his cockpit (Garima, 18 Dec), so
  // numbers and routine notices, which do nothing there, are left out; Delivery keeps only Where (KAI pushes to him, Rubina section 9)
  const chair = role.key === 'super';
  const home = chair ? { to: '/admin/chair/cockpit', label: 'Chairman’s Cockpit' } : { to: '/admin', label: 'Home' };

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
  const suggestions = PERSONA_GOALS[role.key] ?? (GOAL_SUGGESTIONS[role.id as keyof typeof GOAL_SUGGESTIONS] ?? []).filter((g) => inFocus(role.key, g.cat));
  const goals = p.goals ?? [];
  const toggleGoal = (g: GoalSuggestion) => {
    // A business priority picked here is also followed (Following, R-4.8): one list of what this person tracks
    const subject = goalSubjects(role.key, role.id).find((x) => x.id === `goal:${g.id}`);
    if (goals.includes(g.id)) {
      follows.unfollow(role.key, `goal:${g.id}`);
      return patch({ goals: goals.filter((x) => x !== g.id) });
    }
    if (subject) follows.add(role.key, { id: subject.id, title: subject.title, subjectType: subject.subjectType, latestSignal: subject.signal(), targetRoute: subject.targetRoute, source: subject.source });
    // Picking a priority lifts its category to the top, so its recommendations rank first
    patch({ goals: [...goals, g.id], priorities: [g.cat, ...p.priorities.filter((c) => c !== g.cat)] });
  };
  const followed = useFollows(role.key).filter((f) => f.status === 'active');
  const pickedFor = (c: Category) => suggestions.filter((g) => g.cat === c && goals.includes(g.id));

  return (
    <div className={s.page}>
      <BackLink to={home.to}>{home.label}</BackLink>
      <PageHeader
        title={chair ? 'Tune KAI brief' : 'Tune my brief'}
        subtitle={chair ? 'What KAI puts in your cockpit: the brief, Focus today and What requires your attention' : `${role.level} · ${role.scopeShort}`}
        kaiLine={false}
        actions={
          <>
            <Button variant="secondary" onClick={() => (resetPrefs(role.id), resetRoutinePrefs(role.id), resetPersonaChannel(role.key))}>
              Reset
            </Button>
            <Button variant="primary" to={home.to}>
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

      <div className={s.tuneGrid}>
        <div className={s.tuneMain}>
          <Panel
            title={
              <>
                Business goals this year
                <InfoTip label="About business goals">KAI drafts these from your role and this term’s data. Pick the goals you are working towards: your brief puts them first and tracks progress against each.</InfoTip>
              </>
            }
            icon="target"
          >
            <div className={s.goalGrid}>
              {suggestions.map((g) => {
                const on = goals.includes(g.id);
                return (
                  <button key={g.id} type="button" className={s.goalCard} aria-pressed={on} onClick={() => toggleGoal(g)}>
                    <span className={s.goalTop}>
                      <span className="caption-overline text-tertiary">{g.area}</span>
                      <span className={s.goalCheck} aria-hidden>
                        {on && <Icon name="check" size={14} />}
                      </span>
                    </span>
                    <span className="label-md text-primary">{g.label}</span>
                    <span className={s.goalBar} aria-hidden>
                      <span style={{ width: `${g.pct}%` }} />
                    </span>
                    <span className={s.goalNums}>
                      <span className="body-sm text-primary tabular">{g.now}</span>
                      <span className="body-xs text-tertiary">target {g.target}</span>
                    </span>
                    <span className="body-xs text-secondary">{g.why}</span>
                  </button>
                );
              })}
            </div>
          </Panel>

          <Panel title="Following" icon="eye" link={{ label: 'Manage', to: '/admin/following' }}>
            <p className="body-sm text-secondary" style={{ margin: 0 }}>
              {followed.length === 0
                ? 'You follow nothing yet. Business priorities you pick above are followed too.'
                : `You follow ${followed.length} ${followed.length === 1 ? 'subject' : 'subjects'}; ${followed.filter((f) => f.pinnedToToday).length} pinned to Today. KAI tells you about each at the cadence you set (Permanent, Semester or Material change).`}
            </p>
          </Panel>

          <Panel
            title={
              <>
                Priority order
                <InfoTip label="About priorities">Drag to reorder. Higher areas rank first in {chair ? 'What requires your attention on your cockpit' : 'What matters today'}. Switch an area off to leave it out of your brief. Risk and compliance is always delivered.</InfoTip>
              </>
            }
            icon="layers"
          >
            <ol className={s.prioList} aria-label="Business priorities, highest first">
              {p.priorities.map((c, i) => !inFocus(role.key, c) ? null : (
                <li
                  key={c}
                  className={cx(s.prio, s.prioSw)}
                  data-dragging={dragging === i || undefined}
                  data-off={(c !== 'risk' && !p.categories[c]) || undefined}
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
                    <span className="body-xs text-tertiary">{label(c).hint}</span>
                    {pickedFor(c).map((g) => (
                      <Badge key={g.id} tone="info">
                        {g.label}
                      </Badge>
                    ))}
                  </span>
                  <Switch label={`Show ${label(c).label}`} checked={c === 'risk' ? true : p.categories[c]} locked={c === 'risk'} onChange={(v) => patch({ categories: { ...p.categories, [c]: v } })} />
                </li>
              ))}
            </ol>
          </Panel>

          {!chair && (
          <Panel
            title={
              <>
                Routine notices
                <InfoTip label="About routine notices">
                  These are settings only. KAI never sends anything without a person confirming. Switched-on notice types can be grouped under Do all routine ones on your brief, where you see the list, untick any and
                  press Send yourself. Notices that need approval are never grouped.
                </InfoTip>
              </>
            }
            icon="send"
          >
            <div>
              {ROUTINE_KINDS.map((c) => (
                <div key={c.key} className={s.catRow}>
                  <span className={s.catName}>
                    <span className="label-md">{c.label}</span>
                    <InfoTip label={c.label}>{c.hint}</InfoTip>
                    {!c.live && <Badge>Not on brief yet</Badge>}
                  </span>
                  <Switch label={c.label} checked={rp.on[c.key]} onChange={(v) => setRoutinePrefs(role.id, { on: { ...rp.on, [c.key]: v } })} />
                </div>
              ))}
            </div>
            <div className={s.fields}>
              <div className={s.param}>
                <span className="label-md">Default channel</span>
                <SegmentedControl<Channel>
                  label="Default channel"
                  value={rp.channel}
                  onChange={(v) => setRoutinePrefs(role.id, { channel: v })}
                  items={(['email', 'inapp', 'both', 'whatsapp'] as Channel[]).map((id) => ({ id, label: CH_LABEL[id] }))}
                />
              </div>
            </div>
            <div>
              <div className={s.catRow}>
                <span className={s.catName}>
                  <span className="label-md">Approval limit by role</span>
                  <InfoTip label="About approval limits">Set by the university and shown for reference. Anything above the limit, or to more than {RECIPIENT_LIMIT} people, goes to the next approver.</InfoTip>
                  <Icon name="lock" size={14} />
                </span>
              </div>
              {ADMIN_ROLES.map((r) => (
                <div key={r.key} className={s.catRow}>
                  <span className={r.key === role.key ? 'label-md' : 'body-md text-secondary'}>
                    {r.level}
                    {r.key === role.key && ' (you)'}
                  </span>
                  <span className="body-md tabular">{Number.isFinite(r.approveLimitLakh) ? `₹${r.approveLimitLakh} lakh` : 'No limit'}</span>
                </div>
              ))}
            </div>
          </Panel>
          )}
        </div>

        <aside className={s.tuneSide}>
          <div className={s.reachCard} aria-live="polite">
            <span className="numeric-lg tabular text-primary">
              {chair ? attentionFeed().length : reach}
              {!chair && <span className="body-md text-tertiary"> / {all.length}</span>}
            </span>
            <span className="body-sm text-secondary">{chair ? 'items reach What requires your attention with these settings' : 'recommendations reach your brief with these settings'}</span>
          </div>

          <Panel
            title={
              <>
                Delivery
                <InfoTip label="About delivery">KAI sends {chair ? 'your cockpit brief and its alerts' : 'your brief and the alerts you are responsible for'} here, so you do not need to log in to see them. Alerts go on WhatsApp until you choose.</InfoTip>
              </>
            }
            icon="mail"
          >
            <div className={s.sideFields}>
              {!chair && (
                <div className={s.param}>
                  <span className="label-sm text-secondary">How often</span>
                  <SegmentedControl label="Frequency" value={p.frequency} onChange={(v) => patch({ frequency: v })} items={(['Daily', 'Weekly', 'Monthly'] as const).map((x) => ({ id: x, label: x }))} />
                </div>
              )}
              <div className={s.param}>
                <span className="label-sm text-secondary">Where</span>
                <SegmentedControl label="Channel" value={where} onChange={(v) => setPersonaChannel(role, v)} items={BRIEF_CHANNELS.map((x) => ({ id: x, label: x }))} />
              </div>
              {!chair && (
                <div className={s.param}>
                  <span className="label-sm text-secondary">Time</span>
                  <SelectField label="Time" value={p.time} onChange={(v) => patch({ time: v })} options={TIMES.map((t) => ({ value: t, label: t }))} />
                </div>
              )}
            </div>
          </Panel>

          {!chair && (
          <Panel
            title={
              <>
                Numbers on my brief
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
          )}

          <Panel title="Only tell me when" icon="bell">
            <div className={s.sideSlider}>
              <label htmlFor="imp" className="label-sm text-secondary">
                Impact is at least <b className="text-primary tabular">₹{p.minImpactLakh} lakh</b>
              </label>
              <input id="imp" type="range" min={0} max={100} step={1} value={p.minImpactLakh} onChange={(e) => patch({ minImpactLakh: Number(e.target.value) })} />
            </div>
            <div className={s.sideSlider}>
              <label htmlFor="conf" className="label-sm text-secondary">
                KAI is at least <b className="text-primary tabular">{p.minConfidence}%</b> sure
              </label>
              <input id="conf" type="range" min={0} max={95} step={5} value={p.minConfidence} onChange={(e) => patch({ minConfidence: Number(e.target.value) })} />
            </div>
          </Panel>

          <p className="body-xs text-tertiary">
            {role.title === role.level ? role.level : `${role.level} · ${role.title}`} · {role.scope}. Approves up to {Number.isFinite(role.approveLimitLakh) ? `₹${role.approveLimitLakh} lakh` : 'any amount'}.
          </p>
        </aside>
      </div>
    </div>
  );
}
