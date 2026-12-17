import { useSyncExternalStore } from 'react';

/**
 * Course-level AI controls a faculty member can change (SAMPLE, this browser only):
 * - `activityOff`: "Turn KAI off for one activity". Hides Similarity, Evaluate with KAI and KAI insights for that
 *   activity only. Course pages can read it with `isActivityKaiOff(courseId, activityId)`.
 * - `studentAi`: "Allow student AI in this course". Off hides the student study assistant and course tutor in that
 *   course without touching the site setting. AI is always off during live quiz attempts.
 */
type State = { activityOff: Record<string, string[]>; studentAi: Record<string, boolean> };

const KEY = 'vedhra.aiControls.v1';
const listeners = new Set<() => void>();

function load(): State {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<State>;
      return { activityOff: p.activityOff ?? {}, studentAi: p.studentAi ?? {} };
    }
  } catch {
    /* storage unavailable */
  }
  return { activityOff: {}, studentAi: {} };
}

let state: State = load();

function commit(next: State) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable: lasts for this visit only */
  }
  listeners.forEach((l) => l());
}

export function useAiControls() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}

export const isActivityKaiOff = (courseId: string, activityId: string) => (state.activityOff[courseId] ?? []).includes(activityId);
export const studentAiAllowed = (courseId: string) => state.studentAi[courseId] ?? true;

export function setActivityKaiOff(courseId: string, activityId: string, off: boolean) {
  const cur = state.activityOff[courseId] ?? [];
  const next = off ? [...new Set([...cur, activityId])] : cur.filter((x) => x !== activityId);
  commit({ ...state, activityOff: { ...state.activityOff, [courseId]: next } });
}

export function setStudentAi(courseId: string, on: boolean) {
  commit({ ...state, studentAi: { ...state.studentAi, [courseId]: on } });
}
