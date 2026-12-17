/**
 * SAMPLE DATA · Student activities (faculty). Students from Dr. Mallika K's courses who will be at an event, a club
 * or a sport during one of her sessions. Today is Tue 24 Nov 2026, 10:15 (timetable SAMPLE_NOW).
 *
 * Only activities that overlap her sessions are listed. What students do outside her class hours stays private.
 * OD (on duty) is approved by the event's coordinator, the Physical Director or the HOD, not by the subject teacher;
 * here the faculty sees the status and what's missing. Policy (sample): approved OD counts as present (Attendance
 * policy 3.6), 10 OD days a semester, proof of participation within 3 days of the event.
 */
import { useSyncExternalStore } from 'react';
import { WEEKLY_TEMPLATE } from './timetable.sample';
import { rosterCourses, type RosterCourse, type StudentSample } from './students.sample';

export type ActivityKind = 'event' | 'club' | 'sport';
export const KIND_LABEL: Record<ActivityKind, string> = {
  event: 'Event',
  club: 'Club',
  sport: 'Sport',
};

/** approved: OD approved · pending: OD asked for, not decided · declined: OD refused (counts as absent) · none: no OD request (club practice usually doesn't qualify) */
export type OdState = 'approved' | 'pending' | 'declined' | 'none';

export type Activity = {
  id: string;
  studentId: string;
  kind: ActivityKind;
  title: string;
  /** Club, society or organiser */
  org: string;
  /** ISO dates the student is away (one or more days) */
  dates: string[];
  start: string;
  end: string;
  place: string;
  od: OdState;
  /** Who approves or approved the OD */
  approver?: string;
  /** What's missing before the OD counts */
  missing?: string;
  /** Proof is due after the event */
  proofAfter?: boolean;
  /** OD days already used this semester (cap 10) */
  odUsed: number;
  /** After the event: proof of participation still due, uploaded and waiting for the HOD's check, accepted, or lapsed (HOD portal → Campus life) */
  proof?: 'due' | 'submitted' | 'received' | 'lapsed';
  /** The proof the student uploaded (latest copy) */
  proofFile?: ProofFile;
  /** The HOD asked for a new copy, and why */
  proofAsk?: string;
  /** The HOD sent a reminder for the proof */
  reminded?: boolean;
};

/** A proof of participation as uploaded by the student: what the document says, read from the file */
export type ProofFile = {
  file: string;
  kind: 'Certificate of participation' | 'Attendance letter';
  /** When the student uploaded it */
  uploaded: string;
  /** ISO date uploaded (for the on-time check) */
  uploadedIso: string;
  /** What's printed on the document */
  issuer: string;
  nameOn: string;
  /** ISO date printed on the document */
  dateOn: string;
  role: string;
  signedBy?: string;
  serial: string;
};

const CAMP: Pick<ProofFile, 'kind' | 'issuer' | 'role' | 'signedBy'> = {
  kind: 'Certificate of participation',
  issuer: 'Psychology Society',
  role: 'Volunteer, community screening desk',
  signedBy: 'Dr. Fathima Z, faculty coordinator',
};
/** Proof already uploaded for last week's outreach camp: Niharika's is in order; Farhan's has the wrong date and no signature */
export const CAMP_PROOF: Record<string, ProofFile> = {
  'psy23-031': {
    ...CAMP,
    file: 'niharika-outreach-certificate.pdf',
    uploaded: 'Sat 21 Nov, 18:40',
    uploadedIso: '2026-11-21',
    nameOn: 'Niharika S',
    dateOn: '2026-11-20',
    serial: 'PS/OC/26/014',
  },
  'psy23-036': {
    ...CAMP,
    file: 'IMG_4471.jpg',
    uploaded: 'Mon 23 Nov, 22:10',
    uploadedIso: '2026-11-23',
    nameOn: 'Farhan Qureshi',
    dateOn: '2026-11-19',
    signedBy: undefined,
    serial: 'PS/OC/26/021',
  },
};
/** What a student sends back when reminded or asked for a new copy (simulated) */
export const PROOF_REPLY: Record<string, ProofFile> = {
  'psy23-007': {
    ...CAMP,
    file: 'rohan-iyer-certificate.pdf',
    uploaded: 'Today, just now',
    uploadedIso: '2026-11-24',
    nameOn: 'Rohan Iyer',
    dateOn: '2026-11-20',
    serial: 'PS/OC/26/017',
  },
  'psy23-036': {
    ...CAMP,
    file: 'farhan-certificate-signed.pdf',
    uploaded: 'Today, just now',
    uploadedIso: '2026-11-24',
    nameOn: 'Farhan Qureshi',
    dateOn: '2026-11-20',
    serial: 'PS/OC/26/021',
  },
};

export const OD_CAP = 10;
export const POLICY = 'Attendance policy 2026 · 3.6';
export const NOW = new Date(2026, 10, 24, 10, 15);

