import { COHORT, DEFAULT_SLOT, MENTOR, STUDENT_ID, menteeTask, type JourneyState, type Mentee, type MenteeData } from '@/data/shared/retentionJourney';
import type { AdjustedPlan, PlanAnswers, Target } from './learningStore';

/**
 * Student personalised learning agent (overall user flow, section G): KAI drafts a plan per student from marks,
 * attendance and course outcomes (targets, practice, remedial sessions); the mentor answers three questions,
 * adjusts it and sends it; the student works through it; the mentor and HOD see progress. SAMPLE DATA, in step with
 * the retention journey cohort (attendance when flagged, reasons, KAI's default plan).
 */

/** Marks and course outcomes per student in the cohort (the course KAI is most worried about) */
export const RECORD: Record<string, { course: string; internal: string; need: string; co: string; coNow: number; topic: string; remedial: string[]; materials: string[] }> = {
  'CS23-018': {
    course: 'Data Structures (CS-601)',
    internal: '14 of 30',
    need: '26 of 40 in the end-semester exam for a B',
    co: 'CO3 Trees and graphs',
    coNow: 48,
    topic: 'trees and graphs',
    remedial: ['Data Structures remedial session, Thursday 14:00, BLR-C012', 'Data Structures remedial session, Monday 16:00, BLR-C012'],
    materials: ['Week 7 notes · balanced trees', 'Practice set · AVL and B-trees (8 questions, answers explained)', 'Lecture 14 slides · AVL trees'],
  },
  'CS23-027': {
    course: 'Computer Networks (CS-603)',
    internal: '15 of 30',
    need: '24 of 40 in the end-semester exam for a B',
    co: 'CO2 Routing and switching',
    coNow: 52,
    topic: 'routing and switching',
    remedial: ['Computer Networks make-up session, Monday 15:00, CS-204', 'Computer Networks make-up session, Thursday 16:00, CS-204'],
    materials: ['Week 6 notes · routing algorithms', 'Practice set · subnetting'],
  },
  'AI22-008': {
    course: 'Machine Learning (AI-501)',
    internal: '19 of 30',
    need: '20 of 40 in the end-semester exam for a B',
    co: 'CO4 Model evaluation',
    coNow: 61,
    topic: 'model evaluation',
    remedial: ['Machine Learning remedial session, Wednesday 14:00, CS-206', 'Machine Learning remedial session, Friday 11:00, CS-206'],
    materials: ['Week 8 notes · cross-validation', 'Practice set · choosing a metric'],
  },
  'BCA22-015': {
    course: 'Database Systems (BCA-503)',
    internal: '9 of 30 (two assessments missed)',
    need: '29 of 40 in the end-semester exam for a B',
    co: 'CO3 SQL and normalisation',
    coNow: 41,
    topic: 'SQL and normalisation',
    remedial: ['Database Systems re-test window, Tuesday 15:00, CS-206', 'Database Systems remedial session, Friday 11:00, CS-206'],
    materials: ['Week 9 and 10 materials on the course page', 'Practice set · joins and normal forms'],
  },
  'CS23-041': {
    course: 'Operating Systems (CS-602)',
    internal: '17 of 30',
    need: '23 of 40 in the end-semester exam for a B',
    co: 'CO2 Processes and scheduling',
    coNow: 55,
    topic: 'process scheduling',
    remedial: ['Operating Systems remedial session, Wednesday 16:00, BLR-A206', 'Operating Systems remedial session, Friday 15:00, BLR-A206'],
    materials: ['Week 6 notes · deadlocks', 'Practice set · scheduling algorithms'],
  },
  'CS24-007': {
    course: 'Discrete Mathematics (MA-401)',
    internal: '12 of 30 (2 mid-semester papers failed)',
    need: '27 of 40 in the end-semester exam for a B',
    co: 'CO2 Graph theory',
    coNow: 44,
    topic: 'graph theory',
    remedial: ['Discrete Mathematics remedial session, Tuesday 16:00, BLR-A204', 'Discrete Mathematics remedial session, Friday 16:00, BLR-A204'],
    materials: ['Lecture 11 slides · graph theory basics', 'Practice set · graph colouring'],
  },
};

