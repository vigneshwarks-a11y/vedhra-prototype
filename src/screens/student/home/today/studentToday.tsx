import type { ReactNode } from 'react';
import { campusUpdates, dayBrief } from '@/data/student/home.sample';
import { inr } from '@/data/student/fees.sample';
import { follows } from '@/store/follows';
import { learn, learnState, uid } from '@/screens/student/learn/store';
import { canon } from '@/screens/shared/today/store';
import { todaySearchItems } from '@/screens/shared/today/store';
import { studentCommands } from '@/layout/topbar/studentCommands';
import type { Watch } from '@/screens/student/campus/campusStore';
import { measureOf, type Ctx } from '@/screens/student/goals/model';
import type { StudentGoal } from '@/screens/student/goals/types';
import type { AskRule, BriefCard, Dimension, KpiDef, Light, MetricDef, ReportDef, SearchItem, SearchKind, TodayConfig } from '@/screens/shared/today/types';
import { AttendanceRoomBody, ExamsBody, LookingAheadBody, NoticesBody, QuickActionsBody, SgpaBody, TodayClassesBody, TodoBody } from '../StudentHomeDash';
import {
  EXAM_WINDOW_LABEL,
  HALL_TICKETS_OUT,
  NOTICES,
  QUICK,
  RESULTS,
  STU_PERIOD,
  STU_TODAY_LABEL,
  STU_UPDATED,
  TODAY_CLASSES,
  TODO,
  TOTAL_CREDITS,
  LOOKING_AHEAD,
  assignmentsDue,
  attendanceBands,
  attendanceOverall,
  examCountdown,
  examPapers,
  examReadiness,
  fees,
  placement,
  quizzesDue,
  subjects,
  support,
} from './studentData';

/**
 * Arjun R's Today (Rubina's VC command centre adapted to a student, Dec 2026): attendance, CGPA, assignments, fees,
 * exam countdown and placement readiness as KPIs; a brief of exceptions, what changed, his grade goals (his
 * priorities), what he follows and what is coming up; every Home dashboard card as a catalog report plus his own
 * support status, fees, assignments, applications and marks; AI reports and Ask over his own records only.
 * One scope (himself): the scope selector is hidden.
 */

export const STU_USER = 'student:CS23-018';
const R = {
  attendance: '/student/attendance',
  results: '/student/results',
  fees: '/student/fees',
  courses: '/student/courses',
  exams: '/student/exams',
  placements: '/student/placements',
  support: '/student/support-plan',
  goals: '/student/goals',
  timetable: '/student/timetable',
  events: '/student/events',
  tune: '/student/brief/tune',
};
const SRC = {
  att: 'Attendance register · your courses',
  res: 'Results · published semesters',
  marks: 'Gradebook · released marks',
  fees: 'Fee account · Autumn 2026',
  exams: 'Exam cell · end-semester timetable',
  place: 'Placement cell · readiness model',
  risk: 'KAI early warning · your mentor’s support plan',
  lms: 'Course pages · assessments',
};
const lightOf = (v: number, green: number, amber: number): Light => (v >= green ? 'green' : v >= amber ? 'amber' : 'red');
const pct1 = (v: number) => `${v.toFixed(1)}%`;
/** The intervention status in a student's words */
const stuStatus = (s: string) => (s === 'Unassigned' ? 'Flagged, mentor being assigned' : s === 'Assigned' ? 'Mentor assigned' : s);
const custom = (render: () => ReactNode) => ({ kind: 'custom' as const, render });

