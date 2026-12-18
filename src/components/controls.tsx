import { useEffect, useId, useState, useRef, type InputHTMLAttributes, type KeyboardEvent as ReactKeyboardEvent, type ReactNode, type RefObject, type SelectHTMLAttributes } from 'react';
import { Link, useLocation, type To } from 'react-router-dom';
import { Icon, type IconName } from './Icon';
import { IconButton } from './primitives';
import { FloatingPanel } from './kai/FloatingPanel';
import { KaiHeaderButton } from './kai/KaiLine';
import { allNavItems } from '@/layout/nav';
import { allStudentNavItems } from '@/layout/studentNav';
import { InfoTip } from './InfoTip';
import s from './controls.module.css';
export { InfoTip };

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/* ── Page header ── title heading/xl + subtitle, optional actions right (items aligned to bottom) */
/** Page header. `overline` is the small brand line above the title in the F01–F08 frames (e.g. "WEEK 6 · TEACHING IN PROGRESS"). */
export function PageHeader({
  title,
  subtitle,
  actions,
  overline,
  kaiLine = true,
  icon,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  actions?: ReactNode;
  overline?: ReactNode;
  /** Student screens: the “… with KAI” button at the top right. Off for a second header on the same screen. */
  kaiLine?: boolean;
  /** Icon left of the title. Defaults to the sidebar icon of the current section; `false` hides it. */
  icon?: IconName | false;
}) {
  const sectionIcon = useSectionIcon();
  // Long sentence subtitles move behind an info icon next to the title (Ken42 “My Hostel ⓘ”); short counts stay visible
  const longSub = typeof subtitle === 'string' && subtitle.trim().split(/\s+/).length > 8;
  const shown = icon === false ? undefined : (icon ?? sectionIcon);
  return (
    <>
      <header className={s.pageHeader}>
        {shown && (
          <span className={s.pageHeaderIcon} aria-hidden="true">
            <Icon name={shown} size={24} />
          </span>
        )}
        <div className={s.pageHeaderText}>
          {overline && <p className="caption-overline text-brand">{overline}</p>}
          {longSub ? (
            <div className={s.titleRow}>
              <h1 className="heading-xl text-primary">{title}</h1>
              <InfoTip label="About this page">{subtitle}</InfoTip>
            </div>
          ) : (
            <h1 className="heading-xl text-primary">{title}</h1>
          )}
          {subtitle && !longSub && <p className="body-sm text-secondary">{subtitle}</p>}
        </div>
        {(actions || kaiLine) && (
          <div className={s.pageHeaderActions}>
            {actions}
            {kaiLine && <KaiHeaderButton />}
          </div>
        )}
      </header>
    </>
  );
}

/** Sidebar icon of the section the current route belongs to (longest matching nav path), for page header icons. */
function useSectionIcon(): IconName | undefined {
  const { pathname } = useLocation();
  const items = pathname === '/student' || pathname.startsWith('/student/') ? allStudentNavItems : allNavItems;
  const hit = items.filter((n) => (n.to === '/' || n.to === '/student' ? pathname === n.to : pathname === n.to || pathname.startsWith(n.to + '/'))).sort((a, b) => b.to.length - a.to.length)[0];
  return hit?.icon;
}

/* ── Tabs (7:76) ── hug width, gap 4, bottom border on the row. Counts as "All · 6". */
/** `to`: when every item has one, Tabs render as route links (a <nav>) instead of in-page tab buttons. */
export type TabItem<T extends string> = { id: T; label: string; count?: number; to?: To };

