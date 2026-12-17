import { adminRoleNow, subscribeAdminRole } from '@/screens/admin/adminRole';
import { supportTeams } from '@/screens/admin/roleAccess';
import { useSyncExternalStore } from 'react';
import * as FD from '@/data/supportRequests.sample';
import * as SD from '@/data/student/supportRequests.sample';
import { CLOCK, dayLabelOf, parseDay } from '@/data/supportHandover.sample';
import { supportStore as fStore } from '@/screens/faculty/workplace/support/store';
import { supportStore as sStore } from '@/screens/student/support/kit/store';
import {
  ADMIN_TEAMS, ME, OTHERS, PERSONAS, PERSONA_META, SAMPLE_TICKETS, STAFF, toAdminTeam,
  type AdminTeam, type AdminTeamId, type AiTriage, type Origin, type Portal, type Priority, type Requester, type SampleTicket, type SeedMeta, type Tone,
} from '@/data/admin/serviceDesk.sample';

/**
 * Admin Service desk store. One queue over three sources:
 *  - the Faculty portal’s live requests (Dr. Mallika K) and the Student portal’s (Arjun R), from their own stores,
 *  - sample requests from other faculty and students (admin-only).
 * Admin fields (priority, owner, KAI triage, how each reply was written, the log) sit beside each request.
 * Replies, approvals and status changes write back to the source store, so the requester sees them on their
 * Service & Support page. Requests KAI closed on its own never become tickets.
 */

export type AnyCase = FD.SupportCase | SD.SupportCase;
type AnyItem = AnyCase['thread'][number];
export type Source = 'faculty' | 'student' | 'sample';

const M = 60_000;
const H = 60 * M;
const TODAYS: Record<Portal, string> = { faculty: FD.TODAY, student: SD.TODAY };
const PTEAMS: Record<Portal, Record<string, { name: string }>> = { faculty: FD.TEAMS, student: SD.TEAMS };
const PTYPES: Record<Portal, Record<string, { label: string; team: string }>> = { faculty: FD.TYPES, student: SD.TYPES };

