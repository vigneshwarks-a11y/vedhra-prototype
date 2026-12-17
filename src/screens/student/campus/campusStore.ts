import { useSyncExternalStore } from 'react';
import { clubEvents, seedApplications } from '@/data/student/clubs.sample';
import { CAMPUS_TODAY, sportSessions } from '@/data/student/campus.sample';

/**
 * Campus life · one store for the KAI campus chat and the pages (Facility Booking, Club Activity), so booking cards,
 * the pinned strip, “Yours” and the pages always agree. Sample “now” is Wed 2 Dec 2026, 10:40 (CAMPUS_TODAY).
 * KAI’s later messages (accepts, approvals, invites) are simulated with timers and stamped with their own time.
 */

/** Campus subtopics (clubs, rooms, events, sports) group under Campus in the KAI thread filter. */
export type Topic = 'clubs' | 'rooms' | 'events' | 'sports' | 'academics' | 'career' | 'money' | 'requests' | 'campus' | 'general';
export type Level = 'L0' | 'L1' | 'L2' | 'L3';
export type Watch = { id: string; label: string; kind: 'status' | 'time' | 'match' | 'threshold'; until?: string; created: string; topic: Topic; stopped?: boolean };
export type Ticket = { id: string; title: string; room: string; visit: string; status: 'Raised' | 'Visit booked' | 'Fixed'; team: string };
export type Rsvp = 'going' | 'interested' | 'registered' | 'no';
export type PersonStatus = 'me' | 'accepted' | 'pending' | 'declined';
export type Person = { name: string; status: PersonStatus };
export type BookingStatus = 'Confirmed' | 'Awaiting approval' | 'Waitlisted' | 'Cancelled';
export type Booking = {
  id: string;
  facilityId: string;
  name: string;
  place: string;
  /** "Today · Wed 25 Nov" or "Mon 30 Nov" */
  day: string;
  start: string;
  end: string;
  people: Person[];
  status: BookingStatus;
  weekly?: boolean;
  approver?: string;
  purpose?: string;
  calendar?: boolean;
};
export type AppStage = 'Draft' | 'Submitted' | 'Interview' | 'Accepted' | 'Waitlisted' | 'Withdrawn';
export type Application = { id: string; clubId: string; club: string; stage: AppStage; answer: string; interview?: string; meta?: string };
export type Approval = { id: string; bookingId: string; approver: string; message: string; status: 'Draft' | 'Sent' | 'Approved'; kind?: 'room' | 'late-entry'; title?: string };
export type Team = { id: string; tournamentId: string; name: string; size: number; captain: string; roster: Person[]; status: 'Draft' | 'Registered' };
export type Borrowed = { id: string; item: string; from: string; when: string; returnBy: string; returned?: boolean };

export type Card =
  | { type: 'proposal'; facilityId: string; slot?: string; people: string[]; state: 'open' | 'booked' | 'dismissed'; bookingId?: string; extra?: { start: string; end: string } }
  | { type: 'booking'; bookingId: string }
  | { type: 'approval'; approvalId: string; editing?: boolean }
  | { type: 'application'; appId: string; editing?: boolean; confirmWithdraw?: boolean }
  | { type: 'interview'; appId: string; state: 'open' | 'accepted' | 'picking' | 'moved'; when?: string }
  | { type: 'event'; eventId: string; volunteered?: boolean; directions?: boolean }
  | { type: 'summary'; scope: 'clubs' | 'all' | string }
  | { type: 'alternatives'; facilityId: string; notify?: boolean }
  | { type: 'options'; picked: string[]; state: 'open' | 'done' }
  | { type: 'confirm'; action: 'cancel'; bookingId: string; state: 'open' | 'done' | 'kept' }
  | { type: 'post'; text: string; state: 'open' | 'sent' | 'skipped' }
  | { type: 'opened'; facilityId: string; start: string; end: string; state: 'open' | 'booked' | 'skipped' }
  | { type: 'chips'; items: string[]; stacked?: boolean }
  | { type: 'game'; sessionId: string; inviting?: string[]; posted?: boolean }
  | { type: 'team'; teamId: string }
  | { type: 'equipment'; itemId: string; state: 'open' | 'borrowed' | 'skipped' }
  | { type: 'progress' }
  | { type: 'tournament'; tournamentId: string }
  /** A registered KAI action (layout/askKai/student/actions.ts): preview, confirm by level, then the result */
  | { type: 'action'; actionId: string; slots: Record<string, string>; state: 'open' | 'editing' | 'done' | 'cancelled' | 'undone'; body?: string; note?: string }
  | { type: 'menu'; day: 'today' | 'tomorrow' | 'week'; meal?: string }
  | { type: 'whatif'; day: string }
  | { type: 'watch'; watchId: string }
  | { type: 'ticket'; ticketId: string }
  | { type: 'money' }
  | { type: 'answer'; parts: { label: string; text: string }[] };

