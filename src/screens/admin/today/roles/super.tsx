/* eslint-disable @typescript-eslint/no-explicit-any */
import { EXAM_FACTS } from '@/data/admin/examFacts';
import { STATUTORY } from '@/data/admin/institutionOps.sample';
import { RETENTION_TARGET } from '@/data/shared/retentionJourney';
import { ADMIN_ROLES, type AdminRole } from '@/screens/admin/adminRole';
import { savedViewsTab } from './common';
import { chairParts } from '@/screens/admin/chair/chairApi';
import { fy28Decision } from '@/screens/admin/journeys/budget/fy28';
import { priorityStateNow } from '@/screens/admin/priorities/priorityStore';
import { daysUntil, nirfKu } from '@/screens/admin/proactive/metrics';
import { NIRF_NOW } from '@/screens/admin/rankings/nirfNow';
import { nirfScoreNow } from '@/screens/admin/rankings/rankingModel';
import { fmtTarget, TARGETS, targetsNow, waitingFor } from '@/screens/admin/targets/targetStore';
import type { BriefCard, BriefItem, KpiDef, ReportDef, TodayConfig, UserState } from '@/screens/shared/today/types';
import { follows } from '@/store/follows';
import { history, monthLabel } from '@/store/history';
import { agg, atRisk, cr, instName, instsOf, isCampus, light, n, nirfOf, naacOf, pct, placement, UPDATED, placementGoalNow } from '../vcData';
import { VC_SCOPES, vcToday } from './vc';

/**
 * The Chairman's Today, embedded in his Cockpit (Rubina, Dec 2026: the Cockpit is enhanced, not replaced; his Home stays
 * KAI home only). Reuses the Vice-Chancellor's KPIs, reports, AI report metrics, Ask answers and search (one source per
 * number) and adds the Chairman's own: Rubina's four cockpit measures, word for word, opening her evidence drawer; the
 * targets chain (owner → Vice-Chancellor → Chairman) and the operating surplus by institution as reports; and a brief
 * built from his priorities, follows, the changes since the board review, History and the statutory calendar.
 * The cockpit's own lists (attention, decisions, scorecard tabs) stay in the cockpit around the engine.
 */
export type SuperHost = {
  /** Open Rubina's evidence drawer for a cockpit measure ('enrolment', 'surplus', 'collections', 'nirf', …) */
  openEvidence?: (metric: string) => void;
};

const P = () => chairParts();
const R = {
  admissions: '/admin/intel/admissions',
  finance: '/admin/chair/finance',
  fees: '/admin/intel/fees',
  rankings: '/admin/rankings',
  academic: '/admin/intel/academic',
  outcomes: '/admin/explore/domain/graduate-outcomes',
  exams: '/admin/intel/exams',
  budget: '/admin/budget',
  priorities: '/admin/priorities',
  following: '/admin/following',
  history: '/admin/history',
  decisions: '/admin/assigned?tab=decisions',
};
const instNote = (s: string) => (isCampus(s) ? 'Ken42 University figure (not split by campus)' : undefined);
const sign = (x: number, d = 1) => `${x >= 0 ? '+' : '−'}${Math.abs(x).toFixed(d)}`;

