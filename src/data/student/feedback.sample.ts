/** S20 Feedback & Surveys sample data. Anonymous; results shown only for 10+ responses. */
export type Question = { text: string; kind: 'choice'; options: string[] } | { text: string; kind: 'text'; placeholder: string };
export type Survey = { id: string; title: string; meta: string; closes: string; minutes: number; questions: Question[]; answers: Record<number, string> };

export const openSurveys: Survey[] = [
  {
    id: 'midsem-os',
    title: 'Mid-semester course feedback',
    meta: 'Operating Systems · Prof. Rahul Desai · 4 questions · about 2 minutes',
    closes: 'Closes Mon 7 Dec',
    minutes: 2,
    questions: [
      { text: 'The pace of lectures is right for me', kind: 'choice', options: ['Too slow', 'About right', 'Too fast'] },
      { text: 'Lecture slides help me revise', kind: 'choice', options: ['Not really', 'Somewhat', 'A lot'] },
      { text: 'What one change would help you most?', kind: 'text', placeholder: 'One or two sentences' },
    ],
    answers: { 0: 'About right', 1: 'A lot', 2: 'More worked examples on deadlocks before the quiz' },
  },
  {
    id: 'hostel',
    title: 'Hostel and mess survey',
    meta: 'Student Affairs · 3 questions · about 3 minutes',
    closes: 'Closes Sun 6 Dec',
    minutes: 3,
    questions: [
      { text: 'How is the food in the mess this term?', kind: 'choice', options: ['Poor', 'Okay', 'Good'] },
      { text: 'Is your room cleaned often enough?', kind: 'choice', options: ['No', 'Sometimes', 'Yes'] },
      { text: 'Anything the hostel office should fix first?', kind: 'text', placeholder: 'One or two sentences' },
    ],
    answers: {},
  },
];

export const completedSurveys = [
  { title: 'End-semester course feedback · Semester 5', meta: 'Submitted 2 Dec 2025 · 6 courses', responses: 412 },
  { title: 'Hostel and mess survey · Spring 2026', meta: 'Submitted 20 Apr 2026', responses: 268 },
  { title: 'Library services survey', meta: 'Submitted 14 Mar 2026', responses: 131 },
  { title: 'Career Studio workshop feedback', meta: 'Submitted 9 Feb 2026', responses: 8 },
  { title: 'Orientation buddy programme', meta: 'Submitted 28 Aug 2025', responses: 57 },
];
