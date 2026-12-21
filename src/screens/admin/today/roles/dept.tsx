/* eslint-disable @typescript-eslint/no-explicit-any */
import { CS_CLASSES } from '@/data/admin/academics.sample';
import { INTEL } from '@/data/admin/brief.sample';
import { EXAM_FACTS as F } from '@/data/admin/examFacts';
import { INSTX } from '@/data/admin/group.sample';
import { PAPERS } from '@/data/admin/intel.sample';
import type { AdminRole } from '@/screens/admin/adminRole';
import { daysUntil } from '@/screens/admin/proactive/metrics';
import { rankingNow } from '@/screens/admin/rankings/rankingModel';
import { todayAskHandler } from '@/screens/shared/today/search';
import type { AskRule, Dimension, KpiDef, MetricDef, ReportDef, Scope, TodayConfig } from '@/screens/shared/today/types';
import { isOpen, RISK_DEPTS, RISK_DRIVER_LIST, RISK_PROGRAMMES, riskRowsNow, summarise } from '@/store/atRisk';
import { eligibilityNeedsYou } from '@/store/eligibility';
import { IM_COURSES, internalNeedsYou, STATUS_LABEL as IM_LABEL, statusOf as imStatus, teacherName, waitingForMe } from '@/store/internalMarks';
import { faculty, light, n, pct, UPDATED } from '../vcData';
import { adminHooks, briefOf, budgetDeptsOf, budgetPlan, budgetProposalsReport, commonReports, dateLineOf, firstNameOf, helpdeskKpi, recordsToVerify } from './common';

/**
 * HOD's Today (Dr. Suresh Rao, School of Computing). One department only: its students at risk and their
 * interventions, attendance, internal marks, eligibility, question papers, faculty load from the class timetable
 * (CS_CLASSES), NBA faculty capacity, NAAC/NBA records to verify and its 2027-28 budget proposal. The institution
 * selector offers the department alone. Old Overview kept: "What matters today" (papers, attendance minimum,
 * timetable clashes), the Academic tile (Average attendance 84.0%, Students needing attention) and the Examination
 * tile (Question papers approved, Seating shortfalls), My indicators, since-last-brief and the help desk.
 */

const DEPT = 'comp';
const R = { academic: '/admin/intel/academic', risk: '/admin/intel/academic?tab=risk', attendance: '/admin/academics/attendance', exams: '/admin/intel/exams', internal: '/admin/exams/internal', elig: '/admin/exams/eligibility', timetable: '/admin/academics/timetable', faculty: '/admin/people/faculty', planning: '/admin/budget?tab=planning', actuals: '/admin/budget?tab=actuals', naac: '/admin/rankings?tab=naac', capacity: '/admin/rankings/indicator/cs-faculty-capacity', indicator: (s: string) => `/admin/rankings/indicator/${s}`, retention: '/admin/retention' };
const P = { students: 'Students', teaching: 'Teaching & Marks', faculty: 'Faculty', quality: 'NAAC & NBA', budget: 'Budget', service: 'Work & Service' };
const SCOPES: Scope[] = [{ id: DEPT, label: 'School of Computing', words: ['school of computing', 'computing', 'department', 'my department', 'cse', 'computer science'] }];
const DEPT_INFO = RISK_DEPTS.find((d) => d.id === DEPT)!;
const CS_PROGS = RISK_PROGRAMMES.filter((p) => p.dept === DEPT);
const CS_PAPERS = PAPERS.filter((p) => ['B.Tech CSE', 'B.Tech CSE (AI&ML)', 'BCA'].includes(p.name));
const csBudget = () => budgetDeptsOf((d) => d.schoolId === 'computing');
const deptRows = () => riskRowsNow().filter((r) => r.dept === DEPT);
const risk = () => summarise(deptRows(), 'group', DEPT_INFO.students);
const openDept = () => deptRows().filter(isOpen);
const hoursOf = (c: { start: string; end: string }) => (Number(c.end.slice(0, 2)) * 60 + Number(c.end.slice(3)) - (Number(c.start.slice(0, 2)) * 60 + Number(c.start.slice(3)))) / 60;
function load() {
  const m = new Map<string, { hours: number; classes: number; courses: Set<string> }>();
  CS_CLASSES.forEach((c) => {
    const x = m.get(c.teacher) ?? { hours: 0, classes: 0, courses: new Set<string>() };
    x.hours += hoursOf(c);
    x.classes += 1;
    x.courses.add(c.code);
    m.set(c.teacher, x);
  });
  return [...m.entries()].map(([t, x]) => ({ teacher: t, hours: x.hours, classes: x.classes, courses: [...x.courses] })).sort((a, b) => b.hours - a.hours);
}
const imCounts = () => {
  const st = IM_COURSES.map((c) => imStatus(c));
  return { waiting: st.filter(waitingForMe).length, missing: st.filter((s) => s === 'not-submitted').length, approved: st.filter((s) => s === 'approved').length, total: st.filter((s) => s !== 'no-students').length };
};

