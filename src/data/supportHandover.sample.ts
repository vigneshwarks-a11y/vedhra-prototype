/**
 * SAMPLE DATA · “Talk to a person” handover for Support (both portals). Team hours, queue state, simulated staff
 * scripts, urgent contacts and supervisors. The prototype runs on a fixed clock: 14:10 on the portal’s “today”.
 * Sample content, confirm hours and numbers with the product team.
 */

/** Fixed sample clock (DESIGN §13: today is Wed 25 Nov 2026). */
export const CLOCK = '14:10';

/* ── Thread items and request fields added by the handover (shared by both portals’ data) ── */
export type ChatLine = { who: 'me' | 'staff' | 'sys'; text: string; time: string };
/** A live-chat transcript saved into a request’s conversation. */
export type ChatItem = { k: 'chat'; day: string; time: string; staff: string; initials: string; teamName: string; lines: ChatLine[]; outcome: string; rating?: number; comment?: string };
/** A callback booking, reschedule or cancellation in a request’s conversation. */
export type CallbackItem = { k: 'callback'; day: string; time: string; slot: string; phone: string; state: 'booked' | 'rescheduled' | 'cancelled'; teamName: string };
export type Callback = { slot: string; phone: string; state: 'booked' | 'cancelled'; teamName: string };
export type Escalation = { to: string; reason: string; day: string; time: string };

/* ── Who is around right now ── */
type Hours = {
  /** Live chat hours, 24-hour “HH:MM”. null = no live chat. */
  chat: [string, string] | null;
  /** Days chat runs, 0 = Sun … 6 = Sat */
  days: number[];
  /** Shown in the rail and the options card */
  label: string;
  /** Typical first reply on chat, minutes, and your place in the queue */
  wait: number;
  queue: number;
  /** Callback slots inside team hours (labels are relative to the portal’s today) */
  callback: { offset: number; time: string; why: string }[];
};

const MON_SAT = [1, 2, 3, 4, 5, 6];
const MON_FRI = [1, 2, 3, 4, 5];
const DAILY = [0, 1, 2, 3, 4, 5, 6];

