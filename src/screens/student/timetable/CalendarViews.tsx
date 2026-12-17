import { useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Card, CardHeader } from '@/components/composites';
import { InfoTip } from '@/components/InfoTip';
import { InlinePanel } from '@/components/InlinePanel';
import { IconButton } from '@/components/primitives';
import { setKaiStatus } from '@/layout/askKai/kaiStatus';
import { CAL_TODAY, CATEGORIES, calEvents, dateOf, monthLabel, monthWeeks, relDay, shortDay, weekNo, type CalCategory, type CalEvent } from './calendarEvents';
import s from './timetable.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const CAT_CLASS: Record<CalCategory, string | undefined> = {
  Session: undefined,
  Quiz: s.catQuiz,
  Assignment: s.catAssignment,
  'Forum closes': s.catForum,
  Exam: s.catExam,
  Meeting: s.catMeeting,
};
const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * The reference LMS Calendar, inside Timetable: Month and Agenda views over sessions and every dated deadline, with
 * the Calendars filter (Session · Quiz · Assignment · Forum closes · Exam · Meeting, with counts), Next 7 days (or
 * the selected date) and an event dialog. Exam events offer "Preview exam-day mode" (Ask KAI paused).
 */
export function useCalendar() {
  const [hidden, setHidden] = useState<Set<CalCategory>>(new Set());
  const [cursor, setCursor] = useState(() => {
    const d = dateOf(CAL_TODAY);
    return { y: d.getFullYear(), m: d.getMonth() };
  });
  const [picked, setPicked] = useState<string | null>(null);
  const [open, setOpen] = useState<CalEvent | null>(null);
  const shown = useMemo(() => calEvents.filter((e) => !hidden.has(e.cat)), [hidden]);
  return { hidden, setHidden, cursor, setCursor, picked, setPicked, open, setOpen, shown };
}
export type CalendarState = ReturnType<typeof useCalendar>;

/** ← Today → and the month or agenda range label. */
export function CalendarNav({ cal, view }: { cal: CalendarState; view: 'month' | 'agenda' }) {
  const { cursor, setCursor } = cal;
  const step = (n: number) => setCursor(({ y, m }) => ({ y: m + n < 0 ? y - 1 : m + n > 11 ? y + 1 : y, m: (m + n + 12) % 12 }));
  const inMonth = (e: CalEvent) => dateOf(e.iso).getFullYear() === cursor.y && dateOf(e.iso).getMonth() === cursor.m;
  const week = cal.shown.filter((e) => e.iso >= CAL_TODAY && e.iso <= addDays(CAL_TODAY, 6));
  const deadlines = week.filter((e) => e.cat !== 'Session' && e.cat !== 'Meeting').length;
  const sessions = week.filter((e) => e.cat === 'Session').length;
  return (
    <div className={s.calNav}>
      <div className={s.calNavText}>
        <h2 className="heading-md text-primary">{monthLabel(cursor.y, cursor.m)}</h2>
        <p className="body-sm text-secondary">
          {view === 'agenda' ? `${cal.shown.filter(inMonth).length} items this month · ` : ''}
          {deadlines} {deadlines === 1 ? 'deadline' : 'deadlines'} and {sessions} {sessions === 1 ? 'session' : 'sessions'} in the next seven days
        </p>
      </div>
      <div className={s.calNavBtns}>
        <IconButton icon="chevron-left" appearance="secondary" aria-label="Previous month" onClick={() => step(-1)} />
        <Button size="sm" onClick={() => setCursor({ y: dateOf(CAL_TODAY).getFullYear(), m: dateOf(CAL_TODAY).getMonth() })}>
          Today
        </Button>
        <IconButton icon="chevron-right" appearance="secondary" aria-label="Next month" onClick={() => step(1)} />
      </div>
    </div>
  );
}

