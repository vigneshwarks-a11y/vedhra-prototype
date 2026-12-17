import { useSyncExternalStore } from 'react';

/**
 * Student course-workspace state for official work (quiz attempts, assignment drafts and submissions, messages to
 * faculty) plus resource / H5P / SCORM progress. Kept in this browser only (try/catch around storage; works without it).
 * Official work never passes through KAI.
 */
export type Attempt = { startedAt: number; answers: (number | null)[]; submittedAt?: number };
export type AsgDraft = { file?: string; note: string; savedAt?: string; submittedAt?: string; checks?: boolean[] };
type LmsState = {
  attempts: Record<string, Attempt>;
  drafts: Record<string, AsgDraft>;
  messages: Record<string, { text: string; at: string }[]>;
  opened: Record<string, boolean>;
  h5p: Record<string, number>;
  scorm: Record<string, { progress: number; score?: number }>;
};

const KEY = 'vedhra.student.lms.v1';
const initial = (): LmsState => ({ attempts: {}, drafts: {}, messages: {}, opened: {}, h5p: {}, scorm: {} });

function load(): LmsState {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return { ...initial(), ...(JSON.parse(raw) as Partial<LmsState>) };
  } catch {
    /* storage unavailable */
  }
  return initial();
}

let state: LmsState = load();
const subs = new Set<() => void>();
function set(fn: (s: LmsState) => LmsState) {
  state = fn(state);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable */
  }
  subs.forEach((f) => f());
}

export function useLms<T>(pick: (s: LmsState) => T): T {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => pick(state),
  );
}

export const nowLabel = () => {
  const d = new Date();
  return `Wed 2 Dec, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

export const lms = {
  startAttempt: (key: string, n: number) => set((s) => (s.attempts[key] ? s : { ...s, attempts: { ...s.attempts, [key]: { startedAt: Date.now(), answers: Array(n).fill(null) } } })),
  answer: (key: string, i: number, pick: number) =>
    set((s) => {
      const a = s.attempts[key];
      if (!a || a.submittedAt) return s;
      return { ...s, attempts: { ...s.attempts, [key]: { ...a, answers: a.answers.map((x, j) => (j === i ? pick : x)) } } };
    }),
  submitAttempt: (key: string) =>
    set((s) => {
      const a = s.attempts[key];
      return a && !a.submittedAt ? { ...s, attempts: { ...s.attempts, [key]: { ...a, submittedAt: Date.now() } } } : s;
    }),
  saveDraft: (key: string, d: Partial<AsgDraft>) => set((s) => ({ ...s, drafts: { ...s.drafts, [key]: { ...(s.drafts[key] ?? { note: '' }), ...d } } })),
  addMessage: (key: string, text: string) => set((s) => ({ ...s, messages: { ...s.messages, [key]: [...(s.messages[key] ?? []), { text, at: nowLabel() }] } })),
  markOpened: (key: string) => set((s) => (s.opened[key] ? s : { ...s, opened: { ...s.opened, [key]: true } })),
  setH5p: (key: string, score: number) => set((s) => ({ ...s, h5p: { ...s.h5p, [key]: score } })),
  setScorm: (key: string, v: { progress: number; score?: number }) => set((s) => ({ ...s, scorm: { ...s.scorm, [key]: v } })),
};

/** KAI pause during an official attempt (read by useKaiPause). */
let attemptLive = false;
const attemptSubs = new Set<() => void>();
export function setAttemptLive(v: boolean) {
  if (attemptLive === v) return;
  attemptLive = v;
  attemptSubs.forEach((f) => f());
}
export function useAttemptLive() {
  return useSyncExternalStore(
    (cb) => {
      attemptSubs.add(cb);
      return () => attemptSubs.delete(cb);
    },
    () => attemptLive,
  );
}
