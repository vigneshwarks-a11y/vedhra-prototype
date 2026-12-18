import { useSyncExternalStore } from 'react';

/**
 * The timetable the Timetable and Resource Optimisation Agent produced and an admin approved and published
 * (review 18 Dec 2026, section 6.3: "Publish the approved timetable to faculty and students"). Written by the
 * admin portal, read by the faculty and student portals (same origin, kept in step across tabs).
 */
export type Slot = { day: string; time: string; course: string; faculty: string; room: string; kind: 'Lecture' | 'Lab' | 'Tutorial' };
export type PublishedTimetable = {
  semester: string;
  option: string;
  at: number;
  by: string;
  /** The week for the student portal's own section (B.Tech CS Semester 6, section A) */
  studentWeek: Slot[];
  /** The week for the faculty portal's own user (Dr. Mallika K) */
  facultyWeek: Slot[];
  summary: string;
};

const KEY = 'vedhra.timetable.published.v1';
function load(): PublishedTimetable | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as PublishedTimetable) : null;
  } catch {
    return null;
  }
}
let state = load();
const subs = new Set<() => void>();
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      state = load();
      subs.forEach((f) => f());
    }
  });
const subscribe = (f: () => void) => (subs.add(f), () => subs.delete(f));
export const publishedNow = () => state;
export const usePublishedTimetable = () => useSyncExternalStore(subscribe, publishedNow, publishedNow);
export function publishTimetable(t: PublishedTimetable) {
  state = t;
  try {
    localStorage.setItem(KEY, JSON.stringify(t));
  } catch {
    /* keep in memory */
  }
  subs.forEach((f) => f());
}
export function unpublishTimetable() {
  state = null;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  subs.forEach((f) => f());
}
