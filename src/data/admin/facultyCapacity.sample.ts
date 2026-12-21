/**
 * Connected faculty capacity and indicator records (Rubina R-4.6). SAMPLE data for Ken42 University.
 *
 * One source per number: students and faculty on roll come from `SCHOOLS` in group.sample.js; this file adds only
 * what no other file holds — the faculty who do not count as eligible (visiting / adjunct / non-cadre), the HR
 * records awaiting verification, sanctioned vacancies, the two earlier years, and the indicator records that feed
 * NIRF, QS and NBA. Verification state lives in `src/store/indicators.ts`; the arithmetic in `src/store/capacityModel.ts`.
 */
import { INSTX, SCHOOLS } from './group.sample';

export type SchoolId = 'comp' | 'eng' | 'mgmt' | 'law';
/* eslint-disable @typescript-eslint/no-explicit-any */
const school = (id: string) => (SCHOOLS as any[]).find((s) => s.id === id) as { id: string; name: string; faculty: number; students: number; phd: number; loadPct: number };

export type CapRecord = {
  id: string;
  school: SchoolId;
  kind: 'pending' | 'vacant';
  title: string;
  detail: string;
  impact: string;
  /** Who signs it off (Dean and HOD verify; no Registrar persona in the app) */
  office: string;
  /** Pending: also counts as international faculty (QS IFR) */
  intl?: boolean;
  /** Vacant: estimated annual cost, ₹ lakh */
  costL?: number;
};

/** Per school: who is on roll but not eligible, and the two earlier years (students, eligible faculty). */
export type SchoolCap = { id: SchoolId; nonCadre: number; sanctioned: number; history: { ay: string; students: number; eligible: number }[] };
export const SCHOOL_CAP: SchoolCap[] = [
  { id: 'comp', nonCadre: 14, sanctioned: 4, history: [{ ay: '2024–25', students: 1010, eligible: 68 }, { ay: '2025–26', students: 1096, eligible: 70 }] },
  { id: 'eng', nonCadre: 6, sanctioned: 1, history: [{ ay: '2024–25', students: 548, eligible: 47 }, { ay: '2025–26', students: 531, eligible: 49 }] },
  { id: 'mgmt', nonCadre: 4, sanctioned: 0, history: [{ ay: '2024–25', students: 352, eligible: 25 }, { ay: '2025–26', students: 371, eligible: 26 }] },
  { id: 'law', nonCadre: 2, sanctioned: 0, history: [{ ay: '2024–25', students: 160, eligible: 9 }, { ay: '2025–26', students: 168, eligible: 10 }] },
];
export const schoolOf = (id: SchoolId) => school(id);
export const CURRENT_AY = '2026–27';

