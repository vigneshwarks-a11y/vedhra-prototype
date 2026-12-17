/**
 * SAMPLE DATA for F12 Service & Support, KAI-first (Figma 124:17109 Ask KAI first, 124:17381 KAI raises the
 * request, 124:17681 Escalated to a person). Not in the HTML prototype: designed from the system.
 * Not real records, policies, people or contacts. KAI's replies here are scripted for the demo.
 */
import type { BadgeTone } from '@/components/primitives';

/* ───────────── Teams a request can go to ───────────── */

export type TeamId = 'it' | 'hr' | 'finance' | 'facilities' | 'exam' | 'library' | 'desk';

export type Person = { name: string; first: string; initials: string; from: string };

export type Team = {
  /** "Request to IT & LMS" */
  label: string;
  /** "Sent as SR-2044 to the IT service desk" */
  desk: string;
  /** "Expected reply within 4 working hours" */
  sla: string;
  /** Short name used in "Add more detail for IT…" and "With IT · Ramesh" */
  short: string;
  person: Person;
};

export const teams: Record<TeamId, Team> = {
  it: { label: 'IT & LMS', desk: 'IT service desk', sla: 'within 4 working hours', short: 'IT', person: { name: 'Ramesh K', first: 'Ramesh', initials: 'RK', from: 'IT' } },
  hr: { label: 'HR & leave', desk: 'HR helpdesk', sla: 'within 1 working day', short: 'HR', person: { name: 'Anita R', first: 'Anita', initials: 'AR', from: 'HR' } },
  finance: { label: 'Payroll & finance', desk: 'Finance office', sla: 'within 2 working days', short: 'Finance', person: { name: 'Kavya M', first: 'Kavya', initials: 'KM', from: 'Finance' } },
  facilities: { label: 'Facilities', desk: 'Facilities team', sla: 'within 1 working day', short: 'Facilities', person: { name: 'Suresh P', first: 'Suresh', initials: 'SP', from: 'Facilities' } },
  exam: { label: 'Exam cell', desk: 'Exam cell', sla: 'within 1 working day', short: 'the Exam cell', person: { name: 'Divya S', first: 'Divya', initials: 'DS', from: 'the Exam cell' } },
  library: { label: 'Library', desk: 'Library desk', sla: 'within 1 working day', short: 'the Library', person: { name: 'Joseph T', first: 'Joseph', initials: 'JT', from: 'the Library' } },
  desk: { label: 'Faculty help desk', desk: 'faculty help desk', sla: 'within 1 working day', short: 'the help desk', person: { name: 'Priya N', first: 'Priya', initials: 'PN', from: 'the help desk' } },
};

/* ───────────── Request tracker (My requests) ───────────── */

export type RequestStatus = 'raised' | 'person' | 'progress' | 'review' | 'resolved';

export type SupportRequest = {
  id: string;
  title: string;
  team: TeamId;
  status: RequestStatus;
  /** KAI's status line when the faculty asks about this request (source: Request tracker) */
  note: string;
};

export const statusLabel = (r: SupportRequest): { label: string; tone: BadgeTone } => {
  switch (r.status) {
    case 'raised':
      return { label: 'Raised by KAI', tone: 'info' };
    case 'person':
      return { label: `With ${teams[r.team].short.replace(/^the /, '')} · ${teams[r.team].person.first}`, tone: 'info' };
    case 'progress':
      return { label: 'In progress', tone: 'info' };
    case 'review':
      return { label: 'In review', tone: 'neutral' };
    case 'resolved':
      return { label: 'Resolved', tone: 'success' };
  }
};

