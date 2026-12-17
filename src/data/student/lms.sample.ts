/**
 * SAMPLE DATA · Student course workspace in the KAI LMS structure (reference student portal):
 * course meta line, unit topics, official quizzes (Faculty Assessments), assignments with instructions / rubric /
 * attachments, interactive content (H5P) and learning packages (SCORM), resource units and progress.
 * Persona Arjun R; today is Wed 2 Dec 2026 (DESIGN §13). Data Structures (CS-601) carries the full content;
 * other courses are derived from their units, assignments and grades.
 */
import { studentCourses, type StudentCourse } from './courses.sample';

/* ───────────── Course meta ───────────── */

export type CourseMeta = { type: 'Core' | 'Elective'; participants: number; outcomes: number; term: string; contactPlanned: number; contactDone: number };

const META: Record<string, Partial<CourseMeta>> = {
  'cs-601': { participants: 62, outcomes: 5, contactPlanned: 60, contactDone: 38 },
  'cs-602': { participants: 64, outcomes: 5 },
  'cs-603': { participants: 58, outcomes: 4, type: 'Elective' },
  'cs-604': { participants: 61, outcomes: 5 },
};

export function courseMeta(c: StudentCourse): CourseMeta {
  const m = META[c.id] ?? {};
  const planned = m.contactPlanned ?? c.credits * 15;
  return {
    type: m.type ?? 'Core',
    participants: m.participants ?? 60,
    outcomes: m.outcomes ?? 4,
    term: 'Semester 6 · Aug – Dec 2026',
    contactPlanned: planned,
    contactDone: m.contactDone ?? Math.round((planned * c.syllabus) / 100),
  };
}

/* ───────────── Unit topics (My Learning table) ───────────── */

const DS_TOPICS: string[] = [
  'Arrays, singly and doubly linked lists',
  'Stacks, queues and circular buffers',
  'Tree traversals, BST insert and delete',
  'AVL rotations, B-tree search, insert and delete',
  'Graph representations, BFS and DFS, shortest paths',
  'Hash functions and collision resolution',
];

export const unitTopics = (c: StudentCourse, i: number) => (c.id === 'cs-601' ? DS_TOPICS[i] : c.units[i]?.title) ?? '';

/* ───────────── Official quizzes (Quiz › Faculty Assessments) ───────────── */

export type QuizQ = { q: string; o: string[] };
export type OfficialQuiz = {
  id: string;
  courseId: string;
  title: string;
  unit: number;
  questions: number;
  mins: number;
  weight: string; // "5%" or "Ungraded"
  availability: string;
  closes?: string;
  state: 'released' | 'open' | 'submitted' | 'upcoming' | 'closed';
  score?: number; // percent, released only
  attempts: string;
  /** Grades item id for the released review (existing QuizReview route) */
  reviewId?: string;
  qs?: QuizQ[];
};

const DS_QUIZZES: OfficialQuiz[] = [
  { id: 'q1', courseId: 'cs-601', title: 'Quiz 1 · Foundations', unit: 1, questions: 10, mins: 15, weight: '5%', availability: 'Closed 20 Aug', state: 'released', score: 80, attempts: '1 of 1', reviewId: 'q1' },
  { id: 'q2', courseId: 'cs-601', title: 'Quiz 2 · Stacks and queues', unit: 2, questions: 10, mins: 15, weight: '5%', availability: 'Closed 9 Nov', state: 'released', score: 75, attempts: '1 of 1', reviewId: 'q2' },
  { id: 'q3', courseId: 'cs-601', title: 'Quiz 3 · Search trees and B-tree basics', unit: 3, questions: 5, mins: 12, weight: '5%', availability: 'Closed 27 Nov', state: 'released', score: 50, attempts: '1 of 1', reviewId: 'q3' },
  {
    id: 'ps-avl', courseId: 'cs-601', title: 'Practice set · AVL rotations (ungraded)', unit: 4, questions: 5, mins: 12, weight: 'Ungraded', availability: 'Closes Sun 6 Dec, 23:59', closes: 'Sun 6 Dec, 23:59', state: 'open', attempts: '0 of 1',
    qs: [
      { q: 'Insert 10, 20, 30 into an empty AVL tree. Which rotation restores balance?', o: ['A single right rotation at 30', 'A single left rotation at 10', 'A left-right double rotation at 20', 'No rotation is needed'] },
      { q: 'Which balance factors are allowed at every node of an AVL tree?', o: ['0 only', '−1, 0 or +1', '−2 to +2', 'Any value, as long as the root is 0'] },
      { q: 'Insert 30, 10, 20. Which case is this?', o: ['Left-left', 'Right-right', 'Left-right', 'Right-left'] },
      { q: 'How many rotations, at most, does one AVL insert need?', o: ['One single or one double rotation', 'One per level of the tree', 'Two double rotations', 'It depends on n'] },
      { q: 'Why does an AVL tree keep search at O(log n)?', o: ['It stores keys in sorted arrays', 'Its height stays O(log n) after every insert', 'It never needs to compare keys', 'It uses hashing inside each node'] },
    ],
  },
  { id: 'lq6', courseId: 'cs-601', title: 'Lab quiz · BST operations', unit: 3, questions: 4, mins: 10, weight: 'Ungraded', availability: 'Closed 30 Nov', state: 'submitted', attempts: '1 of 1' },
  { id: 'q4', courseId: 'cs-601', title: 'Quiz 4 · Balanced trees', unit: 4, questions: 8, mins: 15, weight: '5%', availability: 'Opens Thu 3 Dec, 09:00', state: 'upcoming', attempts: '0 of 1' },
  { id: 'q0', courseId: 'cs-601', title: 'Quiz 0 · Prerequisites check', unit: 1, questions: 4, mins: 10, weight: 'Ungraded', availability: 'Closed 7 Aug', state: 'closed', attempts: '0 of 1' },
];

