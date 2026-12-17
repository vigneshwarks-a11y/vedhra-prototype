const ITEMS = [
  { id: 'courses', label: 'My Courses', to: '/student/courses' },
  { id: 'attendance', label: 'Attendance', to: '/student/attendance' },
  { id: 'timetable', label: 'Timetable', to: '/student/timetable' },
  { id: 'faculty', label: 'My Faculty', to: '/student/faculty' },
  { id: 'exams', label: 'Exams', to: '/student/exams' },
  { id: 'results', label: 'Results', to: '/student/results' },
] as const;
export type AcademicsSection = (typeof ITEMS)[number]['id'];

/**
 * Academics section tabs (S02–S07). Removed (7 Dec 2026): they duplicated the sidebar's Academics links.
 * Pages still mount it, so it renders nothing.
 */
export function AcademicsTabs({ current }: { current: AcademicsSection }) {
  void current;
  void ITEMS;
  return null;
}
