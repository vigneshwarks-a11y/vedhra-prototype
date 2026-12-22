/* eslint-disable */
// @ts-nocheck
/**
 * Chairman edition (Rubina TS, 17 Dec 2026, "vedhra-admin-portal-chairman-enhanced.html"): the Chairman's cockpit and
 * its six pages (Institutional Performance, Strategic Goals, Financial Intelligence, Decisions & Approvals, Agentic
 * Tasks, Ask KAI). Kept (Garima, 17 Dec 2026): the cockpit (rebuilt compact in Cockpit.tsx from `parts`), Strategic Goals,
 * Financial Intelligence and Agentic Tasks, the features this app lacks. Performance, Decisions and Ask KAI repeat
 * existing modules, so links to them open those modules instead (routeTo).
 */
import { capacityPlan } from "@/store/capacityModel";
export function chairFactory(D){const REPORT_DATE = { label: "Thursday, 17 December 2026", short: "17 Dec 2026", term: "Odd semester 2026-27 \xB7 week 21 of 26", ay: "AY 2026-27", fy: "FY 2026-27", asOf: "Data as of 08:00 today", lastReview: "Board meeting \xB7 20 Nov 2026" };
  // Her figures now live in one shared file that the modules read too (src/data/admin/group.sample.js)
  const { INST, INSTM, CAMPUS, CAMPM, INSTX, ADMISSIONS, ADM_FUNNEL, NIRF_PARAMS, RANK_CURVE, SCHOOLS, HISTORY, SNAPSHOT_NOV } = D.group;
  // Budget heads come from Budgeting, so the cockpit and Budgeting always agree
  const BUDGET_HEADS = D.budgetHeads;
const fmt = {
  cr: (x, d = 2) => x == null || isNaN(x) ? "\u2014" : `\u20B9${(+x).toFixed(d)} Cr`,
  crs: (x, d = 2) => x == null || isNaN(x) ? "\u2014" : `${x >= 0 ? "+" : "\u2212"}\u20B9${Math.abs(+x).toFixed(d)} Cr`,
  lakh: (x) => `\u20B9${(+x).toFixed(1)} L`,
  pct: (x, d = 1) => x == null || isNaN(x) ? "\u2014" : `${(+x).toFixed(d)}%`,
  pts: (x, d = 1) => x == null || isNaN(x) ? "\u2014" : `${x >= 0 ? "+" : "\u2212"}${Math.abs(+x).toFixed(d)} pts`,
  n: (x) => x == null ? "\u2014" : Math.round(x).toLocaleString("en-IN"),
  sgn: (x, d = 1) => `${x >= 0 ? "+" : "\u2212"}${Math.abs(+x).toFixed(d)}`,
  delta: (a, b, d = 1) => b ? `${a >= b ? "+" : "\u2212"}${Math.abs((a - b) / b * 100).toFixed(d)}%` : "\u2014"
};
const sum = (arr, f) => arr.reduce((a, x) => a + (typeof f === "function" ? f(x) : x[f]), 0);
const r2 = (x) => Math.round(x * 100) / 100;
const r1 = (x) => Math.round(x * 10) / 10;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
function campusesOf(scope) {
  if (!scope || scope === "group") return CAMPUS;
  if (CAMPM[scope]) return [CAMPM[scope]];
  return CAMPUS.filter((c) => c.inst === scope);
}
function agg(scope) {
  const cs = campusesOf(scope);
  const students = sum(cs, "students"), studentsPrev = sum(cs, "studentsPrev");
  const intake = sum(cs, "intake"), intakeTarget = sum(cs, "intakeTarget"), intakePrev = sum(cs, "intakePrev"), sanctioned = sum(cs, "sanctioned");
  // Retained students include those the retention journey kept, measured (recorded weeks): one figure with the targets
  const cohort = sum(cs, "cohort"), retained = sum(cs, (c) => c.retained + (D.retainedExtra ? D.retainedExtra(c.id) : 0));
  const retPrev = sum(cs, (c) => c.cohort * c.retentionPrev) / cohort;
  const attendance = sum(cs, (c) => c.students * c.attendance) / students;
  const pass = sum(cs, (c) => c.students * c.pass) / students, passPrev = sum(cs, (c) => c.studentsPrev * c.passPrev) / studentsPrev;
  const progression = sum(cs, (c) => c.students * c.progression) / students, progressionPrev = sum(cs, (c) => c.studentsPrev * c.progressionPrev) / studentsPrev;
  const finalYear = sum(cs, "finalYear"), placed = sum(cs, "placed"), placedPrev = sum(cs, (c) => c.finalYear * c.placedPrevPct / 100);
  const ctc = sum(cs, (c) => c.placed * c.ctc) / placed, ctcPrev = sum(cs, (c) => c.placed * c.ctcPrev) / placed;
  const net = sum(cs, (c) => c.fee.net), collected = sum(cs, (c) => c.fee.collected), overdue = sum(cs, (c) => c.fee.overdue);
  const due = collected + overdue, collRate = collected / due * 100, collPrev = sum(cs, (c) => (c.fee.collected + c.fee.overdue) * c.fee.prevRate) / due;
  const budget = sum(cs, (c) => c.budget.budget), spent = sum(cs, (c) => c.budget.spent), forecast = sum(cs, (c) => c.budget.forecast);
  return {
    scope: scope || "group",
    students,
    studentsPrev,
    intake,
    intakeTarget,
    intakePrev,
    sanctioned,
    seatUtil: intake / sanctioned * 100,
    retention: retained / cohort * 100,
    retentionPrev: retPrev,
    attendance,
    pass,
    passPrev,
    progression,
    progressionPrev,
    finalYear,
    placed,
    placement: placed / finalYear * 100,
    placementPrev: placedPrev / finalYear * 100,
    ctc,
    ctcPrev,
    net,
    collected,
    overdue,
    due,
    collRate,
    collPrev,
    outstanding: net - collected,
    notDue: net - collected - overdue,
    budget,
    spent,
    forecast,
    budgetUse: spent / budget * 100
  };
}
function instIds(scope) {
  return !scope || scope === "group" ? INST.map((i) => i.id) : CAMPM[scope] ? [CAMPM[scope].inst] : [scope];
}
function finance(scope) {
  const ids = instIds(scope), a = agg(scope);
  // Income forecast is the Finance Head's, from Budgeting
  const X = ids.map((i) => ({ ...INSTX[i].fin, revForecast: D.income(i) }));
  const revBudget = sum(X, "revBudget"), revForecast = sum(X, "revForecast");
  const capexBudget = sum(X, "capexBudget"), capexForecast = sum(X, "capexForecast");
  const opexBudget = a.budget - capexBudget, opexForecast = a.forecast - capexForecast;
  const below = sum(X, (x) => x.shared + x.depreciation + x.finance);
  const surplusBudget = revBudget - opexBudget - below, surplusForecast = revForecast - opexForecast - below;
  return {
    revBudget,
    revForecast,
    capexBudget,
    capexForecast,
    opexBudget,
    opexForecast,
    shared: sum(X, "shared"),
    depreciation: sum(X, "depreciation"),
    finance: sum(X, "finance"),
    below,
    surplusBudget,
    surplusForecast,
    marginBudget: surplusBudget / revBudget * 100,
    marginForecast: surplusForecast / revForecast * 100,
    surplusVar: surplusForecast - surplusBudget
  };
}
function research(scope) {
  // Ken42 University follows the Dean of Research's figures (publication output, papers linked); others are the dataset
  const ids = instIds(scope), R = ids.map((i) => i === "ku" && D.researchKu ? { ...INSTX.ku.research, ...D.researchKu() } : INSTX[i].research);
  return { pubs: sum(R, "pubs"), pubsPrev: sum(R, "pubsPrev"), grants: sum(R, "grants"), grantsPrev: sum(R, "grantsPrev"), patents: sum(R, "patents"), mous: sum(R, "mous"), linked: sum(R, "linked") };
}
// Targets the roles set and the Chairman approved (targetStore); the rest are not set anywhere yet, so they keep her values
const PLACE_GOAL = D.placementGoal ?? 90;
/** The placement target follows Strategic Goal g-place (one config, default PLACE_GOAL) */
const goalTarget = (id) => { try { return (ST.goals || []).find((x) => x.id === id)?.target; } catch (e) { return undefined; } };
/** Ken42 University's NIRF score as Rankings recomputes it (verified records add their gain); dataset score as a fallback */
const NIRF_KU = () => D.nirfNow ? D.nirfNow() : INSTX.ku.nirf.today;
const nirfOf = (id) => id === "ku" ? NIRF_KU() : INSTX[id].nirf.today;
const TARGET_DEFAULTS = { collection: 95, retention: 96, pass: 88, placement: PLACE_GOAL, progression: 85, pubs: 300, grants: 6, surplusMargin: 33 };
const TARGETS = new Proxy(TARGET_DEFAULTS, { get: (o, k) => (k === "placement" ? goalTarget("g-place") : undefined) ?? D.targetValue(k) ?? o[k] });
function kpis() {
  const g = agg("group"), f = finance("group"), rs = research("ku");
  const by = (fn) => INST.map((i) => ({ id: i.id, name: i.short, ...fn(agg(i.id), i.id) }));
  return {
    strategic: [
      {
        id: "enrolment",
        label: "Enrolment against target",
        value: fmt.pct(g.intake / (D.targetValue("intake") ?? g.intakeTarget) * 100),
        sub: `${fmt.n(g.intake)} admitted of ${fmt.n(D.targetValue("intake") ?? g.intakeTarget)} planned \xB7 AY 2026-27 intake`,
        target: "100% of plan",
        change: `${fmt.n(g.students)} active students \xB7 ${fmt.delta(g.students, g.studentsPrev)} vs last year`,
        tone: g.intake >= g.intakeTarget ? "success" : "warning",
        drill: "/admin/intel/admissions",
        metric: "enrolment",
        contrib: by((x) => ({ v: x.intake / x.intakeTarget * 100, label: `${fmt.n(x.intake)} / ${fmt.n(x.intakeTarget)}`, good: x.intake >= x.intakeTarget }))
      },
      {
        id: "financial",
        label: "Operating surplus against budget",
        value: fmt.cr(f.surplusForecast, 1),
        sub: `forecast FY 2026-27 \xB7 ${fmt.pct(f.marginForecast)} margin`,
        target: `budget ${fmt.cr(f.surplusBudget, 1)}`,
        change: `${fmt.crs(f.surplusVar, 2)} vs budget`,
        tone: f.surplusVar >= 0 ? "success" : "danger",
        drill: "/admin/chair/finance",
        metric: "surplus",
        source: "Finance ledger (Tally, illustrative)",
        contrib: INST.map((i) => {
          const fi = finance(i.id);
          return { id: i.id, name: i.short, v: fi.surplusForecast, label: `${fmt.crs(fi.surplusVar, 2)} vs budget`, good: fi.surplusVar >= 0 };
        })
      },
      {
        id: "collections",
        label: "Fee collections against amounts due",
        value: fmt.pct(g.collRate),
        sub: `${fmt.cr(g.collected)} of ${fmt.cr(g.due)} fallen due \xB7 ${fmt.cr(g.overdue)} overdue`,
        target: `${TARGETS.collection}% by 31 Mar`,
        change: `${fmt.pts(g.collRate - g.collPrev)} vs last year`,
        tone: g.collRate >= 92 ? "success" : g.collRate >= 88 ? "warning" : "danger",
        drill: "/admin/intel/fees",
        metric: "collections",
        source: "Ken42 fee module",
        contrib: by((x) => ({ v: x.collRate, label: fmt.pct(x.collRate), good: x.collRate >= 88 }))
      },
      {
        id: "reputation",
        label: "Rankings and accreditation",
        value: `${NIRF_KU()}`,
        valueUnit: "NIRF score \xB7 KU",
        sub: `predicted ${INSTX.ku.nirf.predicted} \xB7 top 10 needs ${INSTX.ku.nirf.goal}`,
        target: "Top 10 \xB7 NAAC A+",
        change: `${fmt.sgn(r1(NIRF_KU() - INSTX.ku.nirf.last))} score vs NIRF 2025`,
        tone: "warning",
        drill: "/admin/rankings",
        metric: "nirf",
        estimate: true,
        contrib: INST.map((i) => ({ id: i.id, name: i.short, v: nirfOf(i.id), label: INSTX[i.id].nirf.goal ? `${nirfOf(i.id)} / ${INSTX[i.id].nirf.goal} \xB7 ${INSTX[i.id].naac.grade}` : "Not ranked \xB7 not accredited", good: INSTX[i.id].nirf.goal ? nirfOf(i.id) >= INSTX[i.id].nirf.goal : null }))
      }
    ],
    supporting: [
      { id: "students", label: "Active students", value: fmt.n(g.students), target: `seat use ${fmt.pct(g.seatUtil, 0)}`, change: fmt.delta(g.students, g.studentsPrev) + " YoY", good: true, drill: "/admin/people/students", metric: "students" },
      { id: "retention", label: "Retention (1st\u21922nd year)", value: fmt.pct(g.retention), target: `target ${TARGETS.retention}%`, change: fmt.pts(g.retention - g.retentionPrev), good: g.retention >= g.retentionPrev, drill: "/admin/intel/academic", metric: "retention" },
      { id: "progression", label: "Progression without backlog", value: fmt.pct(g.progression), target: `target ${TARGETS.progression}%`, change: fmt.pts(g.progression - g.progressionPrev), good: g.progression >= g.progressionPrev, drill: "/admin/intel/academic", metric: "progression" },
      { id: "exams", label: "End-semester pass rate", value: fmt.pct(g.pass), target: `target ${TARGETS.pass}%`, change: fmt.pts(g.pass - g.passPrev), good: g.pass >= g.passPrev, drill: "/admin/intel/exams", metric: "pass" },
      { id: "placement", label: "Final-year placed", value: fmt.pct(PLACED()), target: `target ${TARGETS.placement}% by June \xB7 Ken42 University`, change: fmt.pts(PLACED() - agg("ku").placementPrev) + " vs same week", good: PLACED() >= agg("ku").placementPrev, drill: "/admin/explore/domain/graduate-outcomes", metric: "placement" },
      { id: "research", label: "Scopus publications (KU, 12 m)", value: fmt.n(rs.pubs), target: `target ${TARGETS.pubs}`, change: fmt.delta(rs.pubs, rs.pubsPrev) + ` \xB7 grants ${fmt.cr(rs.grants, 1)}`, good: rs.pubs >= rs.pubsPrev, drill: "/admin/rankings", metric: "research" }
    ]
  };
}
const SC_METRICS = [
  { id: "students", label: "Active students", get: (a) => a.students, prev: (a) => a.studentsPrev, f: fmt.n, better: "up", group: "Growth" },
  { id: "intake", label: "Intake vs plan", get: (a) => a.intake / a.intakeTarget * 100, prev: (a) => a.intakePrev / a.intakeTarget * 100, f: (v) => fmt.pct(v, 0), target: 100, better: "up", group: "Growth" },
  { id: "seat", label: "Seat utilisation", get: (a) => a.seatUtil, prev: (a) => a.intakePrev / a.sanctioned * 100, f: (v) => fmt.pct(v, 0), target: 90, better: "up", group: "Growth" },
  { id: "coll", label: "Collections vs due", get: (a) => a.collRate, prev: (a) => a.collPrev, f: fmt.pct, target: 95, better: "up", group: "Finance" },
  { id: "surplus", label: "Surplus vs budget", get: (a, s) => finance(s).surplusVar, prev: () => null, f: (v) => fmt.crs(v), target: 0, better: "up", group: "Finance", instOnly: true },
  { id: "retention", label: "Retention", get: (a) => a.retention, prev: (a) => a.retentionPrev, f: fmt.pct, target: 96, better: "up", group: "Academic" },
  { id: "pass", label: "Pass rate", get: (a) => a.pass, prev: (a) => a.passPrev, f: fmt.pct, target: 88, better: "up", group: "Academic" },
  { id: "placement", label: "Placed (final year)", get: (a) => a.placement, prev: (a) => a.placementPrev, f: (v) => fmt.pct(v), get target() { return TARGETS.placement; }, better: "up", group: "Outcomes" },
  { id: "research", label: "Publications", get: (a, s) => research(s).pubs, prev: (a, s) => research(s).pubsPrev, f: fmt.n, better: "up", group: "Research", instOnly: true },
  { id: "nirf", label: "NIRF score", get: (a, s) => nirfOf(instIds(s)[0]), prev: (a, s) => INSTX[instIds(s)[0]].nirf.last, f: (v) => v == null ? "\u2014" : v.toFixed(1), better: "up", group: "Reputation", instOnly: true }
];
function scoreRows(level) {
  const rows = level === "campus" ? CAMPUS.map((c) => ({ id: c.id, name: c.full, inst: c.inst, scope: c.id })) : INST.map((i) => ({ id: i.id, name: i.name, inst: i.id, scope: i.id }));
  return rows.map((r) => {
    const a = agg(r.scope);
    const cells = {};
    SC_METRICS.forEach((m) => {
      if (m.instOnly && level === "campus") {
        cells[m.id] = { v: null, p: null };
        return;
      }
      const v = m.get(a, r.scope), p = m.prev(a, r.scope);
      cells[m.id] = { v, p, d: p == null || v == null ? null : v - p };
    });
    return { ...r, a, cells };
  });
}
function goalProgress(rowCells) {
  const ms = SC_METRICS.filter((m) => m.target != null && rowCells[m.id] && rowCells[m.id].v != null);
  const met = ms.filter((m) => rowCells[m.id].v >= m.target);
  return { met: met.length, of: ms.length };
}
function scoreInsights() {
  const rows = scoreRows("inst"), crows = scoreRows("campus"), out = [];
  const best = (id) => rows.slice().sort((a, b) => b.cells[id].v - a.cells[id].v)[0];
  const worst = (id) => rows.slice().sort((a, b) => a.cells[id].v - b.cells[id].v)[0];
  out.push({ kind: "best", text: best("coll").id === best("retention").id ? `${best("coll").name} leads on collections (${fmt.pct(best("coll").cells.coll.v)}) and retention (${fmt.pct(best("retention").cells.retention.v)}).` : `${best("coll").name} leads on collections (${fmt.pct(best("coll").cells.coll.v)}) and pass rate (${fmt.pct(best("pass").cells.pass.v)}); ${best("retention").name} leads on retention (${fmt.pct(best("retention").cells.retention.v)}).`, inst: best("coll").id });
  const det = [];
  crows.forEach((r) => SC_METRICS.forEach((m) => {
    const c = r.cells[m.id];
    if (c && c.d != null && m.f && ["coll", "retention", "pass", "progression", "placement"].includes(m.id) && c.d <= -1.5) det.push({ r, m, d: c.d });
  }));
  det.sort((a, b) => a.d - b.d);
  if (det[0]) out.push({ kind: "deteriorating", text: `${det[0].r.name}: ${det[0].m.label.toLowerCase()} ${fmt.pts(det[0].d)} vs the same point last year${det[1] ? `; ${det[1].r.name} ${det[1].m.label.toLowerCase()} ${fmt.pts(det[1].d)}` : ""}.`, inst: det[0].r.inst });
  const behind = crows.filter((r) => r.cells.intake.v < 95);
  if (behind.length) out.push({ kind: "behind", text: `Intake is behind plan at ${behind.map((r) => `${r.name} (${fmt.pct(r.cells.intake.v, 0)})`).join(" and ")}.`, inst: behind[0].inst });
  const onl = agg("onl"), sod = agg("sod");
  out.push({ kind: "replicate", text: `Replicate School of Design's instalment-and-mentor follow-up at Ken42 Online: collections ${fmt.pct(sod.collRate)} vs ${fmt.pct(onl.collRate)}, retention ${fmt.pct(sod.retention)} vs ${fmt.pct(onl.retention)}.`, inst: "onl" });
  out.push({ kind: "support", text: `Ken42 Online needs leadership support: it misses plan on intake, collections, retention and surplus (${fmt.crs(finance("onl").surplusVar)}).`, inst: "onl" });
  return out;
}
function changes() {
  const g = agg("group"), onl = agg("onl"), seatsFilled = ADM_FUNNEL.accepted, f = finance("group");
  return [
    { text: `Group collections ${fmt.pct(SNAPSHOT_NOV.collectionRate)} \u2192 ${fmt.pct(g.collRate)}`, d: g.collRate - SNAPSHOT_NOV.collectionRate, unit: "pts", inst: "group", bad: g.collRate < SNAPSHOT_NOV.collectionRate },
    { text: `Ken42 Online collections ${fmt.pct(SNAPSHOT_NOV.onlineCollectionRate)} \u2192 ${fmt.pct(onl.collRate)}`, d: onl.collRate - SNAPSHOT_NOV.onlineCollectionRate, unit: "pts", inst: "onl", bad: true },
    { text: `2027 seats filled ${SNAPSHOT_NOV.seatsFilled} \u2192 ${seatsFilled} of ${ADM_FUNNEL.seats}; offer acceptance ${fmt.pct(SNAPSHOT_NOV.offerAcceptance)} \u2192 ${fmt.pct(ADM_FUNNEL.offerAcceptance)}`, d: ADM_FUNNEL.offerAcceptance - SNAPSHOT_NOV.offerAcceptance, unit: "pts", inst: "ku", bad: true },
    { text: `Ken42 University NIRF estimate ${SNAPSHOT_NOV.nirfKU} \u2192 ${NIRF_KU()}`, d: r1(NIRF_KU() - SNAPSHOT_NOV.nirfKU), unit: "score", inst: "ku", bad: false },
    { text: `Spending forecast ${fmt.cr(SNAPSHOT_NOV.budgetForecast)} \u2192 ${fmt.cr(g.forecast)} against ${fmt.cr(g.budget)}`, d: g.forecast - SNAPSHOT_NOV.budgetForecast, unit: "Cr", inst: "group", bad: g.forecast > g.budget },
    { text: `Final-year placed ${SNAPSHOT_NOV.placed} \u2192 ${g.placed} of ${g.finalYear}`, d: g.placed - SNAPSHOT_NOV.placed, unit: "students", inst: "group", bad: false }
  ];
}
function attention() {
  const g = agg("group"), onl = agg("onl"), pune = agg("ku-pune"), f = finance("group"), fo = finance("onl");
  const adm = ADMISSIONS.filter((p) => p.fill < p.last - 5);
  const capexPct = BUDGET_HEADS.filter((x) => x.kind === "Capital").reduce((a, x) => a + x.forecast, 0) / BUDGET_HEADS.filter((x) => x.kind === "Capital").reduce((a, x) => a + x.budget, 0) * 100;
  const cs = ADMISSIONS[0];
  return [
    {
      id: "a-onl-coll",
      cat: "financial",
      urgency: 1,
      urgencyLabel: "This week",
      inst: "onl",
      title: `Ken42 Online collections have fallen to ${fmt.pct(onl.collRate)} of amounts due`,
      happened: `Down ${fmt.pts(onl.collRate - onl.collPrev)} on last year and ${fmt.pts(onl.collRate - SNAPSHOT_NOV.onlineCollectionRate)} since the November board review; ${fmt.cr(onl.overdue)} is overdue.`,
      why: `Online carries ${fmt.pct(onl.overdue / g.overdue * 100, 0)} of group overdue fees with ${fmt.pct(onl.due / g.due * 100, 0)} of amounts due, and its revenue forecast is ${fmt.cr(INSTX.onl.fin.revBudget - INSTX.onl.fin.revForecast)} below budget.`,
      impact: `${fmt.crs(fo.surplusVar)} surplus variance \xB7 ${fmt.cr(onl.overdue)} overdue`,
      evidence: [["Collections vs due", fmt.pct(onl.collRate)], ["Last year", fmt.pct(onl.collPrev)], ["Overdue", fmt.cr(onl.overdue)], ["Retention", fmt.pct(onl.retention)]],
      recommend: "Approve the collections and retention recovery programme (instalment plans and success coaching) and ask the Online CEO for a 30-day recovery plan.",
      owner: "Mr. Karthik Rao, Chief Executive, Ken42 Online",
      link: "/admin/intel/fees",
      decision: "d-onl"
    },
    {
      id: "a-nirf",
      cat: "risk",
      urgency: 2,
      urgencyLabel: "Before 8 Jan",
      inst: "ku",
      title: `Ken42 University is ${r1(INSTX.ku.nirf.goal - INSTX.ku.nirf.today)} points short of the NIRF top-10 cut-off`,
      happened: `Estimated score ${INSTX.ku.nirf.today} (predicted ${INSTX.ku.nirf.predicted}); top 10 needs ${INSTX.ku.nirf.goal}. Perception is 2.9 of 10, 70% of the top-10 average; ${research("ku").pubs - research("ku").linked} Scopus papers are not linked to author IDs.`,
      why: "The NIRF data window closes in January; missing evidence alone is worth an estimated +2.6 points across five parameters.",
      impact: "Top-100 entry depends on evidence and a research investment decision",
      evidence: [["Score today (estimate)", `${INSTX.ku.nirf.today}`], ["Top 10 needs", `${INSTX.ku.nirf.goal}`], ["Unlinked papers", `${research("ku").pubs - research("ku").linked} of ${research("ku").pubs}`], ["Perception vs top 10", "70%"]],
      recommend: "Approve the additional research investment in the ranking plan and make the Vice-Chancellor accountable for the evidence deadlines.",
      owner: "Prof. Anil Deshpande, Vice-Chancellor",
      link: "/admin/rankings",
      decision: "d-research"
    },
    {
      id: "a-capex",
      cat: "financial",
      urgency: 2,
      urgencyLabel: "Before 18 Dec",
      inst: "ku",
      title: `Capital spending will finish at ${fmt.pct(capexPct, 0)} of budget`,
      happened: `Labs and equipment forecast ${fmt.cr(11.1)} against ${fmt.cr(9.5)}; overall spending forecast ${fmt.cr(g.forecast)} against ${fmt.cr(g.budget)}.`,
      why: "Three operating heads also overrun by \u20B92.40 Cr; KAI found room in under-used heads, but the capital overrun needs a hold or an approval.",
      impact: `${fmt.cr(g.forecast - g.budget)} over the group budget`,
      evidence: [["Capital forecast", fmt.pct(capexPct, 0)], ["Labs and equipment", "116.8%"], ["Research matching used", "37.5%"], ["Spent to date", fmt.cr(g.spent)]],
      recommend: "Approve the \u20B92.40 Cr reallocation and hold large lab orders until April unless already committed.",
      owner: "Ms. Priya Nair, Finance Head",
      link: "/admin/budget",
      decision: "d-realloc"
    },
    {
      id: "a-cs-demand",
      cat: "growth",
      urgency: 3,
      urgencyLabel: "This quarter",
      inst: "ku",
      title: `B.Tech Computer Science has ${Math.round(cs.applied / cs.seats)} applicants per seat`,
      happened: `${fmt.n(cs.applied)} applications for ${cs.seats} seats; ${fmt.pct(cs.fill)} already filled for 2027. Bengaluru classrooms are at ${CAMPM["ku-blr"].rooms.util}% use while Pune is at ${CAMPM["ku-pune"].rooms.util}%.`,
      why: "Demand for computing is the strongest in the group; Pune has spare capacity that could take an additional section without new buildings.",
      impact: "60 additional seats \u2248 \u20B92.16 Cr a year in fee income at current fees",
      evidence: [["Applicants per seat", `${Math.round(cs.applied / cs.seats)}`], ["Seats filled", fmt.pct(cs.fill)], ["AI-related enquiries", fmt.n(ADM_FUNNEL.aiEnquiries)], ["Pune classroom use", `${CAMPM["ku-pune"].rooms.util}%`]],
      recommend: "Approve 60 additional B.Tech CS seats for 2027 delivered at Pune, subject to the faculty plan.",
      owner: "Prof. Anil Deshpande, Vice-Chancellor",
      link: "/admin/intel/admissions",
      decision: "d-intake"
    },
    {
      id: "a-adm",
      cat: "risk",
      urgency: 2,
      urgencyLabel: "Before January offers",
      inst: "ku",
      title: `${adm.length} programmes are behind last year's seat fill`,
      happened: adm.map((p) => `${p.prog} ${fmt.pct(p.fill)} vs ${fmt.pct(p.last)}`).join("; ") + `. Offer acceptance is ${fmt.pct(ADM_FUNNEL.offerAcceptance)} against ${fmt.pct(ADM_FUNNEL.offerAcceptancePrev)} last year.`,
      why: "MBA and B.Des fill dropped by more than 20 points; unfilled seats in these two alone are worth about \u20B95.1 Cr of first-year fees.",
      impact: "\u2248 \u20B95.1 Cr of first-year fee income at risk",
      evidence: adm.map((p) => [p.prog, `${fmt.pct(p.fill)} \xB7 LY ${fmt.pct(p.last)}`]),
      recommend: "Ask the Admissions Head for a seat-fill recovery plan; consider converting the proposed MBA (Business Analytics) into a specialisation.",
      owner: "Mr. Ravi Kumar, Head of Admissions",
      link: "/admin/intel/admissions"
    },
    {
      id: "a-pune",
      cat: "emerging",
      urgency: 3,
      urgencyLabel: "This month",
      inst: "ku",
      title: `Pune campus is below plan on intake and outcomes`,
      happened: `Intake ${pune.intake} of ${pune.intakeTarget} (${fmt.pct(pune.intake / pune.intakeTarget * 100, 0)}); pass rate ${fmt.pct(pune.pass)} (${fmt.pts(pune.pass - pune.passPrev)}); classrooms ${CAMPM["ku-pune"].rooms.util}% used.`,
      why: "Pune is under-used and slipping on academic outcomes \u2014 a candidate for the additional CS section and an academic quality review.",
      impact: `${pune.intakeTarget - pune.intake} seats short of plan`,
      evidence: [["Intake vs plan", fmt.pct(pune.intake / pune.intakeTarget * 100, 0)], ["Pass rate", fmt.pct(pune.pass)], ["Progression", fmt.pct(pune.progression)], ["Classroom use", `${CAMPM["ku-pune"].rooms.util}%`]],
      recommend: "Ask the Vice-Chancellor for a Pune campus plan covering intake, teaching quality and use of space.",
      owner: "Prof. Anil Deshpande, Vice-Chancellor",
      link: "/admin/intel/academic"
    },
    {
      id: "a-placement",
      cat: "emerging",
      urgency: 3,
      urgencyLabel: "Before January drives",
      inst: "group",
      title: `Placements are ${fmt.pts(PLACED() - agg("ku").placementPrev)} behind the same week last year`,
      happened: `Ken42 University: ${agg("ku").placed} of ${agg("ku").finalYear} final-year students placed (${fmt.pct(PLACED())}); Ken42 Online at ${fmt.pct(agg("onl").placement, 0)} and Pune at ${fmt.pct(pune.placement, 0)}.`,
      why: "Placement outcomes feed NIRF Graduation Outcomes and next year's admissions; most drives run January to March.",
      impact: `${Math.round(g.finalYear * 0.9 - g.placed)} more placements needed for the 90% goal`,
      evidence: [["Placed (Ken42 University)", fmt.pct(PLACED())], ["Same week last year", fmt.pct(agg("ku").placementPrev)], ["Median CTC", `\u20B9${g.ctc.toFixed(1)} LPA`], ["Goal", "90%"]],
      recommend: "Delegate a placement outcomes plan to KAI and the placement cell; track weekly to March.",
      owner: "Dean of Academics with the Placement cell",
      link: "/admin/intel/academic"
    },
    {
      id: "a-sod",
      cat: "growth",
      urgency: 4,
      urgencyLabel: "Next review",
      inst: "sod",
      title: "School of Design is the group's best performer \u2014 replicate its practices",
      happened: `Collections ${fmt.pct(agg("sod").collRate)}, retention ${fmt.pct(agg("sod").retention)}, pass rate ${fmt.pct(agg("sod").pass)} \u2014 all above group average and improving.`,
      why: "Its mentor-led follow-up and instalment discipline would address Ken42 Online's weakest areas.",
      impact: "Each point of Online collections \u2248 \u20B90.10 Cr",
      evidence: [["Collections", fmt.pct(agg("sod").collRate)], ["Retention", fmt.pct(agg("sod").retention)], ["Pass rate", fmt.pct(agg("sod").pass)], ["Surplus vs budget", fmt.crs(finance("sod").surplusVar)]],
      recommend: "Ask the SoD Director to brief the Online leadership team and document the practice.",
      owner: "Prof. Nandita Sharma, Director, School of Design",
      link: "/admin/intel/academic"
    }
  ];
}
const ATT_CATS = [["risk", "Strategic risks"], ["growth", "Growth opportunities"], ["financial", "Financial exceptions"], ["decisions", "Decisions awaiting approval"], ["emerging", "Emerging performance issues"]];
/** Fees overdue beyond 90 days: the fee module's ageing (one source with the Fees workspace), part of total overdue */
const OVER90 = () => fmt.cr(D.over90Cr ? D.over90Cr() : agg("group").overdue);
/** Final-year placed: one figure everywhere, Ken42 University from the shared placement data (59.4%) */
const PLACED = () => D.placementPct ? D.placementPct() : r1(agg("ku").placement);
function seedDecisions() {
  const onl = agg("onl"), fo = finance("onl");
  return [
    {
      id: "d-realloc",
      kind: "Budget reallocation",
      title: "Reallocate \u20B92.40 Cr across budget heads for 2026-27",
      inst: "group",
      from: "Ms. Priya Nair, Finance Head",
      owner: "Ms. Priya Nair, Finance Head",
      deadline: "Fri 18 Dec",
      urgency: 1,
      amount: 2.4,
      status: "pending",
      summary: "Three heads will overrun by \u20B92.40 Cr at today's pace (labs and equipment, IT and software, events and outreach). KAI found matching room in research matching funds and scholarships, so the group total stays within \u20B975.80 Cr.",
      impact: [["Heads overrunning", "3 \xB7 \u20B92.40 Cr"], ["Total budget", "stays at \u20B975.80 Cr"], ["Research matching freed", "\u20B90.90 Cr"], ["Scholarships freed", "\u20B90.40 Cr"]],
      evidence: ["Finance ledger and purchase orders to 16 Dec", "Last year's spending pattern by head", "Three research grant decisions slipped to FY 2027-28"],
      alternatives: [["Approve the reallocation", "Total stays within budget; no project is delayed."], ["Hold lab orders until April", "Saves \u20B91.30 Cr now but delays two lab upgrades by a term."], ["Approve a \u20B90.40 Cr budget increase", "Simplest, but sets a precedent mid-year."]],
      kai: "Approve the reallocation and hold uncommitted lab orders above \u20B925 lakh until April.",
      confidence: "High \u2014 based on actual spend and committed orders",
      risks: ["Research grant decisions may land earlier than expected", "Lab orders already committed cannot be held"],
      assumptions: ["Spending pace stays at the last 8 weeks' average"],
      link: "/admin/budget",
      workflow: ["Finance Head", "Chairman", "Finance committee (note)"]
    },
    {
      id: "d-research",
      kind: "Ranking initiative",
      title: "Additional \u20B91.85 Cr research investment for the NIRF top-10 plan",
      inst: "ku",
      from: "Prof. Anil Deshpande, Vice-Chancellor",
      owner: "Prof. Farhan Qureshi, Dean of Research",
      deadline: "Wed 23 Dec",
      urgency: 2,
      amount: 1.85,
      status: "pending",
      summary: `Ken42 University's estimated NIRF score is ${INSTX.ku.nirf.today} against ${INSTX.ku.nirf.goal} for the top 10. Evidence fixes add an estimated +2.6 points; the research incentive scheme and PhD faculty hiring are needed to hold the gain over two cycles.`,
      impact: [["Estimated score gain", "+1.4 to +2.4 over 2 cycles"], ["Investment", "\u20B91.85 Cr over 2 years"], ["Parameters", "RPC, TLR"], ["NAAC Criterion 3", "also improves"]],
      evidence: ["NIRF parameter estimates (Ranking workspace)", `${research("ku").linked} of ${research("ku").pubs} papers linked to Scopus`, "Peer comparison: research at 90% of peers"],
      alternatives: [["Evidence fixes only", "Free and fast, but the gain is one-off."], ["Full plan with \u20B91.85 Cr", "Sustained research gain; top 10 possible within 2 cycles."], ["Defer to FY 2027-28", "Misses the 2027 data window."]],
      kai: "Approve the full plan and make research publication and grant targets part of the Dean, Research's objectives.",
      confidence: "Medium \u2014 score gains are estimates, not guaranteed rank changes",
      risks: ["Rank depends on other institutions' scores", "Hiring PhD faculty takes 6\u20139 months"],
      assumptions: ["NIRF methodology unchanged for 2027", "Peer scores rise ~1 point a year"],
      link: "/admin/rankings",
      workflow: ["Vice-Chancellor", "Chairman", "Dean, Research \xB7 Finance Head"]
    },
    {
      id: "d-onl",
      kind: "Recovery programme",
      title: "Ken42 Online collections and retention recovery programme (\u20B90.90 Cr)",
      inst: "onl",
      from: "Mr. Karthik Rao, Chief Executive, Ken42 Online",
      owner: "Mr. Karthik Rao, Chief Executive, Ken42 Online",
      deadline: "Mon 21 Dec",
      urgency: 1,
      amount: 0.9,
      status: "pending",
      summary: `Online collections are at ${fmt.pct(onl.collRate)} of amounts due and retention at ${fmt.pct(onl.retention)}. The programme adds instalment plans, success coaches for at-risk learners and a School of Design-style mentor follow-up.`,
      impact: [["Collections uplift (est.)", "+4 to +6 pts by March"], ["Overdue addressed", fmt.cr(onl.overdue)], ["Surplus variance today", fmt.crs(fo.surplusVar)], ["Cost", "\u20B90.90 Cr"]],
      evidence: ["Fee module: payment history and overdue ageing", "LMS engagement of at-risk learners", "School of Design instalment results"],
      alternatives: [["Approve the programme", "Recovers \u2248 \u20B90.6\u20131.0 Cr this year and protects retention."], ["Collections push only", "Cheaper; retention keeps falling."], ["Pause Online growth", "Protects cash but reduces 2027 intake."]],
      kai: "Approve, with a 30-day checkpoint on collections and active learners.",
      confidence: "Medium \u2014 uplift based on School of Design results",
      risks: ["Instalment plans delay cash"],
      assumptions: ["60% of overdue learners take a plan"],
      link: "/admin/intel/fees",
      workflow: ["Online CEO", "Chairman", "Finance Head"]
    },
    {
      id: "d-intake",
      kind: "Intake capacity",
      title: "Add 60 B.Tech Computer Science seats for 2027 at Pune",
      inst: "ku",
      from: "Prof. Anil Deshpande, Vice-Chancellor",
      owner: "Prof. Lakshmi Rao, Dean of Academics",
      deadline: "Fri 8 Jan",
      urgency: 3,
      amount: 0.95,
      status: "pending",
      summary: `${fmt.n(ADMISSIONS[0].applied)} applications for 240 B.Tech CS seats. Pune classrooms are at ${CAMPM["ku-pune"].rooms.util}% use and can take a section without new buildings; 4 faculty and one lab upgrade are needed.`,
      impact: [["Additional fee income", "\u2248 \u20B92.16 Cr a year"], ["One-time cost", "\u20B90.95 Cr (lab)"], ["Recurring cost", "\u20B90.62 Cr a year (faculty)"], ["Approval needed", "AICTE intake revision"]],
      evidence: ["Admissions CRM: 13 applicants per seat", "Room utilisation from the timetable", "School of Computing faculty load 94%"],
      alternatives: [["60 seats at Pune", "Uses spare space; slower brand pull."], ["60 seats at Bengaluru", "Strongest demand but rooms at 78% and labs at 82%."], ["Wait for 2028", "No cost; demand may shift to competitors."]],
      kai: "Approve at Pune, conditional on AICTE approval and hiring 4 faculty by May.",
      confidence: "Medium-high \u2014 demand is strong; approval timing is external",
      risks: ["AICTE approval timing", "Computing faculty already at 94% load"],
      assumptions: ["90% fill in year one", "Current B.Tech fee of \u20B93.6 L"],
      link: "/admin/intel/admissions",
      workflow: ["Vice-Chancellor", "Chairman", "Dean \xB7 Registrar \xB7 Finance Head"]
    },
    {
      id: "d-overdue",
      kind: "Escalated approval",
      title: `Focus follow-up on ${OVER90()} overdue beyond 90 days`,
      inst: "ku",
      from: "Prof. Anil Deshpande, Vice-Chancellor",
      owner: "Dr. Kavitha Iyer, Registrar",
      deadline: "Mon 21 Dec",
      urgency: 2,
      amount: 0.12,
      status: "pending",
      summary: "Sent up by the Vice-Chancellor because it reaches more than 400 students. Named owners and an instalment offer for students and parents with amounts beyond 90 days.",
      impact: [["Overdue beyond 90 days", `${OVER90()} of ${fmt.cr(agg("group").overdue)} overdue`], ["Students reached", "over 400"], ["Cost", "\u2248 \u20B90.12 Cr (calls and SMS)"], ["Hall-ticket holds avoided", "> 80% (fee model)"]],
      evidence: ["Fee module overdue ageing", "Fees workspace scenario comparison"],
      alternatives: [["Approve", "Fast; consistent message."], ["Institution-by-institution", "Slower; uneven treatment."]],
      kai: "Approve; it is consistent with the Online recovery programme.",
      confidence: "High",
      risks: ["Parent complaints if paid students are contacted \u2014 reconcile first"],
      assumptions: ["Unreconciled payments paused first"],
      link: "/admin/intel/fees",
      workflow: ["Vice-Chancellor", "Chairman", "Registrar"]
    },
    {
      id: "d-centre",
      kind: "New research centre",
      title: "Establish a Centre for Applied AI at Bengaluru",
      inst: "ku",
      from: "Prof. Farhan Qureshi, Dean of Research",
      owner: "Prof. Farhan Qureshi, Dean of Research",
      deadline: "Fri 15 Jan",
      urgency: 4,
      amount: 2.6,
      status: "pending",
      summary: "A centre combining School of Computing research, industry-sponsored projects and the proposed M.Sc AI. \u20B92.60 Cr over three years with two industry co-funding partners in discussion.",
      impact: [["Investment", "\u20B92.60 Cr over 3 years"], ["Industry co-funding", "\u20B90.80 Cr (not yet signed)"], ["NIRF RPC", "+0.4 to +0.7 (est.)"], ["Supports", "M.Sc AI launch"]],
      evidence: ["School of Computing: 88 publications, \u20B91.62 Cr grants", "Two MoUs in discussion"],
      alternatives: [["Approve now", "Signals intent to partners."], ["Approve after co-funding is signed", "Lower risk; may lose one partner."]],
      kai: "Approve in principle; release funds after the first co-funding agreement is signed.",
      confidence: "Medium",
      risks: ["Co-funding not yet contracted"],
      assumptions: ["Two partners at \u20B90.40 Cr each"],
      link: "/admin/rankings",
      workflow: ["Dean, Research", "Chairman", "Finance Head"]
    }
  ];
}
const PAST_DECISIONS = [
  { title: "Pune intake marketing push (\u20B90.45 Cr)", approved: "12 Aug 2026", expected: "Intake 260 at Pune", outcome: "Intake 236 (91% of plan)", status: "Partly delivered", tone: "warning" },
  { title: "NIRF evidence plan for Ken42 University", approved: "28 Sep 2026", expected: "+2.0 NIRF score by Jan", outcome: "+1.1 so far (62.4 \u2192 63.5); 2 of 5 evidence plans started", status: "In progress", tone: "info" },
  { title: "Hostel fee instalment option at School of Design", approved: "7 Oct 2026", expected: "Collections \u2265 92%", outcome: "Collections 93.5% (+0.7 pts YoY)", status: "Delivered", tone: "success" },
  { title: "Online learner re-engagement campaign", approved: "21 Oct 2026", expected: "Retention \u2265 92%", outcome: "Retention 90.3% (\u22120.9 pts YoY)", status: "Not delivered", tone: "danger" }
];
function seedGoals() {
  const g = agg("group");
  const G = (o) => ({ status: "active", initiatives: [], risks: [], ...o });
  return [
    G({ id: "g-enrol", elapsed: 0.4, pillar: "growth", title: "Grow active students to 4,500 by AY 2028-29", baseline: 3610, target: 4500, current: g.students, unit: "students", history: [3610, 3590, 3540, 3902, 3905], dir: "up", owner: "Prof. Anil Deshpande, Vice-Chancellor", review: "15 Jan 2027", deadline: "Jul 2028", initiatives: ["2027 seat-fill recovery plan", "Additional B.Tech CS section at Pune"], risks: ["MBA and B.Des seat fill down 20+ pts"] }),
    G({ id: "g-online", elapsed: 0.4, pillar: "growth", title: "Grow Ken42 Online to 1,200 learners", baseline: 612, target: 1200, current: agg("onl").students, unit: "learners", history: [560, 590, 612, 690, 703], dir: "up", owner: "Mr. Karthik Rao, Chief Executive, Ken42 Online", review: "21 Dec 2026", deadline: "Mar 2028", initiatives: ["Online recovery programme"], risks: ["Intake 88% of plan", "Retention falling"] }),
    G({ id: "g-seat", elapsed: 0.55, pillar: "growth", title: "Seat utilisation above 90% on every campus", baseline: 84, target: 90, current: g.seatUtil, unit: "%", history: [84, 84, 85.1, 86.9, g.seatUtil], dir: "up", owner: "Mr. Ravi Kumar, Head of Admissions", review: "15 Jan 2027", deadline: "Aug 2027", initiatives: ["Pune capacity plan"], risks: ["Pune at 79% and Online at 70%"] }),
    G({ id: "g-coll", elapsed: 0.75, pillar: "financial", title: "Collect 95% of fees due by 31 March", baseline: 88.2, target: 95, current: g.collRate, unit: "%", history: HISTORY.collectionRate, dir: "up", owner: "Ms. Priya Nair, Finance Head", review: "31 Dec 2026", deadline: "31 Mar 2027", initiatives: ["90-day overdue follow-up", "Online recovery programme"], risks: ["Online at 80.4%"] }),
    G({ id: "g-surplus", elapsed: 0.7, pillar: "financial", title: "Operating surplus margin of 33% in FY 2026-27", baseline: 31, target: 33, current: finance("group").marginForecast, unit: "%", history: [31, 31.6, 32.4, 32.8, finance("group").marginForecast], dir: "up", owner: "Ms. Priya Nair, Finance Head", review: "31 Jan 2027", deadline: "31 Mar 2027", initiatives: ["Budget reallocation", "Capital hold until April"], risks: ["Online revenue \u20B93.60 Cr below budget"] }),
    G({ id: "g-budget", elapsed: 0.7, pillar: "financial", title: "Keep spending within the \u20B975.80 Cr budget", baseline: 100, target: 100, current: g.forecast / g.budget * 100, unit: "% of budget", history: [98.2, 99.1, 99.6, 100.3, g.forecast / g.budget * 100], dir: "down", owner: "Ms. Priya Nair, Finance Head", review: "18 Dec 2026", deadline: "31 Mar 2027", initiatives: ["Budget reallocation"], risks: ["Capital at 107%"] }),
    G({ id: "g-ret", elapsed: 0.5, pillar: "academic", title: `First-year retention at ${TARGETS.retention}% across the group`, baseline: 93, target: TARGETS.retention, current: g.retention, unit: "%", history: [93, 93.4, 93.4, 94, g.retention], dir: "up", owner: "Prof. Lakshmi Rao, Dean of Academics", review: "15 Jan 2027", deadline: "Aug 2027", initiatives: ["Attendance recovery for 1,034 students"], risks: ["Online retention 90.3%"] }),
    G({ id: "g-pass", elapsed: 0.5, pillar: "academic", title: "End-semester pass rate of 88%", baseline: 85.9, target: 88, current: g.pass, unit: "%", history: [85.9, 86.2, 86, 86.1, g.pass], dir: "up", owner: "Dr. Meera Kulkarni, Controller of Examinations", review: "20 Jan 2027", deadline: "Jun 2027", initiatives: ["Remedial slots before exams"], risks: ["Pune and Online declining"] }),
    G({ id: "g-nirf", elapsed: 0.6, pillar: "research", title: "Ken42 University in the NIRF University top 10", baseline: 62.4, target: 68, current: INSTX.ku.nirf.today, unit: "score (estimate)", history: HISTORY.nirfKU, dir: "up", owner: "Prof. Anil Deshpande, Vice-Chancellor", review: "8 Jan 2027", deadline: "NIRF 2027", initiatives: ["NIRF evidence plan", "Research incentive scheme (proposed)"], risks: ["Perception at 68% of peers"], estimate: true }),
    G({ id: "g-naac", elapsed: 0.6, pillar: "research", title: "NAAC A+ for School of Design at the 2027 visit", baseline: 3.12, target: 3.26, current: INSTX.sod.naac.today, unit: "CGPA (estimate)", history: [3.12, 3.13, 3.15, 3.16, 3.18], dir: "up", owner: "Prof. Nandita Sharma, Director", review: "30 Jan 2027", deadline: "2027 visit", initiatives: ["SSR evidence completion"], risks: ["Criterion 3 research evidence"], estimate: true }),
    // Ken42 University, the same figure the Dean of Research works from (Research: 212 of 300)
    G({ id: "g-pubs", elapsed: 0.3, pillar: "research", title: "300 Scopus-indexed publications a year at Ken42 University", baseline: research("ku").pubsPrev, target: 300, current: research("ku").pubs, unit: "papers", history: [164, 171, 179, research("ku").pubsPrev, research("ku").pubs], dir: "up", owner: "Prof. Farhan Qureshi, Dean of Research", review: "15 Jan 2027", deadline: "Mar 2028", initiatives: ["Link 38 papers to Scopus IDs"], risks: [] }),
    // Ken42 University, the same figure the Placement Head works from (315 of 530, 59.4%)
    G({ id: "g-place", elapsed: 0.5, pillar: "employability", title: `Place ${PLACE_GOAL}% of the Ken42 University final-year batch`, baseline: 61, target: PLACE_GOAL, current: D.placementPct ? D.placementPct() : agg("ku").placement, lastYearSameWeek: agg("ku").placementPrev, unit: "%", history: [41, 61, 0, 21, agg("ku").placement], dir: "up", owner: "Dean of Academics with the Placement cell", review: "31 Jan 2027", deadline: "Jun 2027", initiatives: ["Employer outreach for January drives"], risks: [`${fmt.pts(g.placement - g.placementPrev, 0)} vs same week last year`], seasonal: true }),
    G({ id: "g-ctc", elapsed: 0.5, pillar: "employability", title: "Median compensation of \u20B98.0 LPA", baseline: 6.8, target: 8, current: g.ctc, unit: "\u20B9 LPA", history: [6.8, 6.9, 7, 7.1, g.ctc], dir: "up", owner: "Dean of Academics with the Placement cell", review: "31 Jan 2027", deadline: "Jun 2027", initiatives: [], risks: ["Online median falling"] })
  ];
}
const PILLARS = [["growth", "Growth"], ["financial", "Financial performance"], ["academic", "Academic excellence"], ["research", "Research and reputation"], ["employability", "Employability"]];
function goalStatus(gl) {
  if (gl.status === "proposed") return { label: "Proposed", tone: "info", proj: null, pct: 0, expected: 0 };
  const span = gl.target - gl.baseline, el = gl.elapsed ?? 0.5;
  const reached = gl.dir === "down" ? gl.current <= gl.target : gl.current >= gl.target;
  const pct = span === 0 ? reached ? 100 : 0 : clamp((gl.current - gl.baseline) / span * 100, -50, 150);
  const proj = span === 0 || gl.seasonal ? null : gl.current + (gl.current - gl.baseline) / Math.max(el, 0.05) * (1 - el);
  let label, tone;
  if (reached) {
    label = "Achieved";
    tone = "success";
  } else if (gl.dir === "down") {
    const over = gl.current - gl.target;
    label = over > 1.5 ? "Off track" : over > 0.2 ? "At risk" : "On track";
    tone = over > 1.5 ? "danger" : over > 0.2 ? "warning" : "success";
  } else if (gl.seasonal) {
    const behind = (gl.lastYearSameWeek ?? gl.current) - gl.current;
    label = behind > 5 ? "Off track" : behind > 0 ? "At risk" : "On track";
    tone = behind > 5 ? "danger" : behind > 0 ? "warning" : "success";
  } else if (pct <= 0) {
    // No movement from the baseline yet: behind, however early it is
    label = "At risk";
    tone = "warning";
  } else {
    const gap = pct - el * 100;
    label = gap >= -10 ? "On track" : gap >= -30 ? "At risk" : "Off track";
    tone = gap >= -10 ? "success" : gap >= -30 ? "warning" : "danger";
  }
  return { label, tone, proj, pct, expected: el * 100 };
}
function fmtGoal(g, v) {
  if (v == null) return "\u2014";
  if (g.unit === "%" || g.unit === "% of budget") return fmt.pct(v);
  if (g.unit === "\u20B9 LPA") return `\u20B9${(+v).toFixed(1)} LPA`;
  if (g.unit.startsWith("CGPA")) return (+v).toFixed(2);
  if (g.unit.startsWith("score")) return (+v).toFixed(1);
  return fmt.n(v);
}
/** A new objective for a measure that already has a goal updates that goal (one objective, one target) */
const GOAL_MATCH = [["g-ret", /retention|retain/i], ["g-place", /\bplace|placement/i], ["g-coll", /collect/i]];
function matchGoal(p) {
  const m = GOAL_MATCH.find(([, re]) => re.test(p.title || ""));
  return m ? m[0] : null;
}
function mergeGoal(old, p) {
  return { ...old, title: old.id === "g-ret" ? `First-year retention at ${p.target}% across the group` : p.title, target: p.target, baseline: p.baseline ?? old.baseline, owner: p.owner || old.owner, deadline: p.deadline || old.deadline, review: p.review || old.review, milestones: p.milestones, stakeholders: p.stakeholders, measures: p.measures, merged: true, status: "active" };
}
function proposeObjective(text) {
  const t = text.toLowerCase();
  const m = t.match(/(\d+)\D+(?:top\s*)?(\d+)/);
  if (/nirf|rank/.test(t)) {
    const from = m ? +m[1] : DATA_RANK, to = m ? +m[2] : 10;
    const need = scoreForRank(to), now = INSTX.ku.nirf.today;
    return {
      pillar: "research",
      title: `Improve NIRF rank from ${from} to ${to}`,
      baseline: now,
      target: r1(need),
      current: now,
      unit: "score (estimate)",
      dir: "up",
      owner: "Prof. Anil Deshpande, Vice-Chancellor",
      deadline: "NIRF 2028",
      review: "Quarterly",
      estimate: true,
      milestones: [["Jan 2027", "All five evidence gaps closed (+2.6 est.)"], ["Jun 2027", "Research incentive scheme live; 18 PhD faculty hired"], ["NIRF 2027", `Score \u2265 ${r1(now + 2.6)} (estimate)`], ["NIRF 2028", `Score \u2265 ${r1(need)} for the top ${to} (estimate)`]],
      stakeholders: [["Vice-Chancellor", "Accountable for the target"], ["Dean, Research", "Publications and grants"], ["Dean of Academics", "Faculty qualifications, graduation outcomes"], ["Finance Head", "Investment allocation"]],
      measures: ["NIRF score by parameter (quarterly estimate)", "Scopus-linked publications", "PhD faculty share", "Perception survey response rate"],
      note: from !== DATA_RANK ? `You said rank ${from}; the Ranking workspace predicts ${INSTX.ku.nirf.predicted} for Ken42 University in the NIRF University list. KAI has used the dataset score of ${now}.` : null
    };
  }
  const pctm = t.match(/(\d+(?:\.\d+)?)\s*%/);
  if (/collect/.test(t)) return { pillar: "financial", title: `Collect ${pctm ? pctm[1] : 95}% of fees due`, baseline: r1(agg("group").collRate), target: pctm ? +pctm[1] : 95, current: agg("group").collRate, unit: "%", dir: "up", owner: "Ms. Priya Nair, Finance Head", deadline: "31 Mar 2028", review: "Monthly", milestones: [["Mar 2027", "95% of fees due"], ["Sep 2027", "Online at 92%"]], stakeholders: [["Finance Head", "Accountable"], ["Online CEO", "Online collections"]], measures: ["Collections vs due by institution"] };
  if (/place/.test(t)) {
    const now = D.placementPct ? D.placementPct() : r1(agg("ku").placement);
    return { pillar: "employability", title: `Place ${pctm ? pctm[1] : PLACE_GOAL}% of graduating students`, baseline: now, target: pctm ? +pctm[1] : PLACE_GOAL, current: now, unit: "%", dir: "up", owner: "Prof. Anil Deshpande, Vice-Chancellor", deadline: "Jun 2027", review: "Monthly", seasonal: true, milestones: [["Mar 2027", "Every final-year student readiness-scored and coached"], ["Jun 2027", `${pctm ? pctm[1] : PLACE_GOAL}% placed`]], stakeholders: [["Ms. Nandini Shetty, Placement Head", "Placement readiness and career support"], ["Prof. Lakshmi Rao, Dean of Academics", "Department interventions with the HODs"]], measures: ["Final-year placed", "Readiness by programme"] };
  }
  if (/retention|retain/.test(t)) return { pillar: "academic", title: `First-year retention at ${pctm ? pctm[1] : TARGETS.retention}% across the group`, baseline: r1(agg("group").retention), target: pctm ? +pctm[1] : TARGETS.retention, current: agg("group").retention, unit: "%", dir: "up", owner: "Prof. Anil Deshpande, Vice-Chancellor", deadline: "Aug 2028", review: "Termly", milestones: [["Mar 2027", "Recovery plan running in every department"], ["Aug 2027", "Online \u2265 92%"]], stakeholders: [["Prof. Lakshmi Rao, Dean of Academics", "Department interventions with the HODs"]], measures: ["First-year retention by institution"] };
  const nm = t.match(/(\d[\d,]*)\s*(students|learners)/);
  return { pillar: "growth", title: text.replace(/^make\s+/i, "").replace(/\s+a strategic.*$/i, "").replace(/^./, (c) => c.toUpperCase()), baseline: agg("group").students, target: nm ? +nm[1].replace(/,/g, "") : 4500, current: agg("group").students, unit: "students", dir: "up", owner: "Prof. Anil Deshpande, Vice-Chancellor", deadline: "Jul 2028", review: "Quarterly", milestones: [["Jul 2027", "Intake at plan on every campus"]], stakeholders: [["Vice-Chancellor", "Accountable"], ["Admissions Head", "Seat fill"]], measures: ["Active students", "Intake vs plan"] };
}
/** Ken42 University's NIRF University rank in the data (estimate): Rubina's example, 18 */
const DATA_RANK = +((String(INSTX.ku.nirf.predicted).match(/\d+/) || [18])[0]);
function scoreForRank(rank) {
  const c = RANK_CURVE;
  for (let i = 0; i < c.length - 1; i++) {
    const [r0, s0] = c[i], [r1_, s1] = c[i + 1];
    if (rank <= r0 && rank >= r1_) return s0 + (s1 - s0) * (r0 - rank) / (r0 - r1_);
  }
  return rank > c[0][0] ? c[0][1] : c[c.length - 1][1];
}
function rankForScore(score) {
  const c = RANK_CURVE;
  for (let i = 0; i < c.length - 1; i++) {
    const [r0, s0] = c[i], [r1_, s1] = c[i + 1];
    if (score >= s0 && score <= s1) return Math.round(r0 - (score - s0) / (s1 - s0) * (r0 - r1_));
  }
  return score < c[0][1] ? c[0][0] : 1;
}
const RANK_INITIATIVES = [
  { id: "ri-scopus", name: "Link 38 Scopus-indexed papers to author IDs", param: "RPC", gain: 0.9, cost: 0.02, months: 1, term: "short", owner: "Prof. Farhan Qureshi, Dean of Research", dep: "Faculty author IDs", evidence: true },
  { id: "ri-phddata", name: "Add PhD faculty data for 2 programmes", param: "TLR", gain: 0.6, cost: 0, months: 1, term: "short", owner: "Registrar office", dep: "HR records", evidence: true },
  { id: "ri-salary", name: "Median salary data from placement records", param: "GO", gain: 0.5, cost: 0, months: 1, term: "short", owner: "Placement cell", dep: "Offer letters", evidence: true },
  { id: "ri-oi", name: "Sustainability and accessibility evidence", param: "OI", gain: 0.3, cost: 0.03, months: 2, term: "short", owner: "IQAC", dep: "Facilities audit", evidence: true },
  { id: "ri-survey", name: "Alumni and employer perception survey", param: "PR", gain: 0.3, cost: 0.05, months: 2, term: "short", owner: "Placement cell", dep: "Alumni database", evidence: true },
  { id: "ri-incentive", name: "Research incentive and publication support scheme", param: "RPC", gain: 1.4, cost: 0.85, months: 18, term: "long", owner: "Prof. Farhan Qureshi, Dean of Research", dep: "Board approval of policy" },
  { id: "ri-phdhire", name: "Hire 18 PhD faculty in Computing and Engineering", param: "TLR", gain: 1.2, cost: 3.2, months: 9, term: "long", owner: "Prof. Lakshmi Rao, Dean of Academics", dep: "Recruitment budget; FY 2027-28 budget" },
  { id: "ri-consult", name: "Industry-sponsored research and consultancy cell", param: "RPC", gain: 0.7, cost: 0.6, months: 12, term: "long", owner: "Prof. Farhan Qureshi, Dean of Research", dep: "Two industry partners" },
  { id: "ri-gate", name: "Higher-studies tracking and GATE/NET coaching", param: "GO", gain: 0.6, cost: 0.3, months: 10, term: "long", owner: "Prof. Lakshmi Rao, Dean of Academics", dep: "Alumni tracking" },
  { id: "ri-perception", name: "Academic conclave, peer outreach and active MoUs", param: "PR", gain: 0.8, cost: 0.5, months: 12, term: "long", owner: "Prof. Anil Deshpande, Vice-Chancellor", dep: "MoU activity (NAAC weak area)" },
  { id: "ri-diversity", name: "Out-of-state and women scholarships", param: "OI", gain: 0.4, cost: 0.4, months: 12, term: "long", owner: "Mr. Ravi Kumar, Head of Admissions", dep: "2027 admissions cycle" },
  { id: "ri-ip", name: "Patents and IP filing support", param: "RPC", gain: 0.4, cost: 0.25, months: 12, term: "long", owner: "Prof. Farhan Qureshi, Dean of Research", dep: "IP policy" }
];
function rankingPlan(opts = {}) {
  const target = opts.targetRank ?? 10, horizon = opts.horizon ?? 24, cap = opts.budget ?? 2.5, peerDrift = opts.peerDrift ?? 1;
  const stated = opts.rankBasis === "The rank I stated" && opts.statedRank ? opts.statedRank : null;
  const now = stated ? r1(scoreForRank(stated)) : INSTX.ku.nirf.today, cycles = Math.max(1, Math.round(horizon / 12));
  const need = scoreForRank(target) + peerDrift * (cycles - 1);
  const gap = need - now;
  const pool = RANK_INITIATIVES.filter((x) => x.months <= horizon).map((x) => ({ ...x, eff: x.cost === 0 ? 1e9 : x.gain / x.cost }));
  pool.sort((a, b) => (b.evidence ? 1 : 0) - (a.evidence ? 1 : 0) || b.eff - a.eff);
  const chosen = [];
  let spend = 0, gain = 0;
  for (const x of pool) {
    if (spend + x.cost <= cap + 1e-9) {
      chosen.push(x);
      spend += x.cost;
      gain += x.gain;
    }
  }
  const capParam = (p) => NIRF_PARAMS.find((q) => q.id === p);
  const byParam = NIRF_PARAMS.map((p) => {
    const g = sum(chosen.filter((c) => c.param === p.id), "gain");
    const room = p.weight - p.today;
    const eg = Math.min(g, room * 0.6);
    return { ...p, gain: r2(eg), to: r1(p.today + eg), peerGap: p.kaiTarget - p.today };
  });
  const est = sum(byParam, "gain");
  const low = now + est * 0.7, high = now + est * 1.15;
  const reach = high >= need ? low >= need ? "Likely within the horizon" : "Possible, not assured" : "Unlikely with this budget and horizon";
  const timeline = chosen.map((x) => ({ ...x, start: x.term === "short" ? "Jan 2027" : "Apr 2027", end: x.months <= 2 ? "Feb 2027" : x.months <= 12 ? "Mar 2028" : "Sep 2028" }));
  const missing = ["38 Scopus papers not linked to author IDs", "PhD faculty data for 2 programmes", "Median salary from placement records", "Sustainability and accessibility proof", "Alumni and employer perception survey"];
  return { stated, target, horizon, cap, now, need: r1(need), gap: r1(gap), chosen, spend: r2(spend), est: r2(est), low: r1(low), high: r1(high), estRankLow: rankForScore(high), estRankHigh: rankForScore(low), reach, byParam, timeline, missing, cycles, peerDrift };
}
const BUDGET_DEFAULTS = { growth: 15, fee: 6, salary: 7, collection: 94, research: 3.2, programmes: 2, capex: 16 };
const SCENARIOS = { conservative: { growth: 8, fee: 4, salary: 8, collection: 91, research: 2.6, programmes: 1, capex: 12 }, base: { ...BUDGET_DEFAULTS }, aggressive: { growth: 22, fee: 8, salary: 7, collection: 96, research: 4, programmes: 3, capex: 20 } };
/** FY 2026-27 research budget: "no reduction in research investment" keeps every scenario at or above it */
const RESEARCH_NOW = 2.4;
function budgetModel(p) {
  p = { ...BUDGET_DEFAULTS, ...p };
  if (p.holdResearch && p.research < RESEARCH_NOW) p = { ...p, research: RESEARCH_NOW, researchRaised: true };
  const insts = INST.map((i) => {
    const a = agg(i.id), X = INSTX[i.id].fin;
    const share = a.students / agg("group").students;
    const feePer = a.net / a.students;
    const otherIncome = X.revBudget - a.net;
    const added = a.intake * p.growth / 100;
    const students = a.students + added;
    const progShare = i.id === "ku" ? (p.programmes >= 1 ? 1 : 0) + (p.programmes >= 3 ? 1 : 0) : i.id === "onl" ? p.programmes >= 2 ? 1 : 0 : 0;
    const progStudents = progShare * 60, progFee = progShare * 60 * 0.026;
    const feeIncome = students * feePer * (1 + p.fee / 100) + progFee;
    const scholarships = feeIncome * 0.016;
    const income = feeIncome - scholarships + otherIncome * 1.04;
    const collections = (feeIncome - scholarships) * p.collection / 100 + otherIncome * 1.04;
    const baseOpex = a.budget - X.capexBudget;
    const employee = baseOpex * (46 / 58.1) * (1 + p.salary / 100) * (1 + added / a.students * 0.55) + progShare * 0.62;
    const academic = baseOpex * (10.2 / 58.1) * (1 + 0.05 + added / a.students * 0.6) + progShare * 0.35;
    const admin = baseOpex * (2.1 / 58.1) * 1.05 + progShare * 0.1;
    const researchExp = p.research * share * (i.id === "ku" ? 1.25 : i.id === "sod" ? 0.9 : 0.4);
    const capex = p.capex * (X.capexBudget / 17.7) + progShare * 0.8;
    const shared = X.shared * 1.05, dep = X.depreciation + capex * 0.08, fin = Math.max(0, X.finance - (i.id === "ku" ? 0.6 : 0.1));
    const opex = employee + academic + admin + researchExp;
    const surplus = income - opex - shared - dep - fin;
    return { id: i.id, name: i.short, students, added, progStudents, feeIncome, scholarships, income, collections, otherIncome: otherIncome * 1.04, employee, academic, admin, research: researchExp, opex, capex, shared, dep, fin, surplus, margin: surplus / income * 100 };
  });
  const rs = sum(insts, "research");
  insts.forEach((x) => {
    x.research = x.research / rs * p.research;
    x.opex = x.employee + x.academic + x.admin + x.research;
    x.surplus = x.income - x.opex - x.shared - x.dep - x.fin;
    x.margin = x.surplus / x.income * 100;
  });
  const T = (k) => sum(insts, k);
  const group = { students: T("students"), feeIncome: T("feeIncome"), scholarships: T("scholarships"), income: T("income"), collections: T("collections"), employee: T("employee"), academic: T("academic"), admin: T("admin"), research: T("research"), opex: T("opex"), capex: T("capex"), shared: T("shared"), dep: T("dep"), fin: T("fin"), surplus: T("surplus") };
  group.margin = group.surplus / group.income * 100;
  const opening = 38.6, loanRepay = 4;
  const cashOut = group.opex + group.shared + group.fin + group.capex + loanRepay;
  const qIn = [0.38, 0.22, 0.27, 0.13], qOut = [0.24, 0.26, 0.25, 0.25];
  let cash = opening;
  const quarters = ["Q1 Apr\u2013Jun", "Q2 Jul\u2013Sep", "Q3 Oct\u2013Dec", "Q4 Jan\u2013Mar"].map((q, i) => {
    const inn = group.collections * qIn[i], out = cashOut * qOut[i];
    cash += inn - out;
    return { q, inflow: inn, outflow: out, closing: cash };
  });
  group.closingCash = cash;
  group.opening = opening;
  group.cashOut = cashOut;
  group.receivables = group.income - group.collections;
  const base2627 = finance("group");
  const depts = SCHOOLS.map((s) => {
    const inst = insts.find((x) => x.id === s.inst);
    const instStudents = sum(SCHOOLS.filter((z) => z.inst === s.inst), "students");
    const sh = s.students / instStudents;
    return { name: s.name, inst: INSTM[s.inst].short, employee: inst.employee * sh, academic: inst.academic * sh, research: inst.research * (s.grants / sum(SCHOOLS.filter((z) => z.inst === s.inst), "grants")), total: inst.employee * sh + inst.academic * sh + inst.research * (s.grants / sum(SCHOOLS.filter((z) => z.inst === s.inst), "grants")) };
  });
  const risks = [];
  if (p.collection > agg("group").collRate + 3) risks.push(`Collection efficiency of ${p.collection}% is ${fmt.pts(p.collection - agg("group").collRate)} above today's ${fmt.pct(agg("group").collRate)}.`);
  if (p.salary > p.fee) risks.push(`Salaries rise faster (${p.salary}%) than fees (${p.fee}%); margin compresses in later years.`);
  if (p.growth > 12) risks.push(`${p.growth}% intake growth exceeds the last three years (average 5.6%); 2027 MBA and B.Des fill is down 20+ points.`);
  const onlI = insts.find((x) => x.id === "onl");
  if (onlI.margin < 25) risks.push(`Ken42 Online margin of ${fmt.pct(onlI.margin)} depends on recovering collections.`);
  if (group.closingCash < group.cashOut / 4) risks.push(`Closing cash covers under three months of outflows.`);
  if (p.capex > 18) risks.push(`Capital plan of ${fmt.cr(p.capex, 1)} is above this year's \u20B919.00 Cr forecast.`);
  const assumptions = [`Intake grows ${p.growth}% on the AY 2026-27 intake of ${fmt.n(agg("group").intake)}`, `Fees increase ${p.fee}% for all continuing and new students`, `Salary increments of ${p.salary}% plus faculty for added students (1:20)`, `Collection efficiency ${p.collection}% of fees billed`, p.holdResearch ? `Research expenditure ${fmt.cr(p.research, 2)}: no reduction in research investment, so at least the 2026-27 budget of \u20B92.40 Cr in every scenario${p.researchRaised ? " (raised to that floor)" : ""}` : `Research expenditure ${fmt.cr(p.research, 2)} (2026-27 budget \u20B92.40 Cr)`, `${p.programmes} new programme${p.programmes === 1 ? "" : "s"} of 60 seats at \u20B92.6 L a year`, `Capital investment ${fmt.cr(p.capex, 1)}; loan repayment \u20B94.00 Cr`, "Shared services +5%; scholarships 1.6% of fees", "Opening cash \u20B938.60 Cr (Tally bank balances, illustrative)"];
  return { p, insts, group, quarters, depts, risks, assumptions, base: { income: base2627.revForecast, opex: base2627.opexForecast, surplus: base2627.surplusForecast, capex: base2627.capexForecast } };
}
const PROGRAMMES = [
  { id: "msc-ai", name: "M.Sc Artificial Intelligence", inst: "ku", campus: "Bengaluru", seats: 60, fee: 2.8, demandBase: "M.Sc Data Science: 410 applications for 60 seats; 1,140 AI-related enquiries", proxyFill: [0.62, 0.82, 0.95], faculty: 5, facultyAvail: 2, capex: 0.9, ctc: 8.2, approval: "UGC (university programme) \u2014 internal Academic Council", launch: "Jul 2027" },
  { id: "mba-ba", name: "MBA Business Analytics", inst: "ku", campus: "Bengaluru", seats: 60, fee: 4.2, demandBase: "MBA fill 54.3% vs 78.0% last year; 620 analytics enquiries", proxyFill: [0.38, 0.55, 0.72], faculty: 4, facultyAvail: 1, capex: 0.3, ctc: 7.1, approval: "AICTE approval for a new MBA programme", launch: "Jul 2028" },
  { id: "btech-rob", name: "B.Tech Robotics and Automation", inst: "ku", campus: "Pune", seats: 60, fee: 3.4, demandBase: "B.Tech Electronics 980 applications; 410 robotics enquiries; Pune labs at 57% use", proxyFill: [0.58, 0.78, 0.92], faculty: 6, facultyAvail: 3, capex: 2.1, ctc: 6.8, approval: "AICTE approval (UG engineering)", launch: "Jul 2028" }
];
function programmeAssessment(opts = {}) {
  const sc = opts.scenario || "base", mult = sc === "low" ? 0.8 : sc === "high" ? 1.15 : 1;
  return PROGRAMMES.map((pg) => {
    const years = [1, 2, 3, 4].map((y) => {
      const fill = Math.min(1, (pg.proxyFill[Math.min(2, y - 1)] || 0.95) * mult);
      const cohorts = Math.min(y, pg.id === "btech-rob" ? 4 : 2);
      const students = Math.round(pg.seats * fill) * cohorts;
      const revenue = students * pg.fee / 100;
      const facultyNeeded = Math.ceil(students / 20) + 1;
      const facCost = Math.max(0, facultyNeeded - pg.facultyAvail) * 0.16 + 0.12;
      const opCost = facCost + revenue * 0.12 + 0.15;
      const capex = y === 1 ? pg.capex : y === 2 ? pg.capex * 0.3 : 0;
      return { y, fill, students, revenue, cost: opCost, capex, contribution: revenue - opCost - capex };
    });
    let cum = 0, payback = null;
    years.forEach((x) => {
      cum += x.contribution;
      if (payback == null && cum >= 0) payback = x.y;
    });
    const rev3 = sum(years.slice(0, 3), "revenue"), contrib3 = sum(years.slice(0, 3), "contribution");
    const score = pg.proxyFill[0] * 40 + (contrib3 > 0 ? 25 : 5) + pg.facultyAvail / pg.faculty * 20 + (pg.id === "mba-ba" ? 0 : 15);
    return { ...pg, years, payback, rev3, contrib3, score: Math.round(score), recommend: pg.id === "mba-ba" ? "Defer \u2014 run as an MBA specialisation first" : pg.id === "msc-ai" ? "Launch first (Jul 2027)" : "Launch second (Jul 2028, after AICTE approval)" };
  });
}
// capacityPlan comes from the shared capacity model (store/capacityModel.ts, lifted unchanged from here) so the cockpit,
// the Capacity deliverable and the connected analysis read the same arithmetic
function brief(state) {
  const g = agg("group"), f = finance("group"), onl = agg("onl");
  const ahead = CAMPUS.filter((c) => c.intake >= c.intakeTarget).map((c) => c.full.replace("Ken42 University \xB7 ", "Ken42 University ").replace("Ken42 School of Design", "School of Design").replace("Ken42 Online", "Ken42 Online"));
  const pend = (state?.decisions || []).filter((d) => d.status === "pending");
  const overall = g.intake / g.intakeTarget >= 0.97 && f.surplusVar > -3 ? "broadly on track" : "behind plan";
  const lines = [
    `Your institutions are ${overall} for ${REPORT_DATE.ay}: ${fmt.n(g.students)} active students, ${fmt.delta(g.students, g.studentsPrev)} on last year, with intake ahead of plan at ${ahead.length} of 4 campuses (${ahead.join(" and ")}).`,
    `Collections are ${fmt.pct(g.collRate)} of amounts due against a ${TARGETS.collection}% goal; Ken42 Online has slipped to ${fmt.pct(onl.collRate)} and drives most of the ${fmt.crs(f.surplusVar)} surplus variance to budget.`,
    `${pend.length} decision${pend.length === 1 ? "" : "s"} await${pend.length === 1 ? "s" : ""} you, ${pend.filter((d) => d.urgency <= 2).length} this week \u2014 including the \u20B92.40 Cr budget reallocation and the research investment the NIRF plan needs.`
  ];
  const focus = [
    { n: 1, title: "Stabilise Ken42 Online", text: `Collections ${fmt.pct(onl.collRate)}, retention ${fmt.pct(onl.retention)}, surplus ${fmt.crs(finance("onl").surplusVar)} vs budget.`, to: "/admin/chair/decisions/d-onl", cta: "Review the recovery programme" },
    { n: 2, title: "Decide the NIRF research investment", text: `KU is ${r1(INSTX.ku.nirf.goal - INSTX.ku.nirf.today)} points from the top-10 cut-off; the data window closes in January.`, to: "/admin/chair/decisions/d-research", cta: "Open the decision" },
    { n: 3, title: "Protect 2027 admissions", text: `Offer acceptance ${fmt.pct(ADM_FUNNEL.offerAcceptance)} vs ${fmt.pct(ADM_FUNNEL.offerAcceptancePrev)} last year; MBA and B.Des 20+ points behind.`, to: "/admin/intel/admissions", cta: "See admissions" }
  ];
  return { lines, focus, pending: pend.length, urgent: pend.filter((d) => d.urgency <= 2).length };
}
function seedInitiatives() {
  return [
    { id: "in-nirf-ev", title: "NIRF evidence plan \xB7 Ken42 University", owner: "Prof. Anil Deshpande, Vice-Chancellor", from: "Approved 28 Sep 2026", due: "8 Jan 2027", progress: 40, status: "On track", tone: "success", metric: `Score ${INSTX.ku.nirf.today} (from 46.3)`, sub: [["Dean, Research", "Link 38 Scopus papers", "In progress"], ["Registrar office", "Student count before data window", "On track"], ["Placement cell", "Alumni and employer survey", "Not started"]] },
    { id: "in-onl-reengage", title: "Online learner re-engagement campaign", owner: "Mr. Karthik Rao, Chief Executive, Ken42 Online", from: "Approved 21 Oct 2026", due: "31 Dec 2026", progress: 70, status: "Behind", tone: "danger", metric: `Retention ${fmt.pct(agg("onl").retention)} vs 92% expected`, sub: [["Online success team", "Call 180 inactive learners", "Done"], ["Academic team", "Weekly live sessions", "Behind"]] },
    { id: "in-overdue", title: "90-day overdue follow-up \xB7 group", owner: "Dr. Kavitha Iyer, Registrar", from: "Approved 2 Dec 2026", due: "31 Jan 2027", progress: 25, status: "On track", tone: "success", metric: `${fmt.cr(agg("group").overdue)} overdue`, sub: [["Registrars", "Named owners per student", "In progress"]] }
  ];
}
const AGENTS = {
  budget: {
    name: "Institutional Budget Creation Agent",
    icon: "wallet",
    sources: ["Finance ledger (Tally, illustrative)", "Budget 2026-27 and actuals", "Ken42 fee module: demand and collections", "Admissions CRM: 2027 intake", "HR payroll summary", "Purchase orders and commitments"],
    tools: ["Ledger reader", "Fee demand forecaster", "Intake projector", "Payroll cost model", "Cash-flow simulator", "Budget composer"],
    questions: [{ id: "growth", q: "What student intake growth should the budget assume?", type: "number", unit: "%", def: 15 }, { id: "salary", q: "What salary increment should be planned?", type: "number", unit: "%", def: 7 }, { id: "programmes", q: "How many new programmes start in FY 2027-28?", type: "number", unit: "", def: 2 }, { id: "fee", q: "What fee increase should be assumed?", type: "number", unit: "%", def: 6 }]
  },
  ranking: {
    name: "Institutional Ranking and Accreditation Agent",
    icon: "trophy",
    sources: ["NIRF 2025 submitted data", "Ranking and Accreditation workspace", "Faculty and publications records", "Placement records", "Peer benchmarks (published NIRF data)"],
    tools: ["NIRF parameter model", "Evidence-gap finder", "Peer benchmark comparator", "Initiative impact estimator", "Investment optimiser"],
    questions: [{ id: "framework", q: "Which ranking or accreditation should the plan follow?", type: "choice", options: ["NIRF", "NAAC", "NBA", "QS", "THE"], def: "NIRF" }, { id: "rankBasis", q: "Which current position should KAI plan from?", type: "choice", options: [`Dataset estimate: KU ${INSTX.ku.nirf.predicted} (score ${INSTX.ku.nirf.today})`, "The rank I stated"], def: `Dataset estimate: KU ${INSTX.ku.nirf.predicted} (score ${INSTX.ku.nirf.today})` }, { id: "targetRank", q: "Target NIRF University rank", type: "number", unit: "", def: 10 }, { id: "horizon", q: "Time horizon (months)", type: "number", unit: "months", def: 24 }, { id: "budget", q: "Investment ceiling", type: "number", unit: "\u20B9 Cr", def: 2.5 }]
  },
  growth: {
    name: "New Programme Feasibility Agent",
    icon: "trend-up",
    sources: ["Admissions CRM: enquiries and applications", "Programme conversion history", "Seat utilisation and timetable", "Faculty availability", "Placement outcomes", "Fee structures", "External market data (not connected)"],
    tools: ["Demand estimator", "Capacity checker", "Faculty planner", "Programme P&L model", "Launch sequencer"],
    questions: [{ id: "scenario", q: "Which demand scenario should lead the recommendation?", type: "choice", options: ["low", "base", "high"], def: "base" }, { id: "campus", q: "Prefer delivering new engineering at the under-used Pune campus?", type: "choice", options: ["Yes", "No"], def: "Yes" }]
  },
  board: {
    name: "Board Reporting and Strategic Planning Agent",
    icon: "file",
    sources: ["Chairman's cockpit data", "Strategic goals", "Decision log", "Finance ledger (illustrative)", "Institution scorecard"],
    tools: ["Report composer", "Chart builder", "Decision summariser"],
    questions: [{ id: "period", q: "Reporting period", type: "choice", options: ["December 2026", "Q3 FY 2026-27", "AY 2026-27 to date"], def: "December 2026" }]
  },
  capacity: {
    name: "Resource and Infrastructure Optimisation Agent",
    icon: "building",
    sources: ["Timetable and room bookings", "Faculty workload", "Intake plans", "Lab inventory"],
    tools: ["Room-utilisation model", "Faculty load model", "Timetable feasibility check"],
    questions: [{ id: "growth", q: "Intake increase to test", type: "number", unit: "%", def: 20 }, { id: "extraHours", q: "Extra teaching hours per week (0 = none)", type: "number", unit: "h", def: 0 }]
  },
  analysis: { name: "Institutional Analyst", icon: "chart", sources: ["Institution scorecard", "Academic and examination records", "Fee module", "Admissions CRM", "Placement records"], tools: ["Driver analysis", "Cohort comparison", "Recommendation builder"], questions: [] }
};
// More agents, defined in TypeScript (review 18 Dec: three flagship agents and ten more, each for its stakeholders)
Object.assign(AGENTS, D.extraAgents || {});
const XA = (k) => AGENTS[k] && AGENTS[k].extra ? AGENTS[k] : null;
const whoNow = () => D.whoNow ? D.whoNow() : "Chairman";
const roleNow = () => D.roleKey ? D.roleKey() : "super";
function classifyTask(text) {
  const x = D.classify && D.classify(text, roleNow());
  if (x) return x;
  const t = text.toLowerCase();
  if (/governing|board (update|report|pack)|board-ready/.test(t)) return "board";
  if (/budget/.test(t)) return "budget";
  if (/nirf|rank/.test(t) && !/evidence plan/.test(t)) return "ranking";
  if (/launch|new (academic )?programme|programmes|programme expansion|msc|mba|growth plan|expansion/.test(t)) return "growth";
  if (/board|report|governing/.test(t)) return "board";
  if (/infrastructure|capacity|intake.*(increase|%)|campus(es)? support|timetable|teaching hours|underutil/.test(t)) return "capacity";
  return "analysis";
}
function parseTaskParams(kind, text) {
  const t = text.toLowerCase(), out = {};
  const num = (re) => {
    const m = t.match(re);
    return m ? +m[1] : void 0;
  };
  if (kind === "budget") {
    out.growth = num(/(\d+(?:\.\d+)?)\s*%\s*(?:increase|growth|rise)\s+in\s+(?:student\s+)?(?:intake|enrol)/) ?? num(/(\d+(?:\.\d+)?)\s*%\s*(?:student\s*)?(?:intake|growth|enrol)/) ?? num(/intake[^\d]*(\d+(?:\.\d+)?)\s*%/) ?? num(/grows? by (\d+)/);
    out.salary = num(/(\d+(?:\.\d+)?)\s*%\s*(?:faculty\s+)?salar/) ?? num(/salar[a-z]*[^\d]*(\d+(?:\.\d+)?)\s*%/);
    const w = { one: 1, two: 2, three: 3, "1": 1, "2": 2, "3": 3 };
    const m = t.match(/(one|two|three|\d)\s+new\s+programmes?/);
    if (m) out.programmes = w[m[1]];
    out.fee = num(/fees?[^\d]*(\d+(?:\.\d+)?)\s*%/);
    if (/no (reduction|cut|decrease) in research|research[^.]*(not|no|never)[^.]*(reduc|cut)|(protect|maintain|hold) research/.test(t)) out.holdResearch = true;
  }
  if (kind === "ranking") {
    const m = t.match(/from\s*#?(\d+)\s*to\s*(?:the\s*)?(?:top\s*)?#?(\d+)/);
    if (m) {
      out.statedRank = +m[1];
      out.targetRank = +m[2];
    } else {
      const k = t.match(/top\s*(\d+)/);
      if (k) out.targetRank = +k[1];
    }
    const y = t.match(/(\d+|two|three)\s*years?/);
    if (y) out.horizon = ({ two: 2, three: 3 }[y[1]] ?? +y[1]) * 12;
  }
  if (kind === "capacity") {
    out.growth = num(/(\d+(?:\.\d+)?)\s*%/);
  }
  Object.keys(out).forEach((k) => out[k] === void 0 && delete out[k]);
  return out;
}
const LIFECYCLE = ["Objective defined", "Context identified", "Clarifications", "Execution plan", "Agents and tools run", "Intermediate findings", "Deliverable produced", "Review", "Revised", "Approved", "Assigned to stakeholders", "Tracking outcomes"];
const STATUS = { running: "Active", clarify: "Awaiting clarification", analysis: "Completed analysis", review: "Draft awaiting review", approved: "Approved initiative", delegated: "Delegated", intervention: "Requires your intervention" };
function newTask(text, extra = {}) {
  const kind = extra.kind || classifyTask(text);
  const A = AGENTS[kind];
  const params = { ...Object.fromEntries(A.questions.map((q) => [q.id, q.def])), ...parseTaskParams(kind, text), ...D.parseExtra ? D.parseExtra(kind, text) : {}, ...extra.params || {} };
  if (kind === "ranking" && params.statedRank && params.statedRank !== DATA_RANK) params.rankBasis = "ask";
  return { id: "T" + Math.random().toString(36).slice(2, 8).toUpperCase(), text, kind, agent: A.name, created: "Today", status: A.questions.length ? "clarify" : "running", step: A.questions.length ? 2 : 3, params, owner: roleNow(), log: [{ at: "now", who: whoNow(), what: "Defined the objective" }, { at: "now", who: "KAI", what: `Identified context: ${A.sources.slice(0, 3).join(", ")}` }], revisions: [], assigned: [], deliverableVersion: 0, ...extra };
}
function seedTasks() {
  const tasks = [
    newTask("Create the FY 2027\u201328 institutional budget. Assume a 15% increase in student intake, a 7% faculty salary increment, two new programmes and no reduction in research investment.", { id: "T-BUDGET", kind: "budget", owner: "super", created: "15 Dec", status: "review", step: 7, deliverableVersion: 1 }),
    newTask("Develop a strategy to improve our NIRF ranking from 18 to 10 over the next two years.", { id: "T-RANK", kind: "ranking", owner: "super", created: "16 Dec", status: "clarify", step: 2 }),
    newTask("Evaluate whether we should launch an MSc in Artificial Intelligence, an MBA in Business Analytics and a new undergraduate engineering programme next year.", { id: "T-GROWTH", kind: "growth", owner: "super", created: "Today", status: "running", step: 4 }),
    newTask("Prepare a governing board update for December, covering institutional growth, finances, academic outcomes, rankings and the top strategic decisions.", { id: "T-BOARD", kind: "board", owner: "super", created: "14 Dec", status: "review", step: 7, deliverableVersion: 1 }),
    newTask("Analyse why student retention is declining at Ken42 Online.", { id: "T-RET", owner: "super", created: "10 Dec", status: "analysis", step: 7, kind: "analysis", deliverableVersion: 1 }),
    newTask("Can our existing campuses support a 20% increase in student intake?", { id: "T-CAP", kind: "capacity", owner: "super", created: "9 Dec", status: "analysis", step: 7, deliverableVersion: 1 }),
    newTask("Prepare an NIRF evidence plan for Ken42 University.", { id: "T-NIRFEV", owner: "super", created: "28 Sep", status: "delegated", step: 12, kind: "analysis", deliverableVersion: 2, assigned: [["Vice-Chancellor", "Accountable for the NIRF score target"], ["Dean, Research", "Link 38 Scopus papers by 15 Jan"], ["Placement cell", "Alumni and employer survey by 20 Jan"]] }),
    newTask("Identify which institutions require leadership intervention.", { id: "T-INTERV", owner: "super", created: "12 Dec", status: "intervention", step: 5, kind: "analysis", blocker: "The Pune campus timetable feed has not synced since 11 Dec, so room-use figures for Pune are 6 days old. Continue with stale data, or ask the CIO to fix the sync first?" })
  ];
  tasks[0].params = { ...tasks[0].params, growth: 15, salary: 7, programmes: 2 };
  return tasks;
}
function analysisFor(task) {
  const t = task.text.toLowerCase();
  if (/retention/.test(t)) {
    const rows = CAMPUS.map((c) => [c.full, fmt.pct(agg(c.id).retention), fmt.pct(c.retentionPrev), fmt.pts(agg(c.id).retention - c.retentionPrev), fmt.pct(c.attendance)]);
    return {
      title: "Why retention is declining at Ken42 Online",
      summary: `Online first-year retention is ${fmt.pct(agg("onl").retention)}, ${fmt.pts(agg("onl").retention - agg("onl").retentionPrev)} on last year, while the rest of the group improved. The decline concentrates in learners who fell behind on fees and live-session attendance in their first 8 weeks.`,
      sections: [
        { h: "Evidence", table: { cols: ["Campus", "Retention", "Last year", "Change", "Attendance"], rows } },
        { h: "Drivers (from records)", bullets: [`Learners with an overdue instalment were 3.1\xD7 more likely to withdraw (fee module).`, `Live-session attendance below 60% in weeks 1\u20138 preceded 71% of withdrawals (LMS).`, `The re-engagement campaign approved on 21 Oct reached 180 learners; weekly live sessions are behind schedule.`] },
        { h: "Recommendations", bullets: ["Approve the Online recovery programme (instalment plans + success coaches).", "Adopt School of Design's mentor follow-up for first-year learners.", "Track week-8 engagement as a leading indicator in the cockpit."] }
      ],
      limitations: "Withdrawal reasons are self-reported for 46% of cases; no external benchmark is connected.",
      assign: [["Online CEO", "Retention recovery plan by 15 Jan"], ["Dean of Academics", "Adopt mentor follow-up for Online first-years"]]
    };
  }
  if (/intervention/.test(t)) {
    const rows = INST.map((i) => {
      const a = agg(i.id), f = finance(i.id);
      const miss = [a.intake < a.intakeTarget, a.collRate < 88, a.retention < a.retentionPrev, f.surplusVar < 0].filter(Boolean).length;
      return [i.name, `${miss} of 4`, fmt.pct(a.collRate), fmt.pct(a.retention), fmt.crs(f.surplusVar)];
    });
    return { title: "Institutions requiring leadership intervention", summary: "Ken42 Online needs Chairman-level intervention; Ken42 University Pune needs a campus plan from the Vice-Chancellor; School of Design needs no intervention.", sections: [{ h: "Signals missed (intake, collections \u2265 88%, retention trend, surplus vs budget)", table: { cols: ["Institution", "Signals missed", "Collections", "Retention", "Surplus vs budget"], rows } }], limitations: "Pune room use is from 11 Dec (timetable feed not synced).", assign: [["Online CEO", "30-day recovery plan"], ["Vice-Chancellor", "Pune campus plan"]] };
  }
  if (/evidence plan|nirf evidence/.test(t)) {
    return { title: "NIRF evidence plan \xB7 Ken42 University", summary: "Five evidence gaps are worth an estimated +2.6 NIRF points. Two are in progress.", sections: [{ h: "Evidence plans", table: { cols: ["Plan", "Parameter", "Est. gain", "Owner", "Status"], rows: RANK_INITIATIVES.filter((x) => x.evidence).map((x, i) => [x.name, x.param, `+${x.gain}`, x.owner, i < 2 ? "In progress" : "Not started"]) } }], limitations: "Score gains are KAI estimates, not official scores.", assign: [] };
  }
  if (/placement/.test(t)) {
    const rows = CAMPUS.map((c) => [c.full, `${c.placed} / ${c.finalYear}`, fmt.pct(c.placed / c.finalYear * 100, 0), fmt.pct(c.placedPrevPct, 0), `\u20B9${c.ctc.toFixed(1)} LPA`]);
    return { title: "Opportunities to improve placement outcomes", summary: `At Ken42 University ${agg("ku").placed} of ${agg("ku").finalYear} final-year students are placed (${fmt.pct(PLACED())}), ${fmt.pts(PLACED() - agg("ku").placementPrev)} behind last year. Pune and Ken42 Online account for most of the gap.`, sections: [{ h: "Placement by campus", table: { cols: ["Campus", "Placed", "Rate", "Same week LY", "Median CTC"], rows } }, { h: "Opportunities", bullets: ["Bring 40 employers from Bengaluru drives to Pune by video interview.", "Run a skills sprint for Online learners with employer-set assignments.", "Pull median salary data into NIRF GO (+0.5 est.)."] }], limitations: "Offers recorded by the placement cell only; off-campus offers are under-reported.", assign: [["Dean of Academics", "Placement plan to March"], ["Placement cell", "Employer outreach for January drives"]] };
  }
  if (/profit/.test(t)) {
    const rows = INST.map((i) => {
      const f = finance(i.id);
      return [i.name, fmt.cr(f.revForecast), fmt.cr(f.opexForecast), fmt.cr(f.surplusForecast), fmt.pct(f.marginForecast)];
    });
    return { title: "Improving profitability without compromising academic quality", summary: `Group margin is ${fmt.pct(finance("group").marginForecast)} (forecast). The largest levers that do not touch teaching are Online collections, under-used Pune space and scholarship targeting.`, sections: [{ h: "Margin by institution (forecast, illustrative ledger)", table: { cols: ["Institution", "Revenue", "Operating cost", "Surplus", "Margin"], rows } }, { h: "Levers", bullets: ["Recover Online collections to 88% (\u2248 \u20B90.8 Cr).", "Use Pune capacity for an additional CS section (\u2248 \u20B92.16 Cr a year).", "Hold uncommitted lab orders to April (\u20B91.30 Cr cash)."] }], limitations: "Ledger figures are illustrative Tally records.", assign: [["Finance Head", "Margin plan for FY 2027-28 budget"]] };
  }
  const g = agg("group");
  return { title: task.text.replace(/\.$/, ""), summary: `KAI analysed the group scorecard for this question. ${fmt.n(g.students)} students across 3 institutions; group collections ${fmt.pct(g.collRate)}; group retention ${fmt.pct(g.retention)}; group placements ${fmt.pct(g.placement, 0)} (Ken42 University ${fmt.pct(PLACED())}).`, sections: [{ h: "Institution comparison", table: { cols: ["Institution", "Students", "Collections", "Retention", "Placed"], rows: INST.map((i) => {
    const a = agg(i.id);
    return [i.name, fmt.n(a.students), fmt.pct(a.collRate), fmt.pct(a.retention), fmt.pct(a.placement, 0)];
  }) } }], limitations: "Local analytical engine on demonstration data; not a connected LLM.", assign: [["Vice-Chancellor", "Review and respond"]] };
}
function detectScope(q, ctx) {
  const t = q.toLowerCase();
  if (/pune/.test(t)) return "ku-pune";
  if (/bengaluru|bangalore/.test(t)) return "ku-blr";
  if (/online/.test(t)) return "onl";
  if (/design|sod/.test(t)) return "sod";
  if (/ken42 university|\bku\b|the university/.test(t)) return "ku";
  if (/group|all institutions|overall/.test(t)) return "group";
  return null;
}
function scopeName(s) {
  return !s || s === "group" ? "Ken42 Group (3 institutions)" : CAMPM[s] && s.startsWith("ku-") ? CAMPM[s].full : INSTM[s] ? INSTM[s].name : s;
}
const ASK_SUGGEST = ["Which institution requires the most leadership attention today?", "How are we performing against our annual growth targets?", "What has changed since last month's board meeting?", "Why are collections below target at one campus?", "Which programmes have declining demand?", "What is our projected financial position at the end of the year?", "Which institutions have the weakest student retention?", "How do placement outcomes compare across institutions?", "Which departments are delivering the strongest research outcomes?", "What is preventing us from improving our rankings?", "Which initiatives are overdue?", "What were the outcomes of the decisions I approved last quarter?", "Prepare a board-ready institutional performance report."];
function askKai(q, ctx = {}, state = {}) {
  const t = q.toLowerCase().trim();
  const sc = detectScope(q, ctx);
  const scope = sc || ctx.scope || "group";
  const A = (o) => ({ scope: scopeName(o.scopeId || scope), scopeId: o.scopeId || scope, period: o.period || `${REPORT_DATE.ay} to date (as of ${REPORT_DATE.short})`, ...o });
  const followMetric = !/(attention|intervention|growth|target|changed|collect|overdue|fee|demand|programme|admission|financial|budget|surplus|cash|retention|placement|placed|research|publication|rank|nirf|initiative|decision|board|report)/.test(t) && ctx.metric ? ctx.metric : null;
  const is = (re) => re.test(t) || followMetric && re.test(followMetric);
  if (/compare|last year|previous year|year on year|yoy/.test(t) && ctx.metric && !/\b(collect|retention|placement|enrol|growth|research|rank)/.test(t)) {
    const M = { attention: ["coll", "retention", "pass", "intake"], collections: ["coll"], retention: ["retention"], placement: ["placement"], growth: ["intake", "students"], demand: ["intake"], financial: ["coll"], changes: ["coll", "retention", "placement"] }[ctx.metric] || ["coll", "retention", "pass"];
    const ms = SC_METRICS.filter((m) => M.includes(m.id));
    const rows = scoreRows("inst");
    const tbl = [];
    rows.forEach((r) => ms.forEach((m) => {
      const c = r.cells[m.id];
      if (c.v != null && c.p != null) tbl.push([r.name, m.label, m.f(c.p), m.f(c.v), fmt.sgn(c.d, 1)]);
    }));
    const worse = tbl.filter((x) => x[4].startsWith("\u2212")).length;
    return A({
      metric: ctx.metric,
      scopeId: "group",
      period: `${REPORT_DATE.ay} to date vs the same point of AY 2025-26`,
      summary: `Compared with the same point last year, ${worse} of ${tbl.length} institution measures are worse. ${rows.filter((r) => r.cells.coll.d < 0).map((r) => r.name).join(" and ")} ${rows.filter((r) => r.cells.coll.d < 0).length === 1 ? "is" : "are"} behind last year on collections; Ken42 Online is the only institution behind on retention.`,
      table: { cols: ["Institution", "Measure", "Last year", "This year", "Change"], rows: tbl },
      chart: { type: "bars", title: `Change on last year \xB7 ${ms[0].label}`, data: rows.map((r) => ({ label: r.name.replace("Ken42 ", ""), v: r.cells[ms[0].id].d ?? 0, tone: (r.cells[ms[0].id].d ?? 0) >= 0 ? "success" : "danger" })), signed: true, dec: 1 },
      evidence: [["Measures compared", `${tbl.length}`], ["Worse than last year", `${worse}`]],
      interpretation: "Kept the topic of your previous question and compared every institution with the same point last year.",
      limitations: "Same-point comparison; full-year figures can differ.",
      actions: [{ kind: "nav", label: "Open the scorecard", to: "/admin/chair/performance" }],
      followUps: ["What has changed since last month's board meeting?"]
    });
  }
  if (/board|report/.test(t) && /prepare|create|draft|report/.test(t)) {
    return A({ metric: "board", summary: "KAI can prepare a board-ready performance report from the cockpit data. It will cover growth, finances, academic outcomes, rankings, risks and decisions.", evidence: [["Institutions", "3"], ["Decisions pending", `${(state.decisions || []).filter((d) => d.status === "pending").length}`], ["Strategic goals", `${(state.goals || []).length}`]], interpretation: "A report is a substantive deliverable, so KAI runs it as an agentic task you can review and revise.", limitations: "Narrative is generated from structured data; review before sending.", actions: [{ kind: "task", label: "Start the board report task", text: "Prepare a governing board update for December, covering institutional growth, finances, academic outcomes, rankings and the top strategic decisions." }], followUps: ["What has changed since last month's board meeting?"] });
  }
  if (/initiative/.test(t)) {
    const inits = state.initiatives || [];
    const late = inits.filter((i) => i.tone === "danger" || i.status === "Behind");
    const goalsLate = (state.goals || []).map(liveGoal).filter((g2) => goalStatus(g2).tone === "danger");
    return A({
      metric: "initiatives",
      scopeId: "group",
      summary: late.length ? `${late.length} delegated initiative${late.length === 1 ? " is" : "s are"} behind: ${late.map((i) => i.title).join("; ")}. ${goalsLate.length} strategic goal${goalsLate.length === 1 ? " is" : "s are"} off track.` : "No delegated initiative is behind.",
      table: { cols: ["Initiative", "Owner", "Due", "Status"], rows: inits.map((i) => [i.title, i.owner, i.due, i.status]) },
      evidence: [["Initiatives tracked", `${inits.length}`], ["Behind", `${late.length}`]],
      interpretation: "The Online re-engagement campaign is behind and its outcome metric (retention) is falling.",
      limitations: "Status is reported by owners and checked against the outcome metric.",
      actions: [{ kind: "nav", label: "Open agentic tasks", to: "/admin/chair/tasks" }],
      followUps: ["What were the outcomes of the decisions I approved last quarter?"]
    });
  }
  if (is(/attention|intervention|worst|struggl|falling behind/)) {
    const rows = INST.map((i) => {
      const a = agg(i.id), f = finance(i.id);
      const s = [a.intake < a.intakeTarget, a.collRate < 88, a.retention < a.retentionPrev, f.surplusVar < 0, a.pass < a.passPrev];
      return { i, a, f, miss: s.filter(Boolean).length };
    }).sort((x, y) => y.miss - x.miss);
    const top = rows[0];
    return A({
      metric: "attention",
      scopeId: "group",
      summary: `${top.i.name} needs the most leadership attention today: it misses ${top.miss} of 5 signals \u2014 intake, collections, retention, surplus and pass rate.`,
      evidence: [["Collections vs due", fmt.pct(top.a.collRate)], ["Retention", `${fmt.pct(top.a.retention)} (${fmt.pts(top.a.retention - top.a.retentionPrev)})`], ["Intake vs plan", fmt.pct(top.a.intake / top.a.intakeTarget * 100, 0)], ["Surplus vs budget", fmt.crs(top.f.surplusVar)]],
      chart: { type: "bars", title: "Signals missed (of 5)", data: rows.map((r) => ({ label: r.i.short, v: r.miss, tone: r.miss >= 3 ? "danger" : r.miss >= 2 ? "warning" : "success" })), max: 5 },
      table: { cols: ["Institution", "Signals missed", "Collections", "Retention", "Surplus vs budget"], rows: rows.map((r) => [r.i.name, `${r.miss} of 5`, fmt.pct(r.a.collRate), fmt.pct(r.a.retention), fmt.crs(r.f.surplusVar)]) },
      interpretation: "Signals are equally weighted and listed so you can see the basis; this is not a composite health score.",
      limitations: "Five signals only; qualitative factors (leadership, regulatory) are not included.",
      actions: [{ kind: "nav", label: "Review the Online recovery decision", to: "/admin/chair/decisions/d-onl" }, { kind: "task", label: "Delegate: leadership intervention plan", text: "Identify which institutions require leadership intervention." }],
      followUps: ["Why are collections below target at Ken42 Online?", "Which institutions have the weakest student retention?"]
    });
  }
  if (is(/changed|since (the )?(last|board)|what's new|what is new/)) {
    const ch = changes();
    return A({
      metric: "changes",
      scopeId: "group",
      period: `${REPORT_DATE.lastReview} \u2192 ${REPORT_DATE.short}`,
      summary: `Since the November board review, collections slipped ${fmt.pts(agg("group").collRate - SNAPSHOT_NOV.collectionRate)}, led by Ken42 Online, and 2027 offer acceptance fell; the NIRF estimate and placements improved.`,
      evidence: ch.map((c) => [c.text, c.bad ? "Worse" : "Better"]),
      table: { cols: ["Change", "Direction"], rows: ch.map((c) => [c.text, c.bad ? "Worse" : "Better"]) },
      interpretation: "Two of six material indicators deteriorated and both relate to Online and admissions conversion.",
      limitations: "Compared against the snapshot saved for the 20 Nov board pack.",
      actions: [{ kind: "task", label: "Prepare the December board update", text: "Prepare a governing board update for December, covering institutional growth, finances, academic outcomes, rankings and the top strategic decisions." }],
      followUps: ["Why are collections below target at Ken42 Online?", "Which programmes have declining demand?"]
    });
  }
  if (is(/collect|overdue|fee/)) {
    const s = sc && sc !== "group" ? sc : "onl";
    const a = agg(s);
    const others = CAMPUS.map((c) => ({ label: c.full.replace("Ken42 University \xB7 ", "KU ").replace("Ken42 ", ""), v: agg(c.id).collRate, tone: agg(c.id).collRate < 88 ? "danger" : agg(c.id).collRate < 92 ? "warning" : "success" }));
    return A({
      metric: "collections",
      scopeId: s,
      summary: `${scopeName(s)} has collected ${fmt.pct(a.collRate)} of amounts due (${fmt.cr(a.collected)} of ${fmt.cr(a.due)}), ${fmt.pts(a.collRate - a.collPrev)} on last year. ${s === "onl" ? "Most of the shortfall is learners two or more instalments behind, and retention is falling with it." : `${fmt.cr(a.overdue)} is overdue and ${fmt.cr(a.notDue)} is not yet due.`}`,
      evidence: [["Collected", fmt.cr(a.collected)], ["Overdue", fmt.cr(a.overdue)], ["Not yet due", fmt.cr(a.notDue)], ["Same point last year", fmt.pct(a.collPrev)]],
      chart: { type: "bars", title: "Collections against amounts due, by campus", data: others, max: 100, refLine: 95, unit: "%" },
      interpretation: s === "onl" ? "Online learners pay monthly; missed instalments compound faster than semester fees on campus." : `${fmt.pct(a.collRate)} is below the 95% goal; the group figure is ${fmt.pct(agg("group").collRate)}.`,
      limitations: "Ken42 fee module data (student fees). Accounting receivables in the ledger may differ.",
      actions: [{ kind: "nav", label: "Open fee intelligence", to: "/admin/intel/fees" }, { kind: "task", label: "Request an action plan", text: `Prepare a collections recovery action plan for ${scopeName(s)}.` }],
      followUps: ["How does this compare with last year?", "What is our projected financial position at the end of the year?"]
    });
  }
  if (is(/demand|declin.*programme|programme.*declin|seat fill|admission/)) {
    const rows = ADMISSIONS.map((p) => ({ ...p, d: p.fill - p.last })).sort((a, b) => a.d - b.d);
    return A({
      metric: "demand",
      scopeId: "group",
      period: "2027 admissions cycle (to date)",
      summary: `${rows.filter((r) => r.d < -5).length} programmes are materially behind last year's seat fill: ${rows.filter((r) => r.d < -5).map((r) => `${r.prog} (${fmt.pts(r.d)})`).join(", ")}. Computing demand remains strong.`,
      evidence: [["Offer acceptance", `${fmt.pct(ADM_FUNNEL.offerAcceptance)} vs ${fmt.pct(ADM_FUNNEL.offerAcceptancePrev)}`], ["Seats filled", `${ADM_FUNNEL.accepted} of ${ADM_FUNNEL.seats}`], ["Applications", fmt.n(ADM_FUNNEL.applications)]],
      chart: { type: "bars", title: "Seat fill vs last year (points)", data: rows.map((r) => ({ label: r.prog, v: r.d, tone: r.d < -10 ? "danger" : r.d < 0 ? "warning" : "success" })), signed: true, unit: " pts" },
      table: { cols: ["Programme", "Seats", "Applied", "Filled", "Last year"], rows: rows.map((r) => [r.prog, r.seats, fmt.n(r.applied), fmt.pct(r.fill), fmt.pct(r.last)]) },
      interpretation: "Falling fill with stable applications points to conversion (offers to acceptance), not demand alone.",
      limitations: "Cycle is in progress; final fill depends on January\u2013March offers.",
      actions: [{ kind: "nav", label: "Open admissions", to: "/admin/intel/admissions" }, { kind: "task", label: "Evaluate new programmes", text: "Evaluate whether we should launch an MSc in Artificial Intelligence, an MBA in Business Analytics and a new undergraduate engineering programme next year." }],
      followUps: ["How are we performing against our annual growth targets?"]
    });
  }
  if (is(/growth|target|enrol/)) {
    const rows = CAMPUS.map((c) => [c.full, `${c.intake} / ${c.intakeTarget}`, fmt.pct(c.intake / c.intakeTarget * 100, 0), fmt.n(c.students), fmt.delta(c.students, c.studentsPrev)]);
    const g2 = agg("group");
    return A({
      metric: "growth",
      summary: `Group intake is ${fmt.pct(g2.intake / g2.intakeTarget * 100)} of plan (${fmt.n(g2.intake)} of ${fmt.n(g2.intakeTarget)}); active students are up ${fmt.delta(g2.students, g2.studentsPrev)}. Bengaluru and School of Design are ahead; Pune and Ken42 Online are behind.`,
      evidence: [["Active students", fmt.n(g2.students)], ["Intake vs plan", fmt.pct(g2.intake / g2.intakeTarget * 100)], ["Seat utilisation", fmt.pct(g2.seatUtil, 0)], ["Goal", "4,500 by AY 2028-29"]],
      chart: { type: "bars", title: "Intake against plan", data: CAMPUS.map((c) => ({ label: c.full.replace("Ken42 University \xB7 ", "KU ").replace("Ken42 ", ""), v: c.intake / c.intakeTarget * 100, tone: c.intake >= c.intakeTarget ? "success" : "warning" })), max: 120, refLine: 100, unit: "%" },
      table: { cols: ["Campus", "Intake / plan", "% of plan", "Active students", "YoY"], rows },
      interpretation: "Growth is on track at group level; it depends on two campuses.",
      limitations: "Online intake runs January and July; January intake is not yet included.",
      actions: [{ kind: "nav", label: "Open strategic goals", to: "/admin/chair/goals" }, { kind: "task", label: "Prepare a three-year growth plan", text: "Prepare an institutional growth plan for the next three years." }],
      followUps: ["Which programmes have declining demand?"]
    });
  }
  if (is(/financial|year end|year-end|surplus|budget|cash/)) {
    const f = finance(sc && sc !== "group" ? sc : "group");
    return A({
      metric: "financial",
      summary: `Forecast operating surplus for FY 2026-27 is ${fmt.cr(f.surplusForecast)} (${fmt.pct(f.marginForecast)} margin), ${fmt.crs(f.surplusVar)} against budget. Revenue is ${fmt.crs(f.revForecast - f.revBudget)} to budget; spending is ${fmt.crs(-(f.opexForecast - f.opexBudget))} better than budget on operating heads.`,
      evidence: [["Revenue forecast", fmt.cr(f.revForecast)], ["Operating cost forecast", fmt.cr(f.opexForecast)], ["Capital forecast", fmt.cr(f.capexForecast)], ["Surplus vs budget", fmt.crs(f.surplusVar)]],
      chart: { type: "bars", title: "Surplus vs budget by institution (\u20B9 Cr)", data: INST.map((i) => ({ label: i.short, v: finance(i.id).surplusVar, tone: finance(i.id).surplusVar >= 0 ? "success" : "danger" })), signed: true, unit: " Cr" },
      interpretation: "Ken42 University and School of Design are ahead of budget; Ken42 Online revenue shortfall drives the variance.",
      limitations: "Finance ledger figures are illustrative Tally records, separate from the Ken42 fee module.",
      actions: [{ kind: "nav", label: "Open financial intelligence", to: "/admin/chair/finance" }, { kind: "task", label: "Create the FY 2027\u201328 budget", text: "Create the FY 2027\u201328 institutional budget. Assume a 15% increase in student intake, a 7% faculty salary increment, two new programmes and no reduction in research investment." }],
      followUps: ["Why are collections below target at one campus?"]
    });
  }
  if (is(/retention|retain|dropout|drop-out|withdraw/)) {
    const rows = CAMPUS.map((c) => ({ c, r: agg(c.id).retention })).sort((a, b) => a.r - b.r);
    return A({
      metric: "retention",
      scopeId: "group",
      summary: `${rows[0].c.full} has the weakest first-year retention at ${fmt.pct(rows[0].r)} (${fmt.pts(rows[0].r - rows[0].c.retentionPrev)} on last year). Group retention is ${fmt.pct(agg("group").retention)}.`,
      evidence: rows.map((x) => [x.c.full, fmt.pct(x.r)]),
      chart: { type: "bars", title: "First-year retention", data: rows.map((x) => ({ label: x.c.full.replace("Ken42 University \xB7 ", "KU ").replace("Ken42 ", ""), v: x.r, tone: x.r < 92 ? "danger" : x.r < 95 ? "warning" : "success" })), max: 100, min: 85, refLine: 95, unit: "%" },
      interpretation: "Online retention falls with collections; campus retention is stable or improving.",
      limitations: "Cohort is the 2025 intake measured at the start of year two.",
      actions: [{ kind: "task", label: "Analyse the decline", text: "Analyse why student retention is declining at Ken42 Online." }, { kind: "nav", label: "Open academic intelligence", to: "/admin/intel/academic" }],
      followUps: ["How do placement outcomes compare across institutions?"]
    });
  }
  if (is(/placement|placed|employab|ctc|salary/)) {
    return A({
      metric: "placement",
      scopeId: "group",
      summary: `At Ken42 University ${agg("ku").placed} of ${agg("ku").finalYear} final-year students are placed (${fmt.pct(PLACED())}), ${fmt.pts(PLACED() - agg("ku").placementPrev)} on the same week last year. Bengaluru and School of Design lead; Ken42 Online is lowest.`,
      chart: { type: "bars", title: "Final-year placed (%)", data: CAMPUS.map((c) => ({ label: c.full.replace("Ken42 University \xB7 ", "KU ").replace("Ken42 ", ""), v: c.placed / c.finalYear * 100, tone: c.placed / c.finalYear < 0.5 ? "danger" : c.placed / c.finalYear < 0.6 ? "warning" : "success" })), max: 100, refLine: 90, unit: "%" },
      table: { cols: ["Campus", "Placed", "Rate", "Same week LY", "Median CTC"], rows: CAMPUS.map((c) => [c.full, `${c.placed} / ${c.finalYear}`, fmt.pct(c.placed / c.finalYear * 100, 0), fmt.pct(c.placedPrevPct, 0), `\u20B9${c.ctc.toFixed(1)} LPA`]) },
      evidence: [["Median CTC", `\u20B9${agg("group").ctc.toFixed(1)} LPA`], ["Goal", "90% by June"]],
      interpretation: "Most drives run January to March; the gap to last year is the leading signal.",
      limitations: "Off-campus offers under-reported.",
      actions: [{ kind: "task", label: "Identify placement opportunities", text: "Identify opportunities to improve placement outcomes." }],
      followUps: ["Which departments are delivering the strongest research outcomes?"]
    });
  }
  if (is(/research|publication|department|grant/)) {
    const rows = SCHOOLS.slice().sort((a, b) => b.pubs / b.faculty - a.pubs / a.faculty);
    return A({
      metric: "research",
      scopeId: "group",
      period: "Last 12 months",
      summary: `${rows[0].name} has the strongest research output per faculty (${(rows[0].pubs / rows[0].faculty).toFixed(2)} papers per faculty); School of Computing leads in volume (${SCHOOLS[0].pubs} papers, ${fmt.cr(SCHOOLS[0].grants)} grants).`,
      chart: { type: "bars", title: "Scopus papers per faculty member", data: rows.map((s) => ({ label: s.name.replace("School of ", "").replace(" faculty pool", ""), v: s.pubs / s.faculty, tone: s.pubs / s.faculty >= 0.9 ? "success" : s.pubs / s.faculty >= 0.6 ? "warning" : "danger" })), dec: 2 },
      table: { cols: ["School", "Faculty", "Papers", "Per faculty", "Grants"], rows: rows.map((s) => [s.name, s.faculty, s.pubs, (s.pubs / s.faculty).toFixed(2), fmt.cr(s.grants)]) },
      evidence: [["Group papers", `${research("group").pubs}`], ["Grants", fmt.cr(research("group").grants)], ["Patents filed", `${research("group").patents}`]],
      interpretation: "Research is concentrated in Computing and Law relative to size; Management and Online lag.",
      limitations: "Scopus-linked papers only; 38 KU papers are not yet linked.",
      actions: [{ kind: "nav", label: "Open rankings", to: "/admin/rankings" }],
      followUps: ["What is preventing us from improving our rankings?"]
    });
  }
  if (is(/rank|nirf|naac|accredit/)) {
    const ps = NIRF_PARAMS.map((p) => ({ ...p, gap: p.kaiTarget - p.today })).sort((a, b) => b.gap - a.gap);
    return A({
      metric: "ranking",
      scopeId: "ku",
      period: "NIRF 2027 cycle (estimates)",
      summary: `Ken42 University's estimated score is ${INSTX.ku.nirf.today}; the top 10 needs about ${INSTX.ku.nirf.goal}. The biggest gaps are ${ps[0].name} and ${ps[1].name}; five evidence gaps alone are worth an estimated +2.6.`,
      chart: { type: "bars", title: "Gap to KAI target by parameter (points)", data: ps.map((p) => ({ label: p.id, v: p.gap, tone: p.gap > 1.5 ? "danger" : "warning" })), dec: 1 },
      table: { cols: ["Parameter", "Weight", "Today", "KAI target", "Vs peers"], rows: ps.map((p) => [p.name, p.weight, p.today, p.kaiTarget, `${p.peer}%`]) },
      evidence: [["Perception vs peers", "68%"], ["Unlinked papers", "38"], ["NAAC estimate", `${INSTX.ku.naac.today} \xB7 ${INSTX.ku.naac.grade}`]],
      interpretation: "Evidence completeness is the fastest lever; research and perception need sustained investment.",
      limitations: "KAI estimate, not an official score. Rank also depends on other institutions.",
      actions: [{ kind: "task", label: "Develop a ranking strategy", text: "Develop a strategy to improve our NIRF ranking from 18 to 10 over the next two years." }, { kind: "nav", label: "Open rankings", to: "/admin/rankings" }],
      followUps: ["Which departments are delivering the strongest research outcomes?"]
    });
  }
  if (is(/decision|approved|outcome/)) {
    return A({
      metric: "decisions",
      scopeId: "group",
      period: "Q2 FY 2026-27 (Jul\u2013Sep) and Oct",
      summary: `Of ${PAST_DECISIONS.length} decisions approved since August, ${PAST_DECISIONS.filter((d) => d.tone === "success").length} delivered the expected result, ${PAST_DECISIONS.filter((d) => d.tone === "warning" || d.tone === "info").length} partly or in progress, and ${PAST_DECISIONS.filter((d) => d.tone === "danger").length} did not.`,
      table: { cols: ["Decision", "Approved", "Expected", "Observed", "Status"], rows: PAST_DECISIONS.map((d) => [d.title, d.approved, d.expected, d.outcome, d.status]) },
      evidence: PAST_DECISIONS.map((d) => [d.title, d.status]),
      interpretation: "The Online re-engagement decision did not deliver; the new recovery programme should carry a 30-day checkpoint.",
      limitations: "Outcomes measured against the metric named at approval.",
      actions: [{ kind: "nav", label: "Open decisions", to: "/admin/chair/decisions" }],
      followUps: ["Which initiatives are overdue?"]
    });
  }
  if (/compare|last year|previous|vs/.test(t) && ctx.metric) {
    return askKai(ctx.lastQ + " compared with last year", { ...ctx, metric: null }, state);
  }
  const g = agg(scope === "group" ? "group" : scope);
  return A({
    metric: null,
    summary: `For ${scopeName(scope)}: ${fmt.n(g.students)} students, collections ${fmt.pct(g.collRate)} of amounts due, retention ${fmt.pct(g.retention)}, pass rate ${fmt.pct(g.pass)}, ${fmt.pct(g.placement, 0)} placed.`,
    evidence: [["Students", fmt.n(g.students)], ["Collections", fmt.pct(g.collRate)], ["Retention", fmt.pct(g.retention)], ["Placed", fmt.pct(g.placement, 0)]],
    interpretation: "KAI could not match this question to a specific analysis, so it shows the headline position for the scope it understood.",
    limitations: "This prototype uses a local analytical engine over the demonstration dataset \u2014 not a connected LLM. In production, KAI answers open questions over connected Vedhra data.",
    actions: [{ kind: "task", label: "Delegate this question to KAI as a task", text: q }],
    followUps: ASK_SUGGEST.slice(0, 3)
  });
}
const BOARD_SECTIONS = [["summary", "Executive summary"], ["group", "Group-level performance"], ["institutions", "Institution-wise comparison"], ["goals", "Progress against strategic objectives"], ["finance", "Financial position"], ["risks", "Key risks"], ["opps", "Opportunities"], ["decisions", "Decisions required"], ["past", "Previously approved initiatives and outcomes"], ["recs", "Recommendations"]];
const BOARD_EXTRA = [["admissions", "Admissions outlook 2027"], ["research", "Research and innovation"], ["people", "Faculty and people"]];
function boardReport(opts, state) {
  const inst = opts.institutions || INST.map((i) => i.id), g = agg("group"), f = finance("group");
  const sel = INST.filter((i) => inst.includes(i.id));
  const S = {};
  S.summary = { text: `${opts.period}: the group is ${brief(state).lines[0].replace(/^Your institutions are /, "").replace(/^./, (c) => c)} ${brief(state).lines[1]} Management requests the board's attention on Ken42 Online's recovery, the NIRF research investment and 2027 admissions conversion.` };
  S.group = { table: { cols: ["Indicator", "Current", "Target", "Change"], rows: [["Active students", fmt.n(g.students), "4,500 by 2028-29", fmt.delta(g.students, g.studentsPrev)], ["Intake vs plan", fmt.pct(g.intake / g.intakeTarget * 100), "100%", `${fmt.n(g.intake)} of ${fmt.n(g.intakeTarget)}`], ["Collections vs due", fmt.pct(g.collRate), "95%", fmt.pts(g.collRate - g.collPrev)], ["Operating surplus (forecast)", fmt.cr(f.surplusForecast), fmt.cr(f.surplusBudget), fmt.crs(f.surplusVar)], ["First-year retention", fmt.pct(g.retention), `${TARGETS.retention}%`, fmt.pts(g.retention - g.retentionPrev)], ["Pass rate", fmt.pct(g.pass), "88%", fmt.pts(g.pass - g.passPrev)], ["Final-year placed (Ken42 University)", fmt.pct(PLACED()), `${TARGETS.placement}% by June`, fmt.pts(PLACED() - agg("ku").placementPrev)]] } };
  S.institutions = { table: { cols: ["Institution", "Students", "Intake vs plan", "Collections", "Retention", "Surplus vs budget", "NIRF"], rows: sel.map((i) => {
    const a = agg(i.id), fi = finance(i.id);
    return [i.name, fmt.n(a.students), fmt.pct(a.intake / a.intakeTarget * 100, 0), fmt.pct(a.collRate), fmt.pct(a.retention), fmt.crs(fi.surplusVar), INSTX[i.id].nirf.goal ? `${INSTX[i.id].nirf.today} (est.)` : "\u2014"];
  }) } };
  S.goals = { table: { cols: ["Objective", "Current", "Target", "Status", "Owner"], rows: (state.goals || []).map(liveGoal).filter((x) => x.status !== "proposed").map((x) => [x.title, fmtGoal(x, x.current), fmtGoal(x, x.target), goalStatus(x).label, x.owner.split(",")[0]]) } };
  S.finance = { text: `Forecast revenue ${fmt.cr(f.revForecast)} against ${fmt.cr(f.revBudget)}; operating cost ${fmt.cr(f.opexForecast)} against ${fmt.cr(f.opexBudget)}; capital ${fmt.cr(f.capexForecast)} against ${fmt.cr(f.capexBudget)}. Operating surplus ${fmt.cr(f.surplusForecast)} (${fmt.pct(f.marginForecast)}) against a budgeted ${fmt.cr(f.surplusBudget)}. Fee collections (Ken42 fee module) ${fmt.cr(g.collected)} of ${fmt.cr(g.due)} fallen due. Ledger figures are illustrative.` };
  S.risks = { bullets: attention().filter((a) => a.cat === "risk" || a.cat === "financial" || a.cat === "emerging").filter((a) => a.inst === "group" || inst.includes(a.inst)).map((a) => `${a.title}. ${a.why}`) };
  S.opps = { bullets: attention().filter((a) => a.cat === "growth").map((a) => `${a.title}. ${a.recommend}`) };
  S.decisions = { table: { cols: ["Decision", "Amount", "Owner", "Deadline", "Status"], rows: (state.decisions || []).map((d) => [d.title, fmt.cr(d.amount), d.owner.split(",")[0], d.deadline, d.status === "pending" ? "Awaiting decision" : d.status[0].toUpperCase() + d.status.slice(1)]) } };
  S.past = { table: { cols: ["Decision", "Approved", "Observed outcome", "Status"], rows: PAST_DECISIONS.map((d) => [d.title, d.approved, d.outcome, d.status]) } };
  S.recs = { bullets: ["Approve the Ken42 Online recovery programme with a 30-day checkpoint.", "Approve the NIRF research investment and hold the Vice-Chancellor accountable for evidence deadlines.", "Note the \u20B92.40 Cr budget reallocation within the approved total.", "Ask management for a 2027 admissions conversion plan by 15 January."] };
  S.admissions = { table: { cols: ["Programme", "Seats", "Filled", "Last year"], rows: ADMISSIONS.map((p) => [p.prog, p.seats, fmt.pct(p.fill), fmt.pct(p.last)]) } };
  S.research = { text: `Ken42 University: ${research("ku").pubs} Scopus-indexed papers in 12 months against 300 a year (${fmt.delta(research("ku").pubs, research("ku").pubsPrev)}), ${fmt.cr(research("ku").grants)} in grants and ${research("ku").patents} patents filed; ${research("ku").pubs - research("ku").linked} papers still need author-ID linking for NIRF. Owner: Prof. Farhan Qureshi, Dean of Research.` };
  S.people = { table: { cols: ["School", "Faculty", "PhD share", "Load"], rows: SCHOOLS.map((s) => [s.name, s.faculty, fmt.pct(s.phd / s.faculty * 100, 0), `${s.loadPct}%`]) } };
  return S;
}
const PAGES = { performance: "Institutional Performance", goals: "Strategic Goals", finance: "Financial Intelligence", decisions: "Decisions & Approvals", tasks: "Agentic Tasks", ask: "Ask KAI", report: "Board report" };
const { React } = D;
const h = React.createElement, Frag = React.Fragment;
const { useState, useEffect, useMemo, useRef, useSyncExternalStore } = React;
const Icon = ({ name, size = 16 }) => h(D.Icon, { name, size });
const Btn = (p) => h(D.Button, p);
const Badge = ({ tone = "neutral", children }) => h(D.Badge, { tone }, children);
const cx = (...a) => a.filter(Boolean).join(" ");
const KEY = "vedhra.chair.state.v2";
function freshState() {
  return { v: 2, decisions: seedDecisions(), goals: seedGoals(), tasks: seedTasks(), initiatives: seedInitiatives(), activity: [], chats: [], boardOpts: {} };
}
let ST = (() => {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) || "null");
    if (r && r.v === 2) return migrate(r);
  } catch (e) {
  }
  return freshState();
})();
/** Saved states from earlier builds: Rubina's seed tasks belong to the Chairman, whoever opened the page first; the
 * retention goal follows the approved target (96%); an objective approved twice for the same measure is one goal */
