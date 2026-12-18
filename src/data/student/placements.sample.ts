/**
 * S11 Placements sample data (DESIGN §11 col 11, §13). Persona Arjun R · B.Tech CS · Sem 6 · CGPA 8.80 · attendance 82%.
 * Today is Wed 2 Dec 2026. Two placement cycles: early & pre-placement drives (registered in August, where the
 * applications and offers so far come from) and the main 2026–27 campus placements, whose participation choice
 * closes Mon 7 Dec. Sample data · confirm with the product team.
 */
import type { BadgeTone } from '@/components/primitives';

export const TODAY = 'Wed 2 Dec 2026';
export const CHOICE_DEADLINE = 'Mon 7 Dec 2026';
export const MAIN_CYCLE = 'main';

/* ── Profile (verified record) ── */
export const profile = {
  name: 'Arjun R',
  programme: 'B.Tech Computer Science',
  branch: 'CSE',
  semester: 6,
  cgpa: 8.8,
  backlogs: 0,
  attendance: 82,
  university: 'Ken University',
  completeness: 92,
};

export const eligibility = [
  { id: 'cgpa', rule: 'CGPA 7.0 or above', value: '8.80', ok: true },
  { id: 'backlogs', rule: 'No active backlogs', value: 'None', ok: true },
  { id: 'attendance', rule: 'Overall attendance 75% or above', value: '82%', ok: true },
  { id: 'resume', rule: 'Résumé reviewed by Career Studio', value: '1 of 3 reviewed', ok: true },
];

export const notSurePrompts = ['What do batchmates with my CGPA usually choose?', 'Can I opt in and still apply off-campus?', 'What happens if I get an internship offer first?'];

export const cycleDates = [
  { label: 'Choice deadline', value: CHOICE_DEADLINE },
  { label: 'Campus drives', value: 'Dec 2026 to Apr 2027' },
  { label: 'End-sem break (no drives)', value: '27 Jan to 5 Feb' },
];

export const optOutReasons = ['Higher studies', 'Start-up', 'Independent offer', 'Family business', 'Another path'] as const;

/** Opt-in step 1: what the student agrees to (Ken42 policy acknowledgement). */
export const optInPolicy = [
  'Follow eligibility rules, deadlines, attendance requirements and instructions from the placement office.',
  'Keep your résumé, academic record, contact details and application answers complete and accurate.',
  'Attend every assessment, interview and employer process you confirm, unless the placement office approves your withdrawal.',
  'Keep professional conduct and confidentiality, and don’t make parallel or duplicate applications that break employer or university policy.',
  'Accept that missed commitments, false information, misconduct or an unapproved withdrawal can lead to suspension from the cycle.',
];

export const optInChecks = [
  { id: 'policy', label: 'I’ve read the placement policy and cycle guidelines and agree to follow them.' },
  { id: 'consent', label: 'I consent to sharing my profile and résumé with recruiters of eligible drives, and to receiving assessments and placement notifications in-app and by email.' },
  { id: 'commit', label: 'I understand that confirmed applications and interviews are commitments.' },
];

/* ── Tiers ── */
export type Tier = 'Regular' | 'Dream' | 'Super-Dream';
export const TIER_RANK: Record<Tier, number> = { Regular: 1, Dream: 2, 'Super-Dream': 3 };
export const TIER_TONE: Record<Tier, BadgeTone> = { Regular: 'neutral', Dream: 'info', 'Super-Dream': 'ai' };
export const TIER_BANDS: Record<Tier, string> = { Regular: 'Below ₹12 LPA', Dream: '₹12 to ₹20 LPA', 'Super-Dream': '₹20 LPA and above' };
export const tierPolicy: { tier: Tier; rule: string }[] = [
  { tier: 'Regular', rule: 'Accept a Regular offer and you can apply only to Dream and Super-Dream drives.' },
  { tier: 'Dream', rule: 'Accept a Dream offer and you can apply only to Super-Dream drives.' },
  { tier: 'Super-Dream', rule: 'Accept a Super-Dream offer and you’re frozen for the rest of the cycle.' },
];

