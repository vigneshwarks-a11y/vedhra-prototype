/** Page-specific “Suggested for this page” questions for the Ask KAI opening state. Longest prefix wins; each has an answer in moduleAnswers.sample.ts. */
type Row = { prefix: string; exact?: boolean; q: [string, string, string, string] };

const STUDENT: Row[] = [
  { prefix: '/student/notifications', q: ['What needs my attention first?', 'Summarise what I missed yesterday', 'Which notifications are about deadlines?', 'Mark the routine ones as read'] },
  { prefix: '/student', exact: true, q: ['What’s due this week?', 'What classes do I have today?', 'Am I on track this term?', 'What do I need for a CGPA of 9?'] },
  { prefix: '/student/courses', q: ['What’s due next in Data Structures?', 'Summarise Unit 4 of Data Structures', 'Which lectures haven’t I watched?', 'Make me a revision plan for Quiz 2'] },
  { prefix: '/student/attendance', q: ['Can I miss Friday’s Operating Systems class?', 'How many classes do I need to reach 75%?', 'Why was I marked absent on 30 Nov?', 'Apply for leave on Mon 7 Dec'] },
  { prefix: '/student/exams', q: ['When is my next exam?', 'Is my hall ticket ready?', 'Which exams am I not registered for?', 'Make a study plan for end-sems'] },
  { prefix: '/student/results', q: ['Why did my SGPA change?', 'What’s my best subject?', 'What do I need in end-sems for an A in Data Structures?', 'Explain my Data Structures grade'] },
  { prefix: '/student/fees', q: ['How much do I owe and by when?', 'Can I pay in instalments?', 'Download my last receipt', 'Is my scholarship applied?'] },
  { prefix: '/student/support/new', q: ['Bonafide certificate for a bank loan', 'Fan not working in my room', 'Fix my attendance for 12 Nov', 'Pay fees in instalments'] },
  { prefix: '/student/placements', q: ['Which drives am I eligible for?', 'How can I improve my resume score?', 'Book a mock interview', 'What’s my placement readiness?'] },
  { prefix: '/student/career', q: ['Which drives am I eligible for?', 'How can I improve my resume score?', 'Book a mock interview', 'What’s my placement readiness?'] },
  { prefix: '/student/resume', q: ['Which drives am I eligible for?', 'How can I improve my resume score?', 'Book a mock interview', 'What’s my placement readiness?'] },
];

const FACULTY: Row[] = [
  { prefix: '/notifications', q: ['What needs my attention first?', 'Summarise what I missed yesterday', 'Which notifications are about deadlines?', 'Mark the routine ones as read'] },
  { prefix: '/', exact: true, q: ['What’s on my plate today?', 'Which students need attention?', 'What’s overdue?', 'Any clashes this week?'] },
  { prefix: '/courses', q: ['Which course is behind the syllabus?', 'Draft a notice for PSY-301', 'Who hasn’t submitted Assignment 2?', 'Make a quiz on Unit 4'] },
  { prefix: '/attendance', q: ['Which classes haven’t I marked?', 'Who’s below 75% in Cognitive Psychology?', 'Draft a warning to students below 75%', 'Mark today’s 11:00 class'] },
  ...['/approvals', '/attendance/leave', '/class-swaps', '/exams/papers'].map((prefix): Row => ({
    prefix,
    q: ['What’s waiting for me?', 'Any leave requests clashing with exams?', 'Which class swaps are routine?', 'Why was my question paper sent back?'],
  })),
  ...['/exams/evaluation', '/exams/evaluation-assist', '/internal-exam'].map((prefix): Row => ({
    prefix,
    q: ['How many scripts are left?', 'Show answers that differ from the rubric', 'Draft feedback for low scorers', 'When is marks entry due?'],
  })),
  { prefix: '/lesson-planner', q: ['Plan a 45-minute lesson on Merge Sort', 'Add a worked example to this plan', 'Write an exit question', 'Turn this plan into slides'] },
  { prefix: '/placements', q: ['Which mentees are below cutoff?', 'Whose weekly logs are overdue?', 'Prepare me for Kavya’s mock interview', 'Who hasn’t registered?'] },
  { prefix: '/support/new', q: ['Projector not working in room 204', 'Apply for duty leave', 'Reset my LMS password', 'Book a seminar hall'] },
];

/** Exactly four questions for this page, or [] when the page has none (caller falls back to the module starters). */
export function suggestedFor(student: boolean, path: string): string[] {
  const hit = (student ? STUDENT : FACULTY).filter((r) => (r.exact ? path === r.prefix : path === r.prefix || path.startsWith(r.prefix + '/'))).sort((a, b) => b.prefix.length - a.prefix.length)[0];
  return hit ? [...hit.q] : [];
}
