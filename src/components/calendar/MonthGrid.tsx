import type { ReactNode } from 'react';
import { dateOf, monthWeeks, weekNo } from './calDate';
import { EventLine, type CalTone } from './EventLine';
import s from './calendar.module.css';

export type MonthLine = { id: string; title: string; tone?: CalTone; tooltip?: string; onClick?: () => void; dashed?: boolean };
const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type Props = {
  year: number;
  /** 0-based month */
  month: number;
  today?: string;
  picked?: string | null;
  onPick?: (iso: string) => void;
  /** Lines to show in a day's cell */
  linesOn: (iso: string) => MonthLine[];
  /** Lines before "+N more" (default 3) */
  maxLines?: number;
  /** Date number is a link-like button; defaults to onPick */
  dateLabel?: (iso: string, count: number) => string;
  /** Show the item count top-right (default true) */
  showCount?: boolean;
  /** Replace the count with custom top-right content (e.g. an attendance %) */
  cornerOn?: (iso: string) => ReactNode;
  weekNumbers?: boolean;
  /** Rows share the parent's height (parent must have a fixed height) */
  fit?: boolean;
  ariaLabel: string;
  /** Click "+N more" (default: pick the day) */
  onMore?: (iso: string) => void;
  /** Mark non-working days (e.g. holidays) with the shaded background */
  shadeDay?: (iso: string) => boolean;
  className?: string;
};

/**
 * The one month calendar: bordered container, MON…SUN header, W## column, thin 1px grid lines, shaded out-of-month cells,
 * today = tinted cell with the date in a dark filled circle, plain EventLines with a straight 3px bar, "+N more".
 */
export function MonthGrid({ year, month, today, picked, onPick, linesOn, maxLines = 3, dateLabel, showCount = true, cornerOn, weekNumbers = true, fit, ariaLabel, onMore, shadeDay, className }: Props) {
  const weeks = monthWeeks(year, month);
  return (
    <div className={cx(s.month, !weekNumbers && s.noWeek, fit && s.fit, className)} role="grid" aria-label={ariaLabel}>
      <div className={s.monthHead} role="row">
        {weekNumbers && <span className={s.weekCol} aria-hidden="true" />}
        {WD.map((d) => (
          <span key={d} role="columnheader" className={cx('caption-overline', d === 'Sat' || d === 'Sun' ? 'text-tertiary' : 'text-secondary')}>
            {d}
          </span>
        ))}
      </div>
      {weeks.map((w, i) => {
        const firstIso = w.find(Boolean) as string;
        return (
          <div key={i} className={s.monthRow} role="row">
            {weekNumbers && <span className={cx('caption-overline text-tertiary', s.weekCol)}>W{weekNo(firstIso)}</span>}
            {w.map((iso, j) => {
              if (!iso) return <span key={j} className={cx(s.cell, s.cellOut)} role="gridcell" />;
              const lines = linesOn(iso);
              const isToday = iso === today;
              const more = lines.length - maxLines;
              return (
                <div key={iso} role="gridcell" className={cx(s.cell, shadeDay?.(iso) && s.cellOut, isToday && s.cellToday, picked === iso && s.cellPicked)}>
                  <button
                    type="button"
                    className={s.cellDate}
                    aria-label={dateLabel ? dateLabel(iso, lines.length) : `${dateOf(iso).toDateString()} · ${lines.length} ${lines.length === 1 ? 'item' : 'items'}`}
                    aria-pressed={picked === iso}
                    onClick={() => onPick?.(iso)}
                  >
                    <span className={cx('label-sm tabular', s.num)}>{dateOf(iso).getDate()}</span>
                    {cornerOn ? cornerOn(iso) : showCount && lines.length > 0 && <span className="body-xs text-tertiary tabular">{lines.length}</span>}
                  </button>
                  {lines.slice(0, maxLines).map((e) => (
                    <EventLine key={e.id} tone={e.tone} onClick={e.onClick} title={e.tooltip ?? e.title} dashed={e.dashed}>
                      {e.title}
                    </EventLine>
                  ))}
                  {more > 0 && (
                    <button type="button" className={cx('label-sm text-link', s.more)} onClick={() => (onMore ?? onPick)?.(iso)}>
                      +{more} more
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