export function quizzesFor(c: StudentCourse): OfficialQuiz[] {
  if (c.id === 'cs-601') return DS_QUIZZES;
  const cur = Math.max(1, c.units.findIndex((u) => u.status === 'progress') + 1);
  return [
    { id: 'q1', courseId: c.id, title: 'Quiz 1 · Foundations quiz', unit: 1, questions: 10, mins: 15, weight: '10%', availability: 'Closed 20 Aug', state: 'released', score: 70, attempts: '1 of 1', reviewId: 'q1' },
    { id: 'q2', courseId: c.id, title: `Quiz 2 · ${c.units[cur - 1]?.title ?? 'This unit'}`, unit: cur, questions: 8, mins: 15, weight: '10%', availability: 'Opens Mon 7 Dec, 09:00', state: 'upcoming', attempts: '0 of 1' },
  ];
}

export const findQuiz = (c: StudentCourse | undefined, id?: string) => (c ? quizzesFor(c).find((q) => q.id === id) : undefined);

/* ───────────── Assignments ───────────── */

export type Attachment = { name: string; ext: string; size: string };
export type RubricRow = { criterion: string; marks: number; detail: string };
export type CourseAssignment = {
  id: string;
  courseId: string;
  title: string;
  unit: number;
  due: string;
  dueIso: string;
  weight: string;
  marks: number;
  state: 'released' | 'pending' | 'awaiting' | 'upcoming';
  mark?: string;
  feedback?: string;
  instructions: string;
  rubric?: RubricRow[];
  /** Student's own pre-submit checklist (present / missing), no KAI writing */
  checklist?: { text: string; ok: boolean }[];
  attachments: Attachment[];
  submittedOn?: string;
};

const DS_ASSIGNMENTS: CourseAssignment[] = [
  {
    id: 'll', courseId: 'cs-601', title: 'Assignment 1 · Linked list implementation', unit: 1, due: '2 Nov, 23:59', dueIso: '2026-11-02', weight: '10%', marks: 20, state: 'released', mark: '18 / 20', submittedOn: 'Sun 1 Nov, 21:14',
    feedback: 'Clean code and good tests. You lost 2 marks for not handling deletion at the tail when the list has one node. Worth checking that case in the trees assignment too.',
    instructions: 'Implement a singly linked list in C with insert and delete at the head, tail and a given position, plus search. Submit one .zip with source, a Makefile and a one-page note on time complexity.',
    attachments: [{ name: 'list-starter.c', ext: 'C', size: '3 KB' }, { name: 'test-cases.txt', ext: 'TXT', size: '1 KB' }],
  },
  {
    id: 'lr12', courseId: 'cs-601', title: 'Lab record · Units 1 and 2', unit: 2, due: '13 Nov, 23:59', dueIso: '2026-11-13', weight: '10%', marks: 10, state: 'released', mark: '9 / 10', submittedOn: 'Thu 12 Nov, 18:02',
    feedback: 'Complete and well organised. Add the expected output next to each run in the next record.',
    instructions: 'Upload your lab record for Labs 1 to 4: aim, code, sample runs and a short observation for each lab.',
    attachments: [{ name: 'lab-record-format.pdf', ext: 'PDF', size: '96 KB' }],
  },
  {
    id: 'trees', courseId: 'cs-601', title: 'Assignment 2 · Trees & searching', unit: 3, due: 'Sun 6 Dec, 23:59', dueIso: '2026-12-06', weight: '15%', marks: 40, state: 'pending',
    instructions: 'Build a binary search tree in C with insert, delete and search, then add in-order, pre-order and post-order traversals. Explain the time complexity of each operation. Submit one .zip with source and a report of at most 4 pages.',
    rubric: [
      { criterion: 'Correct insert, delete and search', marks: 15, detail: 'All three operations work, including delete of a node with two children.' },
      { criterion: 'Traversals', marks: 8, detail: 'In-order, pre-order and post-order give the expected output on the sample tree.' },
      { criterion: 'Complexity analysis', marks: 7, detail: 'Best and worst case stated and justified for each operation.' },
      { criterion: 'Testing', marks: 6, detail: 'Test cases cover an empty tree, a single node and sorted input.' },
      { criterion: 'Report and code quality', marks: 4, detail: 'Readable code with comments; report under 4 pages.' },
    ],
    checklist: [
      { text: 'Insert, delete and search all implemented', ok: true },
      { text: 'Time complexity explained for each operation', ok: true },
      { text: 'Test cases for an empty tree', ok: false },
      { text: 'Report under 4 pages', ok: true },
    ],
    attachments: [{ name: 'tree-input-samples.csv', ext: 'CSV', size: '6 KB' }, { name: 'marking-rubric.pdf', ext: 'PDF', size: '182 KB' }],
  },
  {
    id: 'rr-btree', courseId: 'cs-601', title: 'Reading response · Why databases use B-trees', unit: 4, due: '1 Dec, 23:59', dueIso: '2026-12-01', weight: 'Ungraded', marks: 10, state: 'awaiting', submittedOn: 'Tue 1 Dec, 20:41',
    instructions: 'In 300 words, explain why database indexes use B-trees rather than binary search trees. Use the Week 7 notes.',
    attachments: [],
  },
  {
    id: 'lr34', courseId: 'cs-601', title: 'Lab record · Units 3 and 4', unit: 4, due: 'Mon 7 Dec, 23:59', dueIso: '2026-12-07', weight: '10%', marks: 10, state: 'upcoming',
    instructions: 'Upload your lab record for Labs 5 to 8. Submission opens after Lab 8 on Mon 7 Dec.',
    attachments: [{ name: 'lab-record-format.pdf', ext: 'PDF', size: '96 KB' }],
  },
];

