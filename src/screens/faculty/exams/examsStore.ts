import { useSyncExternalStore } from 'react';
import {
  QUESTIONS,
  sampleBundles,
  sampleInvigilation,
  sampleQuestionPapers,
  sampleSubmittedFiles,
  type Booklet,
  type Bundle,
  type PaperStatus,
  type QuestionId,
  type Scores,
} from '@/data/exams.sample';

/**
 * Local, in-memory state shared by the Exams screens (F06 to F06.6), so a decision made on one
 * screen shows on the others. Nothing leaves the browser: this mirrors the prototype's
 * "local" notices. Resets on reload.
 */
export type Decision = 'pending' | 'accepted' | 'declined';
export type PaperState = { status: PaperStatus; submittedOn: string | null; files: { name: string; size: string }[] };
export type BookletState = { scores: Scores; evaluated: boolean };

/* ── KAI checking (F06.5b, F06.6b) ── */
export type KaiOptions = { score: boolean; similarity: boolean; internet: boolean; excludeNotes: boolean };
export type KaiFileSlot = 'paper' | 'model';
/** `reading` = KAI is reading a file the faculty just picked (simulated). */
export type KaiFile = { name: string; meta: string; status: 'reading' | 'ready'; origin: 'record' | 'papers' | 'upload' };
export type KaiRunStatus = 'idle' | 'running' | 'done';
export type KaiRun = {
  status: KaiRunStatus;
  /** Index into `kaiSteps(options)` while running */
  step: number;
  options: KaiOptions;
  /** Options the finished run used (results depend on them) */
  ranWith: KaiOptions | null;
  files: Record<KaiFileSlot, KaiFile | null>;
  finishedAt: string | null;
};
/** Faculty decision on one KAI-scored answer. A flagged answer is reviewed once it is approved, edited or referred. */
export type ReviewEntry = { status?: 'approved' | 'edited'; value?: number; referred?: boolean };
export type BookletReview = Partial<Record<QuestionId, ReviewEntry>>;

type State = {
  invigilation: Record<string, { decision: Decision; note: string }>;
  papers: Record<string, PaperState>;
  booklets: Record<string, BookletState>;
  submittedBundles: Record<string, boolean>;
  kai: Record<string, KaiRun>;
  review: Record<string, BookletReview>;
};

export const DEFAULT_KAI_OPTIONS: KaiOptions = { score: true, similarity: true, internet: false, excludeNotes: true };

function initialKai(b: Bundle): KaiRun {
  let files: KaiRun['files'] = { paper: null, model: null };
  if (b.kai.files) {
    files = {
      paper: { ...b.kai.files.paper, status: 'ready', origin: 'record' },
      model: { ...b.kai.files.model, status: 'ready', origin: 'record' },
    };
  } else if (b.kai.paperId) {
    const [paper, model] = sampleSubmittedFiles[b.kai.paperId] ?? [];
    const meta = (size: string) => `${size} · from Question papers`;
    files = {
      paper: paper ? { name: paper.name, meta: meta(paper.size), status: 'ready', origin: 'papers' } : null,
      model: model ? { name: model.name, meta: meta(model.size), status: 'ready', origin: 'papers' } : null,
    };
  }
  return { status: 'idle', step: 0, options: { ...DEFAULT_KAI_OPTIONS }, ranWith: null, files, finishedAt: null };
}

let state: State = {
  invigilation: Object.fromEntries(sampleInvigilation.map((r) => [r.id, { decision: 'pending' as Decision, note: '' }])),
  papers: Object.fromEntries(sampleQuestionPapers.map((p) => [p.id, { status: p.status, submittedOn: p.submittedOn, files: [] }])),
  booklets: Object.fromEntries(sampleBundles.flatMap((b) => b.booklets.map((k) => [k.id, { scores: {}, evaluated: false }]))),
  submittedBundles: {},
  kai: Object.fromEntries(sampleBundles.map((b) => [b.id, initialKai(b)])),
  review: {},
};

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useExamsStore() {
  return useSyncExternalStore(subscribe, () => state);
}

export function setInvigilation(id: string, patch: Partial<State['invigilation'][string]>) {
  state = { ...state, invigilation: { ...state.invigilation, [id]: { ...state.invigilation[id], ...patch } } };
  emit();
}

