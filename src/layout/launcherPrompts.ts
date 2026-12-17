import type { LauncherConfig } from './KaiContext';

/**
 * Route defaults for the KAI Launcher's expanded box (Figma 45:264). Screens can override with
 * useKaiLauncher(). Longest matching prefix wins. Prompts are SAMPLE copy in the prototype's voice.
 */
// Get help carries four prompts; the declared tuple type allows two, so cast at the boundary
type Prompts = Omit<LauncherConfig, 'suggestions'> & { suggestions: string[] };
const defaults: { prefix: string; config: Prompts }[] = [
  { prefix: '/', config: { context: 'Home', suggestions: ['Which students need attention this week?', 'Summarize what changed since yesterday'] } },
  { prefix: '/courses', config: { context: 'About your courses', suggestions: ['Which course is falling behind the plan?', 'Draft a recap for this week’s sessions'] } },
  { prefix: '/attendance', config: { context: 'About Attendance', suggestions: ['Who is close to the 75% line?', 'Draft a note to students below 75%'] } },
  { prefix: '/timetable', config: { context: 'About your timetable', suggestions: ['When am I free this week?', 'What do I need to prep for tomorrow?'] } },
  { prefix: '/students', config: { context: 'About My Students', suggestions: ['Who needs a check-in this week?', 'Summarize at-risk students in Cognitive Psychology'] } },
  { prefix: '/activities', config: { context: 'About Student activities', suggestions: ['How many students are out right now?', 'Give me a summary of this week'] } },
  { prefix: '/exams', config: { context: 'About Exams', suggestions: ['Which papers are still pending?', 'Do any invigilation duties clash with my classes?'] } },
  { prefix: '/internal-exam', config: { context: 'About Internal exam', suggestions: ['Which courses still need marks?', 'Import marks from a photo of the sheet'] } },
  { prefix: '/interview', config: { context: 'About Interview', suggestions: ['Brief me on today’s applicants', 'Suggest questions for the next interview'] } },
  { prefix: '/thesis', config: { context: 'About Thesis Management', suggestions: ['Which reviews are overdue?', 'Summarize Priya N’s latest draft'] } },
  { prefix: '/payroll', config: { context: 'About Payroll', suggestions: ['Why did tax deducted change this month?', 'Which proofs are still due?'] } },
  { prefix: '/events', config: { context: 'About Events', suggestions: ['Which events fit my free slots?', 'What deadlines are coming up?'] } },
  { prefix: '/support/new', config: { context: 'About Get help', suggestions: ['Projector not working in room 204', 'Apply for duty leave', 'Reset my LMS password', 'Book a seminar hall'] } },
  { prefix: '/support', config: { context: 'About Service & Support', suggestions: ['What is the status of my open tickets?', 'Help me raise a ticket'] } },
];

const studentHome: LauncherConfig = { context: 'Home', suggestions: ['What should I do first today?', 'What’s due this week?'] };

const studentGetHelp: Prompts = {
  context: 'About Get help',
  suggestions: ['Bonafide certificate for a bank loan', 'Fan not working in my room', 'Fix my attendance for 12 Nov', 'Pay fees in instalments'],
};

export function launcherDefaultFor(pathname: string): LauncherConfig {
  if (pathname === '/student/support/new' || pathname.startsWith('/student/support/new/')) return studentGetHelp as LauncherConfig;
  // Student pages never fall back to the faculty Home prompts
  if (pathname === '/student' || pathname.startsWith('/student/')) return studentHome;
  const match = defaults.filter((d) => (d.prefix === '/' ? true : pathname === d.prefix || pathname.startsWith(d.prefix + '/'))).sort((a, b) => b.prefix.length - a.prefix.length)[0];
  return match.config as LauncherConfig;
}
