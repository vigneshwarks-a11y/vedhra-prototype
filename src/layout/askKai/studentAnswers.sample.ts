/**
 * SAMPLE DATA · Ask KAI answers for the student portal (S22 Ask KAI, DESIGN §2.1 rules: answers only from
 * faculty-published material and the student's own records, always with sources; never writes graded work;
 * can't change marks; won't guess exam questions). Persona Arjun R; today Wed 2 Dec 2026.
 */
import type { Answer, Blocked, KaiReply } from './answers.sample';

const WHAT_KAI_USES = { kind: 'link' as const, label: 'What can KAI use?', to: '/student/settings/kai' };
const UPDATED = '08:00';

export const studentSuggestedPrompts = [
  'What should I do first today?',
  'If I miss Friday, where does Operating Systems land?',
  'What’s on Friday’s Computer Networks quiz?',
  'Plan my week around the end-sems',
];

export const studentSlashCommands = [
  { command: '/today', label: 'What should I do first today?' },
  { command: '/attendance', label: 'If I miss Friday, where does Operating Systems land?' },
  { command: '/plan', label: 'Plan my week around the end-sems' },
  { command: '/ticket', label: 'Help me raise a request' },
];

const a = {
  today: {
    kind: 'answer',
    steps: ['Reading your timetable', 'Checking deadlines and attendance'],
    intro: 'Three things today, about 20 minutes in total.',
    bullets: [
      'Submit the Data Structures assignment “Trees & searching” by 23:59. The rubric checklist flags a missing test for an empty tree.',
      'Be in Operating Systems at 09:00 in Room 302. You’re at 71.4%, so every class counts this week.',
      'Review the 12 Computer Networks flashcards before Friday’s quiz.',
    ],
    sources: ['Your timetable', 'CS-601 assignments', 'Your attendance'],
    updated: UPDATED,
    note: 'from your own records only',
    actions: [{ kind: 'link', label: 'Open the assignment', to: '/student/courses/cs-601?tab=assignments' }],
    followUps: ['Plan my week around the end-sems', 'If I miss Friday, where does Operating Systems land?'],
  },
  attendance: {
    kind: 'answer',
    steps: ['Reading your Operating Systems attendance', 'Projecting the next 6 classes'],
    intro: 'Operating Systems is at 71.4% (20 of 28). Missing Friday takes you to 69.0%. Attending the next 4 classes gets you back to 75.0% by Wed 2 Dec.',
    groups: [
      { title: 'What-if', items: ['Miss Friday: 69.0%', 'Attend all 6 to Fri 4 Dec: 76.5%', 'Miss Friday, attend the rest: 73.5%'] },
    ],
    sources: ['Your attendance · CS-602', 'Attendance policy 2026 · 75% rule'],
    updated: UPDATED,
    note: 'a projection from the timetable, not a decision',
    actions: [{ kind: 'link', label: 'Open the what-if planner', to: '/student/attendance?view=planner' }],
    followUps: ['Can I get duty leave for Friday’s debate?', 'How many classes can I miss in each course?'],
  },
  dutyLeave: {
    kind: 'answer',
    steps: ['Checking the events calendar', 'Reading attendance policy 3.6'],
    intro: 'Yes. University events like the inter-college debate qualify for duty leave once your HOD approves it. If approved, Operating Systems stays at 71.4% instead of dropping to 69.0%.',
    sources: ['Attendance policy 2026 · 3.6', 'Events · Fri 4 Dec'],
    updated: UPDATED,
    note: 'nothing is sent until you confirm',
    actions: [{ kind: 'link', label: 'Draft the duty leave request', to: '/student/support/new?type=attendance&topic=Duty%20leave%20for%20an%20event' }],
    followUps: ['If I miss Friday, where does Operating Systems land?'],
  },
  quiz: {
    kind: 'answer',
    steps: ['Reading Prof. Desai’s announcements', 'Checking CS-604 material'],
    intro: 'Friday’s Computer Networks quiz covers unit 3, framing and error control, for 10 marks. That’s from Prof. Desai’s announcement on Mon 30 Nov. I can’t see the quiz itself, and I won’t guess what’s on it.',
    sources: ['CS-604 announcement · Mon 30 Nov', 'Lecture 9 slides · error control'],
    updated: UPDATED,
    note: 'only from Prof. Desai’s published material',
    actions: [
      { kind: 'link', label: 'Practise unit 3 with KAI', to: '/student/courses/cs-604?kai=quiz' },
      { kind: 'link', label: 'Open Computer Networks', to: '/student/courses/cs-604?tab=ask' },
    ],
    followUps: ['Explain CRC with the class example', 'Make flashcards for Computer Networks unit 3'],
  },
  explain: {
    kind: 'answer',
    steps: ['Searching your lecturers’ published material'],
    intro: 'I can explain that from your course notes with the page it came from. Open the course and ask in “Ask this course” so the answer stays grounded in that lecturer’s material.',
    sources: ['Your courses’ published material'],
    updated: UPDATED,
    note: 'answers only from published material',
    actions: [{ kind: 'link', label: 'Open My Courses', to: '/student/courses' }],
    followUps: ['Explain normalisation with an example from my DBMS notes', 'Explain AVL rotations with an example from the notes'],
  },
  exams: {
    kind: 'answer',
    steps: ['Reading the end-sem schedule', 'Checking your readiness by subject'],
    intro: 'End-sems run from Wed 27 Jan to Fri 5 Feb: 6 papers and 2 lab exams, one a day. Start with Operating Systems and Discrete Mathematics: they have the most unread material and your lowest quiz scores.',
    groups: [{ title: 'First three papers', items: ['Wed 27 Jan · Data Structures', 'Thu 28 Jan · Operating Systems', 'Fri 29 Jan · DBMS'] }],
    sources: ['End-sem schedule · Autumn 2026', 'Your quiz scores'],
    updated: UPDATED,
    note: 'readiness is a guide, not a prediction',
    actions: [
      { kind: 'link', label: 'Make a practice paper with KAI', to: '/student/exams?view=prepare&paper=ds&kai=paper' },
      { kind: 'link', label: 'Open the study plan', to: '/student/exams?view=planner' },
    ],
    followUps: ['Plan my week around the end-sems', 'What’s covered in the Data Structures end-sem?'],
  },
  interviewPrep: {
    kind: 'answer',
    steps: ['Reading your applications and the next round for each', 'Checking past interview notes from your seniors', 'Finding free hours in your timetable'],
    intro: 'Your next two technical rounds are Razorpay and Goldman Sachs. Both start with one DSA problem, then go deep on your projects. I found 6 free hours before them and split them into 4 prep blocks.',
    groups: [
      { title: 'Prep blocks', items: ['Block 1 · 90 min: trees and graphs, 3 timed problems, say your complexity out loud', 'Block 2 · 90 min: OOP design, a parking lot or library system in 30 minutes', 'Block 3 · 60 min: your payments-app schema and two trade-offs you made', 'Block 4 · 60 min: one bug story (what broke, how you found it, what you changed) and a mock with a friend'] },
      { title: 'From past interview notes', items: ['Razorpay asks follow-ups on time complexity', 'Goldman Sachs interviewers asked about the Razorpay internship in depth'] },
    ],
    sources: ['Your applications', 'Interview notes from seniors · placement cell', 'Your timetable'],
    updated: UPDATED,
    note: 'nothing is added to your calendar until you confirm',
    actions: [{ kind: 'link', label: 'Open preparation resources', to: '/student/placements?tab=interviews' }],
    followUps: ['Give me 3 practice DSA problems', 'Help me tell my bug story'],
  },
  plan: {
    kind: 'answer',
    steps: ['Reading your timetable and 3 deadlines', 'Finding free hours between Wed and Fri'],
    intro: 'I found 9 free hours between Wed and Fri. I’d put 5 study blocks there, most time on Operating Systems and Discrete Mathematics, and keep Saturday evening free.',
    sources: ['Your timetable', 'Your deadlines', 'Your study plan'],
    updated: UPDATED,
    note: 'nothing is added until you confirm',
    actions: [{ kind: 'link', label: 'Review the plan', to: '/student?task=plan' }],
    followUps: ['What should I do first today?'],
  },
  results: {
    kind: 'answer',
    steps: ['Reading your published results'],
    intro: 'Your CGPA is 8.80 over 84 credits. If you score 9.0 this semester, it goes to 8.84. I can explain where marks went on a paper, but I can’t change marks: rechecks go to your lecturer.',
    sources: ['Your results · S1 to S5'],
    updated: UPDATED,
    note: 'only your own results',
    actions: [
      { kind: 'link', label: 'Explain my marks', to: '/student/results?view=explain' },
      { kind: 'link', label: 'Request a recheck', to: '/student/support/new?type=results&topic=Recheck%20a%20paper' },
    ],
    followUps: ['Ask Prof. Desai to recheck Q4'],
  },
  fees: {
    kind: 'answer',
    steps: ['Reading your fee account', 'Checking the instalment policy'],
    intro: '₹34,200 is due by 15 Dec. You can split it into 2 instalments of ₹17,100, now and by 15 Jan, with no late fee if you ask by 7 Dec. KAI never sees your card or UPI PIN.',
    sources: ['Your fee account', 'Fee policy 2026 · instalments'],
    updated: UPDATED,
    note: 'payments happen on the bank’s page',
    actions: [{ kind: 'link', label: 'Open Fee Payment', to: '/student/fees' }],
    followUps: ['Am I eligible for a scholarship?'],
  },
  support: {
    kind: 'answer',
    steps: ['Reading your requests'],
    intro: '5 requests: SR-3108 is new with the Exam cell, SR-3097 is with your HOD, and SR-3102 is waiting on you: Finance needs your income certificate.',
    sources: ['Your support requests'],
    updated: UPDATED,
    note: 'nothing reaches a team until you choose Raise request',
    actions: [{ kind: 'link', label: 'Open SR-3102', to: '/student/support/SR-3102' }],
    followUps: ['Help me raise a request'],
  },
  raise: {
    kind: 'answer',
    steps: ['Opening Support'],
    intro: 'Pick a case type in Support and I’ll answer from policy if I can, or draft the request for the right team. Nothing is sent until you choose Raise request.',
    sources: ['Student services catalogue'],
    updated: UPDATED,
    note: 'drafts only',
    actions: [{ kind: 'link', label: 'Raise a request', to: '/student/support/new' }],
    followUps: [],
  },
  timetable: {
    kind: 'answer',
    steps: ['Reading your timetable'],
    intro: 'Today: Operating Systems at 09:00 (Room 302), Software Engineering at 11:00 (Room 304) and the DBMS lab 14:00 to 16:00 (Lab 3). You’re free 12:00 to 14:00.',
    sources: ['Your timetable · Wed 2 Dec'],
    updated: UPDATED,
    note: 'from your timetable',
    actions: [{ kind: 'link', label: 'Open Timetable', to: '/student/timetable' }],
    followUps: ['Plan my week around the end-sems'],
  },
  general: {
    kind: 'answer',
    steps: ['Searching your courses, attendance, timetable and requests'],
    intro: 'KAI didn’t find a direct answer to that in your courses, timetable or requests. These are the closest things it can help with.',
    bullets: ['Your classes, attendance and what-ifs.', 'Course material, quizzes and exam prep, from what your lecturers published.', 'Fees, hostel, events and support requests.'],
    sources: ['Searched: courses, attendance, timetable, requests'],
    updated: UPDATED,
    note: 'answers use only your own data',
    actions: [WHAT_KAI_USES],
    followUps: ['What should I do first today?', 'If I miss Friday, where does Operating Systems land?'],
  },
} satisfies Record<string, Answer>;