/** HR eligibility records awaiting sign-off, and sanctioned posts still vacant. */
export const CAP_RECORDS: CapRecord[] = [
  { id: 'cs-r1', school: 'comp', kind: 'pending', title: 'Dr. Vikram Hegde — PhD equivalence and joining date', detail: 'Joined Jul 2026 from an IISc post-doctoral fellowship; AICTE eligibility certificate uploaded, awaiting sign-off.', impact: 'Adds +1 eligible faculty to NBA and NIRF', office: 'Dean of Academics · HOD Computing' },
  { id: 'cs-r2', school: 'comp', kind: 'pending', title: 'Dr. Shalini Menon — full-time cadre mapping', detail: 'Joint appointment with the Data Science centre; 80% teaching in Computing confirmed by the HOD.', impact: 'Adds +1 eligible faculty to NBA and NIRF', office: 'Dean of Academics · HOD Computing' },
  { id: 'cs-r3', school: 'comp', kind: 'pending', title: 'Prof. Kiran Joshi — industry experience equivalence', detail: '15 years of R&D at a Bengaluru lab; Professor of Practice mapping under review for NBA eligibility.', impact: 'Adds +1 eligible faculty to NBA and NIRF', office: 'Dean of Academics · HOD Computing' },
  { id: 'cs-r4', school: 'comp', kind: 'pending', title: 'Dr. Ayesha Khan — doctoral award notification', detail: 'Thesis defended Oct 2026; provisional degree received, awaiting final HR verification.', impact: 'Adds +1 eligible faculty to NBA and NIRF', office: 'Dean of Academics · HOD Computing' },
  { id: 'cs-r5', school: 'comp', kind: 'pending', title: 'Mr. Rahul Bose — transfer from the IT services cadre', detail: 'Moved to the core B.Tech CS teaching roster for 2026–27; payroll cost-centre transfer pending.', impact: 'Adds +1 eligible faculty to NBA and NIRF', office: 'Dean of Academics · HOD Computing' },
  { id: 'cs-r6', school: 'comp', kind: 'pending', title: 'Dr. Elena Rossi — visiting to permanent', detail: 'Converted to regular Associate Professor in Nov 2026; visa and permanent contract confirmation pending.', impact: 'Adds +1 eligible faculty to NBA and NIRF, and +1 international faculty (QS)', office: 'Dean of Academics · HOD Computing', intl: true },
  { id: 'cs-v1', school: 'comp', kind: 'vacant', title: 'Sanctioned post CS-2026-03 — Associate Professor (Systems)', detail: 'Sanctioned Apr 2026; 2 shortlisted candidates interviewed Nov 2026, offer with the Finance Head.', impact: 'Filling adds +1 eligible faculty', office: 'Dean of Academics', costL: 22 },
  { id: 'cs-v2', school: 'comp', kind: 'vacant', title: 'Sanctioned post CS-2026-05 — Assistant Professor (Machine learning)', detail: 'Sanctioned Apr 2026; final seminar scheduled for Jan 2027.', impact: 'Filling adds +1 eligible faculty', office: 'Dean of Academics', costL: 16 },
  { id: 'cs-v3', school: 'comp', kind: 'vacant', title: 'Sanctioned post CS-2026-07 — Assistant Professor (Cybersecurity)', detail: 'Sanctioned Apr 2026; search reopened after a candidate declined in Aug 2026.', impact: 'Filling adds +1 eligible faculty', office: 'Dean of Academics', costL: 16 },
  { id: 'cs-v4', school: 'comp', kind: 'vacant', title: 'Sanctioned post CS-2026-09 — Professor (Distributed computing)', detail: 'Sanctioned Apr 2026; search under way with 3 senior prospects.', impact: 'Filling adds +1 eligible faculty and a senior cadre post', office: 'Dean of Academics', costL: 30 },
  { id: 'en-r1', school: 'eng', kind: 'pending', title: 'Dr. Prakash Iyer — PhD equivalence (foreign degree)', detail: 'AIU equivalence letter received Dec 2026; HR to record it.', impact: 'Adds +1 eligible faculty to NBA and NIRF', office: 'Dean of Academics' },
  { id: 'en-r2', school: 'eng', kind: 'pending', title: 'Ms. Divya Kamath — cadre confirmation', detail: 'Probation completed Nov 2026; confirmation order awaited.', impact: 'Adds +1 eligible faculty to NBA and NIRF', office: 'Dean of Academics' },
  { id: 'en-v1', school: 'eng', kind: 'vacant', title: 'Sanctioned post EN-2026-02 — Assistant Professor (Robotics)', detail: 'Sanctioned Jun 2026; advertisement closes Jan 2027.', impact: 'Filling adds +1 eligible faculty', office: 'Dean of Academics', costL: 16 },
];

/** Course feedback against class size, Computing core courses (out of 5). CS204 is the same course the Dean's feedback list flags. */
export const CS_FEEDBACK = [
  { code: 'CS204', name: 'Data Structures', avgClass: 96, load: 15, y2024: 3.6, y2026: 2.9, response: 82 },
  { code: 'CS208', name: 'Operating Systems', avgClass: 90, load: 14, y2024: 4.1, y2026: 3.8, response: 79 },
  { code: 'CS301', name: 'Database Systems', avgClass: 86, load: 13.5, y2024: 4.2, y2026: 3.9, response: 84 },
  { code: 'CS312', name: 'Machine Learning Foundations', avgClass: 78, load: 12, y2024: 4.3, y2026: 4.2, response: 86 },
  { code: 'CS410', name: 'Distributed Systems (elective)', avgClass: 44, load: 10, y2024: 4.4, y2026: 4.5, response: 88 },
];

