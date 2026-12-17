/** Faculty Placements module · SAMPLE mentee roster (mentor view, 2026-27 season). */

export type MenteeStatus = 'placed' | 'interviewing' | 'searching' | 'not-eligible' | 'not-registered' | 'on-hold';
export type ResumeState = 'approved' | 'in-review' | 'missing';
export type InternState = 'on-track' | 'log-overdue' | 'done' | 'none';

export type Mentee = {
  id: string;
  name: string;
  initials: string;
  roll: string;
  programme: string;
  status: MenteeStatus;
  /** Shown as a warning next to the status. */
  atRisk?: string;
  registered: boolean;
  dreamLock?: boolean;
  oneOffer?: boolean;
  /** Applied, shortlisted, interviews, offers. */
  apps: [number, number, number, number];
  nextInterview?: { company: string; when: string };
  bestOffer?: { company: string; tier: 'Dream' | 'Core' | 'Mass'; ctc: string };
  internship?: { company: string; state: InternState };
  resume: { state: ResumeState; version?: string };
  readiness: number;
};

export const STATUS_LABEL: Record<MenteeStatus, string> = {
  placed: 'Placed',
  interviewing: 'Interviewing',
  searching: 'Still searching',
  'not-eligible': 'Not eligible',
  'not-registered': 'Not registered',
  'on-hold': 'On hold',
};

export const MENTEES: Mentee[] = [
  { id: 'm1', name: 'Ananya Rao', initials: 'AR', roll: '22CS014', programme: 'B.Tech CSE', status: 'placed', registered: true, dreamLock: true, apps: [6, 3, 3, 2], bestOffer: { company: 'Zoho', tier: 'Dream', ctc: '₹14.5 L' }, internship: { company: 'Zoho', state: 'on-track' }, resume: { state: 'approved', version: 'v4' }, readiness: 94 },
  { id: 'm2', name: 'Rohit Menon', initials: 'RM', roll: '22CS031', programme: 'B.Tech CSE', status: 'placed', registered: true, oneOffer: true, apps: [4, 2, 2, 1], bestOffer: { company: 'Infosys', tier: 'Core', ctc: '₹6.5 L' }, resume: { state: 'approved', version: 'v3' }, readiness: 88 },
  { id: 'm3', name: 'Kavya Iyer', initials: 'KI', roll: '22EC008', programme: 'B.Tech ECE', status: 'interviewing', registered: true, apps: [5, 2, 2, 0], nextInterview: { company: 'Bosch', when: '19 Dec, 10:00' }, internship: { company: 'Bosch', state: 'log-overdue' }, resume: { state: 'approved', version: 'v2' }, readiness: 81 },
  { id: 'm4', name: 'Arjun Nair', initials: 'AN', roll: '22CS045', programme: 'B.Tech CSE', status: 'searching', atRisk: 'Below cutoff', registered: true, apps: [7, 1, 1, 0], resume: { state: 'in-review', version: 'v2' }, readiness: 58 },
  { id: 'm5', name: 'Meera Pillai', initials: 'MP', roll: '22IT012', programme: 'B.Tech IT', status: 'searching', registered: true, apps: [3, 1, 1, 0], internship: { company: 'TCS', state: 'on-track' }, resume: { state: 'approved', version: 'v3' }, readiness: 76 },
  { id: 'm6', name: 'Siddharth Das', initials: 'SD', roll: '22ME019', programme: 'B.Tech Mech', status: 'searching', atRisk: 'Logs overdue', registered: true, apps: [2, 0, 0, 0], internship: { company: 'L&T', state: 'log-overdue' }, resume: { state: 'in-review', version: 'v1' }, readiness: 49 },
  { id: 'm7', name: 'Priya Sharma', initials: 'PS', roll: '22CS052', programme: 'B.Tech CSE', status: 'not-eligible', atRisk: 'Below cutoff', registered: true, apps: [0, 0, 0, 0], resume: { state: 'approved', version: 'v1' }, readiness: 42 },
  { id: 'm8', name: 'Vikram Reddy', initials: 'VR', roll: '22EC027', programme: 'B.Tech ECE', status: 'not-registered', atRisk: 'Not registered', registered: false, apps: [0, 0, 0, 0], resume: { state: 'missing' }, readiness: 30 },
  { id: 'm9', name: 'Nisha Thomas', initials: 'NT', roll: '22IT033', programme: 'B.Tech IT', status: 'on-hold', atRisk: 'On hold', registered: true, apps: [3, 1, 1, 1], resume: { state: 'approved', version: 'v2' }, readiness: 70 },
  { id: 'm10', name: 'Farhan Ali', initials: 'FA', roll: '22CS060', programme: 'B.Tech CSE', status: 'interviewing', registered: true, apps: [4, 1, 1, 0], internship: { company: 'Freshworks', state: 'done' }, resume: { state: 'approved', version: 'v3' }, readiness: 79 },
  { id: 'm11', name: 'Divya Krishnan', initials: 'DK', roll: '22EC041', programme: 'B.Tech ECE', status: 'searching', registered: true, apps: [1, 0, 0, 0], resume: { state: 'in-review', version: 'v1' }, readiness: 63 },
];

export const menteePath = (id: string) => `/placements/mentees?open=${id}`;
