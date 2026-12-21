import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import s from './explore.module.css';

/** Pieces Explore and Priorities share: section eyebrow, pills, breadcrumb and two hand-drawn charts (no chart library). */

export function Eyebrow({ children, hint, id }: { children: ReactNode; hint?: ReactNode; id?: string }) {
  return (
    <div className={s.eyebrow}>
      <h2 id={id} className={s.eyebrowText} style={{ margin: 0 }}>
        {children}
      </h2>
      {hint && <span className={s.eyebrowHint}>{hint}</span>}
    </div>
  );
}

export type PillTone = 'area' | 'success' | 'danger' | 'warning' | 'info' | 'neutral';
export function Pill({ tone = 'neutral', dot, children }: { tone?: PillTone; dot?: boolean; children: ReactNode }) {
  return (
    <span className={`${s.pill} ${s[`pill_${tone}`]}`}>
      {dot && <span className={`${s.dot} ${s[`dot_${tone === 'area' ? 'info' : tone}`]}`} aria-hidden="true" />}
      {children}
    </span>
  );
}

export function StatusNote({ tone = 'success', children }: { tone?: 'success' | 'warning' | 'danger' | 'info' | 'neutral'; children: ReactNode }) {
  return (
    <span className={s.note}>
      <span className={`${s.dot} ${s[`dot_${tone}`]}`} aria-hidden="true" />
      {children}
    </span>
  );
}

export function Crumbs({ items }: { items: { label: string; to?: string }[] }) {
  return (
    <nav className={s.crumbs} aria-label="Breadcrumb">
      {items.map((it, i) => (
        <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          {i > 0 && <Icon name="chevron-right" size={14} />}
          {it.to ? <Link to={it.to}>{it.label}</Link> : <span className="text-primary" aria-current="page">{it.label}</span>}
        </span>
      ))}
    </nav>
  );
}

/** Two series as grouped vertical bars (institution comparison). Values on one scale; `max` defaults to the largest. */
export function PairBars({ rows, a, b, label, max, unit = '' }: { rows: { name: string; a: number; b: number }[]; a: string; b: string; label: string; max?: number; unit?: string }) {
  const W = 760;
  const H = 230;
  const top = 10;
  const bottom = 28;
  const left = 34;
  const top0 = max ?? Math.max(1, ...rows.flatMap((r) => [r.a, r.b]));
  const scale = niceMax(top0);
  const ch = H - top - bottom;
  const step = (W - left) / Math.max(1, rows.length);
  const bw = Math.min(46, step * 0.32);
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((t) => t * scale);
  return (
    <figure className={s.chart} style={{ margin: 0 }}>
      <svg className={s.chartSvg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {ticks.map((t) => {
          const y = top + ch - (t / scale) * ch;
          return (
            <g key={t}>
              <line className={s.grid} x1={left} x2={W} y1={y} y2={y} />
              <text className={s.axis} x={left - 6} y={y + 4} textAnchor="end">
                {fmtTick(t)}
              </text>
            </g>
          );
        })}
        {rows.map((r, i) => {
          const x = left + i * step + step / 2;
          const ha = (Math.max(0, r.a) / scale) * ch;
          const hb = (Math.max(0, r.b) / scale) * ch;
          return (
            <g key={r.name}>
              <rect className={s.barA} x={x - bw - 2} y={top + ch - ha} width={bw} height={ha} rx={3}>
                <title>{`${r.name} · ${a}: ${r.a}${unit}`}</title>
              </rect>
              <rect className={s.barB} x={x + 2} y={top + ch - hb} width={bw} height={hb} rx={3}>
                <title>{`${r.name} · ${b}: ${r.b}${unit}`}</title>
              </rect>
              <text className={s.axis} x={x} y={H - 8} textAnchor="middle">
                {r.name.length > 16 ? `${r.name.slice(0, 15)}…` : r.name}
              </text>
            </g>
          );
        })}
      </svg>
      <figcaption className={s.legend}>
        <span>
          <i className={`${s.sw} ${s.swA}`} /> {a}
        </span>
        <span>
          <i className={`${s.sw} ${s.swB}`} /> {b}
        </span>
      </figcaption>
      <table className="visually-hidden" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)' }}>
        <caption>{label}</caption>
        <thead>
          <tr>
            <th>Name</th>
            <th>{a}</th>
            <th>{b}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}>
              <td>{r.name}</td>
              <td>{r.a}</td>
              <td>{r.b}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
function niceMax(v: number) {
  if (v <= 1) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const m = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return m * p;
}
const fmtTick = (t: number) => (t >= 1000 ? `${Math.round(t / 100) / 10}k` : Number.isInteger(t) ? String(t) : t.toFixed(1));

/** A line over periods with an optional target line (trend chart) */
export function TrendLine({ points, labels, target, label, unit = '' }: { points: number[]; labels: string[]; target?: number; label: string; unit?: string }) {
  const W = 760;
  const H = 200;
  const top = 12;
  const bottom = 26;
  const left = 40;
  const vals = [...points, ...(target != null ? [target] : [])];
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const pad = (hi - lo) * 0.15 || 1;
  const min = lo - pad;
  const max = hi + pad;
  const ch = H - top - bottom;
  const x = (i: number) => left + (i * (W - left - 20)) / Math.max(1, points.length - 1);
  const y = (v: number) => top + ch - ((v - min) / (max - min)) * ch;
  const d = points.map((v, i) => `${i ? 'L' : 'M'}${x(i)},${y(v)}`).join(' ');
  return (
    <figure className={s.chart} style={{ margin: 0 }}>
      <svg className={s.chartSvg} viewBox={`0 0 ${W} ${H}`} role="img" aria-label={label}>
        {[0, 0.5, 1].map((t) => {
          const v = min + t * (max - min);
          return (
            <g key={t}>
              <line className={s.grid} x1={left} x2={W} y1={y(v)} y2={y(v)} />
              <text className={s.axis} x={left - 6} y={y(v) + 4} textAnchor="end">
                {fmtTick(Math.round(v * 10) / 10)}
              </text>
            </g>
          );
        })}
        {target != null && <line className={s.targetLine} x1={left} x2={W} y1={y(target)} y2={y(target)} />}
        <path className={s.trendLine} d={d} />
        {points.map((v, i) => (
          <g key={i}>
            <circle className={s.trendDot} cx={x(i)} cy={y(v)} r={3.5}>
              <title>{`${labels[i] ?? ''}: ${v}${unit}`}</title>
            </circle>
            <text className={s.axis} x={x(i)} y={H - 8} textAnchor="middle">
              {labels[i] ?? ''}
            </text>
          </g>
        ))}
      </svg>
      {target != null && (
        <figcaption className={s.legend}>
          <span>
            <i className={`${s.sw} ${s.swA}`} /> Actual
          </span>
          <span>
            <i className={s.sw} style={{ background: 'var(--status-success)' }} /> Target {target}
            {unit}
          </span>
        </figcaption>
      )}
    </figure>
  );
}
