import { DatePicker } from '@/components/DatePicker';
import { Icon } from '@/components/Icon';
import s from './kai.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

export type SlotOption<T = unknown> = { label: string; why: string; value?: T };

/**
 * KAI suggested times. 2–3 slot cards with a reason each (from timetables and calendars), plus
 * "Pick another date" on the shared calendar. Used by Service & Support, Timetable scheduling and others.
 * The person always chooses; KAI never books on its own.
 */
export function SlotPicker<T>({
  slots,
  picked,
  disabled,
  onPick,
  onPickDate,
  label,
  source,
  today = '2026-11-24',
  min = '2026-11-24',
  calendarLabel = 'Pick another date',
}: {
  slots: SlotOption<T>[];
  /** Label of the chosen slot; once set, the rest dim and the calendar hides. */
  picked?: string;
  disabled?: boolean;
  onPick: (slot: SlotOption<T>) => void;
  /** Omit to hide the calendar. Receives an ISO date and its short label ("Fri 28 Nov"). */
  onPickDate?: (iso: string, label: string) => void;
  /** Accessible name of the group, e.g. "Leave dates". */
  label: string;
  /** "From your timetable and leave record" (every KAI output shows its source). */
  source?: string;
  today?: string;
  min?: string;
  calendarLabel?: string;
}) {
  return (
    <div className={s.slots} role="group" aria-label={label}>
      {source && <p className="body-xs text-tertiary">{source}</p>}
      {slots.map((sl) => (
        <button
          key={sl.label}
          type="button"
          className={cx(s.slot, picked === sl.label && s.slotPicked)}
          disabled={!!picked || disabled}
          aria-pressed={picked === sl.label}
          onClick={() => onPick(sl)}
        >
          <Icon name="calendar" size={16} />
          <span className={s.slotText}>
            <span className="label-md">{sl.label}</span>
            <span className="body-xs text-secondary">{sl.why}</span>
          </span>
        </button>
      ))}
      {onPickDate && !picked && (
        <DatePicker
          label={calendarLabel}
          value={today}
          today={today}
          min={min}
          align="start"
          triggerText={calendarLabel}
          clearLabel={null}
          onApply={(iso) =>
            onPickDate(iso, new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', ''))
          }
        />
      )}
    </div>
  );
}
