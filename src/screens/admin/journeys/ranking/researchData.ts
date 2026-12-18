import { INSTX, NIRF_PARAMS } from '@/data/admin/group.sample';

/**
 * Research at Ken42 University by department and faculty (SAMPLE). Totals match the group data the rest of the app
 * shows: 212 publications (188 last year), 174 linked to Scopus author IDs, ₹3.8 Cr in grants, 9 patents.
 */
export const RESEARCH = INSTX.ku.research as { pubs: number; pubsPrev: number; linked: number; grants: number; grantsPrev: number; patents: number; mous: number };
/** The 300-paper target (Strategic Goals: 300 Scopus-indexed publications a year) */
export const PUB_TARGET = 300;

export type RDept = { id: string; name: string; school: string; faculty: number; phd: number; pubs: number; cites: number; grants: number; unlinked: number };
export const RESEARCH_DEPTS: RDept[] = [
  { id: 'cse', name: 'Computer Science and Engineering', school: 'Computing', faculty: 34, phd: 24, pubs: 46, cites: 512, grants: 0.82, unlinked: 6 },
  { id: 'aiml', name: 'AI and Machine Learning', school: 'Computing', faculty: 22, phd: 16, pubs: 30, cites: 388, grants: 0.55, unlinked: 3 },
  { id: 'bca', name: 'Computer Applications', school: 'Computing', faculty: 18, phd: 10, pubs: 12, cites: 96, grants: 0.12, unlinked: 4 },
  { id: 'ece', name: 'Electronics and Communication', school: 'Engineering', faculty: 24, phd: 17, pubs: 30, cites: 301, grants: 0.62, unlinked: 5 },
  { id: 'mech', name: 'Mechanical Engineering', school: 'Engineering', faculty: 20, phd: 13, pubs: 22, cites: 188, grants: 0.48, unlinked: 6 },
  { id: 'civil', name: 'Civil Engineering', school: 'Engineering', faculty: 14, phd: 9, pubs: 12, cites: 97, grants: 0.3, unlinked: 4 },
  { id: 'mgmt', name: 'Management (BBA and MBA)', school: 'Business', faculty: 20, phd: 12, pubs: 22, cites: 164, grants: 0.38, unlinked: 3 },
  { id: 'com', name: 'Commerce', school: 'Business', faculty: 11, phd: 6, pubs: 9, cites: 41, grants: 0.1, unlinked: 2 },
  { id: 'law', name: 'Law', school: 'Law', faculty: 12, phd: 6, pubs: 21, cites: 75, grants: 0.2, unlinked: 3 },
  { id: 'psy', name: 'Psychology and Humanities', school: 'Arts', faculty: 14, phd: 8, pubs: 8, cites: 52, grants: 0.23, unlinked: 2 },
];
export const CITES = RESEARCH_DEPTS.reduce((x, d) => x + d.cites, 0);
export const FACULTY = RESEARCH_DEPTS.reduce((x, d) => x + d.faculty, 0);
/** Department's share of the 300 target, in proportion to faculty (what each needs a year) */
export const deptTarget = (d: RDept) => Math.round((PUB_TARGET * d.faculty) / FACULTY);

/** Faculty KAI points to: most output, and no or unlinked output. `holder`: who a task for them goes to here */
export type RFaculty = { name: string; dept: string; pubs: number; cites: number; h: number; unlinked: number; grantsLakh: number; holder: string; note?: string };
export const RESEARCH_FACULTY: RFaculty[] = [
  { name: 'Dr. Arvind Menon', dept: 'cse', pubs: 7, cites: 118, h: 9, unlinked: 0, grantsLakh: 32, holder: 'dept:cse' },
  { name: 'Dr. Sneha Pillai', dept: 'aiml', pubs: 6, cites: 96, h: 8, unlinked: 1, grantsLakh: 24, holder: 'dept:aiml' },
  { name: 'Dr. Rohit Sharma', dept: 'ece', pubs: 5, cites: 71, h: 7, unlinked: 2, grantsLakh: 18, holder: 'dept:ece' },
  { name: 'Dr. Ananya Das', dept: 'mgmt', pubs: 4, cites: 38, h: 5, unlinked: 0, grantsLakh: 6, holder: 'dept:mgmt' },
  { name: 'Dr. Mallika K', dept: 'psy', pubs: 2, cites: 14, h: 3, unlinked: 3, grantsLakh: 0, holder: 'faculty', note: '3 papers not linked to her Scopus ID' },
  { name: 'Dr. Neha Joshi', dept: 'mech', pubs: 1, cites: 6, h: 2, unlinked: 2, grantsLakh: 0, holder: 'dept:mech', note: '2 papers not linked' },
  { name: 'Dr. Vikram Rao', dept: 'cse', pubs: 0, cites: 4, h: 1, unlinked: 0, grantsLakh: 0, holder: 'dept:cse', note: 'No paper in 3 years' },
  { name: 'Dr. Pooja Hegde', dept: 'civil', pubs: 0, cites: 2, h: 1, unlinked: 0, grantsLakh: 0, holder: 'dept:civil', note: 'No paper in 3 years' },
];
export const deptName = (id: string) => RESEARCH_DEPTS.find((d) => d.id === id)?.name ?? id;

/** NIRF research and professional practice (RPC, 30 marks): today, KAI target, top-10 average */
const RPC = (NIRF_PARAMS as { id: string; today: number; kaiTarget: number; weight: number }[]).find((p) => p.id === 'RPC')!;
export const RESEARCH_RPC = { today: RPC.today, target: RPC.kaiTarget, weight: RPC.weight, peer: 20.5 };
/** Sub-parameters of RPC (scores out of 100 within RPC; × 0.3 gives the NIRF marks). Sum matches 16.8 and 19.0. */
export type RpcPart = { id: string; name: string; share: string; today: number; target: number; cause: string; fix: string; fixTo: string; fixLabel: string; fixTarget: number };
export const RPC_PARTS: RpcPart[] = [
  { id: 'PU', name: 'Publications per faculty', share: '35%', today: 21.0, target: 23.8, cause: '38 papers not linked to author IDs; 4 departments under 0.8 papers per faculty', fix: 'Link the 38 papers; department paper targets', fixTo: 'dept:cse', fixLabel: 'Papers linked or submitted', fixTarget: 10 },
  { id: 'QP', name: 'Quality of publications (citations)', share: '35%', today: 19.6, target: 22.0, cause: 'Few papers in top-quartile journals; citations per paper 9.0', fix: 'Target Q1 and Q2 journals; writing workshops', fixTo: 'faculty', fixLabel: 'Papers submitted to Q1 or Q2 journals', fixTarget: 2 },
  { id: 'IPR', name: 'Patents filed and granted', share: '15%', today: 5.0, target: 6.0, cause: '9 patents; 4 filings stuck without IP support', fix: 'IP filing support for the 4 pending filings', fixTo: 'dept:ece', fixLabel: 'Patents filed', fixTarget: 4 },
  { id: 'FPPP', name: 'Research funding and consultancy', share: '15%', today: 10.4, target: 11.5, cause: '₹3.8 Cr in grants; consultancy income not recorded', fix: 'Apply to 14 matching grant calls; record consultancy', fixTo: 'dept:mech', fixLabel: 'Grant applications sent', fixTarget: 4 },
];
