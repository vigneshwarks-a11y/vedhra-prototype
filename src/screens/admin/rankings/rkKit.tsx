import type { ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Tabs } from '@/components/controls';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { Icon } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import { useKai } from '@/layout/KaiContext';
import { useLinkGuard } from '@/layout/linkGuard';
import { useAdminRole } from '@/screens/admin/adminRole';
import { CADENCES, follows, matchFollow, useFollows, type FollowSubject } from '@/store/follows';
import s from './rk.module.css';

/**
 * Shared pieces for the Rankings deep dives, indicator pages, connected capacity and scenarios (Rubina R-4.5–4.7):
 * Period · Scope · Benchmark line, the Analysis / Recommended actions card, status pills, Follow, and two small charts.
 */
export function ContextLine({ period, scope, benchmark }: { period: ReactNode; scope: ReactNode; benchmark: ReactNode }) {
  return (
    <p className={s.ctx}>
      <span className={s.ctxItem}>
        <span className={s.ctxKey}>Period</span>
        <span className="body-sm text-secondary">{period}</span>
      </span>
      <span className={s.ctxSep} aria-hidden />
      <span className={s.ctxItem}>
        <span className={s.ctxKey}>Scope</span>
        <span className="body-sm text-secondary">{scope}</span>
      </span>
      <span className={s.ctxSep} aria-hidden />
      <span className={s.ctxItem}>
        <span className={s.ctxKey}>Benchmark</span>
        <span className="body-sm text-secondary">{benchmark}</span>
      </span>
    </p>
  );
}

export type RecAction = { title: ReactNode; owner?: string; tag?: string; to?: string; ask?: string; onClick?: () => void };
/**
 * Analysis and Recommended actions as two separate sections (UI pass, 21 Dec): key findings on the left; on the right
 * each recommendation with its owner, expected impact and one clear action (open a page, run it here, or ask KAI).
 */
