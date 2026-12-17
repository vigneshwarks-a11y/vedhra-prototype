/**
 * F12 Service & Support · request flow (from vedhra-support-requests.html).
 * SAMPLE data: names, requests and policies are sample content. Today in the prototype is Tue 24 Nov 2026.
 */
import type { IconName } from '@/components/Icon';
import type { Callback, CallbackItem, ChatItem, Escalation } from '@/data/supportHandover.sample';

export const TODAY = 'Tue 24 Nov';
export const YDAY = 'Mon 23 Nov';

export type TeamId =
  | 'academic' | 'exam' | 'it' | 'hr' | 'finance' | 'facilities' | 'library'
  | 'admissions' | 'research' | 'welfare' | 'events' | 'desk';

export type Team = { name: string; sla: string; person: string; initials: string };

export const TEAMS: Record<TeamId, Team> = {
  academic: { name: 'Academic office', sla: 'within 1 working day', person: 'Lakshmi V', initials: 'LV' },
  exam: { name: 'Exam cell', sla: 'within 1 working day', person: 'Divya S', initials: 'DS' },
  it: { name: 'IT service desk', sla: 'within 4 working hours', person: 'Ramesh K', initials: 'RK' },
  hr: { name: 'HR helpdesk', sla: 'within 1 working day', person: 'Anita R', initials: 'AR' },
  finance: { name: 'Finance office', sla: 'within 2 working days', person: 'Kavya M', initials: 'KM' },
  facilities: { name: 'Facilities team', sla: 'within 1 working day', person: 'Suresh P', initials: 'SP' },
  library: { name: 'Library desk', sla: 'within 1 working day', person: 'Joseph T', initials: 'JT' },
  admissions: { name: 'Admissions office', sla: 'within 1 working day', person: 'Farah Q', initials: 'FQ' },
  research: { name: 'Research office', sla: 'within 2 working days', person: 'Nikhil B', initials: 'NB' },
  welfare: { name: 'Student welfare office', sla: 'within 1 working day', person: 'Shalini G', initials: 'SG' },
  events: { name: 'Events office', sla: 'within 2 working days', person: 'Rohan D', initials: 'RD' },
  desk: { name: 'Faculty help desk', sla: 'within 1 working day', person: 'Priya N', initials: 'PN' },
};

export const COURSES = [
  'PSY-301 · Cognitive Psychology',
  'PSY-503 · Research Methods',
  'PSY-305L · Psychometrics Lab',
  'PSY-210 · Environmental Psychology',
];

export type TypeId =
  | 'courses' | 'attendance' | 'timetable' | 'students' | 'exams' | 'internal' | 'interview'
  | 'thesis' | 'payroll' | 'events' | 'leave' | 'it' | 'facilities' | 'library' | 'other';

export type Topic = {
  label: string;
  kw?: RegExp;
  team?: TeamId;
  hint?: string;
  answer?: string;
  sources?: string[];
  raise?: string;
  /** Topics that need a date: KAI suggests slots from the timetable and calendars, plus a calendar to pick another day. */
  schedule?: Schedule;
};

export type Slot = { label: string; why: string };
export type Schedule = { ask: string; field: string; source: string; slots: Slot[] };

export type CaseType = { label: string; icon: IconName; team: TeamId; course?: boolean; checked: string; topics: Topic[] };

/** Case types follow the sidebar: Academics, Exams, then work and campus services. */
export const GROUPS: { label: string; types: TypeId[] }[] = [
  { label: 'Academics', types: ['courses', 'attendance', 'timetable', 'students'] },
  { label: 'Exams', types: ['exams', 'internal', 'interview'] },
  { label: 'Work and campus', types: ['thesis', 'payroll', 'events', 'leave', 'it', 'facilities', 'library', 'other'] },
];

