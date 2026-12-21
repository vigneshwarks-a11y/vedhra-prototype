import { DEPTS, LINES, type Dept, type Line } from '@/data/admin/budget.sample';
import { CAMPUS } from '@/data/admin/group.sample';
import { assignmentsNow, childrenOf, complete, decisionOf, holderIsMe, save, sendUp, setProgress, type Assignment } from '@/screens/admin/assign/assignStore';

/**
 * Journey 2 · FY 2027-28 budget (overall user flow, section C), all through the shared work model:
 * Chairman's draft (Agentic Tasks) → Finance Head's task → one task per department head → HODs submit → Finance
 * consolidates → sent up to the Chairman → approved → Financial Intelligence tracks it against KAI's forecast.
 * Figures are ₹ Cr (SAMPLE). Department lines are this year's approved lines grown by their institution's spend growth
 * in the Chairman's draft, so the department, institution and group figures agree on every screen.
 */
export const TOPIC = 'FY 2027-28 budget';
export type ScenarioKey = 'conservative' | 'base' | 'aggressive' | 'custom';
export const SCENARIO_LABEL: Record<ScenarioKey, string> = { conservative: 'Conservative', base: 'Base', aggressive: 'Aggressive', custom: 'Chairman’s figures' };
export type InstSnap = { id: string; name: string; students: number; income: number; opex: number; capex: number; surplus: number; base: number; growth: number };
export type Snap = {
  params: Record<string, number>;
  insts: InstSnap[];
  group: { income: number; opex: number; capex: number; surplus: number; margin: number; closingCash: number };
};
export type DraftData = { fy28: 'draft'; taskId: string; how: 'approved' | 'delegated'; chosen: ScenarioKey; scen: Partial<Record<ScenarioKey, Snap>>; sent?: ScenarioKey; sentAt?: number; holds?: string[] };
export type DeptData = { fy28: 'dept'; draftId: string; deptId: string; scenario: ScenarioKey; lines: Record<string, number>; submitted?: Record<string, number>; note?: string; simulated?: boolean;
  /** The HOD's reason for each line changed from Finance's figure */
  reasons?: Record<string, string> };
export type FinalData = { fy28: 'final'; draftId: string; scenario: ScenarioKey; final: Record<string, number>; draftTotal: number; submittedTotal: number; finalTotal: number; surplus: number; closingCash: number; holds: string[] };

/** Budgeting's institution ids → the group's (Rubina's cockpit) ids */
export const GROUP_INST: Record<string, string> = { ku: 'ku', ksd: 'sod', kol: 'onl' };

type St = Record<string, Assignment>;
const all = (st: St) => Object.values(st);
const newest = (xs: Assignment[]) => xs.sort((a, b) => b.steps[0].at - a.steps[0].at)[0];

/** Finance Head's task with the Chairman's draft (the latest, if the agent ran more than once) */
export const draftTask = (st: St = assignmentsNow()) => newest(all(st).filter((a) => (a.data as DraftData | undefined)?.fy28 === 'draft'));
export const draftOf = (a?: Assignment) => a?.data as DraftData | undefined;
export const deptTasks = (draftId: string, st: St = assignmentsNow()) => childrenOf(draftId, st).filter((a) => (a.data as DeptData | undefined)?.fy28 === 'dept');
export const deptData = (a: Assignment) => a.data as DeptData;
export const finalItemId = (draftId: string) => `fy28-final-${draftId}`;
export const finalOf = (draftId: string, st: St = assignmentsNow()) => decisionOf(finalItemId(draftId), st);
export const finalData = (a?: Assignment) => a?.data as FinalData | undefined;

