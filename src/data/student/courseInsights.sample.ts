/**
 * SAMPLE DATA · Student course › AI Insights tab.
 * KAI's read of one student's performance in one course: what is going well, where to improve and how.
 * Built from released marks, topic scores, attendance and LMS activity. Own data only; never ranks against classmates by name.
 */
import type { StudentCourse } from './courses.sample';
import { sem6 } from './results.sample';

export type InsightAction = 'practice' | 'tutor' | 'resources' | 'assignment' | 'quiz' | 'learning';

export type ImproveArea = {
  title: string;
  /** Topic score, % (undefined = not assessed yet) */
  pct?: number;
  evidence: string;
  why: string;
  steps: string[];
  /** Prefill for the course tutor */
  tutor: string;
  resource?: string;
};

export type Habit = { label: string; you: string; target: string; ok: boolean; tip: string };

export type NextStep = { title: string; meta: string; minutes: number; action: InsightAction };

export type StudentCourseInsight = {
  headline: string;
  summary: string;
  pace: 'ahead' | 'track' | 'catchup';
  paceBody: string;
  strengths: { title: string; pct: number; evidence: string }[];
  improve: ImproveArea[];
  habits: Habit[];
  nextSteps: NextStep[];
};

const DS: StudentCourseInsight = {
  headline: 'Strong on hands-on work, slipping on tree theory',
  summary:
    'Your assignments and lab record are well above the class average (90% each), so you understand how to build data structures. Your quiz scores have dropped from 80% to 50% over the last three quizzes, and every lost mark in Quiz 3 was on search trees. Fix BST deletion and B-tree splits before Quiz 4 on Thu 3 Dec and the end-sem on 27 Jan, and an A+ is still within reach.',
  pace: 'track',
  paceBody: 'You meet 3 of the 4 rules for challenge work. A first-attempt quiz score of 80% or more is the one missing.',
  strengths: [
    { title: 'Linked lists', pct: 88, evidence: 'Assignment 1: 18 of 20, class average 15.8' },
    { title: 'Tree traversals', pct: 82, evidence: 'Quiz 3, Q5: full marks · all 3 practice questions right' },
    { title: 'Stacks and queues', pct: 75, evidence: 'Quiz 2: 7.5 of 10, class average 6.9' },
  ],
  improve: [
    {
      title: 'B-tree insert and split',
      pct: 40,
      evidence: 'Quiz 3, Q3–4: 1 of 4 · practice on Sun 29 Nov: 1 of 3',
      why: 'Quiz 4 covers AVL and B-trees only, and B-trees carry about 8 marks in the end-sem.',
      steps: ['Re-read Week 7 notes, pages 3 to 5 (15 min)', 'Trace inserting 1 to 10 into an order-3 B-tree on paper', 'Do 5 practice questions on splits until you get 4 right'],
      tutor: 'Walk me through inserting 8 into a full order-3 B-tree node [5, 10], step by step.',
      resource: 'Week 7 notes · balanced trees',
    },
    {
      title: 'BST delete with two children',
      pct: 60,
      evidence: 'Quiz 3, Q1–2: 2 of 4 · practice on Tue 1 Dec: 2 of 4',
      why: 'You pick the right replacement node but forget to delete it from its old place. It is a step you skip, not a gap in understanding.',
      steps: ['Write the 3 delete cases as a checklist and keep it next to you', 'Redo Quiz 3, Q1–2 using the checklist', 'Ask on the forum if successor vs predecessor still feels unclear'],
      tutor: 'Check my BST delete steps for a node with two children. What do I usually miss?',
      resource: 'Week 6 notes · BST deletion',
    },
    {
      title: 'AVL rotations',
      evidence: 'Not assessed yet · you have not opened Lecture 14 slides',
      why: 'New this week and on Quiz 4. The left-right case is the one most of the class is asking about in the forum.',
      steps: ['Open Lecture 14 slides (32 pages, about 25 min)', 'Read Dr. Iyer’s answer in the “AVL rotations” forum thread', 'Trace 30, 10, 20 and 10, 20, 30, 25, 28 yourself'],
      tutor: 'Explain the four AVL rotation cases with one small example each.',
      resource: 'Lecture 14 slides · AVL trees',
    },
  ],
  habits: [
    { label: 'Attendance', you: '83% (25 of 30)', target: '75% minimum', ok: true, tip: 'Safe margin. You can miss at most 2 more classes this term.' },
    { label: 'First-attempt quiz score', you: '68%', target: '80% for challenge work', ok: false, tip: 'Do a 10-minute practice set the night before each quiz.' },
    { label: 'Work on time', you: '0 of last 3 missed', target: 'Miss at most 1', ok: true, tip: 'Assignment 2 is due Sun 6 Dec. Your checklist is 2 of 4 done.' },
    { label: 'Unit 4 reading', you: '2 lectures, 1 note set unread', target: 'All read before Quiz 4', ok: false, tip: 'About 40 minutes to catch up.' },
  ],
  nextSteps: [
    { title: 'Practise B-tree splits', meta: '5 questions · Unit 4 · picked from your Quiz 3 mistakes', minutes: 10, action: 'practice' },
    { title: 'Read Lecture 14 slides · AVL trees', meta: 'New · on Quiz 4', minutes: 25, action: 'resources' },
    { title: 'Finish Assignment 2 · Trees & searching', meta: 'Due Sun 6 Dec · 2 of 4 checklist items left', minutes: 60, action: 'assignment' },
    { title: 'Review Quiz 3 mistakes', meta: '3 questions to look at again', minutes: 10, action: 'quiz' },
  ],
};

