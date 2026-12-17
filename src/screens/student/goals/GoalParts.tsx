import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import { dayLabel, TODAY_ISO } from '@/data/student/learn.sample';
import { KIND_META, linkedOwner, STATUS_TONE, type GoalStatus, type Measure, type Provenance, type Unit } from './model';
import type { GoalAction, GoalKind, StudentGoal } from './types';
import s from './goals.module.css';

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

export function KindIcon({ kind, size = 16 }: { kind: GoalKind | 'exam'; size?: 16 | 20 | 24 }) {
  return (
    <span className={s.kindIcon} aria-hidden="true">
      <Icon name={KIND_META[kind].icon} size={size} />
    </span>
  );
}

export function StatusPill({ status }: { status: GoalStatus }) {
  return <Badge tone={STATUS_TONE[status]}>{status}</Badge>;
}

export function KaiTag() {
  return (
    <Badge tone="ai">
      <Icon name="sparkles" size={12} /> KAI
    </Badge>
  );
}

const PROV_TONE: Record<Provenance, BadgeTone> = { Official: 'success', Estimate: 'info', Target: 'neutral', Projected: 'ai', Measured: 'neutral' };
export function Prov({ p }: { p: Provenance }) {
  return (
    <span className={cx('label-sm', s.prov, s[`prov${PROV_TONE[p]}`])} title={PROV_HINT[p]}>
      {p}
    </span>
  );
}
const PROV_HINT: Record<Provenance, string> = {
  Official: 'From released marks or published results',
  Estimate: 'KAI’s estimate from released marks so far',
  Target: 'Your target',
  Projected: 'What KAI’s plan would give, if it goes to plan',
  Measured: 'Counted from your records (attendance, practice)',
};

/** Current vs target on one 0–100 track: the fill is now, the tick is the target. */
export function GoalBar({ now, target, label, compact }: { now: number; target: number; label: string; compact?: boolean }) {
  const n = Math.max(0, Math.min(100, now));
  const t = Math.max(0, Math.min(100, target));
  return (
    <div className={cx(s.bar, compact && s.barCompact)} role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(n)} aria-label={label}>
      <span className={cx(s.barFill, n >= t && s.barMet)} style={{ width: `${n}%` }} />
      <span className={s.barTick} style={{ left: `${t}%` }} aria-hidden="true" />
    </div>
  );
}

/** Previous · Now · Target · By date (and Projected), each with where the number comes from. */
export function ContextRow({ m, deadline, projected }: { m: Measure; deadline: string; projected?: string }) {
  const cells: { k: string; v: string; sub: string; p: Provenance | null }[] = [
    ...(m.prev ? [{ k: 'Previous', v: m.prev.value, sub: m.prev.label, p: m.prev.badge }] : []),
    { k: 'Now', v: m.now.value, sub: m.now.label, p: m.now.badge },
    { k: 'Target', v: m.target.value, sub: m.target.label, p: 'Target' as Provenance },
    ...(projected ? [{ k: 'With the plan', v: projected, sub: 'If the plan goes as planned', p: 'Projected' as Provenance }] : []),
    { k: 'By date', v: dayLabel(deadline), sub: `${Math.max(0, Math.round((new Date(`${deadline}T00:00:00`).getTime() - new Date(`${TODAY_ISO}T00:00:00`).getTime()) / 864e5))} days left`, p: null },
  ];
  return (
    <dl className={s.context} aria-label="Where this goal stands">
      {cells.map((c) => (
        <div key={c.k} className={s.contextCell}>
          <dt className="caption-overline text-tertiary">{c.k}</dt>
          <dd className={s.contextVal}>
            <span className="numeric-md text-primary tabular">{c.v}</span>
            {c.p && <Prov p={c.p} />}
          </dd>
          <dd className="body-xs text-secondary">{c.sub}</dd>
        </div>
      ))}
    </dl>
  );
}

const PRIORITY_TONE = { High: 'danger', Medium: 'warning', Low: 'neutral' } as const;

/**
 * Recommended path: one card per contributing unit, ordered by weighted gap, with Now · Target · Improvement needed,
 * a 0–100 bar, and the actions (include toggle + Details). Shared actions owned by another goal show as linked.
 */
