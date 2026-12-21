import type { ReactNode } from 'react';
import { allCommands } from '@/data/commands.sample';
import { type FacultyWatch } from '@/layout/askKai/facultyWatch';
import { follows } from '@/store/follows';
import { todaySearchItems } from '@/screens/shared/today/store';
import { todayAskHandler } from '@/screens/shared/today/search';
import { attendancePct } from '@/data/students.sample';
import type { Phase } from '@/layout/PortalContext';
import { visibleItems, type BriefSettings } from '@/layout/topbar/briefStore';
import type { AskRule, BriefCard, Dimension, KpiDef, Light, MetricDef, ReportDef, Scope, SearchItem, SearchKind, TodayConfig } from '@/screens/shared/today/types';
import { ApprovalsBody, AttendanceBody, ClassPulseBody, ExamsBody, MarksBody, NeedsAttentionBody, NextActionsBody, TimeTableBody } from '../FacultyHomeDash';
import { buildBrief } from '../homeBrief';
import {
  CLASS_PULSE,
  CONTACT_HOURS,
  EXAM_DATES,
  EXAM_DUTIES,
  FAC_PERIOD,
  FAC_UPDATED,
  LINE,
  MARKS,
  TODAY_CLASSES,
  TODAY_LABEL,
  appraisal,
  approvals,
  approvalsTotal,
  attendance,
  backlog,
  classesThisWeek,
  courseLabel,
  coursesIn,
  marksFor,
  menteePlacements,
  mentees,
  needsAttention,
  nextActions,
  passRate,
  pulseFor,
  taught,
} from './facultyData';

/**
 * Dr. Mallika K's Today (Rubina's VC command centre adapted to a faculty member, Dec 2026): her classes, attendance,
 * marking, mentees and appraisal as KPIs; a brief of exceptions, changes since her morning brief, priorities, what she
 * follows and what is coming up; every Home dashboard card as a catalog report plus attendance vs pass rate, mentee
 * risk, mentee placements and appraisal; AI reports and Ask over her own courses only. Scope = her courses.
 */

export const FAC_USER = 'faculty:mallika';
const R = {
  attendance: '/attendance',
  students: '/students',
  mentoring: '/students/mentoring',
  marks: '/internal-exam',
  courses: '/courses',
  exams: '/exams',
  timetable: '/timetable',
  priorities: '/priorities',
  leave: '/attendance/leave',
  swaps: '/class-swaps',
  placements: '/placements/mentees',
  tune: '/brief/tune',
};
const SRC = {
  att: 'Attendance register · your courses',
  marks: 'Marks entry and evaluation · your courses',
  risk: 'KAI early warning · mentoring log (shared at-risk store)',
  cas: 'CAS self-appraisal · filled from Vedhra records',
  tt: 'Your published timetable',
  appr: 'Leave requests and class swaps',
  place: 'Placement cell · readiness model',
};

export const FAC_SCOPES = (): Scope[] => [
  { id: 'all', label: 'All my courses', words: ['all my courses', 'all courses', 'my courses', 'overall'] },
  ...taught().map((c) => ({ id: c.id, label: courseLabel(c), words: [c.code.toLowerCase(), c.id, c.name.toLowerCase()] })),
];
const scopeName = (s: string) => FAC_SCOPES().find((x) => x.id === s)?.label ?? s;
const lightOf = (v: number, green: number, amber: number): Light => (v >= green ? 'green' : v >= amber ? 'amber' : 'red');
const pct1 = (v: number) => `${v.toFixed(1)}%`;
const courseNote = (s: string) => (s === 'all' ? undefined : 'All your courses (not split by course)');

