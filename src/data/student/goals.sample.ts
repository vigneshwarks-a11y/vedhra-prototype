/**
 * SAMPLE DATA · Student goals (My progress › Goals). Persona Arjun R, B.Tech CS Semester 6. Today is Wed 2 Dec 2026.
 * Per-course marks (released and still open), the catalogue of focus actions KAI can suggest (each cites the record it
 * comes from), Semester 7 prerequisites and what KAI learned. Consistent with learn, results, exams, attendance and
 * placements samples. Released marks are fixed; everything with no `mine` is still open.
 */
import { dsGrades } from './learn.sample';

export type CompType = 'Quiz' | 'Assignment' | 'Lab' | 'Mid-sem' | 'End-sem';
export type Comp = { id: string; title: string; type: CompType; weight: number; of: number; mine?: number; iso: string; date: string };
export type CourseMarks = { id: string; code: string; title: string; short: string; credits: number; lecturer: string; lecturerId: string; attended: number; held: number; comps: Comp[] };

const dsIso: Record<string, [string, string]> = {
  q1: ['2026-08-20', 'Thu 20 Aug'],
  a1: ['2026-11-02', 'Mon 2 Nov'],
  q2: ['2026-11-09', 'Mon 9 Nov'],
  lr: ['2026-11-13', 'Fri 13 Nov'],
  q3: ['2026-11-27', 'Fri 27 Nov'],
  a2: ['2026-12-06', 'Sun 6 Dec'],
  q4: ['2026-12-03', 'Thu 3 Dec'],
  mid: ['2026-12-09', 'Wed 9 Dec'],
  end: ['2027-02-02', 'Tue 2 Feb'],
};