export let activities: Activity[] = [
  {
    id: 'a-aditi',
    studentId: 'psy22-004',
    kind: 'event',
    title: 'Inter-college psychology quiz',
    org: 'Psychology Society',
    dates: ['2026-11-24'],
    start: '09:00',
    end: '13:00',
    place: 'Seminar Hall 2',
    od: 'approved',
    approver: 'Dr. Rao (HOD)',
    odUsed: 1,
  },
  {
    id: 'a-farhan',
    studentId: 'psy23-036',
    kind: 'sport',
    title: 'University cricket trials',
    org: 'Sports & Physical Education',
    dates: ['2026-11-25'],
    start: '08:00',
    end: '11:00',
    place: 'Main ground',
    od: 'approved',
    approver: 'Physical Director',
    odUsed: 2,
  },
  {
    id: 'a-kavya',
    studentId: 'psy23-022',
    kind: 'club',
    title: 'Annual Day rehearsal',
    org: 'Theatre Club',
    dates: ['2026-11-25'],
    start: '08:30',
    end: '10:30',
    place: 'Open-air theatre',
    od: 'none',
    odUsed: 0,
  },
  {
    id: 'a-kabir',
    studentId: 'psy22-011',
    kind: 'event',
    title: 'Blood donation camp (volunteer)',
    org: 'NSS unit 2',
    dates: ['2026-11-26'],
    start: '09:00',
    end: '13:00',
    place: 'Health centre',
    od: 'approved',
    approver: 'NSS Programme Officer',
    odUsed: 3,
  },
  {
    id: 'a-neha',
    studentId: 'psy22-019',
    kind: 'event',
    title: 'State youth festival · group dance',
    org: 'Cultural committee',
    dates: ['2026-11-26', '2026-11-27'],
    start: '07:00',
    end: '20:00',
    place: 'Mysuru',
    od: 'approved',
    approver: 'Dr. Rao (HOD)',
    proofAfter: true,
    odUsed: 1,
  },
  {
    id: 'a-rohit',
    studentId: 'psy22-027',
    kind: 'event',
    title: 'State youth festival · group dance',
    org: 'Cultural committee',
    dates: ['2026-11-26', '2026-11-27'],
    start: '07:00',
    end: '20:00',
    place: 'Mysuru',
    od: 'approved',
    approver: 'Dr. Rao (HOD)',
    proofAfter: true,
    odUsed: 4,
  },
  {
    id: 'a-vikram',
    studentId: 'psy22-015',
    kind: 'sport',
    title: 'Inter-university football, quarter-final',
    org: 'Football team',
    dates: ['2026-11-26'],
    start: '13:00',
    end: '18:00',
    place: 'University stadium',
    od: 'pending',
    approver: 'Principal',
    missing: 'Principal’s approval (Physical Director has recommended it)',
    odUsed: 6,
  },
  {
    id: 'a-tanvi',
    studentId: 'psy23-018',
    kind: 'event',
    title: 'Inter-college debate',
    org: 'Debating Society',
    dates: ['2026-11-27'],
    start: '09:00',
    end: '17:00',
    place: 'Lakeside College',
    od: 'pending',
    approver: 'Dr. Rao (HOD)',
    missing: 'Letter from the debate organisers',
    odUsed: 2,
  },
  // Next week
  {
    id: 'a-aarav',
    studentId: 'psy23-014',
    kind: 'club',
    title: 'Photo exhibition set-up',
    org: 'Photography Club',
    dates: ['2026-11-30'],
    start: '08:00',
    end: '12:00',
    place: 'Library foyer',
    od: 'none',
    odUsed: 0,
  },
  {
    id: 'a-sneha',
    studentId: 'psy22-033',
    kind: 'club',
    title: 'Weekly practice',
    org: 'Music Club',
    dates: ['2026-12-01'],
    start: '11:00',
    end: '12:00',
    place: 'Music room',
    od: 'none',
    odUsed: 0,
  },
  {
    id: 'a-priya',
    studentId: 'psy22-041',
    kind: 'event',
    title: 'National student psychology conference · poster',
    org: 'Psychology Society',
    dates: ['2026-12-03', '2026-12-04'],
    start: '09:00',
    end: '18:00',
    place: 'Pune',
    od: 'approved',
    approver: 'Dr. Rao (HOD)',
    proofAfter: true,
    odUsed: 1,
  },
  {
    id: 'a-meera',
    studentId: 'psy23-052',
    kind: 'sport',
    title: 'Annual sports meet · 400 m and relay',
    org: 'Sports & Physical Education',
    dates: ['2026-12-04'],
    start: '08:00',
    end: '16:00',
    place: 'Main ground',
    od: 'approved',
    approver: 'Physical Director',
    odUsed: 1,
  },
  {
    id: 'a-ishaan',
    studentId: 'psy23-045',
    kind: 'sport',
    title: 'Annual sports meet · basketball',
    org: 'Sports & Physical Education',
    dates: ['2026-12-04'],
    start: '08:00',
    end: '16:00',
    place: 'Indoor court',
    od: 'approved',
    approver: 'Physical Director',
    odUsed: 0,
  },
  // Psyche ’26: six OD requests waiting for the HOD (HOD portal → Campus life → Events and OD)
  ...(
    [
      ['psy22-004', 1],
      ['psy22-011', 3],
      ['psy22-019', 3],
      ['psy22-008', 4],
      ['psy22-021', 2],
      ['psy22-030', 10],
    ] as [string, number][]
  ).map(([studentId, odUsed]): Activity => ({
    id: `a-psyche-${studentId}`,
    studentId,
    kind: 'event',
    title: 'Psyche ’26, inter-college psychology fest',
    org: 'Psychology Society',
    dates: ['2026-12-03'],
    start: '08:30',
    end: '17:00',
    place: 'Christ University, Bengaluru',
    od: 'pending',
    approver: 'Dr. Rao (HOD)',
    missing: 'HOD’s approval',
    proofAfter: true,
    odUsed,
  })),
  // Last week: OD approved; two proofs uploaded and waiting for the HOD's check, one not in yet
  ...(['psy23-031', 'psy23-007', 'psy23-036'] as const).map((studentId): Activity => ({
    id: `a-camp-${studentId}`,
    studentId,
    kind: 'event',
    title: 'Community mental-health outreach camp',
    org: 'Psychology Society',
    dates: ['2026-11-20'],
    start: '09:00',
    end: '17:00',
    place: 'Hosur',
    od: 'approved',
    approver: 'Dr. Rao (HOD)',
    proofAfter: true,
    proof: CAMP_PROOF[studentId] ? 'submitted' : 'due',
    proofFile: CAMP_PROOF[studentId],
    odUsed: studentId === 'psy23-036' ? 2 : 1,
  })),
];

