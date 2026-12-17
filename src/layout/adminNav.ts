import type { NavGroup } from './nav';

/**
 * Admin portal (routes under /admin). Shaped by the 18 Dec 2026 PM meeting: one portal for super admin, admin and
 * department head ("View as" in the sidebar), a daily brief first, three intelligence areas (academic, examination,
 * fees), rankings, and Support & Request (KAI answers first; unresolved questions come to the admin).
 */
export const adminNav: NavGroup[] = [
  { items: [{ label: 'My Daily Brief', to: '/admin', icon: 'home' }] },
  {
    label: 'Intelligence',
    icon: 'chart',
    items: [
      { label: 'Academic', to: '/admin/intel/academic', icon: 'book' },
      { label: 'Examination', to: '/admin/intel/exams', icon: 'exam' },
      { label: 'Fees and Collections', to: '/admin/intel/fees', icon: 'wallet' },
      { label: 'Budget', to: '/admin/intel/budget', icon: 'chart' },
      { label: 'Ranking and Accreditation', to: '/admin/rankings', icon: 'trophy' },
    ],
  },
  { items: [{ label: 'Support & Request', to: '/admin/requests', icon: 'support' }] },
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
      { label: 'Teaching Assignments', to: '/admin/people/assignments', icon: 'briefcase' },
    ],
  },
  {
    label: 'Campus Life',
    icon: 'event',
    items: [
      { label: 'Events and OD', to: '/admin/campus/events', icon: 'event' },
      { label: 'OD Rules', to: '/admin/campus/od-rules', icon: 'file' },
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

/** Each “… with KAI” chat (/admin/kai/:task) belongs to the page that opened it: the sidebar lights that page, not My Daily Brief. */
const KAI_CHAT_HOME: Record<string, string> = {
  queue: '/admin/requests',
  quality: '/admin/requests',
  approvals: '/admin/requests',
  assign: '/admin/people/assignments',
  timetable: '/admin/intel/academic',
  shortage: '/admin/intel/academic',
  'event-od': '/admin/campus/events',
  'internal-marks': '/admin/intel/exams',
  eligibility: '/admin/intel/exams',
  results: '/admin/intel/exams',
  'exam-schedule': '/admin/exams/cycles',
  accreditation: '/admin/rankings',
};
/** Pages that live inside another nav item (Approvals, Audit log and Reply quality are part of Support & Request). */
const OWNED_BY: [string, string][] = [
  ['/admin/approvals', '/admin/requests'],
  ['/admin/audit', '/admin/requests'],
  ['/admin/quality', '/admin/requests'],
  ['/admin/settings', '/admin'],
  ['/admin/academics', '/admin/intel/academic'],
  ['/admin/term', '/admin/intel/academic'],
  ['/admin/exams', '/admin/intel/exams'],
  ['/admin/decisions', '/admin'],
];
export function adminNavPath(p: string): string {
  const act = p.match(/^\/admin\/act\/([a-z]+)/i);
  if (act) {
    const k = act[1].toLowerCase();
    return k.startsWith('fee') ? '/admin/intel/fees' : k.startsWith('ac') ? '/admin/intel/academic' : k.startsWith('ex') ? '/admin/intel/exams' : k.startsWith('rk') ? '/admin/rankings' : k.startsWith('bud') ? '/admin/intel/budget' : '/admin';
  }
  const m = p.match(/^\/admin\/kai\/([^/]+)/);
  if (m) return KAI_CHAT_HOME[m[1]] ?? p;
  // A page under its own sidebar item (Exam scheduling, Settings) lights that item first
  const item = allAdminNavItems.find((i) => i.to !== '/admin' && (p === i.to || p.startsWith(i.to + '/')));
  if (item) return item.to;
  const own = OWNED_BY.find(([from]) => p === from || p.startsWith(from + '/'));
  return own ? own[1] : p;
}
