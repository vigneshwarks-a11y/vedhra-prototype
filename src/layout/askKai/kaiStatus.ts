import { useSyncExternalStore } from 'react';

/**
 * KAI status store (SAMPLE, this browser only). One small shared store read by the Ask KAI panel, the KAI
 * Launcher, the app-wide banner, AI settings (both portals) and the Question bank.
 *
 * - `unavailable`: simulated outage. Vedhra keeps working; every KAI action is paused.
 * - `examPreview`: student exam-day mode. Ask KAI is paused while an exam is today.
 * - `features`: "Where AI appears" switches, per course and per feature (faculty).
 * - `log`: KAI activity log. Every confirmed KAI action with its source and who confirmed it. Prompts are never stored.
 * - `studentUse`: the student's own AI use log: type, place and time only. Never the question or the answer.
 */
export type FeatureId =
  | 'planCourse'
  | 'prepareSession'
  | 'createQuiz'
  | 'createAssignment'
  | 'discussion'
  | 'similarity'
  | 'evaluate'
  | 'recording'
  | 'insights'
  | 'askKai';

export const FEATURES: { id: FeatureId; label: string; hint: string }[] = [
  { id: 'planCourse', label: 'Plan course', hint: 'Plan Course with KAI and the teaching plan' },
  { id: 'prepareSession', label: 'Prepare session', hint: 'Notes, slides and checkpoints for a session' },
  { id: 'createQuiz', label: 'Create quiz', hint: 'Create quiz with KAI and the Question bank' },
  { id: 'createAssignment', label: 'Create assignment', hint: 'Briefs and rubrics drafted by KAI' },
  { id: 'discussion', label: 'Discussion & summaries', hint: 'Start discussions and summarise threads' },
  { id: 'similarity', label: 'Similarity', hint: 'Similarity check on submissions' },
  { id: 'evaluate', label: 'Evaluate', hint: 'Suggested scores against your rubric' },
  { id: 'recording', label: 'Session recording', hint: 'Transcripts and summaries of recordings' },
  { id: 'insights', label: 'AI insights', hint: 'Learner groups and course insights' },
  { id: 'askKai', label: 'Ask KAI', hint: 'The Ask KAI chat for this course' },
];

export const FEATURE_COURSES = [
  { id: 'psy-301', code: 'PSY-301', title: 'Cognitive Psychology' },
  { id: 'psy-305l', code: 'PSY-305L', title: 'Environmental Psychology Lab' },
  { id: 'psy-410', code: 'PSY-410', title: 'Psychometrics' },
];

export type LogEntry = { id: string; at: string; what: string; source: string; by: string; where?: string };
export type StudentUse = { id: string; type: string; place: string; at: string };

export type PolicyId = 'acceptFirst' | 'markDrafts' | 'studentLog';

export type KaiStatusState = {
  unavailable: boolean;
  examPreview: boolean;
  /** "Using AI as faculty" first-use notice accepted */
  consent: boolean;
  /** "Using AI as a student" first-use notice accepted (Ask KAI, student portal) */
  studentConsent: boolean;
  features: Record<string, Record<FeatureId, boolean>>;
  policy: Record<PolicyId, boolean>;
  log: LogEntry[];
  studentUse: StudentUse[];
};

export const FACULTY_NAME = 'Dr. Mallika K';
export const STUDENT_NAME = 'Arjun R';
export const EXAM_TODAY = { title: 'Data Structures mid-sem', code: 'CS-601', time: '10:00–11:30', venue: 'Exam Hall A · CS Block' };

const allOn = () => Object.fromEntries(FEATURES.map((f) => [f.id, true])) as Record<FeatureId, boolean>;

