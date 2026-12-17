import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/Icon';
import s from '@/screens/faculty/courses/plan/planCourse.module.css';

/**
 * Shared pieces of the guided "plan with KAI" chats: faculty Lesson planning with KAI
 * (/courses/:id/plan-course) and student Study planning with KAI (/student/study-plan/new).
 * Styles come from the lesson-planning stylesheet so both chats look and behave the same.
 */
export const guideStyles = s;
export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
export const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** KAI's text types itself out (about 0.7 s); reduced motion shows it at once. */
export function TypeText({ text, onDone }: { text: string; onDone: () => void }) {
  const [n, setN] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (reduced() || !text) {
      setN(text.length);
      done.current();
      return;
    }
    let i = 0;
    const step = Math.max(1, Math.ceil(text.length / 45));
    const t = setInterval(() => {
      i += step;
      setN(Math.min(i, text.length));
      if (i >= text.length) {
        clearInterval(t);
        done.current();
      }
    }, 16);
    return () => clearInterval(t);
  }, [text]);
  return (
    <>
      {text.slice(0, n)}
      <span className="visually-hidden">{text.slice(n)}</span>
    </>
  );
}

/** An answer chip: optional ✦ KAI SUGGESTED tag, label, grey reason; toggles carry a checkbox square. */
export function Chip({
  label,
  reason,
  suggested,
  toggle,
  on,
  disabled,
  compact,
  ariaLabel,
  onClick,
}: {
  label: ReactNode;
  ariaLabel?: string;
  reason?: ReactNode;
  suggested?: boolean;
  toggle?: boolean;
  on?: boolean;
  disabled?: boolean;
  compact?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      className={cx(s.chip, suggested && s.chipSuggested, toggle && s.chipToggle, toggle && on && s.chipOn, compact && s.chipCompact)}
      aria-pressed={toggle ? !!on : undefined}
      aria-label={ariaLabel}
      disabled={disabled}
      onClick={onClick}
    >
      {suggested && <span className={cx('caption-overline', s.chipTag)}><Icon name="sparkles" size={12} /> KAI suggested</span>}
      <span className={cx('label-md', s.chipLabel)}>{label}</span>
      {reason && <span className={cx('body-xs', s.chipReason)}>{reason}</span>}
      {toggle && (
        <span className={s.chipBox} aria-hidden="true">
          {on && <Icon name="check" size={12} />}
        </span>
      )}
    </button>
  );
}

/** Four animated dots (Reading that…, KAI is rewriting it). */
export function Dots() {
  return (
    <span className={s.dots} aria-hidden="true">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}

export type DraftRow = { id: string; title: string; meta: string; ready?: boolean };

/** “Your unfinished plans (N) ▾” popover. */
export function DraftsMenu({ intro, rows, onContinue, label = 'Your unfinished plans' }: { intro: string; rows: DraftRow[]; onContinue: (id: string) => void; label?: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', down);
    document.addEventListener('keydown', key);
    return () => {
      document.removeEventListener('mousedown', down);
      document.removeEventListener('keydown', key);
    };
  }, [open]);
  return (
    <div className={s.drafts} ref={ref}>
      <button type="button" className={cx('label-md', s.draftsBtn)} aria-expanded={open} aria-haspopup="true" onClick={() => setOpen((o) => !o)}>
        {label} ({rows.length})
        <Icon name="chevron-down" size={14} />
      </button>
      {open && (
        <div className={s.draftsPop} role="menu">
          <p className="body-sm text-secondary">{intro}</p>
          <ul>
            {rows.map((g) => (
              <li key={g.id} className={s.draftRow}>
                <span className={cx(s.draftDot, g.ready ? s.dotReady : s.dotCollect)} aria-hidden="true" />
                <span className={s.draftText}>
                  <span className="label-md text-primary">{g.title}</span>
                  <span className="body-xs text-secondary">{g.meta}</span>
                </span>
                <button
                  type="button"
                  role="menuitem"
                  className={cx('label-md', s.linkBtn)}
                  onClick={() => {
                    setOpen(false);
                    onContinue(g.id);
                  }}
                >
                  Continue →
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/** Leaving with unsaved answers (or a written plan): Save as draft / Discard and leave / Keep working. */
export function LeaveModal({ title, body, onSave, onDiscard, onStay }: { title: string; body: string; onSave: () => void; onDiscard: () => void; onStay: () => void }) {
  const first = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    first.current?.focus();
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onStay();
    document.addEventListener('keydown', key);
    return () => document.removeEventListener('keydown', key);
  }, [onStay]);
  return (
    <div className={s.scrim} onMouseDown={(e) => e.target === e.currentTarget && onStay()}>
      <div className={s.leave} role="dialog" aria-modal="true" aria-labelledby="guide-leave-title">
        <span className={s.leaveIcon} aria-hidden="true">
          <Icon name="sparkles" size={20} />
        </span>
        <h2 id="guide-leave-title" className="heading-lg text-primary">
          {title}
        </h2>
        <p className="body-sm text-secondary">{body}</p>
        <div className={s.leaveActions}>
          <button ref={first} type="button" className={cx('label-md', s.leavePrimary)} onClick={onSave}>
            Save as draft
          </button>
          <button type="button" className={cx('label-md', s.leaveSecondary)} onClick={onDiscard}>
            Discard and leave
          </button>
          <button type="button" className={cx('label-md', s.linkBtn)} onClick={onStay}>
            Keep working
          </button>
        </div>
      </div>
    </div>
  );
}

export type RailStep = { key: string; label: string; optional?: boolean; value: string; filled: boolean; later?: boolean; inferred?: boolean };

/** The numbered stepper in the sticky right rail: done = green ✓ with its value, ✦ for values read from typed text. */
export function StepRail({ steps, current, clickable, onPick, children }: { steps: RailStep[]; current: string; clickable: (st: RailStep) => boolean; onPick: (key: string) => void; children?: ReactNode }) {
  return (
    <aside className={s.rail} aria-label="Plan steps">
      <div className={s.railCard}>
        <ol className={s.track}>
          {steps.map((st, i) => {
            const isCur = current === st.key;
            const can = clickable(st);
            return (
              <li key={st.key} className={cx(s.trackStep, st.filled && s.isDone, isCur && s.isCurrent, st.later && s.isLater)}>
                <button
                  type="button"
                  className={s.trackBtn}
                  disabled={!can}
                  aria-current={isCur ? 'step' : undefined}
                  title={can ? `Change: ${st.label}${st.value ? ` · ${st.value}` : ''}` : undefined}
                  onClick={() => {
                    if (!can || isCur) return;
                    onPick(st.key);
                  }}
                >
                  <span className={s.trackN} aria-hidden="true">
                    {st.filled ? '✓' : i + 1}
                  </span>
                  <span className={s.trackText}>
                    <span className={cx('label-md', s.trackLabel)}>
                      {st.label}
                      {st.optional && <span className={cx('body-xs', s.trackOpt)}>optional</span>}
                      <span className="visually-hidden">{st.filled ? ' · done' : isCur ? ' · current step' : ''}</span>
                    </span>
                    {st.value && (
                      <span className={cx('body-xs', s.trackValue)}>
                        {st.inferred && (
                          <span className={s.inferred} title="Read from what you typed">
                            <Icon name="sparkles" size={12} />{' '}
                          </span>
                        )}
                        {st.value}
                      </span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
        <div className={s.railActions}>{children}</div>
      </div>
    </aside>
  );
}
