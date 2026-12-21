import { Link } from 'react-router-dom';
import type { Light, Series, Table, Tone, Visual } from './types';
import s from './today.module.css';

/** Hand-rolled report visuals (the app has no chart library). Colours follow the app's brand blues and status hues. */
export const PALETTE = ['#173B9B', '#0EA5E9', '#10B981', '#F59E0B', '#F43F5E', '#94A3B8'];
export const LIGHT_COLOR: Record<Light, string> = { green: 'var(--status-success, #2e9a59)', amber: 'var(--status-warning, #d98a07)', red: 'var(--status-danger, #d4402f)' };
export const TONE_CLASS: Record<Tone, string> = { success: s.tSuccess, warning: s.tWarning, danger: s.tDanger, info: s.tInfo, neutral: s.tNeutral };
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

const nice = (v: number) => {
  if (v <= 0) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p;
};
const fmtTick = (v: number) => (v >= 1000 ? Math.round(v).toLocaleString('en-IN') : Number.isInteger(v) ? String(v) : v.toFixed(1));
const colorOf = (sr: Series, i: number) => sr.color ?? PALETTE[i % PALETTE.length];

function Legend({ series }: { series: Series[] }) {
  return (
    <div className={s.legend}>
      {series.map((sr, i) => (
        <span key={sr.label} className="body-xs text-secondary">
          <span className={s.legendDot} style={{ background: colorOf(sr, i) }} />
          {sr.label}
        </span>
      ))}
    </div>
  );
}

function Bars({ v }: { v: Extract<Visual, { kind: 'bars' }> }) {
  const left = v.series.filter((x) => x.axis !== 'right');
  const right = v.series.filter((x) => x.axis === 'right');
  const leftMax = v.max ?? nice(Math.max(1, ...v.categories.map((_, ci) => (v.stacked ? left.reduce((a, x) => a + (x.values[ci] ?? 0), 0) : Math.max(0, ...left.map((x) => x.values[ci] ?? 0))))));
  const rightMax = v.rightMax ?? nice(Math.max(1, ...right.flatMap((x) => x.values)));
  const ticks = [1, 0.5, 0];
  return (
    <div className={s.chart}>
      <div className={s.barsWrap}>
        <div className={s.axis} aria-hidden>
          {ticks.map((t) => (
            <span key={t} className="body-xs text-tertiary">
              {fmtTick(leftMax * t)}
              {v.unit ?? ''}
            </span>
          ))}
        </div>
        <div className={s.plot}>
          {ticks.map((t) => (
            <span key={t} className={s.grid} style={{ bottom: `${t * 100}%` }} aria-hidden />
          ))}
          <div className={s.cols}>
            {v.categories.map((c, ci) => {
              const tip = `${c}: ${v.series.map((x) => `${x.label} ${fmtTick(x.values[ci] ?? 0)}`).join(' · ')}`;
              const bars = v.stacked ? (
                <div className={s.stack}>
                  {left.map((x, i) => (
                    <span key={x.label} style={{ height: `${((x.values[ci] ?? 0) / leftMax) * 100}%`, background: colorOf(x, i) }} />
                  ))}
                </div>
              ) : (
                v.series.map((x, i) => <span key={x.label} className={s.bar} style={{ height: `${((x.values[ci] ?? 0) / (x.axis === 'right' ? rightMax : leftMax)) * 100}%`, background: colorOf(x, i) }} />)
              );
              const to = v.categoryTo?.[ci];
              return to ? (
                <Link key={c} to={to} className={s.col} title={tip}>
                  <div className={s.colBars}>{bars}</div>
                </Link>
              ) : (
                <div key={c} className={s.col} title={tip}>
                  <div className={s.colBars}>{bars}</div>
                </div>
              );
            })}
          </div>
        </div>
        {right.length > 0 && (
          <div className={cx(s.axis, s.axisRight)} aria-hidden>
            {ticks.map((t) => (
              <span key={t} className="body-xs text-tertiary">
                {fmtTick(rightMax * t)}
                {v.rightUnit ?? ''}
              </span>
            ))}
          </div>
        )}
      </div>
      <div className={s.colLabels} style={{ marginRight: right.length ? 44 : 0 }}>
        {v.categories.map((c) => (
          <span key={c} className="body-xs text-secondary" title={c}>
            {c}
          </span>
        ))}
      </div>
      <Legend series={v.series} />
    </div>
  );
}

function Line({ v }: { v: Extract<Visual, { kind: 'line' }> }) {
  const all = v.series.flatMap((x) => x.values).concat(v.threshold ? [v.threshold.value] : []);
  const min = v.min ?? Math.floor(Math.min(...all) / 5) * 5;
  const max = v.max ?? Math.ceil(Math.max(...all) / 5) * 5;
  const y = (n: number) => 100 - ((n - min) / Math.max(1, max - min)) * 100;
  const x = (i: number) => (v.categories.length > 1 ? 4 + (i / (v.categories.length - 1)) * 92 : 50);
  return (
    <div className={s.chart}>
      <div className={s.barsWrap}>
        <div className={s.axis} aria-hidden>
          {[max, (max + min) / 2, min].map((t) => (
            <span key={t} className="body-xs text-tertiary">
              {fmtTick(t)}
              {v.unit ?? ''}
            </span>
          ))}
        </div>
        <div className={s.plot}>
          {[0, 0.5, 1].map((t) => (
            <span key={t} className={s.grid} style={{ bottom: `${t * 100}%` }} aria-hidden />
          ))}
          <svg className={s.lineSvg} viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
            {v.threshold && <line x1="0" x2="100" y1={y(v.threshold.value)} y2={y(v.threshold.value)} stroke="#F43F5E" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />}
            {v.series.map((sr, i) => (
              <polyline key={sr.label} fill="none" stroke={colorOf(sr, i)} strokeWidth="2" vectorEffect="non-scaling-stroke" points={sr.values.map((n, j) => `${x(j)},${y(n)}`).join(' ')} />
            ))}
          </svg>
          {v.series.map((sr, i) => sr.values.map((n, j) => <span key={`${sr.label}${j}`} className={s.dotPt} style={{ left: `${x(j)}%`, top: `${y(n)}%`, background: colorOf(sr, i) }} title={`${v.categories[j]} · ${sr.label} ${n}${v.unit ?? ''}`} />))}
        </div>
      </div>
      <div className={s.lineLabels}>
        {v.categories.map((c) => (
          <span key={c} className="body-xs text-secondary">
            {c}
          </span>
        ))}
      </div>
      <Legend series={[...v.series, ...(v.threshold ? [{ label: v.threshold.label, values: [], color: '#F43F5E' }] : [])]} />
    </div>
  );
}