export const courseMarks: CourseMarks[] = [
  {
    id: 'cs-601', code: 'CS-601', title: 'Data Structures', short: 'DS', credits: 4, lecturer: 'Dr. Meera Iyer', lecturerId: 'iyer', attended: 25, held: 30,
    comps: dsGrades.map((g) => ({ id: g.id, title: g.title, type: g.type === 'Exam' ? (g.id === 'mid' ? 'Mid-sem' : 'End-sem') : g.type, weight: g.weight, of: g.of, mine: g.mine, iso: dsIso[g.id][0], date: dsIso[g.id][1] })),
  },
  {
    id: 'cs-602', code: 'CS-602', title: 'Operating Systems', short: 'OS', credits: 4, lecturer: 'Prof. Rahul Desai', lecturerId: 'desai', attended: 20, held: 28,
    comps: [
      { id: 'q1', title: 'Foundations quiz', type: 'Quiz', weight: 10, of: 10, mine: 6, iso: '2026-08-21', date: 'Fri 21 Aug' },
      { id: 'lr', title: 'Lab record · Units 1 and 2', type: 'Lab', weight: 10, of: 10, mine: 8, iso: '2026-11-13', date: 'Fri 13 Nov' },
      { id: 'q3', title: 'Quiz 3 · Deadlocks', type: 'Quiz', weight: 5, of: 10, mine: 4, iso: '2026-11-25', date: 'Wed 25 Nov' },
      { id: 'sched', title: 'Scheduler simulation', type: 'Assignment', weight: 15, of: 30, iso: '2026-12-04', date: 'Fri 4 Dec' },
      { id: 'mid', title: 'Mid-semester examination', type: 'Mid-sem', weight: 20, of: 50, iso: '2026-12-10', date: 'Thu 10 Dec' },
      { id: 'end', title: 'End-semester examination', type: 'End-sem', weight: 40, of: 100, iso: '2027-02-03', date: 'Wed 3 Feb' },
    ],
  },
  {
    id: 'cs-603', code: 'CS-603', title: 'Database Management Systems', short: 'DBMS', credits: 4, lecturer: 'Dr. Kavita Menon', lecturerId: 'menon', attended: 27, held: 32,
    comps: [
      { id: 'q1', title: 'Foundations quiz', type: 'Quiz', weight: 10, of: 10, mine: 8, iso: '2026-08-24', date: 'Mon 24 Aug' },
      { id: 'q2', title: 'Quiz 2 · SQL', type: 'Quiz', weight: 5, of: 10, mine: 9.5, iso: '2026-11-10', date: 'Tue 10 Nov' },
      { id: 'lr', title: 'Lab record · SQL', type: 'Lab', weight: 10, of: 10, mine: 10, iso: '2026-11-24', date: 'Tue 24 Nov' },
      { id: 'mid', title: 'Mid-semester examination', type: 'Mid-sem', weight: 20, of: 50, iso: '2026-12-11', date: 'Fri 11 Dec' },
      { id: 'lab', title: 'Lab exam · SQL and normalisation', type: 'Lab', weight: 15, of: 25, iso: '2026-12-18', date: 'Fri 18 Dec' },
      { id: 'end', title: 'End-semester examination', type: 'End-sem', weight: 40, of: 100, iso: '2027-02-04', date: 'Thu 4 Feb' },
    ],
  },
  {
    id: 'cs-604', code: 'CS-604', title: 'Computer Networks', short: 'CN', credits: 3, lecturer: 'Prof. Rahul Desai', lecturerId: 'desai', attended: 22, held: 26,
    comps: [
      { id: 'q1', title: 'Foundations quiz', type: 'Quiz', weight: 10, of: 10, mine: 8, iso: '2026-08-25', date: 'Tue 25 Aug' },
      { id: 'q2', title: 'Quiz 2 · Physical layer', type: 'Quiz', weight: 5, of: 10, mine: 9, iso: '2026-11-06', date: 'Fri 6 Nov' },
      { id: 'q3', title: 'Quiz · Unit 3', type: 'Quiz', weight: 5, of: 10, iso: '2026-12-04', date: 'Fri 4 Dec' },
      { id: 'asg', title: 'Assignment · Subnetting', type: 'Assignment', weight: 10, of: 20, iso: '2026-12-07', date: 'Mon 7 Dec' },
      { id: 'mid', title: 'Mid-semester examination', type: 'Mid-sem', weight: 20, of: 40, iso: '2026-12-12', date: 'Sat 12 Dec' },
      { id: 'end', title: 'End-semester examination', type: 'End-sem', weight: 50, of: 100, iso: '2027-02-05', date: 'Fri 5 Feb' },
    ],
  },
  {
    id: 'cs-605', code: 'CS-605', title: 'Software Engineering', short: 'SE', credits: 3, lecturer: 'Prof. Anil Shah', lecturerId: 'shah', attended: 23, held: 27,
    comps: [
      { id: 'q1', title: 'Foundations quiz', type: 'Quiz', weight: 10, of: 10, mine: 8, iso: '2026-08-26', date: 'Wed 26 Aug' },
      { id: 'm1', title: 'Project milestone 1', type: 'Assignment', weight: 15, of: 20, mine: 20, iso: '2026-11-11', date: 'Wed 11 Nov' },
      { id: 'mid', title: 'Mid-semester examination', type: 'Mid-sem', weight: 20, of: 40, iso: '2026-12-14', date: 'Mon 14 Dec' },
      { id: 'm2', title: 'Project final', type: 'Assignment', weight: 25, of: 50, iso: '2027-01-20', date: 'Wed 20 Jan' },
      { id: 'end', title: 'End-semester examination', type: 'End-sem', weight: 30, of: 100, iso: '2027-02-06', date: 'Sat 6 Feb' },
    ],
  },
  {
    id: 'ma-601', code: 'MA-601', title: 'Discrete Mathematics', short: 'DM', credits: 3, lecturer: 'Dr. Nandini Rao', lecturerId: 'rao', attended: 22, held: 27,
    comps: [
      { id: 'q1', title: 'Foundations quiz', type: 'Quiz', weight: 10, of: 10, mine: 8, iso: '2026-08-27', date: 'Thu 27 Aug' },
      { id: 'q2', title: 'Quiz 2 · Graph theory', type: 'Quiz', weight: 5, of: 10, mine: 5, iso: '2026-11-12', date: 'Thu 12 Nov' },
      { id: 'q3', title: 'Quiz 3 · Recurrences', type: 'Quiz', weight: 5, of: 10, iso: '2026-12-04', date: 'Fri 4 Dec' },
      { id: 'mid', title: 'Mid-semester examination', type: 'Mid-sem', weight: 20, of: 50, iso: '2026-12-15', date: 'Tue 15 Dec' },
      { id: 'end', title: 'End-semester examination', type: 'End-sem', weight: 60, of: 100, iso: '2027-02-08', date: 'Mon 8 Feb' },
    ],
  },
];
export const marksOf = (id?: string) => courseMarks.find((c) => c.id === id);
export const SEM6_END = '2027-02-08';
export const SEM6_END_LABEL = 'Mon 8 Feb 2027';
export const SEM7_END = '2027-05-14';