export const DEFAULT_ANSWERS: PlanAnswers = { focus: 'both', remedial: '1', practice: 'standard' };
const COUNT = { light: 10, standard: 20, intensive: 30 } as const;
export const QUESTIONS: { id: keyof PlanAnswers; q: string; options: { value: string; label: string; description: string }[] }[] = [
  {
    id: 'focus',
    q: 'What should the plan focus on first?',
    options: [
      { value: 'attendance', label: 'Attendance', description: 'Get back above 75% before anything else' },
      { value: 'marks', label: 'Marks', description: 'Close the gap in the weakest course outcome' },
      { value: 'both', label: 'Both (KAI suggests)', description: 'Attendance and the weakest outcome together' },
    ],
  },
  {
    id: 'remedial',
    q: 'How many remedial sessions a week?',
    options: [
      { value: '1', label: 'One a week (KAI suggests)', description: 'Fits around the student’s classes' },
      { value: '2', label: 'Two a week', description: 'Faster recovery; adds 1 hour a week to your mentoring load' },
    ],
  },
  {
    id: 'practice',
    q: 'How much practice?',
    options: [
      { value: 'light', label: 'Light', description: '10 questions a week' },
      { value: 'standard', label: 'Standard (KAI suggests)', description: '20 questions a week' },
      { value: 'intensive', label: 'Intensive', description: '30 questions a week, before the end-semester exams' },
    ],
  },
];

export const recordOf = (id: string) => RECORD[id] ?? RECORD[STUDENT_ID];

export function targetsOf(m: Mentee, a: PlanAnswers): Target[] {
  const r = recordOf(m.id);
  const t: Target[] = [];
  if (a.focus !== 'marks') t.push({ label: 'Attendance in every course', now: `${m.attendance}%`, target: '75%', by: '20 Jan 2027' });
  if (a.focus !== 'attendance') {
    t.push({ label: `${r.course}: internal marks`, now: r.internal, target: r.need, by: 'End-semester exams' });
    t.push({ label: `${r.co} attainment`, now: `${r.coNow}%`, target: '60%', by: '31 Jan 2027' });
  }
  return t;
}

/** KAI's draft for a student, from the mentor's three answers. With KAI's suggested answers it is the plan the HOD saw. */
export function draftPlan(m: Mentee, a: PlanAnswers = DEFAULT_ANSWERS): AdjustedPlan {
  const r = recordOf(m.id);
  // The remedial slot the HOD assigned comes first; KAI adds a second one if the mentor asks for two a week
  const slot = (menteeTask(m.id)?.data as MenteeData | undefined)?.slot ?? DEFAULT_SLOT[m.id];
  const hodSlot = slot ? `${slot.course} session, ${slot.day} ${slot.time}, room ${slot.room}` : r.remedial[0];
  const sessions = [hodSlot, r.remedial[1]].slice(0, Number(a.remedial));
  const practice = [`${COUNT[a.practice]}-question practice set on ${r.topic} each week`, ...r.materials];
  const isDefault = a.focus === DEFAULT_ANSWERS.focus && a.remedial === DEFAULT_ANSWERS.remedial && a.practice === DEFAULT_ANSWERS.practice;
  const steps = isDefault
    ? m.plan
    : [
        m.plan[0],
        ...sessions.map((x) => `Attend the ${x}`),
        ...(a.focus !== 'attendance' ? [`Finish the ${COUNT[a.practice]}-question practice set KAI prepared on ${r.topic}`] : []),
        ...(a.focus !== 'marks' ? ['Reach 75% attendance in every course by 20 January'] : [`Score ${r.need.split(' in ')[0]} in the ${r.course.split(' (')[0]} end-semester exam`]),
      ];
  return { answers: a, targets: targetsOf(m, a), practice, sessions, steps, at: Date.now() };
}

/** The plan the student works from: the mentor's adjusted plan, else KAI's draft */
export const planOf = (id: string, plans: Record<string, AdjustedPlan>) => plans[id] ?? draftPlan(COHORT.find((m) => m.id === id) ?? COHORT[0]);

/** Mentees for this faculty member: the cohort, once the HOD assigned it */
export const menteesOf = (st: JourneyState) => (st.facultyAt ? COHORT : []);

export const me = COHORT.find((m) => m.id === STUDENT_ID)!;
export { MENTOR, STUDENT_ID };
export const TOPIC = 'Retention to 96%';