/* ── KPIs ── */
const KPIS: KpiDef[] = [
  {
    id: 'attendance',
    label: 'Class attendance',
    icon: 'attendance',
    pillar: 'Teaching',
    subtitle: `Average attendance in your courses against the ${LINE}% minimum`,
    get: (s) => {
      const a = attendance(s);
      if (!a.students) return null;
      return { value: pct1(a.avg), change: `${a.below} below ${LINE}%`, changeTone: a.below ? 'warning' : 'success', target: `Minimum ${LINE}% per student · ${a.students} students in ${a.rows.length} course${a.rows.length === 1 ? '' : 's'}`, progress: a.avg, light: a.below > 2 ? 'amber' : lightOf(a.avg, 80, 75), source: SRC.att, updated: FAC_UPDATED, to: R.students };
    },
  },
  {
    id: 'pass-rate',
    label: 'Pass rate',
    icon: 'chart',
    pillar: 'Teaching',
    subtitle: 'Students passing the latest marked assessment in each course',
    // No page shows this across all your courses: the card opens Ask on the same measure and source
    open: () => todayAskHandler()?.('Pass rate by course'),
    get: (s) => {
      const p = passRate(s);
      if (!p.of) return null;
      return { value: `${p.pct.toFixed(0)}%`, change: `${p.passed} of ${p.of} passed`, changeTone: p.pct >= 80 ? 'success' : 'warning', target: `Latest assessment per course · pass mark 40%`, progress: p.pct, light: lightOf(p.pct, 85, 70), source: SRC.marks, updated: FAC_UPDATED, to: R.courses };
    },
  },
  {
    id: 'mentees-at-risk',
    label: 'Mentees at risk',
    icon: 'alert',
    pillar: 'Students & mentoring',
    subtitle: 'Students the HOD assigned you, from KAI early warning',
    get: (s) => {
      const m = mentees();
      const covered = m.open.length ? ((m.open.length - m.unstarted) / m.open.length) * 100 : 100;
      return { value: m.open.length ? String(m.open.length) : 'No mentees', change: m.open.length ? `${m.high} high risk` : 'None handed to you yet', changeTone: m.high ? 'danger' : 'success', target: `${m.active} in progress · ${m.unstarted} not started · ${m.resolved} resolved`, progress: covered, light: m.unstarted ? 'amber' : 'green', source: SRC.risk, updated: 'Live', to: R.mentoring, scopeNote: courseNote(s) };
    },
  },
  {
    id: 'grading',
    label: 'Marking due',
    icon: 'edit',
    pillar: 'Assessment',
    subtitle: 'Marks drafted or missing in your courses',
    // No page shows this across all your courses: the card opens Ask on the same measure and source
    open: () => todayAskHandler()?.('Marking backlog'),
    get: (s) => {
      const total = MARKS.done + MARKS.draft + MARKS.missing;
      return { value: String(backlog()), change: `${MARKS.missing} missing`, changeTone: MARKS.missing ? 'danger' : 'success', target: `${MARKS.done} of ${total} marks done · ${MARKS.draft} drafts to approve`, progress: (MARKS.done / total) * 100, light: MARKS.missing ? 'amber' : 'green', source: SRC.marks, updated: FAC_UPDATED, to: R.marks, scopeNote: courseNote(s) };
    },
  },
  {
    id: 'classes',
    label: 'Classes this week',
    icon: 'calendar',
    pillar: 'Teaching',
    subtitle: 'Sessions on your timetable this week and contact hours this year',
    get: () => ({ value: String(classesThisWeek()), change: `${TODAY_CLASSES.length} today`, changeTone: 'info', target: `${CONTACT_HOURS} contact hours this year · ${TODAY_LABEL}`, progress: (classesThisWeek() / 6) * 100, light: 'green', source: SRC.tt, updated: FAC_UPDATED, to: R.timetable }),
  },
  {
    id: 'research',
    label: 'Research output',
    icon: 'thesis',
    pillar: 'Research & growth',
    subtitle: 'Papers this year and appraisal points for the next stage',
    get: () => {
      const a = appraisal();
      return { value: `${a.papers.from.match(/^(\d+)/)?.[1] ?? '—'} papers`, change: `${a.papers.points} of ${a.papers.max} pts`, changeTone: 'info', target: `CAS ${a.total} of ${a.needed} points · due ${a.cas.due.replace(' 2026', '')}`, progress: (a.total / a.needed) * 100, light: a.total >= a.needed ? 'green' : 'amber', source: SRC.cas, updated: FAC_UPDATED, to: R.priorities };
    },
  },
  {
    id: 'approvals',
    label: 'Approvals waiting',
    icon: 'check',
    pillar: 'Service & approvals',
    subtitle: 'Leave, class swaps, signatures and supervision',
    get: () => {
      const a = approvals();
      const n = approvalsTotal();
      return { value: String(n), change: `${a.leave.length} leave · ${a.swaps.length} swaps`, changeTone: n ? 'warning' : 'success', target: 'Answer within 2 working days', progress: n ? 50 : 100, light: n > 3 ? 'amber' : 'green', source: SRC.appr, updated: 'Live', to: R.leave };
    },
  },
  {
    id: 'exam-duties',
    label: 'Exam duties',
    icon: 'exam',
    pillar: 'Assessment',
    subtitle: 'End-semester duties, papers and scripts',
    get: () => {
      const open = EXAM_DUTIES.reduce((n, d) => n + d.value, 0);
      return { value: String(open), change: `End-sems ${EXAM_DATES[0].sub}`, changeTone: 'info', target: EXAM_DUTIES.map((d) => `${d.label} ${d.value}`).join(' · '), progress: open ? 40 : 100, light: open ? 'amber' : 'green', source: 'Exam cell', updated: FAC_UPDATED, to: R.exams };
    },
  },
];

