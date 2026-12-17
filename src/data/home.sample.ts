/**
 * SAMPLE DATA for F01 Home in its three semester phases and two tabs.
 * Figma: Teaching 85:6021 / Campus & you 85:6568 · Setup 90:6686 / 90:7110 · Closure 90:7419 / 90:7831.
 * Not real records. Copy follows the faculty HTML prototype, including its 12-hour times. Campus and event dates are set around the sample today, Tue 24 Nov 2026.
 */
import type { BadgeTone } from '@/components/primitives';
import type { IconName } from '@/components/Icon';
import type { Phase } from '@/layout/PortalContext';

export type Tone = 'info' | 'success' | 'warning';

/* ─────────────────────────── Shared header ─────────────────────────── */

export type HomeStat = { label: string; value: string; meta: string };

export type HomeHeader = {
  overline: string;
  greeting: string;
  subtitle: string;
  /** Label of the first tab (Figma: "Teaching", "Setup", "Closure") */
  tabLabel: string;
  stats: HomeStat[];
};

export const homeHeader: Record<Phase, HomeHeader> = {
  teaching: {
    overline: 'Week 6 · Teaching in progress',
    greeting: 'Good to see you, Mallika.',
    subtitle: 'Teaching, reviews and follow-ups for today, all in one place.',
    tabLabel: 'Teaching',
    stats: [
      { label: 'Academic courses', value: '3', meta: 'Active · Week 6' },
      { label: 'Faculty attendance', value: '96%', meta: 'On track this term' },
      { label: 'Total students', value: '230', meta: '8 on watchlist' },
      { label: 'Profile completion', value: '92%', meta: '1 item left' },
    ],
  },
  setup: {
    overline: 'Semester setup · Classes begin soon',
    greeting: 'Welcome back, Mallika.',
    subtitle: 'Classes begin soon. Complete your course setup.',
    tabLabel: 'Setup',
    stats: [
      { label: 'Academic courses', value: '3', meta: 'Assigned this term' },
      { label: 'Faculty attendance', value: '100%', meta: 'Term begins fresh' },
      { label: 'Total students', value: '230', meta: 'Across 3 courses' },
      { label: 'Profile completion', value: '85%', meta: '3 items left' },
    ],
  },
  closure: {
    overline: 'Semester closure week',
    greeting: 'Final stretch, Mallika.',
    subtitle: 'Final reviews, attendance lock, and marks submission this week.',
    tabLabel: 'Closure',
    stats: [
      { label: 'Academic courses', value: '3', meta: 'Closure in progress' },
      { label: 'Faculty attendance', value: '94%', meta: 'Final term tally' },
      { label: 'Total students', value: '230', meta: '3 awaiting decision' },
      { label: 'Profile completion', value: '92%', meta: 'Update before review' },
    ],
  },
};

/* ─────────────────────────── Today ─────────────────────────── */

export type TodayItem = {
  id: string;
  time: string;
  title: string;
  place: string;
  bar: Tone;
  tag?: { label: string; tone: BadgeTone };
  prep?: { label: string; prompt: string };
};

export const todayDate = 'Tue 24 Nov';

