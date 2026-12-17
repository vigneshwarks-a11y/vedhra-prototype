/**
 * SAMPLE DATA · My Teaching Tasks and calendar deadlines (KAI LMS reference "Calendar", mapped into Timetable).
 * Dates are relative to the sample "today", Tue 24 Nov 2026. Nothing here is real.
 */

export type TaskStatus = 'todo' | 'progress' | 'blocked' | 'done';

/** What kind of work the task is: shown as a label so prep, question writing and evaluation read at a glance. */
export type TaskType = 'materials' | 'assignment' | 'questions' | 'evaluation' | 'exam' | 'attendance' | 'quiz' | 'forum';

export const TASK_TYPE_LABEL: Record<TaskType, string> = {
  materials: 'Class prep',
  assignment: 'Prepare assignment',
  questions: 'Question bank',
  evaluation: 'Evaluation',
  exam: 'Exam paper',
  attendance: 'Attendance',
  quiz: 'Quiz',
  forum: 'Forum grading',
};

export type TeachingTask = {
  id: string;
  type: TaskType;
  title: string;
  courseCode: string;
  /** ISO date the preparation is due */
  due: string;
  /** "class Wed 25 Nov, 09:00" for preparation tasks */
  classAt?: string;
  /** Latest date KAI may move the task to (the day before the class, or the grading lock) */
  latest: string;
  /** Where Start and Open linked session go */
  to: string;
  linkLabel: string;
};

export const TEACHING_TASKS: TeachingTask[] = [
  { id: 't1', type: 'evaluation', title: 'Evaluate Assignment 1 submissions (5 left)', courseCode: 'PSY-301', due: '2026-11-20', latest: '2026-11-27', to: '/courses/psy-301/assignment', linkLabel: 'Open grading' },
  { id: 't2', type: 'materials', title: 'Prepare materials: Working memory recap and practice', courseCode: 'PSY-301', due: '2026-11-23', classAt: 'class Wed 25 Nov, 09:00', latest: '2026-11-24', to: '/courses/psy-301/lesson-planning/15', linkLabel: 'Open linked session' },
  { id: 't3', type: 'attendance', title: 'Mark attendance: Environmental Psychology · Session 13', courseCode: 'PSY-512', due: '2026-11-23', latest: '2026-11-25', to: '/attendance/mark?course=psy512', linkLabel: 'Mark attendance' },
  { id: 't4', type: 'materials', title: 'Prepare materials: Sampling methods', courseCode: 'PSY-503', due: '2026-11-24', classAt: 'class Thu 26 Nov, 10:00', latest: '2026-11-25', to: '/courses/psy-503/lesson-planning', linkLabel: 'Open linked session' },
  { id: 't5', type: 'materials', title: 'Prepare materials: Long-term memory: encoding', courseCode: 'PSY-301', due: '2026-11-25', classAt: 'class Fri 27 Nov, 11:00', latest: '2026-11-26', to: '/courses/psy-301/lesson-planning/16', linkLabel: 'Open linked session' },
  { id: 't6', type: 'quiz', title: 'Review Quiz 3 questions before it opens', courseCode: 'PSY-301', due: '2026-11-27', latest: '2026-11-29', to: '/courses/psy-301/quiz', linkLabel: 'Open quiz' },
  { id: 't7', type: 'materials', title: 'Prepare materials: Retrieval and forgetting', courseCode: 'PSY-301', due: '2026-11-28', classAt: 'class Mon 30 Nov, 09:00', latest: '2026-11-29', to: '/courses/psy-301/lesson-planning', linkLabel: 'Open linked session' },
  { id: 't8', type: 'forum', title: 'Mark graded forum posts in Baddeley’s model thread', courseCode: 'PSY-301', due: '2026-12-04', latest: '2026-12-06', to: '/courses/psy-301/forum', linkLabel: 'Open forum' },
  { id: 't9', type: 'materials', title: 'Prepare materials: Long-term memory: consolidation', courseCode: 'PSY-301', due: '2026-11-30', classAt: 'class Wed 2 Dec, 09:00', latest: '2026-12-01', to: '/courses/psy-301/lesson-planning', linkLabel: 'Open linked session' },
  { id: 't10', type: 'assignment', title: 'Prepare Assignment 2 brief and rubric: Memory experiment report', courseCode: 'PSY-301', due: '2026-11-24', latest: '2026-11-26', to: '/courses/psy-301/assignment', linkLabel: 'Open assignments' },
  { id: 't11', type: 'questions', title: 'Add 10 questions on Units 3–4 to the question bank for Internal 2', courseCode: 'PSY-301', due: '2026-11-24', latest: '2026-11-27', to: '/question-bank', linkLabel: 'Open question bank' },
  { id: 't12', type: 'evaluation', title: 'Evaluate Quiz 2 short answers (18 left)', courseCode: 'PSY-512', due: '2026-11-24', latest: '2026-11-26', to: '/courses/psy-512/grades', linkLabel: 'Open grading' },
  { id: 't13', type: 'exam', title: 'Set the mid-semester paper and answer key (Units 1–4)', courseCode: 'PSY-301', due: '2026-12-02', latest: '2026-12-04', to: '/exams', linkLabel: 'Open exams' },
  { id: 't14', type: 'evaluation', title: 'Evaluate lab records: Experiment 5 (12 left)', courseCode: 'PSY-305L', due: '2026-11-25', latest: '2026-11-27', to: '/courses/psy-305l/grades', linkLabel: 'Open grading' },
  { id: 't15', type: 'questions', title: 'Review KAI-drafted questions on survey design', courseCode: 'PSY-503', due: '2026-11-26', latest: '2026-11-28', to: '/question-bank', linkLabel: 'Open question bank' },
  { id: 't16', type: 'assignment', title: 'Prepare field-visit assignment and submission window', courseCode: 'PSY-512', due: '2026-11-27', latest: '2026-11-30', to: '/courses/psy-512/assignment', linkLabel: 'Open assignments' },
];

export type CalendarKind = 'session' | 'quiz' | 'assignment' | 'forum' | 'exam' | 'meeting';

export const CALENDAR_KINDS: { id: CalendarKind; label: string; tone: 'info' | 'warning' | 'success' | 'danger' | 'neutral' }[] = [
  { id: 'session', label: 'Session', tone: 'info' },
  { id: 'quiz', label: 'Quiz', tone: 'success' },
  { id: 'assignment', label: 'Assignment', tone: 'warning' },
  { id: 'forum', label: 'Forum closes', tone: 'neutral' },
  { id: 'exam', label: 'Exam', tone: 'danger' },
  { id: 'meeting', label: 'Meeting', tone: 'neutral' },
];

/** Deadlines that are not in the assessment store (forum close dates, exams). */
export const EXTRA_DEADLINES: { id: string; kind: CalendarKind; date: string; time: string; title: string; courseCode: string; place?: string; to: string }[] = [
  { id: 'fx1', kind: 'forum', date: '2026-12-04', time: '23:59', title: 'Baddeley’s model: is the episodic buffer part of WM?', courseCode: 'PSY-301', to: '/courses/psy-301/forum' },
  { id: 'fx2', kind: 'forum', date: '2026-11-27', time: '23:59', title: 'Place attachment reflections', courseCode: 'PSY-512', to: '/courses/psy-512/forum' },
  { id: 'ex1', kind: 'exam', date: '2026-12-09', time: '10:00', title: 'Mid-semester examination · PSY-301 (Units 1–4)', courseCode: 'PSY-301', place: 'Exam hall B', to: '/exams' },
];
