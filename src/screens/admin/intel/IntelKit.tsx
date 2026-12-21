import { allowedTabs } from '@/screens/admin/roleAccess';
import { useCallback, type ReactNode } from 'react';
import { share, useChartTip } from '@/components/ChartTip';
import { useLocation, useSearchParams } from 'react-router-dom';
import { ActionQueueCard, type ActionItem, type ActionQueue } from './actions';
import type { ActionDrawer } from '@/screens/admin/kit/ActionDrawer';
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

/**
 * Role scale: `k` for counts/amounts. The Intelligence samples (intel.sample.ts) are the GROUP's figures: the same ones
 * every Today, KAI brief and agent reads. The first prototype showed institution roles an arbitrary 0.8 of them (not
 * Ken42 University's real share: it has 2,265 of the group's 3,905 students), so the Admissions page read 330
 * applications while the Admissions Head's Today read 412. Institution-wide roles now read the group figures as they
 * are, labelled "All institutions" (`scope`); only the department head keeps the School of Computing share.
 */
export function useScale() {
  const role = useAdminRole();
  const k = role.id === 'dept' ? ROLE_K.dept : ROLE_K.super;
  const scope = role.id === 'dept' ? role.scopeShort : 'All institutions';
  return { role, k, scope, S: (v: number) => Math.round(v * k) };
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

/** `scaled`: the page shows the Intelligence samples through useScale, so it is labelled with their scope (group) */
export function ScopeChips({ extra, scaled }: { extra?: ReactNode; scaled?: boolean }) {
  const { role, scope: scaledScope } = useScale();
  const scope = scaled ? scaledScope : role.scopeShort;
  return (
    <div className={s.chips}>
      <Badge tone="info">
        {scope} · {PERIOD}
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

/* ── CTAs that always do something: open the action drawer, or go to a page / KAI chat ── */
export type Cta = { label: string; action?: ActionItem | null; to?: string; kai?: boolean; onClick?: () => void };
export function CtaButton({ c, drawer, primary }: { c: Cta; drawer?: ActionDrawer; primary?: boolean }) {
  const sent = c.action && drawer?.done[c.action.key];
  if (sent)
    return (
      <Button size="sm" icon="check" disabled>
        Sent
      </Button>
    );
  const variant = c.kai ? 'ai' : primary ? 'primary' : 'secondary';
  if (c.to)
    return (
      <Button size="sm" variant={variant} icon={c.kai ? undefined : null} to={c.to}>
        {c.label}
      </Button>
    );
  return (
    <Button size="sm" variant={variant} icon={c.kai ? undefined : null} onClick={c.onClick ?? (() => drawer?.open(c.action ?? null))}>
      {c.label}
    </Button>
  );
}

/* ── KAI brief: the blue card. A few findings, each with one line and the button that acts on it ── */
export type BriefItem = { title: string; line: string; tone?: 'danger' | 'warning' | 'info'; cta: Cta; more?: Cta };
export function KaiBrief({ items, drawer, title = 'KAI brief', note }: { items: BriefItem[]; drawer?: ActionDrawer; title?: string; note?: ReactNode }) {
  return (
    <section className={s.kb} aria-label={title}>
      <div className={s.kbHead}>
        <span className={s.kbIcon}>
          <Icon name="sparkles" size={16} />
        </span>
        <p className="label-lg">{title}</p>
        {note && <span className={`body-sm ${s.kbNote}`}>{note}</span>}
      </div>
      <ol className={s.kbList}>
        {items.map((f, i) => (
          <li key={f.title} className={s.kbItem}>
            <span className={`${s.kbNum} ${f.tone ? s[`kb_${f.tone}`] : ''}`}>{i + 1}</span>
            <div className={s.fBody}>
              <p className="label-md text-primary">{f.title}</p>
              <p className="body-sm text-secondary">{f.line}</p>
            </div>
            <div className={s.kbCtas}>
              {f.more && <CtaButton c={f.more} drawer={drawer} />}
              <CtaButton c={f.cta} drawer={drawer} primary />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* ── Section tabs: Academic and Examination each hold their overview and their working pages ── */
type SecTab = { id: string; label: string; to: string };
const SECTIONS: Record<'academic' | 'exams', { title: string; tabs: SecTab[] }> = {
  academic: {
    title: 'Academic intelligence',
    tabs: [
      { id: 'overview', label: 'Overview', to: '/admin/intel/academic' },
      { id: 'risk', label: 'Students at risk', to: '/admin/intel/academic?tab=risk' },
      { id: 'attendance', label: 'Attendance', to: '/admin/academics/attendance' },
      { id: 'timetable', label: 'Timetable', to: '/admin/academics/timetable' },
      { id: 'calendar', label: 'Term calendar', to: '/admin/term' },
    ],
  },
  exams: {
    title: 'Examination intelligence',
    tabs: [
      { id: 'overview', label: 'Overview', to: '/admin/intel/exams' },
      { id: 'timetable', label: 'Exam timetable', to: '/admin/exams/cycles' },
      { id: 'internal', label: 'Internal marks', to: '/admin/exams/internal' },
      { id: 'eligibility', label: 'Eligibility', to: '/admin/exams/eligibility' },
      { id: 'results', label: 'Results', to: '/admin/exams/results' },
    ],
  },
};
export function SectionTabs({ section }: { section: 'academic' | 'exams' }) {
  const { pathname, search } = useLocation();
  const here = pathname + search;
  const sec0 = SECTIONS[section];
  const role = useAdminRole();
  const sec = { ...sec0, tabs: allowedTabs(role.key, section, sec0.tabs) };
  // exact (with ?tab) first, then the longest path prefix
  const active = sec.tabs.find((t) => t.to === here) ?? [...sec.tabs].filter((t) => !t.to.includes('?') && pathname.startsWith(t.to)).sort((a, b) => b.to.length - a.to.length)[0] ?? sec.tabs[0];
  return (
    <div className={s.secTabs}>
      <p className="caption-overline text-tertiary">{sec.title}</p>
      <Tabs items={sec.tabs.map((t) => ({ id: t.id, label: t.label, to: t.to }))} value={active.id} onChange={() => undefined} label={sec.title} />
    </div>
  );
}

/* ── action plan (Fees tabs): steps with owner and due, each button does the step ── */
export type PlanStep = {
  title: string;
  detail: string;
  owner?: string;
  due?: string;
  impact?: string;
  cta: string;
  action?: ActionItem | null;
  to?: string;
  kai?: boolean;
  onClick?: () => void;
};
export function ActionPlan({ steps, drawer, basis, title = 'KAI action plan' }: { steps: PlanStep[]; drawer?: ActionDrawer; basis?: ReactNode; title?: string }) {
  return (
    <section className={s.kb} aria-label={title}>
      <div className={s.kbHead}>
        <span className={s.kbIcon}>
          <Icon name="sparkles" size={16} />
        </span>
        <p className="label-lg">{title}</p>
        {basis && <span className={`body-sm ${s.kbNote}`}>{basis}</span>}
      </div>
      <ol className={s.kbList}>
        {steps.map((st, i) => (
          <li key={st.title} className={s.kbItem}>
            <span className={s.kbNum}>{i + 1}</span>
            <div className={s.fBody}>
              <p className="label-md text-primary">{st.title}</p>
              <p className="body-sm text-secondary">{st.detail}</p>
              {(st.owner || st.due || st.impact) && (
                <p className={`body-xs text-tertiary ${s.planMeta}`}>
                  {st.owner && <span>Owner: {st.owner}</span>}
                  {st.due && <span>Due {st.due}</span>}
                  {st.impact && <span className={s.planImpact}>{st.impact}</span>}
                </p>
              )}
            </div>
            <div className={s.kbCtas}>
              <CtaButton c={{ label: st.cta, action: st.action, to: st.to, kai: st.kai, onClick: st.onClick }} drawer={drawer} primary />
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