export function stageOf(st: St = assignmentsNow()) {
  const d = draftTask(st);
  if (!d) return { step: 0, label: 'Not started' } as const;
  const dd = draftOf(d)!;
  const fin = finalOf(d.id, st);
  if (fin?.decision === 'approved') return { step: 5, label: 'Approved', by: fin.steps[fin.steps.length - 1].by, at: fin.steps[fin.steps.length - 1].at } as const;
  if (fin && !fin.decision) return { step: 4, label: 'Sent to the Chairman for approval' } as const;
  if (fin?.decision === 'returned') return { step: 3, label: 'Sent back by the Chairman', note: fin.steps[fin.steps.length - 1].note } as const;
  if (dd.sent) {
    const ts = deptTasks(d.id, st);
    return { step: ts.every((t) => t.status === 'done') ? 3 : 2, label: `${ts.filter((t) => t.status === 'done').length} of ${ts.length} departments submitted` } as const;
  }
  return { step: 1, label: 'With the Finance Head' } as const;
}

/* ── figures ── */
const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};
const rnd = (k: string) => (hash(k) % 10000) / 10000;
export const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
export const deptById = (id: string) => DEPTS.find((d) => d.id === id)!;
export const linesOf = (deptId: string) => LINES.filter((l) => l.deptId === deptId);

/** Spend growth on this year for a department's institution in a scenario */
export function growthFor(snap: Snap, d: Dept) {
  return snap.insts.find((i) => i.id === GROUP_INST[d.instId])?.growth ?? 0;
}
/** The Chairman's draft figure for each of a department's lines */
export function draftLines(snap: Snap, deptId: string): Record<string, number> {
  const g = growthFor(snap, deptById(deptId));
  return Object.fromEntries(linesOf(deptId).map((l) => [l.key, l.approved26 * (1 + g)]));
}
/** This year's spend for the full year, from the pace so far (8 of 12 months) */
export const fullYear = (l: Line) => (l.actual26 / 8) * 12;
/** KAI's draft for the HOD: this year's budget or spend pace, whichever is higher, plus 6% (same rule as Budget Planning) */
export const kaiLine = (l: Line) => Math.max(l.approved26, fullYear(l)) * 1.06;

/** A line changed by more than 1% from Finance's figure needs a reason */
export const changed = (proposed: number, draft: number) => Math.abs(proposed - draft) > draft * 0.01;
/** Reasons the simulated heads give for their changes */
function simulatedReasons(lines: Record<string, number>, sub: Record<string, number>) {
  return Object.fromEntries(
    Object.keys(sub)
      .filter((k) => changed(sub[k], lines[k]))
      .map((k) => {
        const l = LINES.find((x) => x.key === k)!;
        return [k, sub[k] > lines[k] ? (l.kind === 'Capital' ? 'Equipment for the added sections next year' : 'Higher intake next year') : 'Lower spend expected next year'];
      }),
  );
}
/** Departments without a login reply with realistic figures: most near the draft, a few asking for more on labs */
function simulated(lines: Record<string, number>, deptId: string) {
  return Object.fromEntries(
    Object.entries(lines).map(([k, v]) => {
      const l = LINES.find((x) => x.key === k)!;
      const up = l.kind === 'Capital' && rnd(`${deptId}up`) > 0.55 ? 0.12 + rnd(`${k}c`) * 0.16 : 0;
      return [k, v * (0.985 + rnd(`${k}s`) * 0.05 + up)];
    }),
  );
}

function patch(id: string, fn: (a: Assignment) => Partial<Assignment>) {
  const st = assignmentsNow();
  const a = st[id];
  if (!a) return;
  save({ ...st, [id]: { ...a, ...fn(a) } });
}
/** Finance holds departments at the draft figure */
export const setHolds = (draftId: string, holds: string[]) => patch(draftId, (a) => ({ data: { ...a.data, holds } }));

/**
 * Finance sends each department its lines: one task per department head (holder 'dept:<id>'). The School of Computing's
 * departments go to Dr. Suresh Rao, who has a login; the other heads have none in this demo, so their replies are
 * simulated straight away with realistic figures.
 */
