import type { NavGroup, NavModule } from './nav';

/**
 * Student sidebar IA (DESIGN §11, Figma Sidebar / Student 168:254). Groups with a label collapse;
 * Academics is open by default and a group opens when it holds the current page.
 * Counts are items waiting on the student.
 */
/** Student · Academics module: Cloudflare-style sidebar. Captions, direct pages, and sections that open with a chevron
 * (their pages nested on a guide line). A section opens by itself when it holds the current page. */
const studentAcademics: NavGroup[] = [
  { items: [{ label: 'Home', to: '/student', icon: 'home' }] },
  {
    section: 'Academics',
    items: [
      { label: 'Courses', to: '/student/courses', icon: 'book' },
      { label: 'Attendance', to: '/student/attendance', icon: 'attendance', count: 1 },
      { label: 'Time Table', to: '/student/timetable', icon: 'calendar' },
      { label: 'Thesis Management', to: '/student/research', icon: 'thesis' },
    ],
  },
  {
    section: 'Academics',
    label: 'Enrolment',
    icon: 'task',
    items: [
      { label: 'Course Enrolment', to: '/student/enrolment', icon: 'task' },
      { label: 'Electives', to: '/student/electives', icon: 'layers' },
    ],
  },
  {
    section: 'Progress',
    items: [{ label: 'My Progress', to: '/student/progress', icon: 'trend-up' }],
  },
  {
    section: 'Progress',
    label: 'Plan & Goals',
    icon: 'target',
    items: [
      { label: 'Grade goals', to: '/student/goals', icon: 'target' },
      { label: 'Study planner', to: '/student/study-plan', icon: 'calendar' },
    ],
  },
  {
    section: 'Exams',
    label: 'Exams',
    icon: 'exam',
    items: [
      { label: 'My exams', to: '/student/exams', icon: 'exam' },
      { label: 'Exam registration', to: '/student/exams?tab=register', icon: 'file' },
      { label: 'Exam schedule', to: '/student/exams?tab=schedule', icon: 'calendar' },
      { label: 'Hall ticket', to: '/student/exams?tab=ticket', icon: 'card' },
    ],
  },
  {
    section: 'Exams',
    items: [{ label: 'Results', to: '/student/results', icon: 'chart' }],
  },
  {
    section: 'Other',
    items: [{ label: 'Documents', to: '/student/documents', icon: 'file' }],
  },
  {
    section: 'Other',
    label: 'Help',
    icon: 'support',
    items: [
      { label: 'Get help', to: '/student/support/new', icon: 'support' },
      { label: 'My requests', to: '/student/support', icon: 'task' },
    ],
  },
];

/** Student · Placements module (Ken42). */
const studentPlacements: NavGroup[] = [
  {
    items: [
      { label: 'Career Prep', to: '/student/career', icon: 'target' },
      { label: 'Placements', to: '/student/placements', icon: 'briefcase' },
    ],
  },
  {
    section: 'Prepare',
    items: [
      { label: 'Resume', to: '/student/resume', icon: 'file' },
      { label: 'Resources', to: '/student/resources', icon: 'book' },
      { label: 'Career Events', to: '/student/career-events', icon: 'event' },
      { label: 'Career Mentorship', to: '/student/career-mentorship', icon: 'users' },
    ],
  },
  { section: 'Internships', items: [{ label: 'Internships', to: '/student/internships', icon: 'briefcase', count: 1 }] },
];

/** Student · Fee Payment module: only fee items in the sidebar. */
const studentFees: NavGroup[] = [
  {
    section: 'Fee Payment',
    items: [
      { label: 'Pay fees', to: '/student/fees', icon: 'wallet', count: 1 },
      { label: 'Payment history', to: '/student/fees?tab=history', icon: 'clock' },
    ],
  },
];

/** Student · Campus Life module: Vedhra pages Ken42 doesn't have, kept reachable. */
const studentCampus: NavGroup[] = [
  {
    section: 'Hostel',
    label: 'Hostel',
    icon: 'building',
    items: [
      { label: 'My hostel', to: '/student/hostel', icon: 'building' },
      { label: 'Gate pass', to: '/student/hostel/gate', icon: 'location' },
    ],
  },
  {
    section: 'Campus',
    items: [
      { label: 'Mess', to: '/student/mess', icon: 'restaurant' },
      { label: 'Campus Services', to: '/student/services', icon: 'layers' },
      { label: 'Events & Clubs', to: '/student/events', icon: 'event' },
      { label: 'Sports', to: '/student/sports', icon: 'sports' },
      { label: 'Facility Booking', to: '/student/facilities', icon: 'location' },
    ],
  },
  {
    section: 'Connect',
    items: [
      { label: 'My Faculty', to: '/student/faculty', icon: 'users' },
      { label: 'Alumni Network', to: '/student/startups', icon: 'idea' },
      { label: 'Feedback & Surveys', to: '/student/feedback', icon: 'message' },
    ],
  },
];

const under =
  (...roots: string[]) =>
  (p: string) =>
    roots.some((r) => p === `/student/${r}` || p.startsWith(`/student/${r}/`));

export const studentModules: NavModule[] = [
  { id: 'academics', label: 'Academics', icon: 'student', nav: studentAcademics },
  { id: 'placements', label: 'Placements', icon: 'briefcase', nav: studentPlacements, owns: under('career', 'resume', 'placements', 'internships', 'resources', 'career-events', 'career-mentorship') },
  { id: 'fees', label: 'Fee Payment', icon: 'wallet', nav: studentFees, owns: under('fees') },
  { id: 'campus', label: 'Campus Life', icon: 'restaurant', nav: studentCampus, owns: under('hostel', 'mess', 'services', 'events', 'clubs', 'sports', 'facilities', 'faculty', 'startups', 'alumni', 'feedback') },
];

