import { Fragment, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Alert, Card } from '@/components/composites';
import { EmptyState, InfoTip, SegmentedControl, Stepper, Tabs, Toast } from '@/components/controls';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { Badge } from '@/components/primitives';
import t from '@/components/table.module.css';
import { DEPTS } from '@/data/admin/budget.sample';
import { useAdminRole } from '@/screens/admin/adminRole';
import { decide, holderIsMe, originChip, shortName, useAssignments, type Assignment } from '@/screens/admin/assign/assignStore';
import { KaiBrief, type BriefItem } from '@/screens/admin/intel/IntelKit';
import { amt, pct } from '@/screens/admin/intel/budget/budgetKit';
import bs from '@/screens/admin/intel/budget/budget.module.css';
import {
  ENVELOPE_ITEM,
  SCENARIO_LABEL,
  changed,
  consolidate,
  deptById,
  deptData,
  deptTasks,
  draftLines,
  draftOf,
  draftTask,
  finalData,
  finalLines,
  finalOf,
  fullYear,
  growthFor,
  kaiHolds,
  kaiLine,
  linesOf,
  sendFinal,
  sendLines,
  setHolds,
  stageOf,
  submitDept,
  sum,
  tracking,
  type ScenarioKey,
  type Snap,
} from './fy28';
import s from './fy28.module.css';

const cr = (v: number) => `₹${v.toFixed(2)} Cr`;
const day = (at: number) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
const STEPS = ['Chairman’s draft', 'Finance Head', 'Department heads', 'Consolidated', 'Chairman approves'];
const lastStep = (a: Assignment) => a.steps[a.steps.length - 1];
/** "Dr. Suresh Rao (Computer Applications)" → "Dr. Suresh Rao" where the department is already on the row */
const person = (holder: string) => shortName(holder).replace(/\s*\(.*\)$/, '');

/** Where the FY 2027-28 budget is, for everyone in the chain */
export function Fy28Steps() {
  const st = useAssignments();
  const stage = stageOf(st);
  return (
    <div className={s.panel}>
      <Stepper steps={STEPS} current={stage.step} />
      <p className="body-sm text-secondary">
        {stage.step === 5 ? `Approved by ${shortName(stage.by)} on ${day(stage.at)}` : stage.label}
        {stage.step === 3 && 'note' in stage && stage.note ? `: “${stage.note}”` : ''}
      </p>
    </div>
  );
}

function NoDraft({ forChair }: { forChair?: boolean }) {
  return (
    <Card>
      <EmptyState
        icon="wallet"
        title="No FY 2027-28 draft yet"
        body={
          forChair
            ? 'Create it with KAI in Financial Intelligence or Agentic Tasks.'
            : 'It arrives here and in Tasks once the Chairman sends it.'
        }
        action={
          forChair ? (
            <Button variant="ai" to="/admin/chair/finance">
              Open Financial Intelligence
            </Button>
          ) : undefined
        }
      />
    </Card>
  );
}

function InstTable({ snap, bare }: { snap: Snap; bare?: boolean }) {
  const base = sum(snap.insts.map((i) => i.base));
  const table = (
      <div className={t.wrap}>
        <table className={t.table} aria-label="Draft by institution">
          <thead>
            <tr>
              <th>Institution</th>
              <th className={bs.num}>Students</th>
              <th className={bs.num}>Income</th>
              <th className={bs.num}>Operating cost</th>
              <th className={bs.num}>Capital</th>
              <th className={bs.num}>Surplus</th>
              <th className={bs.num}>Spend vs 2026-27</th>
            </tr>
          </thead>
          <tbody>
            {snap.insts.map((i) => (
              <tr key={i.id}>
                <td>{i.name}</td>
                <td className={bs.num}>{Math.round(i.students).toLocaleString('en-IN')}</td>
                <td className={bs.num}>{i.income.toFixed(2)}</td>
                <td className={bs.num}>{i.opex.toFixed(2)}</td>
                <td className={bs.num}>{i.capex.toFixed(2)}</td>
                <td className={bs.num}>{i.surplus.toFixed(2)}</td>
                <td className={bs.num}>{pct(i.growth * 100)}</td>
              </tr>
            ))}
            <tr className={s.total}>
              <td>Ken42 Group</td>
              <td className={bs.num}>{Math.round(sum(snap.insts.map((i) => i.students))).toLocaleString('en-IN')}</td>
              <td className={bs.num}>{snap.group.income.toFixed(2)}</td>
              <td className={bs.num}>{snap.group.opex.toFixed(2)}</td>
              <td className={bs.num}>{snap.group.capex.toFixed(2)}</td>
              <td className={bs.num}>{snap.group.surplus.toFixed(2)}</td>
              <td className={bs.num}>{pct(((snap.group.opex + snap.group.capex) / base - 1) * 100)}</td>
            </tr>
          </tbody>
        </table>
      </div>
  );
  if (bare) return table;
  return (
    <Card className={bs.tableCard}>
      <div className={bs.tableHead}>
        <h2 className="heading-sm">By institution</h2>
        <span className="body-sm text-secondary">Chairman’s draft · ₹ Cr</span>
      </div>
      {table}
    </Card>
  );
}

