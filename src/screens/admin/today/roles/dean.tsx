/* eslint-disable @typescript-eslint/no-explicit-any */
import { INTEL } from '@/data/admin/brief.sample';
import { ctl, EXAM_FACTS as F } from '@/data/admin/examFacts';
import { INSTX } from '@/data/admin/group.sample';
import { STATUTORY } from '@/data/admin/institutionOps.sample';
import { PAPERS } from '@/data/admin/intel.sample';
import { RETENTION_TARGET } from '@/data/shared/retentionJourney';
import type { AdminRole } from '@/screens/admin/adminRole';
import { nirfKu, daysUntil } from '@/screens/admin/proactive/metrics';
import { nirfScoreNow, rankingNow } from '@/screens/admin/rankings/rankingModel';
import { NIRF_NOW } from '@/screens/admin/rankings/nirfNow';
import { targetsNow } from '@/screens/admin/targets/targetStore';
import { todayAskHandler } from '@/screens/shared/today/search';
import type { AskRule, Dimension, KpiDef, MetricDef, ReportDef, Scope, TodayConfig } from '@/screens/shared/today/types';
import { atRiskSummary, inScope, isOpen, RISK_DEPTS, RISK_DRIVER_LIST, riskRowsNow } from '@/store/atRisk';
import { agg, campusesOf, campusName, faculty, light, n, pct, UPDATED } from '../vcData';
import { adminHooks, briefOf, budgetDeptsOf, budgetPlan, budgetProposalsReport, commonReports, dateLineOf, firstNameOf, helpdeskKpi, recordsToVerify } from './common';

/**
 * Dean of Academics' Today (Prof. Lakshmi Rao). Academics across every Ken42 University school: students at risk,
 * retention and pass rate (her targets), attendance, exam readiness, faculty, NAAC and NIRF, the schools' budget
 * proposals she reviews and the decisions HODs send up (Approve / Return). Old Overview kept: "What matters today",
 * the Academic tile (Average attendance, Students needing attention) and the Examination tile (Question papers
 * approved, Seating shortfalls), Awaiting your approval, My indicators, since-last-brief and the help desk.
 */

const R = { perf: '/admin/explore/domain/academic-performance', experience: '/admin/explore/domain/student-experience', facultyQ: '/admin/explore/domain/faculty-quality', academic: '/admin/intel/academic', risk: '/admin/intel/academic?tab=risk', retention: '/admin/retention', exams: '/admin/intel/exams', results: '/admin/exams/results', faculty: '/admin/people/faculty', rankings: '/admin/rankings', naac: '/admin/rankings?tab=naac', nirf: '/admin/rankings?tab=nirf', planning: '/admin/budget?tab=planning', timetable: '/admin/kai/timetable', indicator: (s: string) => `/admin/rankings/indicator/${s}` };
const P = { students: 'Students & Outcomes', exams: 'Examinations', faculty: 'Faculty', quality: 'Rankings & Accreditation', budget: 'Budget', service: 'Approvals & Service' };
const SCOPES: Scope[] = [
  { id: 'ku', label: 'Ken42 University', words: ['ken42 university', 'the university', 'all schools', 'overall'] },
  { id: 'ku-blr', label: 'Ken42 University · Bengaluru', words: ['bengaluru', 'bangalore', 'blr'] },
  { id: 'ku-pune', label: 'Ken42 University · Pune', words: ['pune'] },
];
const scopeLabel = (s: string) => SCOPES.find((x) => x.id === s)?.label ?? s;
const kuOnly = (s: string) => (s === 'ku' ? undefined : 'Ken42 University figure (not split by campus)');
const KU_SCHOOLS = RISK_DEPTS.filter((d) => d.inst === 'ku');
const openRisk = (s: string) => riskRowsNow().filter((r) => isOpen(r) && inScope(r, s));
const kuBudgetDepts = () => budgetDeptsOf((d) => d.instId === 'ku' && d.academic);
const DRIVER_COLOR = ['#F59E0B', '#F43F5E', '#0EA5E9', '#173B9B'];

