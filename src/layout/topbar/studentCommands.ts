/**
 * SAMPLE DATA · Student command palette (⌘K): the student's own pages (from the sidebar), courses and
 * everyday actions. Actions only navigate or open a form; nothing is sent from the palette.
 */
import type { CommandItem } from '@/data/commands.sample';
import { studentCourses } from '@/data/student/courses.sample';
import { studentNav } from '../studentNav';

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

const pages: CommandItem[] = studentNav.flatMap((g) =>
  g.items.map((n) => ({
    id: `sp-${slug(n.to)}`,
    kind: 'page' as const,
    icon: n.icon,
    title: n.label,
    meta: g.label && g.label !== n.label ? g.label : undefined,
    to: n.to,
    keywords: `${g.label ?? ''} ${n.to.replace(/[/?=_-]/g, ' ')}`.toLowerCase(),
  })),
);

const extraPages: CommandItem[] = [
  { id: 'sp-notifications', kind: 'page', icon: 'bell', title: 'Notifications', to: '/student/notifications', keywords: 'alerts updates' },
  { id: 'sp-hostel-notices', kind: 'page', icon: 'building', title: 'Fines and notices', meta: 'Hostel', to: '/student/hostel/notices', keywords: 'hostel fine notice warden' },
  { id: 'sp-clubs', kind: 'page', icon: 'event', title: 'Clubs', meta: 'Events & Clubs', to: '/student/clubs', keywords: 'club society join' },
  { id: 'sp-settings', kind: 'page', icon: 'settings', title: 'KAI settings', to: '/student/settings/kai', keywords: 'preferences settings' },
];

const courses: CommandItem[] = studentCourses.map((c) => ({
  id: `sc-${c.id}`,
  kind: 'course',
  icon: 'book',
  title: c.title,
  meta: `${c.code} · ${c.faculty}`,
  to: `/student/courses/${c.id}`,
  keywords: `${c.code.toLowerCase()} ${c.faculty.toLowerCase()} course subject`,
}));

const actions: CommandItem[] = [
  { id: 'sa-pay-fees', kind: 'action', icon: 'wallet', title: 'Pay fees', meta: 'Fee Payment', to: '/student/fees', keywords: 'fee payment dues tuition hostel' },
  { id: 'sa-gate-pass', kind: 'action', icon: 'location', title: 'Request a gate pass', meta: 'Hostel', to: '/student/hostel/gate', keywords: 'hostel night out leave campus outing' },
  { id: 'sa-raise', kind: 'action', icon: 'support', title: 'Raise a request', meta: 'Help & requests', to: '/student/support/new', keywords: 'help complaint maintenance wifi room issue ticket' },
  { id: 'sa-mess-off', kind: 'action', icon: 'restaurant', title: 'Request mess-off', meta: 'Mess', to: '/student/mess', keywords: 'mess food meal off' },
  { id: 'sa-book-facility', kind: 'action', icon: 'location', title: 'Book a facility', meta: 'Facility Booking', to: '/student/facilities', keywords: 'book court room lab slot' },
  { id: 'sa-exam-register', kind: 'action', icon: 'file', title: 'Register for exams', meta: 'Exams', to: '/student/exams?tab=register', keywords: 'exam registration' },
  { id: 'sa-hall-ticket', kind: 'action', icon: 'card', title: 'Download hall ticket', meta: 'Exams', to: '/student/exams?tab=ticket', keywords: 'admit card exam' },
  { id: 'sa-sgpa-goal', kind: 'action', icon: 'target', title: 'Set my SGPA goal', meta: 'Grade goals', to: '/student/progress/goals/new', keywords: 'goal grade cgpa sgpa target' },
  { id: 'sa-plan-week', kind: 'action', icon: 'calendar', title: 'Plan my study week', meta: 'Study planner', to: '/student/study-plan', keywords: 'study plan schedule revise' },
  { id: 'sa-document', kind: 'action', icon: 'file', title: 'Request a document', meta: 'Documents', to: '/student/documents', keywords: 'bonafide certificate transcript letter' },
];

export const studentCommands: CommandItem[] = [...pages, ...extraPages, ...courses, ...actions];
export const studentSuggestedIds = ['sa-pay-fees', 'sa-raise', 'sa-plan-week'];
export const studentRecentSeed = ['sp--student-timetable', `sc-${studentCourses[0]?.id}`, 'sp--student-fees'];
