import { useChartTip } from '@/components/ChartTip';
import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';
import { SWAP_SEED } from '@/data/approvals.sample';
import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card, CardHeader, KaiInsight, KaiNote } from '@/components/composites';
import { InlinePanel } from '@/components/InlinePanel';
import { EmptyState, PageHeader, Toast } from '@/components/controls';
import { Icon, type IconName } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { COURSE_ROUTES, PREP_BRIEF, SAMPLE_NOW, type TimetableEvent } from '@/data/timetable.sample';
import { ScheduleClassPanel } from './ScheduleClassPanel';
import { CalendarsFilter, relDay, TeachingTasks, useCalendarItems, type CalendarItem } from './CalendarPanels';
import { CALENDAR_KINDS, type CalendarKind } from '@/data/teachingTasks.sample';
import { cx, DateToolbar } from './parts';
import t from '@/screens/student/timetable/timetable.module.css';
import { weekNo } from '@/screens/student/timetable/calendarEvents';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import {
  addDays,
  addMonths,
  dayTitle,
  durationHours,
  eventsOn,
  formatHours,
  freeGaps,
  fromMinutes,
  iso,
  isWeekend,
  localSchedule,
  monthTitle,
  MONTHS_LONG,
  parseIso,
  relativeStart,
  sameDay,
  shortDay,
  startOfWeek,
  toMinutes,
  upNext,
  useLocalSchedule,
  WEEKDAYS_LONG,
  WEEKDAYS_SHORT,
  weekTitle,
} from './schedule';
import s from './Timetable.module.css';

const TODAY = new Date(SAMPLE_NOW.getFullYear(), SAMPLE_NOW.getMonth(), SAMPLE_NOW.getDate());

type ToastState = { message: string; undo?: () => void } | null;

export function Timetable({ view = 'week' }: { view?: 'day' | 'week' | 'month' | 'agenda' }) {
  usePageBreadcrumb(view === 'week' ? 'Time Table' : view === 'day' ? 'Time Table / Day' : view === 'agenda' ? 'Time Table / Agenda' : 'Time Table / Month');
  const [scheduleOpen, setScheduleOpen] = useState(false);
  // The Ask KAI pill opens Schedule a class on this page (same pattern as Service & Support).
  const openSchedule = useCallback(() => setScheduleOpen(true), []);

  useKaiLauncher(
    useMemo(
      () => ({
        context: 'About your timetable',
        suggestions: ['What does my Thursday look like?', 'Find a free hour for a make-up class'] as [string, string],
        onOpen: openSchedule,
        openLabel: 'Schedule a class or make-up',
      }),
      [openSchedule],
    ),
  );
  const { ask: askKai } = useKai();
  const ask = (q: string) => (/free hour|make-?up|extra class|schedule/i.test(q) ? setScheduleOpen(true) : askKai(q));
  const [params, setParams] = useSearchParams();
  const date = parseIso(params.get('date')) ?? TODAY;
  const setDate = useCallback((d: Date) => setParams(sameDay(d, TODAY) ? {} : { date: iso(d) }), [setParams]);
  const state = useLocalSchedule();
  const [selected, setSelected] = useState<TimetableEvent | null>(null);
  const [prepOpen, setPrepOpen] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const step = (dir: -1 | 1) => setDate(view === 'day' ? addDays(date, dir) : view === 'week' ? addDays(date, 7 * dir) : addMonths(date, dir));

  const title = view === 'day' ? dayTitle(date) : view === 'week' ? weekTitle(startOfWeek(date)) : monthTitle(date);

  const removeLocal = (e: TimetableEvent) => {
    const undo = localSchedule.apply({ remove: [e.id] });
    setSelected(null);
    setToast({
      message: `${e.title} removed from ${shortDay(parseIso(e.date)!)}`,
      undo,
    });
  };

  return (
    <div className={s.page}>
      <PageHeader
        title="Time Table"
        actions={
          <>
            <KaiTaskButton task="plan-week" />
            <Button variant="primary" icon="refresh" to="/class-swaps">
              Swap
            </Button>
          </>
        }
      />

      <WeekSummary stateKey={state} onOpen={setSelected} />

      <DateToolbar view={view} title={title} date={date} onDate={setDate} onStep={step} onToday={() => setDate(TODAY)} />

      <EventDialog
        event={selected}
        onClose={() => setSelected(null)}
        onPrep={() => {
          setSelected(null);
          setPrepOpen(true);
        }}
        onRemove={removeLocal}
      />
      {view === 'week' && <WeekView date={date} stateKey={state} onOpen={setSelected} onPrep={() => setPrepOpen(true)} onToast={setToast} />}
      {view === 'day' && <DayView date={date} stateKey={state} onOpen={setSelected} onToast={setToast} />}
      {view === 'month' && <MonthView date={date} stateKey={state} onOpen={setSelected} onToast={setToast} />}
      {view === 'agenda' && <AgendaView date={date} stateKey={state} onToast={setToast} />}

      <ScheduleClassPanel
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
        onAdd={(ev, note) => {
          const undo = localSchedule.apply({ add: [ev] });
          setScheduleOpen(false);
          setDate(parseIso(ev.date)!);
          setToast({
            message: `${ev.title} added, ${shortDay(parseIso(ev.date)!)} ${ev.start}${note.trim() ? ' · note saved' : ''} (local)`,
            undo,
          });
        }}
      />
      <PrepDialog
        open={prepOpen}
        onClose={() => setPrepOpen(false)}
        onAsk={(q) => {
          setPrepOpen(false);
          ask(q);
        }}
      />
      {toast && (
        <Toast
          message={toast.message}
          onClose={closeToast}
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
        />
      )}
    </div>
  );
}

/* ── Ken42 Time Table summary: 4 stats + next class (left), classes this week chart (right) ── */
const MY_SWAPS = SWAP_SEED.filter((x) => x.state === 'waiting').length;

