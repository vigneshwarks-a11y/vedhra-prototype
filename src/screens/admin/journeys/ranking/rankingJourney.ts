import { adminRoleNow } from '@/screens/admin/adminRole';
import { assign, assignmentsNow, forItem, metricProgress, save, sendUp, setProgress, subscribeAssignments, type Assignment, type Metric } from '@/screens/admin/assign/assignStore';
import { PUB_TARGET, RESEARCH } from './researchData';
import { addsOf, indicatorNow, setAdds, verifiedIds } from '@/store/indicators';
import { accreditationNow, addUpdate, linkTask, type PlanAction } from '@/screens/admin/rankings/accreditationStore';

/**
 * Journey 3 (overall user flow, section D): NIRF ranking. The Chairman approves the ranking strategy in Agentic Tasks;
 * the Vice-Chancellor gets it as an objective with the predicted score and is accountable for it; the VC requests
 * evidence from the owners in the Rankings action plan (Dean of Research, Placement Head, IQAC through the Dean of
 * Academics, HODs); each owner's progress rolls up through the shared work model to the Chairman's cockpit.
 * Everything is kept in the shared assignment store (vedhra.admin.assign.v1) and the accreditation store.
 */
export type Init = { name: string; param: string; gain: number; owner: string };
type Data = { ownerLabel?: string; journey?: string; framework?: string; taskId?: string; initiatives?: Init[]; planAction?: string; param?: string; gain?: number };
const dataOf = (a: Assignment) => (a.data ?? {}) as Data;
const DAY = 86400000;

/** The approved ranking programme the VC is accountable for (latest), for a framework or any */
export function programmeOf(framework?: string, st = assignmentsNow()): Assignment | undefined {
  return Object.values(st)
    .filter((a) => dataOf(a).journey === 'ranking-programme' && (!framework || dataOf(a).framework === framework))
    .sort((a, b) => b.steps[0].at - a.steps[0].at)[0];
}
/** Evidence actions the VC sent out under a programme (or all when no programme) */
export function evidenceOf(programmeId?: string, st = assignmentsNow()): Assignment[] {
  return Object.values(st)
    .filter((a) => dataOf(a).journey === 'ranking-evidence' && (!programmeId || a.parentId === programmeId))
    .sort((a, b) => a.steps[0].at - b.steps[0].at);
}
export const isRankingItem = (a: Assignment) => /^ranking-|^research-/.test(dataOf(a).journey ?? '');
export const journeyOf = (a: Assignment) => dataOf(a).journey;
/** Who holds it, as the plan names them: "IQAC (Dean of Academics)" rather than the Dean's name */
export const ownerOf = (a: Assignment) => dataOf(a).ownerLabel;

/** Called when the Chairman (or the VC) approves a ranking strategy: the VC's item becomes the accountable objective */
export function onRankingApproved(x: { taskId: string; framework: string; topic: string; metric: Omit<Metric, 'current'>; initiatives: Init[] }) {
  const me = adminRoleNow().key;
  const itemId = `ag-${x.taskId}-vc`;
  const patch = {
    kind: 'objective' as const,
    topic: x.topic,
    metric: { ...x.metric, current: x.metric.baseline },
    link: '/admin/rankings?tab=frameworks',
    data: { journey: 'ranking-programme', framework: x.framework, taskId: x.taskId, initiatives: x.initiatives },
  };
  const have = forItem(itemId);
  if (have) {
    save({ ...assignmentsNow(), [have.id]: { ...have, ...patch, recommend: `You are accountable for the score. Request evidence from the owners in Ranking and Accreditation; KAI tracks the predicted score.${have.recommend ? ` Initiatives: ${have.recommend}` : ''}` } });
    return have.id;
  }
  // The VC approved it himself (or sendOut could not reach the VC): he holds it
  return assign(
    {
      itemId,
      title: x.framework === 'NIRF' ? `NIRF ranking programme · ${x.topic.replace(/^NIRF /, '')}` : `${x.framework} programme`,
      area: 'Ranking and Accreditation',
      recommend: `You are accountable for the score. Request evidence from the owners in Ranking and Accreditation. Initiatives: ${x.initiatives.map((i) => i.name).slice(0, 4).join('; ')}.`,
      approved: true,
      ...patch,
    },
    me,
    'vc',
  );
}