export const todayItems: Record<Phase, TodayItem[]> = {
  teaching: [
    { id: 'cog', time: '9:00 AM', title: 'Cognitive Psychology', place: '@ Room 201', bar: 'info', tag: { label: 'NOW', tone: 'danger' }, prep: { label: 'Prep brief ready', prompt: 'Show my prep brief for Cognitive Psychology at 9:00 AM' } },
    { id: 'env', time: '11:00 AM', title: 'Environmental Psychology', place: '@ Lab 3B', bar: 'success', prep: { label: '3 doubts to cover', prompt: 'Which 3 doubts should I cover in Environmental Psychology today?' } },
    { id: 'mentor', time: '3:00 PM', title: 'Mentorship · Group 4', place: '@ Cabin 12', bar: 'warning' },
    { id: 'dept', time: '4:00 PM', title: 'Department meeting', place: '@ Conf Room A', bar: 'info' },
  ],
  setup: [
    { id: 'outline', time: '10:00 AM', title: 'Course outline review', place: '@ Cabin 12', bar: 'warning', tag: { label: 'PREP', tone: 'warning' } },
    { id: 'brief', time: '11:30 AM', title: 'Department briefing', place: '@ Conf Room A', bar: 'info' },
    { id: 'lms', time: '2:00 PM', title: 'LMS onboarding session', place: '@ Online · Zoom', bar: 'info' },
    { id: 'advisees', time: '4:00 PM', title: 'Meet new advisees', place: '@ Cabin 12', bar: 'info' },
  ],
  closure: [
    { id: 'invig', time: '9:30 AM', title: 'Invigilation · Sem 5 ECE', place: '@ Hall B', bar: 'warning', tag: { label: 'DUTY', tone: 'warning' } },
    { id: 'moderation', time: '12:00 PM', title: 'Marks moderation', place: '@ Conf Room A', bar: 'info' },
    { id: 'viva', time: '3:00 PM', title: 'Viva · Thesis batch A', place: '@ Cabin 12', bar: 'info' },
    { id: 'handover', time: '5:00 PM', title: 'Closure handover meeting', place: '@ Dept office', bar: 'info' },
  ],
};

/** Where a Today item opens (invigilation duty → the request, others → day view) */
export const todayLink: Record<string, string> = { invig: '/exams/invigilation', viva: '/thesis' };

/* ─────────────────────────── Teaching phase ─────────────────────────── */

export type WorkbenchCourse = {
  id: string;
  title: string;
  meta: string;
  onTrack: string;
  /** syllabus progress 0–100 */
  progress: number;
  tone: Tone;
  icon: 'brain' | 'idea' | 'quiz';
  badges: { label: string; tone: BadgeTone }[];
  kaiNote?: string;
  action: { label: string; to: string };
};

export const workbenchCourses: WorkbenchCourse[] = [
  {
    id: 'psy-301',
    title: 'Cognitive Psychology',
    meta: 'Week 6 · Module 3 · 120 students',
    onTrack: '1/2 on track',
    progress: 50,
    tone: 'info',
    icon: 'brain',
    badges: [
      { label: 'Attendance: 82% avg', tone: 'success' },
      { label: 'At risk: 6 students', tone: 'danger' },
    ],
    kaiNote: 'Rubric scores drafted for 12 submissions · ready to review',
    action: { label: 'Review submissions →', to: '/exams/evaluation' },
  },
  {
    id: 'psy-512',
    title: 'Environmental Psychology',
    meta: 'Week 6 · Module 2 · 24 students',
    onTrack: '1/2 on track',
    progress: 50,
    tone: 'success',
    icon: 'idea',
    badges: [
      { label: 'Attendance: Pending yesterday', tone: 'warning' },
      { label: 'At risk: 0 students', tone: 'success' },
    ],
    action: { label: 'Mark attendance →', to: '/attendance/mark' },
  },
  {
    id: 'psy-503',
    title: 'Research Methods',
    meta: 'Week 6 · Module 3 · 86 students',
    onTrack: '1/2 on track',
    progress: 50,
    tone: 'warning',
    icon: 'quiz',
    badges: [
      { label: 'Attendance: 88% avg', tone: 'success' },
      { label: 'At risk: 2 students', tone: 'warning' },
    ],
    action: { label: 'Open course →', to: '/courses/psy-503' },
  },
];

export type AttentionItem = {
  id: string;
  title: string;
  meta: string;
  badges: { label: string; tone: BadgeTone }[];
  to: string;
};

