import { useEffect, useState, type ReactNode } from 'react';
import type { IconSvgElement } from '@hugeicons/react';
import { Icon } from '@/components/Icon';
import w from './workplace.module.css';

/** Card header whose right-hand link is a button (switches a tab, selects something). */
export function CardHead({ id, title, action }: { id: string; title: ReactNode; action?: { label: string; onClick: () => void; disabled?: boolean } }) {
  return (
    <div className={w.cardHead}>
      <h2 id={id} className="heading-sm text-primary">
        {title}
      </h2>
      {action && (
        <button type="button" className={`label-sm ${w.textButton}`} onClick={action.onClick} disabled={action.disabled}>
          {action.label}
        </button>
      )}
    </div>
  );
}

/** Inline KAI note (bg/ai-subtle strip) with an optional button action. */
export function KaiNoteButton({ children, action }: { children: ReactNode; action?: { label: string; onClick: () => void; pressed?: boolean } }) {
  return (
    <div className={w.kaiNote}>
      <span className={w.aiIcon}>
        <Icon name="sparkles" size={14} />
      </span>
      <p className="body-sm text-primary">{children}</p>
      {action && (
        <button type="button" className={`label-sm ${w.textButton}`} onClick={action.onClick} aria-expanded={action.pressed}>
          {action.label}
        </button>
      )}
    </div>
  );
}

/** KAI insight block: what KAI noticed, why, source, and actions (never acts on its own). */
export function Insight({ title, body, source, children, label }: { title: string; body: ReactNode; source: string; children: ReactNode; label?: string }) {
  return (
    <section className={w.insight} aria-label={label ?? `KAI insight: ${title}`}>
      <div className={w.insightMeta}>
        <span className={w.aiIcon}>
          <Icon name="sparkles" size={14} />
        </span>
        <span className="caption-overline text-ai">KAI</span>
        <span className="body-xs text-tertiary">{source}</span>
      </div>
      <h3 className="heading-sm text-primary">{title}</h3>
      <p className="body-sm text-secondary">{body}</p>
      <div className={w.insightActions}>{children}</div>
    </section>
  );
}

/**
 * Simulated KAI working steps. Advances one step per `stepMs`, then calls onDone.
 * Restart by changing `runKey`.
 */
export function useKaiSteps(count: number, running: boolean, stepMs = 700) {
  const [done, setDone] = useState(0);
  useEffect(() => {
    if (!running) {
      setDone(0);
      return;
    }
    setDone(0);
    let i = 0;
    const t = setInterval(() => {
      i += 1;
      setDone(i);
      if (i >= count) clearInterval(t);
    }, stepMs);
    return () => clearInterval(t);
  }, [count, running, stepMs]);
  return { done, finished: running && done >= count };
}

export function KaiSteps({ steps, done }: { steps: string[]; done: number }) {
  return (
    <ol className={w.steps} aria-live="polite">
      {steps.map((st, i) => {
        const state = i < done ? 'done' : i === done ? 'active' : 'todo';
        return (
          <li key={st} className={`${w.step} ${state === 'done' ? w.stepDone : state === 'active' ? w.stepActive : ''}`}>
            <span className={w.stepMark} aria-hidden="true">
              {state === 'done' ? <Icon name="check" size={14} /> : state === 'active' ? <span className={w.spinner} /> : <span className={w.pending} />}
            </span>
            <span className="body-sm">{st}</span>
            <span className={w.visuallyHidden}>{state === 'done' ? 'done' : state === 'active' ? 'in progress' : 'waiting'}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** ₹ with Indian grouping: ₹1,12,460 */
const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 });
export const rupees = (n: number) => `₹${inr.format(n)}`;
/** Short lakh form: 1.12L */
export const lakhs = (n: number) => `${(n / 100000).toFixed(2)}L`;

/** Button label with a Hugeicons glyph that is not in the shared registry (Button's `icon` only takes registry names). */
export function GlyphLabel({ glyph, children }: { glyph: IconSvgElement; children: ReactNode }) {
  return (
    <span className={w.glyphLabel}>
      <Icon name={glyph} size={16} />
      {children}
    </span>
  );
}