/** The portal’s fixed “now” (its TODAY at the handover clock) */
const portalNow = (p: Portal) => {
  const d = parseDay(TODAYS[p]);
  d.setHours(Number(CLOCK.slice(0, 2)), Number(CLOCK.slice(3, 5)), 0, 0);
  return d.getTime();
};
const itemDate = (day: string, time: string) => {
  const d = parseDay(day);
  const [h, m] = (time.match(/(\d{1,2}):(\d{2})/)?.slice(1) ?? ['12', '0']).map(Number);
  d.setHours(h, m, 0, 0);
  return d.getTime();
};
const LOADED = Date.now();
/** Absolute time of a portal-dated line: same distance from now as from the portal’s now */
export const absAt = (p: Portal, day: string, time: string) => Math.min(Date.now(), LOADED - (portalNow(p) - itemDate(day, time)));
export const clockNow = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/* ── Sample tickets → request records ── */
const at = (p: Portal, ago: number) => {
  const d = new Date(portalNow(p) - ago * M);
  return { day: dayLabelOf(d), time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}` };
};
function build(s: SampleTicket): AnyCase {
  const thread = s.lines.map((l): AnyItem => {
    const { day, time } = at(s.portal, l.ago);
    if (l.who === 'me') return { k: 'me', day, time, text: l.text, files: l.files };
    if (l.who === 'kai') return { k: 'kai', day, time, text: l.text, sources: l.sources };
    if (l.who === 'staff') return { k: 'staff', day, time, text: l.text, team: s.team } as AnyItem;
    const [lead, strong] = l.text.split('|');
    return { k: 'ev', day, time, icon: l.icon ?? 'up', lead, strong };
  });
  const first = at(s.portal, s.lines[0].ago);
  const lastAt = thread[thread.length - 1];
  const res =
    s.state === 'new' ? { state: 'raised', team: s.team }
    : s.state === 'waiting' ? { state: 'replied', team: s.team }
    : s.state === 'solved' ? { state: 'solved', team: s.team, at: lastAt.day }
    : s.state === 'closed' ? { state: 'staff', team: s.team, at: lastAt.day }
    : { state: 'waiting', team: s.team };
  const status = s.state === 'new' ? 'new' : s.state === 'closed' ? 'resolved' : s.state === 'progress' ? 'progress' : 'you';
  return { id: s.id, type: s.type, topic: s.topic, course: s.course ?? '', title: s.title, channel: s.channel, status, res, day: first.day, time: first.time, thread, approval: s.approval } as AnyCase;
}

const sampleOf: Record<string, SampleTicket> = Object.fromEntries(SAMPLE_TICKETS.map((s) => [s.id, s]));
let xCases: AnyCase[] = SAMPLE_TICKETS.map(build);

/* ── Admin fields ── */
export type LogKind = 'raised' | 'assign' | 'status' | 'email' | 'approve' | 'reject' | 'priority' | 'reply';
export type LogItem = { at: number; by: string; text: string; kind: LogKind };
export type Meta = {
  priority: Priority;
  owner?: string;
  ai: AiTriage;
  /** How each staff message was written, in thread order */
  origins: Origin[];
  log: LogItem[];
  feedback?: { rating: number; comment: string };
  restricted?: boolean;
  rejected?: string;
  createdAt: number;
  viewed?: number;
};

const metas: Record<string, Meta> = {};
let metaVersion = 0;
const subs = new Set<() => void>();
const emit = () => {
  metaVersion++;
  subs.forEach((f) => f());
};

const SEED_IDS = new Set([...FD.SEED, ...SD.SEED].map((c) => c.id));
const firstName = (n: string) => n.replace(/^(Dr\.|Prof\.|Mr\.|Ms\.)\s+/, '').split(' ')[0];
export const firstOf = (r: Requester) => firstName(r.name);

const TONE_RE: [RegExp, Tone][] = [
  [/urgent|asap|today|tonight|deadline|due (today|at)/i, 'Urgent'],
  [/again|still|three days|useless|frustrat|actually reply/i, 'Frustrated'],
  [/worried|scared|anxious|panic|stress/i, 'Anxious'],
];
function defaultAi(c: AnyCase, portal: Portal, team: AdminTeam, req: Requester): AiTriage {
  const mine = c.thread.find((i) => i.k === 'me') as { text: string } | undefined;
  const kai = c.thread.find((i) => i.k === 'kai') as { text: string } | undefined;
  const text = mine?.text ?? c.title;
  return {
    summary: `${c.title}. ${req.name.split(' ')[0] === 'Dr.' ? req.name : firstName(req.name)} wrote: “${text}”${kai ? ` KAI answered from ${portal === 'faculty' ? 'her' : 'his'} records but couldn’t resolve it.` : ''}`,
    confidence: kai ? 0.78 : 0.62,
    tone: TONE_RE.find(([re]) => re.test(text))?.[1] ?? 'Neutral',
    reason: kai ? 'KAI couldn’t resolve it from the records it can see' : `Raised by ${c.channel === 'email' ? 'email' : 'the requester'} without a KAI answer`,
    routed: 0.86,
    reply: { label: 'Acknowledge and take it on', text: `Hi ${firstName(req.name)},\n\nThanks for raising “${c.title}”. I’ve picked this up on the ${team.name} and will update you here within ${team.sla}.` },
  };
}

function seedMeta(t: Omit<Ticket, 'meta' | 'stage' | 'open' | 'due' | 'lastFrom'>): Meta {
  const seed: SeedMeta | undefined = t.src === 'sample' ? sampleOf[t.id]?.meta : PERSONA_META[t.id];
  const c = t.c;
  const createdAt = SEED_IDS.has(c.id) || t.src === 'sample' ? absAt(t.portal, c.day, c.time) : (() => {
    const d = new Date();
    const [h, m] = c.time.split(':').map(Number);
    d.setHours(h, m, 0, 0);
    return Math.min(Date.now(), d.getTime());
  })();
  const staffMsgs = c.thread.filter((i) => i.k === 'staff') as { day: string; time: string }[];
  const origins = staffMsgs.map((_, i) => seed?.origins?.[i] ?? seed?.origins?.[0] ?? { kind: 'manual' as const });
  const owner = seed ? seed.owner : undefined;
  const log: LogItem[] = [
    { at: createdAt, by: c.channel === 'email' ? 'Email intake' : 'KAI', kind: 'raised', text: c.channel === 'email' ? `Received by email → ${t.team.name}` : `KAI raised the ticket from ${c.channel === 'chat' ? 'live chat' : 'KAI chat'} → ${t.team.name}` },
  ];
  if (owner) log.push({ at: createdAt + 2 * M, by: 'Assignment rule', kind: 'assign', text: `Assigned to ${STAFF[owner]?.name ?? owner}` });
  staffMsgs.forEach((m, i) => log.push({ at: absAt(t.portal, m.day, m.time), by: owner ? STAFF[owner]?.name ?? 'Staff' : t.team.name, kind: 'email', text: `Reply sent to ${firstName(t.req.name)} (${originText(origins[i])})` }));
  if (seed?.rejected) log.push({ at: createdAt + 30 * H, by: owner ? STAFF[owner]?.name ?? 'Staff' : t.team.name, kind: 'reject', text: `Declined: ${seed.rejected}` });
  return {
    priority: seed?.priority ?? 'Medium',
    owner,
    ai: seed?.ai ?? defaultAi(c, t.portal, t.team, t.req),
    origins,
    log,
    feedback: seed?.feedback,
    restricted: seed?.restricted ?? (/wellbeing|students/.test(c.type) && /counsel|refer/i.test(c.topic)),
    rejected: seed?.rejected,
    createdAt,
  };
}

export const originText = (o?: Origin) => (!o ? '' : o.kind === 'manual' ? 'written by staff' : `${o.kind === 'prompt' ? 'KAI draft from a prompt' : 'KAI suggested reply'}, ${o.change ? `edited ${o.change}%` : 'sent as is'}`);

/* ── Tickets ── */
export type Stage = 'new' | 'progress' | 'approval' | 'waiting' | 'resolved' | 'closed' | 'rejected';
export type Ticket = {
  id: string;
  portal: Portal;
  src: Source;
  c: AnyCase;
  req: Requester;
  teamId: AdminTeamId;
  team: AdminTeam;
  /** The portal’s own team id (for writing replies back) */
  portalTeam: string;
  typeLabel: string;
  meta: Meta;
  stage: Stage;
  open: boolean;
  /** SLA due time (absolute), null when there’s no running clock */
  due: number | null;
  lastFrom: 'me' | 'staff' | 'kai' | null;
};

function toTicket(c: AnyCase, portal: Portal, src: Source): Ticket {
  const portalTeam = ('team' in c.res && c.res.team) || PTYPES[portal][c.type]?.team || 'desk';
  const teamId = toAdminTeam(portal, portalTeam);
  const team = ADMIN_TEAMS[teamId] ?? ADMIN_TEAMS.sdesk;
  const req = src === 'sample' ? OTHERS[sampleOf[c.id].who] : PERSONAS[portal];
  const base = { id: c.id, portal, src, c, req, teamId, team, portalTeam, typeLabel: PTYPES[portal][c.type]?.label ?? c.type };
  if (!metas[c.id]) metas[c.id] = seedMeta(base as Omit<Ticket, 'meta' | 'stage' | 'open' | 'due' | 'lastFrom'>);
  const meta = metas[c.id];
  const talk = c.thread.filter((i) => i.k === 'me' || i.k === 'staff' || i.k === 'kai');
  const lastFrom = (talk[talk.length - 1]?.k ?? null) as Ticket['lastFrom'];
  let stage: Stage =
    meta.rejected ? 'rejected'
    : c.status === 'resolved' ? 'closed'
    : c.res.state === 'solved' ? 'resolved'
    : c.approval?.state === 'waiting' ? 'approval'
    : c.status === 'you' ? 'waiting'
    : c.status === 'new' ? 'new'
    : 'progress';
  // The requester answered: it’s back with the team
  if (stage === 'waiting' && lastFrom === 'me') stage = 'progress';
  const open = !['resolved', 'closed', 'rejected'].includes(stage);
  return { ...base, meta, stage, open, due: meta.createdAt + team.slaHours * H, lastFrom };
}

/** Department the signed-in HOD runs (SAMPLE; see HOD in data/admin/approvals.sample.ts) */
export const DESK_DEPT = 'Psychology';
const inDept = (t: Ticket) => t.req.role.includes(DESK_DEPT);
let cache: { f: unknown; s: unknown; x: unknown; v: number; rk: string; list: Ticket[]; kaiClosed: number } | null = null;
function snapshot() {
  const f = fStore.get();
  const s = sStore.get();
  const rk = adminRoleNow().key;
  const teams = supportTeams(rk);
  if (cache && cache.f === f && cache.s === s && cache.x === xCases && cache.v === metaVersion && cache.rk === rk) return cache;
  const all: Ticket[] = [];
  let kaiClosed = 0;
  // The HOD sees their own department's requests only (requester's role names the department)
  const add = (list: AnyCase[], portal: Portal, src: Source) =>
    list.forEach((c) => {
      const tk = toTicket(c, portal, src);
      if (!inDept(tk)) return;
      // Role-based: a functional head sees only their own team's requests
      if (teams && !teams.includes(tk.teamId)) return;
      if (c.res.state === 'kai') kaiClosed++;
      else all.push(tk);
    });
  add(f, 'faculty', 'faculty');
  add(s, 'student', 'student');
  add(xCases.filter((c) => sampleOf[c.id].portal === 'faculty'), 'faculty', 'sample');
  add(xCases.filter((c) => sampleOf[c.id].portal === 'student'), 'student', 'sample');
  all.sort((a, b) => b.meta.createdAt - a.meta.createdAt);
  cache = { f, s, x: xCases, v: metaVersion, rk, list: all, kaiClosed };
  return cache;
}
const subscribe = (fn: () => void) => {
  const r = subscribeAdminRole(fn);
  const a = fStore.subscribe(fn);
  const b = sStore.subscribe(fn);
  subs.add(fn);
  return () => {
    r();
    a();
    b();
    subs.delete(fn);
  };
};
export function useDesk() {
  return useSyncExternalStore(subscribe, snapshot);
}
export const deskSnapshot = () => snapshot();

/* ── SLA ── */
export type SlaState = { k: 'ok' | 'risk' | 'overdue' | 'paused' | 'met' | 'missed' | 'none'; text: string };
export const dur = (ms: number) => {
  ms = Math.max(0, ms);
  const d = Math.floor(ms / (24 * H));
  const h = Math.floor((ms % (24 * H)) / H);
  const m = Math.floor((ms % H) / M);
  return d ? `${d}d${h ? ` ${h}h` : ''}` : h ? `${h}h${m && h < 3 ? ` ${m}m` : ''}` : `${Math.max(m, 1)}m`;
};
export const ago = (t: number) => (Date.now() - t < M ? 'just now' : `${dur(Date.now() - t)} ago`);
export function sla(t: Ticket, now = Date.now()): SlaState {
  if (!t.open) {
    const last = t.c.thread[t.c.thread.length - 1];
    const doneAt = last ? absAt(t.portal, last.day, last.time) : now;
    return t.due && doneAt <= t.due ? { k: 'met', text: 'Met' } : { k: 'missed', text: 'Missed' };
  }
  if (t.stage === 'waiting') return { k: 'paused', text: 'Paused' };
  if (!t.due) return { k: 'none', text: 'No SLA' };
  const left = t.due - now;
  if (left < 0) return { k: 'overdue', text: `Overdue ${dur(-left)}` };
  if (left < t.team.slaHours * H * 0.25) return { k: 'risk', text: `Due in ${dur(left)}` };
  return { k: 'ok', text: `Due in ${dur(left)}` };
}

/** Open requests that need the team now (not waiting on the requester or an approver) */
export const needsAttention = (t: Ticket) => t.open && t.stage !== 'waiting' && t.stage !== 'approval';
export const ownerName = (t: Ticket) => (t.meta.owner ? STAFF[t.meta.owner]?.name ?? t.meta.owner : t.team.name);
export const isMine = (t: Ticket) => t.meta.owner === ME;
/** Other open requests on the same issue (pattern) */
export const similarTo = (t: Ticket, list: Ticket[]) => list.filter((o) => o.id !== t.id && o.open && o.c.topic === t.c.topic && o.portal === t.portal);

/** The one suggested reply, when the requester spoke last or no one has replied (or the request is overdue) */
export function suggestion(t: Ticket) {
  if (!t.open || t.meta.restricted || !t.meta.ai.reply) return null;
  if (t.lastFrom === 'staff' && !(t.meta.ai.nudge && sla(t).k === 'overdue')) return null;
  if (t.lastFrom === 'staff' && t.c.status === 'you') return null;
  return t.meta.ai.reply;
}

/** A plain draft from what the admin typed (the prototype has no model behind it) */
export function draftFromPrompt(t: Ticket, ask: string) {
  const first = firstOf(t.req);
  let s = ask.trim().replace(/\s+/g, ' ');
  s = s.replace(/^(tell|let)\s+(him|her|them|the (requester|student|faculty))\s+(know\s+)?(that\s+)?/i, '');
  const asking = /^ask\s+(him|her|them|the \w+)\s+(to|for)\s+/i.test(s);
  s = s.replace(/^ask\s+(him|her|them|the \w+)\s+(to|for)\s+/i, asking && /\bfor\b/i.test(ask.slice(0, 30)) ? 'Could you send ' : 'Could you please ');
  s = s.charAt(0).toUpperCase() + s.slice(1);
  if (!/[.?!]$/.test(s)) s += asking ? '?' : '.';
  return `Hi ${first},\n\n${s}\n\nI’ll update you here on “${t.c.title}”.`;
}

/** % of words changed between KAI’s draft and what was sent (word-level LCS) */
export function diffPct(a: string, b: string) {
  if (a.trim() === b.trim()) return 0;
  const x = a.trim().split(/\s+/);
  const y = b.trim().split(/\s+/);
  let prev = new Array(y.length + 1).fill(0);
  for (let i = 1; i <= x.length; i++) {
    const cur = [0];
    for (let j = 1; j <= y.length; j++) cur[j] = x[i - 1] === y[j - 1] ? prev[j - 1] + 1 : Math.max(prev[j], cur[j - 1]);
    prev = cur;
  }
  return Math.max(1, Math.round(100 - (200 * prev[y.length]) / (x.length + y.length)));
}

/* ── Writes ── */
function updateCase(t: Ticket, fn: (c: AnyCase) => AnyCase) {
  if (t.src === 'faculty') fStore.update(t.id, fn as (c: FD.SupportCase) => FD.SupportCase);
  else if (t.src === 'student') sStore.update(t.id, fn as (c: SD.SupportCase) => SD.SupportCase);
  else {
    xCases = xCases.map((c) => (c.id === t.id ? fn(c) : c));
    emit();
  }
}
const me = () => STAFF[ME].name;
function log(t: Ticket, kind: LogKind, text: string, by = me()) {
  metas[t.id] = { ...metas[t.id], log: [...metas[t.id].log, { at: Date.now(), by, kind, text }] };
}
function setMeta(t: Ticket, patch: Partial<Meta>) {
  metas[t.id] = { ...metas[t.id], ...patch };
}
const ev = (t: Ticket, icon: 'ok' | 'up' | 'wait', lead: string, strong: string): AnyItem => ({ k: 'ev', day: TODAYS[t.portal], time: clockNow(), icon, lead, strong });
const teamLabel = (t: Ticket) => PTEAMS[t.portal][t.portalTeam]?.name ?? t.team.name;

export type After = 'open' | 'wait' | 'resolve';
export function sendReply(t: Ticket, text: string, after: After, origin: Origin) {
  const time = clockNow();
  const team = t.portalTeam;
  updateCase(t, (c) => {
    const thread = [...c.thread, { k: 'staff', day: TODAYS[t.portal], time, text, team } as AnyItem];
    if (after === 'resolve') thread.push(ev(t, 'ok', `${teamLabel(t)} marked this `, 'Solved · waiting for you to confirm'));
    const res = after === 'resolve' ? { state: 'solved', team, at: `Today, ${time}` } : after === 'wait' ? { state: 'replied', team } : { state: 'waiting', team };
    return { ...c, thread, status: after === 'open' ? 'progress' : 'you', res } as AnyCase;
  });
  const m = metas[t.id];
  setMeta(t, { origins: [...m.origins, origin], owner: m.owner ?? ME });
  if (!m.owner) log(t, 'assign', `Assigned to ${me()} (replied from the queue)`);
  log(t, 'email', `Reply sent to ${firstOf(t.req)} (${originText(origin)})`);
  if (after !== 'open') log(t, 'status', after === 'wait' ? 'Waiting for the requester · SLA paused' : 'Marked solved · waiting for the requester to confirm');
  emit();
}

export function assign(t: Ticket, staffId: string) {
  if (t.meta.owner === staffId) return;
  setMeta(t, { owner: staffId });
  log(t, 'assign', `Assigned to ${STAFF[staffId]?.name ?? staffId}`);
  emit();
}
/** Teams this request can move to: the teams of its own portal */
export const teamsFor = (p: Portal) => Object.keys(PTEAMS[p]).map((id) => ({ id, adminId: toAdminTeam(p, id), name: PTEAMS[p][id].name }));
export function moveTeam(t: Ticket, portalTeam: string) {
  if (portalTeam === t.portalTeam) return;
  const name = PTEAMS[t.portal][portalTeam]?.name ?? portalTeam;
  updateCase(t, (c) => ({ ...c, res: { ...c.res, team: portalTeam }, thread: [...c.thread, ev(t, 'up', 'Moved by the service desk to ', name)] }) as AnyCase);
  setMeta(t, { owner: undefined });
  log(t, 'assign', `Moved from ${t.team.name} to ${name} (queue)`);
  emit();
}
export function setPriority(t: Ticket, p: Priority) {
  if (t.meta.priority === p) return;
  log(t, 'priority', `Priority ${t.meta.priority} → ${p}`);
  setMeta(t, { priority: p });
  emit();
}
export function decide(t: Ticket, approve: boolean) {
  const a = t.c.approval;
  if (!a) return;
  // “Prof. Rahul Desai, then your HOD”: the last step is the one being decided
  const who = (/then (.+)$/.exec(a.approver)?.[1] ?? a.approver.replace(/,.*$/, '')).replace(/^your /, 'Your ');
  updateCase(t, (c) => {
    const thread = [...c.thread, ev(t, 'ok', `${who} `, approve ? 'approved this' : 'declined this')];
    const approval = { ...a, state: approve ? 'approved' : 'declined', at: `Today, ${clockNow()}` };
    return (approve ? { ...c, thread, approval, status: 'progress', res: { state: 'waiting', team: t.portalTeam } } : { ...c, thread, approval, status: 'resolved', res: { state: 'staff', team: t.portalTeam, at: 'Today' } }) as AnyCase;
  });
  log(t, 'approve', `${approve ? 'Approved' : 'Declined'} (recorded for ${who})`);
  emit();
}
export function reject(t: Ticket, reason: string, text: string) {
  const time = clockNow();
  updateCase(t, (c) => ({
    ...c,
    status: 'resolved',
    res: { state: 'staff', team: t.portalTeam, at: `Today, ${time}` },
    thread: [...c.thread, { k: 'staff', day: TODAYS[t.portal], time, text, team: t.portalTeam } as AnyItem, ev(t, 'ok', '', `Closed by ${teamLabel(t)} · declined`)],
  }) as AnyCase);
  setMeta(t, { rejected: reason, origins: [...metas[t.id].origins, { kind: 'manual' }], owner: metas[t.id].owner ?? ME });
  log(t, 'reject', `Declined: ${reason}. Reply sent to ${firstOf(t.req)}`);
  emit();
}
export function reopen(t: Ticket) {
  updateCase(t, (c) => ({ ...c, status: 'progress', res: { state: 'waiting', team: t.portalTeam }, thread: [...c.thread, ev(t, 'up', 'Reopened by the ', 'Service desk')] }) as AnyCase);
  setMeta(t, { rejected: undefined });
  log(t, 'status', 'Reopened');
  emit();
}
/** Take a copy of a request's state; the returned function puts it back (Undo for the action kit) */
export function checkpoint(t: Ticket) {
  const c = t.c;
  const m = metas[t.id];
  return () => {
    updateCase(t, () => c);
    metas[t.id] = m;
    emit();
  };
}
/** Raise to Urgent and tell the team lead (past-SLA requests) */
export function escalate(t: Ticket) {
  if (t.meta.priority !== 'Urgent') {
    log(t, 'priority', `Priority ${t.meta.priority} → Urgent`);
    setMeta(t, { priority: 'Urgent' });
  }
  log(t, 'status', `Escalated to the ${t.team.name} lead (past SLA)`);
  emit();
}
/** Close a request as resolved, with no message to the requester */
export function closeResolved(t: Ticket) {
  const time = clockNow();
  updateCase(t, (c) => ({ ...c, status: 'resolved', res: { state: 'staff', team: t.portalTeam, at: `Today, ${time}` }, thread: [...c.thread, ev(t, 'ok', '', `Closed by ${teamLabel(t)} · resolved`)] }) as AnyCase);
  log(t, 'status', 'Closed as resolved');
  emit();
}
/** Prototype: the requester answers (as if from their portal) */
export function simulateRequesterReply(t: Ticket) {
  updateCase(t, (c) => ({
    ...c,
    status: 'progress',
    res: { state: 'waiting', team: t.portalTeam },
    thread: [...c.thread, { k: 'me', day: TODAYS[t.portal], time: clockNow(), text: 'Thanks. I’ve attached what you asked for.', files: ['attachment.pdf'] } as AnyItem],
  }) as AnyCase);
  log(t, 'reply', `${firstOf(t.req)} replied`, t.req.name);
  emit();
}
export function markViewed(t: Ticket) {
  metas[t.id] = { ...metas[t.id], viewed: Date.now() };
}

/** Display a portal-dated line: “Today, 10:05” in the portal’s own calendar */
export const whenOf = (t: Ticket, day: string, time: string) => (day === TODAYS[t.portal] ? `Today, ${time}` : `${day}, ${time}`);
export const portalTeamName = (t: Ticket, team: string) => PTEAMS[t.portal][team]?.name ?? team;
export /** Why a request is on the admin's desk, in one line: what KAI couldn't do, and which team or rule sent it up */
function whyYou(x: Ticket): { text: string; tone: 'danger' | 'warning' | 'info' } {
  const k = sla(x).k;
  if (x.stage === 'approval') return { text: `Needs your approval · ${x.typeLabel}`, tone: 'warning' };
  if (k === 'overdue') return { text: `${x.team.name} missed its ${x.team.slaHours}-hour reply time, so it came up to you`, tone: 'danger' };
  if (k === 'risk') return { text: `${x.team.name} is about to miss its ${x.team.slaHours}-hour reply time`, tone: 'warning' };
  if (!x.meta.owner) return { text: `KAI couldn’t answer it and no one in ${x.team.name} has picked it up`, tone: 'info' };
  return { text: `KAI couldn’t answer this ${x.typeLabel.toLowerCase()} question on its own`, tone: 'info' };
}
export { ME, STAFF, ADMIN_TEAMS };
