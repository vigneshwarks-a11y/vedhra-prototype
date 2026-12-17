/**
 * SAMPLE DATA · Admin Service desk (the AI-assisted command center behind both portals’ “Service & Support”).
 * Requests come from the Faculty and Student portals. KAI answers first and raises a ticket only when it can’t help.
 * Here: staff, teams, the two portal personas, KAI triage for the personas’ live requests, and requests from
 * other faculty and students. Sample content: names, numbers and policies are made up.
 */

export type Portal = 'faculty' | 'student';
export type Priority = 'Low' | 'Medium' | 'High' | 'Urgent';
export const PRIORITIES: Priority[] = ['Low', 'Medium', 'High', 'Urgent'];

/** Admin-side teams. Portal team ids map here (`desk` differs by portal). */
export type AdminTeamId =
  | 'academic' | 'exam' | 'it' | 'hr' | 'finance' | 'facilities' | 'library' | 'admissions' | 'research' | 'welfare'
  | 'events' | 'fdesk' | 'hostel' | 'mess' | 'placement' | 'transport' | 'sports' | 'sdesk';

export type AdminTeam = { name: string; slaHours: number; sla: string; members: string[] };

export const ADMIN_TEAMS: Record<AdminTeamId, AdminTeam> = {
  academic: { name: 'Academic office', slaHours: 24, sla: '1 working day', members: ['lakshmi', 'anil'] },
  exam: { name: 'Exam cell', slaHours: 24, sla: '1 working day', members: ['divya', 'vivek'] },
  it: { name: 'IT service desk', slaHours: 4, sla: '4 working hours', members: ['ramesh', 'leena'] },
  hr: { name: 'HR helpdesk', slaHours: 24, sla: '1 working day', members: ['anita'] },
  finance: { name: 'Finance office', slaHours: 48, sla: '2 working days', members: ['kavya', 'prakash'] },
  facilities: { name: 'Facilities team', slaHours: 24, sla: '1 working day', members: ['suresh', 'george'] },
  library: { name: 'Library desk', slaHours: 24, sla: '1 working day', members: ['joseph'] },
  admissions: { name: 'Admissions office', slaHours: 24, sla: '1 working day', members: ['farah'] },
  research: { name: 'Research office', slaHours: 48, sla: '2 working days', members: ['nikhil'] },
  welfare: { name: 'Student welfare office', slaHours: 24, sla: '1 working day', members: ['shalini', 'nisha'] },
  events: { name: 'Events office', slaHours: 48, sla: '2 working days', members: ['rohan'] },
  fdesk: { name: 'Faculty help desk', slaHours: 24, sla: '1 working day', members: ['priya', 'deepa'] },
  hostel: { name: 'Hostel office', slaHours: 24, sla: '1 working day', members: ['suresh', 'prakashw'] },
  mess: { name: 'Mess committee', slaHours: 24, sla: '1 working day', members: ['ravi'] },
  placement: { name: 'Placement cell', slaHours: 48, sla: '2 working days', members: ['nikhil'] },
  transport: { name: 'Transport office', slaHours: 24, sla: '1 working day', members: ['farah'] },
  sports: { name: 'Sports office', slaHours: 24, sla: '1 working day', members: ['rohan'] },
  sdesk: { name: 'Student services', slaHours: 24, sla: '1 working day', members: ['priya', 'deepa'] },
};

export const toAdminTeam = (portal: Portal, team: string): AdminTeamId =>
  (team === 'desk' ? (portal === 'faculty' ? 'fdesk' : 'sdesk') : team) as AdminTeamId;
export const toPortalTeam = (team: AdminTeamId) => (team === 'fdesk' || team === 'sdesk' ? 'desk' : team);

/** The signed-in admin */
export const ME = 'deepa';
export type Staff = { id: string; name: string; initials: string };
export const STAFF: Record<string, Staff> = {
  deepa: { id: 'deepa', name: 'Deepa N', initials: 'DN' },
  lakshmi: { id: 'lakshmi', name: 'Lakshmi V', initials: 'LV' },
  anil: { id: 'anil', name: 'Anil George', initials: 'AG' },
  divya: { id: 'divya', name: 'Divya S', initials: 'DS' },
  vivek: { id: 'vivek', name: 'Vivek Nair', initials: 'VN' },
  ramesh: { id: 'ramesh', name: 'Ramesh K', initials: 'RK' },
  leena: { id: 'leena', name: 'Leena Das', initials: 'LD' },
  anita: { id: 'anita', name: 'Anita R', initials: 'AR' },
  kavya: { id: 'kavya', name: 'Kavya M', initials: 'KM' },
  prakash: { id: 'prakash', name: 'Prakash Rao', initials: 'PR' },
  suresh: { id: 'suresh', name: 'Suresh P', initials: 'SP' },
  george: { id: 'george', name: 'George Mathew', initials: 'GM' },
  joseph: { id: 'joseph', name: 'Joseph T', initials: 'JT' },
  farah: { id: 'farah', name: 'Farah Q', initials: 'FQ' },
  nikhil: { id: 'nikhil', name: 'Nikhil B', initials: 'NB' },
  shalini: { id: 'shalini', name: 'Shalini G', initials: 'SG' },
  nisha: { id: 'nisha', name: 'Dr. Nisha Menon', initials: 'NM' },
  rohan: { id: 'rohan', name: 'Rohan D', initials: 'RD' },
  priya: { id: 'priya', name: 'Priya N', initials: 'PN' },
  ravi: { id: 'ravi', name: 'Ravi T', initials: 'RT' },
  prakashw: { id: 'prakashw', name: 'Mr. Prakash (warden)', initials: 'MP' },
};