function kpis(role: AdminRole): KpiDef[] {
  return [
    {
      id: 'students-at-risk',
      label: 'Students at Risk',
      icon: 'alert',
      pillar: P.students,
      subtitle: 'KAI early warning across your schools, with interventions under way',
      get: (s) => {
        const r = atRiskSummary(s);
        return { value: n(r.total), change: `${r.unassigned} unassigned`, changeTone: r.unassigned ? 'danger' : 'success', target: `${pct(r.pct)} of ${n(r.enrolled)} students · ${r.high} high risk · ${pct(r.coverage, 0)} with an intervention`, progress: r.coverage, light: light(r.coverage, 80, 50), source: 'KAI early warning · students at risk', updated: UPDATED, to: `${R.risk}&inst=${s}` };
      },
    },
    {
      id: 'retention',
      label: 'First-year Retention',
      icon: 'users',
      pillar: P.students,
      subtitle: 'Your target: students from last year’s intake still enrolled',
      // Ken42 University's figure: no module page shows it at this scope, so the card opens Ask on the same measure
      open: () => todayAskHandler()?.('First-year retention'),
      get: (s) => {
        const a = agg(s);
        const t = targetsNow().retention.value;
        return { value: pct(a.retention), change: `${a.retention >= a.retentionPrev ? '+' : '−'}${Math.abs(a.retention - a.retentionPrev).toFixed(1)} pts vs last year`, changeTone: a.retention >= a.retentionPrev ? 'success' : 'danger', target: `Target ${t}% · retention journey to ${RETENTION_TARGET}%`, progress: (a.retention / t) * 100, light: light(a.retention, t, t - 2), source: 'Ken42 SIS · retention journey', updated: UPDATED, to: R.experience };
      },
    },
    {
      id: 'pass-rate',
      label: 'Pass Rate',
      icon: 'trophy',
      pillar: P.students,
      subtitle: 'Your target: end-semester pass rate',
      // Ken42 University's figure: no module page shows it at this scope, so the card opens Ask on the same measure
      open: () => todayAskHandler()?.('Pass rate'),
      get: (s) => {
        const a = agg(s);
        const t = targetsNow().pass.value;
        return { value: pct(a.pass), change: `${a.pass >= a.passPrev ? '+' : '−'}${Math.abs(a.pass - a.passPrev).toFixed(1)} pts vs last year`, changeTone: a.pass >= a.passPrev ? 'success' : 'danger', target: `Target ${t}% · progression ${pct(a.progression)}`, progress: (a.pass / t) * 100, light: light(a.pass, t, t - 5), source: 'Examination results', updated: UPDATED, to: R.perf };
      },
    },
    {
      id: 'attendance',
      label: 'Avg Attendance',
      icon: 'attendance',
      pillar: P.students,
      subtitle: 'Average attendance against the 75% minimum, and students needing attention',
      // Ken42 University's figure: no module page shows it at this scope, so the card opens Ask on the same measure
      open: () => todayAskHandler()?.('Attendance'),
      get: (s) => {
        const a = agg(s);
        const tile = INTEL.admin[0];
        return { value: pct(a.attendance), change: a.attendance >= 80 ? 'On track' : 'Watch', changeTone: a.attendance >= 80 ? 'success' : 'warning', target: `${s === 'ku' ? `${tile.b.value} students needing attention · ` : ''}75% minimum`, progress: a.attendance, light: light(a.attendance, 85, 75), source: 'Attendance register (biometric and class)', updated: UPDATED, to: R.perf };
      },
    },
    {
      id: 'exams',
      label: 'Exam readiness',
      icon: 'exam',
      pillar: P.exams,
      subtitle: `Question papers approved and seating for ${F.cycle}`,
      get: (s) => {
        const t = INTEL.admin[1];
        return { value: `${n(ctl(F.papersApproved))} of ${n(ctl(F.exams))}`, change: `${t.b.value} seating shortfalls`, changeTone: 'danger', target: `Question papers approved · print by ${F.printBy} · exams from ${F.start}`, progress: (F.papersApproved / F.exams) * 100, light: 'red', source: 'Examination office', updated: UPDATED, to: R.exams, scopeNote: kuOnly(s) };
      },
    },
    {
      id: 'faculty-strength',
      label: 'Faculty Strength',
      icon: 'user',
      pillar: P.faculty,
      subtitle: 'Filled against sanctioned posts in your schools',
      // Ken42 University's figure: no module page shows it at this scope, so the card opens Ask on the same measure
      open: () => todayAskHandler()?.('Faculty vacancies'),
      get: (s) => {
        const f = faculty(s);
        return { value: `${n(f.filled)} / ${n(f.sanctioned)}`, change: `${f.open} vacant`, changeTone: f.open > 10 ? 'danger' : 'warning', target: `${f.pct.toFixed(0)}% filled · ${f.offers} offers in flight · ${f.attrition.toFixed(1)}% attrition`, progress: f.pct, light: light(f.pct, 95, 90), source: 'HR records · sanctioned posts', updated: UPDATED, to: R.facultyQ, scopeNote: kuOnly(s) };
      },
    },
    {
      id: 'nirf',
      label: 'NIRF Score',
      icon: 'trophy',
      pillar: P.quality,
      subtitle: 'KAI estimate with verified records, against the top-10 score',
      get: (s) => {
        const now = nirfScoreNow();
        return { value: String(now), change: `NIRF ${NIRF_NOW.rank} estimate`, changeTone: 'warning', target: `Top 10 needs ${NIRF_NOW.goal} · data file due ${nirfKu().dueLabel}`, progress: (now / NIRF_NOW.goal) * 100, light: now >= NIRF_NOW.goal ? 'green' : 'amber', source: 'Rankings · KAI estimate (not an official rank)', updated: UPDATED, to: R.nirf, scopeNote: kuOnly(s) };
      },
    },
    {
      id: 'naac',
      label: 'NAAC Readiness',
      icon: 'shield',
      pillar: P.quality,
      subtitle: 'NAAC grade, SSR date and records waiting for your verification',
      get: (s) => {
        const nc = (INSTX as any).ku.naac;
        const recs = recordsToVerify(role);
        return { value: nc.grade, change: `SSR in ${daysUntil('2027-01-30')}d`, changeTone: 'warning', target: `CGPA ${nc.today} → ${nc.goal} · ${recs.reduce((x, r) => x + r.pending, 0)} records to verify`, progress: (nc.today / 3.26) * 100, light: 'amber', source: 'Rankings · NAAC', updated: UPDATED, to: R.naac, scopeNote: kuOnly(s) };
      },
    },
    {
      id: 'budget-proposals',
      label: 'Proposals with You',
      icon: 'bank',
      pillar: P.budget,
      subtitle: '2027-28 school budget proposals waiting for your review',
      get: (s) => {
        const p = budgetPlan(role, kuBudgetDepts());
        return { value: String(p.needsMe.length), change: `of ${p.rows.length} departments`, changeTone: p.needsMe.length ? 'warning' : 'success', target: `₹${p.proposed.toFixed(2)} Cr proposed against ₹${p.approved26.toFixed(2)} Cr this year`, progress: ((p.rows.length - p.needsMe.length) / p.rows.length) * 100, light: p.needsMe.length > 2 ? 'amber' : 'green', source: 'Budgeting · 2027-28 proposals', updated: UPDATED, to: R.planning, scopeNote: kuOnly(s) };
      },
    },
    ...[helpdeskKpi(role, P.service)].filter((k): k is KpiDef => !!k),
  ];
}

