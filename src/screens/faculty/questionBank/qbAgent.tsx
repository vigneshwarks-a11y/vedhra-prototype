import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AgentThread, KaiMsg, KaiThinking, MeMsg, useKaiPace, type AgentRailData } from '@/components/kai/AgentWorkspace';
import { COURSE, OUTCOMES, type BankQuestion, type CO } from '@/data/questionBank.sample';

/**
 * One-question-at-a-time interview used by the Question bank KAI flows (Generate, Import, Variants, Weak items).
 * The log holds KAI questions (by id), the person’s answers and KAI notes. Only the open question shows its chips.
 */
export type QTurn = { k: 'q'; id: string } | { k: 'me'; text: string; id?: string } | { k: 'kai'; text: ReactNode };

export function useInterview() {
  const pace = useKaiPace(650);
  const [log, setLog] = useState<QTurn[]>([]);
  const last = log[log.length - 1];
  const open = last?.k === 'q' ? last.id : null;

  /** KAI asks `id` now (call it from a `reply` callback, which already paused to “think”). */
  const ask = useCallback((id: string) => setLog((l) => [...l, { k: 'q', id }]), []);
  /** First question: KAI “thinks” for a moment, then asks. */
  const start = (id: string, delay = 700) => pace.say(() => setLog([{ k: 'q', id }]), delay);
  /** The person answers the open question; then `next` runs after KAI “thinks”. */
  const reply = (text: string, next: () => void) => {
    setLog((l) => [...l, { k: 'me', text, id: open ?? undefined }]);
    pace.say(next);
  };
  /** Free text KAI couldn’t match: say so, then ask the same question again. */
  const notUnderstood = (text: string, kai: ReactNode) => {
    const id = open;
    setLog((l) => [...l, { k: 'me', text }]);
    pace.say(() => setLog((l) => [...l, { k: 'kai', text: kai }, ...(id ? [{ k: 'q' as const, id }] : [])]));
  };
  /** Change an earlier answer: drop it and everything after; its question is open again. */
  const rewind = (i: number) => {
    pace.cancel();
    setLog((l) => l.slice(0, i));
  };
  const reset = () => {
    pace.cancel();
    setLog([]);
  };
  return { log, open, ask, start, reply, notUnderstood, rewind, reset, thinking: pace.thinking, say: pace.say };
}

/** Renders an interview log: `intro` first, then each turn. `render(id, live)` draws a question (chips when live). */
export function InterviewThread({
  intro,
  iv,
  render,
  canChange,
  onRewind,
  tail,
}: {
  intro?: ReactNode;
  iv: ReturnType<typeof useInterview>;
  render: (id: string, live: boolean) => ReactNode;
  canChange: boolean;
  onRewind?: () => void;
  tail?: ReactNode;
}) {
  return (
    <AgentThread>
      {intro}
      {iv.log.map((t, i) => (
        <Fragment key={i}>
          {t.k === 'q' ? (
            <KaiMsg>{render(t.id, i === iv.log.length - 1 && !iv.thinking && canChange)}</KaiMsg>
          ) : t.k === 'me' ? (
            <MeMsg
              onChange={t.id && canChange && !iv.thinking ? () => (iv.rewind(i), onRewind?.()) : undefined}
              changeLabel="Change this answer"
            >
              {t.text}
            </MeMsg>
          ) : (
            <KaiMsg tone="quiet">{t.text}</KaiMsg>
          )}
        </Fragment>
      ))}
      {tail}
      {iv.thinking && <KaiThinking />}
    </AgentThread>
  );
}

/** CO coverage against the Internal 2 targets (same numbers as the Question bank coverage card). */
export function coverageOf(bank: BankQuestion[]) {
  const rows = OUTCOMES.map((o) => ({ ...o, count: bank.filter((q) => q.co === o.id).length, approved: bank.filter((q) => q.co === o.id && q.status === 'Approved').length }));
  const onTarget = rows.filter((r) => r.count >= r.target).length;
  const weakest = [...rows].sort((a, b) => a.count / a.target - b.count / b.target)[0];
  return { rows, onTarget, weakest, of: (co: CO) => rows.find((r) => r.id === co)! };
}

/** Shared rail base: bank tiles + the rules every Question bank flow follows. */
export function bankRail(bank: BankQuestion[], { co, tiles = [], ...rest }: AgentRailData & { co?: CO }): AgentRailData {
  const cov = coverageOf(bank);
  const drafts = bank.filter((q) => q.status !== 'Approved').length;
  return {
    source: `${COURSE.code} question bank, course outcomes and Internal 2 targets · updated just now`,
    ...rest,
    tiles: [
      { value: bank.length, label: 'questions in the bank' },
      { value: `${cov.onTarget} of ${cov.rows.length}`, label: 'COs on target' },
      co ? { value: `${cov.of(co).count} / ${cov.of(co).target}`, label: `${co} questions` } : { value: drafts, label: 'drafts to review' },
      ...tiles,
    ],
  };
}

/** Put at the top of a review view: brings it into view from the top when it replaces the conversation. */
export function TopAnchor() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: 'start' });
  }, []);
  return <span ref={ref} aria-hidden="true" />;
}
