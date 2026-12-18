/**
 * SAMPLE DATA · Study planning with KAI (/student/study-plan/new). Persona Arjun R, B.Tech CS Sem 6,
 * today Wed 2 Dec 2026 10:40, end-sems from Wed 27 Jan (DESIGN §13).
 * Goals KAI suggests, what Arjun's own results say per unit, preferences and rewrite chips.
 * Everything comes from his timetable, deadlines and released results; nothing here is graded work.
 */

export type GoalId = 'midsem' | 'catchup' | 'assignment' | 'weak' | 'other';

export type StudyGoal = { id: GoalId; label: string; short: string; why: string; suggested?: boolean };

export const STUDY_GOALS: StudyGoal[] = [
  { id: 'midsem', label: 'Prepare for end-sems (from Wed 27 Jan)', short: 'Prepare for end-sems', why: '6 papers from Wed 27 Jan to Wed 3 Feb. Operating Systems and Discrete Mathematics have your lowest readiness.', suggested: true },
  { id: 'catchup', label: 'Catch up on Operating Systems', short: 'Catch up on Operating Systems', why: 'You’re behind: deadlocks is half done, Quiz 3 was 4/10, and readiness is 42%, your lowest.' },
  { id: 'assignment', label: 'Finish my assignments on time', short: 'Finish my assignments on time', why: 'Trees & searching is due Sun 6 Dec; Scheduler simulation and Project milestone 2 are due Fri 4 Dec.' },
  { id: 'weak', label: 'Improve a weak topic', short: 'Improve a weak topic', why: 'B-tree basics (Quiz 3: 5/10), deadlocks (Quiz 3: 4/10) and graph theory (Quiz 2: 5/10).' },
  { id: 'other', label: 'Something else', short: 'Something else', why: 'Type it in your own words and I’ll plan it.' },
];

/** What Arjun's own results and progress say about a unit (1-based unit number). Units not listed follow class progress. */
export type TopicSignal = { state: 'weak' | 'shaky' | 'new'; reason: string; quiz?: string };
export const TOPIC_SIGNALS: Record<string, Record<number, TopicSignal>> = {
  'cs-601': {
    3: { state: 'shaky', reason: 'Shaky · from Quiz 3 (BST delete)', quiz: 'Quiz 3' },
    4: { state: 'weak', reason: 'Weak · from Quiz 3 (B-trees 5/10) · 2 lectures unread', quiz: 'Quiz 3' },
  },
  'cs-602': { 4: { state: 'weak', reason: 'Weak · from Quiz 3 (4/10) · half done in class', quiz: 'Quiz 3' } },
  'cs-604': { 3: { state: 'new', reason: 'Not studied yet · 2 lectures unread' } },
  'ma-601': { 4: { state: 'weak', reason: 'Weak · from Quiz 2 (5/10) · 3 lectures unread', quiz: 'Quiz 2' } },
};

/** Course behind schedule (for “Catch up”). */
export const CATCH_UP_COURSE = 'cs-602';

export type StudyPref = { id: 'mornings' | 'evenings' | 'short' | 'practice' | 'flashcards' | 'group'; label: string };
export const STUDY_PREFS: StudyPref[] = [
  { id: 'mornings', label: 'Mornings' },
  { id: 'evenings', label: 'Evenings' },
  { id: 'short', label: 'Short 30-min blocks' },
  { id: 'practice', label: 'Practice questions' },
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'group', label: 'Group study' },
];

export const PLAN_REWRITES = ['Lighter week', 'More practice'];
export const COURSE_REWRITES = ['Lighter', 'More practice', 'Shorter blocks'];
export const TASK_REWRITES = ['Make it shorter', 'Make it practice', 'Move it to the evening'];
export const TASK_TYPES = ['Read', 'Watch', 'Worked examples', 'Practice', 'Flashcards', 'Recap', 'Practice paper', 'Group study', 'Assignment'];

/** A plan Arjun started earlier and didn't finish (“Your unfinished plans”), until he saves or discards one. */
export const SAMPLE_STUDY_DRAFTS = [{ id: 'sg-sample', savedAt: '24/11/26, 21:12', at: 1795540320000, goal: 'midsem' as GoalId, courses: ['cs-602', 'ma-601'] }];