/* ── Cycles ── */
export type Cycle = { id: string; name: string; kind: string; dates: string; window: string; registeredOn?: string; profile: number; open: boolean };
export const cycles: Cycle[] = [
  {
    id: 'early',
    name: 'Early & pre-placement drives 2026',
    kind: 'Pre-placement and early on-campus drives',
    dates: 'Aug to Dec 2026',
    window: 'Registration closed 31 Aug',
    registeredOn: '20 Aug 2026',
    profile: 100,
    open: true,
  },
  { id: 'main', name: '2026–27 Campus placements', kind: 'Full-time on-campus and off-campus drives', dates: 'Dec 2026 to Apr 2027', window: `Choose by ${CHOICE_DEADLINE}`, profile: 92, open: true },
  { id: 'summer', name: 'Summer internships 2027', kind: 'Internship drives, 8 to 10 weeks', dates: 'Jan to Jul 2027', window: 'Registration open until 15 Dec', profile: 92, open: true },
];
export const cycleConsents = [
  'Share my profile data with recruiters in this cycle',
  'Share my résumé with eligible employers',
  'Allow assessments and tests to be sent to me',
  'Receive in-app and email notifications about this cycle',
];
export const cycleWithdrawReasons = ['Going for higher studies', 'Taking an off-campus offer', 'Focusing on academics this term', 'Health or personal reasons', 'Something else'];

/* ── Résumés (same three as Career Prep; ids match the KAI résumé tailor) ── */
export type ResumeVersion = { id: 'swe' | 'fe' | 'da'; title: string; template: string; revision: number; updated: string };
export const resumes: ResumeVersion[] = [
  { id: 'swe', title: 'Software Engineer', template: 'Builder template · modern', revision: 3, updated: '27 Nov 2026' },
  { id: 'fe', title: 'Frontend Developer', template: 'Builder template · modern', revision: 2, updated: '2 Nov 2026' },
  { id: 'da', title: 'Data Analyst', template: 'Arjun_R_Data_Analyst.pdf · uploaded', revision: 4, updated: '14 Oct 2026' },
];
export const resumeBody: Record<ResumeVersion['id'], { summary: string; skills: string; projectsFirst?: boolean }> = {
  swe: { summary: 'Computer Science student who builds backend services and payment flows. Interned at Razorpay on the merchant dashboard.', skills: 'Java, Spring Boot, PostgreSQL, REST APIs, React, Python, Git' },
  fe: { summary: 'Computer Science student focused on accessible, fast interfaces in React and TypeScript.', skills: 'React, TypeScript, HTML, CSS, Accessibility, Jest, Git' },
  da: { summary: 'Computer Science student who turns data into decisions with SQL and Python.', skills: 'SQL, PostgreSQL, Python, pandas, Excel, Tableau', projectsFirst: true },
};

/* ── Drives (opportunities) ── */
export type DriveType = 'On-campus' | 'Pre-placement' | 'Off-campus';
export type Skill = { name: string; have: boolean; evidence: string };
export type Drive = {
  id: string;
  company: string;
  logo: string;
  role: string;
  location: string;
  workMode: string;
  ctc: number;
  tier: Tier;
  type: DriveType;
  domain: string;
  cycle: 'early' | 'main';
  deadline: string;
  /** days from today; negative = closed */
  daysLeft: number;
  criteria: string;
  rule: { cgpa: number; branches?: string[] };
  about: string;
  responsibilities: string[];
  process: string[];
  pay: { label: string; value: string }[];
  skills: Skill[];
  alumni: number;
  industry: string;
};

const skill = (name: string, have: boolean, evidence: string): Skill => ({ name, have, evidence });
const JAVA = skill('Java', true, 'Campus payments app · Razorpay internship');
const SQL = skill('PostgreSQL / SQL', true, 'DBMS (84.4% attendance, 8/10 quiz) · payments app schema');
const REST = skill('REST APIs', true, 'Payments app exposes 12 REST endpoints');
const DSA = skill('Data structures', true, 'CS-601 Data Structures · 214 LeetCode problems');
const SYS = skill('System design', false, 'Not in your record yet. Career Studio’s system design track covers it');
const KAFKA = skill('Kafka / queues', false, 'Not in your record yet. Try a queue in the payments app');
const REACT = skill('React', true, 'Razorpay merchant dashboard · hackathon front end');
const PY = skill('Python', true, 'Hackathon carbon tracker · Data Analyst résumé');
const EXCEL = skill('Excel', true, 'Data Analyst résumé');
const CASE = skill('Case interviews', false, 'Not in your record yet. Consulting bootcamp on Wed 16 Dec');
const STATS = skill('Statistics', true, 'MA-601 Discrete Mathematics · probability unit');
const VERILOG = skill('Verilog', false, 'Not part of the CSE curriculum');

const SDE_PROCESS = ['Apply', 'Résumé shortlist', 'Online assessment', 'Technical interview 1', 'Technical interview 2', 'HR interview'];