export function assignmentsFor(c: StudentCourse): CourseAssignment[] {
  if (c.id === 'cs-601') return DS_ASSIGNMENTS;
  return c.assignments.map((a, i) => {
    const due = a.meta.match(/Due (\w+ \d+ \w+(?:, [\d:]+)?)/)?.[1] ?? (a.state === 'open' ? 'Coming up' : '—');
    const graded = a.meta.match(/graded (\d+) of (\d+)/);
    return {
      id: a.id,
      courseId: c.id,
      title: a.title,
      unit: Math.max(1, i + 1),
      due,
      dueIso: isoFromLabel(due) ?? (a.state === 'open' ? '2026-12-07' : '2026-11-01'),
      weight: '15%',
      marks: graded ? Number(graded[2]) : 30,
      state: a.state === 'open' ? 'pending' : 'released',
      mark: graded ? `${graded[1]} / ${graded[2]}` : undefined,
      feedback: a.feedback,
      instructions: `${a.title}: follow the brief ${c.facultyShort} shared in class. Submit one file before the deadline.`,
      checklist: a.checklist,
      attachments: [{ name: 'brief.pdf', ext: 'PDF', size: '120 KB' }],
    } satisfies CourseAssignment;
  });
}

export const findAssignment = (c: StudentCourse | undefined, id?: string) => (c ? assignmentsFor(c).find((a) => a.id === id) : undefined);

/* ───────────── Resources: units, progress, KAI provenance ───────────── */

const DS_RES_UNIT: Record<string, number | 'Reference'> = {
  'Reading · CLRS chapter 12': 3,
  'Week 5 notes · heaps': 3,
  'Lab 4 sheet · stacks with arrays': 2,
  'Week 3 notes · arrays': 1,
  'Course outline': 'Reference',
};
/** Resources created with KAI and reviewed by the lecturer before publishing (provenance tag on the row). */
export const KAI_REVIEWED = new Set(['Week 7 notes · balanced trees', 'Week 5 notes · heaps']);
/** Seeded "opened" state; newer items start Not opened. */
export const SEED_OPENED = new Set([
  'Lab 5 sheet · tree traversals',
  'Lecture 13 slides · binary search trees',
  'Week 6 notes · BST deletion',
  'Lecture 12 slides · tree basics',
  'Week 5 notes · heaps',
  'Lab 4 sheet · stacks with arrays',
  'Lecture 11 slides · queues',
  'Week 4 notes · stacks',
  'Lecture 10 slides · linked lists',
  'Week 3 notes · arrays',
  'Course outline',
]);

export function resourceUnit(c: StudentCourse, title: string, fallback?: number): number | 'Reference' {
  if (c.id === 'cs-601' && DS_RES_UNIT[title] !== undefined) return DS_RES_UNIT[title];
  return fallback ?? Math.max(1, c.units.findIndex((u) => u.status === 'progress') + 1);
}