export function setPaper(id: string, patch: Partial<PaperState>) {
  state = { ...state, papers: { ...state.papers, [id]: { ...state.papers[id], ...patch } } };
  emit();
}

export function setBooklets(patch: Record<string, BookletState>) {
  state = { ...state, booklets: { ...state.booklets, ...patch } };
  emit();
}

export function setBundleSubmitted(id: string, submitted: boolean) {
  state = { ...state, submittedBundles: { ...state.submittedBundles, [id]: submitted } };
  emit();
}

export function setKai(bundleId: string, patch: Partial<KaiRun> | ((k: KaiRun) => Partial<KaiRun>)) {
  const cur = state.kai[bundleId];
  const p = typeof patch === 'function' ? patch(cur) : patch;
  state = { ...state, kai: { ...state.kai, [bundleId]: { ...cur, ...p } } };
  emit();
}

export function setKaiFile(bundleId: string, slot: KaiFileSlot, file: KaiFile | null) {
  setKai(bundleId, (k) => ({ files: { ...k.files, [slot]: file } }));
}

/** Steps shown while KAI checks, filtered by the options that are on. */
export function kaiSteps(o: KaiOptions, booklets: number) {
  return [
    'Reading the question paper and model answer',
    `Reading ${booklets} scanned booklets`,
    o.score && 'Scoring each answer against the model answer',
    o.similarity && 'Checking answers for similarity between booklets',
    o.internet && 'Matching with internet and past papers',
    'Preparing scores for your review',
  ].filter(Boolean) as string[];
}

const hhmm = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/** Simulated KAI run. The timer lives here so it keeps going when the faculty leaves the page. */
const timers: Record<string, ReturnType<typeof setInterval>> = {};
export function startKai(bundleId: string, stepMs = 900) {
  const bundle = sampleBundles.find((b) => b.id === bundleId);
  if (!bundle || state.kai[bundleId].status === 'running') return;
  const options = state.kai[bundleId].options;
  const total = kaiSteps(options, bundle.booklets.length).length;
  clearInterval(timers[bundleId]);
  setKai(bundleId, { status: 'running', step: 0, ranWith: { ...options }, finishedAt: null });
  // A fresh run replaces earlier, unsaved review decisions for this bundle.
  state = { ...state, review: { ...state.review, ...Object.fromEntries(bundle.booklets.map((b) => [b.id, {}])) } };
  timers[bundleId] = setInterval(() => {
    const step = state.kai[bundleId].step + 1;
    if (step >= total) {
      clearInterval(timers[bundleId]);
      setKai(bundleId, { status: 'done', step, finishedAt: hhmm() });
    } else setKai(bundleId, { step });
  }, stepMs);
}

export function setReview(patch: Record<string, BookletReview>) {
  state = { ...state, review: { ...state.review, ...patch } };
  emit();
}

/* ── Scoring rules (F06.6) ── */
const val = (s: Scores, q: QuestionId) => s[q] ?? 0;
/** Blank cells count as 0. Section B: best 2 of 3 answers count. */
export function sections(s: Scores) {
  const a = val(s, 'q1') + val(s, 'q2') + val(s, 'q3');
  const bVals = (['q4', 'q5', 'q6'] as const).map((q) => val(s, q));
  const sorted = [...bVals].sort((x, y) => y - x);
  const b = sorted[0] + sorted[1];
  const c = val(s, 'q7') + val(s, 'q8');
  return { a, b, c, total: a + b + c };
}

/** The Section B answer that does not count, once all three are entered. */
export function droppedB(s: Scores): QuestionId | null {
  const qs = ['q4', 'q5', 'q6'] as const;
  if (qs.some((q) => s[q] === undefined)) return null;
  return [...qs].sort((x, y) => val(s, x) - val(s, y))[0];
}

export const hasAnyScore = (s: Scores) => QUESTIONS.some((q) => s[q.id] !== undefined);

export function findBooklet(id: string): { bundle: Bundle; booklet: Booklet; index: number } | null {
  for (const bundle of sampleBundles) {
    const index = bundle.booklets.findIndex((b) => b.id === id);
    if (index >= 0) return { bundle, booklet: bundle.booklets[index], index };
  }
  return null;
}

/** Format a mark: 7.5 stays 7.5, 7 stays 7. */
export const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