export const drives: Drive[] = [
  {
    id: 'razorpay',
    company: 'Razorpay',
    logo: 'Rp',
    role: 'SDE-1',
    location: 'Bengaluru',
    workMode: 'Hybrid',
    ctc: 24,
    tier: 'Super-Dream',
    type: 'Pre-placement',
    domain: 'Tech',
    cycle: 'early',
    deadline: 'Closed 8 Nov',
    daysLeft: -24,
    criteria: 'CGPA 7.0+ · no active backlogs · CSE, IT, ECE',
    rule: { cgpa: 7, branches: ['CSE', 'IT', 'ECE'] },
    about: 'Build payment APIs and merchant tools at scale.',
    responsibilities: ['Design and ship backend services in Java and Go', 'Write reliable APIs with idempotency and retries', 'Review code and keep test coverage high'],
    process: SDE_PROCESS,
    pay: [
      { label: 'Fixed', value: '₹20 LPA' },
      { label: 'Joining bonus', value: '₹2 LPA' },
      { label: 'Stock options', value: '₹2 LPA over 4 years' },
    ],
    skills: [JAVA, SQL, REST, DSA, SYS, KAFKA],
    alumni: 14,
    industry: 'Fintech',
  },
  {
    id: 'sprinklr',
    company: 'Sprinklr',
    logo: 'Sp',
    role: 'Product Engineer Intern → full-time',
    location: 'Gurugram',
    workMode: 'On-site',
    ctc: 22,
    tier: 'Super-Dream',
    type: 'Pre-placement',
    domain: 'Tech',
    cycle: 'early',
    deadline: 'Closed 12 Nov',
    daysLeft: -20,
    criteria: 'CGPA 7.5+ · no backlogs · CSE, IT',
    rule: { cgpa: 7.5, branches: ['CSE', 'IT'] },
    about: 'Six-month internship, can convert to full-time.',
    responsibilities: ['Ship features across the React front end and Java services', 'Work with product managers on customer problems'],
    process: ['Apply', 'Résumé shortlist', 'Online assessment', 'Technical interview', 'HR interview'],
    pay: [
      { label: 'Full-time CTC', value: '₹22 LPA' },
      { label: 'Internship stipend', value: '₹80,000 a month' },
    ],
    skills: [JAVA, REACT, SQL, DSA, SYS],
    alumni: 6,
    industry: 'SaaS',
  },
  {
    id: 'goldman',
    company: 'Goldman Sachs',
    logo: 'GS',
    role: 'Technology Analyst',
    location: 'Bengaluru',
    workMode: 'On-site',
    ctc: 24,
    tier: 'Super-Dream',
    type: 'On-campus',
    domain: 'Tech',
    cycle: 'early',
    deadline: 'Closed 30 Oct',
    daysLeft: -33,
    criteria: 'CGPA 8.0+ · CSE, IT',
    rule: { cgpa: 8, branches: ['CSE', 'IT'] },
    about: 'Engineering analyst in the platform division, building internal trading and risk tools.',
    responsibilities: ['Build services in Java', 'Work with traders and risk teams on requirements'],
    process: SDE_PROCESS,
    pay: [
      { label: 'Fixed', value: '₹19 LPA' },
      { label: 'Performance bonus', value: 'Up to ₹5 LPA' },
    ],
    skills: [JAVA, DSA, SQL, SYS],
    alumni: 9,
    industry: 'Investment banking',
  },
  {
    id: 'amazon',
    company: 'Amazon',
    logo: 'Am',
    role: 'Software Development Engineer I',
    location: 'Hyderabad',
    workMode: 'On-site',
    ctc: 32,
    tier: 'Super-Dream',
    type: 'On-campus',
    domain: 'Tech',
    cycle: 'main',
    deadline: 'Apply by Mon 7 Dec',
    daysLeft: 5,
    criteria: 'CGPA 8.0+ · no backlogs · all CS-related branches',
    rule: { cgpa: 8, branches: ['CSE', 'IT', 'ECE'] },
    about: 'Own a customer-facing service end to end.',
    responsibilities: ['Design and build distributed services', 'Own operations for what you ship', 'Write design documents and review peers’ code'],
    process: SDE_PROCESS,
    pay: [
      { label: 'Fixed', value: '₹19.5 LPA' },
      { label: 'Joining bonus (2 years)', value: '₹6.5 LPA' },
      { label: 'Stock (RSUs, 4 years)', value: '₹6 LPA a year' },
    ],
    skills: [JAVA, DSA, SQL, REST, SYS, PY],
    alumni: 31,
    industry: 'E-commerce and cloud',
  },
  {
    id: 'morgan',
    company: 'Morgan Stanley',
    logo: 'MS',
    role: 'Technology Analyst',
    location: 'Mumbai',
    workMode: 'On-site',
    ctc: 28,
    tier: 'Super-Dream',
    type: 'On-campus',
    domain: 'Tech',
    cycle: 'main',
    deadline: 'Apply by Thu 3 Dec',
    daysLeft: 1,
    criteria: 'CGPA 9.0+ · 10th and 12th 85%+',
    rule: { cgpa: 9 },
    about: 'Analysts rotate across two teams in year one.',
    responsibilities: ['Build and test trading and wealth-management systems', 'Automate operations workflows'],
    process: ['Apply', 'Résumé shortlist', 'Online assessment', 'Technical interview', 'HR & offer'],
    pay: [
      { label: 'Fixed', value: '₹22 LPA' },
      { label: 'Bonus', value: 'Up to ₹6 LPA' },
    ],
    skills: [JAVA, DSA, SQL, PY],
    alumni: 4,
    industry: 'Investment banking',
  },
  {
    id: 'phonepe',
    company: 'PhonePe',
    logo: 'Ph',
    role: 'Software Engineer',
    location: 'Bengaluru',
    workMode: 'Hybrid',
    ctc: 21,
    tier: 'Super-Dream',
    type: 'On-campus',
    domain: 'Tech',
    cycle: 'main',
    deadline: 'Apply by Sat 5 Dec',
    daysLeft: 3,
    criteria: 'CGPA 7.5+ · no backlogs · CSE, IT',
    rule: { cgpa: 7.5, branches: ['CSE', 'IT'] },
    about: 'UPI payment flows in Java and Spring Boot.',
    responsibilities: ['Build reliable payment APIs', 'Handle idempotency, retries and concurrency', 'Monitor and improve services'],
    process: ['Apply', 'Résumé shortlist', 'Online assessment', 'Technical interview', 'Hiring manager', 'HR interview'],
    pay: [
      { label: 'Fixed', value: '₹18 LPA' },
      { label: 'Joining bonus', value: '₹3 LPA' },
    ],
    skills: [JAVA, skill('Spring Boot', true, 'Campus payments app was built with Spring Boot'), SQL, REST, KAFKA],
    alumni: 11,
    industry: 'Fintech',
  },
  {
    id: 'ti',
    company: 'Texas Instruments',
    logo: 'TI',
    role: 'Digital Design Engineer',
    location: 'Bengaluru',
    workMode: 'On-site',
    ctc: 26,
    tier: 'Super-Dream',
    type: 'On-campus',
    domain: 'Core',
    cycle: 'main',
    deadline: 'Apply by Wed 2 Dec',
    daysLeft: 0,
    criteria: 'CGPA 7.5+ · ECE and EEE only',
    rule: { cgpa: 7.5, branches: ['ECE', 'EEE'] },
    about: 'Design and verify digital blocks for analog and embedded processors.',
    responsibilities: ['RTL design in Verilog', 'Verification and timing closure'],
    process: ['Apply', 'Online assessment', 'Technical interview 1', 'Technical interview 2', 'HR interview'],
    pay: [
      { label: 'Fixed', value: '₹22 LPA' },
      { label: 'Bonus', value: '₹4 LPA' },
    ],
    skills: [VERILOG, skill('Digital logic', true, 'CS-305 Computer Organisation'), PY],
    alumni: 3,
    industry: 'Semiconductors',
  },
  {
    id: 'bain',
    company: 'Bain & Company',
    logo: 'B',
    role: 'Associate Consultant',
    location: 'New Delhi',
    workMode: 'On-site',
    ctc: 19,
    tier: 'Dream',
    type: 'On-campus',
    domain: 'Consulting',
    cycle: 'main',
    deadline: 'Apply by Mon 7 Dec',
    daysLeft: 5,
    criteria: 'CGPA 8.0+ · all branches',
    rule: { cgpa: 8 },
    about: 'Work in case teams on strategy problems for Indian and global clients.',
    responsibilities: ['Research markets and build models in Excel', 'Present findings to case teams and clients'],
    process: ['Apply', 'Résumé shortlist', 'Written test', 'Case interview 1', 'Case interview 2', 'Partner interview'],
    pay: [
      { label: 'Fixed', value: '₹17 LPA' },
      { label: 'Bonus', value: 'Up to ₹2 LPA' },
    ],
    skills: [EXCEL, STATS, CASE, PY],
    alumni: 2,
    industry: 'Management consulting',
  },
  {
    id: 'flipkart',
    company: 'Flipkart',
    logo: 'Fk',
    role: 'Business Analyst',
    location: 'Bengaluru',
    workMode: 'Hybrid',
    ctc: 16,
    tier: 'Dream',
    type: 'On-campus',
    domain: 'Analytics',
    cycle: 'main',
    deadline: 'Closes today at 23:59',
    daysLeft: 0,
    criteria: 'CGPA 7.0+ · no backlogs',
    rule: { cgpa: 7 },
    about: 'Use data to improve supply chain and customer experience.',
    responsibilities: ['Write SQL to answer business questions', 'Build dashboards and present insights'],
    process: ['Apply', 'Online assessment', 'Case interview', 'HR interview'],
    pay: [
      { label: 'Fixed', value: '₹14 LPA' },
      { label: 'Joining bonus', value: '₹2 LPA' },
    ],
    skills: [SQL, PY, EXCEL, STATS],
    alumni: 22,
    industry: 'E-commerce',
  },
  {
    id: 'deloitte',
    company: 'Deloitte USI',
    logo: 'D',
    role: 'Analyst · Risk Advisory',
    location: 'Hyderabad',
    workMode: 'Hybrid',
    ctc: 11.5,
    tier: 'Regular',
    type: 'On-campus',
    domain: 'Audit',
    cycle: 'main',
    deadline: 'Apply by Fri 4 Dec',
    daysLeft: 2,
    criteria: 'CGPA 6.5+ · all branches',
    rule: { cgpa: 6.5 },
    about: 'Help clients test controls and manage technology risk.',
    responsibilities: ['Review IT controls', 'Write audit documentation'],
    process: ['Apply', 'Online assessment', 'Group discussion', 'Interview'],
    pay: [{ label: 'Fixed', value: '₹11.5 LPA' }],
    skills: [SQL, EXCEL, skill('IT audit', false, 'Not in your record yet')],
    alumni: 37,
    industry: 'Professional services',
  },
  {
    id: 'infosys',
    company: 'Infosys',
    logo: 'In',
    role: 'Digital Specialist Engineer',
    location: 'Mysuru',
    workMode: 'On-site',
    ctc: 9.5,
    tier: 'Regular',
    type: 'On-campus',
    domain: 'Tech',
    cycle: 'main',
    deadline: 'Apply by Tue 8 Dec',
    daysLeft: 6,
    criteria: 'CGPA 6.5+ · all branches',
    rule: { cgpa: 6.5 },
    about: 'Train at the Mysuru campus, then join a client project in digital engineering.',
    responsibilities: ['Build and test applications for clients', 'Learn new stacks quickly'],
    process: ['Apply', 'Online assessment', 'Technical interview', 'HR interview'],
    pay: [{ label: 'Fixed', value: '₹9.5 LPA' }],
    skills: [JAVA, SQL, DSA],
    alumni: 64,
    industry: 'IT services',
  },
  {
    id: 'tcs',
    company: 'TCS',
    logo: 'TC',
    role: 'Systems Engineer · Digital',
    location: 'Pan-India',
    workMode: 'On-site',
    ctc: 7.5,
    tier: 'Regular',
    type: 'Off-campus',
    domain: 'Tech',
    cycle: 'main',
    deadline: 'Apply by Thu 10 Dec',
    daysLeft: 8,
    criteria: 'CGPA 6.0+ · all branches',
    rule: { cgpa: 6 },
    about: 'Off-campus hiring through TCS NextStep.',
    responsibilities: ['Develop and support client applications'],
    process: ['Apply', 'National qualifier test', 'Technical interview', 'HR interview'],
    pay: [{ label: 'Fixed', value: '₹7.5 LPA' }],
    skills: [JAVA, SQL, DSA],
    alumni: 88,
    industry: 'IT services',
  },
];

