import { useSyncExternalStore } from 'react';
import { findCourse } from '@/data/courses.sample';
import { seedH5P, seedResources, seedScorm, type CourseResource, type H5PItem, type ScormItem } from '@/data/courseResources.sample';

/**
 * Resources tab state per course (Course resources, Interactive content, SCORM packages). A small module store
 * mirrored to sessionStorage, so Lesson Planning (material chips) and Resources agree. Showing, hiding and
 * publishing only happen from a faculty click; KAI drafts stay hidden until published.
 */
export type CourseResources = { files: CourseResource[]; h5p: H5PItem[]; scorm: ScormItem[] };

const KEY = 'vedhra.resources.v1';

function load(): Record<string, CourseResources> {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Record<string, CourseResources>) : {};
  } catch {
    return {};
  }
}

let state = load();
const listeners = new Set<() => void>();

function emit() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable: state still lives in memory */
  }
  listeners.forEach((l) => l());
}

function ensure(courseId: string): CourseResources {
  if (!state[courseId]) {
    const c = findCourse(courseId);
    state = { ...state, [courseId]: { files: seedResources(courseId, c?.title ?? courseId, c?.code ?? courseId.toUpperCase()), h5p: seedH5P(courseId), scorm: seedScorm(courseId) } };
  }
  return state[courseId];
}

export function useCourseResources(courseId: string): CourseResources {
  ensure(courseId);
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state[courseId],
  );
}

export function setResources(courseId: string, fn: (r: CourseResources) => Partial<CourseResources>) {
  const cur = ensure(courseId);
  state = { ...state, [courseId]: { ...cur, ...fn(cur) } };
  emit();
}

export function patchFile(courseId: string, id: string, patch: Partial<CourseResource>) {
  setResources(courseId, (r) => ({ files: r.files.map((f) => (f.id === id ? { ...f, ...patch } : f)) }));
}

/** Materials for one session (material chips on Lesson Planning and the session view). */
export function sessionMaterials(r: CourseResources, n: number) {
  return r.files.filter((f) => f.session === n);
}

/** Count shown on the Resources tab. */
export const resourceCount = (r: CourseResources) => r.files.length + r.h5p.length + r.scorm.length;

/** “Don’t record this session”, per course → session number (kept until a full reload). */
export const noRecordSessions: Record<string, Record<number, boolean>> = {};