/** Grade bands (Results › grade scale). */
export const GRADES = [
  { g: 'O', pts: 10, min: 90 },
  { g: 'A+', pts: 9, min: 80 },
  { g: 'A', pts: 8, min: 70 },
  { g: 'B+', pts: 7, min: 60 },
  { g: 'B', pts: 6, min: 50 },
  { g: 'C', pts: 5, min: 40 },
] as const;
export type Grade = (typeof GRADES)[number]['g'];

/** Semester 7 (provisional): which Semester 6 courses predict each one. No Sem 7 marks exist yet. */
export const sem7Prereq: Record<string, { from: string[]; note: string }> = {
  'CS-701': { from: ['ma-601', 'cs-601'], note: 'Builds on Discrete Maths and Data Structures' },
  'CS-702': { from: ['cs-601', 'cs-602'], note: 'Theory-heavy long answers, like OS where you lose marks' },
  'CS-703': { from: ['cs-602'], note: 'Follows Operating Systems' },
  'CS-704': { from: ['cs-604'], note: 'Follows Computer Networks; lab-based' },
  'HS-701': { from: ['cs-605'], note: 'Short essays and a case study, like SE reports' },
  'CS-791': { from: ['cs-605', 'cs-603'], note: 'Hands-on project work, your strongest area' },
};

/* ───────────── Focus actions KAI can suggest ───────────── */

export type ActionType = 'Practise' | 'Revise' | 'Attend' | 'Ask lecturer' | 'Message mentor' | 'Submit';
export type CatalogueAction = {
  id: string;
  title: string;
  why: string;
  type: ActionType;
  mins: number;
  /** When it counts, e.g. “Counts in Quiz 4 · Thu 3 Dec” */
  counts: string;
  /** The assessment or event date it counts for (sorting, checkpoints, urgency) */
  iso: string;
  to: string;
  label: string;
  courseId?: string;
  comp?: CompType | 'Attendance';
  topic?: string;
  place?: string;
  habit?: boolean;
  /** Rough lift in the unit's score if done well, in percentage points (used for ranking, never shown as a promise) */
  lift: number;
};

