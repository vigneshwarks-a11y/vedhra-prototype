/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Toast } from '@/components/controls';
import { CHANGES, INTEL } from '@/data/admin/brief.sample';
import { HEADS } from '@/data/admin/budget.sample';
import { EXAM_FACTS } from '@/data/admin/examFacts';
import { ADM_FUNNEL, HISTORY, INSTX } from '@/data/admin/group.sample';
import { CAPITAL_PROJECTS, SCHOLARSHIP_SOURCE, STATUTORY } from '@/data/admin/institutionOps.sample';
import { OVER90_CR } from '@/data/admin/intel.sample';
import { CAUSE_GROUPS, RETENTION_TARGET } from '@/data/shared/retentionJourney';
import type { AdminRole } from '@/screens/admin/adminRole';
import { awaitingMe, briefFor, getBriefState, impactLabel, SUPPORT } from '@/screens/admin/brief/briefStore';
import { ApprovalRow, SupportSummary } from '@/screens/admin/brief/briefWidgets';
import { PUB_TARGET } from '@/screens/admin/journeys/ranking/researchData';
import { daysUntil, nirfKu } from '@/screens/admin/proactive/metrics';
import { NIRF_NOW } from '@/screens/admin/rankings/nirfNow';
import { nirfScoreNow } from '@/screens/admin/rankings/rankingModel';
import { fmtTarget, TARGETS, targetsNow, waitingFor } from '@/screens/admin/targets/targetStore';
import type { AskRule, BriefCard, Dimension, KpiDef, MetricDef, ReportDef, Scope, TodayConfig } from '@/screens/shared/today/types';
import { agg, atRisk, campusesOf, campusName, cr, faculty, hostels, instName, instsOf, isCampus, light, n, naacOf, nirfOf, pct, placement, research, scholarships, SCHOLARSHIP_PERIODS, UPDATED, placementGoalNow } from '../vcData';
import tb from '@/components/table.module.css';
import { heldBy } from '@/screens/admin/assign/assignStore';
import { adminHooks, alertsReport, followedItems, savedViewsTab } from './common';
import { history } from '@/store/history';

/**
 * Vice-Chancellor's Today (Rubina's VC prototype, Dec 2026), with this app's data. Every figure reads an existing
 * source (group data via the cockpit's aggregates, Budgeting, targets, retention journey, placement, rankings, the
 * brief) so Today, the cockpit and the modules agree. Drill-downs open the existing modules.
 * Everything the old VC Overview showed is here: KAI decisions (Decisions waiting for you), Intelligence at a glance
 * (Avg attendance, Exam readiness and Fee collection cards), Awaiting your approval (Approvals & grievances, with
 * Approve and Return) and Questions to KAI and the help desk (catalog report), plus "since last brief" in the brief.
 */

export const VC_SCOPES: Scope[] = [
  { id: 'group', label: 'Entire group', words: ['entire group', 'whole group', 'group', 'all institutions', 'across institutions', 'overall'] },
  { id: 'ku', label: 'Ken42 University', words: ['ken42 university', 'the university'] },
  { id: 'ku-blr', label: 'Ken42 University · Bengaluru', words: ['bengaluru', 'bangalore', 'blr'] },
  { id: 'ku-pune', label: 'Ken42 University · Pune', words: ['pune'] },
  { id: 'sod', label: 'School of Design', words: ['school of design', 'design school', 'sod'] },
  { id: 'onl', label: 'Ken42 Online', words: ['ken42 online', 'online'] },
];
const scopeLabel = (s: string) => VC_SCOPES.find((x) => x.id === s)?.label ?? s;
const campusNote = (s: string) => (isCampus(s) ? 'Ken42 University figure (not split by campus)' : undefined);
const kuOnly = (s: string) => (s === 'group' || s === 'ku' ? undefined : 'Ken42 University figure');

const R = {
  admissions: '/admin/intel/admissions',
  retention: '/admin/retention',
  academic: '/admin/intel/academic',
  /** Explore · Graduate Outcomes & Placements: placed %, median CTC and offers by campus (VC and Chairman can open it) */
  outcomes: '/admin/explore/domain/graduate-outcomes',
  /** Explore domains holding the same measures: faculty posts, grants and publications; hostels and capital projects */
  facultyQ: '/admin/explore/domain/faculty-quality',
  infra: '/admin/explore/domain/infrastructure',
  exams: '/admin/intel/exams',
  fees: '/admin/intel/fees',
  budget: '/admin/budget',
  rankings: '/admin/rankings',
  faculty: '/admin/people/faculty',
  requests: '/admin/requests',
  decisions: '/admin/assigned?tab=decisions',
  tasks: '/admin/assigned',
};

/** The Students at risk register for a scope: the same early-warning cohort the KPI counts */
const riskTo = (s: string) => `/admin/intel/academic?tab=risk${s === 'group' ? '' : `&inst=${s}`}`;