/* ───────── Evidence owners (from the existing Rankings action plan) ───────── */
/** Persona that owns an action plan row, and how to say it */
export function ownerRole(owner: string): { role: string; label: string } | undefined {
  if (/Research/i.test(owner)) return { role: 'research', label: 'Prof. Farhan Qureshi, Dean of Research' };
  if (/Placement/i.test(owner)) return { role: 'placement', label: 'Ms. Nandini Shetty, Placement Head' };
  if (/IQAC/.test(owner)) return { role: 'dean', label: 'IQAC (Dean of Academics), Prof. Lakshmi Rao' };
  if (/Dean of Academics|Lakshmi Rao/.test(owner)) return { role: 'dean', label: 'Prof. Lakshmi Rao, Dean of Academics' };
  if (/HOD|Suresh Rao|Head of Computing/.test(owner)) return { role: 'dept', label: 'Dr. Suresh Rao, HOD Computing' };
  return undefined;
}
/** What each action is measured by and what it is worth (NIRF score points, KAI estimate) */
const EVIDENCE: Record<string, { metric: Omit<Metric, 'current'>; gain: number; param: string }> = {
  n1: { metric: { label: 'Papers linked to author IDs', baseline: 174, target: 212 }, gain: 0.9, param: 'RPC' },
  a1: { metric: { label: 'Papers in UGC-CARE and Scopus journals', baseline: 212, target: 240 }, gain: 0.3, param: 'RPC' },
  n2: { metric: { label: 'Offers with salary on record', baseline: 351, target: 412 }, gain: 0.5, param: 'GO' },
  a3: { metric: { label: 'Survey replies (alumni and employers)', baseline: 0, target: 600 }, gain: 0.3, param: 'PR' },
  n3: { metric: { label: 'Proof items uploaded', baseline: 0, target: 12 }, gain: 0.3, param: 'OI' },
  a2: { metric: { label: 'MoU activity reports', baseline: 5, target: 14 }, gain: 0, param: 'NAAC C3' },
  a4: { metric: { label: 'PhD certificates verified', baseline: 12, target: 18 }, gain: 0.6, param: 'TLR' },
};
export const evidenceMeta = (a: PlanAction) => {
  const e = EVIDENCE[a.id];
  if (e) return e;
  const done = a.steps.filter((s) => s.done).length;
  return { metric: { label: 'Steps done', baseline: done, target: a.steps.length }, gain: 0, param: a.area };
};
/** Action plan rows the VC can send: owner has a login, not done, not already sent */
export function requestable(actions = accreditationNow().actions) {
  return actions.filter((a) => ownerRole(a.owner) && a.steps.some((s) => !s.done));
}
const dueOf = (s: string) => {
  const t = Date.parse(s);
  return Number.isNaN(t) || t < Date.now() ? Date.now() + 14 * DAY : t;
};
/** "Request evidence": each action plan row becomes an action in its owner's Tasks and Home, under the programme */
export function requestEvidence(actions: PlanAction[], by: string, note?: string) {
  const prog = programmeOf('NIRF') ?? programmeOf();
  const sent: string[] = [];
  for (const a of actions) {
    const o = ownerRole(a.owner);
    if (!o) continue;
    const prev = a.taskId && assignmentsNow()[a.taskId];
    if (prev && prev.status === 'open') continue;
    const m = evidenceMeta(a);
    const id = assign(
      {
        itemId: `rk-ev-${a.id}`,
        title: a.title,
        area: 'Ranking and Accreditation',
        happened: `${a.fw} · ${a.area}. Worth about +${m.gain} on the NIRF score (KAI estimate).`,
        recommend: a.steps.filter((s) => !s.done).map((s) => s.text).join('; '),
        link: o.role === 'research' ? '/admin/research/gaps' : '/admin/rankings?tab=plans',
        parentId: prog?.id,
        kind: 'action',
        topic: prog?.topic ?? 'NIRF ranking',
        metric: { ...m.metric, current: m.metric.baseline },
        data: { journey: 'ranking-evidence', planAction: a.id, param: m.param, gain: m.gain, framework: a.fw, ownerLabel: o.label.split(', ')[0] },
      },
      by,
      o.role,
      note,
      dueOf(a.due),
    );
    linkTask(a.id, id);
    sent.push(o.label.split(',')[0]);
  }
  return sent;
}
/** An owner reports progress: the metric moves, rolls up to the programme, and the action plan gets the update */
export function reportProgress(a: Assignment, value: number, by: string, note?: string) {
  setProgress(a.id, value, by, note);
  syncPredicted();
  const plan = dataOf(a).planAction;
  if (plan) addUpdate(plan, adminRoleNow().name, note?.trim() || `${a.metric?.label}: ${value} of ${a.metric?.target}`);
}
/** Progress on any task in the programme (faculty, HOD, research plan): rolls up, then the predicted score is re-estimated */
export function taskProgress(a: Assignment, value: number, by: string, note?: string) {
  const j = dataOf(a).journey;
  if (j === 'ranking-evidence') return reportProgress(a, value, by, note);
  if (j === 'research-task' || j === 'research-plan') {
    // Research work never adds published papers: a task's progress stays on the task (task completion); the plan's
    // own figure is publications the Dean records. Only an evidence task (linking papers) moves evidence readiness.
    if (j === 'research-plan') return recordPublications(value - researchMeasures().pubs, by, note);
    setProgress(a.id, value, by, note, false);
    if (isEvidenceTask(a)) syncLinked(by);
    syncPredicted();
    return;
  }
  setProgress(a.id, value, by, note);
  syncPredicted();
}
/**
 * The programme's predicted score: today's score plus what the evidence delivered so far is worth (KAI estimate of each
 * action's gain × how far it has got). Replaces the plain average the shared roll-up writes, so the cockpit shows a score.
 */