function reports(role: AdminRole): ReportDef[] {
  return [
    ...commonReports(role, P.service),
    {
      id: 'students-at-risk',
      title: 'Students at risk',
      pillar: P.students,
      subtitle: 'By school, by driver and by year, with drill-down',
      defaultSpan: 2,
      views: [
        { id: 'school', label: 'By school' },
        { id: 'driver', label: 'By driver' },
        { id: 'year', label: 'By year' },
      ],
      get: (s, view) => {
        const r = atRiskSummary(s);
        const rows = openRisk(s);
        const bySchool = KU_SCHOOLS.map((d) => ({ d, xs: rows.filter((x) => x.dept === d.id) })).filter((x) => x.xs.length);
        const table = { columns: ['School', 'At risk', 'High', 'Unassigned', ...RISK_DRIVER_LIST], rows: bySchool.map(({ d, xs }) => [d.name, xs.length, xs.filter((x) => x.tier === 'High').length, xs.filter((x) => x.status === 'Unassigned').length, ...RISK_DRIVER_LIST.map((k) => xs.filter((x) => x.drivers[0] === k).length)]), rowTo: bySchool.map(() => R.risk) };
        const base = { sub: `${n(r.total)} students flagged · ${r.unassigned} unassigned`, summary: `${n(r.total)} students are at risk in ${scopeLabel(s)}; ${r.byYear[0]} are in Year 1 and ${r.unassigned} have no intervention yet.`, table, to: R.risk, source: 'KAI early warning · students at risk', updated: UPDATED };
        if (view === 'driver') return { ...base, visual: { kind: 'hbars', items: RISK_DRIVER_LIST.map((k) => ({ label: k, value: r.byDriver[k] ?? 0, display: String(r.byDriver[k] ?? 0), to: R.risk })) } };
        if (view === 'year') return { ...base, visual: { kind: 'bars', categories: ['Year 1', 'Year 2', 'Year 3', 'Year 4'], series: [{ label: 'Students at risk', values: r.byYear, color: '#F43F5E' }] } };
        return { ...base, visual: { kind: 'bars', stacked: true, categories: bySchool.map(({ d }) => d.name.replace('School of ', '')), categoryTo: bySchool.map(() => R.risk), series: RISK_DRIVER_LIST.map((k, i) => ({ label: k, values: bySchool.map(({ xs }) => xs.filter((x) => x.drivers[0] === k).length), color: DRIVER_COLOR[i] })) } };
      },
    },
    {
      id: 'exceptions',
      title: 'Needs attention',
      pillar: P.students,
      subtitle: 'Your targets and exam readiness, red and amber first',
      defaultSpan: 1,
      get: (s) => {
        const rows: { title: string; sub: string; metric: string; tone: 'danger' | 'warning'; to: string }[] = [];
        const t = targetsNow();
        campusesOf(s).forEach((c) => {
          const a = agg(c);
          if (a.retention < t.retention.value) rows.push({ title: 'Retention below target', sub: `${campusName(c)} · target ${t.retention.value}%`, metric: pct(a.retention), tone: a.retention < t.retention.value - 3 ? 'danger' : 'warning', to: R.retention });
          if (a.pass < t.pass.value) rows.push({ title: 'Pass rate below target', sub: `${campusName(c)} · target ${t.pass.value}%`, metric: pct(a.pass), tone: a.pass < t.pass.value - 4 ? 'danger' : 'warning', to: R.results });
          if (a.attendance < 82) rows.push({ title: 'Attendance slipping', sub: `${campusName(c)} · 75% minimum`, metric: pct(a.attendance), tone: 'warning', to: R.academic });
        });
        rows.push({ title: 'Question papers late', sub: `${F.cycle} · print by ${F.printBy}`, metric: n(ctl(F.papersLate)), tone: 'danger', to: R.exams });
        rows.sort((a, b) => (a.tone === b.tone ? 0 : a.tone === 'danger' ? -1 : 1));
        return {
          pill: { text: String(rows.length), tone: 'danger' },
          summary: `${rows.length} exceptions in ${scopeLabel(s)}; the first is ${rows[0].title.toLowerCase()} (${rows[0].sub.split(' · ')[0]}).`,
          table: { columns: ['Exception', 'Where', 'Now'], rows: rows.map((r) => [r.title, r.sub, r.metric]), rowTo: rows.map((r) => r.to) },
          visual: { kind: 'list', items: rows.slice(0, 4).map((r) => ({ title: r.title, sub: r.sub, metric: r.metric, tone: r.tone, to: r.to })) },
          more: rows.length > 4 ? { label: `View all ${rows.length}`, to: R.academic } : undefined,
          source: 'Targets · group data · examination office',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'attendance-pass',
      title: 'Attendance vs pass',
      pillar: P.students,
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
      id: 'faculty-by-school',
      title: 'Faculty by school',
      pillar: P.faculty,
      subtitle: 'Posts filled, vacancies, offers and attrition',
      defaultSpan: 2,
      get: (s) => {
        const f = faculty(s);
        return {
          sub: kuOnly(s),
          summary: `${f.open} faculty posts are vacant across your schools; ${f.offers} offers are in flight.`,
          table: { columns: ['School', 'Filled', 'Sanctioned', 'Vacant', 'Offers', 'Attrition'], rows: f.rows.map((r) => [r.name, r.filled, r.sanctioned, r.open, r.offers, `${r.attrition.toFixed(1)}%`]), rowTo: f.rows.map(() => R.faculty) },
          visual: { kind: 'progress', items: f.rows.map((r) => ({ label: r.name, display: `${r.filled} / ${r.sanctioned}`, pct: (r.filled / r.sanctioned) * 100, light: light((r.filled / r.sanctioned) * 100, 95, 90), note: `${r.open} vacant · ${r.offers} offers · ${r.attrition.toFixed(1)}% attrition`, to: R.faculty })) },
          to: R.faculty,
          source: 'HR records · sanctioned posts',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'papers',
      title: 'Question papers by programme',
      pillar: P.exams,
      subtitle: `Approved and late papers for ${F.cycle}`,
      defaultSpan: 1,
      get: () => {
        const rows = [...PAPERS].filter((p) => p.total).sort((a, b) => b.late - a.late);
        return {
          summary: `${n(ctl(F.papersLate))} papers are ${F.daysLate} days late; ${rows[0].name} has the most (${rows[0].late}).`,
          table: { columns: ['Programme', 'Approved', 'Papers', 'Late'], rows: rows.map((p) => [p.name, p.approved, p.total, p.late]), rowTo: rows.map(() => R.exams) },
          visual: { kind: 'progress', items: rows.slice(0, 5).map((p) => ({ label: p.name, display: `${p.approved} / ${p.total}`, pct: (p.approved / p.total) * 100, light: p.late > 5 ? 'red' : p.late ? 'amber' : 'green', note: `${p.late} late`, to: R.exams })) },
          to: R.exams,
          source: 'Examination office',
          updated: UPDATED,
        };
      },
    },
    budgetProposalsReport(role, P.budget, kuBudgetDepts, 'school department'),
    {
      id: 'nirf-parameters',
      title: 'NIRF parameters',
      pillar: P.quality,
      subtitle: 'Score now against KAI’s target for each parameter (verified records count)',
      defaultSpan: 2,
      get: () => {
        const rk = rankingNow();
        return {
          pill: { text: `Score ${nirfScoreNow()}`, tone: 'warning' },
          summary: `NIRF estimate ${nirfScoreNow()} against ${NIRF_NOW.goal} for the top 10; the largest gap is ${[...rk.nirf.rows].sort((a, b) => b.gain - a.gain)[0].name}.`,
          table: { columns: ['Parameter', 'Weight', 'Now', 'Target', 'Status'], rows: rk.nirf.rows.map((r) => [r.name, r.weight, r.now, r.target, r.status]), rowTo: rk.nirf.rows.map((r) => (r.ind ? R.indicator(r.ind) : R.nirf)) },
          visual: { kind: 'progress', items: rk.nirf.rows.map((r) => ({ label: r.name, pill: r.status, display: `${r.now} / ${r.target}`, pct: (r.now / r.target) * 100, light: r.status === 'Healthy' ? 'green' : r.status === 'Poor performance' ? 'red' : 'amber', to: r.ind ? R.indicator(r.ind) : R.nirf })) },
          to: R.nirf,
          source: 'Rankings · KAI estimate (not an official rank)',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'records-to-verify',
      title: 'Records to verify',
      pillar: P.quality,
      subtitle: 'Connected indicators with records waiting for your verification',
      defaultSpan: 1,
      get: () => {
        const recs = recordsToVerify(role);
        return {
          pill: { text: `${recs.reduce((x, r) => x + r.pending, 0)} records`, tone: recs.length ? 'warning' : 'success' },
          summary: recs.length ? `${recs.reduce((x, r) => x + r.pending, 0)} records across ${recs.length} indicators wait for verification; verified records move NIRF, NAAC and NBA scores.` : 'No records wait for your verification.',
          table: { columns: ['Indicator', 'Pending', 'Used by'], rows: recs.map((r) => [r.title, r.pending, r.usedBy]), rowTo: recs.map((r) => R.indicator(r.slug)) },
          visual: { kind: 'list', items: recs.slice(0, 4).map((r) => ({ title: r.title, sub: r.usedBy, metric: `${r.pending} pending`, tone: 'warning' as const, to: R.indicator(r.slug), action: { label: 'Verify', to: R.indicator(r.slug) } })) },
          to: R.rankings,
          source: 'Connected indicators',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'compliance-calendar',
      title: 'Statutory deadlines',
      pillar: P.quality,
      subtitle: 'NAAC, NIRF and AICTE dates for Ken42 University',
      defaultSpan: 1,
      get: () => {
        const nk = nirfKu();
        const items = [
          { title: 'NIRF data file', sub: NIRF_NOW.label, due: nk.due },
          { title: 'NAAC SSR submission', sub: `${(INSTX as any).ku.naac.grade} → A+`, due: '2027-01-30' },
          ...STATUTORY.filter((x) => x.campus === 'ku').map((x) => ({ title: x.title, sub: x.who, due: x.dueIso })),
        ].sort((a, b) => a.due.localeCompare(b.due));
        return {
          summary: `${items.length} statutory deadlines; the next is ${items[0].title} in ${daysUntil(items[0].due)} days.`,
          table: { columns: ['Deadline', 'Note', 'Due'], rows: items.map((i) => [i.title, i.sub, `In ${daysUntil(i.due)} days`]), rowTo: items.map(() => R.rankings) },
          visual: { kind: 'list', items: items.map((i) => ({ title: i.title, sub: i.sub, metric: `In ${daysUntil(i.due)} days`, tone: daysUntil(i.due) <= 30 ? 'danger' : daysUntil(i.due) <= 60 ? 'warning' : 'success', to: R.rankings })) },
          to: R.rankings,
          source: 'Rankings · compliance calendar',
          updated: UPDATED,
        };
      },
    },
  ];
}

const DIMENSIONS: Dimension[] = [
  { id: 'school', label: 'School', words: ['school', 'schools', 'department', 'departments'] },
  { id: 'campus', label: 'Campus', words: ['campus', 'campuses', 'location'] },
  { id: 'driver', label: 'Driver', words: ['driver', 'drivers', 'cause', 'causes', 'reason'] },
  { id: 'year', label: 'Year of study', words: ['by year', 'year of study', 'cohort'] },
  { id: 'programme', label: 'Programme', words: ['programme', 'programmes', 'program'] },
  { id: 'parameter', label: 'Parameter', words: ['parameter', 'parameters', 'pillar'] },
];
const CUR = ['AY 2026-27'];
function metrics(role: AdminRole): MetricDef[] {
  return [
  {
    id: 'at-risk',
    label: 'Students at risk',
    pillar: P.students,
    words: ['at risk', 'at-risk', 'student risk', 'early warning', 'dropout', 'drop out', 'risk'],
    dimensions: ['school', 'campus', 'driver', 'year'],
    defaultDimension: 'school',
    periods: CUR,
    defaultVisual: 'bar',
    compute: ({ scope, dimension }) => {
      const r = atRiskSummary(scope);
      if (!r.total) return null;
      const rows = openRisk(scope);
      const out =
        dimension === 'driver'
          ? RISK_DRIVER_LIST.map((k) => ({ label: k, value: r.byDriver[k] ?? 0, display: String(r.byDriver[k] ?? 0), to: R.risk }))
          : dimension === 'year'
            ? r.byYear.map((v, i) => ({ label: `Year ${i + 1}`, value: v, display: String(v), to: R.risk }))
            : dimension === 'campus'
              ? campusesOf(scope).map((c) => ({ label: campusName(c), value: rows.filter((x) => x.campus === c).length, display: `${rows.filter((x) => x.campus === c).length} · ${pct(atRiskSummary(c).pct)}`, to: R.risk }))
              : KU_SCHOOLS.map((d) => ({ label: d.name, value: rows.filter((x) => x.dept === d.id).length, display: `${rows.filter((x) => x.dept === d.id).length} of ${n(d.students)}`, to: R.risk })).filter((x) => x.value);
      return { headline: `${r.total} students`, headlineSub: `${pct(r.pct)} of ${n(r.enrolled)} · ${r.unassigned} unassigned`, rows: out, to: R.risk, source: 'KAI early warning · students at risk', updated: UPDATED };
    },
  },
  {
    id: 'attendance',
    label: 'Attendance',
    pillar: P.students,
    words: ['attendance'],
    dimensions: ['campus'],
    defaultDimension: 'campus',
    periods: CUR,
    defaultVisual: 'progress',
    compute: ({ scope }) => ({ headline: pct(agg(scope).attendance), headlineSub: 'Average attendance · 75% minimum', rows: campusesOf(scope).map((c) => ({ label: campusName(c), value: agg(c).attendance, pct: agg(c).attendance, display: pct(agg(c).attendance), light: light(agg(c).attendance, 85, 75), to: R.academic })), to: R.academic, source: 'Attendance register', updated: UPDATED }),
  },
  {
    id: 'pass',
    label: 'Pass rate',
    pillar: P.students,
    words: ['pass rate', 'pass', 'results', 'exam results'],
    dimensions: ['campus'],
    defaultDimension: 'campus',
    periods: CUR,
    defaultVisual: 'progress',
    compute: ({ scope }) => ({ headline: pct(agg(scope).pass), headlineSub: `End-semester pass rate · target ${targetsNow().pass.value}%`, rows: campusesOf(scope).map((c) => ({ label: campusName(c), value: agg(c).pass, pct: agg(c).pass, display: `${pct(agg(c).pass)} (last year ${pct(agg(c).passPrev)})`, light: light(agg(c).pass, targetsNow().pass.value, 80), to: R.results })), to: R.results, source: 'Examination results', updated: UPDATED }),
  },
  {
    id: 'retention',
    label: 'Retention',
    pillar: P.students,
    words: ['retention', 'retained', 'attrition of students'],
    dimensions: ['campus'],
    defaultDimension: 'campus',
    periods: CUR,
    defaultVisual: 'progress',
    compute: ({ scope }) => ({ headline: pct(agg(scope).retention), headlineSub: `First-year retention · target ${targetsNow().retention.value}%`, rows: campusesOf(scope).map((c) => ({ label: campusName(c), value: agg(c).retention, pct: agg(c).retention, display: `${pct(agg(c).retention)} (last year ${pct(agg(c).retentionPrev)})`, light: light(agg(c).retention, targetsNow().retention.value, targetsNow().retention.value - 2), to: R.retention })), to: R.retention, source: 'Ken42 SIS · retention journey', updated: UPDATED }),
  },
  {
    id: 'faculty',
    label: 'Faculty vacancies and attrition',
    pillar: P.faculty,
    words: ['faculty attrition', 'attrition', 'hiring', 'faculty', 'vacancy', 'vacancies', 'recruitment', 'teachers'],
    dimensions: ['school'],
    defaultDimension: 'school',
    periods: CUR,
    defaultVisual: 'progress',
    compute: ({ scope }) => {
      const f = faculty(scope);
      return { headline: `${f.open} vacancies`, headlineSub: `${n(f.filled)} / ${n(f.sanctioned)} posts filled · ${f.attrition.toFixed(1)}% annual attrition · ${f.offers} offers in flight`, rows: f.rows.map((r) => ({ label: r.name, value: (r.filled / r.sanctioned) * 100, pct: (r.filled / r.sanctioned) * 100, display: `${r.open} open · ${r.attrition.toFixed(1)}% attr.`, light: light((r.filled / r.sanctioned) * 100, 95, 90), note: `${r.filled} of ${r.sanctioned} posts filled`, to: R.faculty })), columns: ['School', 'Open posts · attrition'], to: R.faculty, source: 'HR records · sanctioned posts', updated: UPDATED };
    },
  },
  {
    id: 'nirf',
    label: 'NIRF parameters',
    pillar: P.quality,
    words: ['nirf', 'ranking', 'rankings'],
    dimensions: ['parameter'],
    defaultDimension: 'parameter',
    periods: ['NIRF 2026 cycle'],
    defaultVisual: 'progress',
    compute: () => {
      const rk = rankingNow();
      return { headline: `Score ${nirfScoreNow()}`, headlineSub: `Top 10 needs ${NIRF_NOW.goal} · KAI estimate`, rows: rk.nirf.rows.map((r) => ({ label: r.name, value: r.now, pct: (r.now / r.target) * 100, display: `${r.now} of ${r.target}`, light: r.status === 'Healthy' ? ('green' as const) : r.status === 'Poor performance' ? ('red' as const) : ('amber' as const), note: r.status, to: R.nirf })), columns: ['Parameter', 'Now of target'], to: R.nirf, source: 'Rankings · KAI estimate (not an official rank)', updated: UPDATED };
    },
  },
  {
    id: 'budget',
    label: 'Budget proposals',
    pillar: P.budget,
    words: ['budget', 'proposal', 'proposals', 'spend'],
    dimensions: ['school'],
    defaultDimension: 'school',
    periods: ['FY 2027-28'],
    defaultVisual: 'table',
    compute: ({ scope }) => {
      const p = budgetPlan(role, kuBudgetDepts());
      return { headline: `₹${p.proposed.toFixed(2)} Cr proposed`, headlineSub: `${p.needsMe.length} with you · ₹${p.approved26.toFixed(2)} Cr this year${kuOnly(scope) ? ' · Ken42 University' : ''}`, rows: p.rows.map((r) => ({ label: `${r.d.name} (${r.d.school})`, value: r.proposed, display: `₹${r.proposed.toFixed(2)} Cr · ${r.status}`, note: `${r.growth >= 0 ? '+' : ''}${r.growth.toFixed(1)}% on this year`, to: R.planning })), columns: ['Department', 'Proposed · status'], to: R.planning, source: 'Budgeting · 2027-28 proposals', updated: UPDATED };
    },
  },
  ];
}

const ASK_RULES: AskRule[] = [
  {
    id: 'risk',
    match: /(highest|most).*(risk)|risk.*(school|campus|department)|which (schools|departments).*risk/i,
    answer: ({ scope, scopeLabel: sl }) => {
      const rows = openRisk(scope);
      const by = KU_SCHOOLS.map((d) => ({ d, k: rows.filter((x) => x.dept === d.id).length })).filter((x) => x.k).sort((a, b) => b.k / b.d.students - a.k / a.d.students);
      const r = atRiskSummary(scope);
      return {
        headline: `${r.total} students are at risk in ${sl}; ${by[0]?.d.name ?? 'no school'} has the highest rate`,
        body: by[0] ? `${by[0].d.name} has ${by[0].k} flagged (${((by[0].k / by[0].d.students) * 100).toFixed(1)}% of its students). ${r.unassigned} students have no intervention yet; the biggest driver is ${[...RISK_DRIVER_LIST].sort((a, b) => (r.byDriver[b] ?? 0) - (r.byDriver[a] ?? 0))[0]}. Retention is ${pct(agg(scope).retention)} against your ${targetsNow().retention.value}% target.` : 'No student is flagged.',
        table: { title: 'Students at risk by school', columns: ['School', 'Students', 'At risk', 'Rate'], rows: by.map((x) => [x.d.name, n(x.d.students), x.k, `${((x.k / x.d.students) * 100).toFixed(1)}%`]), rowTo: by.map(() => R.risk) },
        sources: ['KAI early warning · students at risk'],
        period: 'Odd semester 2026-27',
        followUps: ['Students at risk by driver', 'Pass rate by campus', 'Faculty vacancies by school'],
        investigate: { label: 'Investigate', to: R.risk },
        pin: { prompt: 'Students at risk by school', title: 'Students at risk by school', metric: 'at-risk', dimension: 'school', period: CUR[0], scope: 'selected', visual: 'bar' },
        context: { metric: 'at-risk', dimension: 'school' },
      };
    },
  },
];

export function deanToday(role: AdminRole, extra: Partial<TodayConfig> = {}): TodayConfig {
  return {
    userId: role.key,
    firstName: firstNameOf(role),
    dateLine: dateLineOf(role),
    scopes: SCOPES,
    defaultScope: 'ku',
    kpis: kpis(role),
    defaultKpis: ['students-at-risk', 'retention', 'pass-rate', 'attendance', 'exams', 'faculty-strength', 'nirf', 'naac', 'budget-proposals'],
    reports: reports(role),
    defaultReports: ['decisions', 'students-at-risk', 'exceptions', 'approvals', 'budget-proposals', 'faculty-by-school', 'attendance-pass', 'nirf-parameters', 'records-to-verify', 'compliance-calendar', 'my-indicators', 'helpdesk'],
    pillars: [P.students, P.exams, P.faculty, P.quality, P.budget, P.service],
    metrics: metrics(role),
    dimensions: DIMENSIONS,
    vague: [
      { words: ['performance', 'how are we doing', 'kpi', 'overview', 'health', 'quality', 'outcomes'], question: 'Which measure should the report show?', metrics: ['at-risk', 'pass', 'retention', 'attendance'] },
    ],
    unavailable: [
      { words: ['alumni', 'donation', 'donations', 'endowment'], label: 'alumni giving' },
      { words: ['fee', 'fees', 'collection', 'overdue'], label: 'fees (Finance’s area, not yours)' },
      { words: ['admission', 'admissions', 'enquiries', 'leads'], label: 'admissions (the Admissions Head’s area)' },
      { words: ['placement', 'placements', 'salary', 'ctc'], label: 'placements (the Placement Head’s area)' },
      { words: ['hostel', 'canteen', 'transport'], label: 'campus services' },
    ],
    chips: [
      { kind: 'add', label: 'Students at risk by school', prompt: 'Students at risk by school' },
      { kind: 'add', label: 'Faculty vacancies by school', prompt: 'Faculty vacancies by school' },
      { kind: 'add', label: 'Pass rate by campus', prompt: 'Pass rate by campus' },
      { kind: 'ask', label: 'Which schools have the highest student risk?', prompt: 'Which schools have the highest student risk?' },
    ],
    brief: briefOf(role, {
      priorities: () => [{ id: 'dp-tt', title: 'Even 2027 class timetable', sub: 'Build it with KAI and publish to faculty and students', to: R.timetable, action: { label: 'Open timetable agent', to: R.timetable } }],
      upcoming: () => [
        { id: 'u-print', title: 'Question papers to print', sub: `${n(ctl(F.papersLate))} still to approve`, due: F.printByIso, to: R.exams },
        { id: 'u-start', title: `${F.cycle} exams begin`, sub: `Hall tickets ${F.hallTickets}`, due: F.startIso, to: R.exams },
        { id: 'u-nirf', title: 'NIRF data file due', sub: 'Ken42 University', due: nirfKu().due, to: R.nirf },
        { id: 'u-naac', title: 'NAAC SSR submission', sub: 'Ken42 University', due: '2027-01-30', to: R.naac },
        { id: 'u-budget', title: 'Review school budget proposals', sub: 'Then to Finance', due: '2027-01-22', to: R.planning },
      ],
      waiting: () => {
        const p = budgetPlan(role, kuBudgetDepts());
        return [
          ...p.needsMe.map((r) => ({ id: `bp-${r.d.id}`, title: `Budget proposal: ${r.d.name}`, sub: `₹${r.proposed.toFixed(2)} Cr · ${r.growth >= 0 ? '+' : ''}${r.growth.toFixed(1)}% on this year`, to: R.planning, action: { label: 'Review', to: R.planning } })),
          ...recordsToVerify(role).map((r) => ({ id: `rv-${r.slug}`, title: `Verify: ${r.title}`, sub: `${r.pending} records · ${r.usedBy}`, to: R.indicator(r.slug), action: { label: 'Verify', to: R.indicator(r.slug) } })),
        ];
      },
    }),
    askRules: ASK_RULES,
    askSuggestions: ['Which schools have the highest student risk?', 'Pass rate by campus', 'NIRF parameters'],
    // The role's own wording (not the Vice-Chancellor's "University Pulse" / "leadership brief")
    labels: { pulse: 'Academic pulse', brief: 'Your brief', reports: 'Academic reports', board: 'Today' },
    search: () => [],
    ...adminHooks(role),
    ...extra,
  };
}
