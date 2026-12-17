import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AgentWorkspace, type AgentRailData } from '@/components/kai/AgentWorkspace';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/controls';
import { Icon } from '@/components/Icon';
import s from './kaiWizard.module.css';

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
export { s as wz };

/** True when the person asked the OS for less motion: KAI traces then finish at once. */
export function prefersReducedMotion() {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/**
 * Step-by-step "what KAI is doing" trace. Starts when `run` becomes true, ticks through `count` steps, then calls
 * `onDone` once. With reduced motion it completes on the next tick.
 */
export function useTrace(count: number, run: boolean, onDone: () => void, ms = 650) {
  const [at, setAt] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (!run) {
      setAt(0);
      return;
    }
    // Reduced motion: no step-by-step animation, the result appears at once
    if (prefersReducedMotion()) {
      setAt(count);
      done.current();
      return;
    }
    if (at >= count) {
      const t = window.setTimeout(() => done.current(), 250);
      return () => window.clearTimeout(t);
    }
    const t = window.setTimeout(() => setAt((x) => x + 1), ms);
    return () => window.clearTimeout(t);
  }, [run, at, count, ms]);
  return at;
}

/**
 * KAI task flow (Create quiz / assignment, Evaluate, Similarity, Copy check, discussion and announcement flows), shown
 * in the full-screen KAI agent workspace so every “… with KAI” flow looks the same: header (Close, KAI mark, title,
 * context, stepper), centre column with the flow, bottom action bar, optional right rail. Esc closes only when it is
 * the top-most modal (a nested Dialog closes first). Nothing here publishes: the caller's footer holds the confirm buttons.
 */
export function KaiWizard({
  open,
  onClose,
  title,
  context,
  icon = 'sparkles',
  badge,
  steps,
  current,
  headerExtra,
  footer,
  width = 1040,
  children,
  label,
  rail,
  exitLabel = 'Close',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  context?: ReactNode;
  icon?: 'sparkles' | 'filter' | 'copy' | 'message';
  badge?: ReactNode;
  steps?: string[];
  /** Index of the current step; steps before it show a tick. `steps.length` = all done. */
  current?: number;
  headerExtra?: ReactNode;
  footer?: ReactNode;
  /** Max width of the centre column */
  width?: number;
  children: ReactNode;
  label?: string;
  /** Optional right rail (data KAI is using, scope, rules) */
  rail?: AgentRailData | ReactNode;
  exitLabel?: string;
}) {
  return (
    <AgentWorkspace
      open={open}
      onExit={onClose}
      exitLabel={exitLabel}
      exitHint={`Close ${title}`}
      title={title}
      context={context}
      icon={icon}
      badge={badge}
      steps={steps}
      current={current}
      headerExtra={headerExtra}
      footer={footer}
      width={Math.min(width, 1120)}
      rail={rail}
      label={label}
    >
      {children}
    </AgentWorkspace>
  );
}

/** Label above a control. */
export function Field({ label, hint, children, className, error }: { label: ReactNode; hint?: ReactNode; children: ReactNode; className?: string; error?: ReactNode }) {
  return (
    <label className={cx(s.field, className)}>
      <span className="label-sm text-secondary">{label}</span>
      {children}
      {error ? <span className="body-xs text-danger">{error}</span> : hint ? <span className="body-xs text-tertiary">{hint}</span> : null}
    </label>
  );
}

/** Note strip in the wizard body: ai (KAI), ok (green), warn (amber), bad (red), info. */
export function Note({ tone = 'ai', children, className }: { tone?: 'ai' | 'ok' | 'warn' | 'bad' | 'info'; children: ReactNode; className?: string }) {
  return (
    <div className={cx('body-sm', s.note, s[`note_${tone}`], className)} role={tone === 'bad' ? 'alert' : undefined}>
      {tone === 'ai' && <Icon name="sparkles" size={14} />}
      {tone === 'ok' && <Icon name="check" size={14} />}
      {(tone === 'warn' || tone === 'bad') && <Icon name="alert" size={14} />}
      <div className={s.noteText}>{children}</div>
    </div>
  );
}

/** Pill tag used for provenance and state (MCQ · CO2 · Analyse · From question bank · approved). */
export function Tag({ tone = 'muted', children }: { tone?: 'muted' | 'ai' | 'ok' | 'warn' | 'bad' | 'info'; children: ReactNode }) {
  return <span className={cx('label-sm', s.tag, s[`tag_${tone}`])}>{children}</span>;
}

/** Final state of a flow: tick, title, one line, actions. */
export function SuccessState({ title, body, children }: { title: string; body: ReactNode; children?: ReactNode }) {
  return (
    <div className={s.success} role="status">
      <span className={s.successIcon} aria-hidden="true">
        <Icon name="check" size={24} />
      </span>
      <p className="heading-md text-primary">{title}</p>
      <p className="body-sm text-secondary">{body}</p>
      {children && <div className={s.successActions}>{children}</div>}
    </div>
  );
}

/** "Preview notification": exactly what students will receive, nothing is sent from here. */
export function NotifyPreview({ open, onClose, channel = 'LMS notification and email', to, subject, body }: { open: boolean; onClose: () => void; channel?: string; to: string; subject: string; body: string }) {
  return (
    <Dialog open={open} onClose={onClose} title="Notification preview" description={`Sent as an ${channel} only when you confirm. Nothing is sent from this preview.`} width={520} footer={<Button onClick={onClose}>Close preview</Button>}>
      <div className={s.preview}>
        <p className="body-xs text-tertiary">To: {to}</p>
        <p className="label-md text-primary">{subject}</p>
        <p className={cx('body-sm text-primary', s.previewBody)}>{body}</p>
      </div>
    </Dialog>
  );
}