export function AnalysisCard({ lines, actions }: { lines: ReactNode[]; actions: RecAction[] }) {
  const navigate = useNavigate();
  const { openPanel } = useKai();
  const canOpen = useLinkGuard();
  return (
    <div className={s.analysis}>
      <Card>
        <h3 className={s.secTitle}>
          <Icon name="sparkles" size={16} /> Analysis · key findings
        </h3>
        <ul className={s.anList}>
          {lines.map((l, i) => (
            <li key={i}>{l}</li>
          ))}
        </ul>
      </Card>
      <Card>
        <h3 className={s.secTitle}>
          <Icon name="task" size={16} /> Recommended actions
        </h3>
        <div className={s.acts}>
          {actions.map((a, i) => {
            const blocked = !!a.to && !canOpen(a.to);
            const isAsk = !!a.ask && !a.to && !a.onClick;
            const run = () => (a.onClick ? a.onClick() : a.to ? navigate(a.to) : a.ask ? openPanel(a.ask) : undefined);
            const actionable = !!(a.onClick || a.to || a.ask);
            return (
              <div key={i} className={s.act}>
                <span className={s.actNo}>{i + 1}</span>
                <span className={s.actBody}>
                  <span className="body-sm text-primary">{a.title}</span>
                  {(a.owner || a.tag) && (
                    <span className={s.actTags}>
                      {a.owner && (
                        <span className={s.tag}>
                          <b>Owner</b> {a.owner}
                        </span>
                      )}
                      {a.tag && (
                        <span className={`${s.tag} ${s.tagGood}`}>
                          <b>Impact</b> {a.tag}
                        </span>
                      )}
                    </span>
                  )}
                </span>
                {actionable && (
                  <Button size="sm" variant={isAsk ? 'ai' : 'secondary'} disabled={blocked} title={blocked ? 'Opens in a module outside your view' : undefined} onClick={run}>
                    {isAsk ? 'Ask KAI' : a.onClick ? 'Do it' : 'Open'}
                  </Button>
                )}
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

/** Compact KPI tiles (app blue style) spread across the full width, at the top of every investigation screen */
export function Kpis({ items, label }: { items: Kpi[]; label: string }) {
  return <KpiCards items={items} label={label} wrap className={s.kpis} />;
}

export type DetailTab = { id: string; label: string; count?: number; content: ReactNode };
/** Detail charts, records and evidence in tabs; the open tab is kept in the URL (?view=) so it can be linked. */
export function DetailTabs({ tabs, label }: { tabs: DetailTab[]; label: string }) {
  const [sp, setSp] = useSearchParams();
  const want = sp.get('view');
  const cur = tabs.find((x) => x.id === want) ?? tabs[0];
  return (
    <Card>
      <Tabs<string>
        label={label}
        value={cur.id}
        onChange={(id) => {
          const next = new URLSearchParams(sp);
          next.set('view', id);
          setSp(next, { replace: true });
        }}
        items={tabs.map((x) => ({ id: x.id, label: x.label, count: x.count }))}
      />
      <div className={s.tabBody}>{cur.content}</div>
    </Card>
  );
}

export type Status = 'Healthy' | 'Pending verification' | 'Poor performance' | 'External estimate' | 'Missing data' | 'Improved' | 'Watch' | 'Not started' | 'On target' | 'Review required';
const TONE: Record<Status, BadgeTone> = {
  Healthy: 'success',
  'On target': 'success',
  Improved: 'success',
  'Pending verification': 'warning',
  Watch: 'warning',
  'Review required': 'warning',
  'Poor performance': 'danger',
  'Missing data': 'danger',
  'External estimate': 'neutral',
  'Not started': 'neutral',
};
export function StatusPill({ status }: { status: Status }) {
  return <Badge tone={TONE[status]}>{status}</Badge>;
}

/** Follow / Following, in the shared Following store (WP-8): the same subject from any page or Ask. */
export function FollowButton({ subject }: { subject: FollowSubject }) {
  const role = useAdminRole();
  const list = useFollows(role.key);
  // One record per subject (id + kind + scope); its cadence from Following is shown here too
  const rec = matchFollow(list, subject);
  const on = rec?.status === 'active';
  const cadence = on ? CADENCES.find((c) => c.id === rec!.cadence)?.label : undefined;
  return (
    <Button size="sm" variant="secondary" icon={on ? 'bookmark-check' : 'eye'} aria-pressed={on} data-cadence={on ? rec!.cadence : undefined} onClick={() => (on ? follows.unfollow(role.key, rec!.id) : follows.add(role.key, subject))}>
      {on ? `Following · ${cadence}` : 'Follow'}
    </Button>
  );
}

/** Section card with a heading, a one-line description and an optional action on the right */
export function Section({ title, sub, action, children, id }: { title: ReactNode; sub?: ReactNode; action?: ReactNode; children: ReactNode; id?: string }) {
  return (
    <Card aria-labelledby={id}>
      <div className={s.head} style={{ marginBottom: 12 }}>
        <div>
          <h2 id={id} className="heading-sm">
            {title}
          </h2>
          {sub && <p className="body-xs text-tertiary">{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </Card>
  );
}

/** A titled block inside a detail tab (no card of its own) */
export function Panel({ title, sub, action, children }: { title: ReactNode; sub?: ReactNode; action?: ReactNode; children: ReactNode }) {
  return (
    <section className={s.panel}>
      <div className={s.head} style={{ marginBottom: 8 }}>
        <div>
          <h2 className="label-md">{title}</h2>
          {sub && <p className="body-xs text-tertiary">{sub}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/* ── Charts (no chart library in the app) ── */
type Series = { label: string; values: (number | null)[]; color: string; dashed?: boolean };
/** Line chart over a few periods; dashed series for benchmarks. */
export function LineChart({ labels, series, unit = '', min, max, label }: { labels: string[]; series: Series[]; unit?: string; min?: number; max?: number; label: string }) {
  const W = 560,
    H = 200,
    L = 40,
    R = 12,
    T = 12,
    B = 28;
  const all = series.flatMap((x) => x.values.filter((v): v is number => v != null));
  const lo = min ?? Math.floor(Math.min(...all) - 1);
  const hi = max ?? Math.ceil(Math.max(...all) + 1);
  const x = (i: number) => L + (labels.length === 1 ? (W - L - R) / 2 : (i * (W - L - R)) / (labels.length - 1));
  const y = (v: number) => T + (1 - (v - lo) / (hi - lo || 1)) * (H - T - B);
  const ticks = [0, 1, 2, 3, 4].map((i) => lo + ((hi - lo) * i) / 4);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className={s.chart} role="img" aria-label={label}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="var(--border-subtle)" />
            <text x={L - 6} y={y(t) + 4} textAnchor="end" fontSize="11" fill="var(--text-tertiary)">
              {Number.isInteger(t) ? t : t.toFixed(1)}
              {unit}
            </text>
          </g>
        ))}
        {labels.map((l, i) => (
          <text key={l} x={x(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--text-tertiary)">
            {l}
          </text>
        ))}
        {series.map((sr) => {
          const pts = sr.values.map((v, i) => (v == null ? null : `${x(i)},${y(v)}`)).filter(Boolean);
          return (
            <g key={sr.label}>
              <polyline points={pts.join(' ')} fill="none" stroke={sr.color} strokeWidth={2} strokeDasharray={sr.dashed ? '5 4' : undefined} />
              {!sr.dashed &&
                sr.values.map((v, i) =>
                  v == null ? null : (
                    <circle key={i} cx={x(i)} cy={y(v)} r={3.5} fill={sr.color}>
                      <title>{`${sr.label} · ${labels[i]}: ${v}${unit}`}</title>
                    </circle>
                  ),
                )}
            </g>
          );
        })}
      </svg>
      <figcaption className={s.legend}>
        {series.map((sr) => (
          <span key={sr.label} style={{ color: sr.color }}>
            <span className={`${s.sw} ${sr.dashed ? s.swDash : ''}`} style={{ background: sr.color }} />
            <span className="text-secondary">{sr.label}</span>
          </span>
        ))}
      </figcaption>
    </figure>
  );
}

/** Bars (left axis) with a line (right axis): enrolment vs eligible faculty and the ratio */
export function ComboChart({ labels, bars, line, label, mark, lineFmt = (v: number) => `${v.toFixed(1)}:1` }: { labels: string[]; bars: { label: string; values: number[]; color: string }[]; line: { label: string; values: number[]; color: string }; label: string; mark?: { value: number; label: string }; lineFmt?: (v: number) => string }) {
  const W = 560,
    H = 220,
    L = 44,
    R = 40,
    T = 12,
    B = 28;
  const bmax = Math.max(...bars.flatMap((b) => b.values)) * 1.1;
  const lmax = Math.max(...line.values, mark?.value ?? 0) * 1.2;
  const gw = (W - L - R) / labels.length;
  const bw = (gw * 0.6) / bars.length;
  const yb = (v: number) => T + (1 - v / bmax) * (H - T - B);
  const yl = (v: number) => T + (1 - v / lmax) * (H - T - B);
  const cx = (i: number) => L + gw * i + gw / 2;
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className={s.chart} role="img" aria-label={label}>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => (
          <g key={f}>
            <line x1={L} x2={W - R} y1={yb(bmax * f)} y2={yb(bmax * f)} stroke="var(--border-subtle)" />
            <text x={L - 6} y={yb(bmax * f) + 4} textAnchor="end" fontSize="11" fill="var(--text-tertiary)">
              {Math.round(bmax * f)}
            </text>
            <text x={W - R + 6} y={yl(lmax * f) + 4} fontSize="11" fill="var(--text-tertiary)">
              {(lmax * f).toFixed(0)}
            </text>
          </g>
        ))}
        {labels.map((l, i) => (
          <g key={l}>
            {bars.map((b, j) => (
              <rect key={b.label} x={cx(i) - (bw * bars.length) / 2 + j * bw} y={yb(b.values[i])} width={bw - 2} height={H - B - yb(b.values[i])} fill={b.color} rx={2}>
                <title>{`${b.label} · ${l}: ${b.values[i].toLocaleString('en-IN')}`}</title>
              </rect>
            ))}
            <text x={cx(i)} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--text-tertiary)">
              {l}
            </text>
          </g>
        ))}
        {mark && <line x1={L} x2={W - R} y1={yl(mark.value)} y2={yl(mark.value)} stroke="var(--text-danger)" strokeDasharray="5 4" />}
        <polyline points={line.values.map((v, i) => `${cx(i)},${yl(v)}`).join(' ')} fill="none" stroke={line.color} strokeWidth={2} />
        {line.values.map((v, i) => (
          <circle key={i} cx={cx(i)} cy={yl(v)} r={4} fill={line.color}>
            <title>{`${line.label} · ${labels[i]}: ${lineFmt(v)}`}</title>
          </circle>
        ))}
      </svg>
      <figcaption className={s.legend}>
        {bars.map((b) => (
          <span key={b.label}>
            <span className={s.sw} style={{ background: b.color, height: 10, width: 10 }} />
            {b.label}
          </span>
        ))}
        <span>
          <span className={s.sw} style={{ background: line.color }} />
          {line.label} (right axis)
        </span>
        {mark && (
          <span style={{ color: 'var(--text-danger)' }}>
            <span className={`${s.sw} ${s.swDash}`} />
            <span className="text-secondary">{mark.label}</span>
          </span>
        )}
      </figcaption>
    </figure>
  );
}

/** Days from today to an ISO date (Upcoming countdown) */
export const daysTo = (iso: string) => Math.ceil((new Date(`${iso}T00:00:00`).getTime() - new Date(new Date().toDateString()).getTime()) / 86400000);
export const fmtDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
export const timeNow = (at: number) => new Date(at).toLocaleString('en-GB', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
export { s as rk };
