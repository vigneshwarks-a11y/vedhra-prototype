/**
 * SAMPLE DATA. My Students (Figma F05 · F05.1–F05.4). Not real students.
 * Copy and numbers follow the faculty HTML prototype where Figma shows them; the rest is invented.
 */

import { creditOf } from '@/store/attendance';

export type StudentSample = {
  /** Route id, the roll number in lower case, e.g. "psy23-014" */
  id: string;
  name: string;
  initials: string;
  roll: string;
  email: string;
  programme: string;
  advisee: boolean;
  /** Sessions attended out of the course's marked sessions */
  attended: number;
  leave: LeaveSample[];
};

export type LeaveSample = { id: string; dates: string; reason: string; status: 'Approved' | 'Pending' | 'Declined' };

export type CourseTone = 'info' | 'success' | 'warning' | 'danger';
export type CourseIcon = 'brain' | 'idea' | 'quiz' | 'layers';

export type RosterCourse = {
  id: string;
  code: string;
  name: string;
  section: string;
  semester: number;
  sessionsMarked: number;
  /** Cover tint on the course card */
  tone: CourseTone;
  icon: CourseIcon;
  /** KAI follow-up note on the course card (Figma copy) */
  followUp: string;
  students: StudentSample[];
};

export const AT_RISK_LINE = 75;

const s = (
  id: string,
  name: string,
  email: string,
  attended: number,
  extra: Partial<Pick<StudentSample, 'advisee' | 'leave' | 'programme'>> = {},
): StudentSample => ({
  id: id.toLowerCase(),
  name,
  initials: name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase(),
  roll: id,
  email,
  programme: extra.programme ?? 'BA Psychology',
  advisee: extra.advisee ?? false,
  attended,
  leave: extra.leave ?? [],
});

export const rosterCourses: RosterCourse[] = [
  {
    id: 'psy-301',
    code: 'PSY-301',
    name: 'Cognitive Psychology',
    section: 'Section A',
    semester: 3,
    sessionsMarked: 14,
    tone: 'info',
    icon: 'brain',
    followUp: '3 need a follow-up · Aarav Mehta at 64%',
    students: [
      s('PSY23-014', 'Aarav Mehta', 'aarav.mehta@student.demo', 9, { advisee: true }),
      s('PSY23-031', 'Niharika S', 'niharika.s@student.demo', 12),
      s('PSY23-007', 'Rohan Iyer', 'rohan.iyer@student.demo', 10, {
        advisee: true,
        leave: [{ id: 'lv-1', dates: 'Thu 12 Nov', reason: 'Medical appointment', status: 'Approved' }],
      }),
      s('PSY23-022', 'Kavya Raman', 'kavya.raman@student.demo', 13),
      s('PSY23-045', 'Ishaan Kapoor', 'ishaan.kapoor@student.demo', 11),
      s('PSY23-052', 'Meera Pillai', 'meera.pillai@student.demo', 14),
      s('PSY23-018', 'Tanvi Deshpande', 'tanvi.d@student.demo', 10, {
        leave: [{ id: 'lv-2', dates: 'Mon 16 Nov to Tue 17 Nov', reason: 'Family function', status: 'Pending' }],
      }),
      s('PSY23-036', 'Farhan Qureshi', 'farhan.q@student.demo', 14),
    ],
  },
  {
    id: 'psy-512',
    code: 'PSY-512',
    name: 'Environmental Psychology',
    section: 'Section A',
    semester: 5,
    sessionsMarked: 11,
    tone: 'success',
    icon: 'idea',
    followUp: '1 below 75% · 1 session not marked',
    students: [
      s('PSY22-004', 'Aditi Rao', 'aditi.rao@student.demo', 10),
      s('PSY22-011', 'Kabir Shah', 'kabir.shah@student.demo', 8, { advisee: true }),
      s('PSY22-019', 'Neha Kulkarni', 'neha.k@student.demo', 11),
      s('PSY22-027', 'Rohit Menon', 'rohit.menon@student.demo', 9),
      s('PSY22-033', 'Sneha Iyer', 'sneha.iyer@student.demo', 10),
    ],
  },
  {
    id: 'psy-503',
    code: 'PSY-503',
    name: 'Research Methods',
    section: 'Section B',
    semester: 5,
    sessionsMarked: 9,
    tone: 'warning',
    icon: 'quiz',
    followUp: '2 below 75% · Sana Fernandes and Vikram Joshi at 66.7%',
    students: [
      s('PSY22-008', 'Sana Fernandes', 'sana.f@student.demo', 6, { advisee: true }),
      s('PSY22-015', 'Vikram Joshi', 'vikram.joshi@student.demo', 6),
      s('PSY22-021', 'Ananya Desai', 'ananya.desai@student.demo', 8),
      s('PSY22-030', 'Dev Malhotra', 'dev.malhotra@student.demo', 9),
      s('PSY22-041', 'Priya Nair', 'priya.nair@student.demo', 7),
    ],
  },
  {
    id: 'psy-305l',
    code: 'PSY-305L',
    name: 'Psychometrics Practicum',
    section: 'Lab',
    semester: 3,
    sessionsMarked: 0,
    tone: 'danger',
    icon: 'layers',
    followUp: 'Roster not published yet',
    students: [],
  },
];

