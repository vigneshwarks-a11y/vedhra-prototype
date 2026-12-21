import { SCHEMES } from './intel.sample';
import { HEADS } from './budget.sample';
import { CAUSE_GROUPS, GROUP_AT_RISK } from '@/data/shared/retentionJourney';

/**
 * Institution-level operations data the Today command centre reports on and the app had no split for yet:
 * scholarships by campus and scheme, hostel beds, faculty posts, students at risk by campus, capital projects and
 * statutory deadlines. Totals tie to the existing sources (one source per number):
 * - scholarships disbursed by scheme add up to SCHEMES in intel.sample (₹1.84 Cr, the fee module's adjustments), and
 *   allocations add up to Budgeting's Scholarships head (₹3.0 Cr);
 * - students at risk by campus and cause add up to GROUP_AT_RISK and CAUSE_GROUPS (retention journey, 142).
 * Campus ids are the ones in group.sample.js. SAMPLE data.
 */

export type CampusId = 'ku-blr' | 'ku-pune' | 'sod' | 'onl';
export const CAMPUS_IDS: CampusId[] = ['ku-blr', 'ku-pune', 'sod', 'onl'];

/* ── Scholarships and financial aid · AY 2026-27 to date (₹ Cr) ── */
export type ScholarshipRow = { campus: CampusId; scheme: string; allocated: number; disbursed: number; recipients: number; prevUtil: number };
const SPLIT: Record<string, Record<CampusId, [allocationWeight: number, disbursed: number, recipients: number]>> = {
  'Merit scholarship': { 'ku-blr': [0.5, 0.44, 196], 'ku-pune': [0.18, 0.14, 64], sod: [0.17, 0.16, 70], onl: [0.12, 0.08, 38] },
  'Need-based aid': { 'ku-blr': [0.24, 0.2, 88], 'ku-pune': [0.14, 0.1, 46], sod: [0.09, 0.08, 36], onl: [0.13, 0.08, 34] },
  'Staff ward concession': { 'ku-blr': [0.12, 0.11, 46], 'ku-pune': [0.05, 0.04, 18], sod: [0.04, 0.04, 16], onl: [0.03, 0.02, 8] },
  'Sports quota': { 'ku-blr': [0.11, 0.1, 34], 'ku-pune': [0.07, 0.05, 17], sod: [0.03, 0.02, 7], onl: [0.02, 0.01, 3] },
  'Other adjustments': { 'ku-blr': [0.09, 0.07, 20], 'ku-pune': [0.05, 0.04, 12], sod: [0.04, 0.03, 9], onl: [0.05, 0.03, 8] },
};
const ALLOC_W = Object.values(SPLIT).reduce((n, r) => n + Object.values(r).reduce((a, x) => a + x[0], 0), 0);
const HEAD_BUDGET = HEADS.find((h) => h.head === 'Scholarships')!.budget;
/** Last year's utilisation (disbursed ÷ allocated) by campus, % */
const PREV_UTIL: Record<CampusId, number> = { 'ku-blr': 68, 'ku-pune': 61, sod: 70, onl: 52 };
export const SCHOLARSHIPS: ScholarshipRow[] = SCHEMES.flatMap((s) =>
  CAMPUS_IDS.map((c) => {
    const [weight, disbursed, recipients] = SPLIT[s.name][c];
    // Allocation: this campus and scheme's share of the Scholarships budget head
    return { campus: c, scheme: s.name, allocated: Math.round((weight / ALLOC_W) * HEAD_BUDGET * 1000) / 1000, disbursed, recipients, prevUtil: PREV_UTIL[c] };
  }),
);
export const SCHOLARSHIP_SOURCE = 'Ken42 fee module · scholarships and concessions';

/* ── Hostel beds (residential campuses; Ken42 Online has none) ── */
export const HOSTELS: { campus: CampusId; blocks: string; beds: number; occupied: number; waitlist: number; prevPct: number }[] = [
  { campus: 'ku-blr', blocks: 'Blocks A–D', beds: 1200, occupied: 1146, waitlist: 62, prevPct: 93.1 },
  { campus: 'ku-pune', blocks: 'Blocks P1–P2', beds: 420, occupied: 371, waitlist: 0, prevPct: 90.4 },
  { campus: 'sod', blocks: 'Studio residences', beds: 300, occupied: 291, waitlist: 18, prevPct: 95.2 },
];

