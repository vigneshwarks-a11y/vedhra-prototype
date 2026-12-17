import { useSyncExternalStore } from 'react';
import { NAAC_METRICS, SEED_STEPS, type StepState, type StepStatus } from '@/data/admin/naacPlan.sample';
import type { NaacGoalId } from '@/data/admin/rankings.sample';

/** NAAC goal flow state. A module store so it survives switching between the Rankings tabs. */
export type ActionState = { include: boolean; cycle: 'this' | 'next'; owner: string; due: string };
export type NaacState = {
  goalSet: boolean;
  grade: NaacGoalId;
  by: string;
  limits: string[];
  plan: Record<string, ActionState>;
  running: boolean;
  steps: Record<string, StepState>;
};

const initialPlan = (): Record<string, ActionState> => Object.fromEntries(NAAC_METRICS.map((m) => [m.id, { include: true, cycle: m.cycle, owner: m.owner, due: m.due }]));

let state: NaacState = { goalSet: false, grade: 'none', by: '', limits: [], plan: initialPlan(), running: false, steps: { ...SEED_STEPS } };
const listeners = new Set<() => void>();
const set = (patch: Partial<NaacState>) => {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export const useNaac = () => useSyncExternalStore(subscribe, () => state);

export const naacActions = {
  setGoal: (grade: NaacGoalId, by: string, limits: string[]) => set({ goalSet: true, grade, by, limits, plan: initialPlan(), running: false }),
  resetGoal: () => set({ goalSet: false, grade: 'none', by: '', limits: [], running: false }),
  patchAction: (id: string, patch: Partial<ActionState>) => set({ plan: { ...state.plan, [id]: { ...state.plan[id], ...patch } } }),
  start: () => {
    const steps = { ...state.steps };
    NAAC_METRICS.filter((m) => state.plan[m.id].include).forEach((m) =>
      m.steps.forEach((st) => {
        const k = `${m.id}|${st.id}`;
        if (!steps[k]?.inPlan) steps[k] = { inPlan: true, status: 'notstarted' };
      }),
    );
    set({ running: true, steps });
  },
  addStep: (key: string) => set({ steps: { ...state.steps, [key]: { ...(state.steps[key] ?? { status: 'notstarted' as StepStatus }), inPlan: true } } }),
  setStatus: (key: string, status: StepStatus) => set({ steps: { ...state.steps, [key]: { ...state.steps[key], status } } }),
  remind: (key: string) => set({ steps: { ...state.steps, [key]: { ...state.steps[key], reminded: true } } }),
};
