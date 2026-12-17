import { useSyncExternalStore } from 'react';

/**
 * Admin portal "View as" (prototype). Three admin levels from the 18 Dec 2026 PM meeting:
 * super admin (every institution), admin (one institution), department head (one school).
 * The brief, numbers and the actions someone may take all follow the role. Saved in this browser.
 */
export type AdminRoleId = 'super' | 'admin' | 'dept';

export type AdminRole = {
  id: AdminRoleId;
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
];

const KEY = 'vedhra.admin.role.v1';
let current: AdminRoleId = (() => {
  try {
    const v = localStorage.getItem(KEY) as AdminRoleId | null;
    return v && ADMIN_ROLES.some((r) => r.id === v) ? v : 'admin';
  } catch {
    return 'admin';
  }
})();
const listeners = new Set<() => void>();

export function setAdminRole(id: AdminRoleId) {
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
  const id = useSyncExternalStore(subscribe, () => current);
  return ADMIN_ROLES.find((r) => r.id === id)!;
}

export const adminRoleNow = () => ADMIN_ROLES.find((r) => r.id === current)!;