export const attentionItems: AttentionItem[] = [
  { id: 'attendance', title: 'Mark pending attendance', meta: 'Env. Psychology · yesterday', badges: [{ label: 'Now', tone: 'warning' }], to: '/attendance/mark' },
  { id: 'a2', title: 'Review Assignment 2', meta: '12 submissions · due Friday', badges: [{ label: 'Scores drafted', tone: 'ai' }, { label: '12', tone: 'warning' }], to: '/exams/evaluation' },
  { id: 'atrisk', title: 'Message at-risk students', meta: '6 below 75% in Cognitive', badges: [{ label: '6 drafts', tone: 'ai' }, { label: '6', tone: 'danger' }], to: '/students/psy-301/message' },
  { id: 'aarav', title: 'Aarav Mehta', meta: 'Cognitive · attendance 64%', badges: [{ label: 'Low att.', tone: 'danger' }], to: '/students/psy-301/psy23-014' },
  { id: 'niharika', title: 'Niharika S', meta: 'Cognitive · 2 missed submissions', badges: [{ label: 'Late', tone: 'warning' }], to: '/students/psy-301/psy23-031' },
  { id: 'priya', title: 'Priya N', meta: 'Thesis · review 8 days overdue', badges: [{ label: 'Pre-read ready', tone: 'ai' }, { label: 'Overdue', tone: 'danger' }], to: '/thesis' },
];

export const midTerm = { days: 4, label: 'days to IA-1 grading lock', range: '24–28 Nov' };

export const workingMemoryInsight = {
  title: '11 students are stuck on working memory',
  body: 'This week’s questions in Cognitive Psychology cluster around Baddeley’s model. A 10-minute recap on Wednesday would answer most of them.',
  source: 'from Ask-this-course questions',
  draft:
    'Recap: Baddeley’s model of working memory (10 min, Wednesday)\n\n1. Why a "working" memory: short-term memory as a workspace, not a store.\n2. The four parts: phonological loop, visuospatial sketchpad, central executive, episodic buffer.\n3. Worked example: holding a phone number while reading a map.\n4. The 3 questions asked most this week, answered in one line each.\n5. Two-minute check: which component is overloaded in dual-task interference?',
  draftSource: 'Drafted by KAI from 11 Ask-this-course questions and your Module 3 slides',
};

export type QuickAction = { id: string; label: string; to: string; icon?: IconName; tone?: Tone };

export const quickActions: Record<Phase, QuickAction[]> = {
  teaching: [
    { id: 'mark', label: 'Mark attendance', icon: 'check', tone: 'success', to: '/attendance/mark' },
    { id: 'review', label: 'Review submissions', icon: 'edit', tone: 'info', to: '/exams/evaluation' },
    { id: 'message', label: 'Message class', icon: 'message', tone: 'info', to: '/students/psy-301/message' },
    { id: 'ticket', label: 'Raise a ticket', icon: 'support', tone: 'warning', to: '/support' },
  ],
  setup: [
    { id: 'outline', label: 'Upload course outline', to: '/courses/psy-512/sessions/1/prepare/upload' },
    { id: 'students', label: 'View student list', to: '/students' },
    { id: 'material', label: 'Upload material', to: '/courses/psy-301/sessions/1/prepare/upload' },
    { id: 'ticket', label: 'Raise a ticket', to: '/support' },
  ],
  closure: [
    { id: 'lock', label: 'Lock attendance', to: '/attendance' },
    { id: 'marks', label: 'Upload marks', to: '/internal-exam' },
    { id: 'duties', label: 'View exam duties', to: '/exams/invigilation' },
    { id: 'ticket', label: 'Raise a ticket', to: '/support' },
  ],
};

/* ─────────────────────────── Setup and Closure: checklists ─────────────────────────── */

/** What a "Draft with KAI" button on a checklist item makes (see HomeDrafts.tsx). */
export type DraftKind = 'week1' | 'welcome' | 'scores' | 'outcome';

export type ChecklistItem = {
  id: string;
  title: string;
  meta?: string;
  done: boolean;
  /** Where the item's work happens */
  to: string;
  draft?: { kind: DraftKind; label: string };
};

