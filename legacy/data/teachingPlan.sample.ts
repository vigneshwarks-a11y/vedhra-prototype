/**
 * SAMPLE DATA for 17 Teaching plan (Figma 35:3349). Not real records.
 * Replace with API data; keep the shapes.
 */
import type { StatData } from '@/components/composites';

export type SessionKind = 'module3' | 'module4' | 'module5' | 'module1' | 'module2' | 'revision' | 'assessment' | 'buffer' | 'rescheduled' | 'holiday' | 'exam';

export type PlanSession = { kind: SessionKind; label: string; title: string };
export type PlanWeek = { id: string; week: number; date: string; sessions: [PlanSession, PlanSession, PlanSession] };

export const planColumns = ['Mon · Lecture 09:00', 'Wed · Lecture 09:00', 'Fri · Tutorial 11:00'];

/** The current teaching week */
export const currentWeek = 6;

const m = (n: 1 | 2 | 3 | 4 | 5, title: string): PlanSession => ({ kind: `module${n}` as SessionKind, label: `Module ${n}`, title });

export const samplePlan: PlanWeek[] = [
  { id: 'w1', week: 1, date: '19 Oct', sessions: [m(1, 'What cognition studies'), m(1, 'Information processing'), m(1, 'Practice: methods')] },
  { id: 'w2', week: 2, date: '26 Oct', sessions: [m(1, 'Research methods'), m(2, 'Sensation and perception'), m(2, 'Practice: illusions')] },
  { id: 'w3', week: 3, date: '2 Nov', sessions: [m(2, 'Bottom-up and top-down'), m(2, 'Gestalt principles'), m(2, 'Recap + doubts')] },
  { id: 'w4', week: 4, date: '9 Nov', sessions: [m(2, 'Object recognition'), { kind: 'holiday', label: 'No class', title: 'Holiday · Diwali' }, m(2, 'Practice: recognition')] },
  { id: 'w5', week: 5, date: '16 Nov', sessions: [m(3, 'Short-term memory'), m(3, 'Working memory model'), m(3, 'Practice: span tasks')] },
  {
    id: 'w6',
    week: 6,
    date: '23 Nov',
    sessions: [m(3, 'Encoding and retrieval'), m(3, 'Baddeley’s model'), { kind: 'rescheduled', label: 'Rescheduled', title: 'Moved to Thu 12:00' }],
  },
  { id: 'w7', week: 7, date: '30 Nov', sessions: [m(3, 'Long-term memory'), m(3, 'Episodic vs semantic'), m(3, 'Recap + doubts')] },
  {
    id: 'w8',
    week: 8,
    date: '7 Dec',
    sessions: [m(4, 'Attention models'), { kind: 'revision', label: 'Revision', title: 'IA-1 revision' }, { kind: 'assessment', label: 'Assessment', title: 'IA-1 · Sat 12 Dec' }],
  },
  { id: 'w9', week: 9, date: '14 Dec', sessions: [m(4, 'Selective attention'), { kind: 'buffer', label: 'Buffer', title: 'Buffer session' }, m(4, 'Practice: Stroop')] },
  { id: 'w10', week: 10, date: '21 Dec', sessions: [m(4, 'Divided attention'), m(5, 'Problem solving'), { kind: 'holiday', label: 'No class', title: 'Holiday · Christmas' }] },
  { id: 'w11', week: 11, date: '28 Dec', sessions: [m(4, 'Automaticity'), m(5, 'Problem representation'), m(5, 'Practice: puzzles')] },
  { id: 'w12', week: 12, date: '4 Jan', sessions: [m(5, 'Heuristics'), m(5, 'Insight'), m(5, 'Recap + doubts')] },
  { id: 'w13', week: 13, date: '11 Jan', sessions: [m(5, 'Case studies'), m(3, 'Memory in daily life'), m(5, 'Practice: case work')] },
  { id: 'w14', week: 14, date: '18 Jan', sessions: [m(4, 'Attention in daily life'), { kind: 'revision', label: 'Revision', title: 'IA-2 revision' }, m(5, 'Recap + doubts')] },
  { id: 'w15', week: 15, date: '25 Jan', sessions: [{ kind: 'buffer', label: 'Buffer', title: 'Buffer session' }, { kind: 'revision', label: 'Revision', title: 'Doubts clinic' }, { kind: 'assessment', label: 'Assessment', title: 'IA-2 · Sat 30 Jan' }] },
  { id: 'w16', week: 16, date: '1 Feb', sessions: [{ kind: 'revision', label: 'Revision', title: 'Course revision' }, { kind: 'revision', label: 'Revision', title: 'Doubts clinic' }, { kind: 'exam', label: 'End-term', title: 'Exams begin' }] },
];

/** The KAI suggestion: use the Week 9 buffer for a Module 3 recap. */
export const sampleSuggestion = {
  weekId: 'w9',
  index: 1,
  session: { kind: 'module3' as SessionKind, label: 'Module 3', title: 'Working memory recap' },
  title: 'Module 3 needs one more session',
  body: 'Your Week 5 notes ran long, and 6 students asked about working memory. KAI used the Week 9 buffer for a recap, so IA-1 stays on 12 Dec.',
  source: 'from your notes and student doubts',
};

export const samplePlanStats: StatData[] = [
  { label: 'Sessions', value: '45', meta: '3 a week, 16 weeks' },
  { label: 'Topics covered', value: '18 of 18', meta: 'all before end-term' },
  { label: 'Assessments', value: 'IA-1 · IA-2', meta: '12 Dec · 30 Jan' },
  { label: 'Buffer', value: '2 sessions', meta: 'Week 9 and Week 15' },
];

export const sampleInputs = [
  { id: 'syllabus', icon: 'file', title: 'PSY-301 syllabus.pdf', meta: '5 modules, 18 topics, 4 outcomes' },
  { id: 'credits', icon: 'clock', title: '4 credits', meta: '45 contact sessions this semester' },
  { id: 'calendar', icon: 'event', title: 'Academic calendar', meta: '3 holidays, IA-1 12 Dec, IA-2 30 Jan' },
  { id: 'timetable', icon: 'calendar', title: 'Your timetable', meta: 'Mon and Wed 09:00, Fri 11:00' },
] as const;

export const sampleChecks = [
  { id: 'c1', ok: true, text: 'Every topic is taught before its assessment' },
  { id: 'c2', ok: true, text: 'No clash with your other 3 courses' },
  { id: 'c3', ok: true, text: 'Holidays and exam days are kept free' },
  { id: 'c4', ok: false, text: 'Fri 27 Nov tutorial moved: 5 students at a debate' },
];