export const TYPES: Record<TypeId, CaseType> = {
  courses: { label: 'Courses', icon: 'book', team: 'academic', course: true, checked: 'your courses and the LMS status page', topics: [
    { label: 'LMS or gradebook export fails', kw: /lms|gradebook|export|moodle|upload.*material/i, team: 'it', hint: 'Tell me the course and what happens when you try. A screenshot helps.' },
    { label: 'Students can’t see material I published', kw: /can.?t see|not visible|published|material/i, answer: 'Material shows to students only after its release time. Week 6 notes in PSY-301 is set to release on Fri 28 Nov at 08:00, so students can’t see it yet.', sources: ['PSY-301 course material', 'LMS release settings'] },
    { label: 'Add a co-teacher to a course', kw: /co-?teacher|co-?faculty|add .*teacher/i, hint: 'Tell me the course and your colleague’s name.' },
  ] },
  attendance: { label: 'Attendance', icon: 'attendance', team: 'academic', course: true, checked: 'your timetable and attendance sessions', topics: [
    { label: 'A session is missing from my list', schedule: { ask: 'Which class is missing? These are your recent classes that have no attendance session.', field: 'Class date', source: 'your timetable and attendance sessions', slots: [{ label: 'Thu 20 Nov · PSY-301, 09:00', why: 'no session created' }, { label: 'Mon 17 Nov · PSY-503, 11:00', why: 'no session created' }] }, kw: /missing|not showing|can.?t find/i, hint: 'Tell me the course, the date and the class time.' },
    { label: 'Unlock a locked session', kw: /lock|unlock|deadline|late/i, answer: 'Sessions lock 48 hours after the class. The Academic office can reopen a locked session once, after your head of department approves. PSY-301 on Thu 20 Nov is the only locked session you haven’t marked.', sources: ['Attendance policy 2026 · 3.4', 'Your attendance sessions'], raise: 'Raise a request to unlock it' },
    { label: 'How the 75% line is worked out', kw: /75|percent|calculat|work.*out/i, answer: 'Attendance is sessions present divided by sessions held, rounded down. Approved medical and duty leave count as present. In PSY-301, 2 students are below 75% today.', sources: ['Academic regulations 2026 · 7.2', 'PSY-301 attendance'] },
    { label: 'A student disputes their attendance', schedule: { ask: 'Which class do they dispute? These are your last classes.', field: 'Class date', source: 'your attendance sessions', slots: [{ label: 'Thu 20 Nov · PSY-301, 09:00', why: '2 marked absent' }, { label: 'Tue 18 Nov · PSY-305L, 11:00', why: '1 marked absent' }, { label: 'Mon 17 Nov · PSY-503, 11:00', why: '3 marked absent' }] }, kw: /dispute|student says|wrongly marked|marked absent/i, hint: 'Tell me the student, the course and the date they dispute.' },
  ] },
  timetable: { label: 'Timetable', icon: 'calendar', team: 'academic', course: true, checked: 'your timetable and the room calendar', topics: [
    { label: 'Clash in my timetable', kw: /clash|overlap|double/i, hint: 'Tell me the day and the two classes that clash.' },
    { label: 'Book a room for an extra class', schedule: { ask: 'When do you want the extra class? These times are free for you and a room.', field: 'Date and time', source: 'your timetable and the room booking calendar', slots: [{ label: 'Thu 27 Nov, 09:00–10:00 · Room 204', why: '42 seats, projector' }, { label: 'Fri 28 Nov, 14:00–15:00 · Room 112', why: '40 seats' }, { label: 'Mon 1 Dec, 11:00–12:00 · Room 204', why: '42 seats, projector' }] }, kw: /book|room|extra class|make-?up/i, team: 'facilities', answer: 'Room 204 is free on Thu 27 Nov from 09:00 to 10:00, seats 42 and has a projector. Your timetable is free then too. Room bookings go through the Facilities team.', sources: ['Your timetable', 'Room booking calendar'], raise: 'Raise a booking request' },
    { label: 'Swap a class with a colleague', schedule: { ask: 'Which class do you want to swap? These are your next classes at least 2 days away.', field: 'Class to swap', source: 'your timetable', slots: [{ label: 'Thu 27 Nov · PSY-301, 09:00', why: 'in 3 days' }, { label: 'Fri 28 Nov · PSY-503, 11:00', why: 'in 4 days' }, { label: 'Mon 1 Dec · PSY-305L, 11:00', why: 'in 7 days' }] }, kw: /swap|exchange/i, answer: 'Class swaps need your colleague’s agreement and go to the Academic office at least 2 days before the class. Students are told once the swap is approved.', sources: ['Timetable guidelines · 2.1'], raise: 'Raise a swap request' },
  ] },
  students: { label: 'My Students', icon: 'users', team: 'welfare', course: true, checked: 'your rosters', topics: [
    { label: 'Refer a student for support', kw: /counsel|refer|wellbeing|worried|support/i, hint: 'Tell me the student and what you’ve noticed. Only the Student welfare office sees this request.' },
    { label: 'Change a student’s mentor', kw: /mentor/i, hint: 'Tell me the student and the new mentor.' },
    { label: 'Student details are wrong', kw: /details|contact|phone|email|name/i, team: 'academic', hint: 'Tell me the student and what needs correcting.' },
  ] },
  exams: { label: 'Exams', icon: 'exam', team: 'exam', course: true, checked: 'your exam schedule and the Exam cell calendar', topics: [
    { label: 'Swap an invigilation duty', schedule: { ask: 'Which duty do you want to swap? These are your upcoming duties at least 3 days away.', field: 'Duty', source: 'your exam schedule', slots: [{ label: 'Thu 4 Dec, 14:00 · Hall B', why: 'Dr. Meera Iyer is free' }, { label: 'Mon 8 Dec, 10:00 · Exam Hall 2', why: '2 colleagues are free' }] }, kw: /invigilat|duty/i, answer: 'Duty swaps need a colleague who is free at that time and go to the Exam cell at least 3 days before the exam. Your next duty is Tue 24 Nov, 10:00, Exam Hall 2.', sources: ['Exam cell duty guidelines', 'Your exam schedule'], raise: 'Raise a swap request' },
    { label: 'Question paper upload fails', kw: /question paper|upload/i, team: 'it', hint: 'Tell me the course and the file you’re uploading.' },
    { label: 'Evaluation deadline', schedule: { ask: 'Until when do you need? These dates still leave the Exam cell time before results.', field: 'New deadline', source: 'the Exam cell schedule and your timetable', slots: [{ label: 'Fri 28 Nov, 17:00', why: '2 extra days, results unaffected' }, { label: 'Mon 1 Dec, 17:00', why: 'latest the Exam cell usually allows' }] }, kw: /evaluat|booklet|script|deadline/i, answer: 'PSY-503 Internal 1 scripts are due to the Exam cell by Wed 26 Nov, 17:00. 5 booklets have no saved marks yet.', sources: ['Exam cell schedule', 'Your evaluation bundles'], raise: 'Ask for more time' },
  ] },
  internal: { label: 'Internal exam', icon: 'task', team: 'exam', course: true, checked: 'your internal mark sheets', topics: [
    { label: 'Marks won’t save', kw: /save|saving|error|blank/i, team: 'it', hint: 'Tell me the course, the component and how many students are affected.' },
    { label: 'Change marks after submitting', kw: /change|correct|after submit|resubmit/i, answer: 'Submitted internal marks can be changed only through the Exam cell, with a reason, until results are published on 10 Dec.', sources: ['Internal assessment rules · 5.3'], raise: 'Raise a correction request' },
    { label: 'Add an assessment component', kw: /component|add/i, hint: 'Tell me the course, the component and its weight.' },
  ] },
  interview: { label: 'Interview', icon: 'interview', team: 'admissions', checked: 'your interview panel schedule', topics: [
    { label: 'Change my panel slot', schedule: { ask: 'When can you do instead? These panel slots are open and you have no class then.', field: 'New slot', source: 'the interview panel schedule and your timetable', slots: [{ label: 'Wed 26 Nov, 14:00–16:00', why: 'no class' }, { label: 'Thu 27 Nov, 15:30–17:30', why: 'no class' }, { label: 'Fri 28 Nov, 10:00–12:00', why: 'no class' }] }, kw: /slot|reschedul|time|panel/i, hint: 'Tell me your current slot and the times you can do.' },
    { label: 'An applicant didn’t join', kw: /absent|didn.?t join|no.?show/i, answer: 'Mark the applicant absent on the scoresheet. The Admissions office offers one new slot if the applicant asks within 24 hours.', sources: ['Interview panel guide · 4'] },
    { label: 'Scoresheet won’t load', kw: /scoresheet|load/i, team: 'it', hint: 'Tell me the applicant and what you see on screen.' },
  ] },
  thesis: { label: 'Thesis Management', icon: 'thesis', team: 'research', checked: 'your scholars’ milestones', topics: [
    { label: 'Move a scholar’s progress review', schedule: { ask: 'When should the review move to? You and the committee are free at these times.', field: 'New review date', source: 'your timetable and the committee’s calendars', slots: [{ label: 'Tue 2 Dec, 11:00', why: 'all 3 members free' }, { label: 'Wed 3 Dec, 15:00', why: 'all 3 members free' }, { label: 'Fri 5 Dec, 10:00', why: '2 of 3 free' }] }, kw: /review|progress|milestone/i, hint: 'Tell me the scholar, the current date and the dates that work.' },
    { label: 'Request a similarity report', kw: /similar|plagiar|turnitin/i, answer: 'The Research office runs similarity checks for chapters and final theses. Send the file as a PDF; reports usually come back in 2 working days.', sources: ['PhD regulations 2026 · 9.1'], raise: 'Raise a report request' },
    { label: 'Add a co-guide', kw: /co-?guide|supervisor/i, hint: 'Tell me the scholar and the co-guide’s name and department.' },
  ] },
  payroll: { label: 'Payroll', icon: 'wallet', team: 'finance', checked: 'your payslips and claims', topics: [
    { label: 'Reimbursement status', kw: /reimburs|claim|refund/i, answer: 'SR-2029, your ₹18,450 travel reimbursement, had its receipts verified on 16 Nov and is waiting for finance approval. Approval usually takes 5 working days, so it is 2 days late.', sources: ['Request tracker · SR-2029', 'Finance reimbursement policy · 3.1'], raise: 'Ask Finance to follow up' },
    { label: 'My payslip looks wrong', kw: /payslip|salary|deduct|wrong/i, hint: 'Tell me the month and the line that looks wrong.' },
    { label: 'Tax proof upload', kw: /tax|tds|proof|declar/i, answer: 'Upload proofs under Payroll, then Tax declarations. Your home-loan interest proof was due on 15 Nov and is still missing, so December TDS uses your declared amount without it.', sources: ['Your tax declarations · FY 2026-27'] },
  ] },
  events: { label: 'Events', icon: 'event', team: 'events', checked: 'the campus events calendar', topics: [
    { label: 'Duty leave for a conference', schedule: { ask: 'Which dates is the conference? These are on the events calendar.', field: 'Leave dates', source: 'the campus events calendar and your timetable', slots: [{ label: 'Mon 15 – Wed 17 Dec · ICP 2026, Delhi', why: '3 classes to cover' }, { label: 'Thu 8 – Fri 9 Jan · NAOP, Pune', why: '1 class to cover' }] }, kw: /conference|duty leave|present.*paper/i, team: 'hr', answer: 'Duty leave to present a paper is up to 7 days a year; you have used 2. Apply at least 15 days before the event and attach the acceptance letter.', sources: ['HR leave policy 2026 · 4.2'], raise: 'Apply for duty leave' },
    { label: 'Hold a department event', schedule: { ask: 'When do you want to hold it? Seminar Hall A is free at these times.', field: 'Date and time', source: 'the events calendar and room bookings', slots: [{ label: 'Fri 5 Dec, 14:00–17:00 · Seminar Hall A', why: 'no clashing events' }, { label: 'Wed 10 Dec, 15:00–17:00 · Seminar Hall A', why: 'no clashing events' }] }, kw: /hold|organi|host|seminar|workshop/i, hint: 'Tell me the event, the date and how many people you expect.' },
  ] },
  leave: { label: 'Leave & HR', icon: 'user', team: 'hr', checked: 'your leave record', topics: [
    { label: 'How much leave I have left', schedule: { ask: 'Which days do you want off? These have the fewest classes to cover.', field: 'Leave dates', source: 'your timetable and leave record', slots: [{ label: 'Fri 28 Nov', why: '1 class to cover' }, { label: 'Fri 5 Dec – Mon 8 Dec', why: '2 classes to cover' }, { label: 'Wed 10 Dec', why: 'no classes' }] }, kw: /how (much|many)|balance|left/i, answer: 'You have 6 casual and 9 earned leave days left for 2026. Duty leave is separate: 7 days a year, 2 used.', sources: ['HR leave policy 2026 · 4.2', 'Your leave record'], raise: 'Apply for leave' },
    { label: 'Apply for leave', schedule: { ask: 'Which days do you want off? These have the fewest classes to cover.', field: 'Leave dates', source: 'your timetable and leave record', slots: [{ label: 'Fri 28 Nov', why: '1 class to cover' }, { label: 'Fri 5 Dec – Mon 8 Dec', why: '2 classes to cover' }, { label: 'Wed 10 Dec', why: 'no classes' }] }, kw: /apply|take leave|day off|sick/i, hint: 'Tell me the dates and the type of leave. I’ll check your classes on those days.' },
    { label: 'Correct my service record', kw: /service record|appraisal|record/i, hint: 'Tell me what needs correcting.' },
  ] },
  it: { label: 'IT & accounts', icon: 'settings', team: 'it', checked: 'the IT status page', topics: [
    { label: 'Wi-Fi or network problem', kw: /wi-?fi|internet|network|vpn/i, hint: 'Tell me where you are and since when.' },
    { label: 'Reset my password', kw: /password|login|log in|sign in|locked out/i, answer: 'Reset your university password from the sign-in page with Forgot password. The link goes to your registered mobile number. If that number is wrong, IT needs to update it.', sources: ['IT help · Accounts'] },
    { label: 'Install software', kw: /install|software|licen[cs]e|spss/i, hint: 'Tell me the software and the computer it’s for.' },
  ] },
  facilities: { label: 'Rooms & facilities', icon: 'location', team: 'facilities', checked: 'the Facilities job list', topics: [
    { label: 'Projector or AV problem', schedule: { ask: 'When can a technician come? You’re out of the room at these times.', field: 'Visit time', source: 'your timetable', slots: [{ label: 'Wed 26 Nov, 13:00–14:00', why: 'room free' }, { label: 'Thu 27 Nov, 12:00–13:00', why: 'room free' }] }, kw: /projector|screen|av\b|speaker|mic/i, hint: 'Tell me the room and what isn’t working.' },
    { label: 'Repair or cleaning', schedule: { ask: 'When can the team come? You’re out of the room at these times.', field: 'Visit time', source: 'your timetable', slots: [{ label: 'Wed 26 Nov, 13:00–14:00', why: 'room free' }, { label: 'Thu 27 Nov, 12:00–13:00', why: 'room free' }] }, kw: /repair|clean|leak|fan|light|ac\b|air ?con|chair/i, hint: 'Tell me the room and what needs doing.' },
  ] },
  library: { label: 'Library', icon: 'layers', team: 'library', checked: 'your library account', topics: [
    { label: 'Journal or database access', kw: /journal|database|access|psycinfo|jstor/i, hint: 'Tell me the journal or database.' },
    { label: 'Suggest a book to buy', kw: /book|buy|purchase/i, hint: 'Tell me the title, author and edition.' },
  ] },
  other: { label: 'Something else', icon: 'message', team: 'desk', checked: 'the faculty help pages', topics: [] },
};

