/** Faculty Placements · Internships and Guidance · SAMPLE data for the mentor view (Dec 2026). */
import { MENTEES, type Mentee } from './placements.sample';

const byId = (id: string) => MENTEES.find((m) => m.id === id) as Mentee;

/* ── Weekly logs ── */
export type LogState = 'waiting' | 'approved' | 'redo' | 'missing';
export type WeeklyLog = {
  id: string;
  mentee: Mentee;
  company: string;
  week: number;
  range: string;
  state: LogState;
  late?: boolean;
  sent?: string;
  hours?: number;
  summary?: string;
  tasks?: string[];
  blocker?: string;
};

const log = (id: string, menteeId: string, company: string, week: number, range: string, state: LogState, extra: Partial<WeeklyLog> = {}): WeeklyLog => ({
  id,
  mentee: byId(menteeId),
  company,
  week,
  range,
  state,
  ...extra,
});

export const LOGS: WeeklyLog[] = [
  log('l1', 'm1', 'Zoho', 12, '7–13 Dec', 'waiting', {
    sent: '14 Dec',
    hours: 42,
    summary: 'Shipped the invoice export API and wrote its tests',
    tasks: ['Invoice export API', 'Unit tests, 86% coverage', 'Code review with team lead'],
  }),
  log('l2', 'm3', 'Bosch', 11, '30 Nov–6 Dec', 'waiting', {
    late: true,
    sent: '12 Dec',
    hours: 38,
    summary: 'Calibrated the sensor test rig for the ECU line',
    tasks: ['Sensor rig calibration', 'Test plan for ECU line'],
    blocker: 'Waiting on lab access for two days',
  }),
  log('l3', 'm3', 'Bosch', 12, '7–13 Dec', 'waiting', { sent: '14 Dec', hours: 40, summary: 'Ran 120 rig tests and logged failures', tasks: ['120 rig tests', 'Failure log in Jira'] }),
  log('l4', 'm5', 'TCS', 12, '7–13 Dec', 'waiting', { sent: '13 Dec', hours: 36, summary: 'Built two dashboard screens for the retail client', tasks: ['Sales dashboard', 'Stock screen', 'Client demo'] }),
  log('l5', 'm6', 'L&T', 9, '16–22 Nov', 'waiting', {
    late: true,
    sent: '10 Dec',
    hours: 30,
    summary: 'Site survey and drawings for the pump house',
    tasks: ['Site survey', 'AutoCAD drawings'],
    blocker: 'Site closed for three days due to rain',
  }),
  log('l6', 'm1', 'Zoho', 11, '30 Nov–6 Dec', 'waiting', { late: true, sent: '9 Dec', hours: 44, summary: 'Fixed 14 bugs in the billing module', tasks: ['14 billing bugs', 'Release notes'] }),
  log('l7', 'm1', 'Zoho', 10, '23–29 Nov', 'approved', { sent: '30 Nov', hours: 40, summary: 'Onboarded to the billing codebase' }),
  log('l8', 'm3', 'Bosch', 10, '23–29 Nov', 'approved', { sent: '1 Dec', hours: 40, summary: 'Safety training and rig walkthrough' }),
  log('l9', 'm5', 'TCS', 11, '30 Nov–6 Dec', 'approved', { sent: '7 Dec', hours: 38, summary: 'Wireframes for the retail dashboard' }),
  log('l10', 'm5', 'TCS', 10, '23–29 Nov', 'redo', { sent: '30 Nov', hours: 20, summary: 'Hours and tasks did not match the timesheet' }),
  log('l11', 'm6', 'L&T', 8, '9–15 Nov', 'approved', { sent: '17 Nov', hours: 36, summary: 'Joined the pump house site team' }),
  log('l12', 'm10', 'Freshworks', 8, '9–15 Nov', 'approved', { sent: '16 Nov', hours: 40, summary: 'Final week: handover and demo' }),
  log('l13', 'm6', 'L&T', 10, '23–29 Nov', 'missing'),
  log('l14', 'm6', 'L&T', 11, '30 Nov–6 Dec', 'missing'),
  log('l15', 'm6', 'L&T', 12, '7–13 Dec', 'missing'),
  log('l16', 'm3', 'Bosch', 9, '16–22 Nov', 'missing'),
  log('l17', 'm5', 'TCS', 9, '16–22 Nov', 'missing'),
  log('l18', 'm1', 'Zoho', 9, '16–22 Nov', 'missing'),
  log('l19', 'm6', 'L&T', 7, '2–8 Nov', 'missing'),
];