export function sendLines(draftId: string, scenario: ScenarioKey, by: string) {
  const st = assignmentsNow();
  const d = st[draftId];
  const dd = draftOf(d)!;
  const snap = dd.scen[scenario]!;
  const at = Date.now();
  const next: St = { ...st };
  const due = new Date(2027, 0, 15).getTime();
  let done = 0;
  for (const dept of DEPTS) {
    const lines = draftLines(snap, dept.id);
    const total = sum(Object.values(lines));
    const login = dept.schoolId === 'computing';
    const id = `${draftId}-fy28-${dept.id}-${at.toString(36)}`;
    const holder = `dept:${dept.id}`;
    const base: Assignment = {
      id,
      itemId: `fy28-dept-${dept.id}`,
      parentId: draftId,
      title: `Propose the FY 2027-28 budget for ${dept.name}`,
      area: 'Budget',
      topic: TOPIC,
      kind: 'task',
      happened: `The Finance Head sent your lines from the Chairman’s ${SCENARIO_LABEL[scenario].toLowerCase()} draft: ${(total).toFixed(2)} Cr across ${Object.keys(lines).length} lines.`,
      recommend: 'Check each line against this year’s spend and KAI’s draft, adjust what changes next year, then submit to the Finance Head.',
      link: `/admin/budget?tab=fy28&dept=${dept.id}`,
      holder,
      status: 'open',
      due,
      metric: { label: 'Proposal submitted', baseline: 0, target: 1, current: 0 },
      steps: [{ by, to: holder, what: 'Assigned', note: 'Your lines for FY 2027-28. Submit by 15 Jan.', at }],
      data: { fy28: 'dept', draftId, deptId: dept.id, scenario, lines } satisfies DeptData,
    };
    if (login) next[id] = base;
    else {
      const sub = simulated(lines, dept.id);
      const t = sum(Object.values(sub));
      const note = `Submitted ${t.toFixed(2)} Cr (${(((t - total) / total) * 100).toFixed(1)}% on the draft).`;
      next[id] = { ...base, status: 'done', metric: { ...base.metric!, current: 1 }, data: { ...(base.data as DeptData), submitted: sub, reasons: simulatedReasons(lines, sub), simulated: true, note }, steps: [...base.steps, { by: holder, what: 'Done', note, at: at + 1 }] };
      done++;
    }
  }
  next[draftId] = {
    ...d,
    link: '/admin/budget?tab=consolidate',
    metric: { label: 'Departments submitted', baseline: 0, target: DEPTS.length, current: done },
    data: { ...dd, sent: scenario, sentAt: at },
    steps: [...d.steps, { by, to: 'dept', what: 'Passed', note: `Sent each of the ${DEPTS.length} departments its lines (${SCENARIO_LABEL[scenario]} scenario)`, at }],
  };
  save(next);
}

/** The HOD submits a department's proposal back to the Finance Head */
export function submitDept(id: string, figures: Record<string, number>, by: string, note?: string, reasons: Record<string, string> = {}) {
  const a = assignmentsNow()[id];
  const dd = deptData(a);
  const t = sum(Object.values(figures));
  const draft = sum(Object.values(dd.lines));
  const why = Object.fromEntries(Object.entries(reasons).filter(([k, v]) => v.trim() && changed(figures[k], dd.lines[k])).map(([k, v]) => [k, v.trim()]));
  const n = Object.keys(why).length;
  const reply = `Submitted ${t.toFixed(2)} Cr (${(((t - draft) / draft) * 100).toFixed(1)}% on the draft)${n ? `, ${n} ${n === 1 ? 'line' : 'lines'} changed with reasons` : ''}.${note?.trim() ? ` ${note.trim()}` : ''}`;
  patch(id, (x) => ({ data: { ...x.data, submitted: figures, reasons: why, note: reply } }));
  setProgress(id, 1, by, 'Proposal submitted');
  complete(id, by, reply);
  // The Finance Head's "Departments submitted" is a count of submitted proposals (task completion), set as a count
  const draft0 = assignmentsNow()[dd.draftId];
  if (draft0?.metric) {
    const n = deptTasks(dd.draftId).filter((x) => x.status === 'done').length;
    if (draft0.metric.current !== n) save({ ...assignmentsNow(), [draft0.id]: { ...draft0, metric: { ...draft0.metric, current: n } } });
  }
  // The HOD's "plan within the approved envelope" task closes once all his departments have submitted
  const st = assignmentsNow();
  const mine = deptTasks(dd.draftId, st).filter((x) => holderIsMe(x.holder, by));
  const env = Object.values(st).find((x) => x.itemId === ENVELOPE_ITEM && x.status === 'open' && holderIsMe(x.holder, by));
  if (env && mine.length && mine.every((x) => x.status === 'done')) complete(env.id, by, `Proposals for ${mine.length} departments submitted to the Finance Head line by line.`);
}
/** The HOD's task when the Chairman approves the institutional budget (Chair.tsx onBudgetApproved) */
export const ENVELOPE_ITEM = 'budget-envelope-dept';

