import { useSyncExternalStore } from 'react';
import {
  interviewApplicants,
  interviewCriteria,
  RECOMMENDATION_POINTS,
  type Applicant,
  type CriterionId,
  type InterviewStatus,
  type Recommendation,
  type TranscriptSource,
} from '@/data/interview.sample';

/**
 * Small module-level store for the Interview screens, mirrored to sessionStorage so a submitted
 * scoresheet shows as completed on /interview (local only, nothing is sent anywhere).
 */

export type Sheet = {
  /** Raw input strings so half-typed values survive */
  scores: Partial<Record<CriterionId, string>>;
  recommendation: Recommendation | null;
  notes: string;
  /** Criteria the panelist has approved or edited on the transcript view (F08.1b) */
  approved?: Partial<Record<CriterionId, boolean>>;
  savedAt?: string;
  submittedAt?: string;
};

type State = {
  status: Record<string, InterviewStatus>;
  /** Where an applicant returns to on "Undo absent" */
  beforeAbsent: Record<string, InterviewStatus>;
  sheets: Record<string, Sheet>;
  /** Applicants KAI has drafted scores for (suggestions only, never applied) */
  drafted: string[];
  /** Dismissed KAI insights */
  dismissed: string[];
  /** Transcripts available per applicant (meeting app, or produced on F08.1c) */
  transcripts: Record<string, TranscriptInfo>;
};

export type TranscriptInfo = { source: TranscriptSource; fileName?: string };

const KEY = 'vedhra.interview.v1';

function initial(): State {
  const status: State['status'] = {};
  const beforeAbsent: State['beforeAbsent'] = {};
  const sheets: State['sheets'] = {};
  const transcripts: State['transcripts'] = {};
  for (const a of interviewApplicants) {
    if (a.meeting && a.transcriptSample) transcripts[a.id] = { source: a.meeting };
    status[a.id] = a.status;
    if (a.statusBeforeAbsent) beforeAbsent[a.id] = a.statusBeforeAbsent;
    sheets[a.id] = a.submitted
      ? {
          scores: Object.fromEntries(Object.entries(a.submitted.scores).map(([k, v]) => [k, String(v)])),
          recommendation: a.submitted.recommendation,
          notes: a.notes ?? '',
          submittedAt: a.date,
        }
      : { scores: {}, recommendation: null, notes: a.notes ?? '' };
  }
  return { status, beforeAbsent, sheets, drafted: [], dismissed: [], transcripts };
}

function load(): State {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (raw) return { ...initial(), ...(JSON.parse(raw) as State) };
  } catch {
    /* storage unavailable: fall back to sample state */
  }
  return initial();
}

let state: State = load();
const listeners = new Set<() => void>();

function set(next: State) {
  state = next;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useInterviewStore() {
  return useSyncExternalStore(subscribe, () => state);
}

export const interviewActions = {
  markAbsent(id: string) {
    const from = state.status[id];
    if (from === 'absent') return;
    set({ ...state, status: { ...state.status, [id]: 'absent' }, beforeAbsent: { ...state.beforeAbsent, [id]: from } });
  },
  undoAbsent(id: string) {
    const back = state.beforeAbsent[id] ?? 'pending';
    set({ ...state, status: { ...state.status, [id]: back } });
  },
  setStatus(id: string, status: InterviewStatus) {
    set({ ...state, status: { ...state.status, [id]: status } });
  },
  saveSheet(id: string, sheet: Sheet) {
    set({ ...state, sheets: { ...state.sheets, [id]: sheet } });
  },
  submitSheet(id: string, sheet: Sheet) {
    set({
      ...state,
      sheets: { ...state.sheets, [id]: { ...sheet, submittedAt: new Date().toISOString() } },
      status: { ...state.status, [id]: 'completed' },
    });
  },
  reopenSheet(id: string) {
    const sheet = state.sheets[id];
    set({ ...state, sheets: { ...state.sheets, [id]: { ...sheet, submittedAt: undefined } }, status: { ...state.status, [id]: 'pending' } });
  },
  markDrafted(ids: string[]) {
    set({ ...state, drafted: [...new Set([...state.drafted, ...ids])] });
  },
  addTranscript(id: string, info: TranscriptInfo) {
    set({ ...state, transcripts: { ...state.transcripts, [id]: info } });
  },
  dismiss(key: string) {
    set({ ...state, dismissed: [...state.dismissed, key] });
  },
  restore(key: string) {
    set({ ...state, dismissed: state.dismissed.filter((k) => k !== key) });
  },
};

/* ── Helpers ── */

export function applicantById(id: string | undefined): Applicant | undefined {
  return interviewApplicants.find((a) => a.id === id);
}

const WEEKDAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "Tue, 24 Nov" (format used on the Figma frames / HTML prototype) */
export function formatDate(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return `${WEEKDAY[dt.getUTCDay()]}, ${d} ${MONTH[m - 1]}`;
}

/** Parse a score string. Returns null when empty or out of range. */
export function parseScore(raw: string | undefined, max: number): number | null {
  if (raw === undefined || raw.trim() === '') return null;
  const n = Number(raw);
  if (!Number.isFinite(n) || n < 0 || n > max || !Number.isInteger(n)) return null;
  return n;
}

export function sheetTotals(sheet: Sheet) {
  let total = 0;
  let done = 0;
  for (const c of interviewCriteria) {
    const v = parseScore(sheet.scores[c.id], c.max);
    if (v !== null) {
      total += v;
      done += 1;
    }
  }
  if (sheet.recommendation) {
    done += 1;
    if (sheet.recommendation === 'yes') total += RECOMMENDATION_POINTS;
  }
  return { total, done, steps: interviewCriteria.length + 1 };
}
