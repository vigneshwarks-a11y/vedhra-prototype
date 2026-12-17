import { useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import s from './DatePicker.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DOW = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];
const DOW_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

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
const monthKey = (y: number, m: number) => y * 12 + m;

/** Six Monday-first weeks covering the month (Figma shows trailing/leading days in text/tertiary). */
function monthGrid(year: number, month: number) {
  const first = new Date(year, month, 1);
  const start = new Date(first);
  start.setDate(1 - ((first.getDay() + 6) % 7));
  return Array.from({ length: 6 }, (_, w) =>
    Array.from({ length: 7 }, (_, i) => {
      const d = new Date(start);
      d.setDate(start.getDate() + w * 7 + i);
      return d;
    }),
  );
}

/** A quick pick above the grid. `value` applies that ISO date; `onSelect` runs a custom action instead (e.g. "Next week"). */
export type DatePreset = { label: string; value?: string; onSelect?: () => void; disabled?: boolean };

export type DatePickerProps = {
  /** ISO date (yyyy-mm-dd) currently applied */
  value: string;
  /** Called with the picked ISO date on Apply, Enter on the picked day, or a date preset */
  onApply: (isoDate: string) => void;
  /** ISO date of "today" (ring around the number, target of Clear) */
  today?: string;
  /** Earliest / latest pickable ISO dates (inclusive). Month navigation stops at their months. */
  min?: string;
  max?: string;
  /** Only these ISO dates can be picked (in addition to min/max) */
  selectable?: string[];
  /** ISO dates with a dot under the number */
  markedDates?: string[];
  /** Legend for the dots; hidden when omitted */
  markLegend?: string;
  /** Spoken after a marked day, e.g. "exam tasks" */
  markLabel?: string;
  /** Spoken after a day that cannot be picked */
  outsideLabel?: string;
  presets?: DatePreset[];
  /** Accessible name of the trigger, before the date ("Pick a date") */
  label?: string;
  /** Visible trigger content; defaults to dd/mm/yyyy */
  triggerText?: ReactNode;
  /** Small note in the footer (e.g. the allowed range) */
  footerNote?: ReactNode;
  /** "Clear" resets the pending day to `today`; pass null to hide it */
  clearLabel?: string | null;
  /** Which edge of the trigger the popover lines up with */
  align?: 'start' | 'end';
  className?: string;
};

/**
 * Date picker popover (Figma F06c 101:14316).
 * Click a day (or arrow keys + Enter) to pick, Apply to use it. Days outside min/max or `selectable` are shown in text/tertiary.
 * Esc or a click outside closes without changing anything.
 */
export function DatePicker({
  value,
  onApply,
  today,
  min,
  max,
  selectable,
  markedDates = [],
  markLegend,
  markLabel = 'marked',
  outsideLabel = 'not available',
  presets = [],
  label = 'Pick a date',
  triggerText,
  footerNote,
  clearLabel = 'Clear',
  align = 'end',
  className,
}: DatePickerProps) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(value);
  const [focusIso, setFocusIso] = useState(value);
  const [month, setMonth] = useState(() => ({ y: parse(value).getFullYear(), m: parse(value).getMonth() }));
  /** days = calendar grid; months = month + year chooser (click the "November 2026" title) */
  const [view, setView] = useState<'days' | 'months'>('days');
  const wrapRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const gridRef = useRef<HTMLTableElement>(null);
  const only = useMemo(() => (selectable ? new Set(selectable) : null), [selectable]);
  const marked = useMemo(() => new Set(markedDates), [markedDates]);
  const weeks = monthGrid(month.y, month.m);

  const canPick = (key: string) => (!only || only.has(key)) && (!min || key >= min) && (!max || key <= max);
  const minMonth = min ? monthKey(parse(min).getFullYear(), parse(min).getMonth()) : -Infinity;
  const maxMonth = max ? monthKey(parse(max).getFullYear(), parse(max).getMonth()) : Infinity;
  const cur = monthKey(month.y, month.m);

  const close = (refocus = true) => {
    setOpen(false);
    if (refocus) triggerRef.current?.focus();
  };
  const openPicker = () => {
    setPending(value);
    setFocusIso(value);
    setMonth({ y: parse(value).getFullYear(), m: parse(value).getMonth() });
    setView('days');
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  // Keep keyboard focus on the focused day (roving tabindex).
  useEffect(() => {
    if (!open || view !== 'days') return;
    gridRef.current?.querySelector<HTMLButtonElement>(`[data-iso="${focusIso}"]`)?.focus();
  }, [open, focusIso, month, view]);

  const moveFocus = (n: number) => {
    const next = addDays(focusIso, n);
    if ((min && next < min) || (max && next > max)) return;
    const d = parse(next);
    setMonth({ y: d.getFullYear(), m: d.getMonth() });
    setFocusIso(next);
  };
  const onGridKey = (e: KeyboardEvent) => {
    const map: Record<string, number> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 };
    if (e.key in map) {
      e.preventDefault();
      moveFocus(map[e.key]);
    } else if (e.key === 'Home') {
      e.preventDefault();
      moveFocus(-((parse(focusIso).getDay() + 6) % 7));
    } else if (e.key === 'End') {
      e.preventDefault();
      moveFocus(6 - ((parse(focusIso).getDay() + 6) % 7));
    }
  };

  const apply = (v = pending) => {
    onApply(v);
    close();
  };
  const [vy, vm, vd] = value.split('-');
  const shift = (n: number) => setMonth(({ y, m }) => ({ y: y + Math.floor((m + n) / 12), m: (((m + n) % 12) + 12) % 12 }));

  return (
    <div
      className={cx(s.wrap, className)}
      ref={wrapRef}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          e.stopPropagation();
          close();
        }
      }}
    >
      <button
        ref={triggerRef}
        type="button"
        className={s.trigger}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`${label}, ${parse(value).toDateString()}`}
        onClick={() => (open ? close(false) : openPicker())}
      >
        <span className={cx('body-sm text-primary tabular', s.triggerText)}>{triggerText ?? `${vd}/${vm}/${vy}`}</span>
        <Icon name="calendar" size={16} />
      </button>

      {open && (
        <div className={cx(s.popover, align === 'start' && s.alignStart)} role="dialog" aria-label="Choose a date">
          <div className={s.head}>
            <button
              type="button"
              className={cx('heading-sm text-primary', s.title)}
              aria-expanded={view === 'months'}
              aria-label={view === 'months' ? `Back to ${MONTHS[month.m]} ${month.y} days` : `Change month or year, ${MONTHS[month.m]} ${month.y}`}
              onClick={() => setView((v) => (v === 'days' ? 'months' : 'days'))}
            >
              <span aria-live="polite">{view === 'months' ? month.y : `${MONTHS[month.m]} ${month.y}`}</span>
              <span className={cx(s.titleChevron, view === 'months' && s.titleChevronUp)}>
                <Icon name="chevron-down" size={16} />
              </span>
            </button>
            {view === 'days' ? (
              <>
                <button type="button" className={s.nav} aria-label="Previous month" disabled={cur <= minMonth} onClick={() => shift(-1)}>
                  <Icon name="chevron-left" size={16} />
                </button>
                <button type="button" className={s.nav} aria-label="Next month" disabled={cur >= maxMonth} onClick={() => shift(1)}>
                  <Icon name="chevron-right" size={16} />
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className={s.nav}
                  aria-label="Previous year"
                  disabled={monthKey(month.y - 1, 11) < minMonth}
                  onClick={() => setMonth(({ y, m }) => ({ y: y - 1, m }))}
                >
                  <Icon name="chevron-left" size={16} />
                </button>
                <button
                  type="button"
                  className={s.nav}
                  aria-label="Next year"
                  disabled={monthKey(month.y + 1, 0) > maxMonth}
                  onClick={() => setMonth(({ y, m }) => ({ y: y + 1, m }))}
                >
                  <Icon name="chevron-right" size={16} />
                </button>
              </>
            )}
          </div>

          {view === 'months' && (
            <div className={s.months} role="group" aria-label={`Months in ${month.y}`}>
              {MONTHS.map((name, i) => {
                const k = monthKey(month.y, i);
                const out = k < minMonth || k > maxMonth;
                const active = i === month.m;
                const holdsValue = k === monthKey(Number(vy), Number(vm) - 1);
                return (
                  <button
                    key={name}
                    type="button"
                    disabled={out}
                    aria-pressed={active}
                    title={out ? 'Outside the allowed dates' : undefined}
                    className={cx('label-md', s.monthCell, active && s.monthActive, holdsValue && !active && s.monthHasValue)}
                    onClick={() => {
                      setMonth({ y: month.y, m: i });
                      setView('days');
                    }}
                  >
                    {name.slice(0, 3)}
                  </button>
                );
              })}
            </div>
          )}

          {view === 'days' && presets.length > 0 && (
            <div className={s.presets}>
              {presets.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  className={cx('label-sm', s.preset)}
                  disabled={p.disabled || (p.value !== undefined && !canPick(p.value))}
                  onClick={() => {
                    if (p.onSelect) {
                      p.onSelect();
                      close();
                    } else if (p.value) apply(p.value);
                  }}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          {view === 'days' && (
          <table ref={gridRef} className={s.grid} role="grid" aria-label={`${MONTHS[month.m]} ${month.y}`} onKeyDown={onGridKey}>
            <thead>
              <tr>
                {DOW.map((d, i) => (
                  <th key={d} scope="col" abbr={DOW_LONG[i]}>
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.map((w) => (
                <tr key={iso(w[0])}>
                  {w.map((d) => {
                    const key = iso(d);
                    const pickable = canPick(key);
                    const selected = key === pending;
                    const isToday = key === today;
                    const dot = marked.has(key);
                    const outsideMonth = d.getMonth() !== month.m;
                    return (
                      <td key={key} role="gridcell" aria-selected={selected}>
                        <button
                          type="button"
                          data-iso={key}
                          tabIndex={key === focusIso ? 0 : -1}
                          disabled={!pickable}
                          aria-current={isToday ? 'date' : undefined}
                          aria-label={`${d.getDate()} ${MONTHS[d.getMonth()]}${isToday ? ', today' : ''}${dot ? `, ${markLabel}` : ''}${pickable ? '' : `, ${outsideLabel}`}`}
                          className={cx('body-sm tabular', s.day, outsideMonth && s.otherMonth, selected && s.selected, isToday && s.today)}
                          onClick={() => {
                            setPending(key);
                            setFocusIso(key);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && pickable) {
                              e.preventDefault();
                              if (pending === key) apply(key);
                              else setPending(key);
                            }
                          }}
                        >
                          <span className={s.num}>{d.getDate()}</span>
                          <span className={cx(s.dot, dot && s.dotOn)} aria-hidden="true" />
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
          )}

          {markLegend && (
            <p className={s.legend}>
              <span className={s.legendDot} aria-hidden="true" />
              <span className="body-xs text-secondary">{markLegend}</span>
            </p>
          )}

          <div className={s.foot}>
            {clearLabel && today && (
              <button
                type="button"
                className={cx('label-md', s.clear)}
                onClick={() => {
                  setPending(today);
                  setFocusIso(today);
                  setMonth({ y: parse(today).getFullYear(), m: parse(today).getMonth() });
                }}
              >
                {clearLabel}
              </button>
            )}
            {footerNote && <p className={cx('body-xs', s.note)}>{footerNote}</p>}
            <Button size="sm" variant="primary" onClick={() => apply()} disabled={!canPick(pending)}>
              Apply
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