/**
 * The consolidated budget waiting for the Chairman, as a card for Decisions & Approvals (/admin/chair/decisions) and the
 * cockpit's decisions list. Opening it goes to the approval in Tasks, where Approve and Send back are.
 */
export function fy28Decision(st: St = assignmentsNow()) {
  const d = draftTask(st);
  if (!d) return undefined;
  const fin = finalOf(d.id, st);
  if (!fin) return undefined;
  const fd = finalData(fin)!;
  const n = deptTasks(d.id, st).length;
  const last = fin.steps[fin.steps.length - 1];
  const day = (t: number) => new Date(t).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  return {
    id: `fy28-${fin.id}`,
    to: `/admin/assigned/${fin.id}`,
    kind: 'Budget',
    title: `2027-28 budget: ${n} ${n === 1 ? 'proposal' : 'proposals'} ${fin.decision === 'approved' ? 'approved' : fin.decision === 'returned' ? 'sent back' : 'ready for approval'}`,
    summary: `${fin.happened ?? ''} ${fin.recommend ?? ''}`.trim(),
    amount: fd.finalTotal,
    inst: 'group',
    from: 'Ms. Priya Nair, Finance Head',
    kai: fd.holds.length ? `Approve, with ${fd.holds.length} departments held at the draft` : 'Approve',
    urgency: 2,
    deadline: day(fin.due),
    status: fin.decision === 'approved' ? 'approved' : fin.decision === 'returned' ? 'returned' : 'pending',
    statusLabel: fin.decision === 'approved' ? `Approved · ${day(last.at)}` : fin.decision === 'returned' ? 'Sent back' : undefined,
    finId: fin.id,
    sentAt: fin.steps[0].at,
  };
}

/** Consolidation: draft, submitted and final figures per department */
export function consolidate(draftId: string, st: St = assignmentsNow()) {
  const d = st[draftId];
  const dd = draftOf(d)!;
  const holds = new Set(dd.holds ?? []);
  const rows = deptTasks(draftId, st).map((t) => {
    const x = deptData(t);
    const dept = deptById(x.deptId);
    const draft = sum(Object.values(x.lines));
    const submitted = x.submitted ? sum(Object.values(x.submitted)) : undefined;
    const held = holds.has(x.deptId);
    const final = submitted === undefined ? draft : held ? draft : submitted;
    const gap = submitted === undefined ? 0 : submitted - draft;
    // Biggest line above the draft, for KAI's note
    const top = x.submitted ? Object.entries(x.submitted).map(([k, v]) => ({ k, d: v - x.lines[k] })).sort((p, q) => q.d - p.d)[0] : undefined;
    return { task: t, dept, draft, submitted, final, gap, gapPct: (gap / draft) * 100, held, topLine: top && top.d > 0 ? LINES.find((l) => l.key === top.k)!.name : undefined };
  });
  rows.sort((a, b) => (a.submitted === undefined ? -1 : 0) - (b.submitted === undefined ? -1 : 0) || b.gapPct - a.gapPct);
  const snap = dd.scen[dd.sent ?? dd.chosen]!;
  const draftTotal = sum(rows.map((r) => r.draft));
  const submittedTotal = sum(rows.map((r) => r.submitted ?? r.draft));
  const finalTotal = sum(rows.map((r) => r.final));
  const delta = finalTotal - draftTotal;
  return {
    rows,
    snap,
    draftTotal,
    submittedTotal,
    finalTotal,
    waiting: rows.filter((r) => r.submitted === undefined),
    flagged: rows.filter((r) => r.submitted !== undefined && r.gapPct > 3),
    surplus: snap.group.surplus - delta,
    closingCash: snap.group.closingCash - delta,
    cashImpact: -delta,
  };
}
/** Final figure for each line of a department (held at the draft, or as submitted) */
export function finalLines(t: Assignment, holds: string[]) {
  const x = deptData(t);
  return holds.includes(x.deptId) || !x.submitted ? x.lines : x.submitted;
}