/* ── Finance Head · FY 2027-28 budget ── */
function FinanceDraft() {
  const st = useAssignments();
  const role = useAdminRole();
  const go = useNavigate();
  const d = draftTask(st);
  const dd = draftOf(d);
  const [view, setView] = useState<ScenarioKey | null>(null);
  const [by, setBy] = useState<'dept' | 'inst'>('dept');
  const [toast, setToast] = useState<string | null>(null);
  if (!d || !dd) return <NoDraft />;
  const keys = (['conservative', 'base', 'aggressive', 'custom'] as ScenarioKey[]).filter((k) => dd.scen[k]);
  const sc = view ?? dd.sent ?? dd.chosen;
  const snap = dd.scen[sc]!;
  const rows = DEPTS.map((dept) => {
    const last = sum(linesOf(dept.id).map((l) => l.approved26));
    const draft = sum(Object.values(draftLines(snap, dept.id)));
    return { dept, last, draft, g: growthFor(snap, dept) };
  });
  const lastT = sum(rows.map((r) => r.last));
  const draftT = sum(rows.map((r) => r.draft));
  const kids = deptTasks(d.id, st);
  const kpis: Kpi[] = [
    { label: 'Income', icon: 'trend-up', value: cr(snap.group.income), meta: `${SCENARIO_LABEL[sc]} scenario` },
    { label: 'Operating cost', icon: 'wallet', value: cr(snap.group.opex), meta: `Capital ${cr(snap.group.capex)}` },
    { label: 'Operating surplus', icon: 'bank', value: cr(snap.group.surplus), meta: `${snap.group.margin.toFixed(1)}% margin` },
    { label: 'Closing cash', icon: 'calendar', value: cr(snap.group.closingCash), meta: 'At 31 Mar 2028' },
    { label: 'Department lines', icon: 'target', value: cr(draftT), meta: `${pct((draftT / lastT - 1) * 100)} on this year` },
  ];
  return (
    <div className={s.stack}>
      <Card>
        <div className={s.panel}>
          <div className={s.spread}>
            <div className={s.head}>
              <span className="body-xs text-tertiary">{originChip(d, st)}</span>
              <h2 className="heading-sm">Chairman’s draft · FY 2027-28</h2>
              <p className="body-sm text-secondary">
                {shortName(d.steps[0].by)} · {day(d.steps[0].at)} · {SCENARIO_LABEL[dd.chosen].toLowerCase()} scenario
              </p>
            </div>
            {dd.sent ? (
              <Button variant="primary" icon="arrow-right" to="/admin/budget?tab=consolidate">
                {`Consolidate · ${kids.filter((k) => k.status === 'done').length} of ${kids.length} submitted`}
              </Button>
            ) : (
              <Button
                variant="primary"
                icon="send"
                onClick={() => {
                  sendLines(d.id, sc, role.key);
                  setToast(`Sent ${DEPTS.length} departments their lines (${SCENARIO_LABEL[sc].toLowerCase()} scenario). Dr. Suresh Rao has the School of Computing’s three in his Tasks.`);
                }}
              >
                Send each department its lines
              </Button>
            )}
          </div>
          <Fy28Steps />
        </div>
      </Card>
      <div className={s.spread}>
        <SegmentedControl label="Scenario" value={sc} onChange={(k) => setView(k)} items={keys.map((k) => ({ id: k, label: `${SCENARIO_LABEL[k]}${k === dd.chosen ? ' · Chairman’s choice' : ''}` }))} />
        {dd.sent && <span className="body-sm text-secondary">{`Sent from ${SCENARIO_LABEL[dd.sent].toLowerCase()} · ${day(dd.sentAt!)}`}</span>}
      </div>
      <KpiCards items={kpis} label="Draft totals" className={bs.kpis5} />
      <Card className={bs.tableCard}>
        <div className={s.tabsHead}>
          <Tabs<'dept' | 'inst'> label="Draft by" value={by} onChange={setBy} items={[{ id: 'dept', label: 'By department' }, { id: 'inst', label: 'By institution' }]} />
          <span className={`body-sm text-secondary ${s.row}`}>
            ₹ Cr
            <InfoTip label="How the lines are set">Each department’s 2026-27 budget, grown by its institution’s spend growth in the draft.</InfoTip>
          </span>
        </div>
        {by === 'inst' ? (
          <InstTable snap={snap} bare />
        ) : (
        <div className={t.wrap}>
          <table className={t.table} aria-label="Draft by department">
            <thead>
              <tr>
                <th>Department</th>
                <th className={bs.num}>2026-27 budget</th>
                <th className={bs.num}>FY 2027-28 draft</th>
                <th className={bs.num}>Change</th>
                <th>Head of department</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const k = kids.find((x) => deptData(x).deptId === r.dept.id);
                return (
                  <tr key={r.dept.id}>
                    <td>
                      <span className={s.clip}>{r.dept.name}</span>
                      <span className={`body-xs text-tertiary ${s.clip}`}>{`${r.dept.inst} · ${r.dept.school}`}</span>
                    </td>
                    <td className={bs.num}>{amt(r.last)}</td>
                    <td className={bs.num}>{amt(r.draft)}</td>
                    <td className={bs.num}>{pct(r.g * 100)}</td>
                    <td className="body-sm">{person(`dept:${r.dept.id}`)}</td>
                    <td>{!k ? <Badge tone="neutral">Not sent</Badge> : k.status === 'done' ? <Badge tone="success">Submitted</Badge> : <Badge tone="info">With the HOD</Badge>}</td>
                  </tr>
                );
              })}
              <tr className={s.total}>
                <td>All departments</td>
                <td className={bs.num}>{amt(lastT)}</td>
                <td className={bs.num}>{amt(draftT)}</td>
                <td className={bs.num}>{pct((draftT / lastT - 1) * 100)}</td>
                <td colSpan={2} />
              </tr>
            </tbody>
          </table>
        </div>
        )}
      </Card>
      {toast && <Toast message={toast} tone="success" onClose={() => (setToast(null), go('/admin/budget?tab=consolidate'))} />}
    </div>
  );
}