/* ── KPI cards (University Pulse) ── */
const KPIS: KpiDef[] = [
  {
    id: 'enrolment',
    label: 'Total Enrolment',
    icon: 'users',
    pillar: 'Admissions & Enrolment',
    subtitle: 'Headcount, intake against plan and seat use',
    get: (s) => {
      const a = agg(s);
      const plan = s === 'group' ? targetsNow().intake.value : a.intakeTarget;
      const p = (a.intake / plan) * 100;
      return { value: n(a.students), change: `${a.students >= a.studentsPrev ? '+' : '−'}${Math.abs(((a.students - a.studentsPrev) / a.studentsPrev) * 100).toFixed(1)}% YoY`, changeTone: a.students >= a.studentsPrev ? 'success' : 'danger', target: `${n(a.intake)} of ${n(plan)} planned admitted · ${a.seatUtil.toFixed(0)}% seats filled`, progress: p, light: light(p, 100, 95), source: 'Ken42 SIS · admissions', updated: UPDATED, to: R.academic };
    },
  },
  {
    id: 'students-at-risk',
    label: 'Students at Risk',
    icon: 'alert',
    pillar: 'Students at Risk & Academics',
    subtitle: 'KAI early warning, first-year concentration and the retention target',
    get: (s) => {
      const r = atRisk(s);
      const a = agg(s);
      return { value: n(r.total), change: `${r.byYear[0]} in Year 1`, changeTone: 'danger', target: `${((r.total / a.students) * 100).toFixed(1)}% of students · retention ${pct(a.retention)} (target ${RETENTION_TARGET}%)`, progress: (a.retention / RETENTION_TARGET) * 100, light: a.retention >= RETENTION_TARGET ? 'green' : a.retention >= RETENTION_TARGET - 2 ? 'amber' : 'red', source: 'KAI early warning · retention journey', updated: UPDATED, to: riskTo(s) };
    },
  },
  {
    id: 'placements',
    label: 'Placements',
    icon: 'briefcase',
    pillar: 'Placements & Careers',
    subtitle: 'Final-year placed, offers and median package',
    get: (s) => {
      const p = placement(s);
      return { value: pct(p.pct), change: `${p.pct >= p.prev ? '+' : '−'}${Math.abs(p.pct - p.prev).toFixed(1)} pts vs same week`, changeTone: p.pct >= p.prev ? 'success' : 'danger', target: `${n(p.placed)} of ${n(p.finalYear)} placed · ₹${p.ctc.toFixed(1)} LPA median · goal ${placementGoalNow().target}%`, progress: (p.pct / placementGoalNow().target) * 100, light: light(p.pct, placementGoalNow().target * 0.85, placementGoalNow().target * 0.6), source: 'Placement cell · Ken42 placements', updated: UPDATED, to: R.outcomes };
    },
  },
  {
    id: 'research-grants',
    label: 'Research Grants',
    icon: 'flash',
    pillar: 'Research & Grants',
    subtitle: 'Scopus publications, funded grants and patents',
    get: (s) => {
      const r = research(s);
      return { value: cr(r.grants, 1), change: `${r.grants >= r.grantsPrev ? '+' : '−'}${Math.abs(((r.grants - r.grantsPrev) / r.grantsPrev) * 100).toFixed(0)}% YoY`, changeTone: r.grants >= r.grantsPrev ? 'success' : 'danger', target: `${n(r.pubs)} publications · ${r.patents} patents${instsOf(s).includes('ku') ? ` · target ${PUB_TARGET} (KU)` : ''}`, progress: instsOf(s).includes('ku') ? (r.pubs / PUB_TARGET) * 100 : (r.pubs / Math.max(1, r.pubsPrev)) * 80, light: r.pubs >= r.pubsPrev ? 'green' : 'amber', source: 'Scopus sync · research office', updated: UPDATED, to: R.facultyQ, scopeNote: campusNote(s) };
    },
  },
  {
    id: 'faculty-strength',
    label: 'Faculty Strength',
    icon: 'user',
    pillar: 'Faculty & HR',
    subtitle: 'Filled against sanctioned posts, vacancies and offers',
    get: (s) => {
      const f = faculty(s);
      return { value: `${n(f.filled)} / ${n(f.sanctioned)}`, change: `${f.open} vacant`, changeTone: f.open > 10 ? 'danger' : 'warning', target: `${f.pct.toFixed(0)}% filled · ${f.offers} offers in flight · ${f.attrition.toFixed(1)}% attrition`, progress: f.pct, light: light(f.pct, 95, 90), source: 'HR records · sanctioned posts', updated: UPDATED, to: R.facultyQ, scopeNote: campusNote(s) };
    },
  },
  {
    id: 'fee-collection',
    label: 'Fee Collection',
    icon: 'wallet',
    pillar: 'Finance & Budgets',
    subtitle: 'Collected against amounts due, and overdue',
    get: (s) => {
      const a = agg(s);
      const t = targetsNow().collection.value;
      return { value: cr(a.collected), change: `${cr(a.overdue)} overdue`, changeTone: 'danger', target: `${pct(a.collRate)} of ${cr(a.due)} fallen due (target ${t}%)${s === 'group' ? ` · ${cr(OVER90_CR)} over 90 days` : ''}`, progress: a.collRate, light: light(a.collRate, 92, 88), source: 'Ken42 fee module', updated: UPDATED, to: R.fees };
    },
  },
  {
    id: 'hostels-infra',
    label: 'Hostel Occupancy',
    icon: 'building',
    pillar: 'Infrastructure & Hostels',
    subtitle: 'Beds occupied, waitlist and capital projects',
    get: (s) => {
      const h = hostels(s);
      if (!h.beds) return null;
      const risky = CAPITAL_PROJECTS.filter((p) => campusesOf(s).includes(p.campus) && p.status !== 'On track').length;
      return { value: pct(h.pct), change: risky ? `${risky} project${risky > 1 ? 's' : ''} to watch` : 'Projects on track', changeTone: risky ? 'warning' : 'success', target: `${n(h.occupied)} of ${n(h.beds)} beds occupied · ${h.waitlist} waitlisted`, progress: h.pct, light: h.pct > 96 || risky ? 'amber' : 'green', source: 'Hostel office · estates', updated: UPDATED, stale: true, to: R.infra };
    },
  },
  {
    id: 'rankings-nba',
    label: 'Rankings & Audit',
    icon: 'trophy',
    pillar: 'Rankings & Compliance',
    subtitle: 'NIRF estimate, top-10 gap and NAAC readiness',
    get: (s) => {
      const nf = nirfOf(s);
      const nc = naacOf(s);
      if (!nf.goal) return { value: 'Not ranked', change: 'Not in NIRF yet', changeTone: 'neutral', target: `NAAC: ${nc.grade} · ${nc.cycle}`, progress: 0, light: 'amber', source: 'Rankings · KAI estimate', updated: UPDATED, to: R.rankings };
      const ku = instsOf(s).includes('ku') && s !== 'sod';
      return { value: `NIRF ${ku ? NIRF_NOW.rank : nf.predicted}`, change: ku ? `NAAC SSR in ${daysUntil('2027-01-30')}d` : nc.cycle, changeTone: 'warning', target: `Score ${nf.today} · ${nf.goalLabel} needs ${nf.goal} · NAAC ${nc.grade} → A+`, progress: (nf.today / nf.goal) * 100, light: nf.today >= nf.goal ? 'green' : 'amber', source: 'Rankings · KAI estimate (not an official rank)', updated: UPDATED, to: R.rankings, scopeNote: s === 'group' ? 'Ken42 University' : campusNote(s) };
    },
  },
  {
    id: 'attendance',
    label: 'Avg Attendance',
    icon: 'attendance',
    pillar: 'Students at Risk & Academics',
    subtitle: 'Average attendance against the 75% minimum',
    get: (s) => {
      const a = agg(s);
      const att = (INTEL.admin[0] as any).b.value;
      return { value: pct(a.attendance), change: a.attendance >= 80 ? 'On track' : 'Watch', changeTone: a.attendance >= 80 ? 'success' : 'warning', target: `${s === 'group' || s === 'ku' ? `${att} students needing attention · ` : ''}75% minimum`, progress: a.attendance, light: light(a.attendance, 85, 75), source: 'Attendance register (biometric and class)', updated: UPDATED, to: R.academic };
    },
  },
  {
    id: 'exams',
    label: 'Exam readiness',
    icon: 'exam',
    pillar: 'Students at Risk & Academics',
    subtitle: `Question papers approved and seating for ${EXAM_FACTS.cycle}`,
    get: (s) => {
      const t = INTEL.admin[1] as any;
      const [done, of] = String(t.a.value).split(' of ').map((x: string) => Number(x.replace(/,/g, '')));
      return { value: t.a.value, change: `${t.b.value} seating shortfalls`, changeTone: 'danger', target: `Question papers approved · print by ${EXAM_FACTS.printBy} · exams from ${EXAM_FACTS.start}`, progress: (done / of) * 100, light: 'red', source: 'Examination office', updated: UPDATED, to: R.exams, scopeNote: kuOnly(s) };
    },
  },
  {
    id: 'grievances-sla',
    label: 'Open Grievances',
    icon: 'support',
    pillar: 'Governance & Grievances',
    subtitle: 'Student and staff requests resolved within SLA',
    get: (s) => {
      const sup = SUPPORT('admin');
      const ok = 100 - (sup.pastSla / sup.raised) * 100;
      return { value: n(sup.pending), change: `${sup.escalated} escalated`, changeTone: 'warning', target: `${ok.toFixed(0)}% within SLA · ${sup.pastSla} late replies`, progress: ok, light: light(ok, 97, 90), source: 'Support & Request desk', updated: UPDATED, to: R.requests, scopeNote: kuOnly(s) };
    },
  },
  {
    id: 'budget-use',
    label: 'Budget used',
    icon: 'bank',
    pillar: 'Finance & Budgets',
    subtitle: 'Spent and forecast against the approved budget',
    get: (s) => {
      const a = agg(s);
      return { value: pct(a.budgetUse, 0), change: a.forecast > a.budget ? `${cr(a.forecast - a.budget)} over forecast` : 'Within budget', changeTone: a.forecast > a.budget ? 'danger' : 'success', target: `${cr(a.spent)} spent of ${cr(a.budget)} · forecast ${cr(a.forecast)}`, progress: a.budgetUse, light: a.forecast > a.budget ? 'amber' : 'green', source: 'Budgeting · finance ledger', updated: UPDATED, to: R.budget };
    },
  },
];

/* ── Reports ── */
const CAUSE_COLOR = ['#F59E0B', '#F43F5E', '#0EA5E9', '#173B9B'];
const causes = CAUSE_GROUPS.map((g) => g.cause);

