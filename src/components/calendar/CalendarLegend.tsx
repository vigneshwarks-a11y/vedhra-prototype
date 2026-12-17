import { Checkbox } from '@/components/Checkbox';
import { Card } from '@/components/composites';
import { TONE_VAR, type CalTone } from './EventLine';
import s from './calendar.module.css';

export type LegendItem = { id: string; label: string; tone: CalTone; count?: number };
const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type Props = {
  items: LegendItem[];
  title?: string;
  /** Ids switched off. Omit (with onToggle) for a read-only legend of dots and counts. */
  hidden?: Set<string>;
  onToggle?: (id: string) => void;
  onShowAll?: () => void;
};

/** The "Calendars" card: coloured dot + label + count, with a checkbox filter and Show all when it is interactive. */
export function CalendarLegend({ items, title = 'Calendars', hidden, onToggle, onShowAll }: Props) {
  const interactive = !!onToggle;
  return (
    <Card>
      <div className={s.legend}>
        <div className={s.legendHead}>
          <h2 className="heading-sm text-primary">{title}</h2>
          {interactive && onShowAll && (
            <button type="button" className={cx('label-sm', s.linkBtn)} disabled={!hidden || hidden.size === 0} onClick={onShowAll}>
              Show all
            </button>
          )}
        </div>
        <ul className={s.legendList}>
          {items.map((c) => (
            <li key={c.id}>
              <label className={cx(s.legendItem, !interactive && s.legendStatic)}>
                {interactive && <Checkbox aria-label={`Show ${c.label}`} checked={!hidden?.has(c.id)} onChange={() => onToggle?.(c.id)} />}
                <span className={s.dot} style={{ background: TONE_VAR[c.tone] }} aria-hidden="true" />
                <span className="body-sm text-primary">{c.label}</span>
                {c.count !== undefined && <span className="body-xs text-tertiary tabular">{c.count}</span>}
              </label>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}