/** KAI prep guidance per stage, from the company’s past rounds (placement office archive). */
export const pastRounds: Record<string, Record<string, string[]>> = {
  razorpay: {
    'Online assessment': [
      '2 coding questions in 90 minutes (arrays and graphs, one medium-hard) plus 15 MCQs on DBMS and OS',
      'Proctored on HackerRank: webcam on, Chrome only, tab switches are flagged',
      'Seniors said the DBMS MCQs were about indexing and transactions',
    ],
    'Technical interview 1': ['One DSA problem with follow-ups on time complexity', 'Expect questions on your payments-app schema'],
  },
  goldman: {
    'Technical interview 1': [
      '45 minutes: one DSA problem, then OOP design (a parking lot or library system)',
      'Interviewers asked about your Razorpay internship in depth',
      'Have one example of a bug you fixed and how you found it',
    ],
  },
  sprinklr: { 'Résumé shortlist': ['Shortlists usually go out 10 to 14 days after the drive closes', 'Recruiters look for shipped projects with numbers'] },
  amazon: { 'Online assessment': ['2 coding questions in 70 minutes, plus a work-style survey', 'Leadership Principles come up in every interview round'] },
};
export const PAST_ROUNDS_SOURCE = 'From seniors’ round reports in the placement office archive (2024 and 2025 drives)';

