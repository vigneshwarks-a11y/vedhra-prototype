import { CAMPUS_NOW, equipment, facilities, sportSessions, tournaments } from '@/data/student/campus.sample';
import { clubEvents, clubTasks, myClubs } from '@/data/student/clubs.sample';
import { campus, live, NOW_LABEL, timeRange, uid, type Booking, type Card, type Topic } from '../campusStore';

/**
 * KAI for Campus life: turns what the student types (or taps) into cards in the thread, and acts on the cards.
 * Low-risk actions (RSVP, booking an open room, add to calendar) are one tap. Anything that messages people,
 * asks faculty, cancels or can’t be undone shows a card with an explicit Send / Confirm first.
 */

export const TEAM = ['Rohan M', 'Priya N', 'Kabir S'];
const POOL = [...TEAM, 'Meera S'];
const NOW = '10:41';
const say = (topic: Topic, text: string, card?: Card, at = NOW) => campus.post({ who: 'kai', topic, text, card, at });
const card = (topic: Topic, c: Card, at = NOW) => campus.post({ who: 'kai', topic, card: c, at });

/* ───────────── Facilities and slots ───────────── */

export type Slot = { label: string; day: string; start: string; end: string; busy: string[]; why?: string };

/** Room 204 today (Wed 2 Dec, now 10:40): the team is free 12:00–14:00; you, Rohan and Priya have the DBMS lab at 14:00. */
const ROOM_SLOTS: Slot[] = [
  { label: '12:00–13:00', day: NOW_LABEL, start: '12:00', end: '13:00', busy: [] },
  { label: '12:00–13:30', day: NOW_LABEL, start: '12:00', end: '13:30', busy: [] },
  { label: '12:00–14:00', day: NOW_LABEL, start: '12:00', end: '14:00', busy: [] },
  { label: '13:00–14:00', day: NOW_LABEL, start: '13:00', end: '14:00', busy: [] },
  { label: '14:00–15:00', day: NOW_LABEL, start: '14:00', end: '15:00', busy: ['You', 'Rohan M', 'Priya N'], why: 'DBMS lab 14:00' },
];

const parseSlot = (label: string): Slot => {
  const [d, t] = label.split(' · ');
  const [start, end] = (t ?? '').split(' to ');
  const day = d === 'Today' ? NOW_LABEL : d;
  return { label: `${day === NOW_LABEL ? 'Today' : day} · ${start}–${end}`, day, start, end, busy: [] };
};

/** Who of the team is busy in a window today: you, Rohan and Priya have the DBMS lab 14:00–16:00. */
export function slotBusy(start: string, end: string): string[] {
  return mins(start) < mins('16:00') && mins(end) > mins('14:00') ? ['You', 'Rohan M', 'Priya N'] : [];
}

export function slotsFor(facilityId: string, extra?: { start: string; end: string }): Slot[] {
  if (facilityId === 'mr') {
    if (!extra || ROOM_SLOTS.some((x) => x.start === extra.start && x.end === extra.end)) return ROOM_SLOTS;
    const ask: Slot = { label: `${extra.start}–${extra.end}`, day: NOW_LABEL, start: extra.start, end: extra.end, busy: slotBusy(extra.start, extra.end), why: slotBusy(extra.start, extra.end).length ? 'DBMS lab 14:00–16:00' : 'The time you asked for' };
    const after: Slot = { label: '16:00–17:00', day: NOW_LABEL, start: '16:00', end: '17:00', busy: [] };
    return [ask, ...(ask.busy.length ? [after] : []), ...ROOM_SLOTS.filter((x) => mins(x.start) >= mins(CAMPUS_NOW))];
  }
  const f = facilities.find((x) => x.id === facilityId);
  return (f?.slots ?? []).map((s) => ({ ...parseSlot(s.label), why: s.why }));
}
export const facility = (id: string) => facilities.find((f) => f.id === id);
export const facilityName = (id: string) => facility(id)?.title ?? 'Facility';
export const facilityPlace = (id: string) => (id === 'mr' ? 'Student centre, level 2' : facility(id)?.org.split(' · ')[0] ?? '');
const isRoom = (id: string) => facility(id)?.kind === 'Rooms';

const toTime = (h: number, m = 0) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const fromMins = (n: number) => toTime(Math.floor(n / 60), n % 60);
function parseTime(text: string): string | null {
  const m = /(\d{1,2})(?:[:.](\d{2}))?\s*(am|pm)?/.exec(text);
  if (!m) return null;
  let h = Number(m[1]);
  const mm = Number(m[2] ?? 0);
  if (m[3] === 'pm' && h < 12) h += 12;
  if (!m[3] && h < 8) h += 12;
  if (h > 23 || mm > 59) return null;
  return toTime(h, mm);
}

/** The booking edits apply to: the latest live booking made in chat (else the latest live booking). */
function activeBooking(hint?: string): Booking | undefined {
  const all = campus.get().bookings.filter(live);
  if (hint) {
    const byHint = [...all].reverse().find((b) => b.name.toLowerCase().includes(hint) || b.facilityId === hint || (hint === 'room' && isRoom(b.facilityId)));
    if (byHint) return byHint;
  }
  return [...all].reverse().find((b) => b.id !== 'b-gym') ?? all[all.length - 1];
}