/* ── Indicators (R-4.6): one page per indicator, its records, and which frameworks use it ── */
export type IndRecord = { id: string; title: string; dept: string; detail: string; impact: string; office: string; kind?: 'pending' | 'vacant'; /** Added to the indicator's value when verified */ adds?: number; intl?: boolean; costL?: number };
export type IndicatorDef = {
  slug: string;
  eyebrow: string;
  title: string;
  period: string;
  scope: string;
  benchmark: string;
  unit: string;
  /** Lower is better (ratios) */
  lowerBetter?: boolean;
  /** Value before any verification this cycle */
  base: number;
  previous: number;
  previousNote?: string;
  target: number;
  peer: number;
  peerNote: string;
  responsible: string;
  /** Roles allowed to verify the records here */
  verifiers: string[];
  trend: { label: string; value: number }[];
  formula: (v: number) => string;
  formulaNote: string;
  usedBy: ('NIRF' | 'QS' | 'NBA' | 'NAAC' | 'THE')[];
  /** Capacity indicator: records come from CAP_RECORDS */
  capacity?: SchoolId;
  records: IndRecord[];
  source: string;
  digits?: number;
};

const R = (INSTX as any).ku.research as { pubs: number; pubsPrev: number; linked: number; grants: number; grantsPrev: number; patents: number; mous: number };

