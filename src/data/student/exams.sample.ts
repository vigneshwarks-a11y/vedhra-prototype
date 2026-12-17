/**
 * SAMPLE DATA · Student Exams (S06 177:3172 · S06.1 Study planner 177:3566 · S06.2 Practice paper 190:12085 · S06.3 Calendar 196:20112).
 * Mid-sems 9–18 Dec 2026; today is Wed 2 Dec 2026 (DESIGN §13).
 */
export type ExamPaper = {
  id: string;
  day: number; // December 2026
  date: string;
  time: string;
  title: string;
  short: string;
  code: string;
  type: 'Mid-sem' | 'Lab exam';
  venue: string;
  minutes: number;
};

export const examPapers: ExamPaper[] = [
  { id: 'ds', day: 9, date: 'Wed 9 Dec', time: '10:00–11:30', title: 'Data Structures', short: 'Data Structures', code: 'CS-601', type: 'Mid-sem', venue: 'Exam Hall A · CS Block', minutes: 90 },
  { id: 'os', day: 10, date: 'Thu 10 Dec', time: '10:00–11:30', title: 'Operating Systems', short: 'Operating Systems', code: 'CS-602', type: 'Mid-sem', venue: 'Exam Hall A · CS Block', minutes: 90 },
  { id: 'dbms', day: 11, date: 'Fri 11 Dec', time: '14:00–15:30', title: 'Database Management', short: 'DBMS', code: 'CS-603', type: 'Mid-sem', venue: 'Exam Hall A · CS Block', minutes: 90 },
  { id: 'cn', day: 12, date: 'Sat 12 Dec', time: '10:00–11:15', title: 'Computer Networks', short: 'Computer Networks', code: 'CS-604', type: 'Mid-sem', venue: 'Exam Hall A · CS Block', minutes: 75 },
  { id: 'se', day: 14, date: 'Mon 14 Dec', time: '14:00–15:15', title: 'Software Engineering', short: 'Software Engineering', code: 'CS-605', type: 'Mid-sem', venue: 'Exam Hall A · CS Block', minutes: 75 },
  { id: 'dm', day: 15, date: 'Tue 15 Dec', time: '10:00–11:30', title: 'Discrete Mathematics', short: 'Discrete Mathematics', code: 'MA-601', type: 'Mid-sem', venue: 'Exam Hall A · CS Block', minutes: 90 },
  { id: 'ds-lab', day: 17, date: 'Thu 17 Dec', time: '14:00–16:00', title: 'Data Structures', short: 'DS lab', code: 'CS-601', type: 'Lab exam', venue: 'Exam Hall A · CS Block', minutes: 120 },
  { id: 'dbms-lab', day: 18, date: 'Fri 18 Dec', time: '14:00–16:00', title: 'Database Management', short: 'DBMS lab', code: 'CS-603', type: 'Lab exam', venue: 'Exam Hall A · CS Block', minutes: 120 },
];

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
  { day: 'Wed 2 Dec', blocks: [{ time: '12:00–14:00', title: 'Operating Systems · deadlocks and banker’s algorithm', meta: 'Notes Week 6 · 18 flashcards' }] },
  {
    day: 'Thu 3 Dec',
    blocks: [
      { time: '11:00–12:30', title: 'Discrete Mathematics · graph theory basics', meta: 'Lecture 11 slides · practice set' },
      { time: '12:30–13:30', title: 'Computer Networks · unit 3 flashcards', meta: '12 cards · quiz on Friday' },
    ],
  },
  { day: 'Fri 4 Dec', blocks: [{ time: '11:00–13:00', title: 'Data Structures · B-trees', meta: 'Your weakest topic · practice set' }] },
  { day: 'Sat 5 Dec', blocks: [{ time: 'Free evening', title: 'Kept free on purpose', meta: '', free: true }] },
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