/* ── Reports: every Home dashboard card, plus the command-centre reports ── */
const custom = (render: () => ReactNode) => ({ kind: 'custom' as const, render });
function reports(): ReportDef[] {
  return [
    {
      id: 'timetable',
      title: 'Time Table',
      pillar: 'Teaching',
      subtitle: 'This week by day and today’s classes',
      defaultSpan: 1,
      get: () => ({
        sub: TODAY_LABEL,
        summary: `${classesThisWeek()} classes this week; ${TODAY_CLASSES.length} today (${TODAY_CLASSES.map((c) => `${c.code} at ${c.time}`).join(', ')}).`,
        table: { columns: ['Class', 'Room', 'Time'], rows: TODAY_CLASSES.map((c) => [`${c.code} · ${c.title}`, c.room, c.time]), rowTo: TODAY_CLASSES.map((c) => `/courses/${c.course}`) },
        visual: custom(() => <TimeTableBody />),
        more: { label: 'All', to: R.timetable },
        to: R.timetable,
        source: SRC.tt,
        updated: FAC_UPDATED,
      }),
    },
    {
      id: 'next-actions',
      title: 'Next actions',
      pillar: 'Teaching',
      subtitle: 'What needs you next, by urgency',
      defaultSpan: 1,
      get: () => {
        const a = nextActions();
        return { sub: `${a.length} open`, summary: a.map((x) => `${x.title} (${x.sub})`).join('; '), table: { columns: ['Action', 'Due', 'Priority'], rows: a.map((x) => [x.title, x.sub, x.badge.label]), rowTo: a.map((x) => x.to) }, visual: custom(() => <NextActionsBody />), to: '/tasks', source: 'KAI brief · attendance, marks and rosters', updated: FAC_UPDATED };
      },
    },
    {
      id: 'approvals',
      title: 'Approvals',
      pillar: 'Service & approvals',
      subtitle: 'Leave, class swaps, signatures and supervision',
      defaultSpan: 1,
      get: () => {
        const a = approvals();
        return { pill: approvalsTotal() ? { text: String(approvalsTotal()), tone: 'warning' } : undefined, summary: a.counts.map((c) => `${c.label} ${c.value}`).join(' · '), table: { columns: ['Request', 'Waiting'], rows: a.counts.map((c) => [c.label, c.value]), rowTo: a.counts.map((c) => c.to) }, visual: custom(() => <ApprovalsBody />), to: R.leave, source: SRC.appr, updated: 'Live' };
      },
    },
    {
      id: 'attendance',
      title: 'Attendance',
      pillar: 'Teaching',
      subtitle: `Average by course against the ${LINE}% minimum`,
      defaultSpan: 1,
      get: (s) => {
        const a = attendance(s);
        if (!a.students) return null;
        return { sub: `min ${LINE}%`, summary: `Average ${pct1(a.avg)} across ${a.students} students; ${a.below} below ${LINE}%.`, table: { columns: ['Course', 'Average', `Below ${LINE}%`], rows: a.rows.map((r) => [courseLabel(r.course), pct1(r.avg), r.below.length]), rowTo: a.rows.map(() => R.attendance) }, visual: custom(() => <AttendanceBody scope={s} />), more: { label: 'All', to: R.attendance }, to: R.attendance, source: SRC.att, updated: FAC_UPDATED };
      },
    },
    {
      id: 'needs-attention',
      title: 'Needs attention',
      pillar: 'Students & mentoring',
      subtitle: `Students below ${LINE}% attendance in your courses`,
      defaultSpan: 1,
      get: (s) => {
        const list = needsAttention(s);
        const total = coursesIn(s).reduce((n, c) => n + c.students.length, 0);
        return { sub: `${list.length} of ${total}`, pill: list.length ? { text: String(list.length), tone: 'danger' } : undefined, summary: list.length ? `${list.length} students are below ${LINE}%; lowest is ${list[0].name} (${pct1(list[0].pct)}, ${list[0].course.code}).` : `No one is below ${LINE}%.`, table: { columns: ['Student', 'Course', 'Attendance'], rows: list.map((x) => [x.name, x.course.code, pct1(x.pct)]), rowTo: list.map((x) => x.to) }, visual: custom(() => <NeedsAttentionBody scope={s} />), more: list.length > 3 ? { label: `View all ${list.length}`, to: R.students } : { label: 'All', to: R.students }, to: R.students, source: SRC.att, updated: FAC_UPDATED };
      },
    },
    {
      id: 'marks-pipeline',
      title: 'Marks pipeline',
      pillar: 'Assessment',
      subtitle: 'Marks done, drafted and missing; assessments still open',
      defaultSpan: 1,
      get: (s) => {
        const rows = marksFor(s);
        return { pill: MARKS.missing ? { text: `${MARKS.missing} missing`, tone: 'danger' } : undefined, summary: `${MARKS.done} done, ${MARKS.draft} drafts, ${MARKS.missing} missing.`, table: { columns: ['Assessment', 'Marked'], rows: rows.map((r) => [r.title, `${r.done} / ${r.of}`]), rowTo: rows.map(() => R.marks) }, visual: custom(() => <MarksBody />), more: { label: 'All', to: R.marks }, to: R.marks, source: SRC.marks, updated: FAC_UPDATED };
      },
    },
    {
      id: 'class-pulse',
      title: 'Class pulse',
      pillar: 'Teaching',
      subtitle: 'Latest assessment per course: passed and average',
      defaultSpan: 1,
      get: (s) => {
        const rows = pulseFor(s);
        return { summary: rows.map((r) => `${r.title}: ${r.passed} of ${r.of} passed, average ${r.avg}%`).join('; '), table: { columns: ['Assessment', 'Passed', 'Average'], rows: rows.map((r) => [r.title, `${r.passed} of ${r.of}`, `${r.avg}%`]), rowTo: rows.map((r) => `/courses/${r.course}`) }, visual: custom(() => <ClassPulseBody />), more: { label: 'All', to: R.courses }, to: R.courses, source: SRC.marks, updated: FAC_UPDATED };
      },
    },
    {
      id: 'exams-dates',
      title: 'Exams & dates',
      pillar: 'Assessment',
      subtitle: 'Exam window, holidays and your exam duties',
      defaultSpan: 1,
      get: () => ({ summary: `${EXAM_DATES.map((e) => `${e.title} ${e.sub}`).join('; ')}. ${EXAM_DUTIES.map((d) => `${d.label} ${d.value}`).join(', ')}.`, table: { columns: ['Date', 'What'], rows: [...EXAM_DATES.map((e) => [`${e.day} ${e.mon}`, `${e.title} · ${e.sub}`]), ...EXAM_DUTIES.map((d) => ['Duty', `${d.label}: ${d.value}`])], rowTo: [...EXAM_DATES.map((e) => e.to), ...EXAM_DUTIES.map((d) => d.to)] }, visual: custom(() => <ExamsBody />), more: { label: 'All', to: R.exams }, to: R.exams, source: 'Exam cell · academic calendar', updated: FAC_UPDATED }),
    },
    {
      id: 'attendance-vs-pass',
      title: 'Attendance vs pass rate',
      pillar: 'Teaching',
      subtitle: 'Per course: average attendance against the latest pass rate',
      defaultSpan: 2,
      get: (s) => {
        const a = attendance(s).rows;
        const rows = a.map((r) => {
          const p = CLASS_PULSE.find((x) => x.course === r.course.id);
          return { c: r.course, att: r.avg, pass: p ? (p.passed / p.of) * 100 : 0, label: p?.title ?? '—' };
        });
        if (!rows.length) return null;
        const low = [...rows].sort((x, y) => x.pass - y.pass)[0];
        return {
          sub: 'Latest marked assessment per course',
          summary: `${low.c.code} has the lowest pass rate (${low.pass.toFixed(0)}%) with ${pct1(low.att)} attendance.`,
          table: { columns: ['Course', 'Attendance', 'Pass rate', 'Assessment'], rows: rows.map((r) => [courseLabel(r.c), pct1(r.att), `${r.pass.toFixed(0)}%`, r.label]), rowTo: rows.map((r) => `/courses/${r.c.id}/insights`) },
          visual: { kind: 'bars', unit: '%', max: 100, categories: rows.map((r) => r.c.code), categoryTo: rows.map((r) => `/courses/${r.c.id}/insights`), series: [{ label: 'Attendance %', values: rows.map((r) => Math.round(r.att * 10) / 10), color: '#173B9B' }, { label: 'Pass rate %', values: rows.map((r) => Math.round(r.pass)), color: '#10B981' }] },
          to: '/courses/psy-301/insights',
          source: `${SRC.att} · ${SRC.marks}`,
          updated: FAC_UPDATED,
        };
      },
    },
    {
      id: 'mentee-risk',
      title: 'My at-risk mentees',
      pillar: 'Students & mentoring',
      subtitle: 'Mentees assigned by the HOD: risk, cause and where support stands',
      defaultSpan: 2,
      get: (s) => {
        const m = mentees();
        if (!m.rows.length) return { summary: 'No mentees assigned to you yet.', table: { columns: ['Mentee', 'Status'], rows: [] }, visual: custom(() => <p className="body-sm text-secondary">No mentees assigned to you yet. The HOD assigns at-risk students from the retention journey.</p>), to: R.mentoring, source: SRC.risk, updated: 'Live' };
        return {
          sub: `${m.open.length} open · ${m.resolved} resolved${s === 'all' ? '' : ' · all your mentees'}`,
          pill: m.high ? { text: `${m.high} high`, tone: 'danger' } : undefined,
          summary: `${m.open.length} mentees need support (${m.high} high risk); ${m.active} in progress and ${m.unstarted} not started.`,
          table: { columns: ['Mentee', 'Programme', 'Risk', 'Cause', 'Status'], rows: m.rows.map((r) => [r.name, r.prog, r.tier, r.cause, r.status]), rowTo: m.rows.map((r) => `${R.mentoring}/${r.id}`) },
          visual: { kind: 'list', items: m.rows.map((r) => ({ title: r.name, sub: `${r.reason}`, metric: `${r.tier} · ${r.status}`, tone: r.status === 'Resolved' ? 'success' : r.tier === 'High' ? 'danger' : 'warning', to: `${R.mentoring}/${r.id}`, action: r.status === 'Resolved' ? undefined : { label: r.status === 'In progress' ? 'Log session' : 'Start', to: `${R.mentoring}/${r.id}` } })) },
          more: { label: 'Open Mentoring', to: R.mentoring },
          to: R.mentoring,
          source: SRC.risk,
          updated: 'Live',
        };
      },
    },
    {
      id: 'research-appraisal',
      title: 'Research & appraisal',
      pillar: 'Research & growth',
      subtitle: 'CAS points by area: papers, talks, FDPs, teaching and feedback',
      defaultSpan: 2,
      get: () => {
        const a = appraisal();
        return {
          pill: { text: `${a.total} of ${a.needed} pts`, tone: a.total >= a.needed ? 'success' : 'warning' },
          sub: `${a.cas.cycle} · submit by ${a.cas.due}`,
          summary: `${a.total} of ${a.needed} appraisal points; ${a.missing.length} items missing before you submit.`,
          table: { columns: ['Area', 'Points', 'From'], rows: a.rows.map((r) => [r.area, `${r.points} / ${r.max}`, r.from]), rowTo: a.rows.map(() => R.priorities) },
          visual: { kind: 'progress', items: a.rows.map((r) => ({ label: r.area, display: `${r.points} / ${r.max}`, pct: (r.points / r.max) * 100, light: r.status === 'ready' ? 'green' : r.status === 'check' ? 'amber' : 'red', note: r.note ?? r.from, to: R.priorities })) },
          more: { label: 'My priorities', to: R.priorities },
          to: R.priorities,
          source: SRC.cas,
          updated: FAC_UPDATED,
        };
      },
    },
    {
      id: 'mentee-placements',
      title: 'Mentee placements',
      pillar: 'Students & mentoring',
      subtitle: 'Final-year mentees: placement readiness and offers',
      defaultSpan: 2,
      get: () => {
        const list = menteePlacements();
        if (!list.length) return null;
        return {
          sub: `${list.length} final-year mentees`,
          summary: `${list.filter((x) => x.band === 'Ready').length} of ${list.length} mentees are placement-ready; ${list.reduce((n, x) => n + x.offers, 0)} offers so far.`,
          table: { columns: ['Mentee', 'Readiness', 'Band', 'Offers'], rows: list.map((x) => [x.s.name, `${x.readiness}%`, x.band, x.offers]), rowTo: list.map(() => R.placements) },
          visual: { kind: 'progress', items: list.slice(0, 8).map((x) => ({ label: x.s.name, display: `${x.readiness}%`, pct: x.readiness, light: x.band === 'Ready' ? 'green' : x.band === 'Nearly ready' ? 'amber' : 'red', note: `${x.band}${x.offers ? ` · ${x.offers} offer${x.offers === 1 ? '' : 's'}` : ''}`, to: R.placements })) },
          more: { label: 'My mentees', to: R.placements },
          to: R.placements,
          source: SRC.place,
          updated: 'Live',
        };
      },
    },
  ];
}