/* ───────────── Actions on cards ───────────── */

export function bookProposal(msgId: string, facilityId: string, slot: Slot, people: string[]) {
  const id = uid('b');
  const b: Booking = {
    id,
    facilityId,
    name: facilityName(facilityId),
    place: facilityPlace(facilityId),
    day: slot.day,
    start: slot.start,
    end: slot.end,
    people: [{ name: 'You', status: 'me' }, ...people.map((n) => ({ name: n, status: 'pending' as const }))],
    status: 'Confirmed',
  };
  campus.addBooking(b);
  campus.updateCard(msgId, { state: 'booked', bookingId: id } as Partial<Card>);
  const topic: Topic = 'rooms';
  campus.post({ who: 'kai', topic, at: NOW, text: people.length ? `Booked. I sent invites to ${people.join(', ')}; their replies show on the card.` : 'Booked.', card: { type: 'booking', bookingId: id } });
  if (!people.length) return;
  // Replies arrive one by one; KAI posts once everyone has answered, then before it starts
  const [first, ...rest] = people;
  campus.later(1800, () => campus.setPerson(id, first, 'accepted'));
  campus.later(5200, () => {
    rest.forEach((n) => campus.setPerson(id, n, 'accepted'));
    const cur = campus.get().bookings.find((x) => x.id === id);
    if (!cur || cur.status === 'Cancelled') return;
    const at = fromMins(mins(cur.start) - 15);
    say(topic, `${rest.length ? `${rest.join(' and ')} accepted. ` : ''}${cur.name} starts in 15 min (${cur.start}–${cur.end}).`, undefined, at);
  });
}

export function addToCalendar(bookingId: string) {
  campus.updateBooking(bookingId, { calendar: true });
}

export function extendBooking(b: Booking, end: string): string {
  const limit = isRoom(b.facilityId) && b.facilityId === 'mr' ? '14:00' : fromMins(mins(b.end) + 60);
  if (mins(end) <= mins(b.end)) return `${b.name} already runs until ${b.end}.`;
  if (mins(end) > mins(limit)) {
    campus.updateBooking(b.id, { end: limit });
    return `I can only take it to ${limit}: you, Rohan and Priya have the DBMS lab at 14:00. Done, ${b.name} now runs ${b.start}–${limit}.`;
  }
  campus.updateBooking(b.id, { end });
  return `Done. ${b.name} now runs ${b.start}–${end}.`;
}

export function moveBooking(b: Booking, start: string): string {
  const len = mins(b.end) - mins(b.start);
  const end = fromMins(mins(start) + len);
  if (mins(start) < mins(CAMPUS_NOW) && b.day === NOW_LABEL) return `${start} has already passed today. Pick a later time.`;
  if (b.facilityId === 'mr' && mins(end) > mins('14:00')) {
    return `Moving it to ${start} would run until ${end}, into your DBMS lab at 14:00 (Rohan and Priya too). Try “move it to ${fromMins(mins('14:00') - len)}” or a shorter slot.`;
  }
  campus.updateBooking(b.id, { start, end, people: b.people.map((p) => (p.status === 'me' ? p : { ...p, status: 'pending' })) });
  b.people.filter((p) => p.status !== 'me').forEach((p, i) => campus.later(1600 + i * 900, () => campus.setPerson(b.id, p.name, 'accepted')));
  return `Done. ${b.name} moved to ${start}–${end}. I let the others know; their replies show on the card.`;
}

export function requestCancel(bookingId: string, topic: Topic = 'rooms') {
  card(topic, { type: 'confirm', action: 'cancel', bookingId, state: 'open' });
}
export function cancelBooking(msgId: string, bookingId: string) {
  const b = campus.get().bookings.find((x) => x.id === bookingId);
  campus.updateBooking(bookingId, { status: 'Cancelled' });
  campus.updateCard(msgId, { state: 'done' } as Partial<Card>);
  if (b) say('rooms', `Cancelled ${b.name} (${b.start}–${b.end}). The slot is back for other students${b.people.length > 1 ? ', and I told the others' : ''}.`);
}

/* Seminar room: needs faculty approval */
export function requestSeminar(purpose = 'Entrepreneurship Cell demo-day practice') {
  const approvalId = uid('ap');
  campus.addApproval({
    id: approvalId,
    bookingId: '',
    approver: 'Prof. Mehta · E-Cell faculty advisor',
    message: `Dear Prof. Mehta,\n\nCould I book Seminar room B-301 on Mon 7 Dec, 16:00–18:00, for the ${purpose}? About 30 students; we need the projector.\n\nThank you,\nArjun R, B.Tech CS Semester 6`,
    status: 'Draft',
  });
  say('rooms', 'Seminar room B-301 needs faculty approval. Prof. Mehta usually replies within a day. I drafted the request:', { type: 'approval', approvalId });
}
export function sendApproval(approvalId: string) {
  const ap = campus.get().approvals.find((a) => a.id === approvalId);
  if (!ap) return;
  const id = uid('b');
  campus.addBooking({ id, facilityId: 'sc', name: 'Seminar room B-301', place: 'Academic block B', day: 'Mon 7 Dec', start: '16:00', end: '18:00', people: [{ name: 'You', status: 'me' }], status: 'Awaiting approval', approver: 'Prof. Mehta', purpose: 'E-Cell' });
  campus.updateApproval(approvalId, { status: 'Sent', bookingId: id });
  campus.later(6500, () => {
    campus.updateApproval(approvalId, { status: 'Approved' });
    campus.updateBooking(id, { status: 'Confirmed' });
    say('rooms', 'Approved ✓ Prof. Mehta approved Seminar room B-301.', { type: 'booking', bookingId: id }, 'Thu 3 Dec · 09:10');
    campus.post({
      who: 'kai',
      topic: 'rooms',
      at: 'Thu 3 Dec · 09:10',
      text: 'Want me to post this to E-Cell members?',
      card: { type: 'post', text: 'Demo-day practice · Mon 7 Dec, 16:00–18:00 · Seminar room B-301 (Academic block B). Bring your 5-minute pitch; we’ll give feedback in pairs.', state: 'open' },
    });
  });
}

