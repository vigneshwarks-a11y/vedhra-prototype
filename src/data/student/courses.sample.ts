/**
 * SAMPLE DATA · Student My Courses (S02 173:2031) and the course hub
 * (S02.1a Overview 195:14440 · S02.1b Materials 195:14746 · S02.1c Assignments 195:15132 · S02.1 Ask KAI 173:2397).
 * Data Structures carries the full Figma content; the other five courses use the same shape with shorter sample content.
 */
export type UnitStatus = 'done' | 'progress' | 'todo';
export type Material = { title: string; kind: string; meta: string; added: string; isNew?: boolean };
export type Assignment = {
  id: string;
  title: string;
  meta: string;
  state: 'open' | 'graded';
  due?: string;
  feedback?: string;
  checklist?: { text: string; ok: boolean }[];
};
export type StudentCourse = {
  id: string;
  code: string;
  credits: number;
  title: string;
  faculty: string;
  facultyShort: string;
  schedule: string;
  syllabus: number;
  attended: number;
  held: number;
  hint?: string;
  behind?: string;
  units: { title: string; status: UnitStatus }[];
  announcements: { text: string; when: string }[];
  materials: Material[];
  assignments: Assignment[];
  comingUp: { icon: 'task' | 'quiz'; title: string; meta: string; badge?: string }[];
  studyKit: { icon: 'layers' | 'quiz' | 'file'; title: string; meta: string }[];
  prompts: [string, string, string];
};

const units = (names: string[], done: number): StudentCourse['units'] =>
  names.map((title, i) => ({ title, status: i < done ? 'done' : i === done ? 'progress' : 'todo' }));