/** Generic stage guidance (student-portal-prototype). */
export function stageGuide(stage: string) {
  if (/apply/i.test(stage)) return 'Your application is recorded. Keep your contact details up to date.';
  if (/shortlist/i.test(stage)) return 'The recruiter reviews your profile against the role. Prepare a short introduction and examples from your most relevant projects.';
  if (/assessment|test|qualifier|oa/i.test(stage)) return 'Practise timed aptitude and coding questions. Check the invitation for the test window, platform, equipment and rules.';
  if (/hr|partner|hiring manager/i.test(stage)) return 'Prepare examples of teamwork and ownership, your role preferences, and questions about location, joining dates and terms.';
  if (/technical|case|interview|discussion/i.test(stage)) return 'Prepare to explain your projects, technical decisions and problem-solving. Practise discussing trade-offs and answering follow-ups.';
  if (/offer/i.test(stage)) return 'Review compensation, role, joining date, conditions and the response deadline in Offers before deciding.';
  return 'Review the recruiter’s instructions for this stage and prepare what they ask for.';
}

/* ── Applications ── */
export type AppState = 'process' | 'offer' | 'accepted' | 'closed';
export type Attachment = { name: string; kind: string; note?: string };
export type Application = {
  id: string;
  driveId: string;
  at: number;
  state: AppState;
  status: string;
  tone: BadgeTone;
  submittedOn: string;
  approvedBy?: string;
  resumeId: ResumeVersion['id'];
  resumeRevision: number;
  attachments: Attachment[];
  stageNote?: string;
  closedReason?: string;
  withdraw?: { reason: string; on: string };
};