function migrate(r) {
  const seeds = Object.fromEntries(seedTasks().map((t) => [t.id, t]));
  const tasks = (r.tasks || []).map((t) => seeds[t.id] && (t.owner !== "super" || t.kind !== seeds[t.id].kind) ? { ...t, owner: "super", kind: seeds[t.id].kind, agent: seeds[t.id].agent, text: seeds[t.id].text, params: { ...seeds[t.id].params, ...t.params } } : seeds[t.id] && t.text !== seeds[t.id].text && t.status === seeds[t.id].status ? { ...t, text: seeds[t.id].text, params: { ...t.params, ...seeds[t.id].params } } : t);
  let goals = r.goals || [];
  const dup = (g) => !GOAL_MATCH.some(([id]) => id === g.id) && GOAL_MATCH.find(([id, re]) => re.test(g.title || ""));
  goals.filter(dup).forEach((g) => {
    const [id] = dup(g);
    goals = goals.map((x) => x.id === id ? mergeGoal(x, g) : x);
  });
  goals = goals.filter((g) => !dup(g)).map((g) => g.id === "g-ret" && g.target !== TARGETS.retention && !g.merged ? { ...g, target: TARGETS.retention, title: `First-year retention at ${TARGETS.retention}% across the group` } : g);
  const seedD = Object.fromEntries(seedDecisions().map((d) => [d.id, d]));
  const decisions = (r.decisions || []).map((d) => seedD[d.id] ? { ...seedD[d.id], status: d.status, statusLabel: d.statusLabel, note: d.note } : d).map((d) => JSON.parse(JSON.stringify(d).replace(/Dr\. Meera Nair, Dean,? (of )?Research/g, "Prof. Farhan Qureshi, Dean of Research")));
  return { ...r, tasks, goals, decisions };
}
const subs = /* @__PURE__ */ new Set();
function setST(fn) {
  ST = { ...ST, ...fn(ST) };
  try {
    localStorage.setItem(KEY, JSON.stringify(ST));
  } catch (e) {
  }
  subs.forEach((f) => f());
}
function useST() {
  return useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => ST);
}
function logAct(what, to) {
  setST((s) => ({ activity: [{ at: (/* @__PURE__ */ new Date()).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }), what, to }, ...s.activity].slice(0, 40) }));
}
function updTask(id, fn) {
  setST((s) => ({ tasks: s.tasks.map((t) => t.id === id ? { ...t, ...fn(t) } : t) }));
}
function resetDemo() {
  try {
    localStorage.removeItem(KEY);
  } catch (e) {
  }
  ST = freshState();
  subs.forEach((f) => f());
}
let toastFn = null;
function toast(msg) {
  toastFn && toastFn(msg);
}
function Toaster() {
  const [m, setM] = useState(null);
  useEffect(() => {
    toastFn = (x) => {
      setM(x);
      clearTimeout(Toaster.t);
      Toaster.t = setTimeout(() => setM(null), 4200);
    };
    return () => {
      toastFn = null;
    };
  }, []);
  return m ? h("div", { className: "chx-toast", role: "status" }, h(Icon, { name: "check", size: 16 }), h("span", null, m)) : null;
}
let ticker = null;
function startTicker() {
  if (ticker) return;
  ticker = setInterval(() => {
    const run = ST.tasks.filter((t) => t.status === "running");
    if (!run.length) return;
    setST((s) => ({ tasks: s.tasks.map((t) => {
      if (t.status !== "running") return t;
      const A = AGENTS[t.kind];
      const ran = t.toolsRun || 0;
      if (t.step <= 4) return { ...t, step: 5, plan: planFor(t), log: [...t.log, { at: "now", who: "KAI", what: "Prepared the execution plan" }] };
      if (ran < A.tools.length) return { ...t, toolsRun: ran + 1, log: [...t.log, { at: "now", who: A.tools[ran], what: toolLine(t, ran) }] };
      if (t.step === 5) return { ...t, step: 6, findings: findingsFor(t), log: [...t.log, { at: "now", who: "KAI", what: "Shared intermediate findings" }] };
      return { ...t, step: 7, status: t.kind === "analysis" || t.kind === "capacity" ? "analysis" : "review", deliverableVersion: (t.deliverableVersion || 0) + 1, log: [...t.log, { at: "now", who: "KAI", what: "Produced the deliverable for your review" }] };
    }) }));
  }, 650);
}
function planFor(t) {
  if (t.kind === "ranking" && D.rankingFw && t.params.framework && t.params.framework !== "NIRF") return D.rankingFw.plan(t.params);
  if (XA(t.kind)) return XA(t.kind).plan;
  const P = {
    budget: ["Analyse historical income and expenditure: 2026-27 budget, actuals and commitments from the finance ledger", "Check budget utilisation by head and department (spent and committed against budget)", "Project students from the 2027 intake plan and growth assumption", "Forecast fee income and collections by institution", "Model employee costs with increments and added faculty", "Model capital and operating spend: research, academic, administrative and capital plans", "Compose institution-wise and department-wise budgets", "Project cash flow and operating surplus by quarter", "Compare conservative, base and aggressive scenarios", "Submit the draft for your review"],
    ranking: ["Load NIRF parameters and the 2025 submission", "Compare with historical scores and peer averages", "Find missing evidence by parameter", "Estimate initiative contributions under stated assumptions", "Optimise the plan within the investment ceiling", "Assign owners, timelines and tracking measures"],
    growth: ["Read enquiries, applications and conversion by programme", "Check seat utilisation, rooms and labs by campus", "Check faculty availability by school", "Model demand scenarios and four-year programme P&L", "Rank programmes and propose a launch sequence"],
    board: ["Collect group and institution indicators", "Summarise goals, risks and opportunities", "Compile decisions and past outcomes", "Compose an editable board report"],
    capacity: ["Read room and lab utilisation by campus", "Model the intake increase by campus", "Check faculty load by school", "Assess extended-hours options"],
    analysis: ["Locate the relevant records", "Compare institutions and periods", "Identify drivers", "Draft findings and recommendations"]
  };
  return P[t.kind];
}
function toolLine(t, i) {
  if (t.kind === "ranking" && D.rankingFw && t.params.framework && t.params.framework !== "NIRF") return D.rankingFw.toolLines(t.params)[i] || "Done";
  if (XA(t.kind)) return XA(t.kind).toolLines(t.params)[i] || "Done";
  const g = agg("group");
  const L = {
    budget: [`Read 7 budget heads, \u20B951.64 Cr spent and \u20B922.50 Cr committed`, `Fee demand \u20B9116.60 Cr net; collections ${fmt.pct(g.collRate)} of due`, `Intake ${fmt.n(g.intake)} \u2192 ${fmt.n(Math.round(g.intake * (1 + (t.params.growth || 15) / 100)))} students`, `Payroll \u20B946.00 Cr base; +${t.params.salary || 7}% increments`, "Quarterly cash flow from seasonal collection pattern", "Composed group, institution and department budgets"],
    ranking: [`5 NIRF parameters loaded; score ${INSTX.ku.nirf.today} (estimate)`, "Peer comparison: perception at 70% of the top-10 average", "5 evidence gaps worth +2.6 (estimate)", "12 initiatives costed", "Selected the plan within the ceiling", "Owners and milestones attached"],
    growth: ["18,640 enquiries; 1,140 AI-related, 620 analytics, 410 robotics", "Pune rooms 61% used, labs 57%", "Computing faculty load 94%; Engineering 81%", "Four-year P&L under three scenarios", "Ranked by demand, contribution and readiness"],
    board: ["Indicators for 3 institutions", "Goals, risks and opportunities summarised", "Decision log compiled", "Report composed"],
    capacity: ["Room and lab use for 3 campuses", "Faculty load for 6 schools", "Extended-hours capacity"],
    analysis: ["Records located", "Compared institutions and periods", "Drivers identified"]
  };
  return (L[t.kind] || [])[i] || "Done";
}
function findingsFor(t) {
  if (t.kind === "ranking" && D.rankingFw && t.params.framework && t.params.framework !== "NIRF") return D.rankingFw.findings(t.params);
  if (XA(t.kind)) return XA(t.kind).findings(t.params);
  if (t.kind === "budget") {
    const m = budgetModel(t.params);
    return [`2026-27: income forecast ${fmt.cr(m.base.income)}, operating cost ${fmt.cr(m.base.opex)}; budget heads ${fmt.pct(sum(BUDGET_HEADS, "spent") / sum(BUDGET_HEADS, "budget") * 100)} used with 8 of 12 months gone; ${BUDGET_HEADS.filter((x) => x.forecast > x.budget).length} heads heading over.`, `Projected income ${fmt.cr(m.group.income)} and operating surplus ${fmt.cr(m.group.surplus)} (${fmt.pct(m.group.margin)}).`, `Employee costs rise to ${fmt.cr(m.group.employee)}; capital ${fmt.cr(m.group.capex)}; closing cash ${fmt.cr(m.group.closingCash)}; ${m.risks.length} risks flagged.`, `${t.params.holdResearch ? `No reduction in research investment: research is ${["conservative", "base", "aggressive"].map((k) => fmt.cr(budgetModel({ ...SCENARIOS[k], holdResearch: true }).group.research)).join(", ")} in the conservative, base and aggressive scenarios, none below the 2026-27 budget of \u20B92.40 Cr. ` : ""}Scenarios: surplus ${["conservative", "base", "aggressive"].map((k) => `${k} ${fmt.cr(budgetModel({ ...SCENARIOS[k], holdResearch: t.params.holdResearch }).group.surplus)}`).join(", ")}.`];
  }
  if (t.kind === "ranking") {
    const r = rankingPlan(t.params);
    return [`${r.stated ? `From the stated #${r.stated} (about ${r.now}): rank` : "Top"} ${r.target} needs about ${r.need} (estimate); gap ${r.gap}.`, `${r.chosen.length} initiatives within ${fmt.cr(r.cap)}: ${r.reach.toLowerCase()}.`];
  }
  if (t.kind === "growth") {
    const a = programmeAssessment(t.params);
    return a.map((p) => `${p.name}: ${p.recommend.toLowerCase()}.`);
  }
  if (t.kind === "capacity") {
    return [capacityPlan(t.params).verdict + "."];
  }
  if (t.kind === "board") return ["Report draft covers 10 sections."];
  return [analysisFor(t).summary];
}
/** Pages of the edition this app does not keep open where the same thing lives here (Garima, 17 Dec 2026). */
// Rubina, 18 Dec: bring back agentic tasks (budget, ranking strategy, new programmes, capacity, board report) and
// strategic objectives
// Overall user flow (18 Dec): Institutional Performance and Financial Intelligence come back
const KEPT = ["cockpit", "goals", "tasks", "performance", "finance", "decisions"];
// Only the cockpit is kept (Rubina: "pick the vice chairperson's cockpit"): links to her other pages open the module
// where that work is handled in this app
const DECISION_HOME = { "d-realloc": "/admin/budget", "d-research": "/admin/rankings", "d-onl": "/admin/intel/fees", "d-intake": "/admin/intel/admissions", "d-overdue": "/admin/intel/fees", "d-centre": "/admin/rankings" };
function routeTo(to) {
  const m = String(to).match(/^\/admin\/chair\/([^/?]+)(?:\/([^/?]+))?/);
  if (!m || KEPT.includes(m[1])) return to;
  if (m[1] === "decisions") return DECISION_HOME[m[2]] || "/admin/chair/cockpit";
  if (m[1] === "finance") return "/admin/budget";
  if (m[1] === "performance") return "/admin/intel/academic";
  return "/admin/chair/cockpit";
}
function useGo() {
  const n = D.useNavigate(), me = D.useRole();
  return (to) => {
    if (!to) return;
    const dest = routeTo(to);
    // The cockpit is the Chairman's: anyone else follows the work they sent out in Tasks (Garima, 18 Dec)
    n(me.key !== "super" && /^\/admin\/chair\/cockpit/.test(dest) ? "/admin/assigned?tab=sent" : dest);
    try {
      document.getElementById("main") && document.getElementById("main").scrollTo && document.getElementById("main").scrollTo(0, 0);
      window.scrollTo(0, 0);
    } catch (e) {
    }
  };
}
/** The app's own blue KPI tiles (src/components/KpiCards), passed in by the host (Garima, 18 Dec: KPIs in blue everywhere) */
function Kpis({ items, label }) {
  if (D.KpiCards) return h(D.KpiCards, { items, label, wrap: true, className: "chx-kpirow" });
  return h("div", { className: "chx-fin-k" }, items.map((k, i) => h("div", { key: i, className: "chx-fin-c" }, h("span", null, k.label), h("b", { className: "chx-num" }, k.value), h("em", null, k.meta))));
}
function Card({ title: title2, sub, actions, children, className, pad = true, id }) {
  return h(
    "section",
    { className: cx("chx-card", className), id },
    (title2 || actions) && h("header", { className: "chx-card-h" }, h("div", null, title2 && h("h2", { className: "heading-sm" }, title2), sub && h("p", { className: "chx-muted chx-xs" }, sub)), actions && h("div", { className: "chx-card-a" }, actions)),
    h("div", { className: pad ? "chx-card-b" : "" }, children)
  );
}
function Delta({ v, text, good }) {
  const up = typeof v === "number" ? v >= 0 : true;
  const g = good === void 0 ? up : good;
  return h("span", { className: cx("chx-delta", g ? "good" : "bad") }, h("span", { "aria-hidden": true }, up ? "\u25B2" : "\u25BC"), " ", text);
}
function Pill({ tone = "neutral", children }) {
  return h("span", { className: cx("chx-pill", tone) }, children);
}
function Meter({ pct, tone = "brand", marker, height = 6 }) {
  return h("div", { className: "chx-meter", style: { height } }, h("span", { className: cx("chx-meter-f", tone), style: { width: `${clamp(pct, 0, 100)}%` } }), marker != null && h("i", { className: "chx-meter-m", style: { left: `${clamp(marker, 0, 100)}%` }, title: "Expected by now" }));
}
function Spark({ data, w = 120, h: ht = 32, proj, target, tone = "brand" }) {
  const all = [...data, ...proj != null ? [proj] : [], ...target != null ? [target] : []];
  const mn = Math.min(...all), mx = Math.max(...all), rg = mx - mn || 1;
  const n = data.length + (proj != null ? 1 : 0);
  const X = (i) => 4 + i * (w - 8) / Math.max(1, n - 1), Y = (v) => ht - 4 - (v - mn) / rg * (ht - 8);
  const pts = data.map((v, i) => `${X(i)},${Y(v)}`).join(" ");
  return h(
    "svg",
    { width: w, height: ht, className: "chx-spark", viewBox: `0 0 ${w} ${ht}` },
    target != null && h("line", { x1: 0, x2: w, y1: Y(target), y2: Y(target), className: "chx-spark-t" }),
    h("polyline", { points: pts, className: cx("chx-spark-l", tone) }),
    proj != null && h("line", { x1: X(data.length - 1), y1: Y(data[data.length - 1]), x2: X(data.length), y2: Y(proj), className: "chx-spark-p" }),
    h("circle", { cx: X(data.length - 1), cy: Y(data[data.length - 1]), r: 2.6, className: cx("chx-spark-d", tone) })
  );
}
function Bars({ data, max, min = 0, refLine: refv, unit = "", signed, dec = 1, title: title2 }) {
  const vals = data.map((d) => d.v);
  const mx = max ?? (Math.max(...vals.map(Math.abs)) * 1.1 || 1);
  const lo = signed ? -Math.max(...vals.map(Math.abs)) * 1.15 : min, hi = signed ? -lo : mx;
  const pos = (v) => (v - lo) / (hi - lo) * 100;
  return h(
    "div",
    { className: "chx-bars" },
    title2 && h("div", { className: "chx-xs chx-muted chx-mb8" }, title2),
    data.map((d, i) => h(
      "div",
      { key: i, className: "chx-bar-row" },
      h("span", { className: "chx-bar-l", title: d.label }, d.label),
      h(
        "span",
        { className: "chx-bar-t" },
        signed ? h("span", { className: cx("chx-bar-f", d.tone || "brand"), style: { left: `${Math.min(pos(0), pos(d.v))}%`, width: `${Math.abs(pos(d.v) - pos(0))}%` } }) : h("span", { className: cx("chx-bar-f", d.tone || "brand"), style: { left: 0, width: `${clamp(pos(d.v), 0, 100)}%` } }),
        signed && h("i", { className: "chx-bar-zero", style: { left: `${pos(0)}%` } }),
        refv != null && h("i", { className: "chx-bar-ref", style: { left: `${pos(refv)}%` }, title: `Target ${refv}${unit}` })
      ),
      h("span", { className: "chx-bar-v" }, `${signed && d.v > 0 ? "+" : ""}${(+d.v).toFixed(dec)}${unit}`)
    ))
  );
}
function DataTable({ cols, rows, num = [], onRow, compact, highlight }) {
  return h("div", { className: "chx-tw" }, h(
    "table",
    { className: cx("chx-table", compact && "compact") },
    h("thead", null, h("tr", null, cols.map((c, i) => h("th", { key: i, className: num.includes(i) ? "n" : "" }, c)))),
    h("tbody", null, rows.map((r, i) => h("tr", { key: i, className: cx(onRow && "clk", highlight && highlight(r, i)), onClick: onRow ? () => onRow(r, i) : void 0 }, r.map((c, j) => h("td", { key: j, className: num.includes(j) ? "n" : "" }, c)))))
  ));
}
function Drawer({ open, onClose, title: title2, sub, children, wide }) {
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  if (!open) return null;
  return h("div", { className: "chx-scrim", onClick: onClose }, h(
    "aside",
    { className: cx("chx-drawer", wide && "wide"), onClick: (e) => e.stopPropagation(), role: "dialog", "aria-label": title2 },
    h("header", { className: "chx-drawer-h" }, h("div", null, h("h2", { className: "heading-md" }, title2), sub && h("p", { className: "chx-muted chx-sm" }, sub)), h("button", { className: "chx-x", onClick: onClose, "aria-label": "Close" }, h(Icon, { name: "close", size: 20 }))),
    h("div", { className: "chx-drawer-b" }, children)
  ));
}
function Modal({ open, onClose, title: title2, children, footer }) {
  if (!open) return null;
  return h("div", { className: "chx-scrim center", onClick: onClose }, h(
    "div",
    { className: "chx-modal", onClick: (e) => e.stopPropagation(), role: "dialog", "aria-label": title2 },
    h("header", { className: "chx-drawer-h" }, h("h2", { className: "heading-md" }, title2), h("button", { className: "chx-x", onClick: onClose, "aria-label": "Close" }, h(Icon, { name: "close", size: 20 }))),
    h("div", { className: "chx-modal-b" }, children),
    footer && h("footer", { className: "chx-modal-f" }, footer)
  ));
}
function PageHead({ over, title: title2, sub, actions }) {
  return h("header", { className: "chx-ph" }, h("div", null, over && h("p", { className: "chx-over" }, over), h("h1", { className: "heading-xl" }, title2), sub && h("p", { className: "chx-muted chx-sub" }, sub)), actions && h("div", { className: "chx-ph-a" }, actions));
}
function ScopeLine() {
  return h("p", { className: "chx-scope" }, h(Icon, { name: "building", size: 14 }), " Ken42 Group \xB7 3 institutions \xB7 4 campuses", h("span", { className: "chx-dot" }), REPORT_DATE.term, h("span", { className: "chx-dot" }), REPORT_DATE.asOf, h("span", { className: "chx-dot" }), h(Pill, { tone: "neutral" }, "Demonstration data"));
}
function Stakeholder({ who, what, state }) {
  return h("div", { className: "chx-sh" }, h("span", { className: "chx-av" }, who.split(/[\s,]+/).filter((w) => /^[A-Z]/.test(w) && !/^(Dr|Prof|Mr|Ms)\.?$/.test(w)).slice(0, 2).map((w) => w[0]).join("")), h("div", null, h("b", null, who), h("span", null, what)), state && h(Pill, { tone: /^Done/.test(state) ? "success" : state === "Behind" ? "danger" : state === "Named only" ? "neutral" : "info" }, state));
}
const chatSubs = /* @__PURE__ */ new Set();
let CHAT = { thread: [], ctx: {} };
try {
  const c = JSON.parse(sessionStorage.getItem("vedhra.chair.chat") || "null");
  if (c) CHAT = c;
} catch (e) {
}
function setChat(fn) {
  CHAT = { ...CHAT, ...fn(CHAT) };
  try {
    sessionStorage.setItem("vedhra.chair.chat", JSON.stringify(CHAT));
  } catch (e) {
  }
  chatSubs.forEach((f) => f());
}
function useChat() {
  return useSyncExternalStore((f) => (chatSubs.add(f), () => chatSubs.delete(f)), () => CHAT);
}
function ask(q) {
  if (!q || !q.trim()) return;
  const ans = askKai(q, CHAT.ctx, ST);
  setChat((c) => ({ thread: [...c.thread, { role: "u", text: q }, { role: "k", ans, thinking: true }], ctx: { scope: ans.scopeId, metric: ans.metric || c.ctx.metric, lastQ: q } }));
  setTimeout(() => setChat((c) => ({ thread: c.thread.map((m, i) => i === c.thread.length - 1 ? { ...m, thinking: false } : m) })), 700);
}
let askDrawerFn = null;
function openAsk(q) {
  askDrawerFn && askDrawerFn(true);
  if (q) setTimeout(() => ask(q), 60);
}
function createTask(text, go, extra) {
  const t = newTask(text, extra);
  setST((s) => ({ tasks: [t, ...s.tasks] }));
  logAct(`Delegated to KAI: ${text}`, `/admin/chair/tasks/${t.id}`);
  startTicker();
  if (go) go(`/admin/chair/tasks/${t.id}`);
  return t;
}
function Answer({ m, onAsk, go, compact }) {
  const a = m.ans;
  if (m.thinking) return h("div", { className: "chx-ans thinking" }, h("span", { className: "chx-spin" }), " Reading the institutional data\u2026");
  return h(
    "div",
    { className: "chx-ans" },
    h("div", { className: "chx-ans-scope" }, h(Pill, { tone: "ai" }, a.scope), h("span", null, a.period)),
    h("p", { className: "chx-ans-sum" }, a.summary),
    a.evidence && h("div", { className: "chx-ev" }, a.evidence.slice(0, 4).map(([l, v], i) => h("div", { key: i }, h("span", null, l), h("b", null, v)))),
    a.chart && h("div", { className: "chx-ans-chart" }, h(Bars, a.chart)),
    a.table && !compact && h(DataTable, { ...a.table, compact: true }),
    a.table && compact && h("details", { className: "chx-det" }, h("summary", null, "Show the table"), h(DataTable, { ...a.table, compact: true })),
    h("div", { className: "chx-ans-notes" }, h("p", null, h("b", null, "Interpretation. "), a.interpretation), h("p", { className: "chx-muted" }, h("b", null, "Limitations. "), a.limitations)),
    h(
      "div",
      { className: "chx-ans-act" },
      (a.actions || []).map((x, i) => h(Btn, { key: i, size: "sm", variant: x.kind === "task" ? "ai" : "secondary", icon: x.kind === "task" ? "sparkles" : "arrow-right", onClick: () => {
        if (x.kind === "nav") {
          askDrawerFn && askDrawerFn(false);
          go(x.to);
        } else {
          askDrawerFn && askDrawerFn(false);
          createTask(x.text, go);
        }
      } }, x.label)),
      h(Btn, { size: "sm", variant: "ghost", icon: "task", onClick: () => {
        askDrawerFn && askDrawerFn(false);
        createTask(`Investigate further: ${a.summary.split(".")[0]}`, go, { kind: "analysis" });
      } }, "Create a task from this")
    ),
    a.followUps && h("div", { className: "chx-chips" }, a.followUps.map((f, i) => h("button", { key: i, className: "chx-chip", onClick: () => onAsk(f) }, f)))
  );
}
function ChatPanel({ compact }) {
  const c = useChat(), go = useGo(), [q, setQ] = useState(""), end = useRef(null);
  useEffect(() => {
    end.current && end.current.scrollIntoView && end.current.scrollIntoView({ block: "end" });
  }, [c.thread.length]);
  const send = (x) => {
    ask(x ?? q);
    setQ("");
  };
  return h(
    "div",
    { className: cx("chx-chat", compact && "compact") },
    h("div", { className: "chx-chat-note" }, h(Icon, { name: "info", size: 14 }), " Prototype: answers come from a local analytical engine over the demonstration dataset, not a connected LLM."),
    c.ctx.scope && c.thread.length > 0 && h("div", { className: "chx-ctx" }, "Context kept: ", h(Pill, null, scopeName(c.ctx.scope)), c.ctx.metric && h(Pill, null, c.ctx.metric), h("button", { className: "chx-link", onClick: () => setChat(() => ({ thread: [], ctx: {} })) }, "Clear")),
    h(
      "div",
      { className: "chx-thread" },
      !c.thread.length && h("div", { className: "chx-empty" }, h("p", { className: "heading-sm" }, "Ask anything about your institutions"), h("div", { className: "chx-chips" }, ASK_SUGGEST.slice(0, compact ? 6 : 13).map((x, i) => h("button", { key: i, className: "chx-chip", onClick: () => send(x) }, x)))),
      c.thread.map((m, i) => m.role === "u" ? h("div", { key: i, className: "chx-q" }, m.text) : h(Answer, { key: i, m, onAsk: send, go, compact })),
      h("div", { ref: end })
    ),
    h(
      "form",
      { className: "chx-askbar", onSubmit: (e) => {
        e.preventDefault();
        send();
      } },
      h(Icon, { name: "sparkles", size: 16 }),
      h("input", { value: q, onChange: (e) => setQ(e.target.value), placeholder: "Ask about any institution, metric or period\u2026", "aria-label": "Ask KAI" }),
      h(Btn, { variant: "secondary", size: "sm", icon: "task", onClick: () => {
        if (q.trim()) {
          askDrawerFn && askDrawerFn(false);
          createTask(q, go);
          setQ("");
        }
      } }, "Delegate"),
      h(Btn, { variant: "ai", size: "sm", type: "submit", icon: "send" }, "Ask")
    )
  );
}
function AskDrawer() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    askDrawerFn = setOpen;
    return () => {
      askDrawerFn = null;
    };
  }, []);
  return h(
    Frag,
    null,
    !open && h("button", { className: "chx-fab", onClick: () => setOpen(true), "aria-label": "Ask KAI" }, h(Icon, { name: "sparkles", size: 18 }), h("span", null, "Ask KAI")),
    h(Drawer, { open, onClose: () => setOpen(false), title: "Ask KAI", sub: "Your institutional intelligence analyst \xB7 keeps the context of the conversation", wide: true }, h(ChatPanel, { compact: true }))
  );
}
function Frame({ children }) {
  useEffect(() => {
    startTicker();
  }, []);
  return h("div", { className: "chx" }, children, h(AskDrawer), h(Toaster));
}
function NotForRole() {
  const r = D.useRole();
  return h("div", { className: "chx-na" }, h(Icon, { name: "lock", size: 24 }), h("h2", { className: "heading-md" }, "This page is part of the Chairman's workspace"), h("p", { className: "chx-muted" }, `You are viewing as ${r.level}. Switch to Chairman in "View as" to open it. Frontend role selection is a demonstration, not access control.`));
}
const KPI_EVIDENCE = {
  enrolment: () => ({ title: "Enrolment against target", def: "Admitted students in the AY 2026-27 intake against the intake plan approved in the 2026-27 budget. Active students are all enrolled learners as of today.", source: "Ken42 student records and admissions CRM", table: { cols: ["Campus", "Intake", "Plan", "% of plan", "Active", "Last year"], rows: CAMPUS.map((c) => [c.full, c.intake, c.intakeTarget, fmt.pct(c.intake / c.intakeTarget * 100, 0), fmt.n(c.students), fmt.n(c.studentsPrev)]), num: [1, 2, 3, 4, 5] }, chart: { data: CAMPUS.map((c) => ({ label: c.full.replace("Ken42 University \xB7 ", "KU ").replace("Ken42 ", ""), v: c.intake / c.intakeTarget * 100, tone: c.intake >= c.intakeTarget ? "success" : "warning" })), max: 120, refLine: 100, unit: "%" }, link: "/admin/intel/admissions", linkLabel: "Open admissions records" }),
  surplus: () => ({ title: "Operating surplus against budget", def: "Revenue less operating cost, shared services, depreciation and finance cost. Capital spending is excluded from the surplus and shown in cash flow.", source: "Finance ledger (Tally, illustrative) \u2014 separate from the Ken42 fee module", table: { cols: ["Institution", "Revenue (fc)", "Operating cost (fc)", "Surplus (fc)", "Budget", "Variance"], rows: INST.map((i) => {
    const f = finance(i.id);
    return [i.name, fmt.cr(f.revForecast), fmt.cr(f.opexForecast), fmt.cr(f.surplusForecast), fmt.cr(f.surplusBudget), fmt.crs(f.surplusVar)];
  }), num: [1, 2, 3, 4, 5] }, chart: { data: INST.map((i) => ({ label: i.short, v: finance(i.id).surplusVar, tone: finance(i.id).surplusVar >= 0 ? "success" : "danger" })), signed: true, unit: " Cr", dec: 2 }, link: "/admin/chair/finance", linkLabel: "Open financial intelligence" }),
  collections: () => ({ title: "Fee collections against amounts due", def: "Collected \xF7 amounts that have fallen due (collected + overdue). Amounts not yet due are excluded. This is student-fee data from the Ken42 fee module, not accounting revenue.", source: "Ken42 fee module \xB7 gateway settlements", table: { cols: ["Campus", "Net collectible", "Collected", "Overdue", "Collected / due", "Last year"], rows: CAMPUS.map((c) => {
    const a = agg(c.id);
    return [c.full, fmt.cr(a.net), fmt.cr(a.collected), fmt.cr(a.overdue), fmt.pct(a.collRate), fmt.pct(a.collPrev)];
  }), num: [1, 2, 3, 4, 5] }, chart: { data: CAMPUS.map((c) => ({ label: c.full.replace("Ken42 University \xB7 ", "KU ").replace("Ken42 ", ""), v: agg(c.id).collRate, tone: agg(c.id).collRate < 88 ? "danger" : agg(c.id).collRate < 92 ? "warning" : "success" })), max: 100, refLine: 95, unit: "%" }, link: "/admin/intel/fees", linkLabel: "Open fee records" }),
  nirf: () => ({ title: "Rankings and accreditation", def: "KAI estimates of the NIRF score from current evidence, and NAAC CGPA estimates. These are not official scores; rank also depends on other institutions.", source: "Ranking and Accreditation workspace", table: { cols: ["Institution", "Framework", "Last", "Estimate today", "Goal", "NAAC"], rows: INST.map((i) => [i.name, INSTX[i.id].nirf.framework, INSTX[i.id].nirf.last ?? "\u2014", INSTX[i.id].nirf.today, INSTX[i.id].nirf.goal ? `${INSTX[i.id].nirf.goalLabel} \xB7 ${INSTX[i.id].nirf.goal}` : "Not set", `${INSTX[i.id].naac.grade} \xB7 ${INSTX[i.id].naac.cycle}`]) }, chart: { data: NIRF_PARAMS.map((p) => ({ label: `${p.id} (KU)`, v: p.today / p.weight * 100, tone: p.peer < 80 ? "danger" : "warning" })), max: 100, unit: "%", title: "KU score as % of parameter weight" }, link: "/admin/rankings", linkLabel: "Open ranking evidence" }),
  students: () => KPI_EVIDENCE.enrolment(),
  retention: () => ({ title: "Retention (first to second year)", def: "Students from the 2025 intake still enrolled at the start of year two.", source: "Ken42 student records", table: { cols: ["Campus", "Cohort", "Retained", "Rate", "Last year"], rows: CAMPUS.map((c) => [c.full, c.cohort, c.retained + (D.retainedExtra ? D.retainedExtra(c.id) : 0), fmt.pct(agg(c.id).retention), fmt.pct(c.retentionPrev)]), num: [1, 2, 3, 4] }, link: "/admin/intel/academic", linkLabel: "Open academic records" }),
  progression: () => ({ title: "Progression without backlog", def: "Students moving to the next year with no pending courses.", source: "Examination results", table: { cols: ["Campus", "Now", "Last year"], rows: CAMPUS.map((c) => [c.full, fmt.pct(c.progression), fmt.pct(c.progressionPrev)]) }, link: "/admin/intel/academic", linkLabel: "Open academic records" }),
  pass: () => ({ title: "End-semester pass rate", def: "Students passing all end-semester examinations in the last published cycle.", source: "Examination results", table: { cols: ["Campus", "Pass rate", "Last year"], rows: CAMPUS.map((c) => [c.full, fmt.pct(c.pass), fmt.pct(c.passPrev)]) }, link: "/admin/intel/exams", linkLabel: "Open examination records" }),
  placement: () => ({ title: "Final-year placed", def: "Final-year students who opted for placement and hold an offer, compared with the same week last year.", source: "Placement cell records", table: { cols: ["Campus", "Placed", "Rate", "Same week LY", "Median CTC"], rows: CAMPUS.map((c) => [c.full, `${c.placed} / ${c.finalYear}`, fmt.pct(c.placed / c.finalYear * 100, 0), fmt.pct(c.placedPrevPct, 0), `\u20B9${c.ctc.toFixed(1)} LPA`]) }, link: "/admin/chair/performance", linkLabel: "Open institutional performance" }),
  research: () => ({ title: "Research performance", def: "Scopus-indexed publications in the last 12 months, grants sanctioned and patents filed.", source: "Faculty records, Scopus author IDs", table: { cols: ["Institution", "Publications", "Last year", "Grants", "Patents"], rows: INST.map((i) => {
    const r = research(i.id);
    return [i.name, r.pubs, r.pubsPrev, fmt.cr(r.grants), r.patents];
  }) }, link: "/admin/rankings", linkLabel: "Open research evidence" })
};
// Each measure's investigation in the Command & Decision Dashboard pages (Rubina, 21 Dec 2026: drill-down to the analysis)
const INVESTIGATE = { enrolment: "/admin/explore/domain/admissions", students: "/admin/explore/domain/admissions", surplus: "/admin/budget?tab=bva", collections: "/admin/explore", nirf: "/admin/rankings/scenarios", retention: "/admin/intel/academic?tab=risk", progression: "/admin/intel/academic?tab=risk", pass: "/admin/intel/academic?tab=risk", placement: "/admin/explore/domain/graduate-outcomes", research: "/admin/rankings/capacity" };
function EvidenceDrawer({ metric, onClose }) {
  const go = useGo();
  if (!metric) return null;
  const E = KPI_EVIDENCE[metric]();
  const s = agg("group");
  return h(
    Drawer,
    { open: true, onClose, title: E.title, sub: `Ken42 Group \xB7 ${REPORT_DATE.ay} to date \xB7 ${E.source}` },
    h("p", { className: "chx-def" }, E.def),
    E.chart && h("div", { className: "chx-mt16" }, h(Bars, E.chart)),
    h("div", { className: "chx-mt16" }, h(DataTable, E.table)),
    h("p", { className: "chx-xs chx-muted chx-mt8" }, `Group totals reconcile with the institution rows. Group: ${fmt.n(s.students)} students \xB7 ${fmt.cr(s.collected)} collected of ${fmt.cr(s.due)} due.`),
    h("div", { className: "chx-row chx-mt16" }, h(Btn, { variant: "primary", icon: "arrow-right", onClick: () => {
      onClose();
      go(E.link);
    } }, E.linkLabel), INVESTIGATE[metric] && h(Btn, { variant: "secondary", icon: "search", onClick: () => {
      onClose();
      go(INVESTIGATE[metric]);
    } }, "Open investigation"), h(Btn, { variant: "ai", onClick: () => {
      onClose();
      openAsk(`Tell me more about ${E.title.toLowerCase()}`);
    } }, "Investigate with KAI"))
  );
}
function Cockpit() {
  const st = useST(), go = useGo(), [ev, setEv] = useState(null), [attTab, setAttTab] = useState("all"), [askq, setAskq] = useState("");
  const k = useMemo(() => kpis(), []);
  const b = brief(st);
  const ch = changes();
  const att = attention();
  const pend = st.decisions.filter((d) => d.status === "pending").sort((a, b2) => a.urgency - b2.urgency);
  const hr = (/* @__PURE__ */ new Date()).getHours(), greet = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : "Good evening";
  const items = attTab === "all" ? att : attTab === "decisions" ? att.filter((a) => a.decision && (st.decisions.find((d) => d.id === a.decision) || {}).status === "pending") : att.filter((a) => a.cat === attTab);
  const counts = Object.fromEntries(ATT_CATS.map(([id]) => [id, id === "decisions" ? att.filter((a) => a.decision && (st.decisions.find((d) => d.id === a.decision) || {}).status === "pending").length : att.filter((a) => a.cat === id).length]));
  const tasksLive = st.tasks.filter((t) => ["running", "clarify", "review", "intervention"].includes(t.status));
  return h(
    Frame,
    null,
    h(
      "section",
      { className: "chx-hero" },
      h(
        "div",
        { className: "chx-hero-main" },
        h("div", { className: "chx-id" }, h("span", { className: "chx-id-av" }, "RM"), h("div", null, h("b", null, "Dr. Raghav Menon"), h("span", null, "Chairman \xB7 Ken42 Group"))),
        h("h1", { className: "chx-greet" }, `${greet}, Dr. Raghav.`),
        h("p", { className: "chx-hero-meta" }, `${REPORT_DATE.label} \xB7 ${REPORT_DATE.term} \xB7 Ken42 University, Ken42 School of Design and Ken42 Online \xB7 ${fmt.n(agg("group").students)} students`),
        h(
          "div",
          { className: "chx-brief" },
          h("p", { className: "chx-brief-l" }, h(Icon, { name: "sparkles", size: 14 }), " KAI executive brief"),
          b.lines.map((l, i) => h("p", { key: i, className: "chx-brief-p" }, l))
        ),
        h(
          "form",
          { className: "chx-hero-ask", onSubmit: (e) => {
            e.preventDefault();
            if (askq.trim()) {
              openAsk(askq);
              setAskq("");
            }
          } },
          h(Icon, { name: "sparkles", size: 16 }),
          h("input", { value: askq, onChange: (e) => setAskq(e.target.value), placeholder: "Ask KAI a question, or describe work to delegate\u2026", "aria-label": "Ask KAI or delegate" }),
          h("button", { type: "button", className: "chx-hero-btn ghost", onClick: () => {
            if (askq.trim()) {
              createTask(askq, go);
              setAskq("");
            } else go("/admin/chair/tasks");
          } }, "Delegate to KAI"),
          h("button", { type: "submit", className: "chx-hero-btn" }, "Ask")
        )
      ),
      h(
        "div",
        { className: "chx-hero-side" },
        h("p", { className: "chx-hero-h" }, "Focus today"),
        b.focus.map((f) => h("button", { key: f.n, className: "chx-focus", onClick: () => go(f.to) }, h("span", { className: "chx-focus-n" }, f.n), h("span", null, h("b", null, f.title), h("span", null, f.text), h("em", null, f.cta, " \u2192")))),
        h("p", { className: "chx-hero-h chx-mt16" }, "Since the 20 Nov board review"),
        h("ul", { className: "chx-changes" }, ch.map((c, i) => h("li", { key: i, className: c.bad ? "bad" : "good" }, h("span", { "aria-hidden": true }, c.bad ? "\u25BC" : "\u25B2"), c.text)))
      )
    ),
    h(
      "section",
      { className: "chx-sec" },
      h("div", { className: "chx-sec-h" }, h("h2", { className: "heading-lg" }, "Group performance"), h("p", { className: "chx-muted chx-sm" }, `${REPORT_DATE.ay} to date against target and the same point last year \xB7 click any indicator for the supporting evidence`)),
      h("div", { className: "chx-kpis" }, k.strategic.map((x) => h(
        "button",
        { key: x.id, className: "chx-kpi", onClick: () => setEv(x.metric) },
        h("div", { className: "chx-kpi-top" }, h("span", { className: "chx-kpi-l" }, x.label), x.estimate ? h(Pill, null, "Estimate") : x.source ? h("span", { className: "chx-kpi-src" }, x.source) : null),
        h("div", { className: "chx-kpi-v" }, h("span", { className: "chx-num" }, x.value), x.valueUnit && h("span", { className: "chx-kpi-u" }, x.valueUnit)),
        h("p", { className: "chx-kpi-s" }, x.sub),
        h("div", { className: "chx-kpi-tc" }, h("span", null, "Target ", h("b", null, x.target)), h("span", { className: cx("chx-tone", x.tone) }, x.change)),
        h("div", { className: "chx-contrib" }, x.contrib.map((c) => h("div", { key: c.id, className: "chx-contrib-r" }, h("span", { className: cx("chx-cdot", c.good === null ? "muted" : c.good ? "good" : "bad") }), h("span", { className: "chx-contrib-n" }, c.name), h("span", { className: "chx-contrib-v" }, c.label)))),
        h("span", { className: "chx-kpi-more" }, "Evidence \u2192")
      ))),
      h("div", { className: "chx-sup" }, k.supporting.map((x) => h("button", { key: x.id, className: "chx-sup-c", onClick: () => setEv(x.metric) }, h("span", { className: "chx-sup-l" }, x.label), h("span", { className: "chx-sup-v" }, x.value), h("span", { className: "chx-sup-t" }, x.target), h(Delta, { v: x.good ? 1 : -1, text: x.change, good: x.good }))))
    ),
    h(
      "section",
      { className: "chx-grid2" },
      h(
        Card,
        { title: "What requires your attention", sub: "Prioritised by KAI \xB7 department-level exceptions stay with operational teams", actions: h(Btn, { size: "sm", variant: "ghost", onClick: () => openAsk("Which institution requires the most leadership attention today?") }, "Ask why") },
        h("div", { className: "chx-seg" }, h("button", { className: attTab === "all" ? "on" : "", onClick: () => setAttTab("all") }, "All ", h("span", null, att.length)), ATT_CATS.map(([id, l]) => h("button", { key: id, className: attTab === id ? "on" : "", onClick: () => setAttTab(id) }, l, " ", h("span", null, counts[id])))),
        h("div", { className: "chx-att" }, items.slice().sort((a, b2) => a.urgency - b2.urgency).map((a) => h(AttentionItem, { key: a.id, a, st, go })))
      ),
      h(
        "div",
        { className: "chx-col" },
        h(
          Card,
          { title: "Decisions awaiting you", sub: `${pend.length} pending \xB7 ${pend.filter((d) => d.urgency <= 2).length} due this week`, actions: h(Btn, { size: "sm", variant: "secondary", onClick: () => go("/admin/chair/decisions") }, "All decisions") },
          h("div", { className: "chx-dlist" }, pend.slice(0, 5).map((d) => h("button", { key: d.id, className: "chx-drow", onClick: () => go(`/admin/chair/decisions/${d.id}`) }, h("span", { className: cx("chx-urg", `u${d.urgency}`) }), h("span", { className: "chx-drow-m" }, h("b", null, d.title), h("span", null, `${d.kind} \xB7 ${fmt.cr(d.amount)} \xB7 from ${d.from.split(",")[0]}`)), h("span", { className: "chx-drow-d" }, d.deadline))), !pend.length && h("p", { className: "chx-muted chx-sm" }, "No decisions are waiting for you."))
        ),
        h(
          Card,
          { title: "Delegated to KAI", sub: `${tasksLive.length} tasks need you or are running`, actions: h(Btn, { size: "sm", variant: "secondary", onClick: () => go("/admin/chair/tasks") }, "Agentic tasks") },
          h("div", { className: "chx-dlist" }, tasksLive.slice(0, 4).map((t) => h("button", { key: t.id, className: "chx-drow", onClick: () => go(`/admin/chair/tasks/${t.id}`) }, h("span", { className: cx("chx-tstat", t.status) }, t.status === "running" ? h("span", { className: "chx-spin sm" }) : h(Icon, { name: t.status === "review" ? "file" : t.status === "clarify" ? "message" : "alert", size: 14 })), h("span", { className: "chx-drow-m" }, h("b", null, t.text.length > 70 ? t.text.slice(0, 68) + "\u2026" : t.text), h("span", null, `${STATUS[t.status]} \xB7 ${t.agent}`)))))
        )
      )
    ),
    h(
      "section",
      { className: "chx-sec" },
      h("div", { className: "chx-sec-h row" }, h("div", null, h("h2", { className: "heading-lg" }, "Institution scorecard"), h("p", { className: "chx-muted chx-sm" }, "Against target \xB7 arrows show change on the same point last year \xB7 no composite score")), h(Btn, { variant: "secondary", size: "sm", icon: "arrow-right", onClick: () => go("/admin/chair/performance") }, "Compare institutions")),
      h(Scorecard, { level: "inst", compact: true }),
      h("div", { className: "chx-insights" }, scoreInsights().map((x, i) => h("div", { key: i, className: cx("chx-ins", x.kind) }, h("span", { className: "chx-ins-k" }, { best: "Best performing", deteriorating: "Deteriorating", behind: "Falling behind", replicate: "Replicate", support: "Needs support" }[x.kind]), h("p", null, x.text))))
    ),
    h(
      "section",
      { className: "chx-grid2 eq" },
      h(
        Card,
        { title: "Decisions in motion", sub: "Approved initiatives delegated to leaders \xB7 progress against the outcome metric" },
        h("div", { className: "chx-inits" }, st.initiatives.slice(0, 5).map((i) => h("div", { key: i.id, className: "chx-init" }, h("div", { className: "chx-init-h" }, h("b", null, i.title), h(Pill, { tone: i.tone }, i.status)), h("p", { className: "chx-xs chx-muted" }, `${i.owner} \xB7 ${i.from} \xB7 due ${i.due}`), h(Meter, { pct: i.progress, tone: i.tone === "danger" ? "danger" : "brand" }), h("p", { className: "chx-xs" }, i.metric))))
      ),
      h(
        Card,
        { title: "Did past decisions deliver?", sub: "Decisions approved since August, measured against the outcome named at approval" },
        h("div", { className: "chx-past" }, PAST_DECISIONS.map((d, i) => h("div", { key: i, className: "chx-past-r" }, h(Pill, { tone: d.tone }, d.status), h("div", null, h("b", null, d.title), h("span", null, `Expected: ${d.expected} \xB7 Observed: ${d.outcome}`)))))
      )
    ),
    h("footer", { className: "chx-foot" }, h(ScopeLine), h("div", { className: "chx-row" }, h(Btn, { size: "sm", variant: "ghost", icon: "file", onClick: () => go("/admin/chair/brief") }, "Classic daily brief"), h(Btn, { size: "sm", variant: "ghost", icon: "refresh", onClick: () => {
      resetDemo();
      if (D.resetAll) return D.resetAll();
      toast("Chairman demonstration reset to its starting state.");
    } }, "Reset demonstration"))),
    h(EvidenceDrawer, { metric: ev, onClose: () => setEv(null) })
  );
}
function AttentionItem({ a, st, go }) {
  const [open, setOpen] = useState(false);
  const tracked = st.activity.some((x) => x.what === `Tracking: ${a.title}`);
  const dec = a.decision && st.decisions.find((d) => d.id === a.decision);
  const catL = Object.fromEntries(ATT_CATS)[a.cat] || "Decision";
  return h(
    "article",
    { className: cx("chx-ai", open && "open") },
    h(
      "button",
      { className: "chx-ai-h", onClick: () => setOpen(!open), "aria-expanded": open },
      h("span", { className: cx("chx-urg", `u${a.urgency}`) }),
      h("span", { className: "chx-ai-m" }, h("span", { className: "chx-ai-meta" }, catL, " \xB7 ", a.inst === "group" ? "Group" : INSTM[a.inst].short, " \xB7 ", a.urgencyLabel), h("b", null, a.title), !open && h("span", { className: "chx-ai-imp" }, a.impact)),
      h(Icon, { name: open ? "chevron-up" : "chevron-down", size: 16 })
    ),
    open && h(
      "div",
      { className: "chx-ai-b" },
      h("div", { className: "chx-ai-g" }, h("div", null, h("span", null, "What happened"), h("p", null, a.happened)), h("div", null, h("span", null, "Why it matters"), h("p", null, a.why)), h("div", null, h("span", null, "Material impact"), h("p", null, a.impact)), h("div", null, h("span", null, "Recommended action"), h("p", null, a.recommend))),
      h("div", { className: "chx-ev" }, a.evidence.map(([l, v], i) => h("div", { key: i }, h("span", null, l), h("b", null, v)))),
      h("p", { className: "chx-xs chx-muted" }, "Suggested owner: ", h("b", null, a.owner), " \xB7 Urgency: ", a.urgencyLabel),
      h(
        "div",
        { className: "chx-row wrap" },
        h(Btn, { size: "sm", variant: "ai", onClick: () => openAsk(a.inst === "onl" ? "Why are collections below target at Ken42 Online?" : a.id === "a-nirf" ? "What is preventing us from improving our rankings?" : a.id === "a-placement" ? "How do placement outcomes compare across institutions?" : a.id === "a-adm" || a.id === "a-cs-demand" ? "Which programmes have declining demand?" : a.id === "a-capex" ? "What is our projected financial position at the end of the year?" : "Which institution requires the most leadership attention today?") }, "Investigate with KAI"),
        h(Btn, { size: "sm", variant: "secondary", icon: "task", onClick: () => createTask(`Prepare an action plan: ${a.title}`, go, { kind: "analysis" }) }, "Request an action plan"),
        h(Btn, { size: "sm", variant: "secondary", icon: "user", onClick: () => {
          setST((s) => ({ initiatives: [{ id: "in-" + a.id, title: a.title, owner: "Prof. Anil Deshpande, Vice-Chancellor", from: "Assigned today", due: "Response in 5 working days", progress: 0, status: "Assigned", tone: "info", metric: a.impact, sub: [] }, ...s.initiatives.filter((x) => x.id !== "in-" + a.id)] }));
          logAct(`Assigned to the Vice-Chancellor: ${a.title}`);
          toast("Assigned to the Vice-Chancellor (local prototype action \u2014 not sent).");
        } }, "Assign to Vice-Chancellor"),
        dec && dec.status === "pending" && h(Btn, { size: "sm", variant: "primary", onClick: () => go(`/admin/chair/decisions/${dec.id}`) }, "Review proposal"),
        a.id === "a-cs-demand" && h(Btn, { size: "sm", variant: "secondary", onClick: () => createTask("Evaluate whether we should launch an MSc in Artificial Intelligence, an MBA in Business Analytics and a new undergraduate engineering programme next year.", go) }, "Compare alternatives"),
        h(Btn, { size: "sm", variant: "ghost", icon: tracked ? "bookmark-check" : "bookmark", onClick: () => {
          if (!tracked) {
            logAct(`Tracking: ${a.title}`);
            toast("Added to your tracked issues.");
          }
        } }, tracked ? "Tracking" : "Track this issue"),
        h(Btn, { size: "sm", variant: "ghost", icon: "arrow-right", onClick: () => go(a.link) }, "Evidence")
      )
    )
  );
}
function Scorecard({ level = "inst", compact, year = "now" }) {
  const go = useGo();
  const rows = scoreRows(level);
  const ms = SC_METRICS.filter((m) => !(compact && ["students", "research"].includes(m.id)));
  const toneOf = (m, c) => {
    if (c.v == null) return "";
    if (m.target == null) return "";
    if (m.id === "surplus") return c.v >= 0 ? "good" : "bad";
    return c.v >= m.target ? "good" : c.v >= m.target * 0.95 ? "mid" : "bad";
  };
  const g = agg("group");
  return h("div", { className: "chx-tw" }, h(
    "table",
    { className: "chx-table chx-sc" },
    h("thead", null, h("tr", null, h("th", null, level === "campus" ? "Campus" : "Institution"), ms.map((m) => h("th", { key: m.id, className: "n" }, m.label, m.target != null && h("span", { className: "chx-th-t" }, m.id === "surplus" ? "\u2265 0" : `target ${m.id === "intake" ? "100%" : m.target + (["coll", "retention", "pass", "placement", "seat"].includes(m.id) ? "%" : "")}`))), h("th", { className: "n" }, "Targets met"))),
    h(
      "tbody",
      null,
      rows.map((r) => {
        const gp = goalProgress(r.cells);
        return h(
          "tr",
          { key: r.id, className: "clk", onClick: () => go(r.inst === "onl" ? "/admin/intel/fees" : "/admin/intel/academic") },
          h("td", null, h("b", null, r.name)),
          ms.map((m) => {
            const c = r.cells[m.id];
            const v = year === "prev" ? c.p : c.v;
            return h("td", { key: m.id, className: cx("n", toneOf(m, { v })) }, v == null ? "\u2014" : m.f(v), year === "now" && c.d != null && Math.abs(c.d) > 0.05 && h("span", { className: cx("chx-arr", c.d >= 0 ? "up" : "dn") }, c.d >= 0 ? "\u25B2" : "\u25BC"));
          }),
          h("td", { className: "n" }, `${gp.met} of ${gp.of}`)
        );
      }),
      !compact && h("tr", { className: "chx-total" }, h("td", null, h("b", null, "Group (3 institutions)")), ms.map((m) => {
        const v = m.instOnly ? m.id === "surplus" ? finance("group").surplusVar : m.id === "research" ? research("group").pubs : null : year === "prev" ? m.prev(g, "group") : m.get(g, "group");
        return h("td", { key: m.id, className: "n" }, v == null ? "\u2014" : m.f(v));
      }), h("td", null))
    )
  ));
}
function Performance() {
  const go = useGo(), [tab, setTab] = useState("scorecard"), [level, setLevel] = useState("inst"), [year, setYear] = useState("now"), [metric, setMetric] = useState("coll"), [cap, setCap] = useState({ growth: 20, extraHours: 0 });
  const m = SC_METRICS.find((x) => x.id === metric);
  const rows = scoreRows(m.instOnly ? "inst" : "campus");
  const cp = capacityPlan(cap);
  return h(
    Frame,
    null,
    h(PageHead, { over: "Chairman \xB7 Ken42 Group", title: "Institutional Performance", sub: "Each institution and campus against its targets.", actions: h(Btn, { variant: "ai", onClick: () => openAsk("Which institution requires the most leadership attention today?") }, "Ask KAI") }),
    h(ScopeLine),
    h(D.Tabs, { items: [{ id: "scorecard", label: "Scorecard" }, { id: "compare", label: "Compare" }, { id: "capacity", label: "Capacity and resources" }, { id: "drill", label: "Detailed intelligence" }], value: tab, onChange: setTab, label: "Performance sections" }),
    tab === "scorecard" && h(
      Frag,
      null,
      h(
        "div",
        { className: "chx-row chx-mt16" },
        h("div", { className: "chx-seg sm" }, h("button", { className: level === "inst" ? "on" : "", onClick: () => setLevel("inst") }, "Institutions"), h("button", { className: level === "campus" ? "on" : "", onClick: () => setLevel("campus") }, "Campuses")),
        h("div", { className: "chx-seg sm" }, h("button", { className: year === "now" ? "on" : "", onClick: () => setYear("now") }, "AY 2026-27 to date"), h("button", { className: year === "prev" ? "on" : "", onClick: () => setYear("prev") }, "AY 2025-26 same point"))
      ),
      h(Card, { title: level === "campus" ? "Campus scorecard" : "Institution scorecard", sub: "Green at or above target \xB7 amber within 5% \xB7 red further behind", className: "chx-mt16", pad: false }, h(Scorecard, { level, year })),
      // KAI's reading of the scorecard: one compact table, one action per row (was five cards with coloured top borders)
      h(Card, { title: "What KAI sees", sub: `${scoreInsights().length} findings`, className: "chx-mt16", pad: false }, h("table", { className: "chx-table chx-instab" }, h("tbody", null, scoreInsights().map((x, i) => h("tr", { key: i }, h("td", { className: "chx-ins-kc" }, h(Pill, { tone: { best: "success", deteriorating: "danger", behind: "warning", replicate: "info", support: "danger" }[x.kind] }, { best: "Best performing", deteriorating: "Deteriorating", behind: "Falling behind", replicate: "Replicate", support: "Needs support" }[x.kind])), h("td", { className: "chx-sm" }, x.text), h("td", { className: "chx-ins-ac" }, h(Btn, { size: "sm", variant: "secondary", onClick: () => createTask(`Prepare an action plan: ${x.text}`, go, { kind: "analysis" }) }, "Request a plan")))))))
    ),
    tab === "compare" && h(
      Frag,
      null,
      h("div", { className: "chx-row chx-mt16 wrap" }, SC_METRICS.map((x) => h("button", { key: x.id, className: cx("chx-chip", metric === x.id && "on"), onClick: () => setMetric(x.id) }, x.label))),
      h(
        "div",
        { className: "chx-grid2 eq chx-mt16" },
        h(Card, { title: `${m.label} \u2014 this year`, sub: m.instOnly ? "By institution" : "By campus" }, h(Bars, { data: rows.map((r) => ({ label: r.name.replace("Ken42 University \xB7 ", "KU ").replace("Ken42 ", ""), v: r.cells[metric].v ?? 0, tone: m.target != null ? r.cells[metric].v >= m.target ? "success" : "warning" : "brand" })), refLine: m.target, signed: metric === "surplus", dec: ["students", "research"].includes(metric) ? 0 : 1, unit: ["coll", "retention", "pass", "placement", "seat", "intake"].includes(metric) ? "%" : "" })),
        h(Card, { title: `${m.label} \u2014 change on last year`, sub: "Same point of AY 2025-26" }, rows.some((r) => r.cells[metric].d != null) ? h(Bars, { data: rows.filter((r) => r.cells[metric].d != null).map((r) => ({ label: r.name.replace("Ken42 University \xB7 ", "KU ").replace("Ken42 ", ""), v: r.cells[metric].d, tone: r.cells[metric].d >= 0 ? "success" : "danger" })), signed: true, dec: 1 }) : h("p", { className: "chx-muted chx-sm" }, "No comparable prior-year figure for this measure."))
      ),
      h(Card, { title: "Group trend", sub: "Quarterly \xB7 actuals", className: "chx-mt16" }, h(
        "div",
        { className: "chx-trends" },
        [["Collections vs due (group)", HISTORY.collectionRate, "%", 95], ["Collections vs due (Ken42 Online)", HISTORY.onlineCollectionRate, "%", 95], ["Active students", HISTORY.students, "", null], ["NIRF score estimate (KU)", HISTORY.nirfKU, "", INSTX.ku.nirf.goal]].map(([l, d, u, t], i) => h("div", { key: i, className: "chx-trend" }, h("span", { className: "chx-xs chx-muted" }, l), h("b", null, `${d[d.length - 1]}${u}`), h(Spark, { data: d, w: 200, h: 44, target: t }), h("div", { className: "chx-xs chx-muted chx-qs" }, HISTORY.quarters.map((q, j) => h("span", { key: j }, q)))))
      ))
    ),
    tab === "capacity" && h(
      Frag,
      null,
      // Connected analysis (R-4.6 / R-4.7): verified faculty capacity per school and saved scenarios, same arithmetic
      h("div", { className: "chx-row chx-mt16 wrap" }, h(Btn, { variant: "secondary", icon: "arrow-right", onClick: () => go("/admin/rankings/capacity") }, "Connected analysis \u00B7 faculty capacity"), h(Btn, { variant: "secondary", icon: "arrow-right", onClick: () => go("/admin/rankings/scenarios") }, "Scenario analysis")),
      h(
        Card,
        { title: "Can our campuses support more students?", sub: "From room, lab and faculty-load records", className: "chx-mt16" },
        h("div", { className: "chx-ctrls" }, h(Slider, { label: "Intake increase", unit: "%", min: 0, max: 40, step: 5, value: cap.growth, onChange: (v) => setCap({ ...cap, growth: v }) }), h(Slider, { label: "Extra teaching hours a week", unit: " h", min: 0, max: 12, step: 2, value: cap.extraHours, onChange: (v) => setCap({ ...cap, extraHours: v }) })),
        h("p", { className: "chx-verdict" }, h(Icon, { name: cp.campuses.every((c) => c.ok) ? "check" : "alert", size: 16 }), " ", cp.verdict, `. ${cp.facultyNeed} additional faculty needed (\u2248 ${fmt.cr(cp.facultyCost)} a year).`),
        h(
          "div",
          { className: "chx-grid2 eq" },
          h("div", null, h("p", { className: "label-md chx-mb8" }, "Room and lab use (90% is the planning ceiling)"), h(DataTable, { cols: ["Campus", "Rooms now", "After", "Labs now", "After"], rows: cp.campuses.map((c) => [c.name, `${c.util}%`, h("span", { className: c.newUtil > 90 ? "chx-bad" : "" }, `${c.newUtil.toFixed(0)}%`), `${c.labUtil}%`, h("span", { className: c.newLab > 92 ? "chx-bad" : "" }, `${c.newLab.toFixed(0)}%`)]), num: [1, 2, 3, 4], compact: true })),
          h("div", null, h("p", { className: "label-md chx-mb8" }, "Faculty capacity by school (1:20 norm)"), h(DataTable, { cols: ["School", "Faculty", "Ratio after", "Load now", "Need"], rows: cp.schools.map((s) => [s.name, s.faculty, `1:${s.ratio.toFixed(1)}`, `${s.loadPct}%`, s.need ? h("b", { className: "chx-bad" }, `+${s.need}`) : "\u2014"]), num: [1, 2, 3, 4], compact: true }))
        ),
        h("div", { className: "chx-row chx-mt16" }, h(Btn, { variant: "primary", icon: "user", onClick: () => {
          const t = createTask(`Prepare a detailed resource plan for a ${cap.growth}% intake increase${cap.extraHours ? ` with ${cap.extraHours} extra teaching hours a week` : ""}.`, null, { kind: "capacity", params: cap });
          setST((s) => ({ initiatives: [{ id: "in-cap-" + t.id, title: `Resource plan for +${cap.growth}% intake`, owner: "Prof. Lakshmi Rao, Dean of Academics, with the Registrar", from: "Delegated today", due: "15 Jan 2027", progress: 0, status: "Delegated", tone: "info", metric: cp.verdict, sub: [] }, ...s.initiatives] }));
          toast("Delegated to the Dean and Registrar (local prototype action).");
          go(`/admin/chair/tasks/${t.id}`);
        } }, "Delegate the detailed plan to the Dean and Registrar"), h("button", { className: "chx-link", onClick: () => go("/admin/academics/timetable") }, "Open the timetable workspace \u2192"))
      )
    ),
    tab === "drill" && h("div", { className: "chx-drills chx-mt16" }, [["Admissions", "/admin/intel/admissions", "student", `${ADM_FUNNEL.accepted} of ${ADM_FUNNEL.seats} seats filled for 2027`], ["Academic", "/admin/intel/academic", "book", `Retention ${fmt.pct(agg("group").retention)} \xB7 attendance ${fmt.pct(agg("group").attendance)}`], ["Examination", "/admin/intel/exams", "exam", `Pass rate ${fmt.pct(agg("group").pass)}`], ["Fees and Collections", "/admin/intel/fees", "wallet", `${fmt.pct(agg("group").collRate)} of amounts due`], ["Budget", "/admin/budget", "chart", `${fmt.cr(agg("group").forecast)} forecast of ${fmt.cr(agg("group").budget)}`], ["Ranking and Accreditation", "/admin/rankings", "trophy", `KU NIRF ${INSTX.ku.nirf.today} (estimate)`]].map(([l, to, ic, s]) => h("button", { key: to, className: "chx-drill", onClick: () => go(to) }, h(Icon, { name: ic, size: 20 }), h("b", null, l), h("span", null, s), h("em", null, "Open \u2192"))))
  );
}
function Slider({ label, unit = "", min, max, step = 1, value, onChange, fmtv }) {
  return h("label", { className: "chx-slider" }, h("span", { className: "chx-slider-l" }, label, h("b", null, fmtv ? fmtv(value) : `${value}${unit}`)), h("input", { type: "range", min, max, step, value, onChange: (e) => onChange(+e.target.value), "aria-label": label }));
}
/** Goals whose current value follows a live source (publication output, as the Dean of Research records it) */
function liveGoal(g) { return g.id === "g-pubs" ? { ...g, current: research("ku").pubs } : g; }
function Goals() {
  const st0 = useST(), st = { ...st0, goals: st0.goals.map(liveGoal) }, go = useGo(), [sel, setSel] = useState(null), [text, setText] = useState(""), [prop, setProp] = useState(null);
  const goal = st.goals.find((g) => g.id === sel);
  const summary = st.goals.filter((g) => g.status !== "proposed").map(goalStatus).reduce((a, s) => (a[s.label] = (a[s.label] || 0) + 1, a), {});
  return h(
    Frame,
    null,
    h(PageHead, { over: "Chairman \xB7 Ken42 Group", title: "Strategic Goals", sub: "The objectives you have set for the group, their trajectory and who is accountable.", actions: h(Btn, { variant: "ai", onClick: () => document.getElementById("chx-newgoal").focus() }, "New objective with KAI") }),
    h(ScopeLine),
    h("div", { className: "chx-gsum" }, ["On track", "At risk", "Off track", "Achieved"].map((l) => h("div", { key: l, className: cx("chx-gsum-c", l.replace(" ", "").toLowerCase()) }, h("b", null, summary[l] || 0), h("span", null, l)))),
    h(
      Card,
      { title: "Set a new strategic objective", sub: "Describe it in your words. KAI prepares the objective, milestones, accountable stakeholders and measures for your approval.", className: "chx-mt16" },
      h("form", { className: "chx-askbar flat", onSubmit: (e) => {
        e.preventDefault();
        if (text.trim()) setProp({ text, p: proposeObjective(text) });
      } }, h(Icon, { name: "target", size: 16 }), h("input", { id: "chx-newgoal", value: text, onChange: (e) => setText(e.target.value), placeholder: "e.g. Make improving our NIRF ranking from 18 to 10 a strategic institutional objective." }), h(Btn, { variant: "ai", size: "sm", type: "submit" }, "Prepare with KAI")),
      h("div", { className: "chx-chips chx-mt8" }, ["Make improving our NIRF ranking from 18 to 10 a strategic institutional objective.", "Collect 97% of fees due every year.", `Place ${PLACE_GOAL}% of graduating students.`].map((x) => h("button", { key: x, className: "chx-chip", onClick: () => {
        setText(x);
        setProp({ text: x, p: proposeObjective(x) });
      } }, x))),
      prop && h(ObjectiveProposal, { prop, onApprove: () => {
        const p = prop.p;
        const ng = { id: "g-" + Date.now(), status: "active", ...p, history: [p.baseline, p.current], elapsed: 0.02, initiatives: ["Plan prepared by KAI"], risks: p.note ? [p.note] : [] };
        setST((s) => ({ goals: [...s.goals, ng] }));
        logAct(`Approved strategic objective: ${p.title}`, "/admin/chair/goals");
        setST((s) => ({ initiatives: [{ id: "in-" + ng.id, title: p.title, owner: p.owner, from: "Approved today", due: p.deadline, progress: 0, status: "Assigned", tone: "info", metric: `Baseline ${p.baseline} \u2192 target ${p.target} ${p.unit}`, sub: p.stakeholders.map(([w, x]) => [w, x, "Assigned"]) }, ...s.initiatives] }));
        setProp(null);
        setText("");
        const sent = sendOut(`obj-${ng.id}`, p.title, "Strategic objective", "/admin/assigned", [[p.owner, `Accountable: ${p.title}`], ...p.stakeholders]);
        toast(sent.length ? `Objective approved and sent to ${sent.join(", ")}.` : "Objective approved.");
      }, onDelegate: () => {
        createTask(`Prepare a measurable improvement plan: ${prop.p.title}`, go, prop.p.pillar === "research" ? { kind: "ranking", params: { targetRank: +(prop.text.match(/top\s*(\d+)/i) || [0, 100])[1] } } : { kind: "analysis" });
      }, onClose: () => setProp(null) })
    ),
    PILLARS.map(([pid, pl]) => {
      const gs = st.goals.filter((g) => g.pillar === pid);
      if (!gs.length) return null;
      return h("section", { key: pid, className: "chx-sec" }, h("h2", { className: "heading-md chx-mb8" }, pl), h("div", { className: "chx-goals" }, gs.map((g) => {
        const s = goalStatus(g);
        return h(
          "button",
          { key: g.id, className: "chx-goal", onClick: () => setSel(g.id) },
          h("div", { className: "chx-goal-h" }, h("b", null, g.title), h(Pill, { tone: s.tone }, s.label)),
          h("div", { className: "chx-goal-v" }, h("span", { className: "chx-num" }, fmtGoal(g, g.current)), h("span", { className: "chx-muted chx-sm" }, ` of ${fmtGoal(g, g.target)}${g.estimate ? " \xB7 estimate" : ""}`)),
          h(Meter, { pct: g.dir === "down" ? g.current <= g.target ? 100 : Math.max(0, 100 - (g.current - g.target) * 20) : s.pct, tone: s.tone === "danger" ? "danger" : s.tone === "warning" ? "warning" : "success", marker: g.dir === "down" || g.seasonal ? null : s.expected }),
          h("div", { className: "chx-goal-f" }, h(Spark, { data: g.history, proj: s.proj, target: g.target, w: 110, h: 30, tone: s.tone }), h("span", { className: "chx-xs chx-muted" }, g.owner.split(",")[0], h("br"), `Review ${g.review}`))
        );
      })));
    }),
    h(Drawer, { open: !!goal, onClose: () => setSel(null), title: goal ? goal.title : "", sub: goal ? `${Object.fromEntries(PILLARS)[goal.pillar]} \xB7 accountable: ${goal.owner}` : "" }, goal && h(GoalDetail, { g: goal, go }))
  );
}
function GoalDetail({ g, go }) {
  const s = goalStatus(g);
  return h(
    Frag,
    null,
    h("div", { className: "chx-ev four" }, [["Baseline", fmtGoal(g, g.baseline)], ["Target", fmtGoal(g, g.target)], ["Current", fmtGoal(g, g.current)], ["Expected trajectory", s.proj == null ? g.seasonal ? "Seasonal \u2014 compared with last year" : "\u2014" : `${fmtGoal(g, s.proj)} by ${g.deadline}`]].map(([l, v], i) => h("div", { key: i }, h("span", null, l), h("b", null, v)))),
    h("div", { className: "chx-mt16" }, h("p", { className: "label-md" }, "Progress over time"), h(Spark, { data: g.history, proj: s.proj, target: g.target, w: 520, h: 120, tone: s.tone }), h("div", { className: "chx-xs chx-muted chx-qs" }, HISTORY.quarters.slice(-g.history.length).map((q, i) => h("span", { key: i }, q)), s.proj != null && h("span", null, g.deadline))),
    h("p", { className: "chx-xs chx-muted" }, `Status rule: progress since baseline (${s.pct.toFixed(0)}%) compared with time elapsed (${(s.expected || 0).toFixed(0)}%). Dashed line: straight-line projection \u2014 a forecast, not an observation.${g.estimate ? " Values are KAI estimates." : ""}`),
    h("div", { className: "chx-kv chx-mt16" }, [["Accountable executive", g.owner], ["Deadline", g.deadline], ["Review date", g.review], ["Linked initiatives", g.initiatives.length ? g.initiatives.join(" \xB7 ") : "None yet"], ["Risks", g.risks.length ? g.risks.join(" \xB7 ") : "None recorded"]].map(([l, v], i) => h("div", { key: i }, h("span", null, l), h("b", null, v)))),
    h("div", { className: "chx-row chx-mt16 wrap" }, h(Btn, { variant: "ai", onClick: () => openAsk(`How are we performing on ${g.title.toLowerCase()}?`) }, "Ask KAI"), h(Btn, { variant: "secondary", icon: "task", onClick: () => createTask(`Prepare a plan to get back on track: ${g.title}`, go, g.id === "g-nirf" ? { kind: "ranking" } : { kind: "analysis" }) }, "Delegate an improvement plan"), h(Btn, { variant: "ghost", onClick: () => {
      setST((s2) => ({ goals: s2.goals.map((x) => x.id === g.id ? { ...x, review: "Next board meeting" } : x) }));
      toast("Review moved to the next board meeting.");
    } }, "Review at next board meeting"))
  );
}
function ObjectiveProposal({ prop, onApprove, onDelegate, onClose }) {
  const p = prop.p;
  return h(
    "div",
    { className: "chx-prop" },
    h("div", { className: "chx-prop-h" }, h(Pill, { tone: "ai" }, "Proposed by KAI \xB7 awaiting your approval"), h("button", { className: "chx-link", onClick: onClose }, "Discard")),
    h("h3", { className: "heading-md" }, p.title),
    p.note && h("p", { className: "chx-note" }, h(Icon, { name: "info", size: 14 }), " ", p.note),
    h("div", { className: "chx-ev four" }, [["Baseline", p.baseline], ["Target", `${p.target}${p.unit === "%" ? "%" : ""}`], ["Measure", p.unit], ["Deadline", p.deadline]].map(([l, v], i) => h("div", { key: i }, h("span", null, l), h("b", null, `${v}`)))),
    h(
      "div",
      { className: "chx-grid3 chx-mt16" },
      h("div", null, h("p", { className: "label-md" }, "Milestones"), h("ol", { className: "chx-ol" }, p.milestones.map(([d, x], i) => h("li", { key: i }, h("b", null, d), " ", x)))),
      h("div", null, h("p", { className: "label-md" }, "Accountable stakeholders"), p.stakeholders.map(([w, x], i) => h(Stakeholder, { key: i, who: w, what: x }))),
      h("div", null, h("p", { className: "label-md" }, "Measures"), h("ul", { className: "chx-ul" }, p.measures.map((x, i) => h("li", { key: i }, x))), p.estimate && h("p", { className: "chx-xs chx-muted" }, "Score targets are estimates; a score is not a guaranteed rank."))
    ),
    h("div", { className: "chx-row chx-mt16" }, h(Btn, { variant: "primary", icon: "check", onClick: onApprove }, "Approve objective"), h(Btn, { variant: "secondary", icon: "task", onClick: onDelegate }, "Ask KAI for a full improvement plan"))
  );
}
function Finance() {
  const go = useGo(), f = finance("group"), g = agg("group"), [tab, setTab] = useState("income");
  const caps = BUDGET_HEADS.filter((x) => x.kind === "Capital");
  const months = ["Dec", "Jan", "Feb", "Mar"];
  const proj = [11.2, 13.1, 9.3, 6.3];
  let cash = 38.6;
  const cf = months.map((m, i) => {
    const out = (f.opexForecast + f.shared + f.finance) / 12 + (f.capexForecast - 13.9) / 4;
    cash += proj[i] - out;
    return { m, inn: proj[i], out, cash };
  });
  return h(
    Frame,
    null,
    h(PageHead, { over: "Chairman \xB7 Ken42 Group", title: "Financial Intelligence", sub: "Group finances against budget, by institution.", actions: h(Frag, null, h(Btn, { variant: "ai", onClick: () => createTask("Create the FY 2027\u201328 institutional budget. Assume a 15% increase in student intake, a 7% faculty salary increment, two new programmes and no reduction in research investment.", go) }, "Create FY 2027\u201328 budget with KAI"), h(Btn, { variant: "secondary", onClick: () => go("/admin/budget") }, "Budget 2026-27 workspace")) }),
    h("p", { className: "chx-scope" }, h(Icon, { name: "bank", size: 14 }), " Finance ledger: Tally (illustrative) \xB7 forecast as of 16 Dec", h("span", { className: "chx-dot" }), "Student fees: Ken42 fee module", h("span", { className: "chx-dot" }), h(Pill, null, "Forecasts are not actuals")),
    h(Kpis, { label: "Group finances", items: [["Revenue (forecast)", "wallet", fmt.cr(f.revForecast), `budget ${fmt.cr(f.revBudget)}`, f.revForecast - f.revBudget], ["Operating cost (forecast)", "chart", fmt.cr(f.opexForecast), `budget ${fmt.cr(f.opexBudget)}`, f.opexBudget - f.opexForecast], ["Operating surplus (forecast)", "bank", fmt.cr(f.surplusForecast), `budget ${fmt.cr(f.surplusBudget)} \xB7 ${fmt.pct(f.marginForecast)} margin`, f.surplusVar], ["Capital spending (forecast)", "building", fmt.cr(f.capexForecast), `budget ${fmt.cr(f.capexBudget)}`, f.capexBudget - f.capexForecast]].map(([l, ic, v, s, d]) => ({ label: l, icon: ic, value: v, meta: `${fmt.crs(d)} vs ${s}`, metaTone: d >= 0 ? "success" : "danger" })) }),
    h(D.Tabs, { items: [{ id: "income", label: "Income statement" }, { id: "inst", label: "By institution" }, { id: "cash", label: "Cash and budget heads" }, { id: "fees", label: "Student fees" }, ...D.FinanceExtra && (!D.hasFy28 || D.hasFy28()) ? [{ id: "fy28", label: "FY 2027-28 budget" }] : []], value: tab, onChange: setTab, label: "Finance sections" }),
    tab === "income" && h(
      "div",
      { className: "chx-grid2 chx-stretch" },
      h(Card, { title: "Income statement \xB7 FY 2026-27", sub: "Group \xB7 budget against forecast \xB7 \u20B9 Cr" }, h(DataTable, { compact: true, cols: ["", "Budget", "Forecast", "Variance"], num: [1, 2, 3], rows: [["Revenue", f.revBudget.toFixed(2), f.revForecast.toFixed(2), fmt.sgn(f.revForecast - f.revBudget, 2)], ["Operating cost (budget heads, excl. capital)", f.opexBudget.toFixed(2), f.opexForecast.toFixed(2), fmt.sgn(f.opexBudget - f.opexForecast, 2)], ["Shared services and group levy", f.shared.toFixed(2), f.shared.toFixed(2), "0.00"], ["Depreciation", f.depreciation.toFixed(2), f.depreciation.toFixed(2), "0.00"], ["Finance cost", f.finance.toFixed(2), f.finance.toFixed(2), "0.00"], [h("b", null, "Operating surplus"), h("b", null, f.surplusBudget.toFixed(2)), h("b", null, f.surplusForecast.toFixed(2)), h("b", null, fmt.sgn(f.surplusVar, 2))]] })),
      h(Card, { title: "Surplus against budget by institution", sub: "Forecast variance \xB7 \u20B9 Cr" }, h(Bars, { data: INST.map((i) => ({ label: i.short, v: finance(i.id).surplusVar, tone: finance(i.id).surplusVar >= 0 ? "success" : "danger" })), signed: true, dec: 2, unit: " Cr" }), h("p", { className: "chx-note chx-mt16" }, h(Icon, { name: "info", size: 14 }), ` Ken42 Online revenue is ${fmt.cr(INSTX.onl.fin.revBudget - INSTX.onl.fin.revForecast)} below budget: intake ${agg("onl").intake} of ${agg("onl").intakeTarget}, collections ${fmt.pct(agg("onl").collRate)} of amounts due.`))
    ),
    tab === "inst" && h(Card, { title: "Institution P&L", sub: "Forecast FY 2026-27 \xB7 \u20B9 Cr", pad: false }, h(DataTable, { cols: ["Institution", "Revenue", "vs budget", "Operating cost", "Below-the-line", "Surplus", "Margin", "Capital"], num: [1, 2, 3, 4, 5, 6, 7], rows: [...INST.map((i) => {
      const x = finance(i.id);
      return [i.name, x.revForecast.toFixed(2), fmt.sgn(x.revForecast - x.revBudget, 2), x.opexForecast.toFixed(2), x.below.toFixed(2), x.surplusForecast.toFixed(2), fmt.pct(x.marginForecast), x.capexForecast.toFixed(2)];
    }), [h("b", null, "Ken42 Group"), f.revForecast.toFixed(2), fmt.sgn(f.revForecast - f.revBudget, 2), f.opexForecast.toFixed(2), f.below.toFixed(2), f.surplusForecast.toFixed(2), fmt.pct(f.marginForecast), f.capexForecast.toFixed(2)]] })),
    tab === "cash" && h(
      "div",
      { className: "chx-grid2 eq chx-stretch" },
      h(Card, { title: "Cash outlook to 31 March", sub: "Fee collections from the fee module \xB7 outflows at ledger run-rate" }, h(Bars, { data: cf.map((x) => ({ label: `${x.m} closing`, v: x.cash, tone: "brand" })), dec: 1, unit: " Cr" }), h("p", { className: "chx-xs chx-muted chx-mt8" }, `Opening \u20B938.60 Cr (illustrative) \xB7 collections to 31 Mar \u20B939.94 Cr`)),
      h(Card, { title: "Budget heads \xB7 2026-27", sub: "Forecast against budget", actions: h(Btn, { size: "sm", variant: "secondary", onClick: () => go("/admin/budget") }, "Open") }, h(Bars, { data: BUDGET_HEADS.map((x) => ({ label: x.head, v: x.forecast / x.budget * 100, tone: x.forecast > x.budget ? "danger" : "success" })), max: 125, refLine: 100, unit: "%", dec: 1 }), h("p", { className: "chx-xs chx-muted chx-mt8" }, `Capital heads at ${fmt.pct(sum(caps, "forecast") / sum(caps, "budget") * 100, 0)} of budget \xB7 \u20B92.40 Cr reallocation awaits your decision`))
    ),
    tab === "fees" && h(Card, { title: "Student-fee collections", sub: "Ken42 fee module \xB7 billing and collection, not accounting revenue", actions: h(Btn, { size: "sm", variant: "secondary", onClick: () => go("/admin/intel/fees") }, "Fee intelligence") }, h(DataTable, { cols: ["Institution", "Net collectible", "Collected", "Overdue", "Not yet due", "Collected / due"], num: [1, 2, 3, 4, 5], rows: [...INST.map((i) => {
      const a = agg(i.id);
      return [i.name, fmt.cr(a.net), fmt.cr(a.collected), fmt.cr(a.overdue), fmt.cr(a.notDue), fmt.pct(a.collRate)];
    }), [h("b", null, "Ken42 Group"), fmt.cr(g.net), fmt.cr(g.collected), fmt.cr(g.overdue), fmt.cr(g.notDue), fmt.pct(g.collRate)]] })),
    tab === "fy28" && D.FinanceExtra && h(D.FinanceExtra, null)
  );
}
function Decisions({ id }) {
  const st = useST(), go = useGo(), [f, setF] = useState("pending");
  if (D.useWork) D.useWork();
  if (id) {
    const d = st.decisions.find((x) => x.id === id);
    if (d) return h(Frame, null, h(DecisionDetail, { d, go }));
  }
  // Decisions made elsewhere that reach the Chairman (the consolidated FY 2027-28 budget from the Finance Head)
  const all = [...st.decisions, ...(D.extraDecisions ? D.extraDecisions() : [])];
  const list = all.filter((d) => f === "all" || (f === "pending" ? d.status === "pending" : d.status !== "pending"));
  return h(
    Frame,
    null,
    h(PageHead, { over: "Chairman \xB7 Ken42 Group", title: "Decisions & Approvals", sub: "Executive decisions that need you \u2014 with evidence, alternatives and KAI's recommendation. Operational approvals stay with the Vice-Chancellor and Finance Head." }),
    h(ScopeLine),
    h("div", { className: "chx-seg chx-mt16" }, [["pending", "Awaiting you"], ["done", "Decided"], ["all", "All"]].map(([k, l]) => h("button", { key: k, className: f === k ? "on" : "", onClick: () => setF(k) }, l, " ", h("span", null, all.filter((d) => k === "all" || (k === "pending" ? d.status === "pending" : d.status !== "pending")).length)))),
    h("div", { className: "chx-dcards" }, list.sort((a, b) => a.urgency - b.urgency).map((d) => h(
      "button",
      { key: d.id, className: "chx-dcard", onClick: () => go(d.to || `/admin/chair/decisions/${d.id}`) },
      h("div", { className: "chx-dcard-h" }, h("span", { className: "chx-over" }, d.kind), d.status === "pending" ? h(Pill, { tone: d.urgency <= 1 ? "danger" : d.urgency <= 2 ? "warning" : "neutral" }, `Due ${d.deadline}`) : h(Pill, { tone: d.status === "approved" ? "success" : d.status === "rejected" ? "danger" : "info" }, d.statusLabel || d.status)),
      h("b", { className: "heading-sm" }, d.title),
      h("p", { className: "chx-sm chx-muted" }, d.summary.split(". ")[0] + "."),
      h("div", { className: "chx-dcard-f" }, h("span", null, fmt.cr(d.amount)), h("span", null, d.inst === "group" ? "Group" : INSTM[d.inst].short), h("span", null, `From ${d.from.split(",")[0]}`), h("em", null, "KAI: ", d.kai.split(",")[0].split(";")[0]))
    ))),
    h(Card, { title: "Decision log", sub: "Decisions approved since August and what they delivered", className: "chx-mt24", pad: false }, h(DataTable, { cols: ["Decision", "Approved", "Expected", "Observed", "Status"], rows: PAST_DECISIONS.map((d) => [d.title, d.approved, d.expected, d.outcome, h(Pill, { tone: d.tone }, d.status)]) }))
  );
}
function cascadeFor(d) {
  const C = {
    "d-research": [["Prof. Anil Deshpande, Vice-Chancellor", "Accountable for the NIRF top-10 target (score \u2265 68 est.)"], ["Prof. Lakshmi Rao, Dean of Academics", "Hire 18 PhD faculty; close teacher-qualification gap (NAAC 2.4.2)"], ["Prof. Farhan Qureshi, Dean of Research", "Publication target 300 a year; grants \u20B96.0 Cr; research incentive scheme live by Apr"], ["Ms. Priya Nair, Finance Head", "\u20B91.85 Cr allocation across FY 2026-27 and FY 2027-28 budgets"]],
    "d-onl": [["Mr. Karthik Rao, Chief Executive, Ken42 Online", "Recovery programme; collections \u2265 86% by 31 Mar; 30-day checkpoint"], ["Ms. Priya Nair, Finance Head", "\u20B90.90 Cr budget and instalment plan rules"], ["Prof. Nandita Sharma, Director, SoD", "Brief the Online team on the mentor follow-up practice"]],
    "d-realloc": [["Ms. Priya Nair, Finance Head", "Move \u20B92.40 Cr between heads; hold uncommitted lab orders above \u20B925 lakh"], ["Prof. Anil Deshpande, Vice-Chancellor", "Inform deans of the lab order hold"]],
    "d-intake": [["Prof. Lakshmi Rao, Dean of Academics", "Faculty plan: 4 hires by May; Pune timetable for an extra CS section"], ["Dr. Kavitha Iyer, Registrar", "AICTE intake revision application"], ["Ms. Priya Nair, Finance Head", "\u20B90.95 Cr lab upgrade in FY 2027-28 budget"], ["Mr. Ravi Kumar, Head of Admissions", "60 additional B.Tech CS seats in the 2027 cycle"]],
    "d-overdue": [["Dr. Kavitha Iyer, Registrar", "Named owners for students beyond 90 days; instalment offer"], ["Ms. Priya Nair, Finance Head", "Pause reminders for unreconciled payments first"]],
    "d-centre": [["Prof. Farhan Qureshi, Dean of Research", "Centre for Applied AI; release funds after first co-funding agreement"], ["Ms. Priya Nair, Finance Head", "\u20B92.60 Cr over three years, staged"]]
  };
  return C[d.id] || [[d.owner, "Carry out the approved decision"]];
}
function DecisionDetail({ d, go }) {
  const monitorLabel = D.useRole().key === "super" ? "Monitor from the cockpit" : "Track it in Tasks";
  const [mode, setMode] = useState(null), [note, setNote] = useState(""), [cas, setCas] = useState(false);
  const act = (status, statusLabel, msg) => {
    setST((s) => ({ decisions: s.decisions.map((x) => x.id === d.id ? { ...x, status, statusLabel, note } : x) }));
    logAct(`${statusLabel}: ${d.title}`, `/admin/chair/decisions/${d.id}`);
    // History and the audit log: the decision with its real date (Chair.tsx → store/history.ts)
    if (D.recordDecision) D.recordDecision(d, status, statusLabel, note);
    toast(msg);
    setMode(null);
  };
  const approve = () => {
    act("approved", "Approved", "Approved. Owners are assigned in this prototype; nothing is sent outside it.");
    const cs = cascadeFor(d);
    setST((s) => ({ initiatives: [{ id: "in-" + d.id, title: d.title, owner: cs[0][0], from: "Approved today", due: d.deadline, progress: 5, status: "Assigned", tone: "info", metric: d.impact[0].join(": "), sub: cs.map(([w, x]) => [w.split(",")[0], x, "Assigned"]) }, ...s.initiatives.filter((i) => i.id !== "in-" + d.id)] }));
    setCas(true);
  };
  return h(
    Frag,
    null,
    h("button", { className: "chx-back", onClick: () => go("/admin/chair/decisions") }, "\u2190 Decisions & Approvals"),
    h(PageHead, { over: `${d.kind} \xB7 ${d.inst === "group" ? "Ken42 Group" : INSTM[d.inst].name}`, title: d.title, sub: `Proposed by ${d.from} \xB7 decision owner ${d.owner} \xB7 deadline ${d.deadline}` }),
    d.status !== "pending" && h("div", { className: cx("chx-banner", d.status) }, h(Icon, { name: d.status === "approved" ? "check" : "info", size: 16 }), ` ${d.statusLabel}${d.note ? ` \u2014 \u201C${d.note}\u201D` : ""}`, d.status === "approved" && h("button", { className: "chx-link", onClick: () => setCas(true) }, "See who received what")),
    h(
      "div",
      { className: "chx-grid2 chx-mt16" },
      h(
        "div",
        { className: "chx-col" },
        h(Card, { title: "Executive summary" }, h("p", { className: "chx-lead" }, d.summary)),
        h(Card, { title: "Financial and institutional impact" }, h("div", { className: "chx-ev four" }, d.impact.map(([l, v], i) => h("div", { key: i }, h("span", null, l), h("b", null, v))))),
        h(Card, { title: "Alternatives considered" }, h("div", { className: "chx-alts" }, d.alternatives.map(([t, x], i) => h("div", { key: i, className: cx("chx-alt", i === 0 && d.kai.toLowerCase().startsWith(t.toLowerCase().split(" ")[0]) && "rec") }, h("b", null, t), h("span", null, x))))),
        h(Card, { title: "Risks and assumptions" }, h("div", { className: "chx-grid2 eq" }, h("div", null, h("p", { className: "label-md" }, "Risks"), h("ul", { className: "chx-ul" }, d.risks.map((x, i) => h("li", { key: i }, x)))), h("div", null, h("p", { className: "label-md" }, "Assumptions"), h("ul", { className: "chx-ul" }, d.assumptions.map((x, i) => h("li", { key: i }, x))))))
      ),
      h(
        "div",
        { className: "chx-col" },
        h("div", { className: "chx-rec" }, h("p", { className: "chx-brief-l dark" }, h(Icon, { name: "sparkles", size: 14 }), " KAI recommendation"), h("p", { className: "chx-lead" }, d.kai), h("p", { className: "chx-xs chx-muted" }, `Confidence: ${d.confidence}. A recommendation, not a verified institutional decision.`)),
        h(Card, { title: "Supporting evidence" }, h("ul", { className: "chx-ul" }, d.evidence.map((x, i) => h("li", { key: i }, x))), h(Btn, { size: "sm", variant: "secondary", icon: "arrow-right", onClick: () => go(d.link) }, "Open the records")),
        h(Card, { title: "Workflow" }, h("div", { className: "chx-flow" }, d.workflow.map((w, i) => h(Frag, { key: i }, h("span", { className: cx("chx-flow-s", w === "Chairman" && "me", d.status !== "pending" && i <= 1 && "done") }, w), i < d.workflow.length - 1 && h("span", { className: "chx-flow-a" }, "\u2192"))))),
        d.status === "pending" && h(
          Card,
          { title: "Your decision" },
          !mode && h("div", { className: "chx-dbtns" }, h(Btn, { variant: "primary", icon: "check", onClick: approve }, "Approve"), h(Btn, { variant: "secondary", onClick: () => setMode("rev") }, "Request revisions"), h(Btn, { variant: "secondary", icon: "task", onClick: () => {
            createTask(`Investigate before I decide: ${d.title}`, go, { kind: d.id === "d-research" ? "ranking" : d.id === "d-intake" ? "capacity" : "analysis" });
            act("delegated", "Investigation delegated to KAI", "Investigation delegated to KAI.");
          } }, "Delegate investigation"), h(Btn, { variant: "ai", onClick: () => openAsk(d.id === "d-onl" ? "Why are collections below target at Ken42 Online?" : d.id === "d-research" ? "What is preventing us from improving our rankings?" : d.id === "d-intake" ? "Which programmes have declining demand?" : "What is our projected financial position at the end of the year?") }, "Seek clarification from KAI"), h(Btn, { variant: "ghost", onClick: () => setMode("rej") }, "Reject")),
          mode && h("form", { className: "chx-col", onSubmit: (e) => {
            e.preventDefault();
            mode === "rev" ? act("revision", "Revisions requested", `Revision request recorded for ${d.from.split(",")[0]}.`) : act("rejected", "Rejected", "Decision recorded as rejected.");
          } }, h("textarea", { className: "chx-ta", value: note, onChange: (e) => setNote(e.target.value), placeholder: mode === "rev" ? "What should change? e.g. stage the investment over two years." : "Reason for rejecting", required: true }), h("div", { className: "chx-row" }, h(Btn, { variant: "primary", type: "submit" }, mode === "rev" ? "Send revision request" : "Reject"), h(Btn, { variant: "ghost", onClick: () => setMode(null) }, "Cancel")))
        )
      )
    ),
    h(
      Modal,
      { open: cas, onClose: () => setCas(false), title: "Your decision becomes institutional action", footer: h(Btn, { variant: "primary", onClick: () => {
        setCas(false);
        go("/admin/chair/cockpit");
      } }, monitorLabel) },
      h("p", { className: "chx-sm" }, `\u201C${d.title}\u201D is approved. Each leader receives their part with the target and deadline, and progress appears in Decisions in motion.`),
      h("div", { className: "chx-cascade" }, cascadeFor(d).map(([w, x], i) => h(Stakeholder, { key: i, who: w, what: x, state: "Assigned" }))),
      h("p", { className: "chx-note" }, h(Icon, { name: "info", size: 14 }), " Local prototype action: nothing is sent to anyone. In production, Vedhra creates a task in each person's workspace and tracks the outcome metric.")
    )
  );
}
const TASK_EXAMPLES = ["Create the institutional budget for FY 2027\u201328.", "Develop a strategy to improve our NIRF ranking.", "Evaluate whether we should launch three new academic programmes.", "Identify opportunities to improve institutional profitability without compromising academic quality.", "Prepare an institutional growth plan for the next three years.", "Analyse why student retention is declining.", "Identify opportunities to improve placement outcomes.", "Evaluate infrastructure requirements for a 20% increase in student intake.", "Prepare a consolidated governing board report.", "Identify which institutions require leadership intervention."];
const COLS = [["intervention", "Requires your intervention"], ["clarify", "Awaiting clarification"], ["running", "Active"], ["review", "Drafts awaiting review"], ["analysis", "Completed analyses"], ["approved", "Approved initiatives"], ["delegated", "Delegated initiatives"]];
function Tasks({ id }) {
  const st = useST(), go = useGo(), [text, setText] = useState(""), me = D.useRole();
  useEffect(() => {
    startTicker();
  }, []);
  if (id) {
    const t = st.tasks.find((x) => x.id === id);
    if (t) return h(Frame, null, h(TaskDetail, { t, go }));
  }
  return h(
    Frame,
    null,
    h(PageHead, { over: `${me.level} \xB7 ${me.scopeShort || "Ken42 Group"}`, title: "Agentic Tasks", sub: "Delegate institutional work to KAI and review what it returns." }),
    h(
      "section",
      { className: "chx-delegate" },
      h("p", { className: "chx-brief-l" }, h(Icon, { name: "sparkles", size: 14 }), " Delegate to KAI"),
      h("h2", { className: "heading-md" }, "What would you like KAI to work on?"),
      h("form", { className: "chx-del-f", onSubmit: (e) => {
        e.preventDefault();
        if (text.trim()) {
          createTask(text, go);
          setText("");
        }
      } }, h("textarea", { value: text, onChange: (e) => setText(e.target.value), placeholder: "Describe the objective in your own words \u2014 no need to choose an agent or system.", rows: 2, "aria-label": "Task for KAI", onKeyDown: (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          if (text.trim()) {
            createTask(text, go);
            setText("");
          }
        }
      } }), h(Btn, { variant: "ai", type: "submit", icon: "send" }, "Delegate")),
      h("div", { className: "chx-chips chx-chips-1" }, (D.examplesFor ? D.examplesFor(roleNow()) : TASK_EXAMPLES).map((x) => h("button", { key: x, type: "button", className: "chx-chip light", title: x, onClick: () => setText(x) }, x)))
    ),
    h("div", { className: "chx-board" }, COLS.map(([s, l]) => {
      const ts = st.tasks.filter((t) => t.status === s && (t.owner || "super") === roleNow());
      return h(
        "div",
        { key: s, className: cx("chx-bcol", s) },
        h("p", { className: "chx-bcol-h" }, l, h("span", null, ts.length)),
        ts.map((t) => h("button", { key: t.id, className: "chx-tcard", onClick: () => go(`/admin/chair/tasks/${t.id}`) }, h("span", { className: "chx-tcard-a" }, h(Icon, { name: AGENTS[t.kind].icon, size: 14 }), t.agent), h("b", null, t.text), h("div", { className: "chx-tcard-f" }, h("span", null, t.created), s === "running" ? h("span", null, h("span", { className: "chx-spin sm" }), ` ${LIFECYCLE[t.step - 1]}`) : h("span", null, `Step ${t.step} of 12`)), h(Meter, { pct: t.step / 12 * 100, height: 3 }))),
        !ts.length && h("p", { className: "chx-xs chx-muted chx-bempty" }, "None")
      );
    })),
    D.AgentCatalogue && h(D.AgentCatalogue, { onPick: (x) => {
      setText(x);
      const el = document.querySelector('textarea[aria-label="Task for KAI"]');
      if (el) {
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        el.focus({ preventScroll: true });
      }
    } })
  );
}
/** Agents and tools, activity and data used: one side card with tabs instead of three stacked cards */
function TaskSide({ t, A }) {
  const [side, setSide] = useState("tools");
  return h(
    Card,
    { title: "Agents and tools", sub: A.name },
    h(D.Tabs, { items: [{ id: "tools", label: "Tools" }, { id: "log", label: `Activity (${t.log.length})` }, { id: "data", label: "Data" }], value: side, onChange: setSide, label: "Task details" }),
    h(
      "div",
      { className: "chx-mt8" },
      side === "tools" && h("ul", { className: "chx-tools" }, A.tools.map((x, i) => h("li", { key: x, className: (t.toolsRun || (t.step >= 7 ? A.tools.length : 0)) > i ? "done" : t.status === "running" && (t.toolsRun || 0) === i && t.step >= 5 ? "now" : "" }, x))),
      side === "log" && h("ul", { className: "chx-log" }, t.log.slice().reverse().slice(0, 14).map((l, i) => h("li", { key: i }, h("b", null, l.who), " ", l.what))),
      side === "data" && h(Frag, null, h("ul", { className: "chx-ul chx-sm" }, A.sources.map((x) => h("li", { key: x }, x))), h("p", { className: "chx-xs chx-muted" }, "Prototype: simulated tool calls on demonstration data."))
    )
  );
}
function Lifecycle({ t }) {
  return h("ol", { className: "chx-life" }, LIFECYCLE.map((l, i) => {
    const n = i + 1;
    const state = n < t.step ? "done" : n === t.step ? "now" : "";
    return h("li", { key: l, className: state }, h("span", null, state === "done" ? "\u2713" : n), l);
  }));
}
function TaskDetail({ t, go }) {
  const monitorLabel = D.useRole().key === "super" ? "Monitor from the cockpit" : "Track it in Tasks";
  const A = AGENTS[t.kind];
  const [ans, setAns] = useState(() => ({ ...t.params })), [rev, setRev] = useState(""), [cas, setCas] = useState(false);
  const submitClar = () => {
    updTask(t.id, (x) => ({ params: { ...x.params, ...ans, rankBasis: ans.rankBasis === "ask" ? `Dataset estimate: KU ${INSTX.ku.nirf.predicted} (score ${INSTX.ku.nirf.today})` : ans.rankBasis }, status: "running", step: 4, log: [...x.log, { at: "now", who: whoNow(), what: "Answered the clarification questions" }] }));
    startTicker();
  };
  const assign = assignmentsFor(t);
  // A failing validation (e.g. a timetable over a teacher's workload limit) blocks approval until it is fixed
  const blocked = XA(t.kind) && XA(t.kind).blocked ? XA(t.kind).blocked(t.params) : null;
  const approve = () => {
    if (blocked) return toast(blocked);
    updTask(t.id, (x) => ({ status: "delegated", step: 12, approvedAt: (/* @__PURE__ */ new Date()).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" }), assigned: assign, log: [...x.log, { at: "now", who: whoNow(), what: "Approved the proposal" }, { at: "now", who: "KAI", what: `Assigned to ${assign.length} stakeholders` }] }));
    setST((s) => ({ initiatives: [{ id: "in-" + t.id, title: deliverableTitle(t), owner: assign[0][0], from: "Approved today", due: t.kind === "budget" ? "Board finance committee \xB7 Jan 2027" : "15 Jan 2027", progress: 5, status: "Assigned", tone: "info", metric: "Tracking against the approved targets", sub: assign.map(([w, x]) => [w, x, "Assigned"]) }, ...s.initiatives] }));
    logAct(`Approved and delegated: ${deliverableTitle(t)}`, `/admin/chair/tasks/${t.id}`);
    const sent = sendOut(`ag-${t.id}`, deliverableTitle(t), A.name.replace(/ Agent$/, ""), XA(t.kind) ? XA(t.kind).link : WORK_LINK[t.kind] || "/admin", assign);
    if (XA(t.kind) && XA(t.kind).onApprove) XA(t.kind).onApprove(t.params, t);
    if (t.kind === "budget" && D.onBudgetApproved) D.onBudgetApproved(budgetModel(t.params), t.params);
    // Journey 3: the VC's item becomes the accountable ranking objective with the predicted score
    if (t.kind === "ranking" && D.rankingFw && D.rankingFw.onApprove) D.rankingFw.onApprove(t.params, t, (!t.params.framework || t.params.framework === "NIRF") ? rankingPlan(t.params) : void 0);
    if (t.kind === "budget" && D.onBudgetDraft) D.onBudgetDraft(t.id, "approved", budgetModel(t.params), Object.fromEntries(Object.entries(SCENARIOS).map(([k, v]) => [k, budgetModel({ ...v, holdResearch: t.params.holdResearch })])));
    if (sent.length) toast(`Sent to ${sent.join(", ")}: it is in their Tasks.`);
    setCas(true);
  };
  const revise = () => {
    if (!rev.trim()) return;
    const applied = applyRevision(t, rev);
    updTask(t.id, (x) => ({ params: { ...x.params, ...applied.params }, revisions: [...x.revisions || [], { text: rev, applied: applied.note }], deliverableVersion: (x.deliverableVersion || 1) + 1, step: 9, status: t.kind === "analysis" || t.kind === "capacity" ? "analysis" : "review", log: [...x.log, { at: "now", who: whoNow(), what: `Instructions: ${rev}` }, { at: "now", who: "KAI", what: `Revised the deliverable \u2014 ${applied.note}` }] }));
    setRev("");
    toast(`Revised to version ${(t.deliverableVersion || 1) + 1}: ${applied.note}`);
  };
  const hasDeliv = t.step >= 7 || ["review", "analysis", "approved", "delegated"].includes(t.status);
  return h(
    Frag,
    null,
    h("button", { className: "chx-back", onClick: () => go("/admin/chair/tasks") }, "\u2190 Agentic Tasks"),
    h("div", { className: "chx-task-h" }, h("div", null, h("p", { className: "chx-over" }, h(Icon, { name: A.icon, size: 14 }), ` ${A.name} \xB7 task ${t.id} \xB7 started ${t.created}`), h("h1", { className: "heading-lg" }, `\u201C${t.text}\u201D`)), h(Pill, { tone: t.status === "intervention" ? "danger" : t.status === "running" ? "info" : t.status === "delegated" || t.status === "approved" ? "success" : "warning" }, STATUS[t.status])),
    h(Lifecycle, { t }),
    h(
      "div",
      { className: "chx-task-g" },
      h(
        "div",
        { className: "chx-col" },
        t.status === "intervention" && h(Card, { title: "KAI needs your intervention", className: "chx-alert" }, h("p", null, t.blocker), h("div", { className: "chx-row" }, h(Btn, { variant: "primary", onClick: () => {
          updTask(t.id, (x) => ({ status: "running", step: 5, log: [...x.log, { at: "now", who: "Chairman", what: "Continue with the latest available data" }] }));
          startTicker();
        } }, "Continue with available data"), h(Btn, { variant: "secondary", onClick: () => {
          updTask(t.id, (x) => ({ log: [...x.log, { at: "now", who: "Chairman", what: "Asked the CIO to restore the timetable sync" }] }));
          toast("Request recorded for the CIO / CDO (local prototype action).");
        } }, "Ask the CIO to fix the sync first"))),
        t.status === "clarify" && h(
          Card,
          { title: "KAI needs a few answers before it plans", sub: "Defaults come from institutional data." },
          t.kind === "ranking" && t.params.statedRank && t.params.statedRank !== DATA_RANK && h("p", { className: "chx-note" }, h(Icon, { name: "info", size: 14 }), ` You stated rank ${t.params.statedRank}. In the NIRF University list KAI\u2019s data places Ken42 University at ${INSTX.ku.nirf.predicted} (score ${INSTX.ku.nirf.today}). Choose which position to plan from.`),
          h("div", { className: "chx-clar" }, A.questions.filter((q) => !(t.kind === "ranking" && ((["rankBasis", "targetRank"].includes(q.id) && (ans.framework || "NIRF") !== "NIRF") || (q.id === "rankBasis" && (!t.params.statedRank || t.params.statedRank === DATA_RANK))))).map((q) => h("label", { key: q.id, className: "chx-q-f" }, h("span", null, q.q), q.type === "choice" ? h("select", { value: ans[q.id] === "ask" ? q.def : ans[q.id], onChange: (e) => setAns({ ...ans, [q.id]: e.target.value }) }, q.options.map((o) => h("option", { key: o, value: o }, o))) : h("div", { className: "chx-in" }, h("input", { type: "number", step: "any", value: ans[q.id] ?? "", onChange: (e) => setAns({ ...ans, [q.id]: e.target.value === "" ? "" : +e.target.value }) }), q.unit && h("em", null, q.unit))))),
          h("div", { className: "chx-row chx-mt16" }, h(Btn, { variant: "ai", icon: "send", onClick: submitClar }, "Confirm and start"))
        ),
        (t.status === "running" || t.plan && !hasDeliv) && h(Card, { title: t.step <= 4 ? "Preparing the execution plan\u2026" : "Execution plan", sub: `Context: ${A.sources.join(" \xB7 ")}` }, h("ol", { className: "chx-ol" }, (t.plan || planFor(t)).map((p, i) => h("li", { key: i }, p))), t.findings && h("div", { className: "chx-findings" }, h("p", { className: "label-md" }, "Intermediate findings"), t.findings.map((x, i) => h("p", { key: i, className: "chx-sm" }, "\u2022 ", x)))),
        hasDeliv && h(Deliverable, { t, go }),
        hasDeliv && !["approved", "delegated"].includes(t.status) && h(
          Card,
          { title: "Review and instruct KAI", sub: `Version ${t.deliverableVersion || 1}${(t.revisions || []).length ? ` \xB7 ${(t.revisions || []).length} revision${(t.revisions || []).length > 1 ? "s" : ""}` : ""}` },
          h("div", { className: "chx-askbar flat" }, h(Icon, { name: "edit", size: 16 }), h("input", { value: rev, onChange: (e) => setRev(e.target.value), onKeyDown: (e) => e.key === "Enter" && revise(), placeholder: revHint(t) }), h(Btn, { size: "sm", variant: "secondary", onClick: revise }, "Revise")),
          (t.revisions || []).length > 0 && h("ul", { className: "chx-revs" }, t.revisions.map((r, i) => h("li", { key: i }, h("b", null, `v${i + 2}: `), `\u201C${r.text}\u201D \u2014 ${r.applied}`))),
          h(
            "div",
            { className: "chx-row chx-mt16 wrap" },
            blocked && h("p", { className: "chx-xs chx-muted", "data-testid": "approve-blocked", style: { flexBasis: "100%" } }, blocked),
            h(Btn, { variant: "primary", icon: "check", onClick: approve, disabled: !!blocked }, XA(t.kind) && XA(t.kind).approveLabel ? XA(t.kind).approveLabel : t.kind === "budget" ? "Approve draft budget" : t.kind === "board" ? "Approve the report" : "Approve and assign"),
            t.kind === "budget" && h(Btn, { variant: "secondary", icon: "user", onClick: () => {
              updTask(t.id, (x) => ({ status: "delegated", step: 11, assigned: [["Ms. Priya Nair, Finance Head", "Line-by-line review of the FY 2027-28 draft; return by 8 Jan"]], log: [...x.log, { at: "now", who: "Chairman", what: "Delegated to the Finance Head" }] }));
              sendOut(`ag-${t.id}`, deliverableTitle(t), "Budget", WORK_LINK.budget, [["Ms. Priya Nair, Finance Head", "Line-by-line review of the FY 2027-28 draft; return by 8 Jan"]]);
              if (D.onBudgetDraft) D.onBudgetDraft(t.id, "delegated", budgetModel(t.params), Object.fromEntries(Object.entries(SCENARIOS).map(([k, v]) => [k, budgetModel({ ...v, holdResearch: t.params.holdResearch })])));
              toast("Sent to Ms. Priya Nair: it is in her Tasks.");
            } }, "Delegate to Finance Head")
          )
        ),
        ["approved", "delegated"].includes(t.status) && t.assigned && t.assigned.length > 0 && h(Card, { title: "Assigned and tracked", sub: "Approved initiatives become owned work with targets" }, t.assigned.map(([w, x], i) => h(Stakeholder, { key: i, who: w, what: x, state: i === 0 && t.id === "T-NIRFEV" ? "In progress" : workState(`ag-${t.id}`, w) })), h("p", { className: "chx-xs chx-muted chx-mt8" }, monitorLabel === "Track it in Tasks" ? "Replies show here and in Tasks \u2192 Assigned by me" : "Replies show here \xB7 outcomes in the cockpit under \u201CDecision outcomes\u201D"))
      ),
      h("aside", { className: "chx-col" }, h(TaskSide, { t, A }))
    ),
    h(Modal, { open: cas, onClose: () => setCas(false), title: "Approved \u2014 assigned to the people who will deliver it", footer: h(Btn, { variant: "primary", onClick: () => {
      setCas(false);
      go("/admin/chair/cockpit");
    } }, monitorLabel) }, h("div", { className: "chx-cascade" }, assign.map(([w, x], i) => h(Stakeholder, { key: i, who: w, what: x, state: "Assigned" }))), h("p", { className: "chx-note" }, h(Icon, { name: "info", size: 14 }), " Local prototype action: no one is notified. In production each person receives the work in their Vedhra workspace."))
  );
}
function revHint(t) {
  return { budget: "e.g. \u201CUse the conservative scenario\u201D or \u201CRaise research to \u20B94 Cr and collections to 95%\u201D", ranking: "e.g. \u201CLimit the investment to \u20B91.5 Cr\u201D or \u201CPlan for three years\u201D", growth: "e.g. \u201CUse the low demand scenario\u201D", board: "e.g. \u201CAdd a research section\u201D or \u201COnly Ken42 University\u201D", capacity: "e.g. \u201CTest 30% growth with 6 extra hours\u201D" }[t.kind] || "e.g. \u201CFocus on Ken42 Online\u201D or \u201CAdd a 90-day plan\u201D";
}
function applyRevision(t, text) {
  const x = text.toLowerCase(), p = {};
  const n = (re) => {
    const m = x.match(re);
    return m ? +m[1] : null;
  };
  const notes = [];
  if (t.kind === "budget") {
    ["conservative", "base", "aggressive"].forEach((s2) => {
      if (x.includes(s2)) {
        Object.assign(p, SCENARIOS[s2]);
        notes.push(`${s2} scenario applied`);
      }
    });
    const r = n(/research[^\d]*(\d+(?:\.\d+)?)/);
    if (r != null) {
      p.research = r;
      notes.push(`research \u20B9${r} Cr`);
    }
    const c = n(/collection[^\d]*(\d+(?:\.\d+)?)/);
    if (c != null) {
      p.collection = c;
      notes.push(`collections ${c}%`);
    }
    const s = n(/salar[^\d]*(\d+(?:\.\d+)?)/);
    if (s != null) {
      p.salary = s;
      notes.push(`salaries +${s}%`);
    }
    const g = n(/(?:growth|intake)[^\d]*(\d+(?:\.\d+)?)/);
    if (g != null) {
      p.growth = g;
      notes.push(`intake +${g}%`);
    }
    const cp = n(/capex[^\d]*(\d+(?:\.\d+)?)|capital[^\d]*(\d+(?:\.\d+)?)/);
    if (cp != null) {
      p.capex = cp;
      notes.push(`capital \u20B9${cp} Cr`);
    }
    const pr = n(/(\d)\s*(?:new )?programmes?/);
    if (pr != null) {
      p.programmes = pr;
      notes.push(`${pr} new programmes`);
    }
    const fe = n(/fee[^\d]*(\d+(?:\.\d+)?)/);
    if (fe != null) {
      p.fee = fe;
      notes.push(`fees +${fe}%`);
    }
  }
  if (t.kind === "ranking") {
    const b = n(/(?:₹\s*)?(\d+(?:\.\d+)?)\s*cr/);
    if (b != null) {
      p.budget = b;
      notes.push(`ceiling \u20B9${b} Cr`);
    }
    const y = n(/(\d+)\s*years?/) ?? (x.includes("three year") ? 3 : x.includes("two year") ? 2 : null);
    if (y != null) {
      p.horizon = y * 12;
      notes.push(`${y}-year horizon`);
    }
    const tr = n(/top\s*(\d+)/);
    if (tr != null) {
      p.targetRank = tr;
      notes.push(`target top ${tr}`);
    }
  }
  if (t.kind === "growth") {
    ["low", "base", "high"].forEach((s) => {
      if (x.includes(s)) {
        p.scenario = s;
        notes.push(`${s} demand scenario`);
      }
    });
  }
  if (t.kind === "capacity") {
    const g = n(/(\d+)\s*%/);
    if (g != null) {
      p.growth = g;
      notes.push(`+${g}% intake`);
    }
    const hh = n(/(\d+)\s*(?:extra )?hours?/);
    if (hh != null) {
      p.extraHours = hh;
      notes.push(`${hh} extra hours`);
    }
  }
  if (t.kind === "board") {
    const all = [...BOARD_SECTIONS, ...BOARD_EXTRA];
    const add = all.find(([id, l]) => x.includes(l.toLowerCase().split(" ")[0]) && x.includes("add"));
    if (add) {
      p.extra = [.../* @__PURE__ */ new Set([...t.params.extra || [], add[0]])];
      notes.push(`added \u201C${add[1]}\u201D`);
    }
    INST.forEach((i) => {
      if (x.includes("only") && x.includes(i.short.toLowerCase())) {
        p.institutions = [i.id];
        notes.push(`scope: ${i.name}`);
      }
    });
    ["december 2026", "q3", "to date"].forEach((k, j) => {
      if (x.includes(k)) {
        p.period = AGENTS.board.questions[0].options[j];
        notes.push(`period: ${p.period}`);
      }
    });
  }
  return { params: p, note: notes.length ? notes.join(", ") : "noted in the revision log and reflected in the narrative (no figure changed)" };
}
/**
 * Approved work reaches people (Rubina, 18 Dec: connected journeys). Each stakeholder with a login gets a task in Tasks
 * and a notification; the rest are named in the task (they have no login in this prototype). Returns who was reached.
 */
const WORK_LINK = { budget: "/admin/budget?tab=planning", ranking: "/admin/rankings?tab=data", growth: "/admin/intel/admissions?tab=programmes", capacity: "/admin/academics/timetable", board: "/admin/budget", analysis: "/admin/intel/academic" };
function sendOut(itemId, title, area, link, list) {
  if (!D.assignWork || !D.personaOf) return [];
  const by = {};
  for (const [who, what] of list) {
    const k = D.personaOf(who);
    if (!k || k === roleNow()) continue;
    (by[k] = by[k] || { who, what: [] }).what.push(what);
  }
  const others = list.filter(([w]) => !D.personaOf(w)).map(([w]) => w.split(",")[0]);
  return Object.entries(by).map(([k, v]) => {
    D.assignWork({ itemId: `${itemId}-${k}`, title, area, recommend: v.what.join("; "), happened: others.length ? `Also assigned: ${others.join(", ")}.` : void 0, link, approved: true }, k);
    return v.who.split(",")[0];
  });
}
function workState(itemId, who) {
  const k = D.personaOf && D.personaOf(who);
  if (!k) return "Named only";
  return D.workState ? D.workState(`${itemId}-${k}`) : "Assigned";
}
function deliverableTitle(t) {
  if (t.kind === "ranking" && D.rankingFw && t.params.framework && t.params.framework !== "NIRF") return D.rankingFw.title(t.params);
  if (XA(t.kind)) return XA(t.kind).title(t.params);
  return { budget: "FY 2027-28 institutional budget (draft)", ranking: t.params.statedRank ? `NIRF ranking strategy \xB7 ${t.params.statedRank} to ${t.params.targetRank || 10}` : `NIRF ranking strategy \xB7 top ${t.params.targetRank || 10}`, growth: "Programme expansion assessment", board: `Governing board update \xB7 ${t.params.period || "December 2026"}`, capacity: `Capacity plan for +${t.params.growth || 20}% intake` }[t.kind] || analysisFor(t).title;
}
function assignmentsFor(t) {
  if (t.kind === "ranking" && D.rankingFw && t.params.framework && t.params.framework !== "NIRF") return D.rankingFw.assign(t.params);
  if (XA(t.kind)) return XA(t.kind).assign(t.params);
  if (t.kind === "budget") return [["Ms. Priya Nair, Finance Head", "Finalise the FY 2027-28 budget; Finance committee in January"], ["Prof. Anil Deshpande, Vice-Chancellor", "Confirm Ken42 University departmental allocations"], ["Mr. Karthik Rao, Chief Executive, Ken42 Online", "Confirm Online intake and collection assumptions"]];
  if (t.kind === "ranking") {
    const r = rankingPlan(t.params);
    return [["Prof. Anil Deshpande, Vice-Chancellor", `Accountable: NIRF score \u2265 ${r.need} (estimate) within ${r.horizon} months`], ...[...new Set(r.chosen.map((c) => c.owner))].slice(0, 4).map((o) => [o, r.chosen.filter((c) => c.owner === o).map((c) => c.name).slice(0, 2).join("; ")]), ["Ms. Priya Nair, Finance Head", `Allocate ${fmt.cr(r.spend)} across FY 2026-27 and FY 2027-28`]];
  }
  if (t.kind === "growth") return [["Prof. Lakshmi Rao, Dean of Academics", "M.Sc AI curriculum and Academic Council approval for Jul 2027"], ["Dr. Kavitha Iyer, Registrar", "AICTE application for B.Tech Robotics (Pune)"], ["Mr. Ravi Kumar, Head of Admissions", "M.Sc AI outreach from the 1,140 AI enquiries"], ["Ms. Priya Nair, Finance Head", "Programme budgets in FY 2027-28"]];
  if (t.kind === "board") return [["Company Secretary", "Circulate the board pack 7 days before the meeting"], ["Ms. Priya Nair, Finance Head", "Verify the financial section against the ledger"]];
  if (t.kind === "capacity") return [["Prof. Lakshmi Rao, Dean of Academics", "Faculty plan by school"], ["Dr. Kavitha Iyer, Registrar", "Room and timetable plan by campus"]];
  return analysisFor(t).assign.length ? analysisFor(t).assign : [["Prof. Anil Deshpande, Vice-Chancellor", "Review and act on the findings"]];
}
function Deliverable({ t, go }) {
  const D_ = XA(t.kind) ? D.ExtraDeliverable : t.kind === "ranking" && t.params.framework && t.params.framework !== "NIRF" && D.RankingFrameworks ? D.RankingFrameworks : { budget: BudgetDeliverable, ranking: RankingDeliverable, growth: GrowthDeliverable, board: BoardDeliverable, capacity: CapacityDeliverable }[t.kind] || AnalysisDeliverable;
  return h("section", { className: "chx-doc" }, h("div", { className: "chx-doc-h" }, h("div", null, h("p", { className: "chx-over" }, `Deliverable \xB7 version ${t.deliverableVersion || 1}`), h("h2", { className: "heading-lg" }, deliverableTitle(t))), t.approvedAt || t.id === "T-NIRFEV" ? h(Pill, { tone: "success" }, `Approved \xB7 ${t.approvedAt || "28 Sep 2026"}`) : t.status === "delegated" ? h(Pill, { tone: "info" }, "Prepared by KAI \xB7 with the Finance Head for review") : h(Pill, { tone: "ai" }, "Prepared by KAI \xB7 draft for your review")), h(D_, { t, go, update: (fn) => updTask(t.id, fn) }), t.kind === "ranking" && (!t.params.framework || t.params.framework === "NIRF") && D.RankingFrameworks && h(D.RankingFrameworks, { t, methodOnly: true }));
}
function dl(name, content, type = "text/html") {
  try {
    const b = new Blob([content], { type });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(b);
    a.download = name;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(a.href);
      a.remove();
    }, 500);
    toast(`Exported ${name}`);
  } catch (e) {
    toast("Export is not available in this browser.");
  }
}
function htmlDoc(title2, body) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${title2}</title><style>body{font:14px/1.5 Inter,system-ui,sans-serif;color:#0e2038;max-width:960px;margin:32px auto;padding:0 24px}h1{font-size:24px}h2{font-size:17px;margin-top:28px;border-bottom:1px solid #e5e7eb;padding-bottom:6px}table{border-collapse:collapse;width:100%;margin:8px 0}td,th{border-bottom:1px solid #e5e7eb;padding:6px 8px;text-align:left}th{background:#f7f8fa}.n{text-align:right}.muted{color:#6b6e74;font-size:12px}</style></head><body>${body}<p class="muted">Prepared by KAI in the Vedhra prototype on demonstration data. Ledger figures are illustrative. Not a verified institutional document.</p></body></html>`;
}
function tableHtml(cols, rows) {
  const s = (v) => typeof v === "object" && v && v.props ? v.props.children ?? "" : v;
  return `<table><tr>${cols.map((c) => `<th>${c}</th>`).join("")}</tr>${rows.map((r) => `<tr>${r.map((c) => `<td>${s(c)}</td>`).join("")}</tr>`).join("")}</table>`;
}
function BudgetDeliverable({ t }) {
  const p = { ...BUDGET_DEFAULTS, ...t.params };
  const m = budgetModel(p);
  const [view, setView] = useState("summary");
  const setP = (k, v) => updTask(t.id, (x) => ({ params: { ...x.params, [k]: v } }));
  const scen = Object.fromEntries(Object.entries(SCENARIOS).map(([k, v]) => [k, budgetModel({ ...v, holdResearch: p.holdResearch })]));
  const active = Object.entries(SCENARIOS).find(([k, v]) => Object.keys(v).every((z) => +v[z] === +p[z]));
  const cr = (x) => x.toFixed(2);
  const csv = () => {
    const rows = [["Line", "FY 2026-27 forecast", "FY 2027-28 draft", ...m.insts.map((i) => i.name)], ["Income", cr(m.base.income), cr(m.group.income), ...m.insts.map((i) => cr(i.income))], ["Employee costs", "", cr(m.group.employee), ...m.insts.map((i) => cr(i.employee))], ["Academic expenditure", "", cr(m.group.academic), ...m.insts.map((i) => cr(i.academic))], ["Administrative expenditure", "", cr(m.group.admin), ...m.insts.map((i) => cr(i.admin))], ["Research expenditure", "", cr(m.group.research), ...m.insts.map((i) => cr(i.research))], ["Operating expenditure", cr(m.base.opex), cr(m.group.opex), ...m.insts.map((i) => cr(i.opex))], ["Shared services", "", cr(m.group.shared), ...m.insts.map((i) => cr(i.shared))], ["Depreciation", "", cr(m.group.dep), ...m.insts.map((i) => cr(i.dep))], ["Finance cost", "", cr(m.group.fin), ...m.insts.map((i) => cr(i.fin))], ["Operating surplus", cr(m.base.surplus), cr(m.group.surplus), ...m.insts.map((i) => cr(i.surplus))], ["Capital expenditure", cr(m.base.capex), cr(m.group.capex), ...m.insts.map((i) => cr(i.capex))]];
    dl("Ken42_Group_Budget_FY2027-28_draft.csv", rows.map((r) => r.join(",")).join("\n"), "text/csv");
  };
  const html = () => dl("Ken42_Group_Budget_FY2027-28_draft.html", htmlDoc("FY 2027-28 draft budget", `<h1>Ken42 Group \xB7 draft budget FY 2027-28</h1><p>${active ? active[0] : "Custom"} scenario \xB7 income ${fmt.cr(m.group.income)} \xB7 surplus ${fmt.cr(m.group.surplus)} (${fmt.pct(m.group.margin)})</p><h2>Group budget (\u20B9 Cr)</h2>${tableHtml(["Line", "FY 2027-28"], [["Income", cr(m.group.income)], ["Employee costs", cr(m.group.employee)], ["Academic", cr(m.group.academic)], ["Administrative", cr(m.group.admin)], ["Research", cr(m.group.research)], ["Shared services", cr(m.group.shared)], ["Depreciation", cr(m.group.dep)], ["Finance cost", cr(m.group.fin)], ["Operating surplus", cr(m.group.surplus)], ["Capital expenditure", cr(m.group.capex)], ["Closing cash", cr(m.group.closingCash)]])}<h2>By institution (\u20B9 Cr)</h2>${tableHtml(["Institution", "Students", "Income", "Opex", "Surplus", "Capital"], m.insts.map((i) => [i.name, Math.round(i.students), cr(i.income), cr(i.opex), cr(i.surplus), cr(i.capex)]))}<h2>Assumptions</h2><ul>${m.assumptions.map((a) => `<li>${a}</li>`).join("")}</ul><h2>Risks</h2><ul>${m.risks.map((a) => `<li>${a}</li>`).join("")}</ul>`));
  return h(
    Frag,
    null,
    h("p", { className: "chx-lead" }, `Draft FY 2027-28 budget for the Ken42 Group: income ${fmt.cr(m.group.income)} (${fmt.delta(m.group.income, m.base.income)} on the FY 2026-27 forecast), operating expenditure ${fmt.cr(m.group.opex)}, operating surplus ${fmt.cr(m.group.surplus)} (${fmt.pct(m.group.margin)} margin) and capital investment ${fmt.cr(m.group.capex)}. Closing cash ${fmt.cr(m.group.closingCash)}.`),
    p.holdResearch && h("p", { className: "chx-note" }, h(Icon, { name: "info", size: 14 }), ` No reduction in research investment: research is ${fmt.cr(m.group.research)} in this draft and ${["conservative", "base", "aggressive"].map((k) => `${fmt.cr(scen[k].group.research)} ${k}`).join(", ")}. No scenario goes below the 2026-27 research budget of \u20B92.40 Cr.`),
    h("p", { className: "chx-xs chx-muted" }, "Sources: finance ledger (Tally, illustrative) for budgets, actuals, payroll and commitments; Ken42 fee module and admissions CRM for students, fees and collections. The fee module is not the accounting system."),
    h("div", { className: "chx-scen" }, h("span", { className: "label-md" }, "Scenario"), Object.keys(SCENARIOS).map((k) => h("button", { key: k, className: cx("chx-chip", active && active[0] === k && "on"), onClick: () => updTask(t.id, (x) => ({ params: { ...x.params, ...SCENARIOS[k] } })) }, k[0].toUpperCase() + k.slice(1))), !active && h(Pill, { tone: "info" }, "Custom")),
    h("div", { className: "chx-ctrls budget" }, h(Slider, { label: "Student intake growth", unit: "%", min: 0, max: 30, value: p.growth, onChange: (v) => setP("growth", v) }), h(Slider, { label: "Fee increase", unit: "%", min: 0, max: 12, value: p.fee, onChange: (v) => setP("fee", v) }), h(Slider, { label: "Salary increment", unit: "%", min: 0, max: 15, value: p.salary, onChange: (v) => setP("salary", v) }), h(Slider, { label: "Collection efficiency", unit: "%", min: 80, max: 99, value: p.collection, onChange: (v) => setP("collection", v) }), h(Slider, { label: "Research expenditure", min: p.holdResearch ? RESEARCH_NOW : 1, max: 6, step: 0.1, value: p.research, onChange: (v) => setP("research", v), fmtv: (v) => fmt.cr(v, 1) }), h(Slider, { label: "New programmes", min: 0, max: 3, value: p.programmes, onChange: (v) => setP("programmes", v), fmtv: (v) => `${v}` }), h(Slider, { label: "Capital investment", min: 6, max: 30, step: 0.5, value: p.capex, onChange: (v) => setP("capex", v), fmtv: (v) => fmt.cr(v, 1) })),
    h(Kpis, { label: "FY 2027-28 budget", items: [["Projected income", fmt.cr(m.group.income), `${fmt.delta(m.group.income, m.base.income)} vs FY 2026-27 fc`], ["Operating expenditure", fmt.cr(m.group.opex), `employee ${fmt.cr(m.group.employee)}`], ["Operating surplus", fmt.cr(m.group.surplus), `${fmt.pct(m.group.margin)} margin`], ["Closing cash", fmt.cr(m.group.closingCash), `capital ${fmt.cr(m.group.capex)}`]].map(([l, v, s], i) => ({ label: l, icon: ["wallet", "chart", "bank", "wallet"][i], value: v, meta: s })) }),
    h(D.Tabs, { items: [{ id: "summary", label: "Budget" }, { id: "inst", label: "By institution" }, { id: "dept", label: "By department" }, { id: "cash", label: "Cash flow" }, { id: "compare", label: "Compare scenarios" }, { id: "assume", label: "Assumptions and risks" }], value: view, onChange: setView, label: "Budget views" }),
    view === "summary" && h(DataTable, { cols: ["\u20B9 Cr", "FY 2026-27 forecast", "FY 2027-28 draft", "Change"], num: [1, 2, 3], rows: [["Projected income", cr(m.base.income), cr(m.group.income), fmt.delta(m.group.income, m.base.income)], ["  of which fee income (net of scholarships)", "", cr(m.group.feeIncome - m.group.scholarships), ""], ["Employee costs", "45.60", cr(m.group.employee), fmt.delta(m.group.employee, 45.6)], ["Academic expenditure", "7.90", cr(m.group.academic), fmt.delta(m.group.academic, 7.9)], ["Administrative expenditure", "2.20", cr(m.group.admin), fmt.delta(m.group.admin, 2.2)], ["Research expenditure", "1.50", cr(m.group.research), fmt.delta(m.group.research, 1.5)], [h("b", null, "Operating expenditure"), h("b", null, cr(m.base.opex)), h("b", null, cr(m.group.opex)), fmt.delta(m.group.opex, m.base.opex)], ["Shared services, depreciation, finance cost", "27.40", cr(m.group.shared + m.group.dep + m.group.fin), ""], [h("b", null, "Operating surplus"), h("b", null, cr(m.base.surplus)), h("b", null, cr(m.group.surplus)), fmt.delta(m.group.surplus, m.base.surplus)], ["Capital expenditure", cr(m.base.capex), cr(m.group.capex), fmt.delta(m.group.capex, m.base.capex)], ["Collections (cash)", "", cr(m.group.collections), `${p.collection}% efficiency`]] }),
    view === "inst" && h(DataTable, { cols: ["Institution", "Students", "Income", "Employee", "Academic", "Research", "Surplus", "Margin", "Capital"], num: [1, 2, 3, 4, 5, 6, 7, 8], rows: [...m.insts.map((i) => [i.name, fmt.n(i.students), cr(i.income), cr(i.employee), cr(i.academic), cr(i.research), cr(i.surplus), fmt.pct(i.margin), cr(i.capex)]), [h("b", null, "Ken42 Group"), fmt.n(m.group.students), cr(m.group.income), cr(m.group.employee), cr(m.group.academic), cr(m.group.research), cr(m.group.surplus), fmt.pct(m.group.margin), cr(m.group.capex)]] }),
    view === "dept" && h(DataTable, { cols: ["Department", "Institution", "Employee", "Academic", "Research", "Total"], num: [2, 3, 4, 5], rows: m.depts.map((d) => [d.name, d.inst, cr(d.employee), cr(d.academic), cr(d.research), cr(d.total)]) }),
    view === "cash" && h("div", null, h(Bars, { data: m.quarters.map((q) => ({ label: `${q.q} closing`, v: q.closing, tone: q.closing < m.group.cashOut / 4 ? "danger" : "brand" })), dec: 1, unit: " Cr" }), h(DataTable, { cols: ["Quarter", "Inflows", "Outflows", "Closing cash"], num: [1, 2, 3], rows: m.quarters.map((q) => [q.q, cr(q.inflow), cr(q.outflow), cr(q.closing)]) }), h("p", { className: "chx-xs chx-muted" }, `Opening \u20B938.60 Cr \xB7 outflows include loan repayment \u20B94.00 Cr \xB7 receivables build-up ${fmt.cr(m.group.receivables)}.`)),
    view === "compare" && h(DataTable, { cols: ["\u20B9 Cr", "Conservative", "Base", "Aggressive", "Current draft"], num: [1, 2, 3, 4], rows: [["Intake growth", "8%", "15%", "22%", `${p.growth}%`], ["Income", cr(scen.conservative.group.income), cr(scen.base.group.income), cr(scen.aggressive.group.income), cr(m.group.income)], ["Research expenditure", cr(scen.conservative.group.research), cr(scen.base.group.research), cr(scen.aggressive.group.research), cr(m.group.research)], ["Operating expenditure", cr(scen.conservative.group.opex), cr(scen.base.group.opex), cr(scen.aggressive.group.opex), cr(m.group.opex)], ["Operating surplus", cr(scen.conservative.group.surplus), cr(scen.base.group.surplus), cr(scen.aggressive.group.surplus), cr(m.group.surplus)], ["Margin", fmt.pct(scen.conservative.group.margin), fmt.pct(scen.base.group.margin), fmt.pct(scen.aggressive.group.margin), fmt.pct(m.group.margin)], ["Capital", cr(scen.conservative.group.capex), cr(scen.base.group.capex), cr(scen.aggressive.group.capex), cr(m.group.capex)], ["Closing cash", cr(scen.conservative.group.closingCash), cr(scen.base.group.closingCash), cr(scen.aggressive.group.closingCash), cr(m.group.closingCash)], ["Risks flagged", scen.conservative.risks.length, scen.base.risks.length, scen.aggressive.risks.length, m.risks.length]] }),
    view === "assume" && h("div", { className: "chx-grid2 eq" }, h("div", null, h("p", { className: "label-md" }, "Key assumptions"), h("ul", { className: "chx-ul" }, m.assumptions.map((a, i) => h("li", { key: i }, a)))), h("div", null, h("p", { className: "label-md" }, "Financial risks"), m.risks.length ? h("ul", { className: "chx-ul risk" }, m.risks.map((a, i) => h("li", { key: i }, a))) : h("p", { className: "chx-sm chx-muted" }, "No risk thresholds are crossed under these assumptions."))),
    h("div", { className: "chx-row chx-mt16 wrap" }, h(Btn, { variant: "secondary", icon: "download", onClick: csv }, "Export CSV"), h(Btn, { variant: "secondary", icon: "download", onClick: html }, "Export budget document"))
  );
}
function RankingDeliverable({ t }) {
  const p = { targetRank: 10, horizon: 24, budget: 2.5, ...t.params };
  const r = rankingPlan(p);
  const setP = (k, v) => updTask(t.id, (x) => ({ params: { ...x.params, [k]: v } }));
  const stated = t.params.statedRank;
  return h(
    Frag,
    null,
    h("p", { className: "chx-lead" }, `${r.stated ? `Planned from the rank you stated, #${r.stated} (score about ${r.now} on the NIRF University scale).` : `Ken42 University (NIRF University) is estimated at ${r.now} today, predicted ${INSTX.ku.nirf.predicted}.`} ${r.stated ? `Rank ${r.target}` : `The top ${r.target}`} needs about ${r.need} in ${r.horizon} months (allowing peers to rise ${r.peerDrift} point a cycle) \u2014 a gap of ${r.gap}. The recommended plan costs ${fmt.cr(r.spend)} and is estimated to add ${r.est} points (range ${r.low}\u2013${r.high}): ${r.reach.toLowerCase()}.`),
    stated && stated !== DATA_RANK && h("p", { className: "chx-note" }, h(Icon, { name: "info", size: 14 }), r.stated ? ` #${stated} \u2192 #${r.target} is the rank you stated. KAI\u2019s NIRF data places Ken42 University at ${INSTX.ku.nirf.predicted} in the NIRF University list (score ${INSTX.ku.nirf.today}); confirm which list #${stated} refers to before the plan is used.` : ` #${stated} \u2192 #${r.target} is the rank you stated. KAI planned from its NIRF University estimate, ${INSTX.ku.nirf.predicted} (score ${INSTX.ku.nirf.today}); from there rank ${r.target} is a much larger step than from #${stated}.`),
    h("p", { className: "chx-note warn" }, h(Icon, { name: "alert", size: 14 }), " Score gains are estimates under stated assumptions; they do not guarantee a rank. Rank depends on other institutions. Methodology: NIRF University framework, 2025 parameters; production must use the applicable ranking year."),
    h("div", { className: "chx-ctrls" }, h(Slider, { label: "Target rank (top N)", min: 5, max: 25, step: 1, value: p.targetRank, onChange: (v) => setP("targetRank", v), fmtv: (v) => `Top ${v}` }), h(Slider, { label: "Time horizon", min: 12, max: 36, step: 12, value: p.horizon, onChange: (v) => setP("horizon", v), fmtv: (v) => `${v} months` }), h(Slider, { label: "Investment ceiling", min: 0.2, max: 8, step: 0.1, value: p.budget, onChange: (v) => setP("budget", v), fmtv: (v) => fmt.cr(v, 1) })),
    h(Kpis, { label: "Ranking plan", items: [[r.stated ? `Stated #${r.stated}` : "Current (estimate)", `${r.now}`, r.stated ? "score equivalent (estimate)" : `predicted ${INSTX.ku.nirf.predicted}`], [r.stated ? `Needed for #${r.target}` : `Needed for top ${r.target}`, `${r.need}`, `gap ${r.gap}`], ["Plan adds (estimate)", `+${r.est}`, `range ${r.low}\u2013${r.high}`], ["Investment", fmt.cr(r.spend), `${r.chosen.length} initiatives`]].map(([l, v, s], i) => ({ label: l, icon: ["trophy", "target", "sparkles", "wallet"][i], value: v, meta: s })) }),
    h("p", { className: cx("chx-verdict", r.reach.startsWith("Likely") ? "good" : r.reach.startsWith("Possible") ? "mid" : "bad") }, h(Icon, { name: r.reach.startsWith("Unlikely") ? "alert" : "target", size: 16 }), ` ${r.reach}. Estimated rank range #${r.estRankLow}\u2013${r.estRankHigh} if peers move as assumed.`),
    h("h3", { className: "heading-sm chx-mt16" }, "Parameter-wise gap analysis"),
    h(DataTable, { cols: ["Parameter", "Weight", "Last year", "Today", "KAI target", "Plan adds", "After plan", "Vs peers"], num: [1, 2, 3, 4, 5, 6, 7], rows: r.byParam.map((x) => [x.name, x.weight, x.last, x.today, x.kaiTarget, `+${x.gain}`, x.to, `${x.peer}%`]) }),
    h("h3", { className: "heading-sm chx-mt16" }, "Prioritised initiatives"),
    h(DataTable, { cols: ["Initiative", "Term", "Parameter", "Est. gain", "Cost", "Owner", "Timeline", "Dependency"], num: [3, 4], rows: r.timeline.map((x) => [x.name, x.term === "short" ? "Short-term" : "Long-term", x.param, `+${x.gain}`, x.cost ? fmt.cr(x.cost) : "\u2014", x.owner.split(",")[0], `${x.start} \u2192 ${x.end}`, x.dep]) }),
    h(
      "div",
      { className: "chx-grid2 eq chx-mt16" },
      h("div", null, h("p", { className: "label-md" }, "Missing institutional evidence"), h("ul", { className: "chx-ul" }, r.missing.map((x, i) => h("li", { key: i }, x)))),
      h("div", null, h("p", { className: "label-md" }, "Measurable targets and tracking"), h("ul", { className: "chx-ul" }, [`Score \u2265 ${r1(r.now + Math.min(r.est, 2.6))} at NIRF 2027 data submission (estimate)`, `Score \u2265 ${r.need} by month ${r.horizon} (estimate)`, "300 Scopus-linked publications a year", "Perception survey: 400 responses", "Quarterly KAI re-estimate of every parameter, reviewed in the cockpit"].map((x, i) => h("li", { key: i }, x))))
    )
  );
}
function GrowthDeliverable({ t }) {
  const sc = t.params.scenario || "base";
  const ps = programmeAssessment({ scenario: sc });
  // In launch order: first, second, then deferred
  const rankOf = (pg) => /^Launch first/.test(pg.recommend) ? 0 : /^Launch second/.test(pg.recommend) ? 1 : 2;
  const order = ps.slice().sort((a, b) => rankOf(a) - rankOf(b) || b.score - a.score);
  return h(
    Frag,
    null,
    h("p", { className: "chx-lead" }, `Recommendation: launch the M.Sc Artificial Intelligence at Bengaluru in July 2027, the B.Tech Robotics and Automation at Pune in July 2028 after AICTE approval, and defer the MBA Business Analytics \u2014 run it as a specialisation within the MBA first, because MBA seat fill has fallen to 54.3% from 78.0%.`),
    h("div", { className: "chx-scen" }, h("span", { className: "label-md" }, "Demand scenario"), ["low", "base", "high"].map((k) => h("button", { key: k, className: cx("chx-chip", sc === k && "on"), onClick: () => updTask(t.id, (x) => ({ params: { ...x.params, scenario: k } })) }, k[0].toUpperCase() + k.slice(1)))),
    h("div", { className: "chx-progs" }, ps.map((pg) => h(
      "div",
      { key: pg.id, className: "chx-prog" },
      h("div", { className: "chx-prog-h" }, h("b", { className: "heading-sm" }, pg.name), h(Pill, { tone: pg.id === "mba-ba" ? "warning" : "success" }, pg.recommend)),
      h("p", { className: "chx-xs chx-muted" }, `${pg.campus} \xB7 ${pg.seats} seats \xB7 fee \u20B9${pg.fee} L a year \xB7 ${pg.approval}`),
      h("p", { className: "chx-sm" }, h("b", null, "Demand evidence: "), pg.demandBase),
      h("div", { className: "chx-ev four" }, [["Year-1 fill", fmt.pct(pg.years[0].fill * 100, 0)], ["3-year revenue", fmt.cr(pg.rev3)], ["3-year contribution", fmt.crs(pg.contrib3)], ["Payback", pg.payback ? `Year ${pg.payback}` : "> 4 years"]].map(([l, v], i) => h("div", { key: i }, h("span", null, l), h("b", null, v)))),
      h(DataTable, { compact: true, cols: ["Year", "Students", "Revenue", "Cost", "Capital", "Contribution"], num: [1, 2, 3, 4, 5], rows: pg.years.map((y) => [`Y${y.y}`, y.students, y.revenue.toFixed(2), y.cost.toFixed(2), y.capex.toFixed(2), fmt.sgn(y.contribution, 2)]) }),
      h("p", { className: "chx-xs" }, h("b", null, "Resources: "), `${pg.faculty} faculty needed (${pg.facultyAvail} available internally), capital ${fmt.cr(pg.capex)}. Placement benchmark \u20B9${pg.ctc} LPA (internal).`)
    ))),
    h(
      "div",
      { className: "chx-grid3 chx-mt16" },
      h("div", null, h("p", { className: "label-md" }, "Recommended launch sequence"), h("ol", { className: "chx-ol" }, order.map((pg) => h("li", { key: pg.id }, h("b", null, pg.name), " \u2014 ", pg.recommend)))),
      h("div", null, h("p", { className: "label-md" }, "Operational dependencies and risks"), h("ul", { className: "chx-ul" }, ["Computing faculty load is 94%; M.Sc AI needs 3 hires", "AICTE approval timelines for B.Tech Robotics and MBA", "Pune labs at 57% use; robotics lab needs \u20B92.10 Cr", "MBA conversion has fallen; analytics demand unproven"].map((x, i) => h("li", { key: i }, x)))),
      h("div", null, h("p", { className: "label-md" }, "Requires external validation"), h("ul", { className: "chx-ul" }, ["Market salary benchmarks for AI and robotics roles", "Competitor fees and intake in Bengaluru and Pune", "Regulatory approval timelines", "Employer demand surveys"].map((x, i) => h("li", { key: i }, x))), h("p", { className: "chx-xs chx-muted" }, "External market data is not connected in this prototype; demand uses internal enquiry and application data."))
    ),
    h("p", { className: "label-md chx-mt16" }, "Proposed next steps"),
    h("ul", { className: "chx-ul" }, ["Academic Council approval for the M.Sc AI curriculum (Jan 2027)", "Hire 3 AI faculty by May 2027", "File AICTE application for B.Tech Robotics (Pune) for 2028", "Pilot an Analytics specialisation within the MBA in 2027"].map((x, i) => h("li", { key: i }, x)))
  );
}
function CapacityDeliverable({ t }) {
  const p = { growth: 20, extraHours: 0, ...t.params };
  const cp = capacityPlan(p);
  const setP = (k, v) => updTask(t.id, (x) => ({ params: { ...x.params, [k]: v } }));
  return h(
    Frag,
    null,
    h("p", { className: "chx-lead" }, `${cp.verdict}. A ${p.growth}% intake increase needs ${cp.facultyNeed} more faculty (\u2248 ${fmt.cr(cp.facultyCost)} a year). Pune has the most headroom; School of Design is close to its limit.`),
    h("div", { className: "chx-ctrls" }, h(Slider, { label: "Intake increase", unit: "%", min: 0, max: 40, step: 5, value: p.growth, onChange: (v) => setP("growth", v) }), h(Slider, { label: "Extra teaching hours a week", unit: " h", min: 0, max: 12, step: 2, value: p.extraHours, onChange: (v) => setP("extraHours", v) })),
    h("div", { className: "chx-grid2 eq" }, h(DataTable, { compact: true, cols: ["Campus", "Rooms", "After", "Labs", "After"], num: [1, 2, 3, 4], rows: cp.campuses.map((c) => [c.name, `${c.util}%`, `${c.newUtil.toFixed(0)}%`, `${c.labUtil}%`, `${c.newLab.toFixed(0)}%`]) }), h(DataTable, { compact: true, cols: ["School", "Ratio after", "Load", "Need"], num: [1, 2, 3], rows: cp.schools.map((s) => [s.name, `1:${s.ratio.toFixed(1)}`, `${s.loadPct}%`, s.need ? `+${s.need}` : "\u2014"]) })),
    h("p", { className: "chx-sm chx-mt8" }, "Detailed timetables, room allocation and hiring are delegated to the Dean of Academics and the Registrar on approval.")
  );
}
function AnalysisDeliverable({ t }) {
  const a = analysisFor(t);
  return h(Frag, null, h("p", { className: "chx-lead" }, a.summary), a.sections.map((s, i) => h("div", { key: i, className: "chx-mt16" }, h("h3", { className: "heading-sm" }, s.h), s.table && h(DataTable, { ...s.table, compact: true }), s.bullets && h("ul", { className: "chx-ul" }, s.bullets.map((b, j) => h("li", { key: j }, b))))), h("p", { className: "chx-xs chx-muted chx-mt8" }, "Limitations: ", a.limitations), (t.revisions || []).length > 0 && h("p", { className: "chx-note" }, h(Icon, { name: "edit", size: 14 }), ` Your instructions are reflected: ${t.revisions.map((r) => `\u201C${r.text}\u201D`).join("; ")}.`));
}
function BoardDeliverable({ t }) {
  const st = useST();
  const p = { period: "December 2026", institutions: INST.map((i) => i.id), sections: BOARD_SECTIONS.map((s) => s[0]), extra: [], ...t.params };
  const S = boardReport(p, st);
  const all = [...BOARD_SECTIONS, ...BOARD_EXTRA];
  const shown = all.filter(([id]) => p.sections.includes(id) || (p.extra || []).includes(id));
  const setP = (k, v) => updTask(t.id, (x) => ({ params: { ...x.params, [k]: v } }));
  const [edits, setEdits] = useState(() => t.edits || {});
  const saveEdit = (id, html) => {
    const e = { ...edits, [id]: html };
    setEdits(e);
    updTask(t.id, () => ({ edits: e }));
  };
  const ref = useRef(null);
  const exportHtml = () => {
    const body = ref.current ? ref.current.innerHTML : "";
    dl(`Ken42_Board_Update_${p.period.replace(/\s+/g, "_")}.html`, htmlDoc(`Governing board update \xB7 ${p.period}`, body));
  };
  const print = () => {
    const w = window.open("", "_blank");
    if (!w) {
      toast("Allow pop-ups to print.");
      return;
    }
    w.document.write(htmlDoc("Board update", ref.current.innerHTML));
    w.document.close();
    setTimeout(() => w.print(), 300);
  };
  return h(
    Frag,
    null,
    h(
      "div",
      { className: "chx-bopts" },
      h("label", { className: "chx-q-f inline" }, h("span", null, "Reporting period"), h("select", { value: p.period, onChange: (e) => setP("period", e.target.value) }, AGENTS.board.questions[0].options.map((o) => h("option", { key: o }, o)))),
      h("div", { className: "chx-q-f inline" }, h("span", null, "Institutions"), h("div", { className: "chx-row" }, INST.map((i) => h("label", { key: i.id, className: "chx-cb" }, h("input", { type: "checkbox", checked: p.institutions.includes(i.id), onChange: (e) => setP("institutions", e.target.checked ? [...p.institutions, i.id] : p.institutions.filter((x) => x !== i.id).length ? p.institutions.filter((x) => x !== i.id) : p.institutions) }), i.short)))),
      h("div", { className: "chx-q-f inline" }, h("span", null, "Sections"), h("div", { className: "chx-row wrap" }, all.map(([id, l]) => {
        const on = p.sections.includes(id) || (p.extra || []).includes(id);
        const extra = BOARD_EXTRA.some((x) => x[0] === id);
        return h("label", { key: id, className: "chx-cb" }, h("input", { type: "checkbox", checked: on, onChange: (e) => extra ? setP("extra", e.target.checked ? [...p.extra || [], id] : (p.extra || []).filter((x) => x !== id)) : setP("sections", e.target.checked ? [...p.sections, id] : p.sections.filter((x) => x !== id)) }), extra ? `+ ${l}` : l);
      })))
    ),
    h("p", { className: "chx-xs chx-muted" }, "Click any paragraph in the report to edit it. Edits are kept with this task."),
    h(
      "article",
      { className: "chx-report", ref },
      h("h1", null, `Ken42 Group \xB7 Governing board update \xB7 ${p.period}`),
      h("p", { className: "chx-muted" }, `Prepared for Dr. Raghav Menon, Chairman \xB7 scope: ${INST.filter((i) => p.institutions.includes(i.id)).map((i) => i.name).join(", ")} \xB7 ${REPORT_DATE.asOf.toLowerCase()} \xB7 demonstration data`),
      shown.map(([id, l]) => {
        const s = S[id];
        return h(
          "section",
          { key: id },
          h("h2", null, l),
          s.text && h("p", { contentEditable: true, suppressContentEditableWarning: true, onBlur: (e) => saveEdit(id, e.target.innerText), className: "chx-edit" }, edits[id] ?? s.text),
          s.bullets && h("ul", null, s.bullets.map((b, i) => h("li", { key: i, contentEditable: true, suppressContentEditableWarning: true, className: "chx-edit", onBlur: (e) => saveEdit(id + i, e.target.innerText) }, edits[id + i] ?? b))),
          s.table && h("table", null, h("thead", null, h("tr", null, s.table.cols.map((c, i) => h("th", { key: i }, c)))), h("tbody", null, s.table.rows.map((r, i) => h("tr", { key: i }, r.map((c, j) => h("td", { key: j }, c))))))
        );
      }),
      (t.revisions || []).length > 0 && h("p", { className: "chx-muted" }, `Revision notes: ${t.revisions.map((r) => r.text).join("; ")}`)
    ),
    h("div", { className: "chx-row chx-mt16" }, h(Btn, { variant: "secondary", icon: "download", onClick: exportHtml }, "Export report"), h(Btn, { variant: "secondary", icon: "file", onClick: print }, "Print or save as PDF"))
  );
}
function AskPage() {
  return h(Frame, null, h(PageHead, { over: "Chairman \xB7 Ken42 Group", title: "Ask KAI", sub: "Ask anything across your institutions. Every answer shows its scope, evidence and limits \u2014 and can become a delegated task." }), h(ChatPanel, null));
}
function Home(p) {
  const r = D.useRole();
  if (r.key !== "super" || p.classic) return h(p.orig, {});
  return h(Cockpit);
}
function Route() {
  const r = D.useRole();
  const loc = D.useLocation();
  const parts = loc.pathname.split("/").filter(Boolean);
  const page = parts[2], id = parts[3];
  if (r.key !== "super" && !(page === "tasks" && D.canUseAgents && D.canUseAgents(r.key))) return h(NotForRole);
  if (page === "goals") return h(Goals);
  if (page === "finance") return h(Finance);
  if (page === "performance") return h(Performance);
  if (page === "tasks") return h(Tasks, { id });
  if (page === "decisions") return h(Decisions, { id });
  return h("div", { className: "chx-na" }, "Page not found");
}
function nav() {
  return [
    { items: [{ label: "Chairman\u2019s Cockpit", to: "/admin", icon: "home" }, { label: "Institutional Performance", to: "/admin/chair/performance", icon: "building" }, { label: "Strategic Goals", to: "/admin/chair/goals", icon: "target" }, { label: "Financial Intelligence", to: "/admin/budget", icon: "bank" }, { label: "Decisions & Approvals", to: "/admin/chair/decisions", icon: "check" }, { label: "Agentic Tasks", to: "/admin/chair/tasks", icon: "sparkles" }, { label: "Ask KAI", to: "/admin/chair/ask", icon: "message" }] },
    { label: "Institutional intelligence", icon: "chart", items: [{ label: "Admissions", to: "/admin/intel/admissions", icon: "student" }, { label: "Academic", to: "/admin/intel/academic", icon: "book" }, { label: "Examination", to: "/admin/intel/exams", icon: "exam" }, { label: "Fees and Collections", to: "/admin/intel/fees", icon: "wallet" }, { label: "Budget", to: "/admin/budget", icon: "chart" }, { label: "Ranking and Accreditation", to: "/admin/rankings", icon: "trophy" }] }
  ];
}
function title(t) {
  if (t.startsWith("/admin/chair/brief")) return "Chairman\u2019s Cockpit / Classic daily brief";
  const p = t.split("/")[3];
  const base = PAGES[p] || "Chairman";
  if (t.split("/")[4]) {
    if (p === "decisions") {
      const d = ST.decisions.find((x) => x.id === t.split("/")[4]);
      return `${base} / ${d ? d.kind : "Decision"}`;
    }
    if (p === "tasks") {
      const k = ST.tasks.find((x) => x.id === t.split("/")[4]);
      return `${base} / ${k ? k.agent : "Task"}`;
    }
  }
  return base;
}
startTicker();
// Data and pieces the compact cockpit (Cockpit.tsx) builds on
const parts = { matchGoal, mergeGoal, sendOut, SC_METRICS, scoreRows, goalProgress, research, routeTo, DECISION_HOME, AskDrawer, Toaster, useGo, goalStatus, fmtGoal, PILLARS, GoalDetail, Drawer, ObjectiveProposal, proposeObjective, setST, logAct, finance, BUDGET_HEADS, INST, Bars, DataTable, useST, INSTM, kpis, brief, changes, attention, ATT_CATS, PAST_DECISIONS, scoreInsights, STATUS, REPORT_DATE, agg, fmt, Frame, AttentionItem, Scorecard, EvidenceDrawer, openAsk, createTask, resetDemo, toast };
const CH_EXPORTS = { Home, Route, nav, title, parts, _state: () => ST, _reset: resetDemo };

return CH_EXPORTS;}