/* Courts that are full */
export function notifyMe(msgId: string, facilityId: string) {
  campus.updateCard(msgId, { notify: true } as Partial<Card>);
  campus.later(6000, () => card('rooms', { type: 'opened', facilityId, start: '19:00', end: '20:00', state: 'open' }, '12:20'));
}
export function bookOpened(msgId: string, facilityId: string, start: string, end: string) {
  campus.updateCard(msgId, { state: 'booked' } as Partial<Card>);
  const id = uid('b');
  campus.addBooking({ id, facilityId, name: facilityName(facilityId), place: facilityPlace(facilityId), day: NOW_LABEL, start, end, people: [{ name: 'You', status: 'me' }], status: 'Confirmed' });
  say('rooms', 'Booked.', { type: 'booking', bookingId: id }, '12:21');
}

/* ───────────── Clubs ───────────── */

export const CLUB_PICKS = [
  { id: 'ds', club: 'Data Science Club', why: 'Meets Thu 17:00, when you’re free', worth: 'Your DBMS work and payments-app data count as a project', commitment: 'Weekly · 1.5 h', join: 'apply' as const, kai: true },
  { id: 'pc', club: 'Photography Club', why: 'Photo walks every other Sunday', worth: 'Open, no application · Meera S is a member', commitment: 'Drop-in', join: 'open' as const },
  { id: 'nss', club: 'NSS Volunteers', why: 'Weekend drives with local schools', worth: 'Counts 10 activity points a term', commitment: 'Twice a month · Sat mornings', join: 'open' as const },
];

export function startApplications(msgId: string, picked: string[]) {
  campus.updateCard(msgId, { state: 'done' } as Partial<Card>);
  picked.forEach((pid) => {
    const p = CLUB_PICKS.find((x) => x.id === pid)!;
    const existing = campus.get().apps.find((a) => a.clubId === pid);
    if (existing && existing.stage !== 'Withdrawn') return card('clubs', { type: 'application', appId: existing.id });
    const id = uid('app');
    campus.upsertApp({
      id,
      clubId: pid,
      club: p.club,
      stage: 'Draft',
      answer:
        pid === 'ds'
          ? 'I’m Arjun, a 3rd-year CS student. I’m building a small payments app and want to get better at data pipelines and model evaluation. I can make the Thursday 17:00 meets and would like to help with the inter-college datathon.'
          : `I’d like to join the ${p.club}. ${p.why}, and it fits my week.`,
      meta: p.join === 'open' ? 'Open club · joins straight away' : 'Applications reviewed within a week',
    });
    card('clubs', { type: 'application', appId: id });
  });
}

export function submitApp(appId: string) {
  const a = campus.get().apps.find((x) => x.id === appId);
  if (!a) return;
  const open = CLUB_PICKS.find((p) => p.id === a.clubId)?.join === 'open';
  campus.updateApp(appId, { stage: open ? 'Accepted' : 'Submitted', meta: open ? 'Joined today' : 'Submitted today · reply within a week' });
  if (open) return say('clubs', `You’re in the ${a.club}. Their next events will show in your clubs this week.`);
  campus.later(6000, () => {
    say('clubs', `${a.club} has invited you to an interview, Thu 3 Dec 17:30.`, { type: 'interview', appId, state: 'open', when: 'Thu 3 Dec · 17:30–17:45' }, '15:02');
  });
}
export function acceptInterview(msgId: string, appId: string, when: string) {
  campus.updateCard(msgId, { state: 'accepted', when } as Partial<Card>);
  campus.updateApp(appId, { stage: 'Interview', interview: when, meta: `Interview ${when}` });
}
export function withdrawApp(appId: string) {
  const a = campus.get().apps.find((x) => x.id === appId);
  campus.updateApp(appId, { stage: 'Withdrawn', meta: 'Withdrawn today' });
  if (a) say('clubs', `Withdrawn. I let the ${a.club} coordinators know.`);
}

/* ───────────── Events ───────────── */