export const seedApplications: Application[] = [
  {
    id: 'app-razorpay',
    driveId: 'razorpay',
    at: 2,
    state: 'process',
    status: 'OA on Thu 3 Dec',
    tone: 'info',
    submittedOn: 'Fri 6 Nov 2026',
    approvedBy: 'Placement office · Thu 5 Nov',
    resumeId: 'swe',
    resumeRevision: 2,
    attachments: [{ name: 'GitHub portfolio link', kind: 'Portfolio', note: 'github.com/arjun-r' }],
    stageNote: 'Online assessment on Thu 3 Dec, 10:00 to 11:30 on HackerRank. The link opens at 09:45 from Interviews.',
  },
  {
    id: 'app-sprinklr',
    driveId: 'sprinklr',
    at: 1,
    state: 'process',
    status: 'Awaiting shortlist',
    tone: 'warning',
    submittedOn: 'Thu 12 Nov 2026',
    approvedBy: 'Placement office · Wed 11 Nov',
    resumeId: 'fe',
    resumeRevision: 2,
    attachments: [{ name: 'Cover letter for Sprinklr', kind: 'Cover letter' }],
    stageNote: 'Sprinklr usually shares shortlists 10 to 14 days after a drive closes. You’ll get a notification.',
  },
  {
    id: 'app-goldman',
    driveId: 'goldman',
    at: 3,
    state: 'process',
    status: 'Book a slot for Tech 1',
    tone: 'warning',
    submittedOn: 'Fri 23 Oct 2026',
    approvedBy: 'Placement office · Thu 22 Oct',
    resumeId: 'swe',
    resumeRevision: 2,
    attachments: [],
    stageNote: 'You cleared the online assessment. Book a Technical interview 1 slot by Sat 5 Dec.',
  },
  {
    id: 'app-zoho',
    driveId: 'zoho',
    at: 4,
    state: 'offer',
    status: 'Offer extended',
    tone: 'success',
    submittedOn: 'Mon 5 Oct 2026',
    approvedBy: 'Placement office · Sun 4 Oct',
    resumeId: 'swe',
    resumeRevision: 1,
    attachments: [],
    stageNote: 'Respond to the offer by Mon 7 Dec.',
  },
  {
    id: 'app-thoughtworks',
    driveId: 'thoughtworks',
    at: 4,
    state: 'offer',
    status: 'Offer extended',
    tone: 'success',
    submittedOn: 'Wed 14 Oct 2026',
    approvedBy: 'Placement office · Tue 13 Oct',
    resumeId: 'swe',
    resumeRevision: 1,
    attachments: [{ name: 'Case competition project', kind: 'Work sample' }],
    stageNote: 'Respond to the offer by Fri 4 Dec.',
  },
  {
    id: 'app-cred',
    driveId: 'cred',
    at: 1,
    state: 'closed',
    status: 'Didn’t clear the OA',
    tone: 'danger',
    submittedOn: 'Sat 10 Oct 2026',
    resumeId: 'swe',
    resumeRevision: 1,
    attachments: [],
    closedReason: 'CRED didn’t take you forward after the online assessment on Sun 18 Oct.',
  },
];

