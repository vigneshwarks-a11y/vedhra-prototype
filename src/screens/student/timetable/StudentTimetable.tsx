import { useCallback, useState } from 'react';
import { PublishedWeek } from '@/screens/shared/journey/PublishedWeek';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/primitives';
import { Card, CardHeader } from '@/components/composites';
import { InlinePanel } from '@/components/InlinePanel';
import { KaiPromptBar, PageHeader, SegmentedControl, Toast } from '@/components/controls';
import { AgendaList, CalendarNav, CalendarsFilter, EventDialog, MonthGrid, NextSevenDays, useCalendar } from './CalendarViews';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { DAYS, HOURS, NOW, TODAY, backupMeeting, fmt, freeTime, projectMeeting, weekSlots, type Kind, type Slot } from '@/data/student/timetable.sample';
import { AcademicsTabs } from '../shared/AcademicsTabs';
import { GoalToday } from './GoalToday';
import s from './timetable.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');
type TView = 'day' | 'week' | 'month' | 'agenda';
const LAUNCHER = { context: 'About your timetable', suggestions: ['When am I free on Thursday?', 'Do I have any clashes this week?'] as [string, string] };
const STUDY_DRAFT = 'Put my study plan into free slots';
const MEETING_DRAFT = 'Find a time for our project meeting';
const ROW = 60;
const FIRST = HOURS[0];

type ExtraSlot = Slot & { extra: 'meeting' | 'study' };
const STUDY: ExtraSlot[] = [
  { id: 'st1', day: 2, start: 12, end: 14, title: 'Study · OS deadlocks', room: 'Library', kind: 'meeting', extra: 'study' },
  { id: 'st2', day: 3, start: 11, end: 12, title: 'Study · DS trees', room: 'Library', kind: 'meeting', extra: 'study' },
  { id: 'st3', day: 4, start: 12, end: 14, title: 'Study · DBMS normal forms', room: 'Library', kind: 'meeting', extra: 'study' },
];
const isPast = (sl: Slot) => sl.day < TODAY || (sl.day === TODAY && sl.end <= NOW);
const kindClass = (k: Kind | 'study') => (k === 'lab' ? s.lab : k === 'tutorial' ? s.tutorial : k === 'meeting' ? s.meeting : k === 'study' ? s.study : undefined);

/**
 * S04 Timetable: Week (176:2825) · Day (196:19673, `?view=day`) · KAI task Team meeting (190:11146). The reference LMS
 * Calendar lives here too: Month (`?view=month`) and Agenda (`?view=agenda`) over sessions and every deadline, with the
 * Calendars filter, Next 7 days and exam events that preview exam-day mode.
 */