export const INDICATORS: IndicatorDef[] = [
  {
    slug: 'cs-faculty-capacity',
    eyebrow: 'Faculty adequacy and student–faculty ratio',
    title: 'Faculty capacity · School of Computing',
    period: `Academic year ${CURRENT_AY} (with the 3-year NBA rolling window)`,
    scope: `School of Computing · ${school('comp').students.toLocaleString('en-IN')} students`,
    benchmark: 'NBA full marks 15:1 · AICTE ceiling 20:1 · NIRF FSR · QS FTE',
    unit: ':1',
    lowerBetter: true,
    base: 0,
    previous: 0,
    previousNote: '2025–26',
    target: 15,
    peer: 14.2,
    peerNote: 'NIRF top-10 university peers',
    responsible: 'Prof. Lakshmi Rao, Dean of Academics · Dr. Suresh Rao, HOD Computing',
    verifiers: ['dean', 'dept', 'vc', 'super'],
    trend: [],
    formula: () => '',
    formulaNote: 'Ken42 keeps each faculty record once. KAI computes the NBA department ratio on a 3-year average (visiting and non-cadre faculty excluded), the NIRF eligible-faculty count inside Teaching, learning and resources, and the QS institution-wide faculty–student score.',
    usedBy: ['NBA', 'NIRF', 'QS'],
    capacity: 'comp',
    records: [],
    source: 'HR faculty records · SLcM enrolment',
    digits: 1,
  },
  {
    slug: 'research-citations',
    eyebrow: 'Research influence',
    title: 'Research citations and publication quality',
    period: '5-year Scopus publication window · 6-year citation window',
    scope: 'Ken42 University · self-citations excluded (QS)',
    benchmark: 'NIRF top-10 university peer median',
    unit: 'citations / paper',
    base: 9.6,
    previous: 8.9,
    target: 12.0,
    peer: 11.4,
    peerNote: 'NIRF top-10 peers',
    responsible: 'Prof. Farhan Qureshi, Dean of Research',
    verifiers: ['research', 'dean', 'vc', 'super'],
    trend: [{ label: '2024', value: 8.4 }, { label: '2025', value: 8.9 }, { label: '2026', value: 9.6 }],
    formula: (v) => `Citations per paper = verified non-self citations (${Math.round(v * R.linked).toLocaleString('en-IN')}) ÷ Scopus-linked papers (${R.linked}) = ${v.toFixed(1)}`,
    formulaNote: 'NIRF weighs total citations and top-25% cited papers (Research and professional practice); QS uses faculty-normalised citations with self-citations excluded.',
    usedBy: ['NIRF', 'QS', 'THE'],
    records: [
      { id: 'rc-1', title: 'Scopus author profile de-duplication — School of Engineering (11 faculty)', dept: 'School of Engineering', detail: 'Duplicate Scopus IDs split citation counts across 11 senior faculty.', impact: 'Recovers about 190 unattributed citations', office: 'Dean of Research', adds: 0.9 },
      { id: 'rc-2', title: 'Conference proceedings re-classification — School of Computing', dept: 'School of Computing', detail: '23 IEEE proceedings indexed as journal articles in the faculty records; Scopus classes them differently.', impact: 'Corrects the paper count used in the ratio', office: 'Dean of Research', adds: 0.3 },
    ],
    source: 'Scopus export (Nov 2026) · faculty publication records',
    digits: 1,
  },
  {
    slug: 'publications',
    eyebrow: 'Research output',
    title: 'Publications (Scopus / WoS indexed)',
    period: 'Calendar 2026 to date vs 2025',
    scope: 'Ken42 University · all schools',
    benchmark: 'NIRF top-10 university peer median',
    unit: 'papers',
    base: R.pubs,
    previous: R.pubsPrev,
    target: 260,
    peer: 248,
    peerNote: 'NIRF top-10 peers',
    responsible: 'Prof. Farhan Qureshi, Dean of Research',
    verifiers: ['research', 'dean', 'vc', 'super'],
    trend: [{ label: '2024', value: 171 }, { label: '2025', value: R.pubsPrev }, { label: '2026', value: R.pubs }],
    formula: (v) => `Eligible publications = indexed papers with a Ken42 affiliation (${Math.round(v)}); ${R.linked} are linked to a Scopus author ID`,
    formulaNote: 'NIRF counts 3-year indexed papers per faculty (PU); NAAC 3.3.1 counts papers per teacher. The 38 unlinked papers are being linked in the NIRF evidence plan.',
    usedBy: ['NIRF', 'NAAC', 'THE'],
    records: [{ id: 'pu-1', title: '14 papers awaiting affiliation check — School of Management', dept: 'School of Management', detail: 'Papers list a former affiliation; the authors joined Ken42 before submission.', impact: 'Adds up to 14 eligible papers', office: 'Dean of Research', adds: 14 }],
    source: 'Scopus export (Nov 2026) · faculty publication records',
    digits: 0,
  },
  {
    slug: 'patents',
    eyebrow: 'Innovation',
    title: 'Patents published and granted',
    period: '3-year window to 2026',
    scope: 'Ken42 University',
    benchmark: 'NIRF top-10 university peer median',
    unit: 'patents',
    base: R.patents,
    previous: 7,
    target: 14,
    peer: 12,
    peerNote: 'NIRF top-10 peers',
    responsible: 'Prof. Farhan Qureshi, Dean of Research',
    verifiers: ['research', 'dean', 'vc', 'super'],
    trend: [{ label: '2024', value: 5 }, { label: '2025', value: 7 }, { label: '2026', value: R.patents }],
    formula: (v) => `Patents = published (${Math.round(v)}) in the Indian Patent Office journal, 3-year window`,
    formulaNote: 'NIRF counts published and granted patents (IPR) under Research and professional practice.',
    usedBy: ['NIRF'],
    records: [{ id: 'pt-1', title: 'Granted patent IN 512334 — not yet in the research records', dept: 'School of Engineering', detail: 'Grant notified Nov 2026; certificate with the inventor.', impact: 'Adds +1 patent', office: 'Dean of Research', adds: 1 }],
    source: 'Research office patent register',
    digits: 0,
  },
  {
    slug: 'sponsored-research',
    eyebrow: 'Research funding',
    title: 'Sponsored research and consultancy',
    period: 'FY 2026–27 to date vs FY 2025–26',
    scope: 'Ken42 University',
    benchmark: 'NIRF top-10 university peer median',
    unit: '₹ Cr',
    base: R.grants,
    previous: R.grantsPrev,
    target: 5.0,
    peer: 4.6,
    peerNote: 'NIRF top-10 peers',
    responsible: 'Prof. Farhan Qureshi, Dean of Research',
    verifiers: ['research', 'dean', 'vc', 'super'],
    trend: [{ label: '2024–25', value: 2.9 }, { label: '2025–26', value: R.grantsPrev }, { label: '2026–27', value: R.grants }],
    formula: (v) => `Sanctioned value of sponsored projects and consultancy = ₹${v.toFixed(2)} Cr`,
    formulaNote: 'NIRF uses the 3-year sanctioned value (FPPP); THE uses research and industry income.',
    usedBy: ['NIRF', 'THE'],
    records: [{ id: 'sr-1', title: 'DST project sanction letter — School of Computing', dept: 'School of Computing', detail: '₹0.42 Cr sanctioned Oct 2026; letter not uploaded to the research records.', impact: 'Adds ₹0.42 Cr', office: 'Dean of Research', adds: 0.42 }],
    source: 'Finance ledger · research office',
    digits: 2,
  },
  {
    slug: 'intl-faculty',
    eyebrow: 'International outlook',
    title: 'International faculty ratio',
    period: `Academic year ${CURRENT_AY}`,
    scope: 'Ken42 University',
    benchmark: 'QS peer median',
    unit: '%',
    base: 2.1,
    previous: 1.8,
    target: 4.0,
    peer: 3.2,
    peerNote: 'QS selected peers',
    responsible: 'Prof. Anil Deshpande, Vice-Chancellor',
    verifiers: ['dean', 'vc', 'super'],
    trend: [{ label: '2024–25', value: 1.6 }, { label: '2025–26', value: 1.8 }, { label: '2026–27', value: 2.1 }],
    formula: (v) => `International faculty ÷ all faculty (FTE) = ${v.toFixed(1)}%`,
    formulaNote: 'QS counts international full-time faculty (5% weight); visiting scholars count only once their FTE is verified.',
    usedBy: ['QS', 'THE'],
    records: [],
    source: 'HR faculty records',
    digits: 1,
  },
  {
    slug: 'nba-outcomes',
    eyebrow: 'Outcome-based education',
    title: 'Course and programme outcome attainment evidence',
    period: 'AY 2026–27 · SAR in preparation',
    scope: 'B.Tech programmes, School of Computing and School of Engineering',
    benchmark: 'NBA Tier-I SAR',
    unit: '% verified',
    base: 72,
    previous: 64,
    target: 100,
    peer: 90,
    peerNote: 'Programmes accredited last cycle',
    responsible: 'Dr. Suresh Rao, HOD Computing',
    verifiers: ['dept', 'dean', 'vc', 'super'],
    trend: [{ label: 'Sep', value: 58 }, { label: 'Nov', value: 64 }, { label: 'Dec', value: 72 }],
    formula: (v) => `Verified moderation folders ÷ folders required = ${Math.round(v)}%`,
    formulaNote: 'NBA Criterion 3 needs course outcome attainment for two batches; KAI computes attainment from marks, IQAC verifies the folders.',
    usedBy: ['NBA', 'NAAC'],
    records: [
      { id: 'no-1', title: 'CS moderation folders — 6 core courses', dept: 'School of Computing', detail: 'Attainment sheets computed by KAI; IQAC sign-off pending.', impact: 'Raises verified evidence to 86%', office: 'HOD Computing', adds: 14 },
      { id: 'no-2', title: 'ECE moderation folders — 5 core courses', dept: 'School of Engineering', detail: 'Two folders lack the end-semester question-to-outcome mapping.', impact: 'Raises verified evidence by 14 points', office: 'Dean of Academics', adds: 14 },
    ],
    source: 'Ken42 assessment records · IQAC',
    digits: 0,
  },
];
export const indicatorDef = (slug: string) => INDICATORS.find((i) => i.slug === slug);
