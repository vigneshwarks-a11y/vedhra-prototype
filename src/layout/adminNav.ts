import type { NavGroup } from './nav';

/**
 * Admin portal (routes under /admin). Shaped by the 18 Dec 2026 PM meeting: one portal for super admin, admin and
 * department head ("View as" in the sidebar), a daily brief first, three intelligence areas (academic, examination,
 * fees), rankings, and Support & Request (KAI answers first; unresolved questions come to the admin).
 */
export const adminNav: NavGroup[] = [
  { items: [{ label: 'My daily brief', to: '/admin', icon: 'home' }] },
  {
    label: 'Intelligence',
    icon: 'chart',
    items: [
      { label: 'Academic', to: '/admin/intel/academic', icon: 'book' },
      { label: 'Examination', to: '/admin/intel/exams', icon: 'exam' },
      { label: 'Fees and collections', to: '/admin/intel/fees', icon: 'wallet' },
      { label: 'Rankings and accreditation', to: '/admin/rankings', icon: 'trophy' },
    ],
  },
  {
    label: 'Support',
    icon: 'support',
    items: [
      { label: 'Support & Request', to: '/admin/requests', icon: 'support' },
      { label: 'Approvals', to: '/admin/approvals', icon: 'check' },
      { label: 'Audit log', to: '/admin/audit', icon: 'shield' },
      { label: 'Reply quality', to: '/admin/quality', icon: 'chart' },
    ],
  },
  {
    label: 'Academics',
    icon: 'book',
    items: [
      { label: 'Term and calendar', to: '/admin/term', icon: 'calendar' },
      { label: 'Timetable', to: '/admin/academics/timetable', icon: 'clock' },
      { label: 'Attendance', to: '/admin/academics/attendance', icon: 'attendance' },
    ],
  },
  {
    label: 'Examinations',
    icon: 'exam',
    items: [
      { label: 'Internal marks', to: '/admin/exams/internal', icon: 'task' },
      { label: 'Exam eligibility', to: '/admin/exams/eligibility', icon: 'exam' },
      { label: 'Results', to: '/admin/exams/results', icon: 'trophy' },
    ],
  },
  {
    label: 'Exam scheduling',
    icon: 'calendar',
    items: [
      { label: 'Exam cycles', to: '/admin/exams/cycles', icon: 'calendar' },
      { label: 'Scheduling rules', to: '/admin/exams/rules', icon: 'shield' },
      { label: 'Slot templates', to: '/admin/exams/templates', icon: 'clock' },
      { label: 'Scheduling reports', to: '/admin/exams/reports', icon: 'chart' },
    ],
  },
  {
    label: 'People',
    icon: 'users',
    items: [
      { label: 'Students', to: '/admin/people/students', icon: 'student' },
      { label: 'Faculty', to: '/admin/people/faculty', icon: 'users' },
      { label: 'Teaching assignments', to: '/admin/people/assignments', icon: 'briefcase' },
    ],
  },
  {
    label: 'Campus life',
    icon: 'event',
    items: [
      { label: 'Events and OD', to: '/admin/campus/events', icon: 'event' },
      { label: 'OD rules', to: '/admin/campus/od-rules', icon: 'file' },
    ],
  },
  {
    label: 'Settings',
    icon: 'settings',
    items: [{ label: 'Connectors', to: '/admin/settings/connectors', icon: 'link' }],
  },
];
export const allAdminNavItems = adminNav.flatMap((g) => g.items);
export const isAdminPath = (p: string) => p === '/admin' || p.startsWith('/admin/');