export function StudentTimetable() {
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();
  const [params, setParams] = useSearchParams();
  const rawView = params.get('view');
  const view: TView = rawView === 'day' || rawView === 'month' || rawView === 'agenda' ? rawView : 'week';
  const cal = useCalendar();
  const navigate = useNavigate();
  const [extras, setExtras] = useState<ExtraSlot[]>([]);
  const [taskOpen, setTaskOpen] = useState(false);
  const [studyOpen, setStudyOpen] = useState(false);
  const [detail, setDetail] = useState<Slot | null>(null);
  const [day, setDay] = useState(TODAY);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const all: (Slot & { extra?: 'meeting' | 'study' })[] = [...weekSlots, ...extras];
  const hasMeeting = extras.some((e) => e.extra === 'meeting');
  const hasStudy = extras.some((e) => e.extra === 'study');

  const askStudy = () => (hasStudy ? setToast({ message: 'Your study blocks are already in your free slots' }) : setStudyOpen(true));
  const addStudy = () => {
    setStudyOpen(false);
    if (hasStudy) return setToast({ message: 'Your study blocks are already in your free slots' });
    setExtras((x) => [...x, ...STUDY]);
    setToast({ message: '3 study blocks added to your free slots', undo: () => setExtras((x) => x.filter((e) => e.extra !== 'study')) });
  };
  const book = (slot: Slot) => {
    setTaskOpen(false);
    setExtras((x) => [...x.filter((e) => e.extra !== 'meeting'), { ...slot, extra: 'meeting' }]);
    setToast({
      message: `Room 204 booked for ${DAYS[slot.day].short} ${DAYS[slot.day].n} ${DAYS[slot.day].m} · ${fmt(slot.start)}. 3 invites sent`,
      undo: () => setExtras((x) => x.filter((e) => e.extra !== 'meeting')),
    });
  };
  const onAsk = (q: string) => (q === STUDY_DRAFT ? askStudy() : q === MEETING_DRAFT ? setTaskOpen(true) : ask(q));

  // Month and Agenda fit the screen: no page scroll; long lists scroll inside their own panels
  const fit = view === 'month' || view === 'agenda';
  return (
    <div className={fit ? `${s.page} ${s.pageFit}` : s.page}>
      <PageHeader
        title="Timetable"
        subtitle="Semester 6 · Section A · 30 Nov to 6 Dec 2026"
        actions={
          <>
            <div className={s.headActions}>
              <Button variant="ai" onClick={() => setTaskOpen(true)}>
                {hasMeeting ? 'Project meeting booked' : 'Find a meeting time'}
              </Button>
              <SegmentedControl<TView>
                label="View"
                value={view}
                onChange={(v) => setParams(v === 'week' ? {} : { view: v }, { replace: true })}
                items={[
                  { id: 'day', label: 'Day' },
                  { id: 'week', label: 'Week' },
                  { id: 'month', label: 'Month' },
                  { id: 'agenda', label: 'Agenda' },
                ]}
              />
            </div>
          </>
        }
      />
      <KaiPromptBar topic="your timetable" onAsk={onAsk} prompts={['When am I free on Thursday?', 'Do I have any clashes this week?', { label: STUDY_DRAFT, kind: 'draft' }]} />
      <AcademicsTabs current="timetable" />
      <PublishedWeek key={fit ? 'fit' : 'full'} who="student" defaultOpen={!fit} />
      <EventDialog cal={cal} onNavigate={navigate} />
      {(view === 'month' || view === 'agenda') && (
        <div className={`${s.columns} ${s.columnsFit}`}>
          <div className={s.stack}>
            <CalendarNav cal={cal} view={view} />
            {view === 'month' ? <MonthGrid cal={cal} /> : <AgendaList cal={cal} />}
          </div>
          <div className={s.right}>
            <CalendarsFilter cal={cal} />
            <NextSevenDays cal={cal} />
          </div>
        </div>
      )}
      <InlinePanel
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.title ?? ''}
        description={detail ? `${DAYS[detail.day].long} · ${fmt(detail.start)} to ${fmt(detail.end)} · ${detail.room}${detail.who ? ` · ${detail.who}` : ''}` : undefined}
        footer={
          <>
            <Button onClick={() => setDetail(null)}>Close</Button>
            {detail && (
              <Button
                variant="ai"
                onClick={() => {
                  ask(`What should I prepare for ${detail.title} on ${DAYS[detail.day].short} ${DAYS[detail.day].n} ${DAYS[detail.day].m}?`);
                  setDetail(null);
                }}
              >
                Ask KAI to prep me
              </Button>
            )}
          </>
        }
      />
      {(view === 'week' || view === 'day') && (
        <div className={s.columns}>
          {view === 'week' ? <WeekGrid slots={all} onOpen={setDetail} /> : <DayList day={day} setDay={setDay} slots={all} onAdd={askStudy} studyAdded={hasStudy} />}
          <div className={s.right}>
            <GoalToday />
            <Card>
              <div className={s.stack}>
                <CardHeader title="Next class" />
                <p className="label-md text-primary">Software Engineering</p>
                <p className="body-xs text-secondary">Today · 11:00 · Room 304</p>
                <span className={cx('label-sm', s.pill)}>
                  <Icon name="clock" size={12} /> In 20 min
                </span>
              </div>
            </Card>
            <Card>
              <div className={s.stack}>
                <CardHeader title="Free time this week" />
                {freeTime.map((f) => (
                  <div key={f.day} className={s.row}>
                    <span className="body-sm text-secondary">{f.day}</span>
                    <span className="label-md text-primary tabular">{f.span}</span>
                  </div>
                ))}
                <div className={s.kaiBox}>
                  <Icon name="sparkles" size={14} />
                  <p className="body-sm text-primary">{hasStudy ? 'Study blocks added' : 'Fit your study plan here'}</p>
                  {!hasStudy && (
                    <button type="button" className={cx('label-sm', s.linkBtn)} onClick={addStudy}>
                      Plan it
                    </button>
                  )}
                </div>
              </div>
            </Card>
            <Card>
              <div className={s.stack}>
                <CardHeader title="Key" />
                <ul className={s.key}>
                  <li className="body-sm text-primary">
                    <span className={s.swatch} />
                    Lecture
                  </li>
                  <li className="body-sm text-primary">
                    <span className={cx(s.swatch, s.lab)} />
                    Lab
                  </li>
                  <li className="body-sm text-primary">
                    <span className={cx(s.swatch, s.tutorial)} />
                    Tutorial
                  </li>
                  {extras.length > 0 && (
                    <li className="body-sm text-primary">
                      <span className={cx(s.swatch, s.meeting)} />
                      Added by you
                    </li>
                  )}
                </ul>
              </div>
            </Card>
          </div>
        </div>
      )}

      <KaiTaskPanel
        open={taskOpen}
        onClose={() => setTaskOpen(false)}
        context="Timetable · uses your group’s timetables and room bookings"
        command="Find a time for our project meeting with Rohan, Priya and Kabir."
        steps={[{ text: 'Checked 4 timetables for this week' }, { text: 'Found 2 slots when all 4 of you are free' }, { text: 'Student meeting room 204 is free for the first one' }]}
        resultTitle="Project meeting · 1 hour"
        resultIcon="users"
        rows={[
          { label: 'When', value: 'Thu 3 Dec · 12:00 to 13:00' },
          { label: 'Where', value: 'Student centre, room 204 · up to 8' },
          { label: 'Invites', value: 'Rohan M, Priya N, Kabir S' },
          { label: 'Backup slot', value: 'Fri 4 Dec · 11:00 to 12:00' },
        ]}
        preview={
          <button type="button" className={cx('label-sm', s.linkBtn)} onClick={() => book(backupMeeting)}>
            Pick the backup instead
          </button>
        }
        confirmLabel="Book room and send invites"
        onConfirm={() => book(projectMeeting)}
        footnote="Your teammates see only the meeting time, not your timetable."
      />
      <KaiTaskPanel
        open={studyOpen}
        onClose={() => setStudyOpen(false)}
        context="Timetable · uses your study plan, timetable and free time"
        command="Put my study plan into free slots."
        steps={[
          { text: 'Read your study plan: 3 topics are due before the end-sems' },
          { text: 'Found free slots between classes on Wed, Thu and Fri' },
          { text: 'Gave Operating Systems the longest block, your least-ready subject' },
        ]}
        resultTitle="3 study blocks this week"
        resultIcon="calendar"
        rows={STUDY.map((x) => ({ label: `${DAYS[x.day].short} ${fmt(x.start)} to ${fmt(x.end)}`, value: `${x.title.replace('Study · ', '')} · ${x.room}` }))}
        followUps={[
          { label: 'Why these slots?', reply: 'They are the longest gaps between your classes, so each block fits without rushing. Evenings stay free for assignments.' },
          { label: 'Will my classmates see these?', reply: 'No. Study blocks are personal and only show on your timetable.' },
        ]}
        confirmLabel="Add 3 study blocks"
        confirmIcon="calendar"
        onConfirm={addStudy}
        footnote="Nothing is added until you confirm. You can undo from the message that follows."
      />
      {toast && <Toast tone="success" message={toast.message} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} />}
    </div>
  );
}

