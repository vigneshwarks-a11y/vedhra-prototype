import { useSyncExternalStore } from 'react';

/**
 * What Dr. Mallika K does in the faculty portal and Arjun R in the student portal (overall user flow, rows Faculty
 * and Student) that the shared stores do not already hold: the plan a mentor adjusted with KAI, the student's own goals,
 * answers to KAI nudges, fee payment, and timetable slot confirmations. Sessions, plans sent and steps ticked stay
 * in the retention journey store; tasks and approvals go through the shared work model (assignStore).
 * Saved in this browser under a vedhra. key, so Reset demonstration clears it.
 */
export type Target = { label: string; now: string; target: string; by: string };
export type PlanAnswers = { focus: 'attendance' | 'marks' | 'both'; remedial: '1' | '2'; practice: 'light' | 'standard' | 'intensive' };
export type AdjustedPlan = {
  answers: PlanAnswers;
  targets: Target[];
  practice: string[];
  sessions: string[];
  /** The tickable steps the student sees (retention journey steps index into this list) */
  steps: string[];
  note?: string;
  at: number;
};
export type NudgeAnswer = { kind: 'commit' | 'help'; note?: string; at: number; taskId?: string; helpWith?: string };
export type Goal = { text: string; at: number; done?: boolean };
export type ClashFlag = { slot: string; reason: string; proposal: string; approvalId: string; at: number };
type State = {
  plans: Record<string, AdjustedPlan>;
  goals: Record<string, Goal[]>;
  nudges: Record<string, NudgeAnswer>;
  fees: { paid: number; ref?: string; at?: number };
  slots: { confirmedAt?: number; confirmTaskId?: string; flags: ClashFlag[] };
  /** Summaries the mentor sent up to the HOD */
  summaries: { at: number; taskId: string }[];
};

const KEY = 'vedhra.learning.v1';
const empty = (): State => ({ plans: {}, goals: {}, nudges: {}, fees: { paid: 0 }, slots: { flags: [] }, summaries: [] });
function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty(), ...JSON.parse(raw) } : empty();
  } catch {
    return empty();
  }
}
let state = load();
const subs = new Set<() => void>();
function save(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* keep in memory */
  }
  subs.forEach((f) => f());
}
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      state = load();
      subs.forEach((f) => f());
    }
  });
const subscribe = (f: () => void) => (subs.add(f), () => subs.delete(f));
export const learningNow = () => state;
export const useLearning = () => useSyncExternalStore(subscribe, learningNow, learningNow);

export const savePlan = (id: string, p: AdjustedPlan) => save({ ...state, plans: { ...state.plans, [id]: p } });
export const addGoal = (id: string, text: string) => save({ ...state, goals: { ...state.goals, [id]: [...(state.goals[id] ?? []), { text: text.trim(), at: Date.now() }] } });
export const toggleGoal = (id: string, i: number) =>
  save({ ...state, goals: { ...state.goals, [id]: (state.goals[id] ?? []).map((g, j) => (j === i ? { ...g, done: !g.done } : g)) } });
export const answerNudge = (nid: string, a: NudgeAnswer) => save({ ...state, nudges: { ...state.nudges, [nid]: a } });
export const payFees = (amount: number, ref: string) => save({ ...state, fees: { paid: state.fees.paid + amount, ref, at: Date.now() } });
export const confirmSlots = (taskId: string) => save({ ...state, slots: { ...state.slots, confirmedAt: Date.now(), confirmTaskId: taskId } });
export const flagClash = (f: ClashFlag) => save({ ...state, slots: { ...state.slots, flags: [...state.slots.flags, f] } });
export const addSummary = (taskId: string) => save({ ...state, summaries: [...state.summaries, { at: Date.now(), taskId }] });
