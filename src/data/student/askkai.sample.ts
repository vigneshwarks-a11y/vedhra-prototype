/** S22 Ask KAI sample conversations (student). KAI answers only from the student's records and published material. */
import type { IconName } from '@/components/Icon';

export type Answer = {
  kind: 'answer';
  paragraphs: string[];
  sources: string[];
  used: string[];
  actions?: { label: string; to?: string; ai?: boolean }[];
  followUps?: string[];
};
export type CantAnswer = { kind: 'cant'; text: string; options: { title: string; meta: string; icon: IconName; ask?: string; to?: string }[]; sources: string[]; used: string[] };
export type Reply = Answer | CantAnswer;

export const thinkingSteps = ['Reading your records for this question', 'Checking the published policy and course material', 'Working out the answer and its sources'];

const OS: Answer = {
  kind: 'answer',
  paragraphs: [
    'Operating Systems would drop from 71.4% to 69.0% (20 of 29). To get back to 75% you’d then need 7 classes in a row, and only 4 are left before end-sems start on 27 Jan.',
    'If the debate is a university event, duty leave would count Friday as present. You already have a request open for it (SR-3097).',
  ],
  sources: ['Your attendance record', 'Attendance policy 2026 · 3.2'],
  used: ['Attendance record · CS-602', 'Timetable · Semester 6', 'Attendance policy 2026'],
  actions: [{ label: 'Open planner', to: '/student/attendance', ai: true }, { label: 'Check SR-3097', to: '/student/support?tab=open' }],
  followUps: ['What if I also miss Monday?', 'Remind me before each OS class'],
};

export const answers: { match: RegExp; reply: Reply }[] = [
  { match: /miss friday|where does (os|operating)/i, reply: OS },
  {
    match: /question paper|questions are coming|what.*on the (exam|paper)/i,
    reply: {
      kind: 'cant',
      text: 'I can’t see the question paper, and I won’t guess what’s on it. Here’s what I can do instead.',
      options: [
        { title: 'Show what’s covered', meta: 'Units 1 to 4 · from the published syllabus', icon: 'file', ask: 'What units are covered in the Operating Systems end-sem?' },
        { title: 'Make a practice paper', meta: 'From Quizzes 1 to 3 and Week 1 to 7 notes', icon: 'quiz', ask: 'Make a practice paper for Operating Systems' },
        { title: 'Ask Prof. Desai', meta: 'Book office hours on Fri 4 Dec at 12:00', icon: 'message', to: '/student/faculty' },
      ],
      sources: ['Exam schedule', 'Operating Systems syllabus'],
      used: ['Exam schedule · End-sems Dec 2026', 'Operating Systems syllabus'],
    },
  },
  {
    match: /focus on this week/i,
    reply: {
      kind: 'answer',
      paragraphs: ['Three things: submit the Data Structures assignment tonight (closes 23:59), attend every Operating Systems class (you’re at 71.4%), and start Computer Networks unit 3, which has the most unread material before end-sems.'],
      sources: ['Your timetable', 'Course deadlines', 'Attendance record'],
      used: ['Timetable · Semester 6', 'Deadlines across 6 courses', 'Attendance record'],
      actions: [{ label: 'Open timetable', to: '/student/timetable' }],
      followUps: ['Make a 12-day end-sem plan', 'What’s due next week?'],
    },
  },
  {
    match: /units are covered/i,
    reply: { kind: 'answer', paragraphs: ['The Operating Systems mid-sem covers Units 1 to 4: processes, scheduling, synchronisation and deadlocks. Unit 5 (memory) is only in the end-sem.'], sources: ['Operating Systems syllabus · p.2'], used: ['Operating Systems syllabus'] },
  },
  {
    match: /practice paper/i,
    reply: { kind: 'answer', paragraphs: ['I made a 10-question practice paper from Quizzes 1 to 3 and the Week 1 to 7 notes. Each question links to the page it came from. It’s in your Operating Systems study kit.'], sources: ['Quizzes 1–3', 'Week 1–7 notes'], used: ['Operating Systems course material'], actions: [{ label: 'Open study kit', to: '/student/courses/cs-602' }] },
  },
];

export const fallback = (q: string): Reply => ({
  kind: 'cant',
  text: `I couldn’t find anything in your records or published material that answers “${q}”. Here’s what I can do instead.`,
  options: [
    { title: 'Search your course material', meta: 'Notes, slides and announcements from your lecturers', icon: 'search', ask: 'What’s new across my courses?' },
    { title: 'Raise a request', meta: 'Support sends it to the right team', icon: 'support', to: '/student/support' },
  ],
  sources: [],
  used: ['Your courses', 'University policies'],
});

export type Conversation = { id: string; title: string; group: 'Today' | 'This week'; q: string };
export const history: Conversation[] = [
  { id: 'c1', title: 'If I miss Friday, where does OS land?', group: 'Today', q: 'If I miss Friday, where does Operating Systems land?' },
  { id: 'c2', title: 'AVL rotations from the notes', group: 'Today', q: 'Explain AVL rotations from the notes' },
  { id: 'c3', title: 'Normalisation example from DBMS', group: 'This week', q: 'Show a normalisation example from DBMS' },
  { id: 'c4', title: 'Flashcards for CN unit 3', group: 'This week', q: 'Make flashcards for Computer Networks unit 3' },
  { id: 'c5', title: 'Duty leave for the debate', group: 'This week', q: 'How do I get duty leave for the debate?' },
];

export const genericAnswer = (q: string): Answer => ({
  kind: 'answer',
  paragraphs: [`Here’s what I found for “${q}” in your lecturers’ published material and your records. Every point links back to where it came from.`],
  sources: ['Course material'],
  used: ['Your courses · Semester 6'],
});
export const knownGeneric = /avl|normalisation|flashcards|duty leave|due next week|end-sem plan|also miss monday|remind me/i;
