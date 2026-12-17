import { useSyncExternalStore } from 'react';
import { reviews } from '@/data/thesis.sample';

/**
 * Review state shared by F09 Thesis (/thesis) and F09.1 Chapter pre-read (/thesis/:scholarId/pre-read),
 * so drafted comments and sent feedback survive moving between the two routes. Sample, in memory only.
 */
export type CommentStatus = 'suggested' | 'approved' | 'edited' | 'discarded';
export type CommentState = { status: CommentStatus; text: string; anchor: string; tone?: 'warning' | 'neutral'; added?: boolean };
export type CommentMap = Record<string, Record<string, CommentState>>;

type ThesisState = { sent: Set<string>; comments: CommentMap };

const initialComments = (): CommentMap =>
  Object.fromEntries(
    reviews.map((r) => [
      r.id,
      Object.fromEntries(r.comments.map((c) => [c.id, { status: 'suggested' as CommentStatus, text: c.text, anchor: c.anchor, tone: c.tone }])),
    ]),
  );

let state: ThesisState = { sent: new Set(), comments: initialComments() };
const listeners = new Set<() => void>();

function emit(next: ThesisState) {
  state = next;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};

export function useThesisState() {
  return useSyncExternalStore(subscribe, () => state);
}

export function setSent(reviewId: string, isSent: boolean) {
  const sent = new Set(state.sent);
  if (isSent) sent.add(reviewId);
  else sent.delete(reviewId);
  emit({ ...state, sent });
}

export function updateComments(reviewId: string, fn: (c: Record<string, CommentState>) => Record<string, CommentState>) {
  emit({ ...state, comments: { ...state.comments, [reviewId]: fn(state.comments[reviewId]) } });
}
