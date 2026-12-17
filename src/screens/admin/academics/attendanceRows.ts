import { ATT_CASES, OTHER_ATTENDANCE, type AttCase } from '@/data/admin/academics.sample';
import { rosterCourses } from '@/data/students.sample';
import { creditOf } from '@/store/attendance';

/**
 * HOD · Attendance rows: one per student per Psychology course this term. Dr. Mallika K's courses come from her
 * own registers (the faculty portal), the rest from the department sample. Credits from the HOD are added in.
 */
export type AttRow = {
  key: string;
  studentId: string;
  name: string;
  initials: string;
  roll: string;
  course: string;
  title: string;
  teacher: string;
  attended: number;
  credited: number;
  marked: number;
  pct: number;
  cases: AttCase[];
};
export type Band = 'ok' | 'condonable' | 'low';

export function attendanceRows(): AttRow[] {
  const mine = rosterCourses
    .filter((c) => c.sessionsMarked > 0)
    .flatMap((c) =>
      c.students.map((st) => ({ studentId: st.id, name: st.name, initials: st.initials, roll: st.roll, course: c.code, title: c.name, teacher: 'mallika', attended: st.attended, marked: c.sessionsMarked })),
    );
  return [...mine, ...OTHER_ATTENDANCE].map((r) => {
    const credited = creditOf(r.studentId, r.course);
    return { ...r, key: `${r.studentId}:${r.course}`, credited, pct: ((r.attended + credited) / r.marked) * 100, cases: ATT_CASES.filter((c) => c.studentId === r.studentId && c.course === r.course) };
  });
}

/** 75% or more; 65 to 75% (can be condoned on medical grounds); below 65% */
export const band = (r: AttRow): Band => (r.pct >= 75 ? 'ok' : r.pct >= 65 ? 'condonable' : 'low');
/** Approved OD or leave the register still shows as absent */
export const creditable = (r: AttRow) => (r.credited ? [] : r.cases.filter((c) => c.approved && c.sessions > 0));
/** Sessions in a row to climb back to 75%: (a + n) / (t + n) ≥ 0.75 → n ≥ 3t − 4a */
export const toRecover = (r: AttRow) => Math.max(0, 3 * r.marked - 4 * (r.attended + r.credited));
export const pctText = (v: number) => `${(Math.round(v * 10) / 10).toFixed(Number.isInteger(Math.round(v * 10) / 10) ? 0 : 1)}%`;

/** Classes a teacher has not marked yet this term (sample, Psychology). Dr. Mallika K's own registers are live, so she is not listed. */
export const UNMARKED: { id: string; name: string; classes: number; oldest: string }[] = [
  { id: 'meenakshi', name: 'Dr. Meenakshi Iyer', classes: 3, oldest: '9 Dec' },
  { id: 'arvind', name: 'Dr. Arvind Kumar', classes: 2, oldest: '11 Dec' },
  { id: 'fathima', name: 'Dr. Fathima Z', classes: 2, oldest: '14 Dec' },
];
