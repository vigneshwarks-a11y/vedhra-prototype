/**
 * SAMPLE DATA · My Students as people, not courses. One row per student across everything the faculty member does:
 * students in their courses (from the course rosters), mentees (advisees) and PhD scholars (Thesis Management).
 * Not real students.
 */
import { onCredits } from '@/store/attendance';
import { attendancePct, isAtRisk, rosterCourses, type LeaveSample, type RosterCourse, type StudentSample } from './students.sample';

export type Role = 'taught' | 'mentee' | 'scholar';
export type FlagId = 'risk' | 'leave' | 'missed' | 'unread' | 'review';
export const FLAG_LABEL: Record<FlagId, string> = {
  risk: 'Below 75%',
  leave: 'Leave pending',
  missed: 'Missed submissions',
  unread: 'Unread message',
  review: 'Review overdue',
};
export const FLAG_TONE: Record<FlagId, 'danger' | 'warning' | 'info'> = { risk: 'danger', leave: 'warning', missed: 'warning', unread: 'info', review: 'danger' };

export type Enrolment = { course: RosterCourse; st: StudentSample; pct: number; risk: boolean };

export type Person = {
  id: string;
  name: string;
  initials: string;
  roll: string;
  email: string;
  programme: string;
  roles: Role[];
  courses: Enrolment[];
  /** Lowest attendance across your courses, % (null when not in any of your courses) */
  lowest: number | null;
  flags: FlagId[];
  lastContact: string;
  leave: LeaveSample[];
  /** Mentoring or supervision context */
  mentor?: { since: string; notes: { when: string; text: string }[]; next?: string };
  scholar?: { topic: string; stage: string; nextMilestone: string };
};

const initials = (n: string) =>
  n
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

/** Signals that live outside attendance (sample). */
const MISSED: Record<string, number> = { 'psy23-014': 2, 'psy22-015': 2, 'psy23-045': 1 };
const UNREAD = new Set(['psy23-018', 'psy22-011', 'phd-2022-03']);
const LAST_CONTACT: Record<string, string> = {
  'psy23-014': '3 weeks ago',
  'psy23-007': 'Fri 20 Nov',
  'psy23-018': 'Mon 23 Nov',
  'psy22-011': '2 weeks ago',
  'psy22-008': 'Thu 19 Nov',
  'psy22-015': 'Never',
  'ba24-006': 'Mon 16 Nov',
  'ba24-013': 'Tue 3 Nov',
  'ba24-021': 'Never',
  'phd-2022-01': 'Tue 24 Nov',
  'phd-2022-03': 'Thu 12 Nov',
  'phd-2021-02': 'Wed 18 Nov',
  'phd-2023-04': 'Fri 6 Nov',
};

const MENTORING: Record<string, Person['mentor']> = {
  'psy23-014': { since: 'Aug 2023', notes: [{ when: 'Wed 4 Nov', text: 'Part-time job on weekday mornings; struggling with the 09:00 lectures. Agreed to check the evening batch.' }], next: 'Mentoring check-in due this week' },
  'psy23-007': { since: 'Aug 2023', notes: [{ when: 'Fri 20 Nov', text: 'Medical leave sorted. Wants extra reading for the cognition elective.' }] },
  'psy22-011': { since: 'Aug 2022', notes: [{ when: 'Mon 9 Nov', text: 'Missed 3 of the last 5 Environmental Psychology sessions. Said he would message if anything changes.' }], next: 'Follow up on attendance' },
  'psy22-008': { since: 'Aug 2022', notes: [{ when: 'Thu 19 Nov', text: 'Unsure about research methods; suggested the weekly lab clinic.' }] },
  'ba24-006': { since: 'Aug 2024', notes: [{ when: 'Mon 16 Nov', text: 'Settling in well. Interested in the psychology club.' }] },
  'ba24-013': { since: 'Aug 2024', notes: [{ when: 'Tue 3 Nov', text: 'Homesick in the first term; referred to the counselling centre.' }], next: 'Check how counselling is going' },
  'ba24-021': { since: 'Aug 2024', notes: [], next: 'First mentoring meeting not held yet' },
};

/** Mentees who aren’t in any of your current courses (first years). */
const EXTRA_MENTEES: { id: string; name: string; email: string }[] = [
  { id: 'BA24-006', name: 'Diya Menon', email: 'diya.menon@student.demo' },
  { id: 'BA24-013', name: 'Arjun Bhat', email: 'arjun.bhat@student.demo' },
  { id: 'BA24-021', name: 'Zara Khan', email: 'zara.khan@student.demo' },
];

/** PhD scholars you supervise (same people as Thesis Management). */
const SCHOLARS: { id: string; name: string; email: string; topic: string; stage: string; next: string; flags?: FlagId[] }[] = [
  { id: 'PHD-2022-01', name: 'Priya N', email: 'priya.n@scholar.demo', topic: 'Attention and working memory in multilingual learners', stage: 'Data collection', next: 'Progress review · 12 Dec', flags: ['review'] },
  { id: 'PHD-2022-03', name: 'Rahul Menon', email: 'rahul.m@scholar.demo', topic: 'Noise and cognitive fatigue in open-plan classrooms', stage: 'Analysis', next: 'Chapter 4 draft · 20 Dec' },
  { id: 'PHD-2023-04', name: 'Sneha Kulkarni', email: 'sneha.k@scholar.demo', topic: 'Sleep, screen time and exam performance', stage: 'Literature review', next: 'Coursework exam · Jan' },
  { id: 'PHD-2021-02', name: 'Arvind Rao', email: 'arvind.rao@scholar.demo', topic: 'Long-term memory consolidation in older adults', stage: 'Writing up', next: 'Thesis submission · Mar 2027' },
];

