import type { IconName } from '@/components/Icon';

export type NavItem = {
  label: string;
  to: string;
  icon: IconName;
  /** Items waiting on the user, not totals (SAMPLE, from today's brief). */
  count?: number;
  /** Small caption shown above the first of a run of items that share it inside a group (admin People, Settings). */
  caption?: string;
};

/** `icon`: the group's row in the Ken42-style sidebar (a collapsible parent with its pages nested under it). */
/** `section`: Ken42-style caption (ACADEMICS, EXAMS, OTHER) shown above the first group that carries it. */
export type NavGroup = { label?: string; icon?: IconName; section?: string; items: NavItem[] };

/** A Ken42-style module: the header switcher picks one and the sidebar shows only its groups. */
export type NavModule = { id: string; label: string; icon: IconName; nav: NavGroup[]; owns?: (path: string) => boolean };

/** Faculty · Academics module: Cloudflare-style sidebar. Captions, direct pages, and sections that open with a chevron. */
const facultyAcademics: NavGroup[] = [
  { items: [{ label: 'Home', to: '/', icon: 'home' }] },
  {
    section: 'Academics',
    items: [
      { label: 'Courses', to: '/courses', icon: 'book', count: 12 },
      { label: 'Attendance', to: '/attendance', icon: 'attendance', count: 2 },
      { label: 'Time Table', to: '/timetable', icon: 'calendar' },
      { label: 'My Students', to: '/students', icon: 'users', count: 6 },
    ],
  },
  {
    section: 'Academics',
    label: 'Planning',
    icon: 'layers',
    items: [{ label: 'Thesis Management', to: '/thesis', icon: 'thesis' }],
  },
  {
    section: 'Exams & Evaluation',
    items: [{ label: 'My exams', to: '/exams', icon: 'exam' }],
  },
  {
    section: 'Exams & Evaluation',
    label: 'Evaluation',
    icon: 'check',
    items: [
      { label: 'Marks entry', to: '/internal-exam', icon: 'edit' },
      { label: 'Evaluation', to: '/exams/evaluation', icon: 'check' },
      { label: 'Evaluation assist', to: '/exams/evaluation-assist', icon: 'sparkles' },
    ],
  },
  {
    section: 'Exams & Evaluation',
    label: 'Exam duties',
    icon: 'quiz',
    items: [
      { label: 'Invigilation', to: '/exams/invigilation', icon: 'eye' },
      // Drafting papers is the professor's own exam work (the paper maker opens from this page), not an approval
      { label: 'Question papers', to: '/exams/papers', icon: 'file' },
    ],
  },
  {
    section: 'Workplace',
    label: 'Approvals',
    icon: 'task',
    items: [
      { label: 'Leave approvals', to: '/attendance/leave', icon: 'task' },
      { label: 'Class swaps', to: '/class-swaps', icon: 'refresh' },
    ],
  },
];

/** Faculty · Office module: Vedhra pages Ken42 doesn't have, kept reachable without changing the Academics module. */
const facultyOffice: NavGroup[] = [
  {
    section: 'Office',
    items: [
      { label: 'Payroll', to: '/payroll', icon: 'wallet' },
      { label: 'Events', to: '/events', icon: 'event' },
    ],
  },
  {
    section: 'Support',
    items: [
      // Get help and My requests are one screen: raise a request and follow your requests in the same place
      { label: 'Help & requests', to: '/support', icon: 'support' },
    ],
  },
];

/** Faculty · Placements module: Ken42's mentor view of placements and internships. */
const facultyPlacements: NavGroup[] = [
  { items: [{ label: 'Overview', to: '/placements', icon: 'chart' }] },
  {
    section: 'Mentoring',
    items: [
      { label: 'My Mentees', to: '/placements/mentees', icon: 'users' },
      { label: 'Guidance', to: '/placements/guidance', icon: 'message', count: 3 },
      { label: 'Interview', to: '/interview', icon: 'interview' },
    ],
  },
  {
    section: 'Internships',
    items: [
      { label: 'Internship Reviews', to: '/placements/internships', icon: 'task', count: 6 },
      { label: 'Internship Grades', to: '/placements/grades', icon: 'edit', count: 4 },
    ],
  },
];

export const facultyModules: NavModule[] = [
  { id: 'academics', label: 'Academics', icon: 'student', nav: facultyAcademics },
  { id: 'office', label: 'Office', icon: 'building', nav: facultyOffice, owns: (p) => /^\/(activities|payroll|events|support)(\/|$)/.test(p) },
  { id: 'placements', label: 'Placements', icon: 'briefcase', nav: facultyPlacements, owns: (p) => /^\/(placements|interview)(\/|$)/.test(p) },
];

/** The faculty module a path belongs to (Academics unless another module owns it). */
export const facultyModuleFor = (path: string) => facultyModules.find((m) => m.owns?.(path)) ?? facultyModules[0];

/**
 * Faculty sidebar (17 Dec 2026), same pattern as the student one: one sidebar, no module switcher, accordion.
 * Home, then one collapsible section per area. Only one section is open at a time and the one holding the
 * current page opens by itself. Largest section: 6 pages.
 */
const facultyAll: NavGroup[] = [
  // Tasks: work the HOD, Dean and offices send her (shared work model), and what she sent them
  // Sidebar reorganisation (21 Dec 2026): primary items, then teaching, assessments, mentoring and research. Same pages,
  // labels and routes; only the grouping changed.
  { items: [{ label: 'Home', to: '/', icon: 'home' }, { label: 'My priorities', to: '/priorities', icon: 'target' }, { label: 'Tasks', to: '/tasks', icon: 'task' }] },
  {
    label: 'Teaching',
    icon: 'book',
    items: [
      { label: 'Courses', to: '/courses', icon: 'book', count: 12 },
      { label: 'Time Table', to: '/timetable', icon: 'calendar' },
      { label: 'Attendance', to: '/attendance', icon: 'attendance', count: 2 },
      { label: 'My Students', to: '/students', icon: 'users', count: 6 },
    ],
  },
  {
    label: 'Exams & Evaluation',
    icon: 'exam',
    items: [
      { label: 'My exams', to: '/exams', icon: 'exam' },
      { label: 'Marks entry', to: '/internal-exam', icon: 'edit' },
      { label: 'Evaluation', to: '/exams/evaluation', icon: 'check' },
      { label: 'Evaluation assist', to: '/exams/evaluation-assist', icon: 'sparkles' },
      { label: 'Invigilation', to: '/exams/invigilation', icon: 'eye' },
      { label: 'Question papers', to: '/exams/papers', icon: 'file' },
    ],
  },
  {
    label: 'Mentoring & Research',
    icon: 'users',
    items: [
      // At-risk students the HOD assigned her: KAI plans, sessions (retention journey)
      { label: 'Mentoring', to: '/students/mentoring', icon: 'users' },
      { label: 'Thesis Management', to: '/thesis', icon: 'thesis' },
    ],
  },
  { label: 'Placements', icon: 'briefcase', items: facultyPlacements.flatMap((g) => g.items) },
  {
    label: 'Approvals',
    icon: 'task',
    items: [
      { label: 'Leave approvals', to: '/attendance/leave', icon: 'task' },
      { label: 'Class swaps', to: '/class-swaps', icon: 'refresh' },
    ],
  },
  { label: 'Office', icon: 'building', items: facultyOffice[0].items },
  { items: facultyOffice[1].items },
];

/** The faculty sidebar: everything in one place. */
export const facultyNav = facultyAll;
export const allNavItems = facultyModules.flatMap((m) => m.nav.flatMap((g) => g.items));
