import { overall, canMiss, needInRow, GUIDE } from '@/data/student/attendance.sample';
import { courseMarks } from '@/data/student/goals.sample';
import { FEES, feeItems, inr } from '@/data/student/fees.sample';
import { cgpa, creditsEarned, sgpaBySemester } from '@/data/student/results.sample';
import { examPapers, daysUntil as examDays, readiness as examReadiness, HALL_TICKETS_OUT } from '@/data/student/exams.sample';
import { appsOf, bandOf, readinessOf, studentById, APP_STATUS, driveById, STUDENT_ID } from '@/data/shared/placement';
import { riskRow } from '@/store/atRisk';
import { courseState } from '@/screens/student/goals/model';

/**
 * Arjun R's semester numbers: ONE source for the student Home dashboard cards (StudentHomeDash) and the student Today
 * command centre. Attendance per subject and marks come from goals.sample (courseMarks), overall attendance from
 * attendance.sample, fees from fees.sample, CGPA/SGPA from results.sample, exams from exams.sample, placement
 * readiness and applications from the shared placement store, support status from the shared at-risk store.
 * SAMPLE DATA: Semester 6, today Wed 2 Dec 2026 (exam countdown uses the exam screens' date, as the Home hero does).
 */

export const STU_TODAY_ISO = '2026-12-02';
export const STU_TODAY_LABEL = 'Wed 2 Dec';
export const STU_UPDATED = 'Wed 2 Dec, 08:00';
export const STU_PERIOD = 'Semester 6 · Autumn 2026';
export const TOTAL_CREDITS = 160;

/* ── Today's classes ── */
export const TODAY_CLASSES = [
  { title: 'Operating Systems', room: 'Room 302', time: '09:00', now: true },
  { title: 'Software Engineering', room: 'Room 304', time: '11:00' },
  { title: 'DBMS Lab', room: 'Lab 3', time: '14:00' },
];

/* ── To do ── */
export const TODO = [
  { id: 'ds', title: 'Data Structures assignment', sub: 'Today, 23:59', badge: { label: 'Urgent', tone: 'danger' as const }, to: '/student/courses' },
  { id: 'fee', title: `Pay ${inr(FEES.due)}`, sub: `By ${FEES.dueDate.replace(' 2026', '')}`, badge: { label: 'Due', tone: 'warning' as const }, to: '/student/fees' },
  { id: 'doc', title: 'Upload income certificate', sub: 'By 15 Dec', badge: { label: 'Due', tone: 'warning' as const }, to: '/student/documents' },
];

/* ── Attendance by subject ── */
export function subjects() {
  return courseMarks.map((c) => {
    const pct = (c.attended / c.held) * 100;
    const miss = canMiss(c.attended, c.held);
    const band = pct < GUIDE ? 'Below' : miss <= 2 ? 'Tight' : 'Safe';
    const advice = pct < GUIDE ? `Attend the next ${needInRow(c.attended, c.held)}` : miss === 0 ? 'Can’t miss any' : `Can miss ${miss}`;
    return { c, pct, band, advice, marks: courseState(c).nowPct };
  });
}
export const attendanceOverall = () => ({ ...overall, pct: (overall.attended / overall.held) * 100 });
export const attendanceBands = () => {
  const s = subjects();
  return { safe: s.filter((x) => x.band === 'Safe').length, tight: s.filter((x) => x.band === 'Tight').length, below: s.filter((x) => x.band === 'Below').length };
};

/* ── Results ── */
export const RESULTS = { cgpa, creditsEarned, sgpa: sgpaBySemester, lastSgpa: sgpaBySemester[sgpaBySemester.length - 1].value, estimate: '8.6 – 9.3' };
export const LOOKING_AHEAD = [
  { title: 'Data Structures', sub: '78 – 90%', badge: { label: 'On track', tone: 'success' as const } },
  { title: 'Operating Systems', sub: '58 – 72%', badge: { label: 'At risk', tone: 'warning' as const } },
  { title: 'Computer Networks', sub: '74 – 88%', badge: { label: 'On track', tone: 'success' as const } },
];

/* ── Assignments due (open assessments in the next weeks) ── */
export function assignmentsDue() {
  return courseMarks
    .flatMap((c) => c.comps.filter((x) => x.type === 'Assignment' && x.mine === undefined && x.iso >= STU_TODAY_ISO).map((x) => ({ c, x, days: Math.round((Date.parse(x.iso) - Date.parse(STU_TODAY_ISO)) / 86400000) })))
    .sort((a, b) => a.x.iso.localeCompare(b.x.iso));
}
export const quizzesDue = () => courseMarks.flatMap((c) => c.comps.filter((x) => x.type === 'Quiz' && x.mine === undefined && x.iso >= STU_TODAY_ISO).map((x) => ({ c, x })));

/* ── Fees ── */
export const fees = () => ({ ...FEES, items: feeItems, paidPct: (FEES.paid / FEES.net) * 100 });

/* ── Exams ── */
export const EXAM_START_ISO = examPapers[0].iso;
export const examCountdown = () => examDays(EXAM_START_ISO);
export const EXAM_WINDOW_LABEL = '27 Jan – 5 Feb';
export { examPapers, examReadiness, HALL_TICKETS_OUT };

/* ── Dates and notices ── */
export const NOTICES = [
  { day: '5', mon: 'Dec', title: 'Water off, Block C', sub: '10:00 – 13:00', to: '/student/hostel/notices' },
  { day: '25', mon: 'Dec', title: 'Christmas holiday', sub: 'Campus closed' },
  { day: '8', mon: 'Jan', title: 'Annual tech fest', sub: '8 – 10 Jan', to: '/student/events' },
];

/* ── Quick actions ── */
export const QUICK = [
  { label: 'Apply leave', icon: 'calendar' as const, to: '/student/attendance' },
  { label: 'Dispute', icon: 'alert' as const, to: '/student/support/new' },
  { label: 'Counsellor', icon: 'message' as const, to: '/student/support/new' },
  { label: 'Report issue', icon: 'support' as const, to: '/student/support/new' },
  { label: 'Receipts', icon: 'wallet' as const, to: '/student/fees?tab=history' },
  { label: 'Documents', icon: 'file' as const, to: '/student/documents' },
  { label: 'Hostel', icon: 'building' as const, to: '/student/hostel' },
  { label: 'Time Table', icon: 'clock' as const, to: '/student/timetable' },
];

/* ── Placement (shared placement store) ── */
export function placement() {
  const s = studentById(STUDENT_ID);
  const r = s ? readinessOf(s) : 0;
  const apps = appsOf(STUDENT_ID).map((a) => ({ a, d: driveById(a.driveId), label: APP_STATUS[a.status] }));
  return { s, readiness: r, band: bandOf(r), apps, offers: apps.filter((x) => x.a.status === 'offer').length, interviews: apps.filter((x) => x.a.status === 'interview').length };
}

/* ── Own support status (shared at-risk store) ── */
export const support = () => riskRow(STUDENT_ID);
