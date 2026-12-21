/** Sample data for Admin · Rankings and accreditation. Modelled on Ken42's KenAccredit prototype. All numbers are KAI estimates. */
export type Evidence = 'complete' | 'partial' | 'missing';

export type NirfParam = { key: string; short: string; name: string; weight: number; last: number; today: number; goal: number; evidence: Evidence; plan: string; suggest: string; dept: boolean };

export const NIRF_PARAMS: NirfParam[] = [
  { key: 'TLR', short: 'TLR', name: 'Teaching, learning and resources', weight: 30, last: 23.7, today: 24.0, goal: 24.6, evidence: 'partial', plan: 'phd', suggest: 'Add PhD faculty data for 2 programmes', dept: true },
  { key: 'RPC', short: 'RPC', name: 'Research and professional practice', weight: 30, last: 16.4, today: 16.8, goal: 17.7, evidence: 'partial', plan: 'scopus', suggest: 'Link 38 Scopus-indexed papers', dept: true },
  { key: 'GO', short: 'GO', name: 'Graduation outcomes', weight: 20, last: 14.0, today: 14.2, goal: 14.7, evidence: 'partial', plan: 'salary', suggest: 'Pull median salary from placement records', dept: true },
  { key: 'OI', short: 'OI', name: 'Outreach and inclusivity', weight: 10, last: 5.5, today: 5.6, goal: 5.9, evidence: 'missing', plan: 'sust', suggest: 'Upload sustainability and accessibility proof', dept: false },
  { key: 'PR', short: 'PR', name: 'Perception', weight: 10, last: 2.8, today: 2.9, goal: 3.2, evidence: 'missing', plan: 'survey', suggest: 'Run the alumni and employer survey', dept: false },
];

export type GoalId = 'none' | 'top15' | 'top10' | 'top5';
export const NIRF_GOALS: { id: GoalId; label: string; score: number | null }[] = [
  { id: 'none', label: 'Not set', score: null },
  { id: 'top15', label: 'Top 15', score: 65.6 },
  { id: 'top10', label: 'Top 10', score: 68.0 },
  { id: 'top5', label: 'Top 5', score: 72.0 },
];

export type Plan = { id: string; title: string; gain: number; param: string; owner: string; have: string[]; missing: string[]; steps: string[]; dept: boolean };

export const PLANS: Plan[] = [
  {
    id: 'scopus',
    title: 'Link publications indexed in Scopus',
    gain: 0.9,
    param: 'RPC',
    owner: 'Prof. Farhan Qureshi · Dean of Research',
    dept: true,
    have: ['212 papers in the faculty records', '174 matched to Scopus IDs'],
    missing: ['38 papers indexed but not linked', 'Author IDs for 9 faculty'],
    steps: ['Export the 38 unlinked papers', 'Collect Scopus author IDs from 9 faculty', 'Match papers to authors', 'Upload the linked list as evidence', 'Dean signs off the list'],
  },
  {
    id: 'phd',
    title: 'Add PhD faculty data for 2 programmes',
    gain: 0.6,
    param: 'TLR',
    owner: 'Prof. Anil Das · HR',
    dept: true,
    have: ['PhD count for 6 of 8 programmes', 'Faculty–student ratio is current'],
    missing: ['PhD degree proof for 14 faculty in M.Tech and MCA', 'Joining dates for 5 of them'],
    steps: ['List faculty with missing PhD proof', 'Ask each for the degree certificate', 'Scan and upload certificates', 'Enter joining dates', 'HR verifies the two programmes'],
  },
  {
    id: 'salary',
    title: 'Median salary data from placement records',
    gain: 0.5,
    param: 'GO',
    owner: 'Placement cell · Mr. Rohit Verma',
    dept: true,
    have: ['Offers recorded for 412 students', 'Employer names are complete'],
    missing: ['Salary missing on 61 offers', 'Higher-study exits not tagged'],
    steps: ['Pull offers with no salary', 'Collect offer letters from the 61 students', 'Tag higher-study exits', 'Compute the median per programme', 'Placement head approves'],
  },
  {
    id: 'sust',
    title: 'Sustainability and accessibility evidence',
    gain: 0.3,
    param: 'OI',
    owner: 'Estates · Ms. Latha Pillai',
    dept: false,
    have: ['Solar plant capacity log', 'Ramp and lift list for 3 of 5 blocks'],
    missing: ['Audit report for accessibility', 'Water recycling meter readings'],
    steps: ['Commission the accessibility audit', 'Collect meter readings for 12 months', 'Photograph ramps and lifts in 2 blocks', 'Upload all proof', 'Registrar signs off'],
  },
  {
    id: 'survey',
    title: 'Alumni and employer perception survey',
    gain: 0.3,
    param: 'PR',
    owner: 'Alumni office · Ms. Divya Rao',
    dept: false,
    have: ['Alumni list with 3,840 emails', '22 employer contacts'],
    missing: ['Survey not sent this cycle', 'Employer contacts are thin'],
    steps: ['Approve the survey form', 'Send to alumni', 'Send to employers', 'Chase the non-responders', 'Share results with the Registrar'],
  },
];

