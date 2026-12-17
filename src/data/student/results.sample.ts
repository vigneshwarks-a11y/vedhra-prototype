/**
 * SAMPLE DATA · Student Results (S07 177:3832 · S07.1 Explain my marks 177:4192 · S07.2 Recheck request 190:12561).
 * CGPA 8.80 over 84 credits; S1 8.41 · S2 8.65 · S3 8.94 · S4 8.76 · S5 9.25 (DESIGN §13).
 */
export const cgpa = 8.8;
export const creditsEarned = 84;
export const sem6Credits = 21;
export const sgpaBySemester = [
  { sem: 'S1', value: 8.41 },
  { sem: 'S2', value: 8.65 },
  { sem: 'S3', value: 8.94 },
  { sem: 'S4', value: 8.76 },
  { sem: 'S5', value: 9.25 },
];

/** CGPA if Semester 6 ends at `sgpa` (credit-weighted). 9.0 → 8.84. */
export const whatIfCgpa = (sgpa: number) => (cgpa * creditsEarned + sgpa * sem6Credits) / (creditsEarned + sem6Credits);

export type Sem6Row = { id: string; title: string; code: string; credits: number; score: string; assessment: string; pending: number; explain?: boolean; lecturer: string };
export const sem6: Sem6Row[] = [
  { id: 'cs-601', title: 'Data Structures', code: 'CS-601', credits: 4, score: '8 / 10', assessment: 'Foundations quiz', pending: 3, lecturer: 'Dr. Meera Iyer' },
  { id: 'cs-602', title: 'Operating Systems', code: 'CS-602', credits: 4, score: '6 / 10', assessment: 'Foundations quiz', pending: 3, explain: true, lecturer: 'Prof. Rahul Desai' },
  { id: 'cs-603', title: 'Database Management Systems', code: 'CS-603', credits: 4, score: '8 / 10', assessment: 'Foundations quiz', pending: 3, lecturer: 'Dr. Kavita Menon' },
  { id: 'cs-604', title: 'Computer Networks', code: 'CS-604', credits: 3, score: '8 / 10', assessment: 'Foundations quiz', pending: 3, lecturer: 'Prof. Rahul Desai' },
  { id: 'cs-605', title: 'Software Engineering', code: 'CS-605', credits: 3, score: '8 / 10', assessment: 'Foundations quiz', pending: 3, lecturer: 'Prof. Anil Shah' },
  { id: 'ma-601', title: 'Discrete Mathematics', code: 'MA-601', credits: 3, score: '8 / 10', assessment: 'Foundations quiz', pending: 3, lecturer: 'Dr. Nandini Rao' },
];
export const pendingAssessments = ['Mid-sem exam', 'Assignment 2', 'End-semester exam'];

export const gradeScale: [string, string, string][] = [
  ['O', '10', '90 and above'],
  ['A+', '9', '80 to 89'],
  ['A', '8', '70 to 79'],
  ['B+', '7', '60 to 69'],
  ['B', '6', '50 to 59'],
  ['C', '5', '40 to 49'],
  ['F', '0', 'Below 40'],
];

export type QuizQuestion = { no: string; text: string; got: number; of: number; note: string; kai?: boolean };
export const osQuiz: QuizQuestion[] = [
  { no: 'Q1', text: 'Define a process and a thread', got: 2, of: 2, note: 'Full marks.' },
  { no: 'Q2', text: 'What is a race condition?', got: 2, of: 2, note: 'Full marks.' },
  { no: 'Q3', text: 'Explain the four conditions for deadlock', got: 1, of: 3, note: 'You listed mutual exclusion and hold-and-wait, but missed no pre-emption and circular wait.', kai: true },
  { no: 'Q4', text: 'Why does Round Robin need a time quantum?', got: 1, of: 3, note: 'Correct idea, but the rubric asks for the effect on response time.', kai: true },
];
export const reviseTopics = [
  { title: 'Deadlock conditions', meta: 'Week 6 notes · p.4' },
  { title: 'Scheduling and response time', meta: 'Lecture 9 slides · 12 to 15' },
];
export const recheckMessage =
  'Could you look at Q4 again? I described why Round Robin needs a time quantum and touched on waiting time. I’d like to understand what I missed. Thanks, Arjun';

/* ───────────── Next-semester goal (Results › Goal for Semester 7) ───────────── */

/** Semester 6 SGPA KAI assumes when projecting (current pace from graded work). */
export const sem6Projected = 9.0;
export const nextSem = { label: 'Semester 7', term: 'Jan – May 2027', credits: 21 };

/** `fit`: how well past results predict this course (higher = KAI expects an easier O). */
export type NextCourse = { code: string; title: string; credits: number; fit: number; why: string };
export const sem7Courses: NextCourse[] = [
  { code: 'CS-701', title: 'Machine Learning', credits: 4, fit: 0.9, why: 'Builds on Discrete Maths and DS, where you score highest' },
  { code: 'CS-702', title: 'Compiler Design', credits: 4, fit: 0.6, why: 'Theory-heavy long answers, like OS where you lost marks' },
  { code: 'CS-703', title: 'Computer Architecture', credits: 3, fit: 0.7, why: 'Numericals suit you; diagrams carry marks' },
  { code: 'CS-704', title: 'Cloud Computing (elective)', credits: 3, fit: 0.85, why: 'Lab-based, and your lab marks average 90%' },
  { code: 'HS-701', title: 'Professional Ethics', credits: 3, fit: 0.8, why: 'Short essays and a case study' },
  { code: 'CS-791', title: 'Mini project', credits: 4, fit: 0.95, why: 'Hands-on work is your strongest area' },
];

