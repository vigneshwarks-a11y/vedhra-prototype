import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { BackLink, Chip, InfoTip, PageHeader, SegmentedControl, SelectField, Switch } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { CATEGORIES, INDICATORS, type Category } from '@/data/admin/brief.sample';
import { useAdminRole } from '@/screens/admin/adminRole';
import { ADMIN_ROLES } from '@/screens/admin/adminRole';
import { CH_LABEL, type Channel } from '@/screens/admin/kit/actionCatalogue';
import { RECIPIENT_LIMIT } from '@/screens/admin/kit/approval';
import { ROUTINE_KINDS, resetRoutinePrefs, setRoutinePrefs, useRoutinePrefs } from './routineStore';
import { catLabel, passesPrefs, prefsOf, rankedFor, resetPrefs, setPrefs, undoLowered, useBrief, type Prefs } from './briefStore';
import { cx, Panel } from './parts';
import s from './brief.module.css';

const TIMES = ['06:00', '07:00', '08:00', '09:00', '18:00'];

export function TuneBrief() {
  const role = useAdminRole();
  const st = useBrief();
  const p = prefsOf(st, role.id);
  const rp = useRoutinePrefs(role.id);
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

  return (
    <div className={cx(s.page, s.narrow)}>
      <BackLink to="/admin">My daily brief</BackLink>
      <PageHeader
        title="Tune my brief"
        subtitle={`${role.level} · ${role.scopeShort}`}
        kaiLine={false}
        actions={
          <>
            <Button variant="secondary" onClick={() => (resetPrefs(role.id), resetRoutinePrefs(role.id))}>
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

      <Panel
        title={
          <>
            Routine notices
            <InfoTip label="About routine notices">
              These are settings only. KAI never sends anything without a person confirming. Switched-on notice types can be grouped under Do all routine ones on your brief, where you see the list, untick any and press
              Send yourself. Notices that need approval are never grouped.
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
              items={(['email', 'inapp', 'both'] as Channel[]).map((id) => ({ id, label: CH_LABEL[id] }))}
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
            <div key={r.id} className={s.catRow}>
              <span className={r.id === role.id ? 'label-md' : 'body-md text-secondary'}>
                {r.level}
                {r.id === role.id && ' (you)'}
              </span>
              <span className="body-md tabular">{Number.isFinite(r.approveLimitLakh) ? `₹${r.approveLimitLakh} lakh` : 'No limit'}</span>
            </div>
          ))}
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
