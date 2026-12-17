import { useCallback, type ReactNode } from 'react';
import { share, useChartTip } from '@/components/ChartTip';
import { useSearchParams } from 'react-router-dom';
import { ActionQueueCard, type ActionItem, type ActionQueue } from './actions';
import { Badge, Progress } from '@/components/primitives';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip, Tabs, type TabItem } from '@/components/controls';
import { Card, CardHeader } from '@/components/composites';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { useAdminRole } from '@/screens/admin/adminRole';
import { PERIOD, ROLE_K } from '@/data/admin/intel.sample';
import t from '@/components/table.module.css';
import s from './intel.module.css';

export const nf = (v: number) => Math.round(v).toLocaleString('en-IN');
export const cr = (v: number) => `₹${v.toFixed(2)} Cr`;
export const pc = (v: number) => `${v.toFixed(1)}%`;

/** Role scale: `k` for counts/amounts. */
export function useScale() {
  const role = useAdminRole();
  const k = ROLE_K[role.id];
  return { role, k, S: (v: number) => Math.round(v * k) };
}

export function useTab<T extends string>(ids: T[], def: T): [T, (id: T) => void] {
  const [p, setP] = useSearchParams();
  const raw = p.get('tab') as T | null;
  const tab = raw && ids.includes(raw) ? raw : def;
  const set = useCallback(
    (id: T) => {
      const n = new URLSearchParams(p);
      if (id === def) n.delete('tab');
      else n.set('tab', id);
      setP(n, { replace: true });
    },
    [p, setP, def],
  );
  return [tab, set];
}

export function ScopeChips({ extra }: { extra?: ReactNode }) {
  const role = useAdminRole();
  return (
    <div className={s.chips}>
      <Badge tone="info">
        {role.scopeShort} · {PERIOD}
      </Badge>
      {extra}
    </div>
  );
}

export function IntelTabs<T extends string>({ items, value, onChange, label, todo }: { items: TabItem<T>[]; value: T; onChange: (id: T) => void; label: string; todo?: number }) {
  const withCount = todo === undefined ? items : items.map((x, i) => (i === 0 ? { ...x, count: todo } : x));
  return <Tabs items={withCount} value={value} onChange={onChange} label={label} />;
}

/* ── action queue ── */
export { useActionQueue, type ActionItem } from './actions';

export type Finding<T extends string> = { title: string; observed: string; why: string; rec: string; tab: T; action: ActionItem | null };
export type Change = { metric: string; prev: number; now: number; kind: 'pct' | 'num' | 'cr'; goodWhen: 'up' | 'down' };

export function Delta({ prev, now, kind, goodWhen }: Omit<Change, 'metric'>) {
  const d = now - prev;
  const up = d > 0;
  const good = up === (goodWhen === 'up');
  const txt = kind === 'pct' ? `${Math.abs(d).toFixed(1)} pts` : kind === 'cr' ? `₹${Math.abs(d).toFixed(2)} Cr` : `${Math.abs(Math.round(d)).toLocaleString('en-IN')} (${Math.abs((d / prev) * 100).toFixed(0)}%)`;
  return (
    <span className={`${s.delta} ${good ? s.up_good : s.up_bad}`}>
      {up ? '▲' : '▼'} {txt}
    </span>
  );
}
const fmt = (v: number, kind: Change['kind']) => (kind === 'pct' ? pc(v) : kind === 'cr' ? cr(v) : nf(v));

