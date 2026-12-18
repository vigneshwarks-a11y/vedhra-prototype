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
  | 'chair';

/** Tabbed areas: the tab ids each persona gets (missing = every tab). */
export type TabArea = 'academic' | 'exams' | 'fees' | 'rankings' | 'budget';

type Access = { modules: AdminModule[]; tabs?: Partial<Record<TabArea, string[]>>; focus: Category[] | 'all'; why: string };

const EVERYTHING: AdminModule[] = ['brief', 'academic', 'exams', 'fees', 'budget', 'admissions', 'rankings', 'support', 'systems', 'students', 'faculty', 'assignments', 'events'];

export const ROLE_ACCESS: Record<string, Access> = {
  super: { modules: [...EVERYTHING, 'chair'], focus: 'all', why: 'Chairman: every module across the group.' },
  vc: {
    modules: ['brief', 'academic', 'exams', 'fees', 'budget', 'admissions', 'rankings', 'support', 'students', 'faculty', 'events', 'systems'],
    tabs: { academic: ['overview', 'risk'], exams: ['overview', 'results'], fees: ['command', 'forecast', 'collections', 'risk'] },
    focus: 'all',
    why: 'Vice-Chancellor cockpit: outcomes and risks, not the working pages.',
  },
  dean: {
    modules: ['brief', 'academic', 'exams', 'budget', 'rankings', 'support', 'students', 'faculty', 'assignments', 'events'],
    tabs: { exams: ['overview', 'timetable', 'results'] },
    focus: ['student', 'exams', 'faculty', 'rankings', 'risk'],
    why: 'Dean: academics across every school. Builds the class and exam timetables, owns outcomes, NAAC and NIRF, reviews the schools’ budget proposals, and the HODs report here.',
  },
  dept: {
    modules: ['brief', 'academic', 'exams', 'budget', 'rankings', 'support', 'students', 'faculty', 'assignments', 'events'],
    tabs: { exams: ['overview', 'internal', 'eligibility', 'results'], rankings: ['overview', 'naac', 'plans', 'gaps'] },
    focus: ['student', 'exams', 'faculty', 'support', 'risk'],
    why: 'HOD: one department. Its students, faculty, internal marks, eligibility, NAAC evidence and its budget proposal.',
  },
  finance: {
    modules: ['brief', 'fees', 'budget', 'support', 'students', 'faculty'],
    focus: ['fees'],
    why: 'Finance Head: fees, collections, refunds, the budget and faculty pay.',
  },
  exams: {
    modules: ['brief', 'exams', 'support', 'students'],
    focus: ['exams', 'risk'],
    why: 'Exam Controller: exam timetables, marks, eligibility and results.',
  },
  admissions: {
    modules: ['brief', 'admissions'],
    focus: [],
    why: 'Admissions Head: enquiries, applications, offers and seats.',
  },
  cio: {
    modules: ['brief', 'systems', 'support'],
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
  '/admin/chair/finance': 'chair',
  '/admin/chair/decisions': 'chair',
  '/admin/chair/tasks': 'chair',
};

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

/**
 * Can this persona open the page? `navPath` is the sidebar item the page belongs to (adminNavPath).
 * Returns null when it can, or the reason when it cannot.
 */
export function blockedReason(roleKey: string, pathname: string, navPath: string): string | null {
  const m = NAV_MODULE[navPath];
  if (m && !hasModule(roleKey, m)) return 'module';
  if ((pathname.startsWith('/admin/people/assignments') || pathname === '/admin/kai/assign') && !hasModule(roleKey, 'assignments')) return 'tab';
  if (pathname.startsWith('/admin/requests/concern') && !seesTeacherConcerns(roleKey)) return 'module';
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