/** Keyed by team id. Both portals use the same ids for the shared offices. */
export const HOURS: Record<string, Hours> = {
  hostel: { chat: ['09:00', '20:00'], days: DAILY, label: '09:00–20:00 daily', wait: 3, queue: 2, callback: [{ offset: 0, time: '16:30', why: 'Before the evening rush' }, { offset: 1, time: '11:00', why: 'You’re free after the OS lab' }, { offset: 1, time: '18:00', why: 'After classes' }] },
  finance: { chat: ['10:00', '17:00'], days: MON_SAT, label: '10:00–17:00 Mon–Sat', wait: 6, queue: 3, callback: [{ offset: 1, time: '11:00', why: 'Quietest hour at the counter' }, { offset: 1, time: '15:30', why: 'No class then' }, { offset: 2, time: '10:30', why: 'Morning slot' }] },
  it: { chat: ['00:00', '24:00'], days: DAILY, label: '24×7 chat', wait: 1, queue: 1, callback: [{ offset: 0, time: '15:00', why: 'Next free technician' }, { offset: 1, time: '11:00', why: 'Morning slot' }, { offset: 1, time: '17:00', why: 'After classes' }] },
  academic: { chat: ['09:30', '16:30'], days: MON_FRI, label: '09:30–16:30 Mon–Fri', wait: 4, queue: 2, callback: [{ offset: 1, time: '11:00', why: 'Office is quiet then' }, { offset: 1, time: '15:00', why: 'No class then' }, { offset: 2, time: '10:00', why: 'Morning slot' }] },
  exam: { chat: ['10:00', '13:00'], days: MON_FRI, label: '10:00–13:00 Mon–Fri', wait: 5, queue: 4, callback: [{ offset: 1, time: '10:30', why: 'First hour of chat' }, { offset: 1, time: '12:00', why: 'Before lunch' }, { offset: 2, time: '11:00', why: 'Morning slot' }] },
  welfare: { chat: ['08:00', '22:00'], days: DAILY, label: '08:00–22:00 daily · counsellor on call after', wait: 2, queue: 1, callback: [{ offset: 0, time: '16:00', why: 'After your last class' }, { offset: 1, time: '13:00', why: 'Lunch break' }, { offset: 1, time: '17:30', why: 'Evening slot' }] },
  library: { chat: ['08:30', '20:00'], days: MON_SAT, label: '08:30–20:00 Mon–Sat', wait: 3, queue: 1, callback: [{ offset: 0, time: '17:00', why: 'Desk is quiet then' }, { offset: 1, time: '12:00', why: 'Lunch break' }, { offset: 1, time: '16:00', why: 'After classes' }] },
  mess: { chat: null, days: DAILY, label: 'Messages only · replies at 19:00', wait: 0, queue: 0, callback: [{ offset: 0, time: '19:15', why: 'After the committee meets' }, { offset: 1, time: '19:15', why: 'After the committee meets' }] },
  placement: { chat: ['15:00', '17:00'], days: MON_FRI, label: '15:00–17:00 Mon–Fri', wait: 8, queue: 5, callback: [{ offset: 1, time: '15:30', why: 'Placement desk hours' }, { offset: 2, time: '16:00', why: 'Placement desk hours' }] },
  transport: { chat: ['07:00', '19:00'], days: MON_SAT, label: '07:00–19:00 Mon–Sat', wait: 4, queue: 2, callback: [{ offset: 1, time: '10:00', why: 'Morning slot' }, { offset: 1, time: '16:00', why: 'After classes' }] },
  sports: { chat: ['06:00', '09:00'], days: MON_SAT, label: '06:00–09:00 Mon–Sat', wait: 3, queue: 1, callback: [{ offset: 1, time: '07:30', why: 'Before classes' }, { offset: 2, time: '07:30', why: 'Before classes' }] },
  desk: { chat: ['09:00', '18:00'], days: MON_SAT, label: '09:00–18:00 Mon–Sat', wait: 3, queue: 2, callback: [{ offset: 0, time: '16:00', why: 'Next free slot' }, { offset: 1, time: '11:00', why: 'Morning slot' }, { offset: 1, time: '15:00', why: 'Afternoon slot' }] },
  // Faculty offices
  hr: { chat: ['09:30', '17:30'], days: MON_FRI, label: '09:30–17:30 Mon–Fri', wait: 4, queue: 2, callback: [{ offset: 0, time: '16:00', why: 'You have no class after 15:00' }, { offset: 1, time: '12:00', why: 'Lunch hour' }, { offset: 1, time: '16:30', why: 'After your last class' }] },
  facilities: { chat: ['08:00', '18:00'], days: MON_SAT, label: '08:00–18:00 Mon–Sat', wait: 3, queue: 2, callback: [{ offset: 0, time: '16:30', why: 'Room 201 is free then' }, { offset: 1, time: '12:00', why: 'Room free' }, { offset: 1, time: '17:00', why: 'After classes' }] },
  admissions: { chat: ['10:00', '13:00'], days: MON_FRI, label: '10:00–13:00 Mon–Fri', wait: 5, queue: 2, callback: [{ offset: 1, time: '10:30', why: 'Panel prep hour' }, { offset: 1, time: '12:30', why: 'Before lunch' }] },
  research: { chat: ['10:00', '13:00'], days: MON_FRI, label: '10:00–13:00 Mon–Fri', wait: 6, queue: 3, callback: [{ offset: 1, time: '11:00', why: 'Morning slot' }, { offset: 2, time: '11:00', why: 'Morning slot' }] },
  events: { chat: ['11:00', '13:00'], days: MON_FRI, label: '11:00–13:00 Mon–Fri', wait: 6, queue: 2, callback: [{ offset: 1, time: '11:30', why: 'Events desk hours' }, { offset: 1, time: '12:30', why: 'Events desk hours' }] },
};

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const toMin = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
/** “Wed 25 Nov” → a Date in 2026 */
export function parseDay(day: string) {
  const m = day.match(/(\d{1,2}) (\w{3})/);
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return m ? new Date(2026, months.indexOf(m[2]), Number(m[1])) : new Date(2026, 10, 25);
}
export function dayLabelOf(d: Date) {
  return `${DOW[d.getDay()]} ${d.getDate()} ${d.toLocaleString('en-GB', { month: 'short' })}`;
}
export function addDays(today: string, n: number) {
  const d = parseDay(today);
  d.setDate(d.getDate() + n);
  return d;
}

export type Availability = {
  online: boolean;
  /** “Online now · ~3 min” / “Offline · back 09:00” / “Messages only” */
  status: string;
  /** “Thu 10:00”, when chat opens next */
  back?: string;
  hours: string;
  wait: number;
  queue: number;
  chat: boolean;
};