export function syncPredicted() {
  const st = assignmentsNow();
  const prog = programmeOf(undefined, st);
  if (!prog?.metric) return;
  const cur = Math.round((prog.metric.baseline + gainSoFar(evidenceOf(prog.id, st))) * 10) / 10;
  if (cur !== prog.metric.current) save({ ...st, [prog.id]: { ...prog, metric: { ...prog.metric, current: cur } } });
}
/** Predicted gain delivered so far across evidence actions (score points, KAI estimate) */
export function gainSoFar(items: Assignment[]) {
  return Math.round(items.reduce((x, a) => x + (dataOf(a).gain ?? 0) * (a.metric ? Math.max(0, Math.min(1, (a.metric.current - a.metric.baseline) / ((a.metric.target - a.metric.baseline) || 1))) : a.status === 'done' ? 1 : 0), 0) * 100) / 100;
}

/* ───────── Dean of Research ───────── */
/** The Dean of Research's open ranking action (from the VC), if any */
export const researchAction = (st = assignmentsNow()) =>
  Object.values(st)
    .filter((a) => dataOf(a).journey === 'ranking-evidence' && a.holder === 'research' && a.status === 'open')
    .sort((a, b) => (dataOf(b).framework === 'NIRF' ? 1 : 0) - (dataOf(a).framework === 'NIRF' ? 1 : 0))[0];
/** The research plan the Research Productivity Agent produced and someone approved */
export const researchPlan = (st = assignmentsNow()) =>
  Object.values(st)
    .filter((a) => dataOf(a).journey === 'research-plan')
    .sort((a, b) => b.steps[0].at - a.steps[0].at)[0];
/** Tasks the Dean of Research sent to faculty and departments */
export const researchTasks = (st = assignmentsNow()) => Object.values(st).filter((a) => dataOf(a).journey === 'research-task').sort((a, b) => b.steps[0].at - a.steps[0].at);