/** Free-text routing when nobody picks a case type. Order matters: specific first. */
export const ROUTES: [RegExp, TypeId][] = [
  [/invigilat|question paper|evaluation|booklet|exam hall|hall ticket/i, 'exams'],
  [/internal|marks|component/i, 'internal'],
  [/attendance|roll ?call|present|absent|75 ?%/i, 'attendance'],
  [/interview|applicant|panel/i, 'interview'],
  [/thesis|scholar|phd|chapter|co-?guide|similarity|plagiar/i, 'thesis'],
  [/salary|payslip|pay ?slip|tax|tds|reimburs|claim|allowance/i, 'payroll'],
  [/conference|event|seminar|workshop/i, 'events'],
  [/leave|holiday|service record|appraisal/i, 'leave'],
  [/wi-?fi|internet|password|login|log in|vpn|laptop|printer|software|install/i, 'it'],
  [/timetable|clash|extra class|make-?up|swap a class/i, 'timetable'],
  [/lms|gradebook|moodle|co-?teacher|material|course/i, 'courses'],
  [/projector|\bac\b|air ?con|fan|light|room|repair|clean|leak|chair/i, 'facilities'],
  [/library|journal|database|psycinfo|book/i, 'library'],
  [/student|mentor|counsel/i, 'students'],
];