/** Shown in My requests (newest first) */
export const requests: SupportRequest[] = [
  {
    id: 'SR-2041',
    title: 'Projector in Room 201 flickers',
    team: 'facilities',
    status: 'progress',
    note: 'The Facilities team booked a technician for Wed 25 Nov at 10:00. Until then, Room 204 has a working projector and is free at 09:00 on Thursday.',
  },
  {
    id: 'SR-2029',
    title: 'Conference travel reimbursement',
    team: 'finance',
    status: 'review',
    note: 'Receipts for ₹18,450 were verified on 16 Nov. It is waiting for finance approval, which usually takes 5 working days, so expect it by 27 Nov.',
  },
  {
    id: 'SR-2019',
    title: 'PsycINFO access',
    team: 'library',
    status: 'resolved',
    note: 'The Library desk added PsycINFO to your account on 8 Nov. Sign in with your university ID from the library page.',
  },
];

/** Older requests, shown after "All" */
export const olderRequests: SupportRequest[] = [
  {
    id: 'SR-2012',
    title: 'Invigilation duty swap, 2 Dec',
    team: 'exam',
    status: 'resolved',
    note: 'The Exam cell swapped your 2 Dec duty with Dr. Meera Iyer on 4 Nov. Your new duty is 4 Dec, 14:00, Hall B.',
  },
  {
    id: 'SR-2007',
    title: 'Wi-Fi drops in the staff room',
    team: 'it',
    status: 'resolved',
    note: 'IT replaced the staff room access point on 30 Oct and closed the request.',
  },
];

/** "7 of 10 questions answered without a ticket" (this month) */
export const answeredStat = { answered: 7, total: 10 };

/** The next request number KAI raises */
export const FIRST_NEW_REQUEST = 2044;

/* ───────────── Requests KAI fills in ───────────── */

export type RequestDraft = {
  team: TeamId;
  subject: string;
  details: string;
  attached: string;
  priority: string;
  /** Short title for My requests */
  title: string;
  /** KAI's hand-over summary for the person who picks it up */
  summary: string;
  /** What the person says when they join */
  personReply: { text: string; file?: string };
  /** What the person says when they mark it resolved */
  resolvedNote: string;
};

export const drafts = {
  lms: {
    team: 'it',
    subject: 'Gradebook export fails for PSY-301 (error 502)',
    details: 'Since 18 Nov · Internal 1 · 8 students · tried 3 times today',
    attached: 'Error log from LMS · screenshot',
    priority: 'Normal · you have marks due 26 Nov',
    title: 'LMS gradebook export fails',
    summary: 'Gradebook export fails for PSY-301 with error 502 since 18 Nov. Reproduced by KAI today. Error log and screenshot attached. Marks due 26 Nov.',
    personReply: {
      text: 'Hi Mallika, Ramesh from IT here. Thanks for the log, it points to a timeout on large exports. I’ve split the export for you; the file is attached. A permanent fix goes out tonight.',
      file: 'PSY-301_Internal1_gradebook.xlsx',
    },
    resolvedNote: 'KAI will remind you if the nightly fix doesn’t land.',
  },
  room: {
    team: 'facilities',
    subject: 'Make-up class for PSY-301, Room 204',
    details: 'Thu 27 Nov · 09:00 to 10:00 · 42 students · projector needed',
    attached: 'Free slot from your timetable',
    priority: 'Normal · class announced to students after booking',
    title: 'Room 204 for a make-up class',
    summary: 'Room 204 requested for a PSY-301 make-up class on Thu 27 Nov, 09:00 to 10:00, 42 students, projector needed. KAI checked the room is free in the timetable.',
    personReply: { text: 'Hi Mallika, Suresh from Facilities. Room 204 is booked for you on Thursday at 09:00 and the projector has been tested.' },
    resolvedNote: 'KAI added the booking to your timetable as a draft for you to confirm.',
  },
  leave: {
    team: 'hr',
    subject: 'Casual leave, 1 day',
    details: 'Fri 28 Nov · PSY-301 class swapped to Thu 27 Nov',
    attached: 'Leave balance: 6 casual days left',
    priority: 'Normal · apply 2 days ahead',
    title: 'Casual leave, 28 Nov',
    summary: 'Casual leave for 1 day on Fri 28 Nov. Balance is 6 casual days. The PSY-301 class on that day is swapped to Thu 27 Nov.',
    personReply: { text: 'Hi Mallika, Anita from HR. Your leave for 28 Nov is approved. Your head of department has been copied.' },
    resolvedNote: 'Your leave balance now shows 5 casual days.',
  },
  duty: {
    team: 'hr',
    subject: 'Duty leave, 3 days, to present a paper',
    details: 'National Psychology Conference · 15 to 17 Jan · acceptance letter received',
    attached: 'Acceptance letter (to add)',
    priority: 'Normal · apply 15 days before the event',
    title: 'Duty leave for a conference',
    summary: 'Duty leave for 3 days, 15 to 17 Jan, to present a paper at the National Psychology Conference. 2 of 7 duty days used this year. Acceptance letter to follow.',
    personReply: { text: 'Hi Mallika, Anita from HR. I’ve sent your duty leave to the head of department for approval. Please add the acceptance letter here when you have it.' },
    resolvedNote: 'KAI will remind you to add the acceptance letter.',
  },
  reimbursement: {
    team: 'finance',
    subject: 'Follow-up on SR-2029, travel reimbursement',
    details: '₹18,450 · receipts verified 16 Nov · approval pending',
    attached: 'Link to SR-2029',
    priority: 'Normal',
    title: 'Reimbursement follow-up',
    summary: 'Follow-up on SR-2029: ₹18,450 travel reimbursement, receipts verified 16 Nov, approval still pending after 7 working days.',
    personReply: { text: 'Hi Mallika, Kavya from Finance. The approval went through this morning; the amount will be in your next salary on 30 Nov.' },
    resolvedNote: 'KAI will check your 30 Nov payslip for it.',
  },
} satisfies Record<string, RequestDraft>;