/* ── KPIs: the old "Your semester" cards plus the command-centre ones ── */
const KPIS: KpiDef[] = [
  {
    id: 'attendance',
    label: 'Attendance',
    icon: 'attendance',
    pillar: 'Attendance',
    subtitle: 'Overall attendance against the 75% guide, subjects below it',
    get: () => {
      const o = attendanceOverall();
      const b = attendanceBands();
      const low = subjects().filter((x) => x.band === 'Below');
      return { value: `${o.pct.toFixed(0)}%`, change: b.below ? `${low.map((x) => x.c.short).join(', ')} below 75%` : 'All subjects safe', changeTone: b.below ? 'warning' : 'success', target: `${o.attended} of ${o.held} classes · 75% needed in every subject`, progress: o.pct, light: b.below ? 'amber' : 'green', source: SRC.att, updated: STU_UPDATED, to: R.attendance };
    },
  },
  {
    id: 'cgpa',
    label: 'CGPA',
    icon: 'star',
    pillar: 'Results',
    subtitle: 'Cumulative grade point average over published semesters',
    get: () => ({ value: RESULTS.cgpa.toFixed(2), change: `Last SGPA ${RESULTS.lastSgpa.toFixed(2)}`, changeTone: 'success', target: `Over ${RESULTS.creditsEarned} credits · Semester 6 estimate ${RESULTS.estimate}`, progress: RESULTS.cgpa * 10, light: lightOf(RESULTS.cgpa, 8, 7), source: SRC.res, updated: STU_UPDATED, to: R.results }),
  },
  {
    id: 'last-sgpa',
    label: 'Last SGPA',
    icon: 'trend-up',
    pillar: 'Results',
    subtitle: 'Semester 5, your best so far',
    get: () => {
      const s = RESULTS.sgpa;
      const prev = s[s.length - 2].value;
      return { value: RESULTS.lastSgpa.toFixed(2), change: `${RESULTS.lastSgpa >= prev ? '+' : '−'}${Math.abs(RESULTS.lastSgpa - prev).toFixed(2)} vs S4`, changeTone: 'success', target: 'Semester 5, your best', progress: RESULTS.lastSgpa * 10, light: 'green', source: SRC.res, updated: STU_UPDATED, to: R.results };
    },
  },
  {
    id: 'credits',
    label: 'Credits earned',
    icon: 'layers',
    pillar: 'Results',
    subtitle: 'Credits towards the degree',
    get: () => ({ value: String(RESULTS.creditsEarned), change: `${TOTAL_CREDITS - RESULTS.creditsEarned} to go`, changeTone: 'info', target: `of ${TOTAL_CREDITS} credits`, progress: (RESULTS.creditsEarned / TOTAL_CREDITS) * 100, light: 'green', source: SRC.res, updated: STU_UPDATED, to: R.results }),
  },
  {
    id: 'assignments',
    label: 'Assignments due',
    icon: 'file',
    pillar: 'Coursework',
    subtitle: 'Assignments still to submit this term',
    get: () => {
      const a = assignmentsDue();
      const soon = a.filter((x) => x.days <= 7);
      return { value: String(a.length), change: soon.length ? `${soon.length} this week` : 'None this week', changeTone: soon.length ? 'warning' : 'success', target: a[0] ? `Next: ${a[0].c.short} ${a[0].x.title} · ${a[0].x.date}` : 'Nothing open', progress: a.length ? 40 : 100, light: soon.length > 2 ? 'amber' : 'green', source: SRC.lms, updated: STU_UPDATED, to: R.courses };
    },
  },
  {
    id: 'fees',
    label: 'Fees due',
    icon: 'wallet',
    pillar: 'Fees',
    subtitle: 'Amount due this term and the due date',
    get: () => {
      const f = fees();
      return { value: inr(f.due), change: `By ${f.dueDate.replace(' 2026', '')}`, changeTone: 'warning', target: `${inr(f.paid)} paid of ${inr(f.net)} after ${inr(f.aid)} scholarship`, progress: f.paidPct, light: f.due ? 'amber' : 'green', source: SRC.fees, updated: STU_UPDATED, to: R.fees };
    },
  },
  {
    id: 'exams',
    label: 'Exam countdown',
    icon: 'exam',
    pillar: 'Exams',
    subtitle: `End-semester exams, ${EXAM_WINDOW_LABEL}`,
    get: () => {
      const d = examCountdown();
      const ready = examReadiness.reduce((n, x) => n + x.value, 0) / examReadiness.length;
      return { value: `${d} days`, change: `${examPapers.length} papers`, changeTone: 'info', target: `${EXAM_WINDOW_LABEL} · hall tickets from ${HALL_TICKETS_OUT} · readiness ${ready.toFixed(0)}%`, progress: ready, light: lightOf(ready, 70, 50), source: SRC.exams, updated: STU_UPDATED, to: R.exams };
    },
  },
  {
    id: 'placement',
    label: 'Placement readiness',
    icon: 'briefcase',
    pillar: 'Placements',
    subtitle: 'Readiness score, offers and interviews',
    get: () => {
      const p = placement();
      return { value: `${p.readiness}%`, change: p.band, changeTone: p.band === 'Ready' ? 'success' : 'warning', target: `${p.offers} offers · ${p.interviews} interviews · ready at 70%`, progress: p.readiness, light: lightOf(p.readiness, 70, 55), source: SRC.place, updated: 'Live', to: `${R.placements}?tab=readiness` };
    },
  },
  {
    id: 'standing',
    label: 'Standing',
    icon: 'shield',
    pillar: 'Support',
    subtitle: 'Academic standing and your support status',
    get: () => {
      const r = support();
      const open = r && r.status !== 'Resolved';
      return { value: 'Active', change: open ? `Support plan · ${stuStatus(r!.status)}` : '6 courses this term', changeTone: open ? 'warning' : 'success', target: open ? `Mentor ${r!.owner || r!.advisor}` : 'No support plan open', progress: 100, light: open ? 'amber' : 'green', source: SRC.risk, updated: 'Live', to: open ? R.support : R.courses };
    },
  },
];