/* ── Rubina's cockpit measures (her labels), now with target, progress, traffic light and source ── */
function chairKpis(host: SuperHost): KpiDef[] {
  const open = (metric: string) => (host.openEvidence ? () => host.openEvidence!(metric) : undefined);
  return [
    {
      id: 'ch-enrolment',
      label: 'Enrolment against target',
      icon: 'student',
      pillar: 'Admissions & Enrolment',
      subtitle: 'AY 2026-27 intake against the approved plan, and active students',
      open: open('enrolment'),
      get: (s) => {
        const a = agg(s);
        const plan = s === 'group' ? targetsNow().intake.value : a.intakeTarget;
        const p = (a.intake / plan) * 100;
        return { value: pct(p), change: `${sign(((a.students - a.studentsPrev) / a.studentsPrev) * 100)}% students YoY`, changeTone: a.students >= a.studentsPrev ? 'success' : 'danger', target: `${n(a.intake)} admitted of ${n(plan)} planned · target 100% of plan`, progress: p, light: light(p, 100, 95), source: 'Ken42 student records and admissions CRM', updated: UPDATED, to: R.admissions };
      },
    },
    {
      id: 'ch-surplus',
      label: 'Operating surplus against budget',
      icon: 'wallet',
      pillar: 'Finance & Budgets',
      subtitle: 'FY 2026-27 forecast surplus and margin against the budget',
      open: open('surplus'),
      get: (s) => {
        const f = P().finance(s);
        const prog = f.surplusBudget > 0 ? (f.surplusForecast / f.surplusBudget) * 100 : f.surplusVar >= 0 ? 100 : 0;
        return { value: cr(f.surplusForecast, 1), change: `${f.surplusVar >= 0 ? '+' : '−'}₹${Math.abs(f.surplusVar).toFixed(2)} Cr vs budget`, changeTone: f.surplusVar >= 0 ? 'success' : 'danger', target: `Budget ${cr(f.surplusBudget, 1)} · ${pct(f.marginForecast)} margin forecast`, progress: Math.max(0, prog), light: f.surplusVar >= 0 ? 'green' : prog >= 90 ? 'amber' : 'red', source: 'Finance ledger (Tally, illustrative) · Finance income forecast', updated: UPDATED, to: R.finance, scopeNote: instNote(s) };
      },
    },
    {
      id: 'ch-collections',
      label: 'Fee collections against amounts due',
      icon: 'bank',
      pillar: 'Finance & Budgets',
      subtitle: 'Collected against fees fallen due, against the approved target',
      open: open('collections'),
      get: (s) => {
        const a = agg(s);
        const t = targetsNow().collection.value;
        return { value: pct(a.collRate), change: `${sign(a.collRate - a.collPrev)} pts vs last year`, changeTone: a.collRate >= a.collPrev ? 'success' : 'danger', target: `${cr(a.collected)} of ${cr(a.due)} fallen due · ${cr(a.overdue)} overdue · target ${t}% by 31 Mar`, progress: (a.collRate / t) * 100, light: a.collRate >= 92 ? 'green' : a.collRate >= 88 ? 'amber' : 'red', source: 'Ken42 fee module', updated: UPDATED, to: R.fees };
      },
    },
    {
      id: 'ch-reputation',
      label: 'Rankings and accreditation',
      icon: 'trophy',
      pillar: 'Rankings & Compliance',
      subtitle: 'KAI estimate of the NIRF score against the top-10 goal, and NAAC',
      open: open('nirf'),
      get: (s) => {
        const nf = nirfOf(s);
        const nc = naacOf(s);
        if (!nf.goal) return { value: 'Not ranked', change: 'Not in NIRF yet', changeTone: 'neutral', target: `NAAC: ${nc.grade} · ${nc.cycle}`, progress: 0, light: 'amber', source: 'Ranking and Accreditation workspace', updated: UPDATED, to: R.rankings };
        return { value: `${nf.today}`, change: `${sign(nf.today - (nf.last ?? nf.today))} score vs NIRF 2025`, changeTone: nf.today >= (nf.last ?? nf.today) ? 'success' : 'danger', target: `NIRF score · predicted ${nf.predicted} · ${nf.goalLabel} needs ${nf.goal} · NAAC ${nc.grade} → A+`, progress: (nf.today / nf.goal) * 100, light: nf.today >= nf.goal ? 'green' : 'amber', source: 'Ranking and Accreditation workspace · KAI estimate (not an official score)', updated: UPDATED, to: R.rankings, scopeNote: s === 'group' ? instName(instsOf(s)[0]) : instNote(s) };
      },
    },
    // Her supporting measures (in the cockpit data, not shown on her strip): in the catalog
    {
      id: 'ch-retention',
      label: 'Retention (1st→2nd year)',
      icon: 'users',
      pillar: 'Students at Risk & Academics',
      subtitle: 'Students from the 2025 intake still enrolled in year two',
      open: open('retention'),
      get: (s) => {
        const a = agg(s);
        const t = targetsNow().retention.value;
        return { value: pct(a.retention), change: `${sign(a.retention - a.retentionPrev)} pts`, changeTone: a.retention >= a.retentionPrev ? 'success' : 'danger', target: `Target ${t}% · ${atRisk(s).total} students flagged by KAI`, progress: (a.retention / t) * 100, light: a.retention >= t ? 'green' : a.retention >= t - 2 ? 'amber' : 'red', source: 'Ken42 student records', updated: UPDATED, to: '/admin/retention' };
      },
    },
    {
      id: 'ch-progression',
      label: 'Progression without backlog',
      icon: 'chart',
      pillar: 'Students at Risk & Academics',
      subtitle: 'Students moving to the next year with no pending courses',
      open: open('progression'),
      get: (s) => {
        const a = agg(s);
        return { value: pct(a.progression), change: `${sign(a.progression - a.progressionPrev)} pts`, changeTone: a.progression >= a.progressionPrev ? 'success' : 'danger', target: 'Target 85%', progress: (a.progression / 85) * 100, light: light(a.progression, 85, 80), source: 'Examination results', updated: UPDATED, to: R.academic };
      },
    },
    {
      id: 'ch-pass',
      label: 'End-semester pass rate',
      icon: 'exam',
      pillar: 'Students at Risk & Academics',
      subtitle: 'Students passing every end-semester paper, last published cycle',
      open: open('pass'),
      get: (s) => {
        const a = agg(s);
        const t = targetsNow().pass.value;
        return { value: pct(a.pass), change: `${sign(a.pass - a.passPrev)} pts`, changeTone: a.pass >= a.passPrev ? 'success' : 'danger', target: `Target ${t}%`, progress: (a.pass / t) * 100, light: a.pass >= t ? 'green' : a.pass >= t * 0.95 ? 'amber' : 'red', source: 'Examination results', updated: UPDATED, to: R.exams };
      },
    },
  ];
}