export const studentCourses: StudentCourse[] = [
  {
    id: 'cs-601',
    code: 'CS-601',
    credits: 4,
    title: 'Data Structures',
    faculty: 'Dr. Meera Iyer',
    facultyShort: 'Dr. Iyer',
    schedule: 'Mon, Thu 09:00 and Mon lab',
    syllabus: 64,
    attended: 25,
    held: 30,
    hint: 'Assignment due 6 Dec · checklist ready',
    behind: 'You’re behind on unit 4: 2 lectures and 1 note set unread. About 40 minutes to catch up before Quiz 4.',
    units: units(['Arrays and linked lists', 'Stacks and queues', 'Binary search trees', 'Balanced trees: AVL and B-trees', 'Graphs', 'Hashing'], 3),
    announcements: [
      { text: 'Quiz 4 on Thu 3 Dec covers AVL and B-trees only.', when: 'Mon 30 Nov' },
      { text: 'Extra lab hour this Friday at 16:00 in Lab 1 for anyone stuck on the assignment.', when: 'Fri 27 Nov' },
    ],
    materials: [
      { title: 'Lecture 14 slides · AVL trees', kind: 'Slides', meta: '32 pages', added: 'Mon 30 Nov', isNew: true },
      { title: 'Week 7 notes · balanced trees', kind: 'Notes', meta: '6 pages', added: 'Mon 30 Nov', isNew: true },
      { title: 'Lab 5 sheet · tree traversals', kind: 'Lab sheet', meta: '', added: 'Wed 25 Nov' },
      { title: 'Lecture 13 slides · binary search trees', kind: 'Slides', meta: '28 pages', added: 'Thu 26 Nov' },
      { title: 'Week 6 notes · BST deletion', kind: 'Notes', meta: '5 pages', added: 'Mon 23 Nov' },
      { title: 'Reading · CLRS chapter 12', kind: 'Reading', meta: '', added: 'Mon 23 Nov' },
      { title: 'Lecture 12 slides · tree basics', kind: 'Slides', meta: '24 pages', added: 'Thu 12 Nov' },
      { title: 'Week 5 notes · heaps', kind: 'Notes', meta: '4 pages', added: 'Mon 9 Nov' },
      { title: 'Lab 4 sheet · stacks with arrays', kind: 'Lab sheet', meta: '', added: 'Wed 4 Nov' },
      { title: 'Lecture 11 slides · queues', kind: 'Slides', meta: '20 pages', added: 'Thu 5 Nov' },
      { title: 'Week 4 notes · stacks', kind: 'Notes', meta: '4 pages', added: 'Mon 2 Nov' },
      { title: 'Lecture 10 slides · linked lists', kind: 'Slides', meta: '26 pages', added: 'Thu 29 Oct' },
      { title: 'Week 3 notes · arrays', kind: 'Notes', meta: '3 pages', added: 'Mon 26 Oct' },
      { title: 'Course outline', kind: 'Reading', meta: '2 pages', added: 'Mon 3 Aug' },
    ],
    assignments: [
      {
        id: 'trees',
        title: 'Trees & searching',
        meta: 'Due Sun 6 Dec, 23:59 · 40 marks · not submitted yet',
        state: 'open',
        due: '4 days',
        checklist: [
          { text: 'Insert, delete and search all implemented', ok: true },
          { text: 'Time complexity explained for each operation', ok: true },
          { text: 'Test cases for an empty tree', ok: false },
          { text: 'Report under 4 pages', ok: true },
        ],
      },
      {
        id: 'll',
        title: 'Linked list implementation',
        meta: 'Submitted 2 Nov · graded 18 of 20 · feedback from Dr. Iyer',
        state: 'graded',
        feedback: 'Clean code and good tests. You lost 2 marks for not handling deletion at the tail when the list has one node. Worth checking that case in the trees assignment too.',
      },
    ],
    comingUp: [
      { icon: 'task', title: 'Assignment · Trees & searching', meta: 'Due Sun 6 Dec, 23:59 · 40 marks', badge: '4 days' },
      { icon: 'quiz', title: 'Quiz 4 · Balanced trees', meta: 'Thu 3 Dec in class · 10 marks' },
    ],
    studyKit: [
      { icon: 'layers', title: 'Flashcards · Balanced trees', meta: '18 cards' },
      { icon: 'quiz', title: 'Practice set · AVL and B-trees', meta: '8 questions · answers explained' },
      { icon: 'file', title: 'One-page summary · Week 7', meta: '2 min read' },
    ],
    prompts: ['Explain B-trees with an example from the notes', 'What’s on Quiz 4?', 'Make a one-page summary of Week 7'],
  },
  {
    id: 'cs-602',
    code: 'CS-602',
    credits: 4,
    title: 'Operating Systems',
    faculty: 'Prof. Rahul Desai',
    facultyShort: 'Prof. Desai',
    schedule: 'Mon, Wed, Fri 09:00',
    syllabus: 56,
    attended: 20,
    held: 28,
    hint: 'Attend the next 4 classes to reach 75%',
    behind: 'You’re at 71.4% attendance. Attending the next 4 classes brings you to 75.0% by Wed 2 Dec.',
    units: units(['Processes and threads', 'CPU scheduling', 'Synchronisation', 'Deadlocks', 'Memory management', 'File systems'], 3),
    announcements: [{ text: 'Mid-sem covers units 1 to 4. Deadlocks will carry the most marks.', when: 'Tue 1 Dec' }],
    materials: [
      { title: 'Lecture 15 slides · deadlock avoidance', kind: 'Slides', meta: '22 pages', added: 'Mon 30 Nov', isNew: true },
      { title: 'Banker’s algorithm worked example', kind: 'Notes', meta: '3 pages', added: 'Fri 27 Nov' },
      { title: 'Lecture 14 slides · deadlock detection', kind: 'Slides', meta: '18 pages', added: 'Wed 25 Nov' },
    ],
    assignments: [{ id: 'sched', title: 'Scheduler simulation', meta: 'Due Fri 4 Dec, 23:59 · 30 marks · not submitted yet', state: 'open', due: '9 days', checklist: [{ text: 'FCFS, SJF and Round Robin implemented', ok: true }, { text: 'Gantt chart for each test case', ok: false }] }],
    comingUp: [{ icon: 'task', title: 'Assignment · Scheduler simulation', meta: 'Due Fri 4 Dec, 23:59 · 30 marks', badge: '9 days' }],
    studyKit: [{ icon: 'quiz', title: 'Practice set · Deadlocks', meta: '10 questions · answers explained' }],
    prompts: ['Explain the Banker’s algorithm with the class example', 'What’s on the mid-sem?', 'Make flashcards for deadlocks'],
  },
  {
    id: 'cs-603',
    code: 'CS-603',
    credits: 4,
    title: 'Database Management Systems',
    faculty: 'Dr. Kavita Menon',
    facultyShort: 'Dr. Menon',
    schedule: 'Tue, Thu 11:00 and Wed lab',
    syllabus: 68,
    attended: 27,
    held: 32,
    hint: 'Lab exam 18 Dec · practice set ready',
    units: units(['ER modelling', 'Relational algebra', 'SQL', 'Normalisation', 'Transactions', 'Indexing'], 4),
    announcements: [{ text: 'Lab exam on Fri 18 Dec. You may bring one handwritten A4 sheet.', when: 'Mon 30 Nov' }],
    materials: [{ title: 'Normalisation notes with examples', kind: 'Notes', meta: '7 pages', added: 'Thu 26 Nov', isNew: true }],
    assignments: [],
    comingUp: [{ icon: 'quiz', title: 'Lab exam · SQL and normalisation', meta: 'Fri 18 Dec in Lab 3 · 25 marks' }],
    studyKit: [{ icon: 'quiz', title: 'Practice set · SQL joins', meta: '12 questions · answers explained' }],
    prompts: ['Explain normalisation with an example from my DBMS notes', 'What’s on the lab exam?', 'Make a one-page summary of transactions'],
  },
  {
    id: 'cs-604',
    code: 'CS-604',
    credits: 3,
    title: 'Computer Networks',
    faculty: 'Prof. Rahul Desai',
    facultyShort: 'Prof. Desai',
    schedule: 'Tue, Fri 11:00',
    syllabus: 60,
    attended: 22,
    held: 26,
    hint: 'Quiz on Friday · 12 flashcards ready',
    behind: 'Unit 3 has 2 unread lectures. The quiz on Friday covers it.',
    units: units(['Network models', 'Physical layer', 'Data link layer', 'Network layer', 'Transport layer'], 2),
    announcements: [{ text: 'Quiz on Friday covers unit 3: framing and error control.', when: 'Mon 30 Nov' }],
    materials: [{ title: 'Lecture 9 slides · error control', kind: 'Slides', meta: '20 pages', added: 'Fri 27 Nov', isNew: true }],
    assignments: [],
    comingUp: [{ icon: 'quiz', title: 'Quiz · Unit 3', meta: 'Fri 4 Dec in class · 10 marks', badge: '2 days' }],
    studyKit: [{ icon: 'layers', title: 'Flashcards · Unit 3', meta: '12 cards' }],
    prompts: ['Explain CRC with the class example', 'What’s on Friday’s quiz?', 'Make flashcards for Computer Networks unit 3'],
  },
  {
    id: 'cs-605',
    code: 'CS-605',
    credits: 3,
    title: 'Software Engineering',
    faculty: 'Prof. Anil Shah',
    facultyShort: 'Prof. Shah',
    schedule: 'Mon, Wed 11:00',
    syllabus: 72,
    attended: 23,
    held: 27,
    hint: 'Project milestone 2 due 4 Dec · checklist ready',
    units: units(['Process models', 'Requirements', 'Design', 'Testing', 'Maintenance'], 3),
    announcements: [{ text: 'Milestone 2 needs a test plan and a demo video under 3 minutes.', when: 'Wed 25 Nov' }],
    materials: [{ title: 'Testing strategies slides', kind: 'Slides', meta: '26 pages', added: 'Wed 25 Nov' }],
    assignments: [{ id: 'm2', title: 'Project milestone 2', meta: 'Due Fri 4 Dec, 23:59 · team of 4 · not submitted yet', state: 'open', due: '9 days', checklist: [{ text: 'Test plan', ok: false }, { text: 'Demo video under 3 minutes', ok: false }] }],
    comingUp: [{ icon: 'task', title: 'Project milestone 2', meta: 'Due Fri 4 Dec, 23:59', badge: '9 days' }],
    studyKit: [{ icon: 'file', title: 'One-page summary · Testing', meta: '2 min read' }],
    prompts: ['What makes a good test plan, from the slides?', 'What does milestone 2 need?', 'Make a checklist for milestone 2'],
  },
  {
    id: 'ma-601',
    code: 'MA-601',
    credits: 3,
    title: 'Discrete Mathematics',
    faculty: 'Dr. Nandini Rao',
    facultyShort: 'Dr. Rao',
    schedule: 'Tue, Thu 14:00',
    syllabus: 58,
    attended: 22,
    held: 27,
    hint: '3 lectures to catch up before mid-sems',
    behind: '3 lectures on graph theory are unread. About 1 hour to catch up before mid-sems.',
    units: units(['Logic', 'Sets and relations', 'Combinatorics', 'Graph theory', 'Algebraic structures'], 3),
    announcements: [{ text: 'Tutorial sheet 6 solutions are up.', when: 'Fri 27 Nov' }],
    materials: [{ title: 'Graph theory lecture notes', kind: 'Notes', meta: '9 pages', added: 'Thu 26 Nov', isNew: true }],
    assignments: [],
    comingUp: [{ icon: 'quiz', title: 'Mid-sem · Discrete Mathematics', meta: 'Mon 14 Dec · 50 marks' }],
    studyKit: [{ icon: 'quiz', title: 'Practice set · Graph theory', meta: '8 questions · answers explained' }],
    prompts: ['Explain Euler paths with the lecture example', 'What’s on the mid-sem?', 'Make flashcards for graph theory'],
  },
];

