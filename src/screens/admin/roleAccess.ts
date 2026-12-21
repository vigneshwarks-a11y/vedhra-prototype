import { useSyncExternalStore } from 'react';
import type { Category } from '@/data/admin/brief.sample';

/**
 * What each admin persona sees (Rubina's persona map, 17 Dec 2026). One place decides the sidebar modules, the tabs
 * inside each module and which topics reach the daily brief. Keyed by `AdminRole.key`.
 */
export type AdminModule =
  | 'brief'
  | 'academic'
  | 'exams'
  | 'fees'
  | 'budget'
  | 'admissions'
  | 'rankings'
  | 'support'
  | 'systems'
  | 'students'
  | 'faculty'
  | 'assignments'
  | 'events'
  /** Rubina's Chairman cockpit (17 Dec 2026) */
  | 'chair'
  /** Agentic Tasks: KAI agents for each stakeholder (review 18 Dec 2026) */
  | 'agents'
  /** Placement Head's own screens */
  | 'placement'
  /** Dean of Research's own screens */
  | 'research'
  /** Command & Decision Dashboard (Rubina, 21 Dec 2026): institutional priorities (extends Strategic Goals) */
  | 'priorities'
  /** Explore hub over the Intelligence pages; domains per role inside it */
  | 'explore'
  /** Personal follows, pins to Today and saved views */
  | 'following'
  /** Institutional history: decisions, assumptions, documents and outcomes */
  | 'history';

/** Tabbed areas: the tab ids each persona gets (missing = every tab). */
export type TabArea = 'academic' | 'exams' | 'fees' | 'rankings' | 'budget';

type Access = { modules: AdminModule[]; tabs?: Partial<Record<TabArea, string[]>>; focus: Category[] | 'all'; why: string };

const EVERYTHING: AdminModule[] = ['brief', 'academic', 'exams', 'fees', 'budget', 'admissions', 'rankings', 'support', 'systems', 'students', 'faculty', 'assignments', 'events'];

/**
 * Command & Decision Dashboard pages (requirements §C). Priorities, Following and History: every admin role (History
 * and Priorities are scoped to the role's own area inside the page). Explore: every role but the CIO / CDO (N/A:
 * owns systems, not institutional domains), so the CIO entry lists the other three only.
 */
const DASHBOARD: AdminModule[] = ['priorities', 'explore', 'following', 'history'];

export const ROLE_ACCESS: Record<string, Access> = {
  super: { modules: [...EVERYTHING, 'chair', 'agents', ...DASHBOARD], focus: 'all', why: 'Chairman: every module across the group.' },
  vc: {
    modules: ['brief', 'academic', 'exams', 'fees', 'budget', 'admissions', 'rankings', 'support', 'students', 'faculty', 'events', 'systems', 'agents', ...DASHBOARD],
    tabs: { academic: ['overview', 'risk'], exams: ['overview', 'results'], fees: ['command', 'forecast', 'collections', 'risk'] },
    focus: 'all',
    why: 'Vice-Chancellor cockpit: outcomes and risks, not the working pages.',
  },
  dean: {
    modules: ['brief', 'academic', 'exams', 'budget', 'rankings', 'support', 'students', 'faculty', 'assignments', 'events', 'agents', ...DASHBOARD],
    tabs: { exams: ['overview', 'timetable', 'results'] },
    focus: ['student', 'exams', 'faculty', 'rankings', 'risk'],
    why: 'Dean: academics across every school. Builds the class timetable with KAI and sees the exam timetable the Controller of Examinations publishes, owns outcomes, NAAC and NIRF, reviews the schools’ budget proposals, and the HODs report here.',
  },
  dept: {
    modules: ['brief', 'academic', 'exams', 'budget', 'rankings', 'support', 'students', 'faculty', 'assignments', 'events', 'agents', ...DASHBOARD],
    tabs: { exams: ['overview', 'internal', 'eligibility', 'results'], rankings: ['overview', 'naac', 'plans', 'gaps'] },
    focus: ['student', 'exams', 'faculty', 'support', 'risk'],
    why: 'HOD: one department. Its students, faculty, internal marks, eligibility, NAAC evidence and its budget proposal.',
  },
  finance: {
    modules: ['brief', 'fees', 'budget', 'support', 'students', 'faculty', 'agents', ...DASHBOARD],
    focus: ['fees'],
    why: 'Finance Head: fees, collections, refunds, the budget and faculty pay.',
  },
  exams: {
    modules: ['brief', 'exams', 'support', 'students', 'agents', ...DASHBOARD],
    focus: ['exams', 'risk'],
    why: 'Exam Controller: exam timetables, marks, eligibility and results.',
  },
  admissions: {
    modules: ['brief', 'admissions', 'agents', ...DASHBOARD],
    focus: [],
    why: 'Admissions Head: enquiries, applications, offers and seats.',
  },
  placement: { modules: ['brief', 'placement', 'agents', ...DASHBOARD], focus: [], why: 'Placement Head: readiness, drives, employers and offers against the 90% goal.' },
  research: { modules: ['brief', 'research', 'rankings', 'agents', ...DASHBOARD], focus: [], why: 'Dean of Research: publications, grants, citations and the NIRF research parameters.' },
  cio: {
    modules: ['brief', 'systems', 'support', 'priorities', 'following', 'history'],
    focus: [],
    why: 'CIO / CDO: systems, data quality, integrations and access.',
  },
};