export const GOAL_OPTIONS = ['8.8', '9.0', '9.25', '9.5', '9.75'] as const;
export type GoalSgpa = (typeof GOAL_OPTIONS)[number];

export const GOAL_FOCUS = ['Better long answers', 'Steady quiz scores', 'Attendance above 85%', 'Placement prep alongside', 'Less last-minute study'] as const;
export type GoalFocus = (typeof GOAL_FOCUS)[number];

const POINTS: Record<string, number> = { O: 10, 'A+': 9, A: 8 };

/** Spread a target SGPA over Semester 7 courses: start every course one grade below, then lift the best-fit courses first. */
export function gradeMix(target: number) {
  const base = target > 9 ? 'A+' : 'A';
  const up = target > 9 ? 'O' : 'A+';
  const mix = sem7Courses.map((c) => ({ ...c, grade: base }));
  const sgpa = () => mix.reduce((n, c) => n + POINTS[c.grade] * c.credits, 0) / nextSem.credits;
  const order = [...mix].sort((a, b) => b.fit - a.fit);
  for (const c of order) {
    if (sgpa() >= target - 1e-9) break;
    c.grade = up;
  }
  return { mix, sgpa: sgpa() };
}

export const cgpaAfter = (sem7: number) => {
  const after6 = (cgpa * creditsEarned + sem6Projected * sem6Credits) / (creditsEarned + sem6Credits);
  const c6 = creditsEarned + sem6Credits;
  return { after6, after7: (after6 * c6 + sem7 * nextSem.credits) / (c6 + nextSem.credits) };
};

export function feasibility(target: number) {
  const best = Math.max(...sgpaBySemester.map((x) => x.value));
  if (target <= best) return { label: 'Within reach', tone: 'success' as const, body: `You have done this before: ${best.toFixed(2)} in Semester 5.` };
  if (target - best <= 0.3) return { label: 'Stretch, but realistic', tone: 'info' as const, body: `${(target - best).toFixed(2)} above your best (${best.toFixed(2)} in Semester 5). Needs O grades in your strongest courses.` };
  return { label: 'Ambitious', tone: 'warning' as const, body: `${(target - best).toFixed(2)} above your best so far. Possible, but it needs O in almost every course.` };
}

/** What KAI learned from five semesters of results. */
export const goalLessons = [
  { title: 'Your best term had a steady rhythm', body: 'Semester 5 (9.25): no assignment submitted late, and you practised before every quiz.' },
  { title: 'Theory answers cost you marks', body: 'In OS this term you lost 4 of 6 marks on “explain the effect” questions. Compiler Design will ask many of these.' },
  { title: 'Dips follow a heavy first month', body: 'Semester 4 dropped to 8.76 after mid-sem scores fell in 3 courses. The first 6 weeks set the term.' },
];

export type GoalPhase = { when: string; title: string; steps: string[]; check: string };
export function goalPhases(target: number, focus: GoalFocus[]): GoalPhase[] {
  const o = gradeMix(target).mix.filter((c) => c.grade === 'O').map((c) => c.title.replace(' (elective)', ''));
  const has = (f: GoalFocus) => focus.includes(f);
  return [
    {
      when: 'Now to 4 Jan',
      title: 'Close out Semester 6 strong',
      steps: [
        'Finish Semester 6 at 9.0 or more: fix B-tree and deadlock topics before the end-sem',
        'Skim the Semester 7 syllabi for Compiler Design and Machine Learning (1 hour each)',
        has('Placement prep alongside') ? 'Block 3 hours a week for placement prep so it doesn’t eat into study time' : 'Set up a weekly study plan with KAI before term starts',
      ],
      check: `Semester 6 SGPA of ${sem6Projected.toFixed(1)}+`,
    },
    {
      when: 'Weeks 1 to 6',
      title: 'Win the first month',
      steps: [
        'Read each lecture’s slides the same day (20 min)',
        has('Steady quiz scores') ? 'A 10-minute KAI practice set the night before every quiz' : 'Practise before every quiz, as you did in Semester 5',
        has('Better long answers') ? 'Write one long answer a week in Compiler Design and ask KAI to mark it against the rubric' : 'Ask on the forum within 2 days when a topic is unclear',
      ],
      check: '80%+ on every quiz and first assignment',
    },
    {
      when: 'Weeks 7 to 8',
      title: 'Mid-semester exams',
      steps: ['Start revision 10 days before, one course per day', 'Do one past paper per course under time', `Aim for O-level scores (90%+) in ${o.length ? o.join(', ') : 'your strongest courses'}`],
      check: '85%+ average across mid-sems',
    },
    {
      when: 'Weeks 9 to 14',
      title: 'Keep the gains',
      steps: [
        'Review mid-sem mistakes with KAI in the first week back',
        'Submit the mini project milestones on time (it carries 4 credits)',
        has('Attendance above 85%') ? 'Keep attendance above 85% in every course' : 'Keep attendance above 75% in every course',
      ],
      check: 'No missed submissions · attendance safe',
    },
    {
      when: 'Weeks 15 to 17',
      title: 'End-semester exams',
      steps: [has('Less last-minute study') ? 'Revision plan from week 13, not the last week' : 'Revision plan from week 14', 'Two full past papers for each theory course', 'Sleep before every exam; no new topics the night before'],
      check: `SGPA ${target.toFixed(2)}`,
    },
  ];
}