/* ── Reports ── */
function reports(): ReportDef[] {
  return [
    {
      id: 'today-classes',
      title: 'Today',
      pillar: 'Timetable',
      subtitle: 'Today’s classes and rooms',
      defaultSpan: 1,
      get: () => ({ sub: STU_TODAY_LABEL, summary: TODAY_CLASSES.map((c) => `${c.title} ${c.time} (${c.room})`).join('; '), table: { columns: ['Class', 'Room', 'Time'], rows: TODAY_CLASSES.map((c) => [c.title, c.room, c.time]), rowTo: TODAY_CLASSES.map(() => R.courses) }, visual: custom(() => <TodayClassesBody />), more: { label: 'All', to: R.timetable }, to: R.timetable, source: 'Your timetable', updated: STU_UPDATED }),
    },
    {
      id: 'todo',
      title: 'To do',
      pillar: 'Coursework',
      subtitle: 'What is due next',
      defaultSpan: 1,
      get: () => ({ sub: `${TODO.length} open`, summary: TODO.map((t) => `${t.title} (${t.sub})`).join('; '), table: { columns: ['To do', 'Due'], rows: TODO.map((t) => [t.title, t.sub]), rowTo: TODO.map((t) => t.to) }, visual: custom(() => <TodoBody />), to: '/student/tasks', source: 'KAI day brief · courses, fees and documents', updated: STU_UPDATED }),
    },
    {
      id: 'attendance-room',
      title: 'Attendance room',
      pillar: 'Attendance',
      subtitle: 'Safe, tight and below-75% subjects with what to do',
      defaultSpan: 1,
      get: () => {
        const s = subjects();
        const b = attendanceBands();
        return { pill: b.below ? { text: `${b.below} below`, tone: 'danger' }  : undefined, summary: `${b.safe} safe, ${b.tight} tight, ${b.below} below 75%.`, table: { columns: ['Subject', 'Attendance', 'Advice'], rows: s.map((x) => [x.c.title, pct1(x.pct), x.advice]), rowTo: s.map(() => R.attendance) }, visual: custom(() => <AttendanceRoomBody />), more: { label: 'All', to: R.attendance }, to: R.attendance, source: SRC.att, updated: STU_UPDATED };
      },
    },
    {
      id: 'looking-ahead',
      title: 'Looking ahead',
      pillar: 'Results',
      subtitle: 'Semester 6 SGPA estimate and subjects at risk',
      defaultSpan: 1,
      get: () => ({ pill: { text: 'Estimate', tone: 'neutral' }, summary: `Semester 6 SGPA estimate ${RESULTS.estimate}.`, table: { columns: ['Subject', 'Range', 'Outlook'], rows: LOOKING_AHEAD.map((r) => [r.title, r.sub, r.badge.label]), rowTo: LOOKING_AHEAD.map(() => R.results) }, visual: custom(() => <LookingAheadBody />), more: { label: 'All', to: R.results }, to: R.results, source: `${SRC.marks} · KAI estimate`, updated: STU_UPDATED }),
    },
    {
      id: 'exams',
      title: 'Exams',
      pillar: 'Exams',
      subtitle: 'End-semester window, hall ticket and first paper',
      defaultSpan: 1,
      get: () => ({ summary: `End-semester exams ${EXAM_WINDOW_LABEL}, in ${examCountdown()} days.`, table: { columns: ['Date', 'Paper', 'Time'], rows: examPapers.map((p) => [p.date, `${p.title}${p.type === 'Lab exam' ? ' (lab)' : ''}`, p.time]), rowTo: examPapers.map(() => R.exams) }, visual: custom(() => <ExamsBody />), more: { label: 'All', to: R.exams }, to: R.exams, source: SRC.exams, updated: STU_UPDATED }),
    },
    {
      id: 'sgpa',
      title: 'SGPA by term',
      pillar: 'Results',
      subtitle: 'Each published semester and your CGPA',
      defaultSpan: 1,
      get: () => ({ sub: `CGPA ${RESULTS.cgpa.toFixed(2)}`, summary: RESULTS.sgpa.map((x) => `${x.sem} ${x.value.toFixed(2)}`).join(' · '), table: { columns: ['Semester', 'SGPA'], rows: RESULTS.sgpa.map((x) => [x.sem, x.value.toFixed(2)]), rowTo: RESULTS.sgpa.map(() => R.results) }, visual: custom(() => <SgpaBody />), more: { label: 'All', to: R.results }, to: R.results, source: SRC.res, updated: STU_UPDATED }),
    },
    {
      id: 'notices',
      title: 'Dates and notices',
      pillar: 'Campus',
      subtitle: 'Hostel notices, holidays and events',
      defaultSpan: 1,
      get: () => ({ summary: NOTICES.map((n) => `${n.day} ${n.mon}: ${n.title}`).join('; '), table: { columns: ['Date', 'Notice'], rows: NOTICES.map((n) => [`${n.day} ${n.mon}`, `${n.title} · ${n.sub}`]), rowTo: NOTICES.map((n) => n.to) }, visual: custom(() => <NoticesBody />), more: { label: 'All', to: R.events }, to: R.events, source: 'Hostel office · events calendar', updated: STU_UPDATED }),
    },
    {
      id: 'quick-actions',
      title: 'Quick actions',
      pillar: 'Campus',
      subtitle: 'Leave, disputes, counsellor, receipts, documents',
      defaultSpan: 1,
      get: () => ({ summary: QUICK.map((q) => q.label).join(' · '), table: { columns: ['Action'], rows: QUICK.map((q) => [q.label]), rowTo: QUICK.map((q) => q.to) }, visual: custom(() => <QuickActionsBody />), source: 'Student services', updated: STU_UPDATED }),
    },
    {
      id: 'support',
      title: 'My support status',
      pillar: 'Support',
      subtitle: 'Your support plan: why, who is helping and where it stands',
      defaultSpan: 2,
      get: () => {
        const r = support();
        if (!r) return { summary: 'You are not on a support plan.', table: { columns: ['Status'], rows: [['No support plan']] }, visual: custom(() => <p className="body-sm text-secondary">You are not on a support plan. If something is getting in the way, talk to your mentor or a counsellor.</p>), to: '/student/support/new', source: SRC.risk, updated: 'Live' };
        const last = r.history[r.history.length - 1];
        return {
          pill: { text: stuStatus(r.status), tone: r.status === 'Resolved' ? 'success' : r.status === 'In progress' ? 'info' : 'warning' },
          sub: `Mentor ${r.owner || r.advisor}`,
          summary: `${stuStatus(r.status)}: ${r.reason}`,
          table: { columns: ['When', 'Who', 'What'], rows: r.history.map((h) => [new Date(h.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), h.by, `${h.what ?? h.status}${h.note ? ` · ${h.note}` : ''}`]), rowTo: r.history.map(() => R.support) },
          visual: {
            kind: 'list',
            items: [
              { title: 'Why KAI flagged you', sub: r.reason, metric: r.drivers.join(', '), tone: 'warning', to: R.support },
              { title: `Your mentor: ${r.owner || r.advisor}`, sub: last ? `Last update: ${last.what ?? last.status}${last.note ? ` · ${last.note}` : ''}` : undefined, metric: stuStatus(r.status), tone: r.status === 'Resolved' ? 'success' : 'info', to: R.support, action: { label: 'Open support plan', to: R.support } },
            ],
          },
          more: { label: 'Open support plan', to: R.support },
          to: R.support,
          source: SRC.risk,
          updated: 'Live',
        };
      },
    },
    {
      id: 'attendance-subjects',
      title: 'Attendance by subject',
      pillar: 'Attendance',
      subtitle: 'Every subject against 75%',
      defaultSpan: 2,
      get: () => {
        const s = subjects();
        return { summary: `${s.filter((x) => x.band === 'Below').length} subject below 75%; overall ${pct1(attendanceOverall().pct)}.`, table: { columns: ['Subject', 'Attended', 'Attendance', 'Advice'], rows: s.map((x) => [x.c.title, `${x.c.attended} of ${x.c.held}`, pct1(x.pct), x.advice]), rowTo: s.map(() => R.attendance) }, visual: { kind: 'progress', items: s.map((x) => ({ label: x.c.title, display: pct1(x.pct), pct: x.pct, light: x.band === 'Below' ? 'red' : x.band === 'Tight' ? 'amber' : 'green', note: x.advice, to: R.attendance })) }, to: R.attendance, source: SRC.att, updated: STU_UPDATED };
      },
    },
    {
      id: 'marks',
      title: 'Marks by subject',
      pillar: 'Results',
      subtitle: 'Released marks so far, per subject',
      defaultSpan: 2,
      get: () => {
        const s = subjects();
        return { summary: `Released marks range from ${Math.min(...s.map((x) => x.marks)).toFixed(0)}% to ${Math.max(...s.map((x) => x.marks)).toFixed(0)}%.`, table: { columns: ['Subject', 'Released marks'], rows: s.map((x) => [x.c.title, pct1(x.marks)]), rowTo: s.map((x) => `/student/results/${x.c.id}`) }, visual: { kind: 'hbars', unit: '%', items: s.map((x) => ({ label: x.c.title, value: x.marks, display: pct1(x.marks), tone: x.marks < 65 ? 'warning' : 'success', to: `/student/results/${x.c.id}` })) }, to: R.results, source: SRC.marks, updated: STU_UPDATED };
      },
    },
    {
      id: 'assignments',
      title: 'Assignments & quizzes',
      pillar: 'Coursework',
      subtitle: 'Open assignments and quizzes with dates',
      defaultSpan: 2,
      get: () => {
        const a = assignmentsDue();
        const q = quizzesDue();
        const rows = [...a.map((x) => ({ c: x.c, x: x.x })), ...q].sort((m, n) => m.x.iso.localeCompare(n.x.iso));
        return { sub: `${a.length} assignments · ${q.length} quizzes`, summary: rows.map((r) => `${r.c.short} ${r.x.title} (${r.x.date})`).join('; '), table: { columns: ['Subject', 'What', 'Type', 'Date'], rows: rows.map((r) => [r.c.title, r.x.title, r.x.type, r.x.date]), rowTo: rows.map((r) => `/student/courses/${r.c.id}`) }, visual: { kind: 'list', items: rows.map((r) => ({ title: `${r.c.short} · ${r.x.title}`, sub: `${r.x.type} · ${r.x.weight}% of the grade`, metric: r.x.date, tone: r.x.type === 'Assignment' ? 'warning' : 'info', to: `/student/courses/${r.c.id}` })) }, to: R.courses, source: SRC.lms, updated: STU_UPDATED };
      },
    },
    {
      id: 'fees',
      title: 'Fees',
      pillar: 'Fees',
      subtitle: 'What is charged, paid and due this term',
      defaultSpan: 2,
      get: () => {
        const f = fees();
        return { pill: { text: `${inr(f.due)} due`, tone: 'warning' }, sub: `By ${f.dueDate} · next instalment ${f.secondDue}`, summary: `${inr(f.paid)} paid of ${inr(f.net)} (after ${inr(f.aid)} scholarship); ${inr(f.due)} due by ${f.dueDate}.`, table: { columns: ['Item', 'Amount', 'Paid'], rows: f.items.map((i) => [i.name, inr(i.amount), inr(i.paid)]), rowTo: f.items.map(() => R.fees) }, visual: { kind: 'progress', items: f.items.map((i) => ({ label: i.name, display: `${inr(i.paid)} of ${inr(i.amount)}`, pct: (i.paid / i.amount) * 100, light: i.paid >= i.amount ? 'green' : i.paid ? 'amber' : 'red', note: i.meta, to: R.fees })) }, more: { label: 'Pay now', to: R.fees }, to: R.fees, source: SRC.fees, updated: STU_UPDATED };
      },
    },
    {
      id: 'applications',
      title: 'Placement applications',
      pillar: 'Placements',
      subtitle: 'Your applications, interviews and offers',
      defaultSpan: 2,
      get: () => {
        const p = placement();
        return { pill: { text: `${p.readiness}% ready`, tone: p.band === 'Ready' ? 'success' : 'warning' }, sub: `${p.offers} offers · ${p.interviews} interviews`, summary: `${p.apps.length} applications: ${p.offers} offers, ${p.interviews} interviews.`, table: { columns: ['Company', 'Role', 'Status'], rows: p.apps.map((x) => [x.d?.company ?? x.a.driveId, x.d?.role ?? '', x.label]), rowTo: p.apps.map((x) => `/student/placements/drives/${x.a.driveId}`) }, visual: { kind: 'list', items: p.apps.map((x) => ({ title: x.d?.company ?? x.a.driveId, sub: x.d?.role, metric: x.label, tone: x.a.status === 'offer' ? 'success' : x.a.status === 'not-selected' ? 'neutral' : x.a.status === 'interview' ? 'info' : 'warning', to: `/student/placements/drives/${x.a.driveId}` })) }, more: { label: 'Placements', to: R.placements }, to: R.placements, source: SRC.place, updated: 'Live' };
      },
    },
    {
      id: 'exam-readiness',
      title: 'Exam readiness',
      pillar: 'Exams',
      subtitle: 'Material opened and quiz scores, per subject',
      defaultSpan: 2,
      get: () => ({ sub: `End-sems in ${examCountdown()} days`, summary: `Least ready: ${examReadiness[0].subject} (${examReadiness[0].value}%).`, table: { columns: ['Subject', 'Readiness'], rows: examReadiness.map((x) => [x.subject, `${x.value}%`]), rowTo: examReadiness.map(() => R.exams) }, visual: { kind: 'progress', items: examReadiness.map((x) => ({ label: x.subject, display: `${x.value}%`, pct: x.value, light: lightOf(x.value, 70, 50), to: R.exams })) }, to: R.exams, source: `${SRC.exams} · a guide, not a prediction`, updated: STU_UPDATED }),
    },
  ];
}