/** An evidence task: links papers to author IDs or uploads NIRF/NAAC evidence (not one that also counts submissions) */
export const isEvidenceTask = (a: Assignment) => /link|evidence|upload/i.test(a.metric?.label ?? '') && !/submit|publish/i.test(a.metric?.label ?? '');
/**
 * The three research measures, one source each, for every screen (Research dashboard and progress, the Dean's Today
 * and KAI home, Strategic Goals and the Chairman's cockpit):
 * - Task completion: research tasks done (or at their target) of those assigned, from the task records.
 * - Publication output: published papers (Scopus and faculty records, 212 against 300). Changes only when the Dean
 *   records publications on the research plan in Tasks, never because a task is done.
 * - Evidence readiness: papers linked to author IDs (NIRF/NAAC evidence): the figure the Dean reported up, or the
 *   baseline plus what evidence tasks linked, whichever is higher.
 */
export function researchMeasures(st = assignmentsNow()) {
  const plan = researchPlan(st);
  const act = researchAction(st);
  const tasks = researchTasks(st);
  const done = tasks.filter((t) => t.status === 'done' || (metricProgress(t) ?? 0) >= 1).length;
  // Publication output is the Rankings 'publications' indicator: 212 + verified eligible papers + new papers recorded
  const pubInd = indicatorNow('publications')!;
  const pubs = Math.round(pubInd.value);
  // Evidence verification: research records verified in Rankings (affiliation checks, citation fixes, patents)
  const recs = RESEARCH_INDICATORS.flatMap((slug) => indicatorNow(slug)?.records ?? []).filter((r) => r.kind !== 'vacant');
  const ver = new Set(verifiedIds());
  // A done evidence task counts at its target (the holder marked the papers linked)
  const fromTasks = tasks.filter(isEvidenceTask).reduce((x, t) => x + (t.status === 'done' ? t.metric!.target : Math.max(0, Math.min(t.metric!.target, t.metric!.current))), 0);
  const linked = Math.min(pubs, Math.max(act?.metric?.current ?? RESEARCH.linked, RESEARCH.linked + fromTasks));
  return {
    plan,
    act,
    tasks,
    tasksDone: done,
    tasksPct: tasks.length ? Math.round((done / tasks.length) * 100) : 0,
    pubs,
    target: plan?.metric?.target ?? PUB_TARGET,
    linked,
    unlinked: Math.max(0, pubs - linked),
    readyPct: Math.round((linked / pubs) * 100),
    growth: pubs - RESEARCH.pubsPrev,
    newPubs: addsOf('publications'),
    verified: recs.filter((r) => ver.has(r.id)).length,
    toVerify: recs.length,
  };
}
const RESEARCH_INDICATORS = ['publications', 'research-citations', 'patents'];
/** Papers linked to author IDs feed Rankings (NIRF research estimate) through the indicator store */
let syncing = false;
function syncLinked(by: string) {
  if (syncing) return;
  syncing = true;
  try {
    const m = researchMeasures();
    setAdds('linked-papers', Math.max(0, m.linked - RESEARCH.linked), by, `Papers linked to author IDs: ${m.linked} of ${m.pubs}`);
    if (m.act?.metric && m.act.metric.current !== m.linked) {
      setProgress(m.act.id, m.linked, by, `Papers linked to author IDs: ${m.linked} of ${m.pubs}`);
      syncPredicted();
    }
  } finally {
    syncing = false;
  }
}
// An evidence task marked done anywhere (admin Tasks or the faculty portal) moves linking and the NIRF estimate
subscribeAssignments(() => {
  const m = researchMeasures();
  if (Math.max(0, m.linked - RESEARCH.linked) !== addsOf('linked-papers')) syncLinked(adminRoleNow().key);
});
/**
 * A newly published paper (simulated): publication output rises on every screen (Research pages, Today, KAI home,
 * Cockpit, Rankings 'publications' indicator and the NIRF research estimate). Linking an existing paper never does.
 */
export function recordPublications(n: number, by: string, note?: string) {
  const add = Math.max(-addsOf('publications'), Math.round(n));
  if (!add) return;
  setAdds('publications', addsOf('publications') + add, by, note ?? `${add} new publication${add === 1 ? '' : 's'} recorded`);
  const st = assignmentsNow();
  const plan = researchPlan(st);
  const pubs = researchMeasures(st).pubs;
  if (plan?.metric) setProgress(plan.id, pubs, by, note ?? `Publications recorded: ${pubs} of ${plan.metric.target}`, false);
  syncPredicted();
}

