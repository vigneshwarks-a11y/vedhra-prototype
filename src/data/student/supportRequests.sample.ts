/**
 * SAMPLE DATA · Student Support (S21, S21.1–S21.4), same model as the faculty Service & Support flow
 * (`src/data/supportRequests.sample.ts`). Persona Arjun R, B.Tech CS Sem 6, hosteller Block C Room 214.
 * Today is Wed 2 Dec 2026 (DESIGN §13). Requests: SR-3108 New · SR-3102 Waiting on you · SR-3097 In progress · SR-3090, SR-3081 Resolved.
 */
import type { IconName } from '@/components/Icon';
import type { Callback, CallbackItem, ChatItem, Escalation } from '@/data/supportHandover.sample';

export const TODAY = 'Wed 2 Dec';
export const YDAY = 'Tue 1 Dec';

export type TeamId = 'academic' | 'exam' | 'finance' | 'hostel' | 'mess' | 'it' | 'library' | 'welfare' | 'placement' | 'transport' | 'sports' | 'desk';
export type Team = { name: string; sla: string; person: string; initials: string };

export const TEAMS: Record<TeamId, Team> = {
  academic: { name: 'Academic office', sla: 'within 1 working day', person: 'Lakshmi V', initials: 'LV' },
  exam: { name: 'Exam cell', sla: 'within 1 working day', person: 'Divya S', initials: 'DS' },
  finance: { name: 'Finance office', sla: 'within 2 working days', person: 'Kavya M', initials: 'KM' },
  hostel: { name: 'Hostel office', sla: 'within 1 working day', person: 'Suresh P', initials: 'SP' },
  mess: { name: 'Mess committee', sla: 'within 1 working day', person: 'Ravi T', initials: 'RT' },
  it: { name: 'IT helpdesk', sla: 'within 4 working hours', person: 'Ramesh K', initials: 'RK' },
  library: { name: 'Library desk', sla: 'within 1 working day', person: 'Joseph T', initials: 'JT' },
  welfare: { name: 'Student welfare office', sla: 'within 1 working day', person: 'Shalini G', initials: 'SG' },
  placement: { name: 'Placement cell', sla: 'within 2 working days', person: 'Nikhil B', initials: 'NB' },
  transport: { name: 'Transport office', sla: 'within 1 working day', person: 'Farah Q', initials: 'FQ' },
  sports: { name: 'Sports office', sla: 'within 1 working day', person: 'Rohan D', initials: 'RD' },
  desk: { name: 'Student services', sla: 'within 1 working day', person: 'Priya N', initials: 'PN' },
};

/** Courses a request can be about (Course field in the draft). */
export const COURSES = [
  'CS-601 · Data Structures',
  'CS-602 · Operating Systems',
  'CS-603 · Database Management Systems',
  'CS-604 · Computer Networks',
  'CS-605 · Software Engineering',
  'MA-601 · Discrete Mathematics',
];

export type TypeId =
  | 'courses' | 'attendance' | 'exams' | 'results'
  | 'internships' | 'placements'
  | 'hostel' | 'mess' | 'it' | 'library' | 'sports'
  | 'fees' | 'wellbeing' | 'other';

export type Slot = { label: string; why: string };
export type Schedule = { ask: string; field: string; source: string; slots: Slot[] };
export type Topic = { label: string; kw?: RegExp; team?: TeamId; hint?: string; answer?: string; sources?: string[]; raise?: string; schedule?: Schedule };
export type CaseType = { label: string; icon: IconName; team: TeamId; course?: boolean; checked: string; topics: Topic[] };

/** Case types follow the student sidebar: Academics, Career, Campus Life, then money and wellbeing. */
export const GROUPS: { label: string; types: TypeId[] }[] = [
  { label: 'Academics', types: ['courses', 'attendance', 'exams', 'results'] },
  { label: 'Career', types: ['internships', 'placements'] },
  { label: 'Campus life', types: ['hostel', 'mess', 'it', 'library', 'sports'] },
  { label: 'Money and wellbeing', types: ['fees', 'wellbeing', 'other'] },
];

const IN_CLASS = 'while you’re in class';

