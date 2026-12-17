import { useState } from 'react';
import { GRADES, type Distribution, type Grade } from '@/data/exams.sample';
import t from '@/components/table.module.css';
import { cx } from './shared';
import s from './GradeChart.module.css';

const PLOT = 132; // tallest bar, px

/**
 * Single-series bar chart: students per grade. One hue (bg/brand); the grade KAI flagged
 * uses status/warning and says so in words. Every bar carries its count as text; hover or
 * focus shows a tooltip; a table view is one click away.
 */
export function GradeChart({ data }: { data: Distribution }) {
  const [hover, setHover] = useState<Grade | null>(null);
  const [asTable, setAsTable] = useState(false);
  const max = Math.max(1, ...GRADES.map((g) => data.counts[g]));
  const total = GRADES.reduce((n, g) => n + data.counts[g], 0);
  const flagged = data.flag?.grade;

  return (
    <div className={s.root}>
      <div className={s.toolbar}>
        {flagged && (
          <span className={s.legend}>
            <span className={s.swatch} aria-hidden="true" />
            <span className="body-xs text-secondary">Grade {flagged} · flagged by KAI</span>
          </span>
        )}
        <span className="body-xs text-tertiary tabular">{total} students</span>
        <button type="button" className={cx('label-sm', s.toggle)} aria-pressed={asTable} onClick={() => setAsTable((v) => !v)}>
          {asTable ? 'Show chart' : 'Show as table'}
        </button>
      </div>

      {asTable ? (
        <div className={t.wrap}>
          <table className={t.table}>
            <caption className="visually-hidden">Students per grade, {data.course}</caption>
            <thead>
              <tr>
                <th scope="col">Grade</th>
                <th scope="col" className={t.num}>Students</th>
                <th scope="col" className={t.num}>Share</th>
              </tr>
            </thead>
            <tbody>
              {GRADES.map((g) => (
                <tr key={g}>
                  <th scope="row" className="label-md">
                    {g}
                    {g === flagged && <span className="body-xs text-tertiary"> · flagged</span>}
                  </th>
                  <td className={t.num}>{data.counts[g]}</td>
                  <td className={t.num}>{total ? Math.round((data.counts[g] / total) * 100) : 0}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className={s.plot} role="list" aria-label={`Students per grade, ${data.course}`}>
          {GRADES.map((g) => {
            const n = data.counts[g];
            const h = n === 0 ? 2 : Math.round((n / max) * PLOT);
            const label = `Grade ${g}: ${n} ${n === 1 ? 'student' : 'students'}${g === flagged ? ', flagged by KAI' : ''}`;
            return (
              <div
                key={g}
                role="listitem"
                tabIndex={0}
                aria-label={label}
                className={s.col}
                onMouseEnter={() => setHover(g)}
                onMouseLeave={() => setHover(null)}
                onFocus={() => setHover(g)}
                onBlur={() => setHover(null)}
              >
                {hover === g && (
                  <span className={cx('body-xs', s.tooltip)} role="tooltip">
                    <strong className="label-sm">Grade {g}</strong> · {n} of {total} · {total ? Math.round((n / total) * 100) : 0}%
                  </span>
                )}
                <span className="label-sm text-primary tabular" aria-hidden="true">
                  {n}
                </span>
                <span
                  className={cx(s.bar, n === 0 && s.barEmpty, g === flagged && n > 0 && s.barFlag, hover === g && s.barHover)}
                  style={{ height: h }}
                  aria-hidden="true"
                />
              </div>
            );
          })}
        </div>
      )}
      {!asTable && (
        <div className={s.axis} aria-hidden="true">
          {GRADES.map((g) => (
            <span key={g} className="body-sm text-secondary">
              {g}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}
