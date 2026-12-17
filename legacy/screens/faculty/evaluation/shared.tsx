import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import type { IconSvgElement } from '@hugeicons/react';
import { ArrowDown01Icon } from '@hugeicons/core-free-icons';
import { Icon, type IconName } from '@/components/Icon';
import b from '@/components/Button.module.css';
import s from './shared.module.css';

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/**
 * Local button that accepts any verified Hugeicons glyph (the shared Button only takes registry names).
 * Same styles as the shared Button.
 */
type GlyphButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  variant?: 'primary' | 'secondary' | 'ai';
  size?: 'md' | 'sm';
  glyph?: IconName | IconSvgElement;
  width?: number;
  children: ReactNode;
};

export function GlyphButton({ variant = 'secondary', size = 'md', glyph, width, children, className, type = 'button', style, ...rest }: GlyphButtonProps) {
  return (
    <button type={type} className={cx(b.button, b[variant], b[size], className)} style={width ? { width, ...style } : style} {...rest}>
      {glyph && <Icon name={glyph} size={16} />}
      <span className={b.label}>{children}</span>
    </button>
  );
}

/** "ASK KAI" label + prompt chips with sparkles (Figma prompt row on 13 Internal marks). */
export function KaiPromptRow({ prompts, onPick }: { prompts: string[]; onPick: (p: string) => void }) {
  return (
    <div className={s.promptRow} role="group" aria-label="Ask KAI">
      <span className="caption-overline text-tertiary">Ask KAI</span>
      {prompts.map((p) => (
        <button key={p} type="button" className={cx('label-sm', s.promptChip)} onClick={() => onPick(p)}>
          <Icon name="sparkles" size={12} />
          {p}
        </button>
      ))}
    </div>
  );
}

/** Dropdown filter button ("Any status", "All programs"). Single choice, closes on pick, Esc or outside click. */
export function SelectMenu<T extends string>({
  value,
  options,
  onChange,
  label,
  size = 'md',
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  /** Accessible name for the control, e.g. "Filter by status" */
  label: string;
  size?: 'md' | 'sm';
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const listId = useId();
  const current = options.find((o) => o.value === value);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={s.select} ref={ref}>
      <button
        type="button"
        className={cx(b.button, b.secondary, b[size])}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${label}: ${current?.label ?? ''}`}
        onClick={() => setOpen((o) => !o)}
      >
        <Icon name={ArrowDown01Icon} size={16} />
        <span className={b.label}>{current?.label}</span>
      </button>
      {open && (
        <ul id={listId} role="listbox" aria-label={label} className={s.menu}>
          {options.map((o) => (
            <li key={o.value}>
              <button
                type="button"
                role="option"
                aria-selected={o.value === value}
                className={cx('body-sm', s.menuItem)}
                onClick={() => {
                  onChange(o.value);
                  setOpen(false);
                }}
              >
                <span>{o.label}</span>
                {o.value === value && <Icon name="check" size={14} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** KAI source line used inside KAI blocks. */
export function KaiSource({ children }: { children: ReactNode }) {
  return (
    <span className={s.kaiSource}>
      <span className="text-ai">
        <Icon name="sparkles" size={14} />
      </span>
      <span className="caption-overline text-ai">KAI</span>
      <span className="body-xs text-tertiary">{children}</span>
    </span>
  );
}

export const nowHHMM = () => new Date().toTimeString().slice(0, 5);