export const actionCatalogue: CatalogueAction[] = [
  { id: 'btree-practise', title: 'Practise B-tree insert and split · 5 questions', why: 'Quiz 3: 2 of 4 B-tree answers wrong (order-4 key limit, root split). KAI practice on Sun 29 Nov: 1 of 3.', type: 'Practise', mins: 20, counts: 'Counts in Quiz 4 · Thu 3 Dec', iso: '2026-12-03', to: '/student/courses/cs-601/practice?topic=btree', label: 'Practise', courseId: 'cs-601', comp: 'Quiz', topic: 'btree', lift: 4 },
  { id: 'btree-notes', title: 'Read Week 7 notes, pages 4 to 6 · B-tree rules', why: 'Quiz 3 Q3: you said an order-4 node holds 4 keys; it holds 3. The rule is on page 5.', type: 'Revise', mins: 20, counts: 'Counts in Quiz 4 · Thu 3 Dec', iso: '2026-12-03', to: '/student/courses/cs-601/resources/wk7', label: 'Open notes', courseId: 'cs-601', comp: 'Quiz', topic: 'btree', lift: 2 },
  { id: 'l15', title: 'Attend Lecture 15 · B-trees: search and insert', why: 'Thu 3 Dec, 09:00, Room 304. Dr. Iyer works the order-3 split you missed in Quiz 3.', type: 'Attend', mins: 60, counts: 'Counts in Quiz 4 · Thu 3 Dec', iso: '2026-12-03', to: '/student/courses/cs-601/sessions/l15', label: 'Open session', courseId: 'cs-601', comp: 'Quiz', topic: 'btree', lift: 2 },
  { id: 'btree-check', title: 'Final check: 5 B-tree questions, aim for 4', why: 'Quiz 4 on Thu 3 Dec covers AVL and B-trees only. A final check the day before shows if you are ready.', type: 'Practise', mins: 20, counts: 'Counts in Quiz 4 · Thu 3 Dec', iso: '2026-12-02', to: '/student/courses/cs-601/practice?topic=btree', label: 'Practise', courseId: 'cs-601', comp: 'Quiz', topic: 'btree', lift: 1 },
  { id: 'l14', title: 'Finish Lecture 14 from 18:40 · AVL rotations', why: 'The recording stopped at 18:40 of 52:30. Lab 7 (Mon 7 Dec) and Quiz 4 both use rotations.', type: 'Revise', mins: 35, counts: 'Counts in Quiz 4 · Thu 3 Dec', iso: '2026-12-03', to: '/student/courses/cs-601/sessions/l14', label: 'Open session', courseId: 'cs-601', comp: 'Quiz', topic: 'avl', lift: 2 },
  { id: 'a2-tests', title: 'Add empty-tree and one-node tests to Trees & searching', why: 'Due Sun 6 Dec, 23:59 · 40 marks (15%). Your checklist is 3 of 4 done; Assignment 1 lost marks on the one-node case.', type: 'Submit', mins: 45, counts: 'Counts in Assignment 2 · Sun 6 Dec', iso: '2026-12-06', to: '/student/courses/cs-601/assignments/trees', label: 'Open assignment', courseId: 'cs-601', comp: 'Assignment', lift: 5 },
  { id: 'bst-delete', title: 'Redo BST delete with two children · 4 questions', why: 'Quiz 3 Q2: 0 of 2 (you used the left child). KAI practice on Tue 1 Dec: 2 of 4.', type: 'Practise', mins: 20, counts: 'Counts at the mid-sem · Wed 9 Dec', iso: '2026-12-09', to: '/student/courses/cs-601/practice?topic=bst', label: 'Practise', courseId: 'cs-601', comp: 'Mid-sem', topic: 'bst', lift: 2 },
  { id: 'ds-paper', title: 'Timed practice paper · DS Units 1 to 4', why: 'Mid-sem Wed 9 Dec, 10:00: 5 short + 3 long answers, 50 marks (20% of DS).', type: 'Practise', mins: 90, counts: 'Counts at the mid-sem · Wed 9 Dec', iso: '2026-12-09', to: '/student/courses/cs-601/practice', label: 'Practise', courseId: 'cs-601', comp: 'Mid-sem', lift: 4 },
  { id: 'os-attend', title: 'Attend the next 4 OS classes in a row', why: 'OS attendance is 71.4% (20 of 28), under the 75% rule. Thu 26, Fri 27 (lab), Mon 30 and Wed 2 Dec take it to 75.0%. Missing Friday drops it to 69.0%.', type: 'Attend', mins: 60, counts: 'Counts for end-sem eligibility · from Wed 2 Dec', iso: '2026-12-02', to: '/student/attendance?view=planner', label: 'Open planner', courseId: 'cs-602', comp: 'Attendance', lift: 4 },
  { id: 'os-duty', title: 'Ask Prof. Desai about duty leave for Fri 4 Dec', why: 'The inter-college debate clashes with the OS lab. Approved duty leave keeps OS at 71.4% instead of 69.0%.', type: 'Ask lecturer', mins: 10, counts: 'Counts for end-sem eligibility · from Wed 2 Dec', iso: '2026-12-03', to: '/student/faculty?book=desai', label: 'Message lecturer', courseId: 'cs-602', comp: 'Attendance', lift: 2 },
  { id: 'os-deadlock', title: 'Rework deadlock conditions with the Banker’s algorithm example', why: 'OS Quiz 3 (deadlocks): 4 of 10. Foundations quiz Q3: 1 of 3, missed no pre-emption and circular wait. OS readiness is 42%, your lowest.', type: 'Revise', mins: 40, counts: 'Counts at the mid-sem · Thu 10 Dec', iso: '2026-12-10', to: '/student/courses/cs-602', label: 'Open course', courseId: 'cs-602', comp: 'Mid-sem', topic: 'deadlock', lift: 6 },
  { id: 'os-sched', title: 'Draw the Gantt chart for each Scheduler simulation test case', why: 'Due Fri 4 Dec, 23:59 · 30 marks (15% of OS). Checklist 1 of 2 done: the Gantt charts are missing.', type: 'Submit', mins: 60, counts: 'Counts in Scheduler simulation · Fri 4 Dec', iso: '2026-12-04', to: '/student/courses/cs-602/assignments/sched', label: 'Open assignment', courseId: 'cs-602', comp: 'Assignment', lift: 6 },
  { id: 'os-rr', title: 'Ask Prof. Desai what a full “explain the effect” answer needs', why: 'Foundations quiz Q4: 1 of 3; the rubric wanted the effect on response time. Long answers are 3 of 8 mid-sem questions.', type: 'Ask lecturer', mins: 10, counts: 'Counts at the end-sem · Wed 3 Feb', iso: '2027-02-03', to: '/student/faculty?book=desai', label: 'Message lecturer', courseId: 'cs-602', comp: 'End-sem', lift: 3 },
  { id: 'os-longans', title: 'Write one OS long answer a week and check it against the rubric', why: 'You lost 4 of 6 marks on “explain the effect” questions this term. Prof. Desai’s rubric gives marks for the effect, not the definition.', type: 'Practise', mins: 30, counts: 'Counts at the mid-sem · Thu 10 Dec', iso: '2026-12-10', to: '/student/courses/cs-602', label: 'Open course', courseId: 'cs-602', comp: 'Mid-sem', lift: 4 },
  { id: 'dbms-lab', title: 'Two timed SQL queries for the DBMS lab exam', why: 'Lab exam Fri 18 Dec, 25 marks (15%): 2 queries and a viva. Your lab record is 10 of 10, so keep it warm.', type: 'Practise', mins: 30, counts: 'Counts in the DBMS lab exam · Fri 18 Dec', iso: '2026-12-18', to: '/student/courses/cs-603', label: 'Open course', courseId: 'cs-603', comp: 'Lab', lift: 2 },
  { id: 'dbms-norm', title: 'Normalisation notes: one worked 3NF example', why: 'Mid-sem Fri 11 Dec covers ER model to normalisation. Normalisation notes were published Thu 26 Nov.', type: 'Revise', mins: 30, counts: 'Counts at the mid-sem · Fri 11 Dec', iso: '2026-12-11', to: '/student/courses/cs-603', label: 'Open course', courseId: 'cs-603', comp: 'Mid-sem', lift: 2 },
  { id: 'cn-quiz', title: 'Unit 3 flashcards before Friday’s CN quiz', why: 'CN Quiz · Unit 3 on Fri 4 Dec in class, 10 marks (5%). Unit 2 quiz: 9 of 10.', type: 'Revise', mins: 20, counts: 'Counts in CN Quiz Unit 3 · Fri 4 Dec', iso: '2026-12-04', to: '/student/courses/cs-604?kai=cards', label: 'Open flashcards', courseId: 'cs-604', comp: 'Quiz', lift: 2 },
  { id: 'cn-subnet', title: 'Subnetting: 6 practice problems before the assignment', why: 'Assignment · Subnetting due Mon 7 Dec (10%). Mid-sem Sat 12 Dec has 2 long answers on the network layer.', type: 'Practise', mins: 40, counts: 'Counts in Assignment · Subnetting · Mon 7 Dec', iso: '2026-12-07', to: '/student/courses/cs-604', label: 'Open course', courseId: 'cs-604', comp: 'Assignment', lift: 3 },
  { id: 'se-mid', title: 'Revise process models and testing for the SE mid-sem', why: 'Mid-sem Mon 14 Dec covers Units 1 to 3. Your SE readiness is 80%, so a 30-minute recap is enough.', type: 'Revise', mins: 30, counts: 'Counts at the mid-sem · Mon 14 Dec', iso: '2026-12-14', to: '/student/courses/cs-605', label: 'Open course', courseId: 'cs-605', comp: 'Mid-sem', lift: 2 },
  { id: 'dm-graphs', title: 'Graph theory basics · one practice set', why: 'DM Quiz 2 (graph theory): 5 of 10. DM readiness 48%. Mid-sem Tue 15 Dec has graph questions.', type: 'Revise', mins: 30, counts: 'Counts at the mid-sem · Tue 15 Dec', iso: '2026-12-15', to: '/student/courses/ma-601', label: 'Open course', courseId: 'ma-601', comp: 'Mid-sem', topic: 'graphs', lift: 5 },
  { id: 'dm-rec', title: 'Recurrences: 5 problems before Quiz 3', why: 'DM Quiz 3 on Fri 4 Dec (5%) covers recurrences. Ask Dr. Rao on Tue or Thu 11:00 if one is stuck.', type: 'Practise', mins: 30, counts: 'Counts in DM Quiz 3 · Fri 4 Dec', iso: '2026-12-04', to: '/student/courses/ma-601', label: 'Open course', courseId: 'ma-601', comp: 'Quiz', lift: 2 },
  // Placement · Razorpay SDE-1
  { id: 'rzp-graphs', title: 'Two timed graph problems, 45 minutes each', why: 'Razorpay online assessment Thu 3 Dec, 10:00: 2 coding questions in 90 minutes, arrays and graphs (placement office archive).', type: 'Practise', mins: 90, counts: 'Counts in the Razorpay online assessment · Thu 3 Dec', iso: '2026-12-03', to: '/student/placements/applications/app-razorpay', label: 'Open application', place: 'dsa', lift: 20 },
  { id: 'rzp-mcq', title: 'Revise DBMS indexing and transactions for the MCQs', why: 'Seniors said the 15 MCQs were about indexing and transactions. Indexing is CS-603 Unit 6, not taught yet.', type: 'Revise', mins: 30, counts: 'Counts in the Razorpay online assessment · Thu 3 Dec', iso: '2026-12-03', to: '/student/courses/cs-603', label: 'Open course', place: 'mcq', lift: 20 },
  { id: 'rzp-schema', title: 'Prepare a 2-minute walk-through of your payments-app schema', why: 'Technical interview 1 asks about it. Your app exposes 12 REST endpoints on PostgreSQL.', type: 'Revise', mins: 30, counts: 'Counts in Technical interview 1', iso: '2026-12-08', to: '/student/career?view=resume', label: 'Open résumé', place: 'project', lift: 20 },
  { id: 'rzp-sd', title: 'System design basics · lesson 1 in Career Prep', why: 'System design is on Razorpay’s skills list and not in your record yet.', type: 'Revise', mins: 45, counts: 'Counts in Technical interview 1', iso: '2026-12-08', to: '/student/career', label: 'Open Career Prep', place: 'sd', lift: 25 },
  { id: 'rzp-mock', title: 'Ask your placement mentor for a mock technical interview', why: 'Mock interview day is Sat 5 Dec. 14 alumni from campus work at Razorpay.', type: 'Message mentor', mins: 10, counts: 'Counts in Technical interview 1', iso: '2026-12-05', to: '/student/career', label: 'Message mentor', place: 'mock', lift: 20 },
  // Habit
  { id: 'habit-1', title: 'Practise 20 minutes tonight · AVL rotations', why: '1 of 3 practice sessions this week so far (Tue 1 Dec, BST, 2 of 4). You are free 19:00 to 21:30 tonight.', type: 'Practise', mins: 20, counts: 'Counts for this week · Sun 6 Dec', iso: '2026-12-02', to: '/student/courses/cs-601/practice?topic=avl', label: 'Practise', habit: true, lift: 34 },
  { id: 'habit-2', title: 'Practice block Thu 3 Dec · B-trees', why: 'Thursday has 3 free hours after 11:00. Quiz 4 on Thu 3 Dec covers B-trees.', type: 'Practise', mins: 20, counts: 'Counts for this week · Sun 6 Dec', iso: '2026-12-03', to: '/student/courses/cs-601/practice?topic=btree', label: 'Practise', habit: true, lift: 33 },
  { id: 'habit-3', title: 'Practice block Sat 5 Dec · mixed Units 3 and 4', why: 'Saturday evening is free. Mixed practice catches what single-topic sets miss.', type: 'Practise', mins: 20, counts: 'Counts for this week · Sun 6 Dec', iso: '2026-12-05', to: '/student/courses/cs-601/practice', label: 'Practise', habit: true, lift: 33 },
];
export const catalogueById = (id: string) => actionCatalogue.find((a) => a.id === id);

