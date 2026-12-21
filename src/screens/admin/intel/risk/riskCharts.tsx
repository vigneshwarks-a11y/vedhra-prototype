import { useChartTip } from '@/components/ChartTip';
import s from './risk.module.css';

export type Series = { key: string; label: string; cls: string; color: string };

/** Vertical grouped bars (At risk vs resolved · 3 years; Quarterly burn vs plan). Values on hover and above the bars. */
export function GroupedBars({ groups, series, label, fmt = (v) => v.toLocaleString('en-IN') }: { groups: { label: string; values: Record<string, number> }[]; series: Series[]; label: string; fmt?: (v: number) => string }) {
  const { bind, tipEl } = useChartTip();
  const max = Math.max(1, ...groups.flatMap((g) => series.map((x) => g.values[x.key] ?? 0)));
  return (
    <div role="group" aria-label={label}>
      {tipEl}
      <div className={s.vchart}>
        {groups.map((g) => (
          <div
            key={g.label}
            className={s.vgroup}
            {...bind(g.label, {
              title: g.label,
              rows: series.map((x) => ({
                label: x.label,
                value: fmt(g.values[x.key] ?? 0),
                color: x.color,
              })),
            })}
          >
            <div className={s.vbars}>
              {series.map((x) => (
                <div
                  key={x.key}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    justifyContent: 'flex-end',
                    height: '100%',
                    flex: 1,
                  }}
                >
                  <span className={s.vval}>{fmt(g.values[x.key] ?? 0)}</span>
                  <span
                    className={`${s.vbar} ${x.cls}`}
                    style={{
                      height: `${((g.values[x.key] ?? 0) / max) * 82}%`,
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className={s.vlabels}>
        {groups.map((g) => (
          <span key={g.label} className="body-xs text-tertiary" title={g.label}>
            {g.label}
          </span>
        ))}
      </div>
      <Legend series={series} />
    </div>
  );
}

/** Vertical stacked bars; a click on a bar drills in (By institution, stacked by driver) */
export function StackedBars({ bars, series, label, onPick, picked }: { bars: { id: string; label: string; values: Record<string, number> }[]; series: Series[]; label: string; onPick?: (id: string) => void; picked?: string }) {
  const { bind, tipEl } = useChartTip();
  const tot = (b: (typeof bars)[number]) => series.reduce((n, x) => n + (b.values[x.key] ?? 0), 0);
  const max = Math.max(1, ...bars.map(tot));
  return (
    <div role="group" aria-label={label}>
      {tipEl}
      <div className={s.vchart}>
        {bars.map((b) => {
          const t = tot(b);
          return (
            <button
              key={b.id}
              {...bind(b.id, {
                title: b.label,
                rows: series.map((x) => ({
                  label: x.label,
                  value: String(b.values[x.key] ?? 0),
                  color: x.color,
                })),
                total: { label: 'Total', value: String(t) },
              })}
              type="button"
              role={undefined}
              className={s.vbtn}
              data-on={picked === b.id || undefined}
              aria-label={`${b.label}: ${t}. Drill in`}
              onClick={() => onPick?.(b.id)}
            >
              <span className={s.vval}>{t}</span>
              <span className={s.vstack} style={{ height: `${(t / max) * 82}%` }}>
                {series.map((x) => (
                  <span
                    key={x.key}
                    className={x.cls}
                    style={{
                      display: 'block',
                      height: `${t ? ((b.values[x.key] ?? 0) / t) * 100 : 0}%`,
                    }}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>
      <div className={s.vlabels}>
        {bars.map((b) => (
          <span key={b.id} className="body-xs text-tertiary" title={b.label}>
            {b.label}
          </span>
        ))}
      </div>
      <Legend series={series} />
    </div>
  );
}

export function Legend({ series }: { series: Series[] }) {
  return (
    <div className={s.legend}>
      {series.map((x) => (
        <span key={x.key} className={s.legendItem}>
          <span className={`${s.sw} ${x.cls}`} />
          <span className="body-xs text-secondary">{x.label}</span>
        </span>
      ))}
    </div>
  );
}

/** Inline bar + value for table cells (Risk %, Utilization) */
export function MiniBar({ value, max = 100, tone, text }: { value: number; max?: number; tone: 'red' | 'amber' | 'green' | 'brand'; text: string }) {
  const bg = tone === 'red' ? 'var(--red-500)' : tone === 'amber' ? 'var(--amber-500)' : tone === 'green' ? 'var(--green-500)' : 'var(--brand-600)';
  return (
    <span className={s.mini}>
      <span className={s.miniTrack} aria-hidden>
        <span
          className={s.miniFill}
          style={{
            width: `${Math.min(100, (value / max) * 100)}%`,
            background: bg,
          }}
        />
      </span>
      <span className="tabular">{text}</span>
    </span>
  );
}