export const checklist: Record<'setup' | 'closure', { title: string; link: { label: string; to: string }; items: ChecklistItem[] }> = {
  setup: {
    title: 'Course Setup Checklist',
    link: { label: 'View all →', to: '/courses' },
    items: [
      { id: 'confirm', title: 'Confirm assigned courses', meta: '3 courses · this term', done: true, to: '/courses' },
      { id: 'timetable', title: 'Review timetable', meta: 'Week view', done: true, to: '/timetable' },
      { id: 'outline', title: 'Upload course outline', meta: '1 of 3 pending', done: false, to: '/courses/psy-512/sessions/1/prepare/upload' },
      { id: 'week1', title: 'Upload Week 1 material', meta: 'Env. Psychology', done: false, to: '/courses/psy-512/sessions/1/prepare/upload', draft: { kind: 'week1', label: 'Draft with KAI' } },
      { id: 'welcome', title: 'Send welcome message', meta: 'Suggested', done: false, to: '/students/psy-301/message', draft: { kind: 'welcome', label: 'Draft with KAI' } },
      { id: 'plan', title: 'Add assessment plan', meta: 'Awaiting dept review', done: false, to: '/timetable/plan' },
    ],
  },
  closure: {
    title: 'Closure Checklist',
    link: { label: 'Open closure flow →', to: '/attendance' },
    items: [
      { id: 'reconcile', title: 'Reconcile attendance', meta: '14 sessions checked', done: true, to: '/attendance/history' },
      { id: 'lock', title: 'Lock attendance', meta: 'Due in 2 days', done: false, to: '/attendance' },
      { id: 'grade', title: 'Grade pending submissions', meta: '8 submissions', done: false, to: '/exams/evaluation', draft: { kind: 'scores', label: 'Draft scores with KAI' } },
      { id: 'marks', title: 'Upload internal marks', meta: '1 of 3 courses pending', done: false, to: '/internal-exam' },
      { id: 'outcome', title: 'Submit course outcome report', meta: 'Template in LMS', done: false, to: '/courses/psy-301', draft: { kind: 'outcome', label: 'Draft with KAI' } },
      { id: 'borderline', title: 'Decide on borderline students', meta: '3 students', done: false, to: '/students/psy-301' },
    ],
  },
};

/* Setup / Closure workbench: status badges per course */
export type StatusCourse = {
  id: string;
  title: string;
  onTrack: string;
  meta: string;
  badges: { label: string; tone: BadgeTone }[];
  action: { label: string; to: string };
};

export const statusWorkbench: Record<'setup' | 'closure', StatusCourse[]> = {
  setup: [
    {
      id: 'psy-301',
      title: 'Cognitive Psychology',
      onTrack: '2/3 on track',
      meta: 'BA Psy · Sem 3 · 120 students',
      badges: [
        { label: 'Outline: Published', tone: 'success' },
        { label: 'Material: Week 1 ready', tone: 'success' },
        { label: 'Assessment plan: Draft', tone: 'warning' },
      ],
      action: { label: 'Complete setup', to: '/timetable/plan' },
    },
    {
      id: 'psy-512',
      title: 'Environmental Psychology',
      onTrack: '1/3 on track',
      meta: 'B.Tech ECE · Sem 5 · 24 students',
      badges: [
        { label: 'Outline: Pending', tone: 'warning' },
        { label: 'Material: Not uploaded', tone: 'danger' },
        { label: 'Assessment plan: Approved', tone: 'success' },
      ],
      action: { label: 'Upload material', to: '/courses/psy-512/sessions/1/prepare/upload' },
    },
    {
      id: 'psy-503',
      title: 'Research Methods',
      onTrack: '3/3 on track',
      meta: 'BA Psy · Sem 5 · 86 students',
      badges: [
        { label: 'Outline: Published', tone: 'success' },
        { label: 'Material: Week 1+2 ready', tone: 'success' },
        { label: 'Assessment plan: Approved', tone: 'success' },
      ],
      action: { label: 'Open course', to: '/courses/psy-503' },
    },
  ],
  closure: [
    {
      id: 'psy-301',
      title: 'Cognitive Psychology',
      onTrack: '0/2 on track',
      meta: '120 students · End of Sem 3',
      badges: [
        { label: 'Attendance lock: Pending', tone: 'warning' },
        { label: 'Marks upload: 0 of 120', tone: 'danger' },
      ],
      action: { label: 'Complete closure', to: '/attendance' },
    },
    {
      id: 'psy-512',
      title: 'Environmental Psychology',
      onTrack: '2/2 on track',
      meta: '24 students · End of Sem 5',
      badges: [
        { label: 'Attendance lock: Done', tone: 'success' },
        { label: 'Marks upload: 24 of 24', tone: 'success' },
      ],
      action: { label: 'View summary', to: '/courses/psy-512' },
    },
    {
      id: 'psy-503',
      title: 'Research Methods',
      onTrack: '1/2 on track',
      meta: '86 students · End of Sem 5',
      badges: [
        { label: 'Attendance lock: Done', tone: 'success' },
        { label: 'Marks upload: 78 of 86', tone: 'warning' },
      ],
      action: { label: 'Upload remaining', to: '/internal-exam/psy-503' },
    },
  ],
};