/** A request KAI fills from whatever the faculty typed, when no script matches. */
export const genericDraft = (text: string, team: TeamId): RequestDraft => {
  const clean = text.trim().replace(/\s+/g, ' ').replace(/[.?!]+$/, '');
  const subject = clean.length > 64 ? `${clean.slice(0, 61).trimEnd()}…` : clean;
  const p = teams[team].person;
  return {
    team,
    subject: subject.charAt(0).toUpperCase() + subject.slice(1),
    details: 'Reported today from the support chat · not fixed by KAI',
    attached: 'Your message',
    priority: 'Normal',
    title: subject.charAt(0).toUpperCase() + subject.slice(1),
    summary: `${subject.charAt(0).toUpperCase() + subject.slice(1)}. Reported today; KAI checked the help pages and could not fix it from here.`,
    personReply: { text: `Hi Mallika, ${p.first} from ${p.from} here. I’ve read KAI’s summary and I’m looking into it now. I’ll update you here.` },
    resolvedNote: 'KAI will check back with you tomorrow.',
  };
};

/** Words that route a free-text problem to a team */
export const teamHints: [RegExp, TeamId][] = [
  [/wi-?fi|internet|email|login|log in|password|lms|laptop|printer|account|vpn|moodle/i, 'it'],
  [/\bac\b|air ?con|fan|light|chair|desk|room|projector|leak|repair|clean/i, 'facilities'],
  [/salary|pay|tax|reimburse|claim|allowance|tds/i, 'finance'],
  [/leave|appraisal|hr\b|service record/i, 'hr'],
  [/exam|paper|marks|invigilat|hall ticket/i, 'exam'],
  [/library|journal|book|database|psycinfo/i, 'library'],
];

/* ───────────── KAI's scripted answers ───────────── */

export type AnswerAction =
  | { kind: 'fill'; label: string; draft: keyof typeof drafts }
  | { kind: 'answered'; label: string }
  | { kind: 'raise'; label: string };

export type ScriptedAnswer = {
  steps: string[];
  text: string;
  sources: string[];
  actions?: AnswerAction[];
};

export const GREETING =
  'Hi Mallika. Tell me what’s wrong or what you need. I can answer from university policies, check your requests, and raise a ticket for you if I can’t fix it.';

export const starterPrompts = ['How many leave days do I have left?', 'My LMS export is failing', 'Book a room for a make-up class', 'Reimbursement status'];