export const eventOf = (id: string) => clubEvents.find((e) => e.id === id);
/** One event as a line of text (the chat shows no event card; RSVP and calendar live on the Events page). */
const eventLine = (e: (typeof clubEvents)[number]) => `${e.title} · ${myClubs.find((c) => c.id === e.clubId)?.name ?? ''} · ${e.day} ${e.date} · ${e.time} · ${e.place}${e.clash ? ` (${e.clash.toLowerCase()})` : ''}`;
export const clubName = (id: string) => myClubs.find((c) => c.id === id)?.name ?? '';
export function rsvpAll(scope: string) {
  const ev = clubEvents.filter((e) => !e.clash && !e.date.includes('Dec') && (scope === 'clubs' || scope === 'all' || e.clubId === scope));
  ev.forEach((e) => campus.setRsvp(e.id, 'going'));
  return ev.length;
}

/* ───────────── Typed messages ───────────── */

const topicOf = (l: string): Topic =>
  /play|game|badminton|basketball|football|cricket|trial|tournament|inter-?hostel|doubles|partner|racket|borrow|streak|runs?\b|5k|team for/.test(l) && !/room|seminar/.test(l)
    ? 'sports'
    : /club|application|interview|meetup|poster|withdraw/.test(l) ? 'clubs' : /room|book|court|gym|seminar|extend|move|cancel|weekly|slot|badminton|tennis|basketball|add |remove /.test(l) ? 'rooms' : /event|weekend|rsvp|workshop|tonight/.test(l) ? 'events' : 'general';

/** The one student KAI router (layout/askKai/student/router.ts) registers itself here; until then, campus only. */
type Router = (raw: string, l: string, topic: Topic) => void;
let router: Router = (_raw, l, topic) => {
  if (!campusRespond(l, topic)) say('general', 'I can book rooms and courts, handle club applications, RSVP to events and keep your week in one place.', { type: 'chips', items: ['Book a room for my team today', 'What’s my week?', 'What clubs fit me?'] });
};
export function registerRouter(fn: Router) {
  router = fn;
}
export { topicOf };