export const countdown: Record<'setup' | 'closure', { overline: string; days: number; label: string; range: string; action: string }> = {
  setup: { overline: 'Semester setup', days: 5, label: 'days to first class', range: '1–5 Aug', action: 'Complete setup' },
  closure: { overline: 'Semester closure', days: 2, label: 'days to attendance lock', range: '18–28 May', action: 'Complete closure' },
};

export const phaseInsight = {
  setup: {
    source: 'from the PSY-512 outline and your setup checklist',
    title: 'Week 1 material for Environmental Psychology is missing',
    body: 'KAI can read your PSY-512 outline and draft a Week 1 lecture outline, slides, a reading list and a short quiz. You review every item before students see it.',
    action: 'Draft Week 1 material',
  },
  closure: {
    source: 'from attendance, submissions and marks',
    title: '3 students are borderline for eligibility',
    body: 'KAI grouped them by what is missing: 2 need attendance condonation, 1 has a pending assignment. A summary for the moderation meeting is drafted for you to check.',
    action: 'Review summary',
  },
};

/* ─────────────────────────── KAI drafts (simulated) ─────────────────────────── */

export const week1Drafts = [
  { id: 'lecture', title: 'Week 1 lecture outline', meta: 'Introduction to environmental psychology · 6 sections' },
  { id: 'slides', title: 'Lecture slides', meta: '18 slides · speaker notes on each' },
  { id: 'reading', title: 'Reading list', meta: '4 readings · 2 required, 2 optional' },
  { id: 'quiz', title: 'Short quiz', meta: '6 questions · 10 minutes' },
];

export const welcomeDraft =
  'Dear students,\n\nWelcome to Cognitive Psychology (PSY-301). Our first class is on Mon 3 Aug at 9:00 AM in Room 201.\n\nBefore the first class:\n1. Read the course outline on the LMS.\n2. Skim Chapter 1 of the textbook (about 30 minutes).\n3. Bring one everyday example of something you forgot and why you think it happened.\n\nYou can ask course questions anytime in Ask this course. I look forward to meeting you.\n\nDr Mallika K';

export const outcomeDraft =
  'Course outcome report · Cognitive Psychology (PSY-301) · Sem 3\n\nCO1 Explain core models of memory: 78% of students at or above target (target 70%).\nCO2 Apply attention theories to everyday tasks: 71% at or above target (target 70%).\nCO3 Evaluate research designs in cognition: 64% at or above target (target 70%). Below target.\n\nAction for next term: add two worked research-design critiques before the mid-term.';

export const scoreDrafts = [
  { name: 'Aarav Mehta', score: '14 / 20', note: 'Rubric row 3 partly met' },
  { name: 'Niharika S', score: '17 / 20', note: 'Strong analysis' },
  { name: 'Rohan Iyer', score: '12 / 20', note: 'Flagged: possible copied paragraph' },
  { name: 'Kavya Raman', score: '18 / 20', note: 'All rows met' },
  { name: 'Ishaan Kapoor', score: '15 / 20', note: 'References incomplete' },
  { name: 'Meera Pillai', score: '19 / 20', note: 'All rows met' },
  { name: 'Tanvi Deshpande', score: '11 / 20', note: 'Flagged: off-topic second half' },
  { name: 'Farhan Qureshi', score: '16 / 20', note: 'Rubric row 2 partly met' },
];