function WeekGrid({ slots, onOpen }: { slots: (Slot & { extra?: 'meeting' | 'study' })[]; onOpen: (s: Slot) => void }) {
  return (
    <div className={s.grid} role="grid" aria-label="Week of 23 to 4 December">
      <div className={s.corner} />
      {DAYS.map((d, i) => (
        <div key={d.n} className={cx(s.dayHead, i === TODAY && s.today)} role="columnheader" aria-current={i === TODAY ? 'date' : undefined}>
          <span className={cx('label-md', s.dayNum)}>{d.n}</span>
          <span className={cx('caption-overline', i === TODAY ? 'text-link' : 'text-secondary')}>{d.short}</span>
        </div>
      ))}
      <div className={s.times}>
        {HOURS.map((h) => (
          <span key={h} className={cx('body-xs text-secondary', s.time)}>
            {fmt(h)}
          </span>
        ))}
      </div>
      {DAYS.map((d, i) => (
        <div key={d.n} className={cx(s.dayCol, i === TODAY && s.today)}>
          {HOURS.map((h) => (
            <div key={h} className={s.cell} />
          ))}
          {slots
            .filter((sl) => sl.day === i)
            .map((sl) => (
              <button
                key={sl.id}
                type="button"
                className={cx(s.item, kindClass(sl.extra ?? sl.kind), isPast(sl) && s.past)}
                style={{ top: (sl.start - FIRST) * ROW + 4, height: (sl.end - sl.start) * ROW - 8 }}
                onClick={() => onOpen(sl)}
              >
                <span className="label-sm text-primary">{sl.title}</span>
                <span className="body-xs text-secondary">
                  {fmt(sl.start)} · {sl.room}
                </span>
              </button>
            ))}
          {i === TODAY && <div className={s.nowLine} style={{ top: (NOW - FIRST) * ROW }} aria-label={`Now, ${fmt(NOW)}`} />}
        </div>
      ))}
    </div>
  );
}

