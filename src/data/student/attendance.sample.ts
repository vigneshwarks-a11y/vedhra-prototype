/* S03 Attendance sample data (DESIGN §13). Course counts come from courses.sample. Today is Wed 2 Dec 2026. */
export const overall = { attended: 139, held: 170 };

export type Session = { course: string; when: string; status: 'Present' | 'Absent' | 'Duty leave' };
export const recentSessions: Session[] = [
  { course: 'Operating Systems', when: 'Wed 2 Dec · 09:00', status: 'Present' },
  { course: 'Discrete Mathematics', when: 'Tue 1 Dec · 14:00', status: 'Present' },
  { course: 'Operating Systems', when: 'Mon 30 Nov · 10:00', status: 'Absent' },
  { course: 'Data Structures', when: 'Mon 30 Nov · 09:00', status: 'Present' },
  { course: 'Computer Networks', when: 'Tue 1 Dec · 10:00', status: 'Present' },
  { course: 'Database Management Systems', when: 'Tue 1 Dec · 09:00', status: 'Present' },
];

/** Upcoming Operating Systems classes for the what-if planner (S03.1). OS now 20 of 28. */
export type PlanClass = { id: string; day: string; meta: string; note?: string };
export const osUpcoming: PlanClass[] = [
  { id: 'thu26', day: 'Thu 3 Dec', meta: '09:00 · Room 302 · lecture' },
  { id: 'fri27', day: 'Fri 4 Dec', meta: '14:00 · Lab 2 · lab (2 hours, counts as 1)', note: 'Inter-college debate · you might miss this' },
  { id: 'mon30', day: 'Mon 7 Dec', meta: '10:00 · Room 302 · lecture' },
  { id: 'wed02', day: 'Wed 2 Dec', meta: '09:00 · Room 302 · lecture' },
  { id: 'thu03', day: 'Thu 3 Dec', meta: '09:00 · Room 302 · lecture' },
  { id: 'fri04', day: 'Fri 4 Dec', meta: '14:00 · Lab 2 · lab' },
];
export const GUIDE = 75;
/** Rule of thumb: classes you can miss and stay at or above 75%. */
export const canMiss = (a: number, h: number) => Math.max(0, Math.floor(a / 0.75 - h));
/** Classes in a row needed to reach 75%. */
export const needInRow = (a: number, h: number) => Math.max(0, Math.ceil((0.75 * h - a) / 0.25));