/* ── AI custom reports over her own data ── */
const DIMENSIONS: Dimension[] = [
  { id: 'course', label: 'Course', words: ['by course', 'per course', 'course', 'courses', 'class', 'classes', 'subject'] },
  { id: 'student', label: 'Student', words: ['by student', 'per student', 'student', 'students'] },
  { id: 'status', label: 'Status', words: ['by status', 'status', 'stage'] },
  { id: 'cause', label: 'Cause', words: ['by cause', 'cause', 'reason', 'driver'] },
  { id: 'area', label: 'Area', words: ['by area', 'area', 'section'] },
  { id: 'assessment', label: 'Assessment', words: ['by assessment', 'assessment', 'quiz', 'assignment'] },
];
const PERIODS = [FAC_PERIOD];
const METRICS: MetricDef[] = [
  {
    id: 'attendance',
    label: 'Attendance',
    pillar: 'Teaching',
    words: ['attendance', 'present', 'absent', 'absence'],
    dimensions: ['course', 'student'],
    defaultDimension: 'course',
    periods: PERIODS,
    defaultVisual: 'progress',
    compute: ({ scope, dimension }) => {
      const a = attendance(scope);
      if (!a.students) return null;
      const rows =
        dimension === 'student'
          ? coursesIn(scope).flatMap((c) => c.students.map((st) => ({ st, c }))).map(({ st, c }) => {
              const p = attendancePct(st, c);
              return { label: `${st.name} · ${c.code}`, value: p, pct: p, display: pct1(p), light: lightOf(p, 80, LINE), to: `/students/${c.id}/${st.id.toLowerCase()}` };
            })
          : a.rows.map((r) => ({ label: courseLabel(r.course), value: r.avg, pct: r.avg, display: `${pct1(r.avg)} · ${r.below.length} below ${LINE}%`, light: lightOf(r.avg, 82, LINE), to: R.attendance }));
      return { headline: pct1(a.avg), headlineSub: `average across ${a.students} students · ${a.below} below ${LINE}%`, rows, unit: '%', to: R.attendance, columns: [dimension === 'student' ? 'Student' : 'Course', 'Attendance'], source: SRC.att, updated: FAC_UPDATED };
    },
  },
  {
    id: 'pass',
    label: 'Pass rate',
    pillar: 'Teaching',
    words: ['pass rate', 'passed', 'pass', 'marks', 'scores', 'results', 'fail'],
    dimensions: ['course', 'assessment'],
    defaultDimension: 'course',
    periods: PERIODS,
    defaultVisual: 'bar',
    compute: ({ scope }) => {
      const p = passRate(scope);
      if (!p.of) return null;
      return { headline: `${p.pct.toFixed(0)}% passed`, headlineSub: `${p.passed} of ${p.of} in the latest marked assessments`, rows: p.rows.map((r) => ({ label: r.title, value: (r.passed / r.of) * 100, pct: (r.passed / r.of) * 100, display: `${r.passed} of ${r.of} · avg ${r.avg}%`, light: lightOf((r.passed / r.of) * 100, 85, 70), to: `/courses/${r.course}` })), unit: '%', to: R.courses, columns: ['Assessment', 'Passed'], source: SRC.marks, updated: FAC_UPDATED };
    },
  },
  {
    id: 'below',
    label: 'Students below 75%',
    pillar: 'Students & mentoring',
    words: ['below 75', 'shortage', 'needs attention', 'need attention', 'at risk', 'low attendance'],
    dimensions: ['course', 'student'],
    defaultDimension: 'course',
    periods: PERIODS,
    defaultVisual: 'bar',
    compute: ({ scope, dimension }) => {
      const list = needsAttention(scope);
      const rows =
        dimension === 'student'
          ? list.map((x) => ({ label: `${x.name} · ${x.course.code}`, value: x.pct, pct: x.pct, display: pct1(x.pct), light: 'red' as Light, to: x.to }))
          : coursesIn(scope).map((c) => {
              const n = list.filter((x) => x.course.id === c.id).length;
              return { label: courseLabel(c), value: n, display: `${n} of ${c.students.length}`, to: R.students };
            });
      return { headline: `${list.length} students`, headlineSub: `below ${LINE}% attendance`, rows, to: R.students, columns: [dimension === 'student' ? 'Student' : 'Course', 'Below 75%'], source: SRC.att, updated: FAC_UPDATED };
    },
  },
  {
    id: 'mentee',
    label: 'Mentee risk',
    pillar: 'Students & mentoring',
    words: ['mentee', 'mentees', 'mentoring', 'mentor'],
    dimensions: ['status', 'cause', 'student'],
    defaultDimension: 'status',
    periods: PERIODS,
    defaultVisual: 'bar',
    compute: ({ dimension }) => {
      const m = mentees();
      if (!m.rows.length) return null;
      const group = (k: (r: (typeof m.rows)[number]) => string) => {
        const g = new Map<string, number>();
        m.rows.forEach((r) => g.set(k(r), (g.get(k(r)) ?? 0) + 1));
        return [...g.entries()].map(([label, value]) => ({ label, value, display: String(value), to: R.mentoring }));
      };
      const rows = dimension === 'student' ? m.rows.map((r) => ({ label: r.name, value: r.score, display: `${r.tier} · ${r.status}`, to: `${R.mentoring}/${r.id}` })) : group((r) => (dimension === 'cause' ? r.cause : r.status));
      return { headline: `${m.open.length} open`, headlineSub: `${m.high} high risk · ${m.resolved} resolved`, rows, to: R.mentoring, columns: [DIMENSIONS.find((d) => d.id === dimension)!.label, 'Mentees'], source: SRC.risk, updated: 'Live' };
    },
  },
  {
    id: 'grading',
    label: 'Marking backlog',
    pillar: 'Assessment',
    words: ['grading', 'marking', 'evaluation', 'marks pipeline', 'backlog', 'to mark'],
    dimensions: ['status', 'assessment'],
    defaultDimension: 'status',
    periods: PERIODS,
    defaultVisual: 'bar',
    compute: ({ scope, dimension }) => {
      const rows = dimension === 'assessment' ? marksFor(scope).map((r) => ({ label: r.title, value: r.of - r.done, display: `${r.done} of ${r.of} marked`, to: R.marks })) : [
        { label: 'Done', value: MARKS.done, display: String(MARKS.done), to: R.marks },
        { label: 'Draft', value: MARKS.draft, display: String(MARKS.draft), to: R.marks },
        { label: 'Missing', value: MARKS.missing, display: String(MARKS.missing), to: R.marks },
      ];
      return { headline: `${backlog()} to finish`, headlineSub: `${MARKS.draft} drafts and ${MARKS.missing} missing`, rows, to: R.marks, columns: [dimension === 'assessment' ? 'Assessment' : 'Status', 'Marks'], source: SRC.marks, updated: FAC_UPDATED };
    },
  },
  {
    id: 'appraisal',
    label: 'Appraisal points',
    pillar: 'Research & growth',
    words: ['research', 'publication', 'publications', 'papers', 'appraisal', 'cas', 'api points', 'fdp'],
    dimensions: ['area'],
    defaultDimension: 'area',
    periods: PERIODS,
    defaultVisual: 'progress',
    compute: () => {
      const a = appraisal();
      return { headline: `${a.total} of ${a.needed} points`, headlineSub: `${a.cas.cycle} · ${a.missing.length} items missing`, rows: a.rows.map((r) => ({ label: r.area, value: r.points, pct: (r.points / r.max) * 100, display: `${r.points} / ${r.max}`, light: r.status === 'ready' ? 'green' : r.status === 'check' ? 'amber' : 'red', note: r.from, to: R.priorities })), to: R.priorities, columns: ['Area', 'Points'], source: SRC.cas, updated: FAC_UPDATED };
    },
  },
];
/* ── Ask Vedhra: answers from her own records ── */
const ASK_RULES: AskRule[] = [
  {
    id: 'attention',
    match: /who needs attention|who (is|are) (falling|struggling|below)|needs? (my )?attention/i,
    answer: ({ scope, scopeLabel: sl }) => {
      const list = needsAttention(scope);
      const m = mentees();
      return {
        headline: list.length ? `${list.length} students are below ${LINE}% in ${sl}; ${list[0].name} is lowest at ${pct1(list[0].pct)}` : `No one is below ${LINE}% in ${sl}`,
        body: `${list.length ? `Check-in notes are drafted for each in My Students. ` : ''}${m.open.length} of your mentees are on the at-risk list (${m.high} high risk, ${m.unstarted} not started).`,
        table: { title: `Students below ${LINE}% · ${sl}`, columns: ['Student', 'Course', 'Attendance'], rows: list.map((x) => [x.name, x.course.code, pct1(x.pct)]), rowTo: list.map((x) => x.to) },
        sources: [SRC.att, SRC.risk],
        period: `${FAC_PERIOD}, to ${TODAY_LABEL}`,
        followUps: ['How are my mentees doing?', 'Attendance vs pass rate by course', 'What marking is due?'],
        investigate: { label: 'Open My Students', to: R.students },
        pin: { prompt: 'Students below 75% by course', title: 'Students below 75% by course', metric: 'below', dimension: 'course', period: FAC_PERIOD, scope: 'selected', visual: 'bar' },
        context: { metric: 'below', dimension: 'course' },
      };
    },
  },
  {
    id: 'mentees',
    match: /mentee|mentoring/i,
    answer: () => {
      const m = mentees();
      return {
        headline: `${m.open.length} mentees need support; ${m.high} are high risk`,
        body: `${m.active} are in progress and ${m.unstarted} not started yet; ${m.resolved} resolved. Start or log a session from Mentoring; the HOD and the student see the same status.`,
        table: { title: 'My at-risk mentees', columns: ['Mentee', 'Risk', 'Cause', 'Status'], rows: m.rows.map((r) => [r.name, r.tier, r.cause, r.status]), rowTo: m.rows.map((r) => `${R.mentoring}/${r.id}`) },
        sources: [SRC.risk],
        period: FAC_PERIOD,
        followUps: ['Mentee risk by cause', 'Who needs attention this week?', 'Mentee placements'],
        investigate: { label: 'Open Mentoring', to: R.mentoring },
        pin: { prompt: 'Mentee risk by status', title: 'Mentee risk by status', metric: 'mentee', dimension: 'status', period: FAC_PERIOD, scope: 'selected', visual: 'bar' },
        context: { metric: 'mentee', dimension: 'status' },
      };
    },
  },
  {
    id: 'due',
    match: /what('s| is) due|marking (is )?due|grading due|what should i (do|mark)/i,
    answer: () => {
      const a = nextActions();
      return {
        headline: `${backlog()} marks to finish and ${a.length} next actions`,
        body: `${MARKS.draft} drafted marks are waiting for your approval and ${MARKS.missing} are missing. ${a.map((x) => `${x.title} (${x.sub})`).join('; ')}.`,
        table: { title: 'Marks still open', columns: ['Assessment', 'Marked'], rows: MARKS.rows.map((r) => [r.title, `${r.done} / ${r.of}`]), rowTo: MARKS.rows.map(() => R.marks) },
        metrics: [
          { label: 'Done', value: String(MARKS.done) },
          { label: 'Drafts', value: String(MARKS.draft) },
          { label: 'Missing', value: String(MARKS.missing) },
        ],
        sources: [SRC.marks],
        period: FAC_PERIOD,
        followUps: ['Pass rate by course', 'Who needs attention this week?'],
        investigate: { label: 'Open Marks entry', to: R.marks },
        pin: { prompt: 'Marking backlog by assessment', title: 'Marking backlog by assessment', metric: 'grading', dimension: 'assessment', period: FAC_PERIOD, scope: 'selected', visual: 'bar' },
        context: { metric: 'grading', dimension: 'assessment' },
      };
    },
  },
];

/* ── Brief ── */
function brief(o: FacultyTodayInput): TodayConfig['brief'] {
  return (scope) => {
    const content = buildBrief(o.phase, o.date);
    const items = content.kind === 'future' ? [] : o.settings ? visibleItems(content, o.settings) : content.items;
    const a = appraisal();
    const att = attendance(scope);
    const m = mentees();
    const appr = approvals();
    const watches = o.watches.filter((w) => !w.stopped);
    return [
      {
        id: 'priorities',
        title: 'Your priorities',
        link: { label: 'My priorities', to: R.priorities },
        tabs: [
          {
            id: 'p',
            label: 'Priorities',
            items: [
              ...nextActions().map((x) => ({ id: `na-${x.id}`, title: x.title, sub: x.sub, pill: x.badge.label, tone: x.badge.tone, to: x.to, action: { label: 'Open', to: x.to } })),
              { id: 'cas', title: `CAS appraisal: ${a.total} of ${a.needed} points`, sub: `${a.missing.length} items missing · submit by ${a.cas.due}`, pill: 'Goal', tone: 'warning' as const, to: R.priorities, action: { label: 'Open my priorities', to: R.priorities } },
            ],
          },
        ],
      },
      {
        id: 'following',
        title: 'Following',
        link: { label: 'Tune my brief', to: R.tune },
        tabs: [{ id: 'f', label: 'Following', items: watches.map((w) => ({ id: w.id, title: w.label, tag: 'KAI watch', sub: w.follow, to: R.students })), empty: 'Follow a topic from Ask Vedhra to see it here.' }],
      },
      {
        id: 'updates',
        title: 'Exceptions & updates',
        link: { label: 'Student activity', to: '/students/activity' },
        tabs: [
          {
            id: 'exceptions',
            label: 'Exceptions',
            items: [
              ...needsAttention(scope).slice(0, 4).map((x) => ({ id: `ex-${x.course.id}-${x.id}`, title: `${x.name} at ${pct1(x.pct)}`, sub: `${x.course.code} · below ${LINE}%`, tone: 'danger' as const, to: x.to, action: { label: 'Check in', to: x.to } })),
              ...(MARKS.missing ? [{ id: 'ex-marks', title: `${MARKS.missing} marks missing`, sub: 'Marks pipeline', tone: 'warning' as const, to: R.marks, action: { label: 'Enter marks', to: R.marks } }] : []),
              ...m.open.filter((r) => r.status === 'Assigned' || r.status === 'Unassigned').map((r) => ({ id: `ex-m-${r.id}`, title: `Mentee not started: ${r.name}`, sub: r.reason, tone: 'warning' as const, to: `${R.mentoring}/${r.id}`, action: { label: 'Start', to: `${R.mentoring}/${r.id}` } })),
            ],
            empty: `Nothing unusual in ${scopeName(scope)}: attendance ${pct1(att.avg)}.`,
          },
          { id: 'since', label: 'Since last visit', items: items.map((i, n) => ({ id: `b-${i.id}`, title: i.title, sub: i.meta, isNew: n < 2, tag: i.source, to: i.action.to, action: { label: i.action.label, to: i.action.to } })), empty: content.note ?? 'Nothing new since your morning brief.' },
          {
            id: 'upcoming',
            label: 'Upcoming',
            items: [
              ...TODAY_CLASSES.map((c) => ({ id: `up-${c.code}`, title: `${c.code} · ${c.title}`, sub: c.room, tag: `Today ${c.time}`, to: `/courses/${c.course}` })),
              ...EXAM_DATES.map((e) => ({ id: `up-${e.iso}`, title: e.title, sub: e.sub, tag: `${e.day} ${e.mon}`, to: e.to })),
              ...EXAM_DUTIES.filter((d) => d.value).map((d) => ({ id: `up-${d.label}`, title: `Exam ${d.label.toLowerCase()}: ${d.value}`, sub: 'End-semester exams', tag: 'Exam cell', to: d.to })),
            ],
          },
          {
            id: 'waiting',
            label: 'Waiting for you',
            items: [
              ...appr.leave.map((l) => ({ id: `lv-${l.id}`, title: `Leave: ${l.dates}`, sub: `${l.course} · ${l.reason}`, to: R.leave, action: { label: 'Review', to: R.leave } })),
              ...appr.swaps.map((x) => ({ id: `sw-${x.id}`, title: `Class swap from ${x.who}`, sub: `${x.yours} · ${x.reason}`, to: R.swaps, action: { label: 'Answer', to: R.swaps } })),
            ],
            empty: 'Nothing waiting for you.',
          },
        ],
      },
    ] satisfies BriefCard[];
  };
}
/* ── Search: her pages, students, courses and actions (the command bar's set), plus Today's indicators and reports ── */
const KIND: Record<string, SearchKind> = { page: 'Pages', student: 'Students', course: 'Pages', action: 'Pages' };
const slug40 = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);

