import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { FloatingPanel } from '@/components/kai/FloatingPanel';
import { KaiNote } from '@/components/composites';
import { SlotPicker, type SlotOption } from '@/components/kai/SlotPicker';
import { ReplyAssist } from '@/components/kai/ReplyAssist';
import type { EventTone, TimetableEvent } from '@/data/timetable.sample';
import s from './ScheduleClassPanel.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type Kind = 'makeup' | 'extra' | 'office';
type Course = { id: string; name: string; code: string; students: number; tone: EventTone };
type Slot = { date: string; start: string; end: string; place: string };

const KINDS: { id: Kind; label: string; icon: IconName }[] = [
  { id: 'makeup', label: 'Make-up class', icon: 'calendar' },
  { id: 'extra', label: 'Extra class', icon: 'plus' },
  { id: 'office', label: 'Office hours', icon: 'users' },
];
const COURSES: Course[] = [
  { id: 'psy-301', name: 'Cognitive Psychology', code: 'PSY-301', students: 8, tone: 'info' },
  { id: 'psy-503', name: 'Research Methods', code: 'PSY-503', students: 5, tone: 'warning' },
  { id: 'psy-512', name: 'Environmental Psychology', code: 'PSY-512', students: 5, tone: 'success' },
  { id: 'psy-305l', name: 'Psychometrics Practicum', code: 'PSY-305L', students: 6, tone: 'danger' },
];

/** SAMPLE suggestions: free for you, the room, and most students (from timetables and room bookings). */
const SLOTS: Record<string, SlotOption<Slot>[]> = {
  'psy-301': [
    { label: 'Wed 25 Nov, 11:00–12:00 · Room 201', why: 'You and all 8 students are free', value: { date: '2026-11-25', start: '11:00', end: '12:00', place: 'Room 201' } },
    { label: 'Thu 26 Nov, 16:00–17:00 · Room 201', why: '7 of 8 students free · Rohan has a lab', value: { date: '2026-11-26', start: '16:00', end: '17:00', place: 'Room 201' } },
    { label: 'Mon 30 Nov, 11:00–12:00 · Room 204', why: 'All 8 students free · projector', value: { date: '2026-11-30', start: '11:00', end: '12:00', place: 'Room 204' } },
  ],
  'psy-503': [
    { label: 'Wed 25 Nov, 14:00–15:00 · Room 114', why: 'You and all 5 students are free', value: { date: '2026-11-25', start: '14:00', end: '15:00', place: 'Room 114' } },
    { label: 'Fri 27 Nov, 09:00–10:00 · Room 114', why: 'All 5 students free', value: { date: '2026-11-27', start: '09:00', end: '10:00', place: 'Room 114' } },
  ],
  'psy-512': [
    { label: 'Wed 25 Nov, 14:00–15:00 · Lab 3B', why: 'You and all 5 students are free', value: { date: '2026-11-25', start: '14:00', end: '15:00', place: 'Lab 3B' } },
    { label: 'Mon 30 Nov, 11:00–12:00 · Lab 3B', why: '4 of 5 students free', value: { date: '2026-11-30', start: '11:00', end: '12:00', place: 'Lab 3B' } },
  ],
  'psy-305l': [
    { label: 'Wed 25 Nov, 14:00–16:00 · Psych Lab 2', why: 'Lab free · all 6 students free', value: { date: '2026-11-25', start: '14:00', end: '16:00', place: 'Psych Lab 2' } },
    { label: 'Mon 30 Nov, 15:00–17:00 · Psych Lab 2', why: 'Lab free · 5 of 6 students free', value: { date: '2026-11-30', start: '15:00', end: '17:00', place: 'Psych Lab 2' } },
  ],
  office: [
    { label: 'Wed 25 Nov, 14:00–15:00 · Cabin 12', why: 'Free after your morning lecture', value: { date: '2026-11-25', start: '14:00', end: '15:00', place: 'Cabin 12' } },
    { label: 'Fri 27 Nov, 14:00–15:00 · Cabin 12', why: 'Before your Psychometrics lab', value: { date: '2026-11-27', start: '14:00', end: '15:00', place: 'Cabin 12' } },
  ],
};

const kindLabel = (k: Kind) => KINDS.find((x) => x.id === k)!.label;

/**
 * Schedule a class with KAI (Timetable). Pick what and which course; KAI suggests times when you,
 * a room and the students are free; a note to students is drafted for review. Adds to the timetable
 * in this browser only; nothing is sent.
 */