const SEED_LOG: LogEntry[] = [
  { id: 'l1', at: 'Thu 26 Nov, 16:40', what: 'Create quiz with KAI · Quiz 1 (Sensory memory and attention) published', source: 'Question bank · 4 approved items', by: FACULTY_NAME, where: 'PSY-301' },
  { id: 'l2', at: 'Wed 25 Nov, 18:05', what: 'Evaluate with KAI · 8 Assignment 1 marks confirmed', source: 'Rubric · 3 criteria', by: FACULTY_NAME, where: 'PSY-301' },
  { id: 'l3', at: 'Wed 25 Nov, 10:12', what: 'Ask KAI · drafted a check-in message to Aarav Mehta (not sent)', source: 'Attendance · AI insights', by: FACULTY_NAME, where: 'PSY-301' },
  { id: 'l4', at: 'Mon 23 Nov, 09:20', what: 'Prepare Session with KAI · Session 15 notes saved as draft', source: 'Session 14 slides · approved syllabus Unit 3', by: FACULTY_NAME, where: 'PSY-301' },
];

const SEED_USE: StudentUse[] = [
  { id: 'u1', type: 'Question about a course', place: 'Computer Networks · Course page', at: 'Today, 08:12' },
  { id: 'u2', type: 'Practice quiz', place: 'Data Structures · Exams', at: 'Yesterday, 21:40' },
  { id: 'u3', type: 'Draft check against rubric', place: 'Operating Systems · Assignment 2', at: 'Tue 24 Nov, 18:05' },
  { id: 'u4', type: 'Study plan', place: 'Exams · Study planner', at: 'Mon 23 Nov, 19:30' },
];

const defaults: KaiStatusState = {
  unavailable: false,
  examPreview: false,
  consent: false,
  studentConsent: false,
  features: Object.fromEntries(FEATURE_COURSES.map((c) => [c.id, allOn()])),
  policy: { acceptFirst: false, markDrafts: true, studentLog: true },
  log: SEED_LOG,
  studentUse: SEED_USE,
};

const KEY = 'vedhra.kaiStatus.v1';

function load(): KaiStatusState {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return defaults;
    const p = JSON.parse(raw) as Partial<KaiStatusState>;
    return {
      ...defaults,
      ...p,
      features: Object.fromEntries(FEATURE_COURSES.map((c) => [c.id, { ...allOn(), ...(p.features?.[c.id] ?? {}) }])),
      // The first-use AI notice was removed (1 Dec 2026): never show it, even if an older save turned it on
      policy: { ...defaults.policy, ...(p.policy ?? {}), acceptFirst: false },
      log: Array.isArray(p.log) ? p.log : defaults.log,
      studentUse: Array.isArray(p.studentUse) ? p.studentUse : defaults.studentUse,
    };
  } catch {
    return defaults;
  }
}

let state: KaiStatusState = load();
const listeners = new Set<() => void>();

function emit() {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable: lasts for this visit only */
  }
  listeners.forEach((l) => l());
}

export function setKaiStatus(patch: Partial<KaiStatusState> | ((s: KaiStatusState) => Partial<KaiStatusState>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  emit();
}

export function getKaiStatus() {
  return state;
}

export function useKaiStatus(): KaiStatusState {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => state,
    () => state,
  );
}

export function setFeature(course: string, id: FeatureId, on: boolean) {
  setKaiStatus((s) => ({ features: { ...s.features, [course]: { ...s.features[course], [id]: on } } }));
}

export function featureOn(s: KaiStatusState, course: string, id: FeatureId) {
  return s.features[course]?.[id] ?? true;
}

export function nowStamp() {
  const d = new Date();
  return `Today, ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

let seq = 0;
/** Add a confirmed KAI action to the activity log. Never pass the prompt or the reply text. */
export function logKaiAction(what: string, source: string, where = 'PSY-301', by = FACULTY_NAME) {
  setKaiStatus((s) => ({ log: [{ id: `l${Date.now()}-${seq++}`, at: nowStamp(), what, source, by, where }, ...s.log].slice(0, 60) }));
}

/** Student AI use: type, place and time only. */
export function logStudentUse(type: string, place: string) {
  setKaiStatus((s) => (s.policy.studentLog ? { studentUse: [{ id: `u${Date.now()}-${seq++}`, type, place, at: nowStamp() }, ...s.studentUse].slice(0, 40) } : {}));
}
