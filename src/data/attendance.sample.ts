/**
 * SAMPLE DATA · Attendance (F03 Overview, F03.1–F03.5).
 * Mirrors the faculty HTML prototype. "Today" in the prototype is Tue 24 Nov 2026.
 * PSY-301 numbers are internally consistent: 14 recorded sessions, 93 of 112 marks present (83%),
 * 12 absences (6 on Wednesdays), Aarav 9/14 (64.3%), Rohan and Tanvi 10/14 (71.4%).
 * Not real student data.
 */

export type AttendanceStatus = 'present' | 'absent' | 'late' | 'leave';
export type CourseId = 'psy301' | 'psy512' | 'psy503';

export type Student = { id: string; name: string; roll: string };

export type SessionKind = 'Lecture' | 'Tutorial' | 'Lab';

export type RecordedSession = {
  id: string;
  /** ISO date, used for sorting and for the 7-day chart */
  date: string;
  /** "Fri, 20 Nov" */
  dateLabel: string;
  /** "Friday, 20 November" */
  longDate: string;
  /** "11:00" */
  start: string;
  end: string;
  kind: SessionKind;
  room: string;
  /** Students who were not present; everyone else on the roster is present. */
  exceptions: Record<string, Exclude<AttendanceStatus, 'present'>>;
};

export type PendingSession = Omit<RecordedSession, 'exceptions'> & {
  /** Leave request KAI mentions in the "Everyone starts as present" note */
  leaveNote?: string;
};

export type LeaveRequest = {
  id: string;
  studentId: string;
  /** "Wed, 25 Nov - Thu, 26 Nov" (prototype copy, hyphen kept) */
  dates: string;
  reason: string;
  /** KAI impact note, shown with its source */
  impact: string;
  /** Leave type, how many days, which sessions it covers */
  kind?: 'Family' | 'Duty' | 'Medical' | 'Personal';
  days?: number;
  sessions?: string[];
  submitted?: string;
  /** Supporting document */
  doc?: { state: 'attached' | 'missing' | 'not-needed'; label: string };
  /** KAI’s suggestion: approve now, or ask for a document first */
  recommend?: { action: 'approve' | 'proof'; why: string };
};

export type CourseSummary = {
  id: CourseId;
  code: string;
  name: string;
  roster: Student[];
  /** Newest first */
  sessions: RecordedSession[];
  pending: PendingSession[];
  today: { time: string; title: string; meta: string }[];
  leave: LeaveRequest[];
  insight: { source: string; title: string; body: string; action: string; drafts: { studentId: string; body: string }[] } | null;
  historyInsight: {
    source: string;
    title: string;
    body: string;
    students: { studentId: string; detail: string }[];
  } | null;
};

const S = (id: string, name: string, roll: string): Student => ({ id, name, roll });

const psy301Roster: Student[] = [
  S('aarav', 'Aarav Mehta', 'PSY23-014'),
  S('niharika', 'Niharika S', 'PSY23-031'),
  S('rohan', 'Rohan Iyer', 'PSY23-007'),
  S('kavya', 'Kavya Raman', 'PSY23-022'),
  S('ishaan', 'Ishaan Kapoor', 'PSY23-045'),
  S('meera', 'Meera Pillai', 'PSY23-052'),
  S('tanvi', 'Tanvi Deshpande', 'PSY23-018'),
  S('farhan', 'Farhan Qureshi', 'PSY23-036'),
];

type Row = [id: string, date: string, dateLabel: string, longDate: string, slot: 'mon' | 'wed' | 'fri', exceptions: RecordedSession['exceptions']];

const SLOT: Record<'mon' | 'wed' | 'fri', Pick<RecordedSession, 'start' | 'end' | 'kind' | 'room'>> = {
  mon: { start: '09:00', end: '10:00', kind: 'Lecture', room: 'Room 201' },
  wed: { start: '09:00', end: '10:00', kind: 'Lecture', room: 'Room 201' },
  fri: { start: '11:00', end: '12:00', kind: 'Tutorial', room: 'Room 201' },
};