const OS: StudentCourseInsight = {
  headline: 'Good grasp of the basics, losing marks on explanations',
  summary:
    'You got full marks on definitions (processes, threads, race conditions) but lost 4 of 6 marks on questions that ask you to explain an effect: why a condition causes deadlock, or how the time quantum changes response time. Answer the “so what” in every long question, and practise deadlock conditions before the end-sem.',
  pace: 'catchup',
  paceBody: 'Your quiz is 6 of 10 against a class average of 7.0. One focused week on Unit 3 closes the gap.',
  strengths: [
    { title: 'Processes and threads', pct: 100, evidence: 'Foundations quiz, Q1: 2 of 2' },
    { title: 'Race conditions', pct: 100, evidence: 'Foundations quiz, Q2: 2 of 2' },
  ],
  improve: [
    {
      title: 'Deadlock conditions',
      pct: 33,
      evidence: 'Foundations quiz, Q3: 1 of 3 · missed no pre-emption and circular wait',
      why: 'Deadlock is a full unit and usually a 10-mark question in the end-semester exam.',
      steps: ['Learn the four conditions as one list: mutual exclusion, hold and wait, no pre-emption, circular wait', 'For each, write one line on how breaking it prevents deadlock', 'Practise 5 questions on deadlock'],
      tutor: 'Quiz me on the four conditions for deadlock and how to prevent each.',
      resource: 'Week 6 notes',
    },
    {
      title: 'Scheduling and response time',
      pct: 33,
      evidence: 'Foundations quiz, Q4: 1 of 3 · right idea, effect on response time missing',
      why: 'The scheduler simulation assignment (due Fri 4 Dec) is marked on exactly this.',
      steps: ['Read Lecture 9 slides 12 to 15', 'Draw a Gantt chart for one Round Robin example with two quantum sizes', 'Say in one sentence what happens to response time'],
      tutor: 'Show me how changing the Round Robin time quantum affects response time with an example.',
      resource: 'Lecture 9 slides',
    },
  ],
  habits: [
    { label: 'Attendance', you: '71% (20 of 28)', target: '75% minimum', ok: false, tip: 'Attend the next 4 classes to get back above 75%.' },
    { label: 'Work on time', you: '0 of last 3 missed', target: 'Miss at most 1', ok: true, tip: 'Scheduler simulation is due Fri 4 Dec. Gantt charts are still to do.' },
    { label: 'Long answers', you: 'Effect missing in 2 of 2', target: 'State the effect every time', ok: false, tip: 'End each long answer with “This means…”.' },
  ],
  nextSteps: [
    { title: 'Practise deadlock conditions', meta: '5 questions · from your quiz mistakes', minutes: 10, action: 'practice' },
    { title: 'Ask the tutor about response time', meta: 'Round Robin with two quantum sizes', minutes: 10, action: 'tutor' },
    { title: 'Finish the scheduler simulation', meta: 'Due Fri 4 Dec · Gantt charts left', minutes: 90, action: 'assignment' },
  ],
};

