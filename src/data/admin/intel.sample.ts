/** Sample data for the Admin intelligence centres (Academic, Examination, Fees). Figures are for the whole group (super admin); screens scale them by role. */
import type { AdminRoleId } from '@/screens/admin/adminRole';

/** Count factor by role: admin = Ken42 University (~80%), department head = School of Computing (~15% of admin). */
export const ROLE_K: Record<AdminRoleId, number> = { super: 1, admin: 0.8, dept: 0.12 };

export const PERIOD = 'Odd semester 2026-27, week 21 of 26';

export type Programme = {
  id: string;
  name: string;
  school: 'Computing' | 'Engineering' | 'Business' | 'Law' | 'Design' | 'Arts';
  learners: number;
  attendance: number;
  belowMin: number;
  fb: number;
  co: number;
  po: number;
  coIndirect: number;
  resultsMissing: number;
};

export const PROGRAMMES: Programme[] = [
  { id: 'cse', name: 'B.Tech CSE', school: 'Computing', learners: 600, attendance: 85.1, belowMin: 74, fb: 4.3, co: 82, po: 78, coIndirect: 80, resultsMissing: 2 },
  { id: 'aiml', name: 'B.Tech CSE (AI&ML)', school: 'Computing', learners: 400, attendance: 84.2, belowMin: 61, fb: 4.4, co: 79, po: 75, coIndirect: 77, resultsMissing: 1 },
  { id: 'ece', name: 'B.Tech ECE', school: 'Engineering', learners: 360, attendance: 82.6, belowMin: 71, fb: 4.0, co: 74, po: 69, coIndirect: 72, resultsMissing: 4 },
  { id: 'mech', name: 'B.Tech Mechanical', school: 'Engineering', learners: 340, attendance: 76.1, belowMin: 118, fb: 3.6, co: 66, po: 61, coIndirect: 68, resultsMissing: 6 },
  { id: 'civil', name: 'B.Tech Civil', school: 'Engineering', learners: 220, attendance: 79.8, belowMin: 52, fb: 3.9, co: 70, po: 65, coIndirect: 71, resultsMissing: 3 },
  { id: 'bba', name: 'BBA', school: 'Business', learners: 400, attendance: 84.5, belowMin: 58, fb: 4.2, co: 81, po: 77, coIndirect: 79, resultsMissing: 1 },
  { id: 'bcom', name: 'B.Com (Hons.)', school: 'Business', learners: 360, attendance: 83.9, belowMin: 54, fb: 4.1, co: 80, po: 76, coIndirect: 78, resultsMissing: 2 },
  { id: 'bca', name: 'BCA', school: 'Computing', learners: 280, attendance: 80.7, belowMin: 67, fb: 4.0, co: 76, po: 72, coIndirect: 74, resultsMissing: 3 },
  { id: 'psy', name: 'BA Psychology', school: 'Arts', learners: 200, attendance: 81.9, belowMin: 38, fb: 4.2, co: 78, po: 74, coIndirect: 80, resultsMissing: 1 },
  { id: 'llb', name: 'BA LL.B.', school: 'Law', learners: 180, attendance: 82.3, belowMin: 34, fb: 3.8, co: 73, po: 68, coIndirect: 70, resultsMissing: 5 },
  { id: 'mba', name: 'MBA', school: 'Business', learners: 245, attendance: 86.4, belowMin: 22, fb: 4.5, co: 84, po: 80, coIndirect: 83, resultsMissing: 0 },
  { id: 'bdes', name: 'B.Des.', school: 'Design', learners: 320, attendance: 83.0, belowMin: 26, fb: 4.3, co: 80, po: 77, coIndirect: 82, resultsMissing: 1 },
];

/** Scale factor for programme-level rows: department heads only see their own school, scaled to their headline total. */
export function rowScale(role: AdminRoleId) {
  const all = PROGRAMMES.reduce((a, p) => a + p.learners, 0);
  // Group rows as they are for institution-wide roles (see useScale in IntelKit)
  if (role !== 'dept') return { rows: PROGRAMMES, f: ROLE_K.super };
  const rows = PROGRAMMES.filter((p) => p.school === 'Computing');
  return { rows, f: (ROLE_K.dept * all) / rows.reduce((a, p) => a + p.learners, 0) };
}