export type H5P = { id: string; courseId: string; name: string; type: string; unit: number; mins: string; attempts: string; co: string; graded?: string; max: number; mine?: number; qs: { q: string; o: string[]; a: number }[] };
export type Scorm = { id: string; courseId: string; name: string; version: string; size: string; unit: number; mins: number; rule: string; mine?: number; avg: number; progress: number; pages: string[] };

const DS_H5P: H5P[] = [
  {
    id: 'h-trav', courseId: 'cs-601', name: 'Traversal order: drag the nodes', type: 'Drag and drop', unit: 3, mins: '8 min', attempts: 'Unlimited attempts', co: 'CO3', graded: 'Graded · 2%', max: 5, mine: 4,
    qs: [
      { q: 'Tree A(B(D, E), C(, F)). What is the pre-order traversal?', o: ['A B D E C F', 'D B E A C F', 'D E B F C A', 'A B C D E F'], a: 0 },
      { q: 'Same tree. What is the post-order traversal?', o: ['D E B F C A', 'A B D E C F', 'D B E A F C', 'F C E D B A'], a: 0 },
    ],
  },
  {
    id: 'h-avl', courseId: 'cs-601', name: 'Pick the rotation: AVL cases', type: 'Multiple choice', unit: 4, mins: '6 min', attempts: '3 attempts', co: 'CO3', max: 4,
    qs: [
      { q: 'The new key went into the left child’s left subtree. Which rotation?', o: ['Single right rotation', 'Single left rotation', 'Left-right double rotation', 'Right-left double rotation'], a: 0 },
      { q: 'The new key went into the left child’s right subtree. Which rotation?', o: ['Single right rotation', 'Left-right double rotation', 'Single left rotation', 'No rotation'], a: 1 },
    ],
  },
  {
    id: 'h-btree', courseId: 'cs-601', name: 'B-tree split: fill in the blanks', type: 'Fill in the blanks', unit: 4, mins: '5 min', attempts: 'Unlimited attempts', co: 'CO3', max: 3,
    qs: [{ q: 'Insert 8 into the full order-3 node [5, 10]. Which key moves up to the parent?', o: ['5', '8', '10', 'None, the node grows'], a: 1 }],
  },
];

const DS_SCORM: Scorm[] = [
  { id: 's-avl', courseId: 'cs-601', name: 'Interactive AVL rotations: animated walkthrough', version: 'SCORM 2004 4th Ed.', size: '18.4 MB', unit: 4, mins: 22, rule: 'Unlimited · graded on highest attempt', avg: 78, progress: 0, pages: ['Why a BST degrades on sorted input', 'Balance factors, node by node', 'Single rotations: LL and RR', 'Double rotations: LR and RL', 'Check yourself: three inserts'] },
  { id: 's-ll', courseId: 'cs-601', name: 'Linked list pointer drill pack', version: 'SCORM 1.2', size: '9.1 MB', unit: 1, mins: 15, rule: '3 attempts · graded on average of attempts', mine: 88, avg: 84, progress: 100, pages: ['Insert at the head', 'Delete at the tail', 'Reverse a list'] },
];

export const h5pFor = (c: StudentCourse): H5P[] =>
  c.id === 'cs-601' ? DS_H5P : [{ id: `${c.id}-h1`, courseId: c.id, name: `${c.units[0]?.title ?? 'Unit 1'}: quick check`, type: 'Multiple choice', unit: 1, mins: '5 min', attempts: 'Unlimited attempts', co: 'CO1', max: 2, qs: [{ q: `Which unit covers ${c.units[0]?.title.toLowerCase() ?? 'the basics'}?`, o: ['Unit 1', 'Unit 2', 'Unit 3', 'Unit 4'], a: 0 }] }];
export const scormFor = (c: StudentCourse): Scorm[] => (c.id === 'cs-601' ? DS_SCORM : []);

/* ───────────── Helpers ───────────── */

const MON: Record<string, string> = { Jan: '01', Feb: '02', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
/** "Fri 4 Dec, 23:59" → "2026-12-04" */
export function isoFromLabel(label: string): string | undefined {
  const m = label.match(/(\d{1,2}) (Jan|Feb|Aug|Sep|Oct|Nov|Dec)/);
  return m ? `${Number(MON[m[2]]) < 8 ? 2027 : 2026}-${MON[m[2]]}-${m[1].padStart(2, '0')}` : undefined;
}

export const findCourse = (id?: string) => studentCourses.find((c) => c.id === id);
/** Days from today (2 Dec 2026) to an ISO date. */
export const daysUntil = (iso: string) => Math.round((new Date(`${iso}T00:00:00`).getTime() - new Date('2026-11-25T00:00:00').getTime()) / 86400000);
