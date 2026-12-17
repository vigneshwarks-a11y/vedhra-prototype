import { Fragment, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { BackLink, Input, SegmentedControl, SelectField } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { Badge, Progress, type BadgeTone } from '@/components/primitives';
import { DEPTS, HEADS, transactions, type Line } from '@/data/admin/budget.sample';
import { useAdminRole } from '@/screens/admin/adminRole';
import { downloadBlob } from '@/screens/admin/rankings/download';
import { amt, buildTree, Field, FilterBar, levelsFor, PairBars, rupees, scopeLines, sum, type Level, type Node } from './budgetKit';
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
  const a = sum(ls, (l) => l.approved26);
  const sp = sum(ls, (l) => l.actual26);
  const over = ls.filter((l) => l.actual26 > l.approved26).length;
  return [
    { label: 'Approved budget', icon: 'wallet', value: amt(a), meta: '2026-27 · 8 of 12 months gone' },
    { label: 'Actual spend', icon: 'check', value: amt(sp), meta: 'From Tally, Oracle and Business Central' },
    { label: 'Budget utilization', icon: 'trend-up', value: `${((sp / a) * 100).toFixed(1)}%`, meta: 'About 67% expected by now', ring: (sp / a) * 100 },
    { label: 'Remaining budget', icon: 'wallet', value: amt(a - sp), meta: 'For Jan to Mar' },
    extra ?? { label: 'Department lines over budget', icon: 'alert', value: String(over), meta: over ? `in ${new Set(ls.filter((l) => l.actual26 > l.approved26).map((l) => l.deptId)).size} departments` : 'none past budget', metaTone: over ? 'danger' : 'success', tone: over ? 'warning' : undefined },
  ];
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
  const all = scopeLines(role.key);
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
              </span>
            </span>
          </td>
          <td className={s.num}>{amt(a)}</td>
          <td className={s.num}>{amt(sp)}</td>
          <td className={s.num}>
            <span className={a - sp < 0 ? 'text-danger' : undefined}>{amt(a - sp)}</span>
          </td>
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
        <Field label="Hierarchy level">
          <SegmentedControl items={levels} value={level} onChange={(v) => (setLevel(v), setOpen(new Set()))} label="Hierarchy level" />
        </Field>
        {schools.length > 1 && (
          <Field label="Entity">
            <SelectField label="Entity" value={school} onChange={setSchool} active={school !== 'all'} options={[{ value: 'all', label: 'All' }, ...schools.map((x) => ({ value: x, label: x }))]} />
          </Field>
        )}
        <Field label="Status">
          <SelectField<'all' | Health> label="Status" value={only} onChange={setOnly} active={only !== 'all'} options={[{ value: 'all', label: 'All' }, ...(['Safe', 'Near limit', 'Over budget'] as Health[]).map((x) => ({ value: x, label: x }))]} />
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
        <PairBars rows={tree.slice(0, 10).map((n) => ({ label: n.label, a: sum(n.lines, (l) => l.approved26), b: sum(n.lines, (l) => l.actual26), over: usedOf(n.lines) > 100 }))} a="Approved budget" b="Actual spend" />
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
                <th>Entity</th>
                <th className={s.num}>Approved budget</th>
                <th className={s.num}>Actual spend</th>
                <th className={s.num}>Remaining</th>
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

  if (lineName && lines.some((l) => l.name === lineName)) return <LineDetail name={lineName} lines={lines.filter((l) => l.name === lineName)} txns={txns.filter((x) => lines.some((l) => l.key === x.lineKey && l.name === lineName))} />;

  const names = [...new Set(lines.map((l) => l.name))];
  const rows = names
    .map((name) => {
      const ls = lines.filter((l) => l.name === name);
      return { name, ls, head: ls[0].head, kind: ls[0].kind, used: usedOf(ls) };
    })
    .filter((r) => (head === 'all' || r.head === head) && (kind === 'all' || r.kind === kind) && (only === 'all' || health(r.used) === only) && (!q.trim() || r.name.toLowerCase().includes(q.trim().toLowerCase())))
    .sort((a, b) => sum(b.ls, (l) => l.approved26) - sum(a.ls, (l) => l.approved26));
  const open = (name: string) => {
    const n = new URLSearchParams(params);
    n.set('line', name);
    setParams(n);
  };

  return (
    <>
      <KpiCards items={spendKpis(lines)} label="Actuals key figures" className={s.kpis5} />
      <SpendAlerts />
      <Card className={s.tableCard}>
        <div className={s.tableHead}>
          <div>
            <h2 className="heading-sm">Line Item Actuals Overview · 2026-27</h2>
            <p className="body-sm text-secondary">Actual spending against budget for all line items across {role.key === 'dept' ? 'your departments' : 'institutes and departments'}. Open a line for its transactions.</p>
          </div>
        </div>
        <div className={s.inlineFilters}>
          <SelectField label="Category" value={head} onChange={setHead} active={head !== 'all'} options={[{ value: 'all', label: 'All categories' }, ...HEADS.map((h) => ({ value: h.head, label: h.head }))]} />
          <SelectField label="Type" value={kind} onChange={setKind} active={kind !== 'all'} options={[{ value: 'all', label: 'All types' }, { value: 'Capital', label: 'CAPEX' }, { value: 'Operating', label: 'OPEX' }]} />
          <SelectField<'all' | Health> label="Status" value={only} onChange={setOnly} active={only !== 'all'} options={[{ value: 'all', label: 'All status' }, ...(['Safe', 'Near limit', 'Over budget'] as Health[]).map((x) => ({ value: x, label: x }))]} />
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
      return (!flagged || x.flag === flagged.id) && (school === 'all' || d.school === school) && (dept === 'all' || x.deptId === dept) && (source === 'all' || x.source === source) && (vendor === 'all' || x.vendor === vendor) && inRange(x.date, from, to) && (!q.trim() || `${x.text} ${x.voucher}`.toLowerCase().includes(q.trim().toLowerCase()));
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
      <KpiCards items={[...spendKpis(lines).slice(0, 4), { label: 'Institutes', icon: 'building', value: String(new Set(lines.map((l) => deptOf(l.deptId).schoolId)).size), meta: `${lines.length} departments` }, { label: 'Total transactions', icon: 'file', value: String(txns.length), meta: 'this year' }]} label={`${name} key figures`} className={s.kpis6} />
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
                          <button type="button" className={s.chev} aria-expanded={isOpen} aria-label={`${isOpen ? 'Hide' : 'Show'} ${m.label}`} onClick={() => setOpen((o) => (o.has(n.id) ? (o.delete(n.id), new Set(o)) : new Set(o).add(n.id)))}>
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
          {schools.length > 1 && <SelectField label="School" value={school} onChange={(v) => (setSchool(v), setDept('all'))} active={school !== 'all'} options={[{ value: 'all', label: 'All institutes' }, ...schools.map((x) => ({ value: x, label: x }))]} />}
          <span className={s.range}>
            <SelectField size="md" label="From month" value={from} onChange={setFrom} options={MONTHS26.map((m) => ({ value: m, label: `From ${m}` }))} />
            <SelectField size="md" label="To month" value={to} onChange={setTo} options={MONTHS26.map((m) => ({ value: m, label: `To ${m}` }))} />
          </span>
          <SelectField label="Department" value={dept} onChange={setDept} active={dept !== 'all'} options={[{ value: 'all', label: 'All departments' }, ...depts.map((id) => ({ value: id, label: deptOf(id).name }))]} />
          <SelectField label="Source system" value={source} onChange={setSource} active={source !== 'all'} options={[{ value: 'all', label: 'All systems' }, ...[...new Set(txns.map((x) => x.source))].map((x) => ({ value: x, label: x }))]} />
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