export type Requester = { name: string; initials: string; role: string; email: string; phone: string; extra?: [string, string][] };

/** The two portal personas (their requests are live: raised and answered in the portals) */
export const PERSONAS: Record<Portal, Requester> = {
  faculty: { name: 'Dr. Mallika K', initials: 'MK', role: 'Asst. Professor · Psychology', email: 'mallika.k@ku.edu.in', phone: '98950 44817', extra: [['Employee ID', 'KU-F-1184'], ['Department', 'Psychology']] },
  student: { name: 'Arjun R', initials: 'AR', role: 'B.Tech CS · Semester 6', email: 'arjun.r@ku.edu.in', phone: '98470 31214', extra: [['Roll no.', '22CS1047'], ['Hostel', 'Block C · Room 214'], ['Class advisor', 'Prof. Rahul Desai']] },
};

export type Tone = 'Calm' | 'Neutral' | 'Worried' | 'Anxious' | 'Frustrated' | 'Urgent';

/** KAI triage for one request: what the admin sees before reading the thread */
export type AiTriage = {
  summary: string;
  confidence: number;
  tone: Tone;
  /** Why KAI handed it to a person */
  reason: string;
  /** How sure KAI was of the team it routed to */
  routed: number;
  /** One suggested reply; shown when the requester spoke last (or `nudge`) */
  reply?: { label: string; text: string };
  /** Suggest a follow-up even though staff spoke last (overdue) */
  nudge?: boolean;
};

export type Origin = { kind: 'suggested' | 'prompt' | 'manual'; change?: number; prompt?: string };

export type SeedMeta = {
  priority: Priority;
  /** Staff id, or undefined = still in the team’s queue */
  owner?: string;
  ai: AiTriage;
  feedback?: { rating: number; comment: string };
  /** Only the owning team can read the conversation */
  restricted?: boolean;
  rejected?: string;
  /** How each staff message (in thread order) was written */
  origins?: Origin[];
};