export type EvIcon = 'ok' | 'up' | 'wait';
export type ThreadItem =
  | { k: 'me'; day: string; time: string; text: string; files?: string[]; kaiDraft?: boolean }
  | { k: 'kai'; day: string; time: string; text: string; sources?: string[] }
  | { k: 'staff'; day: string; time: string; text: string; team: TeamId; files?: string[] }
  /** System event pill: `lead` then `strong` in bold. */
  | { k: 'ev'; day: string; time: string; icon: EvIcon; lead: string; strong: string }
  /** Talk to a person: live-chat transcript and callback bookings */
  | ChatItem
  | CallbackItem;

export type Status = 'new' | 'progress' | 'you' | 'resolved';
export type Resolution =
  | { state: 'raised' | 'waiting' | 'replied'; team: TeamId }
  | { state: 'kai'; at: string }
  /** The team says it’s fixed; the requester confirms (“Did this fix it?”) or reopens */
  | { state: 'solved'; team: TeamId; at: string }
  | { state: 'staff'; team: TeamId; at: string }
  | { state: 'user'; team?: TeamId; at: string };

export type SupportCase = {
  id: string;
  type: TypeId;
  topic: string;
  course: string;
  title: string;
  channel: 'kai' | 'email' | 'chat' | 'callback';
  status: Status;
  res: Resolution;
  day: string;
  time: string;
  thread: ThreadItem[];
  /** What KAI answered before the request was raised (shown on the request so the team doesn’t repeat it) */
  kaiTried?: { text: string; sources?: string[] };
  /** Approval-type requests (leave, duty leave, night-out): approver and decision instead of a support conversation */
  approval?: { approver: string; state: 'waiting' | 'approved' | 'declined'; impact?: string; at?: string; sync?: string };
  /** Talk to a person: a booked callback and any escalation to a supervisor */
  callback?: Callback;
  escalated?: Escalation;
};