/* ── AI custom reports over his own records ── */
const DIMENSIONS: Dimension[] = [
  { id: 'subject', label: 'Subject', words: ['by subject', 'per subject', 'subject', 'subjects', 'course', 'courses'] },
  { id: 'item', label: 'Item', words: ['by item', 'item', 'items', 'head'] },
  { id: 'term', label: 'Semester', words: ['by semester', 'by term', 'semester', 'term', 'terms'] },
  { id: 'status', label: 'Status', words: ['by status', 'status'] },
];
const P = [STU_PERIOD];
const METRICS: MetricDef[] = [
  {
    id: 'attendance',
    label: 'Attendance',
    pillar: 'Attendance',
    words: ['attendance', 'present', 'absent', 'classes attended'],
    dimensions: ['subject'],
    defaultDimension: 'subject',
    periods: P,
    defaultVisual: 'progress',
    compute: () => {
      const s = subjects();
      return { headline: pct1(attendanceOverall().pct), headlineSub: `${attendanceOverall().attended} of ${attendanceOverall().held} classes`, rows: s.map((x) => ({ label: x.c.title, value: x.pct, pct: x.pct, display: `${pct1(x.pct)} · ${x.advice}`, light: (x.band === 'Below' ? 'red' : x.band === 'Tight' ? 'amber' : 'green') as Light, to: R.attendance })), unit: '%', to: R.attendance, columns: ['Subject', 'Attendance'], source: SRC.att, updated: STU_UPDATED };
    },
  },
  {
    id: 'marks',
    label: 'Marks',
    pillar: 'Results',
    words: ['marks', 'scores', 'grades', 'grade', 'internal'],
    dimensions: ['subject'],
    defaultDimension: 'subject',
    periods: P,
    defaultVisual: 'bar',
    compute: () => {
      const s = subjects();
      return { headline: `${(s.reduce((n, x) => n + x.marks, 0) / s.length).toFixed(0)}% average`, headlineSub: 'released marks so far this semester', rows: s.map((x) => ({ label: x.c.title, value: x.marks, pct: x.marks, display: pct1(x.marks), light: lightOf(x.marks, 75, 60), to: `/student/results/${x.c.id}` })), unit: '%', to: R.results, columns: ['Subject', 'Released marks'], source: SRC.marks, updated: STU_UPDATED };
    },
  },
  {
    id: 'sgpa',
    label: 'SGPA',
    pillar: 'Results',
    words: ['sgpa', 'cgpa', 'gpa'],
    dimensions: ['term'],
    defaultDimension: 'term',
    periods: P,
    defaultVisual: 'bar',
    compute: () => ({ headline: `CGPA ${RESULTS.cgpa.toFixed(2)}`, headlineSub: `last SGPA ${RESULTS.lastSgpa.toFixed(2)}`, rows: RESULTS.sgpa.map((x) => ({ label: x.sem, value: x.value, pct: x.value * 10, display: x.value.toFixed(2), to: R.results })), to: R.results, columns: ['Semester', 'SGPA'], source: SRC.res, updated: STU_UPDATED }),
  },
  {
    id: 'readiness',
    label: 'Exam readiness',
    pillar: 'Exams',
    words: ['readiness', 'exam ready', 'revision', 'prepared'],
    dimensions: ['subject'],
    defaultDimension: 'subject',
    periods: P,
    defaultVisual: 'progress',
    compute: () => ({ headline: `${examCountdown()} days to go`, headlineSub: `end-semester exams ${EXAM_WINDOW_LABEL}`, rows: examReadiness.map((x) => ({ label: x.subject, value: x.value, pct: x.value, display: `${x.value}%`, light: lightOf(x.value, 70, 50), to: R.exams })), unit: '%', to: R.exams, columns: ['Subject', 'Readiness'], source: SRC.exams, updated: STU_UPDATED }),
  },
  {
    id: 'fees',
    label: 'Fees',
    pillar: 'Fees',
    words: ['fee', 'fees', 'dues', 'payment', 'tuition'],
    dimensions: ['item'],
    defaultDimension: 'item',
    periods: P,
    defaultVisual: 'progress',
    compute: () => {
      const f = fees();
      return { headline: `${inr(f.due)} due`, headlineSub: `by ${f.dueDate} · ${inr(f.paid)} paid`, rows: f.items.map((i) => ({ label: i.name, value: i.amount - i.paid, pct: (i.paid / i.amount) * 100, display: `${inr(i.paid)} of ${inr(i.amount)} paid`, light: (i.paid >= i.amount ? 'green' : i.paid ? 'amber' : 'red') as Light, to: R.fees })), to: R.fees, columns: ['Item', 'Paid'], source: SRC.fees, updated: STU_UPDATED };
    },
  },
  {
    id: 'applications',
    label: 'Placement applications',
    pillar: 'Placements',
    words: ['application', 'applications', 'placement', 'placements', 'offers', 'interviews', 'jobs'],
    dimensions: ['status'],
    defaultDimension: 'status',
    periods: P,
    defaultVisual: 'bar',
    compute: () => {
      const p = placement();
      const g = new Map<string, number>();
      p.apps.forEach((x) => g.set(x.label, (g.get(x.label) ?? 0) + 1));
      return { headline: `${p.offers} offers`, headlineSub: `${p.apps.length} applications · readiness ${p.readiness}%`, rows: [...g.entries()].map(([label, value]) => ({ label, value, display: String(value), to: R.placements })), to: R.placements, columns: ['Status', 'Applications'], source: SRC.place, updated: 'Live' };
    },
  },
];