/** Reply anatomy (§4.3): answer line · card · source line · at most 3 next-step chips */
export type Msg = { id: string; who: 'kai' | 'me'; topic: Topic; at: string; text?: string; card?: Card; source?: string; chips?: string[]; watchId?: string; /** A “what can KAI do here” menu: shows every chip, not just 3 */ menu?: boolean };

type State = {
  bookings: Booking[];
  rsvp: Record<string, Rsvp | undefined>;
  /** Sports sessions and pickup games: Interested, Going and Registered stay separate */
  play: Record<string, Rsvp | undefined>;
  fills: Record<string, string[]>;
  teams: Team[];
  borrowed: Borrowed[];
  watches: Watch[];
  tickets: Ticket[];
  calendar: Record<string, boolean>;
  apps: Application[];
  approvals: Approval[];
  thread: Msg[];
  /** Separate chats (Ask KAI › Chat history). `thread` is the open chat; `curId` its id once saved. */
  chats: SavedChat[];
  curId: string | null;
  curWhere: string;
};

/** One saved Ask KAI conversation. */
export type SavedChat = { id: string; title: string; where: string; at: number; thread: Msg[] };
const MAX_CHATS = 30;
/** Id of the open, not-yet-saved chat in Chat history */
export const OPEN_CHAT = 'open';

const KEY = 'vedhra.student.kai.v3';
export const NOW_LABEL = `Today · ${CAMPUS_TODAY}`;

const seed = (): State => ({
  bookings: [{ id: 'b-gym', facilityId: 'gy', name: 'Fitness gym', place: 'Wellness centre, level 1', day: NOW_LABEL, start: '18:00', end: '19:00', people: [{ name: 'You', status: 'me' }], status: 'Confirmed' }],
  rsvp: Object.fromEntries(clubEvents.map((e) => [e.id, e.rsvp])),
  calendar: {},
  play: Object.fromEntries(sportSessions.map((x) => [x.id, x.mine])),
  fills: { doubles: ['You', 'Meera S', 'Priya N'] },
  teams: [],
  borrowed: [],
  watches: [],
  tickets: [],
  apps: seedApplications.map((a) => ({ id: a.id, clubId: a.id, club: a.club, stage: a.status === 'Interview' ? 'Interview' : a.status === 'Waitlisted' ? 'Waitlisted' : 'Submitted', answer: '', meta: a.meta, interview: a.status === 'Interview' ? 'Fri 4 Dec · 17:00–17:10' : undefined })),
  approvals: [],
  thread: [],
  chats: [],
  curId: null,
  curWhere: '',
});

const load = (): State => {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) return { ...seed(), ...(JSON.parse(raw) as Partial<State>) };
  } catch {
    /* storage unavailable */
  }
  return seed();
};

let state: State = load();
const listeners = new Set<() => void>();
const emit = () => {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage full or unavailable */
  }
  listeners.forEach((l) => l());
};
const set = (patch: Partial<State> | ((s: State) => Partial<State>)) => {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  emit();
};

export function useCampus<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    (l) => (listeners.add(l), () => listeners.delete(l)),
    () => sel(state),
  );
}