/* ── KAI triage for the personas’ own requests (ids from the portal stores) ── */
export const PERSONA_META: Record<string, SeedMeta> = {
  // Faculty · Dr. Mallika K
  'SR-2039': { priority: 'Medium', owner: 'suresh', origins: [{ kind: 'suggested', change: 0 }], ai: { summary: 'Lab 3B projector shows “No signal” over HDMI. Mallika teaches Environmental Psychology there on Wed at 11:00. Facilities replaced the cable and asked her to confirm.', confidence: 0.93, tone: 'Neutral', reason: 'Needs a technician on site', routed: 0.97 } },
  'SR-2044': { priority: 'High', ai: { summary: 'Internal 1 marks for PSY-503 won’t save for 2 of 8 students (Rhea S, Kabir M). Marks are due to the Exam cell on Wed 26 Nov at 17:00.', confidence: 0.88, tone: 'Worried', reason: 'Needs the LMS fixed on IT’s side', routed: 0.91, reply: { label: 'Fixed, ask her to retry', text: 'Hi Mallika,\n\nThe save error for Rhea S and Kabir M came from a duplicate row in the PSY-503 mark sheet. I’ve removed it, so please try saving their Internal 1 marks again.\n\nIf it still fails, reply with a screenshot and I’ll enter them for you before the Wed 26 Nov deadline.' } } },
  'SR-2043': { priority: 'Medium', owner: 'lakshmi', origins: [{ kind: 'suggested', change: 12 }], ai: { summary: 'PSY-301 attendance session of Thu 20 Nov locked before Mallika marked it. She has the paper roll call. Reopening needs HOD approval and the signed sheet.', confidence: 0.9, tone: 'Calm', reason: 'Needs an approval and a change KAI can’t make', routed: 0.95 } },
  'SR-2041': { priority: 'Medium', owner: 'suresh', origins: [{ kind: 'manual' }], ai: { summary: 'Room 201 projector flickers every few minutes, in her last three PSY-301 classes. Technician booked for Wed 25 Nov at 10:00; Room 204 offered meanwhile.', confidence: 0.86, tone: 'Neutral', reason: 'Raised by email; hardware fault', routed: 0.94 } },
  'SR-2029': { priority: 'Medium', owner: 'kavya', origins: [{ kind: 'prompt', change: 0, prompt: 'receipts verified, waiting for approval' }], ai: { summary: '₹18,450 travel reimbursement for the IIT Bombay workshop. Receipts verified on 16 Nov; waiting for finance approval, now 2 days past the usual 5 working days.', confidence: 0.92, tone: 'Calm', reason: 'Needs finance records and an approval', routed: 0.98, nudge: true, reply: { label: 'Overdue: give an update', text: 'Hi Mallika,\n\nAn update on your ₹18,450 travel claim: the receipts are verified and it’s with the finance approver now. It’s 2 days past our usual 5 working days, so I’ve flagged it for approval today.\n\nYou’ll see the payment with your December salary at the latest.' } } },
  'SR-2019': { priority: 'Low', owner: 'joseph', origins: [{ kind: 'suggested', change: 0 }], feedback: { rating: 5, comment: 'Sorted quickly, thanks.' }, ai: { summary: 'PsycINFO showed no access on Mallika’s account. Library added it.', confidence: 0.95, tone: 'Calm', reason: 'Raised by email', routed: 0.96 } },
  'SR-2012': { priority: 'Medium', owner: 'divya', origins: [{ kind: 'suggested', change: 6 }], feedback: { rating: 5, comment: '' }, ai: { summary: 'Invigilation on 2 Dec clashed with a thesis viva. Swapped with Dr. Meera Iyer; new duty 4 Dec, Hall B.', confidence: 0.94, tone: 'Calm', reason: 'Needs the Exam cell to swap duties', routed: 0.99 } },
  'SR-2007': { priority: 'Medium', owner: 'ramesh', origins: [{ kind: 'manual' }], feedback: { rating: 4, comment: 'Fixed, took two days.' }, ai: { summary: 'Staff-room Wi-Fi (2nd floor) dropped every 10 minutes. IT replaced the access point.', confidence: 0.9, tone: 'Neutral', reason: 'Raised by email; network fault', routed: 0.97 } },
  // Student · Arjun R
  'SR-3099': { priority: 'Medium', owner: 'suresh', origins: [{ kind: 'suggested', change: 0 }], ai: { summary: 'Ceiling fan in C-214 stopped working. Electrician replaced the regulator; waiting for Arjun to confirm.', confidence: 0.95, tone: 'Neutral', reason: 'Needs the hostel electrician', routed: 0.98 } },
  'SR-3108': { priority: 'High', ai: { summary: 'Mid-sem hall ticket shows someone else’s photo (screenshot attached). It doesn’t match his ID record. Mid-sems start Wed 9 Dec.', confidence: 0.91, tone: 'Worried', reason: 'Only the Exam cell can reissue a hall ticket', routed: 0.96, reply: { label: 'Reissued, ask him to check', text: 'Hi Arjun,\n\nThanks for the screenshot. The hall ticket picked up the wrong photo during the ID record sync. I’ve corrected it, and a new hall ticket is on your Exams page now.\n\nPlease download it and check the photo before Wed 9 Dec.' } } },
  'SR-3102': { priority: 'Medium', owner: 'kavya', origins: [{ kind: 'suggested', change: 0 }], ai: { summary: 'Merit scholarship isn’t on Arjun’s fee account because the 2025–26 income certificate is missing. Finance asked for it; fee of ₹34,200 due 15 Dec.', confidence: 0.89, tone: 'Neutral', reason: 'Needs finance records', routed: 0.97 } },
  'SR-3097': { priority: 'Medium', owner: 'lakshmi', origins: [{ kind: 'manual' }], ai: { summary: 'Duty leave for the inter-college debate on Fri 4 Dec (invitation attached). Waiting for the HOD. If approved, Operating Systems stays at 71.4% instead of 69.0%.', confidence: 0.93, tone: 'Calm', reason: 'Needs an approval', routed: 0.99 } },
  'SR-3081': { priority: 'Low', owner: 'joseph', origins: [{ kind: 'manual' }], feedback: { rating: 5, comment: 'Quick reply.' }, ai: { summary: 'Asked to renew “Operating System Concepts”; the reservation was cancelled and it was renewed until 18 Dec.', confidence: 0.96, tone: 'Calm', reason: 'Raised by email', routed: 0.95 } },
};

/* ── Requests from other faculty and students (admin-only sample) ── */
export const OTHERS: Record<string, Requester> = {
  ravi: { name: 'Dr. Ravi Shankar', initials: 'RS', role: 'Assoc. Professor · Computer Science', email: 'ravi.s@ku.edu.in', phone: '98451 22014', extra: [['Department', 'Computer Science']] },
  ananya: { name: 'Prof. Ananya Iyer', initials: 'AI', role: 'Professor · Mathematics', email: 'ananya.i@ku.edu.in', phone: '98440 51987', extra: [['Department', 'Mathematics']] },
  farhan: { name: 'Dr. Farhan Ali', initials: 'FA', role: 'Asst. Professor · Physics', email: 'farhan.a@ku.edu.in', phone: '99860 10233', extra: [['Department', 'Physics']] },
  sneha: { name: 'Dr. Sneha Kulkarni', initials: 'SK', role: 'Asst. Professor · Psychology', email: 'sneha.k@ku.edu.in', phone: '97400 66120', extra: [['Department', 'Psychology']] },
  joseph: { name: 'Prof. Joseph Mathew', initials: 'JM', role: 'Assoc. Professor · Psychology', email: 'joseph.m@ku.edu.in', phone: '98861 30455', extra: [['Department', 'Psychology']] },
  rohan: { name: 'Rohan V', initials: 'RV', role: 'B.Tech CS · Semester 6', email: 'rohan.v@ku.edu.in', phone: '90080 41127', extra: [['Roll no.', '22CS1088'], ['Hostel', 'Block C · Room 209']] },
  kabir: { name: 'Kabir M', initials: 'KM', role: 'BA Psychology · Semester 5', email: 'kabir.m@ku.edu.in', phone: '90360 77812', extra: [['Roll no.', 'PSY23-031'], ['Hostel', 'Block C · Room 118']] },
  vivek: { name: 'Vivek T', initials: 'VT', role: 'BA Psychology · Semester 3', email: 'vivek.t@ku.edu.in', phone: '91080 22356', extra: [['Roll no.', 'PSY24-009'], ['Hostel', 'Block C · Room 231']] },
  priya: { name: 'Priya S', initials: 'PS', role: 'BA Psychology · Semester 4', email: 'priya.s@ku.edu.in', phone: '96630 41890', extra: [['Roll no.', 'PSY24-102'], ['Day scholar', 'Yes']] },
  nisha: { name: 'Nisha P', initials: 'NP', role: 'MBA · Semester 2', email: 'nisha.p@ku.edu.in', phone: '97390 11274', extra: [['Roll no.', '25MB1044']] },
  aditya: { name: 'Aditya K', initials: 'AK', role: 'B.Tech Mech · Semester 8', email: 'aditya.k@ku.edu.in', phone: '99000 55128', extra: [['Roll no.', '21ME1062'], ['Mentor', 'Dr. S. Hegde']] },
  meera: { name: 'Meera J', initials: 'MJ', role: 'BA Psychology · Semester 2', email: 'meera.j@ku.edu.in', phone: '96860 30318', extra: [['Roll no.', '25PS1015']] },
  fatima: { name: 'Fatima Z', initials: 'FZ', role: 'MA Psychology · Semester 1', email: 'fatima.z@ku.edu.in', phone: '90190 72241', extra: [['Roll no.', 'MPS25-007'], ['Hostel', 'Block D · Room 305']] },
};