/* ── Faculty posts by school (filled = SCHOOLS.faculty in group.sample.js) ── */
export const FACULTY_POSTS: Record<string, { sanctioned: number; attritionPct: number; offers: number }> = {
  comp: { sanctioned: 100, attritionPct: 6.8, offers: 4 },
  eng: { sanctioned: 64, attritionPct: 5.2, offers: 3 },
  mgmt: { sanctioned: 34, attritionPct: 8.1, offers: 2 },
  law: { sanctioned: 14, attritionPct: 4.0, offers: 1 },
  des: { sanctioned: 58, attritionPct: 5.6, offers: 2 },
  onl: { sanctioned: 30, attritionPct: 11.2, offers: 3 },
};

/* ── Students at risk (KAI early warning) by campus and cause: adds up to GROUP_AT_RISK and CAUSE_GROUPS ── */
export const AT_RISK_BY_CAMPUS: Record<CampusId, Record<string, number>> = {
  'ku-blr': { 'Attendance falling': 22, 'Failed or missed assessments': 13, 'Low LMS activity and logins': 9, 'Fee stress': 8 },
  'ku-pune': { 'Attendance falling': 13, 'Failed or missed assessments': 8, 'Low LMS activity and logins': 5, 'Fee stress': 5 },
  sod: { 'Attendance falling': 7, 'Failed or missed assessments': 4, 'Low LMS activity and logins': 3, 'Fee stress': 3 },
  onl: { 'Attendance falling': 16, 'Failed or missed assessments': 9, 'Low LMS activity and logins': 12, 'Fee stress': 5 },
};
export const AT_RISK_BY_YEAR: Record<CampusId, [number, number, number, number]> = {
  'ku-blr': [22, 16, 9, 5],
  'ku-pune': [13, 10, 5, 3],
  sod: [7, 5, 3, 2],
  onl: [19, 13, 8, 2],
};
// Guard: the split must add up to the retention journey's count
if (import.meta.env?.DEV) {
  const total = CAMPUS_IDS.reduce((n, c) => n + Object.values(AT_RISK_BY_CAMPUS[c]).reduce((a, b) => a + b, 0), 0);
  const byCause = CAUSE_GROUPS.every((g) => CAMPUS_IDS.reduce((n, c) => n + (AT_RISK_BY_CAMPUS[c][g.cause] ?? 0), 0) === g.students);
  const byYear = CAMPUS_IDS.reduce((n, c) => n + AT_RISK_BY_YEAR[c].reduce((a, b) => a + b, 0), 0);
  if (total !== GROUP_AT_RISK || !byCause || byYear !== GROUP_AT_RISK) console.warn('institutionOps: at-risk split does not add up to the retention journey');
}

/* ── Capital projects (within each institution's capex budget in INSTX.fin) ── */
export type ProjectStatus = 'On track' | 'Watch' | 'At risk';
export const CAPITAL_PROJECTS: { id: string; name: string; campus: CampusId; budget: number; spent: number; pct: number; due: string; status: ProjectStatus; note: string }[] = [
  { id: 'cp-ai-lab', name: 'AI and robotics lab', campus: 'ku-blr', budget: 3.4, spent: 2.6, pct: 78, due: 'May 2027', status: 'On track', note: 'Equipment order placed' },
  { id: 'cp-pune-block', name: 'Pune academic block extension', campus: 'ku-pune', budget: 6.2, spent: 4.1, pct: 64, due: 'Jul 2027', status: 'Watch', note: 'Three weeks behind after the monsoon' },
  { id: 'cp-fab-lab', name: 'Design studio and fabrication lab', campus: 'sod', budget: 2.1, spent: 1.9, pct: 91, due: 'Feb 2027', status: 'On track', note: 'Fit-out under way' },
  { id: 'cp-lms', name: 'Online learning platform upgrade', campus: 'onl', budget: 1.4, spent: 1.6, pct: 82, due: 'Jan 2027', status: 'At risk', note: '₹0.2 Cr over budget; vendor change request' },
];

/* ── Statutory and accreditation deadlines (NIRF and NAAC dates come from Rankings) ── */
export const STATUTORY: { id: string; title: string; campus: CampusId | 'ku'; who: string; dueIso: string }[] = [
  { id: 'aicte', title: 'AICTE extension of approval 2027-28', campus: 'ku', who: 'Registrar', dueIso: '2027-02-28' },
  { id: 'coa', title: 'Council of Architecture annual return', campus: 'sod', who: 'Director, School of Design', dueIso: '2027-03-15' },
  { id: 'ugc-deb', title: 'UGC-DEB compliance report', campus: 'onl', who: 'Chief Executive, Ken42 Online', dueIso: '2027-02-10' },
];

/** As of (shown with every figure on Today) */
export const DATA_AS_OF = { label: 'Today, 08:00', iso: '2026-12-21T08:00:00' };
