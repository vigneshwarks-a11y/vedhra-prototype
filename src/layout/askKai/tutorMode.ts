import { useSyncExternalStore } from 'react';

/**
 * Tutor mode per course: “guide” asks the student to try first (a guiding question, then a hint, then the full
 * explanation); “explain” answers straight away. The lecturer sets the default in course settings; the student can
 * switch it in the tutor. Stored in this browser (prototype).
 */
export type TutorMode = 'guide' | 'explain';
const KEY = 'vedhra.tutorMode.v1';
/** Lecturer defaults (sample): Dr. Iyer set Data Structures to guide first */
const DEFAULTS: Record<string, TutorMode> = { 'cs-601': 'guide', 'psy-301': 'guide' };
let state: Record<string, TutorMode> = (() => {
  try {
    return { ...DEFAULTS, ...(JSON.parse(window.localStorage.getItem(KEY) ?? '{}') as Record<string, TutorMode>) };
  } catch {
    return { ...DEFAULTS };
  }
})();
const subs = new Set<() => void>();
export const tutorModeOf = (courseId: string): TutorMode => state[courseId] ?? 'explain';
export const lecturerDefault = (courseId: string): TutorMode => DEFAULTS[courseId] ?? 'explain';
export function setTutorMode(courseId: string, mode: TutorMode) {
  state = { ...state, [courseId]: mode };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable */
  }
  subs.forEach((f) => f());
}
export const useTutorMode = (courseId: string) =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => tutorModeOf(courseId),
  );