/* ── Proofs (offer letters, completion certificates) ── */
export type Proof = { id: string; mentee: Mentee; company: string; kind: 'Offer letter' | 'Completion certificate' | 'NOC'; uploaded: string; signed: boolean };
const proof = (id: string, menteeId: string, company: string, kind: Proof['kind'], uploaded: string): Proof => ({ id, mentee: byId(menteeId), company, kind, uploaded, signed: true });
export const PROOFS: Proof[] = [
  proof('p1', 'm1', 'Zoho', 'Offer letter', '2 Sep'),
  proof('p2', 'm1', 'Zoho', 'NOC', '28 Aug'),
  proof('p3', 'm3', 'Bosch', 'Offer letter', '4 Sep'),
  proof('p4', 'm3', 'Bosch', 'NOC', '30 Aug'),
  proof('p5', 'm5', 'TCS', 'Offer letter', '6 Sep'),
  proof('p6', 'm5', 'TCS', 'NOC', '1 Sep'),
  proof('p7', 'm6', 'L&T', 'Offer letter', '10 Sep'),
  proof('p8', 'm6', 'L&T', 'NOC', '5 Sep'),
  proof('p9', 'm10', 'Freshworks', 'Completion certificate', '20 Nov'),
];

/* ── Interns ── */
export type Intern = { mentee: Mentee; company: string; cycle: string; logged: number; weeks: number; state: 'on-track' | 'behind' | 'done' };
export const INTERNS: Intern[] = [
  { mentee: byId('m1'), company: 'Zoho', cycle: 'Industry 2026-27', logged: 11, weeks: 12, state: 'on-track' },
  { mentee: byId('m3'), company: 'Bosch', cycle: 'Industry 2026-27', logged: 11, weeks: 12, state: 'on-track' },
  { mentee: byId('m5'), company: 'TCS', cycle: 'Industry 2026-27', logged: 11, weeks: 12, state: 'on-track' },
  { mentee: byId('m6'), company: 'L&T', cycle: 'Industry 2026-27', logged: 8, weeks: 12, state: 'behind' },
  { mentee: byId('m10'), company: 'Freshworks', cycle: 'Industry 2026-27', logged: 8, weeks: 8, state: 'done' },
  { mentee: byId('m2'), company: 'Infosys', cycle: 'Summer 2026', logged: 8, weeks: 8, state: 'done' },
  { mentee: byId('m9'), company: 'Wipro', cycle: 'Summer 2026', logged: 8, weeks: 8, state: 'done' },
  { mentee: byId('m11'), company: 'Tata Elxsi', cycle: 'Summer 2026', logged: 7, weeks: 8, state: 'done' },
];

/* ── Grade cycles ── */
export type GradeState = 'posted' | 'waiting' | 'due';
export type GradeRow = { id: string; name: string; initials: string; roll: string; company: string; marks?: number; state: GradeState };
export type GradeCycle = { id: string; name: string; open: boolean; window: string; rows: GradeRow[] };

const initialsOf = (name: string) =>
  name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
const g = (id: string, name: string, roll: string, company: string, state: GradeState, marks?: number): GradeRow => ({ id, name, initials: initialsOf(name), roll, company, state, marks });

