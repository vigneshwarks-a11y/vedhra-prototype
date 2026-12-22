import type { NavGroup, NavItem } from './nav';
import type { IconName } from '@/components/Icon';
import { hasModule, moduleOf } from '@/screens/admin/roleAccess';

/**
 * Admin portal (routes under /admin). Shaped by the 18 Dec 2026 PM meeting: one portal for super admin, admin and
 * department head ("View as" in the sidebar), a daily brief first, three intelligence areas (academic, examination,
 * fees), rankings, and Support & Request (KAI answers first; unresolved questions come to the admin).
 *
 * Sidebar reorganisation (21 Dec 2026): every page keeps its route, label and icon; only the grouping changed. Primary
 * items first (Home, the role's Priorities or Strategic Goals, Explore, Following, History), then collapsible groups
 * that fit the role. Access still comes from roleAccess (nothing is added to a role); empty groups are left out and a
 * group left with one item shows that item on its own.
 */
const ITEM = {
  home: { label: 'Home', to: '/admin', icon: 'home' },
  // Command & Decision Dashboard (Rubina, 21 Dec 2026): her top tabs after Today (Today is the Overview tab of Home)
  priorities: { label: 'Priorities', to: '/admin/priorities', icon: 'target' },
  explore: { label: 'Explore', to: '/admin/explore', icon: 'search' },
  following: { label: 'Following', to: '/admin/following', icon: 'eye' },
  history: { label: 'History', to: '/admin/history', icon: 'clock' },
  // Rubina's Chairman cockpit (17 Dec 2026) and the pages of it this app lacked; only the Chairman has them
  cockpit: { label: 'Chairman’s Cockpit', to: '/admin/chair/cockpit', icon: 'grid' },
  performance: { label: 'Institutional Performance', to: '/admin/chair/performance', icon: 'building' },
  goals: { label: 'Strategic Goals', to: '/admin/chair/goals', icon: 'target' },
  chairFinance: { label: 'Financial Intelligence', to: '/admin/chair/finance', icon: 'wallet' },
  agents: { label: 'Agentic Tasks', to: '/admin/chair/tasks', icon: 'sparkles' },
  // Work assigned from the cockpit, for everyone it reaches
  tasks: { label: 'Tasks', to: '/admin/assigned', icon: 'task' },
  // Rows of the overall user flow for the roles added 18 Dec: each has its own screens
  readiness: { label: 'Readiness', to: '/admin/placement/readiness', icon: 'target' },
  researchDash: { label: 'Research dashboard', to: '/admin/research/dashboard', icon: 'book' },
  researchGaps: { label: 'NIRF research gaps', to: '/admin/research/gaps', icon: 'trophy' },
  researchAssign: { label: 'Assign to faculty', to: '/admin/research/assign', icon: 'send' },
  researchProgress: { label: 'Research progress', to: '/admin/research/progress', icon: 'chart' },
  academic: { label: 'Academic', to: '/admin/intel/academic', icon: 'book' },
  exams: { label: 'Examination', to: '/admin/intel/exams', icon: 'exam' },
  fees: { label: 'Fees and Collections', to: '/admin/intel/fees', icon: 'wallet' },
  admissions: { label: 'Admissions', to: '/admin/intel/admissions', icon: 'student' },
  rankings: { label: 'Ranking and Accreditation', to: '/admin/rankings', icon: 'trophy' },
  // Budget is its own item, not intelligence: 2027-28 planning is a cycle HODs, Deans, Finance and the VC work through
  budget: { label: 'Budgeting', to: '/admin/budget', icon: 'bank' },
  support: { label: 'Support & Request', to: '/admin/requests', icon: 'support' },
  systems: { label: 'Systems and Access', to: '/admin/systems', icon: 'shield' },
  // People and Settings keep their sub-pages, shown under a caption inside their group (listed last in a group, so the
  // caption only heads its own pages)
  students: { label: 'Students', to: '/admin/people/students', icon: 'student', caption: 'People' },
  faculty: { label: 'Faculty', to: '/admin/people/faculty', icon: 'users', caption: 'People' },
  events: { label: 'Events and OD', to: '/admin/campus/events', icon: 'event' },
  connectors: { label: 'Connectors', to: '/admin/settings/connectors', icon: 'link', caption: 'Settings' },
} satisfies Record<string, NavItem>;
type ItemKey = keyof typeof ITEM;
type Layout = { label?: string; icon?: IconName; items: ItemKey[] }[];

const PRIMARY: ItemKey[] = ['home', 'cockpit', 'goals', 'priorities', 'explore', 'following', 'history'];
const WORK = { label: 'Task Management', icon: 'task', items: ['agents', 'tasks'] } satisfies Layout[number];
const ADMINISTRATION = { label: 'Administration', icon: 'building', items: ['events', 'support', 'systems', 'students', 'faculty', 'connectors'] } satisfies Layout[number];

/** The Chairman's sidebar (Rubina's hierarchy). It is also the full list and the home group of any page a role is given later. */
const CHAIR_LAYOUT: Layout = [
  { items: PRIMARY },
  // Placement and research pages belong to their heads; listed here only as their home group (the Chairman has neither module)
  { label: 'Intelligence', icon: 'chart', items: ['performance', 'academic', 'exams', 'admissions', 'rankings', 'readiness', 'researchDash', 'researchProgress', 'researchAssign', 'researchGaps'] },
  { label: 'Finance', icon: 'bank', items: ['chairFinance', 'budget', 'fees'] },
  WORK,
  ADMINISTRATION,
];

