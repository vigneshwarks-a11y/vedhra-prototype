import { useSyncExternalStore } from 'react';

/**
 * What KAI is watching for faculty (the student side uses the campus store). A watch is added when a task chat is
 * confirmed with “Now, and keep an eye on it”: KAI follows up if a reply, a submission or attendance doesn't come
 * through, and tells the faculty member before doing anything new. Stored in this browser only (prototype).
 */
export type FacultyWatch = { id: string; label: string; follow: string; created: string; stopped?: boolean };
const KEY = 'vedhra.faculty.kai.watches';
const SEED: FacultyWatch[] = [
  { id: 'fw-aarav', label: 'Aarav Mehta · attendance check-in', follow: 'If he misses Wednesday’s PSY-301 class, I’ll tell you and draft a second note copied to his mentor.', created: 'Tue 24 Nov' },
];
let state: FacultyWatch[] = (() => {
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as FacultyWatch[]) : SEED;
  } catch {
    return SEED;
  }
})();
const subs = new Set<() => void>();
const save = (next: FacultyWatch[]) => {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable */
  }
  subs.forEach((f) => f());
};
export const facultyWatch = {
  add: (w: FacultyWatch) => save([...state.filter((x) => x.id !== w.id), w]),
  stop: (id: string) => save(state.map((x) => (x.id === id ? { ...x, stopped: true } : x))),
  resume: (id: string) => save(state.map((x) => (x.id === id ? { ...x, stopped: false } : x))),
};
export const useFacultyWatches = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => state,
  );

/* Following (R-4.8): a subject the faculty member follows is also a KAI watch, so KAI tells them when it changes */
const today = () => new Date().toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
export const followAsFacultyWatch = (id: string, title: string) =>
  facultyWatch.add({ id: `follow:${id}`, label: title, follow: `I’ll tell you when “${title}” changes.`, created: today() });
export const unfollowFacultyWatch = (id: string) => facultyWatch.stop(`follow:${id}`);