function DecisionsWidget() {
  const list = briefFor(getBriefState(), 'admin').slice(0, 4);
  if (!list.length) return <p className="body-sm text-secondary">Nothing needs you right now.</p>;
  return (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
      {list.map((r) => (
        <li key={r.rec.id} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span className="label-md">{r.view.title}</span>
          <Link to={`/admin/decisions/${r.rec.id}`} className="label-sm" style={{ color: 'var(--text-link, var(--brand-600))', textDecoration: 'none' }}>
            Review · {impactLabel(r.rec, r.value)} →
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ApprovalsWidget({ role }: { role: AdminRole }) {
  const [toast, setToast] = useState<string | null>(null);
  const list = awaitingMe(getBriefState(), role.id);
  const sup = SUPPORT(role.id);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <p className="label-sm text-tertiary">PENDING APPROVALS · {list.length}</p>
      {list.length ? (
        <table className={tb.table}>
          <tbody>
            {list.map((d) => (
              <ApprovalRow key={`${d.owner}:${d.recId}`} d={d} role={role} onNotice={setToast} />
            ))}
          </tbody>
        </table>
      ) : (
        <p className="body-sm text-secondary">Nothing waiting for your approval.</p>
      )}
      <p className="label-sm text-tertiary">GRIEVANCES</p>
      <p className="body-sm">
        {sup.pending} waiting for staff · <span className="text-danger">{sup.pastSla} late replies</span> · {sup.escalated} sent up to admin today ·{' '}
        <Link to={R.requests}>Open Support & Request →</Link>
      </p>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}

const pctOf = (a: number, b: number) => (b ? (a / b) * 100 : 0);

function reports(role: AdminRole): ReportDef[] {
  return [
    {
      id: 'decisions',
      title: 'Decisions waiting for you',
      pillar: 'Governance & Grievances',
      subtitle: 'KAI recommendations ranked by impact, urgency and confidence',
      defaultSpan: 1,
      get: () => {
        const list = briefFor(getBriefState(), 'admin');
        return {
          sub: list.length ? `${list.length === 1 ? 'One thing needs' : `${list.length} things need`} you today` : 'Nothing needs you right now',
          pill: list.length ? { text: String(list.length), tone: 'danger' } : undefined,
          summary: `${list.length} KAI recommendations are waiting for your decision.`,
          table: { columns: ['Decision', 'Impact'], rows: list.map((r) => [r.view.title, impactLabel(r.rec, r.value)]), rowTo: list.map((r) => `/admin/decisions/${r.rec.id}`) },
          visual: { kind: 'custom', render: () => <DecisionsWidget /> },
          more: list.length ? { label: `See all decisions (${list.length})`, to: R.decisions } : undefined,
          to: R.decisions,
          source: 'KAI recommendations · Tune my brief',
          updated: 'Ranked 08:00',
        };
      },
    },
    {
      id: 'students-at-risk',
      title: 'Students at risk',
      pillar: 'Students at Risk & Academics',
      subtitle: 'By institution, by cause and by year, with drill-down',
      defaultSpan: 2,
      views: [
        { id: 'inst', label: 'By institution' },
        { id: 'cause', label: 'By cause' },
        { id: 'year', label: 'By year' },
      ],
      get: (s, view) => {
        const r = atRisk(s);
        const table = { columns: ['Campus', 'Total', ...causes.map((c) => c.split(' ')[0])], rows: r.campuses.map((c) => [campusName(c.c), c.total, ...causes.map((k) => c.causes[k] ?? 0)]), rowTo: r.campuses.map(() => R.retention) };
        const base = { sub: `${n(r.total)} students flagged`, summary: `${n(r.total)} students are flagged at risk in ${scopeLabel(s)}; ${r.byYear[0]} are in Year 1 and attendance is the biggest cause (${r.byCause['Attendance falling'] ?? 0}).`, table, to: R.retention, source: 'KAI early warning · retention journey', updated: UPDATED };
        if (view === 'cause') return { ...base, visual: { kind: 'hbars', items: causes.map((c) => ({ label: c, value: r.byCause[c] ?? 0, display: String(r.byCause[c] ?? 0), to: R.retention })) } };
        if (view === 'year') return { ...base, visual: { kind: 'bars', categories: ['Year 1', 'Year 2', 'Year 3', 'Year 4'], series: [{ label: 'Students at risk', values: r.byYear, color: '#F43F5E' }] } };
        return { ...base, visual: { kind: 'bars', stacked: true, categories: r.campuses.map((c) => campusName(c.c)), categoryTo: r.campuses.map(() => R.retention), series: causes.map((k, i) => ({ label: k, values: r.campuses.map((c) => c.causes[k] ?? 0), color: CAUSE_COLOR[i] })) } };
      },
    },
    {
      id: 'budget-utilization',
      title: 'Budget & utilization',
      pillar: 'Finance & Budgets',
      subtitle: 'Approved against spent and forecast, by campus and head',
      defaultSpan: 2,
      get: (s) => {
        const a = agg(s);
        const cs = campusesOf(s);
        return {
          pill: { text: `${a.budgetUse.toFixed(1)}% utilized`, tone: a.forecast > a.budget ? 'warning' : 'success' },
          sub: `${cr(a.spent)} spent of ${cr(a.budget)} approved · forecast ${cr(a.forecast)}`,
          summary: `${cr(a.spent)} spent of ${cr(a.budget)} approved (${a.budgetUse.toFixed(1)}% utilized) across ${scopeLabel(s)}.`,
          table: { columns: ['Campus', 'Approved (₹ Cr)', 'Spent (₹ Cr)', 'Forecast (₹ Cr)'], rows: cs.map((c) => [campusName(c), agg(c).budget.toFixed(2), agg(c).spent.toFixed(2), agg(c).forecast.toFixed(2)]), rowTo: cs.map(() => R.budget) },
          visual: { kind: 'bars', categories: cs.map(campusName), categoryTo: cs.map(() => R.budget), series: [{ label: 'Approved (₹ Cr)', values: cs.map((c) => agg(c).budget), color: '#CBD5E1' }, { label: 'Spent (₹ Cr)', values: cs.map((c) => agg(c).spent), color: '#173B9B' }, { label: 'Forecast (₹ Cr)', values: cs.map((c) => agg(c).forecast), color: '#0EA5E9' }] },
          to: R.budget,
          source: 'Budgeting · finance ledger',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'placements',
      title: 'Placements',
      pillar: 'Placements & Careers',
      subtitle: 'Placed % and median package by campus',
      defaultSpan: 2,
      get: (s) => {
        const p = placement(s);
        return {
          pill: p.offers ? { text: `${n(p.offers)} offers`, tone: 'info' } : undefined,
          sub: `${n(p.placed)} of ${n(p.finalYear)} final-year students placed`,
          summary: `${pct(p.pct)} of final-year students are placed in ${scopeLabel(s)} against the ${placementGoalNow().target}% goal; median CTC ₹${p.ctc.toFixed(1)} LPA.`,
          table: { columns: ['Campus', 'Placed %', 'Placed', 'Median CTC (LPA)'], rows: p.rows.map((r) => [campusName(r.c), pct(r.pct), `${r.placed} of ${r.finalYear}`, r.ctc.toFixed(1)]) },
          visual: { kind: 'bars', categories: p.rows.map((r) => campusName(r.c)), unit: '%', rightUnit: '', series: [{ label: 'Placed %', values: p.rows.map((r) => r.pct), color: '#173B9B' }, { label: 'Median CTC (LPA)', values: p.rows.map((r) => r.ctc), color: '#0EA5E9', axis: 'right' }], max: 100 },
          to: R.outcomes,
          source: 'Placement cell · Ken42 placements',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'exceptions',
      title: 'Needs attention',
      pillar: 'Governance & Grievances',
      subtitle: 'Red and amber exceptions against approved targets',
      defaultSpan: 1,
      get: (s) => {
        const rows: { title: string; sub: string; metric: string; tone: 'danger' | 'warning'; to: string; gap: number }[] = [];
        const cs = campusesOf(s);
        cs.forEach((c) => {
          const a = agg(c);
          if (a.retention < RETENTION_TARGET) rows.push({ title: 'Retention below target', sub: `${campusName(c)} · target ${RETENTION_TARGET}%`, metric: pct(a.retention), tone: a.retention < RETENTION_TARGET - 3 ? 'danger' : 'warning', to: R.retention, gap: RETENTION_TARGET - a.retention });
          if (a.collRate < 88) rows.push({ title: 'Fee collection below 88%', sub: `${campusName(c)} · ${cr(a.overdue)} overdue`, metric: pct(a.collRate), tone: 'danger', to: R.fees, gap: 92 - a.collRate });
          if (a.intake / a.intakeTarget < 0.95) rows.push({ title: 'Intake behind plan', sub: `${campusName(c)} · ${a.intake} of ${a.intakeTarget}`, metric: pct((a.intake / a.intakeTarget) * 100, 0), tone: 'warning', to: R.admissions, gap: 100 - (a.intake / a.intakeTarget) * 100 });
        });
        CAPITAL_PROJECTS.filter((p) => cs.includes(p.campus) && p.status === 'At risk').forEach((p) => rows.push({ title: `${p.name} at risk`, sub: `${campusName(p.campus)} · ${p.note}`, metric: `${p.pct}%`, tone: 'danger', to: R.budget, gap: 20 }));
        rows.sort((a, b) => (a.tone === b.tone ? b.gap - a.gap : a.tone === 'danger' ? -1 : 1));
        return {
          pill: { text: String(rows.length), tone: rows.length ? 'danger' : 'success' },
          summary: rows.length ? `${rows.length} exceptions in ${scopeLabel(s)}; the largest is ${rows[0].title.toLowerCase()} at ${rows[0].sub.split(' · ')[0]}.` : 'No exceptions against targets.',
          table: { columns: ['Exception', 'Where', 'Now'], rows: rows.map((r) => [r.title, r.sub, r.metric]), rowTo: rows.map((r) => r.to) },
          visual: { kind: 'list', items: rows.slice(0, 4).map((r) => ({ title: r.title, sub: r.sub, metric: r.metric, tone: r.tone, to: r.to })) },
          more: rows.length > 4 ? { label: `View all ${rows.length}`, to: R.tasks } : undefined,
          source: 'Targets · group data',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'fee-collection',
      title: 'Fee collection',
      pillar: 'Finance & Budgets',
      subtitle: 'Collected against due and overdue by campus',
      defaultSpan: 1,
      get: (s) => {
        const cs = campusesOf(s);
        const a = agg(s);
        return {
          summary: `${pct(a.collRate)} of fees that have fallen due are collected in ${scopeLabel(s)}; ${cr(a.overdue)} is overdue.`,
          table: { columns: ['Campus', 'Collected %', 'Overdue'], rows: cs.map((c) => [campusName(c), pct(agg(c).collRate), cr(agg(c).overdue)]), rowTo: cs.map(() => R.fees) },
          visual: { kind: 'progress', items: cs.map((c) => ({ label: campusName(c), display: pct(agg(c).collRate, 0), pct: agg(c).collRate, light: light(agg(c).collRate, 90, 85), note: `Dues ${cr(agg(c).overdue)}`, to: R.fees })) },
          to: R.fees,
          source: 'Ken42 fee module',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'research-grants',
      title: 'Research & grants',
      pillar: 'Research & Grants',
      subtitle: 'Publications, grants (₹ Cr) and patents by institution',
      defaultSpan: 2,
      get: (s) => {
        const ids = instsOf(s);
        const rs = ids.map((i) => (INSTX as any)[i].research);
        return {
          sub: isCampus(s) ? 'Ken42 University figures (not split by campus)' : undefined,
          summary: `${n(rs.reduce((x: number, r: any) => x + r.pubs, 0))} Scopus publications and ${cr(rs.reduce((x: number, r: any) => x + r.grants, 0), 1)} in grants in the last 12 months.`,
          table: { columns: ['Institution', 'Publications', 'Last year', 'Grants (₹ Cr)', 'Patents'], rows: ids.map((i, k) => [instName(i), rs[k].pubs, rs[k].pubsPrev, rs[k].grants, rs[k].patents]), rowTo: ids.map(() => R.rankings) },
          visual: { kind: 'bars', categories: ids.map(instName), series: [{ label: 'Scopus pubs', values: rs.map((r: any) => r.pubs), color: '#136DEC' }, { label: 'Last year', values: rs.map((r: any) => r.pubsPrev), color: '#CBD5E1' }, { label: 'Grants (₹ Cr)', values: rs.map((r: any) => r.grants), color: '#10B981', axis: 'right' }] },
          to: R.rankings,
          source: 'Scopus sync · research office',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'infra-projects',
      title: 'Capital projects',
      pillar: 'Infrastructure & Hostels',
      subtitle: 'Completion, spend against budget and status',
      defaultSpan: 1,
      get: (s) => {
        const ps = CAPITAL_PROJECTS.filter((p) => campusesOf(s).includes(p.campus));
        if (!ps.length) return null;
        return {
          summary: `${ps.length} capital projects; ${ps.filter((p) => p.status !== 'On track').length} need watching.`,
          table: { columns: ['Project', 'Done', 'Spent / budget', 'Due'], rows: ps.map((p) => [p.name, `${p.pct}%`, `₹${p.spent} / ${p.budget} Cr`, p.due]), rowTo: ps.map(() => R.budget) },
          visual: { kind: 'progress', items: ps.map((p) => ({ label: p.name, pill: p.status, display: `${p.pct}%`, pct: p.pct, light: p.status === 'At risk' ? 'red' : p.status === 'Watch' ? 'amber' : 'green', note: `₹${p.spent} / ${p.budget} Cr · ${p.due}`, to: R.budget })) },
          to: R.budget,
          source: 'Estates · Budgeting capital heads',
          updated: UPDATED,
          stale: true,
        };
      },
    },
    {
      id: 'compliance-calendar',
      title: 'Statutory audits',
      pillar: 'Rankings & Compliance',
      subtitle: 'NAAC, NIRF, AICTE, COA and UGC-DEB deadlines',
      defaultSpan: 1,
      get: (s) => {
        const insts = instsOf(s);
        const nk = nirfKu();
        const items = [
          ...(insts.includes('ku') ? [{ title: 'NIRF data file', sub: `Ken42 University · NIRF ${NIRF_NOW.rank} (score ${nirfScoreNow()}, estimate)`, due: nk.due }, { title: 'NAAC SSR submission', sub: `Ken42 University · ${naacOf('ku').grade} → A+`, due: '2027-01-30' }] : []),
          ...STATUTORY.filter((x) => insts.includes(x.campus === 'ku' ? 'ku' : x.campus)).map((x) => ({ title: x.title, sub: x.who, due: x.dueIso })),
        ].sort((a, b) => a.due.localeCompare(b.due));
        if (!items.length) return null;
        return {
          summary: `${items.length} statutory deadlines; the next is ${items[0].title} in ${daysUntil(items[0].due)} days.`,
          table: { columns: ['Deadline', 'Owner', 'Due'], rows: items.map((i) => [i.title, i.sub, `In ${daysUntil(i.due)} days`]), rowTo: items.map(() => R.rankings) },
          visual: { kind: 'list', items: items.slice(0, 4).map((i) => ({ title: i.title, sub: i.sub, metric: `In ${daysUntil(i.due)} days`, tone: daysUntil(i.due) <= 30 ? 'danger' : daysUntil(i.due) <= 60 ? 'warning' : 'success', to: R.rankings })) },
          more: items.length > 4 ? { label: `View all ${items.length}`, to: R.rankings } : undefined,
          to: R.rankings,
          source: 'Rankings · compliance calendar',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'approvals',
      title: 'Approvals & grievances',
      pillar: 'Governance & Grievances',
      subtitle: 'Decisions sent up to you (Approve or Return) and open grievances',
      defaultSpan: 2,
      get: () => {
        const list = awaitingMe(getBriefState(), role.id);
        const sup = SUPPORT(role.id);
        return {
          pill: list.length ? { text: `${list.length} pending`, tone: 'warning' } : undefined,
          summary: `${list.length} approvals wait for you; ${sup.pending} grievances wait for staff and ${sup.pastSla} replies are late.`,
          table: { columns: ['Item', 'Count'], rows: [['Pending approvals', list.length], ['Waiting for staff', sup.pending], ['Late replies', sup.pastSla], ['Sent up to admin today', sup.escalated]] },
          visual: { kind: 'custom', render: () => <ApprovalsWidget role={role} /> },
          to: R.decisions,
          source: 'Decisions · Support & Request desk',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'helpdesk',
      title: 'Questions to KAI and the help desk',
      pillar: 'Governance & Grievances',
      subtitle: 'Last 30 days: raised, answered by KAI, waiting, late and question types',
      defaultSpan: 4,
      defaultHeight: 'tall',
      get: () => {
        const sup = SUPPORT(role.id);
        return {
          sub: 'Last 30 days',
          summary: `${n(sup.raised)} questions raised; KAI answered ${n(sup.answered)} (${Math.round((sup.answered / sup.raised) * 100)}%).`,
          table: { columns: ['Measure', 'Count'], rows: [['Questions raised', sup.raised], ['Answered by KAI', sup.answered], ['Waiting for staff', sup.pending], ['Late replies', sup.pastSla], ['Sent up to admin today', sup.escalated]] },
          visual: { kind: 'custom', render: () => <SupportSummary roleId={role.id} /> },
          to: R.requests,
          source: 'Support & Request desk',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'admissions-funnel',
      title: 'Admissions funnel',
      pillar: 'Admissions & Enrolment',
      subtitle: 'Enquiries → applications → offers → accepted',
      defaultSpan: 2,
      get: (s) => {
        const f = ADM_FUNNEL as any;
        return {
          sub: `${n(f.accepted)} of ${n(f.seats)} seats filled for 2027${s === 'group' || s === 'ku' ? '' : ' · Ken42 University and School of Design'}`,
          summary: `${n(f.enquiries)} enquiries became ${n(f.applications)} applications, ${n(f.offers)} offers and ${n(f.accepted)} acceptances (${f.offerAcceptance}% of offers).`,
          table: { columns: ['Stage', 'Count', 'Conversion'], rows: [['Enquiries', f.enquiries, '—'], ['Applications', f.applications, pct(pctOf(f.applications, f.enquiries), 0)], ['Offers', f.offers, pct(pctOf(f.offers, f.applications), 0)], ['Accepted', f.accepted, pct(f.offerAcceptance, 0)]] },
          visual: { kind: 'funnel', items: [{ label: 'Enquiries', value: f.enquiries, display: n(f.enquiries) }, { label: 'Applications', value: f.applications, display: n(f.applications), conv: pct(pctOf(f.applications, f.enquiries), 0) }, { label: 'Offers', value: f.offers, display: n(f.offers), conv: pct(pctOf(f.offers, f.applications), 0) }, { label: 'Accepted', value: f.accepted, display: n(f.accepted), conv: pct(f.offerAcceptance, 0) }] },
          to: R.admissions,
          source: 'Admissions CRM',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'attendance-pass',
      title: 'Attendance vs pass',
      pillar: 'Students at Risk & Academics',
      subtitle: 'Attendance and end-semester pass rate by campus',
      defaultSpan: 2,
      get: (s) => {
        const cs = campusesOf(s);
        return {
          summary: `Attendance ${pct(agg(s).attendance)} and pass rate ${pct(agg(s).pass)} in ${scopeLabel(s)} (75% attendance minimum).`,
          table: { columns: ['Campus', 'Attendance', 'Pass rate', 'Pass last year'], rows: cs.map((c) => [campusName(c), pct(agg(c).attendance), pct(agg(c).pass), pct(agg(c).passPrev)]), rowTo: cs.map(() => R.academic) },
          visual: { kind: 'bars', categories: cs.map(campusName), unit: '%', max: 100, series: [{ label: 'Attendance %', values: cs.map((c) => agg(c).attendance), color: '#173B9B' }, { label: 'Pass %', values: cs.map((c) => agg(c).pass), color: '#0EA5E9' }] },
          to: R.academic,
          source: 'Attendance register · examination results',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'collections-trend',
      title: 'Collections trend',
      pillar: 'Finance & Budgets',
      subtitle: 'Collection rate over the last five quarters',
      defaultSpan: 2,
      get: () => {
        const h = HISTORY as any;
        return {
          summary: `Group collection rate moved from ${h.collectionRate[0]}% to ${h.collectionRate[h.collectionRate.length - 1]}% over five quarters.`,
          table: { columns: ['Quarter', 'Group %', 'Ken42 Online %'], rows: h.quarters.map((q: string, i: number) => [q, h.collectionRate[i], h.onlineCollectionRate[i]]) },
          visual: { kind: 'line', categories: h.quarters.map((q: string) => q.replace(' (to date)', '')), unit: '%', series: [{ label: 'Group', values: h.collectionRate, color: '#173B9B' }, { label: 'Ken42 Online', values: h.onlineCollectionRate, color: '#0EA5E9' }], threshold: { value: targetsNow().collection.value, label: 'Target' } },
          to: R.fees,
          source: 'Ken42 fee module',
          updated: UPDATED,
        };
      },
    },
  ];
}

/* ── Metrics the AI report builder and Ask can use (each recomputed from the sources above) ── */
const DIMENSIONS: Dimension[] = [
  { id: 'campus', label: 'Campus', words: ['campus', 'campuses', 'location'] },
  { id: 'institution', label: 'Institution', words: ['institution', 'institutions'] },
  { id: 'school', label: 'School', words: ['school', 'schools', 'department', 'departments'] },
  { id: 'scheme', label: 'Scheme', words: ['scheme', 'schemes', 'type of aid'] },
  { id: 'cause', label: 'Cause', words: ['cause', 'causes', 'driver', 'drivers', 'reason'] },
  { id: 'year', label: 'Year of study', words: ['by year', 'year of study', 'cohort'] },
  { id: 'head', label: 'Budget head', words: ['budget head', 'heads', 'head'] },
];
const CUR = ['AY 2026-27'];
const rowsByCampus = (s: string, f: (c: string) => { value: number; display: string; pct?: number; light?: 'green' | 'amber' | 'red'; note?: string; to?: string }) => campusesOf(s).map((c) => ({ label: campusName(c), ...f(c) }));
const byInst = (s: string, f: (i: string) => { value: number; display: string; pct?: number; light?: 'green' | 'amber' | 'red'; note?: string; to?: string }) => instsOf(s).map((i) => ({ label: instName(i), ...f(i) }));

const METRICS: MetricDef[] = [
  {
    id: 'scholarship',
    label: 'Scholarship utilisation',
    pillar: 'Finance & Budgets',
    words: ['scholarship', 'financial aid', 'aid', 'bursar', 'concession', 'fee waiver'],
    dimensions: ['campus', 'scheme', 'institution'],
    defaultDimension: 'campus',
    periods: SCHOLARSHIP_PERIODS,
    defaultVisual: 'bar',
    compute: ({ scope, dimension, period }) => {
      const t = scholarships(scope, period);
      if (!t.rows.length) return null;
      const groups = new Map<string, { a: number; d: number; r: number }>();
      t.rows.forEach((r) => {
        const k = dimension === 'scheme' ? r.scheme : dimension === 'institution' ? instName(r.campus.startsWith('ku') ? 'ku' : r.campus) : campusName(r.campus);
        const g = groups.get(k) ?? { a: 0, d: 0, r: 0 };
        groups.set(k, { a: g.a + r.allocated, d: g.d + r.disbursed, r: g.r + r.recipients });
      });
      return {
        headline: `${cr(t.disbursed)} disbursed`,
        headlineSub: `${t.util.toFixed(0)}% of ${cr(t.allocated)} allocated · ${n(t.recipients)} recipients · ${period}`,
        rows: [...groups.entries()].map(([label, g]) => {
          const u = (g.d / g.a) * 100;
          return { label, value: u, pct: u, display: `${u.toFixed(0)}% · ₹${g.d.toFixed(2)} of ₹${g.a.toFixed(2)} Cr`, light: light(u, 75, 60), note: `${g.r} recipients`, to: R.fees };
        }),
        columns: [DIMENSIONS.find((d) => d.id === dimension)!.label, 'Utilisation · disbursed of allocated'],
        to: R.fees,
        source: SCHOLARSHIP_SOURCE,
        updated: UPDATED,
      };
    },
  },
  {
    id: 'hostel',
    label: 'Hostel occupancy',
    pillar: 'Infrastructure & Hostels',
    words: ['hostel', 'hostels', 'bed', 'beds', 'residence', 'accommodation'],
    dimensions: ['campus'],
    defaultDimension: 'campus',
    periods: CUR,
    defaultVisual: 'progress',
    compute: ({ scope }) => {
      const h = hostels(scope);
      if (!h.beds) return null;
      return { headline: `${pct(h.pct)} occupied`, headlineSub: `${n(h.occupied)} of ${n(h.beds)} beds · ${h.waitlist} waitlisted`, rows: h.rows.map((r) => ({ label: `${campusName(r.campus)} · ${r.blocks}`, value: (r.occupied / r.beds) * 100, pct: (r.occupied / r.beds) * 100, display: `${n(r.occupied)} / ${n(r.beds)} beds`, light: r.occupied / r.beds > 0.96 ? 'red' : r.occupied / r.beds > 0.9 ? 'amber' : 'green', note: r.waitlist ? `Waitlist of ${r.waitlist}` : 'No waitlist' })), columns: ['Hostel', 'Occupied of beds'], source: 'Hostel office · estates', updated: UPDATED, stale: true };
    },
  },
  {
    id: 'faculty',
    label: 'Faculty attrition and hiring',
    pillar: 'Faculty & HR',
    words: ['faculty attrition', 'attrition', 'hiring', 'faculty', 'vacancy', 'vacancies', 'recruitment', 'teachers'],
    dimensions: ['school', 'institution'],
    defaultDimension: 'school',
    periods: CUR,
    defaultVisual: 'progress',
    compute: ({ scope, dimension }) => {
      const f = faculty(scope);
      if (!f.rows.length) return null;
      const rows =
        dimension === 'institution'
          ? instsOf(scope).map((i) => {
              const x = faculty(i);
              return { label: instName(i), value: x.pct, pct: x.pct, display: `${x.open} open · ${x.attrition.toFixed(1)}% attr.`, light: light(x.pct, 95, 90), note: `${x.offers} offers in flight`, to: R.faculty };
            })
          : f.rows.map((r) => ({ label: r.name, value: (r.filled / r.sanctioned) * 100, pct: (r.filled / r.sanctioned) * 100, display: `${r.open} open · ${r.attrition.toFixed(1)}% attr.`, light: light((r.filled / r.sanctioned) * 100, 95, 90), note: `${r.filled} of ${r.sanctioned} posts filled · ${r.offers} offers in flight`, to: R.faculty }));
      return { headline: `${f.open} vacancies`, headlineSub: `${f.attrition.toFixed(1)}% annual attrition · ${f.offers} offers in flight`, rows, columns: [dimension === 'institution' ? 'Institution' : 'School', 'Open posts · attrition'], to: R.faculty, source: 'HR records · sanctioned posts', updated: UPDATED };
    },
  },
  {
    id: 'at-risk',
    label: 'Students at risk',
    pillar: 'Students at Risk & Academics',
    words: ['at risk', 'at-risk', 'student risk', 'early warning', 'dropout', 'drop out', 'risk'],
    dimensions: ['campus', 'cause', 'year'],
    defaultDimension: 'campus',
    periods: CUR,
    defaultVisual: 'bar',
    compute: ({ scope, dimension }) => {
      const r = atRisk(scope);
      if (!r.total) return null;
      const rows = dimension === 'cause' ? causes.map((c) => ({ label: c, value: r.byCause[c] ?? 0, display: String(r.byCause[c] ?? 0), to: R.retention })) : dimension === 'year' ? r.byYear.map((v, i) => ({ label: `Year ${i + 1}`, value: v, display: String(v), to: R.retention })) : r.campuses.map((c) => ({ label: campusName(c.c), value: c.total, display: `${c.total} · ${((c.total / agg(c.c).students) * 100).toFixed(1)}%`, to: R.retention }));
      return { headline: `${r.total} students`, headlineSub: `${((r.total / agg(scope).students) * 100).toFixed(1)}% of ${n(agg(scope).students)} · ${r.byYear[0]} in Year 1`, rows, to: R.retention, source: 'KAI early warning · retention journey', updated: UPDATED };
    },
  },
  {
    id: 'fees',
    label: 'Fee collection',
    pillar: 'Finance & Budgets',
    words: ['fee collection', 'collections', 'collection', 'fees', 'fee', 'overdue', 'dues'],
    dimensions: ['campus', 'institution'],
    defaultDimension: 'campus',
    periods: CUR,
    defaultVisual: 'progress',
    compute: ({ scope, dimension }) => {
      const a = agg(scope);
      const f = (x: any) => ({ value: x.collRate, pct: x.collRate, display: `${pct(x.collRate)} · ${cr(x.overdue)} overdue`, light: light(x.collRate, 92, 88), to: R.fees });
      return { headline: pct(a.collRate), headlineSub: `${cr(a.collected)} of ${cr(a.due)} fallen due · ${cr(a.overdue)} overdue`, rows: dimension === 'institution' ? byInst(scope, (i) => f(agg(i))) : rowsByCampus(scope, (c) => f(agg(c))), to: R.fees, source: 'Ken42 fee module', updated: UPDATED };
    },
  },
  {
    id: 'placement',
    label: 'Placements',
    pillar: 'Placements & Careers',
    words: ['placement', 'placements', 'placed', 'ctc', 'salary', 'package', 'job offers'],
    dimensions: ['campus'],
    defaultDimension: 'campus',
    periods: CUR,
    defaultVisual: 'progress',
    compute: ({ scope }) => {
      const p = placement(scope);
      return { headline: pct(p.pct), headlineSub: `${n(p.placed)} of ${n(p.finalYear)} placed · goal ${placementGoalNow().target}%`, rows: p.rows.map((r) => ({ label: campusName(r.c), value: r.pct, pct: (r.pct / placementGoalNow().target) * 100, display: `${pct(r.pct)} · ₹${r.ctc.toFixed(1)} LPA`, light: light(r.pct, placementGoalNow().target * 0.85, placementGoalNow().target * 0.6), to: R.outcomes })), to: R.outcomes, source: 'Placement cell · Ken42 placements', updated: UPDATED };
    },
  },
  {
    id: 'attendance',
    label: 'Attendance',
    pillar: 'Students at Risk & Academics',
    words: ['attendance'],
    dimensions: ['campus'],
    defaultDimension: 'campus',
    periods: CUR,
    defaultVisual: 'progress',
    compute: ({ scope }) => ({ headline: pct(agg(scope).attendance), headlineSub: 'Average attendance · 75% minimum', rows: rowsByCampus(scope, (c) => ({ value: agg(c).attendance, pct: agg(c).attendance, display: pct(agg(c).attendance), light: light(agg(c).attendance, 85, 75), to: R.academic })), to: R.academic, source: 'Attendance register', updated: UPDATED }),
  },
  {
    id: 'pass',
    label: 'Pass rate',
    pillar: 'Students at Risk & Academics',
    words: ['pass rate', 'pass', 'results', 'exam results'],
    dimensions: ['campus'],
    defaultDimension: 'campus',
    periods: CUR,
    defaultVisual: 'progress',
    compute: ({ scope }) => ({ headline: pct(agg(scope).pass), headlineSub: `End-semester pass rate · target ${targetsNow().pass.value}%`, rows: rowsByCampus(scope, (c) => ({ value: agg(c).pass, pct: agg(c).pass, display: `${pct(agg(c).pass)} (last year ${pct(agg(c).passPrev)})`, light: light(agg(c).pass, targetsNow().pass.value, 80), to: R.exams })), to: R.exams, source: 'Examination results', updated: UPDATED }),
  },
  {
    id: 'budget',
    label: 'Budget utilisation',
    pillar: 'Finance & Budgets',
    words: ['budget', 'spend', 'spent', 'expenditure'],
    dimensions: ['campus', 'head'],
    defaultDimension: 'campus',
    periods: CUR,
    defaultVisual: 'progress',
    compute: ({ scope, dimension }) => {
      const a = agg(scope);
      const rows =
        dimension === 'head'
          ? HEADS.map((h) => ({ label: h.head, value: (h.spent / h.budget) * 100, pct: (h.spent / h.budget) * 100, display: `₹${h.spent} of ₹${h.budget} Cr`, light: h.forecast > h.budget ? ('amber' as const) : ('green' as const), note: `Forecast ₹${h.forecast} Cr`, to: R.budget }))
          : rowsByCampus(scope, (c) => ({ value: agg(c).budgetUse, pct: agg(c).budgetUse, display: `${cr(agg(c).spent)} of ${cr(agg(c).budget)}`, light: agg(c).forecast > agg(c).budget ? 'amber' : 'green', note: `Forecast ${cr(agg(c).forecast)}`, to: R.budget }));
      return { headline: `${a.budgetUse.toFixed(0)}% used`, headlineSub: `${cr(a.spent)} of ${cr(a.budget)}${dimension === 'head' ? ' · heads are group-wide' : ''}`, rows, to: R.budget, source: 'Budgeting · finance ledger', updated: UPDATED };
    },
  },
  {
    id: 'research',
    label: 'Research output',
    pillar: 'Research & Grants',
    words: ['research', 'publication', 'publications', 'grant', 'grants', 'patent', 'patents', 'scopus'],
    dimensions: ['institution'],
    defaultDimension: 'institution',
    periods: CUR,
    defaultVisual: 'bar',
    compute: ({ scope }) => {
      const r = research(scope);
      return { headline: `${n(r.pubs)} publications`, headlineSub: `${cr(r.grants, 1)} grants · ${r.patents} patents`, rows: byInst(scope, (i) => ({ value: (INSTX as any)[i].research.pubs, display: `${(INSTX as any)[i].research.pubs} pubs · ₹${(INSTX as any)[i].research.grants} Cr`, to: R.rankings })), to: R.rankings, source: 'Scopus sync · research office', updated: UPDATED };
    },
  },
  {
    id: 'enrolment',
    label: 'Enrolment',
    pillar: 'Admissions & Enrolment',
    words: ['enrolment', 'enrollment', 'intake', 'admitted', 'headcount', 'seat fill', 'seats'],
    dimensions: ['campus'],
    defaultDimension: 'campus',
    periods: CUR,
    defaultVisual: 'progress',
    compute: ({ scope }) => ({ headline: n(agg(scope).students), headlineSub: `${n(agg(scope).intake)} admitted of ${n(agg(scope).intakeTarget)} planned`, rows: rowsByCampus(scope, (c) => ({ value: agg(c).intake, pct: (agg(c).intake / agg(c).intakeTarget) * 100, display: `${agg(c).intake} of ${agg(c).intakeTarget} admitted`, light: light((agg(c).intake / agg(c).intakeTarget) * 100, 100, 95), note: `${n(agg(c).students)} students`, to: R.admissions })), to: R.admissions, source: 'Ken42 SIS · admissions', updated: UPDATED }),
  },
];

/* ── Ask Vedhra rules (answers grounded in the same data) ── */
const ASK_RULES: AskRule[] = [
  {
    id: 'risk',
    match: /(highest|most).*(student )?risk|risk.*(institution|campus|school)|which (schools|institutions).*risk/i,
    answer: ({ scope, scopeLabel: sl }) => {
      const r = atRisk(scope);
      const top = [...r.campuses].sort((a, b) => b.total / agg(b.c).students - a.total / agg(a.c).students);
      return {
        headline: `${r.total} students are at risk in ${sl}; ${campusName(top[0].c)} has the highest rate`,
        body: `${campusName(top[0].c)} has ${top[0].total} flagged (${((top[0].total / agg(top[0].c).students) * 100).toFixed(1)}% of its students). Attendance is the biggest cause (${r.byCause['Attendance falling'] ?? 0}) and ${r.byYear[0]} are in Year 1. Retention stands at ${pct(agg(scope).retention)} against the ${RETENTION_TARGET}% target.`,
        table: { title: 'Students at risk by campus', columns: ['Campus', 'Students', 'At risk', 'Risk %', 'Main cause'], rows: top.map((c) => [campusName(c.c), n(agg(c.c).students), c.total, `${((c.total / agg(c.c).students) * 100).toFixed(1)}%`, Object.entries(c.causes).sort((a, b) => b[1] - a[1])[0][0]]), rowTo: top.map(() => R.retention) },
        sources: ['KAI early warning · retention journey', 'Attendance register (biometric and class)'],
        period: 'Odd semester 2026-27, week 21',
        followUps: ['Students at risk by cause', 'Summarize placements, research grants & admissions', 'Where are fee dues and capital project risks?'],
        investigate: { label: 'Investigate', to: R.retention },
        pin: { prompt: 'Students at risk by campus', title: 'Students at risk by campus', metric: 'at-risk', dimension: 'campus', period: 'AY 2026-27', scope: 'selected', visual: 'bar' },
        context: { metric: 'at-risk', dimension: 'campus' },
      };
    },
  },
  {
    id: 'summary',
    match: /summari[sz]e|placements?,? research|research grants? (and|&) admissions/i,
    answer: ({ scope, scopeLabel: sl }) => {
      const p = placement(scope);
      const r = research(scope);
      const a = agg(scope);
      const f = ADM_FUNNEL as any;
      return {
        headline: `${sl}: ${pct(p.pct)} placed, ${n(r.pubs)} publications, ${n(a.intake)} admitted`,
        body: `Placements are at ${pct(p.pct)} against the ${placementGoalNow().target}% goal (median ₹${p.ctc.toFixed(1)} LPA). Research: ${n(r.pubs)} Scopus publications and ${cr(r.grants, 1)} in grants. Admissions: ${n(a.intake)} admitted of ${n(a.intakeTarget)} planned this year; for 2027, ${n(f.accepted)} of ${n(f.seats)} seats are filled.`,
        metrics: [
          { label: 'Placed', value: pct(p.pct) },
          { label: 'Publications', value: n(r.pubs) },
          { label: 'Grants', value: cr(r.grants, 1) },
          { label: 'Admitted', value: `${n(a.intake)} / ${n(a.intakeTarget)}` },
        ],
        table: { title: 'By campus', columns: ['Campus', 'Placed %', 'Admitted / plan', 'Median CTC'], rows: campusesOf(scope).map((c) => [campusName(c), pct((agg(c).placed / agg(c).finalYear) * 100), `${agg(c).intake} / ${agg(c).intakeTarget}`, `₹${agg(c).ctc.toFixed(1)} LPA`]) },
        sources: ['Placement cell · Ken42 placements', 'Scopus sync · research office', 'Admissions CRM'],
        period: 'AY 2026-27 to date',
        followUps: ['Placements by campus', 'Research output by institution', 'Enrolment by campus'],
        investigate: { label: 'Investigate', to: R.admissions },
        context: { metric: 'placement' },
      };
    },
  },
  {
    id: 'dues',
    match: /fee dues|capital project|overdue.*(project|risk)|dues and/i,
    answer: ({ scope, scopeLabel: sl }) => {
      const a = agg(scope);
      const cs = campusesOf(scope);
      const ps = CAPITAL_PROJECTS.filter((p) => cs.includes(p.campus) && p.status !== 'On track');
      const worst = [...cs].sort((x, y) => agg(x).collRate - agg(y).collRate)[0];
      return {
        headline: `${cr(a.overdue)} of fees are overdue in ${sl}; ${ps.length} capital project${ps.length === 1 ? '' : 's'} need watching`,
        body: `${campusName(worst)} collects the least (${pct(agg(worst).collRate)} of dues). ${ps.map((p) => `${p.name} is ${p.status.toLowerCase()} (${p.note.toLowerCase()})`).join('; ') || 'No capital project is off track'}.`,
        table: { title: 'Fee dues and capital projects by campus', columns: ['Campus', 'Collected %', 'Overdue', 'Projects to watch'], rows: cs.map((c) => [campusName(c), pct(agg(c).collRate), cr(agg(c).overdue), CAPITAL_PROJECTS.filter((p) => p.campus === c && p.status !== 'On track').map((p) => p.name).join(', ') || '—']), rowTo: cs.map(() => R.fees) },
        sources: ['Ken42 fee module', 'Estates · Budgeting capital heads'],
        period: 'FY 2026-27 to date',
        followUps: ['Fee collection by institution', 'Budget utilisation by head', 'Scholarship utilisation by campus'],
        investigate: { label: 'Investigate', to: R.fees },
        pin: { prompt: 'Fee collection by campus', title: 'Fee collection by campus', metric: 'fees', dimension: 'campus', period: 'AY 2026-27', scope: 'selected', visual: 'progress' },
        context: { metric: 'fees', dimension: 'campus' },
      };
    },
  },
  {
    id: 'nirf',
    match: /nirf|ranking|top 10|top ten/i,
    answer: () => {
      const nk = nirfKu();
      const params = (INSTX as any).ku.nirf;
      return {
        headline: `Ken42 University is estimated at NIRF ${NIRF_NOW.rank} (score ${nirfScoreNow()}); the top 10 needs about ${NIRF_NOW.goal}`,
        body: `The gap is ${nk.gap} points. The last published rank was #${NIRF_NOW.prevRank}. School of Design is estimated at ${nk.design.rank} in NIRF Architecture (score ${nk.design.score}). The NIRF data file is due on ${nk.dueLabel}.`,
        metrics: [
          { label: 'Score today', value: String(nirfScoreNow()) },
          { label: 'Top 10 needs', value: String(NIRF_NOW.goal) },
          { label: 'Gap', value: `${nk.gap} pts` },
          { label: 'Last published', value: `#${NIRF_NOW.prevRank}` },
        ],
        sources: ['Rankings · KAI estimate (not an official rank)', `NIRF ${params.framework}`],
        period: 'NIRF 2026 cycle',
        followUps: ['Research output by institution', 'Placements by campus', 'Pass rate by campus'],
        investigate: { label: 'Investigate', to: R.rankings },
        context: { topic: 'nirf' },
      };
    },
  },
];

/* ── Leadership brief ── */
function brief(role: AdminRole): (scope: string) => BriefCard[] {
  return (scope) => {
    const tst = targetsNow();
    const waiting = new Set(waitingFor('vc').map((t) => t.id));
    const priorities = TARGETS.map((t) => {
      const now = t.now();
      const target = tst[t.id].value;
      return { id: `t-${t.id}`, title: t.label, pill: `Target ${fmtTarget(t.id, target)}`, sub: `Now ${fmtTarget(t.id, now)} · ${t.ownerName.split(',')[1]?.trim() ?? t.ownerName}${tst[t.id].status !== 'approved' ? ` · ${tst[t.id].status === 'proposed' ? 'proposed change waiting for you' : tst[t.id].status === 'withChairman' ? 'with the Chairman' : 'returned'}` : ''}`, tone: now >= target ? ('success' as const) : ('warning' as const), to: t.module, action: waiting.has(t.id) ? { label: 'Review target', to: t.module } : { label: 'Open', to: t.module } };
    }).sort((a, b) => (waiting.has(b.id.slice(2) as any) ? 1 : 0) - (waiting.has(a.id.slice(2) as any) ? 1 : 0));
    const p = placement('ku');
    const upcoming = [
      { id: 'u-nirf', title: 'NIRF data file due', sub: 'Ken42 University · Rankings', due: nirfKu().due, to: R.rankings },
      { id: 'u-hall', title: `Hall tickets for ${EXAM_FACTS.cycle}`, sub: `Exams start ${EXAM_FACTS.start}`, due: EXAM_FACTS.hallTicketsIso, to: R.exams },
      { id: 'u-exams', title: `${EXAM_FACTS.cycle} exams begin`, sub: `${EXAM_FACTS.papersLate} papers still to approve`, due: EXAM_FACTS.startIso, to: R.exams },
      { id: 'u-naac', title: 'NAAC SSR submission', sub: 'Ken42 University', due: '2027-01-30', to: R.rankings },
      ...STATUTORY.map((x) => ({ id: `u-${x.id}`, title: x.title, sub: x.who, due: x.dueIso, to: R.rankings })),
    ].sort((a, b) => a.due.localeCompare(b.due));
    return [
      { id: 'priorities', title: 'Your priorities', link: { label: 'View all', to: R.tasks }, tabs: [{ id: 'p', label: 'Targets', items: priorities }] },
      {
        id: 'following',
        title: 'Following',
        link: { label: 'View all', to: '/admin/following' },
        tabs: [
          {
            id: 'f',
            label: 'Following',
            items: [
              ...followedItems(role),
              { id: 'f-nirf', title: 'NIRF score · Ken42 University', tag: 'Rankings', sub: `NIRF ${NIRF_NOW.rank} (score ${nirfScoreNow()}, estimate); top 10 needs ${NIRF_NOW.goal}`, to: R.rankings },
              { id: 'f-ret', title: `Retention to ${RETENTION_TARGET}%`, tag: 'Journey', sub: `Now ${pct(agg(scope).retention)} in ${scopeLabel(scope)}; ${atRisk(scope).total} students flagged`, to: R.retention },
              { id: 'f-place', title: `Placement to ${placementGoalNow().target}%`, tag: 'Journey', sub: `${p.placed} of ${p.finalYear} placed at Ken42 University (${pct(p.pct)})`, to: R.outcomes },
            ],
          },
          savedViewsTab(role),
        ],
      },
      {
        id: 'updates',
        title: 'Recently viewed & updates',
        link: { label: 'History', to: '/admin/history' },
        tabs: [
          {
            id: 'since',
            label: 'Since last review',
            items: CHANGES.admin.map((c, i) => ({ id: `c-${i}`, title: `${c.metric === 'Escalated to admin' ? 'Sent up to admin' : c.metric}: ${c.value}`, isNew: i === 0, tag: `${c.dir === 'up' ? '▲' : '▼'} ${c.delta}`, sub: `${c.note} · since last brief`, tone: c.good ? ('success' as const) : ('danger' as const), to: ({ 'Average attendance': R.academic, 'Question papers approved': R.exams, 'Overdue fees': R.fees } as Record<string, string>)[c.metric] ?? R.requests })),
          },
          { id: 'recent', label: 'Recent updates', items: history.recent(role.key, 5).map((e) => ({ id: `hi-${e.id}`, title: e.title, sub: e.outcome ? `${e.category} · ${e.outcome}` : `${e.category} · ${e.decisionMakers}`, tag: new Date(`${e.eventDate}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), tone: e.outcomeTone, to: e.relatedRoute ?? `/admin/history?q=${encodeURIComponent(e.title)}` })), empty: 'No recorded decisions yet.' },
          { id: 'upcoming', label: 'Upcoming', items: upcoming.map((u) => ({ id: u.id, title: u.title, sub: u.sub, tag: `In ${daysUntil(u.due)} days`, to: u.to })) },
          {
            id: 'approvals',
            label: 'Waiting for you',
            items: [
              ...awaitingMe(getBriefState(), role.id).map((d) => ({ id: `a-${d.recId}`, title: `Approval: ${d.recId.replace(/^r-/, '').replace(/-/g, ' ')}`, sub: 'Sent up for your approval', to: `/admin/decisions/${d.recId}`, action: { label: 'Review', to: `/admin/decisions/${d.recId}` } })),
              ...waitingFor('vc').map((t) => ({ id: `w-${t.id}`, title: `Target: ${t.label}`, sub: `Proposed ${fmtTarget(t.id, tst[t.id].proposed ?? tst[t.id].value)} by ${t.ownerName.split(',')[0]}`, to: t.module, action: { label: 'Review and send on', to: t.module } })),
              // Tasks with the VC (Tasks · With me, the shared assignment store)
              ...heldBy('vc').map((a) => ({ id: `h-${a.id}`, title: a.title, sub: `Task with you · due ${new Date(a.due).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`, tag: a.area, to: '/admin/assigned', action: { label: 'Open task', to: '/admin/assigned' } })),
            ],
            empty: 'Nothing waiting for you.',
          },
        ],
      },
    ];
  };
}

export function vcToday(role: AdminRole, extra: Partial<TodayConfig> = {}): TodayConfig {
  const d = new Date();
  return {
    userId: role.key,
    firstName: role.name.replace(/^(Dr|Prof|Mr|Ms|Mrs)\.\s*/, '').split(' ')[0],
    dateLine: `${d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} · ${role.title}`,
    scopes: VC_SCOPES,
    defaultScope: 'group',
    kpis: KPIS,
    defaultKpis: ['enrolment', 'students-at-risk', 'placements', 'research-grants', 'faculty-strength', 'fee-collection', 'hostels-infra', 'rankings-nba', 'attendance', 'exams'],
    // KAI proactive alerts for the VC (evidence, owner, escalation) in the catalog, from the same alert store as KAI home
    reports: [...reports(role), alertsReport(role, 'Governance & Grievances')],
    defaultReports: ['decisions', 'students-at-risk', 'budget-utilization', 'placements', 'exceptions', 'fee-collection', 'research-grants', 'infra-projects', 'compliance-calendar', 'approvals'],
    pillars: ['Admissions & Enrolment', 'Students at Risk & Academics', 'Placements & Careers', 'Research & Grants', 'Faculty & HR', 'Finance & Budgets', 'Infrastructure & Hostels', 'Rankings & Compliance', 'Governance & Grievances'],
    metrics: METRICS,
    dimensions: DIMENSIONS,
    vague: [
      { words: ['utilisation', 'usage'], question: 'Which utilisation do you mean?', metrics: ['scholarship', 'budget', 'hostel'] },
      { words: ['performance', 'how are we doing', 'kpi', 'overview', 'health', 'quality', 'outcomes'], question: 'Which measure should the report show?', metrics: ['at-risk', 'pass', 'placement', 'fees'] },
    ],
    unavailable: [
      { words: ['alumni', 'donation', 'donations', 'endowment'], label: 'alumni giving' },
      { words: ['carbon', 'emission', 'energy', 'electricity', 'solar'], label: 'energy or carbon' },
      { words: ['canteen', 'mess', 'food'], label: 'canteen' },
      { words: ['parking', 'transport', 'bus'], label: 'transport' },
      { words: ['library footfall', 'library visits'], label: 'library footfall' },
      { words: ['social media', 'instagram', 'sentiment'], label: 'social media' },
    ],
    chips: [
      { kind: 'add', label: 'Faculty attrition & hiring', prompt: 'Faculty attrition and hiring by school' },
      { kind: 'add', label: 'Hostel occupancy by campus', prompt: 'Hostel occupancy by campus' },
      { kind: 'add', label: 'Scholarship utilization', prompt: 'Scholarship utilisation by campus' },
      { kind: 'ask', label: 'Which schools have highest student risk?', prompt: 'Which institutions have the highest student risk?' },
    ],
    brief: brief(role),
    askRules: ASK_RULES,
    askSuggestions: ['Which institutions have the highest student risk?', 'Summarize placements, research grants & admissions', 'Where are fee dues and capital project risks?'],
    search: () => [],
    // Ask → Set as a priority / Follow / Save view go to the shared stores (Priorities, Following, saved views)
    ...adminHooks(role),
    ...extra,
  };
}
