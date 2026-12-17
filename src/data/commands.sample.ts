/**
 * SAMPLE DATA · KAI command palette (Figma F01c Home · Search and command bar, 101:16703).
 * Pages, students, courses and actions the top-bar command bar can find. Actions only navigate
 * or open a draft for review; nothing is ever sent or published from the palette.
 */
import type { IconName } from '@/components/Icon';
import { courses } from './courses.sample';
import { attendancePct, formatPct, rosterCourses } from './students.sample';

export type CommandKind = 'page' | 'student' | 'course' | 'action';

export type CommandItem = {
  id: string;
  kind: CommandKind;
  icon: IconName;
  title: string;
  meta?: string;
  /** Route to open */
  to: string;
  /** Router state (e.g. message recipients) */
  state?: unknown;
  /** Extra words the search matches on, lower case */
  keywords?: string;
};

/* ── Pages ── */
export const pageCommands: CommandItem[] = [
  { id: 'p-home', kind: 'page', icon: 'home', title: 'Home', to: '/', keywords: 'dashboard today brief' },
  { id: 'p-courses', kind: 'page', icon: 'book', title: 'Courses', to: '/courses', keywords: 'workbench material' },
  { id: 'p-attendance', kind: 'page', icon: 'attendance', title: 'Attendance', to: '/attendance', keywords: 'register' },
  { id: 'p-att-history', kind: 'page', icon: 'attendance', title: 'Attendance history', meta: 'Attendance', to: '/attendance/history', keywords: 'sessions past' },
  { id: 'p-leave', kind: 'page', icon: 'attendance', title: 'Leave requests', meta: 'Attendance', to: '/attendance/leave', keywords: 'absence approve' },
  { id: 'p-timetable', kind: 'page', icon: 'calendar', title: 'Timetable', to: '/timetable', keywords: 'week schedule calendar' },
  { id: 'p-timetable-day', kind: 'page', icon: 'calendar', title: 'Timetable · Day', meta: 'Timetable', to: '/timetable/day', keywords: 'today schedule' },
  { id: 'p-timetable-month', kind: 'page', icon: 'calendar', title: 'Timetable · Month', meta: 'Timetable', to: '/timetable/month', keywords: 'calendar' },
  { id: 'p-plan', kind: 'page', icon: 'calendar', title: 'Teaching plan', meta: 'Timetable', to: '/timetable/plan', keywords: 'weeks lesson plan' },
  { id: 'p-students', kind: 'page', icon: 'users', title: 'My Students', to: '/students', keywords: 'roster class' },
  { id: 'p-activity', kind: 'page', icon: 'users', title: 'Student activity', meta: 'My Students', to: '/students/activity', keywords: 'feed messages' },
  { id: 'p-exams', kind: 'page', icon: 'exam', title: 'Exams', to: '/exams', keywords: 'schedule' },
  { id: 'p-papers', kind: 'page', icon: 'file', title: 'Question papers', meta: 'Exams', to: '/exams/papers', keywords: 'paper' },
  { id: 'p-invigilation', kind: 'page', icon: 'exam', title: 'Invigilation', meta: 'Exams', to: '/exams/invigilation', keywords: 'duty hall' },
  { id: 'p-evaluation', kind: 'page', icon: 'exam', title: 'Evaluation', meta: 'Exams', to: '/exams/evaluation', keywords: 'booklets marks grading' },
  { id: 'p-internal', kind: 'page', icon: 'task', title: 'Internal exam', to: '/internal-exam', keywords: 'marks ia' },
  { id: 'p-interview', kind: 'page', icon: 'interview', title: 'Interview', to: '/interview', keywords: 'applicants scoresheet' },
  { id: 'p-thesis', kind: 'page', icon: 'thesis', title: 'Thesis Management', to: '/thesis', keywords: 'scholars review' },
  { id: 'p-payroll', kind: 'page', icon: 'wallet', title: 'Payroll', to: '/payroll', keywords: 'salary payslip tax' },
  { id: 'p-events', kind: 'page', icon: 'event', title: 'Events', to: '/events', keywords: 'campus' },
  { id: 'p-support', kind: 'page', icon: 'support', title: 'Service & Support', to: '/support', keywords: 'ticket help' },
  { id: 'p-kai-settings', kind: 'page', icon: 'settings', title: 'KAI settings', to: '/settings/kai', keywords: 'privacy permissions' },
];

/* ── Courses ── */
const COURSE_ICON: Record<string, IconName> = { brain: 'ai-brain', idea: 'idea', quiz: 'quiz', layers: 'layers' };