/** Is this team on chat at the sample clock? */
export function availability(teamId: string, today: string, clock = CLOCK): Availability {
  const h = HOURS[teamId] ?? HOURS.desk;
  if (!h.chat) return { online: false, status: 'Messages only · no live chat', hours: h.label, wait: 0, queue: 0, chat: false };
  const now = toMin(clock);
  const d = parseDay(today);
  const open = h.days.includes(d.getDay()) && now >= toMin(h.chat[0]) && now < toMin(h.chat[1]);
  if (open) return { online: true, status: `Online now · ~${h.wait} min`, hours: h.label, wait: h.wait, queue: h.queue, chat: true };
  // Next opening
  for (let i = 0; i < 8; i++) {
    const dd = new Date(d);
    dd.setDate(d.getDate() + i);
    if (!h.days.includes(dd.getDay())) continue;
    if (i === 0 && now >= toMin(h.chat[0])) continue;
    const back = i === 0 ? h.chat[0] : `${DOW[dd.getDay()]} ${h.chat[0]}`;
    return { online: false, status: `Offline · back ${back}`, back, hours: h.label, wait: h.wait, queue: h.queue, chat: true };
  }
  return { online: false, status: 'Offline', hours: h.label, wait: h.wait, queue: h.queue, chat: true };
}

/** Callback slots inside the team’s hours, e.g. “Thu 26 Nov, 11:00”. */
export function callbackSlots(teamId: string, today: string) {
  const h = HOURS[teamId] ?? HOURS.desk;
  return h.callback.map((c) => ({ label: `${dayLabelOf(addDays(today, c.offset))}, ${c.time}`, why: c.offset === 0 ? `Today · ${c.why.charAt(0).toLowerCase()}${c.why.slice(1)}` : c.why }));
}

/* ── Who answers the chat ── */
/** The person who joins the chat for each team (sample rota). Falls back to the team’s named person. */
export const ON_CHAT: Record<string, { name: string; initials: string }> = {
  hostel: { name: 'Suresh P', initials: 'SP' },
  it: { name: 'Ramesh K', initials: 'RK' },
  finance: { name: 'Kavya M', initials: 'KM' },
  welfare: { name: 'Dr. Nisha Menon', initials: 'NM' },
};

/**
 * What the staff member says, by team. {first} = the person’s first name, {title} = what it’s about.
 * Line 1 joins, line 2 acts, then they ask “Did this fix it?”.
 */
export const SCRIPTS: Record<string, string[]> = {
  hostel: [
    'Hi {first}, I’m {staff} from the Hostel office. I’ve read KAI’s summary, so no need to repeat anything. Give me a minute to check the job list.',
    'I’ve picked up “{title}” myself and put it on today’s list for 16:00 to 17:00. You don’t need to be in, and I’ve noted it on your room record.',
  ],
  it: [
    'Hi {first}, {staff} from the {team} here. I can see what KAI already tried. Let me look at your account.',
    'Your session tokens were stuck on an old device. I’ve cleared them on our side. Sign in once more and it should hold.',
  ],
  finance: [
    'Hi {first}, I’m {staff} from the Finance office. I have KAI’s notes and your account open.',
    'I’ve pushed “{title}” through on our side. You’ll see the update on your account by end of day, and I’ve noted it on the request.',
  ],
  welfare: [
    'Hi {first}, I’m {staff}, the counsellor on duty. Thank you for reaching out. You don’t need to explain anything you’re not ready to.',
    'Whatever is going on, we can take it one step at a time. Would you like to keep talking here, or would a call or a quiet room at the welfare office feel better?',
  ],
  facilities: [
    'Hi {first}, {staff} from Facilities. I’ve got KAI’s summary and the job history for the room.',
    'A technician is free now, so I’ve moved your visit up to today at 16:30. If it can’t be fixed on the spot, Room 204 is held for your Thursday class.',
  ],
  hr: [
    'Hi {first}, I’m {staff} from the HR helpdesk. I’ve read KAI’s summary and your leave record.',
    'I’ve corrected it on our side. You’ll see the update in your leave record within the hour.',
  ],
  default: [
    'Hi {first}, I’m {staff} from the {team}. I’ve read KAI’s summary and what it checked, so you won’t need to repeat yourself.',
    'I’ve sorted that on our side and noted it against your record. You should see the change today.',
  ],
};
/** What the staff member says when you type during the chat */
export const ACKS = ['Thanks, that helps. Noting it now.', 'Got it. One moment while I check that too.', 'Understood. I’ve added that to my notes.'];