export function Table({ head, children, numFrom = 99, label }: { head: string[]; children: ReactNode; numFrom?: number; label: string }) {
  return (
    <div className={`${t.wrap} ${s.wrapIn}`}>
      <table className={t.table} aria-label={label}>
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={h} className={i >= numFrom ? s.num_r : undefined}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
export const TCard = ({ title, info, children }: { title: ReactNode; info?: ReactNode; children: ReactNode }) => (
  <Card className={s.tableCard}>
    <CardHeader
      title={
        info ? (
          <span className={s.row}>
            {title}
            <InfoTip label="About this table">{info}</InfoTip>
          </span>
        ) : (
          title
        )
      }
    />
    {children}
  </Card>
);
export const N = ({ children }: { children: ReactNode }) => <td className={s.num_r}>{children}</td>;

/* ── charts ── */
export type BarTone = 'brand' | 'neutral' | 'danger' | 'warning' | 'light';
const toneCls: Record<BarTone, string> = { brand: '', neutral: s.tone_neutral, danger: s.tone_danger, warning: s.tone_warning, light: s.tone_light };
const TONE_COLOR: Record<BarTone, string> = { brand: 'var(--brand-500)', neutral: 'var(--neutral-400)', danger: 'var(--status-danger)', warning: 'var(--status-warning)', light: 'var(--brand-200)' };
export function HBar({ rows, max, unit = '', mark }: { rows: { label: string; value: number; text?: string; tone?: BarTone }[]; max: number; unit?: string; mark?: number }) {
  const { bind, tipEl } = useChartTip();
  return (
    <div className={s.bars} role="list">
      {tipEl}
      {rows.map((r) => (
        <div
          key={r.label}
          className={s.barRow}
          {...bind(r.label, {
            title: r.label,
            rows: [{ label: 'Value', value: r.text ?? r.value + unit, color: TONE_COLOR[r.tone ?? 'brand'] }, ...(mark !== undefined ? [{ label: 'Benchmark', value: String(mark) + unit }] : [])],
          })}
          role="listitem"
        >
          <span className="body-sm text-secondary">{r.label}</span>
          <span className={s.barTrack}>
            <span className={`${s.barFill} ${toneCls[r.tone ?? 'brand']}`} style={{ display: 'block', width: `${Math.min(100, (r.value / max) * 100)}%` }} />
            {mark !== undefined && <span className={s.barMark} style={{ left: `${(mark / max) * 100}%` }} />}
          </span>
          <span className="body-sm tabular text-primary" style={{ textAlign: 'right' }}>
            {r.text ?? r.value + unit}
          </span>
        </div>
      ))}
    </div>
  );
}
export function VBars({ cols, label }: { cols: { label: string; value: number; text: string; proj?: boolean }[]; label: string }) {
  const max = Math.max(...cols.map((c) => c.value));
  const { bind, tipEl } = useChartTip();
  return (
    <div className={s.vbars} role="group" aria-label={label}>
      {tipEl}
      {cols.map((c) => (
        <div key={c.label} className={s.vcol} {...bind(c.label, { title: c.label, rows: [{ label, value: c.text, color: 'var(--brand-500)' }, ...(c.proj ? [{ label: 'Type', value: 'Projected' }] : [])] })}>
          <span className="body-xs tabular text-secondary">{c.text}</span>
          <span className={`${s.vbar} ${c.proj ? s.vbarProj : ''}`} style={{ height: `${Math.max(4, (c.value / max) * 100)}px` }} />
          <span className="body-xs text-tertiary">{c.label}</span>
        </div>
      ))}
    </div>
  );
}
export function StackBar({ segs, total, label }: { segs: { label: string; value: number; text: string; tone: BarTone }[]; total: number; label: string }) {
  const { bind, tipEl } = useChartTip();
  return (
    <div className={s.pad}>
      {tipEl}
      <div className={s.stackBar} role="group" aria-label={label}>
        {segs.map((g) => (
          <span
            key={g.label}
            className={`${s.seg} ${g.tone === 'brand' ? '' : toneCls[g.tone]}`}
            style={{ width: `${(g.value / total) * 100}%`, background: g.tone === 'brand' ? 'var(--brand-500)' : undefined }}
            {...bind(g.label, { title: label, rows: segs.map((x) => ({ label: x.label, value: `${x.text} · ${share(x.value, total)}`, color: TONE_COLOR[x.tone] })) })}
          />
        ))}
      </div>
      <div className={s.legend}>
        {segs.map((g) => (
          <span key={g.label} className={s.legendItem}>
            <span className={`${s.sw} ${toneCls[g.tone]}`} style={g.tone === 'brand' ? { background: 'var(--brand-500)' } : undefined} />
            <span className="body-sm text-secondary">{g.label}</span>
            <span className="body-sm tabular text-primary">{g.text}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
export const Pct = ({ v, tone, label }: { v: number; tone?: 'neutral' | 'success' | 'warning' | 'danger'; label: string }) => (
  <span className={s.row} style={{ flexWrap: 'nowrap' }}>
    <Progress value={v} tone={tone} width={72} label={label} />
    <span className="tabular body-sm">{pc(v)}</span>
  </span>
);

/* ── command centre ── */
export function CommandCentre<T extends string>({
  kpis,
  kpiLabel,
  top,
  findings,
  changes,
  queue,
  onInvestigate,
  scaleCount,
  changesNote,
  queueSubject,
}: {
  kpis?: Kpi[];
  kpiLabel: string;
  top?: ReactNode;
  findings: Finding<T>[];
  changes: Change[];
  queue: ActionQueue;
  onInvestigate: (tab: T) => void;
  scaleCount: (v: number) => number;
  changesNote: string;
  queueSubject: string;
}) {
  return (
    <>
      {kpis && <KpiCards items={kpis} label={kpiLabel} className={s.kpis} />}
      {top}
      <Card aria-labelledby="kai-brief">
        <CardHeader
          id="kai-brief"
          title={
            <span className={s.kaiTitle}>
              <Icon name="sparkles" size={14} /> KAI executive brief
              <InfoTip label="Where this comes from">Built from attendance, assessment and fee records as of today. Figures are sample data; every finding links to the tab with the underlying rows.</InfoTip>
            </span>
          }
        />
        <ol className={s.findings}>
          {findings.map((f, i) => {
            const queued = f.action ? queue.items.some((q) => q.key === f.action!.key) : false;
            return (
              <li key={f.title} className={s.finding}>
                <span className={s.num}>{i + 1}</span>
                <div className={s.fBody}>
                  <p className="label-md text-primary">{f.title}</p>
                  <p className={`body-sm ${s.fRow}`}>
                    <span className="text-tertiary">Observed</span>
                    <span>{f.observed}</span>
                  </p>
                  <p className={`body-sm ${s.fRow}`}>
                    <span className="text-tertiary">Why it matters</span>
                    <span>{f.why}</span>
                  </p>
                  <p className={`body-sm ${s.fRow}`}>
                    <span className="text-tertiary">Recommendation</span>
                    <span>{f.rec}</span>
                  </p>
                </div>
                <div className={s.fActions}>
                  <Button size="sm" onClick={() => onInvestigate(f.tab)}>
                    Investigate
                  </Button>
                  {f.action && (
                    <Button size="sm" disabled={queued} onClick={() => queue.queue(f.action)}>
                      {queued ? 'Queued' : 'Queue action'}
                    </Button>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </Card>
      <TCard title="What changed" info={changesNote}>
        <Table head={['Metric', 'Previous 4 weeks', 'Last 4 weeks', 'Change']} numFrom={1} label="What changed in the last four weeks">
          {changes.map((c) => {
            const p = c.kind === 'num' ? scaleCount(c.prev) : c.prev;
            const n = c.kind === 'num' ? scaleCount(c.now) : c.now;
            return (
              <tr key={c.metric}>
                <td>{c.metric}</td>
                <N>{fmt(p, c.kind)}</N>
                <N>{fmt(n, c.kind)}</N>
                <N>
                  <Delta prev={p} now={n} kind={c.kind} goodWhen={c.goodWhen} />
                </N>
              </tr>
            );
          })}
        </Table>
      </TCard>
      <ActionQueueCard queue={queue} subject={queueSubject} />
    </>
  );
}