export const courseCommands: CommandItem[] = courses.map((c) => ({
  id: `c-${c.id}`,
  kind: 'course',
  icon: COURSE_ICON[c.icon] ?? 'book',
  title: c.title,
  meta: c.cardMeta,
  to: `/courses/${c.id}`,
  keywords: c.code.toLowerCase(),
}));

/* ── Students (from the My Students roster sample) ── */
export const studentCommands: CommandItem[] = rosterCourses.flatMap((course) =>
  course.students.map((st) => ({
    id: `s-${course.id}-${st.id}`,
    kind: 'student' as const,
    icon: 'user' as const,
    title: st.name,
    meta: `${st.roll} · ${course.name} · ${formatPct(attendancePct(st, course))}`,
    to: `/students/${course.id}/${st.id}`,
    keywords: `${st.roll.toLowerCase()} ${course.code.toLowerCase()}`,
  })),
);

/* ── Actions ── (navigate or open a draft; nothing is sent) */
const psy301 = rosterCourses.find((c) => c.id === 'psy-301');

export const actionCommands: CommandItem[] = [
  {
    id: 'a-mark-attendance',
    kind: 'action',
    icon: 'attendance',
    title: 'Mark attendance',
    meta: 'Cognitive Psychology · Mon 23 Nov pending',
    to: '/attendance/mark',
    // Matches the course's students too, so "aarav" offers the pending session for his class (Figma F01c)
    keywords: `take attendance register roll call ${psy301?.students.map((s) => s.name.toLowerCase()).join(' ') ?? ''}`,
  },
  {
    id: 'a-review-drafts',
    kind: 'action',
    icon: 'sparkles',
    title: 'Review KAI material drafts',
    meta: 'PSY-512 · 5 items to review',
    to: '/courses/psy-512/sessions/1/prepare/review',
    keywords: 'kai draft material week 1 environmental',
  },
  {
    id: 'a-upload-paper',
    kind: 'action',
    icon: 'upload',
    title: 'Upload question paper',
    meta: 'PSY-301 End-term · due Thu, 26 Nov',
    to: '/exams/papers/upload',
    keywords: 'question paper end-term model answer',
  },
  {
    id: 'a-leave',
    kind: 'action',
    icon: 'check',
    title: 'Review leave requests',
    meta: 'Niharika S · Wed 25 to Thu 26 Nov',
    to: '/attendance/leave',
    keywords: 'approve decline leave absence',
  },
  {
    id: 'a-marks',
    kind: 'action',
    icon: 'edit',
    title: 'Enter internal marks',
    meta: 'Cognitive Psychology · Internal 2',
    to: '/internal-exam/psy-301',
    keywords: 'marks internal exam ia grade',
  },
  {
    id: 'a-evaluate',
    kind: 'action',
    icon: 'exam',
    title: 'Evaluate answer booklets',
    meta: 'PSY-301 evaluation bundle',
    to: '/exams/evaluation',
    keywords: 'evaluation booklets grade marks',
  },
  {
    id: 'a-plan',
    kind: 'action',
    icon: 'calendar',
    title: 'Plan teaching weeks',
    to: '/timetable/plan',
    keywords: 'plan lessons schedule weeks',
  },
  {
    id: 'a-message-class',
    kind: 'action',
    icon: 'message',
    title: 'Message Cognitive Psychology class',
    meta: 'Opens a draft · nothing is sent until you send it',
    to: '/students/psy-301/message',
    keywords: 'message class announce email students psy-301',
  },
  {
    id: 'a-ticket',
    kind: 'action',
    icon: 'support',
    title: 'Raise a ticket',
    meta: 'Service & Support',
    to: '/support',
    keywords: 'ticket help issue support',
  },
  // "Message <student>" opens a draft to that one student
  ...rosterCourses.flatMap((course) =>
    course.students.map((st) => ({
      id: `a-message-${st.id}`,
      kind: 'action' as const,
      icon: 'message' as const,
      title: `Message ${st.name}`,
      to: `/students/${course.id}/message`,
      state: { recipients: [st.id] },
      keywords: `message email write ${st.roll.toLowerCase()}`,
    })),
  ),
];

export const allCommands: CommandItem[] = [...pageCommands, ...studentCommands, ...courseCommands, ...actionCommands];

/** Shown before typing. Recents update as items are opened (in memory, this tab only). */
export const recentSeed: string[] = ['s-psy-301-psy23-014', 'c-psy-301', 'p-leave'];

export const suggestedCommandIds: string[] = ['a-mark-attendance', 'a-review-drafts', 'a-upload-paper'];

