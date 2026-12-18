import type { NavGroup } from './nav';
import { hasModule, moduleOf } from '@/screens/admin/roleAccess';

/**
 * Admin portal (routes under /admin). Shaped by the 18 Dec 2026 PM meeting: one portal for super admin, admin and
 * department head ("View as" in the sidebar), a daily brief first, three intelligence areas (academic, examination,
 * fees), rankings, and Support & Request (KAI answers first; unresolved questions come to the admin).
 */
export const adminNav: NavGroup[] = [
  { items: [{ label: 'Home', to: '/admin', icon: 'home' }] },
  // Rubina's Chairman cockpit (17 Dec 2026) and the three pages of it this app lacked; only the Chairman has them
  // Separate items, in the order of her menu
  {
    items: [
      { label: 'Chairman’s Cockpit', to: '/admin/chair/cockpit', icon: 'grid' },
      // Overall user flow (18 Dec): Institutional Performance and Financial Intelligence come back, as in her build
      { label: 'Institutional Performance', to: '/admin/chair/performance', icon: 'building' },
      { label: 'Strategic Goals', to: '/admin/chair/goals', icon: 'target' },
      { label: 'Financial Intelligence', to: '/admin/chair/finance', icon: 'wallet' },
      { label: 'Agentic Tasks', to: '/admin/chair/tasks', icon: 'sparkles' },
    ],
  },
  // Work assigned from the cockpit, for everyone it reaches
  { items: [{ label: 'Tasks', to: '/admin/assigned', icon: 'task' }] },
  // Journey 1 (retention to 96%): VC Goal progress, Dean Progress report, HOD Students needing attention and agents
  // Rows of the overall user flow for the roles added 18 Dec: each has its own screens
  {
    items: [
      { label: 'Readiness', to: '/admin/placement/readiness', icon: 'target' },
      { label: 'Research dashboard', to: '/admin/research/dashboard', icon: 'book' },
      { label: 'NIRF research gaps', to: '/admin/research/gaps', icon: 'trophy' },
      { label: 'Assign to faculty', to: '/admin/research/assign', icon: 'send' },
      { label: 'Research progress', to: '/admin/research/progress', icon: 'chart' },
    ],
  },
  {
    label: 'Intelligence',
    icon: 'chart',
    items: [
      { label: 'Academic', to: '/admin/intel/academic', icon: 'book' },
      { label: 'Examination', to: '/admin/intel/exams', icon: 'exam' },
      { label: 'Fees and Collections', to: '/admin/intel/fees', icon: 'wallet' },
      { label: 'Admissions', to: '/admin/intel/admissions', icon: 'student' },
      { label: 'Ranking and Accreditation', to: '/admin/rankings', icon: 'trophy' },
    ],
  },
  // Budget is its own item, not intelligence: 2027-28 planning is a cycle HODs, Deans, Finance and the VC work through
  { items: [{ label: 'Budgeting', to: '/admin/budget', icon: 'bank' }] },
  { items: [{ label: 'Support & Request', to: '/admin/requests', icon: 'support' }] },
  { items: [{ label: 'Systems and Access', to: '/admin/systems', icon: 'shield' }] },
  {
    label: 'People',
    icon: 'users',
    items: [
      { label: 'Students', to: '/admin/people/students', icon: 'student' },
      { label: 'Faculty', to: '/admin/people/faculty', icon: 'users' },
    ],
  },
  { items: [{ label: 'Events and OD', to: '/admin/campus/events', icon: 'event' }] },
  {
    label: 'Settings',
    icon: 'settings',
    items: [{ label: 'Connectors', to: '/admin/settings/connectors', icon: 'link' }],
  },
];
export const allAdminNavItems = adminNav.flatMap((g) => g.items);

/** The sidebar for one persona (`AdminRole.key`): only the modules that role has (roleAccess). */
export function adminNavFor(roleKey: string): NavGroup[] {
  return adminNav
    .map((g) => ({ ...g, items: g.items.filter((i) => { const m = moduleOf(i.to); return !m || hasModule(roleKey, m); }) }))
    .filter((g) => g.items.length > 0);
}
export const isAdminPath = (p: string) => p === '/admin' || p.startsWith('/admin/');

/** Each “… with KAI” chat (/admin/kai/:task) belongs to the page that opened it: the sidebar lights that page, not Home. */
const KAI_CHAT_HOME: Record<string, string> = {
  queue: '/admin/requests',
  quality: '/admin/requests',
  approvals: '/admin/requests',
  assign: '/admin/people/faculty',
  timetable: '/admin/intel/academic',
  shortage: '/admin/intel/academic',
  'event-od': '/admin/campus/events',
  'internal-marks': '/admin/intel/exams',
  eligibility: '/admin/intel/exams',
  results: '/admin/intel/exams',
  'exam-schedule': '/admin/intel/exams',
  accreditation: '/admin/rankings',
};
/** Pages that live inside another nav item (Approvals, Audit log and Reply quality are part of Support & Request). */
const OWNED_BY: [string, string][] = [
  ['/admin/people/assignments', '/admin/people/faculty'],
  ['/admin/approvals', '/admin/requests'],
  ['/admin/audit', '/admin/requests'],
  ['/admin/quality', '/admin/requests'],
  ['/admin/settings', '/admin'],
  ['/admin/academics', '/admin/intel/academic'],
  ['/admin/term', '/admin/intel/academic'],
  ['/admin/exams', '/admin/intel/exams'],
  ['/admin/decisions', '/admin/assigned'],
  ['/admin/chair/decisions', '/admin/assigned'],
  ['/admin/plan', '/admin/assigned'],
  // Retention to 96% is a goal, not a module: its screens open from the goal's task, so Tasks lights
  ['/admin/retention', '/admin/assigned'],
  ['/admin/intel/budget', '/admin/budget'],
];
export function adminNavPath(p: string): string {
  const act = p.match(/^\/admin\/act\/([a-z]+)/i);
  if (act) {
    const k = act[1].toLowerCase();
    return k.startsWith('fee') ? '/admin/intel/fees' : k.startsWith('ac') ? '/admin/intel/academic' : k.startsWith('ex') ? '/admin/intel/exams' : k.startsWith('rk') ? '/admin/rankings' : k.startsWith('bd') ? '/admin/budget' : '/admin';
  }
  const m = p.match(/^\/admin\/kai\/([^/]+)/);
  if (m) return KAI_CHAT_HOME[m[1]] ?? p;
  // A page under its own sidebar item (Exam scheduling, Settings) lights that item first
  const item = allAdminNavItems.find((i) => i.to !== '/admin' && (p === i.to || p.startsWith(i.to + '/')));
  if (item) return item.to;
  const own = OWNED_BY.find(([from]) => p === from || p.startsWith(from + '/'));
  return own ? own[1] : p;
}
