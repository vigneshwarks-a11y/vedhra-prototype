/**
 * SAMPLE DATA for 10 Timetable (Figma 29:3114). Not real records.
 * Replace with API data; keep the shapes.
 */

export type EventKind = 'lecture' | 'lab' | 'meeting' | 'clash';

export type TimetableEvent = {
  id: string;
  /** 0 = Monday … 4 = Friday */
  day: number;
  /** 'HH:MM' 24-hour */
  start: string;
  end: string;
  title: string;
  place: string;
  kind: EventKind;
  /** Short line shown on the card instead of the place (e.g. "5 away"). */
  cardMeta?: string;
  /** KAI has a prep brief ready for this session. */
  prep?: boolean;
  students?: number;
  course?: string;
  /** Only in these week offsets (0 = week of 23 Nov). Omit = repeats every week. */
  weeks?: number[];
  /** Extra detail shown when the event is selected. */
  note?: string;
};

/** Week 6 starts Mon 23 Nov 2026. Week offset 0. */
export const WEEK0_MONDAY = new Date(2026, 10, 23);
export const WEEK0_NUMBER = 6;

/** SAMPLE "now": Tue 24 Nov 2026, 10:20. Fixed so the screen is deterministic. */
export const SAMPLE_NOW = { weekOffset: 0, day: 1, time: '10:20' };

export const GRID_START_HOUR = 8;
export const GRID_END_HOUR = 17;

export const sampleEvents: TimetableEvent[] = [
  // Monday
  { id: 'mon-cog', day: 0, start: '09:00', end: '10:00', title: 'Cognitive Psychology', place: 'Room 201', kind: 'lecture', students: 42, course: 'PSY 301' },
  { id: 'mon-rm', day: 0, start: '14:00', end: '15:00', title: 'Research Methods', place: 'Room 114', kind: 'lecture', students: 38, course: 'PSY 205' },
  // Tuesday
  { id: 'tue-cog', day: 1, start: '09:00', end: '10:00', title: 'Cognitive Psychology', place: 'Room 201', kind: 'lecture', students: 42, course: 'PSY 301' },
  {
    id: 'tue-env',
    day: 1,
    start: '11:00',
    end: '12:00',
    title: 'Environmental Psychology',
    place: 'Lab 3B',
    kind: 'lab',
    prep: true,
    students: 24,
    course: 'PSY 342',
  },
  { id: 'tue-ment', day: 1, start: '15:00', end: '16:00', title: 'Mentorship · Group 4', place: 'Cabin 12', kind: 'meeting', students: 6 },
  { id: 'tue-dept', day: 1, start: '16:00', end: '17:00', title: 'Department meeting', place: 'Conf A', kind: 'meeting', weeks: [0, 1] },
  // Wednesday
  {
    id: 'wed-cog',
    day: 2,
    start: '09:00',
    end: '10:00',
    title: 'Cognitive Psychology',
    place: 'Room 201',
    kind: 'lecture',
    prep: true,
    students: 42,
    course: 'PSY 301',
  },
  { id: 'wed-dept', day: 2, start: '16:00', end: '17:00', title: 'Department meeting', place: 'Conf A', kind: 'meeting', weeks: [0] },
  // Thursday
  { id: 'thu-oh', day: 3, start: '10:00', end: '11:00', title: 'Office hours', place: 'Cabin 12', kind: 'meeting' },
  { id: 'thu-env', day: 3, start: '11:00', end: '12:00', title: 'Environmental Psychology', place: 'Lab 3B', kind: 'lab', students: 24, course: 'PSY 342' },
  { id: 'thu-rml', day: 3, start: '14:00', end: '16:00', title: 'Research Methods lab', place: 'Methods Lab', kind: 'lab', students: 19, course: 'PSY 205' },
  // Friday
  {
    id: 'fri-tut',
    day: 4,
    start: '11:00',
    end: '12:00',
    title: 'Cognitive tutorial',
    place: 'Room 201',
    cardMeta: '5 away',
    kind: 'clash',
    students: 8,
    course: 'PSY 301',
    weeks: [0],
    note: '5 of 8 students are at the inter-college debate.',
  },
  { id: 'fri-psy', day: 4, start: '15:00', end: '17:00', title: 'Psychometrics Practicum', place: 'Psych Lab 2', kind: 'lab', students: 16, course: 'PSY 318' },
];

/** The tutorial KAI proposes to move, and the slots it found. */
export const sampleMove = {
  eventId: 'fri-tut',
  source: 'from 8 timetables + rooms',
  title: 'Move Friday’s tutorial?',
  body: '5 of 8 students are at the inter-college debate on Fri 27 at 11:00. These slots keep everyone in class.',
  students: 8,
  options: [
    { id: 'thu26', weekOffset: 0, day: 3, start: '12:00', end: '13:00', label: 'Thu 26 · 12:00 to 13:00', meta: 'All 8 free · Room 201', place: 'Room 201', best: true },
    { id: 'mon30', weekOffset: 1, day: 0, start: '14:00', end: '15:00', label: 'Mon 30 · 14:00 to 15:00', meta: 'All 8 free · Room 201', place: 'Room 201' },
    { id: 'tue1', weekOffset: 1, day: 1, start: '12:00', end: '13:00', label: 'Tue 1 Dec · 12:00 to 13:00', meta: '7 of 8 free · Room 114', place: 'Room 114' },
  ],
  notifyMessage:
    'The Cognitive tutorial on Fri 27 Nov at 11:00 has moved to {slot}, {place}. This keeps everyone in class during the inter-college debate.',
};

export type MoveOption = (typeof sampleMove.options)[number];

/** KAI prep brief for the next session. */
export const samplePrep = {
  eventId: 'tue-env',
  source: 'from student questions and attendance · updated 08:02',
  points: [
    '3 students asked about noise and stress. Cover it first.',
    'Monday’s session is still unmarked.',
    'Bring the field-survey template for Lab 4.',
  ],
};