/** Insights for courses without a hand-written read: built from the course’s units, quiz score and attendance. */
function generic(c: StudentCourse): StudentCourseInsight {
  const row = sem6.find((r) => r.id === c.id);
  const score = row ? Number(row.score.split('/')[0]) * 10 : 75;
  const att = Math.round((c.attended / c.held) * 100);
  const done = c.units.filter((u) => u.status === 'done');
  const now = c.units.find((u) => u.status === 'progress') ?? c.units[0];
  const later = c.units.find((u) => u.status === 'todo');
  const open = c.assignments.find((a) => a.state === 'open');
  return {
    headline: score >= 80 ? `Steady and above the class average in ${c.title}` : `Close to the class average in ${c.title}`,
    summary: `You scored ${score}% on the foundations quiz, against a class average of 70%. ${done.length} of ${c.units.length} units are done. Your next marks come from ${now.title}${open ? ` and ${open.title}` : ''}, so that is where an hour this week helps most.`,
    pace: score >= 80 && att >= 80 ? 'track' : 'catchup',
    paceBody: att < 75 ? `Attendance is ${att}%, below the 75% minimum. That matters more than marks right now.` : 'No flags. Keep the same rhythm through the end-sem.',
    strengths: done.slice(0, 2).map((u, i) => ({ title: u.title, pct: Math.min(95, score + 5 - i * 5), evidence: `Unit ${c.units.indexOf(u) + 1} · foundations quiz and practice` })),
    improve: [
      {
        title: now.title,
        pct: Math.max(45, score - 20),
        evidence: `Current unit · ${c.syllabus}% of the syllabus covered so far`,
        why: 'This unit is in the end-semester exam and the next quiz.',
        steps: ['Catch up on this week’s lecture notes', 'Do a 5-question practice set', 'Bring one question to the next class or the forum'],
        tutor: `Explain the key ideas of ${now.title} and quiz me on them.`,
      },
      ...(later
        ? [
            {
              title: later.title,
              evidence: 'Not started yet',
              why: 'Starts after the current unit. Skimming the outline now makes the first lecture easier.',
              steps: ['Read the unit outline (5 min)', 'Note 2 terms you do not know yet'],
              tutor: `Give me a 5-minute preview of ${later.title}.`,
            },
          ]
        : []),
    ],
    habits: [
      { label: 'Attendance', you: `${att}% (${c.attended} of ${c.held})`, target: '75% minimum', ok: att >= 75, tip: att >= 75 ? 'Safe margin.' : 'Attend every class until you are back above 75%.' },
      { label: 'Work on time', you: '0 of last 3 missed', target: 'Miss at most 1', ok: true, tip: open ? `${open.title}: ${open.meta}` : 'Nothing open right now.' },
    ],
    nextSteps: [
      { title: `Practise ${now.title}`, meta: '5 questions · current unit', minutes: 10, action: 'practice' },
      ...(open ? [{ title: `Finish ${open.title}`, meta: open.meta.split(' · ')[0], minutes: 60, action: 'assignment' as const }] : []),
      { title: 'Ask the course tutor', meta: `Anything from ${now.title}`, minutes: 10, action: 'tutor' },
    ],
  };
}

const BY_ID: Record<string, StudentCourseInsight> = { 'cs-601': DS, 'cs-602': OS };
export const insightFor = (c: StudentCourse): StudentCourseInsight => BY_ID[c.id] ?? generic(c);

/** Grade points on the 10-point scale for a course percentage. */
export const gradeFor = (pct: number) =>
  pct >= 90 ? { g: 'O', p: 10 } : pct >= 80 ? { g: 'A+', p: 9 } : pct >= 70 ? { g: 'A', p: 8 } : pct >= 60 ? { g: 'B+', p: 7 } : pct >= 50 ? { g: 'B', p: 6 } : pct >= 40 ? { g: 'C', p: 5 } : { g: 'F', p: 0 };