const rows301: Row[] = [
  ['psy301-1120', '2026-11-20', 'Fri, 20 Nov', 'Friday, 20 November', 'fri', { tanvi: 'leave' }],
  ['psy301-1118', '2026-11-18', 'Wed, 18 Nov', 'Wednesday, 18 November', 'wed', { aarav: 'leave' }],
  ['psy301-1116', '2026-11-16', 'Mon, 16 Nov', 'Monday, 16 November', 'mon', { rohan: 'absent' }],
  ['psy301-1113', '2026-11-13', 'Fri, 13 Nov', 'Friday, 13 November', 'fri', { aarav: 'absent', kavya: 'leave' }],
  ['psy301-1111', '2026-11-11', 'Wed, 11 Nov', 'Wednesday, 11 November', 'wed', { aarav: 'absent', rohan: 'absent' }],
  ['psy301-1109', '2026-11-09', 'Mon, 9 Nov', 'Monday, 9 November', 'mon', { tanvi: 'absent' }],
  ['psy301-1106', '2026-11-06', 'Fri, 6 Nov', 'Friday, 6 November', 'fri', { niharika: 'absent' }],
  ['psy301-1104', '2026-11-04', 'Wed, 4 Nov', 'Wednesday, 4 November', 'wed', { aarav: 'absent' }],
  ['psy301-1102', '2026-11-02', 'Mon, 2 Nov', 'Monday, 2 November', 'mon', {}],
  ['psy301-1030', '2026-10-30', 'Fri, 30 Oct', 'Friday, 30 October', 'fri', { rohan: 'absent', ishaan: 'leave' }],
  ['psy301-1028', '2026-10-28', 'Wed, 28 Oct', 'Wednesday, 28 October', 'wed', { aarav: 'absent', tanvi: 'absent' }],
  ['psy301-1026', '2026-10-26', 'Mon, 26 Oct', 'Monday, 26 October', 'mon', { meera: 'absent' }],
  ['psy301-1023', '2026-10-23', 'Fri, 23 Oct', 'Friday, 23 October', 'fri', { niharika: 'leave', farhan: 'leave' }],
  ['psy301-1021', '2026-10-21', 'Wed, 21 Oct', 'Wednesday, 21 October', 'wed', { rohan: 'absent', tanvi: 'leave' }],
];

const toSessions = (rows: Row[], slots = SLOT): RecordedSession[] =>
  rows.map(([id, date, dateLabel, longDate, slot, exceptions]) => ({ id, date, dateLabel, longDate, ...slots[slot], exceptions }));

const psy512Roster: Student[] = [
  S('dev', 'Dev Malhotra', 'PSY23-012'),
  S('arjun', 'Arjun Nair', 'PSY23-003'),
  S('lakshmi', 'Lakshmi Menon', 'PSY23-027'),
  S('kabir', 'Kabir Shah', 'PSY23-049'),
  S('zoya', 'Zoya Khan', 'PSY23-033'),
];

const SLOT512: typeof SLOT = {
  mon: { start: '11:00', end: '12:00', kind: 'Lecture', room: 'Room 118' },
  wed: { start: '11:00', end: '12:00', kind: 'Lecture', room: 'Room 118' },
  fri: { start: '11:00', end: '12:00', kind: 'Lab', room: 'Lab 3B' },
};

const rows512: Row[] = [
  ['psy512-1119', '2026-11-19', 'Thu, 19 Nov', 'Thursday, 19 November', 'fri', { kabir: 'absent' }],
  ['psy512-1116', '2026-11-16', 'Mon, 16 Nov', 'Monday, 16 November', 'mon', {}],
  ['psy512-1112', '2026-11-12', 'Thu, 12 Nov', 'Thursday, 12 November', 'fri', { kabir: 'absent', zoya: 'leave' }],
  ['psy512-1109', '2026-11-09', 'Mon, 9 Nov', 'Monday, 9 November', 'mon', { kabir: 'absent' }],
  ['psy512-1105', '2026-11-05', 'Thu, 5 Nov', 'Thursday, 5 November', 'fri', {}],
];

const psy503Roster: Student[] = [
  S('ananya', 'Ananya Rao', 'PSY23-007'),
  S('sana', 'Sana Iqbal', 'PSY23-039'),
  S('priya', 'Priya Venkatesh', 'PSY23-044'),
  S('vikram', 'Vikram Bose', 'PSY23-019'),
  S('isha', 'Isha Kulkarni', 'PSY23-025'),
];

