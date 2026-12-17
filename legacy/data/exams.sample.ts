/**
 * SAMPLE DATA for 12 Exams (Figma 28:2852). Not real records.
 */
import type { BadgeTone } from '@/components/primitives';

export type ExamType = 'paper' | 'invigilation' | 'evaluation';
export type ExamStatus = 'draft-ready' | 'pending' | 'today' | 'scores-drafted';

export const EXAM_STATUS: Record<ExamStatus, { label: string; tone: BadgeTone }> = {
  'draft-ready': { label: 'Draft ready', tone: 'ai' },
  pending: { label: 'Pending', tone: 'neutral' },
  today: { label: 'Today', tone: 'info' },
  'scores-drafted': { label: 'Scores drafted', tone: 'ai' },
};

export type ExamTask = {
  id: string;
  type: ExamType;
  title: string;
  meta: string;
  status: ExamStatus;
  /** Label of the prepared next action */
  action: 'Review draft' | 'Upload' | 'View seating' | 'Accept' | 'Open bundle';
  /** Toast text once the faculty has handled it */
  doneMessage: string;
};

export const sampleExamTasks: ExamTask[] = [
  { id: 't1', type: 'paper', title: 'End-term paper · Cognitive Psychology', meta: 'Due Thu 26 Nov · Controller of Examinations', status: 'draft-ready', action: 'Review draft', doneMessage: 'End-term paper approved. Nothing has been sent to the Controller of Examinations.' },
  { id: 't2', type: 'paper', title: 'Mid-term paper · Environmental Psychology', meta: 'Due Sun 29 Nov · Elective coordinator', status: 'pending', action: 'Upload', doneMessage: 'Mid-term paper uploaded for the elective coordinator.' },
  { id: 't3', type: 'invigilation', title: 'Invigilation · Exam Hall 2', meta: 'Today 10:00 to 11:30 · Exam cell', status: 'today', action: 'View seating', doneMessage: '' },
  { id: 't4', type: 'invigilation', title: 'Invigilation · Room 114', meta: 'Sat 28 Nov · Exam cell', status: 'pending', action: 'Accept', doneMessage: 'Invigilation duty in Room 114 accepted.' },
  { id: 't5', type: 'evaluation', title: 'Evaluate Internal 1 · Research Methods', meta: '5 scripts · due Wed 25 Nov · Dept. of Psychology', status: 'scores-drafted', action: 'Open bundle', doneMessage: 'Research Methods scores confirmed.' },
  { id: 't6', type: 'evaluation', title: 'Evaluate Internal 1 · Cognitive Psychology', meta: '8 scripts · due Fri 27 Nov · Dept. of Psychology', status: 'pending', action: 'Open bundle', doneMessage: 'Cognitive Psychology scripts opened.' },
];

export const sampleSeating = [
  { seat: 'A1–A12', batch: 'PSY-301 Internal 2', count: 12 },
  { seat: 'B1–B10', batch: 'PSY-301 Internal 2', count: 10 },
  { seat: 'C1–C8', batch: 'PSY-512 Internal 2', count: 8 },
];

export const sampleBundles: Record<string, { name: string; roll: string; draft: number | null }[]> = {
  t5: [
    { name: 'Aditi Rao', roll: 'PSY22-004', draft: 41 },
    { name: 'Kabir Singh', roll: 'PSY22-011', draft: 36 },
    { name: 'Leela Menon', roll: 'PSY22-019', draft: 44 },
    { name: 'Omar Shaikh', roll: 'PSY22-027', draft: 29 },
    { name: 'Riya Joshi', roll: 'PSY22-033', draft: 38 },
  ],
  t6: [
    { name: 'Aarav Mehta', roll: 'PSY23-014', draft: null },
    { name: 'Niharika S', roll: 'PSY23-031', draft: null },
    { name: 'Rohan Iyer', roll: 'PSY23-007', draft: null },
    { name: 'Kavya Raman', roll: 'PSY23-022', draft: null },
    { name: 'Ishaan Kapoor', roll: 'PSY23-045', draft: null },
    { name: 'Meera Pillai', roll: 'PSY23-052', draft: null },
    { name: 'Tanvi Deshpande', roll: 'PSY23-018', draft: null },
    { name: 'Farhan Qureshi', roll: 'PSY23-036', draft: null },
  ],
};