/* ── Ask Vedhra ── */
const ASK_RULES: AskRule[] = [
  {
    id: 'miss',
    match: /can i (miss|skip)|how many (classes )?can i miss|where does .* land|attendance (plan|safe)/i,
    answer: () => {
      const s = subjects();
      const low = s.filter((x) => x.band !== 'Safe');
      return {
        headline: low.length ? `${low.map((x) => `${x.c.title}: ${x.advice.toLowerCase()}`).join('; ')}` : 'Every subject is safe above 75%',
        body: `Overall you are at ${pct1(attendanceOverall().pct)}. Each subject needs 75% on its own, so a safe overall figure does not cover a low subject.`,
        table: { title: 'Attendance by subject', columns: ['Subject', 'Attendance', 'Advice'], rows: s.map((x) => [x.c.title, pct1(x.pct), x.advice]), rowTo: s.map(() => R.attendance) },
        sources: [SRC.att],
        period: `${STU_PERIOD}, to ${STU_TODAY_LABEL}`,
        followUps: ['Marks by subject', 'Exam readiness by subject', 'What is due this week?'],
        investigate: { label: 'Open attendance', to: R.attendance },
        pin: { prompt: 'Attendance by subject', title: 'Attendance by subject', metric: 'attendance', dimension: 'subject', period: STU_PERIOD, scope: 'selected', visual: 'progress' },
        context: { metric: 'attendance', dimension: 'subject' },
      };
    },
  },
  {
    id: 'due',
    match: /what('s| is) due|due this week|what should i do first|deadlines?/i,
    answer: () => {
      const a = assignmentsDue();
      const q = quizzesDue();
      return {
        headline: `${TODO[0].title} is first (${TODO[0].sub}); ${a.length} assignments and ${q.length} quizzes are still open`,
        body: `Also: ${TODO.slice(1).map((t) => `${t.title} (${t.sub})`).join('; ')}.`,
        table: { title: 'Open assignments and quizzes', columns: ['Subject', 'What', 'Date'], rows: [...a, ...q].map((r) => [r.c.title, r.x.title, r.x.date]), rowTo: [...a, ...q].map((r) => `/student/courses/${r.c.id}`) },
        sources: [SRC.lms, SRC.fees],
        period: STU_PERIOD,
        followUps: ['Can I miss a class?', 'Exam readiness by subject'],
        investigate: { label: 'Open my courses', to: R.courses },
        context: { topic: 'due' },
      };
    },
  },
  {
    id: 'support',
    match: /support plan|my mentor|am i (at risk|on track)|risk status/i,
    answer: () => {
      const r = support();
      if (!r) return { headline: 'You are not on a support plan', body: 'KAI has not flagged you. If something is getting in the way, your mentor and the counsellor can help.', sources: [SRC.risk], period: STU_PERIOD, followUps: ['What is due this week?'], investigate: { label: 'Talk to a counsellor', to: '/student/support/new' } };
      return {
        headline: `Your support plan: ${stuStatus(r.status).toLowerCase()}; your mentor is ${r.owner || r.advisor}`,
        body: `KAI flagged: ${r.reason}. Attendance ${r.attendance}% and CGPA ${r.cgpa.toFixed(2)} in the record it read.`,
        table: { title: 'Support history', columns: ['When', 'Who', 'What'], rows: r.history.map((h) => [new Date(h.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), h.by, h.what ?? h.status]), rowTo: r.history.map(() => R.support) },
        sources: [SRC.risk],
        period: STU_PERIOD,
        followUps: ['Can I miss a class?', 'Marks by subject'],
        investigate: { label: 'Open support plan', to: R.support },
        context: { topic: 'support' },
      };
    },
  },
];

/* ── Brief: grade goals are his priorities ── */
type Input = { goals: StudentGoal[]; ctx: Ctx; watches: Watch[]; firstName: string; dateLine: string };
function brief(o: Input): TodayConfig['brief'] {
  return () => {
    const s = subjects();
    const r = support();
    const goals = o.goals.filter((g) => g.state === 'active');
    return [
      {
        id: 'priorities',
        title: 'Your grade goals',
        link: { label: 'Grade goals', to: R.goals },
        tabs: [
          {
            id: 'g',
            label: 'Goals',
            items: goals.length
              ? goals.map((g) => {
                  const m = measureOf(g, o.ctx);
                  return { id: g.id, title: g.title, sub: m.short, pill: m.now.badge ?? 'Goal', tone: m.bar.now >= m.bar.target ? ('success' as const) : ('warning' as const), to: `${R.goals}/${g.id}`, action: { label: 'Track', to: `${R.goals}/${g.id}?step=track` } };
                })
              : [{ id: 'set', title: 'Set a grade goal', sub: `Semester 6 estimate ${RESULTS.estimate}; KAI plans the steps with you`, pill: 'Start', tone: 'info' as const, to: R.goals, action: { label: 'Set a goal', to: R.goals } }],
          },
        ],
      },
      {
        id: 'following',
        title: 'Following',
        link: { label: 'Tune my brief', to: R.tune },
        tabs: [{ id: 'f', label: 'Following', items: o.watches.filter((w) => !w.stopped).map((w) => ({ id: w.id, title: w.label, tag: 'KAI watch', sub: `Since ${w.created}`, to: '/student/ask' })), empty: 'Follow a topic from Ask Vedhra to see it here.' }],
      },
      {
        id: 'updates',
        title: 'Exceptions & updates',
        link: { label: 'Notifications', to: '/student/notifications' },
        tabs: [
          {
            id: 'exceptions',
            label: 'Exceptions',
            items: [
              ...s.filter((x) => x.band === 'Below').map((x) => ({ id: `ex-${x.c.id}`, title: `${x.c.title} at ${pct1(x.pct)}`, sub: `Below 75% · ${x.advice.toLowerCase()}`, tone: 'danger' as const, to: R.attendance, action: { label: 'See plan', to: R.attendance } })),
              { id: 'ex-fee', title: `${inr(fees().due)} fees due`, sub: `By ${fees().dueDate}`, tone: 'warning' as const, to: R.fees, action: { label: 'Pay', to: R.fees } },
              ...(r && r.status !== 'Resolved' ? [{ id: 'ex-support', title: `Support plan: ${stuStatus(r.status).toLowerCase()}`, sub: r.reason, tone: 'warning' as const, to: R.support, action: { label: 'Open plan', to: R.support } }] : []),
            ],
          },
          { id: 'since', label: 'Since last login', items: dayBrief.items.map((i, n) => ({ id: `d-${i.id}`, title: i.title, sub: i.meta, isNew: n === 0, tag: i.status, to: i.to, action: { label: i.action, to: i.to } })) },
          {
            id: 'upcoming',
            label: 'Upcoming',
            items: [
              ...assignmentsDue().slice(0, 3).map((x) => ({ id: `as-${x.c.id}-${x.x.id}`, title: `${x.c.short} · ${x.x.title}`, sub: 'Assignment', tag: x.x.date, to: `/student/courses/${x.c.id}` })),
              { id: 'up-exams', title: 'End-semester exams', sub: `${EXAM_WINDOW_LABEL} · hall tickets from ${HALL_TICKETS_OUT}`, tag: `In ${examCountdown()} days`, to: R.exams },
            ],
          },
          { id: 'notices', label: 'Updates', items: campusUpdates.map((u, i) => ({ id: `cu-${i}`, title: u.title, tag: u.when, sub: u.tag, to: u.to })) },
        ],
      },
    ] satisfies BriefCard[];
  };
}

/* ── Search: his own pages, courses and actions (the command bar's set), plus Today's indicators and reports ── */
const KIND: Record<string, SearchKind> = { page: 'Pages', student: 'Pages', course: 'Pages', action: 'Pages' };
const slug40 = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 40);