/** Skill / topic goals KAI can suggest, with sub-skills measured from quiz answers and practice. */
export const topicGoals: Record<string, { label: string; courseId: string; now: number; quiz: string; parts: { id: string; label: string; now: number; why: string }[] }> = {
  btree: {
    label: 'B-trees',
    courseId: 'cs-601',
    now: 4,
    quiz: 'Quiz 4 · Thu 3 Dec',
    parts: [
      { id: 'order', label: 'Order and key limits', now: 0, why: 'Quiz 3 Q3: 0 of 2 · practice: order-4 keys wrong' },
      { id: 'split', label: 'Insert and split', now: 0, why: 'Practice Sun 29 Nov: the order-3 split wrong' },
      { id: 'height', label: 'When the tree grows', now: 50, why: 'Quiz 3 Q4: 1 of 2, half marks for the split idea' },
    ],
  },
  deadlock: {
    label: 'OS deadlocks',
    courseId: 'cs-602',
    now: 4,
    quiz: 'OS mid-sem · Thu 10 Dec',
    parts: [
      { id: 'cond', label: 'The four conditions', now: 33, why: 'Foundations quiz Q3: 1 of 3' },
      { id: 'bankers', label: 'Banker’s algorithm', now: 40, why: 'Quiz 3 (deadlocks): 4 of 10' },
    ],
  },
  graphs: {
    label: 'Graph theory basics',
    courseId: 'ma-601',
    now: 5,
    quiz: 'DM mid-sem · Tue 15 Dec',
    parts: [{ id: 'basics', label: 'Paths, degrees and trees', now: 50, why: 'DM Quiz 2: 5 of 10' }],
  },
};

