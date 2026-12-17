import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Calendar } from '@/components/Calendar';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { KaiWorking, SegmentedControl } from '@/components/controls';
import type { TimetableEvent } from '@/data/timetable.sample';
import type { CalTone } from '@/components/calendar/EventLine';
import { iso, parseDmy, parseIso, sameDay, toDmy } from './schedule';
import s from './Timetable.module.css';

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

export type View = 'day' | 'week' | 'month' | 'agenda';

/* ── Event card (DESIGN §7: pastel fill, inset 3px accent bar, hue-tinted title and time) ── */
export function EventCard({ event, size = 'sm', onOpen }: { event: TimetableEvent; size?: 'sm' | 'lg'; onOpen: (e: TimetableEvent) => void }) {
  return (
    <button
      type="button"
      className={cx(s.event, s[`cat_${event.category}`], size === 'lg' && s.eventLg)}
      onClick={() => onOpen(event)}
      aria-label={`${event.title}, ${event.start} to ${event.end}, ${event.place}. Show details`}
    >
      <span className={s.eventBody}>
        <span className={cx('label-sm tabular', s.eventTime)}>
          <Icon name="clock" size={14} />
          {event.start} – {event.end}
        </span>
        <span className={cx(size === 'lg' ? 'heading-md' : 'label-md', s.eventTitle)}>{event.title}</span>
        <span className={cx('body-xs text-secondary', s.eventPlace)}>
          <Icon name="location" size={14} />
          {event.place}
          {event.local && <span className="text-tertiary"> · added by you (local)</span>}
        </span>
        {event.changed && (
          <span className={s.changedChip}>
            <Badge tone="warning">Changed</Badge>
          </span>
        )}
        {size === 'sm' && event.prepReady && (
          <span className={s.prepChip}>
            <Icon name="sparkles" size={12} />
            <span className="label-sm">Prep brief ready</span>
          </span>
        )}
        {size === 'lg' && event.kaiNote && <InlineKaiNote text={event.kaiNote.text} source={event.kaiNote.source} />}
      </span>
    </button>
  );
}

/** KAI note built from spans, for use inside the event-card <button> (the shared KaiNote is block content). */
function InlineKaiNote({ text, source }: { text: ReactNode; source: string }) {
  return (
    <span className={s.kaiNote}>
      <span className="text-ai">
        <Icon name="sparkles" size={14} />
      </span>
      <span className={s.kaiNoteText}>
        <span className="body-xs text-primary">{text}</span>
        <span className="body-xs text-tertiary">{source}</span>
      </span>
    </span>
  );
}

/** Simulated KAI progress (shared KaiWorking list): steps tick over on a timer, then onDone fires. */
export function TimedKaiWorking({ steps, onDone }: { steps: string[]; onDone: () => void }) {
  const [i, setI] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  useEffect(() => {
    if (i >= steps.length) {
      done.current();
      return;
    }
    const t = setTimeout(() => setI((n) => n + 1), 600);
    return () => clearTimeout(t);
  }, [i, steps.length]);
  return <KaiWorking steps={steps} current={i} />;
}

/* ── Date field (dd/mm/yyyy text + product calendar popover behind the calendar icon) ── */
function DateField({ value, onChange, showIcon }: { value: Date; onChange: (d: Date) => void; showIcon: boolean }) {
  const [text, setText] = useState(toDmy(value));
  const [error, setError] = useState(false);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const errId = useId();
  useEffect(() => {
    setText(toDmy(value));
    setError(false);
  }, [value]);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  const commit = () => {
    const d = parseDmy(text);
    if (!d) return setError(true);
    setError(false);
    if (!sameDay(d, value)) onChange(d);
  };
  return (
    <div className={s.dateFieldWrap} ref={wrapRef}>
      <div className={cx(s.dateField, error && s.dateFieldError)}>
        <input
          className={cx('body-sm tabular', s.dateInput)}
          value={text}
          aria-label="Go to date, dd/mm/yyyy"
          aria-invalid={error || undefined}
          aria-describedby={error ? errId : undefined}
          onChange={(e) => setText(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && commit()}
        />
        {showIcon && (
          <button type="button" className={s.dateIconBtn} aria-label="Pick a date" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
            <Icon name="calendar" size={16} />
          </button>
        )}
        {open && (
          <div className={s.datePop}>
            <Calendar
              label="Go to date"
              value={iso(value)}
              onChange={(v) => {
                const d = parseIso(v);
                if (d) onChange(d);
                setOpen(false);
              }}
            />
          </div>
        )}
      </div>
      {error && (
        <span id={errId} role="alert" className={cx('body-xs', s.dateError)}>
          Use a real date as dd/mm/yyyy
        </span>
      )}
    </div>
  );
}

/* ── Date toolbar: title, prev / today / next, date input, Day · Week · Month ── */
export function DateToolbar({ view, title, date, onDate, onStep, onToday }: { view: View; title: string; date: Date; onDate: (d: Date) => void; onStep: (dir: -1 | 1) => void; onToday: () => void }) {
  const unit = view === 'day' ? 'day' : view === 'week' ? 'week' : 'month';
  const search = `?date=${iso(date)}`;
  const views: { id: View; label: string; to: string }[] = [
    { id: 'day', label: 'Day', to: '/timetable/day' },
    { id: 'week', label: 'Week', to: '/timetable' },
    { id: 'month', label: 'Month', to: '/timetable/month' },
    { id: 'agenda', label: 'Agenda', to: '/timetable/agenda' },
  ];
  return (
    <section className={s.toolbar} aria-label="Dates">
      <div className={s.toolbarMain}>
        <h2 className="heading-lg text-primary" aria-live="polite">
          {title}
        </h2>
        <div className={s.toolbarNav}>
          <button type="button" className={s.navBtn} aria-label={`Previous ${unit}`} onClick={() => onStep(-1)}>
            <Icon name="chevron-left" size={16} />
          </button>
          <Button onClick={onToday}>Today</Button>
          <button type="button" className={s.navBtn} aria-label={`Next ${unit}`} onClick={() => onStep(1)}>
            <Icon name="chevron-right" size={16} />
          </button>
        </div>
      </div>
      <DateField value={date} onChange={onDate} showIcon={view === 'week'} />
      <SegmentedControl label="Calendar view" value={view} items={views.map((v) => ({ id: v.id, label: v.label, to: { pathname: v.to, search } }))} />
    </section>
  );
}

/** Bar colour by kind of event, shared by the week cards, day cards and month lines. */
export const CAT_TONE: Record<TimetableEvent['category'], CalTone> = { teaching: 'info', meeting: 'warning', office: 'success', personal: 'muted' };
export const CAT_LEGEND: { id: TimetableEvent['category']; label: string; tone: CalTone }[] = [
  { id: 'teaching', label: 'Class', tone: 'info' },
  { id: 'meeting', label: 'Meeting', tone: 'warning' },
  { id: 'office', label: 'Office hours', tone: 'success' },
  { id: 'personal', label: 'Your block', tone: 'muted' },
];