export type Inst = { name: string; category: string; band: string; last: number; today: number; goalLabel: string; goal: number | null };
export const INSTITUTIONS: Inst[] = [
  { name: 'Ken42 University', category: 'University', band: '11–25', last: 62.4, today: 63.5, goalLabel: 'Top 10', goal: 68.0 },
  { name: 'Ken42 School of Design', category: 'Architecture and planning', band: '51–75', last: 61.2, today: 62.0, goalLabel: 'Top 50', goal: 64.5 },
  { name: 'Ken42 Online', category: 'Not in NIRF yet', band: '—', last: 0, today: 38.1, goalLabel: 'Not set', goal: null },
];

export type NaacCriterion = { n: number; name: string; weight: number; last: number; today: number; dept: boolean };
export const NAAC_CRITERIA: NaacCriterion[] = [
  { n: 1, name: 'Curricular aspects', weight: 100, last: 72, today: 76, dept: false },
  { n: 2, name: 'Teaching-learning and evaluation', weight: 350, last: 245, today: 252, dept: true },
  { n: 3, name: 'Research, innovations and extension', weight: 110, last: 62, today: 66, dept: true },
  { n: 4, name: 'Infrastructure and learning resources', weight: 100, last: 72, today: 73, dept: false },
  { n: 5, name: 'Student support and progression', weight: 140, last: 98, today: 102, dept: true },
  { n: 6, name: 'Governance, leadership and management', weight: 100, last: 82, today: 84, dept: false },
  { n: 7, name: 'Institutional values and best practices', weight: 100, last: 79, today: 80, dept: false },
];
export const NAAC_GOALS = [
  { id: 'none', label: 'Not set', cgpa: null as number | null },
  { id: 'a', label: 'A', cgpa: 3.01 },
  { id: 'aplus', label: 'A+', cgpa: 3.26 },
] as const;
export type NaacGoalId = (typeof NAAC_GOALS)[number]['id'];
export const naacGrade = (cgpa: number) => (cgpa >= 3.51 ? 'A++' : cgpa >= 3.26 ? 'A+' : cgpa >= 3.01 ? 'A' : cgpa >= 2.76 ? 'B++' : cgpa >= 2.51 ? 'B+' : 'B');

export type WeakStatus = 'open' | 'partly' | 'addressed';
export const PEER_WEAK: { area: string; metrics: string; status: WeakStatus; criterion: number; dept: boolean }[] = [
  { area: 'Low research output', metrics: '3.3.1, 3.1.1', status: 'partly', criterion: 3, dept: true },
  { area: 'MoUs with little activity', metrics: '3.5.1', status: 'open', criterion: 3, dept: false },
  { area: 'Feedback collected without an action-taken report', metrics: '1.4.1', status: 'addressed', criterion: 1, dept: false },
  { area: 'NET/GATE results not tracked', metrics: '5.2.3', status: 'open', criterion: 5, dept: true },
];

export const NAAC_STEPS = ['IIQA', 'SSR', 'Data check (DVV)', 'Peer team visit', 'Result'];
export const NAAC_CURRENT = 1;
export const NAAC_STEP_META = ['Submitted Mar 2026', 'Due 30 Jan 2027', 'After SSR', 'After DVV', 'After visit'];