/** KAI's suggestion: hold departments more than 5% above the draft at the draft */
export const kaiHolds = (c: ReturnType<typeof consolidate>) => c.rows.filter((r) => r.submitted !== undefined && r.gapPct > 5).map((r) => r.dept.id);

/** Finance sends the consolidated budget up to the Chairman (Decisions) */
export function sendFinal(draftId: string, by: string, note?: string) {
  const st = assignmentsNow();
  const c = consolidate(draftId, st);
  const dd = draftOf(st[draftId])!;
  const final = Object.fromEntries(c.rows.map((r) => [r.dept.id, r.final]));
  sendUp(
    {
      itemId: finalItemId(draftId),
      title: 'Approve the FY 2027-28 budget',
      area: 'Budget',
      topic: TOPIC,
      happened: `All ${c.rows.length} departments submitted. Proposals came to ${c.submittedTotal.toFixed(2)} Cr against your draft’s ${c.draftTotal.toFixed(2)} Cr.`,
      recommend: `Approve ${c.finalTotal.toFixed(2)} Cr for department budgets${dd.holds?.length ? `, with ${dd.holds.length} departments held at the draft` : ''}.`,
      impact: `Operating surplus ${c.surplus.toFixed(2)} Cr · closing cash ${c.closingCash.toFixed(2)} Cr at 31 Mar 2028`,
      link: '/admin/budget?tab=fy28',
      data: { fy28: 'final', draftId, scenario: dd.sent ?? dd.chosen, final, draftTotal: c.draftTotal, submittedTotal: c.submittedTotal, finalTotal: c.finalTotal, surplus: c.surplus, closingCash: c.closingCash, holds: dd.holds ?? [] } satisfies FinalData,
    },
    by,
    'super',
    note,
  );
  const d = assignmentsNow()[draftId];
  if (d.status === 'open') complete(draftId, by, `Consolidated and sent to the Chairman for approval: ${c.finalTotal.toFixed(2)} Cr.`);
}

/** Approved figure per line, once the Chairman has approved (for Budget Planning and the HOD) */
export function approvedLine(key: string, st: St = assignmentsNow()): number | undefined {
  const d = draftTask(st);
  if (!d || finalOf(d.id, st)?.decision !== 'approved') return undefined;
  const holds = finalData(finalOf(d.id, st))!.holds;
  const deptId = key.split(':')[0];
  const t = deptTasks(d.id, st).find((x) => deptData(x).deptId === deptId);
  return t ? finalLines(t, holds)[key] : undefined;
}
/** A department's submitted figure for a line in this journey, if any */
export function submittedLine(key: string, st: St = assignmentsNow()): number | undefined {
  const d = draftTask(st);
  if (!d) return undefined;
  const t = deptTasks(d.id, st).find((x) => deptData(x).deptId === key.split(':')[0]);
  return t ? deptData(t).submitted?.[key] : undefined;
}
export const isApproved = (st: St = assignmentsNow()) => stageOf(st).step === 5;

