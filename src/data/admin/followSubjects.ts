/* eslint-disable @typescript-eslint/no-explicit-any */
import { INSTX, SCHOOLS } from '@/data/admin/group.sample';
import { CAPITAL_PROJECTS, DATA_AS_OF, FACULTY_POSTS, HOSTELS, SCHOLARSHIPS } from '@/data/admin/institutionOps.sample';
import { GROUP_AT_RISK, RETENTION_NOW } from '@/data/shared/retentionJourney';
import { totals as placementTotals } from '@/data/shared/placement';
import { GOAL_SUGGESTIONS, PERSONA_GOALS, type GoalSuggestion } from '@/data/admin/goals.sample';
import type { Category } from '@/data/admin/brief.sample';
import { blockedReason } from '@/screens/admin/roleAccess';
import { adminNavPath } from '@/layout/adminNav';
import { DOMAIN_ROLES } from '@/screens/admin/explore/domains';

/**
 * Subjects an admin persona can follow (Following, requirement R-4.8). Every "latest change" line is worked out from the
 * app's own sources (one source per number): the group data, institution operations, the retention journey, the
 * placement data and the business priorities in Tune my brief. `roles` lists the personas the subject belongs to.
 */
export type SubjectDef = {
  id: string;
  title: string;
  subjectType: string;
  /** Latest change, computed now */
  signal: () => string;
  targetRoute: string;
  /** Other existing investigations of the same subject, for roles that may not open targetRoute (first permitted wins) */
  alt?: string[];
  source: string;
  roles: string[];
};

/**
 * May this persona open this route? The role map (roleAccess) plus the Explore domain's own roles (DOMAIN_ROLES); a
 * domain slug that does not exist is not a destination. No access is granted here: it only picks among existing routes.
 */
export function canOpenRoute(roleKey: string, route: string): boolean {
  const path = route.split('?')[0].split('#')[0];
  const dm = path.match(/^\/admin\/explore\/domain\/([^/]+)/);
  if (dm && !(DOMAIN_ROLES as Record<string, string[]>)[dm[1]]?.includes(roleKey)) return false;
  return !blockedReason(roleKey, path, adminNavPath(path));
}
/** The first destination of a subject this persona may open (or its own route, shown as plain text, if none) */
export const routeFor = (roleKey: string, s: Pick<SubjectDef, 'targetRoute' | 'alt'>) => [s.targetRoute, ...(s.alt ?? [])].find((r) => canOpenRoute(roleKey, r)) ?? s.targetRoute;

const ALL_ADMIN = ['super', 'vc', 'dean', 'dept', 'finance', 'exams', 'admissions', 'placement', 'research', 'cio'];
const n = (x: number) => Math.round(x).toLocaleString('en-IN');
const ku = (INSTX as any).ku;
const comp = (SCHOOLS as any[]).find((s) => s.id === 'comp');

export const SUBJECTS: SubjectDef[] = [
  {
    id: 'faculty-capacity-comp',
    title: 'Faculty capacity · School of Computing',
    subjectType: 'Cross-functional indicator',
    signal: () => {
      const posts = FACULTY_POSTS.comp;
      return `Ratio ${(comp.students / comp.faculty).toFixed(1)}:1 with ${comp.faculty} of ${posts.sanctioned} posts filled; ${posts.offers} offers out`;
    },
    targetRoute: '/admin/rankings/capacity',
    source: 'Faculty records · group data',
    roles: ['super', 'vc', 'dean', 'dept', 'research'],
  },
  {
    id: 'nirf-ku',
    title: 'NIRF University · Ken42 University',
    subjectType: 'NIRF indicator',
    signal: () => `Rank ${ku.nirf.predicted} (from ${ku.nirf.prevRank}); score ${ku.nirf.today} against ${ku.nirf.goal} for the top 10`,
    targetRoute: '/admin/rankings',
    source: 'Rankings · NIRF data',
    roles: ['super', 'vc', 'dean', 'research'],
  },
  {
    id: 'naac-ku',
    title: 'NAAC readiness · Ken42 University',
    subjectType: 'Accreditation',
    signal: () => `CGPA ${ku.naac.today} (${ku.naac.grade}) against ${ku.naac.goal}; ${ku.naac.cycle}`,
    targetRoute: '/admin/rankings',
    source: 'Rankings · NAAC metrics',
    roles: ['super', 'vc', 'dean', 'dept'],
  },
  {
    id: 'research-output-ku',
    title: 'Research publications & grants',
    subjectType: 'NIRF research indicator',
    signal: () => `${ku.research.pubs} Scopus papers (+${(((ku.research.pubs - ku.research.pubsPrev) / ku.research.pubsPrev) * 100).toFixed(1)}% YoY); ${ku.research.pubs - ku.research.linked} not yet linked to Scopus IDs`,
    targetRoute: '/admin/research/dashboard',
    // The research module is the Dean of Research's; others investigate it in Explore → Faculty Quality & Research
    alt: ['/admin/explore/domain/faculty-quality', '/admin/rankings'],
    source: 'Research records · Scopus',
    roles: ['super', 'vc', 'research'],
  },
  {
    id: 'students-at-risk',
    title: 'Students at risk',
    subjectType: 'Student success',
    signal: () => `${GROUP_AT_RISK} students flagged by the early warning; first-year retention ${RETENTION_NOW}%`,
    targetRoute: '/admin/intel/academic?tab=risk',
    // The Controller of Examinations has no Academic intelligence: the retention journey holds the same students
    alt: ['/admin/retention'],
    source: 'KAI early warning · retention journey',
    roles: ['super', 'vc', 'dean', 'dept', 'exams'],
  },
  {
    id: 'hostel-occupancy',
    title: 'Hostel occupancy',
    subjectType: 'Infrastructure',
    signal: () => {
      const beds = HOSTELS.reduce((a, h) => a + h.beds, 0);
      const occ = HOSTELS.reduce((a, h) => a + h.occupied, 0);
      const wait = HOSTELS.reduce((a, h) => a + h.waitlist, 0);
      return `${((occ / beds) * 100).toFixed(1)}% of ${n(beds)} beds occupied; ${wait} students on the waitlist`;
    },
    targetRoute: '/admin/explore/domain/infrastructure',
    source: 'Hostel records',
    roles: ['super', 'vc', 'dean', 'finance'],
  },
  {
    id: 'capital-projects',
    title: 'Capital projects',
    subjectType: 'Infrastructure',
    signal: () => {
      const late = CAPITAL_PROJECTS.filter((p) => p.status !== 'On track');
      return `${late.length} of ${CAPITAL_PROJECTS.length} need attention: ${late.map((p) => `${p.name} (${p.note.toLowerCase()})`).join('; ')}`;
    },
    targetRoute: '/admin/budget',
    source: 'Finance ledger · capital projects',
    roles: ['super', 'vc', 'finance'],
  },
  {
    id: 'scholarship-utilisation',
    title: 'Scholarship utilisation',
    subjectType: 'Budget & utilization',
    signal: () => {
      const a = SCHOLARSHIPS.reduce((x, r) => x + r.allocated, 0);
      const d = SCHOLARSHIPS.reduce((x, r) => x + r.disbursed, 0);
      return `₹${d.toFixed(2)} Cr disbursed of ₹${a.toFixed(2)} Cr allocated (${((d / a) * 100).toFixed(0)}%)`;
    },
    targetRoute: '/admin/budget',
    source: 'Fee module · scholarships',
    roles: ['super', 'vc', 'finance'],
  },
  {
    id: 'placement-ku',
    title: 'Final-year placement · Ken42 University',
    subjectType: 'Outcomes',
    signal: () => {
      const t = placementTotals();
      return `${t.pct}% placed; ${t.need} more needed for the 90% goal`;
    },
    targetRoute: '/admin/placement/readiness',
    // The readiness module is the Placement Head's; others investigate in Explore → Graduate Outcomes & Placements
    alt: ['/admin/explore/domain/graduate-outcomes'],
    source: 'Placement records',
    roles: ['super', 'vc', 'dean', 'placement'],
  },
  {
    id: 'data-freshness',
    title: 'Data feeds & freshness',
    subjectType: 'Systems',
    signal: () => `Institutional figures as of ${DATA_AS_OF.label}; connector health is checked in Systems and Access`,
    targetRoute: '/admin/systems',
    source: 'Systems and Access · connectors',
    roles: ['cio', 'super'],
  },
];