/** Add an Ask analysis to the student's grade goals (Plan & Goals) as their own goal; returns its id (the existing one if already there) */
export function addStudentGoal(title: string, question: string): string {
  const have = learnState().myGoals.find((g) => g.state !== 'achieved' && canon(g.title) === canon(title));
  if (have) return have.id;
  const now = new Date().toISOString();
  const end = new Date(Date.now() + 28 * 864e5).toISOString().slice(0, 10);
  const id = uid('g-ask-');
  learn.addMyGoals([
    { id, kind: 'custom', by: 'you', title, text: question, check: 'Ask Vedhra again and see the figure move', target: 1, deadline: end, hoursWeek: 2, state: 'active', createdAt: now, updatedAt: now, actions: [], step: 'set', history: [{ at: now, text: 'Added from Ask Vedhra on Today' }], checkins: [] },
  ]);
  return id;
}

export function studentSearch(): SearchItem[] {
  const out: SearchItem[] = studentCommands.filter((c) => !c.state).map((c) => ({ id: `cmd-${c.id}`, kind: KIND[c.kind], title: c.title, meta: c.meta ?? (c.kind === 'course' ? 'Course' : undefined), to: c.to, words: c.keywords }));
  KPIS.forEach((k) => {
    const v = k.get('me');
    if (v?.to) out.push({ id: `kpi-${k.id}`, kind: 'Indicators', title: k.label, meta: `${v.value} · ${k.pillar}`, to: v.to, words: k.subtitle });
  });
  reports().forEach((r) => {
    const d = r.get('me');
    if (d?.to) out.push({ id: `rep-${r.id}`, kind: 'Reports', title: r.title, meta: r.pillar, to: d.to, words: r.subtitle });
  });
  // Grade goals (the student's priorities), including ones set today, each opening its own page
  learnState()
    .myGoals.filter((g) => g.state === 'active')
    .forEach((g) => out.push({ id: `goal-${g.id}`, kind: 'Priorities', title: g.title, meta: 'Grade goal', to: `${R.goals}/${g.id}`, words: 'goal priority grade target' }));
  return [...out, ...todaySearchItems(STU_USER, '/student', R.goals)];
}