const SLOT503: typeof SLOT = {
  mon: { start: '14:00', end: '15:00', kind: 'Lecture', room: 'Room 114' },
  wed: { start: '14:00', end: '15:00', kind: 'Lecture', room: 'Room 114' },
  fri: { start: '14:00', end: '16:00', kind: 'Lab', room: 'Methods Lab' },
};

const rows503: Row[] = [
  ['psy503-1123', '2026-11-23', 'Mon, 23 Nov', 'Monday, 23 November', 'mon', { vikram: 'absent' }],
  ['psy503-1119', '2026-11-19', 'Thu, 19 Nov', 'Thursday, 19 November', 'fri', { ananya: 'absent', vikram: 'absent' }],
  ['psy503-1116', '2026-11-16', 'Mon, 16 Nov', 'Monday, 16 November', 'mon', {}],
  ['psy503-1112', '2026-11-12', 'Thu, 12 Nov', 'Thursday, 12 November', 'fri', { vikram: 'absent' }],
  ['psy503-1109', '2026-11-09', 'Mon, 9 Nov', 'Monday, 9 November', 'mon', { ananya: 'absent' }],
];

export const courses: Record<CourseId, CourseSummary> = {
  psy301: {
    id: 'psy301',
    code: 'PSY-301',
    name: 'Cognitive Psychology',
    roster: psy301Roster,
    sessions: toSessions(rows301),
    pending: [
      { id: 'psy301-1123', date: '2026-11-23', dateLabel: 'Mon, 23 Nov', longDate: 'Monday, 23 November', ...SLOT.mon, leaveNote: 'leave-tanvi' },
    ],
    today: [],
    leave: [
      {
        id: 'leave-niharika',
        studentId: 'niharika',
        dates: 'Wed, 25 Nov - Thu, 26 Nov',
        reason: 'Family function out of town',
        impact: 'Covers 1 Cognitive Psychology lecture. Attendance stays at 85.7% if approved.',
        kind: 'Family',
        days: 2,
        sessions: ['Wed 25 Nov · 09:00 · Lecture'],
        submitted: 'Submitted Mon 23 Nov',
        doc: { state: 'not-needed', label: 'Not needed for family leave of 2 days or less' },
        recommend: { action: 'approve', why: 'Nothing is missing and Niharika stays well above 75% either way.' },
      },
      {
        id: 'leave-tanvi',
        studentId: 'tanvi',
        dates: 'Fri, 27 Nov',
        reason: 'Inter-college debate - representing department',
        impact: 'Covers 1 tutorial. Tanvi is at 71.4%, so an approved leave keeps her from dropping further.',
        kind: 'Duty',
        days: 1,
        sessions: ['Fri 27 Nov · 11:00 · Tutorial'],
        submitted: 'Submitted Tue 24 Nov',
        doc: { state: 'missing', label: 'Letter from the debate organisers not attached' },
        recommend: { action: 'proof', why: 'Duty leave counts as present only with the organisers’ letter. Tanvi is already below 75%, so ask for it before deciding.' },
      },
    ],
    insight: {
      source: 'from attendance · updated 08:02',
      title: '3 students are below 75% in Cognitive Psychology',
      body: 'Aarav Mehta 64.3%, Rohan Iyer and Tanvi Deshpande 71.4%. Check-in notes drafted.',
      action: 'Review 3 drafts',
      drafts: [
        {
          studentId: 'aarav',
          body: 'Hi Aarav, your Cognitive Psychology attendance is at 64.3%, below the 75% needed for the end-semester exam. Can we meet after Wednesday\'s lecture to plan the remaining sessions?',
        },
        {
          studentId: 'rohan',
          body: 'Hi Rohan, you are at 71.4% in Cognitive Psychology. Attending the next 4 sessions brings you back above 75%. Let me know if something is getting in the way.',
        },
        {
          studentId: 'tanvi',
          body: 'Hi Tanvi, you are at 71.4% in Cognitive Psychology. I have your leave request for the debate on Fri, 27 Nov. Attending the sessions around it keeps you on track.',
        },
      ],
    },
    historyInsight: {
      source: 'from 14 recorded sessions · PSY-301',
      title: 'Half of this term’s absences are on Wednesdays',
      body: 'Wednesday 09:00 lectures account for 6 of the 12 absences across 14 recorded sessions. Monday and Friday have 3 each.',
      students: [
        { studentId: 'aarav', detail: 'Absent 3 Wednesdays (28 Oct, 4 Nov, 11 Nov)' },
        { studentId: 'rohan', detail: 'Absent 2 Wednesdays (21 Oct, 11 Nov)' },
        { studentId: 'tanvi', detail: 'Absent 1 Wednesday (28 Oct)' },
      ],
    },
  },
  psy512: {
    id: 'psy512',
    code: 'PSY-512',
    name: 'Environmental Psychology',
    roster: psy512Roster,
    sessions: toSessions(rows512, SLOT512),
    pending: [
      { id: 'psy512-1123', date: '2026-11-23', dateLabel: 'Mon, 23 Nov', longDate: 'Monday, 23 November', ...SLOT512.mon },
    ],
    today: [],
    leave: [],
    insight: {
      source: 'from attendance · updated 08:02',
      title: 'Kabir Shah is below 75% in Environmental Psychology',
      body: 'Kabir has missed 3 of the last 5 sessions and is at 40%. A short check-in note is drafted for your review.',
      action: 'Review 1 draft',
      drafts: [
        {
          studentId: 'kabir',
          body: 'Hi Kabir, your Environmental Psychology attendance is at 40%, below the 75% needed for the end-semester exam. Can we talk after Thursday\'s lab?',
        },
      ],
    },
    historyInsight: null,
  },
  psy503: {
    id: 'psy503',
    code: 'PSY-503',
    name: 'Research Methods',
    roster: psy503Roster,
    sessions: toSessions(rows503, SLOT503),
    pending: [],
    today: [{ time: '14:00', title: 'Research Methods · Lecture', meta: 'Extra session · Room 114 · 14:00-15:00' }],
    leave: [
      {
        id: 'leave-isha',
        studentId: 'isha',
        dates: 'Thu, 26 Nov',
        reason: 'Medical appointment',
        impact: 'Covers 1 lab. Isha is at 100%, so this leave keeps her well above 75%.',
        kind: 'Medical',
        days: 1,
        sessions: ['Thu 26 Nov · 14:00 · Lab'],
        submitted: 'Submitted Tue 24 Nov',
        doc: { state: 'attached', label: 'Medical note attached' },
        recommend: { action: 'approve', why: 'The medical note is attached and Isha’s attendance is 100%.' },
      },
    ],
    insight: null,
    historyInsight: null,
  },
};