export const answers = {
  leave: {
    steps: ['Reading the HR leave policy', 'Checking your leave record'],
    text: 'You have 6 casual leave days and 9 earned leave days left for 2026. Duty leave for conferences is separate: up to 7 days a year, and you have used 2.',
    sources: ['HR leave policy 2026 · 4.2', 'Your leave record'],
    actions: [
      { kind: 'fill', label: 'Apply for leave', draft: 'leave' },
      { kind: 'answered', label: 'That answers it' },
    ],
  },
  duty: {
    steps: ['Reading the HR leave policy', 'Checking your duty leave this year'],
    text: 'Duty leave to present a paper is up to 7 days a year; you have used 2. Apply at least 15 days before the event and attach the acceptance letter. Your head of department approves first, then the dean.',
    sources: ['HR leave policy 2026 · 4.2', 'Faculty handbook · p. 31'],
    actions: [
      { kind: 'fill', label: 'Apply for duty leave', draft: 'duty' },
      { kind: 'answered', label: 'That answers it' },
    ],
  },
  room: {
    steps: ['Reading your timetable', 'Checking free rooms for 42 students'],
    text: 'Room 204 is free on Thu 27 Nov from 09:00 to 10:00, fits your 42 PSY-301 students and has a projector. Your timetable is also free then. Room bookings go through Facilities.',
    sources: ['Your timetable', 'Room booking calendar'],
    actions: [
      { kind: 'fill', label: 'Book Room 204', draft: 'room' },
      { kind: 'answered', label: 'That answers it' },
    ],
  },
  reimbursement: {
    steps: ['Reading your request tracker', 'Checking the finance reimbursement policy'],
    text: 'SR-2029, your ₹18,450 travel reimbursement, had its receipts verified on 16 Nov and is waiting for finance approval. Approval usually takes 5 working days, so it is 2 days late.',
    sources: ['Request tracker · SR-2029', 'Finance reimbursement policy · 3.1'],
    actions: [
      { kind: 'fill', label: 'Ask Finance to follow up', draft: 'reimbursement' },
      { kind: 'answered', label: 'That answers it' },
    ],
  },
  tickets: {
    steps: ['Reading your request tracker'],
    text: '2 requests are open. SR-2041, the Room 201 projector, has a technician visit on Wed 25 Nov at 10:00. SR-2029, your travel reimbursement, is waiting for finance approval.',
    sources: ['Request tracker'],
    actions: [{ kind: 'answered', label: 'That answers it' }],
  },
  unknown: {
    steps: ['Searching university policies', 'Checking your requests'],
    text: 'I didn’t find an answer to that in the university policies or your records. I can raise a request so a person can help.',
    sources: ['Searched: HR, IT, Finance and Facilities help pages'],
    actions: [{ kind: 'raise', label: 'Raise a request' }],
  },
} satisfies Record<string, ScriptedAnswer>;

/** Steps while KAI tries to reproduce a problem before it fills a request */
export const reproduceSteps: Record<'lms' | 'generic', string[]> = {
  lms: ['Opening the PSY-301 gradebook', 'Trying the Internal 1 export', 'Reading the LMS error log'],
  generic: ['Checking the help pages', 'Trying it on your account', 'Filling in the request'],
};

export const fillIntro: Record<'lms' | 'answer' | 'generic', string> = {
  lms: 'I tried the export for PSY-301 and got the same error (code 502). This is a server-side issue, so I can’t fix it from here. I’ve filled in a request for IT with everything they need.',
  answer: 'I’ve filled in the request from your records. Check it, then send it.',
  generic: 'I couldn’t fix this from here, so I’ve filled in a request with what you told me. Check it, then send it.',
};

/** Seeds for the F12.1 and F12.2 frames (/support?state=raised | escalated) */
export const seed = {
  lmsQuestion: 'The Internal 1 gradebook export in the LMS keeps failing.',
  sendIt: 'Send it.',
  thanks: 'That worked, thank you.',
};