export function ScheduleClassPanel({ open, onClose, onAdd }: { open: boolean; onClose: () => void; onAdd: (ev: TimetableEvent, note: string) => void }) {
  const [kind, setKind] = useState<Kind | null>(null);
  const [course, setCourse] = useState<Course | null>(null);
  const [slot, setSlot] = useState<SlotOption<Slot> | null>(null);
  const [note, setNote] = useState('');
  const reset = () => {
    setKind(null);
    setCourse(null);
    setSlot(null);
    setNote('');
  };
  const close = () => {
    reset();
    onClose();
  };
  const needsCourse = kind !== null && kind !== 'office';
  const slotKey = kind === 'office' ? 'office' : course?.id;
  const slots = slotKey ? SLOTS[slotKey] : [];

  const add = () => {
    if (!kind || !slot?.value) return;
    const v = slot.value;
    onAdd(
      {
        id: `${v.date}:kai-${kind}-${v.start}`,
        date: v.date,
        start: v.start,
        end: v.end,
        title: kind === 'office' ? 'Office hours' : `${course!.name} · ${kindLabel(kind)}`,
        place: `${kindLabel(kind)} · ${v.place}`,
        tone: course?.tone ?? 'neutral',
        category: kind === 'office' ? 'office' : 'teaching',
        courseId: course?.id,
        students: course?.students,
        local: true,
      },
      note,
    );
    reset();
  };

  const draftNote = () => {
    const v = slot?.value;
    const when = slot?.label.split(' · ')[0] ?? '';
    if (kind === 'office') return `Hi all,\n\nI’m holding extra office hours on ${when} in ${v?.place}. Drop in with any questions on the assignments.\n\nThanks,\nMallika`;
    return `Hi all,\n\nI’ve scheduled a ${kindLabel(kind!).toLowerCase()} for ${course?.name} on ${when} in ${v?.place}. ${kind === 'makeup' ? 'It covers the session we missed, and attendance will be taken.' : 'It’s a revision session before the next assessment.'}\n\nThanks,\nMallika`;
  };

  return (
    <FloatingPanel
      open={open}
      onClose={close}
      title={
        <span className={s.title}>
          <span className={s.mark} aria-hidden="true">
            <Icon name="sparkles" size={16} />
          </span>
          <span className={s.titleText}>
            <span className="heading-sm text-primary">Schedule a class</span>
          </span>
        </span>
      }
      footer={
        <div className={s.foot}>
          <Button size="sm" onClick={close}>
            Cancel
          </Button>
          <Button size="sm" variant="primary" icon="plus" disabled={!slot} onClick={add}>
            Add to timetable
          </Button>
        </div>
      }
    >
      <section className={s.step} aria-labelledby="sc-what">
        <h3 id="sc-what" className="label-md text-primary">
          What do you want to schedule?
        </h3>
        <div className={s.chips}>
          {KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              aria-pressed={kind === k.id}
              className={cx('label-sm', s.chip, kind === k.id && s.chipOn)}
              onClick={() => {
                setKind(k.id);
                setSlot(null);
                setNote('');
                if (k.id === 'office') setCourse(null);
              }}
            >
              <Icon name={k.icon} size={14} />
              {k.label}
            </button>
          ))}
        </div>
      </section>

      {needsCourse && (
        <section className={s.step} aria-labelledby="sc-course">
          <h3 id="sc-course" className="label-md text-primary">
            Which course?
          </h3>
          <div className={s.chips}>
            {COURSES.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={course?.id === c.id}
                className={cx('label-sm', s.chip, course?.id === c.id && s.chipOn)}
                onClick={() => {
                  setCourse(c);
                  setSlot(null);
                  setNote('');
                }}
              >
                {c.code} · {c.name}
              </button>
            ))}
          </div>
        </section>
      )}

      {slotKey && (
        <section className={s.step} aria-labelledby="sc-when">
          <h3 id="sc-when" className="label-md text-primary">
            When?
          </h3>
          <KaiNote source={`From your timetable, room bookings${course ? ` and ${course.code} students’ timetables` : ''} · updated 08:02`}>
            {kind === 'office'
              ? 'Free in your timetable; Cabin 12 open'
              : 'Free for you, a room and most students'}
          </KaiNote>
          <SlotPicker
            key={slotKey}
            label="Suggested times"
            slots={slots}
            picked={slot?.label}
            onPick={(sl) => setSlot(sl)}
            onPickDate={(iso, label) =>
              setSlot({ label: `${label}, 16:00–17:00 · room to confirm`, why: 'You picked this date', value: { date: iso, start: '16:00', end: '17:00', place: 'Room to confirm' } })
            }
          />
          {slot && (
            <button type="button" className="label-sm text-link" style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', alignSelf: 'flex-start' }} onClick={() => setSlot(null)}>
              Choose a different time
            </button>
          )}
        </section>
      )}

      {slot && (
        <section className={s.step}>
          <ReplyAssist
            key={slot.label}
            id="sc-note"
            label={kind === 'office' ? 'Note to your advisees (optional)' : `Note to ${course?.code} students (optional)`}
            value={note}
            onChange={(t) => setNote(t)}
            autoDraft="note"
            draftSource="this booking"
            actions={[{ id: 'note', kind: 'draft', label: 'Draft a note to students', draft: draftNote }]}
          />
        </section>
      )}
    </FloatingPanel>
  );
}