export function Tabs<T extends string>({ items, value, onChange, label, className }: { items: TabItem<T>[]; value: T; onChange: (id: T) => void; label: string; className?: string }) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + items.length) % items.length;
    refs.current[next]?.focus();
    onChange(items[next].id);
  };
  if (items.length > 0 && items.every((t) => t.to !== undefined)) {
    return (
      <nav aria-label={label} className={cx(s.tabs, className)}>
        {items.map((t) => {
          const active = t.id === value;
          return (
            <Link key={t.id} to={t.to!} aria-current={active ? 'page' : undefined} className={cx('label-md', s.tab, active && s.tabActive)}>
              {t.label}
              {t.count !== undefined && <span className={cx('tabular', s.tabCount)}>{t.count}</span>}
            </Link>
          );
        })}
      </nav>
    );
  }
  return (
    <div role="tablist" aria-label={label} className={cx(s.tabs, className)}>
      {items.map((t, i) => {
        const active = t.id === value;
        return (
          <button
            key={t.id}
            ref={(el) => (refs.current[i] = el)}
            role="tab"
            type="button"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            className={cx('label-md', s.tab, active && s.tabActive)}
            onClick={() => onChange(t.id)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {t.label}
            {t.count !== undefined && <span className={cx('tabular', s.tabCount)}>{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/* ── Input (7:92) ── height 36, radius 8, optional leading icon */
type InputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> & {
  icon?: IconName;
  'aria-label': string;
  width?: number | string;
};

export function Input({ icon, width, className, ...rest }: InputProps) {
  return (
    <label className={cx(s.input, className)} style={width ? { width } : undefined}>
      {icon && (
        <span className={s.inputIcon}>
          <Icon name={icon} size={16} />
        </span>
      )}
      <input className={cx('body-sm', s.inputField)} {...rest} />
    </label>
  );
}

/** Multi-line text field with the same styling as Input. */
export function TextArea({ className, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { 'aria-label': string }) {
  return <textarea className={cx('body-sm', s.textarea, className)} {...rest} />;
}

/* ── Switch (32×18) ── */
export function Switch({
  checked,
  onChange,
  label,
  disabled,
  locked,
}: {
  checked: boolean;
  onChange?: (v: boolean) => void;
  /** Accessible name */
  label: string;
  disabled?: boolean;
  /** Visually and functionally locked (e.g. "Send to students without review" is locked off). */
  locked?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      aria-disabled={disabled || locked || undefined}
      className={cx(s.switch, checked && s.switchOn, (disabled || locked) && s.switchDisabled)}
      onClick={() => !(disabled || locked) && onChange?.(!checked)}
    >
      <span className={s.switchThumb} />
    </button>
  );
}

/* ── Radio (16) ── as a group */
export function RadioGroup<T extends string>({
  options,
  value,
  onChange,
  label,
  direction = 'column',
}: {
  options: { value: T; label: ReactNode; description?: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  direction?: 'row' | 'column';
}) {
  const name = useId();
  return (
    <div role="radiogroup" aria-label={label} className={cx(s.radioGroup, direction === 'row' && s.radioRow)}>
      {options.map((o) => (
        <label key={o.value} className={s.radioOption}>
          <input type="radio" name={name} className={s.radio} checked={value === o.value} onChange={() => onChange(o.value)} />
          <span className={s.radioText}>
            <span className="label-md text-primary">{o.label}</span>
            {o.description && <span className="body-xs text-tertiary">{o.description}</span>}
          </span>
        </label>
      ))}
    </div>
  );
}

/* ── Prompt chips ── 2–3 suggested KAI questions in context */
export function PromptChips({ prompts, onPick, label = 'Ask KAI' }: { prompts: string[]; onPick: (p: string) => void; label?: string }) {
  return (
    <div className={s.promptChips} role="group" aria-label={label}>
      <span className={s.promptChipsIcon}>
        <Icon name="sparkles" size={14} />
      </span>
      <span className="label-sm text-ai" aria-hidden="true">
        {label}
      </span>
      {prompts.map((p) => (
        <button key={p} type="button" className={cx('label-sm', s.promptChip)} onClick={() => onPick(p)}>
          {p}
        </button>
      ))}
    </div>
  );
}

/* ── Selectable chip (filters, Bloom levels, audiences) ── */
export function Chip({
  selected,
  onClick,
  children,
  solid,
}: {
  selected?: boolean;
  onClick?: () => void;
  children: ReactNode;
  /** Filter chips: selected = solid bg/brand (DESIGN §7, student Events/Clubs/Facilities). */
  solid?: boolean;
}) {
  return (
    <button type="button" aria-pressed={selected} className={cx('label-sm', s.chip, selected && (solid ? s.chipSolid : s.chipSelected))} onClick={onClick}>
      {children}
    </button>
  );
}

/* ── Stepper (4 steps) ── */
export function Stepper({ steps, current }: { steps: string[]; current: number }) {
  return (
    <ol className={s.stepper} aria-label="Progress">
      {steps.map((label, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'todo';
        return (
          <li key={label} className={cx(s.step, s[`step_${state}`])} aria-current={state === 'current' ? 'step' : undefined}>
            <span className={cx('label-sm', s.stepDot)}>{state === 'done' ? <Icon name="check" size={12} strokeWidth={2} /> : i + 1}</span>
            <span className="label-md">{label}</span>
            {i < steps.length - 1 && <span className={s.stepLine} aria-hidden="true" />}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * Shared overlay behaviour for SidePanel and Dialog: focus first control, trap Tab, Esc closes,
 * restore focus on close. Sets `data-overlay` on <body> so the KAI Launcher hides (DESIGN §7).
 */
function useOverlay(open: boolean, onClose: () => void, ref: RefObject<HTMLDivElement>) {
  // Latest onClose without re-running the effect: callers often pass a new arrow each render, and a re-run would move
  // focus back to the first button (out of a text box being typed in)
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    const box = ref.current;
    const focusables = () => (box ? [...box.querySelectorAll<HTMLElement>('button, [href], input, textarea, select, [tabindex]:not([tabindex="-1"])')].filter((el) => !el.hasAttribute('disabled')) : []);
    focusables()[0]?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeRef.current();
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
    document.addEventListener('keydown', onKey);
    const count = Number(document.body.dataset.overlay ?? 0) + 1;
    document.body.dataset.overlay = String(count);
    return () => {
      document.removeEventListener('keydown', onKey);
      const left = Number(document.body.dataset.overlay ?? 1) - 1;
      if (left > 0) document.body.dataset.overlay = String(left);
      else delete document.body.dataset.overlay;
      prev?.focus?.();
    };
  }, [open, ref]);
}

/* ── Side panel ── now rendered as the KAI floating window above the Ask KAI pill (no scrim, page stays usable).
 * Same API as before so every caller (KAI tasks, booking, tune sheets, editors) switched at once. Esc closes. */
export function SidePanel({
  open,
  onClose,
  title,
  children,
  footer,
  headerExtra,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  /** Kept for API compatibility; the floating window has one width. */
  width?: number;
  children: ReactNode;
  footer?: ReactNode;
  headerExtra?: ReactNode;
}) {
  return (
    <FloatingPanel open={open} onClose={onClose} title={title} headerExtra={headerExtra} footer={footer}>
      {children}
    </FloatingPanel>
  );
}

/**
 * ── Dialog ── modal, 440–560 wide, centred, radius 16, 32% scrim (DESIGN §10 overlay patterns).
 * Footer is a bg/subtle bar: put Cancel left of the main action. Destructive main actions use
 * `<Button variant="danger">` (red Primary).
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  width = 520,
  children,
  footer,
  showClose,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  width?: number;
  children?: ReactNode;
  footer?: ReactNode;
  /** Figma dialogs have no close icon (Cancel + Esc close them); shown by default only when there is no footer. */
  showClose?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  useOverlay(open, onClose, ref);
  if (!open) return null;
  const withClose = showClose ?? !footer;
  return (
    <div className={s.dialogScrim} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div ref={ref} className={s.dialog} style={{ width }} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className={s.dialogHeader}>
          <div className={s.dialogTitleBlock}>
            <h2 id={titleId} className="heading-lg text-primary">
              {title}
            </h2>
            {description && <p className="body-sm text-secondary">{description}</p>}
          </div>
          {withClose && <IconButton icon="close" aria-label="Close" onClick={onClose} />}
        </div>
        {children && <div className={s.dialogBody}>{children}</div>}
        {footer && <div className={s.dialogFooter}>{footer}</div>}
      </div>
    </div>
  );
}

/* ── Empty state ── for lists that can become empty after actions or filters */
export function EmptyState({ icon = 'check', title, body, action }: { icon?: IconName; title: string; body?: string; action?: ReactNode }) {
  return (
    <div className={s.empty}>
      <span className={s.emptyIcon}>
        <Icon name={icon} size={24} />
      </span>
      <p className="heading-md text-primary">{title}</p>
      {body && <p className="body-sm text-secondary">{body}</p>}
      {action}
    </div>
  );
}

/* ── Toast ── short confirmation with optional undo. Render near the root of a screen. */
export function Toast({
  message,
  action,
  onClose,
  tone = 'neutral',
}: {
  message: string;
  action?: { label: string; onClick: () => void };
  onClose: () => void;
  /** success = green check before the message (DESIGN §10 toasts, Figma 93:9560) */
  tone?: 'neutral' | 'success';
}) {
  useEffect(() => {
    const t = setTimeout(onClose, 6000);
    return () => clearTimeout(t);
  }, [onClose, message]);
  return (
    <div className={s.toast} role="status">
      {tone === 'success' && (
        <span className={s.toastIcon}>
          <Icon name="check" size={16} />
        </span>
      )}
      <span className="label-md">{message}</span>
      {action && (
        <button type="button" className={cx('label-sm', s.toastAction)} onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  );
}

/* ── Dot + label status ── */
export function DotStatus({ tone, children }: { tone: 'danger' | 'warning' | 'success' | 'info' | 'neutral'; children: ReactNode }) {
  return (
    <span className={s.dotStatus}>
      <span className={cx(s.dot, s[`dot_${tone}`])} aria-hidden="true" />
      <span className="body-sm text-secondary">{children}</span>
    </span>
  );
}

/* ── Segmented control ── bg/subtle track, active segment white with a border (F03 Overview / History /
 * Leave, F04 Day / Week / Month, F05 Courses / Activity). Items are either route links (`to`, rendered as a
 * <nav> with aria-current) or in-page tabs (`value` + `onChange`, rendered as a tablist with arrow keys). */
export type SegmentItem<T extends string> = { id: T; label: ReactNode; to?: To };

export function SegmentedControl<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: SegmentItem<T>[];
  value: T;
  onChange?: (id: T) => void;
  /** Accessible name of the group. */
  label: string;
  className?: string;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const asLinks = items.every((i) => i.to !== undefined);
  if (asLinks) {
    return (
      <nav className={cx(s.segmented, className)} aria-label={label}>
        {items.map((it) => (
          <Link key={it.id} to={it.to!} className={cx('label-md', s.segment, it.id === value && s.segmentActive)} aria-current={it.id === value ? 'page' : undefined}>
            {it.label}
          </Link>
        ))}
      </nav>
    );
  }
  const onKey = (e: ReactKeyboardEvent, i: number) => {
    const dir = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const next = (i + dir + items.length) % items.length;
    refs.current[next]?.focus();
    onChange?.(items[next].id);
  };
  return (
    <div role="tablist" aria-label={label} className={cx(s.segmented, className)}>
      {items.map((it, i) => {
        const active = it.id === value;
        return (
          <button
            key={it.id}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="tab"
            aria-selected={active}
            tabIndex={active ? 0 : -1}
            className={cx('label-md', s.segment, active && s.segmentActive)}
            onClick={() => onChange?.(it.id)}
            onKeyDown={(e) => onKey(e, i)}
          >
            {it.label}
          </button>
        );
      })}
    </div>
  );
}

/* ── Select field ── native <select> styled as the Figma "Select": md 36 / sm 32 high, radius 8,
 * chevron-down 16. Pass `options`, or <option> children. `active` marks a filter that is set. */
type SelectFieldProps<T extends string> = Omit<SelectHTMLAttributes<HTMLSelectElement>, 'value' | 'onChange' | 'size'> & {
  /** Accessible name (visually hidden). Wrap in your own <label> for a visible one. */
  label: string;
  value: T;
  onChange: (value: T) => void;
  options?: { value: T; label: string }[];
  size?: 'md' | 'sm';
  active?: boolean;
  className?: string;
};

export function SelectField<T extends string>({ label, value, onChange, options, size = 'md', active, className, children, ...rest }: SelectFieldProps<T>) {
  return (
    <span className={cx(s.select, size === 'sm' && s.selectSm, active && s.selectActive, className)}>
      <select className={cx('body-sm', s.selectField)} value={value} onChange={(e) => onChange(e.target.value as T)} aria-label={label} {...rest}>
        {options
          ? options.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))
          : children}
      </select>
      <span className={s.selectChevron} aria-hidden="true">
        <Icon name="chevron-down" size={16} />
      </span>
    </span>
  );
}

/* ── Back link ── chevron-left 16 + label/md, text/link. Sits above a page header. */
export function BackLink({ to, children, className }: { to: To; children: ReactNode; className?: string }) {
  return (
    <Link to={to} className={cx('label-md', s.backLink, className)}>
      <Icon name="chevron-left" size={16} />
      <span>{children}</span>
    </Link>
  );
}

/* ── KAI working ── simulated step progress while KAI drafts. Steps before `current` are done (check),
 * `current` is in progress, the rest wait. The caller owns the timer. Optional title above and source below. */
export function KaiWorking({ steps, current, title, source, className }: { steps: string[]; current: number; title?: ReactNode; source?: ReactNode; className?: string }) {
  return (
    <div className={cx(s.kaiWorking, className)} role="status" aria-live="polite">
      {title && (
        <p className={cx('label-md text-ai', s.kaiWorkingTitle)}>
          <Icon name="sparkles" size={14} />
          {title}
        </p>
      )}
      <ol className={s.kaiSteps}>
        {steps.map((label, i) => {
          const state = i < current ? 'done' : i === current ? 'now' : 'todo';
          return (
            <li key={label} className={cx('body-sm', state === 'todo' ? 'text-tertiary' : 'text-primary')}>
              <span className={cx(s.kaiStepDot, state === 'done' && s.kaiStepDone, state === 'now' && s.kaiStepNow)} aria-hidden="true">
                {state === 'done' && <Icon name="check" size={12} />}
              </span>
              {label}
              <span className="visually-hidden">{state === 'done' ? ' · done' : state === 'now' ? ' · in progress' : ' · waiting'}</span>
            </li>
          );
        })}
      </ol>
      {source && <p className="body-xs text-tertiary">{source}</p>}
    </div>
  );
}

/* ── KAI prompt bar (Figma 99:12087) ── replaces the prompt-chip row under a page header.
 * 44px ask input (sparkles, "Ask KAI about <topic>…", AI "Ask" button) + suggestion pills on bg/ai-subtle.
 * Pill icon: search = asks for an answer, edit (pencil) = creates a draft. Every pick goes to `onAsk`. */
export type KaiPrompt = string | { label: string; kind?: 'ask' | 'draft' };

const PROMPT_TOPICS: [string, string][] = [
  ['/courses', 'Courses'],
  ['/attendance', 'Attendance'],
  ['/timetable', 'Timetable'],
  ['/students', 'My Students'],
  ['/exams', 'Exams'],
  ['/internal-exam', 'Internal exam'],
  ['/interview', 'Interview'],
  ['/thesis', 'Thesis Management'],
  ['/payroll', 'Payroll'],
  ['/events', 'Events'],
  ['/support', 'Service & Support'],
];

const promptKind = (p: KaiPrompt) => (typeof p === 'string' ? (/^(draft|write|prepare|create)\b/i.test(p) ? 'draft' : 'ask') : (p.kind ?? 'ask'));
const promptLabel = (p: KaiPrompt) => (typeof p === 'string' ? p : p.label);

/**
 * In-page "Ask KAI about …" bar. Removed across the app (product decision, 30 Nov 2026): Ask KAI lives in the
 * floating pill and the top-bar command bar instead. Screens still pass their prompts, so this renders nothing.
 */
export function KaiPromptBar(props: { prompts: KaiPrompt[]; onAsk: (question: string) => void; topic?: string; className?: string }) {
  void props;
  return null;
}

/** Previous in-page prompt bar, kept for reference only. */
export function KaiPromptBarLegacy({
  prompts,
  onAsk,
  topic,
  className,
}: {
  prompts: KaiPrompt[];
  onAsk: (question: string) => void;
  /** "Ask KAI about <topic>…"; defaults to the current section's name */
  topic?: string;
  className?: string;
}) {
  const { pathname } = useLocation();
  const [q, setQ] = useState('');
  const inputId = useId();
  const name = topic ?? PROMPT_TOPICS.find(([p]) => pathname === p || pathname.startsWith(p + '/'))?.[1];
  const placeholder = name ? `Ask KAI about ${name}…` : 'Ask KAI…';
  return (
    <div className={cx(s.promptBar, className)} data-kai-area="">
      <form
        className={s.promptInput}
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          // Empty: move focus to the field instead of asking nothing
          if (!q.trim()) return document.getElementById(inputId)?.focus();
          onAsk(q.trim());
          setQ('');
        }}
      >
        <span className={s.promptInputIcon}>
          <Icon name="sparkles" size={16} />
        </span>
        <label htmlFor={inputId} className="visually-hidden">
          {placeholder}
        </label>
        <input id={inputId} className={cx('body-sm', s.promptField)} value={q} onChange={(e) => setQ(e.target.value)} placeholder={placeholder} />
        <button type="submit" className={cx('label-sm', s.promptAsk)}>
          <Icon name="send" size={16} />
          Ask
        </button>
      </form>
      {prompts.length > 0 && (
        <ul className={s.promptPills} aria-label="Suggested questions for KAI">
          {prompts.map((p) => {
            const label = promptLabel(p);
            const kind = promptKind(p);
            return (
              <li key={label}>
                <button type="button" className={cx('label-sm', s.promptPill)} onClick={() => onAsk(label)}>
                  <Icon name={kind === 'draft' ? 'edit' : 'search'} size={14} label={kind === 'draft' ? 'Draft:' : undefined} />
                  {label}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