/** Approved FY 2027-28 by institution, and KAI's current forecast against it (Financial Intelligence) */
const FORECAST: Record<string, { income: number; spend: number; why: string }> = {
  ku: { income: 0.988, spend: 1.006, why: 'MBA applications 20 points below last year; salary increments as planned' },
  sod: { income: 0.975, spend: 0.996, why: 'B.Des fill at 45.6% against 71% last year' },
  onl: { income: 0.94, spend: 1.0, why: 'Online collections at 80.4% of amounts due and falling for three quarters' },
};
export function tracking(st: St = assignmentsNow()) {
  const d = draftTask(st);
  if (!d) return undefined;
  const fin = finalOf(d.id, st);
  if (fin?.decision !== 'approved') return undefined;
  const fd = finalData(fin)!;
  const snap = draftOf(d)!.scen[fd.scenario]!;
  const ts = deptTasks(d.id, st);
  const rows = snap.insts.map((i) => {
    const mine = ts.filter((t) => GROUP_INST[deptById(deptData(t).deptId).instId] === i.id);
    const delta = sum(mine.map((t) => fd.final[deptData(t).deptId] - sum(Object.values(deptData(t).lines))));
    const spend = i.opex + i.capex + delta;
    const surplus = i.surplus - delta;
    const f = FORECAST[i.id] ?? { income: 1, spend: 1, why: '' };
    const fIncome = i.income * f.income;
    const fSpend = spend * f.spend;
    const fSurplus = surplus + (fIncome - i.income) - (fSpend - spend);
    return { id: i.id, name: i.name, income: i.income, fIncome, spend, fSpend, surplus, fSurplus, why: f.why };
  });
  const T = (k: keyof (typeof rows)[number]) => sum(rows.map((r) => r[k] as number));
  return { rows, group: { income: T('income'), fIncome: T('fIncome'), spend: T('spend'), fSpend: T('fSpend'), surplus: T('surplus'), fSurplus: T('fSurplus') }, by: fin.steps[fin.steps.length - 1].by, at: fin.steps[fin.steps.length - 1].at, fd };
}

/* ── from the Chairman's budget agent (Agentic Tasks) ── */
/* eslint-disable @typescript-eslint/no-explicit-any */
/** This year's spend budget per group institution (campus budgets: the same ₹75.8 Cr as Budgeting's heads) */
const baseOf = (instId: string) => sum((CAMPUS as any[]).filter((c) => c.inst === instId).map((c) => c.budget.budget));
export function snapOf(m: any): Snap {
  const insts: InstSnap[] = m.insts.map((i: any) => {
    const base = baseOf(i.id);
    return { id: i.id, name: i.name, students: i.students, income: i.income, opex: i.opex, capex: i.capex, surplus: i.surplus, base, growth: (i.opex + i.capex) / base - 1 };
  });
  const g = m.group;
  return { params: m.p, insts, group: { income: g.income, opex: g.opex, capex: g.capex, surplus: g.surplus, margin: g.margin, closingCash: g.closingCash } };
}
/**
 * The Chairman approved the draft or delegated it to the Finance Head: Rubina's engine has just put a task in the
 * Finance Head's Tasks (sendOut). Attach the draft to it (scenarios, by institution) and point it at the FY 2027-28 screen.
 */
export function attachDraft(taskId: string, how: 'approved' | 'delegated', model: any, scenarios: Record<string, any>) {
  const st = assignmentsNow();
  const a = all(st).find((x) => x.itemId === `ag-${taskId}-finance` && !x.parentId);
  if (!a) return;
  const scen: Partial<Record<ScenarioKey, Snap>> = {};
  for (const k of ['conservative', 'base', 'aggressive'] as const) if (scenarios[k]) scen[k] = snapOf(scenarios[k]);
  const same = (p: any, q: any) => Object.keys(q).every((k) => Number(p[k]) === Number(q[k]));
  const chosen = ((['conservative', 'base', 'aggressive'] as const).find((k) => scenarios[k] && same(model.p, scenarios[k].p)) ?? 'custom') as ScenarioKey;
  if (chosen === 'custom') scen.custom = snapOf(model);
  save({
    ...st,
    [a.id]: {
      ...a,
      topic: TOPIC,
      kind: 'task',
      title: 'FY 2027-28 budget: review the Chairman’s draft and send departments their lines',
      happened: `The Chairman ${how === 'approved' ? 'approved' : 'delegated'} the draft (${SCENARIO_LABEL[chosen].toLowerCase()} scenario): income ${scen[chosen]!.group.income.toFixed(2)} Cr, surplus ${scen[chosen]!.group.surplus.toFixed(2)} Cr.`,
      link: '/admin/budget?tab=fy28',
      data: { fy28: 'draft', taskId, how, chosen, scen } satisfies DraftData,
    },
  });
}