function build(): Person[] {
  const byId = new Map<string, Person>();
  for (const course of rosterCourses) {
    for (const st of course.students) {
      const pct = attendancePct(st, course);
      const e: Enrolment = { course, st, pct, risk: isAtRisk(st, course) };
      const p = byId.get(st.id);
      if (p) {
        p.courses.push(e);
        p.leave.push(...st.leave);
        if (st.advisee && !p.roles.includes('mentee')) p.roles.push('mentee');
      } else {
        byId.set(st.id, {
          id: st.id,
          name: st.name,
          initials: st.initials,
          roll: st.roll,
          email: st.email,
          programme: st.programme,
          roles: st.advisee ? ['taught', 'mentee'] : ['taught'],
          courses: [e],
          lowest: null,
          flags: [],
          lastContact: 'Never',
          leave: [...st.leave],
        });
      }
    }
  }
  for (const m of EXTRA_MENTEES) {
    const id = m.id.toLowerCase();
    byId.set(id, { id, name: m.name, initials: initials(m.name), roll: m.id, email: m.email, programme: 'BA Psychology · first year', roles: ['mentee'], courses: [], lowest: null, flags: [], lastContact: 'Never', leave: [] });
  }
  for (const sc of SCHOLARS) {
    const id = sc.id.toLowerCase();
    byId.set(id, {
      id,
      name: sc.name,
      initials: initials(sc.name),
      roll: sc.id,
      email: sc.email,
      programme: 'PhD Psychology',
      roles: ['scholar'],
      courses: [],
      lowest: null,
      flags: [...(sc.flags ?? [])],
      lastContact: 'Never',
      leave: [],
      scholar: { topic: sc.topic, stage: sc.stage, nextMilestone: sc.next },
    });
  }
  for (const p of byId.values()) {
    if (p.courses.length) p.lowest = Math.min(...p.courses.map((c) => c.pct));
    if (p.courses.some((c) => c.risk)) p.flags.unshift('risk');
    if (p.leave.some((l) => l.status === 'Pending')) p.flags.push('leave');
    if (MISSED[p.id]) p.flags.push('missed');
    if (UNREAD.has(p.id)) p.flags.push('unread');
    p.lastContact = LAST_CONTACT[p.id] ?? p.lastContact;
    if (p.roles.includes('mentee')) p.mentor = MENTORING[p.id] ?? { since: 'Aug 2023', notes: [] };
  }
  return [...byId.values()].sort((a, b) => b.flags.length - a.flags.length || (a.lowest ?? 101) - (b.lowest ?? 101) || a.name.localeCompare(b.name));
}

/** Rebuilt when the HOD credits attendance (HOD portal → Attendance), so the figures stay live */
export let people: Person[] = build();
onCredits(() => {
  people = build();
});
export const findPerson = (id: string | undefined) => people.find((p) => p.id === id);
export const missedSubmissions = (id: string) => MISSED[id] ?? 0;
export const needsFollowUp = (p: Person) => p.flags.length > 0 || !!p.mentor?.next;

/** Where a person’s profile lives: under their first course, or under mentoring / supervision. */
export const personPath = (p: Person) => `/students/${p.courses[0]?.course.id ?? (p.roles.includes('scholar') ? 'scholars' : 'mentees')}/${p.id}`;

/** KAI’s one-paragraph read across everything you know about the student. */
export function kaiPersonSummary(p: Person): string[] {
  const lines: string[] = [];
  if (p.courses.length) {
    const risky = p.courses.filter((c) => c.risk);
    lines.push(
      risky.length
        ? `Below 75% in ${risky.map((c) => `${c.course.name} (${Math.round(c.pct * 10) / 10}%)`).join(' and ')}${p.courses.length > risky.length ? `, fine in ${p.courses.length - risky.length} other course${p.courses.length - risky.length > 1 ? 's' : ''}` : ''}.`
        : `Attendance is above 75% in ${p.courses.length === 1 ? p.courses[0].course.name : `all ${p.courses.length} of your courses`}.`,
    );
  }
  if (missedSubmissions(p.id)) lines.push(`Missed ${missedSubmissions(p.id)} of the last 3 submissions.`);
  if (p.leave.some((l) => l.status === 'Pending')) lines.push('Has a leave request waiting for you.');
  if (p.mentor?.notes[0]) lines.push(`Last mentoring note (${p.mentor.notes[0].when}): ${p.mentor.notes[0].text}`);
  if (p.scholar) lines.push(`PhD · ${p.scholar.stage}. Next: ${p.scholar.nextMilestone}.`);
  if (p.flags.includes('unread')) lines.push('Sent you a message you haven’t read yet.');
  lines.push(p.lastContact === 'Never' ? 'You haven’t contacted them this term.' : `Last contact: ${p.lastContact}.`);
  return lines;
}
