import { Fragment, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { BackLink, Chip, Input, SegmentedControl, SelectField, Tabs } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { Badge, Progress, type BadgeTone } from '@/components/primitives';
import { DEPTS, HEADS, INSTITUTIONS, transactions, type Line } from '@/data/admin/budget.sample';
import { DataSource } from '@/components/dataTrust';
import { AnalysisCard, type RecAction } from '@/screens/admin/intel/risk/AnalysisCard';
import { DRIVER } from './ForecastTab';
import { useAdminRole } from '@/screens/admin/adminRole';
import { downloadBlob } from '@/screens/admin/rankings/download';
import {
  amt,
  buildTree,
  Field,
  FilterBar,
  headRows,
  inPill,
  instOfLine,
  instRows,
  levelsFor,
  PairBars,
  pct,
  PILLS,
  rupees,
  scopedAlerts,
  scopeLabel,
  scopeLines,
  sum,
  utilOf,
  varianceTone,
  type Level,
  type Node,
  type Pill,
} from './budgetKit';
import { SPEND_ALERTS } from '@/data/admin/budget.sample';
import { SpendAlerts } from './SpendAlerts';
import t from '@/components/table.module.css';
import s from './budget.module.css';

/** 2026-27 spend: 8 of 12 months gone. Used above 100% is over budget, 85% or more is near the limit. */
type Health = 'Safe' | 'Near limit' | 'Over budget';
const health = (used: number): Health => (used > 100 ? 'Over budget' : used >= 85 ? 'Near limit' : 'Safe');
const HTONE: Record<Health, BadgeTone> = { Safe: 'success', 'Near limit': 'warning', 'Over budget': 'danger' };
const usedOf = (ls: Line[]) => (sum(ls, (l) => l.actual26) / sum(ls, (l) => l.approved26)) * 100;
const deptOf = (id: string) => DEPTS.find((d) => d.id === id)!;
const MONTHS26 = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const inRange = (date: string, from: string, to: string) => {
  const m = MONTHS26.indexOf(date.split(' ')[1]);
  return m >= MONTHS26.indexOf(from) && m <= MONTHS26.indexOf(to);
};

function spendKpis(ls: Line[], extra?: Kpi): Kpi[] {
  const u = utilOf(ls);
  const heads = headRows(ls);
  const overrun = heads.filter((h) => h.flag === 'overrun').sort((a, b) => b.variance - a.variance);
  const low = heads.filter((h) => h.flag === 'low');
  const over = ls.filter((l) => l.actual26 > l.approved26).length;
  return [
    { label: 'Approved budget', icon: 'wallet', value: amt(u.approved), meta: '2026-27 · 8 of 12 months gone' },
    { label: 'Spent to date', icon: 'check', value: amt(u.spent), meta: `${u.used.toFixed(1)}% utilized · about 67% expected by now`, ring: u.used },
    { label: 'Committed / POs', icon: 'file', value: amt(u.committed), meta: `${amt(u.available)} unencumbered of ${amt(u.approved - u.spent)} remaining`, metaTone: u.available < 0 ? 'danger' : undefined },
    {
      label: 'Variance flags',
      icon: 'alert',
      value: `${overrun.length} over · ${low.length} low`,
      meta: overrun[0] ? `${overrun[0].head} ${pct(overrun[0].variance)} by March` : 'No head heading over',
      metaTone: overrun.length ? 'danger' : 'success',
      tone: overrun.length ? 'warning' : undefined,
    },
    extra ?? {
      label: 'Department lines over budget',
      icon: 'alert',
      value: String(over),
      meta: over ? `in ${new Set(ls.filter((l) => l.actual26 > l.approved26).map((l) => l.deptId)).size} departments` : 'none past budget',
      metaTone: over ? 'danger' : 'success',
      tone: over ? 'warning' : undefined,
    },
  ];
}

const INST_ALIAS: Record<string, string> = { sod: 'ksd', onl: 'kol' };
/** Institution filter (the Chairman sees all three; every other role has one institution) and Rubina's head pills, both in the URL */
function useUtilFilters(all: Line[]) {
  const [params, setParams] = useSearchParams();
  const insts = INSTITUTIONS.filter((i) => all.some((l) => instOfLine(l) === i.id));
  /* Links from search, Today and the cockpit use the group ids (sod, onl); Budgeting keeps its ERP ids (ksd, kol) */
  const asked = INST_ALIAS[params.get('inst') ?? ''] ?? params.get('inst');
  const inst = insts.some((i) => i.id === asked) ? asked! : 'all';
  const pill = (PILLS.some((p) => p.id === params.get('type')) ? params.get('type') : 'all') as Pill;
  const set = (k: 'inst' | 'type', v: string) => {
    const n = new URLSearchParams(params);
    if (v === 'all') n.delete(k);
    else n.set(k, v);
    setParams(n, { replace: true });
  };
  const view = all.filter((l) => (inst === 'all' || instOfLine(l) === inst) && inPill(l, pill));
  return { insts, inst, pill, setInst: (v: string) => set('inst', v), setPill: (v: Pill) => set('type', v), view, instName: insts.find((i) => i.id === inst)?.name };
}
function InstSelect({ insts, inst, onChange, all }: { insts: { id: string; name: string }[]; inst: string; onChange: (v: string) => void; all: string }) {
  if (insts.length < 2) return null;
  return <SelectField label="Institution" value={inst} onChange={onChange} active={inst !== 'all'} options={[{ value: 'all', label: all }, ...insts.map((i) => ({ value: i.id, label: i.name }))]} />;
}

/* ── Budget vs actuals (Figma "Budget vs Actuals") ── */
export function BvaTab() {
  const role = useAdminRole();
  const levels = levelsFor(role.key);
  const [params] = useSearchParams();
  const asked = params.get('level') as Level | null;
  const [level, setLevel] = useState<Level>(asked && levels.some((x) => x.id === asked) ? asked : role.key === 'dept' ? 'dept' : role.key === 'super' ? 'inst' : 'school');
  const [only, setOnly] = useState<'all' | Health>('all');
  const [school, setSchool] = useState('all');
  const [head, setHead] = useState('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Set<string>>(new Set());
  const scoped = scopeLines(role.key);
  const f = useUtilFilters(scoped);
  const all = f.view;
  const schools = [...new Set(all.map((l) => deptOf(l.deptId).school))];
  const needle = q.trim().toLowerCase();
  const lines = all.filter((l) => {
    const d = deptOf(l.deptId);
    return (school === 'all' || d.school === school) && (head === 'all' || l.head === head) && (!needle || [l.name, d.name, d.school].some((x) => x.toLowerCase().includes(needle)));
  });
  const tree = buildTree(lines, level).filter((n) => only === 'all' || n.lines.some((l) => health((l.actual26 / l.approved26) * 100) === only));
  const toggle = (id: string) => setOpen((o) => (o.has(id) ? (o.delete(id), new Set(o)) : new Set(o).add(id)));

  const row = (n: Node, depth: number): React.ReactNode => {
    const a = sum(n.lines, (l) => l.approved26);
    const sp = sum(n.lines, (l) => l.actual26);
    const used = (sp / a) * 100;
    const h = health(used);
    const isOpen = open.has(n.id);
    const u = utilOf(n.lines);
    const op = n.lines.filter((l) => l.kind === 'Operating');
    const cap = n.lines.filter((l) => l.kind === 'Capital');
    const note = n.kind === 'inst' ? instRows(n.lines).find((r) => r.id === n.id)?.note : undefined;
    return (
      <Fragment key={n.id}>
        <tr className={n.kind === 'line' ? s.lineRow : undefined}>
          <td>
            <span className={s.entity} style={{ paddingLeft: depth * 20 }}>
              {n.children.length ? (
                <button type="button" className={s.chev} aria-expanded={isOpen} aria-label={`${isOpen ? 'Hide' : 'Show'} ${n.label}`} onClick={() => toggle(n.id)}>
                  <Icon name={isOpen ? 'chevron-down' : 'chevron-right'} size={16} />
                </button>
              ) : (
                <span className={s.chevGap} />
              )}
              <span className={s.entityText}>
                <span className={n.kind === 'line' ? 'body-sm' : 'label-md'}>{n.label}</span>
                {n.sub && <span className="body-xs text-tertiary">{n.sub}</span>}
                {note && <span className="body-xs text-tertiary">{note}</span>}
              </span>
            </span>
          </td>
          <td className={s.num}>{amt(a)}</td>
          <td className={s.num}>{amt(sp)}</td>
          <td className={s.num}>{amt(u.committed)}</td>
          <td className={s.num}>
            <span className={a - sp < 0 ? 'text-danger' : undefined}>{amt(a - sp)}</span>
          </td>
          <td className={s.num}>
            <span className={u.available < 0 ? 'text-danger' : undefined}>{amt(u.available)}</span>
          </td>
          <td className={s.num}>{op.length ? `${usedOf(op).toFixed(1)}%` : '—'}</td>
          <td className={s.num}>{cap.length ? `${usedOf(cap).toFixed(1)}%` : '—'}</td>
          <td>
            <span className={s.usedCell}>
              <Progress value={Math.min(100, used)} tone={h === 'Over budget' ? 'danger' : h === 'Near limit' ? 'warning' : 'success'} width={80} label={`${used.toFixed(1)}% used`} />
              <span className="body-sm tabular">{used.toFixed(1)}%</span>
            </span>
          </td>
          <td>
            <Badge tone={HTONE[h]}>{h}</Badge>
          </td>
        </tr>
        {isOpen && n.children.map((c) => row(c, depth + 1))}
      </Fragment>
    );
  };

  return (
    <>
      <FilterBar>
        {f.insts.length > 1 && (
          <Field label="Institution">
            <InstSelect insts={f.insts} inst={f.inst} onChange={f.setInst} all={`All ${f.insts.length} institutions`} />
          </Field>
        )}
        <Field label="Type">
          <SelectField<Pill> label="Type" value={f.pill} onChange={f.setPill} active={f.pill !== 'all'} options={PILLS.map((p) => ({ value: p.id, label: p.label }))} />
        </Field>
        <Field label="Hierarchy level">
          <SegmentedControl items={levels} value={level} onChange={(v) => (setLevel(v), setOpen(new Set()))} label="Hierarchy level" />
        </Field>
        {schools.length > 1 && (
          <Field label="Entity">
            <SelectField label="Entity" value={school} onChange={setSchool} active={school !== 'all'} options={[{ value: 'all', label: 'All' }, ...schools.map((x) => ({ value: x, label: x }))]} />
          </Field>
        )}
        <Field label="Status">
          <SelectField<'all' | Health>
            label="Status"
            value={only}
            onChange={setOnly}
            active={only !== 'all'}
            options={[{ value: 'all', label: 'All' }, ...(['Safe', 'Near limit', 'Over budget'] as Health[]).map((x) => ({ value: x, label: x }))]}
          />
        </Field>
        <Field label="Category">
          <SelectField label="Category" value={head} onChange={setHead} active={head !== 'all'} options={[{ value: 'all', label: 'All categories' }, ...HEADS.map((h) => ({ value: h.head, label: h.head }))]} />
        </Field>
        <Field label="Search" grow>
          <Input icon="search" aria-label="Search departments and line items" placeholder="Search departments or line items…" value={q} onChange={(e) => setQ(e.target.value)} />
        </Field>
      </FilterBar>
      <KpiCards items={spendKpis(lines)} label="Budget vs actuals key figures" className={s.kpis5} />
      <Card>
        <div>
          <h2 className="heading-sm">Budget vs Actual Spend by Entity</h2>
          <p className="body-sm text-secondary">Comparing approved budget against actual expenditure, 2026-27</p>
        </div>
        <PairBars
          rows={tree.slice(0, 10).map((n) => ({ id: n.id, label: n.label, a: sum(n.lines, (l) => l.approved26), b: sum(n.lines, (l) => l.actual26), c: utilOf(n.lines).committed, over: usedOf(n.lines) > 100 }))}
          a="Approved budget"
          b="Actual spend"
          c="Committed"
          picked={level === 'inst' ? f.inst : undefined}
          onPick={(id) => {
            const n = tree.find((x) => x.id === id);
            if (!n) return;
            if (level === 'inst') f.setInst(f.inst === id ? 'all' : id);
            else if (level === 'school') setSchool(school === n.label ? 'all' : n.label);
            else setQ(q === n.label ? '' : n.label);
          }}
        />
      </Card>
      <Card className={s.tableCard}>
        <div className={s.tableHead}>
          <h2 className="heading-sm">Budget vs Actuals Details · 2026-27</h2>
          <span className="body-sm text-secondary">Near limit is 85% used or more, with 4 months still to go.</span>
        </div>
        <div className={t.wrap}>
          <table className={t.table} aria-label="Budget vs actuals">
            <thead>
              <tr>
                <th style={{ minWidth: 260 }}>Entity</th>
                <th className={s.num}>Approved budget</th>
                <th className={s.num}>Actual spend</th>
                <th className={s.num}>Committed</th>
                <th className={s.num}>Remaining</th>
                <th className={s.num}>Available</th>
                <th className={s.num}>OpEx %</th>
                <th className={s.num}>CapEx %</th>
                <th>Utilization %</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>{tree.map((n) => row(n, 0))}</tbody>
          </table>
        </div>
      </Card>
    </>
  );
}

/* ── Actuals (Figma "Actuals"): line items across the scope; a line opens its ERP transactions ── */
export function ActualsTab() {
  const role = useAdminRole();
  const [params, setParams] = useSearchParams();
  const lineName = params.get('line');
  const [head, setHead] = useState('all');
  const [kind, setKind] = useState('all');
  const [only, setOnly] = useState<'all' | Health>(params.get('status') === 'over' ? 'Over budget' : 'all');
  const [q, setQ] = useState('');
  const lines = scopeLines(role.key);
  const txns = useMemo(() => {
    const keys = new Set(lines.map((l) => l.key));
    return transactions().filter((x) => keys.has(x.lineKey));
  }, [lines]);

  const f = useUtilFilters(lines);
  /* Approved vs spent comparison (Garima, 21 Dec): by institution when the role sees more than one, else by school.
     Clicking a bar or row filters the whole page (institution via ?inst=, school via ?school=). */
  const multiInst = f.insts.length > 1;
  const pillLines = lines.filter((l) => inPill(l, f.pill));
  const schoolNodes = buildTree(f.view, 'school');
  // ?school= from search links may be the plain school id ('computing') or the tree id ('r/computing'); it applies
  // whenever one institution is in view (a role with one institution, or ?inst= for the Chairman and Finance)
  const schoolRaw = params.get('school');
  const schoolP = schoolRaw && !schoolRaw.startsWith('r/') ? `r/${schoolRaw}` : schoolRaw;
  const school = (!multiInst || f.inst !== 'all') && schoolNodes.some((n) => n.id === schoolP) ? schoolP! : 'all';
  const setSchool = (v: string) => {
    const n = new URLSearchParams(params);
    if (v === 'all') n.delete('school');
    else n.set('school', v);
    setParams(n, { replace: true });
  };
  const view = school === 'all' ? f.view : schoolNodes.find((n) => n.id === school)!.lines;
  const compare = multiInst
    ? instRows(pillLines).map((r) => ({ id: r.id, label: r.name, lines: r.lines, u: utilOf(r.lines), opex: r.opex, capex: r.capex, note: r.note }))
    : schoolNodes.map((n) => {
        const u = utilOf(n.lines);
        return { id: n.id, label: n.label, lines: n.lines, u, opex: utilOf(n.lines.filter((l) => l.kind === 'Operating')).used, capex: utilOf(n.lines.filter((l) => l.kind === 'Capital')).used, note: u.variance > 0 ? `Heading ${pct(u.variance)} over` : u.variance < -10 ? `Under-used (${pct(u.variance)})` : 'On plan' };
      });
  const picked = multiInst ? f.inst : school;
  const pick = (id: string) => (multiInst ? f.setInst(f.inst === id ? 'all' : id) : setSchool(school === id ? 'all' : id));
  const alerts = scopedAlerts(role.key);
  /* UI pass: heads, line items and spend alerts sit in tabs under the analysis (deep-linkable via ?sec=) */
  const secP = params.get('sec');
  const sec: 'heads' | 'compare' | 'lines' | 'alerts' = secP === 'lines' || secP === 'alerts' || secP === 'compare' ? secP : params.get('status') === 'over' ? 'lines' : 'heads';
  const setSec = (v: string) => {
    const n = new URLSearchParams(params);
    if (v === 'heads') n.delete('sec');
    else n.set('sec', v);
    setParams(n, { replace: true });
  };

  if (lineName && lines.some((l) => l.name === lineName)) return <LineDetail name={lineName} lines={lines.filter((l) => l.name === lineName)} txns={txns.filter((x) => lines.some((l) => l.key === x.lineKey && l.name === lineName))} />;

  const names = [...new Set(view.map((l) => l.name))];
  const rows = names
    .map((name) => {
      const ls = view.filter((l) => l.name === name);
      return { name, ls, head: ls[0].head, kind: ls[0].kind, used: usedOf(ls) };
    })
    .filter((r) => (head === 'all' || r.head === head) && (kind === 'all' || r.kind === kind) && (only === 'all' || health(r.used) === only) && (!q.trim() || r.name.toLowerCase().includes(q.trim().toLowerCase())))
    .sort((a, b) => sum(b.ls, (l) => l.approved26) - sum(a.ls, (l) => l.approved26));
  const open = (name: string) => {
    const n = new URLSearchParams(params);
    n.set('line', name);
    setParams(n);
  };

  /* Budget & utilization (Rubina, R-4.4): analysis and actions, counts, heads with owners */
  const u = utilOf(view);
  const heads = headRows(view);
  const top = [...heads].filter((h) => h.flag === 'overrun').sort((a, b) => b.variance - a.variance)[0];
  const low = [...heads].filter((h) => h.flag === 'low').sort((a, b) => a.variance - b.variance)[0];
  const places = f.inst === 'all' && f.insts.length > 1 ? instRows(view).map((r) => ({ name: r.name, used: r.used })) : buildTree(view, 'school').map((n) => ({ name: n.label, used: usedOf(n.lines) }));
  const lag = places
    .filter((x) => x.used < u.used - 3)
    .sort((a, b) => a.used - b.used)
    .slice(0, 2);
  const focusHead = (h: string) => (setHead(h), setSec('lines'), setTimeout(() => document.getElementById('detail-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50));
  const bullets = view.length
    ? [
        <>
          <b>{amt(u.spent)}</b> spent of <b>{amt(u.approved)}</b> approved (<b>{u.used.toFixed(0)}%</b> utilized) with <b>{amt(u.committed)}</b> committed and <b>{amt(u.available)}</b> unencumbered.
        </>,
        ...(top
          ? [
              <>
                <b>{top.head}</b> is heading over budget at <b>{((top.forecast / top.approved) * 100).toFixed(1)}%</b> (<b>{pct(top.variance)}</b> variance). {DRIVER[top.head]}.
              </>,
            ]
          : []),
        ...(lag.length
          ? [
              <>
                {lag.map((x, i) => (
                  <span key={x.name}>
                    {i ? ' and ' : ''}
                    <b>{x.name}</b> ({x.used.toFixed(1)}%)
                  </span>
                ))}{' '}
                lag the average ({u.used.toFixed(1)}%).
              </>,
            ]
          : []),
      ]
    : [];
  const openAlerts = alerts.length;
  const actions: RecAction[] = [
    ...(top
      ? [
          {
            text: (
              <>
                Review <b>{top.head}</b> ({pct(top.variance)} by March) before releasing Q4 orders
              </>
            ),
            owner: top.owner,
            impact: `Contains ${amt(top.forecast - top.approved)} overrun`,
            label: 'See its lines',
            onClick: () => focusHead(top.head),
          },
        ]
      : []),
    ...(low
      ? [
          {
            text: (
              <>
                Fast-track or reallocate under-used <b>{low.head}</b> before 31 March
              </>
            ),
            owner: low.owner,
            impact: `${amt(low.approved - low.forecast)} may lapse`,
            label: 'Open KAI Forecast',
            to: '/admin/budget?tab=forecast',
          },
        ]
      : []),
    ...(openAlerts
      ? [
          {
            text: (
              <>
                Check {openAlerts} KAI spend {openAlerts === 1 ? 'alert' : 'alerts'} before paying
              </>
            ),
            owner: role.key === 'dept' ? 'You' : 'Finance Head',
            impact: 'Stops duplicate and split payments',
            label: 'See alerts',
            onClick: () => (setSec('alerts'), setTimeout(() => document.getElementById('detail-tabs')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)),
          },
        ]
      : []),
  ];

  return (
    <>
      <div className={s.utilHead}>
        <div>
          <p className="caption-overline text-brand">FY 2026-27 · {f.instName ?? scopeLabel(role.key)}{school !== 'all' ? ` · ${schoolNodes.find((n) => n.id === school)?.label}` : ''}</p>
          <h2 className="heading-md">Budget & utilization</h2>
          <DataSource source="Tally, Oracle and Business Central (ERP)" updated="today, 06:00" />
        </div>
        <InstSelect insts={f.insts} inst={f.inst} onChange={f.setInst} all={`All ${f.insts.length} institutions`} />
      </div>
      <KpiCards items={spendKpis(view)} label="Actuals key figures" className={s.kpis5} />
      <div className={s.pills} role="group" aria-label="Budget heads">
        {PILLS.map((p) => (
          <Chip key={p.id} selected={f.pill === p.id} solid onClick={() => f.setPill(p.id)}>
            {p.label}
          </Chip>
        ))}
      </div>
      <AnalysisCard bullets={bullets} actions={actions} />
      <div id="detail-tabs" className={s.detailTabs}>
        <Tabs
          label="Budget and utilization detail"
          value={sec}
          onChange={setSec}
          items={[
            { id: 'heads', label: 'Budget heads', count: heads.length },
            { id: 'compare', label: multiInst ? 'By institution' : 'By school', count: compare.length },
            { id: 'lines', label: 'Line items', count: names.length },
            { id: 'alerts', label: 'Spend alerts', count: alerts.length },
          ]}
        />
        {sec === 'heads' && (
          <Card className={s.tableCard}>
            <div className={s.tableHead}>
              <div>
                <h2 className="heading-sm">Budget heads</h2>
                <p className="body-sm text-secondary">Variance is where the head lands by 31 March against its budget. Open a head for its line items.</p>
              </div>
            </div>
            <div className={t.wrap}>
              <table className={`${t.table} ${s.clickRows}`} aria-label="Budget heads">
                <thead>
                  <tr>
                    <th>Budget head</th>
                    <th>Type</th>
                    <th className={s.num}>Approved</th>
                    <th className={s.num}>Spent</th>
                    <th className={s.num}>Committed</th>
                    <th>Utilization</th>
                    <th className={s.num}>Variance</th>
                    <th>Owner</th>
                  </tr>
                </thead>
                <tbody>
                  {heads.map((h) => (
                    <tr key={h.head} onClick={() => focusHead(h.head)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && focusHead(h.head)}>
                      <td>
                        <span className={`label-md ${s.linkText}`}>{h.head}</span>
                      </td>
                      <td>
                        <Badge tone={h.type === 'CapEx' ? 'info' : 'neutral'}>{h.type}</Badge>
                      </td>
                      <td className={s.num}>{amt(h.approved)}</td>
                      <td className={s.num}>{amt(h.spent)}</td>
                      <td className={s.num}>{amt(h.committed)}</td>
                      <td>
                        <span className={s.usedCell}>
                          <Progress value={Math.min(100, h.used)} tone={h.used > 100 ? 'danger' : h.used >= 85 ? 'warning' : 'success'} width={80} label={`${h.used.toFixed(1)}% used`} />
                          <span className="body-sm tabular">{h.used.toFixed(1)}%</span>
                        </span>
                      </td>
                      <td className={s.num}>
                        <Badge tone={varianceTone(h.variance)}>{pct(h.variance)}</Badge>
                      </td>
                      <td className="body-sm">{h.owner}</td>
                    </tr>
                  ))}
                  {heads.length === 0 && (
                    <tr>
                      <td colSpan={8} className="body-sm text-tertiary">
                        No budget heads for this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}
        {sec === 'compare' && (
          <Card className={s.tableCard}>
            <div className={s.tableHead}>
              <div>
                <h2 className="heading-sm">Approved vs spent by {multiInst ? 'institution' : 'school'} · 2026-27</h2>
                <p className="body-sm text-secondary">Click a bar or a row to filter the page to it; click again to clear.{picked !== 'all' ? ` Filtered to ${compare.find((c) => c.id === picked)?.label}.` : ''}</p>
              </div>
              {picked !== 'all' && (
                <Button size="sm" variant="secondary" onClick={() => pick(picked)}>
                  Clear filter
                </Button>
              )}
            </div>
            <div style={{ padding: '0 var(--space-16) var(--space-12)' }}>
              <PairBars rows={compare.map((c) => ({ id: c.id, label: c.label, a: c.u.approved, b: c.u.spent, c: c.u.committed, over: c.u.used > 100 }))} a="Approved budget" b="Spent to date" c="Committed" picked={picked === 'all' ? undefined : picked} onPick={pick} />
            </div>
            <div className={t.wrap}>
              <table className={`${t.table} ${s.clickRows}`} aria-label={`Approved vs spent by ${multiInst ? 'institution' : 'school'}`}>
                <thead>
                  <tr>
                    <th>{multiInst ? 'Institution' : 'School'}</th>
                    <th className={s.num}>Approved</th>
                    <th className={s.num}>Spent</th>
                    <th className={s.num}>Committed</th>
                    <th className={s.num}>Available</th>
                    <th>Utilization</th>
                    <th className={s.num}>OpEx %</th>
                    <th className={s.num}>CapEx %</th>
                    <th>Note</th>
                  </tr>
                </thead>
                <tbody>
                  {compare.map((c) => (
                    <tr key={c.id} aria-selected={picked === c.id} onClick={() => pick(c.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && pick(c.id)}>
                      <td>
                        <span className={`label-md ${s.linkText}`}>{c.label}</span>
                        {picked === c.id && <Badge tone="info">Filtered</Badge>}
                      </td>
                      <td className={s.num}>{amt(c.u.approved)}</td>
                      <td className={s.num}>{amt(c.u.spent)}</td>
                      <td className={s.num}>{amt(c.u.committed)}</td>
                      <td className={s.num}>
                        <span className={c.u.available < 0 ? 'text-danger' : undefined}>{amt(c.u.available)}</span>
                      </td>
                      <td>
                        <span className={s.usedCell}>
                          <Progress value={Math.min(100, c.u.used)} tone={c.u.used > 100 ? 'danger' : c.u.used >= 85 ? 'warning' : 'success'} width={80} label={`${c.u.used.toFixed(1)}% used`} />
                          <span className="body-sm tabular">{c.u.used.toFixed(1)}%</span>
                        </span>
                      </td>
                      <td className={s.num}>{c.opex.toFixed(1)}%</td>
                      <td className={s.num}>{c.capex.toFixed(1)}%</td>
                      <td className="body-sm">{c.note}</td>
                    </tr>
                  ))}
                  {compare.length === 0 && (
                    <tr>
                      <td colSpan={9} className="body-sm text-tertiary">
                        No budget lines for this filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </Card>
        )}
        {sec === 'lines' && (
          <Card className={s.tableCard}>
            <div className={s.tableHead} id="line-actuals">
              <div>
                <h2 className="heading-sm">Line Item Actuals Overview · 2026-27</h2>
                <p className="body-sm text-secondary">Actual spending against budget for all line items across {role.key === 'dept' ? 'your departments' : 'institutes and departments'}. Open a line for its transactions.</p>
              </div>
            </div>
            <div className={s.inlineFilters}>
              <SelectField label="Category" value={head} onChange={setHead} active={head !== 'all'} options={[{ value: 'all', label: 'All categories' }, ...HEADS.map((h) => ({ value: h.head, label: h.head }))]} />
              <SelectField
                label="Type"
                value={kind}
                onChange={setKind}
                active={kind !== 'all'}
                options={[
                  { value: 'all', label: 'All types' },
                  { value: 'Capital', label: 'CAPEX' },
                  { value: 'Operating', label: 'OPEX' },
                ]}
              />
              <SelectField<'all' | Health>
                label="Status"
                value={only}
                onChange={setOnly}
                active={only !== 'all'}
                options={[{ value: 'all', label: 'All status' }, ...(['Safe', 'Near limit', 'Over budget'] as Health[]).map((x) => ({ value: x, label: x }))]}
              />
              <Input icon="search" aria-label="Search line items" placeholder="Search line items…" value={q} onChange={(e) => setQ(e.target.value)} width={240} />
              <span className="body-sm text-secondary">
                Showing {rows.length} of {names.length} line items
              </span>
            </div>
            <div className={t.wrap}>
              <table className={`${t.table} ${s.clickRows}`} aria-label="Line item actuals">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Line item</th>
                    <th>Expense type</th>
                    <th className={s.num}>Approved budget</th>
                    <th className={s.num}>Actual spend</th>
                    <th className={s.num}>Remaining</th>
                    <th className={s.num}>Variance</th>
                    <th className={s.num}>Institutes</th>
                    <th className={s.num}>Departments</th>
                    <th className={s.num}>Transactions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r) => {
                    const a = sum(r.ls, (l) => l.approved26);
                    const sp = sum(r.ls, (l) => l.actual26);
                    const h = health(r.used);
                    return (
                      <tr key={r.name} onClick={() => open(r.name)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && open(r.name)}>
                        <td className="body-sm">{r.head}</td>
                        <td>
                          <span className={`label-md ${s.linkText}`}>{r.name}</span>
                        </td>
                        <td>
                          <Badge tone="neutral">{r.kind === 'Capital' ? 'CAPEX' : 'OPEX'}</Badge>
                        </td>
                        <td className={s.num}>{amt(a)}</td>
                        <td className={s.num}>{amt(sp)}</td>
                        <td className={s.num}>
                          <span className={a - sp < 0 ? 'text-danger' : undefined}>{amt(a - sp)}</span>
                        </td>
                        <td className={s.num}>
                          <span title={h} className={`${s.varPill} ${h === 'Over budget' ? s.varBad : h === 'Near limit' ? s.varNeg : ''}`}>{`${(r.used - 100).toFixed(1)}%`}</span>
                        </td>
                        <td className={s.num}>{new Set(r.ls.map((l) => deptOf(l.deptId).schoolId)).size}</td>
                        <td className={s.num}>{r.ls.length}</td>
                        <td className={s.num}>{txns.filter((x) => r.ls.some((l) => l.key === x.lineKey)).length}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>
        )}
        {sec === 'alerts' && (
          <div id="spend-alerts">
            <SpendAlerts />
          </div>
        )}
      </div>
    </>
  );
}

function LineDetail({ name, lines, txns }: { name: string; lines: Line[]; txns: ReturnType<typeof transactions> }) {
  const [params, setParams] = useSearchParams();
  const flag = params.get('flag');
  const flagged = SPEND_ALERTS.find((a) => a.id === flag);
  const back = new URLSearchParams(params);
  back.delete('line');
  back.delete('flag');
  const [school, setSchool] = useState('all');
  const [dept, setDept] = useState('all');
  const [source, setSource] = useState('all');
  const [vendor, setVendor] = useState('all');
  const [from, setFrom] = useState('Apr');
  const [to, setTo] = useState('Dec');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [limit, setLimit] = useState(20);
  const l0 = lines[0];
  const schools = [...new Set(lines.map((l) => deptOf(l.deptId).school))];
  const depts = [...new Set(lines.map((l) => l.deptId))].filter((id) => school === 'all' || deptOf(id).school === school);
  const shown = txns
    .filter((x) => {
      const d = deptOf(x.deptId);
      return (
        (!flagged || x.flag === flagged.id) &&
        (school === 'all' || d.school === school) &&
        (dept === 'all' || x.deptId === dept) &&
        (source === 'all' || x.source === source) &&
        (vendor === 'all' || x.vendor === vendor) &&
        inRange(x.date, from, to) &&
        (!q.trim() || `${x.text} ${x.voucher}`.toLowerCase().includes(q.trim().toLowerCase()))
      );
    })
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
  const tree = buildTree(lines, 'school');
  const csv = () => {
    const head = 'Date,School,Department,Voucher,Description,Vendor,Amount (INR),Source\n';
    const body = shown.map((x) => [x.date, deptOf(x.deptId).school, deptOf(x.deptId).name, x.voucher, x.text, x.vendor, Math.round(x.amount * 1e7), x.source].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(',')).join('\n');
    downloadBlob(`${name.replace(/\W+/g, '-').toLowerCase()}-transactions-2026-27.csv`, new Blob([head + body], { type: 'text/csv' }));
  };

  return (
    <>
      <BackLink to={{ search: back.toString() }}>All line items</BackLink>
      <div>
        <h2 className="heading-md">{name}</h2>
        <p className="body-sm text-secondary">
          {l0.head} · {l0.kind === 'Capital' ? 'CAPEX' : 'OPEX'} · 2026-27
        </p>
      </div>
      <KpiCards
        items={[
          ...spendKpis(lines).slice(0, 4),
          { label: 'Institutes', icon: 'building', value: String(new Set(lines.map((l) => deptOf(l.deptId).schoolId)).size), meta: `${lines.length} departments` },
          { label: 'Total transactions', icon: 'file', value: String(txns.length), meta: 'this year' },
        ]}
        label={`${name} key figures`}
        className={s.kpis6}
      />
      <Card className={s.tableCard}>
        <div className={s.tableHead}>
          <h2 className="heading-sm">Institute & Department Summary</h2>
        </div>
        <div className={t.wrap}>
          <table className={t.table} aria-label="School and department summary">
            <thead>
              <tr>
                <th>Entity</th>
                <th className={s.num}>Budget</th>
                <th className={s.num}>Actual</th>
                <th className={s.num}>Variance</th>
                <th className={s.num}>Transactions</th>
              </tr>
            </thead>
            <tbody>
              {tree.map((n) => {
                const isOpen = open.has(n.id);
                const r = (m: Node, depth: number) => (
                  <tr key={m.id}>
                    <td>
                      <span className={s.entity} style={{ paddingLeft: depth * 20 }}>
                        {depth === 0 ? (
                          <button
                            type="button"
                            className={s.chev}
                            aria-expanded={isOpen}
                            aria-label={`${isOpen ? 'Hide' : 'Show'} ${m.label}`}
                            onClick={() => setOpen((o) => (o.has(n.id) ? (o.delete(n.id), new Set(o)) : new Set(o).add(n.id)))}
                          >
                            <Icon name={isOpen ? 'chevron-down' : 'chevron-right'} size={16} />
                          </button>
                        ) : (
                          <span className={s.chevGap} />
                        )}
                        <span className={depth ? 'body-sm' : 'label-md'}>{m.label}</span>
                      </span>
                    </td>
                    <td className={s.num}>{amt(sum(m.lines, (l) => l.approved26))}</td>
                    <td className={s.num}>{amt(sum(m.lines, (l) => l.actual26))}</td>
                    <td className={s.num}>
                      <span className={usedOf(m.lines) > 100 ? 'text-danger' : undefined}>{(usedOf(m.lines) - 100).toFixed(1)}%</span>
                    </td>
                    <td className={s.num}>{txns.filter((x) => m.lines.some((l) => l.key === x.lineKey)).length}</td>
                  </tr>
                );
                return (
                  <Fragment key={n.id}>
                    {r(n, 0)}
                    {isOpen && n.children.map((c) => r(c, 1))}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
      <Card className={s.tableCard}>
        <div className={s.tableHead}>
          <div>
            <h2 className="heading-sm">ERP transactions</h2>
            <p className="body-sm text-secondary">Vouchers and purchase orders from Tally, Oracle and Business Central</p>
          </div>
          <Button size="sm" variant="secondary" icon="download" onClick={csv}>
            Download CSV
          </Button>
        </div>
        <div className={s.inlineFilters}>
          {schools.length > 1 && (
            <SelectField label="School" value={school} onChange={(v) => (setSchool(v), setDept('all'))} active={school !== 'all'} options={[{ value: 'all', label: 'All institutes' }, ...schools.map((x) => ({ value: x, label: x }))]} />
          )}
          <span className={s.range}>
            <SelectField size="md" label="From month" value={from} onChange={setFrom} options={MONTHS26.map((m) => ({ value: m, label: `From ${m}` }))} />
            <SelectField size="md" label="To month" value={to} onChange={setTo} options={MONTHS26.map((m) => ({ value: m, label: `To ${m}` }))} />
          </span>
          <SelectField label="Department" value={dept} onChange={setDept} active={dept !== 'all'} options={[{ value: 'all', label: 'All departments' }, ...depts.map((id) => ({ value: id, label: deptOf(id).name }))]} />
          <SelectField
            label="Source system"
            value={source}
            onChange={setSource}
            active={source !== 'all'}
            options={[{ value: 'all', label: 'All systems' }, ...[...new Set(txns.map((x) => x.source))].map((x) => ({ value: x, label: x }))]}
          />
          <SelectField label="Vendor" value={vendor} onChange={setVendor} active={vendor !== 'all'} options={[{ value: 'all', label: 'All vendors' }, ...[...new Set(txns.map((x) => x.vendor))].map((x) => ({ value: x, label: x }))]} />
          <Input icon="search" aria-label="Search description or voucher" placeholder="Description or voucher no." value={q} onChange={(e) => setQ(e.target.value)} width={240} />
          <span className="body-sm text-secondary">
            Showing {shown.length} · total {rupees(sum(shown, (x) => x.amount))}
          </span>
        </div>
        {flagged && (
          <div className={s.flagBar}>
            <Icon name="sparkles" size={14} />
            <span className="body-sm">
              Showing the payments behind KAI’s alert: <strong>{flagged.title}</strong>
            </span>
            <button
              type="button"
              className={`${s.linkText} label-sm`}
              onClick={() => {
                const n = new URLSearchParams(params);
                n.delete('flag');
                setParams(n);
              }}
            >
              Show all payments
            </button>
          </div>
        )}
        <div className={t.wrap}>
          <table className={t.table} aria-label="ERP transactions">
            <thead>
              <tr>
                <th>Date</th>
                <th>Institute</th>
                <th>Department</th>
                <th>Voucher no</th>
                <th>Description</th>
                <th>Vendor</th>
                <th className={s.num}>Amount</th>
                <th>Source</th>
              </tr>
            </thead>
            <tbody>
              {shown.slice(0, limit).map((x) => (
                <tr key={x.id}>
                  <td className={`body-sm tabular ${s.nowrap}`}>{x.date}</td>
                  <td className="body-sm">{deptOf(x.deptId).school}</td>
                  <td className="body-sm">{deptOf(x.deptId).name}</td>
                  <td className={`body-sm tabular ${s.nowrap}`}>{x.voucher}</td>
                  <td className="body-sm">
                    {x.text}
                    {x.flag && (
                      <>
                        {' '}
                        <Badge tone="warning">KAI flag</Badge>
                      </>
                    )}
                  </td>
                  <td className="body-sm">{x.vendor}</td>
                  <td className={s.num}>{rupees(x.amount)}</td>
                  <td>
                    <Badge tone="neutral">{x.source}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {shown.length > limit && (
          <div className={s.more}>
            <Button size="sm" variant="secondary" onClick={() => setLimit((n) => n + 40)}>
              Show more ({shown.length - limit} left)
            </Button>
          </div>
        )}
      </Card>
    </>
  );
}
