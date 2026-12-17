/**
 * SAMPLE DATA for 05 Attendance (13:1152), 08 Attendance Saved (20:1929) and
 * 09 Attendance History (21:1753). Not real records.
 */
import type { BadgeTone } from '@/components/primitives';

export type CourseId = 'psy301' | 'psy205';

export type AtRiskStudent = {
  id: string;
  name: string;
  roll: string;
  /** Term attendance, % */
  attendance: number;
  /** Attendance if absent on Friday, % */
  ifAbsent: number;
  /** KAI-drafted check-in. Nothing is sent until the faculty reviews it. */
  draft: string;
};

export type LeaveRequest = {
  id: string;
  name: string;
  initials: string;
  dates: string;
  reason: string;
  policy: { label: string; tone: BadgeTone };
  /** KAI impact line, e.g. "85.7% → 80.0% · stays above 75%" */
  impact: string;
};

export type ClassDay = {
  day: string;
  date: string;
  /** null = session not marked yet */
  pct: number | null;
  present?: number;
  total?: number;
};

export type CourseOverview = {
  id: CourseId;
  name: string;
  code: string;
  students: number;
  classAverage: number;
  sessions: number;
  pending: { date: string; time: string; meta: string } | null;
  atRisk: AtRiskStudent[];
  leaves: LeaveRequest[];
  days: ClassDay[];
  prompts: string[];
  insight: { title: string; body: string; source: string; slot: string } | null;
};

const checkIn = (first: string, pct: string) =>
  `Hi ${first}, I noticed you have missed a few Cognitive Psychology classes and your attendance is at ${pct}. ` +
  `Is everything okay? If something is getting in the way, let me know and we can work out a plan to catch up before the 75% cut-off.`;

export const sampleCourses: Record<CourseId, CourseOverview> = {
  psy301: {
    id: 'psy301',
    name: 'Cognitive Psychology',
    code: 'PSY-301',
    students: 8,
    classAverage: 83,
    sessions: 14,
    pending: { date: 'Mon 23 Nov', time: '09:00–10:00', meta: 'Lecture · Room 201 · not marked' },
    atRisk: [
      { id: 's1', name: 'Aarav Mehta', roll: 'PSY23-014', attendance: 64.3, ifAbsent: 60.0, draft: checkIn('Aarav', '64.3%') },
      { id: 's3', name: 'Rohan Iyer', roll: 'PSY23-007', attendance: 71.4, ifAbsent: 66.7, draft: checkIn('Rohan', '71.4%') },
      { id: 's7', name: 'Tanvi Deshpande', roll: 'PSY23-018', attendance: 71.4, ifAbsent: 66.7, draft: checkIn('Tanvi', '71.4%') },
    ],
    leaves: [
      {
        id: 'l1',
        name: 'Kavya Raman',
        initials: 'KR',
        dates: 'Thu 26 to Fri 27 Nov',
        reason: 'Medical · certificate attached',
        policy: { label: 'Within policy', tone: 'success' },
        impact: '85.7% → 80.0% · stays above 75%',
      },
      {
        id: 'l2',
        name: 'Ishaan Kapoor',
        initials: 'IK',
        dates: 'Fri 27 Nov',
        reason: 'Inter-college debate · approved by HoD',
        policy: { label: 'Within policy', tone: 'success' },
        impact: '78.6% → 75.0% · on the line',
      },
    ],
    days: [
      { day: 'Wed', date: 'Wed 11 Nov', pct: 88, present: 7, total: 8 },
      { day: 'Thu', date: 'Thu 12 Nov', pct: 75, present: 6, total: 8 },
      { day: 'Fri', date: 'Fri 13 Nov', pct: 88, present: 7, total: 8 },
      { day: 'Mon', date: 'Mon 23 Nov', pct: null },
      { day: 'Tue', date: 'Tue 17 Nov', pct: 100, present: 8, total: 8 },
      { day: 'Wed', date: 'Wed 18 Nov', pct: 63, present: 5, total: 8 },
      { day: 'Fri', date: 'Fri 20 Nov', pct: 88, present: 7, total: 8 },
    ],
    prompts: ['Summarize students below eligibility', 'Draft a message to students below 75%', 'Who improved this month?'],
    insight: {
      title: 'Friday’s tutorial overlaps a debate event',
      body: '2 students have approved leave and 3 more are on the event list. Moving the tutorial to Monday 14:00 keeps everyone above 75%.',
      source: 'from events calendar + attendance',
      slot: 'Mon 30 Nov · 14:00–15:00 · Room 201',
    },
  },
  psy205: {
    id: 'psy205',
    name: 'Research Methods',
    code: 'PSY-205',
    students: 6,
    classAverage: 91,
    sessions: 12,
    pending: null,
    atRisk: [],
    leaves: [],
    days: [
      { day: 'Tue', date: 'Tue 10 Nov', pct: 100, present: 6, total: 6 },
      { day: 'Thu', date: 'Thu 12 Nov', pct: 83, present: 5, total: 6 },
      { day: 'Tue', date: 'Tue 17 Nov', pct: 100, present: 6, total: 6 },
      { day: 'Thu', date: 'Thu 19 Nov', pct: 83, present: 5, total: 6 },
      { day: 'Fri', date: 'Fri 20 Nov', pct: 67, present: 4, total: 6 },
      { day: 'Mon', date: 'Mon 23 Nov', pct: 100, present: 6, total: 6 },
      { day: 'Tue', date: 'Tue 24 Nov', pct: 100, present: 6, total: 6 },
    ],
    prompts: ['Who missed the Friday lab?', 'Compare this month with October'],
    insight: null,
  },
};