/* ── Editable access (Systems and Access): module overrides per role, saved in this browser ── */
const ACCESS_KEY = 'vedhra.admin.access.v1';
let overrides: Record<string, AdminModule[]> = (() => {
  try {
    return JSON.parse(localStorage.getItem(ACCESS_KEY) ?? '{}');
  } catch {
    return {};
  }
})();
let version = 0;
const accessListeners = new Set<() => void>();
function saveOverrides(next: Record<string, AdminModule[]>) {
  overrides = next;
  version++;
  try {
    localStorage.setItem(ACCESS_KEY, JSON.stringify(next));
  } catch {
    /* this visit only */
  }
  accessListeners.forEach((l) => l());
}
/** Turn one module on or off for a role. Home (the brief) cannot be turned off. */
export function setModule(roleKey: string, m: AdminModule, on: boolean) {
  if (m === 'brief') return;
  const cur = accessOf(roleKey).modules;
  saveOverrides({ ...overrides, [roleKey]: on ? [...new Set([...cur, m])] : cur.filter((x) => x !== m) });
}
export const resetAccess = () => saveOverrides({});
export const accessChanged = (roleKey: string) => !!overrides[roleKey];
/** Re-render when access is edited. */
export function useAccessVersion() {
  return useSyncExternalStore(
    (l) => {
      accessListeners.add(l);
      return () => {
        accessListeners.delete(l);
      };
    },
    () => version,
  );
}

const accessOf = (roleKey: string): Access => {
  const base = ROLE_ACCESS[roleKey] ?? ROLE_ACCESS.vc;
  return overrides[roleKey] ? { ...base, modules: overrides[roleKey] } : base;
};

/** Sidebar path → module. */
export const NAV_MODULE: Record<string, AdminModule> = {
  '/admin': 'brief',
  '/admin/intel/academic': 'academic',
  '/admin/intel/exams': 'exams',
  '/admin/intel/fees': 'fees',
  '/admin/budget': 'budget',
  '/admin/intel/admissions': 'admissions',
  '/admin/rankings': 'rankings',
  '/admin/requests': 'support',
  '/admin/systems': 'systems',
  '/admin/settings/connectors': 'systems',
  '/admin/people/students': 'students',
  '/admin/people/faculty': 'faculty',
  '/admin/campus/events': 'events',
  '/admin/chair/cockpit': 'chair',
  '/admin/chair/goals': 'chair',
  '/admin/chair/performance': 'chair',
  '/admin/chair/finance': 'chair',
  '/admin/chair/decisions': 'chair',
  '/admin/placement': 'placement',
  '/admin/research': 'research',
  '/admin/chair/tasks': 'agents',
  '/admin/priorities': 'priorities',
  '/admin/explore': 'explore',
  '/admin/following': 'following',
  '/admin/history': 'history',
  // Journey 1: VC, Dean, HOD (and the Chairman) have Academic
  '/admin/retention': 'academic',
};

/** The module a sidebar path belongs to: exact, else the nearest parent ('/admin/placement/readiness' → 'placement') */
export function moduleOf(path: string): AdminModule | undefined {
  if (NAV_MODULE[path]) return NAV_MODULE[path];
  const k = Object.keys(NAV_MODULE)
    .filter((x) => x !== '/admin' && path.startsWith(x + '/'))
    .sort((a, b) => b.length - a.length)[0];
  return k ? NAV_MODULE[k] : undefined;
}
export const hasModule = (roleKey: string, m: AdminModule) => accessOf(roleKey).modules.includes(m);

/** Tabs this persona sees in an area, in the order given. */
export function allowedTabs<T extends { id: string }>(roleKey: string, area: TabArea, tabs: T[]): T[] {
  const only = accessOf(roleKey).tabs?.[area];
  return only ? tabs.filter((t) => only.includes(t.id)) : tabs;
}
export const tabAllowed = (roleKey: string, area: TabArea, id: string) => {
  const only = accessOf(roleKey).tabs?.[area];
  return !only || only.includes(id);
};