let seq = 0;
export const uid = (p: string) => `${p}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

/** Saves the open chat into `chats` (only once the student has asked something). */
function archive(s: State): Partial<State> {
  const first = s.thread.find((m) => m.who === 'me');
  if (!first) return {};
  const id = s.curId ?? uid('chat');
  const prev = s.chats.find((c) => c.id === id);
  const chat: SavedChat = { id, title: (first.text ?? 'Chat').slice(0, 60), where: s.curWhere || prev?.where || 'Ask KAI', at: prev && prev.thread.length === s.thread.length ? prev.at : Date.now(), thread: s.thread };
  return { chats: [chat, ...s.chats.filter((c) => c.id !== id)].slice(0, MAX_CHATS), curId: id };
}

/** “KAI finished something” events (an action card done, a booking made, a request raised): the bell listens. */
export type DoneEvent = { kind: 'action'; card: Extract<Card, { type: 'action' }> } | { kind: 'booking'; booking: Booking } | { kind: 'ticket'; ticket: Ticket };
const doneListeners = new Set<(e: DoneEvent) => void>();
const announce = (e: DoneEvent) => doneListeners.forEach((l) => l(e));

export const campus = {
  get: () => state,
  onDone(l: (e: DoneEvent) => void) {
    doneListeners.add(l);
    return () => {
      doneListeners.delete(l);
    };
  },
  /* thread */
  post(m: Omit<Msg, 'id' | 'at'> & { at?: string }) {
    const msg: Msg = { id: uid('m'), at: m.at ?? 'Now', ...m };
    set((s) => ({ thread: [...s.thread, msg] }));
    if (msg.card?.type === 'action' && msg.card.state === 'done') announce({ kind: 'action', card: msg.card });
    return msg.id;
  },
  updateCard(id: string, patch: Partial<Card>) {
    const before = state.thread.find((m) => m.id === id)?.card;
    set((s) => ({ thread: s.thread.map((m) => (m.id === id && m.card ? { ...m, card: { ...m.card, ...patch } as Card } : m)) }));
    const after = state.thread.find((m) => m.id === id)?.card;
    if (after?.type === 'action' && after.state === 'done' && before?.type === 'action' && before.state !== 'done') announce({ kind: 'action', card: after });
  },
  clearThread() {
    set({ thread: [] });
  },
  /** Start a separate chat: the open one (if you asked anything) is kept in Chat history. */
  newChat(where: string) {
    set((s) => ({ ...archive(s), thread: [], curId: null, curWhere: where }));
  },
  /** Reopen a chat from history; the open one is saved first. */
  openChat(id: string) {
    set((s) => {
      const chats = archive(s).chats ?? s.chats;
      const c = chats.find((x) => x.id === id);
      return c ? { chats, thread: c.thread, curId: c.id, curWhere: c.where } : {};
    });
  },
  deleteChat(id: string) {
    set((s) => (s.curId === id ? { chats: s.chats.filter((c) => c.id !== id), thread: [], curId: null } : { chats: s.chats.filter((c) => c.id !== id) }));
  },
  /** All chats for Chat history, newest first, with the open one included. */
  history(): SavedChat[] {
    const s = state;
    // The open chat isn't saved until you switch away; show it under a fixed id so the list stays stable
    const cur = archive(s.curId ? s : { ...s, curId: OPEN_CHAT }).chats;
    return (cur ?? s.chats).filter((c) => c.thread.some((m) => m.who === 'me'));
  },
  /* bookings */
  addBooking(b: Booking) {
    set((s) => ({ bookings: [...s.bookings, b] }));
    announce({ kind: 'booking', booking: b });
  },
  updateBooking(id: string, patch: Partial<Booking> | ((b: Booking) => Partial<Booking>)) {
    set((s) => ({ bookings: s.bookings.map((b) => (b.id === id ? { ...b, ...(typeof patch === 'function' ? patch(b) : patch) } : b)) }));
  },
  setPerson(bookingId: string, name: string, status: PersonStatus) {
    campus.updateBooking(bookingId, (b) => ({ people: b.people.some((p) => p.name === name) ? b.people.map((p) => (p.name === name ? { ...p, status } : p)) : [...b.people, { name, status }] }));
  },
  /* events */
  setPlay(id: string, v: Rsvp | undefined) {
    set((s) => ({ play: { ...s.play, [id]: v } }));
  },
  setFill(id: string, names: string[]) {
    set((s) => ({ fills: { ...s.fills, [id]: names } }));
  },
  addTeam(t: Team) {
    set((s) => ({ teams: [...s.teams, t] }));
  },
  updateTeam(id: string, patch: Partial<Team> | ((t: Team) => Partial<Team>)) {
    set((s) => ({ teams: s.teams.map((t) => (t.id === id ? { ...t, ...(typeof patch === 'function' ? patch(t) : patch) } : t)) }));
  },
  addWatch(w: Watch) {
    set((s) => ({ watches: [...s.watches.filter((x) => x.id !== w.id), w] }));
  },
  stopWatch(id: string) {
    set((s) => ({ watches: s.watches.map((x) => (x.id === id ? { ...x, stopped: true } : x)) }));
  },
  addTicket(t: Ticket) {
    set((s) => ({ tickets: [...s.tickets, t] }));
    announce({ kind: 'ticket', ticket: t });
  },
  updateTicket(id: string, patch: Partial<Ticket>) {
    set((s) => ({ tickets: s.tickets.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  },
  borrow(b: Borrowed) {
    set((s) => ({ borrowed: [...s.borrowed, b] }));
  },
  setRsvp(id: string, v: Rsvp | undefined) {
    set((s) => ({ rsvp: { ...s.rsvp, [id]: v } }));
  },
  setCalendar(id: string, v: boolean) {
    set((s) => ({ calendar: { ...s.calendar, [id]: v } }));
  },
  /* applications and approvals */
  upsertApp(a: Application) {
    set((s) => ({ apps: s.apps.some((x) => x.id === a.id) ? s.apps.map((x) => (x.id === a.id ? a : x)) : [a, ...s.apps] }));
  },
  updateApp(id: string, patch: Partial<Application>) {
    set((s) => ({ apps: s.apps.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  },
  addApproval(a: Approval) {
    set((s) => ({ approvals: [...s.approvals, a] }));
  },
  updateApproval(id: string, patch: Partial<Approval>) {
    set((s) => ({ approvals: s.approvals.map((x) => (x.id === id ? { ...x, ...patch } : x)) }));
  },
  /** KAI posts first, later: simulated with a timer (keeps running while the student moves between pages). */
  later(ms: number, fn: () => void) {
    window.setTimeout(fn, ms);
  },
};

export const live = (b: Booking) => b.status !== 'Cancelled';
export const timeRange = (b: Pick<Booking, 'day' | 'start' | 'end'>) => `${b.day} · ${b.start}–${b.end}`;