/** End-term paper drafted by KAI from the blueprint. */
export const samplePaperDraft = {
  title: 'End-term paper · Cognitive Psychology',
  source: 'from syllabus, past papers and CO map',
  summary:
    '70 marks across Modules 1 to 5, matched to CO1 to CO4 and last year’s difficulty. 30% of the questions are new. Nothing is sent until you approve it.',
  sections: [
    { name: 'Section A · short answers', marks: 20, questions: 10, cos: 'CO1, CO2' },
    { name: 'Section B · application', marks: 30, questions: 5, cos: 'CO2, CO3' },
    { name: 'Section C · long answers', marks: 20, questions: 2, cos: 'CO3, CO4' },
  ],
};

export const GRADES = ['O', 'A+', 'A', 'B+', 'B', 'C', 'F'] as const;
export type Grade = (typeof GRADES)[number];

export type Distribution = {
  course: string;
  semester: string;
  counts: Record<Grade, number>;
  /** Grade KAI flags, and why */
  flag?: { grade: Grade; note: string; action: string; prompt: string };
};

export const sampleDistributions: Distribution[] = [
  {
    course: 'PSY-301 · Cognitive Psychology',
    semester: 'Sem 3',
    counts: { O: 1, 'A+': 1, A: 1, 'B+': 2, B: 0, C: 3, F: 0 },
    flag: {
      grade: 'C',
      note: 'All 3 C grades lost most marks on the long answers, while their quiz scores are fine. A 20-minute answer-writing clinic before the end-term could lift them.',
      action: 'Draft clinic plan',
      prompt: 'Draft a 20-minute answer-writing clinic plan for the 3 C-grade students in Cognitive Psychology',
    },
  },
  {
    course: 'PSY-503 · Research Methods',
    semester: 'Sem 5',
    counts: { O: 0, 'A+': 1, A: 2, 'B+': 1, B: 1, C: 0, F: 0 },
  },
  {
    course: 'PSY-512 · Environmental Psychology',
    semester: 'Sem 5',
    counts: { O: 1, 'A+': 0, A: 1, 'B+': 1, B: 1, C: 1, F: 0 },
  },
];

export type DaySchedule = { key: string; dow: string; date: number; items: { start: string; end: string; title: string; place: string }[] };

export const sampleWeek: DaySchedule[] = [
  { key: 'sat', dow: 'Sat', date: 21, items: [] },
  { key: 'sun', dow: 'Sun', date: 22, items: [] },
  { key: 'mon', dow: 'Mon', date: 23, items: [{ start: '14:00', end: '16:00', title: 'Moderation meeting · Internal 1', place: 'Dept. office' }] },
  {
    key: 'tue',
    dow: 'Tue',
    date: 24,
    items: [
      { start: '10:00', end: '11:30', title: 'Invigilation · PSY-301 Internal 2', place: 'Exam Hall 2' },
      { start: '14:00', end: '15:00', title: 'Evaluate PSY-503 Internal 1 scripts', place: 'Cabin 12' },
    ],
  },
  { key: 'wed', dow: 'Wed', date: 25, items: [{ start: '17:00', end: '17:30', title: 'Research Methods scores due', place: 'Dept. of Psychology' }] },
  { key: 'thu', dow: 'Thu', date: 26, items: [{ start: '12:00', end: '12:30', title: 'End-term paper due', place: 'Controller of Examinations' }] },
  { key: 'fri', dow: 'Fri', date: 27, items: [{ start: '17:00', end: '17:30', title: 'Cognitive Psychology scripts due', place: 'Dept. of Psychology' }] },
];

export const TODAY_KEY = 'tue';