/** Placement readiness areas for the Razorpay SDE-1 technical interview (placement office archive, your record). */
export const placementAreas = [
  { id: 'dsa', label: 'Coding · arrays and graphs', now: 70, why: '214 LeetCode problems · CS-601 Data Structures' },
  { id: 'mcq', label: 'DBMS and OS MCQs', now: 50, why: 'Indexing not taught yet · OS deadlocks 4 of 10' },
  { id: 'project', label: 'Payments-app walk-through', now: 60, why: 'Built it, not practised explaining it' },
  { id: 'sd', label: 'System design basics', now: 0, why: 'Not in your record yet' },
  { id: 'mock', label: 'Mock interview', now: 0, why: 'No mock interview yet this cycle' },
];

/** What KAI learned from five semesters of results (kept from the Semester 7 goal). */
export const learnedFromResults = [
  { title: 'Your best term had a steady rhythm', body: 'Semester 5 (9.25): no assignment submitted late, and you practised before every quiz.' },
  { title: 'Theory answers cost you marks', body: 'In OS this term you lost 4 of 6 marks on “explain the effect” questions. Compiler Design will ask many of these.' },
  { title: 'Dips follow a heavy first month', body: 'Semester 4 dropped to 8.76 after mid-sem scores fell in 3 courses. The first 6 weeks set the term.' },
];

/** Things that get in the way, tied to a subject where the data points there. */
export const blockers = [
  { id: 'longans', label: 'Long answers in OS', courseId: 'cs-602', why: 'Lost 4 of 6 marks on “explain the effect” questions', pre: true },
  { id: 'quiz', label: 'Quiz consistency in DS', courseId: 'cs-601', why: 'Quiz 3 was 5 of 10 after 8 and 7.5', pre: true },
  { id: 'attend', label: 'Attendance in OS (71.4%, below 75%)', courseId: 'cs-602', why: '20 of 28 · absent Mon 30 Nov', pre: true },
  { id: 'graphs', label: 'Graph theory in DM', courseId: 'ma-601', why: 'Quiz 2: 5 of 10', pre: false },
  { id: 'lastmin', label: 'Last-minute study', why: 'Semester 4 dipped after a crammed mid-sem week', pre: false },
  { id: 'placement', label: 'Placement rounds eating study time', why: 'Razorpay assessment Thu 3 Dec, Goldman slot to book by Sat 5 Dec', pre: false },
];
