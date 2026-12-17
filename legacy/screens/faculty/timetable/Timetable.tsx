import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert02Icon, ArrowLeft01Icon, ArrowRight01Icon, File02Icon } from '@hugeicons/core-free-icons';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import b from '@/components/Button.module.css';
import { Icon } from '@/components/Icon';
import { Badge, IconButton, type BadgeTone } from '@/components/primitives';
import { Card, CardHeader } from '@/components/composites';
import { Switch, TextArea, Toast } from '@/components/controls';
import { KaiLauncher } from '@/layout/KaiLauncher';
import {
  GRID_END_HOUR,
  GRID_START_HOUR,
  SAMPLE_NOW,
  WEEK0_MONDAY,
  WEEK0_NUMBER,
  sampleEvents,
  sampleMove,
  samplePrep,
  type EventKind,
  type MoveOption,
  type TimetableEvent,
} from '@/data/timetable.sample';
import s from './Timetable.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/* ── Time and date helpers ── */
const HOUR_PX = 72;
const toMin = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
const fromMin = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const topPx = (t: string) => ((toMin(t) - GRID_START_HOUR * 60) / 60) * HOUR_PX;

const DAY_SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAY_MS = 86_400_000;

const dateOf = (weekOffset: number, day: number) => new Date(WEEK0_MONDAY.getTime() + (weekOffset * 7 + day) * DAY_MS);
const fmtDay = (weekOffset: number, day: number) => {
  const d = dateOf(weekOffset, day);
  return `${DAY_SHORT[day]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;
};

/** Negative = past, 0 = today, positive = future. */
const compareDay = (weekOffset: number, day: number) => (weekOffset - SAMPLE_NOW.weekOffset) * 7 + (day - SAMPLE_NOW.day);
const isPast = (weekOffset: number, ev: { day: number; end: string }) => {
  const c = compareDay(weekOffset, ev.day);
  return c < 0 || (c === 0 && toMin(ev.end) <= toMin(SAMPLE_NOW.time));
};

const KIND_LABEL: Record<EventKind, { label: string; tone: BadgeTone }> = {
  lecture: { label: 'Lecture', tone: 'info' },
  lab: { label: 'Lab', tone: 'success' },
  meeting: { label: 'Meeting', tone: 'neutral' },
  clash: { label: 'Clash', tone: 'warning' },
};

const HOURS = Array.from({ length: GRID_END_HOUR - GRID_START_HOUR }, (_, i) => GRID_START_HOUR + i);
const TEACHING: EventKind[] = ['lecture', 'lab', 'clash'];

type View = 'day' | 'week' | 'month';
type MoveStatus = 'open' | 'confirm' | 'moved' | 'kept';
type MoveState = { status: MoveStatus; optionId: string; notify: boolean; declined: string[]; message: string };
type ToastState = { message: string; undo?: () => void } | null;

const SUGGESTED_ID = 'suggested';

const fillMessage = (o: MoveOption) =>
  sampleMove.notifyMessage.replace('{slot}', `${fmtDay(o.weekOffset, o.day)} at ${o.start}`).replace('{place}', o.place);

const initialMove = (): MoveState => ({
  status: 'open',
  optionId: sampleMove.options[0].id,
  notify: true,
  declined: [],
  message: fillMessage(sampleMove.options[0]),
});

/** 10 Timetable (Figma 29:3114) */
export function Timetable() {
  const [view, setView] = useState<View>('week');
  const [weekOffset, setWeekOffset] = useState(SAMPLE_NOW.weekOffset);
  const [dayIndex, setDayIndex] = useState(SAMPLE_NOW.day);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [move, setMove] = useState<MoveState>(initialMove);
  const [toast, setToast] = useState<ToastState>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const option = sampleMove.options.find((o) => o.id === move.optionId) ?? sampleMove.options[0];
  const tutorial = sampleEvents.find((e) => e.id === sampleMove.eventId)!;

  /** Events for any week, after the move decision is applied. */
  const eventsFor = useCallback(
    (off: number): TimetableEvent[] => {
      let list = sampleEvents.filter((e) => !e.weeks || e.weeks.includes(off));
      if (move.status === 'moved') {
        list = list.filter((e) => e.id !== tutorial.id);
        if (option.weekOffset === off) {
          list = [
            ...list,
            { ...tutorial, id: 'moved-tut', kind: 'lecture', day: option.day, start: option.start, end: option.end, place: option.place, cardMeta: undefined, note: 'Moved from Fri 27 at 11:00.' },
          ];
        }
      }
      return list;
    },
    [move.status, option, tutorial],
  );

  const events = useMemo(() => eventsFor(weekOffset), [eventsFor, weekOffset]);
  const showSuggestion = (move.status === 'open' || move.status === 'confirm') && option.weekOffset === weekOffset;

  /* ── Summary for the shown week ── */
  const summary = useMemo(() => {
    const hours = (kinds: EventKind[]) => events.filter((e) => kinds.includes(e.kind)).reduce((n, e) => n + (toMin(e.end) - toMin(e.start)) / 60, 0);
    const clashes = events.filter((e) => e.kind === 'clash');
    return { sessions: events.length, teaching: hours(TEACHING), meetings: hours(['meeting']), clashes };
  }, [events]);

  /* ── Navigation ── */
  const goToday = () => {
    setWeekOffset(SAMPLE_NOW.weekOffset);
    setDayIndex(SAMPLE_NOW.day);
    setSelectedId(null);
  };
  const step = (dir: 1 | -1) => {
    setSelectedId(null);
    if (view === 'day') {
      let d = dayIndex + dir;
      let w = weekOffset;
      if (d > 4) {
        d = 0;
        w += 1;
      } else if (d < 0) {
        d = 4;
        w -= 1;
      }
      setDayIndex(d);
      setWeekOffset(w);
    } else if (view === 'week') {
      setWeekOffset((w) => w + dir);
    } else {
      // Month: jump to the Monday of the week containing the 1st of the next/previous month.
      const mon = dateOf(weekOffset, 0);
      const first = new Date(mon.getFullYear(), mon.getMonth() + dir, 1);
      setWeekOffset(weekOffsetOf(first));
    }
  };

  const subtitle = (() => {
    if (view === 'day') {
      const d = dateOf(weekOffset, dayIndex);
      return `${fmtDay(weekOffset, dayIndex)} ${d.getFullYear()} · Week ${WEEK0_NUMBER + weekOffset}`;
    }
    const mon = dateOf(weekOffset, 0);
    if (view === 'month') return `${MONTHS_LONG[mon.getMonth()]} ${mon.getFullYear()}`;
    const sun = dateOf(weekOffset, 6);
    const range =
      mon.getMonth() === sun.getMonth()
        ? `${mon.getDate()} to ${sun.getDate()} ${MONTHS[sun.getMonth()]}`
        : `${mon.getDate()} ${MONTHS[mon.getMonth()]} to ${sun.getDate()} ${MONTHS[sun.getMonth()]}`;
    return `Week ${WEEK0_NUMBER + weekOffset} · ${range} ${sun.getFullYear()}`;
  })();

  /* ── Move flow ── */
  const pickOption = (id: string) => {
    const o = sampleMove.options.find((x) => x.id === id)!;
    setMove((m) => ({ ...m, optionId: id, message: fillMessage(o) }));
    if (view === 'week') setWeekOffset(o.weekOffset);
  };

  const acceptSuggestion = () => {
    setSelectedId(null);
    setMove((m) => ({ ...m, status: 'confirm' }));
  };

  const keepFriday = () => {
    const prev = move;
    setSelectedId(null);
    setMove((m) => ({ ...m, status: 'kept' }));
    setToast({ message: 'Tutorial stays on Fri 27 at 11:00', undo: () => setMove(prev) });
  };

  const declineOption = (id: string) => {
    setSelectedId(null);
    const declined = [...move.declined, id];
    const next = sampleMove.options.find((o) => !declined.includes(o.id));
    if (!next) {
      keepFriday();
      return;
    }
    setMove((m) => ({ ...m, declined, optionId: next.id, message: fillMessage(next) }));
    setToast({
      message: `Slot declined. Showing ${next.label}`,
      undo: () => setMove((m) => ({ ...m, declined: m.declined.filter((d) => d !== id), optionId: id, message: fillMessage(option) })),
    });
    if (view === 'week') setWeekOffset(next.weekOffset);
  };

  const confirmMove = () => {
    const prev = move;
    setMove((m) => ({ ...m, status: 'moved' }));
    setSelectedId(null);
    setToast({
      message: move.notify
        ? `Tutorial moved to ${option.label.split(' · ')[0]}. ${sampleMove.students} students notified`
        : `Tutorial moved to ${option.label.split(' · ')[0]}`,
      undo: () => setMove({ ...prev, status: 'confirm' }),
    });
  };

  /* ── Selected event ── */
  const selected: TimetableEvent | null =
    selectedId === SUGGESTED_ID
      ? null
      : events.find((e) => e.id === selectedId) ?? null;

  // Esc closes the details popover.
  useEffect(() => {
    if (!selectedId) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSelectedId(null);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [selectedId]);

  const shownDays = view === 'day' ? [dayIndex] : [0, 1, 2, 3, 4];
  const nowVisible = weekOffset === SAMPLE_NOW.weekOffset && shownDays.includes(SAMPLE_NOW.day);
  const nowTop = topPx(SAMPLE_NOW.time);

  /* ── Up next (always today) ── */
  const todayEvents = eventsFor(SAMPLE_NOW.weekOffset).filter((e) => e.day === SAMPLE_NOW.day);
  const upNext = todayEvents
    .filter((e) => toMin(e.start) > toMin(SAMPLE_NOW.time))
    .sort((a, b) => toMin(a.start) - toMin(b.start))[0];

  return (
    <>
      <header className={s.header}>
        <div className={s.titleBlock}>
          <h1 className="heading-xl text-primary">Timetable</h1>
          <p className="body-sm text-tertiary">{subtitle}</p>
        </div>
        <div className={s.weekNav}>
          <button type="button" className={s.navIcon} aria-label={`Previous ${view}`} onClick={() => step(-1)}>
            <Icon name={ArrowLeft01Icon} size={20} />
          </button>
          <Button onClick={goToday}>Today</Button>
          <button type="button" className={s.navIcon} aria-label={`Next ${view}`} onClick={() => step(1)}>
            <Icon name={ArrowRight01Icon} size={20} />
          </button>
        </div>
        <div className={s.viewSwitch} role="radiogroup" aria-label="Calendar view">
          {(['day', 'week', 'month'] as const).map((v) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={view === v}
              className={cx('label-md', s.viewOption, view === v && s.viewOptionActive)}
              onClick={() => {
                setView(v);
                setSelectedId(null);
              }}
            >
              {v[0].toUpperCase() + v.slice(1)}
            </button>
          ))}
        </div>
      </header>

      <div className={s.summary} aria-live="polite">
        <span className="body-sm text-secondary">
          {summary.sessions} {summary.sessions === 1 ? 'session' : 'sessions'}
        </span>
        <span className="body-sm text-secondary">{fmtHours(summary.teaching)} teaching</span>
        <span className="body-sm text-secondary">{fmtHours(summary.meetings)} meetings and office hours</span>
        {summary.clashes.length > 0 && (
          <Badge tone="warning">
            {summary.clashes.length} {summary.clashes.length === 1 ? 'clash' : 'clashes'} on {[...new Set(summary.clashes.map((c) => DAY_LONG[c.day]))].join(' and ')}
          </Badge>
        )}
      </div>

      <div className={s.columns}>
        <section className={s.gridCard} aria-label="Week schedule">
          {view === 'month' ? (
            <MonthGrid
              weekOffset={weekOffset}
              countFor={(off, day) => eventsFor(off).filter((e) => e.day === day).length}
              onPick={(off, day) => {
                setWeekOffset(off);
                setDayIndex(day);
                setView('day');
              }}
            />
          ) : (
            <>
              <div className={s.dayHeader}>
                <div className={s.gutterHead} />
                {shownDays.map((d) => {
                  const isToday = compareDay(weekOffset, d) === 0;
                  const n = events.filter((e) => e.day === d).length;
                  return (
                    <div key={d} className={s.dayHead}>
                      <span className={cx(s.dateTile, isToday && s.dateTileToday)}>{dateOf(weekOffset, d).getDate()}</span>
                      <span className={s.dayHeadText}>
                        <span className={cx('label-md', isToday ? s.textBrand : 'text-secondary')}>{DAY_SHORT[d]}</span>
                        <span className="body-xs text-tertiary">
                          {n} {n === 1 ? 'session' : 'sessions'}
                        </span>
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className={s.grid}>
                <div className={s.hours} aria-hidden="true">
                  {HOURS.map((h) => {
                    const hidden = nowVisible && Math.abs(toMin(SAMPLE_NOW.time) - h * 60) < 25;
                    return (
                      !hidden && (
                        <span key={h} className={cx('body-xs text-tertiary tabular', s.hourLabel)} style={{ top: (h - GRID_START_HOUR) * HOUR_PX + 4 }}>
                          {fromMin(h * 60)}
                        </span>
                      )
                    );
                  })}
                  {nowVisible && (
                    <span className={cx('label-sm tabular', s.nowLabel)} style={{ top: nowTop - 8 }}>
                      {SAMPLE_NOW.time}
                    </span>
                  )}
                </div>

                {shownDays.map((d, colIdx) => {
                  const isToday = compareDay(weekOffset, d) === 0;
                  const dayEvents = events.filter((e) => e.day === d);
                  const popLeft = view === 'week' && colIdx >= 3;
                  return (
                    <div key={d} className={cx(s.column, isToday && s.columnToday)} role="group" aria-label={fmtDay(weekOffset, d)}>
                      {HOURS.slice(1).map((h) => (
                        <span key={h} className={s.hourLine} style={{ top: (h - GRID_START_HOUR) * HOUR_PX }} aria-hidden="true" />
                      ))}

                      {dayEvents.map((ev) => (
                        <EventCard
                          key={ev.id}
                          ev={ev}
                          past={isPast(weekOffset, ev)}
                          selected={selectedId === ev.id}
                          dateLabel={fmtDay(weekOffset, ev.day)}
                          onClick={() => setSelectedId(selectedId === ev.id ? null : ev.id)}
                        />
                      ))}

                      {showSuggestion && option.day === d && (
                        <button
                          type="button"
                          className={cx(s.event, s.suggested, selectedId === SUGGESTED_ID && s.eventSelected)}
                          style={{ top: topPx(option.start) + 2, height: ((toMin(option.end) - toMin(option.start)) / 60) * HOUR_PX - 4 }}
                          aria-label={`Suggested by KAI: tutorial, ${fmtDay(option.weekOffset, option.day)}, ${option.start} to ${option.end}, ${option.place}`}
                          aria-expanded={selectedId === SUGGESTED_ID}
                          onClick={() => setSelectedId(selectedId === SUGGESTED_ID ? null : SUGGESTED_ID)}
                        >
                          <span className={s.accent} aria-hidden="true" />
                          <span className={s.eventText}>
                            <span className={s.eventTitleRow}>
                              <span className={cx('label-sm', s.eventTitle)}>Suggested tutorial</span>
                              <Icon name="sparkles" size={12} className={s.eventIcon} />
                            </span>
                            <span className={cx('body-xs', s.eventMeta)}>
                              {option.start} · {option.place}
                            </span>
                          </span>
                        </button>
                      )}

                      {isToday && weekOffset === SAMPLE_NOW.weekOffset && (
                        <>
                          <span className={s.nowLine} style={{ top: nowTop - 1 }} aria-hidden="true" />
                          <span className={s.nowDot} style={{ top: nowTop - 4 }} aria-hidden="true" />
                        </>
                      )}

                      {selected && selected.day === d && (
                        <EventPopover
                          ev={selected}
                          weekOffset={weekOffset}
                          side={popLeft ? 'left' : 'right'}
                          onClose={() => setSelectedId(null)}
                          onReviewMove={() => {
                            setSelectedId(null);
                            setMove((m) => ({ ...m, status: m.status === 'kept' ? 'open' : m.status }));
                            document.getElementById('move-tutorial')?.focus();
                          }}
                        />
                      )}
                      {selectedId === SUGGESTED_ID && showSuggestion && option.day === d && (
                        <SuggestionPopover
                          option={option}
                          side={popLeft ? 'left' : 'right'}
                          onAccept={acceptSuggestion}
                          onDecline={() => declineOption(option.id)}
                          onClose={() => setSelectedId(null)}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          )}

          <ul className={s.legend} aria-label="Legend">
            <li>
              <span className={cx(s.key, s.keyLecture)} aria-hidden="true" />
              <span className="body-xs text-secondary">Lecture</span>
            </li>
            <li>
              <span className={cx(s.key, s.keyLab)} aria-hidden="true" />
              <span className="body-xs text-secondary">Lab</span>
            </li>
            <li>
              <span className={cx(s.key, s.keyMeeting)} aria-hidden="true" />
              <span className="body-xs text-secondary">Meeting or office hours</span>
            </li>
            <li>
              <span className={cx(s.key, s.keyClash)} aria-hidden="true" />
              <span className="body-xs text-secondary">Clash</span>
            </li>
            <li>
              <span className={cx(s.key, s.keySuggested)} aria-hidden="true" />
              <span className="body-xs text-secondary">Suggested by KAI</span>
            </li>
            <li>
              <span className="text-ai">
                <Icon name="sparkles" size={12} />
              </span>
              <span className="body-xs text-secondary">Prep brief ready</span>
            </li>
          </ul>
        </section>

        <div className={s.right}>
          <MovePanel
            move={move}
            option={option}
            onPick={pickOption}
            onStart={() => setMove((m) => ({ ...m, status: 'confirm' }))}
            onBack={() => setMove((m) => ({ ...m, status: 'open' }))}
            onKeep={keepFriday}
            onConfirm={confirmMove}
            onNotify={(notify) => setMove((m) => ({ ...m, notify }))}
            onMessage={(message) => setMove((m) => ({ ...m, message }))}
            onReopen={() => setMove(initialMove())}
            onUndoMove={() => {
              setMove((m) => ({ ...m, status: 'confirm' }));
              setToast({ message: 'Move undone. The tutorial is back on Fri 27 at 11:00' });
            }}
          />

          {upNext && <UpNextCard ev={upNext} minutes={toMin(upNext.start) - toMin(SAMPLE_NOW.time)} />}
        </div>
      </div>

      <KaiLauncher />
      {toast && (
        <Toast
          message={toast.message}
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => {
                    toast.undo?.();
                    setToast(null);
                  },
                }
              : undefined
          }
          onClose={closeToast}
        />
      )}
    </>
  );
}

const DAY_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

const fmtHours = (h: number) => `${Number.isInteger(h) ? h : h.toFixed(1)} h`;

function weekOffsetOf(date: Date) {
  const dow = (date.getDay() + 6) % 7; // Monday = 0
  const monday = new Date(date.getFullYear(), date.getMonth(), date.getDate() - dow);
  return Math.round((monday.getTime() - WEEK0_MONDAY.getTime()) / (7 * DAY_MS));
}

/* ── Event card (Amie style): pastel fill, inset 3px accent bar, hue-tinted title and time ── */
function EventCard({
  ev,
  past,
  selected,
  dateLabel,
  onClick,
}: {
  ev: TimetableEvent;
  past: boolean;
  selected: boolean;
  dateLabel: string;
  onClick: () => void;
}) {
  const height = ((toMin(ev.end) - toMin(ev.start)) / 60) * HOUR_PX - 4;
  const meta = `${ev.start} · ${ev.cardMeta ?? ev.place}`;
  return (
    <button
      type="button"
      className={cx(s.event, s[`kind_${ev.kind}`], past && s.eventPast, selected && s.eventSelected)}
      style={{ top: topPx(ev.start) + 2, height }}
      aria-expanded={selected}
      aria-label={[
        ev.title,
        dateLabel,
        `${ev.start} to ${ev.end}`,
        ev.place,
        KIND_LABEL[ev.kind].label,
        ev.cardMeta,
        ev.prep && 'prep brief ready',
        past && 'finished',
      ]
        .filter(Boolean)
        .join(', ')}
      onClick={onClick}
    >
      <span className={s.accent} aria-hidden="true" />
      <span className={s.eventText}>
        <span className={s.eventTitleRow}>
          <span className={cx('label-sm', s.eventTitle)}>{ev.title}</span>
          {ev.prep && <Icon name="sparkles" size={12} className={s.eventIcon} />}
          {ev.kind === 'clash' && <Icon name={Alert02Icon} size={12} className={s.eventIcon} />}
        </span>
        <span className={cx('body-xs tabular', s.eventMeta)}>{meta}</span>
      </span>
    </button>
  );
}

/* ── Popover shell: closes on outside click ── */
function Popover({ side, top, label, onClose, children }: { side: 'left' | 'right'; top: number; label: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const t = e.target as HTMLElement;
      if (ref.current?.contains(t) || t.closest(`.${s.event}`)) return;
      onClose();
    };
    document.addEventListener('mousedown', onDown);
    ref.current?.querySelector<HTMLElement>('button, a')?.focus();
    return () => document.removeEventListener('mousedown', onDown);
  }, [onClose]);
  return (
    <div ref={ref} role="dialog" aria-label={label} className={cx(s.popover, side === 'left' ? s.popoverLeft : s.popoverRight)} style={{ top: Math.min(top, 648 - 220) }}>
      {children}
    </div>
  );
}

function EventPopover({
  ev,
  weekOffset,
  side,
  onClose,
  onReviewMove,
}: {
  ev: TimetableEvent;
  weekOffset: number;
  side: 'left' | 'right';
  onClose: () => void;
  onReviewMove: () => void;
}) {
  const kind = KIND_LABEL[ev.kind];
  const teaching = ev.kind === 'lecture' || ev.kind === 'lab';
  const started = compareDay(weekOffset, ev.day) < 0 || (compareDay(weekOffset, ev.day) === 0 && toMin(ev.start) <= toMin(SAMPLE_NOW.time));
  return (
    <Popover side={side} top={topPx(ev.start)} label={ev.title} onClose={onClose}>
      <div className={s.popHead}>
        <Badge tone={kind.tone}>{kind.label}</Badge>
        {isPast(weekOffset, ev) && <Badge tone="neutral">Finished</Badge>}
        <span className={s.flex1} />
        <IconButton icon="close" aria-label="Close details" onClick={onClose} iconSize={16} />
      </div>
      <div className={s.popBody}>
        <h3 className="heading-sm text-primary">{ev.title}</h3>
        <p className="body-sm text-secondary tabular">
          {fmtDay(weekOffset, ev.day)} · {ev.start}–{ev.end}
        </p>
        <p className="body-xs text-tertiary">
          {[ev.place, ev.course, ev.students && `${ev.students} students`].filter(Boolean).join(' · ')}
        </p>
        {ev.note && <p className={cx('body-sm', ev.kind === 'clash' ? s.textWarning : 'text-secondary')}>{ev.note}</p>}
        {ev.prep && (
          <p className={s.popPrep}>
            <Icon name="sparkles" size={12} />
            <span className="label-sm">Prep brief ready</span>
          </p>
        )}
      </div>
      {(teaching || ev.kind === 'clash') && (
        <div className={s.popActions}>
          {ev.kind === 'clash' && (
            <Button size="sm" icon="sparkles" onClick={onReviewMove}>
              See KAI’s slots
            </Button>
          )}
          {teaching && (
            <>
              {started ? (
                <Button size="sm" icon="attendance" to="/attendance/mark">
                  Mark attendance
                </Button>
              ) : (
                <Button size="sm" icon="attendance" disabled>
                  Mark attendance
                </Button>
              )}
              <Button size="sm" icon={null} to="/courses/psy-301/materials">
                Open materials
              </Button>
            </>
          )}
        </div>
      )}
      {teaching && !started && <p className="body-xs text-tertiary">Attendance opens when the session starts.</p>}
    </Popover>
  );
}

function SuggestionPopover({
  option,
  side,
  onAccept,
  onDecline,
  onClose,
}: {
  option: MoveOption;
  side: 'left' | 'right';
  onAccept: () => void;
  onDecline: () => void;
  onClose: () => void;
}) {
  return (
    <Popover side={side} top={topPx(option.start)} label="Suggested tutorial slot" onClose={onClose}>
      <div className={s.popHead}>
        <Badge tone="ai">Suggested</Badge>
        <span className={s.flex1} />
        <IconButton icon="close" aria-label="Close details" onClick={onClose} iconSize={16} />
      </div>
      <div className={s.popBody}>
        <h3 className="heading-sm text-primary">Cognitive tutorial</h3>
        <p className="body-sm text-secondary tabular">
          {fmtDay(option.weekOffset, option.day)} · {option.start}–{option.end}
        </p>
        <p className="body-xs text-tertiary">{option.meta}</p>
        <p className="body-xs text-tertiary">KAI · {sampleMove.source}. Nothing moves until you confirm.</p>
      </div>
      <div className={s.popActions}>
        <Button size="sm" icon="check" onClick={onAccept}>
          Accept slot
        </Button>
        <Button size="sm" icon={null} onClick={onDecline}>
          Decline
        </Button>
      </div>
    </Popover>
  );
}

/* ── KAI move-tutorial panel ── */
function MovePanel({
  move,
  option,
  onPick,
  onStart,
  onBack,
  onKeep,
  onConfirm,
  onNotify,
  onMessage,
  onReopen,
  onUndoMove,
}: {
  move: MoveState;
  option: MoveOption;
  onPick: (id: string) => void;
  onStart: () => void;
  onBack: () => void;
  onKeep: () => void;
  onConfirm: () => void;
  onNotify: (v: boolean) => void;
  onMessage: (v: string) => void;
  onReopen: () => void;
  onUndoMove: () => void;
}) {
  const options = sampleMove.options.filter((o) => !move.declined.includes(o.id));
  const meta = (
    <div className={s.kaiMeta}>
      <span className="text-ai">
        <Icon name="sparkles" size={14} />
      </span>
      <span className="caption-overline text-ai">KAI</span>
      <span className="body-xs text-tertiary">{sampleMove.source}</span>
    </div>
  );

  if (move.status === 'kept') {
    return (
      <section className={s.kaiPanel} aria-labelledby="move-tutorial" tabIndex={-1} id="move-tutorial">
        {meta}
        <p className="body-sm text-secondary">Friday’s tutorial stays at 11:00. 5 of 8 students will be at the debate.</p>
        <div className={s.actions}>
          <Button size="sm" icon={null} onClick={onReopen}>
            Show slots again
          </Button>
        </div>
      </section>
    );
  }

  if (move.status === 'moved') {
    return (
      <section className={s.kaiPanel} aria-labelledby="move-title" tabIndex={-1} id="move-tutorial">
        <div className={s.kaiMeta}>
          <Badge tone="success">Moved</Badge>
          <span className="body-xs text-tertiary">by you · just now</span>
        </div>
        <h2 id="move-title" className="heading-sm text-primary">
          Tutorial moved to {option.label.split(' · ')[0]}
        </h2>
        <p className="body-sm text-secondary">
          {option.label.split(' · ')[1]} in {option.place}.{' '}
          {move.notify ? `${sampleMove.students} students were notified with your message.` : 'Students were not notified.'}
        </p>
        <div className={s.actions}>
          <Button size="sm" icon={null} onClick={onUndoMove}>
            Undo move
          </Button>
        </div>
      </section>
    );
  }

  if (move.status === 'confirm') {
    return (
      <section className={s.kaiPanel} aria-labelledby="move-title" tabIndex={-1} id="move-tutorial">
        {meta}
        <h2 id="move-title" className="heading-sm text-primary">
          Confirm the move
        </h2>
        <dl className={s.moveSummary}>
          <div>
            <dt className="body-xs text-tertiary">From</dt>
            <dd className={cx('label-md', s.strike)}>Fri 27 · 11:00 to 12:00 · Room 201</dd>
          </div>
          <div>
            <dt className="body-xs text-tertiary">To</dt>
            <dd className="label-md text-primary">
              {option.label} · {option.place}
            </dd>
          </div>
        </dl>
        <div className={s.notifyRow}>
          <span className={s.notifyText}>
            <span className="label-md text-primary">Notify {sampleMove.students} students</span>
            <span className="body-xs text-tertiary">Sent by you when you confirm</span>
          </span>
          <Switch checked={move.notify} onChange={onNotify} label={`Notify ${sampleMove.students} students`} />
        </div>
        {move.notify && (
          <div className={s.draft}>
            <span className={s.draftHead}>
              <Icon name="sparkles" size={12} />
              <span className="label-sm">Drafted by KAI · edit before sending</span>
            </span>
            <TextArea aria-label="Message to students" value={move.message} rows={4} onChange={(e) => onMessage(e.target.value)} />
          </div>
        )}
        <div className={s.actions}>
          <Button variant="primary" icon="check" onClick={onConfirm} disabled={move.notify && !move.message.trim()}>
            {move.notify ? 'Move and notify' : 'Move tutorial'}
          </Button>
          <Button icon={null} onClick={onBack} className={s.grow}>
            Back
          </Button>
        </div>
        {move.notify && !move.message.trim() && <p className="body-xs text-tertiary">Write a message, or turn off notify.</p>}
      </section>
    );
  }

  return (
    <section className={s.kaiPanel} aria-labelledby="move-title" tabIndex={-1} id="move-tutorial">
      {meta}
      <h2 id="move-title" className="heading-sm text-primary">
        {sampleMove.title}
      </h2>
      <p className="body-sm text-secondary">{sampleMove.body}</p>
      <div className={s.options} role="radiogroup" aria-label="Suggested slots">
        {options.map((o) => {
          const on = o.id === option.id;
          return (
            <button key={o.id} type="button" role="radio" aria-checked={on} className={cx(s.option, on && s.optionOn)} onClick={() => onPick(o.id)}>
              <span className={cx(s.radio, on && s.radioOn)} aria-hidden="true" />
              <span className={s.optionText}>
                <span className="label-md text-primary tabular">{o.label}</span>
                <span className="body-xs text-tertiary">{o.meta}</span>
              </span>
              {'best' in o && o.best && <Badge tone="ai">Best fit</Badge>}
            </button>
          );
        })}
      </div>
      <div className={s.actions}>
        <Button variant="primary" icon="check" onClick={onStart}>
          Move and notify
        </Button>
        <Button icon={null} onClick={onKeep} className={s.grow}>
          Keep Friday
        </Button>
      </div>
    </section>
  );
}

/* ── Up next ── */
function UpNextCard({ ev, minutes }: { ev: TimetableEvent; minutes: number }) {
  const [done, setDone] = useState<number[]>([]);
  const prep = ev.id === samplePrep.eventId ? samplePrep : null;
  const when = minutes < 60 ? `in ${minutes} min` : `at ${ev.start}`;
  return (
    <Card aria-labelledby="upnext-title">
      <CardHeader id="upnext-title" title={`Up next · ${when}`} />
      <div className={s.upNext}>
        <span className={cx(s.upNextAccent, s[`kind_${ev.kind}`])} aria-hidden="true" />
        <div className={s.optionText}>
          <p className="label-md text-primary">{ev.title}</p>
          <p className="body-xs text-tertiary tabular">
            {ev.start} to {ev.end} · {ev.place}
            {ev.students ? ` · ${ev.students} students` : ''}
          </p>
        </div>
      </div>
      {prep && (
        <div className={s.prep}>
          <span className={s.prepHead}>
            <span className="text-ai">
              <Icon name="sparkles" size={14} />
            </span>
            <span className="caption-overline text-ai">Prep brief</span>
          </span>
          <ul className={s.prepList}>
            {prep.points.map((p, i) => {
              const checked = done.includes(i);
              return (
                <li key={p}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    className={cx(s.prepPoint, checked && s.prepPointDone)}
                    onClick={() => setDone((d) => (checked ? d.filter((x) => x !== i) : [...d, i]))}
                  >
                    <span className={s.prepCheck}>
                      <Icon name="check" size={14} />
                    </span>
                    <span className="body-sm">{p}</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <p className="body-xs text-tertiary">{prep.source}</p>
        </div>
      )}
      <div className={s.upNextActions}>
        <Button size="sm" icon="attendance" to="/attendance/mark" className={s.grow}>
          Mark Monday
        </Button>
        <Link to="/courses/psy-301/materials" className={cx(b.button, b.secondary, b.sm, s.grow)}>
          <Icon name={File02Icon} size={16} />
          <span className={b.label}>Open materials</span>
        </Link>
      </div>
    </Card>
  );
}

/* ── Month view: Mon–Fri grid, session counts per day. Picking a day opens Day view. ── */
function MonthGrid({
  weekOffset,
  countFor,
  onPick,
}: {
  weekOffset: number;
  countFor: (weekOffset: number, day: number) => number;
  onPick: (weekOffset: number, day: number) => void;
}) {
  const anchor = dateOf(weekOffset, 0);
  const month = anchor.getMonth();
  const first = new Date(anchor.getFullYear(), month, 1);
  const last = new Date(anchor.getFullYear(), month + 1, 0);
  const startOff = weekOffsetOf(first);
  const endOff = weekOffsetOf(last);
  const weeks = Array.from({ length: endOff - startOff + 1 }, (_, i) => startOff + i);
  return (
    <table className={s.month}>
      <caption className="visually-hidden">
        {MONTHS_LONG[month]} {anchor.getFullYear()}, sessions per day
      </caption>
      <thead>
        <tr>
          {DAY_SHORT.map((d) => (
            <th key={d} scope="col" className="caption-overline text-tertiary">
              {d}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {weeks.map((off) => (
          <tr key={off}>
            {[0, 1, 2, 3, 4].map((d) => {
              const date = dateOf(off, d);
              const inMonth = date.getMonth() === month;
              const n = countFor(off, d);
              const today = compareDay(off, d) === 0;
              return (
                <td key={d}>
                  <button type="button" className={cx(s.monthCell, !inMonth && s.monthCellOut)} onClick={() => onPick(off, d)} aria-label={`${fmtDay(off, d)}, ${n} sessions`}>
                    <span className={cx(s.dateTile, today && s.dateTileToday)}>{date.getDate()}</span>
                    <span className="body-xs text-tertiary">
                      {n} {n === 1 ? 'session' : 'sessions'}
                    </span>
                  </button>
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