export type GapStatus = 'open' | 'requested' | 'overdue' | 'done';
export type Gap = { id: string; fw: 'NIRF' | 'NAAC'; metric: string; expects: string; have: string; gap: string; owner: string; due: string; status: GapStatus; plan?: string; dept: boolean; criterion?: number };
export const GAPS: Gap[] = [
  {
    id: 'g1',
    fw: 'NIRF',
    metric: 'Scopus-linked publications',
    expects: 'All papers linked to an author ID',
    have: '174 of 212',
    gap: '38 papers',
    owner: 'Prof. Farhan Qureshi',
    due: '15 Jan',
    status: 'open',
    plan: 'scopus',
    dept: true,
  },
  { id: 'g2', fw: 'NIRF', metric: 'Faculty with PhD', expects: 'Degree proof per faculty', have: '112 of 126', gap: '14 faculty', owner: 'Prof. Anil Das', due: '10 Jan', status: 'requested', plan: 'phd', dept: true },
  {
    id: 'g3',
    fw: 'NIRF',
    metric: 'Median salary of graduates',
    expects: 'Salary on every offer',
    have: '351 of 412',
    gap: '61 offers',
    owner: 'Mr. Rohit Verma',
    due: '20 Jan',
    status: 'open',
    plan: 'salary',
    dept: true,
  },
  {
    id: 'g4',
    fw: 'NIRF',
    metric: 'Accessibility facilities',
    expects: 'Audit report and photos',
    have: '3 of 5 blocks',
    gap: '2 blocks',
    owner: 'Ms. Latha Pillai',
    due: '05 Jan',
    status: 'overdue',
    plan: 'sust',
    dept: false,
  },
  { id: 'g5', fw: 'NIRF', metric: 'Perception survey', expects: 'Alumni and employer responses', have: 'Not run', gap: 'Whole survey', owner: 'Ms. Divya Rao', due: '28 Feb', status: 'open', plan: 'survey', dept: false },
  {
    id: 'g6',
    fw: 'NAAC',
    metric: '3.3.1 Papers per teacher',
    expects: 'Indexed list with DOI',
    have: '0.8 per teacher',
    gap: 'List incomplete',
    owner: 'Prof. Farhan Qureshi',
    due: '25 Jan',
    status: 'requested',
    criterion: 3,
    dept: true,
  },
  { id: 'g7', fw: 'NAAC', metric: '3.5.1 Active MoUs', expects: 'Activity report per MoU', have: '4 of 19', gap: '15 MoUs', owner: 'Dean, Partnerships', due: '30 Jan', status: 'overdue', criterion: 3, dept: false },
  { id: 'g8', fw: 'NAAC', metric: '5.2.3 NET/GATE qualifiers', expects: 'Scorecards on file', have: 'Not tracked', gap: 'All batches', owner: 'Student affairs', due: '30 Jan', status: 'open', criterion: 5, dept: true },
  {
    id: 'g9',
    fw: 'NAAC',
    metric: '2.6.1 Learning outcomes shown',
    expects: 'Outcomes on the website for every programme',
    have: '6 of 8',
    gap: '2 programmes',
    owner: 'IQAC · Dr. Sunita Rao',
    due: '12 Jan',
    status: 'open',
    criterion: 2,
    dept: true,
  },
];

/* ── Rankings & accreditation overview, directory and deep dives (Rubina R-4.5) ──
 * Ken42 figures only. Current NIRF and NAAC positions come from group.sample.js (via nirfNow / INSTX); this block adds
 * what no other file holds: earlier published cycles, the directory of frameworks we could track, programme-level NBA
 * figures, QS lag windows and the review calendar. SAMPLE data. */