export const TYPES: Record<TypeId, CaseType> = {
  courses: { label: 'Courses', icon: 'book', team: 'academic', course: true, checked: 'your courses and the LMS status page', topics: [
    { label: 'Can’t see course material', kw: /can.?t see|material|missing|not visible/i, answer: 'Material shows once your lecturer publishes it. Lecture 15 for Operating Systems is set to release on Fri 4 Dec at 08:00, so you can’t see it yet.', sources: ['CS-602 course material', 'LMS release settings'] },
    { label: 'Assignment upload fails', kw: /upload|submit|assignment/i, team: 'it', hint: 'Tell me the course and what happens when you upload. A screenshot helps.' },
    { label: 'Change my elective', kw: /elective|change course|drop|add course/i, answer: 'Elective changes close after week 2 of the semester. For Semester 6 that was Fri 14 Aug, so a change now needs your HOD’s approval.', sources: ['Academic regulations 2026 · 5.1'], raise: 'Ask the HOD for an exception' },
  ] },
  attendance: { label: 'Attendance', icon: 'attendance', team: 'academic', course: true, checked: 'your attendance and timetable', topics: [
    { label: 'My attendance % looks wrong', kw: /wrong %|percent|shows? \d+|should be|actually|not updated|mismatch|7[0-9] ?%/i, answer: 'I checked your session record. Software Engineering shows 75.0% (27 of 36), but Prof. Shah marked your last 4 classes present in the classroom register and they hadn’t synced to the portal yet. Counting them you’re at 77.5% (31 of 40). I’ve asked for a re-sync; it updates tonight.', sources: ['Classroom register', 'Your attendance record'], raise: 'Ask the Academic office to correct it' },
    { label: 'Duty leave for an event', kw: /duty leave|debate|event|represent/i, answer: 'Duty leave counts as present once your HOD approves it. Apply at least 2 days before the event and attach the invitation letter.', sources: ['Attendance policy 2026 · 4.2'], raise: 'Apply for duty leave', schedule: { ask: 'Which day is the event? These are on the events calendar.', field: 'Event date', source: 'the events calendar and your timetable', slots: [{ label: 'Fri 4 Dec · inter-college debate', why: 'Misses 1 OS lab · 71.4% stays 71.4% if approved' }, { label: 'Sat 5 Dec · Kenzaa Tech Fest', why: 'No classes that day' }] } },
    { label: 'I was marked absent by mistake', kw: /marked absent|wrong|mistake|dispute/i, hint: 'Tell me the class and date. I’ll check the session record first.', schedule: { ask: 'Which class was it? These are your recent classes marked absent.', field: 'Class', source: 'your attendance record', slots: [{ label: 'Fri 27 Nov · Operating Systems, 09:00', why: 'Marked absent' }, { label: 'Wed 25 Nov · Operating Systems, 09:00', why: 'Marked absent' }] } },
    { label: 'Medical leave', kw: /sick|medical|ill|doctor/i, hint: 'Tell me the dates. You’ll need a medical certificate.', schedule: { ask: 'Which days were you unwell?', field: 'Leave dates', source: 'your timetable', slots: [{ label: 'Mon 30 Nov', why: '3 classes missed' }, { label: 'Mon 23 – Tue 1 Dec', why: '6 classes missed' }] } },
  ] },
  exams: { label: 'Exams', icon: 'exam', team: 'exam', course: true, checked: 'your exam schedule and hall ticket', topics: [
    { label: 'Problem with my hall ticket', kw: /hall ticket|photo|wrong name/i, hint: 'Tell me what’s wrong on it. A screenshot helps.' },
    { label: 'Two exams on the same day', kw: /clash|same day|two exams/i, answer: 'Your end-sems don’t clash: you have one paper a day from Wed 27 Jan to Fri 5 Feb. The closest are DBMS and CN on consecutive days.', sources: ['End-sem schedule · Autumn 2026'] },
    { label: 'Exam seating', kw: /seat|room|hall/i, answer: 'Seating is published 3 days before each paper on the Exams page. For Data Structures on Wed 27 Jan, that’s Sun 6 Dec.', sources: ['Exam cell notices'] },
  ] },
  results: { label: 'Results', icon: 'chart', team: 'exam', course: true, checked: 'your results and grade records', topics: [
    { label: 'Recheck a paper', kw: /recheck|revaluat|marks wrong/i, answer: 'You can ask for a recheck within 40 days of results. KAI can’t change marks: your lecturer reviews the paper. For Operating Systems quiz 2, the window closes Mon 7 Dec.', sources: ['Results policy 2026 · 3.2'], raise: 'Request a recheck' },
    { label: 'Grade card or transcript', kw: /transcript|grade card|marksheet|certificate/i, answer: 'Semester grade cards are in Results. An official transcript costs ₹500 and takes 3 working days from the Exam cell.', sources: ['Exam cell services'], raise: 'Order a transcript' },
  ] },
  internships: { label: 'Internships', icon: 'briefcase', team: 'placement', checked: 'your internship record', topics: [
    { label: 'NOC for an internship', kw: /noc|no objection/i, answer: 'The Placement cell issues an NOC within 2 working days. You need the offer letter and your mentor’s approval.', sources: ['Internship policy · 2.3'], raise: 'Request an NOC' },
    { label: 'Weekly log won’t submit', kw: /log|weekly/i, team: 'it', hint: 'Tell me the week and what you see when you submit.' },
  ] },
  placements: { label: 'Placements', icon: 'thesis', team: 'placement', checked: 'your placement profile', topics: [
    { label: 'Eligibility question', kw: /eligib|cgpa|backlog/i, answer: 'With a CGPA of 8.80 and no backlogs you’re eligible for every company this cycle. Two companies ask for 9.0 and above.', sources: ['Placement policy 2026', 'Your results'] },
    { label: 'Change my opt-in', kw: /opt|withdraw/i, hint: 'Tell me what you’d like to change and why.' },
  ] },
  hostel: { label: 'Hostel', icon: 'building', team: 'hostel', checked: 'the hostel job list and your timetable', topics: [
    { label: 'Fan, light or plumbing repair', kw: /fan|light|tap|leak|repair|broken|ac\b/i, hint: 'Tell me what’s wrong in Room 214.', schedule: { ask: 'When can maintenance visit? You’re in class at these times, so you don’t have to wait in.', field: 'Visit time', source: 'your timetable and the maintenance roster', slots: [{ label: 'Thu 3 Dec, 09:00–11:00', why: IN_CLASS }, { label: 'Fri 4 Dec, 11:00–13:00', why: IN_CLASS }] } },
    { label: 'Night-out request', kw: /night.?out|campus out|leave campus|leave hostel|late/i, hint: 'Tell me where you’re going and your parent contact. Curfew is 23:00, and requests close at 17:00 the same day.', schedule: { ask: 'When are you going out? KAI checked curfew and your timetable.', field: 'Out and back', source: 'hostel rules 2026 · 6 and your timetable', slots: [{ label: 'Sat 5 Dec, 18:30 to 22:30', why: 'Back 30 min before curfew · no class' }, { label: 'Sun 6 Dec, 11:00 to 18:00', why: 'Day out · no class' }] } },
    { label: 'Room change', kw: /room change|roommate|swap room/i, hint: 'Tell me why you’d like to move. Only the Hostel office sees this.' },
  ] },
  mess: { label: 'Mess', icon: 'restaurant', team: 'mess', checked: 'your mess account', topics: [
    { label: 'Mess-off and rebate', kw: /mess.?off|rebate/i, answer: 'Mark mess-off by 20:00 the day before. You’ve 2 meals off this month, a ₹240 rebate. Saturday dinner would make it ₹280.', sources: ['Mess rules · rebates', 'Your mess account'] },
    { label: 'Food quality complaint', kw: /food|quality|hygiene|sick/i, hint: 'Tell me the meal and what happened. You can stay anonymous.' },
  ] },
  it: { label: 'IT & accounts', icon: 'settings', team: 'it', checked: 'the IT status page', topics: [
    { label: 'Wi-Fi in the hostel', kw: /wi-?fi|internet|network/i, hint: 'Tell me your block and room, and since when.', schedule: { ask: 'When can a technician check the access point? You’re out of your room at these times.', field: 'Visit time', source: 'your timetable', slots: [{ label: 'Thu 3 Dec, 14:00–16:00', why: IN_CLASS }, { label: 'Fri 4 Dec, 09:00–11:00', why: IN_CLASS }] } },
    { label: 'LMS sign-in problem', kw: /lms|sign in|login|password|locked/i, answer: 'Clearing the saved session usually fixes repeated sign-in prompts: sign out on every device, then sign in once. Password resets go to your registered mobile.', sources: ['IT help · Accounts'] },
  ] },
  library: { label: 'Library', icon: 'layers', team: 'library', checked: 'your library account', topics: [
    { label: 'Renew a book', kw: /renew|due|fine/i, answer: 'You can renew twice online from the library page unless someone has reserved the book. “Operating System Concepts” is renewed until 18 Dec.', sources: ['Your library account'] },
    { label: 'Book a discussion room', kw: /discussion room|study room|book a room/i, team: 'library', hint: 'Tell me how many people and how long.', schedule: { ask: 'When do you need it? These rooms are free and your team has no class.', field: 'Date and time', source: 'library room bookings and your team’s timetables', slots: [{ label: 'Thu 3 Dec, 12:00–13:00 · Room 204', why: 'All 4 of you are free' }, { label: 'Fri 4 Dec, 16:00–17:00 · Room 2', why: '3 of 4 free' }] } },
  ] },
  sports: { label: 'Sports', icon: 'sports', team: 'sports', checked: 'the sports bookings', topics: [
    { label: 'Equipment issue', kw: /equipment|racket|kit/i, hint: 'Tell me what you need and for which sport.' },
    { label: 'Book a court', kw: /court|book|badminton|tennis/i, answer: 'Courts are booked from Facility Booking, up to 2 days ahead, 1 hour at a time.', sources: ['Sports office rules'], raise: 'Ask the Sports office' },
  ] },
  fees: { label: 'Fee Payment', icon: 'wallet', team: 'finance', checked: 'your fee account', topics: [
    { label: 'Paid but it shows failed', kw: /fail|deducted|debited|money (was )?taken|not (updated|showing|reflect)|pending/i, answer: 'Your ₹17,100 UPI payment today at 09:52 shows Failed on the portal, but the payment gateway confirms it went through (UTR 4339 2187 6610). The bank’s confirmation arrived after the portal timed out. I’ve asked Finance to match it; the receipt usually arrives within 24 hours and no late fee applies. Please don’t pay again.', sources: ['Payment gateway record', 'Your fee account'], raise: 'Ask Finance to update my payment' },
    { label: 'Instalment plan', kw: /instal|split|emi/i, answer: 'You’re eligible: up to 2 instalments of ₹17,100 with no late fee if you ask by 7 Dec. You can also set it up yourself on the Fee Payment page.', sources: ['Fee policy 2026 · instalments', 'Your fee account'], raise: 'Ask Finance to set it up' },
    { label: 'Scholarship not applied', kw: /scholarship|aid|waiver/i, hint: 'Tell me the scholarship. Finance usually needs your income certificate.' },
    { label: 'Payment receipt', kw: /receipt|paid|payment/i, answer: 'Receipts are on the Fee Payment page under Payment history. Your ₹24,000 payment on 18 Aug has receipt RC-2026-08814.', sources: ['Your fee account'] },
  ] },
  wellbeing: { label: 'Wellbeing', icon: 'heart', team: 'welfare', checked: 'counselling availability', topics: [
    { label: 'Talk to a counsellor', kw: /counsel|stress|anxious|talk to someone|wellbeing/i, hint: 'You don’t have to say why. Only the counsellor sees this request.', schedule: { ask: 'When would you like to meet? These are free counselling slots when you have no class.', field: 'Appointment', source: 'the counselling calendar and your timetable', slots: [{ label: 'Thu 3 Dec, 16:00 · Student welfare office', why: 'No class after 16:00' }, { label: 'Fri 4 Dec, 13:00 · online', why: 'Lunch break' }] } },
  ] },
  other: { label: 'Something else', icon: 'support', team: 'desk', checked: 'the student help pages', topics: [] },
};

