import { useCallback, useSyncExternalStore } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  courseOrder,
  courses,
  todaySessions,
  type AttendanceStatus,
  type CourseId,
  type CourseSummary,
  type RecordedSession,
  type Student,
} from '@/data/attendance.sample';

/**
 * Local (browser-only) attendance state shared by the attendance screens.
 * Mirrors the prototype: saved sessions are drafts kept in this browser, leave decisions are local.
 * Nothing here is submitted to university records or sent to students.
 */
export type StatusMap = Record<string, AttendanceStatus>;
export type LeaveDecision = 'approved' | 'declined';

type State = {
  /** Session id → statuses saved as a local draft (pending sessions and edits of recorded ones). */
  saved: Record<string, { statuses: StatusMap; savedAt: string }>;
  leave: Record<string, LeaveDecision>;
};

const KEY = 'vedhra.attendance.v1';
const empty: State = { saved: {}, leave: {} };

function load(): State {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<State>;
    return { saved: parsed.saved ?? {}, leave: parsed.leave ?? {} };
  } catch {
    return empty;
  }
}

let state: State = load();
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage blocked: keep in memory only */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useAttendanceState() {
  return useSyncExternalStore(subscribe, () => state);
}

export const attendanceActions = {
  saveSession(sessionId: string, statuses: StatusMap) {
    const now = new Date();
    const savedAt = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    set({ ...state, saved: { ...state.saved, [sessionId]: { statuses, savedAt } } });
  },
  setLeave(id: string, decision: LeaveDecision | null) {
    const leave = { ...state.leave };
    if (decision) leave[id] = decision;
    else delete leave[id];
    set({ ...state, leave });
  },
};

/* ── Selectors ── */

export function statusesOf(session: RecordedSession, roster: Student[]): StatusMap {
  const map: StatusMap = {};
  roster.forEach((st) => (map[st.id] = session.exceptions[st.id] ?? 'present'));
  return map;
}

export type EffectiveSession = RecordedSession & { statuses: StatusMap; edited: boolean; local: boolean };

/** Recorded sessions plus pending sessions saved locally, newest first, with local edits applied. */
export function effectiveSessions(course: CourseSummary, st: State): EffectiveSession[] {
  const recorded: EffectiveSession[] = course.sessions.map((s) => {
    const saved = st.saved[s.id];
    return { ...s, statuses: saved ? saved.statuses : statusesOf(s, course.roster), edited: !!saved, local: false };
  });
  const savedPending: EffectiveSession[] = course.pending
    .filter((p) => st.saved[p.id])
    .map((p) => ({ ...p, exceptions: {}, statuses: st.saved[p.id].statuses, edited: false, local: true }));
  return [...savedPending, ...recorded].sort((a, b) => b.date.localeCompare(a.date));
}

export function pendingSessions(course: CourseSummary, st: State) {
  return course.pending.filter((p) => !st.saved[p.id]);
}

export function countStatuses(statuses: StatusMap) {
  const c = { present: 0, absent: 0, late: 0, leave: 0 };
  Object.values(statuses).forEach((v) => (c[v] += 1));
  return c;
}

/** Late still counts as attended. */
export const attended = (v: AttendanceStatus | undefined) => v === 'present' || v === 'late';

export function studentRate(sessions: EffectiveSession[], studentId: string) {
  if (!sessions.length) return null;
  const present = sessions.filter((s) => attended(s.statuses[studentId])).length;
  return present / sessions.length;
}

export function courseStats(course: CourseSummary, st: State) {
  const sessions = effectiveSessions(course, st);
  const marks = sessions.length * course.roster.length;
  const present = sessions.reduce((n, s) => n + countStatuses(s.statuses).present + countStatuses(s.statuses).late, 0);
  const below = course.roster.filter((stu) => {
    const r = studentRate(sessions, stu.id);
    return r !== null && r < 0.75;
  });
  return {
    sessions,
    average: marks ? present / marks : null,
    below,
    pending: pendingSessions(course, st),
  };
}

export const pct = (v: number | null, digits = 0) => (v === null ? '-' : `${(v * 100).toFixed(digits)}%`);

/** Selected course lives in the URL (?course=) so it survives switching between attendance views. */
export function useCourseParam() {
  const [params, setParams] = useSearchParams();
  const raw = params.get('course');
  const id: CourseId = raw && (courseOrder as string[]).includes(raw) ? (raw as CourseId) : 'psy301';
  const setCourse = useCallback(
    (next: CourseId) => {
      const p = new URLSearchParams(params);
      if (next === 'psy301') p.delete('course');
      else p.set('course', next);
      setParams(p, { replace: true });
    },
    [params, setParams],
  );
  const query = id === 'psy301' ? '' : `?course=${id}`;
  return { course: courses[id], setCourse, query };
}

/** Find a session (recorded or pending) across all courses. */
export function findSession(sessionId: string) {
  const today = todaySessions.find((s) => s.id === sessionId);
  if (today) return { course: courses[today.courseId], session: today as RecordedSession, pending: !today.seedMarked };
  for (const id of courseOrder) {
    const c = courses[id];
    const rec = c.sessions.find((s) => s.id === sessionId);
    if (rec) return { course: c, session: rec, pending: false };
    const pen = c.pending.find((s) => s.id === sessionId);
    if (pen) return { course: c, session: { ...pen, exceptions: {} } as RecordedSession, pending: true };
  }
  return null;
}
