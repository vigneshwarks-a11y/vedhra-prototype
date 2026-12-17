import { useSyncExternalStore } from 'react';
import type { BadgeTone } from '@/components/primitives';
import {
  newAssignmentTemplate,
  newQuizTemplate,
  sampleAssessments,
  sampleSubmissions,
  type Assessment,
  type Assignment,
  type EvalQuestion,
  type Quiz,
  type QuizQuestion,
  type SubmissionSample,
} from '@/data/courseAssessments.sample';

/**
 * Assessments tab state, per course: quizzes and assignments (F02.8 / F02.9) and the submissions being
 * evaluated (F02.10). A small module store mirrored to sessionStorage, so the index, the editors and the
 * evaluation screen agree while moving between routes. Nothing here publishes or releases on its own:
 * every status change comes from a faculty click.
 */

export type SubmissionState = SubmissionSample & {
  /** Criterion scores and comments the faculty changed (removes the ✦ Draft tag on that criterion) */
  edited: boolean[];
  /** Marks are visible to the student */
  released: boolean;
  /** The faculty reviewed the KAI flag */
  flagReviewed: boolean;
  /** Overall feedback note (✦ Draft feedback → Use) */
  overall?: string;
};

/** Evaluate with KAI: the faculty's decision on each suggestion. */
export type ReviewState = 'approved' | 'edited' | 'rejected' | 'manual';
export type IntegrityDecision = 'none' | 'discuss' | 'refer';

export type CourseAssessments = {
  items: Assessment[];
  submissions: Record<string, SubmissionState[]>;
  /** Approved answer keys (Evaluate with KAI step 1), per assessment */
  evalKeys?: Record<string, EvalQuestion[]>;
  /** Paper scripts uploaded and read, per assessment */
  scans?: Record<string, boolean>;
  /** Review decisions and the faculty's marks, per assessment → student */
  reviews?: Record<string, Record<string, { state: ReviewState; marks: number[]; feedback: string }>>;
  /** Similarity / copy check decisions (advisory; never change a grade) */
  integrity?: Record<string, Record<string, IntegrityDecision>>;
  /** Sent to the second evaluator, per assessment */
  secondReview?: Record<string, boolean>;
  /** Quiz Evaluate (question by question): the faculty's marks, per quiz → student → question */
  quizMarks?: Record<string, Record<string, Record<string, number>>>;
};

type State = Record<string, CourseAssessments>;

const KEY = 'vedhra.assessments.v2';

function load(): State {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as State) : {};
  } catch {
    return {};
  }
}

const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function initial(courseId: string): CourseAssessments {
  const subs = sampleSubmissions[courseId] ?? {};
  return {
    items: clone(sampleAssessments[courseId] ?? []),
    submissions: Object.fromEntries(
      Object.entries(subs).map(([id, list]) => [
        id,
        clone(list).map((s) => ({ ...s, edited: s.scores.map(() => false), released: false, flagReviewed: false })),
      ]),
    ),
  };
}

let state: State = load();
const listeners = new Set<() => void>();

