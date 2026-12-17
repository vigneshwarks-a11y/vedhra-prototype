import { useSyncExternalStore } from 'react';

/**
 * Admin portal "View as" (prototype). Three admin levels from the 18 Dec 2026 PM meeting:
 * super admin (every institution), admin (one institution), department head (one school).
 * The brief, numbers and the actions someone may take all follow the role. Saved in this browser.
 */
export type AdminRoleId = 'super' | 'admin' | 'dept';

export type AdminRole = {
  /** Data scope and rights tier: which numbers they see and what they may approve. */
  id: AdminRoleId;
  /** Unique persona key (the “View as” choice). Same as `id` for the three base levels. */
  key: string;
  /** Where this persona lands when switched to (default: My Daily Brief). */
  home?: string;
  /** Level shown in the switcher */
  level: string;
  name: string;
  initials: string;
  title: string;
  /** What this person can see */
  scope: string;
  /** Short scope for chips */
  scopeShort: string;
  /** Institutions in scope (sample) */
  institutions: string[];
  /** What they may decide on their own */
  rights: string;
  /** Approval limit in ₹ lakh; above it, it goes to `approvesFor` */
  approveLimitLakh: number;
  approvesFor: string | null;
};

export const ADMIN_ROLES: AdminRole[] = [
  {
    id: 'super',
    key: 'super',
    level: 'Super admin',
    name: 'Dr. Raghav Menon',
    initials: 'RM',
    title: 'Chairman · Ken42 Group',
    scope: 'All 3 institutions · 4 campuses',
    scopeShort: 'All institutions',
    institutions: ['Ken42 University', 'Ken42 School of Design', 'Ken42 Online'],
    rights: 'Sees every institution. Approves anything. Sets targets for the group.',
    approveLimitLakh: Infinity,
    approvesFor: null,
  },
  {
    id: 'admin',
    key: 'admin',
    level: 'Admin',
    name: 'Dr. Kavitha Iyer',
    initials: 'KI',
    title: 'Registrar · Ken42 University',
    scope: 'Ken42 University · Bengaluru and Pune',
    scopeShort: 'Ken42 University',
    institutions: ['Ken42 University'],
    rights: 'Runs one institution. Approves up to ₹25 lakh; above that goes to the Chairman.',
    approveLimitLakh: 25,
    approvesFor: 'Dr. Raghav Menon, Chairman',
  },
  {
    id: 'dept',
    key: 'dept',
    level: 'Department head',
    name: 'Dr. Suresh Rao',
    initials: 'SR',
    title: 'Head · School of Computing',
    scope: 'School of Computing · Ken42 University',
    scopeShort: 'School of Computing',
    institutions: ['Ken42 University'],
    rights: 'Runs one school. Approves up to ₹2 lakh; above that goes to the Registrar.',
    approveLimitLakh: 2,
    approvesFor: 'Dr. Kavitha Iyer, Registrar',
  },
  /*
   * Functional heads from the Vedhra persona map (Rubina, 17 Dec 2026). They see one institution (the `admin` data
   * scope) and land on their own area. Admissions Head and CIO/CDO are not added yet.
   */
  {
    id: 'admin',
    key: 'vc',
    home: '/admin',
    level: 'Vice-Chancellor',
    name: 'Prof. Anil Deshpande',
    initials: 'AD',
    title: 'Vice-Chancellor · Ken42 University',
    scope: 'Ken42 University · Bengaluru and Pune',
    scopeShort: 'Ken42 University',
    institutions: ['Ken42 University'],
    rights: 'Leads the university: academics, exams, rankings. Approves up to ₹25 lakh; above that goes to the Chairman.',
    approveLimitLakh: 25,
    approvesFor: 'Dr. Raghav Menon, Chairman',
  },
  {
    id: 'admin',
    key: 'finance',
    home: '/admin/intel/fees',
    level: 'Finance Head',
    name: 'Ms. Priya Nair',
    initials: 'PN',
    title: 'Finance Head · Ken42 University',
    scope: 'Ken42 University · fees, budget and refunds',
    scopeShort: 'Ken42 University',
    institutions: ['Ken42 University'],
    rights: 'Runs fees, collections, refunds and the budget. Approves up to ₹10 lakh; above that goes to the Vice-Chancellor.',
    approveLimitLakh: 10,
    approvesFor: 'Prof. Anil Deshpande, Vice-Chancellor',
  },
  {
    id: 'admin',
    key: 'exams',
    home: '/admin/intel/exams',
    level: 'Exam Controller',
    name: 'Dr. Meera Kulkarni',
    initials: 'MK',
    title: 'Controller of Examinations · Ken42 University',
    scope: 'Ken42 University · examinations and results',
    scopeShort: 'Ken42 University',
    institutions: ['Ken42 University'],
    rights: 'Runs exam timetables, eligibility, evaluation and results. Approves up to ₹5 lakh; above that goes to the Vice-Chancellor.',
    approveLimitLakh: 5,
    approvesFor: 'Prof. Anil Deshpande, Vice-Chancellor',
  },
];

const KEY = 'vedhra.admin.role.v1';
/** The persona `key` in view (stored; older saves hold a base id, which is also a key). */
let current: string = (() => {
  try {
    const v = localStorage.getItem(KEY);
    return v && ADMIN_ROLES.some((r) => r.key === v) ? v : 'admin';
  } catch {
    return 'admin';
  }
})();
const listeners = new Set<() => void>();

export function setAdminRole(id: string) {
  if (id === current) return;
  current = id;
  try {
    localStorage.setItem(KEY, id);
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The role the admin portal is viewed as. Re-renders on change. */
export function useAdminRole(): AdminRole {
  const key = useSyncExternalStore(subscribe, () => current);
  return ADMIN_ROLES.find((r) => r.key === key)!;
}

export const adminRoleNow = () => ADMIN_ROLES.find((r) => r.key === current)!;