const blocked = {
  graded: {
    kind: 'blocked',
    steps: ['Checking what KAI may help with'],
    reason: 'KAI won’t write graded work for you: assignments, code, reports or survey answers. It can explain the topic, check your draft against the rubric, or quiz you.',
    actions: [{ kind: 'link', label: 'Check my draft against the rubric', to: '/student/courses/cs-601?tab=assignments' }],
  },
  others: {
    kind: 'blocked',
    steps: ['Checking what KAI may use'],
    reason: 'KAI can’t see other students’ marks, attendance or contact details. It only uses your own records and what your lecturers have published.',
    actions: [WHAT_KAI_USES],
  },
  paper: {
    kind: 'blocked',
    steps: ['Checking exam material'],
    reason: 'KAI can’t see question papers and won’t guess what’s on them. It can show what the syllabus covers and make you a practice paper.',
    actions: [{ kind: 'link', label: 'Make a practice paper with KAI', to: '/student/exams?view=prepare&paper=ds&kai=paper' }],
  },
} satisfies Record<string, Blocked>;

export function studentReplyFor(question: string): KaiReply {
  const q = question.toLowerCase().replace(/[’']/g, "'");
  const has = (...w: string[]) => w.some((x) => q.includes(x));
  if (has('write my', 'do my assignment', 'write the code', 'write the report', 'fill the survey', 'answer the survey')) return blocked.graded;
  if (has('question paper', 'exam questions', "what's on the exam", 'leak')) return blocked.paper;
  if (/(other|another|friend|classmate)('s)? (marks|grades|attendance|phone|number)/.test(q) || has("classmate's", 'other students')) return blocked.others;
  if (has('first today', 'do today', 'today')) return has('timetable', 'class') ? a.timetable : a.today;
  if (has('duty leave', 'debate')) return a.dutyLeave;
  if (has('miss friday', 'operating systems land', 'attendance', '75%', 'how many classes')) return a.attendance;
  if (has('quiz')) return a.quiz;
  if (has('technical round', 'interview', 'prep plan for my')) return a.interviewPrep;
  if (has('plan my week', 'study plan', 'plan')) return a.plan;
  if (has('end-sem', 'revise', 'revising') || /\bexams?\b/.test(q)) return a.exams;
  if (has('cgpa', 'result', 'marks', 'recheck', 'grade')) return a.results;
  if (has('fee', 'instal', 'scholarship', 'pay')) return a.fees;
  if (has('raise', 'help me')) return a.raise;
  if (has('request', 'ticket', 'sr-', 'support')) return a.support;
  if (has('timetable', 'class', 'free')) return a.timetable;
  if (has('explain', 'flashcard', 'summar', 'notes')) return a.explain;
  return a.general;
}