export const courseOrder: CourseId[] = ['psy301', 'psy205'];

/* ── 08 Attendance Saved ── fallbacks when the screen is opened without router state */
export const sampleSaved = {
  present: 6,
  absent: 1,
  leave: 1,
  course: 'Cognitive Psychology',
  date: 'Mon 23 Nov',
  note: { name: 'Rohan', pct: '66.7%' },
  draft:
    'Hi Rohan, you missed today’s Cognitive Psychology lecture and your attendance is now 66.7%. ' +
    'The 75% cut-off is close. Can we talk after Wednesday’s class about how to catch up?',
  draftSource: 'from attendance and your past messages · updated 09:58',
};

/* ── 09 Attendance History ── */
export type SessionStatus = 'pending' | 'marked' | 'edited';

export type Session = {
  id: string;
  date: string;
  /** For sorting, yyyy-mm-dd + time */
  sortKey: string;
  title: string;
  time: string;
  type: 'Lecture' | 'Tutorial';
  status: SessionStatus;
  /** Roster ids (from markAttendance.sample) who were absent / on leave. Empty for pending. */
  absent: string[];
  leave: string[];
};

const s = (
  id: string,
  date: string,
  sortKey: string,
  title: string,
  time: string,
  type: Session['type'],
  status: SessionStatus,
  absent: string[] = [],
  leave: string[] = [],
): Session => ({ id, date, sortKey, title, time, type, status, absent, leave });

export const sampleSessions: Session[] = [
  s('h1', 'Mon 23 Nov', '2026-11-23 09:00', 'Encoding and retrieval', '09:00', 'Lecture', 'pending'),
  s('h2', 'Fri 20 Nov', '2026-11-20 11:00', 'Working memory practice', '11:00', 'Tutorial', 'marked', ['s1']),
  s('h3', 'Wed 18 Nov', '2026-11-18 09:00', 'Baddeley’s model', '09:00', 'Lecture', 'marked', ['s1', 's3'], ['s7']),
  s('h4', 'Mon 16 Nov', '2026-11-16 09:00', 'Short-term memory', '09:00', 'Lecture', 'marked', ['s3', 's5']),
  s('h5', 'Fri 13 Nov', '2026-11-13 11:00', 'Chunking exercise', '11:00', 'Tutorial', 'marked'),
  s('h6', 'Wed 11 Nov', '2026-11-11 09:00', 'Sensory memory', '09:00', 'Lecture', 'edited', ['s1']),
  s('h7', 'Mon 9 Nov', '2026-11-09 09:00', 'Attention and filtering', '09:00', 'Lecture', 'marked', ['s1', 's7']),
  s('h8', 'Fri 6 Nov', '2026-11-06 11:00', 'Stroop task lab', '11:00', 'Tutorial', 'marked', ['s5']),
  s('h9', 'Wed 4 Nov', '2026-11-04 09:00', 'Selective attention', '09:00', 'Lecture', 'marked', ['s3']),
  s('h10', 'Mon 2 Nov', '2026-11-02 09:00', 'Perception and pattern', '09:00', 'Lecture', 'marked', ['s1', 's3']),
  s('h11', 'Fri 30 Oct', '2026-10-30 11:00', 'Gestalt worksheet', '11:00', 'Tutorial', 'marked', ['s7']),
  s('h12', 'Wed 28 Oct', '2026-10-28 09:00', 'Bottom-up processing', '09:00', 'Lecture', 'marked', ['s1']),
  s('h13', 'Mon 26 Oct', '2026-10-26 09:00', 'Research methods recap', '09:00', 'Lecture', 'marked'),
  s('h14', 'Fri 23 Oct', '2026-10-23 11:00', 'Reaction time lab', '11:00', 'Tutorial', 'marked', ['s3'], ['s5']),
  s('h15', 'Wed 21 Oct', '2026-10-21 09:00', 'History of cognition', '09:00', 'Lecture', 'marked', ['s1']),
];

export type ReportId = 'monthly' | 'export' | 'notice';

export const sampleNoticeStudents = [
  { id: 's1', name: 'Aarav Mehta', pct: '64.3%' },
  { id: 's3', name: 'Rohan Iyer', pct: '71.4%' },
  { id: 's5', name: 'Ishaan Kapoor', pct: '71.4%' },
];

export const sampleHistory = {
  kaiNote:
    'Monday 09:00 sessions average 9% lower attendance than Wednesday. KAI can suggest a swap with Research Methods on Monday afternoon.',
  kaiNotePrompt: 'Suggest a swap for Monday 09:00 Cognitive Psychology with Research Methods on Monday afternoon',
  insight: {
    title: 'An edit changed Ishaan’s standing',
    body: 'You edited Wed 11 Nov after a leave was approved. Ishaan moved from 71% to 79%, so he no longer needs a below-75% notice.',
    source: 'from your edit history',
    studentId: 's5',
  },
  monthly: {
    month: 'November',
    stats: [
      { label: 'Sessions', value: '9' },
      { label: 'Class average', value: '83%' },
      { label: 'Below 75%', value: '3' },
    ],
    summary:
      'Attendance held steady at 83%. Wednesday lectures are strongest, Monday 09:00 is weakest. 3 students are below 75%; check-ins are drafted for each.',
    source: 'from 9 marked sessions · updated 08:02',
  },
};