export type FwRegion = 'Indian' | 'International' | 'Custom';
export type FwType = 'Ranking' | 'Accreditation';
export type FwEntry = {
  /** Slug used in /admin/rankings/fw/:slug */
  slug: string;
  /** Key into the ranking agent's FRAMEWORKS (methodology, parameters, initiatives), when the agent covers it */
  agent?: 'NIRF' | 'NAAC' | 'NBA' | 'QS' | 'THE';
  name: string;
  methodology: string;
  region: FwRegion;
  type: FwType;
  category: string;
  current: string;
  target: string;
  targetYear: number;
  cycle: string;
  lastPublished: string;
  previous: string;
  direction: 'Improved' | 'Watch' | 'Not started';
  nextReview: string;
  active: boolean;
  peers: string;
};
export const FW_DIRECTORY: FwEntry[] = [
  { slug: 'nirf', agent: 'NIRF', name: 'NIRF', methodology: 'NIRF 2025 University and category methodology', region: 'Indian', type: 'Ranking', category: 'University', current: '#20 (University, NIRF 2025) · #41 (Engineering)', target: 'Top 10 (University) · Top 30 (Engineering)', targetYear: 2027, cycle: 'Annual · data window closes 31 Mar 2027', lastPublished: '#20', previous: '#24', direction: 'Improved', nextReview: 'Mar 2027', active: true, peers: 'NIRF top-10 universities' },
  { slug: 'qs', agent: 'QS', name: 'QS World University Rankings', methodology: 'QS WUR 2026 weighted indicator model', region: 'International', type: 'Ranking', category: 'World University Rankings', current: 'Not ranked (KAI estimate 1201–1400)', target: 'Enter 1001–1200', targetYear: 2029, cycle: 'Annual · data submission Feb 2027', lastPublished: 'Not ranked', previous: 'Not ranked', direction: 'Watch', nextReview: 'Feb 2027', active: true, peers: 'Indian private universities ranked 1001–1400' },
  { slug: 'nba', agent: 'NBA', name: 'NBA', methodology: 'NBA Tier-I UG Engineering SAR', region: 'Indian', type: 'Accreditation', category: 'Engineering (Tier I)', current: '3 of 5 programmes accredited', target: '5 of 5 programmes accredited', targetYear: 2028, cycle: '3-year / 6-year cycle · SAR due 15 Mar 2027', lastPublished: '3 of 5 programmes', previous: '2 of 5', direction: 'Watch', nextReview: 'Mar 2027', active: true, peers: 'NBA Tier-I thresholds' },
  { slug: 'naac', agent: 'NAAC', name: 'NAAC', methodology: 'NAAC revised accreditation framework (universities)', region: 'Indian', type: 'Accreditation', category: 'University', current: 'B++ (2.93 CGPA, KAI estimate)', target: 'A+ (3.26 CGPA)', targetYear: 2027, cycle: '5-year cycle · SSR due 30 Jan 2027', lastPublished: 'B++ (2.84, 2021)', previous: 'B+ (2.71, 2016)', direction: 'Improved', nextReview: 'Jan 2027', active: true, peers: 'A+ universities in Karnataka' },
  { slug: 'the', agent: 'THE', name: 'Times Higher Education', methodology: 'THE WUR 3.0 methodology', region: 'International', type: 'Ranking', category: 'World University Rankings', current: 'Not eligible yet (612 of 1,000 outputs)', target: 'Eligible and ranked', targetYear: 2030, cycle: 'Annual · data portal opens Jan 2027', lastPublished: 'Not eligible', previous: 'Not eligible', direction: 'Watch', nextReview: 'Jan 2027', active: true, peers: 'THE 1201+ Indian universities' },
  { slug: 'qs-asia', name: 'QS Asia', methodology: 'QS Asia 2026 indicator weights', region: 'International', type: 'Ranking', category: 'Asia University Rankings', current: 'Not ranked', target: 'Top 400 (Asia)', targetYear: 2028, cycle: 'Annual · submission Apr 2027', lastPublished: 'Not ranked', previous: 'Not ranked', direction: 'Not started', nextReview: 'Apr 2027', active: false, peers: 'QS Asia 351–500' },
  { slug: 'aacsb', name: 'AACSB', methodology: 'AACSB 2020 guiding principles and standards', region: 'International', type: 'Accreditation', category: 'School of Management', current: 'Eligibility stage', target: 'Initial accreditation', targetYear: 2030, cycle: 'Continuous improvement review', lastPublished: '—', previous: '—', direction: 'Not started', nextReview: '—', active: false, peers: 'AACSB-accredited Indian schools' },
  { slug: 'equis', name: 'EQUIS', methodology: 'EFMD EQUIS standards 2025', region: 'International', type: 'Accreditation', category: 'School of Management', current: 'Not initiated', target: 'Readiness assessment', targetYear: 2031, cycle: '3-year / 5-year', lastPublished: '—', previous: '—', direction: 'Not started', nextReview: '—', active: false, peers: 'EQUIS-accredited Indian schools' },
  { slug: 'amba', name: 'AMBA', methodology: 'AMBA accreditation criteria', region: 'International', type: 'Accreditation', category: 'MBA portfolio', current: 'Not initiated', target: 'Readiness assessment', targetYear: 2030, cycle: '3-year / 5-year', lastPublished: '—', previous: '—', direction: 'Not started', nextReview: '—', active: false, peers: 'AMBA-accredited Indian MBAs' },
  { slug: 'abet', name: 'ABET', methodology: 'ABET EAC / CAC 2025–26 criteria', region: 'International', type: 'Accreditation', category: 'Computer Science', current: 'Readiness review', target: 'B.Tech CS programme accreditation', targetYear: 2029, cycle: '6-year cycle', lastPublished: '—', previous: '—', direction: 'Not started', nextReview: '—', active: false, peers: 'ABET-accredited Indian CS programmes' },
];