export const findStudentCourse = (id?: string) => studentCourses.find((c) => c.id === id);
export const pct = (a: number, b: number) => `${((a / b) * 100).toFixed(1)}%`;

/** Sample answers for "Ask this course" (S02.1). Anything else gets a grounded, honest fallback. */
export const courseAnswers: Record<string, { answer: string; quote?: { from: string; text: string }; sources: string[] }> = {
  'Explain AVL rotations with an example from the notes': {
    answer: 'An AVL tree rebalances when one side gets 2 levels taller. There are four cases. In Dr. Iyer’s example, inserting 10, 20, 30 makes the root lean right, so a single left rotation at 10 makes 20 the new root.',
    quote: { from: 'From Lecture 14, slide 6', text: 'Insert 10 → 20 → 30. Balance factor at 10 becomes −2 (right-right case). Rotate left at 10: 20 becomes the root with 10 on the left and 30 on the right.' },
    sources: ['Lecture 14 slides · p.6', 'Week 7 notes · p.3'],
  },
  'Explain B-trees with an example from the notes': {
    answer: 'A B-tree keeps many keys in each node so the tree stays shallow, which is why databases use it. Dr. Iyer’s order-3 example splits a full node by pushing the middle key up to the parent.',
    quote: { from: 'From Week 7 notes, page 4', text: 'Insert 8 into the full node [5, 10]: split into [5] and [10], push 8 up to the parent.' },
    sources: ['Week 7 notes · p.4'],
  },
  'What’s on Quiz 4?': {
    answer: 'Quiz 4 on Thu 3 Dec covers AVL trees and B-trees only, for 10 marks. That’s from Dr. Iyer’s announcement on Mon 30 Nov. I can’t see the question paper, and I won’t guess what’s on it.',
    sources: ['Announcement · Mon 30 Nov'],
  },
};