/** The student module a path belongs to (Academics unless another module owns it). */
export const studentModuleFor = (path: string) => studentModules.find((m) => m.owns?.(path)) ?? studentModules[0];

/**
 * Student sidebar (17 Dec 2026): one sidebar, no module switcher, accordion. Home, then one collapsible section per
 * area (no captions, no second layer). Only one section is open at a time and the one holding the current page opens
 * by itself, so the sidebar fits a laptop screen without scrolling. Largest section: 8 pages.
 */
const studentAll: NavGroup[] = [
  // No to-do page (Garima, 18 Dec): the Home card lists what his mentor, the placement office and Finance sent him, and what he asked for (shared work model)
  // Sidebar reorganisation (21 Dec 2026): learning, personal goals and progress, assessments, then career and campus.
  // Same pages, labels and routes; only the grouping changed.
  { items: [{ label: 'Home', to: '/student', icon: 'home' }] },
  {
    label: 'Learning',
    icon: 'book',
    items: [
      { label: 'Learn', to: '/student/courses', icon: 'book' },
      { label: 'Time Table', to: '/student/timetable', icon: 'calendar' },
      { label: 'Attendance', to: '/student/attendance', icon: 'attendance', count: 1 },
      { label: 'Course Enrolment', to: '/student/enrolment', icon: 'task' },
      { label: 'Electives', to: '/student/electives', icon: 'layers' },
      { label: 'Thesis Management', to: '/student/research', icon: 'thesis' },
    ],
  },
  {
    label: 'Plan & Goals',
    icon: 'target',
    items: [
      { label: 'My Progress', to: '/student/progress', icon: 'trend-up' },
      { label: 'Grade goals', to: '/student/goals', icon: 'target' },
      // The plan his mentor sent with KAI, and KAI's nudges (retention journey)
      { label: 'My plan', to: '/student/support-plan', icon: 'target' },
      { label: 'Study planner', to: '/student/study-plan', icon: 'calendar' },
    ],
  },
  {
    label: 'Exams',
    icon: 'exam',
    items: [
      { label: 'My exams', to: '/student/exams', icon: 'exam' },
      { label: 'Exam registration', to: '/student/exams?tab=register', icon: 'file' },
      { label: 'Exam schedule', to: '/student/exams?tab=schedule', icon: 'calendar' },
      { label: 'Hall ticket', to: '/student/exams?tab=ticket', icon: 'card' },
      { label: 'Results', to: '/student/results', icon: 'chart' },
    ],
  },
  {
    label: 'Placements',
    icon: 'briefcase',
    items: [
      { label: 'Career Prep', to: '/student/career', icon: 'target' },
      { label: 'Placements', to: '/student/placements', icon: 'briefcase' },
      { label: 'Internships', to: '/student/internships', icon: 'briefcase', count: 1 },
      { label: 'Resume', to: '/student/resume', icon: 'file' },
      { label: 'Resources', to: '/student/resources', icon: 'book' },
      { label: 'Career Events', to: '/student/career-events', icon: 'event' },
      { label: 'Career Mentorship', to: '/student/career-mentorship', icon: 'users' },
    ],
  },
  // Hostel joins Campus Life (one fewer folder); every page stays
  { label: 'Campus Life', icon: 'restaurant', items: [...studentCampus[0].items, ...studentCampus[1].items] },
  { label: 'Connect', icon: 'users', items: studentCampus[2].items },
  {
    items: [
      { label: 'Fee Payment', to: '/student/fees', icon: 'wallet', count: 1 },
      { label: 'Documents', to: '/student/documents', icon: 'file' },
      // Help is one page: every request (hostel, mess, fees, academics) in one list, with Raise a request on it
      { label: 'Help & requests', to: '/student/support', icon: 'support' },
    ],
  },
];

/** The student sidebar: everything in one place. */
export const studentNav = studentAll;
export const allStudentNavItems = studentModules.flatMap((m) => m.nav.flatMap((g) => g.items));

/** Sub-pages with no sidebar item of their own: their breadcrumb (longest prefix wins). */
const studentSubCrumbs: Record<string, string> = {
  '/student/hostel/notices': 'My hostel / Fines and notices',
  '/student/hostel/requests': 'My hostel / Requests',
  '/student/clubs/all': 'Events & Clubs / All clubs',
  '/student/clubs': 'Events & Clubs / Clubs',
  '/student/events/all': 'Events & Clubs / All events',
  '/student/startups/new': 'Alumni Network / New request',
  '/student/alumni': 'Alumni Network',
  '/student/support/new': 'Help & requests / Raise a request',
  '/student/notifications': 'Notifications',
  '/student/profile': 'Profile',
  '/student/brief/tune': 'Home / Tune your brief',
  '/student/settings/connectors': 'Connected accounts',
};

/** Top-bar breadcrumb for a student page: sub-page names first, then the current sidebar's labels. */
export function studentCrumbFor(pathname: string): string | undefined {
  const sub = Object.keys(studentSubCrumbs)
    .filter((k) => pathname === k || pathname.startsWith(`${k}/`))
    .sort((a, b) => b.length - a.length)[0];
  if (sub) return studentSubCrumbs[sub];
  const items = [...studentAll.flatMap((g) => g.items), ...allStudentNavItems].map((n) => ({ ...n, to: n.to.split('?')[0] })).filter((n) => n.to !== '/student' && (pathname === n.to || pathname.startsWith(`${n.to}/`)));
  // Longest path wins; on a tie the current sidebar's label (listed first) wins
  return items.reduce<(typeof items)[number] | undefined>((best, n) => (!best || n.to.length > best.to.length ? n : best), undefined)?.label;
}
export const isStudentPath = (p: string) => p === '/student' || p.startsWith('/student/');
