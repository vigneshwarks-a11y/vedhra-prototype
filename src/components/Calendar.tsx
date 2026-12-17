import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Icon } from '@/components/Icon';
import s from './Calendar.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const DOW_LONG = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const parse = (v: string) => {
  const [y, m, d] = v.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const addDays = (v: string, n: number) => {
  const d = parse(v);
  d.setDate(d.getDate() + n);
  return iso(d);
};

/** Sunday-first weeks covering the month; only as many rows as the month needs (5 or 6). */
function monthGrid(y: number, m: number) {
  const first = new Date(y, m, 1);
  const start = new Date(y, m, 1 - first.getDay());
  const days = new Date(y, m + 1, 0).getDate();
  const rows = Math.ceil((first.getDay() + days) / 7);
  return Array.from({ length: rows }, (_, w) => Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + w * 7 + i)));
}

export type CalendarProps = {
  /** Picked ISO date (yyyy-mm-dd), or '' for none */
  value: string;
  onChange: (isoDate: string) => void;
  /** ISO "today": bold, with a small dot */
  today?: string;
  /** Earliest / latest pickable ISO dates (inclusive) */
  min?: string;
  max?: string;
  /** Extra rule for days that can't be picked (shown struck through) */
  isDisabled?: (isoDate: string) => boolean;
  /** Month shown first when nothing is picked */
  initialMonth?: string;
  label?: string;
  className?: string;
};

/**
 * Inline month calendar (white theme). Unavailable days are struck through; the picked day is a dark rounded square.
 * Arrow keys move by day/week, Page Up/Down by month, Enter or Space picks.
 */
export function Calendar({ value, onChange, today, min, max, isDisabled, initialMonth, label = 'Choose a date', className }: CalendarProps) {
  const seed = value || initialMonth || today || iso(new Date());
  const [month, setMonth] = useState(() => ({ y: parse(seed).getFullYear(), m: parse(seed).getMonth() }));
  const [focusIso, setFocusIso] = useState(seed);
  const [kbd, setKbd] = useState(false);
  const gridRef = useRef<HTMLDivElement>(null);
  const weeks = monthGrid(month.y, month.m);

  const canPick = (k: string) => (!min || k >= min) && (!max || k <= max) && !isDisabled?.(k);
  const shift = (n: number) => setMonth(({ y, m }) => ({ y: y + Math.floor((m + n) / 12), m: (((m + n) % 12) + 12) % 12 }));
  const firstKey = iso(new Date(month.y, month.m, 1));
  const lastKey = iso(new Date(month.y, month.m + 1, 0));
  const prevOff = !!min && firstKey <= min;
  const nextOff = !!max && lastKey >= max;

  // Keep the focused day inside the shown month (roving tabindex target).
  const tabKey = focusIso >= firstKey && focusIso <= lastKey ? focusIso : value >= firstKey && value <= lastKey ? value : firstKey;

  useEffect(() => {
    if (kbd) gridRef.current?.querySelector<HTMLButtonElement>(`[data-iso="${focusIso}"]`)?.focus();
  }, [focusIso, month, kbd]);

  const move = (k: string) => {
    if ((min && k < min) || (max && k > max)) return;
    const d = parse(k);
    setMonth({ y: d.getFullYear(), m: d.getMonth() });
    setFocusIso(k);
    setKbd(true);
  };
  const onKey = (e: KeyboardEvent) => {
    const step: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in step) {
      e.preventDefault();
      move(addDays(tabKey, step[e.key]));
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault();
      const d = parse(tabKey);
      move(iso(new Date(d.getFullYear(), d.getMonth() + (e.key === 'PageUp' ? -1 : 1), Math.min(d.getDate(), 28))));
    }
  };

  return (
    <div className={cx(s.cal, className)} role="group" aria-label={label}>
      <div className={s.head}>
        <button type="button" className={s.nav} aria-label="Previous month" disabled={prevOff} onClick={() => shift(-1)}>
          <Icon name="chevron-left" size={20} />
        </button>
        <p className={s.title} aria-live="polite">
          {MONTHS[month.m]} {month.y}
        </p>
        <button type="button" className={s.nav} aria-label="Next month" disabled={nextOff} onClick={() => shift(1)}>
          <Icon name="chevron-right" size={20} />
        </button>
      </div>
      <div ref={gridRef} className={s.grid} role="grid" aria-label={`${MONTHS[month.m]} ${month.y}`} onKeyDown={onKey}>
        <div role="row" className={s.row}>
          {DOW.map((d, i) => (
            <span key={d} role="columnheader" aria-label={DOW_LONG[i]} className={s.dow}>
              {d}
            </span>
          ))}
        </div>
        {weeks.map((w) => (
          <div role="row" key={iso(w[0])} className={s.row}>
            {w.map((d) => {
              const k = iso(d);
              const ok = canPick(k);
              const picked = k === value;
              const outside = d.getMonth() !== month.m;
              return (
                <span role="gridcell" key={k} aria-selected={picked}>
                  <button
                    type="button"
                    data-iso={k}
                    tabIndex={k === tabKey ? 0 : -1}
                    disabled={!ok}
                    aria-current={k === today ? 'date' : undefined}
                    aria-label={`${DOW_LONG[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}${k === today ? ', today' : ''}${ok ? '' : ', not available'}`}
                    className={cx(s.day, outside && s.outside, !ok && s.off, picked && s.picked, k === today && s.today)}
                    onClick={() => {
                      onChange(k);
                      setFocusIso(k);
                      if (outside) setMonth({ y: d.getFullYear(), m: d.getMonth() });
                    }}
                  >
                    {d.getDate()}
                  </button>
                </span>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
