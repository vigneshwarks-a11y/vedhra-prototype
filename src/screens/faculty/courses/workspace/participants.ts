import type { Course } from '@/data/courses.sample';
import { rosterCourses } from '@/data/students.sample';

/**
 * SAMPLE figures for the Participants and Grades tabs, derived from the course roster (courses.sample /
 * students.sample) so the two tabs agree. Deterministic per student; not real records.
 */
export type Participant = {
  id: string;
  name: string;
  initials: string;
  roll: string;
  role: 'Student' | 'Faculty' | 'TA';
  /** Employee ID for teaching staff */
  empId?: string;
  /** "Course lead", "Section A · Group 1" */
  detail: string;
  group: string;
  quizzes: string;
  assignments: string;
  posts: number;
  lastAccess: string;
  /** 0–100, null for staff */
  progress: number | null;
  attendance: number | null;
  email?: string;
  /** Enrolment suspended: keeps work, no access */
  suspended?: boolean;
};

const ACCESS = ['24 Nov, 08:12', '24 Nov, 07:35', '23 Nov, 21:48', '24 Nov, 08:02', '22 Nov, 14:26', '23 Nov, 19:10', '23 Nov, 11:55', '23 Nov, 16:31'];
const initialsOf = (n: string) =>
  n
    .replace(/^Dr\.?\s+/, '')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

export function sectionOf(course: Course) {
  return course.detailMeta.split(' · ')[1] ?? 'Section A';
}

export function participantsOf(course: Course): Participant[] {
  const extra = rosterCourses.find((r) => r.id === course.id);
  const section = sectionOf(course);
  const staff: Participant[] = [
    { id: 'staff-mk', name: 'Dr. Mallika K', initials: 'MK', roll: '—', empId: 'EMP1042', role: 'Faculty', detail: 'Course lead', group: 'Staff', quizzes: '—', assignments: '—', posts: 0, lastAccess: '24 Nov, 08:20', progress: null, attendance: null },
    { id: 'staff-ta', name: 'Sneha Joshi', initials: 'SJ', roll: '—', empId: 'EMP2117', role: 'TA', detail: 'Tutorial groups 1 and 2', group: 'Staff', quizzes: '—', assignments: '—', posts: 0, lastAccess: '23 Nov, 18:05', progress: null, attendance: null },
  ];
  const students: Participant[] = course.roster.map((st, i) => {
    const att = st.attendance;
    const lastAccess = att < 70 ? '14 Nov, 16:40' : ACCESS[i % ACCESS.length];
    const progress = Math.max(18, Math.min(98, Math.round(att * 0.9 - 6 + ((i * 7) % 11))));
    const group = `Group ${(i % 2) + 1}`;
    return {
      id: st.id,
      name: st.name,
      initials: initialsOf(st.name),
      roll: st.roll,
      role: 'Student',
      detail: `${section} · ${group}`,
      group,
      quizzes: `${att < 70 ? 0 : 1} / 1`,
      assignments: `${att < 75 ? 0 : 1} / 1`,
      posts: Math.max(0, Math.round((att - 60) / 6) + (i % 3)),
      lastAccess,
      progress,
      attendance: att,
      email: extra?.students.find((x) => x.id === st.id)?.email,
    };
  });
  return [...staff, ...students];
}

/* ── Gradebook ── */
export type Aggregation = 'Best of two' | 'Average' | 'Highest' | 'Sum';
export type GradeComponent = { id: string; name: string; aggregation: Aggregation; items: string[]; weight: number };

export function gradeComponents(courseId: string): GradeComponent[] {
  if (courseId === 'psy-301')
    return [
      { id: 'quiz', name: 'Internal quizzes', aggregation: 'Best of two', items: ['Quiz 1 · Sensory memory and attention', 'Quiz 2 · Working memory'], weight: 15 },
      { id: 'asg', name: 'Assignments', aggregation: 'Average', items: ['Assignment 1 · Attention in everyday life', 'Assignment 2 · Memory in everyday life'], weight: 25 },
      { id: 'forum', name: 'Forum participation', aggregation: 'Highest', items: ['Forum · Baddeley’s model', 'Forum · Phonological loop vs sketchpad'], weight: 10 },
      { id: 'lab', name: 'Lab record', aggregation: 'Average', items: ['Memory lab · levels of processing'], weight: 10 },
    ];
  return [
    { id: 'quiz', name: 'Internal quizzes', aggregation: 'Best of two', items: ['Quiz 1'], weight: 20 },
    { id: 'asg', name: 'Assignments', aggregation: 'Average', items: ['Assignment 1'], weight: 30 },
    { id: 'forum', name: 'Forum participation', aggregation: 'Highest', items: ['Course forum'], weight: 10 },
  ];
}

/** Score out of 10 for a student in a component (sample). */
export function componentScore(p: Participant, componentIndex: number): number {
  const base = (p.attendance ?? 75) / 10;
  const jitter = ((p.roll.charCodeAt(p.roll.length - 1) + componentIndex * 3) % 7) / 10 - 0.3;
  return Math.max(2, Math.min(10, Math.round((base - 0.6 + jitter) * 10) / 10));
}
