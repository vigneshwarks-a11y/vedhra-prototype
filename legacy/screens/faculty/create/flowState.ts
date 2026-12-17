import { useSyncExternalStore } from 'react';
import {
  sampleDraftTypes,
  sampleDrafts,
  sampleExisting,
  sampleModules,
  sampleUploads,
  type CourseModule,
  type Draft,
  type DraftType,
  type ExistingFile,
  type UploadFile,
} from '@/data/createFlow.sample';

/**
 * Shared state for the 4-step create flow (16.1 Upload → 16.2 KAI reads → 16.3 Review → 16.4 Publish).
 * A tiny module-level store so the steps stay consistent while you move between routes:
 * the drafts approved in 16.3 are exactly the items listed in 16.4.
 * Nothing in here publishes on its own; `publish()` only runs from the faculty's button press.
 */
export type Audience = 'section-a' | 'all';
export type Timing = 'before' | 'now';

export type FlowState = {
  uploads: UploadFile[];
  existing: ExistingFile[];
  draftTypes: DraftType[];
  /** 0–100, reading progress in 16.2 */
  readProgress: number;
  readDone: boolean;
  modules: CourseModule[];
  /** 'open' = KAI flagged it, 'skipped' = faculty chose to draft from the syllabus only */
  gapDecision: 'open' | 'skipped';
  drafts: Draft[];
  /** Draft open in the 16.3 preview */
  selectedDraftId: string;
  audience: Audience;
  timing: Timing;
  notify: boolean;
  weeklyEmail: boolean;
  /** Approved drafts the faculty unticked in 16.4 */
  excluded: string[];
  published: null | { at: string; itemIds: string[]; audience: Audience; timing: Timing; notify: boolean };
};

const initial = (): FlowState => ({
  uploads: sampleUploads.map((f) => ({ ...f })),
  existing: sampleExisting.map((f) => ({ ...f })),
  draftTypes: [...sampleDraftTypes],
  readProgress: 0,
  readDone: false,
  modules: sampleModules.map((m) => ({ ...m, topics: m.topics.map((t) => ({ ...t })) })),
  gapDecision: 'open',
  drafts: sampleDrafts.map((d) => ({ ...d, preview: d.preview.map((p) => ({ ...p })) })),
  selectedDraftId: 'd-l13',
  audience: 'section-a',
  timing: 'before',
  notify: true,
  weeklyEmail: false,
  excluded: [],
  published: null,
});

let state: FlowState = initial();
const listeners = new Set<() => void>();

export function getFlow() {
  return state;
}

export function setFlow(update: Partial<FlowState> | ((s: FlowState) => Partial<FlowState>)) {
  const patch = typeof update === 'function' ? update(state) : update;
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function resetFlow() {
  state = initial();
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useFlow(): FlowState {
  return useSyncExternalStore(subscribe, getFlow, getFlow);
}

/* ── Derived values shared by several steps ── */

export const uploadedFiles = (s: FlowState) => s.uploads.filter((f) => f.status === 'uploaded');
export const includedExisting = (s: FlowState) => s.existing.filter((f) => f.included);
/** Files KAI reads: new uploads plus the included course files */
export const sourceCount = (s: FlowState) => uploadedFiles(s).length + includedExisting(s).length;

export const isReviewed = (d: Draft) => d.status === 'approved' || d.status === 'setAside';
export const approvedDrafts = (s: FlowState) => s.drafts.filter((d) => d.status === 'approved');
/** Approved drafts students can receive (lesson plans stay private) */
export const publishable = (s: FlowState) => approvedDrafts(s).filter((d) => !d.privateOnly);
export const selectedForPublish = (s: FlowState) => publishable(s).filter((d) => !s.excluded.includes(d.id));

export function updateDraft(id: string, patch: Partial<Draft>) {
  setFlow((s) => ({ drafts: s.drafts.map((d) => (d.id === id ? { ...d, ...patch } : d)) }));
}

export const formatSize = (bytes: number) => {
  const mb = bytes / (1024 * 1024);
  return mb >= 1 ? `${mb.toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`;
};

export const STEPS = ['Upload files', 'KAI reads them', 'Review drafts', 'Publish'] as const;

/** Sub-labels for the flow stepper, derived from the live state */
export function stepMeta(s: FlowState, current: number): string[] {
  const reviewed = s.drafts.filter(isReviewed).length;
  const files = sourceCount(s);
  const modules = s.modules.length;
  const topics = s.modules.reduce((n, m) => n + m.topics.length, 0);
  return [
    current === 0 ? `${s.uploads.length} files added` : `${files} files`,
    current < 1
      ? 'about 1 minute'
      : current === 1 && !s.readDone
        ? `Reading · ${Math.round(s.readProgress)}%`
        : `${modules} modules · ${topics} topics`,
    current < 2 ? 'you check each one' : `${reviewed} of ${s.drafts.length} reviewed`,
    current < 3 ? 'to students' : s.published ? 'Published' : `${selectedForPublish(s).length} items ready`,
  ];
}
