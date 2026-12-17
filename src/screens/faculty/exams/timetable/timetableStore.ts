import { useSyncExternalStore } from 'react';
import type { CycleStatus, Level, Placed, Rule, Scope, SlotId } from '@/data/examTimetable.sample';

/**
 * Local, in-memory state for “Create the exam timetable with KAI” (resets on reload, like the other Exams stores).
 * `paused` = a KAI set-up the person left with Save & exit. `record` = the saved draft or published timetable.
 */
export type FlowStep = 'scope' | 'cohort' | 'prev' | 'rules' | 'busy' | 'conf' | 'gen' | 'preview' | 'saved' | 'done';
export type Turn =
  | { k: 'me'; text: string }
  | { k: 'kai'; text: string }
  | { k: 'cohort' }
  | { k: 'prev'; label: string; exams: number; partial: boolean }
  | { k: 'rule'; id: string }
  | { k: 'conf'; tested: number; soft: number; seat: boolean; stats: { total: number; placed: number; backlog: number; studs: number; ok: number; affected: number }; backlog: { code: string; why: string }[] }
  | { k: 'explain' }
  | { k: 'waiting'; rows: { code: string; cohort: string; students: number; why: string }[] }
  | { k: 'gen' };

export type Flow = {
  step: FlowStep;
  log: Turn[];
  cycle: string;
  scope: Scope | null;
  scopeLabel: string;
  /** Ticked rows while the cohort table is live */
  cohorts: string[];
  /** How last cycle’s rules were handled: shown in the rail */
  kept: string;
  rules: Rule[];
  removed: string[];
  draftOff: Record<string, string>;
  decisions: { seat?: 'home' | 'room'; cap?: 'move' | 'afternoon' };
  awaitingSlots: boolean;
  /** Backlog exams placed with KAI’s fix in the preview */
  fixed: Record<string, [number, SlotId]>;
  version: number;
  nextRule: number;
};

export type TimetableRecord = {
  status: 'draft' | 'published';
  version: number;
  scopeLabel: string;
  levels: Level[];
  stats: { placed: number; total: number; backlog: number; rooms: number; duties: number; studs: number; ok: number };
  rulesCount: number;
  savedAt: string;
  plan: Placed[];
  flow: Flow;
};

type State = {
  paused: Flow | null;
  record: TimetableRecord | null;
  levels: Record<Level, CycleStatus>;
};

let state: State = { paused: null, record: null, levels: { PG: 'none', UG: 'none' } };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  emit();
};

export function useTimetableStore() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
  );
}
export const getTimetableState = () => state;
export const pauseFlow = (flow: Flow | null) => set({ paused: flow });
export function saveRecord(rec: TimetableRecord) {
  const levels = { ...state.levels };
  rec.levels.forEach((l) => {
    if (levels[l] !== 'published' || rec.status === 'published') levels[l] = rec.status;
  });
  set({ record: rec, paused: null, levels });
}
