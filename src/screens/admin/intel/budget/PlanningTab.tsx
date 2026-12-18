import { Fragment, useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { Input, SegmentedControl, SelectField, Toast } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { Badge, type BadgeTone } from '@/components/primitives';
import { DEPTS, HEADS, REVENUE27, SCHOOLS, STATUS_ORDER, type PlanStatus } from '@/data/admin/budget.sample';
import { useAdminRole } from '@/screens/admin/adminRole';
import { KaiBrief, type BriefItem } from '../IntelKit';
import { actorFor, approvedOf, canAct, move, notesOf, proposedOf, setApproved, setProposed, statusOf, useBudget } from './budgetStore';
import { amt, buildTree, Field, FilterBar, levelsFor, PairBars, pct, reviewFlags, scopeDepts, scopeLines, sum, type Level, type Node } from './budgetKit';
import t from '@/components/table.module.css';
import s from './budget.module.css';

const TONE: Record<PlanStatus, BadgeTone> = { Draft: 'neutral', Returned: 'danger', 'With Dean': 'info', 'With Finance': 'info', 'With VC': 'warning', Approved: 'success' };
const LABEL: Record<PlanStatus, string> = { Draft: 'Draft', Returned: 'Sent back', 'With Dean': 'With the Dean', 'With Finance': 'With Finance', 'With VC': 'With the VC', Approved: 'Approved' };
const REASONS = ['Add vendor quotes', 'Above the 10% growth limit', 'Over the income estimate', 'Discuss first'];

/** 2027-28 Budget planning (Figma "Budget Planning"): proposals by level, Finance's approved figures, and who acts next. */
export function PlanningTab() {
  const role = useAdminRole();
  const st = useBudget();
  const actor = actorFor(role.key);
  const levels = levelsFor(role.key);
  const [level, setLevel] = useState<Level>(role.key === 'dept' ? 'dept' : role.key === 'super' ? 'inst' : 'school');
  const [school, setSchool] = useState('all');
  const [status, setStatus] = useState<'all' | PlanStatus>('all');
  const [head, setHead] = useState('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<Set<string>>(new Set());
  const [returning, setReturning] = useState<string | null>(null);
  const [why, setWhy] = useState(REASONS[0]);
  const [toast, setToast] = useState<string | null>(null);

  const depts = scopeDepts(role.key);
  const schools = SCHOOLS.filter((sc) => depts.some((d) => d.schoolId === sc.id));
  const all = scopeLines(role.key);
  const lines = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return all.filter((l) => {
      const d = DEPTS.find((x) => x.id === l.deptId)!;
      if (school !== 'all' && d.schoolId !== school) return false;
      if (status !== 'all' && statusOf(st, d.id) !== status) return false;
      if (head !== 'all' && l.head !== head) return false;
      return !needle || [l.name, d.name, d.school].some((x) => x.toLowerCase().includes(needle));
    });
  }, [all, school, status, head, q, st]);
  const tree = buildTree(lines, level);

  const P = (ls: typeof lines) => sum(ls, (l) => proposedOf(st, l.key));
  const withA = (ls: typeof lines) => ls.filter((l) => approvedOf(st, l.key) !== undefined);
  const A = (ls: typeof lines) => sum(withA(ls), (l) => approvedOf(st, l.key)!);
  const prop = P(lines);
  const appr = A(lines);
  const last = sum(lines, (l) => l.approved26);
  const deptIds = [...new Set(lines.map((l) => l.deptId))];
  const approvedDepts = deptIds.filter((id) => statusOf(st, id) === 'Approved').length;
  const finalAmt = A(lines.filter((l) => statusOf(st, l.deptId) === 'Approved'));
  const mine = depts.filter((d) => canAct(actor, statusOf(st, d.id)));
  const flagsOf = (deptId: string) => reviewFlags(all.filter((l) => l.deptId === deptId), (k) => proposedOf(st, k));
  const pipeline = STATUS_ORDER.map((x) => ({ st: x, n: depts.filter((d) => statusOf(st, d.id) === x).length }));
  const income = sum([...new Set(depts.map((d) => d.instId))], (id) => REVENUE27[id]);
  const plannedSpend = sum(all, (l) => approvedOf(st, l.key) ?? proposedOf(st, l.key));

  // The envelope from the institutional budget the Chairman approved (Budget Creation Agent), for this person's scope
  const env = st.envelope ? last * (1 + st.envelope.growth) : 0;
  const kpis: Kpi[] = [
    ...(st.envelope
      ? [{ label: 'Budget envelope', icon: 'target', value: amt(env), meta: `From the FY 2027-28 budget approved by the Chairman · proposals ${pct(((prop - env) / env) * 100)} against it`, metaTone: prop > env ? ('danger' as const) : ('success' as const), tone: prop > env ? ('warning' as const) : undefined } as Kpi]
      : []),
    { label: 'Proposed budget', icon: 'wallet', value: amt(prop), meta: `Total requested · ${pct(((prop - last) / last) * 100)} on this year` },
    { label: 'Approved budget', icon: 'check', value: appr ? amt(appr) : '—', meta: `Set by Finance · ${approvedDepts} of ${deptIds.length} final (${finalAmt ? amt(finalAmt) : '₹0'})` },
    { label: 'Variance', icon: 'trend-down', value: appr ? pct(((appr - P(withA(lines))) / P(withA(lines))) * 100) : '—', meta: 'Approved vs proposal', metaTone: 'danger' },
    ...((actor === 'hod' || actor === 'dean'
      ? [
          { label: 'Waiting for you', icon: 'alert', value: String(mine.length), meta: mine.length ? mine.map((d) => d.name).slice(0, 2).join(', ') : 'nothing to do', tone: mine.length ? ('warning' as const) : undefined },
          { label: actor === 'hod' ? 'Proposals due' : 'Your review due', icon: 'calendar', value: actor === 'hod' ? '15 Jan 2027' : '22 Jan 2027', meta: 'Finance closes 5 Feb · VC signs off 28 Feb' },
        ]
      : [
          { label: 'Est. revenue', icon: 'trend-up', value: amt(income), meta: 'Expected income · fees and grants' },
          { label: 'Balance', icon: 'wallet', value: amt(income - plannedSpend), meta: income - plannedSpend < 0 ? 'Short of revenue: cut before approval' : 'Surplus available', metaTone: income - plannedSpend < 0 ? ('danger' as const) : ('success' as const), tone: income - plannedSpend < 0 ? ('warning' as const) : undefined },
        ]) as Kpi[]),
  ];

  // KAI: one or two things for this role
  const draftDepts = depts.filter((d) => ['Draft', 'Returned'].includes(statusOf(st, d.id)));
  const brief: BriefItem[] = [];
  if (actor === 'hod') {
    if (draftDepts.length)
      brief.push({
        title: `${draftDepts.length} department proposals are not submitted yet · due 15 Jan`,
        line: 'KAI can fill each line from this year’s budget or spend pace, whichever is higher, plus 6%. You only adjust what changes next year.',
        tone: 'warning',
        cta: {
          label: 'Fill with KAI',
          onClick: () => {
            for (const l of all.filter((x) => draftDepts.some((d) => d.id === x.deptId))) setProposed(l.key, Math.max(l.approved26, (l.actual26 / 8) * 12) * 1.06);
            setLevel('dept');
            setOpen(new Set(draftDepts.map((d) => `r/${d.id}`)));
            setToast('KAI filled the draft lines. Check them, then submit to the Dean.');
          },
        },
      });
    const pre = draftDepts.filter((d) => flagsOf(d.id).length);
    if (pre.length)
      brief.push({
        title: `KAI checked your drafts: ${sum(pre, (d) => flagsOf(d.id).length)} lines the Dean is likely to question`,
        line: `${pre.map((d) => d.name).join(', ')}. Each line is compared with what it is likely to cost next year, from this year’s spend.`,
        tone: 'info',
        cta: { label: 'See KAI’s notes', onClick: () => (setLevel('dept'), setOpen(new Set(pre.map((d) => `r/${d.id}`)))) },
      });
    const back = depts.find((d) => statusOf(st, d.id) === 'Returned');
    if (back) brief.push({ title: `${back.name} came back from the Dean`, line: notesOf(st, back.id).slice(-1)[0]?.text ?? 'See the note on the department.', tone: 'danger', cta: { label: 'Open it', onClick: () => (setLevel('dept'), setOpen(new Set([`r/${back.id}`]))) } });
  } else if (actor === 'dean' || actor === 'finance' || actor === 'approver') {
    const stage: PlanStatus = actor === 'dean' ? 'With Dean' : actor === 'finance' ? 'With Finance' : 'With VC';
    if (mine.length)
      brief.push({
        title: `${mine.length} department ${mine.length === 1 ? 'proposal is' : 'proposals are'} waiting for you · ${amt(sum(all.filter((l) => mine.some((d) => d.id === l.deptId)), (l) => approvedOf(st, l.key) ?? proposedOf(st, l.key)))}`,
        line: `${(() => {
          const fl = mine.filter((d) => flagsOf(d.id).length);
          return fl.length ? `KAI reviewed them: ${sum(fl, (d) => flagsOf(d.id).length)} lines to question in ${fl.length} ${fl.length === 1 ? 'department' : 'departments'}. ` : 'KAI reviewed them and found nothing out of line. ';
        })()}${actor === 'dean' ? 'Send each to Finance, or back to the HOD with KAI’s note.' : actor === 'finance' ? 'Set the approved figures, or use KAI’s, then send to the Vice-Chancellor.' : 'Approve, or send back to Finance.'}`,
        tone: 'warning',
        cta: { label: 'Show them', onClick: () => (setStatus(stage), setLevel('dept'), setOpen(new Set(mine.map((d) => `r/${d.id}`)))) },
      });
    if (actor === 'finance' && income - plannedSpend < 0) {
      const waiting = all.filter((l) => statusOf(st, l.deptId) === 'With Finance' && l.head !== 'Salaries and benefits');
      brief.push({
        title: `This budget is ${amt(plannedSpend - income)} above expected income`,
        line: `KAI suggests 6% off non-salary lines in the ${new Set(waiting.map((l) => l.deptId)).size} departments with you. Salaries stay as proposed.`,
        tone: 'danger',
        cta: { label: 'Apply KAI’s cuts', onClick: () => (waiting.forEach((l) => setApproved(l.key, proposedOf(st, l.key) * 0.94)), setToast('Cuts applied to the departments with you. Review, then send to the VC.')) },
      });
    }
  }

  const toggle = (id: string) => setOpen((o) => (o.has(id) ? (o.delete(id), new Set(o)) : new Set(o).add(id)));
  const act = (deptId: string, to: PlanStatus, text: string, msg: string) => {
    move(deptId, to, `${role.name}, ${role.level}`, text);
    setReturning(null);
    setToast(msg);
  };

  const statusCell = (n: Node) => {
    const ids = [...new Set(n.lines.map((l) => l.deptId))];
    const sts = ids.map((id) => statusOf(st, id));
    if (sts.every((x) => x === sts[0])) return <Badge tone={TONE[sts[0]]}>{LABEL[sts[0]]}</Badge>;
    return <Badge tone="neutral">{`${sts.filter((x) => x === 'Approved').length} of ${ids.length} approved`}</Badge>;
  };

  const actionCell = (n: Node) => {
    if (n.kind !== 'dept' || !n.deptId) return null;
    const d = DEPTS.find((x) => x.id === n.deptId)!;
    const cur = statusOf(st, d.id);
    if (!canAct(actor, cur)) return null;
    if (returning === d.id)
      return (
        <span className={s.actRow}>
          <SelectField size="sm" label="Reason" value={why} onChange={setWhy} options={REASONS.map((r) => ({ value: r, label: r }))} />
          <Button size="sm" onClick={() => act(d.id, actor === 'approver' ? 'With Finance' : 'Returned', why, actor === 'approver' ? 'Sent back to Finance' : 'Sent back to the HOD')}>
            Send back
          </Button>
        </span>
      );
    const back = actor !== 'hod' && (
      <Button size="sm" variant="secondary" onClick={() => setReturning(d.id)}>
        Send back
      </Button>
    );
    const next =
      actor === 'hod'
        ? { to: (d.academic ? 'With Dean' : 'With Finance') as PlanStatus, label: d.academic ? 'Submit to the Dean' : 'Submit to Finance' }
        : actor === 'dean'
          ? { to: 'With Finance' as PlanStatus, label: 'Send to Finance' }
          : actor === 'finance'
            ? { to: 'With VC' as PlanStatus, label: 'Send to the VC' }
            : { to: 'Approved' as PlanStatus, label: 'Approve' };
    return (
      <span className={s.actRow}>
        <Button size="sm" variant="primary" icon={next.to === 'Approved' ? 'check' : 'send'} onClick={() => act(d.id, next.to, next.label, `${d.name}: ${next.to === 'Approved' ? 'approved' : next.label.toLowerCase()}`)}>
          {next.label}
        </Button>
        {back}
      </span>
    );
  };

  const money = (n: Node) => {
    const l = n.line;
    if (l) {
      const cur = statusOf(st, l.deptId);
      const editP = actor === 'hod' && canAct(actor, cur);
      const editA = actor === 'finance' && canAct(actor, cur);
      const a = approvedOf(st, l.key);
      return (
        <>
          <td className={s.num}>{editP ? <LakhInput value={proposedOf(st, l.key)} onChange={(v) => setProposed(l.key, v)} label={`${l.name} proposed`} /> : amt(proposedOf(st, l.key))}</td>
          <td className={s.num}>{editA ? <LakhInput value={a ?? proposedOf(st, l.key)} onChange={(v) => setApproved(l.key, v)} label={`${l.name} approved`} /> : a === undefined ? '—' : amt(a)}</td>
        </>
      );
    }
    const a = withA(n.lines).length ? A(n.lines) : undefined;
    return (
      <>
        <td className={s.num}>{amt(P(n.lines))}</td>
        <td className={s.num}>{a === undefined ? '—' : amt(a)}</td>
      </>
    );
  };

  const variance = (n: Node) => {
    const w = withA(n.lines);
    if (!w.length) return '—';
    const v = ((A(w) - P(w)) / P(w)) * 100;
    return <span className={`${s.varPill} ${v < 0 ? s.varNeg : ''}`}>{pct(v)}</span>;
  };
  /** KAI's review of a department's proposal, with what the person acting on it can do. */
  const reviewRow = (deptId: string, depth: number) => {
    const d = DEPTS.find((x) => x.id === deptId)!;
    const fl = flagsOf(deptId);
    const mineNow = canAct(actor, statusOf(st, deptId));
    const note = `KAI review: ${fl.map((f) => f.text).join(' ')}`;
    return (
      <tr className={s.trailRow}>
        <td colSpan={8}>
          <div className={s.review} style={{ marginLeft: depth * 20 + 28 }}>
            <span className={`label-sm ${s.reviewHead}`}>
              <Icon name="sparkles" size={14} /> {actor === 'hod' ? 'KAI pre-check before you submit' : 'KAI review'}
            </span>
            <ul>
              {fl.map((f) => (
                <li key={f.line.key} className="body-sm">
                  {f.text}
                </li>
              ))}
            </ul>
            {mineNow && (
              <span className={s.actRow}>
                {actor === 'hod' && (
                  <Button size="sm" variant="secondary" onClick={() => (fl.forEach((f) => setProposed(f.line.key, f.expect)), setToast(`${d.name}: KAI’s figures are in. Check them, then submit.`))}>
                    Use KAI’s figures
                  </Button>
                )}
                {actor === 'finance' && (
                  <Button size="sm" variant="secondary" onClick={() => (fl.forEach((f) => setApproved(f.line.key, f.expect)), setToast(`${d.name}: approved figures set to KAI’s for ${fl.length} lines.`))}>
                    Set KAI’s figures as approved
                  </Button>
                )}
                {actor !== 'hod' && (
                  <Button size="sm" variant="secondary" onClick={() => act(deptId, actor === 'approver' ? 'With Finance' : 'Returned', note, actor === 'approver' ? `${d.name}: sent back to Finance with KAI’s note` : `${d.name}: sent back to the HOD with KAI’s note`)}>
                    Send back with KAI’s note
                  </Button>
                )}
              </span>
            )}
          </div>
        </td>
      </tr>
    );
  };

  const row = (n: Node, depth: number, parentTotal: number): React.ReactNode => {
    const isOpen = open.has(n.id);
    const p = P(n.lines);
    const lastY = sum(n.lines, (l) => l.approved26);
    const growth = ((p - lastY) / lastY) * 100;
    const trail = n.kind === 'dept' && n.deptId ? notesOf(st, n.deptId) : [];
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
                {n.kind === 'dept' && n.deptId && flagsOf(n.deptId).length > 0 && (
                  <span className={`body-xs ${s.kaiNote}`}>
                    <Icon name="sparkles" size={12} /> KAI: {flagsOf(n.deptId).length} to question
                  </span>
                )}
              </span>
            </span>
          </td>
          {money(n)}
          <td className={s.num}>{variance(n)}</td>
          <td className={s.num}>
            <span className={growth > 10 ? 'text-danger' : growth > 6 ? 'text-warning' : undefined}>{pct(growth)}</span>
          </td>
          <td className={s.num}>{parentTotal ? `${((p / parentTotal) * 100).toFixed(1)}%` : '—'}</td>
          <td>{n.kind === 'line' ? null : statusCell(n)}</td>
          <td>{actionCell(n)}</td>
        </tr>
        {isOpen && n.kind === 'dept' && n.deptId && flagsOf(n.deptId).length > 0 && reviewRow(n.deptId, depth)}
        {isOpen && n.children.map((c) => row(c, depth + 1, p))}
        {isOpen && trail.length > 0 && (
          <tr className={s.trailRow}>
            <td colSpan={8}>
              <ul className={s.trail} style={{ marginLeft: depth * 20 + 28 }}>
                {trail.map((x) => (
                  <li key={x.at} className="body-sm">
                    <span className="label-sm">{x.who}</span> <span className="text-tertiary">· {new Date(x.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span> · {x.text}
                  </li>
                ))}
              </ul>
            </td>
          </tr>
        )}
      </Fragment>
    );
  };

  const chart = tree.slice(0, 10).map((n) => ({ label: n.label, a: P(n.lines), b: withA(n.lines).length ? A(n.lines) : undefined }));

  return (
    <>
      <FilterBar>
        <Field label="Hierarchy level">
          <SegmentedControl items={levels} value={level} onChange={(v) => (setLevel(v), setOpen(new Set()))} label="Hierarchy level" />
        </Field>
        {schools.length > 1 && (
          <Field label="Entity">
            <SelectField label="Entity" value={school} onChange={setSchool} active={school !== 'all'} options={[{ value: 'all', label: 'All' }, ...schools.map((x) => ({ value: x.id, label: x.name }))]} />
          </Field>
        )}
        <Field label="Status">
          <SelectField<'all' | PlanStatus> label="Status" value={status} onChange={setStatus} active={status !== 'all'} options={[{ value: 'all', label: 'All' }, ...(Object.keys(LABEL) as PlanStatus[]).map((x) => ({ value: x, label: LABEL[x] }))]} />
        </Field>
        <Field label="Category">
          <SelectField label="Category" value={head} onChange={setHead} active={head !== 'all'} options={[{ value: 'all', label: 'All categories' }, ...HEADS.map((h) => ({ value: h.head, label: h.head }))]} />
        </Field>
        <Field label="Search" grow>
          <Input icon="search" aria-label="Search departments and line items" placeholder="Search departments or line items…" value={q} onChange={(e) => setQ(e.target.value)} />
        </Field>
      </FilterBar>

      <KpiCards items={kpis} label="Budget planning key figures" className={s.kpis5} />
      {brief.length > 0 && <KaiBrief items={brief} title="KAI on the 2027-28 budget" note="From the proposals, this year’s spend and the 2027-28 fee and grant estimate" />}

      <Card>
        <div className={s.pipeHead}>
          <h2 className="heading-sm">Where the 2027-28 proposals are</h2>
          <span className="body-sm text-secondary">HODs submit by 15 Jan · Deans review by 22 Jan · Finance closes 5 Feb · VC signs off 28 Feb</span>
        </div>
        <div className={s.pipe}>
          {pipeline.map((p) => (
            <button key={p.st} type="button" className={`${s.pipeStep} ${p.n ? '' : s.pipeEmpty} ${status === p.st ? s.pipeOn : ''}`} aria-pressed={status === p.st} onClick={() => (setStatus(status === p.st ? 'all' : p.st), setLevel('dept'))}>
              <span className="numeric-md tabular">{p.n}</span>
              <span className="body-sm text-secondary">{LABEL[p.st]}</span>
            </button>
          ))}
        </div>
      </Card>

      <Card>
        <div>
          <h2 className="heading-sm">Proposed vs Approved Comparison</h2>
          <p className="body-sm text-secondary">Budget allocations by {levels.find((x) => x.id === level)?.label.toLowerCase()}, 2027-28</p>
        </div>
        <PairBars rows={chart} a="Proposed" b="Approved" />
      </Card>

      <Card className={s.tableCard}>
        <div className={s.tableHead}>
          <h2 className="heading-sm">Budget Details · 2027-28</h2>
          <span className="body-sm text-secondary">
            {actor === 'hod' ? 'Open a department to edit its lines (₹ lakh), then submit.' : actor === 'finance' ? 'Open a department with you to set its approved figures (₹ lakh).' : 'Open any row for its departments and line items.'}
          </span>
        </div>
        <div className={t.wrap}>
          <table className={t.table} aria-label="Budget details">
            <thead>
              <tr>
                <th>Entity</th>
                <th className={s.num}>Proposed</th>
                <th className={s.num}>Approved</th>
                <th className={s.num}>Variance %</th>
                <th className={s.num}>vs this year</th>
                <th className={s.num}>% of parent</th>
                <th>Status</th>
                <th>Next step</th>
              </tr>
            </thead>
            <tbody>
              {tree.length === 0 ? (
                <tr>
                  <td colSpan={8} className="body-sm text-secondary">
                    Nothing matches these filters.
                  </td>
                </tr>
              ) : (
                tree.map((n) => row(n, 0, prop))
              )}
            </tbody>
          </table>
        </div>
      </Card>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </>
  );
}

function LakhInput({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return <input className={s.lakh} type="number" min={0} step={0.5} aria-label={`${label}, ₹ lakh`} value={Number((value * 100).toFixed(1))} onChange={(e) => onChange(Number(e.target.value) / 100)} />;
}
