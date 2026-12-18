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
  /** Where this persona lands when switched to (default: Home). */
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
  /** A demo role with its own Home and only the screens its journeys need (Faculty, Student, and the two P1 roles) */
  lite?: boolean;
};

export const ADMIN_ROLES: AdminRole[] = [
  {
    id: 'super',
    key: 'super',
    level: 'Chairman',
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
    id: 'dept',
    key: 'dept',
    level: 'HOD',
    name: 'Dr. Suresh Rao',
    initials: 'SR',
    title: 'Head of Department · School of Computing',
    scope: 'School of Computing · Ken42 University',
    scopeShort: 'School of Computing',
    institutions: ['Ken42 University'],
    rights: 'Runs one department: its timetable, marks, eligibility, faculty and NAAC evidence. Approves up to ₹2 lakh; above that goes to the Dean.',
    approveLimitLakh: 2,
    approvesFor: 'Prof. Lakshmi Rao, Dean of Academics',
  },
  /*
   * Functional heads from the Vedhra persona map (Rubina, 17 Dec 2026). They see one institution (the `admin` data
   * scope) and land on their own area. Dean, Admissions Head and CIO/CDO added 17 Dec.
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
    home: '/admin',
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
    home: '/admin',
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
  {
    id: 'admin',
    key: 'dean',
    home: '/admin',
    level: 'Dean',
    name: 'Prof. Lakshmi Rao',
    initials: 'LR',
    title: 'Dean of Academics · Ken42 University',
    scope: 'Ken42 University · all schools',
    scopeShort: 'Ken42 University',
    institutions: ['Ken42 University'],
    rights: 'Leads academics across all schools: timetables, exam timetable, outcomes, faculty, NAAC and NIRF. HODs report here. Approves up to ₹5 lakh; above that goes to the Vice-Chancellor.',
    approveLimitLakh: 5,
    approvesFor: 'Prof. Anil Deshpande, Vice-Chancellor',
  },
  {
    id: 'admin',
    key: 'admissions',
    home: '/admin',
    level: 'Admissions Head',
    name: 'Mr. Ravi Kumar',
    initials: 'RK',
    title: 'Head of Admissions · Ken42 University',
    scope: 'Ken42 University · enquiries, applications and seats',
    scopeShort: 'Ken42 University',
    institutions: ['Ken42 University'],
    rights: 'Runs admissions: outreach, offers, counselling and seat fill. Approves up to ₹5 lakh; above that goes to the Vice-Chancellor.',
    approveLimitLakh: 5,
    approvesFor: 'Prof. Anil Deshpande, Vice-Chancellor',
  },
  {
    id: 'admin',
    key: 'cio',
    home: '/admin',
    level: 'CIO / CDO',
    name: 'Mr. Arjun Bhat',
    initials: 'AB',
    title: 'Chief Information and Digital Officer · Ken42 University',
    scope: 'Ken42 University · systems, data and access',
    scopeShort: 'Ken42 University',
    institutions: ['Ken42 University'],
    rights: 'Runs systems, data quality, integrations and who can see what. Approves up to ₹5 lakh; above that goes to the Vice-Chancellor.',
    approveLimitLakh: 5,
    approvesFor: 'Prof. Anil Deshpande, Vice-Chancellor',
  },
  /*
   * Overall user flow (18 Dec 2026): Placement Head and Dean of Research are new roles for their P1 agents; Faculty and
   * Student join "View as" for the connected journeys, with only the screens those journeys need.
   */
  {
    id: 'admin',
    key: 'placement',
    home: '/admin',
    level: 'Placement Head',
    name: 'Ms. Nandini Shetty',
    initials: 'NS',
    title: 'Head of Placements · Ken42 University',
    scope: 'Ken42 University · placement readiness, employers and offers',
    scopeShort: 'Ken42 University',
    institutions: ['Ken42 University'],
    rights: 'Runs placements: readiness, drives, employers and offers. Approves up to ₹2 lakh; above that goes to the Vice-Chancellor.',
    approveLimitLakh: 2,
    approvesFor: 'Prof. Anil Deshpande, Vice-Chancellor',
    lite: true,
  },
  {
    id: 'admin',
    key: 'research',
    home: '/admin',
    level: 'Dean of Research',
    name: 'Prof. Farhan Qureshi',
    initials: 'FQ',
    title: 'Dean of Research · Ken42 University',
    scope: 'Ken42 University · publications, grants and research rankings',
    scopeShort: 'Ken42 University',
    institutions: ['Ken42 University'],
    rights: 'Leads research: publications, grants, citations and the NIRF research parameters. Approves up to ₹5 lakh; above that goes to the Vice-Chancellor.',
    approveLimitLakh: 5,
    approvesFor: 'Prof. Anil Deshpande, Vice-Chancellor',
    lite: true,
  },
];

/** The rows of the overall user flow (18 Dec 2026), in its order. */
const ORDER = ['super', 'vc', 'finance', 'admissions', 'exams', 'dean', 'dept', 'placement', 'research', 'cio'];
ADMIN_ROLES.sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));

const KEY = 'vedhra.admin.role.v1';
/** The persona `key` in view (stored; older saves hold a base id, which is also a key). */
let current: string = (() => {
  try {
    const v = localStorage.getItem(KEY);
    return v && ADMIN_ROLES.some((r) => r.key === v) ? v : 'vc';
  } catch {
    return 'vc';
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

export const subscribeAdminRole = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

/** The role the admin portal is viewed as. Re-renders on change. */
export function useAdminRole(): AdminRole {
  const key = useSyncExternalStore(subscribe, () => current);
  return ADMIN_ROLES.find((r) => r.key === key) ?? ADMIN_ROLES.find((r) => r.key === 'vc')!;
}

export const adminRoleNow = () => ADMIN_ROLES.find((r) => r.key === current) ?? ADMIN_ROLES.find((r) => r.key === 'vc')!;
