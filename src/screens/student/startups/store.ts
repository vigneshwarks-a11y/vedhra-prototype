import { useSyncExternalStore } from 'react';
import { seedIntros, type Intro } from '@/data/student/startups.sample';

/** The startup plan made with KAI (one per student in this prototype). */
export type StartupPlan = {
  idea: string;
  domain: string;
  stage: string;
  needs: string[];
  hoursWeek: number;
  founders: string[];
  support: string[];
  steps: { id: string; when: string; text: string; done?: boolean }[];
  created: string;
};

type State = { plan: StartupPlan | null; intros: Intro[] };
const KEY = 'vedhra.student.startups.v1';

const load = (): State => {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as State;
  } catch {
    /* storage unavailable */
  }
  return { plan: null, intros: seedIntros };
};

let state: State = load();
const listeners = new Set<() => void>();
const set = (next: State) => {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or unavailable: lasts for this visit */
  }
  listeners.forEach((l) => l());
};

export function useStartups<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => sel(state),
  );
}

export const startups = {
  savePlan(plan: StartupPlan) {
    set({ ...state, plan });
  },
  clearPlan() {
    set({ ...state, plan: null });
  },
  toggleStep(id: string) {
    if (!state.plan) return;
    set({ ...state, plan: { ...state.plan, steps: state.plan.steps.map((x) => (x.id === id ? { ...x, done: !x.done } : x)) } });
  },
  addIntros(list: Intro[]) {
    set({ ...state, intros: [...list, ...state.intros.filter((x) => !list.some((y) => y.founderId === x.founderId))] });
  },
  removeIntro(id: string) {
    set({ ...state, intros: state.intros.filter((x) => x.id !== id) });
  },
  snapshot: () => state,
};
