import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from '@/components/Icon';
import { courseOrder, courses, rosterlessCourses, type CourseId } from '@/data/attendance.sample';
import s from './CourseSwitcher.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type Option = { id: string; label: string; meta: string; disabled: boolean };

const OPTIONS: Option[] = [
  ...courseOrder.map((id) => ({
    id,
    label: `${courses[id].name} (${courses[id].code})`,
    meta: `${courses[id].roster.length} students`,
    disabled: false,
  })),
  ...rosterlessCourses.map((c) => ({ id: c.code, label: `${c.name} (${c.code}) - no roster`, meta: c.meta, disabled: true })),
];

/**
 * Course switcher (Figma F03a 95:11760). A select-style button that opens a listbox menu.
 * Courses without a roster are listed but disabled. Keyboard: arrows move, Enter/Space picks, Esc closes.
 * Local because the shared SelectField is a native <select>, which cannot show the two-line items or the disabled reason.
 */
export function CourseSwitcher({ value, onChange }: { value: CourseId; onChange: (id: CourseId) => void }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  /** Keyboard navigation shows a ring on the active option; mouse use only shows hover (Figma F03a has no ring). */
  const [kbd, setKbd] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const baseId = useId();
  const current = OPTIONS.find((o) => o.id === value)!;

  useEffect(() => {
    if (!open) return;
    listRef.current?.focus({ preventScroll: true });
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const openMenu = () => {
    setActive(OPTIONS.findIndex((o) => o.id === value));
    setKbd(false);
    setOpen(true);
  };
  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };
  const pick = (o: Option) => {
    if (o.disabled) return;
    onChange(o.id as CourseId);
    close();
  };

  const onListKey = (e: KeyboardEvent) => {
    setKbd(true);
    if (e.key === 'ArrowDown') setActive((i) => Math.min(OPTIONS.length - 1, i + 1));
    else if (e.key === 'ArrowUp') setActive((i) => Math.max(0, i - 1));
    else if (e.key === 'Home') setActive(0);
    else if (e.key === 'End') setActive(OPTIONS.length - 1);
    else if (e.key === 'Enter' || e.key === ' ') pick(OPTIONS[active]);
    else if (e.key === 'Escape') close();
    else if (e.key === 'Tab') return setOpen(false);
    else return;
    e.preventDefault();
  };

  return (
    <div className={s.wrap} ref={wrapRef}>
      <button
        ref={triggerRef}
        type="button"
        className={cx('body-sm', s.trigger)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Course: ${current.label}`}
        onClick={() => (open ? close(false) : openMenu())}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            openMenu();
          }
        }}
      >
        {current.label}
        <span className={s.chevron} aria-hidden="true">
          <Icon name="chevron-down" size={16} />
        </span>
      </button>
      {open && (
        <ul
          ref={listRef}
          className={s.menu}
          role="listbox"
          tabIndex={-1}
          aria-label="Course"
          aria-activedescendant={`${baseId}-${active}`}
          onKeyDown={onListKey}
        >
          {OPTIONS.map((o, i) => (
            <li
              key={o.id}
              id={`${baseId}-${i}`}
              role="option"
              aria-selected={o.id === value}
              aria-disabled={o.disabled || undefined}
              className={cx(
                s.option,
                o.id === value && s.optionSelected,
                i === active && kbd && s.optionActive,
                o.disabled && s.optionDisabled,
              )}
              onMouseEnter={() => {
                setActive(i);
                setKbd(false);
              }}
              onClick={() => pick(o)}
            >
              <span className="label-md">{o.label}</span>
              <span className={cx('body-xs', s.meta)}>{o.meta}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