type DayEntry = { start: number; end: number; title: string; meta: string; tone: string; past?: boolean; next?: boolean; free?: boolean; suggest?: boolean };

function DayList({ day, setDay, slots, onAdd, studyAdded }: { day: number; setDay: (d: number) => void; slots: (Slot & { extra?: 'meeting' | 'study' })[]; onAdd: () => void; studyAdded: boolean }) {
  const items = slots.filter((sl) => sl.day === day).sort((a, b) => a.start - b.start);
  const entries: DayEntry[] = [];
  let cursor = items[0]?.start ?? 9;
  const nextId = day === TODAY ? items.find((i) => i.start > NOW)?.id : undefined;
  items.forEach((sl) => {
    if (sl.start > cursor) {
      const hrs = sl.start - cursor;
      const suggest = day === TODAY && cursor >= 12 && !studyAdded;
      entries.push({
        start: cursor,
        end: sl.start,
        title: hrs >= 2 ? `Free · ${hrs} hours` : 'Free',
        meta: suggest ? 'KAI suggests: Operating Systems revision (deadlocks)' : '',
        tone: suggest ? s.suggest : s.free,
        free: true,
        suggest,
        past: day < TODAY || (day === TODAY && sl.start <= NOW),
      });
    }
    entries.push({ start: sl.start, end: sl.end, title: sl.title, meta: `${sl.room}${sl.who ? ` · ${sl.who}` : ''}`, tone: kindClass(sl.extra ?? sl.kind) ?? '', past: isPast(sl), next: sl.id === nextId });
    cursor = Math.max(cursor, sl.end);
  });
  if (day === TODAY) entries.push({ start: 18, end: 20, title: 'Build with AI workshop', meta: 'Tech Lab 3 · RSVP’d', tone: s.event });
  const d = DAYS[day];
  return (
    <Card>
      <div className={s.dayNav}>
        <h2 className="heading-sm text-primary">
          {d.long}
          {day === TODAY ? ' · today' : ''}
        </h2>
        <span>
          <IconButton icon="chevron-left" aria-label="Previous day" disabled={day === 0} onClick={() => setDay(day - 1)} />
          <IconButton icon="chevron-right" aria-label="Next day" disabled={day === DAYS.length - 1} onClick={() => setDay(day + 1)} />
        </span>
      </div>
      <ul className={s.dayList}>
        {entries.map((e) => (
          <li key={`${e.start}-${e.title}`} className={cx(s.dayItem, e.tone, e.past && s.past)}>
            <span className={s.dayTime}>
              <span className="label-md text-primary tabular">{fmt(e.start)}</span>
              <span className="body-xs text-secondary tabular">{fmt(e.end)}</span>
            </span>
            <span className={s.grow}>
              <span className={cx('label-md', e.free && !e.suggest ? 'text-secondary' : 'text-primary')}>{e.title}</span>
              {e.meta && <span className={cx('body-xs', e.suggest ? 'text-link' : 'text-secondary')}>{e.meta}</span>}
            </span>
            {e.next && <span className="label-sm text-link">Next</span>}
            {e.suggest && (
              <Button variant="ai" size="sm" onClick={onAdd}>
                Add
              </Button>
            )}
          </li>
        ))}
      </ul>
    </Card>
  );
}
