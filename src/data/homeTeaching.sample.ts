/**
 * SAMPLE DATA · Faculty Home additions from the KAI LMS reference: Next teaching session, the week's Teaching
 * Schedule (with “Notes awaiting review” on sessions that have unreviewed KAI drafts) and Recent activity.
 * Week of Mon 23 – Sat 28 Nov 2026 (prototype today: Tue 24 Nov). Not real records.
 */
export type WeekEvent = {
  id: string;
  /** ISO date */
  date: string;
  time?: string;
  end?: string;
  title: string;
  /** "PSY-301 · Session 15 · Room 201" */
  meta: string;
  kind: 'Session' | 'Quiz' | 'Assignment' | 'Meeting';
  to: string;
  /** For “Notes awaiting review”: the course and session number */
  course?: string;
  session?: number;
};

export const WEEK = { start: '2026-11-23', label: '23 – 28 Nov 2026' };

export const weekEvents: WeekEvent[] = [
  { id: 'e1', date: '2026-11-23', time: '09:00', end: '10:00', title: 'Working memory: Baddeley’s model', meta: 'PSY-301 · Session 14 · Room 201', kind: 'Session', to: '/courses/psy-301/lesson-planning/14', course: 'psy-301', session: 14 },
  { id: 'e2', date: '2026-11-24', time: '11:00', end: '12:00', title: 'Environmental Psychology', meta: 'PSY-512 · Session 14 · Lab 3B', kind: 'Session', to: '/courses/psy-512/lesson-planning' },
  { id: 'e3', date: '2026-11-24', time: '15:00', end: '16:00', title: 'Mentorship · Advisee group', meta: 'Cabin 12', kind: 'Meeting', to: '/timetable' },
  { id: 'e4', date: '2026-11-25', time: '09:00', end: '10:00', title: 'Working memory recap and practice', meta: 'PSY-301 · Session 15 · Room 201', kind: 'Session', to: '/courses/psy-301/lesson-planning/15', course: 'psy-301', session: 15 },
  { id: 'e5', date: '2026-11-26', time: '10:00', end: '11:00', title: 'Sampling methods', meta: 'PSY-503 · Session 15 · Room 105', kind: 'Session', to: '/courses/psy-503/lesson-planning' },
  { id: 'e6', date: '2026-11-27', time: '11:00', end: '12:00', title: 'Long-term memory: encoding', meta: 'PSY-301 · Session 16 · Room 201', kind: 'Session', to: '/courses/psy-301/lesson-planning/16', course: 'psy-301', session: 16 },
  { id: 'e7', date: '2026-11-27', time: '23:59', title: 'Assignment 1 marks due', meta: 'Assignment · PSY-301', kind: 'Assignment', to: '/courses/psy-301/assessments/a1/evaluate' },
  { id: 'e8', date: '2026-11-28', title: 'Quiz 2 · Working memory closes Sat', meta: 'Quiz · PSY-301', kind: 'Quiz', to: '/courses/psy-301/quiz' },
];

/** The next class to teach (reference “Next teaching session”). */
export const nextTeaching = {
  when: 'Wed 25 Nov · 09:00–10:00',
  title: 'Working memory recap and practice',
  meta: 'PSY-301 Cognitive Psychology · Unit 3 · Session 15 · Room 201',
  course: 'psy-301',
  session: 15,
};

export const recentActivity = [
  { id: 'r1', text: 'Farhan Qureshi submitted Assignment 1 late (PSY-301)', when: '6 hours ago', tone: 'warning' as const },
  { id: 'r2', text: 'KAI drafted notes, slides and a short video for PSY-301 S15 · not yet reviewed', when: 'Yesterday', tone: 'info' as const },
  { id: 'r3', text: 'Quiz 1 results released to 8 students (PSY-301 · CO2)', when: '2 days ago', tone: 'success' as const },
];
