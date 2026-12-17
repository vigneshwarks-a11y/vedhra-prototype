/**
 * Local helpers for the Courses screens (02, 03, 04, 06).
 * Shared Button / IconButton only accept registry icon names, so these wrap the same
 * styles with any verified Hugeicons glyph. Menu is a small keyboard-friendly popover.
 */
import { useEffect, useId, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import type { IconSvgElement } from '@hugeicons/react';
import { Icon, type IconName } from '@/components/Icon';
import { Tabs } from '@/components/controls';
import bs from '@/components/Button.module.css';
import ps from '@/components/primitives.module.css';
import s from './ui.module.css';

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type Glyph = IconName | IconSvgElement;

/* ── Button with any glyph ── */
type GlyphButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  variant?: 'primary' | 'secondary' | 'ai';
  size?: 'md' | 'sm';
  glyph?: Glyph;
  width?: number;
  children: ReactNode;
  to?: string;
};

export function GlyphButton({ variant = 'secondary', size = 'md', glyph, width, children, className, to, type = 'button', ...rest }: GlyphButtonProps) {
  const cls = cx(bs.button, bs[variant], bs[size], className);
  const content = (
    <>
      {glyph && <Icon name={glyph} size={16} />}
      <span className={bs.label}>{children}</span>
    </>
  );
  if (to) {
    return (
      <Link to={to} className={cls} style={width ? { width } : undefined}>
        {content}
      </Link>
    );
  }
  return (
    <button type={type} className={cls} style={width ? { width } : undefined} {...rest}>
      {content}
    </button>
  );
}

/* ── Icon-only button with any glyph. aria-label required. ── */
export function GlyphIconButton({
  glyph,
  className,
  iconSize = 20,
  type = 'button',
  ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & { glyph: Glyph; 'aria-label': string; iconSize?: 16 | 20 }) {
  return (
    <button type={type} className={cx(ps.iconButton, className)} {...rest}>
      <Icon name={glyph} size={iconSize} />
    </button>
  );
}

/* ── Menu ── popover list of actions. Esc / outside click closes, arrows move focus. */
export type MenuItem = {
  id: string;
  label: string;
  meta?: string;
  glyph?: Glyph;
  to?: string;
  onSelect?: () => void;
  selected?: boolean;
};

export function Menu({
  trigger,
  items,
  label,
  align = 'end',
  width = 240,
}: {
  trigger: (props: { onClick: () => void; 'aria-expanded': boolean; 'aria-haspopup': 'menu'; 'aria-controls': string }) => ReactNode;
  items: MenuItem[];
  label: string;
  align?: 'start' | 'end';
  width?: number;
}) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    list.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const onDown = (e: MouseEvent) => {
      if (root.current && !root.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const close = () => {
    setOpen(false);
    root.current?.querySelector<HTMLElement>('[aria-haspopup="menu"]')?.focus();
  };

  const onKey = (e: React.KeyboardEvent) => {
    const els = [...(list.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const i = els.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      close();
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      els[(i + 1) % els.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      els[(i - 1 + els.length) % els.length]?.focus();
    } else if (e.key === 'Tab') {
      setOpen(false);
    }
  };

  const pick = (it: MenuItem) => {
    setOpen(false);
    if (it.to) navigate(it.to);
    it.onSelect?.();
  };

  return (
    <div ref={root} className={s.menuRoot}>
      {trigger({ onClick: () => setOpen((o) => !o), 'aria-expanded': open, 'aria-haspopup': 'menu', 'aria-controls': id })}
      {open && (
        <ul ref={list} id={id} role="menu" aria-label={label} className={cx(s.menu, align === 'end' ? s.menuEnd : s.menuStart)} style={{ width }} onKeyDown={onKey}>
          {items.map((it) => (
            <li key={it.id} role="none">
              <button type="button" role="menuitem" tabIndex={-1} className={cx(s.menuItem, it.selected && s.menuItemSelected)} onClick={() => pick(it)}>
                {it.glyph && (
                  <span className={s.menuGlyph}>
                    <Icon name={it.glyph} size={16} />
                  </span>
                )}
                <span className={s.menuText}>
                  <span className="label-md text-primary">{it.label}</span>
                  {it.meta && <span className="body-xs text-tertiary">{it.meta}</span>}
                </span>
                {it.selected && (
                  <span className={s.menuCheck}>
                    <Icon name="check" size={16} />
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ── Course tabs (shared by Overview and Materials) ── */
export type CourseTab = 'overview' | 'materials' | 'students' | 'assessments' | 'doubts';

export function CourseTabs({ value, onChange, doubts }: { value: CourseTab; onChange: (t: CourseTab) => void; doubts: number }) {
  return (
    <Tabs<CourseTab>
      label="Course sections"
      value={value}
      onChange={onChange}
      items={[
        { id: 'overview', label: 'Overview' },
        { id: 'materials', label: 'Materials' },
        { id: 'students', label: 'Students' },
        { id: 'assessments', label: 'Assessments' },
        { id: 'doubts', label: 'Doubts', count: doubts },
      ]}
    />
  );
}

/** A spinner glyph for KAI "working" states. Decorative; pair with words. */
export function Spinner() {
  return <span className={s.spinner} aria-hidden="true" />;
}

export const nowHHMM = () => new Date().toTimeString().slice(0, 5);