export const CYCLES: GradeCycle[] = [
  { id: 'industry-26', name: 'Industry Internships 2026-27', open: true, window: 'Marks by 31 Jan', rows: [g('i1', 'Farhan Ali', '22CS060', 'Freshworks', 'waiting', 84)] },
  {
    id: 'summer-26',
    name: 'Summer Internships 2026',
    open: false,
    window: 'Closed 30 Sep',
    rows: [
      g('s1', 'Rohit Menon', '22CS031', 'Infosys', 'posted', 78),
      g('s2', 'Nisha Thomas', '22IT033', 'Wipro', 'posted', 81),
      g('s3', 'Divya Krishnan', '22EC041', 'Tata Elxsi', 'due'),
      g('s4', 'Ananya Rao', '22CS014', 'Zoho', 'posted', 92),
      g('s5', 'Kavya Iyer', '22EC008', 'Bosch', 'posted', 86),
      g('s6', 'Meera Pillai', '22IT012', 'TCS', 'posted', 74),
      g('s7', 'Arjun Nair', '22CS045', 'Cognizant', 'due'),
      g('s8', 'Siddharth Das', '22ME019', 'L&T', 'waiting', 69),
      g('s9', 'Priya Sharma', '22CS052', 'Mphasis', 'posted', 72),
      g('s10', 'Vikram Reddy', '22EC027', 'HCL', 'due'),
      g('s11', 'Rahul Verma', '22CS071', 'Accenture', 'posted', 77),
      g('s12', 'Sneha Kulkarni', '22IT019', 'Capgemini', 'posted', 83),
      g('s13', 'Aditya Joshi', '22ME007', 'Ashok Leyland', 'posted', 71),
      g('s14', 'Lakshmi Narayan', '22EC015', 'Texas Instruments', 'posted', 90),
      g('s15', 'Karthik Subramanian', '22CS088', 'Zoho', 'waiting', 80),
      g('s16', 'Pooja Hegde', '22IT040', 'Infosys', 'posted', 76),
      g('s17', 'Manoj Kumar', '22ME031', 'TVS Motor', 'posted', 68),
      g('s18', 'Swathi Raman', '22CS093', 'Freshworks', 'posted', 88),
      g('s19', 'Gautam Shetty', '22EC052', 'Bosch', 'due'),
      g('s20', 'Harini Venkat', '22IT056', 'TCS', 'posted', 79),
      g('s21', 'Naveen Prakash', '22CS101', 'Wipro', 'waiting', 73),
      g('s22', 'Revathi Suresh', '22EC060', 'Qualcomm', 'posted', 91),
      g('s23', 'Imran Shaikh', '22ME044', 'Mahindra', 'posted', 75),
    ],
  },
];

/* ── Guidance ── */
export type GuidanceRequest = { id: string; kind: 'mentor' | 'session'; name: string; initials: string; roll: string; topic: string; asked: string; slots: string[] };
export type Session = { id: string; mentee: Mentee; topic: string; when: string; mode: 'In person' | 'Online'; place: string; notes?: string; next?: string };

export const REQUESTS: GuidanceRequest[] = [
  { id: 'r1', kind: 'mentor', name: 'Rahul Verma', initials: 'RV', roll: '22CS071', topic: 'Product roles', asked: '15 Dec', slots: ['Thu 18 Dec · 3:00 pm', 'Fri 19 Dec · 11:00 am'] },
  {
    id: 'r2',
    kind: 'session',
    name: 'Arjun Nair',
    initials: 'AN',
    roll: '22CS045',
    topic: 'Resume review before Infosys drive',
    asked: '14 Dec',
    slots: ['Wed 17 Dec · 4:00 pm', 'Thu 18 Dec · 10:00 am', 'Fri 19 Dec · 2:00 pm'],
  },
  { id: 'r3', kind: 'session', name: 'Kavya Iyer', initials: 'KI', roll: '22EC008', topic: 'Mock interview for Bosch', asked: '13 Dec', slots: ['Wed 17 Dec · 11:00 am', 'Thu 18 Dec · 2:00 pm'] },
];

export const UPCOMING: Session[] = [
  { id: 'u1', mentee: byId('m11'), topic: 'Aptitude plan', when: 'Wed 17 Dec · 3:00 pm', mode: 'In person', place: 'Cabin 214' },
  { id: 'u2', mentee: byId('m4'), topic: 'Cutoff and backup companies', when: 'Thu 18 Dec · 12:00 pm', mode: 'Online', place: 'Meet' },
];

export const TO_RECORD: Session[] = [
  { id: 't1', mentee: byId('m6'), topic: 'Overdue weekly logs', when: 'Mon 15 Dec · 4:00 pm', mode: 'In person', place: 'Cabin 214' },
  { id: 't2', mentee: byId('m8'), topic: 'Placement registration', when: 'Fri 12 Dec · 11:00 am', mode: 'Online', place: 'Meet' },
];

export const PAST: Session[] = [
  { id: 'p1', mentee: byId('m1'), topic: 'Offer comparison', when: '5 Dec', mode: 'In person', place: 'Cabin 214', notes: 'Chose Zoho over the mass offer', next: 'None' },
  { id: 'p2', mentee: byId('m3'), topic: 'Technical round prep', when: '2 Dec', mode: 'Online', place: 'Meet', notes: 'Embedded C basics are strong; revise RTOS', next: 'Mock interview' },
  { id: 'p3', mentee: byId('m7'), topic: 'CGPA cutoff', when: '28 Nov', mode: 'In person', place: 'Cabin 214', notes: 'Two backlogs to clear in Jan', next: 'Follow-up session' },
];

export const NEXT_STEPS = ['Mock interview', 'Resume edit', 'Follow-up session', 'None'] as const;