/** Who an overdue request escalates to, by team id */
export const SUPERVISORS: Record<string, string> = {
  hostel: 'Dr. Anand Menon (Chief warden)',
  finance: 'Mr. Prakash Rao (Finance manager)',
  it: 'Ms. Leena Das (IT service manager)',
  academic: 'Dr. Sunita Rao (Dean, Academics)',
  exam: 'Dr. Vivek Nair (Controller of exams)',
  facilities: 'Mr. George Mathew (Estate manager)',
  hr: 'Ms. Revathi K (HR manager)',
  library: 'Dr. Usha P (Chief librarian)',
  welfare: 'Dr. Anita Joseph (Dean, Student welfare)',
  default: 'the office supervisor',
};
export const ESCALATE_REASONS = ['Past the promised reply time', 'It’s getting worse or more urgent', 'I got a reply but it didn’t solve it', 'I can’t reach anyone on the team'];

/* ── Urgent help: no forms, people first ── */
export type UrgentContact = { who: string; role: string; status: string; phone?: string; chat?: boolean; tone?: 'danger' };
export const URGENT_RE = /\b(unsafe|not safe|harass\w*|ragg(ed|ing)|bully\w*|panic\w*|hurt (myself|me)|kill myself|suicid\w*|self.?harm|emergency|assault\w*|abus\w*|threat\w*|stalk\w*|can.?t breathe|chest pain|collapsed|bleeding)\b/i;
export const HUMAN_RE = /\b(agent|human|real person|a person|talk to (someone|somebody|a person|staff)|speak (to|with) (someone|somebody|a person|staff)|call me|this isn.?t helping|not helping|doesn.?t help|useless|frustrat\w*|ridiculous|waste of time)\b/i;
export const NO_RE = /^(no|nope|nah|not really|didn.?t help|that didn.?t|still (not|broken|stuck))/i;

export const URGENT_CONTACTS: Record<'student' | 'faculty', UrgentContact[]> = {
  student: [
    { who: 'Counsellor on duty', role: 'Dr. Nisha Menon · Student welfare office', status: 'Online now', phone: '0484 270 0155', chat: true },
    { who: 'Campus security', role: '24×7 · comes to you anywhere on campus', status: 'Available 24×7', phone: '0484 270 0100', tone: 'danger' },
    { who: 'Warden on duty', role: 'Mr. Prakash · Block C', status: 'On duty till 22:00', phone: '98470 12233' },
    { who: 'Tele-MANAS', role: 'National mental health helpline · free, confidential', status: '24×7', phone: '14416' },
  ],
  faculty: [
    { who: 'HR helpdesk', role: 'Anita R · includes the Internal Committee (POSH)', status: 'Online now', phone: '0484 270 0120', chat: true },
    { who: 'Campus security', role: '24×7 · comes to you anywhere on campus', status: 'Available 24×7', phone: '0484 270 0100', tone: 'danger' },
    { who: 'Medical centre', role: 'Ground floor, Admin block · doctor on call', status: '24×7', phone: '0484 270 0111' },
    { who: 'Tele-MANAS', role: 'National mental health helpline · free, confidential', status: '24×7', phone: '14416' },
  ],
};

/** Portal-specific names and numbers */
export const PERSONA = {
  student: { first: 'Arjun', phone: '98470 31214', urgentTeam: 'welfare', urgentType: 'wellbeing' },
  faculty: { first: 'Mallika', phone: '98950 44817', urgentTeam: 'hr', urgentType: 'leave' },
} as const;
export const maskPhone = (p: string) => `+91 ${p.slice(0, 2)}xxx xx${p.replace(/\s/g, '').slice(-3)}`;

/** Days late against “within N working days / hours”. 0 = on time. */
export function daysLate(raisedDay: string, today: string, sla: string) {
  const n = Number(sla.match(/(\d+)/)?.[1] ?? 1);
  const days = /hour/.test(sla) ? 0 : n;
  const diff = Math.round((parseDay(today).getTime() - parseDay(raisedDay).getTime()) / 86400000);
  return Math.max(0, diff - days);
}
