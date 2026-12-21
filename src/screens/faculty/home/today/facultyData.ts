import { SWAP_SEED } from '@/data/approvals.sample';
import { courseOrder, courses as attendanceCourses } from '@/data/attendance.sample';
import { CAS, growthRows, missingItems } from '@/data/growth.sample';
import { AT_RISK_LINE, attendancePct, isAtRisk, rosterCourses, type RosterCourse } from '@/data/students.sample';
import { EXAM_FACTS } from '@/data/admin/examFacts';
import { MENTOR } from '@/data/shared/retentionJourney';
import { appsOf, readinessOf, bandOf, studentsNow, MENTOR_NAME } from '@/data/shared/placement';
import { isOpen, riskRowsNow, type RiskRow } from '@/store/atRisk';

/**
 * Dr. Mallika K's teaching numbers, ONE source for the faculty Home dashboard cards (FacultyHomeDash) and the faculty
 * Today command centre (KPIs, reports, brief, AI reports, Ask). Attendance and "needs attention" are computed from the
 * course rosters (students.sample), mentees from the shared at-risk store, leave from the attendance store, swaps from
 * the approvals sample, appraisal from growth.sample. The rest (timetable strip, marks pipeline, class pulse) is the
 * sample term the dashboard already showed. SAMPLE DATA, Odd semester 2026-27.
 */

export const FAC_UPDATED = 'Tue 24 Nov, 08:00';
export const FAC_PERIOD = 'Odd semester 2026-27';

/** Taught courses with a roster (the practicum has none yet) */
export const taught = () => rosterCourses.filter((c) => c.students.length > 0);
export const courseLabel = (c: RosterCourse) => `${c.code} · ${c.name}`;
export const coursesIn = (scope: string) => taught().filter((c) => scope === 'all' || c.id === scope);

/* ── Time Table ── */
export const WEEK = [
  { d: 'Mon', n: 1 },
  { d: 'Tue', n: 2, today: true },
  { d: 'Wed', n: 1 },
  { d: 'Thu', n: 1 },
  { d: 'Fri', n: 0 },
  { d: 'Sat', n: 0 },
  { d: 'Sun', n: 0 },
];
export const TODAY_LABEL = 'Tue 24 Nov';
export const TODAY_CLASSES = [
  { course: 'psy-301', title: 'Cognitive Psychology', code: 'PSY-301', room: 'Room 204', time: '11:00' },
  { course: 'psy-512', title: 'Environmental Psychology', code: 'PSY-512', room: 'Room 210', time: '14:00' },
];
export const classesThisWeek = () => WEEK.reduce((n, d) => n + d.n, 0);
/** Contact hours this year, as the appraisal reads them */
export const CONTACT_HOURS = 312;

/* ── Attendance and students needing attention (computed from the rosters) ── */
export function attendanceOf(c: RosterCourse) {
  const p = c.students.map((s) => attendancePct(s, c));
  const below = c.students.filter((s) => isAtRisk(s, c));
  return { course: c, avg: p.length ? p.reduce((a, b) => a + b, 0) / p.length : 0, below, students: c.students.length };
}
export function attendance(scope: string) {
  const rows = coursesIn(scope).map(attendanceOf);
  const students = rows.reduce((n, r) => n + r.students, 0);
  const avg = students ? rows.reduce((n, r) => n + r.avg * r.students, 0) / students : 0;
  const below = rows.reduce((n, r) => n + r.below.length, 0);
  return { rows: [...rows].sort((a, b) => a.avg - b.avg), avg, below, students };
}
export const LINE = AT_RISK_LINE;
export function needsAttention(scope: string) {
  return coursesIn(scope)
    .flatMap((c) => c.students.filter((s) => isAtRisk(s, c)).map((s) => ({ id: s.id, name: s.name, course: c, pct: attendancePct(s, c), to: `/students/${c.id}/${s.id.toLowerCase()}` })))
    .sort((a, b) => a.pct - b.pct);
}

/* ── Next actions ── */
export function nextActions() {
  const n = needsAttention('all').length;
  return [
    { id: 'mark', title: 'Mark PSY-512 session', sub: 'Due today', badge: { label: 'Urgent', tone: 'danger' as const }, to: '/attendance/mark?course=psy512' },
    { id: 'rubric', title: 'Review 12 rubric scores', sub: 'Fri 27 Nov', badge: { label: 'High', tone: 'warning' as const }, to: '/courses/psy-301/assessments/a1/evaluate' },
    { id: 'checkin', title: `Check in with ${n} students`, sub: `Below ${LINE}%`, badge: { label: 'High', tone: 'warning' as const }, to: '/students' },
  ];
}