export function facultySearch(): SearchItem[] {
  const out: SearchItem[] = allCommands.filter((c) => !c.state).map((c) => ({ id: `cmd-${c.id}`, kind: KIND[c.kind], title: c.title, meta: c.meta ?? (c.kind === 'course' ? 'Course' : undefined), to: c.to, words: c.keywords }));
  KPIS.forEach((k) => {
    const v = k.get('all');
    if (v?.to) out.push({ id: `kpi-${k.id}`, kind: 'Indicators', title: k.label, meta: `${v.value} · ${k.pillar}`, to: v.to, words: k.subtitle });
  });
  reports().forEach((r) => {
    const d = r.get('all');
    if (d?.to) out.push({ id: `rep-${r.id}`, kind: 'Reports', title: r.title, meta: r.pillar, to: d.to, words: r.subtitle });
  });
  mentees().rows.forEach((r) => out.push({ id: `mentee-${r.id}`, kind: 'Students', title: r.name, meta: `Mentee · ${r.tier} · ${r.status}`, to: `${R.mentoring}/${r.id}`, words: `${r.id} mentee ${r.cause}` }));
  appraisal().missing.forEach((x) => out.push({ id: `pr-${x.id}`, kind: 'Priorities', title: x.title, meta: x.why, to: R.priorities, words: 'appraisal cas priority goal' }));
  return [...out, ...todaySearchItems(FAC_USER, '/', R.priorities)];
}