/** Free-text routing when nobody picks a case type. Order matters: specific first. */
export const ROUTES: [RegExp, TypeId][] = [
  [/hall ticket|exam|seating|invigilat/i, 'exams'],
  [/recheck|marks|grade|transcript|result/i, 'results'],
  [/attendance|duty leave|absent|medical leave/i, 'attendance'],
  [/noc|internship|weekly log/i, 'internships'],
  [/placement|opt.?in|eligib/i, 'placements'],
  [/fan|light|room|hostel|night.?out|tap|leak/i, 'hostel'],
  [/mess|food|rebate/i, 'mess'],
  [/wi-?fi|lms|password|login|internet/i, 'it'],
  [/library|book|renew/i, 'library'],
  [/court|sports|gym/i, 'sports'],
  [/fee|scholarship|instal|receipt|payment|transaction|upi/i, 'fees'],
  [/counsel|stress|anxious|wellbeing/i, 'wellbeing'],
  [/course|elective|material|assignment/i, 'courses'],
];

export type EvIcon = 'ok' | 'up' | 'wait';
export type ThreadItem =
  | { k: 'me'; day: string; time: string; text: string; files?: string[]; kaiDraft?: boolean }
  | { k: 'kai'; day: string; time: string; text: string; sources?: string[] }
  | { k: 'staff'; day: string; time: string; text: string; team: TeamId; files?: string[] }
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
export const APPROVERS: Record<string, string> = { 'Duty leave for an event': 'Prof. Rahul Desai, then your HOD', 'Medical leave': 'Prof. Rahul Desai (class advisor)', 'Night-out request': 'Mr. Prakash (Block C warden)' };