/** Compact sample request; `ago*` are minutes before the portal’s “now”. */
export type SampleLine = { who: 'me' | 'kai' | 'staff' | 'ev'; ago: number; text: string; sources?: string[]; files?: string[]; icon?: 'ok' | 'up' | 'wait' };
export type SampleTicket = {
  id: string;
  portal: Portal;
  who: keyof typeof OTHERS;
  type: string;
  topic: string;
  team: string;
  course?: string;
  title: string;
  channel: 'kai' | 'email' | 'chat' | 'callback';
  state: 'new' | 'progress' | 'waiting' | 'solved' | 'closed';
  approval?: { approver: string; state: 'waiting' | 'approved' | 'declined'; impact?: string };
  lines: SampleLine[];
  meta: SeedMeta;
};

const up = (ago: number, team: string): SampleLine => ({ who: 'ev', ago, icon: 'up', text: `KAI couldn’t resolve this. Assigned to |${team}` });
const mail = (ago: number, team: string): SampleLine => ({ who: 'ev', ago, icon: 'wait', text: `Received by email. Assigned to |${team}` });
const closed = (ago: number, team: string): SampleLine => ({ who: 'ev', ago, icon: 'ok', text: `|Closed by ${team}` });

export const SAMPLE_TICKETS: SampleTicket[] = [
  /* ── Student portal ── */
  { id: 'SR-3512', portal: 'student', who: 'rohan', type: 'it', topic: 'Wi-Fi in the hostel', team: 'it', title: 'Wi-Fi drops every evening on Block C, 2nd floor', channel: 'kai', state: 'new', lines: [
    { who: 'me', ago: 95, text: 'Wi-Fi on the second floor of Block C keeps dropping every evening after 9. It reconnects for a minute and goes again.' },
    { who: 'kai', ago: 95, text: 'The IT status page shows no outage, but the Block C floor 2 access point logged 14 restarts since Monday. That needs a technician, so I’ve passed it to the IT service desk.', sources: ['IT status page', 'Access point logs · Block C'] },
    up(94, 'IT service desk'),
  ], meta: { priority: 'Medium', ai: { summary: 'Block C floor 2 Wi-Fi drops every evening after 21:00. The floor 2 access point restarted 14 times since Monday. 2 more Block C rooms reported the same today.', confidence: 0.87, tone: 'Frustrated', reason: 'Needs a technician; access point fault', routed: 0.95, reply: { label: 'Technician booked', text: 'Hi Rohan,\n\nThanks for reporting this. The Block C floor 2 access point has been restarting since Monday, and two other rooms on your floor reported the same today. A technician will replace it tomorrow between 14:00 and 16:00, while most of you are in class.\n\nUntil then, the study room on the ground floor has a stable connection.' } } } },
  { id: 'SR-3514', portal: 'student', who: 'kabir', type: 'it', topic: 'Wi-Fi in the hostel', team: 'it', title: 'No internet in C-118 since last night', channel: 'kai', state: 'new', lines: [
    { who: 'me', ago: 42, text: 'No internet in C-118 since last night. My laptop connects to the Wi-Fi but nothing loads.' },
    { who: 'kai', ago: 42, text: 'Your device is connected, so the problem is upstream. Block C access points restarted several times overnight. I’ve raised this with the IT service desk.', sources: ['Access point logs · Block C'] },
    up(41, 'IT service desk'),
  ], meta: { priority: 'Medium', ai: { summary: 'C-118 connects to Wi-Fi but nothing loads since last night. Same Block C access point problem as SR-3512.', confidence: 0.82, tone: 'Neutral', reason: 'Needs a technician; access point fault', routed: 0.93, reply: { label: 'Same fault, fix booked', text: 'Hi Kabir,\n\nThis is the same Block C access point fault a few other rooms reported. A technician will replace it tomorrow between 14:00 and 16:00.\n\nUntil then, the ground-floor study room has a stable connection.' } } } },
  { id: 'SR-3515', portal: 'student', who: 'vivek', type: 'it', topic: 'Wi-Fi in the hostel', team: 'it', title: 'Block C Wi-Fi keeps disconnecting', channel: 'chat', state: 'new', lines: [
    { who: 'me', ago: 18, text: 'Block C Wi-Fi keeps disconnecting, room 231. I have an online test at 21:00 tonight. Can someone call me?' },
    { who: 'kai', ago: 18, text: 'Block C access points are restarting this week. Because you have a test tonight and asked to talk to someone, I’ve passed this to the IT service desk straight away.', sources: ['Access point logs · Block C'] },
    up(17, 'IT service desk'),
  ], meta: { priority: 'High', ai: { summary: 'Room C-231 Wi-Fi disconnects; Vivek has an online test at 21:00 tonight and asked for a call. Same Block C fault as SR-3512 and SR-3514.', confidence: 0.84, tone: 'Urgent', reason: 'Asked for a person; time-bound (test tonight)', routed: 0.92, reply: { label: 'Test tonight: give a fallback', text: 'Hi Vivek,\n\nThe Block C access points are being replaced tomorrow. For your test at 21:00 tonight, the Computer Centre lab is open until 23:00 and I’ve told the lab assistant you’re coming.\n\nIf you’d rather stay in your room, call 0484 270 0140 and IT will set up a mobile hotspot for you.' } } } },
  { id: 'SR-3505', portal: 'student', who: 'priya', type: 'fees', topic: 'Paid but it shows failed', team: 'finance', title: 'UPI payment of ₹17,100 debited but shows failed', channel: 'kai', state: 'progress', lines: [
    { who: 'me', ago: 26 * 60, text: 'I paid ₹17,100 by UPI this morning. The money is gone from my account but the portal says Failed.', files: ['UPI_screenshot.png'] },
    { who: 'kai', ago: 26 * 60, text: 'The gateway confirms the payment (UTR 4339 2187 6610) but the portal timed out first. Matching it needs the Finance office.', sources: ['Payment gateway log', 'Your fee account'] },
    up(26 * 60 - 1, 'Finance office'),
    { who: 'staff', ago: 23 * 60, text: 'Hi Priya, we can see the payment at the gateway. We’ll match it and send your receipt within one working day.' },
  ], meta: { priority: 'High', owner: 'kavya', origins: [{ kind: 'prompt', change: 18, prompt: 'acknowledge, receipt within a working day' }], ai: { summary: 'UPI payment of ₹17,100 debited but shows Failed; the gateway confirms it (UTR 4339 2187 6610). Finance promised a receipt within a working day, and that’s nearly up.', confidence: 0.9, tone: 'Anxious', reason: 'Needs finance records', routed: 0.98, nudge: true, reply: { label: 'Matched, receipt sent', text: 'Hi Priya,\n\nYour ₹17,100 payment is matched now and shows as Paid. The receipt is under Fee Payment, Payment history.\n\nNo late fee applies.' } } } },
  { id: 'SR-3506', portal: 'student', who: 'nisha', type: 'results', topic: 'Recheck a paper', team: 'exam', course: 'MB-202 · Financial Management', title: 'Recheck Financial Management mid-term', channel: 'email', state: 'new', lines: [
    { who: 'me', ago: 5 * 60, text: 'Dear Exam cell, I’d like a recheck of my Financial Management mid-term. Question 4 seems not to have been counted in the total.' },
    mail(5 * 60 - 1, 'Exam cell'),
  ], meta: { priority: 'Medium', ai: { summary: 'Asks for a recheck of the MB-202 mid-term; says question 4 wasn’t added to the total. Within the 7-day window (closes Mon 7 Dec).', confidence: 0.8, tone: 'Calm', reason: 'Raised by email; marks can only change through the lecturer', routed: 0.9, reply: { label: 'Recheck accepted', text: 'Hi Nisha,\n\nYour recheck request for the Financial Management mid-term is accepted. Your lecturer will look at question 4 and the total, and you’ll hear back by Mon 7 Dec.\n\nIf the marks change, the new total shows in Results.' } } } },
  { id: 'SR-3501', portal: 'student', who: 'aditya', type: 'internships', topic: 'NOC for an internship', team: 'placement', title: 'NOC for the summer internship at Bosch', channel: 'kai', state: 'progress', lines: [
    { who: 'me', ago: 30 * 60, text: 'I need an NOC for my internship at Bosch, starting 4 Jan.' },
    { who: 'kai', ago: 30 * 60, text: 'The Placement cell issues NOCs within 2 working days. You need the offer letter and your mentor’s approval.', sources: ['Internship policy · 2.3'] },
    up(30 * 60 - 1, 'Placement cell'),
    { who: 'staff', ago: 26 * 60, text: 'Hi Aditya, please upload the offer letter. Dr. Hegde has approved it.' },
    { who: 'me', ago: 2 * 60, text: 'Offer letter attached.', files: ['Bosch_offer_letter.pdf'] },
  ], meta: { priority: 'Medium', owner: 'nikhil', origins: [{ kind: 'suggested', change: 0 }], ai: { summary: 'NOC for a Bosch internship from 4 Jan. Mentor Dr. Hegde approved; Aditya uploaded the offer letter 2 hours ago. Everything needed is in.', confidence: 0.94, tone: 'Calm', reason: 'Needs a document only the Placement cell issues', routed: 0.99, reply: { label: 'NOC issued', text: 'Hi Aditya,\n\nThanks for the offer letter. Your NOC for the Bosch internship is issued and is under Internships, Documents.\n\nAll the best for January.' } } } },
  { id: 'SR-3495', portal: 'student', who: 'meera', type: 'wellbeing', topic: 'Talk to a counsellor', team: 'welfare', title: 'Talk to a counsellor', channel: 'kai', state: 'progress', lines: [
    { who: 'me', ago: 50 * 60, text: 'I’d like to talk to a counsellor.' },
    { who: 'kai', ago: 50 * 60, text: 'Thank you for reaching out. Only the counsellor sees this request.' },
    up(50 * 60 - 1, 'Student welfare office'),
    { who: 'staff', ago: 46 * 60, text: 'Hi Meera, I’ve booked you for Thursday at 16:00 at the welfare office. Reply here if you’d like another time.' },
  ], meta: { priority: 'High', owner: 'nisha', restricted: true, origins: [{ kind: 'manual' }], ai: { summary: 'Wellbeing request. Only the Student welfare office can read the details.', confidence: 0.99, tone: 'Calm', reason: 'Sensitive: goes to a counsellor', routed: 1 } } },
  { id: 'SR-3504', portal: 'student', who: 'kabir', type: 'mess', topic: 'Food quality complaint', team: 'mess', title: 'Undercooked rice at dinner, three days running', channel: 'kai', state: 'new', lines: [
    { who: 'me', ago: 7 * 60, text: 'The rice at dinner has been undercooked three days running. Several of us skipped dinner yesterday.' },
    { who: 'kai', ago: 7 * 60, text: 'I can log this as an anonymous complaint for the Mess committee, which meets at 19:00. Do you want me to pass it on?' },
    { who: 'me', ago: 7 * 60 - 2, text: 'Yes, and I want someone to actually reply this time.' },
    up(7 * 60 - 3, 'Mess committee'),
  ], meta: { priority: 'Medium', ai: { summary: 'Undercooked rice at dinner for 3 days; several students skipped dinner. Kabir wants a real reply this time (frustrated with earlier complaints).', confidence: 0.86, tone: 'Frustrated', reason: 'Asked for a person', routed: 0.97, reply: { label: 'Committee acting tonight', text: 'Hi Kabir,\n\nThanks for raising this, and sorry it took a repeat. The Mess committee will check dinner tonight with the kitchen supervisor, and the rice will be cooked in smaller batches from tomorrow.\n\nI’ll reply here after tonight’s meeting with what was decided.' } } } },
  { id: 'SR-3507', portal: 'student', who: 'priya', type: 'exams', topic: 'Problem with my hall ticket', team: 'exam', title: 'My name is spelled wrong on the hall ticket', channel: 'kai', state: 'new', lines: [
    { who: 'me', ago: 3 * 60, text: 'My hall ticket says “Priya Sharmaa”. It should be Priya Sharma.' },
    { who: 'kai', ago: 3 * 60, text: 'Your admission record has the right spelling, so the hall ticket needs reissuing. Only the Exam cell can do that.', sources: ['Admission record', 'Your hall ticket'] },
    up(3 * 60 - 1, 'Exam cell'),
  ], meta: { priority: 'High', ai: { summary: 'Hall ticket spells her name “Priya Sharmaa”; the admission record is correct. Exams start Wed 9 Dec.', confidence: 0.92, tone: 'Worried', reason: 'Only the Exam cell can reissue a hall ticket', routed: 0.97, reply: { label: 'Reissued', text: 'Hi Priya,\n\nYour hall ticket is reissued with your name as “Priya Sharma”, matching your admission record. Download the new one from the Exams page.' } } } },
  { id: 'SR-3493', portal: 'student', who: 'fatima', type: 'hostel', topic: 'Room change', team: 'hostel', title: 'Room change to a quieter floor', channel: 'kai', state: 'closed', lines: [
    { who: 'me', ago: 4 * 1440, text: 'Can I move to a quieter floor? My room is next to the common room.' },
    up(4 * 1440 - 1, 'Hostel office'),
    { who: 'staff', ago: 3 * 1440, text: 'Hi Fatima, Room D-412 on the top floor is free. You can move this Saturday.' },
    closed(3 * 1440 - 5, 'Hostel office'),
  ], meta: { priority: 'Low', owner: 'prakashw', origins: [{ kind: 'suggested', change: 22 }], feedback: { rating: 3, comment: 'Took a while to hear back.' }, ai: { summary: 'Asked to move away from the common room. Moved to D-412.', confidence: 0.9, tone: 'Calm', reason: 'Needs the warden’s approval', routed: 0.98 } } },
  { id: 'SR-3488', portal: 'student', who: 'rohan', type: 'library', topic: 'Renew a book', team: 'library', title: 'Waive the late fine on “Computer Networks”', channel: 'email', state: 'closed', lines: [
    { who: 'me', ago: 6 * 1440, text: 'Please waive my ₹120 fine. I was at a hackathon.' },
    mail(6 * 1440 - 1, 'Library desk'),
    { who: 'staff', ago: 5 * 1440, text: 'Hi Rohan, fines can’t be waived for personal travel. You can pay it at the desk or online.' },
    closed(5 * 1440 - 5, 'Library desk'),
  ], meta: { priority: 'Low', owner: 'joseph', rejected: 'Outside library policy', origins: [{ kind: 'manual' }], ai: { summary: 'Asked to waive a ₹120 late fine for a hackathon trip. Not covered by library policy.', confidence: 0.88, tone: 'Neutral', reason: 'Raised by email', routed: 0.95 } } },

  /* ── Faculty portal ── */
  { id: 'SR-2512', portal: 'faculty', who: 'ravi', type: 'exams', topic: 'Question paper upload fails', team: 'it', course: 'CS-602 · Operating Systems', title: 'Mid-sem question paper upload fails', channel: 'kai', state: 'new', lines: [
    { who: 'me', ago: 2 * 60, text: 'The OS mid-sem question paper won’t upload. It spins and then says “Upload failed”. It’s due to the Exam cell today at 17:00.', files: ['OS_midsem_setA.pdf'] },
    { who: 'kai', ago: 2 * 60, text: 'The file is 38 MB; the exam portal accepts up to 25 MB. Compressing it should work, but because it’s due today I’ve also passed it to the IT service desk.', sources: ['Exam portal upload limits'] },
    up(2 * 60 - 1, 'IT service desk'),
  ], meta: { priority: 'Urgent', ai: { summary: 'CS-602 mid-sem paper (38 MB) fails to upload; limit is 25 MB. Due to the Exam cell today at 17:00.', confidence: 0.93, tone: 'Urgent', reason: 'Time-bound; deadline today', routed: 0.9, reply: { label: 'Limit raised for him', text: 'Hi Ravi,\n\nThe file is over the 25 MB limit. I’ve raised the limit on your account for today, so please try the upload again now.\n\nIf it fails, reply here and I’ll upload it for you before 17:00.' } } } },
  { id: 'SR-2508', portal: 'faculty', who: 'ananya', type: 'leave', topic: 'Apply for leave', team: 'hr', title: 'Casual leave, Fri 28 Nov', channel: 'kai', state: 'progress', approval: { approver: 'Dr. K. Menon (HOD, Mathematics)', state: 'waiting', impact: '1 class (MA-601, 10:00) needs cover. Dr. Rao is free then.' }, lines: [
    { who: 'me', ago: 20 * 60, text: 'Applying for casual leave on Fri 28 Nov for a family function.' },
    { who: 'kai', ago: 20 * 60, text: 'You have 6 casual leave days left. You have one class that day (MA-601 at 10:00) and Dr. Rao is free to cover it.', sources: ['Your leave record', 'Department timetable'] },
    up(20 * 60 - 1, 'HR helpdesk'),
  ], meta: { priority: 'Medium', owner: 'anita', ai: { summary: 'Casual leave on Fri 28 Nov; 6 days left. One class to cover (MA-601, 10:00), Dr. Rao is free. Waiting on the HOD.', confidence: 0.95, tone: 'Calm', reason: 'Needs an approval', routed: 0.99 } } },
  { id: 'SR-2505', portal: 'faculty', who: 'farhan', type: 'facilities', topic: 'Repair or cleaning', team: 'facilities', title: 'AC leaking onto the bench in Physics Lab 2', channel: 'kai', state: 'progress', lines: [
    { who: 'me', ago: 52 * 60, text: 'The AC in Physics Lab 2 is leaking water onto the bench with the oscilloscopes.' },
    { who: 'kai', ago: 52 * 60, text: 'No repair is booked for Physics Lab 2. Water near equipment needs Facilities quickly, so I’ve raised it.', sources: ['Facilities job list'] },
    up(52 * 60 - 1, 'Facilities team'),
    { who: 'staff', ago: 48 * 60, text: 'Hi Farhan, we’ve logged it and a technician will come by.' },
    { who: 'me', ago: 3 * 60, text: 'Still leaking. We’ve moved the oscilloscopes but I have a lab at 14:00 tomorrow.' },
  ], meta: { priority: 'High', owner: 'george', origins: [{ kind: 'manual' }], ai: { summary: 'AC in Physics Lab 2 leaks onto the oscilloscope bench. Logged 2 days ago with no visit yet; still leaking, lab tomorrow at 14:00. Past the 1-day SLA.', confidence: 0.9, tone: 'Frustrated', reason: 'Needs a technician; risk to equipment', routed: 0.97, reply: { label: 'Apologise, visit today', text: 'Hi Farhan,\n\nSorry this has taken so long. A technician will be in Physics Lab 2 today at 16:00 to fix the drain line, before your lab tomorrow at 14:00.\n\nIf it can’t be fixed today, Lab 1 is held for you tomorrow.' } } } },
  { id: 'SR-2513', portal: 'faculty', who: 'sneha', type: 'library', topic: 'Journal or database access', team: 'library', title: 'JSTOR access from home', channel: 'kai', state: 'new', lines: [
    { who: 'me', ago: 50, text: 'JSTOR works on campus but asks me to pay when I’m at home.' },
    { who: 'kai', ago: 50, text: 'Off campus, JSTOR needs the library proxy sign-in. Your account isn’t on the remote-access list yet, which the Library desk can add.', sources: ['Library e-resources guide'] },
    up(49, 'Library desk'),
  ], meta: { priority: 'Low', ai: { summary: 'JSTOR works on campus but not from home; her account isn’t on the remote-access list.', confidence: 0.91, tone: 'Calm', reason: 'Needs an account change', routed: 0.96, reply: { label: 'Remote access added', text: 'Hi Sneha,\n\nI’ve added your account to remote access. From home, open JSTOR from the library page and sign in with your university ID; it won’t ask you to pay.' } } } },
  { id: 'SR-2502', portal: 'faculty', who: 'joseph', type: 'payroll', topic: 'My payslip looks wrong', team: 'finance', title: 'November TDS deduction looks too high', channel: 'email', state: 'waiting', lines: [
    { who: 'me', ago: 3 * 1440, text: 'My November payslip shows TDS of ₹14,200, almost double October’s.' },
    mail(3 * 1440 - 1, 'Finance office'),
    { who: 'staff', ago: 2 * 1440, text: 'Hi Joseph, your home-loan interest proof wasn’t uploaded, so TDS used the full taxable amount. Could you upload it under Payroll, Tax declarations?' },
  ], meta: { priority: 'Medium', owner: 'prakash', origins: [{ kind: 'suggested', change: 0 }], ai: { summary: 'November TDS ₹14,200, nearly double October. Cause: home-loan interest proof missing. Waiting for him to upload it.', confidence: 0.92, tone: 'Neutral', reason: 'Raised by email', routed: 0.97 } } },
  { id: 'SR-2509', portal: 'faculty', who: 'ravi', type: 'students', topic: 'Refer a student for support', team: 'welfare', title: 'Refer a student for support', channel: 'kai', state: 'new', lines: [
    { who: 'me', ago: 4 * 60, text: 'Referring a student I’m worried about.' },
    up(4 * 60 - 1, 'Student welfare office'),
  ], meta: { priority: 'High', restricted: true, ai: { summary: 'A faculty referral about a student’s wellbeing. Only the Student welfare office can read the details.', confidence: 0.99, tone: 'Worried', reason: 'Sensitive: goes to a counsellor', routed: 1 } } },
  { id: 'SR-2496', portal: 'faculty', who: 'farhan', type: 'it', topic: 'Install software', team: 'it', title: 'Install MATLAB on the Physics lab PCs', channel: 'kai', state: 'closed', lines: [
    { who: 'me', ago: 5 * 1440, text: 'Please install MATLAB on the 12 PCs in Physics Lab 1.' },
    up(5 * 1440 - 1, 'IT service desk'),
    { who: 'staff', ago: 4 * 1440, text: 'Done. MATLAB R2026a is on all 12 PCs with the campus licence.' },
    closed(4 * 1440 - 5, 'IT service desk'),
  ], meta: { priority: 'Medium', owner: 'leena', origins: [{ kind: 'suggested', change: 0 }], feedback: { rating: 4, comment: 'Good, one PC needed a restart.' }, ai: { summary: 'MATLAB install on 12 Physics Lab 1 PCs. Done.', confidence: 0.94, tone: 'Calm', reason: 'Needs IT to install software', routed: 0.99 } } },
  { id: 'SR-2510', portal: 'faculty', who: 'ananya', type: 'timetable', topic: 'Book a room for an extra class', team: 'academic', course: 'MA-601 · Discrete Mathematics', title: 'Room for an extra MA-601 class, Sat 29 Nov', channel: 'email', state: 'progress', lines: [
    { who: 'me', ago: 22 * 60, text: 'I need a room for an extra Discrete Maths class on Sat 29 Nov, 10:00–11:00, about 60 students.' },
    mail(22 * 60 - 1, 'Academic office'),
    { who: 'staff', ago: 20 * 60, text: 'Hi Ananya, Room 112 seats 40 and Room 305 seats 70. Which would you like?' },
    { who: 'me', ago: 90, text: 'Room 305 please. Can it have a projector?' },
  ], meta: { priority: 'Medium', owner: 'lakshmi', origins: [{ kind: 'prompt', change: 9, prompt: 'offer room 112 and 305' }], ai: { summary: 'Extra MA-601 class Sat 29 Nov 10:00–11:00 for ~60 students. She chose Room 305 and asks for a projector.', confidence: 0.93, tone: 'Calm', reason: 'Raised by email', routed: 0.96, reply: { label: 'Room 305 booked', text: 'Hi Ananya,\n\nRoom 305 is booked for Sat 29 Nov, 10:00–11:00. It has a ceiling projector and HDMI at the desk.\n\nI’ve added the class to the MA-601 timetable so students see it.' } } } },
  { id: 'SR-2514', portal: 'faculty', who: 'sneha', type: 'it', topic: 'Reset my password', team: 'it', title: 'Locked out: reset link goes to my old number', channel: 'chat', state: 'new', lines: [
    { who: 'me', ago: 25, text: 'I’m locked out. The reset link goes to my old mobile number, which I don’t have any more.' },
    { who: 'kai', ago: 25, text: 'Password resets go to the registered mobile, so IT has to verify you and update the number. I’ve passed this on.', sources: ['IT help · Accounts'] },
    up(24, 'IT service desk'),
  ], meta: { priority: 'High', ai: { summary: 'Locked out; the reset link goes to an old mobile number. IT needs to verify her and update the number.', confidence: 0.9, tone: 'Worried', reason: 'Needs identity checks KAI can’t do', routed: 0.98, reply: { label: 'Verify and reset', text: 'Hi Sneha,\n\nTo update your number safely, please call the IT service desk on 0484 270 0140 from your new mobile. We’ll verify you with your employee ID and send a reset link to the new number during the call.' } } } },
];