/** Closed early-cycle drives that only appear through applications and offers. */
export const pastDrives: Drive[] = [
  {
    id: 'zoho',
    company: 'Zoho Corporation',
    logo: 'Zo',
    role: 'Member Technical Staff',
    location: 'Chennai',
    workMode: 'On-site',
    ctc: 10.5,
    tier: 'Regular',
    type: 'On-campus',
    domain: 'Tech',
    cycle: 'early',
    deadline: 'Closed 9 Oct',
    daysLeft: -54,
    criteria: 'CGPA 6.5+ · all branches',
    rule: { cgpa: 6.5 },
    about: 'Product engineering on Zoho’s suite of business apps.',
    responsibilities: ['Build features across Zoho products'],
    process: ['Apply', 'Written test', 'Technical interview', 'HR interview', 'Offer'],
    pay: [{ label: 'Fixed', value: '₹10.5 LPA' }],
    skills: [JAVA, SQL, DSA],
    alumni: 41,
    industry: 'SaaS',
  },
  {
    id: 'thoughtworks',
    company: 'ThoughtWorks',
    logo: 'TW',
    role: 'Graduate Consultant · Developer',
    location: 'Bengaluru',
    workMode: 'Hybrid',
    ctc: 13.2,
    tier: 'Dream',
    type: 'On-campus',
    domain: 'Tech',
    cycle: 'early',
    deadline: 'Closed 16 Oct',
    daysLeft: -47,
    criteria: 'CGPA 7.0+ · all branches',
    rule: { cgpa: 7 },
    about: 'Consultant developers on client delivery teams, pairing and test-first.',
    responsibilities: ['Pair on client code, test-first'],
    process: ['Apply', 'Online assessment', 'Pair-programming', 'Culture interview', 'Offer'],
    pay: [{ label: 'Fixed', value: '₹13.2 LPA' }],
    skills: [JAVA, REST, REACT],
    alumni: 18,
    industry: 'IT consulting',
  },
  {
    id: 'cred',
    company: 'CRED',
    logo: 'Cr',
    role: 'Backend Engineer',
    location: 'Bengaluru',
    workMode: 'On-site',
    ctc: 20,
    tier: 'Super-Dream',
    type: 'On-campus',
    domain: 'Tech',
    cycle: 'early',
    deadline: 'Closed 12 Oct',
    daysLeft: -51,
    criteria: 'CGPA 7.5+ · CSE, IT',
    rule: { cgpa: 7.5 },
    about: 'Backend engineering for CRED’s rewards platform.',
    responsibilities: ['Build backend services'],
    process: ['Apply', 'Online assessment', 'Technical interview', 'HR interview'],
    pay: [{ label: 'Fixed', value: '₹20 LPA' }],
    skills: [JAVA, SQL],
    alumni: 5,
    industry: 'Fintech',
  },
];