const SUGGESTIONS = ['Who needs attention this week?', 'How are my mentees doing?', 'What marking is due?'];

export type FacultyTodayInput = { phase: Phase; date: Date; settings: BriefSettings | null; watches: FacultyWatch[]; firstName: string; dateLine: string };
export function facultyToday(o: FacultyTodayInput, extra: Partial<TodayConfig> = {}): TodayConfig {
  return {
    userId: FAC_USER,
    firstName: o.firstName,
    dateLine: o.dateLine,
    scopes: FAC_SCOPES(),
    defaultScope: 'all',
    kpis: KPIS,
    defaultKpis: ['attendance', 'pass-rate', 'mentees-at-risk', 'grading', 'classes', 'research'],
    reports: reports(),
    defaultReports: ['timetable', 'next-actions', 'approvals', 'attendance', 'needs-attention', 'marks-pipeline', 'class-pulse', 'exams-dates', 'attendance-vs-pass', 'mentee-risk'],
    pillars: ['Teaching', 'Students & mentoring', 'Assessment', 'Research & growth', 'Service & approvals'],
    metrics: METRICS,
    dimensions: DIMENSIONS,
    vague: [{ words: ['performance', 'how are my classes', 'overview', 'health', 'progress'], question: 'Which measure should the report show?', metrics: ['attendance', 'pass', 'below', 'mentee'] }],
    unavailable: [
      { words: ['salary', 'payslip', 'pay'], label: 'salary (see Payroll)' },
      { words: ['hostel', 'mess', 'canteen'], label: 'hostel or canteen' },
      { words: ['budget', 'spend', 'expenditure'], label: 'budget' },
      { words: ['admission', 'admissions', 'intake'], label: 'admissions' },
      { words: ['social media', 'instagram'], label: 'social media' },
    ],
    chips: [
      { kind: 'add', label: 'Attendance by course', prompt: 'Attendance by course' },
      { kind: 'add', label: 'Mentee risk by cause', prompt: 'Mentee risk by cause' },
      { kind: 'ask', label: 'Who needs attention this week?', prompt: 'Who needs attention this week?' },
    ],
    brief: brief(o),
    askRules: ASK_RULES,
    askSuggestions: SUGGESTIONS,
    search: facultySearch,
    labels: { pulse: 'Your teaching pulse', brief: 'Your brief', reports: 'Your reports', scope: 'Course', board: 'Today', priority: 'Add to my goals', askPlaceholder: 'Ask Vedhra about your classes, or describe a report to add (e.g. "Attendance by student", "Mentee risk by cause")…' },
    // One follows store for every portal (src/store/follows.ts, user 'faculty'); it also makes the KAI watch shown in the brief
    onFollow: (f) => void follows.add('faculty', { id: f.key ? `ask-${f.key}` : slug40(f.title), scope: follows.byId('faculty', f.key ? `ask-${f.key}` : slug40(f.title))?.scope ?? (f.scope && f.scope !== 'all' && f.scope !== 'selected' ? f.scope : undefined), title: f.title, subjectType: 'Saved question', question: f.question, targetRoute: f.to ?? '/', source: 'Ask Vedhra' }),
    isFollowing: (t, key) => follows.isFollowing('faculty', key ? `ask-${key}` : slug40(t)) || follows.isFollowing('faculty', slug40(t)),
    // "Add to my goals": kept in the engine's per-user list, which IS the faculty Growth page's "My goals" (#/priorities)
    onPriority: () => ({ to: R.priorities }),
    onPin: (p) => void follows.pin('faculty', { id: p.key ? `ask-${p.key}` : `pin-${slug40(p.title)}`, scope: follows.byId('faculty', p.key ? `ask-${p.key}` : `pin-${slug40(p.title)}`)?.scope ?? (p.scope && p.scope !== 'all' && p.scope !== 'selected' ? p.scope : undefined), title: p.title, subjectType: 'Pinned report', question: p.question, targetRoute: '/', source: 'Ask Vedhra · Today' }),
    ...extra,
  };
}