export const courseOrder: CourseId[] = ['psy301', 'psy512', 'psy503'];

/** Courses listed in the course switcher that cannot be opened yet (Figma F03a 95:11760). */
export const rosterlessCourses = [{ code: 'PSY-305L', name: 'Psychometrics Practicum', meta: 'No students yet' }];

/** The 7 days shown in "Last 7 days" (Wed 18 Nov to Tue 24 Nov 2026). */
export const lastSevenDays = [
  { date: '2026-11-18', label: 'Wed' },
  { date: '2026-11-19', label: 'Thu' },
  { date: '2026-11-20', label: 'Fri' },
  { date: '2026-11-21', label: 'Sat' },
  { date: '2026-11-22', label: 'Sun' },
  { date: '2026-11-23', label: 'Mon' },
  { date: '2026-11-24', label: 'Tue' },
];

/** Demo clock for the Today tab (Tue 24 Nov 2026). Sessions that ended before it and are not marked read "Not marked". */
export const demoNow = '12:30';

export type TodaySession = RecordedSession & { courseId: CourseId; /** already marked earlier today */ seedMarked?: boolean };

/** Sessions on the faculty timetable for today, across courses. */
export const todaySessions: TodaySession[] = [
  { id: 'psy301-1124', courseId: 'psy301', date: '2026-11-24', dateLabel: 'Tue, 24 Nov', longDate: 'Tuesday, 24 November', start: '09:00', end: '10:00', kind: 'Tutorial', room: 'Room 201', exceptions: { aarav: 'absent' }, seedMarked: true },
  { id: 'psy512-1124', courseId: 'psy512', date: '2026-11-24', dateLabel: 'Tue, 24 Nov', longDate: 'Tuesday, 24 November', start: '11:00', end: '12:00', kind: 'Lecture', room: 'Room 118', exceptions: {} },
  { id: 'psy503-1124', courseId: 'psy503', date: '2026-11-24', dateLabel: 'Tue, 24 Nov', longDate: 'Tuesday, 24 November', start: '14:00', end: '15:00', kind: 'Lecture', room: 'Room 114', exceptions: {} },
];
