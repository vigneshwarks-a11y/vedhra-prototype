/**
 * SAMPLE DATA · Student Exams (S06 177:3172 · S06.1 Study planner 177:3566 · S06.2 Practice paper 190:12085 · S06.3 Calendar 196:20112).
 * End-semester exams END-ODD-26 from Wed 27 Jan 2027 (the one exam calendar, `EXAM_FACTS`); today is Fri 18 Dec 2026.
 */
import { EXAM_FACTS } from '@/data/admin/examFacts';

export type ExamPaper = {
  id: string;
  /** yyyy-mm-dd */
  iso: string;
  date: string;
  time: string;
  title: string;
  short: string;
  code: string;
  type: 'End-sem' | 'Lab exam';
  venue: string;
  minutes: number;
};

/** Today in the exam screens (the shared sample date), and the dates every exam line uses */
export const EXAM_TODAY = '2026-12-18';
export const EXAMS_START = EXAM_FACTS.start; // '27 Jan'
export const HALL_TICKETS_OUT = EXAM_FACTS.hallTickets; // '15 Jan'
export const daysUntil = (iso: string, from = EXAM_TODAY) => Math.round((Date.parse(iso) - Date.parse(from)) / 86400000);

export const examPapers: ExamPaper[] = [
  { id: 'ds', iso: '2027-01-27', date: 'Wed 27 Jan', time: '09:30–12:30', title: 'Data Structures', short: 'Data Structures', code: 'CS-601', type: 'End-sem', venue: 'Exam Hall A · CS Block', minutes: 180 },
  { id: 'os', iso: '2027-01-28', date: 'Thu 28 Jan', time: '09:30–12:30', title: 'Operating Systems', short: 'Operating Systems', code: 'CS-602', type: 'End-sem', venue: 'Exam Hall A · CS Block', minutes: 180 },
  { id: 'dbms', iso: '2027-01-29', date: 'Fri 29 Jan', time: '14:00–17:00', title: 'Database Management', short: 'DBMS', code: 'CS-603', type: 'End-sem', venue: 'Exam Hall A · CS Block', minutes: 180 },
  { id: 'cn', iso: '2027-02-01', date: 'Mon 1 Feb', time: '09:30–12:30', title: 'Computer Networks', short: 'Computer Networks', code: 'CS-604', type: 'End-sem', venue: 'Exam Hall A · CS Block', minutes: 180 },
  { id: 'se', iso: '2027-02-02', date: 'Tue 2 Feb', time: '14:00–17:00', title: 'Software Engineering', short: 'Software Engineering', code: 'CS-605', type: 'End-sem', venue: 'Exam Hall A · CS Block', minutes: 180 },
  { id: 'dm', iso: '2027-02-03', date: 'Wed 3 Feb', time: '09:30–12:30', title: 'Discrete Mathematics', short: 'Discrete Mathematics', code: 'MA-601', type: 'End-sem', venue: 'Exam Hall A · CS Block', minutes: 180 },
  { id: 'ds-lab', iso: '2027-02-04', date: 'Thu 4 Feb', time: '14:00–16:00', title: 'Data Structures', short: 'DS lab', code: 'CS-601', type: 'Lab exam', venue: 'Exam Hall A · CS Block', minutes: 120 },
  { id: 'dbms-lab', iso: '2027-02-05', date: 'Fri 5 Feb', time: '14:00–16:00', title: 'Database Management', short: 'DBMS lab', code: 'CS-603', type: 'Lab exam', venue: 'Exam Hall A · CS Block', minutes: 120 },
];
/** The exam window as shown everywhere in the student portal */
export const EXAM_WINDOW = `${examPapers[0].date.replace(/^\w+ /, '')} to ${examPapers[examPapers.length - 1].date.replace(/^\w+ /, '')}`;

export const totalExamMinutes = examPapers.reduce((n, p) => n + p.minutes, 0);

/** What's covered, per paper (published syllabus). Data Structures carries the Figma content. */
export const coverage: Record<string, { units: [string, string]; format: string; allowed: string; weakest?: string }> = {
  ds: { units: ['Units 1 to 4', 'Arrays to balanced trees'], format: '5 short + 3 long answers · 50 marks', allowed: 'Non-programmable calculator', weakest: 'B-trees (Quiz 3: 5/10)' },
  os: { units: ['Units 1 to 4', 'Processes to deadlocks'], format: '5 short + 3 long answers · 50 marks', allowed: 'Nothing extra', weakest: 'deadlocks (Quiz 3: 4/10)' },
  dbms: { units: ['Units 1 to 3', 'ER model to normalisation'], format: '5 short + 3 long answers · 50 marks', allowed: 'Nothing extra' },
  cn: { units: ['Units 1 to 3', 'Physical to network layer'], format: '6 short + 2 long answers · 40 marks', allowed: 'Non-programmable calculator' },
  se: { units: ['Units 1 to 3', 'Process models to testing'], format: '6 short + 2 long answers · 40 marks', allowed: 'Nothing extra' },
  dm: { units: ['Units 1 to 4', 'Logic to graph theory'], format: '5 short + 3 long answers · 50 marks', allowed: 'Non-programmable calculator', weakest: 'graph theory (Quiz 2: 5/10)' },
  'ds-lab': { units: ['Lab 1 to 8', 'Lists, trees and hashing'], format: '1 program + viva · 50 marks', allowed: 'Lab manual' },
  'dbms-lab': { units: ['Lab 1 to 7', 'SQL and PL/SQL'], format: '2 queries + viva · 50 marks', allowed: 'Lab manual' },
};

export type StudyBlock = { time: string; title: string; meta: string; free?: boolean };
export const studyWeek: { day: string; blocks: StudyBlock[] }[] = [
  { day: 'Fri 18 Dec', blocks: [{ time: '16:00–18:00', title: 'Operating Systems · deadlocks and banker’s algorithm', meta: 'Notes Week 6 · 18 flashcards' }] },
  {
    day: 'Sat 19 Dec',
    blocks: [
      { time: '10:00–11:30', title: 'Discrete Mathematics · graph theory basics', meta: 'Lecture 11 slides · practice set' },
      { time: '12:00–13:00', title: 'Computer Networks · unit 3 flashcards', meta: '12 cards' },
    ],
  },
  { day: 'Sun 20 Dec', blocks: [{ time: 'Free day', title: 'Kept free on purpose', meta: '', free: true }] },
  { day: 'Mon 21 Dec', blocks: [{ time: '16:00–18:00', title: 'Data Structures · B-trees', meta: 'Your weakest topic · practice set' }] },
];

/** Readiness = material opened plus quiz scores. A guide for planning, not a prediction. */
export const readiness: { subject: string; value: number }[] = [
  { subject: 'Operating Systems', value: 42 },
  { subject: 'Discrete Mathematics', value: 48 },
  { subject: 'Computer Networks', value: 61 },
  { subject: 'Data Structures', value: 70 },
  { subject: 'Database Management Systems', value: 74 },
  { subject: 'Software Engineering', value: 80 },
];