/** Where a business priority's category is tracked */
const CAT_ROUTE: Record<Category, string> = {
  fees: '/admin/intel/fees',
  rankings: '/admin/rankings',
  student: '/admin/intel/academic',
  exams: '/admin/intel/exams',
  faculty: '/admin/people/faculty',
  support: '/admin/requests',
  risk: '/admin/intel/academic?tab=risk',
};

/**
 * Other existing investigations of a business priority, tried in order when the persona may not open the category's
 * page (no access is granted: a priority with no permitted page shows as plain text and is flagged in the matrix).
 */
const CAT_ALT: Partial<Record<Category, string[]>> = {
  student: ['/admin/explore/domain/academic-performance'],
  risk: ['/admin/retention'],
};
const GOAL_ROUTES: Record<string, string[]> = {
  'seats-95': ['/admin/intel/admissions', '/admin/admissions'],
  'decide-7d': ['/admin/intel/admissions', '/admin/admissions'],
  'contact-48h': ['/admin/intel/admissions', '/admin/admissions'],
  'place-goal': ['/admin/placement/readiness', '/admin/explore/domain/graduate-outcomes'],
  'readiness-ready': ['/admin/placement/readiness'],
  'nirf-clean': ['/admin/rankings', '/admin/systems'],
  'attendance-75': ['/admin/intel/academic', '/admin/academics/attendance', '/admin/explore/domain/academic-performance'],
};

/** Business priorities from Tune my brief (goals.sample), as followable subjects for one persona */
export function goalSubjects(roleKey: string, tier: string): SubjectDef[] {
  const list: GoalSuggestion[] = PERSONA_GOALS[roleKey] ?? GOAL_SUGGESTIONS[tier as keyof typeof GOAL_SUGGESTIONS] ?? [];
  return list.map((g) => ({
    id: `goal:${g.id}`,
    title: g.label,
    subjectType: `Business priority · ${g.area}`,
    signal: () => `${g.now} now, target ${g.target}. ${g.why}`,
    targetRoute: g.id === 'budget' ? '/admin/budget' : (GOAL_ROUTES[g.id]?.[0] ?? CAT_ROUTE[g.cat] ?? '/admin'),
    alt: [...(GOAL_ROUTES[g.id]?.slice(1) ?? []), ...(GOAL_ROUTES[g.id] ? [CAT_ROUTE[g.cat]] : []), ...(CAT_ALT[g.cat] ?? [])].filter(Boolean),
    source: 'Tune my brief · business priorities',
    roles: [roleKey],
  }));
}

export const subjectsFor = (roleKey: string, tier: string): SubjectDef[] => [...SUBJECTS.filter((s) => s.roles.includes(roleKey)), ...goalSubjects(roleKey, tier)].map((s) => ({ ...s, targetRoute: routeFor(roleKey, s) }));
export const ADMIN_FOLLOWERS = ALL_ADMIN;
