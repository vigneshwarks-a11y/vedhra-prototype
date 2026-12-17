import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import { Dialog, KaiWorking } from '@/components/controls';
import { setKaiStatus, useKaiStatus } from '@/layout/askKai/kaiStatus';
import type { BankQuestion, Difficulty, QStatus } from '@/data/questionBank.sample';
import s from './QuestionBank.module.css';

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

export const STATUS_TONE: Record<QStatus, BadgeTone> = {
  Approved: 'success',
  'Awaiting approval': 'warning',
  'Draft · verified': 'ai',
  'Draft · check answer': 'warning',
};
export const DIFF_TONE: Record<Difficulty, BadgeTone> = { Easy: 'success', Medium: 'warning', Hard: 'danger' };
export const LETTERS = ['A', 'B', 'C', 'D', 'E'];

const prefersReduced = () => typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Walks KAI's visible steps, then calls onDone. Faster when the person prefers reduced motion. */
export function useKaiSteps(steps: string[], running: boolean, onDone: () => void) {
  const [i, setI] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!running) {
      setI(0);
      return;
    }
    const ms = prefersReduced() ? 250 : 650;
    if (i >= steps.length) {
      const t = setTimeout(() => done.current(), 200);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setI((x) => x + 1), ms);
    return () => clearTimeout(t);
  }, [running, i, steps.length]);
  return i;
}

export function KaiLoader({ title, steps, current, source }: { title: string; steps: string[]; current: number; source: string }) {
  return (
    <div className={s.loader}>
      <KaiWorking title={title} steps={steps} current={current} source={source} />
    </div>
  );
}

/** Tags on a question: CO · Bloom · Difficulty · Type and marks */
export function Tags({ q }: { q: Pick<BankQuestion, 'co' | 'bloom' | 'difficulty' | 'type' | 'marks'> }) {
  return (
    <span className={s.tags}>
      <Badge tone="info">{q.co}</Badge>
      <Badge>{q.bloom}</Badge>
      <Badge tone={DIFF_TONE[q.difficulty]}>{q.difficulty}</Badge>
      <Badge>
        {q.type} · {q.marks} {q.marks === 1 ? 'mark' : 'marks'}
      </Badge>
    </span>
  );
}

/** Answer options with the correct one marked by word and icon (not colour alone). */
export function Options({ options, answer }: { options: string[]; answer: number | string }) {
  return (
    <ol className={s.options}>
      {options.map((o, i) => {
        const right = i === answer;
        return (
          <li key={i} className={cx(s.option, right && s.optionRight)}>
            <span className="label-sm text-tertiary">{LETTERS[i]}</span>
            <span className="body-sm">{o}</span>
            {right && (
              <span className={cx('label-sm', s.rightMark)}>
                <Icon name="check" size={14} /> Answer
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/** The success state every KAI flow here ends on. */
export function SuccessState({ title, body, children }: { title: string; body: ReactNode; children?: ReactNode }) {
  return (
    <div className={s.success} role="status">
      <span className={s.successIcon} aria-hidden="true">
        <Icon name="check" size={20} />
      </span>
      <p className="heading-md text-primary">{title}</p>
      <p className="body-sm text-secondary">{body}</p>
      {children}
    </div>
  );
}

/**
 * "Using AI as faculty": shown before the first KAI request when the institution asks for it
 * (AI settings → Usage & policy → Ask users to accept the AI policy first).
 */
export function useConsent() {
  const st = useKaiStatus();
  const [pending, setPending] = useState<(() => void) | null>(null);
  const need = st.policy.acceptFirst && !st.consent;
  const run = (go: () => void) => (need ? setPending(() => go) : go());
  const dialog = (
    <Dialog
      open={!!pending}
      onClose={() => setPending(null)}
      title="Using AI as faculty"
      description="Before your first KAI request, here is how it works in Vedhra."
      width={520}
      footer={
        <>
          <Button onClick={() => setPending(null)}>Not now</Button>
          <Button
            variant="primary"
            onClick={() => {
              const go = pending;
              setKaiStatus({ consent: true });
              setPending(null);
              go?.();
            }}
          >
            I understand, continue
          </Button>
        </>
      }
    >
      <ul className={s.consentList}>
        <li className="body-sm text-primary">Everything KAI drafts is a draft. You review and approve it before students see it.</li>
        <li className="body-sm text-primary">Generated questions carry a KAI tag until you edit and approve them.</li>
        <li className="body-sm text-primary">Course content goes only to the AI services your administrator enabled, and is never used to train models.</li>
        <li className="body-sm text-primary">Vedhra records who used KAI, where and what kind of request. Not your prompts or the responses.</li>
      </ul>
    </Dialog>
  );
  return { run, dialog };
}