/** Course-wide KAI draft for "New message" (Figma F05.2 copy). Inserted only when the teacher asks for it. */
export const kaiCourseDraft: Record<string, string> = {
  'psy-301':
    'Hi all, a quick reminder that Internal 2 is on Tuesday 24 Nov at 10:00 in Exam Hall 2. Wednesday’s lecture will recap Baddeley’s working-memory model, which most of this week’s questions were about. See you there.',
};

/** Simulated KAI tone rewrites of the course draft. */
export const kaiToneVariants: Record<string, { shorter: string; formal: string }> = {
  'psy-301': {
    shorter: 'Reminder: Internal 2 is on Tue 24 Nov at 10:00, Exam Hall 2. Wednesday’s lecture recaps Baddeley’s working-memory model.',
    formal:
      'Dear students, please note that Internal 2 is scheduled for Tuesday 24 Nov at 10:00 in Exam Hall 2. Wednesday’s lecture will review Baddeley’s working-memory model, which most of this week’s questions addressed. Regards, Mallika K',
  },
};

export const meetingSlots = ['Wed 25 Nov · 14:00 to 14:30', 'Thu 26 Nov · 11:30 to 12:00', 'Fri 27 Nov · 16:00 to 16:30'];

/* ── Helpers ── */

export function findCourse(courseId: string | undefined) {
  return rosterCourses.find((c) => c.id === courseId);
}

/** Sessions attended, plus any the HOD credited for approved OD or medical leave (HOD portal → Attendance) */
export const attendedOf = (st: StudentSample, course: RosterCourse) => st.attended + creditOf(st.id, course.code);

export function attendancePct(st: StudentSample, course: RosterCourse) {
  return course.sessionsMarked ? (attendedOf(st, course) / course.sessionsMarked) * 100 : 0;
}

export function formatPct(v: number) {
  const r = Math.round(v * 10) / 10;
  return `${Number.isInteger(r) ? r.toFixed(0) : r.toFixed(1)}%`;
}

export function isAtRisk(st: StudentSample, course: RosterCourse) {
  return course.sessionsMarked > 0 && attendancePct(st, course) < AT_RISK_LINE;
}

/** Sessions in a row needed to climb back to 75%: (a + n) / (t + n) ≥ 0.75 → n ≥ 3t − 4a. */
export function sessionsToRecover(st: StudentSample, course: RosterCourse) {
  return Math.max(0, 3 * course.sessionsMarked - 4 * attendedOf(st, course));
}

/** Bullet points for the KAI summary on Student detail. */
export function kaiStudentSummary(st: StudentSample, course: RosterCourse): string[] {
  const missed = course.sessionsMarked - attendedOf(st, course);
  const lines = [
    missed === 0
      ? `Attended all ${course.sessionsMarked} sessions in ${course.name}.`
      : `Missed ${missed} of ${course.sessionsMarked} sessions in ${course.name}.`,
  ];
  if (isAtRisk(st, course)) {
    lines.push(`Needs to attend the next ${sessionsToRecover(st, course)} sessions in a row to reach 75%.`);
  } else {
    lines.push(`Above the 75% line with ${formatPct(attendancePct(st, course))}.`);
  }
  if (missed > 0) {
    lines.push(
      st.leave.length === 0
        ? 'No leave requests on file, so the absences are unexplained.'
        : `${st.leave.length} leave request${st.leave.length > 1 ? 's' : ''} on file, so some absences are explained.`,
    );
  }
  return lines;
}

/** KAI check-in draft for one student. The teacher edits it; nothing is sent. */
export function kaiCheckInDraft(st: StudentSample, course: RosterCourse) {
  const first = st.name.split(' ')[0];
  const pct = formatPct(attendancePct(st, course));
  if (isAtRisk(st, course)) {
    return `Hi ${first}, I noticed your attendance in ${course.name} is at ${pct}, below the 75% requirement. Attending the next ${sessionsToRecover(
      st,
      course,
    )} sessions will bring you back above the line. Is anything making it hard to attend? I’m happy to talk after Wednesday’s lecture.`;
  }
  return `Hi ${first}, a quick check-in on ${course.name}. Your attendance is ${pct}, well done. Let me know if anything in the course is unclear or if you’d like to talk.`;
}
