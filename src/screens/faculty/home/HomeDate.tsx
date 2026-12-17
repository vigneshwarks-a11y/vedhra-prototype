import { useEffect, useRef, useState } from 'react';
import { InformationCircleIcon } from '@hugeicons/core-free-icons';
import { DatePicker } from '@/components/DatePicker';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/primitives';
import type { Phase } from '@/layout/PortalContext';
import { HOME_TODAY, LIVE_UPDATED, SEMESTER, STAT_DEFINITIONS } from '@/data/homeDate.sample';
import { addDays, iso, parseIso, shortDay } from '../timetable/schedule';
import { TODAY, asOfDate, relation } from './dateScope';
import s from './HomeDate.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/* ── Scope label: says what time frame a card's numbers belong to ── */
export type Scope = 'day' | 'term' | 'live';

export function ScopeLabel({ scope, date }: { scope: Scope; date?: Date }) {
  const text =
    scope === 'day' ? 'Selected day' : scope === 'live' ? `Live · updated ${LIVE_UPDATED}` : `Term to date · as of ${date ? shortDay(asOfDate(date)) : ''}${date && relation(date) === 'future' ? ' (today)' : ''}`;
  return <span className={cx('body-xs text-tertiary', s.scope)}>{text}</span>;
}

/* ── Header date control: ‹ [Today · Tue 24 Nov 📅] › with a popover calendar ── */
export function DateControl({ value, onChange }: { value: Date; onChange: (key: string) => void }) {
  const key = iso(value);
  const prev = addDays(value, -1);
  const next = addDays(value, 1);
  const canPrev = iso(prev) >= SEMESTER.start;
  const canNext = iso(next) <= SEMESTER.end;
  const isToday = key === HOME_TODAY;
  return (
    <div className={s.dateControl} role="group" aria-label="Home date">
      <IconButton
        icon="chevron-left"
        iconSize={16}
        appearance="secondary"
        className={s.stepButton}
        aria-label={canPrev ? `Previous day, ${shortDay(prev)}` : 'Previous day, not available before the semester starts'}
        disabled={!canPrev}
        onClick={() => onChange(iso(prev))}
      />
      <DatePicker
        value={key}
        today={HOME_TODAY}
        min={SEMESTER.start}
        max={SEMESTER.end}
        onApply={onChange}
        label="Show Home for a date"
        outsideLabel="outside this semester"
        triggerText={
          isToday ? (
            <>
              <span>Today</span>
              <span className={s.triggerToday}>· {shortDay(value)}</span>
            </>
          ) : (
            shortDay(value)
          )
        }
        presets={[
          { label: 'Today', value: HOME_TODAY },
          { label: 'Yesterday', value: iso(addDays(TODAY, -1)) },
          { label: 'Tomorrow', value: iso(addDays(TODAY, 1)) },
        ]}
        clearLabel={null}
        footerNote={`Semester: ${SEMESTER.label}`}
      />
      <IconButton
        icon="chevron-right"
        iconSize={16}
        appearance="secondary"
        className={s.stepButton}
        aria-label={canNext ? `Next day, ${shortDay(next)}` : 'Next day, not available after the semester ends'}
        disabled={!canNext}
        onClick={() => onChange(iso(next))}
      />
    </div>
  );
}

/* ── Non-today banner under the header (neutral note: the shared info Alert uses the KAI sparkles icon) ── */
export function ViewingBanner({ date, onToday }: { date: Date; onToday: () => void }) {
  return (
    <div className={s.banner} role="status">
      <Icon name="calendar" size={16} />
      <p className="body-sm text-primary">Viewing {shortDay(date)}. Live items still show today.</p>
      <button type="button" className={cx('label-sm', s.bannerLink)} onClick={onToday}>
        Back to today
      </button>
    </div>
  );
}

/* ── Row above the summary strip: scope + "About this data" popover ── */
export function StripMeta({ phase, date }: { phase: Phase; date: Date }) {
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    panel.current?.focus();
    const onDown = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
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
    <div className={s.stripMeta}>
      <ScopeLabel scope="term" date={date} />
      <div className={s.aboutWrap} ref={wrap}>
        <button ref={button} type="button" className={cx('label-sm', s.aboutButton)} aria-expanded={open} aria-haspopup="dialog" aria-controls="about-data" onClick={() => setOpen((v) => !v)}>
          <Icon name={InformationCircleIcon} size={14} />
          About this data
        </button>
        {open && (
          <div id="about-data" ref={panel} tabIndex={-1} className={s.about} role="dialog" aria-labelledby="about-data-title">
            <div className={s.aboutHead}>
              <div>
                <p id="about-data-title" className="heading-sm text-primary">
                  About this data
                </p>
                <p className="body-xs text-secondary">What each number means, where it comes from and when it refreshes.</p>
              </div>
              <IconButton
                icon="close"
                iconSize={16}
                className={s.aboutClose}
                aria-label="Close About this data"
                onClick={() => {
                  setOpen(false);
                  button.current?.focus();
                }}
              />
            </div>
            <dl className={s.aboutList}>
              {STAT_DEFINITIONS[phase].map((d) => (
                <div key={d.label}>
                  <dt className="label-md text-primary">{d.label}</dt>
                  <dd className="body-sm text-secondary">{d.meaning}</dd>
                  <dd className="body-xs text-tertiary">
                    Source: {d.source} · Refreshes: {d.refresh}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="body-xs text-tertiary">Term to date runs from {shortDay(parseIso(SEMESTER.start)!)} to the selected date. Future dates show today’s numbers.</p>
          </div>
        )}
      </div>
    </div>
  );
}