/** NIRF parameters, weighted points: NIRF 2023 and 2024 (2025 is NIRF_PARAMS.last). Totals 60.1, 61.2. */
export const NIRF_HIST: Record<string, [number, number]> = { TLR: [23.2, 23.4], RPC: [15.6, 16.0], GO: [13.6, 13.8], OI: [5.3, 5.4], PR: [2.4, 2.6] };
/** Category switch: last published and previous rank, target, and the score offset of that category's table */
export const NIRF_CATS = {
  university: { label: 'University', last: 20, prev: 24, target: 'Top 10', targetRank: 10, peers: 'NIRF top-10 universities' },
  overall: { label: 'Overall', last: 52, prev: 58, target: 'Top 40', targetRank: 40, peers: 'NIRF Overall 30–60' },
  engineering: { label: 'Engineering', last: 41, prev: 46, target: 'Top 30', targetRank: 30, peers: 'NIRF Engineering 20–50' },
} as const;
export type NirfCat = keyof typeof NIRF_CATS;
/** Score offset of the Overall and Engineering tables against the University table (same data, other peer sets) */
export const NIRF_CAT_OFFSET: Record<NirfCat, number> = { university: 0, overall: -6.8, engineering: -2.9 };
/** Peer median (weighted total) by year and the published score of rank 10 (University) */
export const NIRF_PEER_MEDIAN = [62.9, 64.1, 65.2];
export const NIRF_TOP10_LINE = [66.1, 67.2, 68.0];