export function UnitCards({
  goal,
  units,
  actions,
  all,
  onToggle,
  readOnly,
  openFirst = 2,
}: {
  goal: StudentGoal | null;
  units: Unit[];
  actions: GoalAction[];
  all: StudentGoal[];
  onToggle?: (id: string) => void;
  readOnly?: boolean;
  openFirst?: number;
}) {
  const [open, setOpen] = useState<Record<string, boolean>>(() => Object.fromEntries(units.slice(0, openFirst).map((u) => [u.id, true])));
  const [details, setDetails] = useState<Record<string, boolean>>({});
  return (
    <ol className={s.units}>
      {units.map((u) => {
        const acts = actions.filter((a) => a.unitId === u.id);
        const isOpen = !!open[u.id];
        const gap = u.target > u.now + 0.05;
        const included = acts.filter((a) => a.included && !(goal && linkedOwner(goal, a, all)));
        return (
          <li key={u.id} className={cx(s.unit, isOpen && s.unitOpen)}>
            <button type="button" className={s.unitHead} aria-expanded={isOpen} onClick={() => setOpen((o) => ({ ...o, [u.id]: !o[u.id] }))}>
              <span className={s.unitTitle}>
                <span className="label-md text-primary">{u.label}</span>
                <span className="body-xs text-tertiary">
                  {u.sub} · {u.weightLabel}
                </span>
              </span>
              <span className={s.unitNums}>
                <span className={s.unitNum}>
                  <span className="caption-overline text-tertiary">Now</span>
                  <span className="label-md text-primary tabular">{u.nowLabel}</span>
                </span>
                <span className={s.unitNum}>
                  <span className="caption-overline text-tertiary">Target</span>
                  <span className="label-md text-primary tabular">{u.targetLabel}</span>
                </span>
                <span className={cx(s.unitNum, s.unitNeed)}>
                  <span className="caption-overline text-tertiary">Improvement needed</span>
                  <span className="label-md text-primary tabular">{u.gapLabel}</span>
                </span>
              </span>
              <Badge tone={gap ? PRIORITY_TONE[u.priority] : 'success'}>{gap ? u.priority : 'Safe'}</Badge>
              <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={16} />
            </button>
            <div className={s.unitBarRow}>
              <GoalBar now={u.now} target={u.target} label={`${u.label}: ${u.nowLabel} now, target ${u.targetLabel}`} compact />
              <span className="body-xs text-tertiary tabular">
                {Math.round(u.now)} / 100 · target {Math.round(u.target)}
              </span>
            </div>
            {isOpen && (
              <div className={s.unitBody}>
                <p className="body-xs text-secondary">{u.reason}</p>
                {gap && !included.length && (
                  <p className={cx('body-sm', s.warn)} role="alert">
                    <Icon name="alert" size={14} /> {u.gapLabel.split(' · ')[0]} planned for {u.label.split(' · ').pop()} but no actions are included. Add one or lower the target.
                  </p>
                )}
                {acts.length > 0 && (
                  <ul className={s.actions}>
                    {acts.map((a) => {
                      const owner = goal ? linkedOwner(goal, a, all) : null;
                      return (
                        <li key={a.id} className={cx(s.action, !a.included && s.actionOff)}>
                          {owner ? (
                            <span className={cx('label-sm', s.linked)} title={`Counted once, in “${owner.title}”`}>
                              <Icon name="link" size={12} /> Linked
                            </span>
                          ) : (
                            <label className={s.toggle}>
                              <input type="checkbox" checked={a.included} disabled={readOnly || !onToggle} onChange={() => onToggle?.(a.id)} />
                              <span className="visually-hidden">Include {a.title}</span>
                            </label>
                          )}
                          <span className={s.actionText}>
                            <span className="label-md text-primary">{a.title}</span>
                            <span className="body-xs text-secondary">
                              {a.type} · {a.mins ? `${a.mins} min` : 'class'} · <span className="text-primary">{a.counts}</span>
                              {owner && <> · counted in “{owner.title}”</>}
                            </span>
                            {details[a.id] && (
                              <span className={cx('body-xs', s.why)}>
                                <strong>Why:</strong> {a.why}{' '}
                                <Link className="label-sm text-link" to={a.to}>
                                  {a.label}
                                </Link>
                              </span>
                            )}
                          </span>
                          <button type="button" className={cx('label-sm', s.linkBtn)} aria-expanded={!!details[a.id]} onClick={() => setDetails((d) => ({ ...d, [a.id]: !d[a.id] }))}>
                            {details[a.id] ? 'Hide' : 'Details'}
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** “What’s fixed vs what you can still change”: released marks are fixed; open assessments can still move. */
export function FixedVsOpen({ units }: { units: Unit[] }) {
  const fixed = units.flatMap((u) => u.fixed.map((f) => `${u.label.split(' · ')[0]} · ${f}`));
  const open = units.flatMap((u) => u.open.map((o) => `${u.label.split(' · ')[0]} · ${o.label} · ${o.date} · ${o.weight}%`));
  if (!fixed.length && !open.length) return null;
  return (
    <details className={s.disclosure}>
      <summary className="label-md text-primary">
        <Icon name="chevron-right" size={14} /> What’s fixed vs what you can still change
      </summary>
      <div className={s.fixedCols}>
        <div>
          <p className="caption-overline text-tertiary">Fixed · released marks ({fixed.length})</p>
          <ul className="body-xs text-secondary">
            {fixed.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
        <div>
          <p className="caption-overline text-tertiary">Still open ({open.length})</p>
          <ul className="body-xs text-secondary">
            {open.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      </div>
    </details>
  );
}

export function Section({ title, meta, children, action }: { title: string; meta?: ReactNode; children: ReactNode; action?: ReactNode }) {
  return (
    <section className={s.section}>
      <div className={s.sectionHead}>
        <div className={s.grow}>
          <h2 className="heading-sm text-primary">{title}</h2>
          {meta && <p className="body-xs text-tertiary">{meta}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