function WeekSummary({ stateKey, onOpen }: { stateKey: ReturnType<typeof useLocalSchedule>; onOpen: (e: TimetableEvent) => void }) {
  const weekStart = startOfWeek(TODAY);
  const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));
  const classesOn = (d: Date) => eventsOn(d, stateKey).filter((e) => e.category === 'teaching');
  const perDay = days.map((d) => ({ d, events: classesOn(d) }));
  const { bind, tipEl } = useChartTip();
  const weekClasses = perDay.flatMap((x) => x.events);
  const hours = weekClasses.reduce((n, e) => n + durationHours(e), 0);
  const courses = new Set(weekClasses.map((e) => e.courseId ?? e.title)).size;
  const today = classesOn(TODAY);
  const max = Math.max(1, ...perDay.map((x) => x.events.length));
  const next = (() => {
    const e = upNext(SAMPLE_NOW, stateKey);
    return e && e.category === 'teaching' ? e : (weekClasses.find((x) => new Date(`${x.date}T${x.end}:00`) > SAMPLE_NOW) ?? null);
  })();
  const stats: { icon: IconName; label: string; value: string | number; meta?: string; to?: string }[] = [
    { icon: 'calendar', label: 'Today', value: today.length },
    { icon: 'clock', label: 'This week', value: weekClasses.length, meta: formatHours(hours) },
    { icon: 'book', label: 'Courses', value: courses },
    { icon: 'refresh', label: 'My swaps', value: MY_SWAPS, to: '/class-swaps' },
  ];
  return (
    <section className={s.summary} aria-label="This week">
      <div className={s.summaryLeft}>
        <div className={s.statRow}>
          {stats.map((st) => {
            const body = (
              <>
                <span className={s.statHead}>
                  <span className={s.statIcon}>
                    <Icon name={st.icon} size={14} />
                  </span>
                  <span className="label-sm text-secondary">{st.label}</span>
                </span>
                <span className="numeric-lg text-primary tabular">{st.value}</span>
                {st.meta && <span className="body-xs text-tertiary">{st.meta}</span>}
              </>
            );
            return st.to ? (
              <Link key={st.label} to={st.to} className={cx(s.statCard, s.statLink)}>
                {body}
              </Link>
            ) : (
              <div key={st.label} className={s.statCard}>
                {body}
              </div>
            );
          })}
        </div>
        <div className={s.nextCard}>
          <h2 className="heading-sm text-primary">Next class</h2>
          {next ? (
            <div className={s.nextRow}>
              <span className={s.nextWhen}>
                <span className="label-md text-primary tabular">{next.start}</span>
                <span className="body-xs text-tertiary">{relativeStart(next, SAMPLE_NOW)}</span>
              </span>
              <span className={s.nextText}>
                <span className="label-md text-primary">{next.title}</span>
                <span className="body-xs text-secondary">
                  {next.start}–{next.end} · {next.place}
                </span>
              </span>
              <span className={s.nextActions}>
                <Button size="sm" onClick={() => onOpen(next)}>
                  Open
                </Button>
                <Button size="sm" variant="primary" icon="check" to="/attendance/mark">
                  Mark attendance
                </Button>
              </span>
            </div>
          ) : (
            <p className="body-sm text-secondary">No more classes this week.</p>
          )}
        </div>
      </div>
      <div className={s.chartCard}>
        <div className={s.chartHead}>
          <h2 className="heading-sm text-primary">Classes this week</h2>
        </div>
        <div className={s.bars}>
          {tipEl}
          {perDay.map((x) => {
            const isToday = sameDay(x.d, TODAY);
            return (
              <div
                key={iso(x.d)}
                className={s.barCol}
                {...bind(iso(x.d), {
                  title: `${WEEKDAYS_SHORT[x.d.getDay()]}${isToday ? ' (today)' : ''}`,
                  rows: [{ label: 'Classes', value: String(x.events.length), color: 'var(--brand-600, #173b9b)' }],
                })}
              >
                <span className="label-sm text-primary tabular">{x.events.length || ''}</span>
                <span className={s.barTrack}>
                  <span className={cx(s.barFill, isToday && s.barToday)} style={{ height: `${(x.events.length / max) * 100}%` }} />
                </span>
                <span className={cx('body-xs', isToday ? 'text-primary' : 'text-tertiary', isToday && s.barDayToday)}>{WEEKDAYS_SHORT[x.d.getDay()]}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

type ViewProps = {
  date: Date;
  /** Local schedule snapshot; passed so views re-render when it changes */
  stateKey: ReturnType<typeof localSchedule.get>;
  onOpen: (e: TimetableEvent) => void;
  onToast: (t: ToastState) => void;
};

/* ── Shared calendar look: the student Timetable classes (t) so both portals stay identical ── */
const kindClass = (e: TimetableEvent) => (e.category === 'meeting' ? t.meeting : e.category === 'teaching' ? (/^lab/i.test(e.place) ? t.lab : /^tutorial/i.test(e.place) ? t.tutorial : undefined) : t.tutorial);
const barClass = (e: TimetableEvent) => (e.category === 'meeting' ? s.barAi : e.category === 'teaching' ? (/^lab/i.test(e.place) ? s.barLab : /^tutorial/i.test(e.place) ? s.barMuted : undefined) : s.barMuted);
const isPastEvent = (e: TimetableEvent) => new Date(`${e.date}T${e.end}:00`) <= SAMPLE_NOW;

/** Side-by-side lanes for events that overlap in one day column */
function layoutLanes(list: TimetableEvent[]) {
  const sorted = [...list].sort((a, b) => a.start.localeCompare(b.start));
  const out: { e: TimetableEvent; lane: number; lanes: number }[] = [];
  let cluster: typeof out = [];
  let ends: number[] = [];
  let clusterEnd = 0;
  const flush = () => {
    cluster.forEach((c) => (c.lanes = ends.length));
    out.push(...cluster);
    cluster = [];
    ends = [];
  };
  for (const e of sorted) {
    const st = toMinutes(e.start);
    if (cluster.length && st >= clusterEnd) flush();
    let lane = ends.findIndex((x) => x <= st);
    if (lane < 0) lane = ends.length;
    ends[lane] = toMinutes(e.end);
    clusterEnd = Math.max(clusterEnd, toMinutes(e.end));
    cluster.push({ e, lane, lanes: 1 });
  }
  flush();
  return out;
}

function WeekGrid({ byDay, suggestion, onOpen }: { byDay: { d: Date; events: TimetableEvent[] }[]; suggestion: TimetableEvent | null; onOpen: (e: TimetableEvent) => void }) {
  const cols = byDay.slice(5).some((b) => b.events.length > 0 || (suggestion && sameDay(b.d, parseIso(suggestion.date)!))) ? byDay : byDay.slice(0, 5);
  const all = [...cols.flatMap((b) => b.events), ...(suggestion ? [suggestion] : [])];
  const first = all.length ? Math.floor(Math.min(...all.map((e) => toMinutes(e.start))) / 60) : 9;
  const last = all.length ? Math.ceil(Math.max(...all.map((e) => toMinutes(e.end))) / 60) : 17;
  const hours = Array.from({ length: Math.max(1, last - first) }, (_, i) => first + i);
  const nowTop = SAMPLE_NOW.getHours() * 60 + SAMPLE_NOW.getMinutes() - first * 60;
  return (
    <div className={t.grid} style={{ gridTemplateColumns: `48px repeat(${cols.length}, minmax(0, 1fr))` }} role="grid" aria-label="Week timetable">
      <div className={t.corner} />
      {cols.map(({ d }) => {
        const today = sameDay(d, TODAY);
        return (
          <div key={iso(d)} className={cx(t.dayHead, today && t.today)} role="columnheader" aria-current={today ? 'date' : undefined}>
            <span className={cx('label-md', t.dayNum)}>{d.getDate()}</span>
            <span className={cx('body-sm', today ? 'text-link' : 'text-primary')}>{WEEKDAYS_SHORT[d.getDay()]}</span>
          </div>
        );
      })}
      <div className={t.times}>
        {hours.map((h) => (
          <span key={h} className={cx('body-xs text-secondary', t.time)}>
            {String(h).padStart(2, '0')}:00
          </span>
        ))}
      </div>
      {cols.map(({ d, events }) => {
        const today = sameDay(d, TODAY);
        const list = suggestion && sameDay(d, parseIso(suggestion.date)!) ? [...events, suggestion] : events;
        return (
          <div key={iso(d)} className={cx(t.dayCol, today && t.today)}>
            {hours.map((h) => (
              <div key={h} className={t.cell} />
            ))}
            {layoutLanes(list).map(({ e, lane, lanes }) => {
              const style = {
                top: toMinutes(e.start) - first * 60 + 4,
                height: toMinutes(e.end) - toMinutes(e.start) - 8,
                left: `calc(${(lane / lanes) * 100}% + var(--space-6))`,
                right: 'auto',
                width: `calc(${100 / lanes}% - var(--space-12))`,
              };
              const body = (
                <>
                  <span className="label-sm text-primary">
                    {(e.prepReady || e === suggestion) && (
                      <span className={s.kaiMark} aria-label={e === suggestion ? 'Suggested by KAI' : 'Prep brief ready'}>
                        <Icon name="sparkles" size={12} />
                      </span>
                    )}
                    {e.title}
                  </span>
                  <span className="body-xs text-secondary">
                    {e.start} · {e.place.split(' · ').pop()}
                  </span>
                </>
              );
              return e === suggestion ? (
                <div key={e.id} className={cx(t.item, t.meeting)} style={style}>
                  {body}
                </div>
              ) : (
                <button
                  key={e.id}
                  type="button"
                  className={cx(t.item, kindClass(e), isPastEvent(e) && t.past)}
                  style={style}
                  onClick={() => onOpen(e)}
                  aria-label={`${e.title}, ${e.start} to ${e.end}, ${e.place}. Show details`}
                >
                  {body}
                </button>
              );
            })}
            {today && nowTop > 0 && nowTop < hours.length * 60 && <div className={t.nowLine} style={{ top: nowTop }} aria-label={`Now, ${SAMPLE_NOW.getHours()}:${String(SAMPLE_NOW.getMinutes()).padStart(2, '0')}`} />}
          </div>
        );
      })}
    </div>
  );
}

/* ───────────────────────── Week (F04) ───────────────────────── */
type MoveState = 'idle' | 'working' | 'suggested';

function WeekView({ date, stateKey, onOpen, onPrep, onToast }: ViewProps & { onPrep: () => void }) {
  const monday = startOfWeek(date);
  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const byDay = days.map((d) => ({ d, events: eventsOn(d, stateKey) }));
  const weekKey = iso(monday);

  /* Thursday insight: office hours + teaching back to back; suggest Wednesday 14:00 */
  const [move, setMove] = useState<Record<string, MoveState>>({});
  /** Suggest a move runs as a KAI chat; the suggested slot shows dashed in the grid while it is open */
  const [moveChat, setMoveChat] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);
  const thu = days[3];
  const wed = days[2];
  const office = byDay[3].events.find((e) => e.category === 'office');
  const wedFree = !byDay[2].events.some((e) => e.start < '15:00' && e.end > '14:00');
  const showInsight = !!office && wedFree && !hidden.includes(weekKey);
  const moveState = move[weekKey] ?? 'idle';
  const suggestion: TimetableEvent | null =
    office && moveState === 'suggested'
      ? {
          ...office,
          id: `${iso(wed)}:office-moved`,
          date: iso(wed),
          start: '14:00',
          end: '15:00',
          local: true,
        }
      : null;

  const dismiss = () => {
    setHidden((h) => [...h, weekKey]);
    onToast({
      message: 'Insight dismissed for this week',
      undo: () => setHidden((h) => h.filter((k) => k !== weekKey)),
    });
  };
  const acceptMove = () => {
    if (!office || !suggestion) return;
    const undo = localSchedule.apply({
      remove: [office.id],
      add: [suggestion],
    });
    setMoveChat(false);
    setMove((m) => ({ ...m, [weekKey]: 'idle' }));
    onToast({
      message: `Office hours moved to ${shortDay(wed)}, 14:00 (local). No students were booked.`,
      undo,
    });
  };

  /* Stats */
  const all = byDay.flatMap((b) => b.events);
  const sum = (cat: TimetableEvent['category']) => all.filter((e) => e.category === cat).reduce((n, e) => n + durationHours(e), 0);
  const freeDays = byDay.filter((b) => b.events.length === 0).map((b) => WEEKDAYS_SHORT[b.d.getDay()]);

  const next = upNext(SAMPLE_NOW, stateKey);
  const nextIsPrep = next?.id === PREP_BRIEF.eventKey;

  return (
    <div className={s.columns}>
      <div className={s.gridWrap}>
        <WeekGrid byDay={byDay} suggestion={suggestion} onOpen={onOpen} />
      </div>

      <aside className={s.right}>
        <TeachingTasks today={iso(TODAY)} onToast={onToast} />
        <Card>
          <CardHeader
            title="Up next"
            link={
              next
                ? {
                    label: 'View day',
                    to: sameDay(parseIso(next.date)!, TODAY) ? '/timetable/day' : `/timetable/day?date=${next.date}`,
                  }
                : undefined
            }
          />
          {next ? (
            <>
              <button type="button" className={cx(s.upNext, s[`tone_${next.tone}`])} onClick={() => onOpen(next)}>
                <span className={s.bar} aria-hidden="true" />
                <span className={s.upNextText}>
                  <span className="label-sm text-secondary tabular">
                    {next.start} – {next.end} · {relativeStart(next, SAMPLE_NOW)}
                  </span>
                  <span className="heading-sm text-primary">{next.title}</span>
                  <span className="body-xs text-secondary">
                    {next.place}
                    {next.students !== undefined && ` · ${next.students} students`}
                  </span>
                </span>
              </button>
              {nextIsPrep && <KaiNote source={PREP_BRIEF.source}>{PREP_BRIEF.note}</KaiNote>}
              <div className={s.btnRow}>
                {nextIsPrep && (
                  <Button size="sm" variant="ai" onClick={onPrep}>
                    Open prep brief
                  </Button>
                )}
                {next.category === 'teaching' && (
                  <Button size="sm" to="/attendance/mark">
                    Mark attendance
                  </Button>
                )}
              </div>
            </>
          ) : (
            <p className="body-sm text-secondary">Nothing scheduled in the next two weeks.</p>
          )}
        </Card>

        {showInsight && moveState === 'idle' && (
          <KaiInsight
            title={`${WEEKDAYS_LONG[thu.getDay()]} runs four hours back to back`}
            body="Move office hours to Wed 14:00"
            source="· from your timetable and office-hour bookings"
            action={{
              label: 'Suggest a move',
              onClick: () => {
                setMove((m) => ({ ...m, [weekKey]: 'suggested' }));
                setMoveChat(true);
              },
            }}
            dismissLabel="Keep as is"
            onDismiss={dismiss}
          />
        )}
        <KaiTaskPanel
          open={moveChat && !!suggestion}
          onClose={() => {
            setMoveChat(false);
            setMove((m) => ({ ...m, [weekKey]: 'idle' }));
          }}
          title="Move office hours"
          context="Timetable · uses your timetable and office-hour bookings"
          command={`${WEEKDAYS_LONG[thu.getDay()]} runs four hours back to back. Suggest a move.`}
          steps={[
            { text: 'Checked office-hour bookings: no students booked yet' },
            { text: 'Found free hours on other days' },
            {
              text: `${shortDay(wed)} 14:00 to 15:00 is free and keeps a lunch gap on ${shortDay(thu)}`,
            },
          ]}
          resultTitle={`Move office hours to ${shortDay(wed)}, 14:00`}
          rows={[
            {
              label: 'From',
              value: office ? `${shortDay(thu)}, ${office.start} to ${office.end}` : '',
            },
            { label: 'To', value: `${shortDay(wed)}, 14:00 to 15:00` },
            {
              label: 'Students to tell',
              value: 'None · no one is booked',
              tone: 'success',
            },
          ]}
          followUps={[
            {
              label: 'Why Wednesday?',
              reply: `Wednesday 14:00 is the only free hour this week that is not next to another class, and moving off ${shortDay(thu)} gives you a lunch break between 10:00 and 16:00.`,
            },
            {
              label: 'What happens when I confirm?',
              reply: 'Office hours move in your timetable (saved locally). You can undo from the message that appears.',
            },
          ]}
          confirmLabel="Move office hours"
          confirmIcon="calendar"
          onConfirm={acceptMove}
          editLabel="Keep as is"
          onEdit={() => {
            setMoveChat(false);
            setMove((m) => ({ ...m, [weekKey]: 'idle' }));
          }}
          footnote="Nothing changes in your timetable until you move it."
        />
        {showInsight && moveState === 'suggested' && suggestion && (
          <KaiInsight
            source="from your timetable and office-hour bookings"
            title={`Move office hours to ${shortDay(wed)}, 14:00`}
            actions={
              <>
                <Button size="sm" onClick={acceptMove}>
                  Move office hours
                </Button>
                <Button size="sm" onClick={() => setMove((m) => ({ ...m, [weekKey]: 'idle' }))}>
                  Discard
                </Button>
              </>
            }
          />
        )}

        <Card>
          <CardHeader title="This week" />
          <dl className={s.statList}>
            <div>
              <dt className="body-sm text-secondary">Teaching hours</dt>
              <dd className="label-md text-primary tabular">{formatHours(sum('teaching'))}</dd>
            </div>
            <div>
              <dt className="body-sm text-secondary">Meetings and mentorship</dt>
              <dd className="label-md text-primary tabular">{formatHours(sum('meeting'))}</dd>
            </div>
            <div>
              <dt className="body-sm text-secondary">Office hours</dt>
              <dd className="label-md text-primary tabular">{formatHours(sum('office'))}</dd>
            </div>
            {sum('personal') > 0 && (
              <div>
                <dt className="body-sm text-secondary">Blocks you added</dt>
                <dd className="label-md text-primary tabular">{formatHours(sum('personal'))}</dd>
              </div>
            )}
            <div>
              <dt className="body-sm text-secondary">Free days</dt>
              <dd className="label-md text-primary">{freeDays.length ? freeDays.join(', ') : 'None'}</dd>
            </div>
          </dl>
        </Card>
      </aside>
    </div>
  );
}

/* ───────────────────────── Agenda (reference Calendar · Agenda + Calendars + My Teaching Tasks) ───────────────────────── */
function AgendaView({ date, stateKey, onToast }: Omit<ViewProps, 'onOpen'>) {
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const last = new Date(date.getFullYear(), date.getMonth() + 1, 0);
  const all = useCalendarItems(first, last, stateKey);
  const [shown, setShown] = useState<CalendarKind[]>(CALENDAR_KINDS.map((k) => k.id));
  return (
    <div className={s.columns}>
      <div className={s.gridWrap}>
        <AgendaCards month={date} items={all.filter((i) => shown.includes(i.kind))} today={iso(TODAY)} />
      </div>
      <aside className={s.right}>
        <TeachingTasks today={iso(TODAY)} onToast={onToast} />
        <CalendarsFilter items={all} shown={shown} onChange={setShown} />
      </aside>
    </div>
  );
}

const KIND_ROW: Record<CalendarKind, string | undefined> = { session: undefined, quiz: t.catQuiz, assignment: t.catAssignment, forum: t.catForum, exam: t.catExam, meeting: t.catMeeting };

/** Agenda in the student look: one card, a heading per day, rows with a 3px bar. */
function AgendaCards({ month, items, today }: { month: Date; items: CalendarItem[]; today: string }) {
  const days = [...new Set(items.map((i) => i.date))];
  if (!days.length) return <EmptyState icon="calendar" title={`Nothing in ${MONTHS_LONG[month.getMonth()]}`} body="Turn on more calendars, or move to another month." />;
  return (
    <Card className={t.agenda} aria-label={`${MONTHS_LONG[month.getMonth()]} agenda`}>
      {days.map((day) => (
        <section key={day} className={t.agendaDay} aria-label={shortDay(parseIso(day)!)}>
          <p className={cx('label-md', day === today ? 'text-link' : 'text-primary')}>
            {shortDay(parseIso(day)!)} <span className="body-xs text-tertiary">· {relDay(day, today)}</span>
          </p>
          <ul className={t.agendaList}>
            {items
              .filter((i) => i.date === day)
              .map((i) => {
                const kind = CALENDAR_KINDS.find((k) => k.id === i.kind)!;
                const body = (
                  <>
                    <span className="label-sm text-secondary tabular">{i.time}</span>
                    <span className={t.agendaText}>
                      <span className="label-md text-primary">{i.title}</span>
                      <span className="body-xs text-secondary">
                        {kind.label} · {i.meta}
                      </span>
                    </span>
                  </>
                );
                const cls = cx(t.agendaRow, KIND_ROW[i.kind]);
                return (
                  <li key={i.kind + i.id + i.date}>
                    {i.to ? (
                      <Link to={i.to} className={cx(cls, s.agendaLink)}>
                        {body}
                      </Link>
                    ) : (
                      <div className={cls}>{body}</div>
                    )}
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </Card>
  );
}

/* ───────────────────────── Day (F04.1) ───────────────────────── */
function DayView({ date, stateKey, onOpen, onToast }: ViewProps) {
  const events = eventsOn(date, stateKey);
  const [hidden, setHidden] = useState<string[]>([]);
  const key = iso(date);
  const gap = freeGaps(events).sort((a, b) => b.end - b.start - (a.end - a.start))[0];
  const hours = gap ? Math.floor((gap.end - gap.start) / 60) : 0;
  const isSample = key === '2026-11-24' && gap && fromMinutes(gap.start) === '12:00' && fromMinutes(gap.end) === '15:00';
  const showInsight = events.length > 0 && gap && !hidden.includes(key);

  const [blockChat, setBlockChat] = useState(false);
  const block = () => {
    setBlockChat(false);
    if (!gap) return;
    const len = Math.min(90, gap.end - gap.start);
    const ev: TimetableEvent = {
      id: `${key}:grading-${gap.start}`,
      date: key,
      start: fromMinutes(gap.start),
      end: fromMinutes(gap.start + len),
      title: 'Grading · Assignment 2',
      place: 'Cognitive Psychology · your desk',
      tone: 'neutral',
      category: 'personal',
      local: true,
    };
    const undo = localSchedule.apply({ add: [ev] });
    setHidden((h) => [...h, key]);
    onToast({
      message: `Grading block added, ${ev.start} to ${ev.end} (local)`,
      undo: () => {
        undo();
        setHidden((h) => h.filter((k) => k !== key));
      },
    });
  };

  return (
    <div className={s.columns}>
      <div className={s.gridWrap}>
        {events.length === 0 ? (
          <EmptyState icon="calendar" title="No classes or meetings" body="This day is free. Use the arrows or the date field to see another day." />
        ) : (
          <Card>
            <ul className={t.dayList} aria-label={`Schedule for ${dayTitle(date)}`}>
              {events.map((e) => (
                <li key={e.id} className={cx(t.dayItem, kindClass(e), isPastEvent(e) && t.past)}>
                  <button type="button" className={s.dayMain} onClick={() => onOpen(e)} aria-label={`${e.title}, ${e.start} to ${e.end}, ${e.place}. Show details`}>
                    <span className={t.dayTime}>
                      <span className="label-md text-primary tabular">{e.start}</span>
                      <span className="body-xs text-secondary tabular">{e.end}</span>
                    </span>
                    <span className={t.grow}>
                      <span className="label-md text-primary">{e.title}</span>
                      <span className="body-xs text-secondary">
                        {e.place}
                        {e.students !== undefined && ` · ${e.students} students`}
                        {e.local && ' · added by you'}
                      </span>
                      {e.kaiNote && (
                        <span className={cx('body-xs text-primary', s.dayNote)}>
                          <span className="text-ai">
                            <Icon name="sparkles" size={14} />
                          </span>
                          {e.kaiNote.text}
                        </span>
                      )}
                    </span>
                  </button>
                  {e.changed && <Badge tone="warning">Changed</Badge>}
                  {e.category === 'teaching' ? (
                    <Button size="sm" icon="check" to="/attendance/mark">
                      Mark attendance
                    </Button>
                  ) : (
                    <Button size="sm" onClick={() => onOpen(e)}>
                      Open
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </Card>
        )}
      </div>
      <aside className={s.right}>
        <TeachingTasks today={iso(TODAY)} onToast={onToast} />
        {gap && (
          <KaiTaskPanel
            open={blockChat}
            onClose={() => setBlockChat(false)}
            title="Block time for grading"
            context="Timetable · uses your timetable and pending tasks"
            command="Block time to grade Assignment 2."
            steps={[
              {
                text: `Found ${hours} free ${hours === 1 ? 'hour' : 'hours'}, ${fromMinutes(gap.start)} to ${fromMinutes(gap.end)}`,
              },
              {
                text: 'Assignment 2 for Cognitive Psychology takes about 90 minutes at your usual pace',
              },
              { text: 'Drafted one grading block at the start of the gap' },
            ]}
            resultTitle="Grading · Assignment 2"
            rows={[
              {
                label: 'When',
                value: `${fromMinutes(gap.start)} to ${fromMinutes(gap.start + Math.min(90, gap.end - gap.start))}`,
              },
              { label: 'Where', value: 'Cognitive Psychology · your desk' },
              { label: 'Shown to', value: 'Only you' },
            ]}
            confirmLabel="Add to my timetable"
            confirmIcon="calendar"
            onConfirm={block}
            footnote="Added to your timetable (saved locally). You can undo it."
          />
        )}
        {showInsight && gap && (
          <KaiInsight
            title={`You have ${hours} free ${hours === 1 ? 'hour' : 'hours'} this ${gap.start >= 12 * 60 ? 'afternoon' : 'morning'}`}
            body={
              isSample
                ? '12:00 to 15:00 is open. Grading Assignment 2 for Cognitive Psychology takes about 90 minutes at your usual pace.'
                : `${fromMinutes(gap.start)} to ${fromMinutes(gap.end)} is open. Grading Assignment 2 for Cognitive Psychology takes about 90 minutes at your usual pace.`
            }
            source="· from your timetable and pending tasks"
            action={{
              label: 'Block time for grading',
              onClick: () => setBlockChat(true),
            }}
            dismissLabel="Dismiss"
            onDismiss={() => {
              setHidden((h) => [...h, key]);
              onToast({
                message: 'Insight dismissed',
                undo: () => setHidden((h) => h.filter((k) => k !== key)),
              });
            }}
          />
        )}
      </aside>
    </div>
  );
}

/* ───────────────────────── Month (F04.2) ───────────────────────── */
type PlanState = 'idle' | 'working' | 'suggested';

function MonthView({ date, stateKey, onOpen, onToast }: ViewProps) {
  const navigate = useNavigate();
  const first = new Date(date.getFullYear(), date.getMonth(), 1);
  const daysInMonth = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  const gridStart = startOfWeek(first);
  const weeks = Math.ceil((((first.getDay() + 6) % 7) + daysInMonth) / 7);
  const cells = Array.from({ length: weeks * 7 }, (_, i) => addDays(gridStart, i));
  const monthKey = `${date.getFullYear()}-${date.getMonth()}`;
  const [expanded, setExpanded] = useState<string[]>([]);
  const [plan, setPlan] = useState<Record<string, PlanState>>({});
  /** Plan grading blocks runs as a KAI chat; suggested blocks show dashed in the grid while it is open */
  const [planChat, setPlanChat] = useState(false);
  const [hidden, setHidden] = useState<string[]>([]);
  const planState = plan[monthKey] ?? 'idle';

  const monthDays = useMemo(() => Array.from({ length: daysInMonth }, (_, i) => new Date(date.getFullYear(), date.getMonth(), i + 1)), [date, daysInMonth]);
  const monthEvents = monthDays.map((d) => ({
    d,
    events: eventsOn(d, stateKey),
  }));

  /* Monthly load */
  const teach = (evs: TimetableEvent[]) => evs.filter((e) => e.category === 'teaching').reduce((n, e) => n + durationHours(e), 0);
  const teachingHours = monthEvents.reduce((n, m) => n + teach(m.events), 0);
  const deptMeetings = monthEvents.reduce((n, m) => n + m.events.filter((e) => e.title === 'Department meeting').length, 0);
  const perWeekday = new Map<number, number>();
  monthEvents.forEach(({ d, events }) => perWeekday.set(d.getDay(), Math.max(perWeekday.get(d.getDay()) ?? 0, teach(events))));
  const maxDay = Math.max(0, ...perWeekday.values());
  const longest = [...perWeekday.entries()].filter(([, h]) => h === maxDay && h > 0).map(([wd]) => `${WEEKDAYS_LONG[wd]}s`);
  const weekendDays = monthEvents.filter((m) => isWeekend(m.d));
  const freeWeekend = weekendDays.filter((m) => m.events.length === 0).length;
  const joinList = (xs: string[]) => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);
  const body = [
    longest.length ? `${joinList(longest)} ${longest.length > 1 ? 'are your longest teaching days' : 'is your longest teaching day'}, at ${maxDay} ${maxDay === 1 ? 'hour' : 'hours'} each.` : 'No teaching this month.',
    freeWeekend === weekendDays.length ? `All ${freeWeekend} weekend days are free.` : `${freeWeekend} of ${weekendDays.length} weekend days are free.`,
  ].join(' ');

  /* Suggested grading blocks: first 3 weekdays from today (or the 1st) with a 90-minute gap */
  const suggestions = useMemo(() => {
    const from = first > TODAY ? first : TODAY;
    const out: TimetableEvent[] = [];
    for (const d of monthDays) {
      if (out.length === 3) break;
      if (d < from || isWeekend(d)) continue;
      const evs = eventsOn(d, stateKey);
      const g = freeGaps(evs).find((x) => x.end - x.start >= 90 && (!sameDay(d, SAMPLE_NOW) || x.start >= SAMPLE_NOW.getHours() * 60));
      if (!g) continue;
      out.push({
        id: `${iso(d)}:grading-${g.start}`,
        date: iso(d),
        start: fromMinutes(g.start),
        end: fromMinutes(g.start + 90),
        title: 'Grading block',
        place: 'Your desk',
        tone: 'neutral',
        category: 'personal',
        local: true,
      });
    }
    return out;
  }, [monthDays, first, stateKey]);
  const suggestedByDate = planState === 'suggested' ? suggestions : [];

  const addBlocks = () => {
    setPlanChat(false);
    const undo = localSchedule.apply({ add: suggestions });
    setPlan((p) => ({ ...p, [monthKey]: 'idle' }));
    setHidden((h) => [...h, monthKey]);
    onToast({
      message: `${suggestions.length} grading ${suggestions.length === 1 ? 'block' : 'blocks'} added (local)`,
      undo: () => {
        undo();
        setHidden((h) => h.filter((k) => k !== monthKey));
      },
    });
  };

  const toggle = (k: string) => setExpanded((x) => (x.includes(k) ? x.filter((y) => y !== k) : [...x, k]));
  const openDay = (d: Date) =>
    navigate({
      pathname: '/timetable/day',
      search: sameDay(d, TODAY) ? '' : `?date=${iso(d)}`,
    });

  return (
    <div className={s.columns}>
      <div className={s.monthMain}>
        <div className={t.month} role="grid" aria-label={monthTitle(date)}>
          <div className={t.monthHead} role="row">
            <span className={t.weekCol} aria-hidden="true" />
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((w) => (
              <span key={w} role="columnheader" className={cx('caption-overline', w === 'Sat' || w === 'Sun' ? 'text-tertiary' : 'text-secondary')}>
                {w}
              </span>
            ))}
          </div>
          {Array.from({ length: weeks }, (_, wi) => cells.slice(wi * 7, wi * 7 + 7)).map((row) => (
            <div key={iso(row[0])} className={t.monthRow} role="row">
              <span className={cx('caption-overline text-tertiary', t.weekCol)}>W{weekNo(iso(row[0]))}</span>
              {row.map((d) => {
                const k = iso(d);
                const inMonth = d.getMonth() === date.getMonth();
                const today = sameDay(d, TODAY);
                const evs = eventsOn(d, stateKey);
                const sugg = suggestedByDate.filter((e) => e.date === k);
                const open = expanded.includes(k);
                const visible = open ? evs : evs.slice(0, 3);
                const more = evs.length - visible.length;
                return (
                  <div key={k} role="gridcell" className={cx(t.monthCell, !inMonth && t.monthCellOut, today && t.monthToday)}>
                    <button type="button" className={t.monthDate} aria-label={`Open ${dayTitle(d)} in day view`} onClick={() => openDay(d)}>
                      <span className={cx('label-sm tabular', t.monthNum, !inMonth && 'text-tertiary')}>{d.getDate()}</span>
                      {evs.length > 0 && <span className="body-xs text-tertiary tabular">{evs.length}</span>}
                    </button>
                    {visible.map((e) => (
                      <button key={e.id} type="button" className={cx('body-xs', t.monthEvent, barClass(e))} onClick={() => onOpen(e)} title={`${e.start} ${e.title}`}>
                        {e.title}
                      </button>
                    ))}
                    {sugg.map((e) => (
                      <span key={e.id} className={cx('body-xs', t.monthEvent, s.barAi)}>
                        <Icon name="sparkles" size={12} /> Grading (suggested)
                      </span>
                    ))}
                    {(more > 0 || open) && evs.length > 3 && (
                      <button type="button" className={cx('label-sm text-link', t.moreLink)} aria-expanded={open} onClick={() => toggle(k)}>
                        {open ? 'Show less' : `+${more} more`}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>

        {!hidden.includes(monthKey) && planState === 'idle' && (
          <KaiInsight
            title={`${MONTHS_LONG[date.getMonth()]}: ${teachingHours} teaching hours, ${deptMeetings} department ${deptMeetings === 1 ? 'meeting' : 'meetings'}`}
            body={body}
            source={`· from your ${MONTHS_LONG[date.getMonth()]} timetable`}
            action={{
              label: 'Plan grading blocks',
              onClick: () => {
                setPlan((p) => ({ ...p, [monthKey]: 'suggested' }));
                setPlanChat(true);
              },
            }}
            dismissLabel="Dismiss"
            onDismiss={() => {
              setHidden((h) => [...h, monthKey]);
              onToast({
                message: 'Insight dismissed',
                undo: () => setHidden((h) => h.filter((k) => k !== monthKey)),
              });
            }}
          />
        )}
        <KaiTaskPanel
          open={planChat}
          onClose={() => {
            setPlanChat(false);
            setPlan((p) => ({ ...p, [monthKey]: 'idle' }));
          }}
          title="Plan grading blocks"
          context={`Timetable · uses your ${MONTHS_LONG[date.getMonth()]} timetable and pending grading`}
          command={`Plan grading blocks for ${MONTHS_LONG[date.getMonth()]}.`}
          steps={[
            {
              text: 'Read pending grading: Assignment 2, about 90 minutes a sitting',
            },
            { text: 'Looked for 90-minute gaps on weekdays from today' },
            suggestions.length
              ? {
                  text: `Drafted ${suggestions.length} ${suggestions.length === 1 ? 'block' : 'blocks'}`,
                }
              : { text: 'No 90-minute gaps left this month', warn: true },
          ]}
          resultTitle={suggestions.length ? `${suggestions.length} grading ${suggestions.length === 1 ? 'block' : 'blocks'}` : 'No blocks to add'}
          rows={suggestions.map((e) => ({
            label: shortDay(parseIso(e.date)!),
            value: `${e.start} to ${e.end} · ${e.place}`,
          }))}
          confirmLabel={suggestions.length ? `Add ${suggestions.length} ${suggestions.length === 1 ? 'block' : 'blocks'}` : 'Add blocks'}
          confirmIcon="calendar"
          blocked={!suggestions.length}
          onConfirm={addBlocks}
          footnote="Shown with a sparkle in the grid. Nothing is added until you confirm; you can undo."
        />
        {!hidden.includes(monthKey) && planState === 'suggested' && (
          <KaiInsight
            source={`from your ${MONTHS_LONG[date.getMonth()]} timetable and pending grading`}
            title={suggestions.length ? `${suggestions.length} grading ${suggestions.length === 1 ? 'block' : 'blocks'} suggested` : 'No 90-minute gaps left this month'}
            actions={
              <>
                {suggestions.length > 0 && (
                  <Button size="sm" onClick={addBlocks}>
                    Add {suggestions.length} {suggestions.length === 1 ? 'block' : 'blocks'}
                  </Button>
                )}
                <Button size="sm" onClick={() => setPlan((p) => ({ ...p, [monthKey]: 'idle' }))}>
                  {suggestions.length ? 'Discard' : 'Close'}
                </Button>
              </>
            }
          >
            {suggestions.length > 0 && (
              <>
                <ul className={s.suggestList}>
                  {suggestions.map((e) => (
                    <li key={e.id} className="body-sm text-secondary tabular">
                      {shortDay(parseIso(e.date)!)} · {e.start} to {e.end}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </KaiInsight>
        )}
      </div>
      <aside className={s.right}>
        <TeachingTasks today={iso(TODAY)} onToast={onToast} />
      </aside>
    </div>
  );
}

/* ───────────────────────── Dialogs ───────────────────────── */
const CATEGORY_LABEL: Record<TimetableEvent['category'], string> = {
  teaching: 'Class',
  meeting: 'Meeting',
  office: 'Office hours',
  personal: 'Your block',
};

function EventDialog({ event, onClose, onPrep, onRemove }: { event: TimetableEvent | null; onClose: () => void; onPrep: () => void; onRemove: (e: TimetableEvent) => void }) {
  const d = event ? parseIso(event.date)! : null;
  const canMark = event?.category === 'teaching' && (event.students ?? 0) > 0;
  return (
    <InlinePanel
      open={!!event}
      onClose={onClose}
      title={event?.title}
      description={event && d ? `${dayTitle(d)} · ${event.start} to ${event.end}` : undefined}
      footer={
        event && (
          <>
            <Button onClick={onClose}>Close</Button>
            {event.local && (
              <Button variant="danger" onClick={() => onRemove(event)}>
                Remove block
              </Button>
            )}
            {event.courseId && COURSE_ROUTES[event.courseId] && <Button to={COURSE_ROUTES[event.courseId]}>Open course</Button>}
            {canMark && (
              <Button variant="primary" to="/attendance/mark">
                Mark attendance
              </Button>
            )}
          </>
        )
      }
    >
      {event && (
        <div className={s.detail}>
          <dl className={s.detailList}>
            <div>
              <dt className="body-xs text-tertiary">Type</dt>
              <dd className="body-sm text-primary">
                <span className={cx(s.dot, s[`dot_${event.tone}`])} aria-hidden="true" /> {CATEGORY_LABEL[event.category]}
                {event.local && ' · added by you (local)'}
              </dd>
            </div>
            <div>
              <dt className="body-xs text-tertiary">Where</dt>
              <dd className="body-sm text-primary">{event.place}</dd>
            </div>
            {event.changed && (
              <div>
                <dt className="body-xs text-tertiary">Changed</dt>
                <dd className="body-sm text-primary">{event.changed}</dd>
              </div>
            )}
            {event.students !== undefined && (
              <div>
                <dt className="body-xs text-tertiary">{event.category === 'meeting' ? 'Advisees' : 'Students'}</dt>
                <dd className="body-sm text-primary tabular">{event.students === 0 ? '0 · enrolment still open' : event.students}</dd>
              </div>
            )}
          </dl>
          {event.kaiNote && <KaiNote source={event.kaiNote.source}>{event.kaiNote.text}</KaiNote>}
          {event.prepReady && (
            <Button size="sm" variant="ai" onClick={onPrep}>
              Open prep brief
            </Button>
          )}
        </div>
      )}
    </InlinePanel>
  );
}

function PrepDialog({ open, onClose, onAsk }: { open: boolean; onClose: () => void; onAsk: (q: string) => void }) {
  return (
    <KaiTaskPanel
      open={open}
      onClose={onClose}
      title="Prep brief · Environmental Psychology"
      context={`Timetable · ${PREP_BRIEF.source.replace(/^from /i, 'uses ')}`}
      command="Prep me for today’s Environmental Psychology class."
      intro="Tuesday, 24 November 2026 · 11:00 to 12:00 · Lab 3B · 5 students. Here is what I looked at for this class."
      steps={[
        { text: PREP_BRIEF.note },
        {
          text: `Collected ${PREP_BRIEF.doubts.length} doubts students raised this week`,
        },
        { text: 'Drafted a short opening that answers them first' },
      ]}
      resultTitle="Prep brief"
      preview={
        <div className={s.detail}>
          <div className={s.prepBlock}>
            <h3 className="caption-overline text-tertiary">Doubts this week</h3>
            <ul className={s.prepList}>
              {PREP_BRIEF.doubts.map((q) => (
                <li key={q} className="body-sm text-primary">
                  {q}
                </li>
              ))}
            </ul>
          </div>
          <div className={s.prepBlock}>
            <h3 className="caption-overline text-tertiary">Suggested opening (draft)</h3>
            <ol className={s.prepList}>
              {PREP_BRIEF.plan.map((p) => (
                <li key={p} className="body-sm text-primary">
                  {p}
                </li>
              ))}
            </ol>
          </div>
        </div>
      }
      followUps={[
        {
          label: 'Why open with these doubts?',
          reply: 'They came up most in Ask-this-course this week. Answering them in the first ten minutes clears the ground for the new topic.',
        },
        {
          label: 'Expand the opening',
          reply: (
            <ol className={`body-sm text-primary ${s.prepList}`}>
              {PREP_BRIEF.plan.map((p, i) => (
                <li key={p}>
                  {p}
                  {i === 0 ? ' Ask one student to restate the idea in their own words before you move on.' : ' Leave two minutes for questions.'}
                </li>
              ))}
            </ol>
          ),
        },
      ]}
      confirmLabel="Done"
      onConfirm={onClose}
      editLabel="Continue in Ask KAI"
      onEdit={() => onAsk('Expand the prep brief for today’s Environmental Psychology class')}
      footnote="A draft for you only. Nothing is shared with students."
    />
  );
}