/* ── Finance Head · Consolidate ── */
/** One department's proposal next to the Chairman's draft, line by line, with the HOD's reasons (Finance Head) */
function ProposalLines({ a }: { a: Assignment }) {
  const x = deptData(a);
  const lines = linesOf(x.deptId);
  return (
    <table className={`${t.table} ${t.dense}`} aria-label={`${deptById(x.deptId).name} lines`}>
      <thead>
        <tr>
          <th>Line</th>
          <th className={bs.num}>Draft</th>
          <th className={bs.num}>Proposed</th>
          <th className={bs.num}>Change</th>
          <th>Reason</th>
        </tr>
      </thead>
      <tbody>
        {lines.map((l) => {
          const dr = x.lines[l.key];
          const p = x.submitted?.[l.key];
          return (
            <tr key={l.key}>
              <td className="body-sm">{l.name}</td>
              <td className={bs.num}>{amt(dr)}</td>
              <td className={bs.num}>{p === undefined ? '—' : amt(p)}</td>
              <td className={bs.num}>{p === undefined ? '—' : pct((p / dr - 1) * 100)}</td>
              <td className="body-sm text-secondary">{p === undefined ? 'Not submitted' : changed(p, dr) ? (x.reasons?.[l.key] ?? 'No reason given') : 'No change'}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

export function ConsolidateTab() {
  const st = useAssignments();
  const role = useAdminRole();
  const [toast, setToast] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [openDept, setOpenDept] = useState<string | null>(null);
  const d = draftTask(st);
  const dd = draftOf(d);
  if (!d || !dd) return <NoDraft />;
  if (!dd.sent)
    return (
      <Card>
        <EmptyState
          icon="send"
          title="No proposals yet"
          body="Send each department its lines first."
          action={
            <Button variant="primary" to="/admin/budget?tab=fy28">
              Open the FY 2027-28 budget
            </Button>
          }
        />
      </Card>
    );
  const sent = dd.sent;
  const c = consolidate(d.id, st);
  const fin = finalOf(d.id, st);
  const holds = dd.holds ?? [];
  const suggest = kaiHolds(c);
  const pending = !!fin && !fin.decision;
  const approved = fin?.decision === 'approved';
  const locked = pending || approved;
  const months = (c.closingCash / (c.snap.group.opex + c.snap.group.capex)) * 12;
  const brief: BriefItem[] = [];
  if (c.waiting.length)
    brief.push({
      title: `Waiting for ${c.waiting.length} ${c.waiting.length === 1 ? 'department' : 'departments'}`,
      line: `${c.waiting.map((r) => r.dept.name).join(', ')} · ${shortName(c.waiting[0].task.holder)}. Due 15 Jan.`,
      tone: 'warning',
      cta: { label: 'See in Tasks', to: '/admin/assigned?tab=by' },
    });
  if (c.flagged.length)
    brief.push({
      title: `${c.flagged.length} departments are more than 3% above the draft · ${amt(sum(c.flagged.map((r) => r.gap)))} in all`,
      line: c.flagged
        .slice(0, 3)
        .map((r) => `${r.dept.name} ${pct(r.gapPct)}${r.topLine ? ` (mostly ${r.topLine.toLowerCase()})` : ''}`)
        .join('; '),
      tone: 'danger',
      cta: !suggest.length
        ? { label: 'Ask the HODs why', to: '/admin/assigned?tab=by' }
        : suggest.every((x) => holds.includes(x))
          ? { label: 'Release KAI’s holds', onClick: () => setHolds(d.id, holds.filter((x) => !suggest.includes(x))) }
          : { label: `Hold ${suggest.length} above 5% at the draft`, onClick: () => setHolds(d.id, [...new Set([...holds, ...suggest])]) },
    });
  brief.push({
    title: `Cash impact: ${c.cashImpact >= 0 ? 'no extra spend against the draft' : `${amt(-c.cashImpact)} more spend than the draft`}`,
    line: `Closing cash at 31 Mar 2028 ${cr(c.closingCash)} (draft ${cr(c.snap.group.closingCash)}), about ${months.toFixed(1)} months of spending. Operating surplus ${cr(c.surplus)}.`,
    tone: c.cashImpact < -0.5 ? 'warning' : 'info',
    cta: { label: 'Open the draft', to: '/admin/budget?tab=fy28' },
  });
  const kpis: Kpi[] = [
    { label: 'Chairman’s draft', icon: 'target', value: cr(c.draftTotal), meta: `${SCENARIO_LABEL[sent]} scenario` },
    { label: 'Proposals', icon: 'wallet', value: cr(c.submittedTotal), meta: `${c.rows.length - c.waiting.length} of ${c.rows.length} submitted`, tone: c.waiting.length ? 'warning' : undefined },
    { label: 'Gap to draft', icon: 'trend-up', value: pct((c.submittedTotal / c.draftTotal - 1) * 100), meta: amt(c.submittedTotal - c.draftTotal), metaTone: c.submittedTotal > c.draftTotal ? 'danger' : 'success' },
    { label: 'Final for approval', icon: 'check', value: cr(c.finalTotal), meta: `${holds.length} held at the draft` },
    { label: 'Operating surplus', icon: 'bank', value: cr(c.surplus), meta: `Closing cash ${cr(c.closingCash)}`, metaTone: c.cashImpact < 0 ? 'warning' : undefined },
  ];
  const toggle = (id: string) => setHolds(d.id, holds.includes(id) ? holds.filter((x) => x !== id) : [...holds, id]);
  // Rows that need a look first (waiting, above the draft, held); the ones within the draft fold away
  const needsLook = (r: (typeof c.rows)[number]) => r.submitted === undefined || r.gapPct > 3 || r.held;
  const quiet = c.rows.filter((r) => !needsLook(r));
  const shown = showAll ? c.rows : c.rows.filter(needsLook);
  const kaiSays = (r: (typeof c.rows)[number]) =>
    r.submitted === undefined ? 'Not submitted' : r.gapPct > 5 ? `Hold${r.topLine ? ` · ${r.topLine.toLowerCase()}` : ''}` : r.gapPct > 3 ? 'Ask why' : 'Within the draft';
  return (
    <div className={s.stack}>
      <Card>
        <div className={s.panel}>
          <div className={s.head}>
            <span className="body-xs text-tertiary">{originChip(d, st)}</span>
            <h2 className="heading-sm">Consolidate the FY 2027-28 budget</h2>
            <p className={`body-sm text-secondary ${s.row}`}>
              Hold any increase that is not justified, then send to the Chairman.
              <InfoTip label="About the replies">Heads of departments outside the School of Computing have no login in this demo; their replies are simulated.</InfoTip>
            </p>
          </div>
          <Fy28Steps />
          {fin?.decision === 'returned' && <Alert tone="warning" title={`Sent back by ${shortName(lastStep(fin).by)}`}>{lastStep(fin).note}</Alert>}
        </div>
      </Card>
      <KpiCards items={kpis} label="Consolidation" className={bs.kpis5} />
      {!locked && <KaiBrief items={brief} title="KAI checked the proposals" />}
      <Card className={bs.tableCard}>
        <div className={bs.tableHead}>
          <h2 className="heading-sm">Department proposals</h2>
          <span className="body-sm text-secondary">₹ Cr · largest gap first · open a department to see its lines and reasons</span>
        </div>
        <div className={t.wrap}>
          <table className={t.table} aria-label="Department proposals against the draft">
            <thead>
              <tr>
                <th>Department</th>
                <th>Status</th>
                <th className={bs.num}>Draft</th>
                <th className={bs.num}>Proposed</th>
                <th className={bs.num}>Gap</th>
                <th>KAI</th>
                <th>Hold</th>
                <th className={bs.num}>Final</th>
              </tr>
            </thead>
            <tbody>
              {shown.map((r) => (
                <Fragment key={r.dept.id}>
                <tr>
                  <td>
                    <button type="button" className={s.link} aria-expanded={openDept === r.dept.id} onClick={() => setOpenDept(openDept === r.dept.id ? null : r.dept.id)}>
                      {openDept === r.dept.id ? '▾' : '▸'} {r.dept.name}
                    </button>
                    <span className={`body-xs text-tertiary ${s.clip}`}>{person(r.task.holder)}</span>
                  </td>
                  <td>{r.submitted === undefined ? <Badge tone="warning">Waiting</Badge> : <Badge tone="success">Submitted</Badge>}</td>
                  <td className={bs.num}>{amt(r.draft)}</td>
                  <td className={bs.num}>{r.submitted === undefined ? '—' : amt(r.submitted)}</td>
                  <td className={bs.num}>{r.submitted === undefined ? '—' : pct(r.gapPct)}</td>
                  <td className="body-sm">
                    <span className={r.gapPct > 5 && r.submitted !== undefined ? 'text-danger' : 'text-secondary'}>{kaiSays(r)}</span>
                  </td>
                  <td>
                    {r.submitted !== undefined && (
                      <label className={s.hold}>
                        <Checkbox checked={r.held} disabled={locked} onChange={() => toggle(r.dept.id)} aria-label={`Hold ${r.dept.name} at the draft`} />
                      </label>
                    )}
                  </td>
                  <td className={bs.num}>{amt(r.final)}</td>
                </tr>
                {openDept === r.dept.id && (
                  <tr className={s.lines}>
                    <td colSpan={8}>
                      <ProposalLines a={r.task} />
                    </td>
                  </tr>
                )}
                </Fragment>
              ))}
              <tr className={s.total}>
                <td colSpan={2}>All departments</td>
                <td className={bs.num}>{amt(c.draftTotal)}</td>
                <td className={bs.num}>{amt(c.submittedTotal)}</td>
                <td className={bs.num}>{pct((c.submittedTotal / c.draftTotal - 1) * 100)}</td>
                <td colSpan={2} />
                <td className={bs.num}>{amt(c.finalTotal)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        {quiet.length > 0 && (
          <button type="button" className={s.more} onClick={() => setShowAll(!showAll)}>
            {showAll ? 'Show only the ones to look at' : `Show ${quiet.length} within the draft`}
          </button>
        )}
        <div className={s.foot}>
          {approved ? (
            <span className="body-sm text-secondary">Approved · tracked in Financial Intelligence</span>
          ) : pending ? (
            <Badge tone="warning">Sent to the Chairman · waiting for his decision</Badge>
          ) : (
            <>
              <Button
                variant="primary"
                icon="send"
                disabled={c.waiting.length > 0}
                onClick={() => {
                  sendFinal(d.id, role.key);
                  setToast('Sent to Dr. Raghav Menon. It is in his Decisions and on his Home.');
                }}
              >
                {fin?.decision === 'returned' ? 'Send the final budget again' : 'Send the final budget for approval'}
              </Button>
              <span className="body-sm text-secondary">
                {c.waiting.length ? `Waiting for ${c.waiting.length} ${c.waiting.length === 1 ? 'department' : 'departments'}` : `${cr(c.finalTotal)} · surplus ${cr(c.surplus)}`}
              </span>
            </>
          )}
        </div>
      </Card>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}

/* ── HOD · Department budget (own departments only) ── */
function DeptBudget({ inline }: { inline?: boolean } = {}) {
  const st = useAssignments();
  const role = useAdminRole();
  const [p, setP] = useSearchParams();
  const d = draftTask(st);
  const mine = d ? deptTasks(d.id, st).filter((x) => holderIsMe(x.holder, role.key)) : [];
  if (!d || !mine.length)
    return (
      <Card>
        <EmptyState
          icon="wallet"
          title="Your FY 2027-28 lines have not arrived yet"
          body="The Finance Head sends them here and to your Tasks. Your current proposal stays in Budget Planning."
        />
      </Card>
    );
  const pick = mine.find((x) => deptData(x).deptId === p.get('dept')) ?? mine.find((x) => x.status === 'open') ?? mine[0];
  return (
    <div className={s.stack}>
      {mine.length > 1 && (
        <SegmentedControl
          label="Your departments"
          value={deptData(pick).deptId}
          onChange={(id) => {
            const n = new URLSearchParams(p);
            n.set('dept', id);
            setP(n, { replace: true });
          }}
          items={mine.map((x) => ({ id: deptData(x).deptId, label: `${deptById(deptData(x).deptId).name}${x.status === 'done' ? ' · submitted' : ''}` }))}
        />
      )}
      <DeptLines key={pick.id} a={pick} inline={inline} />
    </div>
  );
}

function DeptLines({ a, inline }: { a: Assignment; inline?: boolean }) {
  const st = useAssignments();
  const role = useAdminRole();
  const x = deptData(a);
  const dept = deptById(x.deptId);
  const lines = useMemo(() => linesOf(dept.id), [dept.id]);
  const [fig, setFig] = useState<Record<string, number>>(() => x.submitted ?? x.lines);
  const [note, setNote] = useState('');
  const [noting, setNoting] = useState(false);
  const [why, setWhy] = useState<Record<string, string>>(() => x.reasons ?? {});
  const [toast, setToast] = useState<string | null>(null);
  const fin = finalOf(x.draftId, st);
  const approved = fin?.decision === 'approved';
  const appr = approved && fin ? finalLines(a, finalData(fin)!.holds) : undefined;
  const done = a.status === 'done';
  const shown = done ? (x.submitted ?? fig) : fig;
  const total = sum(Object.values(shown));
  const draft = sum(Object.values(x.lines));
  const last = sum(lines.map((l) => l.approved26));
  const kai = useMemo(() => Object.fromEntries(lines.map((l) => [l.key, kaiLine(l)])), [lines]);
  // Every line changed from Finance's figure carries the HOD's reason
  const needWhy = lines.filter((l) => changed(fig[l.key], x.lines[l.key]) && !(why[l.key] ?? '').trim());
  const nChanged = lines.filter((l) => changed(shown[l.key], x.lines[l.key])).length;
  const status = approved && fin ? `Approved by ${shortName(lastStep(fin).by)}` : fin && !fin.decision ? 'Sent to the Chairman by the Finance Head' : done ? 'Submitted to the Finance Head' : 'With you';
  const kpis: Kpi[] = [
    { label: 'Finance’s lines', icon: 'target', value: amt(draft), meta: `${SCENARIO_LABEL[x.scenario]} · ${pct((draft / last - 1) * 100)} on this year` },
    { label: 'This year', icon: 'calendar', value: amt(last), meta: `Pace ${amt(sum(lines.map(fullYear)))}` },
    { label: 'KAI draft', icon: 'sparkles', value: amt(sum(Object.values(kai))), meta: 'Budget or pace + 6%' },
    { label: done ? 'Submitted' : 'Your proposal', icon: 'wallet', value: amt(total), meta: `${pct((total / draft - 1) * 100)} vs Finance`, metaTone: total > draft * 1.03 ? 'warning' : undefined },
    ...(appr ? [{ label: 'Approved', icon: 'check', value: amt(sum(Object.values(appr))), meta: 'FY 2027-28 · by the Chairman', tone: 'success' } as Kpi] : []),
  ];
  return (
    <>
      {inline ? null : <Card>
        <div className={s.panel}>
          <div className={s.spread}>
            <div className={s.head}>
              <span className="body-xs text-tertiary">{originChip(a, st)}</span>
              <h2 className="heading-sm">{dept.name} · FY 2027-28 budget</h2>
              <p className="body-sm text-secondary">Adjust your lines and submit · due 15 Jan 2027</p>
            </div>
            <Badge tone={approved ? 'success' : done ? 'info' : 'warning'}>{status}</Badge>
          </div>
 <Fy28Steps />
        </div>
      </Card>}
      <KpiCards items={kpis} label="Department budget" className={kpis.length === 5 ? bs.kpis5 : s.kpis4} />
      <Card className={bs.tableCard}>
        <div className={bs.tableHead}>
          <h2 className="heading-sm">Lines</h2>
          <span className="body-sm text-secondary">{done ? 'Submitted figures' : 'Your proposal in ₹ lakh'}</span>
        </div>
        <div className={t.wrap}>
          <table className={t.table} aria-label={`${dept.name} budget lines`}>
            <thead>
              <tr>
                <th>Line</th>
                <th className={bs.num}>2026-27 budget</th>
                <th className={bs.num}>2026-27 pace</th>
                <th className={bs.num}>Finance’s line</th>
                <th className={bs.num}>KAI draft</th>
                <th className={bs.num}>Your proposal</th>
                <th>Reason for the change</th>
                {appr && <th className={bs.num}>Approved</th>}
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => (
                <tr key={l.key}>
                  <td>
                    <span className="label-md">{l.name}</span>
                    <br />
                    <span className="body-xs text-secondary">{l.head}</span>
                  </td>
                  <td className={bs.num}>{amt(l.approved26)}</td>
                  <td className={bs.num}>
                    <span className={fullYear(l) > l.approved26 ? 'text-danger' : undefined}>{amt(fullYear(l))}</span>
                  </td>
                  <td className={bs.num}>{amt(x.lines[l.key])}</td>
                  <td className={bs.num}>{amt(kai[l.key])}</td>
                  <td className={bs.num}>
                    {done || role.key !== 'dept' ? (
                      amt(shown[l.key])
                    ) : (
                      <input
                        className={bs.lakh}
                        type="number"
                        min={0}
                        step={0.5}
                        aria-label={`${l.name}, ₹ lakh`}
                        value={Number((fig[l.key] * 100).toFixed(1))}
                        onChange={(e) => setFig({ ...fig, [l.key]: Math.max(0, Number(e.target.value) / 100) })}
                      />
                    )}
                  </td>
                  <td className="body-sm">
                    {done || role.key !== 'dept' ? (
                      <span className="text-secondary">{changed(shown[l.key], x.lines[l.key]) ? (x.reasons?.[l.key] ?? '—') : 'No change'}</span>
                    ) : changed(fig[l.key], x.lines[l.key]) ? (
                      <input className={s.why} type="text" aria-label={`Reason for ${l.name}`} placeholder="Why this line changes" value={why[l.key] ?? ''} onChange={(e) => setWhy({ ...why, [l.key]: e.target.value })} />
                    ) : (
                      <span className="text-tertiary">No change</span>
                    )}
                  </td>
                  {appr && <td className={bs.num}>{amt(appr[l.key])}</td>}
                </tr>
              ))}
              <tr className={s.total}>
                <td>Total</td>
                <td className={bs.num}>{amt(last)}</td>
                <td className={bs.num}>{amt(sum(lines.map(fullYear)))}</td>
                <td className={bs.num}>{amt(draft)}</td>
                <td className={bs.num}>{amt(sum(Object.values(kai)))}</td>
                <td className={bs.num}>{amt(total)}</td>
                <td className="body-sm text-secondary">{nChanged ? `${nChanged} ${nChanged === 1 ? 'line' : 'lines'} changed` : 'As Finance sent'}</td>
                {appr && <td className={bs.num}>{amt(sum(Object.values(appr)))}</td>}
              </tr>
            </tbody>
          </table>
        </div>
        {!done && role.key === 'dept' && (
          <div className={s.foot}>
            {noting && <textarea className={s.note} aria-label="Note to the Finance Head" placeholder="For example, why lab equipment is higher" value={note} onChange={(e) => setNote(e.target.value)} />}
            <Button
              variant="primary"
              icon="send"
              disabled={needWhy.length > 0}
              onClick={() => {
                submitDept(a.id, fig, role.key, note, why);
                setToast(`Submitted to Ms. Priya Nair: ${amt(total)}. It is in her Consolidate and Tasks.`);
              }}
            >
              Submit to the Finance Head
            </Button>
            <Button
              variant="ai"
              onClick={() => {
                setFig(kai);
                setWhy(Object.fromEntries(lines.filter((l) => changed(kai[l.key], x.lines[l.key])).map((l) => [l.key, why[l.key] || (kai[l.key] > x.lines[l.key] ? 'This year’s spend pace plus 6% (KAI)' : 'Below Finance’s line at this year’s pace (KAI)')])));
              }}
            >
              Use KAI’s draft
            </Button>
            {!noting && (
              <button type="button" className={s.link} onClick={() => setNoting(true)}>
                Add a note
              </button>
            )}
            {needWhy.length > 0 && <span className="body-xs text-secondary">Give a reason for {needWhy.length === 1 ? needWhy[0].name : `${needWhy.length} changed lines`}</span>}
          </div>
        )}
      </Card>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </>
  );
}

/* ── Chairman and VC · FY 2027-28 overview ── */
function ChairOverview() {
  const st = useAssignments();
  const role = useAdminRole();
  const d = draftTask(st);
  const dd = draftOf(d);
  if (!d || !dd) return <NoDraft forChair={role.key === 'super'} />;
  const fin = finalOf(d.id, st);
  const c = dd.sent ? consolidate(d.id, st) : undefined;
  const snap = dd.scen[dd.sent ?? dd.chosen]!;
  const tr = tracking(st);
  const fd = finalData(fin);
  return (
    <div className={s.stack}>
      <Card>
        <div className={s.panel}>
          <div className={s.spread}>
            <div className={s.head}>
              <span className="body-xs text-tertiary">{fin ? originChip(fin, st) : originChip(d, st)}</span>
              <h2 className="heading-sm">FY 2027-28 budget</h2>
              <p className="body-sm text-secondary">
                {SCENARIO_LABEL[dd.chosen]} scenario · with Finance since {day(d.steps[0].at)}
              </p>
            </div>
            {fin && !fin.decision && role.key === 'super' ? (
              <span className={s.row}>
                <Button variant="primary" icon="check" onClick={() => decide(fin.id, role.key, 'approved')}>
                  Approve the budget
                </Button>
                <Button variant="secondary" to={`/admin/assigned/${fin.id}`}>
                  Review in Decisions
                </Button>
              </span>
            ) : fin?.decision === 'approved' && role.key === 'super' ? (
              <Button variant="secondary" to="/admin/chair/finance" icon="arrow-right">
                Track in Financial Intelligence
              </Button>
            ) : null}
          </div>
          <Fy28Steps />
          {fin && !fin.decision && <Alert tone="info" title="Sent by Ms. Priya Nair, Finance Head">{`${fin.recommend ?? ''} ${fin.impact ?? ''}`}</Alert>}
        </div>
      </Card>
      {c && (
        <KpiCards
          label="FY 2027-28 totals"
          className={bs.kpis5}
          items={[
            { label: 'Chairman’s draft', icon: 'target', value: cr(c.draftTotal), meta: 'Department lines' },
            { label: 'Proposals', icon: 'wallet', value: cr(c.submittedTotal), meta: `${c.rows.length - c.waiting.length} of ${c.rows.length} submitted` },
            { label: 'Final', icon: 'check', value: cr(fd ? fd.finalTotal : c.finalTotal), meta: fin?.decision === 'approved' ? 'Approved' : 'Consolidated', tone: fin?.decision === 'approved' ? 'success' : undefined },
            { label: 'Operating surplus', icon: 'bank', value: cr(fd ? fd.surplus : c.surplus), meta: `Draft ${cr(snap.group.surplus)}` },
            { label: 'Closing cash', icon: 'calendar', value: cr(fd ? fd.closingCash : c.closingCash), meta: 'At 31 Mar 2028' },
          ]}
        />
      )}
      {tr ? <Fy28TrackTable /> : <InstTable snap={snap} />}
    </div>
  );
}

export function Fy28Tab() {
  const role = useAdminRole();
  if (role.key === 'finance') return <FinanceDraft />;
  if (role.key === 'dept') return <DeptBudget />;
  return <ChairOverview />;
}

/* ── Tasks: the journey on each of its tasks ── */
export const isFy28Task = (a: Assignment) => !!(a.data as { fy28?: string } | undefined)?.fy28 || a.itemId === ENVELOPE_ITEM;
/** The department proposal and the Finance Head's draft are answered with figures here, not a free-text reply */
export const fy28ReplacesReply = (a: Assignment) => a.itemId === ENVELOPE_ITEM || ['dept', 'draft'].includes((a.data as { fy28?: string } | undefined)?.fy28 ?? '');
export function Fy28TaskPanel({ a }: { a: Assignment }) {
  const role = useAdminRole();
  const st = useAssignments();
  const kind = a.itemId === ENVELOPE_ITEM ? 'envelope' : (a.data as { fy28: string }).fy28;
  // The HOD proposes his lines right here: on his department task, or on the envelope task once Finance has sent them
  if (role.key === 'dept' && (kind === 'envelope' || (kind === 'dept' && holderIsMe(a.holder, role.key)))) {
    const d = draftTask(st);
    const mine = d ? deptTasks(d.id, st).filter((x) => holderIsMe(x.holder, role.key)) : [];
    return (
      <Card>
        <div className={s.panel}>
          <h2 className="heading-sm">FY 2027-28 budget · your lines</h2>
          <Fy28Steps />
          {kind === 'dept' ? (
            <DeptLines key={a.id} a={a} inline />
          ) : mine.length ? (
            <DeptBudget inline />
          ) : (
            <p className="body-sm text-secondary">The Finance Head sends each department its lines from the Chairman’s draft. They appear here to propose line by line.</p>
          )}
        </div>
      </Card>
    );
  }
  const dd = kind === 'draft' ? draftOf(a) : undefined;
  const fin = role.key === 'finance';
  const cta =
    kind === 'dept'
      ? { label: role.key === 'dept' ? 'Open department budget' : 'See the proposals', to: fin ? '/admin/budget?tab=consolidate' : `/admin/budget?tab=fy28&dept=${deptData(a).deptId}` }
      : kind === 'draft'
        ? fin
          ? dd?.sent
            ? { label: 'Open Consolidate', to: '/admin/budget?tab=consolidate' }
            : { label: 'Open the FY 2027-28 budget', to: '/admin/budget?tab=fy28' }
          : { label: 'See the FY 2027-28 budget', to: '/admin/budget?tab=fy28' }
        : { label: fin ? 'Open Consolidate' : 'See the consolidated budget', to: fin ? '/admin/budget?tab=consolidate' : '/admin/budget?tab=fy28' };
  return (
    <Card>
      <div className={s.panel}>
        <div className={s.spread}>
          <h2 className="heading-sm">FY 2027-28 budget</h2>
          <Button variant="secondary" icon="arrow-right" to={cta.to}>
            {cta.label}
          </Button>
        </div>
        <Fy28Steps />
      </div>
    </Card>
  );
}

/* ── Financial Intelligence: the approved budget against KAI's forecast ── */
function Fy28TrackTable() {
  const st = useAssignments();
  const tr = tracking(st);
  if (!tr) return null;
  const v = (a: number, b: number) => `${a - b >= 0 ? '+' : '−'}${Math.abs(a - b).toFixed(2)}`;
  return (
    <Card className={bs.tableCard}>
      <div className={bs.tableHead}>
        <h2 className="heading-sm">FY 2027-28 approved budget against KAI’s forecast</h2>
        <span className={`body-sm text-secondary ${s.row}`}>
          Approved {day(tr.at)} · ₹ Cr
          <InfoTip label="About the forecast">{`Approved by ${shortName(tr.by)}. KAI re-forecasts every Monday from intake, collections and spend pace.`}</InfoTip>
        </span>
      </div>
      <div className={t.wrap}>
        <table className={t.table} aria-label="FY 2027-28 budget against forecast">
          <thead>
            <tr>
              <th>Institution</th>
              <th className={bs.num}>Income budget</th>
              <th className={bs.num}>Forecast</th>
              <th className={bs.num}>Spend budget</th>
              <th className={bs.num}>Forecast</th>
              <th className={bs.num}>Surplus budget</th>
              <th className={bs.num}>Forecast</th>
              <th className={bs.num}>Variance</th>
            </tr>
          </thead>
          <tbody>
            {tr.rows.map((r) => (
              <tr key={r.id}>
                <td className={s.nowrap}>{r.name}</td>
                <td className={bs.num}>{r.income.toFixed(2)}</td>
                <td className={bs.num}>{r.fIncome.toFixed(2)}</td>
                <td className={bs.num}>{r.spend.toFixed(2)}</td>
                <td className={bs.num}>{r.fSpend.toFixed(2)}</td>
                <td className={bs.num}>{r.surplus.toFixed(2)}</td>
                <td className={bs.num}>{r.fSurplus.toFixed(2)}</td>
                <td className={bs.num}>
                  <span className={s.row} style={{ justifyContent: 'flex-end' }}>
                    <span className={r.fSurplus < r.surplus ? 'text-danger' : 'text-success'}>{v(r.fSurplus, r.surplus)}</span>
                    <InfoTip label={`Why, ${r.name}`} size={14}>
                      {r.why}
                    </InfoTip>
                  </span>
                </td>
              </tr>
            ))}
            <tr className={s.total}>
              <td className={s.nowrap}>Ken42 Group</td>
              <td className={bs.num}>{tr.group.income.toFixed(2)}</td>
              <td className={bs.num}>{tr.group.fIncome.toFixed(2)}</td>
              <td className={bs.num}>{tr.group.spend.toFixed(2)}</td>
              <td className={bs.num}>{tr.group.fSpend.toFixed(2)}</td>
              <td className={bs.num}>{tr.group.surplus.toFixed(2)}</td>
              <td className={bs.num}>{tr.group.fSurplus.toFixed(2)}</td>
              <td className={bs.num}>
                <span className={tr.group.fSurplus < tr.group.surplus ? 'text-danger' : 'text-success'}>{v(tr.group.fSurplus, tr.group.surplus)}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/** Shown on the Chairman's Financial Intelligence page (Rubina's Finance(), through a D hook) */
export function Fy28Tracker() {
  const st = useAssignments();
  const d = draftTask(st);
  if (!d) return null;
  return (
    <div className={s.stack}>
      {tracking(st) ? (
        <Fy28TrackTable />
      ) : (
        <Card>
          <div className={s.panel}>
            <div className={s.spread}>
              <h2 className="heading-sm">FY 2027-28 budget · in progress</h2>
              <Button size="sm" variant="secondary" to="/admin/budget?tab=fy28">
                Open
              </Button>
            </div>
            <Fy28Steps />
          </div>
        </Card>
      )}
    </div>
  );
}