function Row({ to, children, className }: { to?: string; children: React.ReactNode; className?: string }) {
  return to ? (
    <Link to={to} className={cx(s.rowLink, className)}>
      {children}
    </Link>
  ) : (
    <div className={className}>{children}</div>
  );
}

export function VisualView({ v }: { v: Visual }) {
  switch (v.kind) {
    case 'bars':
      return <Bars v={v} />;
    case 'line':
      return <Line v={v} />;
    case 'hbars': {
      const max = nice(Math.max(1, ...v.items.map((i) => i.value)));
      return (
        <div className={s.hbars}>
          {v.items.map((i) => (
            <Row key={i.label} to={i.to} className={s.hbarRow}>
              <span className={cx('body-sm', s.hbarLabel)} title={i.label}>
                {i.label}
              </span>
              <span className={s.track}>
                <span className={s.fill} style={{ width: `${(i.value / max) * 100}%`, background: i.tone === 'danger' ? LIGHT_COLOR.red : i.tone === 'warning' ? LIGHT_COLOR.amber : 'var(--brand-600, #173b9b)' }} />
              </span>
              <span className="label-sm tabular">{i.display}</span>
            </Row>
          ))}
        </div>
      );
    }
    case 'progress':
      return (
        <div className={s.progressList}>
          {v.items.map((i) => (
            <Row key={i.label} to={i.to} className={s.progressRow}>
              <span className={s.progressHead}>
                <span className="label-md">{i.label}</span>
                {i.pill && <span className={cx(s.pill, i.light === 'red' ? s.tDanger : i.light === 'amber' ? s.tWarning : s.tSuccess)}>{i.pill}</span>}
                <span className={cx('label-sm tabular', s.right, i.light === 'red' ? 'text-danger' : i.light === 'amber' ? 'text-warning' : 'text-success')}>{i.display}</span>
              </span>
              <span className={s.track}>
                <span className={s.fill} style={{ width: `${Math.max(2, Math.min(100, i.pct))}%`, background: LIGHT_COLOR[i.light] }} />
              </span>
              {i.note && <span className="body-xs text-tertiary">{i.note}</span>}
            </Row>
          ))}
        </div>
      );
    case 'list':
      return (
        <ul className={s.list}>
          {v.items.map((i) => (
            <li key={`${i.title}|${i.sub ?? ''}`} className={s.listItem}>
              <Row to={i.to} className={s.listRow}>
                <span className={cx(s.dot, TONE_CLASS[i.tone])} aria-hidden />
                <span className={s.grow}>
                  <span className="label-md">{i.title}</span>
                  {i.sub && <span className="body-xs text-tertiary">{i.sub}</span>}
                </span>
                {i.metric && <span className={cx('label-sm tabular', s.metric, TONE_CLASS[i.tone])}>{i.metric}</span>}
              </Row>
              {i.action && (
                <Link to={i.action.to} className={cx('label-sm', s.listAction)}>
                  {i.action.label} →
                </Link>
              )}
            </li>
          ))}
        </ul>
      );
    case 'funnel': {
      const max = Math.max(1, ...v.items.map((i) => i.value));
      return (
        <div className={s.funnel}>
          {v.items.map((i) => (
            <div key={i.label} className={s.funnelRow}>
              <span className="body-sm">{i.label}</span>
              <span className={s.funnelTrack}>
                <span className={s.funnelFill} style={{ width: `${Math.max(6, (i.value / max) * 100)}%` }}>
                  <span className="label-sm tabular">{i.display}</span>
                </span>
              </span>
              <span className={cx('body-xs', s.conv)}>{i.conv ?? ''}</span>
            </div>
          ))}
        </div>
      );
    }
    case 'custom':
      return <>{v.render()}</>;
  }
}

export function DataTable({ table, compact }: { table: Table; compact?: boolean }) {
  const cols = compact ? table.columns.slice(0, 2) : table.columns;
  return (
    <div className={s.tableWrap}>
      <table className={s.table}>
        <thead>
          <tr>
            {cols.map((c) => (
              <th key={c} className="label-sm">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.rows.map((r, ri) => (
            <tr key={ri}>
              {r.slice(0, cols.length).map((c, ci) => (
                <td key={ci} className={cx('body-sm', ci > 0 && 'tabular')}>
                  {ci === 0 && table.rowTo?.[ri] ? <Link to={table.rowTo[ri]!}>{c}</Link> : c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