export const borderlineGroups = [
  {
    id: 'condonation',
    title: 'Need attendance condonation',
    students: [
      { id: 'psy23-014', name: 'Aarav Mehta', meta: 'Attendance 64% · 2 medical leaves on file' },
      { id: 'psy23-007', name: 'Rohan Iyer', meta: 'Attendance 71% · no leave on file' },
    ],
  },
  {
    id: 'assignment',
    title: 'Pending assignment',
    students: [{ id: 'psy23-018', name: 'Tanvi Deshpande', meta: 'Assignment 3 not submitted · attendance 71%' }],
  },
];

/* ─────────────────────────── Campus & you ─────────────────────────── */

export type CampusUpdate = {
  id: string;
  /** Category word shown in a neutral badge (colour is reserved for meaning, DESIGN §1.5) */
  category: string;
  icon: IconName;
  /** Posted date, DESIGN §8 format */
  date: string;
  title: string;
  meta: string;
  /** Needs the faculty soon: warning badge (status in words) */
  due?: { label: string; tone: BadgeTone };
  /** Later deadline: plain text in the meta line */
  deadline?: string;
};

export const campusUpdates: CampusUpdate[] = [
  { id: 'fdp', category: 'Workshop', icon: 'book', date: '23 Nov', title: 'Faculty workshop on AI in Teaching', meta: 'Fri 4 Dec · Open to all departments', due: { label: 'Register by 2 Dec', tone: 'warning' } },
  { id: 'dept', category: 'Department', icon: 'users', date: '20 Nov', title: 'Department review meeting scheduled', meta: 'Mon 30 Nov · Curriculum and outcomes · Conf Room A, 16:00' },
  { id: 'exam', category: 'Exams', icon: 'exam', date: '18 Nov', title: 'End-semester exam circular released', meta: 'Invigilation duties published · Check your schedule' },
  { id: 'lms', category: 'LMS', icon: 'settings', date: '16 Nov', title: 'LMS maintenance on 30 Nov, 23:00', meta: '2-hour downtime · Plan submissions accordingly' },
  { id: 'res', category: 'Research', icon: 'idea', date: '15 Nov', title: 'Research grant applications open', meta: 'Internal funding round', deadline: 'Deadline 12 Dec' },
  { id: 'hr', category: 'HR', icon: 'file', date: '14 Nov', title: 'Annual appraisal forms available', meta: 'Self-assessment', deadline: 'Due by 7 Dec' },
  { id: 'event', category: 'Event', icon: 'event', date: '13 Nov', title: 'Convocation rehearsal on 10 Dec', meta: 'Faculty arrival 09:00 · Robes from dept office' },
];

/** Where each campus update opens */
export const campusLink: Record<string, string> = { exam: '/exams/invigilation', dept: '/timetable', hr: '/support' };

export type Opportunity = {
  id: string;
  title: string;
  meta: string;
  action: string;
  /** What the row says once the faculty member has acted (kept locally) */
  done: string;
};

export const opportunities: Opportunity[] = [
  { id: 'npc', title: 'National Psychology Conference', meta: 'IIT Bombay · 14–16 Jan · abstract due 18 Dec', action: 'Submit', done: 'Abstract planned' },
  { id: 'grant', title: 'Internal research grant · Round 2', meta: 'Up to ₹2 lakh · proposals open till 12 Dec', action: 'Apply', done: 'Application started' },
  { id: 'mentor', title: 'Mentor a startup at incubator', meta: '3 student teams need a faculty mentor', action: 'Mentor', done: 'Interest sent' },
  { id: 'journal', title: 'Journal club this Friday', meta: 'New paper on memory and sleep · 16:00', action: 'Join', done: 'Joined' },
];