/** Each role's grouping (same principles, not an identical sidebar). Only the role's own modules appear (adminNavFor). */
const ROLE_LAYOUT: Record<string, Layout> = {
  super: CHAIR_LAYOUT,
  // Vice-Chancellor: institutional priorities, performance and decisions
  vc: [
    { items: PRIMARY },
    { label: 'Intelligence', icon: 'chart', items: ['academic', 'exams', 'admissions', 'rankings'] },
    { label: 'Finance', icon: 'bank', items: ['budget', 'fees'] },
    WORK,
    ADMINISTRATION,
  ],
  // Dean: academics and the school
  dean: [
    { items: PRIMARY },
    { label: 'Intelligence', icon: 'chart', items: ['academic', 'exams', 'rankings'] },
    { label: 'Finance', icon: 'bank', items: ['budget'] },
    WORK,
    { label: 'Administration', icon: 'building', items: ['events', 'support', 'students', 'faculty'] },
  ],
  // HOD: the department's operations
  dept: [
    { items: PRIMARY },
    { label: 'Intelligence', icon: 'chart', items: ['academic', 'exams', 'rankings'] },
    { label: 'Finance', icon: 'bank', items: ['budget'] },
    WORK,
    { label: 'Administration', icon: 'building', items: ['events', 'support', 'students', 'faculty'] },
  ],
  // Finance Head: finance, budgeting and collections
  finance: [
    { items: PRIMARY },
    { label: 'Finance', icon: 'bank', items: ['budget', 'fees'] },
    WORK,
    { label: 'Administration', icon: 'building', items: ['support', 'students', 'faculty'] },
  ],
  // Controller of Examinations: exams, eligibility and results (all inside Examination), the candidates and exam queries
  exams: [
    { items: PRIMARY },
    { label: 'Intelligence', icon: 'chart', items: ['exams'] },
    WORK,
    { label: 'Administration', icon: 'building', items: ['support', 'students'] },
  ],
  // Admissions Head: applications and enrolment
  admissions: [{ items: PRIMARY }, { label: 'Intelligence', icon: 'chart', items: ['admissions'] }, WORK],
  // Placement Head: readiness and outcomes
  placement: [{ items: PRIMARY }, { label: 'Placements', icon: 'target', items: ['readiness'] }, WORK],
  // Dean of Research: publications, grants and the NIRF research parameters
  research: [
    { items: PRIMARY },
    { label: 'Research', icon: 'book', items: ['researchDash', 'researchProgress', 'researchAssign', 'researchGaps', 'rankings'] },
    WORK,
  ],
  // CIO / CDO: systems, integrations, data quality and access
  cio: [
    { items: PRIMARY },
    WORK,
    { label: 'Administration', icon: 'building', items: ['systems', 'support', 'connectors'] },
  ],
};

/** Every admin page in the sidebar, Chairman order (breadcrumbs and active-item lookups use this list). */
export const adminNav: NavGroup[] = CHAIR_LAYOUT.map((g) => ({ ...g, items: g.items.map((k) => ITEM[k] as NavItem) }));
export const allAdminNavItems: NavItem[] = Object.values(ITEM);

const allowed = (roleKey: string, i: NavItem) => {
  const m = moduleOf(i.to);
  return (!m || hasModule(roleKey, m)) && !(i.to === '/admin/priorities' && chairOwnsGoals(roleKey));
};

/** The sidebar for one persona (`AdminRole.key`): only the modules that role has (roleAccess), grouped for that role. */
export function adminNavFor(roleKey: string): NavGroup[] {
  const layout = ROLE_LAYOUT[roleKey] ?? CHAIR_LAYOUT;
  const groups: NavGroup[] = layout.map((g) => ({ ...g, items: g.items.map((k) => ITEM[k] as NavItem).filter((i) => allowed(roleKey, i)) }));
  // A page the role is given later (Systems and Access) but its layout does not place joins the Chairman's group for it
  const placed = new Set(groups.flatMap((g) => g.items.map((i) => i.to)));
  for (const cg of adminNav) {
    const extra = cg.items.filter((i) => !placed.has(i.to) && allowed(roleKey, i));
    if (!extra.length) continue;
    const home = groups.find((g) => g.label === cg.label) ?? (groups.push({ label: cg.label, icon: cg.icon, items: [] }), groups[groups.length - 1]);
    home.items.push(...extra);
  }
  return (
    groups
      .filter((g) => g.items.length > 0)
      // A group with a single page shows that page on its own (no one-item folder)
      .map((g) => (g.label && g.items.length === 1 ? { items: g.items.map(({ caption: _c, ...i }) => i) } : g))
  );
}
/**
 * Priorities and Strategic Goals are one list of objectives (priorityStore reads the Chairman's goals). The Chairman keeps
 * Rubina's cockpit wording, "Strategic Goals", as his one menu item; Priorities stays reachable from it (the "Priorities"
 * button and every goal row open /admin/priorities) and lights Strategic Goals. Every other role has Priorities.
 */
const chairOwnsGoals = (roleKey: string) => hasModule(roleKey, 'chair');

/** The sidebar item to light for this persona (adminNavPath, then the role's own menu) */
export function adminNavPathFor(roleKey: string, p: string): string {
  const base = adminNavPath(p);
  if ((base === '/admin/priorities' || base.startsWith('/admin/priorities/')) && chairOwnsGoals(roleKey)) return '/admin/chair/goals';
  // Connected capacity and scenarios: Finance and Admissions read them from Explore (no Rankings item of their own)
  if (/^\/admin\/rankings\/(capacity|scenarios)(\/|$)/.test(p) && !hasModule(roleKey, 'rankings')) return '/admin/explore';
  return base;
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