/** Risk band movement, 4 weeks ago (rows) to now (columns): Critical, High, Watch, Low */
export const RISK_BANDS = ['Critical', 'High', 'Watch', 'Low'] as const;
export const RISK_MATRIX = [
  [63, 23, 1, 0],
  [67, 339, 26, 0],
  [4, 155, 118, 55],
  [6, 42, 136, 2870],
];
export const RISK_DRIVERS = [
  { label: 'Attendance below minimum', count: 412 },
  { label: 'Open backlogs', count: 298 },
  { label: 'Low internal marks', count: 187 },
  { label: 'Fees overdue', count: 141 },
  { label: 'Low engagement with KAI and LMS', count: 96 },
];

export const MECH_YEARS = [
  { label: 'Year 1', value: 81.2 },
  { label: 'Year 2', value: 70.7 },
  { label: 'Year 3', value: 77.4 },
  { label: 'Year 4', value: 78.9 },
];

export const UNMARKED = [
  { name: 'Dr. A. Nambiar', dept: 'Mechanical', unmarked: 92, of: 148 },
  { name: 'Prof. S. Kulkarni', dept: 'Mechanical', unmarked: 81, of: 139 },
  { name: 'Dr. R. Dsouza', dept: 'Civil', unmarked: 74, of: 131 },
  { name: 'Prof. M. Sethi', dept: 'ECE', unmarked: 61, of: 126 },
  { name: 'Dr. P. Banerjee', dept: 'ECE', unmarked: 54, of: 117 },
];

/** Exam cycle data */
export const PAPERS = [
  { name: 'BA LL.B.', total: 31, approved: 14, late: 17, notSubmitted: 6 },
  { name: 'B.Tech ECE', total: 34, approved: 24, late: 10, notSubmitted: 7 },
  { name: 'B.Tech Mechanical', total: 33, approved: 23, late: 10, notSubmitted: 8 },
  { name: 'B.Tech Civil', total: 24, approved: 20, late: 4, notSubmitted: 3 },
  { name: 'B.Tech CSE', total: 38, approved: 36, late: 2, notSubmitted: 1 },
  { name: 'B.Tech CSE (AI&ML)', total: 28, approved: 27, late: 1, notSubmitted: 0 },
  { name: 'BCA', total: 22, approved: 20, late: 2, notSubmitted: 1 },
  { name: 'BBA', total: 25, approved: 22, late: 3, notSubmitted: 1 },
  { name: 'B.Com (Hons.)', total: 20, approved: 13, late: 7, notSubmitted: 1 },
  { name: 'BA Psychology', total: 20, approved: 0, late: 0, notSubmitted: 0 },
];
export const SEATING = [
  { session: '28 Jan FN', campus: 'Pune', seated: 567, cap: 504 },
  { session: '4 Feb FN', campus: 'Pune', seated: 567, cap: 504 },
  { session: '6 Feb FN', campus: 'Pune', seated: 511, cap: 504 },
];
export const EXAM_NOT_FIT = [
  { exam: 'LAW402 Constitutional Law II', why: 'Room capacity: 180 candidates; largest free hall seats 160', fix: 'Split into two halls with a common invigilator pool' },
  { exam: 'ME302 Thermodynamics', why: 'Student clash: 14 students also sit EE301 in the same slot', fix: 'Move to evening on 5 Feb; clears the clash' },
  { exam: 'CS410 Distributed Systems', why: 'No invigilator free outside own course in that slot', fix: 'Add 2 invigilators from Civil on 8 Feb' },
];
export const EVAL = [
  { name: 'BA LL.B.', scripts: 74, ready: false },
  { name: 'B.Tech Mechanical', scripts: 52, ready: false },
  { name: 'B.Tech Civil', scripts: 41, ready: false },
  { name: 'B.Tech ECE', scripts: 14, ready: true },
  { name: 'BCA', scripts: 11, ready: true },
  { name: 'B.Com (Hons.)', scripts: 9, ready: true },
  { name: 'BBA', scripts: 8, ready: true },
  { name: 'B.Tech CSE', scripts: 7, ready: true },
  { name: 'BA Psychology', scripts: 6, ready: true },
  { name: 'B.Tech CSE (AI&ML)', scripts: 5, ready: true },
  { name: 'MBA', scripts: 4, ready: true },
  { name: 'B.Des.', scripts: 4, ready: true },
  { name: 'B.Sc Data Science', scripts: 0, ready: true },
  { name: 'MCA', scripts: 0, ready: true },
  { name: 'M.Tech Structures', scripts: 0, ready: true },
  { name: 'B.A. Economics', scripts: 0, ready: true },
];

