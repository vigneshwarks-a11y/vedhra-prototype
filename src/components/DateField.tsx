import { useEffect, useId, useRef, useState } from 'react';
import { Calendar } from './Calendar';
import { Icon } from './Icon';
import d from './DateField.module.css';

/** "2026-12-17" → "Thu 17 Dec 2026" */
const pretty = (v: string) => {
  const t = new Date(`${v}T00:00`);
  return Number.isNaN(t.getTime()) ? v : t.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
};

/**
 * A date input that looks like the other fields and opens the white <Calendar> in a popover when clicked.
 * Picking a day closes it; Escape or a click outside closes it too. Same value format as <input type=date>.
 */
export function DateField({ label = 'Date', value, onChange, today, min, max, isDisabled, placeholder = 'Select a date' }: { label?: string; value: string; onChange: (iso: string) => void; today?: string; min?: string; max?: string; isDisabled?: (iso: string) => boolean; placeholder?: string }) {
  const [open, setOpen] = useState(false);
  /** Open upward when there isn't room below (e.g. near a pinned chat composer) */
  const [up, setUp] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const popId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrap.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btn.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={d.wrap} ref={wrap}>
      <span className="label-sm text-secondary">{label}</span>
      <button
        ref={btn}
        type="button"
        className={`body-sm ${d.field} ${open ? d.fieldOpen : ''}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? popId : undefined}
        aria-label={`${label}: ${value ? pretty(value) : 'not set'}`}
        onClick={() => {
          const r = wrap.current?.getBoundingClientRect();
          setUp(!!r && window.innerHeight - r.bottom < 460 && r.top > 420);
          setOpen((o) => !o);
        }}
      >
        <span className={value ? 'text-primary' : 'text-tertiary'}>{value ? pretty(value) : placeholder}</span>
        <Icon name="calendar" size={16} />
      </button>
      {open && (
        <div id={popId} role="dialog" aria-label={label} className={`${d.pop} ${up ? d.popUp : ''}`}>
          <Calendar
            label={label}
            value={value}
            today={today}
            min={min}
            max={max}
            isDisabled={isDisabled}
            onChange={(v) => {
              onChange(v);
              setOpen(false);
              btn.current?.focus();
            }}
          />
        </div>
      )}
    </div>
  );
}