function emit() {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable: state still lives in memory */
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

function ensure(courseId: string): CourseAssessments {
  if (!state[courseId]) state = { ...state, [courseId]: initial(courseId) };
  return state[courseId];
}

function setCourse(courseId: string, fn: (c: CourseAssessments) => CourseAssessments) {
  state = { ...state, [courseId]: fn(ensure(courseId)) };
  emit();
}

export function useCourseAssessments(courseId: string): CourseAssessments {
  ensure(courseId);
  return useSyncExternalStore(subscribe, () => state[courseId], () => state[courseId]);
}

export function useAssessment<K extends Assessment['kind']>(courseId: string, id: string | undefined, kind: K) {
  const c = useCourseAssessments(courseId);
  const a = c.items.find((i) => i.id === id && i.kind === kind);
  return a as Extract<Assessment, { kind: K }> | undefined;
}

export function updateAssessment<T extends Assessment>(courseId: string, id: string, patch: Partial<T> | ((a: T) => Partial<T>)) {
  setCourse(courseId, (c) => ({
    ...c,
    items: c.items.map((i) => (i.id === id ? ({ ...i, ...(typeof patch === 'function' ? patch(i as T) : patch) } as Assessment) : i)),
  }));
}

export function updateQuestion(courseId: string, quizId: string, questionId: string, patch: Partial<QuizQuestion>) {
  updateAssessment<Quiz>(courseId, quizId, (q) => ({
    questions: q.questions.map((x) => (x.id === questionId ? { ...x, ...patch } : x)),
  }));
}

export function setQuestions(courseId: string, quizId: string, fn: (qs: QuizQuestion[]) => QuizQuestion[]) {
  updateAssessment<Quiz>(courseId, quizId, (q) => ({ questions: fn(q.questions) }));
}

function nextNumber(items: Assessment[], kind: Assessment['kind']) {
  const nums = items
    .filter((i) => i.kind === kind)
    .map((i) => Number(i.label.match(/(\d+)$/)?.[1] ?? 0));
  return Math.max(0, ...nums) + 1;
}

function nextId(items: Assessment[], prefix: 'q' | 'a') {
  let n = items.length + 1;
  while (items.some((i) => i.id === `${prefix}${n}`)) n += 1;
  return `${prefix}${n}`;
}

/** "Create quiz with KAI": adds a draft that KAI is still writing; the editor shows the drafting steps. */
export function createQuiz(courseId: string, courseTitle: string, guided = false): string {
  const c = ensure(courseId);
  const id = nextId(c.items, 'q');
  const base = newQuizTemplate(id, nextNumber(c.items, 'quiz'), courseTitle);
  // Guided (from Ask KAI): start empty; the KAI builder asks its questions and adds the draft
  const quiz = guided ? { ...base, drafting: false, questions: [] } : base;
  setCourse(courseId, (cur) => ({ ...cur, items: [...cur.items, quiz] }));
  return id;
}

export function createAssignment(courseId: string): string {
  const c = ensure(courseId);
  const id = nextId(c.items, 'a');
  const a: Assignment = newAssignmentTemplate(id, nextNumber(c.items, 'assignment'));
  setCourse(courseId, (cur) => ({ ...cur, items: [...cur.items, a] }));
  return id;
}

/** Create quiz with KAI (wizard): saves the reviewed quiz as a draft or scheduled. Returns the new id. */
export function addQuiz(courseId: string, q: Omit<Quiz, 'id' | 'kind' | 'label'>): { id: string; label: string } {
  const c = ensure(courseId);
  const id = nextId(c.items, 'q');
  const label = `Quiz ${nextNumber(c.items, 'quiz')}`;
  setCourse(courseId, (cur) => ({ ...cur, items: [...cur.items, { ...q, id, kind: 'quiz', label }] }));
  return { id, label };
}

/** Create assignment with KAI (wizard): saves the reviewed assignment as a draft or published. */
export function addAssignment(courseId: string, a: Omit<Assignment, 'id' | 'kind' | 'label'>): { id: string; label: string } {
  const c = ensure(courseId);
  const id = nextId(c.items, 'a');
  const label = `Assignment ${nextNumber(c.items, 'assignment')}`;
  setCourse(courseId, (cur) => ({ ...cur, items: [...cur.items, { ...a, id, kind: 'assignment', label }] }));
  return { id, label };
}

export function removeAssessment(courseId: string, id: string) {
  setCourse(courseId, (c) => ({ ...c, items: c.items.filter((i) => i.id !== id) }));
}

export function restoreAssessment(courseId: string, a: Assessment, index: number) {
  setCourse(courseId, (c) => {
    const items = [...c.items];
    items.splice(index, 0, a);
    return { ...c, items };
  });
}

export function updateSubmission(courseId: string, assessmentId: string, studentId: string, patch: Partial<SubmissionState>) {
  setCourse(courseId, (c) => ({
    ...c,
    submissions: {
      ...c.submissions,
      [assessmentId]: (c.submissions[assessmentId] ?? []).map((s) => (s.studentId === studentId ? { ...s, ...patch } : s)),
    },
  }));
}

export function setEvalKey(courseId: string, assessmentId: string, key: EvalQuestion[]) {
  setCourse(courseId, (c) => ({ ...c, evalKeys: { ...c.evalKeys, [assessmentId]: key } }));
}

export function setScansUploaded(courseId: string, assessmentId: string) {
  setCourse(courseId, (c) => ({ ...c, scans: { ...c.scans, [assessmentId]: true } }));
}

export function setReview(courseId: string, assessmentId: string, studentId: string, r: { state: ReviewState; marks: number[]; feedback: string } | null) {
  setCourse(courseId, (c) => {
    const cur = { ...(c.reviews?.[assessmentId] ?? {}) };
    if (r) cur[studentId] = r;
    else delete cur[studentId];
    return { ...c, reviews: { ...c.reviews, [assessmentId]: cur } };
  });
}

export function setIntegrity(courseId: string, key: string, id: string, d: IntegrityDecision) {
  setCourse(courseId, (c) => ({ ...c, integrity: { ...c.integrity, [key]: { ...(c.integrity?.[key] ?? {}), [id]: d } } }));
}

export function setSecondReview(courseId: string, assessmentId: string, on: boolean) {
  setCourse(courseId, (c) => ({ ...c, secondReview: { ...c.secondReview, [assessmentId]: on } }));
}

export function setQuizMarks(courseId: string, quizId: string, marks: Record<string, Record<string, number>>) {
  setCourse(courseId, (c) => {
    const cur = { ...(c.quizMarks?.[quizId] ?? {}) };
    for (const [student, byQ] of Object.entries(marks)) cur[student] = { ...(cur[student] ?? {}), ...byQ };
    return { ...c, quizMarks: { ...c.quizMarks, [quizId]: cur } };
  });
}

export function setSubmissions(courseId: string, assessmentId: string, list: SubmissionState[]) {
  setCourse(courseId, (c) => ({ ...c, submissions: { ...c.submissions, [assessmentId]: list } }));
}

/* ── Routes ── */

export const quizPath = (courseId: string, id: string) => `/courses/${courseId}/assessments/quiz/${id}`;
export const assignmentPath = (courseId: string, id: string) => `/courses/${courseId}/assessments/assignment/${id}`;
export const evaluatePath = (courseId: string, id: string) => `/courses/${courseId}/assessments/${id}/evaluate`;
export const editorPath = (courseId: string, a: Assessment) => (a.kind === 'quiz' ? quizPath(courseId, a.id) : assignmentPath(courseId, a.id));

/* ── Formatting ── */

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "2026-11-30" → "Mon 30 Nov" */
export function formatDay(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return `${DAYS[date.getDay()]} ${d} ${MONTHS[m - 1]}`;
}

/** Prototype "today" (Tue 24 Nov 2026) */
export const TODAY = '2026-11-24';

export const STATUS_BADGE: Record<Assessment['status'], { label: string; tone: BadgeTone }> = {
  draft: { label: 'Draft · created with KAI', tone: 'ai' },
  scheduled: { label: 'Scheduled', tone: 'info' },
  open: { label: 'Open', tone: 'success' },
  closed: { label: 'Closed', tone: 'neutral' },
  evaluating: { label: 'Evaluating', tone: 'warning' },
  released: { label: 'Marks released', tone: 'success' },
};

export function statusBadge(a: Assessment): { label: string; tone: BadgeTone } {
  if (a.status === 'draft' && !a.createdWithKai) return { label: 'Draft', tone: 'neutral' };
  return STATUS_BADGE[a.status];
}

export const assessmentTitle = (a: Assessment) => `${a.label} · ${a.topic}`;

export const rubricTotal = (a: Assignment) => a.rubric.reduce((sum, r) => sum + (Number.isFinite(r.marks) ? r.marks : 0), 0);

export const submissionTotal = (s: SubmissionState) => s.scores.reduce((sum, n) => sum + (Number.isFinite(n) ? n : 0), 0);

/** "Q2, Q4 and Q5" */
export function listWords(items: string[]) {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}