/** Fees (₹ Cr, whole group) */
export const FEE = { gross: 118.44, adj: 1.84, collected: 66.41, notDue: 41.98, overdue: 8.21 };
export const FEE_CATEGORIES = [
  { name: 'Tuition', demand: 84.2, collected: 49.1 },
  { name: 'Hostel', demand: 18.6, collected: 9.8 },
  { name: 'Development', demand: 7.9, collected: 4.2 },
  { name: 'Examination', demand: 3.4, collected: 1.9 },
  { name: 'Deposit', demand: 3.1, collected: 1.1 },
  { name: 'Application', demand: 1.24, collected: 0.31 },
];
export const FEE_PROGRAMMES = [
  { name: 'B.Tech CSE', eff: 92.1 },
  { name: 'B.Tech CSE (AI&ML)', eff: 88.0 },
  { name: 'B.Tech ECE', eff: 90.4 },
  { name: 'B.Tech Mechanical', eff: 89.2 },
  { name: 'B.Tech Civil', eff: 90.0 },
  { name: 'BBA', eff: 91.3 },
  { name: 'B.Com (Hons.)', eff: 90.8 },
  { name: 'BCA', eff: 86.0 },
  { name: 'BA Psychology', eff: 86.0 },
  { name: 'BA LL.B.', eff: 89.7 },
  { name: 'MBA', eff: 91.9 },
  { name: 'B.Des.', eff: 89.5 },
];
export const AGEING = [
  { band: 'Not yet due', amount: 41.98, students: 2740, tone: 'neutral' as const },
  { band: '1–30 days', amount: 0.46, students: 166, tone: 'brand' as const },
  { band: '31–60 days', amount: 0.4, students: 131, tone: 'brand' as const },
  { band: '61–90 days', amount: 0.34, students: 102, tone: 'brand' as const },
  { band: '91–180 days', amount: 3.98, students: 252, tone: 'danger' as const },
  { band: '180+ days', amount: 3.03, students: 161, tone: 'danger' as const },
];
/** One source: the overdue bands add up to FEE.overdue (₹8.21 Cr); beyond 90 days is part of it */
const over90Bands = AGEING.filter((a) => /^(91|180)/.test(a.band));
export const OVER90_CR = Math.round(over90Bands.reduce((s, a) => s + a.amount, 0) * 100) / 100;
export const OVER90_STUDENTS = over90Bands.reduce((s, a) => s + a.students, 0);
export const RISK_RULES = [
  { rule: 'Two or more instalments overdue', students: 312 },
  { rule: 'Overdue more than 90 days', students: 413 },
  { rule: 'Hostel and tuition both overdue', students: 142 },
  { rule: 'Scholarship pending and fees overdue', students: 94 },
];
export const SCHEMES = [
  { name: 'Merit scholarship', applied: 412, approved: 368, amount: 0.82 },
  { name: 'Need-based aid', applied: 296, approved: 204, amount: 0.46 },
  { name: 'Staff ward concession', applied: 88, approved: 88, amount: 0.21 },
  { name: 'Sports quota', applied: 74, approved: 61, amount: 0.18 },
  { name: 'Other adjustments', applied: 53, approved: 49, amount: 0.17 },
];
export const REFUNDS = [
  { status: 'Requested', count: 96, amount: 0.62 },
  { status: 'Pending approval', count: 31, amount: 0.38 },
  { status: 'Approved, to pay out', count: 24, amount: 0.17 },
  { status: 'Paid this term', count: 112, amount: 0.71 },
];
export const RECON = [
  { source: 'Razorpay', txns: 142, older: 134, amount: 1.31 },
  { source: 'PayU', txns: 98, older: 93, amount: 0.92 },
  { source: 'NEFT / RTGS', txns: 71, older: 68, amount: 0.74 },
  { source: 'Cash and DD', txns: 50, older: 46, amount: 0.3 },
];
export const MONTHS = [
  { m: 'Aug', v: 24.6 },
  { m: 'Sep', v: 18.2 },
  { m: 'Oct', v: 9.8 },
  { m: 'Nov', v: 7.9 },
  { m: 'Dec', v: 5.91 },
  { m: 'Jan', v: 11.4, proj: true },
  { m: 'Feb', v: 9.8, proj: true },
  { m: 'Mar', v: 18.74, proj: true },
];