/* ── Chairman reports: the targets chain and the surplus by institution ── */
const STATUS_LABEL: Record<string, string> = { approved: 'Approved', proposed: 'With the Vice-Chancellor', withChairman: 'Waiting for you', returned: 'Returned to owner' };
function chairReports(): ReportDef[] {
  return [
    {
      id: 'ch-targets',
      title: 'Approved targets',
      pillar: 'Governance & Grievances',
      subtitle: 'Each target against today, and where proposed changes are (owner → Vice-Chancellor → Chairman)',
      defaultSpan: 2,
      get: () => {
        const tst = targetsNow();
        const rows = TARGETS.map((t) => {
          const now = t.now();
          const e = tst[t.id];
          return { t, now, e, pctv: (now / e.value) * 100 };
        });
        const waiting = rows.filter((r) => r.e.status === 'withChairman').length;
        return {
          sub: 'Set by their owners, reviewed by the Vice-Chancellor, approved by you',
          pill: waiting ? { text: `${waiting} waiting for you`, tone: 'warning' } : { text: 'All approved', tone: 'success' },
          summary: `${rows.filter((r) => r.now >= r.e.value).length} of ${rows.length} targets met today${waiting ? `; ${waiting} proposed change${waiting > 1 ? 's wait' : ' waits'} for your approval` : ''}.`,
          table: { columns: ['Target', 'Now', 'Target', 'Owner', 'Status'], rows: rows.map((r) => [r.t.label, fmtTarget(r.t.id, r.now), fmtTarget(r.t.id, r.e.value), r.t.ownerName.split(',')[0], STATUS_LABEL[r.e.status] ?? r.e.status]), rowTo: rows.map((r) => r.t.module) },
          visual: { kind: 'progress', items: rows.map((r) => ({ label: r.t.label, display: `${fmtTarget(r.t.id, r.now)} of ${fmtTarget(r.t.id, r.e.value)}`, pct: Math.min(100, r.pctv), light: r.now >= r.e.value ? 'green' : r.pctv >= 95 ? 'amber' : 'red', note: r.e.status !== 'approved' ? STATUS_LABEL[r.e.status] : undefined, pill: r.e.status === 'withChairman' ? 'Approve' : undefined, to: r.t.module })) },
          to: R.decisions,
          source: 'Targets (Admissions, Finance, Academics, Rankings) · approval log',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'ch-surplus-inst',
      title: 'Operating surplus by institution',
      pillar: 'Finance & Budgets',
      subtitle: 'FY 2026-27 forecast against budget, income from the Finance Head’s forecast',
      defaultSpan: 2,
      get: (s) => {
        const ids = instsOf(s);
        const rows = ids.map((i) => ({ i, f: P().finance(i) }));
        const g = P().finance(s);
        return {
          sub: `${cr(g.surplusForecast, 1)} forecast against ${cr(g.surplusBudget, 1)} budget`,
          pill: { text: `${g.surplusVar >= 0 ? '+' : '−'}₹${Math.abs(g.surplusVar).toFixed(2)} Cr`, tone: g.surplusVar >= 0 ? 'success' : 'danger' },
          summary: `${rows.filter((r) => r.f.surplusVar < 0).map((r) => instName(r.i)).join(' and ') || 'No institution'} ${rows.filter((r) => r.f.surplusVar < 0).length === 1 ? 'is' : 'are'} behind the surplus budget.`,
          table: { columns: ['Institution', 'Revenue (fc)', 'Surplus (fc)', 'Budget', 'Variance'], rows: rows.map((r) => [instName(r.i), cr(r.f.revForecast, 1), cr(r.f.surplusForecast, 1), cr(r.f.surplusBudget, 1), `${r.f.surplusVar >= 0 ? '+' : '−'}₹${Math.abs(r.f.surplusVar).toFixed(2)} Cr`]), rowTo: rows.map(() => R.finance) },
          visual: { kind: 'hbars', items: rows.map((r) => ({ label: instName(r.i), value: Math.abs(r.f.surplusVar), display: `${r.f.surplusVar >= 0 ? '+' : '−'}₹${Math.abs(r.f.surplusVar).toFixed(2)} Cr vs budget`, tone: r.f.surplusVar >= 0 ? undefined : 'danger', to: R.finance })) },
          to: R.finance,
          source: 'Finance ledger (Tally, illustrative) · Finance income forecast',
          updated: UPDATED,
        };
      },
    },
  ];
}

/* ── Leadership brief: priorities, followed topics, changes since the board review, recent updates, upcoming ── */
const CHANGE_TO: Record<string, string> = { group: R.finance, onl: R.fees, ku: R.rankings };
const inScope = (inst: string, s: string) => s === 'group' || inst === 'group' || inst === s || (isCampus(s) && inst === 'ku');
function brief(scope: string, user: UserState): BriefCard[] {
  const tst = targetsNow();
  const mine = new Set(waitingFor('super').map((t) => t.id));
  const engineTitles = new Set([...user.priorities.map((p) => p.title), ...user.following.map((f) => f.title)]);
  const targets: BriefItem[] = TARGETS.map((t) => {
    const now = t.now();
    const e = tst[t.id];
    return { id: `t-${t.id}`, title: t.label, pill: `Target ${fmtTarget(t.id, e.value)}`, sub: `Now ${fmtTarget(t.id, now)} · ${t.ownerName.split(',')[0]}${e.status !== 'approved' ? ` · ${STATUS_LABEL[e.status]}` : ''}`, tone: now >= e.value ? ('success' as const) : ('warning' as const), to: t.module, action: mine.has(t.id) ? { label: 'Approve or return', to: t.module } : { label: 'Open', to: t.module } };
  }).sort((a, b) => Number(mine.has(b.id.slice(2) as any)) - Number(mine.has(a.id.slice(2) as any)));
  const manual: BriefItem[] = priorityStateNow()
    .manual.filter((m) => !engineTitles.has(m.title))
    .map((m) => ({ id: `m-${m.id}`, title: m.title, pill: m.category, sub: `${m.owner.split(',')[0]}${m.targetText ? ` · target ${m.targetText}` : ''}`, to: `/admin/priorities/${m.id}`, action: { label: 'Open priority', to: `/admin/priorities/${m.id}` } }));
  const followed: BriefItem[] = follows
    .active('super')
    .filter((f) => !engineTitles.has(f.title))
    .sort((a, b) => Number(b.pinnedToToday) - Number(a.pinnedToToday))
    .map((f) => ({ id: `fl-${f.id}`, title: f.title, tag: f.pinnedToToday ? 'Pinned' : f.subjectType, sub: f.latestSignal ?? f.why ?? 'Following', to: f.targetRoute, action: f.targetRoute ? { label: 'Investigate', to: f.targetRoute } : undefined }));
  const p = placement('ku');
  const seedFollow: BriefItem[] = [
    { id: 'f-nirf', title: 'NIRF score · Ken42 University', tag: 'Rankings', sub: `NIRF ${NIRF_NOW.rank} (score ${nirfScoreNow()}, estimate); top 10 needs ${NIRF_NOW.goal}`, to: R.rankings, action: { label: 'Open rankings', to: R.rankings } },
    { id: 'f-ret', title: `Retention to ${RETENTION_TARGET}%`, tag: 'Journey', sub: `Now ${pct(agg(scope).retention)}; ${atRisk(scope).total} students flagged`, to: '/admin/retention', action: { label: 'Open journey', to: '/admin/retention' } },
    { id: 'f-place', title: `Placement to ${placementGoalNow().target}%`, tag: 'Journey', sub: `${p.placed} of ${p.finalYear} placed at Ken42 University (${pct(p.pct)})`, to: R.outcomes, action: { label: 'Open placements', to: R.outcomes } },
  ].filter((x) => !followed.some((f) => f.title === x.title));
  const RD = P().REPORT_DATE;
  const since: BriefItem[] = (P().changes() as any[])
    .filter((c) => inScope(c.inst, scope))
    .map((c, i) => ({ id: `ch-${i}`, title: c.text, tag: `${c.d >= 0 ? '▲' : '▼'} ${Math.abs(c.d).toFixed(c.unit === 'students' ? 0 : 1)} ${c.unit}`, sub: `Since the ${RD.lastReview}`, tone: c.bad ? ('danger' as const) : ('success' as const), isNew: i === 0, to: CHANGE_TO[c.inst] ?? R.finance, action: { label: c.bad ? 'Investigate' : 'See evidence', to: CHANGE_TO[c.inst] ?? R.finance } }));
  const recent: BriefItem[] = history.recent('super', 5).map((e) => ({ id: `h-${e.id}`, title: e.title, tag: monthLabel(e.eventDate), sub: e.outcome ? `Outcome: ${e.outcome}` : e.summary, tone: e.outcomeTone, to: e.relatedRoute ?? R.history, action: { label: 'Open in History', to: `${R.history}?q=${encodeURIComponent(e.title)}` } }));
  const fy = fy28Decision() as any;
  const upcoming = [
    ...(fy ? [{ id: 'u-fy28', title: fy.title ?? 'FY 2027-28 budget for approval', sub: 'Consolidated by the Finance Head', due: '2027-01-31', to: fy.link ?? R.decisions }] : []),
    { id: 'u-nirf', title: 'NIRF data file due', sub: 'Ken42 University · Rankings', due: nirfKu().due, to: R.rankings },
    { id: 'u-exams', title: `${EXAM_FACTS.cycle} exams begin`, sub: `${EXAM_FACTS.papersLate} papers still to approve`, due: EXAM_FACTS.startIso, to: R.exams },
    { id: 'u-naac', title: 'NAAC SSR submission', sub: 'Ken42 University', due: '2027-01-30', to: R.rankings },
    ...STATUTORY.filter((x) => inScope(x.campus === 'ku' ? 'ku' : x.campus, scope)).map((x) => ({ id: `u-${x.id}`, title: x.title, sub: x.who, due: x.dueIso, to: R.rankings })),
  ].sort((a, b) => a.due.localeCompare(b.due));
  return [
    { id: 'priorities', title: 'Your priorities', link: { label: 'View all', to: R.priorities }, tabs: [{ id: 'p', label: 'Targets & priorities', items: [...targets, ...manual], empty: 'No priorities yet.' }] },
    { id: 'following', title: 'Following', link: { label: 'Manage', to: R.following }, tabs: [{ id: 'f', label: 'Following', items: [...followed, ...seedFollow], empty: 'Follow a topic from Ask Vedhra or any Follow button.' }, savedViewsTab(ADMIN_ROLES.find((r) => r.key === 'super')!)] },
    {
      id: 'updates',
      title: 'Since last review & updates',
      link: { label: 'History', to: R.history },
      tabs: [
        { id: 'since', label: 'Since last review', items: since, empty: 'No change in this institution since the board review.' },
        { id: 'recent', label: 'Recent updates', items: recent, empty: 'No recorded decisions yet.' },
        { id: 'upcoming', label: 'Upcoming', items: upcoming.map((u) => ({ id: u.id, title: u.title, sub: u.sub, tag: `In ${daysUntil(u.due)} days`, to: u.to, action: { label: 'Prepare', to: u.to } })) },
      ],
    },
  ];
}

/** Ids of the Vice-Chancellor's reports the Chairman does not get: his own cockpit lists already show them */
const NOT_FOR_CHAIR = new Set(['decisions', 'exceptions']);

export function superToday(role: AdminRole, extra: Partial<TodayConfig> = {}, host: SuperHost = {}): TodayConfig {
  const vc = vcToday(role);
  const d = new Date();
  return {
    ...vc,
    userId: role.key,
    firstName: role.name.replace(/^(Dr|Prof|Mr|Ms|Mrs)\.\s*/, '').split(' ')[0],
    dateLine: `${d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} · Ken42 Group · 3 institutions`,
    scopes: VC_SCOPES,
    defaultScope: 'group',
    kpis: [...chairKpis(host), ...vc.kpis],
    defaultKpis: ['ch-enrolment', 'ch-surplus', 'ch-collections', 'ch-reputation', 'students-at-risk', 'placements', 'research-grants', 'faculty-strength'],
    reports: [...chairReports(), ...vc.reports.filter((r) => !NOT_FOR_CHAIR.has(r.id))],
    defaultReports: ['ch-targets', 'ch-surplus-inst', 'students-at-risk', 'budget-utilization', 'placements', 'fee-collection', 'research-grants', 'infra-projects', 'compliance-calendar'],
    brief,
    labels: { pulse: 'Group performance', board: 'Cockpit' },
    ...extra,
  };
}
