import { useSyncExternalStore } from 'react';
import { SAMPLE_STUDY_DRAFTS } from '@/data/student/studyGuide.sample';
import { emptyAnswers, type Answers, type DraftTask } from './studyGuide';

/**
 * Study planning with KAI: plans started but not added to My Study Plan yet (“Your unfinished plans”).
 * Kept in this browser only (try/catch around storage; works without it).
 */
export type StudyDraft = { id: string; savedAt: string; at: number; answers: Answers; status: 'collecting' | 'ready'; tasks?: DraftTask[] | null; notes?: string[] };

const KEY = 'vedhra.student.studyGuides.v1';
const seed = (): StudyDraft[] =>
  SAMPLE_STUDY_DRAFTS.map((d) => ({
    id: d.id,
    savedAt: d.savedAt,
    at: d.at,
    status: 'collecting',
    answers: { ...emptyAnswers(), goal: d.goal, courses: d.courses, done: { goal: true, courses: true } },
  }));

function load(): StudyDraft[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as StudyDraft[];
  } catch {
    /* storage unavailable */
  }
  return seed();
}
let drafts: StudyDraft[] = load();
const subs = new Set<() => void>();
function set(next: StudyDraft[]) {
  drafts = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(drafts));
  } catch {
    /* storage unavailable */
  }
  subs.forEach((f) => f());
}

export const useStudyDrafts = () =>
  useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => drafts,
  );
export const studyDrafts = () => drafts;
export const saveStudyDraft = (d: StudyDraft) => set([d, ...drafts.filter((x) => x.id !== d.id)]);
export const removeStudyDraft = (id: string) => set(drafts.filter((x) => x.id !== id));

export const stamp = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)}, ${p(d.getHours())}:${p(d.getMinutes())}`;
};
