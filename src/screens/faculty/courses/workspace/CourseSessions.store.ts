import { useSyncExternalStore } from 'react';
import { coursePlans, type CoursePlan, type PlanSession } from '@/data/courseSessions.sample';

/**
 * Local state of each course's session plan (F02.3). A small module store mirrored to sessionStorage, so the plan
 * keeps its edits while the faculty opens "Prepare session" and comes back. Nothing here leaves the browser:
 * "Send to HoD" only marks the plan as sent (local demo), and nothing ever goes to students.
 */

export type RowOrigin = 'kai' | 'edited' | 'added' | 'planned';
/** A change that waits for the HoD (Refine with KAI submitted, or a draft added to the plan). */
export type RowPending = { kind: 'change' | 'add'; at: string; prev?: Pick<PlanSession, 'topic' | 'co' | 'bloom' | 'activity'> & { objective?: string } };
export type PlanRow = PlanSession & {
  origin: RowOrigin;
  /** Set once the whole-course plan (Plan course with KAI) is published, or by Add to plan */
  unit?: string;
  date?: string;
  start?: string;
  end?: string;
  hours?: number;
  objective?: string;
  /** Session editor fields (Assist with KAI can draft them) */
  description?: string;
  outcomes?: string[];
  summary?: string;
  pending?: RowPending;
};
/** published = a Plan course with KAI revision was approved by the HoD and applied */
export type PlanStatus = 'none' | 'draft' | 'sent' | 'published';

export type PlanState = {
  status: PlanStatus;
  rows: PlanRow[];
  instructions: string;
  /** Regenerations so far (0 = first proposal) */
  generation: number;
  sentAt?: string;
  /** Plan course with KAI: when the approved revision was applied, and its version */
  appliedAt?: string;
  version?: number;
};

const KEY = 'vedhra.coursePlans.v1';

const fromKai = (list: PlanSession[]): PlanRow[] => list.map((r) => ({ ...r, origin: 'kai' }));

export function initialPlan(plan: CoursePlan): PlanState {
  return {
    status: plan.startsWithDraft ? 'draft' : 'none',
    rows: plan.startsWithDraft ? fromKai(plan.proposal) : [],
    instructions: plan.instructions,
    generation: 0,
  };
}

function load(): Record<string, PlanState> {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Record<string, PlanState>) : {};
  } catch {
    return {};
  }
}

let states: Record<string, PlanState> = load();
const listeners = new Set<() => void>();

function emit() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(states));
  } catch {
    /* storage unavailable: state still lives in memory */
  }
  listeners.forEach((l) => l());
}

function get(courseId: string): PlanState | undefined {
  const plan = coursePlans[courseId];
  if (!plan) return undefined;
  if (!states[courseId]) states = { ...states, [courseId]: initialPlan(plan) };
  return states[courseId];
}

export function usePlan(courseId: string): PlanState | undefined {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => get(courseId),
  );
}

export function setPlan(courseId: string, update: Partial<PlanState> | ((s: PlanState) => Partial<PlanState>)) {
  const current = get(courseId);
  if (!current) return;
  const patch = typeof update === 'function' ? update(current) : update;
  states = { ...states, [courseId]: { ...current, ...patch } };
  emit();
}

/** KAI's proposal for the given generation (the first one, then the regenerated one). */
export function proposalFor(courseId: string, generation: number): PlanRow[] {
  const plan = coursePlans[courseId];
  return fromKai(generation === 0 ? plan.proposal : plan.regenerated);
}

/** Session number shown as "S15" and used in the prepare route. */
export const sessionNumber = (plan: CoursePlan, index: number) => plan.firstNumber + index;

/** Topic of a session by number, for the prepare flow's subtitle (delivered + current plan rows). */
export function sessionTopic(courseId: string, n: number): string | undefined {
  const plan = coursePlans[courseId];
  const state = get(courseId);
  if (!plan || !state) return undefined;
  const all = [...plan.delivered, ...state.rows];
  return all[n - plan.firstNumber]?.topic;
}
