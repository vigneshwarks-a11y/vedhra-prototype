import { isValidElement, useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type FormEvent, type KeyboardEvent as ReactKeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import { KaiLoader } from '@/screens/faculty/courses/plan/KaiLoader';
import s from './agentWorkspace.module.css';
import { MicButton } from './MicButton';
import { AttachButton, withAttachments, type Attachment } from './AttachButton';
import { Chip, guideStyles as gs } from './guide/GuidePieces';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/** True when the person asked the OS for less motion. */
export function reducedMotion() {
  return typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

/* ════════════════════════════ Rail ════════════════════════════ */

export type AgentTile = { value: ReactNode; label: string };
/** A scope row fills in as answers come in. `value` undefined → “Not chosen yet”. */
export type AgentScopeRow = { label: string; value?: ReactNode };
export type AgentRuleTone = 'neutral' | 'success' | 'ai' | 'warning' | 'info' | 'danger';
export type AgentRule = { text: ReactNode; tag: string; tone?: AgentRuleTone; id?: string };
export type AgentRailData = {
  /** Eyebrow, default “Data KAI is using” */
  title?: string;
  /** One line under the eyebrow: where the data came from */
  source?: ReactNode;
  tiles?: AgentTile[];
  scope?: AgentScopeRow[];
  /** Default “Rules” */
  rulesTitle?: string;
  rules?: AgentRule[];
  /** Guardrail line pinned to the bottom of the rail */
  footnote?: ReactNode;
  /** Anything extra under the rules */
  children?: ReactNode;
};

/** Right rail: “Data KAI is using” tiles, scope rows, rules with tags, guardrail footer. */
export function AgentRail({ title = 'Data KAI is using', source, tiles, scope, rulesTitle = 'Rules', rules, footnote, children }: AgentRailData) {
  return (
    <>
      <div className={s.railBlock}>
        <p className="caption-overline text-tertiary">{title}</p>
        {source && <p className="body-xs text-secondary">{source}</p>}
      </div>
      {tiles && tiles.length > 0 && (
        <dl className={s.tiles}>
          {tiles.map((t) => (
            <div key={t.label} className={s.tile}>
              <dt className="body-xs text-secondary">{t.label}</dt>
              <dd className="numeric-md text-primary tabular">{t.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {scope && scope.length > 0 && (
        <dl className={s.scope} aria-live="polite">
          {scope.map((r) => (
            <div key={r.label} className={s.scopeRow}>
              <dt className="body-sm text-secondary">{r.label}</dt>
              <dd className={cx('label-md', r.value === undefined || r.value === '' ? 'text-tertiary' : 'text-primary', r.value === undefined && s.notYet)}>{r.value === undefined || r.value === '' ? 'Not chosen yet' : r.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {rules && rules.length > 0 && (
        <div className={s.railBlock}>
          <p className="caption-overline text-tertiary">
            {rulesTitle} ({rules.length})
          </p>
          <ul className={s.rules}>
            {rules.map((r, i) => (
              <li key={r.id ?? i} className={s.rule}>
                <Badge tone={(r.tone ?? 'neutral') as BadgeTone}>{r.tag}</Badge>
                <span className="body-sm text-primary">{r.text}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {children}
      {footnote && <p className={cx('body-xs text-tertiary', s.railFoot)}>{footnote}</p>}
    </>
  );
}

/* ════════════════════════════ Shell ════════════════════════════ */

export type AgentComposer = {
  placeholder: string;
  onSend: (text: string) => void;
  disabled?: boolean;
  /** Accessible name, default “Message KAI” */
  label?: string;
};

export type AgentWorkspaceProps = {
  /** Overlay mode only: render nothing when false. Default true. */
  open?: boolean;
  /** overlay = full screen over the content area (portal, focus trap, Esc). page = fills its parent inside a route. */
  variant?: 'overlay' | 'page';
  /** Overlay only: a centred pop-up over the page (scrim, no side rail) instead of covering the whole content area. */
  popup?: boolean;
  title: string;
  /** One line under the title: “who · context · from <sources>” */
  context?: ReactNode;
  badge?: ReactNode;
  icon?: IconName;
  /** Rail stepper. `current` = index of the current step; `steps.length` = all done. */
  steps?: string[];
  current?: number;
  /** Value shown under each done step in the rail (the answer) */
  stepValues?: (ReactNode | undefined)[];
  /** Per-step done override (e.g. a later step answered by typing); default = every step before `current` */
  stepDone?: boolean[];
  /** Step indexes marked “optional” */
  optionalSteps?: number[];
  /** Click a done step to change it */
  onStep?: (index: number) => void;
  /** Back link / Save & exit. Esc calls it too (overlay). */
  onExit: () => void;
  exitLabel?: string;
  exitHint?: string;
  /** Status in the header. true = “Progress saved automatically”, string = custom, false = none. */
  autosave?: boolean | string;
  /** Right side of the header: “Your unfinished … (n)” menu, “Prefer a form?” link */
  headerExtra?: ReactNode;
  /** Data KAI is using: collapsible section under the rail stepper. Structured data or your own node. */
  rail?: AgentRailData | ReactNode;
  railLabel?: string;
  /** Rail buttons under the stepper: “✦ Create …” and “Save as draft” */
  railActions?: ReactNode;
  /** Composer pinned at the bottom of the chat column */
  composer?: AgentComposer | false;
  /** Action bar (confirm buttons) above the composer */
  footer?: ReactNode;
  /** Kept for callers; the chat column uses the full width next to the rail */
  width?: number;
  /** When this value changes the conversation scrolls to its newest message. */
  scrollKey?: unknown;
  /** Accessible name of the overlay dialog (defaults to the title) */
  label?: string;
  children: ReactNode;
};

const isRailData = (r: unknown): r is AgentRailData => !!r && typeof r === 'object' && !Array.isArray(r) && !isValidElement(r);

/**
 * KAI agent workspace (both portals), in the same structure as Study planning / Lesson planning with KAI:
 * back link · “<Task> with KAI” title and a “who · context · sources” line · unfinished-drafts menu on the right ·
 * the conversation (KAI bubbles with the round brand avatar) with the composer pinned at the bottom of the column ·
 * a sticky right rail with the numbered stepper, “✦ Create …” / “Save as draft”, and a collapsible
 * “Data KAI is using”. Overlay = full screen over the content area; page = inside a route.
 * KAI only drafts: nothing is created, sent or published until the person confirms inside the flow.
 */
export function AgentWorkspace({
  open = true,
  variant = 'overlay',
  popup = false,
  title,
  context,
  badge,
  steps,
  current = 0,
  stepValues,
  stepDone,
  optionalSteps,
  onStep,
  onExit,
  exitLabel = 'Save & exit',
  exitHint,
  autosave = false,
  headerExtra,
  rail,
  railLabel = 'Data KAI is using',
  railActions,
  composer,
  footer,
  scrollKey,
  label,
  children,
}: AgentWorkspaceProps) {
  const ref = useRef<HTMLDivElement>(null);
  const feedRef = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const exit = useRef(onExit);
  exit.current = onExit;
  const overlay = variant === 'overlay';

  // Focus trap + Esc (only when this is the top-most modal: a nested Dialog closes first) + launcher hidden
  useEffect(() => {
    if (!open || !overlay) return;
    const prev = document.activeElement as HTMLElement | null;
    const box = ref.current;
    const focusables = () =>
      box ? [...box.querySelectorAll<HTMLElement>('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])')].filter((el) => !el.hasAttribute('disabled') && el.getClientRects().length > 0) : [];
    const t = window.setTimeout(() => {
      if (!box?.contains(document.activeElement)) focusables()[0]?.focus();
    }, 0);
    const topMost = () => {
      const all = document.querySelectorAll('[aria-modal="true"]');
      return all[all.length - 1] === box;
    };
    const onKey = (e: KeyboardEvent) => {
      if (!topMost()) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        // Only the top-most layer closes: a dialog underneath must not hear this Esc
        e.stopImmediatePropagation();
        exit.current();
      }
      if (e.key === 'Tab') {
        const els = focusables();
        if (!els.length) return;
        const first = els[0];
        const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    // Capture on window: runs before the document listeners of any Dialog underneath
    window.addEventListener('keydown', onKey, true);
    const count = Number(document.body.dataset.overlay ?? 0) + 1;
    document.body.dataset.overlay = String(count);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey, true);
      const left = Number(document.body.dataset.overlay ?? 1) - 1;
      if (left > 0) document.body.dataset.overlay = String(left);
      else delete document.body.dataset.overlay;
      document.body.style.overflow = prevOverflow;
      prev?.focus?.();
    };
  }, [open, overlay]);

  // New message → bring the end of the conversation into view, above the pinned composer
  // Follow new messages only once the person has done something here; on load the page stays at its top
  const acted = useRef(false);
  useEffect(() => {
    const on = () => (acted.current = true);
    window.addEventListener('pointerdown', on, true);
    window.addEventListener('keydown', on, true);
    return () => {
      window.removeEventListener('pointerdown', on, true);
      window.removeEventListener('keydown', on, true);
    };
  }, []);
  useLayoutEffect(() => {
    if (scrollKey === undefined || !acted.current) return;
    const behavior: ScrollBehavior = reducedMotion() ? 'auto' : 'smooth';
    const t = window.setTimeout(() => {
      const last = feedRef.current?.lastElementChild as HTMLElement | null;
      if (!last) return;
      const r = last.getBoundingClientRect();
      if (r.bottom > window.innerHeight - 140 || r.top < 0) last.scrollIntoView({ block: 'end', behavior });
    }, 40);
    return () => window.clearTimeout(t);
  }, [scrollKey]);

  if (!open) return null;

  const railNode = rail === undefined || rail === null || rail === false ? null : isRailData(rail) ? <AgentRail {...rail} /> : (rail as ReactNode);
  const stepIdx = Math.max(0, Math.min(current, steps?.length ?? 0));
  const hasRail = !popup && !!(steps?.length || railActions || railNode);

  const view = (
    <div
      ref={ref}
      className={cx(s.ws, overlay ? s.overlay : s.page, overlay && popup && s.popup)}
      role={overlay ? 'dialog' : 'region'}
      aria-modal={overlay ? 'true' : undefined}
      aria-labelledby={label ? undefined : titleId}
      aria-label={label}
    >
      <div className={cx(gs.page, s.wsPage)}>
        <button type="button" className={cx('label-md', s.back)} onClick={onExit} title={exitHint ?? (exitLabel === 'Save & exit' ? 'Your answers are kept' : undefined)}>
          <Icon name="chevron-left" size={16} />
          <span>{exitLabel}</span>
        </button>
        <div className={gs.head}>
          <span className={gs.runAvatar} aria-hidden="true">
            <Icon name="sparkles" size={20} />
          </span>
          <div className={gs.headText}>
            <h1 id={titleId} className="heading-md text-primary">
              {title}
            </h1>
            {context && <p className="body-sm text-secondary">{context}</p>}
          </div>
          {(badge || headerExtra || autosave) && (
            <div className={gs.meta}>
              {badge}
              {headerExtra}
              {autosave && (
                <span className={cx('body-xs text-secondary', s.autosave)} role="status">
                  {autosave === true ? 'Progress saved automatically' : autosave}
                </span>
              )}
            </div>
          )}
        </div>

        <div className={cx(gs.layout, !hasRail && s.noRail)}>
          <div className={cx(gs.main, s.wsMain)}>
            <div ref={feedRef} className={cx(gs.feed, s.wsFeed)}>
              {children}
            </div>
            {footer && <div className={s.footer}>{footer}</div>}
            {composer && <Composer {...composer} />}
          </div>
          {hasRail && (
            <aside className={cx(gs.rail, overlay && s.railOverlay)} aria-label="Steps">
              <div className={gs.railCard}>
                {steps && steps.length > 0 && (
                  <ol className={gs.track} aria-label="Progress">
                    {steps.map((st, i) => {
                      const now = i === stepIdx;
                      const done = stepDone ? !now && (i < stepIdx || !!stepDone[i]) : i < stepIdx;
                      const val = stepValues?.[i];
                      const can = !!onStep && done;
                      return (
                        <li key={`${st}-${i}`} className={cx(gs.trackStep, done && gs.isDone, now && gs.isCurrent, !done && !now && gs.isLater)}>
                          <button type="button" className={gs.trackBtn} disabled={!can} aria-current={now ? 'step' : undefined} onClick={() => can && onStep?.(i)} title={can ? `Change: ${st}` : undefined}>
                            <span className={gs.trackN} aria-hidden="true">
                              {done ? '✓' : i + 1}
                            </span>
                            <span className={gs.trackText}>
                              <span className={cx('label-md', gs.trackLabel)}>
                                {st}
                                {optionalSteps?.includes(i) && <span className={cx('body-xs', gs.trackOpt)}>optional</span>}
                                <span className="visually-hidden">{done ? ' · done' : now ? ' · current step' : ''}</span>
                              </span>
                              {val !== undefined && val !== '' && <span className={cx('body-xs', gs.trackValue)}>{val}</span>}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ol>
                )}
                {railActions && <div className={gs.railActions}>{railActions}</div>}
                {railNode && (
                  <details className={s.dataBox} open={!steps?.length || undefined}>
                    <summary className={cx('label-md text-primary', s.dataSummary)}>
                      <Icon name="chevron-right" size={14} />
                      {railLabel}
                    </summary>
                    <div className={s.dataBody}>{railNode}</div>
                  </details>
                )}
              </div>
            </aside>
          )}
        </div>
      </div>
    </div>
  );

  if (overlay && popup)
    return createPortal(
      <div className={s.popupScrim} onMouseDown={(e) => e.target === e.currentTarget && onExit?.()}>
        {view}
      </div>,
      document.body,
    );
  return overlay ? createPortal(view, document.body) : view;
}

export function Composer({ placeholder, onSend, disabled, label = 'Message KAI' }: AgentComposer) {
  const [text, setText] = useState('');
  const [files, setFiles] = useState<Attachment[]>([]);
  const box = useRef<HTMLTextAreaElement>(null);
  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    const v = withAttachments(text, files);
    if (!v || disabled) return;
    onSend(v);
    setText('');
    setFiles([]);
    if (box.current) box.current.style.height = '';
  };
  return (
    <form className={cx(gs.composer, s.wsComposer)} onSubmit={submit}>
      <span className={gs.composerIcon} aria-hidden="true">
        <Icon name="sparkles" size={16} />
      </span>
      <textarea
        ref={box}
        rows={1}
        className={cx('body-md', gs.composerBox)}
        value={text}
        placeholder={placeholder}
        aria-label={label}
        disabled={disabled}
        onChange={(e) => {
          setText(e.target.value);
          e.target.style.height = 'auto';
          e.target.style.height = `${Math.min(e.target.scrollHeight, 160)}px`;
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            submit();
          }
        }}
      />
      <AttachButton files={files} onChange={setFiles} disabled={disabled} />
      <MicButton value={text} onChange={setText} disabled={disabled} />
      <button type="submit" className={gs.send} aria-label="Send" disabled={disabled || (!text.trim() && !files.length)}>
        <Icon name="send" size={16} />
      </button>
    </form>
  );
}

/* ════════════════════════════ Conversation ════════════════════════════ */

/** Conversation column. New KAI messages are announced (role=log). */
export function AgentThread({ children, label = 'Conversation with KAI' }: { children: ReactNode; label?: string }) {
  return (
    <div className={s.thread} role="log" aria-live="polite" aria-relevant="additions" aria-label={label}>
      {children}
    </div>
  );
}

/** One KAI turn: KAI mark + bubble. Put bullets, chips, cards or tables inside. */
export function KaiMsg({ children, className, tone }: { children: ReactNode; className?: string; tone?: 'plain' | 'quiet' }) {
  return (
    <div className={cx(gs.msg, gs.kai, s.msg, className)}>
      <span className={gs.avatar} aria-hidden="true">
        <Icon name="sparkles" size={16} />
      </span>
      <div className={cx(gs.bubble, s.bubble, tone === 'quiet' && s.bubbleQuiet)}>
        <span className="visually-hidden">KAI: </span>
        {typeof children === 'string' ? <p className="body-md text-primary">{children}</p> : children}
      </div>
    </div>
  );
}

/** Bulleted list inside a KAI turn (“what I pulled”). */
export function KaiBullets({ items }: { items: ReactNode[] }) {
  return (
    <ul className={cx('body-sm text-primary', s.bullets)}>
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </ul>
  );
}

/** The person’s answer bubble, with an optional Change link. */
export function MeMsg({ children, onChange, changeLabel }: { children: ReactNode; onChange?: () => void; changeLabel?: string }) {
  return (
    <div className={cx(gs.msg, gs.you, s.me)}>
      <p className={cx('body-md', gs.youBubble)}>
        <span className="visually-hidden">You: </span>
        {children}
      </p>
      {onChange && (
        <button type="button" className={cx('label-sm', s.change)} onClick={onChange} aria-label={changeLabel ?? 'Change this answer'}>
          Change
        </button>
      )}
    </div>
  );
}

/** “KAI is thinking…” bubble while the next turn is prepared. */
export function KaiThinking({ label = 'KAI is thinking…' }: { label?: string }) {
  return (
    <div className={cx(gs.msg, gs.kai)} role="status">
      <span className={gs.avatar} aria-hidden="true">
        <Icon name="sparkles" size={16} />
      </span>
      <span className={cx(gs.bubble, gs.thinking)}>
        <span className={gs.dots} aria-hidden="true">
          <i />
          <i />
          <i />
          <i />
        </span>
        <span className="body-xs text-secondary">{label}</span>
      </span>
    </div>
  );
}

/** `kai`: KAI suggested this option. Shows a “KAI suggested” tag and the reason line (pre-tick it in multi mode). */
export type AgentOption = { value: string; label: ReactNode; hint?: ReactNode; disabled?: boolean; primary?: boolean; ariaLabel?: string; kai?: ReactNode; /** List layout: leading icon and trailing badge */ icon?: IconName; badge?: ReactNode };

/**
 * Answer chips. Single: a click answers. Multi: chips toggle, Done answers. Arrow keys move between chips.
 * Takes focus when it appears and focus was lost (the clicked chip of the previous question is gone).
 */
export function AnswerChips({
  options,
  multi,
  value,
  onToggle,
  onPick,
  doneLabel = 'Continue',
  suggest,
  label,
  extra,
  layout = 'chips',
}: {
  options: AgentOption[];
  multi?: boolean;
  /** Multi: currently ticked values */
  value?: string[];
  onToggle?: (value: string) => void;
  /** Single: the picked value. Multi: called by Done with the ticked values. */
  onPick: (values: string[]) => void;
  doneLabel?: string;
  /** “Use KAI’s pick: …” */
  suggest?: { label: ReactNode; onPick: () => void };
  label: string;
  /** Extra controls on the action row */
  extra?: ReactNode;
  /** 'list': full-width option rows (icon, title, outcome line, badge, chevron) for single-choice questions */
  layout?: 'chips' | 'list';
}) {
  const groupRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const a = document.activeElement;
    if (!a || a === document.body) groupRef.current?.querySelector<HTMLButtonElement>('button:not(:disabled)')?.focus({ preventScroll: true });
  }, []);
  const onKey = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const els = [...(groupRef.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? [])];
    const i = els.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0) return;
    e.preventDefault();
    const n = e.key === 'Home' ? 0 : e.key === 'End' ? els.length - 1 : (i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + els.length) % els.length;
    els[n]?.focus();
  };
  const ticked = value ?? [];
  if (layout === 'list' && !multi)
    return (
      <div className={s.answer}>
        <div ref={groupRef} className={s.optList} role="group" aria-label={label} onKeyDown={onKey}>
          {options.map((o) => (
            <button key={o.value} type="button" disabled={o.disabled} aria-label={o.ariaLabel} className={s.optRow} onClick={() => onPick([o.value])}>
              <span className={s.optIcon} aria-hidden="true">
                <Icon name={o.icon ?? 'arrow-right'} size={16} />
              </span>
              <span className={s.optText}>
                <span className="label-md text-primary">{o.label}</span>
                {o.hint && <span className="body-xs text-secondary">{o.hint}</span>}
              </span>
              {o.badge && <span className={cx('label-sm', s.optBadge)}>{o.badge}</span>}
              <Icon name="chevron-right" size={16} />
            </button>
          ))}
        </div>
        {extra && <div className={s.answerRow}>{extra}</div>}
      </div>
    );
  return (
    <div className={s.answer}>
      <div ref={groupRef} className={gs.chips} role="group" aria-label={label} onKeyDown={onKey}>
        {options.map((o) => {
          const on = ticked.includes(o.value);
          return (
            <Chip
              key={o.value}
              label={o.label}
              ariaLabel={o.ariaLabel}
              reason={
                o.hint || (o.kai && o.kai !== true) ? (
                  <>
                    {o.hint}
                    {o.hint && o.kai && o.kai !== true ? ' · ' : ''}
                    {o.kai !== true ? o.kai : null}
                  </>
                ) : undefined
              }
              suggested={!!o.kai}
              toggle={multi}
              on={on}
              disabled={o.disabled}
              onClick={() => (multi ? onToggle?.(o.value) : onPick([o.value]))}
            />
          );
        })}
      </div>
      {(suggest || multi || extra) && (
        <div className={gs.actions}>
          {multi && (
            <Button variant="primary" disabled={!ticked.length} onClick={() => onPick(ticked)}>
              {doneLabel}
              {ticked.length ? ` · ${ticked.length}` : ''}
            </Button>
          )}
          {suggest && (
            <button type="button" className={cx('label-sm', s.suggest)} onClick={suggest.onPick}>
              <Icon name="sparkles" size={12} />
              <span>Use KAI’s pick: {suggest.label}</span>
            </button>
          )}
          {extra}
        </div>
      )}
    </div>
  );
}

/** Stat strip inside a KAI turn (conflict check, preview). */
export function AgentStats({ items }: { items: { label: string; value: ReactNode; tone?: 'success' | 'warning' | 'danger' | 'brand' | 'neutral' }[] }) {
  return (
    <dl className={s.stats}>
      {items.map((it) => (
        <div key={it.label} className={cx(s.stat, it.tone && s[`stat_${it.tone}`])}>
          <dt className="body-xs text-secondary">{it.label}</dt>
          <dd className="numeric-lg tabular">{it.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A decision KAI needs: amber head, radio options (one recommended). */
export function AgentChoice({
  title,
  body,
  name,
  options,
  value,
  onChange,
  disabled,
}: {
  title: ReactNode;
  body?: ReactNode;
  name: string;
  options?: { value: string; label: ReactNode; hint?: ReactNode; recommended?: boolean }[];
  value?: string;
  onChange?: (v: string) => void;
  disabled?: boolean;
}) {
  const headId = useId();
  return (
    <div className={s.choice} role={options ? 'radiogroup' : undefined} aria-labelledby={headId}>
      <div className={s.choiceHead}>
        <p id={headId} className="label-md text-warning">
          {title}
        </p>
        {body && <div className="body-xs text-primary">{body}</div>}
      </div>
      {options?.map((o) => (
        <label key={o.value} className={cx(s.choiceOpt, value === o.value && s.choiceOn)}>
          <input type="radio" name={name} value={o.value} checked={value === o.value} disabled={disabled} onChange={() => onChange?.(o.value)} />
          <span className={s.choiceText}>
            <span className="label-md text-primary">
              {o.label} {o.recommended && <Badge tone="success">Recommended</Badge>}
            </span>
            {o.hint && <span className="body-xs text-secondary">{o.hint}</span>}
          </span>
        </label>
      ))}
    </div>
  );
}

/** Rule card (“Here’s how I understood that”): rule, applies to, how strict, Remove. */
export function AgentRuleCard({
  text,
  applies,
  strict,
  onStrict,
  onRemove,
  locked,
}: {
  text: ReactNode;
  applies: ReactNode;
  strict: 'Must' | 'Prefer';
  onStrict?: (v: 'Must' | 'Prefer') => void;
  onRemove?: () => void;
  locked?: boolean;
}) {
  return (
    <div className={s.ruleCard}>
      <div className={s.ruleRow}>
        <span className="body-sm text-secondary">Rule</span>
        <span className="label-md text-primary">{text}</span>
        {onRemove && !locked && (
          <button type="button" className={cx('label-sm', s.linkBtn)} onClick={onRemove}>
            Remove
          </button>
        )}
      </div>
      <div className={s.ruleRow}>
        <span className="body-sm text-secondary">Applies to</span>
        <span className="body-sm text-primary">{applies}</span>
      </div>
      <div className={s.ruleRow}>
        <span className="body-sm text-secondary">How strict</span>
        <span className={s.seg} role="group" aria-label="How strict">
          {(['Must', 'Prefer'] as const).map((v) => (
            <button key={v} type="button" className={cx('label-sm', strict === v && s.segOn)} aria-pressed={strict === v} disabled={locked} onClick={() => onStrict?.(v)}>
              {v === 'Must' ? 'Must follow' : 'Prefer'}
            </button>
          ))}
        </span>
      </div>
    </div>
  );
}

/** Info / guardrail line inside the conversation. */
export function AgentNote({ children, tone = 'ai' }: { children: ReactNode; tone?: 'ai' | 'success' | 'warning' }) {
  return (
    <div className={cx('body-sm', s.note, s[`note_${tone}`])}>
      <Icon name={tone === 'success' ? 'check' : tone === 'warning' ? 'alert' : 'info'} size={14} />
      <div>{children}</div>
    </div>
  );
}

/** Result card: the draft KAI hands back, framed with the AI border. */
export function AgentResult({ title, meta, children, actions }: { title?: ReactNode; meta?: ReactNode; children: ReactNode; actions?: ReactNode }) {
  return (
    <section className={s.result}>
      {(title || actions) && (
        <div className={s.resultHead}>
          <div>
            {title && <p className="heading-sm text-primary">{title}</p>}
            {meta && <p className="body-xs text-secondary">{meta}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

/** Working state: the orbit loader used by Create resource / Plan course. */
export function AgentLoader(props: { title: string; steps: string[]; onDone: () => void; seconds?: number; source?: string }) {
  return <KaiLoader {...props} />;
}

/** Final screen of a flow: tick, title, what happened, actions. */
export function AgentSuccess({ title, children, actions, stats }: { title: string; children?: ReactNode; actions?: ReactNode; stats?: ReactNode }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div className={s.success} role="status">
      <span className={s.successIcon} aria-hidden="true">
        <Icon name="check" size={24} />
      </span>
      <h3 ref={ref} tabIndex={-1} className="heading-lg text-primary">
        {title}
      </h3>
      {children && <div className={cx('body-sm text-secondary', s.successBody)}>{children}</div>}
      {stats}
      {actions && <div className={s.successActions}>{actions}</div>}
    </div>
  );
}

/**
 * Conversation pacing: `say(fn)` shows “KAI is thinking…” for a moment, then runs `fn`. Reduced motion: almost instant.
 */
export function useKaiPace(ms = 700) {
  const [thinking, setThinking] = useState(false);
  const t = useRef<number>();
  useEffect(() => () => window.clearTimeout(t.current), []);
  const say = useCallback(
    (fn: () => void, delay?: number) => {
      window.clearTimeout(t.current);
      setThinking(true);
      t.current = window.setTimeout(
        () => {
          setThinking(false);
          fn();
        },
        reducedMotion() ? 120 : delay ?? ms,
      );
    },
    [ms],
  );
  const cancel = useCallback(() => {
    window.clearTimeout(t.current);
    setThinking(false);
  }, []);
  return { thinking, say, cancel };
}
