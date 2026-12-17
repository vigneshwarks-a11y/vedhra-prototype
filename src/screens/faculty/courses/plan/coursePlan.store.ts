import { useSyncExternalStore } from 'react';
import type { Bloom } from '@/data/courseSessions.sample';
import type { PlanUnit } from '@/data/coursePlanKai.sample';
import { SAMPLE_PLAN_DRAFTS } from '@/data/coursePlanKai.sample';
import type { PlanDraft } from './planEngine';
import type { Answers } from './guideEngine';

/**
 * Local state for Plan course with KAI and the session-level KAI drafts, per course. A module store mirrored to
 * sessionStorage (same pattern as CourseSessions.store). Nothing leaves the browser: "Submit for approval" and
 * "Record HoD approval" are local prototype steps, and nothing reaches students.
 */

/** A session drafted by KAI on the Sessions tab (Refine with KAI or Add unit), waiting in Drafts. */
export type SessionDraft = {
  id: string;
  kind: 'refine' | 'unit';
  /** Sessions-tab row this refines */
  refOf?: string;
  refLabel?: string;
  unit: string;
  topic: string;
  obj: string;
  act: string;
  hours: number;
  bloom: Bloom;
  co: string;
  createdAt: string;
};

export type CourseKaiState = {
  /** Last saved course plan revision (Save draft, Submit, approval, apply). null = none saved. */
  plan: PlanDraft | null;
  drafts: SessionDraft[];
  /** Units added from the Sessions tab ("Add unit"); Plan course with KAI picks them up */
  extraUnits: PlanUnit[];
  /** Spotlight dismissed */
  spotlightOff?: boolean;
  /** Lesson planning with KAI: plans started but not added to the course yet (“Your unfinished plans”). */
  guides?: GuideDraft[];
  /** A syllabus confirmed from Lesson planning with KAI (upload → read → confirm). Replaces the one on record. */
  syllabus?: ConfirmedSyllabus;
};

/** One unfinished plan: the answers so far and, once KAI wrote it, the plan waiting for review. */
export type GuideDraft = {
  id: string;
  /** "27/11/26, 14:47" */
  savedAt: string;
  at: number;
  answers: Answers;
  /** collecting = answers only · ready = KAI wrote the plan, not added yet */
  status: 'collecting' | 'ready';
  plan?: PlanDraft | null;
  /** Notes from KAI's check, shown on the review */
  notes?: string[];
};

export type ConfirmedSyllabus = { name: string; version: number; confirmed: string; units: PlanUnit[]; outcomes: { id: string; text: string }[] };

/** Unfinished plans for a course, newest first (sample ones until the person saves or discards one). */
export function guidesOf(state: CourseKaiState, courseId: string): GuideDraft[] {
  if (state.guides) return state.guides;
  return (SAMPLE_PLAN_DRAFTS[courseId] ?? []).map((g) => ({
    id: g.id,
    savedAt: g.savedAt,
    at: g.at,
    status: 'collecting' as const,
    answers: { syllabus: true, units: g.units, edits: {}, styles: [], notes: '', sessions: 0, done: { syllabus: true, units: true }, inferred: {} },
  }));
}

export function saveGuide(courseId: string, draft: GuideDraft) {
  setCourseKai(courseId, (st) => ({ guides: [draft, ...guidesOf(st, courseId).filter((g) => g.id !== draft.id)] }));
}

export function removeGuide(courseId: string, id: string) {
  setCourseKai(courseId, (st) => ({ guides: guidesOf(st, courseId).filter((g) => g.id !== id) }));
}

const KEY = 'vedhra.coursePlanKai.v1';
const EMPTY: CourseKaiState = { plan: null, drafts: [], extraUnits: [] };

function load(): Record<string, CourseKaiState> {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Record<string, CourseKaiState>) : {};
  } catch {
    return {};
  }
}

let states: Record<string, CourseKaiState> = load();
const listeners = new Set<() => void>();

function emit() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(states));
  } catch {
    /* storage unavailable: state still lives in memory */
  }
  listeners.forEach((l) => l());
}

export function getCourseKai(courseId: string): CourseKaiState {
  return states[courseId] ?? EMPTY;
}

export function useCourseKai(courseId: string): CourseKaiState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => getCourseKai(courseId),
  );
}

export function setCourseKai(courseId: string, update: Partial<CourseKaiState> | ((s: CourseKaiState) => Partial<CourseKaiState>)) {
  const current = getCourseKai(courseId);
  const patch = typeof update === 'function' ? update(current) : update;
  states = { ...states, [courseId]: { ...current, ...patch } };
  emit();
}

/** Deep copy so the page can edit freely and compare against the saved version. */
export const clonePlan = (p: PlanDraft): PlanDraft => JSON.parse(JSON.stringify(p)) as PlanDraft;
export const planSnap = (p: PlanDraft | null) => (p ? JSON.stringify({ req: p.req, rows: p.rows, status: p.status, divisions: p.divisions }) : '');

/** One row of “Your unfinished plans” / the Lesson Planning tab's “KAI plans not added to the course yet” banner. */
export type UnfinishedPlan = {
  id: string;
  /** "Unit 3, Unit 4, Unit 5" */
  title: string;
  status: GuideDraft['status'];
  /** "Answers saved, plan not created yet" / "Plan written, not added to the course yet" */
  statusText: string;
  /** "27/11/26, 14:47" */
  savedAt: string;
  /** /courses/:id/plan-course?draft=<id> */
  to: string;
};

export const unfinishedPlanRow = (courseId: string, g: GuideDraft): UnfinishedPlan => ({
  id: g.id,
  title: g.answers.units.join(', ') || 'No units chosen yet',
  status: g.status,
  statusText: g.status === 'ready' ? 'Plan written, not added to the course yet' : 'Answers saved, plan not created yet',
  savedAt: g.savedAt,
  to: `/courses/${courseId}/plan-course?draft=${encodeURIComponent(g.id)}`,
});

/** The course's unfinished Lesson planning with KAI plans, newest first (selector for any screen). */
export function unfinishedPlans(courseId: string): UnfinishedPlan[] {
  return guidesOf(getCourseKai(courseId), courseId)
    .slice()
    .sort((x, y) => y.at - x.at)
    .map((g) => unfinishedPlanRow(courseId, g));
}

/** Same as unfinishedPlans, re-rendering when a plan is saved, continued or added. */
export function useUnfinishedPlans(courseId: string): UnfinishedPlan[] {
  const state = useCourseKai(courseId);
  return guidesOf(state, courseId)
    .slice()
    .sort((x, y) => y.at - x.at)
    .map((g) => unfinishedPlanRow(courseId, g));
}