/** Setup "For you right now" (90:7110): rows with a status word, each opens Events */
export const setupForYou = [
  { id: 'icssr', title: 'ICSSR research grant · open call', meta: 'Cognition and behaviour track · apply by 15 Jun', badge: 'Apply' },
  { id: 'fdp', title: 'FDP: AI in Teaching', meta: '4 Dec · 2-day workshop · 12 seats left', badge: 'Register' },
  { id: 'coauthor', title: 'Co-author opportunity', meta: 'Dept. of Sociology · cross-disciplinary paper', badge: 'New' },
  { id: 'guest', title: 'Guest lecture invite', meta: 'Christ University · 8 Aug · honorarium', badge: 'Invite' },
];

/** Closure "Exam & Evaluation Duties" (90:7831) */
export const examDuties = [
  { id: 'invig', title: 'Invigilation · Sem 5 ECE', meta: 'May 22 · 9:30 AM · Hall B', badge: 'Duty', to: '/exams/invigilation' },
  { id: 'viva', title: 'Viva slots · Thesis batch A', meta: 'May 24 · 10:00 AM · Cabin 12', badge: '3 slots', to: '/thesis' },
  { id: 'eval', title: 'Paper evaluation · Cognitive', meta: 'Bundle K-219 · due May 26', badge: '120', to: '/exams/evaluation' },
  { id: 'moderation', title: 'Result moderation meeting', meta: 'Tomorrow · Conf Room A', badge: 'Tomorrow', to: '/timetable/day' },
];

export const pulse: Record<Phase, { title: string; subtitle: string; footnote?: string }> = {
  teaching: {
    title: 'How’s your teaching week?',
    subtitle: 'Quick pulse for your wellbeing',
    footnote: 'Only you see this. If you pick Heavy, KAI offers to move non-urgent tasks to next week.',
  },
  setup: { title: 'Setup load this week?', subtitle: 'Tell us how onboarding is going' },
  closure: { title: 'Closure stress check', subtitle: 'We can rebalance your duties if needed' },
};

/** Tasks KAI offers to move when the faculty member picks "Heavy". */
export const movableTasks: Record<Phase, { id: string; title: string; from: string; to: string }[]> = {
  teaching: [
    { id: 'appraisal', title: 'Annual appraisal self-assessment', from: 'Due 7 Dec', to: 'Next Mon' },
    { id: 'journal', title: 'Journal club reading', from: 'Friday', to: 'Next Fri' },
    { id: 'grant', title: 'Research grant draft outline', from: 'Thursday', to: 'Next Tue' },
  ],
  setup: [
    { id: 'profile', title: 'Profile: add publications', from: 'This week', to: 'Next Mon' },
    { id: 'guest', title: 'Reply to guest lecture invite', from: 'Thursday', to: 'Next Tue' },
  ],
  closure: [
    { id: 'feedback', title: 'Read course feedback comments', from: 'Friday', to: 'After results' },
    { id: 'appraisal', title: 'Annual appraisal self-assessment', from: 'Due 7 Dec', to: '11 Dec' },
  ],
};

export const meetKaiPrompts: Record<Phase, { prompts: string[]; more?: string[] }> = {
  teaching: {
    prompts: ['Which students need attention this week?', 'Draft a message to students below 75% attendance', 'Summarize Assignment 2 submissions'],
  },
  setup: {
    prompts: ['Generate a welcome announcement for Cognitive Psychology', 'Create a Week 1 lecture outline', 'Draft assessment plan from course outline'],
    more: ['Which setup items are still open?', 'Build a reading list for Environmental Psychology', 'Check my timetable for clashes in Week 1'],
  },
  closure: {
    prompts: ['Summarize borderline-eligibility students', 'Draft course outcome report for Cognitive', 'Summarize course feedback themes'],
    more: ['Which marks are still missing?', 'Do my exam duties clash with moderation?', 'Draft a note to students awaiting condonation'],
  },
};