export function studentToday(o: Input, extra: Partial<TodayConfig> = {}): TodayConfig {
  return {
    userId: STU_USER,
    firstName: o.firstName,
    dateLine: o.dateLine,
    scopes: [{ id: 'me', label: 'My semester', words: ['my', 'me'] }],
    defaultScope: 'me',
    kpis: KPIS,
    defaultKpis: ['attendance', 'cgpa', 'last-sgpa', 'credits', 'assignments', 'fees', 'exams', 'placement'],
    reports: reports(),
    defaultReports: ['today-classes', 'todo', 'attendance-room', 'looking-ahead', 'exams', 'sgpa', 'notices', 'quick-actions', 'support', 'assignments'],
    pillars: ['Attendance', 'Coursework', 'Results', 'Exams', 'Fees', 'Placements', 'Support', 'Timetable', 'Campus'],
    metrics: METRICS,
    dimensions: DIMENSIONS,
    vague: [{ words: ['performance', 'how am i doing', 'progress', 'overview'], question: 'Which measure should the report show?', metrics: ['attendance', 'marks', 'sgpa', 'readiness'] }],
    unavailable: [
      { words: ['class rank', 'rank', 'topper', 'batch average', 'classmates'], label: 'other students’ (only your own records are shown)' },
      { words: ['salary', 'budget', 'faculty'], label: 'staff or budget' },
      { words: ['social media', 'instagram'], label: 'social media' },
    ],
    chips: [
      { kind: 'add', label: 'Attendance by subject', prompt: 'Attendance by subject' },
      { kind: 'add', label: 'Exam readiness', prompt: 'Exam readiness by subject' },
      { kind: 'ask', label: 'Can I miss a class?', prompt: 'Can I miss a class this week?' },
    ],
    brief: brief(o),
    askRules: ASK_RULES,
    askSuggestions: ['What is due this week?', 'Can I miss a class this week?', 'How is my support plan going?'],
    search: studentSearch,
    labels: { pulse: 'Your semester', brief: 'Your brief', reports: 'Your reports', board: 'Today', priority: 'Add to my goals', askPlaceholder: 'Ask Vedhra about your semester, or describe a report to add (e.g. "Marks by subject", "Fees")…' },
    // One follows store for every portal (src/store/follows.ts, user 'student'); it also makes the KAI watch shown in the brief
    onFollow: (f) => void follows.add('student', { id: f.key ? `ask-${f.key}` : slug40(f.title), scope: follows.byId('student', f.key ? `ask-${f.key}` : slug40(f.title))?.scope ?? (f.scope && f.scope !== 'all' && f.scope !== 'selected' ? f.scope : undefined), title: f.title, subjectType: 'Saved question', question: f.question, targetRoute: f.to ?? '/student', source: 'Ask Vedhra' }),
    isFollowing: (t, key) => follows.isFollowing('student', key ? `ask-${key}` : slug40(t)) || follows.isFollowing('student', slug40(t)),
    // "Add to my goals": a goal in the student's own Plan & Goals (learn store), not a strategic priority. Idempotent by title.
    onPriority: (p) => ({ to: `${R.goals}/${addStudentGoal(p.title, p.question)}` }),
    onPin: (p) => void follows.pin('student', { id: p.key ? `ask-${p.key}` : `pin-${slug40(p.title)}`, scope: follows.byId('student', p.key ? `ask-${p.key}` : `pin-${slug40(p.title)}`)?.scope ?? (p.scope && p.scope !== 'all' && p.scope !== 'selected' ? p.scope : undefined), title: p.title, subjectType: 'Pinned report', question: p.question, targetRoute: '/student', source: 'Ask Vedhra · Today' }),
    ...extra,
  };
}