const me = (day: string, time: string, text: string, files?: string[]): ThreadItem => ({ k: 'me', day, time, text, files });
const kai = (day: string, time: string, text: string, sources?: string[]): ThreadItem => ({ k: 'kai', day, time, text, sources });
const staff = (day: string, time: string, team: TeamId, text: string): ThreadItem => ({ k: 'staff', day, time, team, text });
const ev = (day: string, time: string, icon: EvIcon, lead: string, strong: string): ThreadItem => ({ k: 'ev', day, time, icon, lead, strong });
const viaKai = 'You raised this from KAI chat. Assigned to ';
const viaMail = 'Received by email. Assigned to ';

export const SEED: SupportCase[] = [
  { id: 'SR-3099', type: 'hostel', topic: 'Fan, light or plumbing repair', course: '', title: 'Ceiling fan not working in C-214', channel: 'kai', status: 'you', res: { state: 'solved', team: 'hostel', at: 'Today, 11:20' }, day: 'Mon 30 Nov', time: '21:10', thread: [
    me('Mon 30 Nov', '21:10', 'The ceiling fan in C-214 stopped working tonight.'),
    kai('Mon 30 Nov', '21:10', 'I checked the hostel repair log: no work is scheduled for C-214. Fans need the hostel electrician, so I’ve suggested a visit while you’re in class.', ['Hostel repair log', 'Your timetable']),
    ev('Mon 30 Nov', '21:11', 'up', viaKai, 'Hostel office'),
    staff(TODAY, '11:20', 'hostel', 'Our electrician replaced the fan regulator in C-214 this morning. Please check and let us know if it works.'),
    ev(TODAY, '11:21', 'ok', 'Hostel office marked this ', 'Solved · waiting for you to confirm'),
  ] },
  { id: 'SR-3108', type: 'exams', topic: 'Problem with my hall ticket', course: '', title: 'Hall ticket shows the wrong photo', channel: 'kai', status: 'new', res: { state: 'raised', team: 'exam' }, day: TODAY, time: '09:40', thread: [
    me(TODAY, '09:40', 'My end-sem hall ticket has someone else’s photo.', ['Hall_ticket.png']),
    kai(TODAY, '09:40', 'The photo on your hall ticket doesn’t match your ID card record. Only the Exam cell can reissue it, and end-sems start Wed 27 Jan, so there’s time.', ['Your hall ticket', 'Student ID record']),
    ev(TODAY, '09:41', 'up', viaKai, 'Exam cell'),
  ] },
  { id: 'SR-3102', type: 'fees', topic: 'Scholarship not applied', course: '', title: 'Merit scholarship not showing on my account', channel: 'kai', status: 'you', res: { state: 'replied', team: 'finance' }, day: 'Mon 30 Nov', time: '11:05', thread: [
    me('Mon 30 Nov', '11:05', 'My merit scholarship for this year isn’t showing on my fee account.'),
    kai('Mon 30 Nov', '11:05', 'Merit scholarships are applied once Finance has your income certificate for 2025–26. Your account doesn’t have one yet, so this needs the Finance office.', ['Scholarship policy 2026 · 2.1', 'Your fee account']),
    ev('Mon 30 Nov', '11:06', 'up', viaKai, 'Finance office'),
    staff(YDAY, '15:20', 'finance', 'Hi Arjun, please upload your 2025–26 income certificate so we can apply the scholarship before your 15 Dec due date.'),
  ] },
  { id: 'SR-3097', type: 'attendance', topic: 'Duty leave for an event', course: 'CS-602 · Operating Systems', title: 'Duty leave for the inter-college debate, Fri 4 Dec', channel: 'kai', status: 'progress', res: { state: 'waiting', team: 'academic' }, approval: { approver: 'Prof. Rahul Desai, then your HOD', state: 'waiting', impact: 'If approved, Operating Systems stays at 71.4% instead of dropping to 69.0%.', sync: 'Attendance updates in SLCM after approval' }, day: 'Mon 30 Nov', time: '09:15', thread: [
    me('Mon 30 Nov', '09:15', 'I’m representing the college at the inter-college debate on Fri 4 Dec. Invitation attached.', ['Debate_invitation.pdf']),
    kai('Mon 30 Nov', '09:15', 'University events qualify for duty leave. You’d miss the Operating Systems lab at 14:00; if approved, OS stays at 71.4% instead of dropping to 69.0%.', ['Attendance policy 2026 · 3.6', 'Your attendance']),
    ev('Mon 30 Nov', '09:16', 'up', viaKai, 'Academic office'),
    staff('Mon 30 Nov', '14:40', 'academic', 'Forwarded to your HOD, Dr. Rao, for approval. You’ll hear by Thursday.'),
  ] },
  { id: 'SR-3090', type: 'it', topic: 'LMS sign-in problem', course: '', title: 'LMS keeps asking me to sign in again', channel: 'kai', status: 'resolved', res: { state: 'kai', at: 'Fri 27 Nov' }, day: 'Fri 27 Nov', time: '20:12', thread: [
    me('Fri 27 Nov', '20:12', 'The LMS keeps asking me to sign in every few minutes.'),
    kai('Fri 27 Nov', '20:12', 'Clearing the saved session usually fixes this: sign out on every device, then sign in once.', ['IT help · Accounts']),
    ev('Fri 27 Nov', '20:20', 'ok', 'You confirmed the answer helped. ', 'Closed by KAI'),
  ] },
  { id: 'SR-3081', type: 'library', topic: 'Renew a book', course: '', title: 'Renew “Operating System Concepts”', channel: 'email', status: 'resolved', res: { state: 'staff', team: 'library', at: 'Wed 11 Nov' }, day: 'Tue 10 Nov', time: '10:30', thread: [
    me('Tue 10 Nov', '10:30', 'Could I renew “Operating System Concepts”? It says someone reserved it.'),
    ev('Tue 10 Nov', '10:31', 'wait', viaMail, 'Library desk'),
    staff('Wed 11 Nov', '09:05', 'library', 'The reservation was cancelled. Renewed until 18 Dec.'),
    ev('Wed 11 Nov', '09:06', 'ok', '', 'Closed by Library desk'),
  ] },
];

/** Reply helper copy for the detail page. */
export const URGENT: Partial<Record<TypeId, string>> = {
  exams: 'End-sems start on Wed 27 Jan, and I need the right hall ticket before then.',
  fees: 'My fee of ₹34,200 is due on 15 Dec, and the scholarship changes how much I pay.',
  attendance: 'The event is on Fri 4 Dec, and my Operating Systems attendance is at 71.4%.',
  hostel: 'It’s been like this for 3 days and it’s hard to study in the room.',
  it: 'I have an assignment due on Sun 6 Dec.',
};
export const MISSING: Partial<Record<TypeId, string>> = {
  fees: 'Kavya asked for your 2025–26 income certificate, and it isn’t attached yet. KAI found it in your documents from the scholarship application on 12 Aug. Attach it with your reply.',
  exams: 'Nothing is missing. Your screenshot is attached, and the Exam cell has your ID card photo on record.',
  attendance: 'Nothing is missing. The invitation is attached and it’s with your HOD.',
};