/** QS: how much Ken42 controls each indicator, and the lag window */
export const QS_EXTRA: Record<string, { control: 'Direct' | 'Partial' | 'External'; lag: string; note: string; ind?: string }> = {
  AR: { control: 'External', lag: '5-year global academic survey', note: 'Largest gap vs peers; lags institutional improvement by 2–4 years.' },
  CF: { control: 'Partial', lag: '5-year Scopus papers · 6-year citations', note: 'High leverage (20%); needs top-quartile journals, not just volume.', ind: 'research-citations' },
  ER: { control: 'External', lag: '5-year global employer survey', note: 'Employer contacts list is thin (22 contacts).' },
  FS: { control: 'Direct', lag: 'Annual FTE submission', note: 'Institution-wide FTE ratio; Computing carries most of the gap.', ind: 'cs-faculty-capacity' },
  IF: { control: 'Direct', lag: 'Annual FTE submission', note: 'International faculty awaiting FTE verification count only once verified.', ind: 'intl-faculty' },
  IS: { control: 'Direct', lag: 'Annual enrolment census', note: 'Small international cohort, mostly Online.' },
  IRN: { control: 'Partial', lag: '5-year Scopus co-authorship', note: 'Collaborations concentrated in a few partners.' },
  EO: { control: 'Partial', lag: 'Graduate employment and alumni index', note: 'Placement records feed this.' },
  SU: { control: 'Partial', lag: 'Annual ESG and SDG research audit', note: 'Sustainability report not yet published.' },
};
/** Publications by year (Ken42 University); the last three match INSTX.ku.research and the publications indicator */
export const QS_PUBS = [
  { year: '2021', pubs: 118, cites: 1210, inWindow: true },
  { year: '2022', pubs: 134, cites: 1380, inWindow: true },
  { year: '2023', pubs: 152, cites: 1290, inWindow: true },
  { year: '2024', pubs: 171, cites: 980, inWindow: true },
  { year: '2025', pubs: 188, cites: 520, inWindow: true },
  { year: '2026 (current)', pubs: 212, cites: 140, inWindow: false },
];
/** Citations by discipline: the publication counts are SCHOOLS[].pubs */
export const QS_DISCIPLINE = [
  { school: 'comp', label: 'Computing and AI', cites: 11.2, intl: 31.4, yoy: 18.9 },
  { school: 'eng', label: 'Engineering', cites: 9.8, intl: 24.0, yoy: 12.5 },
  { school: 'des', label: 'Design', cites: 6.1, intl: 18.2, yoy: 16.7 },
  { school: 'mgmt', label: 'Management', cites: 7.4, intl: 20.1, yoy: 10.7 },
  { school: 'law', label: 'Law', cites: 4.2, intl: 9.5, yoy: 5.0 },
];

/** NBA programmes (B.Tech). Computer Science uses the School of Computing capacity model; others are programme figures. */
export const NBA_PROGRAMMES = [
  { name: 'B.Tech Computer Science', status: 'Accredited', review: 'Mar 2027', school: 'comp' as const, students: 0, eligible: 0, concern: 'Faculty adequacy', ind: 'cs-faculty-capacity' },
  { name: 'B.Tech Electronics and Communication', status: 'Accredited', review: 'Jun 2028', students: 190, eligible: 15, concern: 'Outcome attainment', ind: 'nba-outcomes' },
  { name: 'B.Tech Mechanical', status: 'Accredited', review: 'Jun 2028', students: 150, eligible: 12, concern: 'On track' },
  { name: 'B.Tech Civil', status: 'Preparing', review: 'Sep 2027', students: 100, eligible: 8, concern: 'Evidence gaps', ind: 'nba-outcomes' },
  { name: 'B.Tech Electrical', status: 'Preparing', review: 'Mar 2028', students: 80, eligible: 6, concern: 'Graduate outcomes' },
];

/** Review calendar (Timeline tab and Upcoming): submissions, data windows and visits */
export const RANK_REVIEWS = [
  { date: '2027-01-05', title: 'Accessibility evidence due (NIRF OI)', fw: 'NIRF', owner: 'Ms. Latha Pillai, Estates', kind: 'Evidence' },
  { date: '2027-01-15', title: 'Scopus papers linked to author IDs', fw: 'NIRF', owner: 'Prof. Farhan Qureshi, Dean of Research', kind: 'Evidence' },
  { date: '2027-01-20', title: 'THE data portal opens', fw: 'THE', owner: 'Prof. Farhan Qureshi, Dean of Research', kind: 'Submission' },
  { date: '2027-01-30', title: 'NAAC SSR submission', fw: 'NAAC', owner: 'IQAC · Prof. Lakshmi Rao, Dean of Academics', kind: 'Submission' },
  { date: '2027-02-15', title: 'QS data submission', fw: 'QS', owner: 'Prof. Anil Deshpande, Vice-Chancellor', kind: 'Submission' },
  { date: '2027-03-15', title: 'NBA SAR due · B.Tech Computer Science', fw: 'NBA', owner: 'Dr. Suresh Rao, HOD Computing', kind: 'Submission' },
  { date: '2027-03-31', title: 'NIRF 2027 data window closes', fw: 'NIRF', owner: 'Prof. Anil Deshpande, Vice-Chancellor', kind: 'Submission' },
  { date: '2027-04-20', title: 'NBA visit (expected)', fw: 'NBA', owner: 'Dr. Suresh Rao, HOD Computing', kind: 'Review' },
];
