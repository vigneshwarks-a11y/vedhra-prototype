/**
 * SAMPLE DATA · Student Home (S01 173:917) and Day brief (S01.1 173:1472).
 * Persona Arjun R, B.Tech CS Semester 6. Today is Wed 2 Dec 2026, 10:40 (DESIGN §13).
 */
import type { IconName } from '@/components/Icon';
import type { Kpi } from '@/components/KpiCards';

export const STUDENT_FIRST = 'Arjun';

export type DayBriefItem = {
  id: string;
  title: string;
  status?: string;
  meta: string;
  kai?: string;
  action: string;
  to: string;
};

export const dayBrief = {
  eyebrow: 'Your day · Wed 2 Dec · 08:00',
  summary: '3 things today. About 20 minutes in total.',
  chips: [
    { icon: 'clock' as IconName, label: 'Operating Systems at 09:00' },
    { icon: 'location' as IconName, label: 'Room 302' },
    { icon: 'flash' as IconName, label: '12-day streak' },
  ],
  items: [
    { id: 'ds', title: 'Submit the Data Structures assignment', status: 'Due today', meta: 'Trees & searching · closes 23:59 · 15 min', kai: 'Rubric checklist ready', action: 'Open', to: '/student/courses' },
    { id: 'os', title: 'Be in Operating Systems at 09:00', meta: 'Keeps you on track for 75% by next week · 1 min', action: 'See plan', to: '/student/attendance' },
    { id: 'cn', title: 'Review Computer Networks flashcards', meta: 'Quiz on Friday · unit 3 · 5 min', kai: '12 flashcards ready', action: 'Start', to: '/student/courses' },
  ] as DayBriefItem[],
  alsoToday: 'Software Engineering at 11:00 · DBMS lab at 14:00 · AI workshop at 18:00',
  source: 'from your timetable, attendance and course material · updated 08:00',
};

export const homeStats = [
  { label: 'CGPA', value: '8.80', meta: 'published semesters' },
  { label: 'Attendance', value: '82%', meta: '1 course below 75%', tone: 'warning' as const },
  { label: 'Fees due', value: '₹34,200', meta: 'by 15 Dec' },
];

/** Ken42-style Home header: six KPI cards (CGPA and credits from results.sample, attendance from attendance, fees from fees). */
export const homeKpis: Kpi[] = [
  { label: 'CGPA', icon: 'star', value: '8.80', meta: 'Over 84 credits', to: '/student/results' },
  { label: 'Last SGPA', icon: 'trend-up', value: '9.25', meta: 'Semester 5, your best', metaTone: 'success', to: '/student/results' },
  { label: 'Attendance', icon: 'attendance', value: '82%', ring: 82, meta: 'OS below 75%', metaTone: 'warning', to: '/student/attendance' },
  { label: 'Credits earned', icon: 'layers', value: '84', ring: 53, meta: 'of 160 credits', to: '/student/results' },
  { label: 'Fees due', icon: 'wallet', value: '₹34,200', meta: 'Instalment due 15 Dec', tone: 'warning', to: '/student/fees' },
  { label: 'Standing', icon: 'shield', value: 'Active', meta: '6 courses this term', to: '/student/courses' },
];

/** Glass tiles on the right of the Home hero. */
export const heroTiles = [
  { icon: 'clock' as IconName, label: 'Next class', title: 'Operating Systems', meta: '09:00 · Room 302 · now', link: { label: 'See timetable', to: '/student/timetable' } },
  { icon: 'exam' as IconName, label: 'Next exam', title: 'Data Structures', meta: 'End-sem · Wed 27 Jan, 10:00', link: { label: 'See my exams', to: '/student/exams' } },
  { icon: 'calendar' as IconName, label: 'Exam period', title: 'End-sems', meta: '27 Jan to 5 Feb · in 40 days', link: { label: 'Plan revision', to: '/student/exams' } },
];

export const todayClasses = [
  { time: '09:00', title: 'Operating Systems', meta: 'Room 302 · Prof. Rahul Desai', now: true },
  { time: '11:00', title: 'Software Engineering', meta: 'Room 304 · Prof. Anil Shah' },
  { time: '14:00', title: 'Database Management Systems Lab', meta: 'Lab 3 · Dr. Kavita Menon', prep: 'Lab sheet summary ready' },
];

export type HomeRow = { id: string; icon: IconName; title: string; meta: string; status?: { label: string; tone: 'warning' | 'ai' }; action: string; to: string };

export const nextActions: HomeRow[] = [
  { id: 'ds', icon: 'task', title: 'Submit Data Structures assignment', meta: 'Trees & searching · closes today at 23:59', status: { label: 'Due today', tone: 'warning' }, action: 'Open', to: '/student/courses' },
  {
    id: 'os',
    icon: 'attendance',
    title: 'Attend Operating Systems on Thursday',
    meta: '71.4% now · attend the next 4 classes to reach 75%',
    status: { label: 'Plan', tone: 'ai' },
    action: 'See plan',
    to: '/student/attendance',
  },
  { id: 'fee', icon: 'wallet', title: 'Pay fee instalment of ₹34,200', meta: 'Autumn term · due 15 Dec · 13 days left', action: 'Pay now', to: '/student/fees' },
];

export const forYou: HomeRow[] = [
  { id: 'hack', icon: 'users', title: 'Join a hackathon team', meta: 'Coding Club · 48-hour build · 12 batchmates already in', action: 'View', to: '/student/clubs' },
  { id: 'intern', icon: 'task', title: 'Explore summer internships', meta: '8 new openings match your projects', status: { label: 'Matched', tone: 'ai' }, action: 'Browse', to: '/student/internships' },
];

export const quickActions: { icon: IconName; label: string; to: string }[] = [
  { icon: 'attendance', label: 'Attendance', to: '/student/attendance' },
  { icon: 'calendar', label: 'Apply for leave', to: '/student/attendance' },
  { icon: 'message', label: 'Talk to a counsellor', to: '/student/support' },
  { icon: 'alert', label: 'Report an issue', to: '/student/hostel' },
];

export const campusUpdates = [
  { tag: 'Workshop', tone: 'ai' as const, when: 'Today · 18:00', title: 'Build with AI: from prompt to prototype', to: '/student/events' },
  { tag: 'Exams', tone: 'warning' as const, when: 'From 27 Jan', title: 'End-semester exams · seating on the exam page', to: '/student/exams' },
  { tag: 'Fest', tone: 'neutral' as const, when: 'Sat 5 Dec', title: 'Kenzaa 2026: Tech Fest', to: '/student/events' },
];

export const askPrompts = ['Explain normalisation with an example from my DBMS notes', 'If I miss Friday, where does Operating Systems land?', 'Make flashcards for Computer Networks unit 3'];