/* ── Interviews ── */
export type Interview = {
  id: string;
  appId: string;
  round: string;
  date?: string;
  time?: string;
  mode: string;
  joinNote?: string;
  past?: boolean;
  outcome?: { label: string; tone: BadgeTone };
  needsSlot?: boolean;
  bookBy?: string;
  cancelled?: boolean;
};
export const seedInterviews: Interview[] = [
  {
    id: 'iv-rzp',
    appId: 'app-razorpay',
    round: 'Online assessment',
    date: 'Thu 3 Dec',
    time: '10:00–11:30',
    mode: 'HackerRank · proctored',
    joinNote: 'The link opens at 09:45 on Thu 3 Dec, 15 minutes before the start.',
  },
  { id: 'iv-gs', appId: 'app-goldman', round: 'Technical interview 1', mode: 'Video call · 45 minutes', needsSlot: true, bookBy: 'Sat 5 Dec' },
  { id: 'iv-zoho-hr', appId: 'app-zoho', round: 'HR interview', date: 'Fri 6 Nov', time: '15:00–15:30', mode: 'On campus · Placement cell', past: true, outcome: { label: 'Cleared', tone: 'success' } },
  { id: 'iv-zoho-tech', appId: 'app-zoho', round: 'Technical interview', date: 'Mon 2 Nov', time: '10:00–11:00', mode: 'On campus · Room 204', past: true, outcome: { label: 'Cleared', tone: 'success' } },
  { id: 'iv-tw', appId: 'app-thoughtworks', round: 'Pair-programming', date: 'Tue 10 Nov', time: '11:00–12:30', mode: 'Video call', past: true, outcome: { label: 'Cleared', tone: 'success' } },
  { id: 'iv-cred', appId: 'app-cred', round: 'Online assessment', date: 'Sun 18 Oct', time: '18:00–19:30', mode: 'HackerEarth', past: true, outcome: { label: 'Not cleared', tone: 'danger' } },
];
export const goldmanSlots = [
  { label: 'Mon 7 Dec · 11:00', why: 'Free after Operating Systems; no clash with your timetable' },
  { label: 'Tue 8 Dec · 15:30', why: 'Free afternoon; gives you a weekend to prepare' },
  { label: 'Wed 2 Dec · 16:30', why: 'After the DBMS lab; leaves Mon and Tue for practice' },
];

/* ── Offers ── */
export type OfferState = 'pending' | 'accepted' | 'declined' | 'released' | 'verifying';
export type Offer = {
  id: string;
  appId?: string;
  company: string;
  logo: string;
  role: string;
  tier: Tier;
  ctc: number;
  location: string;
  workMode: string;
  roleType: string;
  received: string;
  respondBy: string;
  file: string;
  industry: string;
  alumni: number;
  eligibility: string;
  joining: string;
  state: OfferState;
  note?: string;
  offCampus?: boolean;
};
export const seedOffers: Offer[] = [
  {
    id: 'of-zoho',
    appId: 'app-zoho',
    company: 'Zoho Corporation',
    logo: 'Zo',
    role: 'Member Technical Staff',
    tier: 'Regular',
    ctc: 10.5,
    location: 'Chennai',
    workMode: 'On-site',
    roleType: 'Full-time',
    received: 'Fri 13 Nov',
    respondBy: 'Mon 7 Dec',
    file: 'Zoho_Offer_2026.pdf',
    industry: 'SaaS',
    alumni: 41,
    eligibility: 'CGPA 6.5+',
    joining: 'Jul 2028',
    state: 'pending',
  },
  {
    id: 'of-tw',
    appId: 'app-thoughtworks',
    company: 'ThoughtWorks',
    logo: 'TW',
    role: 'Graduate Consultant · Developer',
    tier: 'Dream',
    ctc: 13.2,
    location: 'Bengaluru',
    workMode: 'Hybrid',
    roleType: 'Full-time',
    received: 'Thu 26 Nov',
    respondBy: 'Fri 4 Dec',
    file: 'ThoughtWorks_Offer.pdf',
    industry: 'IT consulting',
    alumni: 18,
    eligibility: 'CGPA 7.0+',
    joining: 'Aug 2028',
    state: 'pending',
  },
];
export const declineReasons = ['Accepted another offer', 'Role doesn’t match my interests', 'Location', 'Compensation', 'Going for higher studies', 'Something else'];

/* ── Requirements & proofs ── */
export type Requirement = {
  id: string;
  title: string;
  duration: string;
  deadline: string;
  allowed: string;
  status: 'none' | 'review' | 'approved';
  proof?: { org: string; role: string; dates: string; file: string; on: string };
};
export const seedRequirements: Requirement[] = [
  {
    id: 'req-sem4',
    title: 'Summer internship after Semester 4',
    duration: '8 weeks',
    deadline: '15 Aug 2026',
    allowed: 'Tech, Research',
    status: 'approved',
    proof: { org: 'Razorpay', role: 'Software Engineer Intern', dates: '20 May to 30 Jul 2026', file: 'Razorpay_completion_certificate.pdf', on: 'Approved Sat 22 Aug 2026' },
  },
  { id: 'req-sem6', title: 'Industry internship · Semester 6', duration: '6 weeks', deadline: '31 Jul 2027', allowed: 'Tech, Research, Product', status: 'none' },
  { id: 'req-community', title: 'Community engagement internship', duration: '2 weeks', deadline: '30 Apr 2027', allowed: 'NGO, Government', status: 'none' },
];
export const orgTypes = ['Company · Tech', 'Company · Product', 'Research lab', 'Start-up', 'NGO', 'Government'];
