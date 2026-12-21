/**
 * SAMPLE DATA for F04.3 KAI teaching plan (Figma 92:8952) and F04.4 Apply plan dialog (92:9288).
 * Not real records. PSY-512 Environmental Psychology, Odd semester 2026-27.
 */

export type SessionKind = 'lecture' | 'lab' | 'quiz';

/** The teaching content of one week. It moves with the week when the faculty reorders the plan. */
export type PlanContent = {
  id: string;
  topic: string;
  /** "Tue lecture · Thu lab: observation walk" */
  sessions: string;
  /** Kinds of the two sessions, for the summary counts */
  kinds: [SessionKind, SessionKind];
  /** Syllabus units this content covers (1–12) */
  units: number[];
  /** KAI note that belongs to the content (e.g. what a quiz covers) */
  note?: string;
};

/** A calendar week. Dates and calendar notes stay with the week; content can move. */
export type PlanWeek = {
  week: number;
  /** Tuesday of the week, "4 Aug" */
  date: string;
  /** KAI note that belongs to the date (holidays) */
  calendarNote?: string;
};

export const planCourse = {
  id: 'psy-512',
  code: 'PSY-512',
  title: 'Environmental Psychology',
  students: 24,
  firstDate: '4 Aug',
  lastDate: '1 Dec',
  labRoom: 'Lab 3B',
  source: 'from the PSY-512 syllabus, academic calendar 2026-27 and your timetable',
};

export const planWeeks: PlanWeek[] = [
  { week: 1, date: '4 Aug' },
  { week: 2, date: '11 Aug' },
  { week: 3, date: '18 Aug', calendarNote: 'Thu 20 Aug is a holiday · lab moved to Fri 21 Aug 11:00' },
  { week: 4, date: '25 Aug' },
  { week: 5, date: '1 Sep' },
  { week: 6, date: '8 Sep' },
  { week: 7, date: '15 Sep' },
  { week: 8, date: '22 Sep' },
  { week: 9, date: '13 Oct' },
  { week: 10, date: '20 Oct' },
  { week: 11, date: '27 Oct' },
  { week: 12, date: '3 Nov' },
  { week: 13, date: '10 Nov' },
  { week: 14, date: '17 Nov' },
  { week: 15, date: '24 Nov' },
  { week: 16, date: '1 Dec' },
];

export const planContent: PlanContent[] = [
  { id: 'c1', topic: 'Human-environment interaction', sessions: 'Tue lecture · Thu lab: observation walk', kinds: ['lecture', 'lab'], units: [1] },
  { id: 'c2', topic: 'Perception of environments', sessions: 'Tue lecture · Thu lab: mapping exercise', kinds: ['lecture', 'lab'], units: [2] },
  { id: 'c3', topic: 'Environmental stress: noise', sessions: 'Tue lecture · Thu lab: noise survey', kinds: ['lecture', 'lab'], units: [3] },
  { id: 'c4', topic: 'Environmental stress: crowding', sessions: 'Tue lecture · Thu lab', kinds: ['lecture', 'lab'], units: [3] },
  { id: 'c5', topic: 'Restorative environments', sessions: 'Tue lecture · Thu lab: nature exposure study', kinds: ['lecture', 'lab'], units: [4] },
  { id: 'c6', topic: 'Quiz 1 and recap', sessions: 'Tue quiz · Thu discussion', kinds: ['quiz', 'lecture'], units: [1, 2, 3, 4], note: 'Quiz 1 covers CO1 and CO2' },
  { id: 'c7', topic: 'Environmental attitudes and values', sessions: 'Tue lecture · Thu lab: attitude scale pilot', kinds: ['lecture', 'lab'], units: [5] },
  { id: 'c8', topic: 'Place attachment and identity', sessions: 'Tue lecture · Thu lab: place interviews', kinds: ['lecture', 'lab'], units: [6] },
  { id: 'c9', topic: 'Pro-environmental behaviour', sessions: 'Tue lecture · Thu lab: nudge design', kinds: ['lecture', 'lab'], units: [7] },
  { id: 'c10', topic: 'Psychology of climate change', sessions: 'Tue lecture · Thu lab', kinds: ['lecture', 'lab'], units: [8] },
  { id: 'c11', topic: 'Urban design and wellbeing', sessions: 'Tue lecture · Thu lab: campus walk audit', kinds: ['lecture', 'lab'], units: [9] },
  { id: 'c12', topic: 'Quiz 2 and recap', sessions: 'Tue quiz · Thu discussion', kinds: ['quiz', 'lecture'], units: [5, 6, 7, 8, 9], note: 'Quiz 2 covers CO3 and CO4' },
  { id: 'c13', topic: 'Workplace and learning environments', sessions: 'Tue lecture · Thu lab: classroom observation', kinds: ['lecture', 'lab'], units: [10] },
  { id: 'c14', topic: 'Risk perception and disasters', sessions: 'Tue lecture · Thu lab', kinds: ['lecture', 'lab'], units: [11] },
  { id: 'c15', topic: 'Research methods in the field', sessions: 'Tue lecture · Thu lab: project clinic', kinds: ['lecture', 'lab'], units: [12] },
  { id: 'c16', topic: 'Revision', sessions: 'Tue revision lecture · Thu lab: open clinic', kinds: ['lecture', 'lab'], units: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], note: 'Kept free of new content for end-semester revision' },
];

/** Badge label for a content block: "Unit 3", "Units 1 to 4", "All units" */
export const unitLabel = (units: number[]) => {
  if (units.length === 12) return 'All units';
  if (units.length === 1) return `Unit ${units[0]}`;
  return `Units ${units[0]} to ${units[units.length - 1]}`;
};

/** Why KAI chose this plan (shown on "Explain choices") */
export const planReasons = [
  'Units follow the syllabus order, one unit a week, with Unit 3 split over two weeks because it carries 2 lab activities.',
  'Quizzes sit after Unit 4 and Unit 9 so each covers two course outcomes, matching the assessment plan.',
  'Mid-semester break (29 Sep to 9 Oct) and the 2 public holidays are skipped. Only the Week 3 lab lands on a holiday.',
  'Week 16 is kept for revision because the end-semester exams start on 27 Jan.',
];

/** Quick change requests for "Regenerate with changes" */
export const regenerateIdeas = ['Keep Week 8 free for the field trip', 'Move quizzes to Thursdays', 'Add a guest lecture in Week 10'];

/** Other courses in the switcher, with the state of their plan */
export const otherPlanCourses = [
  { id: 'psy-301', label: 'PSY-301 · Cognitive Psychology', state: 'applied' as const, note: 'Plan applied on 28 Jul · 30 sessions on your timetable' },
  { id: 'psy-305l', label: 'PSY-305L · Psychometrics Lab', state: 'missing' as const, note: 'Upload the syllabus first. KAI drafts the plan from it.' },
];