/** Topics that need someone’s approval rather than a team’s help. */
export const APPROVERS: Record<string, string> = { 'Duty leave for a conference': 'Dr. Kavita Sharma (HOD, Psychology)', 'Apply for leave': 'Dr. Kavita Sharma (HOD, Psychology)', 'Apply for duty leave': 'Dr. Kavita Sharma (HOD, Psychology)' };

const me = (day: string, time: string, text: string, files?: string[]): ThreadItem => ({ k: 'me', day, time, text, files });
const kai = (day: string, time: string, text: string, sources?: string[]): ThreadItem => ({ k: 'kai', day, time, text, sources });
const staff = (day: string, time: string, team: TeamId, text: string): ThreadItem => ({ k: 'staff', day, time, team, text });
const ev = (day: string, time: string, icon: EvIcon, lead: string, strong: string): ThreadItem => ({ k: 'ev', day, time, icon, lead, strong });
const viaKai = 'You raised this from KAI chat. Assigned to ';
const viaMail = 'Received by email. Assigned to ';

export const SEED: SupportCase[] = [
  { id: 'SR-2039', type: 'facilities', topic: 'Projector or AV problem', course: '', title: 'No HDMI signal on the Lab 3B projector', channel: 'kai', status: 'you', res: { state: 'solved', team: 'facilities', at: 'Today, 10:05' }, day: 'Mon 23 Nov', time: '15:40', thread: [
    me('Mon 23 Nov', '15:40', 'The Lab 3B projector shows “No signal” from the HDMI cable. I have Environmental Psychology there on Wed at 11:00.'),
    kai('Mon 23 Nov', '15:40', 'I checked the AV log: Lab 3B’s projector was serviced last month and the HDMI cable isn’t listed. This needs the Facilities team before Wednesday’s class.', ['Facilities AV log', 'Your timetable']),
    ev('Mon 23 Nov', '15:41', 'up', viaKai, 'Facilities'),
    staff(TODAY, '10:05', 'facilities', 'We replaced the HDMI cable and tested it with a laptop. Please check it before your 11:00 class.'),
    ev(TODAY, '10:06', 'ok', 'Facilities marked this ', 'Solved · waiting for you to confirm'),
  ] },
  { id: 'SR-2044', type: 'internal', topic: 'Marks won’t save', course: 'PSY-503 · Research Methods', title: 'Internal 1 marks for 2 students won’t save', channel: 'kai', status: 'new', res: { state: 'raised', team: 'it' }, day: 'Tue 24 Nov', time: '08:50', thread: [
    me('Tue 24 Nov', '08:50', 'Internal 1 marks for PSY-503 won’t save for 2 students. The other 6 saved fine.'),
    kai('Tue 24 Nov', '08:50', 'The mark sheet shows a save error for Rhea S and Kabir M. That needs the IT service desk to look at the LMS, which I can’t do from here.', ['PSY-503 Internal 1 mark sheet', 'LMS status page']),
    ev('Tue 24 Nov', '08:52', 'up', viaKai, 'IT service desk'),
  ] },
  { id: 'SR-2043', type: 'attendance', topic: 'Unlock a locked session', course: 'PSY-301 · Cognitive Psychology', title: 'PSY-301 session on 20 Nov locked before I marked it', channel: 'kai', status: 'you', res: { state: 'replied', team: 'academic' }, day: 'Mon 23 Nov', time: '16:10', thread: [
    me('Mon 23 Nov', '16:10', 'My PSY-301 class on Thu 20 Nov locked before I could mark attendance. I have the paper roll call.'),
    kai('Mon 23 Nov', '16:10', 'Sessions lock 48 hours after the class. The Academic office can reopen it once, after your head of department approves.', ['Attendance policy 2026 · 3.4']),
    ev('Mon 23 Nov', '16:12', 'up', viaKai, 'Academic office'),
    staff('Tue 24 Nov', '10:05', 'academic', 'Hi Mallika, I can reopen the session for 24 hours once Dr. Rao approves. Could you attach the signed roll call sheet so we have it on record?'),
  ] },
  { id: 'SR-2041', type: 'facilities', topic: 'Projector or AV problem', course: '', title: 'Projector in Room 201 flickers', channel: 'email', status: 'progress', res: { state: 'waiting', team: 'facilities' }, day: 'Fri 20 Nov', time: '11:20', thread: [
    me('Fri 20 Nov', '11:20', 'The projector in Room 201 flickers every few minutes. It has happened in my last three PSY-301 classes.'),
    ev('Fri 20 Nov', '11:21', 'wait', viaMail, 'Facilities team'),
    staff('Sat 21 Nov', '09:40', 'facilities', 'Hi Mallika, a technician is booked for Wed 25 Nov at 10:00. Until then, Room 204 has a working projector and is free at 09:00 on Thursday.'),
  ] },
  { id: 'SR-2029', type: 'payroll', topic: 'Reimbursement status', course: '', title: 'Conference travel reimbursement', channel: 'kai', status: 'progress', res: { state: 'waiting', team: 'finance' }, day: 'Fri 13 Nov', time: '14:30', thread: [
    me('Fri 13 Nov', '14:30', 'Claiming ₹18,450 for travel to the IIT Bombay workshop. Receipts attached.', ['Travel_receipts.pdf']),
    ev('Fri 13 Nov', '14:31', 'up', viaKai, 'Finance office'),
    staff('Mon 16 Nov', '12:15', 'finance', 'Receipts verified. Your claim is with finance approval now.'),
  ] },
  { id: 'SR-2038', type: 'timetable', topic: 'Clash in my timetable', course: 'PSY-305L · Psychometrics Lab', title: 'Clash on Thu 09:00 with the lab', channel: 'kai', status: 'resolved', res: { state: 'kai', at: 'Wed 18 Nov' }, day: 'Wed 18 Nov', time: '09:02', thread: [
    me('Wed 18 Nov', '09:02', 'My timetable shows PSY-301 and PSY-305L both on Thursday at 09:00.'),
    kai('Wed 18 Nov', '09:02', 'That clash is only in the draft timetable. The published timetable has PSY-305L on Thursday at 11:00, so there’s nothing to fix.', ['Published timetable · v3']),
    ev('Wed 18 Nov', '09:03', 'ok', 'You confirmed the answer helped. ', 'Closed by KAI'),
  ] },
  { id: 'SR-2019', type: 'library', topic: 'Journal or database access', course: '', title: 'PsycINFO access', channel: 'email', status: 'resolved', res: { state: 'staff', team: 'library', at: 'Sun 8 Nov' }, day: 'Thu 5 Nov', time: '10:45', thread: [
    me('Thu 5 Nov', '10:45', 'I can’t open PsycINFO from the library page. It says my account has no access.'),
    ev('Thu 5 Nov', '10:46', 'wait', viaMail, 'Library desk'),
    staff('Sun 8 Nov', '11:00', 'library', 'PsycINFO is now on your account. Sign in with your university ID from the library page.'),
    ev('Sun 8 Nov', '11:01', 'ok', '', 'Closed by Library desk'),
  ] },
  { id: 'SR-2012', type: 'exams', topic: 'Swap an invigilation duty', course: '', title: 'Invigilation duty swap, 2 Dec', channel: 'kai', status: 'resolved', res: { state: 'staff', team: 'exam', at: 'Wed 4 Nov' }, day: 'Mon 2 Nov', time: '15:20', thread: [
    me('Mon 2 Nov', '15:20', 'I have a thesis viva on 2 Dec at 14:00, the same time as my invigilation. Dr. Meera Iyer can take it.'),
    kai('Mon 2 Nov', '15:20', 'Duty swaps go to the Exam cell at least 3 days before the exam, so you’re in time. I’ve drafted the request with Dr. Iyer named.', ['Exam cell duty guidelines']),
    ev('Mon 2 Nov', '15:22', 'up', viaKai, 'Exam cell'),
    staff('Wed 4 Nov', '10:30', 'exam', 'Swapped. Your new duty is 4 Dec, 14:00, Hall B.'),
    ev('Wed 4 Nov', '10:31', 'ok', '', 'Closed by Exam cell'),
  ] },
  { id: 'SR-2007', type: 'it', topic: 'Wi-Fi or network problem', course: '', title: 'Wi-Fi drops in the staff room', channel: 'email', status: 'resolved', res: { state: 'user', team: 'it', at: 'Fri 30 Oct' }, day: 'Tue 27 Oct', time: '13:05', thread: [
    me('Tue 27 Oct', '13:05', 'The Wi-Fi in the second-floor staff room drops every 10 minutes.'),
    ev('Tue 27 Oct', '13:06', 'wait', viaMail, 'IT service desk'),
    staff('Thu 29 Oct', '17:40', 'it', 'We replaced the access point. Could you check it’s stable now?'),
    me('Fri 30 Oct', '09:10', 'Stable all morning. Thanks.'),
    ev('Fri 30 Oct', '09:11', 'ok', '', 'Closed by you'),
  ] },
];

/** Reply helper copy for the case detail (KAI suggestions under "Reply to …"). */
export const URGENT: Partial<Record<TypeId, string>> = {
  internal: 'Internal 1 marks for PSY-503 are due to the Exam cell on Wed 26 Nov at 17:00, so I need this fixed before then.',
  facilities: 'I teach PSY-301 in Room 201 again on Thursday at 09:00, with 42 students.',
  payroll: 'The claim is now 2 days past the usual 5 working days for approval.',
  attendance: 'Students below 75% are flagged on Friday, and this session changes their numbers.',
  exams: 'The exam is this week, so I need to know before then.',
  timetable: 'The class is this week, so students need to know soon.',
};
export const MISSING: Partial<Record<TypeId, string>> = {
  internal: 'The request doesn’t name the component or say whether the marks show as blank or as an error. A screenshot of the error would help IT fix it faster.',
  facilities: 'Nothing is missing. The Facilities team has already booked a technician for Wed 25 Nov at 10:00.',
  payroll: 'Nothing is missing. Receipts were verified on 16 Nov, so it is waiting on approval only.',
  attendance: 'Lakshmi asked for the signed roll call sheet, and it isn’t attached yet. Attach it with your reply.',
};
