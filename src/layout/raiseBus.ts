import { useSyncExternalStore } from 'react';
import { isStudentPath } from './studentNav';

/**
 * Raise a request from any page (not only Support). Pages, buttons and the Ask KAI pill call
 * `raiseBus.open(type)`; the shell's GlobalRaise shows the KAI raise-a-request chat floating above the pill,
 * starting at the case type for that page. Requests land in the same request history as Support.
 */
type State = { open: boolean; type?: string; nonce: number };
let state: State = { open: false, nonce: 0 };
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const raiseBus = {
  subscribe(f: () => void) {
    subs.add(f);
    return () => subs.delete(f);
  },
  get: () => state,
  open(type?: string) {
    state = { open: true, type, nonce: state.nonce + 1 };
    emit();
  },
  close() {
    state = { ...state, open: false };
    emit();
  },
  toggle(type?: string) {
    if (state.open) raiseBus.close();
    else raiseBus.open(type);
  },
};

export const useRaise = () => useSyncExternalStore(raiseBus.subscribe, raiseBus.get);

/** Page → case type. Longest prefix wins. Home and Support aren’t listed (Support has its own panel). */
const STUDENT: [string, string][] = [
  ['/student/courses', 'courses'], ['/student/attendance', 'attendance'], ['/student/timetable', 'courses'], ['/student/faculty', 'courses'],
  ['/student/exams', 'exams'], ['/student/results', 'results'], ['/student/research', 'other'],
  ['/student/career', 'placements'], ['/student/internships', 'internships'], ['/student/placements', 'placements'],
  ['/student/hostel', 'hostel'], ['/student/services', 'hostel'], ['/student/mess', 'mess'], ['/student/events', 'other'],
  ['/student/clubs', 'other'], ['/student/sports', 'sports'], ['/student/facilities', 'sports'],
  ['/student/fees', 'fees'], ['/student/feedback', 'other'], ['/student/ask', 'other'], ['/student/settings', 'it'],
];
const FACULTY: [string, string][] = [
  ['/courses', 'courses'], ['/attendance', 'attendance'], ['/timetable', 'timetable'], ['/students', 'students'],
  ['/exams', 'exams'], ['/internal-exam', 'internal'], ['/interview', 'interview'], ['/thesis', 'thesis'],
  ['/payroll', 'payroll'], ['/events', 'events'], ['/settings', 'it'],
];

/** Case type for the page, or null on Home / Support (general chat there). */
export function raiseTypeFor(pathname: string): string | null {
  const list = isStudentPath(pathname) ? STUDENT : FACULTY;
  return list.filter(([p]) => pathname === p || pathname.startsWith(p + '/')).sort((a, b) => b[0].length - a[0].length)[0]?.[1] ?? null;
}
