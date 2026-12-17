import type { ReactNode } from 'react';
import s from './calendar.module.css';

export type DayColumn = { key: string; weekday: string; num?: number | string; today?: boolean; weekend?: boolean; right?: ReactNode; body: ReactNode };
const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/** Week (or day) as columns in the month-grid language: one bordered container, thin dividers, uppercase weekday, today = tinted column with a dark date circle. Fill `body` with EventLines. */
export function DayColumns({ cols, ariaLabel, minCol = 0 }: { cols: DayColumn[]; ariaLabel: string; minCol?: number }) {
  return (
    <div className={s.weekWrap} style={{ gridTemplateColumns: `repeat(${cols.length}, minmax(${minCol}px, 1fr))` }} role="group" aria-label={ariaLabel}>
      {cols.map((c) => (
        <div key={c.key} className={cx(s.weekCol2, c.today && s.weekColToday)}>
          <div className={s.weekColHead}>
            <span className={cx('caption-overline', c.weekend ? 'text-tertiary' : 'text-secondary')}>{c.weekday}</span>
            {c.num !== undefined && <span className={cx('label-sm tabular', s.weekNum)}>{c.num}</span>}
            {c.right}
          </div>
          <div className={s.weekColBody}>{c.body}</div>
        </div>
      ))}
    </div>
  );
}