function kpis(role: AdminRole): KpiDef[] {
  const [ac, ex] = INTEL.dept;
  return [
    {
      id: 'attendance',
      label: 'Avg Attendance',
      icon: 'attendance',
      pillar: P.students,
      subtitle: 'Department attendance against the 75% minimum and students needing attention',
      get: () => {
        const v = parseFloat(ac.a.value);
        return { value: ac.a.value, change: ac.status, changeTone: ac.status === 'On track' ? 'success' : 'warning', target: `${ac.b.value} students needing attention · 75% minimum`, progress: v, light: light(v, 85, 75), source: 'Attendance register (biometric and class)', updated: UPDATED, to: R.academic };
      },
    },
    {
      id: 'students-at-risk',
      label: 'Students at Risk',
      icon: 'alert',
      pillar: P.students,
      subtitle: 'KAI early warning in your department, with interventions',
      get: () => {
        const r = risk();
        return { value: n(r.total), change: `${r.unassigned} without a mentor`, changeTone: r.unassigned ? 'danger' : 'success', target: `${pct(r.pct)} of ${n(r.enrolled)} students · ${r.high} high risk · ${pct(r.coverage, 0)} with an intervention`, progress: r.coverage, light: light(r.coverage, 80, 50), source: 'KAI early warning · students at risk', updated: UPDATED, to: R.risk };
      },
    },
    {
      id: 'papers',
      label: 'Question Papers Approved',
      icon: 'file',
      pillar: P.teaching,
      subtitle: `Your department’s papers for ${F.cycle}`,
      get: () => {
        const [done, of] = ex.a.value.split(' of ').map(Number);
        return { value: ex.a.value, change: `${ex.b.value} seating shortfalls`, changeTone: ex.b.value === '0' ? 'success' : 'danger', target: `${of - done} still to approve · print by ${F.printBy}`, progress: (done / of) * 100, light: done / of > 0.9 ? 'green' : 'amber', source: 'Examination office', updated: UPDATED, to: R.exams };
      },
    },
    {
      id: 'internal-marks',
      label: 'Internal Marks',
      icon: 'task',
      pillar: P.teaching,
      subtitle: 'Courses whose marks wait for your check, and courses not submitted',
      get: () => {
        const c = imCounts();
        return { value: String(c.waiting), change: `${c.missing} not submitted`, changeTone: c.missing ? 'danger' : 'success', target: `${c.approved} of ${c.total} sent to the exam cell`, progress: c.total ? (c.approved / c.total) * 100 : 0, light: c.missing ? 'amber' : 'green', source: 'Internal marks', updated: UPDATED, to: R.internal };
      },
    },
    {
      id: 'teaching-load',
      label: 'Teaching Load',
      icon: 'calendar',
      pillar: P.faculty,
      subtitle: 'Weekly contact hours per teacher from the class timetable',
      // No module page shows contact hours per teacher: the card opens Ask on the same measure (hours per teacher from the class timetable)
      open: () => todayAskHandler()?.('Teaching load per teacher'),
      get: () => {
        const l = load();
        const hrs = l.reduce((x, t) => x + t.hours, 0);
        return { value: `${hrs} h`, change: `${CS_CLASSES.length} classes a week`, changeTone: 'info', target: `${l.length} teachers · most ${l[0].teacher} (${l[0].hours} h)`, progress: Math.min(100, (l[0].hours / 18) * 100), light: l[0].hours > 16 ? 'amber' : 'green', source: 'Class timetable · School of Computing', updated: UPDATED, to: R.timetable };
      },
    },
    {
      id: 'faculty-capacity',
      label: 'Student–Faculty Ratio',
      icon: 'users',
      pillar: P.faculty,
      subtitle: 'NBA faculty capacity (verified records only) and vacancies',
      get: () => {
        const nb = rankingNow().nba;
        const f = faculty('ku').rows.find((r) => r.id === DEPT)!;
        return { value: `${nb.csRatio.toFixed(1)}:1`, change: `${f.open} posts vacant`, changeTone: nb.csRatio <= 15 ? 'success' : 'warning', target: `NBA full marks 15:1 · ${nb.csPending} records to verify · ${f.filled} of ${f.sanctioned} posts filled`, progress: Math.min(100, (15 / nb.csRatio) * 100), light: nb.csRatio <= 15 ? 'green' : nb.csRatio <= 20 ? 'amber' : 'red', source: 'Connected indicators · HR records', updated: UPDATED, to: R.capacity };
      },
    },
    {
      id: 'budget-proposal',
      label: 'Budget Proposal 2027-28',
      icon: 'bank',
      pillar: P.budget,
      subtitle: 'Your departments’ proposals and where they stand',
      get: () => {
        const p = budgetPlan(role, csBudget());
        const sent = p.rows.filter((r) => !r.needsMe).length;
        return { value: `₹${p.proposed.toFixed(2)} Cr`, change: p.needsMe.length ? `${p.needsMe.length} to submit` : 'All submitted', changeTone: p.needsMe.length ? 'warning' : 'success', target: `${sent} of ${p.rows.length} sent on · ₹${p.approved26.toFixed(2)} Cr this year`, progress: (sent / p.rows.length) * 100, light: p.needsMe.length ? 'amber' : 'green', source: 'Budgeting · 2027-28 proposals', updated: UPDATED, to: R.planning };
      },
    },
    {
      id: 'naac-records',
      label: 'Records to Verify',
      icon: 'shield',
      pillar: P.quality,
      subtitle: 'NAAC and NBA evidence records waiting for your verification',
      get: () => {
        const recs = recordsToVerify(role);
        const k = recs.reduce((x, r) => x + r.pending, 0);
        return { value: String(k), change: `${recs.length} indicators`, changeTone: k ? 'warning' : 'success', target: `NAAC SSR in ${daysUntil('2027-01-30')} days · ${(INSTX as any).ku.naac.grade} → A+`, progress: k ? 50 : 100, light: k ? 'amber' : 'green', source: 'Connected indicators', updated: UPDATED, to: recs[0] ? R.indicator(recs[0].slug) : R.naac };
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
      title: 'Students at risk in your department',
      pillar: P.students,
      subtitle: 'By programme, by driver and by year, with interventions',
      defaultSpan: 2,
      views: [
        { id: 'prog', label: 'By programme' },
        { id: 'driver', label: 'By driver' },
        { id: 'year', label: 'By year' },
      ],
      get: (_s, view) => {
        const r = risk();
        const rows = openDept();
        const by = CS_PROGS.map((p) => ({ p, xs: rows.filter((x) => x.prog === p.id) })).filter((x) => x.xs.length);
        const base = {
          sub: `${n(r.total)} flagged · ${r.unassigned} without a mentor`,
          pill: r.unassigned ? { text: `${r.unassigned} unassigned`, tone: 'danger' as const } : undefined,
          summary: `${n(r.total)} School of Computing students are at risk; ${r.unassigned} have no mentor yet and ${r.active} interventions are under way.`,
          table: { columns: ['Programme', 'At risk', 'High', 'Unassigned', 'In progress'], rows: by.map(({ p, xs }) => [p.name, xs.length, xs.filter((x) => x.tier === 'High').length, xs.filter((x) => x.status === 'Unassigned').length, xs.filter((x) => x.status === 'In progress' || x.status === 'Assigned').length]), rowTo: by.map(() => R.risk) },
          to: R.risk,
          source: 'KAI early warning · students at risk',
          updated: UPDATED,
        };
        if (view === 'driver') return { ...base, visual: { kind: 'hbars', items: RISK_DRIVER_LIST.map((k) => ({ label: k, value: r.byDriver[k] ?? 0, display: String(r.byDriver[k] ?? 0), to: R.risk })) } };
        if (view === 'year') return { ...base, visual: { kind: 'bars', categories: ['Year 1', 'Year 2', 'Year 3', 'Year 4'], series: [{ label: 'Students at risk', values: r.byYear, color: '#F43F5E' }] } };
        return { ...base, visual: { kind: 'bars', stacked: true, categories: by.map(({ p }) => p.name), categoryTo: by.map(() => R.risk), series: [{ label: 'Unassigned', values: by.map(({ xs }) => xs.filter((x) => x.status === 'Unassigned').length), color: '#F43F5E' }, { label: 'With a mentor', values: by.map(({ xs }) => xs.filter((x) => x.status !== 'Unassigned').length), color: '#173B9B' }] } };
      },
    },
    {
      id: 'internal-marks',
      title: 'Internal marks by course',
      pillar: P.teaching,
      subtitle: 'Submitted, waiting for your check, returned or sent to the exam cell',
      defaultSpan: 2,
      get: () => {
        const cs = IM_COURSES.filter((c) => imStatus(c) !== 'no-students');
        const todo = internalNeedsYou();
        return {
          pill: { text: `${imCounts().waiting} waiting`, tone: imCounts().waiting ? 'warning' : 'success' },
          summary: `${imCounts().waiting} courses wait for your check and ${imCounts().missing} have no marks yet.`,
          table: { columns: ['Course', 'Teacher', 'Status'], rows: cs.map((c) => [`${c.code} ${c.title}`, teacherName(c), IM_LABEL[imStatus(c)]]), rowTo: cs.map((c) => `/admin/exams/internal/${c.code}`) },
          visual: { kind: 'list', items: (todo.length ? todo : [{ id: 'ok', title: 'No marks wait for you', meta: `${imCounts().approved} courses sent to the exam cell`, to: R.internal }]).slice(0, 4).map((t) => ({ title: t.title, sub: t.meta, tone: todo.length ? ('warning' as const) : ('success' as const), to: t.to, action: todo.length ? { label: 'Check', to: t.to } : undefined })) },
          to: R.internal,
          source: 'Internal marks',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'teaching-load',
      title: 'Teaching load',
      pillar: P.faculty,
      subtitle: 'Weekly contact hours and courses per teacher (class timetable)',
      defaultSpan: 2,
      get: () => {
        const l = load();
        return {
          summary: `${l[0].teacher} teaches the most (${l[0].hours} hours a week across ${l[0].courses.length} courses).`,
          table: { columns: ['Teacher', 'Hours a week', 'Classes', 'Courses'], rows: l.map((t) => [t.teacher, t.hours, t.classes, t.courses.join(', ')]), rowTo: l.map(() => R.timetable) },
          visual: { kind: 'hbars', items: l.map((t) => ({ label: t.teacher, value: t.hours, display: `${t.hours} h · ${t.classes} classes`, tone: t.hours > 16 ? 'warning' : 'info', to: R.timetable })) },
          to: R.timetable,
          source: 'Class timetable · School of Computing',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'papers',
      title: 'Question papers',
      pillar: P.teaching,
      subtitle: `Your programmes’ papers for ${F.cycle}`,
      defaultSpan: 1,
      get: () => ({
        summary: `${CS_PAPERS.reduce((x, p) => x + p.late, 0)} of your papers are late; printing needs them by ${F.printBy}.`,
        table: { columns: ['Programme', 'Approved', 'Papers', 'Late'], rows: CS_PAPERS.map((p) => [p.name, p.approved, p.total, p.late]), rowTo: CS_PAPERS.map(() => R.exams) },
        visual: { kind: 'progress', items: CS_PAPERS.map((p) => ({ label: p.name, display: `${p.approved} / ${p.total}`, pct: (p.approved / p.total) * 100, light: p.late ? 'amber' : 'green', note: `${p.late} late · ${p.notSubmitted} not submitted`, to: R.exams })) },
        to: R.exams,
        source: 'Examination office',
        updated: UPDATED,
      }),
    },
    {
      id: 'eligibility',
      title: 'Exam eligibility',
      pillar: P.teaching,
      subtitle: 'The eligibility list to certify before hall tickets',
      defaultSpan: 1,
      get: () => {
        const todo = eligibilityNeedsYou();
        return {
          summary: todo.length ? todo[0].meta : 'The eligibility list is certified.',
          table: { columns: ['Task', 'Detail'], rows: todo.map((t) => [t.title, t.meta]), rowTo: todo.map((t) => t.to) },
          visual: { kind: 'list', items: (todo.length ? todo : [{ id: 'done', title: 'Eligibility list certified', meta: `Hall tickets ${F.hallTickets}`, to: R.elig }]).map((t) => ({ title: t.title, sub: t.meta, tone: todo.length ? ('warning' as const) : ('success' as const), to: t.to, action: todo.length ? { label: 'Open', to: t.to } : undefined })) },
          to: R.elig,
          source: 'Attendance register · eligibility rules',
          updated: UPDATED,
        };
      },
    },
    budgetProposalsReport(role, P.budget, csBudget, 'department'),
    {
      id: 'records-to-verify',
      title: 'NAAC and NBA records to verify',
      pillar: P.quality,
      subtitle: 'Evidence records for your department’s indicators',
      defaultSpan: 1,
      get: () => {
        const recs = recordsToVerify(role);
        return {
          summary: recs.length ? `${recs.reduce((x, r) => x + r.pending, 0)} records wait for you; verified records move NBA, NAAC and NIRF.` : 'No records wait for your verification.',
          table: { columns: ['Indicator', 'Pending', 'Used by'], rows: recs.map((r) => [r.title, r.pending, r.usedBy]), rowTo: recs.map((r) => R.indicator(r.slug)) },
          visual: { kind: 'list', items: recs.map((r) => ({ title: r.title, sub: r.usedBy, metric: `${r.pending} pending`, tone: 'warning' as const, to: R.indicator(r.slug), action: { label: 'Verify', to: R.indicator(r.slug) } })) },
          to: R.naac,
          source: 'Connected indicators',
          updated: UPDATED,
        };
      },
    },
  ];
}

const DIMENSIONS: Dimension[] = [
  { id: 'programme', label: 'Programme', words: ['programme', 'programmes', 'program', 'programs'] },
  { id: 'driver', label: 'Driver', words: ['driver', 'drivers', 'cause', 'causes', 'reason'] },
  { id: 'year', label: 'Year of study', words: ['by year', 'year of study', 'cohort'] },
  { id: 'teacher', label: 'Teacher', words: ['teacher', 'teachers', 'faculty member', 'per faculty'] },
  { id: 'course', label: 'Course', words: ['course', 'courses', 'subject'] },
  { id: 'day', label: 'Day', words: ['day', 'days', 'weekday'] },
];
const CUR = ['Odd semester 2026-27'];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const METRICS: MetricDef[] = [
  {
    id: 'at-risk',
    label: 'Students at risk',
    pillar: P.students,
    words: ['at risk', 'at-risk', 'student risk', 'early warning', 'dropout', 'risk', 'mentees'],
    dimensions: ['programme', 'driver', 'year'],
    defaultDimension: 'programme',
    periods: CUR,
    defaultVisual: 'bar',
    compute: ({ dimension }) => {
      const r = risk();
      const rows = openDept();
      const out =
        dimension === 'driver'
          ? RISK_DRIVER_LIST.map((k) => ({ label: k, value: r.byDriver[k] ?? 0, display: String(r.byDriver[k] ?? 0), to: R.risk }))
          : dimension === 'year'
            ? r.byYear.map((v, i) => ({ label: `Year ${i + 1}`, value: v, display: String(v), to: R.risk }))
            : CS_PROGS.map((p) => ({ label: p.name, value: rows.filter((x) => x.prog === p.id).length, display: `${rows.filter((x) => x.prog === p.id).length} of ${p.enrolled}`, to: R.risk }));
      return { headline: `${r.total} students`, headlineSub: `${pct(r.pct)} of ${n(r.enrolled)} · ${r.unassigned} without a mentor`, rows: out, to: R.risk, source: 'KAI early warning · students at risk', updated: UPDATED };
    },
  },
  {
    id: 'load',
    label: 'Teaching load',
    pillar: P.faculty,
    words: ['teaching load', 'workload', 'load', 'contact hours', 'hours'],
    dimensions: ['teacher', 'day'],
    defaultDimension: 'teacher',
    periods: CUR,
    defaultVisual: 'bar',
    compute: ({ dimension }) => {
      const l = load();
      const rows = dimension === 'day' ? DAYS.map((d, i) => ({ label: d, value: CS_CLASSES.filter((c) => c.day === i + 1).reduce((x, c) => x + hoursOf(c), 0), display: `${CS_CLASSES.filter((c) => c.day === i + 1).reduce((x, c) => x + hoursOf(c), 0)} h · ${CS_CLASSES.filter((c) => c.day === i + 1).length} classes`, to: R.timetable })) : l.map((t) => ({ label: t.teacher, value: t.hours, display: `${t.hours} h · ${t.courses.join(', ')}`, to: R.timetable }));
      return { headline: `${l.reduce((x, t) => x + t.hours, 0)} hours a week`, headlineSub: `${CS_CLASSES.length} classes · ${l.length} teachers`, rows, columns: [dimension === 'day' ? 'Day' : 'Teacher', 'Contact hours'], to: R.timetable, source: 'Class timetable · School of Computing', updated: UPDATED };
    },
  },
  {
    id: 'internal',
    label: 'Internal marks',
    pillar: P.teaching,
    words: ['internal marks', 'internals', 'marks', 'continuous assessment'],
    dimensions: ['course'],
    defaultDimension: 'course',
    periods: CUR,
    defaultVisual: 'table',
    compute: () => {
      const cs = IM_COURSES.filter((c) => imStatus(c) !== 'no-students');
      const c = imCounts();
      return { headline: `${c.waiting} waiting for you`, headlineSub: `${c.missing} not submitted · ${c.approved} sent to the exam cell`, rows: cs.map((x) => ({ label: `${x.code} ${x.title}`, value: waitingForMe(imStatus(x)) ? 1 : 0, display: IM_LABEL[imStatus(x)], note: teacherName(x), to: `/admin/exams/internal/${x.code}` })), columns: ['Course', 'Status'], to: R.internal, source: 'Internal marks', updated: UPDATED };
    },
  },
  {
    id: 'papers',
    label: 'Question papers',
    pillar: P.teaching,
    words: ['question paper', 'question papers', 'papers'],
    dimensions: ['programme'],
    defaultDimension: 'programme',
    periods: [F.cycle],
    defaultVisual: 'progress',
    compute: () => ({ headline: INTEL.dept[1].a.value, headlineSub: `Approved · print by ${F.printBy}`, rows: CS_PAPERS.map((p) => ({ label: p.name, value: (p.approved / p.total) * 100, pct: (p.approved / p.total) * 100, display: `${p.approved} of ${p.total} · ${p.late} late`, light: p.late ? ('amber' as const) : ('green' as const), to: R.exams })), columns: ['Programme', 'Approved of papers'], to: R.exams, source: 'Examination office', updated: UPDATED }),
  },
];

const ASK_RULES: AskRule[] = [
  {
    id: 'mentor',
    match: /mentor|unassigned|who (needs|should).*(help|call)|without (a )?mentor/i,
    answer: () => {
      const un = openDept().filter((x) => x.status === 'Unassigned').sort((a, b) => b.score - a.score);
      return {
        headline: `${un.length} at-risk students in your department have no mentor yet`,
        body: un.length ? `The highest risk is ${un[0].name} (${un[0].reason}). Assign a faculty advisor from Students at risk; the mentor gets a task in the faculty portal and the student sees a support plan.` : 'Every at-risk student has a mentor.',
        table: { title: 'Students without a mentor', columns: ['Student', 'Year', 'Main driver', 'Why'], rows: un.slice(0, 10).map((x) => [x.name, x.year, x.drivers[0], x.reason]), rowTo: un.slice(0, 10).map(() => R.risk) },
        sources: ['KAI early warning · students at risk'],
        period: CUR[0],
        followUps: ['Students at risk by driver', 'Teaching load by teacher', 'Internal marks by course'],
        investigate: { label: 'Assign mentors', to: R.risk },
        pin: { prompt: 'Students at risk by programme', title: 'Students at risk by programme', metric: 'at-risk', dimension: 'programme', period: CUR[0], scope: 'selected', visual: 'bar' },
        context: { metric: 'at-risk', dimension: 'programme' },
      };
    },
  },
];

export function deptToday(role: AdminRole, extra: Partial<TodayConfig> = {}): TodayConfig {
  return {
    userId: role.key,
    firstName: firstNameOf(role),
    dateLine: dateLineOf(role),
    scopes: SCOPES,
    defaultScope: DEPT,
    kpis: kpis(role),
    defaultKpis: ['attendance', 'students-at-risk', 'papers', 'internal-marks', 'teaching-load', 'faculty-capacity', 'budget-proposal', 'naac-records'],
    reports: reports(role),
    defaultReports: ['decisions', 'students-at-risk', 'internal-marks', 'teaching-load', 'papers', 'eligibility', 'budget-proposals', 'records-to-verify', 'my-indicators', 'helpdesk'],
    pillars: [P.students, P.teaching, P.faculty, P.quality, P.budget, P.service],
    metrics: METRICS,
    dimensions: DIMENSIONS,
    vague: [{ words: ['performance', 'how are we doing', 'kpi', 'overview', 'health', 'status', 'progress'], question: 'Which measure should the report show?', metrics: ['at-risk', 'internal', 'papers', 'load'] }],
    unavailable: [
      { words: ['other school', 'other department', 'engineering', 'management', 'law', 'university-wide', 'all schools'], label: 'other departments (you see the School of Computing only)' },
      { words: ['fee', 'fees', 'overdue', 'collection'], label: 'fees (not part of your access)' },
      { words: ['placement', 'salary', 'ctc'], label: 'placements' },
      { words: ['alumni', 'donation'], label: 'alumni giving' },
    ],
    chips: [
      { kind: 'add', label: 'Students at risk by programme', prompt: 'Students at risk by programme' },
      { kind: 'add', label: 'Teaching load by teacher', prompt: 'Teaching load by teacher' },
      { kind: 'add', label: 'Internal marks by course', prompt: 'Internal marks by course' },
      { kind: 'ask', label: 'Who still needs a mentor?', prompt: 'Who still needs a mentor?' },
    ],
    brief: briefOf(role, {
      priorities: () => {
        const p = budgetPlan(role, csBudget());
        return [
          { id: 'hp-mentor', title: 'Give every at-risk student a mentor', pill: `${risk().unassigned} left`, sub: `${risk().total} flagged in your department`, tone: risk().unassigned ? 'warning' : 'success', to: R.risk, action: { label: 'Assign mentors', to: R.risk } },
          { id: 'hp-budget', title: 'Submit the 2027-28 budget proposal', pill: p.needsMe.length ? `${p.needsMe.length} to submit` : 'Submitted', sub: `₹${p.proposed.toFixed(2)} Cr across ${p.rows.length} departments`, tone: p.needsMe.length ? 'warning' : 'success', to: R.planning, action: { label: 'Open Budget Planning', to: R.planning } },
        ];
      },
      upcoming: () => [
        { id: 'u-print', title: 'Question papers to print', sub: `${INTEL.dept[1].a.value} approved`, due: F.printByIso, to: R.exams },
        { id: 'u-hall', title: 'Hall tickets', sub: 'Certify eligibility first', due: F.hallTicketsIso, to: R.elig },
        { id: 'u-budget', title: 'Budget proposal due to the Dean', sub: 'Budget Planning', due: '2027-01-15', to: R.planning },
        { id: 'u-naac', title: 'NAAC SSR submission', sub: 'Your evidence records feed it', due: '2027-01-30', to: R.naac },
      ],
      waiting: () => [...internalNeedsYou(), ...eligibilityNeedsYou()].map((t) => ({ id: t.id, title: t.title, sub: t.meta, to: t.to, action: { label: 'Open', to: t.to } })),
    }),
    askRules: ASK_RULES,
    askSuggestions: ['Who still needs a mentor?', 'Students at risk by driver', 'Teaching load by day'],
    // The role's own wording (not the Vice-Chancellor's "University Pulse" / "leadership brief")
    labels: { pulse: 'Department pulse', brief: 'Your brief', reports: 'Department reports', scope: 'Department', board: 'Today' },
    search: () => [],
    ...adminHooks(role),
    ...extra,
  };
}