export function MonthGrid({ cal }: { cal: CalendarState }) {
  const { cursor, shown, picked, setPicked, setOpen } = cal;
  const weeks = monthWeeks(cursor.y, cursor.m);
  const byDay = useMemo(() => {
    const m = new Map<string, CalEvent[]>();
    shown.forEach((e) => m.set(e.iso, [...(m.get(e.iso) ?? []), e]));
    // Deadlines and exams first in each cell; sessions repeat every week and can wait for "+N more"
    m.forEach((list, k) => m.set(k, [...list.filter((e) => e.cat !== 'Session'), ...list.filter((e) => e.cat === 'Session')]));
    return m;
  }, [shown]);
  return (
    <div className={s.month} role="grid" aria-label={`${monthLabel(cursor.y, cursor.m)} calendar`}>
      <div className={s.monthHead} role="row">
        <span className={s.weekCol} aria-hidden="true" />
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
            <span className={cx('caption-overline text-tertiary', s.weekCol)}>W{weekNo(firstIso)}</span>
            {w.map((iso, j) => {
              if (!iso) return <span key={j} className={cx(s.monthCell, s.monthCellOut)} role="gridcell" />;
              const evs = byDay.get(iso) ?? [];
              const today = iso === CAL_TODAY;
              const more = evs.length - 3;
              return (
                <div key={iso} role="gridcell" className={cx(s.monthCell, today && s.monthToday, picked === iso && s.monthPicked)}>
                  <button
                    type="button"
                    className={s.monthDate}
                    aria-label={`${shortDay(iso)} · ${evs.length} ${evs.length === 1 ? 'item' : 'items'}`}
                    aria-pressed={picked === iso}
                    onClick={() => setPicked(picked === iso ? null : iso)}
                  >
                    <span className={cx('label-sm tabular', s.monthNum)}>{dateOf(iso).getDate()}</span>
                    {evs.length > 0 && <span className="body-xs text-tertiary tabular">{evs.length}</span>}
                  </button>
                  {evs.slice(0, 3).map((e) => (
                    <button key={e.id} type="button" className={cx('body-xs', s.monthEvent, CAT_CLASS[e.cat])} onClick={() => setOpen(e)} title={`${e.time ?? ''} ${e.title}`}>
                      {e.title}
                    </button>
                  ))}
                  {more > 0 && (
                    <button type="button" className={cx('label-sm text-link', s.moreLink)} onClick={() => setPicked(iso)}>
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

export function AgendaList({ cal }: { cal: CalendarState }) {
  const { cursor, shown, setOpen } = cal;
  const items = shown.filter((e) => dateOf(e.iso).getFullYear() === cursor.y && dateOf(e.iso).getMonth() === cursor.m && e.iso >= monthStart(cursor));
  const days = [...new Set(items.map((e) => e.iso))];
  if (!days.length)
    return (
      <Card>
        <p className="body-sm text-secondary">Nothing in {monthLabel(cursor.y, cursor.m)} for the calendars you picked.</p>
      </Card>
    );
  return (
    <Card className={s.agenda} aria-label={`${monthLabel(cursor.y, cursor.m)} agenda`}>
      {days.map((iso) => (
        <section key={iso} className={s.agendaDay} aria-label={shortDay(iso)}>
          <p className={cx('label-md', iso === CAL_TODAY ? 'text-link' : 'text-primary')}>
            {shortDay(iso)} <span className="body-xs text-tertiary">· {relDay(iso)}</span>
          </p>
          <ul className={s.agendaList}>
            {items
              .filter((e) => e.iso === iso)
              .map((e) => (
                <li key={e.id}>
                  <button type="button" className={cx(s.agendaRow, CAT_CLASS[e.cat])} onClick={() => setOpen(e)}>
                    <span className="label-sm text-secondary tabular">{e.time ?? 'All day'}</span>
                    <span className={s.agendaText}>
                      <span className="label-md text-primary">{e.title}</span>
                      <span className="body-xs text-secondary">
                        {e.cat} · {e.meta}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
          </ul>
        </section>
      ))}
    </Card>
  );
}

/** Calendars filter (Show all + one checkbox per category, with counts). */
export function CalendarsFilter({ cal }: { cal: CalendarState }) {
  const { hidden, setHidden } = cal;
  const toggle = (c: CalCategory) =>
    setHidden((h) => {
      const n = new Set(h);
      if (n.has(c)) n.delete(c);
      else n.add(c);
      return n;
    });
  return (
    <Card>
      <div className={s.stack}>
        <div className={s.row}>
          <h2 className="heading-sm text-primary">Calendars</h2>
          <button type="button" className={cx('label-sm', s.linkBtn)} disabled={hidden.size === 0} onClick={() => setHidden(new Set())}>
            Show all
          </button>
        </div>
        <ul className={s.calList}>
          {CATEGORIES.map((c) => (
            <li key={c}>
              <label className={s.calItem}>
                <Checkbox aria-label={`Show ${c}`} checked={!hidden.has(c)} onChange={() => toggle(c)} />
                <span className={cx(s.swatch, s.calSwatch, CAT_CLASS[c])} aria-hidden="true" />
                <span className="body-sm text-primary">{c}</span>
                <span className="body-xs text-tertiary tabular">{calEvents.filter((e) => e.cat === c).length}</span>
              </label>
            </li>
          ))}
        </ul>
      </div>
    </Card>
  );
}

/** Next 7 days, or the date picked in the month grid. */
export function NextSevenDays({ cal }: { cal: CalendarState }) {
  const { shown, picked, setPicked, setOpen } = cal;
  const list = picked
    ? shown.filter((e) => e.iso === picked)
    : shown.filter((e) => e.iso >= CAL_TODAY && e.iso <= addDays(CAL_TODAY, 6) && e.cat !== 'Session').concat(shown.filter((e) => e.cat === 'Session' && e.iso === CAL_TODAY));
  list.sort((a, b) => (a.iso === b.iso ? (a.time ?? '').localeCompare(b.time ?? '') : a.iso.localeCompare(b.iso)));
  return (
    <Card className={s.nextCard}>
      <div className={cx(s.stack, s.nextInner)}>
        <CardHeader title={picked ? shortDay(picked) : 'Next 7 days'} />
        <p className="body-xs text-secondary">
          {picked ? (
            <button type="button" className={cx('label-sm', s.linkBtn)} onClick={() => setPicked(null)}>
              Back to the next 7 days
            </button>
          ) : (
            'Select a date in the calendar to see that day'
          )}
        </p>
        {list.length === 0 ? (
          <p className="body-sm text-tertiary">Nothing on this day.</p>
        ) : (
          <ul className={cx(s.calList, s.nextScroll)} tabIndex={0} aria-label={picked ? `Items on ${shortDay(picked)}` : 'Next 7 days'}>
            {list.map((e) => (
              <li key={e.id}>
                <button type="button" className={cx(s.nextRow, CAT_CLASS[e.cat])} onClick={() => setOpen(e)}>
                  <span className="label-sm text-secondary">
                    {e.cat} · {relDay(e.iso)}
                  </span>
                  <span className="label-md text-primary">{e.title}</span>
                  <span className="body-xs text-secondary">
                    {shortDay(e.iso)}
                    {e.time ? ` · ${e.time}` : ''} · {e.meta}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

export function EventDialog({ cal, onNavigate }: { cal: CalendarState; onNavigate: (to: string) => void }) {
  const e = cal.open;
  const close = () => cal.setOpen(null);
  return (
    <InlinePanel
      open={!!e}
      onClose={close}
      title={e?.title ?? ''}
      description={e ? `${e.cat} · ${shortDay(e.iso)}${e.time ? `, ${e.time}` : ''} · ${relDay(e.iso)}` : undefined}
      footer={
        <>
          <Button onClick={close}>Close</Button>
          {e?.to && !e.exam && (
            <Button
              variant="primary"
              onClick={() => {
                close();
                onNavigate(e.to!);
              }}
            >
              Open
            </Button>
          )}
          {e?.exam && (
            <Button
              variant="primary"
              onClick={() => {
                close();
                setKaiStatus({ examPreview: true });
              }}
            >
              Preview exam-day mode
            </Button>
          )}
        </>
      }
    >
      {e && (
        <div className={s.stack}>
          <p className="body-sm text-primary">{e.meta}</p>
          {e.exam && (
            <p className="body-sm text-secondary">
              Exam day <InfoTip>Set by the exam cell. On exam days Ask KAI is paused for every student and reopens after the exam.</InfoTip>
            </p>
          )}
        </div>
      )}
    </InlinePanel>
  );
}

function addDays(iso: string, n: number) {
  const d = dateOf(iso);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const monthStart = ({ y, m }: { y: number; m: number }) => `${y}-${String(m + 1).padStart(2, '0')}-01`;