/** Working pages that are tabs of a section: path prefix → [area, tab id]. */
const TAB_PAGES: [string, TabArea, string][] = [
  ['/admin/academics/attendance', 'academic', 'attendance'],
  ['/admin/academics/timetable', 'academic', 'timetable'],
  ['/admin/kai/timetable', 'academic', 'timetable'],
  ['/admin/term', 'academic', 'calendar'],
  ['/admin/exams/cycles', 'exams', 'timetable'],
  ['/admin/exams/rules', 'exams', 'timetable'],
  ['/admin/exams/templates', 'exams', 'timetable'],
  ['/admin/exams/reports', 'exams', 'timetable'],
  ['/admin/kai/exam-schedule', 'exams', 'timetable'],
  ['/admin/exams/internal', 'exams', 'internal'],
  ['/admin/kai/internal-marks', 'exams', 'internal'],
  ['/admin/exams/eligibility', 'exams', 'eligibility'],
  ['/admin/kai/eligibility', 'exams', 'eligibility'],
  ['/admin/exams/results', 'exams', 'results'],
  ['/admin/kai/results', 'exams', 'results'],
];

/** Who creates, runs eligibility for and publishes the exam timetable: the Controller of Examinations (the Chairman sees every page) */
export const schedulesExams = (roleKey: string) => roleKey === 'exams' || roleKey === 'super';

/**
 * Can this persona open the page? `navPath` is the sidebar item the page belongs to (adminNavPath).
 * Returns null when it can, or the reason when it cannot.
 */
export function blockedReason(roleKey: string, pathname: string, navPath: string): string | null {
  // §C: connected capacity and scenarios are also read by Finance (finance impact) and Admissions (intake impact),
  // who have no Rankings module; the Dean of Research has Rankings but scenarios are not their decision (N/A)
  const cs = pathname.match(/^\/admin\/rankings\/(capacity|scenarios)(\/|$)/);
  if (cs) {
    if (roleKey === 'finance' || roleKey === 'admissions') return null;
    if (cs[1] === 'scenarios' && roleKey === 'research') return 'tab';
  }
  const m = moduleOf(navPath);
  if (m && !hasModule(roleKey, m)) return 'module';
  if ((pathname.startsWith('/admin/people/assignments') || pathname === '/admin/kai/assign') && !hasModule(roleKey, 'assignments')) return 'tab';
  if (pathname.startsWith('/admin/requests/concern') && !seesTeacherConcerns(roleKey)) return 'module';
  // Rubina, section 8: the Controller of Examinations alone creates and publishes the exam timetable with KAI; others
  // with the Exam timetable tab see it read-only
  if ((pathname === '/admin/kai/exam-schedule' || /^\/admin\/exams\/cycles\/[^/]+\/publish/.test(pathname)) && !schedulesExams(roleKey)) return 'tab';
  const tp = TAB_PAGES.find(([p]) => pathname === p || pathname.startsWith(p + '/'));
  if (tp && !tabAllowed(roleKey, tp[1], tp[2])) return 'tab';
  return null;
}

/** Brief topics for this persona (`all` = every topic their tuning allows). */
export const briefFocus = (roleKey: string) => accessOf(roleKey).focus;
export const inFocus = (roleKey: string, c: Category) => {
  const f = accessOf(roleKey).focus;
  return f === 'all' || f.includes(c);
};
export const accessNote = (roleKey: string) => accessOf(roleKey).why;
/** Leadership roles that approve what others send up. */
export const approvesForOthers = (roleKey: string) => ['super', 'vc', 'dean'].includes(roleKey);
/** Who may change access: the Chairman and the CIO / CDO (Rubina's map: data and agent administration). The VC can look. */
export const editsAccess = (roleKey: string) => ['super', 'cio'].includes(roleKey);

/** Support & Request teams each functional head handles (missing = every team in scope). */
const ROLE_TEAMS: Record<string, string[]> = {
  // The Chairman sees service numbers across the group, never individual staff requests (e.g. a travel claim)
  super: [],
  finance: ['finance'],
  exams: ['exam'],
  admissions: ['admissions'],
  cio: ['it'],
  dean: ['academic', 'exam', 'fdesk', 'research', 'library'],
};
export const supportTeams = (roleKey: string) => ROLE_TEAMS[roleKey] ?? null;
/** Question types on the Support overview for each functional head (missing = all). */
const ROLE_TYPES: Record<string, string[]> = {
  finance: ['Fees and payments'],
  exams: ['Exams and results'],
  admissions: ['Certificates and documents', 'Other'],
  cio: ['Other'],
  dean: ['Exams and results', 'Attendance', 'Certificates and documents'],
};
export const supportTypes = (roleKey: string) => ROLE_TYPES[roleKey] ?? null;
/** Complaints about teachers are confidential: academic leadership only (never Finance, Exams, Admissions or IT). */
export const seesTeacherConcerns = (roleKey: string) => ['super', 'vc', 'dean', 'dept'].includes(roleKey);