/* ── Approvals ── */
/** Leave decisions the faculty member made in this browser (the attendance store's saved state) */
function leaveDecided(): Record<string, string> {
  try {
    return (JSON.parse(window.localStorage.getItem('vedhra.attendance.v1') ?? '{}') as { leave?: Record<string, string> }).leave ?? {};
  } catch {
    return {};
  }
}
export function approvals() {
  const decided = leaveDecided();
  const leave = courseOrder.flatMap((id) => attendanceCourses[id].leave.map((l) => ({ ...l, course: attendanceCourses[id].code }))).filter((l) => !decided[l.id]);
  const swaps = SWAP_SEED.filter((x) => x.state === 'waiting');
  return {
    leave,
    swaps,
    counts: [
      { label: 'Leave', value: leave.length, to: '/attendance/leave', tone: leave.length ? ('warning' as const) : undefined },
      { label: 'Class swaps', value: swaps.length, to: '/class-swaps', tone: swaps.length ? ('warning' as const) : undefined },
      { label: 'Signatures', value: 0, to: '/thesis' },
      { label: 'Supervision', value: 1, to: '/thesis' },
    ],
  };
}
export const approvalsTotal = () => approvals().counts.reduce((n, c) => n + c.value, 0);

/* ── Marks pipeline (grading backlog) ── */
export const MARKS = {
  done: 14,
  draft: 12,
  missing: 3,
  rows: [
    { course: 'psy-301', title: 'PSY-301 · Assignment 2', done: 4, of: 8 },
    { course: 'psy-503', title: 'PSY-503 · Quiz 2', done: 0, of: 5 },
  ],
};
export const marksFor = (scope: string) => MARKS.rows.filter((r) => scope === 'all' || r.course === scope);
export const backlog = () => MARKS.draft + MARKS.missing;

/* ── Class pulse (latest marked assessment per course) ── */
export const CLASS_PULSE = [
  { course: 'psy-301', title: 'PSY-301 · Quiz 2', passed: 7, of: 8, avg: 71 },
  { course: 'psy-512', title: 'PSY-512 · Assignment 1', passed: 5, of: 5, avg: 78 },
  { course: 'psy-503', title: 'PSY-503 · Quiz 1', passed: 3, of: 5, avg: 64 },
];
export const pulseFor = (scope: string) => CLASS_PULSE.filter((r) => scope === 'all' || r.course === scope);
export function passRate(scope: string) {
  const rows = pulseFor(scope);
  const passed = rows.reduce((n, r) => n + r.passed, 0);
  const of = rows.reduce((n, r) => n + r.of, 0);
  return { passed, of, pct: of ? (passed / of) * 100 : 0, rows };
}

/* ── Exams & dates ── */
export const EXAM_DATES = [
  { day: '27', mon: 'Jan', title: 'End-semester exams', sub: `${EXAM_FACTS.start} – 5 Feb`, to: '/exams', iso: '2027-01-27' },
  { day: '25', mon: 'Dec', title: 'Christmas holiday', sub: 'Campus closed', iso: '2026-12-25' },
];
export const EXAM_DUTIES = [
  { label: 'Duties', value: 1, to: '/exams/invigilation', tone: 'warning' as const },
  { label: 'Papers', value: 1, to: '/exams/papers', tone: 'warning' as const },
  { label: 'Scripts', value: 0, to: '/exams/evaluation' },
];

/* ── Mentees (shared at-risk store: the students the HOD assigned her) ── */
/** Her mentees: the students whose advisor she is (journey cohort) or whom the HOD assigned to her */
// Only students handed to her (the Mentoring page's list): a cohort row still Unassigned is not her mentee yet
export const menteeRows = (): RiskRow[] => riskRowsNow().filter((r) => (r.owner === MENTOR || r.advisor === MENTOR) && r.status !== 'Unassigned');
export function mentees() {
  const rows = menteeRows();
  const open = rows.filter(isOpen);
  return { rows, open, high: open.filter((r) => r.tier === 'High').length, active: open.filter((r) => r.status === 'In progress').length, unstarted: open.filter((r) => r.status === 'Assigned' || r.status === 'Unassigned').length, resolved: rows.length - open.length };
}

/* ── Mentee placements (her final-year mentees in the placement store) ── */
export function menteePlacements() {
  return studentsNow()
    .filter((s) => s.mentor === MENTOR_NAME)
    .map((s) => {
      const r = readinessOf(s);
      return { s, readiness: r, band: bandOf(r), offers: appsOf(s.id).filter((a) => a.status === 'offer').length };
    })
    .sort((a, b) => a.readiness - b.readiness);
}

/* ── Research and appraisal (CAS) ── */
export const appraisal = () => {
  const total = growthRows.reduce((n, r) => n + r.points, 0);
  return { total, needed: CAS.needed, rows: growthRows, missing: missingItems, cas: CAS, papers: growthRows.find((r) => r.id === 'papers')! };
};