export type ResearchAssign = { to: string; title: string; label: string; target: number; due: number; note?: string };
export function assignResearch(rows: ResearchAssign[], by = adminRoleNow().key) {
  const st = assignmentsNow();
  const parent = researchPlan(st) ?? researchAction(st);
  return rows.map((r, i) =>
    assign(
      {
        itemId: `rk-rs-${Date.now().toString(36)}-${i}`,
        title: r.title,
        area: 'Research',
        recommend: r.note,
        link: '/admin/assigned',
        parentId: parent?.id,
        kind: 'task',
        topic: parent?.topic ?? 'Research to 300 papers',
        metric: { label: r.label, baseline: 0, target: r.target, current: 0 },
        data: { journey: 'research-task' },
      },
      by,
      r.to,
      r.note,
      r.due,
    ),
  );
}
/** Research Productivity Agent approved: the plan goes to the Dean of Research, KAI assigns the first tasks, the incentive goes to the VC */
export function onResearchApproved(p: { target?: number }, pubs: number, unlinked: number) {
  const by = adminRoleNow().key;
  const target = p.target ?? 300;
  const st = assignmentsNow();
  const parent = researchAction(st);
  const planId = assign(
    {
      itemId: `rk-plan-${Date.now().toString(36)}`,
      title: `Research plan · ${target} publications a year`,
      area: 'Research',
      happened: `${pubs} publications this year; ${unlinked} not linked to author IDs.`,
      recommend: `Link the ${unlinked} papers by 8 Jan; publication incentive from April; 14 grant calls to apply for.`,
      link: '/admin/research/progress',
      parentId: parent?.id,
      kind: 'plan',
      topic: parent?.topic ?? `Research to ${target} papers`,
      metric: { label: 'Publications this year', baseline: pubs, target, current: pubs },
      approved: true,
      data: { journey: 'research-plan' },
    },
    by,
    'research',
  );
  const due = Date.now() + 21 * DAY;
  assignResearch(
    [
      { to: 'faculty', title: 'Link your 3 papers to your Scopus author ID', label: 'Papers linked', target: 3, due, note: 'Dr. Mallika K: 3 of your papers are not linked. KAI lists them in the task.' },
      { to: 'dept:cse', title: 'Computer Science: link 6 papers and submit 12 more this year', label: 'Papers linked or submitted', target: 18, due, note: 'Pass to faculty with unlinked papers; KAI has the list.' },
      { to: 'dept:mech', title: 'Mechanical: link 6 papers; two faculty without output in 3 years', label: 'Papers linked or submitted', target: 10, due },
    ],
    by,
  );
  if (by !== 'vc')
    sendUp(
      { itemId: `rk-incentive-${Date.now().toString(36)}`, title: 'Approve the research incentive scheme (₹0.85 Cr from April)', area: 'Research', recommend: 'Pays for article fees and a per-paper incentive; KAI estimates +1.4 on NIRF research and professional practice over 18 months.', link: '/admin/research/progress', topic: `Research to ${target} papers` },
      by,
      'vc',
      'Part of the research plan the Research Productivity Agent prepared.',
    );
  return planId;
}
/** The Dean of Research reports progress up to the VC */
export function reportResearchUp(summary: string, linked: number) {
  const st = assignmentsNow();
  const act = researchAction(st);
  if (act) reportProgress(act, linked, 'research', summary);
  setAdds('linked-papers', Math.max(0, linked - RESEARCH.linked), 'research', `Papers linked to author IDs: ${linked}`);
  const plan = researchPlan(st);
  return sendUp(
    { itemId: `rk-report-${Date.now().toString(36)}`, title: 'Research progress report', area: 'Research', happened: summary, recommend: 'Note the progress; act on the departments behind.', link: '/admin/research/progress', topic: plan?.topic ?? act?.topic ?? 'Research' },
    'research',
    'vc',
    summary,
  );
}