/* ── Live OD state: the Admin portal's Approvals inbox decides pending OD, and this page follows ── */
const subs = new Set<() => void>();
export function setOd(id: string, od: OdState, patch: Partial<Activity> = {}) {
  activities = activities.map((a) => (a.id === id ? { ...a, od, ...patch } : a));
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
export const useActivities = () => useSyncExternalStore(subscribe, () => activities);

/* ── Joining activities to the faculty's sessions ── */
export type Session = {
  key: string;
  date: string;
  dayLabel: string;
  start: string;
  end: string;
  title: string;
  place: string;
  course: RosterCourse;
};
export type Away = { a: Activity; st: StudentSample; course: RosterCourse };
export type SessionAway = Session & { away: Away[] };

const DAY = (d: Date) =>
  d.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  });
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const overlaps = (a: { start: string; end: string }, b: { start: string; end: string }) => a.start < b.end && b.start < a.end;

/** The faculty's teaching sessions from `from` for `days` days */
export function sessionsBetween(from: Date, days: number): Session[] {
  const out: Session[] = [];
  for (let i = 0; i < days; i++) {
    const d = new Date(from.getFullYear(), from.getMonth(), from.getDate() + i);
    (WEEKLY_TEMPLATE[d.getDay()] ?? []).forEach((t) => {
      const course = rosterCourses.find((c) => c.id === t.courseId);
      if (t.category !== 'teaching' || !course || !course.students.length) return;
      out.push({
        key: `${t.key}-${iso(d)}`,
        date: iso(d),
        dayLabel: DAY(d),
        start: t.start,
        end: t.end,
        title: t.title,
        place: t.place.replace(/^\w+ · /, ''),
        course,
      });
    });
  }
  return out;
}

/** Sessions with the students who'll be away for an activity */
export function awayBySession(sessions: Session[]): SessionAway[] {
  return sessions
    .map((se) => ({
      ...se,
      away: activities
        .filter((a) => a.dates.includes(se.date) && overlaps(a, se))
        .map((a) => ({
          a,
          st: se.course.students.find((x) => x.id === a.studentId)!,
          course: se.course,
        }))
        .filter((x) => x.st),
    }))
    .filter((se) => se.away.length);
}

/** Attendance % now, and if this session is counted absent or on duty */
export function impact(st: StudentSample, course: RosterCourse) {
  const n = course.sessionsMarked;
  const now = (st.attended / n) * 100;
  return {
    now,
    absent: (st.attended / (n + 1)) * 100,
    onDuty: ((st.attended + 1) / (n + 1)) * 100,
  };
}

/** Monday of the sample week, and the week after */
export const THIS_WEEK = { from: NOW, days: 4 }; // Tue 24 to Fri 27 Nov (from now)
export const NEXT_WEEK = { from: new Date(2026, 10, 30), days: 5 }; // Mon 30 Nov to Fri 4 Dec