export function handle(text: string, opts: { echo?: boolean } = {}) {
  const raw = text.trim();
  if (!raw) return;
  const l = raw.toLowerCase().replace(/[’']/g, "'");
  const topic = topicOf(l);
  if (opts.echo !== false) campus.post({ who: 'me', topic, text: raw, at: NOW });
  window.setTimeout(() => router(raw, l, topic), 450);
}

const NOT = Symbol('not handled');
/** Campus jobs (rooms, courts, clubs, events, sports, “my week”). False when the message isn’t a campus job. */
export function campusRespond(l: string, topic: Topic): boolean {
  return respond(l, topic) !== NOT;
}

function respond(l: string, _topic: Topic): unknown {
  // Edits to a booking
  if (/\bextend\b|longer|until/.test(l) && parseTime(l.replace(/.*(to|until)\s+/, ''))) {
    const b = activeBooking(/gym/.test(l) ? 'gym' : undefined);
    if (!b) return say('rooms', 'You don’t have a booking to extend yet. Say “book a room for my team” to start one.');
    return say('rooms', extendBooking(b, parseTime(l.replace(/.*(to|until)\s+/, ''))!), { type: 'booking', bookingId: b.id });
  }
  if (/\b(move|reschedule|shift|push|change)\b/.test(l) && /\b(to|at)\s+\d/.test(l)) {
    const b = activeBooking(/gym/.test(l) ? 'gym' : /badminton/.test(l) ? 'badminton' : undefined);
    const t = parseTime(l.replace(/.*\b(to|at)\s+/, ''));
    if (!b || !t) return say('rooms', 'Tell me which booking and the new time, e.g. “move it to 13:00”.');
    return say('rooms', moveBooking(b, t), { type: 'booking', bookingId: b.id });
  }
  const addM = /\b(add|invite|include)\s+([a-z]+)/.exec(l);
  if (addM && !/calendar/.test(l)) {
    const who = POOL.find((n) => n.toLowerCase().startsWith(addM[2]));
    const b = activeBooking('room');
    if (!who) return say('rooms', `I can’t find “${addM[2]}” in your team or clubs. Try a first name like Kabir or Meera.`);
    if (!b) return say('rooms', `You don’t have a room booked yet. Say “book a room for my team” and I’ll include ${who}.`);
    if (b.people.some((p) => p.name === who)) return say('rooms', `${who} is already on ${b.name}.`, { type: 'booking', bookingId: b.id });
    campus.setPerson(b.id, who, 'pending');
    campus.later(2500, () => campus.setPerson(b.id, who, 'accepted'));
    return say('rooms', `Added ${who} and sent an invite.`, { type: 'booking', bookingId: b.id });
  }
  const rmM = /\b(remove|drop|without)\s+([a-z]+)/.exec(l);
  if (rmM) {
    const b = activeBooking('room');
    const who = b?.people.find((p) => p.name.toLowerCase().startsWith(rmM[2]));
    if (!b || !who) return say('rooms', 'I couldn’t find that person on your booking.');
    campus.updateBooking(b.id, { people: b.people.filter((p) => p !== who) });
    return say('rooms', `Removed ${who.name} and let them know.`, { type: 'booking', bookingId: b.id });
  }
  if (/\bcancel\b/.test(l)) {
    const hint = /gym/.test(l) ? 'gym' : /seminar|b-?301/.test(l) ? 'seminar' : /badminton/.test(l) ? 'badminton' : /basketball/.test(l) ? 'basketball' : /room|204/.test(l) ? 'room' : undefined;
    const b = activeBooking(hint);
    if (!b) return say('rooms', 'You don’t have a booking to cancel.');
    return requestCancel(b.id);
  }
  if (/weekly|every week|each week|recurring|repeat/.test(l)) {
    const b = activeBooking('room');
    if (!b) return say('rooms', 'Book the room first, then I can make it weekly.');
    campus.updateBooking(b.id, { weekly: true });
    return say('rooms', `Done. ${b.name} is booked every Wednesday ${b.start}–${b.end} until the end of term, skipping end-sems (27 Jan to 5 Feb).`, { type: 'booking', bookingId: b.id });
  }

  // Sports: find a game, fill a team, tournaments, trials, equipment, progress
  if (sportsRespond(l)) return;

  // Bookings
  if (/seminar|b-?301|big room|for (the )?e-?cell/.test(l)) return requestSeminar();
  if (/basketball/.test(l)) return say('rooms', 'The basketball court is full today.', { type: 'alternatives', facilityId: 'bc' });
  const sport = /badminton/.test(l) ? 'bd' : /tennis/.test(l) ? 'tc' : /\bgym\b|fitness/.test(l) ? 'gy' : /track|run(ning)? track/.test(l) ? 'tr' : null;
  if (sport && /book|play|slot|court|free|when/.test(l)) {
    return say('rooms', `${facilityName(sport)}: pick a slot. These fit your timetable.`, { type: 'proposal', facilityId: sport, people: [], state: 'open', slot: slotsFor(sport)[0]?.label });
  }
  if (/(room|space|place)\b.*(team|group|project|meet|study|today|for \d|for (two|three|four|five))|(team|group).*(room|space)|meeting room|room 204|need a room|book a room/.test(l)) {
    // Use the time the student asked for, if any (“a room for 4 at 3pm”)
    const asked = /\bat\s+(\d{1,2}(?::\d{2})?\s*(?:am|pm)?)/.exec(l);
    const t = asked ? parseTime(asked[1]) : null;
    if (t) {
      const end = fromMins(mins(t) + 60);
      const extra = { start: t, end };
      const busy = slotBusy(t, end);
      const text = mins(t) < mins(CAMPUS_NOW)
        ? `${t} has already passed today. Room 204 is free 12:00–14:00, when all 4 of you are free:`
        : busy.length
          ? `At ${t}–${end} ${busy.join(', ').replace('You', 'you')} ${busy.length === 1 ? 'is' : 'are'} in the DBMS lab. Room 204 is free then; 16:00–17:00 works for all 4 of you:`
          : `Room 204 is free ${t}–${end}, and all 4 of you are free then:`;
      return say('rooms', text, { type: 'proposal', facilityId: 'mr', slot: mins(t) < mins(CAMPUS_NOW) ? '12:00–14:00' : `${t}–${end}`, people: [...TEAM], state: 'open', extra } as Card);
    }
    return say('rooms', 'Room 204 is free 12:00–14:00 today, and all 4 of you are free then. Pick a time:', { type: 'proposal', facilityId: 'mr', slot: '12:00–14:00', people: [...TEAM], state: 'open' });
  }

  // Clubs
  if (/withdraw/.test(l)) {
    const a = campus.get().apps.find((x) => x.stage === 'Submitted' || x.stage === 'Interview' || x.stage === 'Draft');
    if (!a) return say('clubs', 'You don’t have an application to withdraw.');
    return say('clubs', 'Here’s the application. Withdraw from the card when you’re sure.', { type: 'application', appId: a.id, confirmWithdraw: true });
  }
  if (/club.*(fit|for me|suggest|recommend|should|join|new)|find.*club|which club|clubs? (that )?(fit|suit)/.test(l)) {
    return say('clubs', 'These fit your week and what you’re building. Pick any:', { type: 'options', picked: CLUB_PICKS.filter((p) => p.kai).map((p) => p.id), state: 'open' });
  }
  if (/rsvp|count me in|i'?ll go|sign me up/.test(l)) {
    if (/all|everything|every/.test(l)) {
      const n = rsvpAll('clubs');
      return say('events', `Done. You’re going to ${n} club events this week. I left the Sunset 5K as Interested: it overlaps something on your calendar.`, { type: 'summary', scope: 'clubs' });
    }
    const e = clubEvents.find((x) => (/thu|meetup|design/.test(l) && x.id === 'meet') || (/fri|build night|robotics/.test(l) && x.id === 'build') || (/workshop|tonight|ai/.test(l) && x.id === 'ai') || (/5k|run/.test(l) && x.id === '5k') || (/yoga|monday/.test(l) && x.id === 'yoga'));
    if (!e) return say('events', 'Which event? Here’s what’s coming up:', { type: 'summary', scope: 'clubs' });
    campus.setRsvp(e.id, 'going');
    return say('events', `You’re going: ${e.title}, ${e.day} ${e.date}, ${e.time}, ${e.place}.${e.clash ? ` Heads-up: ${e.clash.toLowerCase()}.` : ''}`);
  }
  if (/(club|clubs).*(week|happening|going on|upcoming|this week|what'?s on)|happening in my clubs|my clubs/.test(l)) {
    return say('clubs', 'This week in your clubs:', { type: 'summary', scope: 'clubs' });
  }
  if (/my week|what'?s (on )?(my|this) week\b|what do i have|my schedule|my stuff|what'?s mine|plan my week/.test(l)) {
    return say('general', 'Your week: bookings, club events, tasks and anything waiting on someone.', { type: 'summary', scope: 'all' });
  }
  if (/event|weekend|what'?s on|tonight|workshop|hackathon/.test(l)) {
    const ids = /weekend|saturday|sunday/.test(l) ? ['build', '5k'] : ['ai', 'build', '5k'];
    const list = ids.map(eventOf).filter((e): e is NonNullable<typeof e> => !!e);
    return say('events', `${/weekend/.test(l) ? 'This weekend' : 'Coming up'}:\n${list.map((e) => `• ${eventLine(e)}`).join('\n')}`);
  }
  if (/task|poster|to.?do/.test(l)) {
    const t = clubTasks;
    return say('clubs', `${t.length} club tasks: ${t.map((x) => `${x.title} (due ${x.due})`).join('; ')}.`, { type: 'summary', scope: 'clubs' });
  }

  return NOT;
}

/** Open the chat about one item from a page (“Ask KAI about this”). */
export function about(key: string) {
  const [kind, id] = key.split(':');
  if (kind === 'facility') {
    const f = facility(id);
    if (!f) return;
    campus.post({ who: 'me', topic: 'rooms', text: `About ${f.title}`, at: NOW });
    if (f.approval) return requestSeminar('event');
    if (f.full) return say('rooms', `${f.title} is full today.`, { type: 'alternatives', facilityId: id });
    return say('rooms', `${f.title} · ${f.org}. Pick a slot:`, { type: 'proposal', facilityId: id, slot: slotsFor(id)[id === 'mr' ? 2 : 0]?.label, people: id === 'mr' ? [...TEAM] : [], state: 'open' });
  }
  if (kind === 'event') {
    const e = eventOf(id);
    if (!e) return;
    campus.post({ who: 'me', topic: 'events', text: `About ${e.title}`, at: NOW });
    return say('events', eventLine(e));
  }
  if (kind === 'myclub') {
    const c = myClubs.find((x) => x.id === id);
    if (!c) return;
    campus.post({ who: 'me', topic: 'clubs', text: `About ${c.name}`, at: NOW });
    return say('clubs', `${c.name} · ${c.role}. ${c.commitment}.`, { type: 'summary', scope: id });
  }
  if (kind === 'club') {
    campus.post({ who: 'me', topic: 'clubs', text: `About ${CLUB_PICKS.find((p) => p.id === id)?.club ?? 'this club'}`, at: NOW });
    return startApplicationFor(id);
  }
  if (kind === 'game') {
    const x = session(id);
    if (!x) return;
    campus.post({ who: 'me', topic: 'sports', text: `About ${x.title}`, at: NOW });
    if (x.id === 'doubles') return say('sports', 'Rohan and Kabir play badminton and are free Fri 19:00. Invite them, or post it to the Badminton Club as “1 spot open”.', { type: 'game', sessionId: 'doubles' });
    return card('sports', { type: 'game', sessionId: id });
  }
  if (kind === 'tournament') {
    const t = tournament(id);
    if (!t) return;
    campus.post({ who: 'me', topic: 'sports', text: `About ${t.title}`, at: NOW });
    if (id === 'ib') return void sportsRespond('inter-hostel badminton');
    if (id === 'if') return void sportsRespond('register a team for inter-hostel football');
    return void sportsRespond('cricket trials');
  }
  if (kind === 'equipment') {
    campus.post({ who: 'me', topic: 'sports', text: `Borrow ${item(id)?.item.toLowerCase() ?? 'equipment'}`, at: NOW });
    return card('sports', { type: 'equipment', itemId: id, state: 'open' });
  }
  if (kind === 'booking') {
    const b = campus.get().bookings.find((x) => x.id === id);
    if (b) return say('rooms', `${b.name} · ${timeRange(b)}.`, { type: 'booking', bookingId: b.id });
  }
}

function startApplicationFor(clubId: string) {
  if (CLUB_PICKS.some((p) => p.id === clubId)) {
    const msg = campus.post({ who: 'kai', topic: 'clubs', at: NOW, card: { type: 'options', picked: [clubId], state: 'done' } });
    return startApplications(msg, [clubId]);
  }
  say('clubs', 'Here’s what I know about that club. Ask me anything, or say “what clubs fit me?”.');
}

/** First message in a new thread. */
export function greet() {
  const s = campus.get();
  const next = s.bookings.filter(live)[0];
  say('general', `Hi Arjun. I can book rooms and courts, handle club applications and events, and keep your week in one place.${next ? ` Next up: ${next.name}, ${next.start}–${next.end} today.` : ''}`, { type: 'chips', items: ['Book a room for my team today', 'What’s my week?', 'What clubs fit me?', 'What’s happening in my clubs this week?'] });
}


/* ───────────── Sports ───────────── */

export const session = (id: string) => sportSessions.find((x) => x.id === id);
export const tournament = (id: string) => tournaments.find((x) => x.id === id);
export const item = (id: string) => equipment.find((x) => x.id === id);

/** One-tap: join a club session or pickup game (Going). Interested stays a separate state. */
export function joinSession(sessionId: string) {
  const x = session(sessionId);
  campus.setPlay(sessionId, 'going');
  if (!x) return;
  if (x.sport === 'Badminton') {
    campus.post({ who: 'kai', topic: 'sports', at: NOW, text: `You’re in: ${x.when}, ${x.place}. Want me to borrow a racket from the sports office?`, card: { type: 'equipment', itemId: 'racket', state: 'open' } });
  } else if (x.id === '5k') {
    say('sports', `You’re going. ${x.calendarClash ? 'It overlaps something on your calendar, so you’d need to leave by 18:15.' : ''}`);
    campus.later(7000, () => say('sports', 'Your Sunset 5K moves to the indoor track because of rain. Same time, 17:00.', { type: 'game', sessionId: '5k' }, 'Sat 5 Dec · 14:30'));
  } else {
    say('sports', `You’re in: ${x.when}, ${x.place}.`);
  }
}

export function borrowItem(msgId: string, itemId: string, when: string) {
  const it = item(itemId);
  if (!it) return;
  campus.borrow({ id: uid('eq'), item: it.item, from: it.from, when, returnBy: it.returnBy });
  campus.updateCard(msgId, { state: 'borrowed' } as Partial<Card>);
}

/** Invite people to fill a game (messages them, so the card asks first). */
export function inviteToGame(msgId: string, sessionId: string, names: string[]) {
  campus.updateCard(msgId, { inviting: names } as Partial<Card>);
  const [first, ...rest] = names;
  campus.later(4200, () => {
    const filled = campus.get().fills[sessionId] ?? [];
    if (first && !filled.includes(first)) campus.setFill(sessionId, [...filled, first]);
    const x = session(sessionId);
    say('sports', `${first.split(' ')[0]}’s in. All ${x?.spots ?? 4} spots filled ✓${rest.length ? ` I told ${rest.join(' and ')} the game is full.` : ''}`, { type: 'game', sessionId }, '13:05');
  });
}
export function postSpot(msgId: string, sessionId: string) {
  campus.updateCard(msgId, { posted: true } as Partial<Card>);
  campus.later(5000, () => {
    const filled = campus.get().fills[sessionId] ?? [];
    if (filled.length < 4) {
      campus.setFill(sessionId, [...filled, 'Ananya D']);
      say('sports', 'Ananya D from the Badminton Club took the open spot. All 4 filled ✓', { type: 'game', sessionId }, '13:40');
    }
  });
}

/* Tournaments */
export function requestLateEntry() {
  const id = uid('ap');
  campus.addApproval({
    id,
    bookingId: '',
    kind: 'late-entry',
    title: 'Late entry · Inter-hostel badminton',
    approver: 'Sports office · Mr. Sandeep (sports officer)',
    message: 'Hello Mr. Sandeep,\n\nI missed the sign-up deadline for inter-hostel badminton (Sat 5 Dec). Could I still enter singles for Block C if there’s a spot?\n\nThank you,\nArjun R, Block C, Room 214',
    status: 'Draft',
  });
  return id;
}
export function sendLateEntry(approvalId: string) {
  campus.updateApproval(approvalId, { status: 'Sent' });
  campus.later(6000, () => {
    campus.updateApproval(approvalId, { status: 'Approved' });
    campus.setPlay('ib', 'registered');
    say('sports', 'The sports office added you to singles for Block C ✓ First match Sat 5 Dec, 09:00, Hall A.', { type: 'tournament', tournamentId: 'ib' }, '16:20');
  });
}

export function startTeam(tournamentId: string) {
  const t = tournament(tournamentId);
  if (!t) return;
  const existing = campus.get().teams.find((x) => x.tournamentId === tournamentId);
  if (existing) return card('sports', { type: 'team', teamId: existing.id });
  const id = uid('team');
  campus.addTeam({ id, tournamentId, name: 'Block C', size: t.teamSize ?? 5, captain: 'You', roster: [{ name: 'You', status: 'me' }, { name: 'Rohan M', status: 'accepted' }], status: 'Draft' });
  card('sports', { type: 'team', teamId: id });
}
export function inviteToTeam(teamId: string, names: string[]) {
  campus.updateTeam(teamId, (t) => ({ roster: [...t.roster, ...names.filter((n) => !t.roster.some((r) => r.name === n)).map((n) => ({ name: n, status: 'pending' as const }))] }));
  names.forEach((n, i) =>
    campus.later(2200 + i * 1300, () =>
      campus.updateTeam(teamId, (t) => ({ roster: t.roster.map((r) => (r.name === n ? { ...r, status: n === 'Meera S' ? 'declined' : 'accepted' } : r)) })),
    ),
  );
}
export function registerTeam(teamId: string) {
  campus.updateTeam(teamId, { status: 'Registered' });
  const t = campus.get().teams.find((x) => x.id === teamId);
  campus.setPlay(t?.tournamentId ?? '', 'registered');
  say('sports', `${t?.name ?? 'Your team'} is registered ✓ I’ll post fixtures here when the sports office publishes them, and remind everyone the day before.`);
}

export const PLAYERS = ['Rohan M', 'Kabir S', 'Meera S', 'Aditya P', 'Dev R', 'Sahil K', 'Priya N'];

function sportsRespond(l: string): boolean {
  // Join a session that was just suggested
  if (/join (the )?(session|club session|game|it)/.test(l)) {
    joinSession(/football|five/.test(l) ? 'football' : /basket/.test(l) ? 'bb-scrim' : 'bd-club');
    return true;
  }
  // Fill a team
  if (/(need|looking for|find)( me)? (a |one )?(4th|fourth|partner|player|one more|someone|people)|doubles/.test(l)) {
    say('sports', 'Rohan and Kabir play badminton and are free Fri 19:00. Invite them, or I can post it to the Badminton Club as “1 spot open”.', { type: 'game', sessionId: 'doubles' });
    return true;
  }
  // Tournaments
  if (/tournament|inter-?hostel|register (a |my |our )?team|sign.?up|team for/.test(l)) {
    if (/football|five|5-a-side/.test(l) || (/team/.test(l) && !/badminton/.test(l))) {
      say('sports', 'Inter-hostel five-a-side football is on Sat 19 Dec, after end-sems. Sign-ups close Mon 7 Dec. Let’s build your team:', { type: 'tournament', tournamentId: 'if' });
      startTeam('if');
      return true;
    }
    say('sports', 'Inter-hostel badminton sign-ups closed yesterday (Tue 1 Dec). I can ask the sports office for late entry, and I’ll remind you 3 days before the next one closes.', { type: 'tournament', tournamentId: 'ib' });
    const id = requestLateEntry();
    card('sports', { type: 'approval', approvalId: id });
    return true;
  }
  if (/trial|cricket|nets/.test(l)) {
    say('sports', 'Cricket trials open on Tue 5 Jan, 07:00. Want me to add nets practice on Saturdays at 07:00 until then?', { type: 'tournament', tournamentId: 'ct' });
    return true;
  }
  if (/borrow|racket|shuttle|equipment|yoga mat|\bmat\b|\bball\b/.test(l)) {
    const id = /football|\bball\b/.test(l) ? 'football' : /mat|yoga/.test(l) ? 'mat' : 'racket';
    card('sports', { type: 'equipment', itemId: id, state: 'open' });
    return true;
  }
  if (/streak|progress|how many runs|my runs|runs this|(5k|running|run|sports|club) certificate|sports credit|matches played|my stats/.test(l)) {
    say('sports', 'That’s 4 runs this month 🔥 One more for the 5K Running Club certificate.', { type: 'progress' });
    return true;
  }
  // Find a game (not just a court)
  const free = /free at (\d{1,2}(?::\d{2})?)|put me in something|something to play|anything to play/.exec(l);
  if (free) {
    const t = free[1] ? parseTime(free[1]) : '17:00';
    const hits = sportSessions.filter((x) => !x.calendarClash && Math.abs(mins(x.start) - mins(t ?? '17:00')) <= 60 && !(x.spots && (campus.get().fills[x.id]?.length ?? 0) >= x.spots));
    say('sports', hits.length ? `Here’s what’s running around ${t}. One tap to join:` : `Nothing is running around ${t}. The badminton court is free Thu 19:00 if you want to book one.`);
    hits.slice(0, 3).forEach((x) => card('sports', { type: 'game', sessionId: x.id }));
    return true;
  }
  if (/badminton/.test(l) && !/\b(book|court)\b/.test(l) && /play|game|tonight|tomorrow|evening|thursday|thu\b|want/.test(l)) {
    say('sports', 'The Badminton Club plays Thu 17:00 in Hall A, and you’re free then. Join the session, so you don’t need a booking:', { type: 'game', sessionId: 'bd-club' });
    say('sports', 'Or book a court with friends: next free is Thu 19:00, after the club session.', { type: 'proposal', facilityId: 'bd', slot: slotsFor('bd')[0]?.label, people: ['Rohan M', 'Kabir S'], state: 'open' });
    return true;
  }
  if (/basketball/.test(l) && /play|game|join|scrimmage/.test(l)) {
    say('sports', 'The basketball court is full today, but the Sports & Wellness scrimmage is Thu 18:00 and you’re a member:', { type: 'game', sessionId: 'bb-scrim' });
    card('sports', { type: 'alternatives', facilityId: 'bc' });
    return true;
  }
  if (/football|five-a-side|pickup/.test(l)) {
    card('sports', { type: 'game', sessionId: 'football' });
    return true;
  }
  if (/5k|run(ning)?\b/.test(l) && /going|join|rsvp|sign|run/.test(l) && !/track/.test(l)) {
    card('sports', { type: 'game', sessionId: '5k' });
    return true;
  }
  return false;
}

/** First messages when the chat opens from Sports: KAI posts first. */
export function greetSports() {
  say('sports', 'Cricket trials open on 5 Jan. Want me to add nets practice on Saturdays?', { type: 'tournament', tournamentId: 'ct' });
  say('sports', 'That’s 4 runs this month 🔥 One more for the 5K Running Club certificate.', { type: 'progress' });
  say('sports', 'What would you like to play?', { type: 'chips', items: ['Want to play badminton tomorrow evening', 'Need a 4th for doubles Friday', 'Register a team for inter-hostel football', 'I’m free at 17:00, put me in something'] });
}
