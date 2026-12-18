import { useSyncExternalStore } from 'react';

/**
 * The exam timetable the Exam Controller publishes (overall user flow: Exam Controller → Publish → Students). The
 * student's Exams screen reads it: date, time, room, seat and the hall ticket. Saved in this browser.
 */
export type ExamRow = { course: string; code: string; date: string; time: string; room: string; seat: string };
export type PublishedExams = { cycle: string; at: number; by: string; rows: ExamRow[] };
const KEY = 'vedhra.exams.published.v1';
let state: PublishedExams | null = load();
const listeners = new Set<() => void>();
function load(): PublishedExams | null {
  try {
    const v = localStorage.getItem(KEY);
    return v ? JSON.parse(v) : null;
  } catch {
    return null;
  }
}
function save(v: PublishedExams | null) {
  state = v;
  try {
    if (v) localStorage.setItem(KEY, JSON.stringify(v));
    else localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      state = load();
      listeners.forEach((l) => l());
    }
  });
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const publishExams = (v: PublishedExams) => save(v);
export const unpublishExams = () => save(null);
export const publishedExamsNow = () => state;
export const usePublishedExams = () => useSyncExternalStore(subscribe, () => state);
