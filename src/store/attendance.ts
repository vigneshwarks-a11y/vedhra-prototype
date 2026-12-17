import { useSyncExternalStore } from 'react';
import { logAudit } from './audit';

/**
 * Attendance corrections by the HOD: sessions credited for approved OD or medical leave that the register still
 * shows as absent. The faculty portal's attendance figures (My Students, course participants) add these credits.
 * In memory for the prototype; every write logs an audit entry.
 */
export type Credit = { studentId: string; course: string; sessions: number; reason: string; at: string };
let credits: Credit[] = [];
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
/** Plain subscription (sample data that caches figures rebuilds on a credit) */
export const onCredits = subscribe;
export const useCredits = () => useSyncExternalStore(subscribe, () => credits);
/** Sessions credited to a student in a course (course code, e.g. PSY-503) */
export const creditOf = (studentId: string, course: string) => credits.filter((c) => c.studentId === studentId && c.course.toLowerCase() === course.toLowerCase()).reduce((n, c) => n + c.sessions, 0);

const pad = (n: number) => String(n).padStart(2, '0');
export function creditSessions(studentId: string, name: string, course: string, sessions: number, reason: string, via?: string) {
  if (creditOf(studentId, course)) return;
  const d = new Date();
  credits = [...credits, { studentId, course, sessions, reason, at: `Today, ${pad(d.getHours())}:${pad(d.getMinutes())}` }];
  emit();
  logAudit({ area: 'Attendance', action: 'Credited sessions', record: `${name} · ${course}`, detail: [`${sessions} ${sessions === 1 ? 'session' : 'sessions'}`, reason, via].filter(Boolean).join(' · ') });
}
export function undoCredit(studentId: string, name: string, course: string) {
  if (!creditOf(studentId, course)) return;
  credits = credits.filter((c) => !(c.studentId === studentId && c.course.toLowerCase() === course.toLowerCase()));
  emit();
  logAudit({ area: 'Attendance', action: 'Undid a credit', record: `${name} · ${course}` });
}
