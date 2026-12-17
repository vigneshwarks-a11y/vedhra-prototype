/**
 * Plan course with KAI: the scheduling engine (pure functions, no React). Sample generation only: KAI "writes" sessions
 * from the unit topics with fixed activity and Bloom patterns, then places them on free timetable slots.
 *
 * Dates are ISO strings (yyyy-mm-dd) in local time. Every row is one timetable slot (its hours come from the time).
 */
import type { Bloom } from '@/data/courseSessions.sample';
import { coursePlans } from '@/data/courseSessions.sample';
import {
  ACTIVE_ACTIVITIES,
  KAI_ACTIVITIES,
  KAI_VERBS,
  PLAN_TODAY,
  WEEKDAYS,
  courseKaiPlans,
  type BlockedDates,
  type CourseKaiPlan,
  type PlanOutcome,
  type PlanSlot,
  type PlanUnit,
} from '@/data/coursePlanKai.sample';
import type { PlanRow, PlanState } from '../workspace/CourseSessions.store';

/* ── Dates ── */
const pad = (n: number) => String(n).padStart(2, '0');
export const parseISO = (d: string) => {
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, m - 1, day);
};
export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (d: string, n: number) => {
  const x = parseISO(d);
  x.setDate(x.getDate() + n);
  return toISO(x);
};
const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const dayOf = (d: string) => DOW[parseISO(d).getDay()];
/** "Fri 27 Nov" */
export const niceDate = (d: string) => {
  if (!d) return 'No date';
  const x = parseISO(d);
  return `${DOW[x.getDay()]} ${x.getDate()} ${MON[x.getMonth()]}`;
};
/** "27 Nov 2026" */
export const longDate = (d: string) => {
  const x = parseISO(d);
  return `${x.getDate()} ${MON[x.getMonth()]} ${x.getFullYear()}`;
};
export const mins = (t: string) => {
  const [h, m] = (t || '0:0').split(':').map(Number);
  return h * 60 + (m || 0);
};
export const hoursBetween = (start: string, end: string) => Math.max(0, Math.round(((mins(end) - mins(start)) / 60) * 2) / 2);
export const nowStamp = () => {
  const d = new Date();
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
export const TODAY = PLAN_TODAY;
export const daysUntil = (d: string) => Math.round((parseISO(d).getTime() - parseISO(TODAY).getTime()) / 864e5);

/* ── Types ── */
export type RowKind = 'delivered' | 'kept' | 'new' | 'changed' | 'removed';
export type KaiRow = {
  rid: string;
  unit: string;
  kind: RowKind;
  prev?: RowKind;
  topic: string;
  date: string;
  start: string;
  end: string;
  hours: number;
  obj: string;
  co: string;
  bloom: Bloom;
  act: string;
  locked: boolean;
  /** The approved/current version, for "was" diffs */
  orig?: { date: string; start: string; topic: string; hours: number };
  /** Id of the Sessions-tab row this came from */
  src?: string;
  /** The Sessions-tab row as it was (kept rows keep their own fields when the plan is published) */
  base?: PlanRow;
  /** Lesson planning with KAI: teaching method tag, syllabus topics covered, edited by the person, rewritten by KAI */
  method?: string;
  topics?: string[];
  edited?: boolean;
  rewritten?: boolean;
};
export type PlanReq = {
  syl: { name: string; src: 'record' | 'upload'; note: string };
  units: PlanUnit[];
  outcomes: PlanOutcome[];
  term: { start: string; end: string };
  slots: PlanSlot[];
  blocked: BlockedDates[];
  mode: 'keep' | 'replan';
  note: string;
};
export type PlanStatus = 'new' | 'draft' | 'pending' | 'approved' | 'applied';
export type PlanDraft = {
  req: PlanReq;
  rows: KaiRow[] | null;
  status: PlanStatus;
  divisions: string[];
  v: number;
  seq: number;
  genAt?: string;
  savedAt?: string;
  submittedAt?: string;
  approvedAt?: string;
  appliedAt?: string;
};
export type Issue = { rid?: string; unit: string; sev: 'r' | 'w'; msg: string; topic?: string };

export const kaiPlanFor = (courseId: string): CourseKaiPlan | undefined => courseKaiPlans[courseId];

/* ── Calendar ── */
export const blockedOn = (d: string, blocked: BlockedDates[], skipLate = false) =>
  blocked.find((b) => (!skipLate || !b.late) && b.from && d >= b.from && d <= (b.to || b.from));

/** Every slot occurrence in [from, to], skipping blocked dates. */
export function slotsBetween(req: Pick<PlanReq, 'slots' | 'blocked' | 'term'>, from: string, to: string, skipLate = false) {
  const out: { date: string; start: string; end: string; h: number; room: string }[] = [];
  if (!from || !to) return out;
  for (let d = from, i = 0; d <= to && i < 400; d = addDays(d, 1), i++) {
    if (blockedOn(d, req.blocked, skipLate)) continue;
    const dw = dayOf(d);
    req.slots
      .filter((s) => s.day === dw && hoursBetween(s.start, s.end) > 0)
      .sort((a, b) => mins(a.start) - mins(b.start))
      .forEach((s) => out.push({ date: d, start: s.start, end: s.end, h: hoursBetween(s.start, s.end), room: s.room }));
  }
  return out;
}

/** Slot hours available in the whole term after holidays and exams. */
export const termCapacity = (req: PlanReq) => slotsBetween(req, req.term.start, req.term.end).reduce((n, s) => n + s.h, 0);
export const requiredHours = (req: PlanReq) => req.units.reduce((n, u) => n + (Number(u.hours) || 0), 0);

export const live = (rows: KaiRow[] | null) => (rows ?? []).filter((r) => r.kind !== 'removed');

/** Free slots after today (or `from`), not used by any live row (except `skip`). */
export function freeSlots(req: PlanReq, rows: KaiRow[] | null, opt: { from?: string; skip?: string[] } = {}) {
  const used = new Set(live(rows).filter((r) => r.date && !opt.skip?.includes(r.rid)).map((r) => `${r.date} ${r.start}`));
  let from = addDays(TODAY, 1);
  if (opt.from && opt.from > from) from = opt.from;
  if (from < req.term.start) from = req.term.start;
  return slotsBetween(req, from, req.term.end).filter((s) => !used.has(`${s.date} ${s.start}`));
}

/* ── Building blocks ── */
const lowerFirst = (t: string) => t.replace(/^([A-Z])([a-z])/, (_, a: string, b: string) => a.toLowerCase() + b);
const cleanTopic = (t: string) => lowerFirst(t.replace(/^Revision: /, '').replace(/^(Practical|Week) \d+ · /, '').replace(/^Unit \d+ review$/, 'the unit as a whole'));

export function writeRow(
  d: PlanDraft,
  u: PlanUnit,
  topic: string,
  slot: { date: string; start: string; end: string; h: number } | undefined,
  i: number,
  chips: string[] = [],
): KaiRow {
  d.seq += 1;
  const k = (i + d.v) % KAI_VERBS.length;
  const [verb, bloom] = KAI_VERBS[k];
  const pool = chips.includes('More active learning') ? ACTIVE_ACTIVITIES : KAI_ACTIVITIES;
  let [act] = pool[(i + d.v) % pool.length];
  if (chips.includes('Keep Fridays for tutorials') && slot && dayOf(slot.date) === 'Fri') act = 'Friday tutorial · worked questions in pairs';
  return {
    rid: `n${d.seq}`,
    unit: u.no,
    kind: 'new',
    topic,
    date: slot?.date ?? '',
    start: slot?.start ?? '',
    end: slot?.end ?? '',
    hours: slot?.h ?? 1,
    obj: `Students can ${verb} ${cleanTopic(topic)}.`,
    co: u.co,
    bloom,
    act,
    locked: false,
  };
}

/** Adds new sessions to a unit until it has its required hours. */
export function fillUnit(d: PlanDraft, u: PlanUnit, chips: string[] = []) {
  if (!d.rows) d.rows = [];
  const mine = live(d.rows).filter((r) => r.unit === u.no);
  let need = (Number(u.hours) || 0) - mine.reduce((n, r) => n + (Number(r.hours) || 0), 0);
  if (need <= 0) return;
  const have = mine.map((r) => r.topic.toLowerCase());
  const tops = u.topics.split('\n').map((t) => t.trim()).filter(Boolean);
  const fresh = tops.filter((t) => !have.some((h) => h.includes(t.toLowerCase().slice(0, 14)) || t.toLowerCase().includes(h.slice(0, 14))));
  const pool = fresh.length ? fresh : tops.length ? tops.map((t) => `Revision: ${t}`) : [`${u.name}: practice studio`];
  const added: KaiRow[] = [];
  for (let i = 0; need > 0 && i < 24; i++) {
    const slot = freeSlots(d.req, d.rows)[0];
    const topic = i >= pool.length ? `Practice studio: ${pool[i % pool.length].replace(/^Revision: /, '')}` : pool[i];
    const row = writeRow(d, u, topic, slot, i, chips);
    if (slot && row.hours > need) {
      // use only part of a longer slot
      const end = mins(row.start) + need * 60;
      row.hours = need;
      row.end = `${pad(Math.floor(end / 60))}:${pad(end % 60)}`;
    }
    if (chips.includes('Add a practice quiz') && need - row.hours <= 0) row.act = 'Practice quiz, then discuss the most-missed item';
    if (chips.includes('Add a lab activity') && i === 1) row.act = `Lab activity · ${d.req.slots.find((s) => /lab/i.test(s.room))?.room ?? 'Psych Lab 2'}`;
    d.rows.push(row);
    added.push(row);
    need -= row.hours;
  }
  return added;
}

/** The current plan the generator starts from: delivered sessions + the Sessions tab's upcoming rows. */
export function currentPlan(courseId: string, req: PlanReq, sessions: PlanState | undefined) {
  const plan = coursePlans[courseId];
  const deliveredCount = plan ? plan.firstNumber - 1 + plan.delivered.length : 0;
  const order = req.units;
  const delivered: KaiRow[] = [];
  // Delivered sessions: unit topics in order on the term's slots up to today
  const past = slotsBetween(req, req.term.start, TODAY).filter((s) => s.date < TODAY);
  let n = 0;
  for (const u of order) {
    for (const t of u.topics.split('\n').map((x) => x.trim()).filter(Boolean)) {
      if (n >= deliveredCount) break;
      const s = past[n];
      delivered.push({ rid: `d${n + 1}`, unit: u.no, kind: 'delivered', topic: t, date: s?.date ?? '', start: s?.start ?? '', end: s?.end ?? '', hours: s?.h ?? 1, obj: '', co: u.co, bloom: 'Understand', act: 'Delivered', locked: true });
      n++;
    }
  }
  if (plan && plan.delivered.length && delivered.length) {
    // Keep the delivered topic names the Sessions tab shows
    const last = plan.delivered[plan.delivered.length - 1];
    const tail = delivered[delivered.length - 1];
    Object.assign(tail, { topic: last.topic, co: last.co, bloom: last.bloom });
  }
  // Upcoming rows: fill each unit's remaining hours in order; dates from the approved plan (made before the late calendar entries)
  const rows = sessions && sessions.status !== 'none' ? sessions.rows : [];
  const remaining = order.map((u) => ({ u, left: (Number(u.hours) || 0) - delivered.filter((r) => r.unit === u.no).reduce((a, r) => a + r.hours, 0) }));
  // undated rows take the approved plan's slots in order, skipping slots that dated rows already hold
  const taken = new Set(rows.filter((r) => r.date).map((r) => `${r.date} ${r.start}`));
  const planned = slotsBetween(req, addDays(TODAY, 1), req.term.end, true).filter((x) => !taken.has(`${x.date} ${x.start}`));
  let si = 0;
  const kept: KaiRow[] = rows.map((r: PlanRow, i) => {
    const slot = r.date ? { date: r.date, start: r.start ?? '', end: r.end ?? '', h: r.hours ?? 1 } : planned[si++];
    const h = slot?.h ?? 1;
    const key = r.topic.toLowerCase().slice(0, 18);
    const byTopic = remaining.find((x) => x.u.topics.toLowerCase().split('\n').some((tp) => tp.trim() && (tp.includes(key) || key.includes(tp.trim().slice(0, 18)))));
    const target = r.unit ? remaining.find((x) => x.u.no === r.unit) : byTopic ?? remaining.find((x) => x.left > 0) ?? remaining[remaining.length - 1];
    if (target) target.left -= h;
    const unit = target?.u ?? order[order.length - 1];
    return {
      rid: `k${i + 1}`,
      src: r.id,
      base: r,
      unit: unit?.no ?? 'Unit 1',
      kind: 'kept',
      topic: r.topic,
      date: slot?.date ?? '',
      start: slot?.start ?? '',
      end: slot?.end ?? '',
      hours: h,
      obj: r.objective ?? `Students can ${KAI_VERBS[i % KAI_VERBS.length][0]} ${cleanTopic(r.topic)}.`,
      co: r.co,
      bloom: r.bloom,
      act: r.activity,
      locked: false,
      orig: { date: slot?.date ?? '', start: slot?.start ?? '', topic: r.topic, hours: h },
    };
  });
  return { delivered, kept };
}

/** KAI generates the whole plan. */
export function buildPlan(courseId: string, d: PlanDraft, sessions: PlanState | undefined) {
  const { delivered, kept } = currentPlan(courseId, d.req, sessions);
  d.seq = 0;
  d.rows = [...delivered, ...kept];
  if (d.req.mode === 'replan') {
    kept.forEach((r, i) => {
      const [act, bloom] = ACTIVE_ACTIVITIES[i % ACTIVE_ACTIVITIES.length];
      r.kind = 'changed';
      r.act = `${act} · exit ticket`;
      r.bloom = bloom;
    });
  }
  const chips = /tutorial/i.test(d.req.note) ? ['Keep Fridays for tutorials'] : [];
  d.req.units.forEach((u) => fillUnit(d, u, chips));
  sortRows(d);
}

export function sortRows(d: PlanDraft) {
  if (!d.rows) return;
  const order = d.req.units.map((u) => u.no);
  const ix = new Map(d.rows.map((r, i) => [r, i]));
  d.rows.sort((a, b) => {
    if (a.kind === 'delivered' && b.kind !== 'delivered') return -1;
    if (b.kind === 'delivered' && a.kind !== 'delivered') return 1;
    const u = order.indexOf(a.unit) - order.indexOf(b.unit);
    if (u) return u;
    const da = a.date || '9999';
    const db = b.date || '9999';
    return da < db ? -1 : da > db ? 1 : (ix.get(a) ?? 0) - (ix.get(b) ?? 0);
  });
}

/* ── Checks ── */
export function issuesOf(d: PlanDraft): Issue[] {
  const out: Issue[] = [];
  const L = live(d.rows);
  const req = d.req;
  L.forEach((r) => {
    if (r.locked) return;
    const at = { rid: r.rid, unit: r.unit, topic: r.topic };
    if (!r.date) return void out.push({ ...at, sev: 'r', msg: 'No date set' });
    if (r.date < req.term.start || r.date > req.term.end) return void out.push({ ...at, sev: 'r', msg: 'Outside the term' });
    if (r.date <= TODAY) return void out.push({ ...at, sev: 'r', msg: `${niceDate(r.date)} has already passed` });
    const bl = blockedOn(r.date, req.blocked);
    if (bl) return void out.push({ ...at, sev: 'r', msg: `${niceDate(r.date)} falls in ${bl.label}: no teaching` });
    if (r.start && r.end && mins(r.end) <= mins(r.start)) return void out.push({ ...at, sev: 'r', msg: 'Ends before it starts' });
    const clash = L.find((o) => o !== r && o.date === r.date && o.start && r.start && mins(o.start) < mins(r.end) && mins(r.start) < mins(o.end));
    if (clash) return void out.push({ ...at, sev: 'r', msg: `Same time as “${clash.topic}”` });
    if (r.kind !== 'kept' && !req.slots.some((s) => s.day === dayOf(r.date) && s.start === r.start))
      out.push({ ...at, sev: 'w', msg: `${niceDate(r.date)} ${r.start} is not one of your weekly slots` });
  });
  req.units.forEach((u) => {
    const h = L.filter((r) => r.unit === u.no).reduce((n, r) => n + (Number(r.hours) || 0), 0);
    if (h < u.hours) out.push({ unit: u.no, sev: 'r', msg: `${u.no} has ${h} of ${u.hours} required hours` });
    else if (h > u.hours) out.push({ unit: u.no, sev: 'w', msg: `${u.no} is planned for ${h} h; the syllabus asks for ${u.hours} h` });
  });
  return out;
}

export const counts = (d: PlanDraft) => {
  const c: Record<RowKind, number> = { delivered: 0, kept: 0, new: 0, changed: 0, removed: 0 };
  (d.rows ?? []).forEach((r) => c[r.kind]++);
  return c;
};
export const changesOf = (d: PlanDraft) => {
  const c = counts(d);
  return c.new + c.changed + c.removed;
};
export const liveHours = (d: PlanDraft) => live(d.rows).reduce((n, r) => n + (Number(r.hours) || 0), 0);

/* ── Fixes ── */
const markChanged = (r: KaiRow) => {
  if (r.kind === 'kept') r.kind = 'changed';
};

/**
 * Move a conflicting session to the next free slot. Later unlocked sessions move along with it so the teaching order
 * stays the same. Returns a message, or an error when the term runs out.
 */
export function moveToNextFree(d: PlanDraft, rid: string): { ok: boolean; msg: string } {
  const r = d.rows?.find((x) => x.rid === rid);
  if (!r || r.locked) return { ok: false, msg: 'This session can’t be moved' };
  sortRows(d);
  const L = live(d.rows);
  const startAt = L.indexOf(r);
  const later = L.slice(startAt).filter((x) => !x.locked && (x === r || !x.date || !r.date || x.date >= r.date));
  const before = later.map((x) => ({ x, date: x.date, start: x.start, end: x.end, hours: x.hours }));
  const from = r.date && r.date > TODAY ? r.date : addDays(TODAY, 1);
  const free = freeSlots(d.req, d.rows, { from, skip: later.map((x) => x.rid) }).filter((s) => !(s.date === r.date && s.start === r.start));
  if (free.length < later.length) return { ok: false, msg: `Moving it would push ${later.length - free.length} sessions past the end of term. Remove a session or shorten a unit first.` };
  later.forEach((x, i) => {
    const s = free[i];
    if (x.date !== s.date || x.start !== s.start) markChanged(x);
    Object.assign(x, { date: s.date, start: s.start, end: s.end, hours: s.h });
  });
  const moved = before.filter((b) => b.x !== r && (b.date !== b.x.date || b.start !== b.x.start)).length;
  sortRows(d);
  return { ok: true, msg: `Moved to ${niceDate(r.date)}, ${r.start}–${r.end}${moved ? `. ${moved} later ${moved === 1 ? 'session' : 'sessions'} moved too, to keep the teaching order` : ''}` };
}

export function addSession(d: PlanDraft, unitNo: string) {
  const u = d.req.units.find((x) => x.no === unitNo);
  if (!u || !d.rows) return null;
  const slot = freeSlots(d.req, d.rows)[0];
  const row = writeRow(d, u, `Additional session · ${u.name}`, slot, d.rows.length);
  d.rows.push(row);
  sortRows(d);
  return row;
}

export function fixAll(d: PlanDraft) {
  for (let k = 0; k < 10; k++) {
    const bad = issuesOf(d).filter((i) => i.sev === 'r');
    const rowIssue = bad.find((i) => i.rid);
    if (rowIssue) {
      if (!moveToNextFree(d, rowIssue.rid!).ok) break;
      continue;
    }
    const unitIssue = bad.find((i) => !i.rid);
    if (unitIssue) {
      if (!addSession(d, unitIssue.unit)) break;
      continue;
    }
    break;
  }
  return issuesOf(d).filter((i) => i.sev === 'r').length;
}

/* ── New draft ── */
export function freshDraft(courseId: string, extraUnits: PlanUnit[] = []): PlanDraft | null {
  const k = kaiPlanFor(courseId);
  if (!k) return null;
  const units = [...k.units, ...extraUnits.filter((e) => !k.units.some((u) => u.no === e.no))].map((u) => ({ ...u }));
  return {
    req: {
      syl: { name: k.syllabus, src: 'record', note: '' },
      units,
      outcomes: k.outcomes.map((o) => ({ ...o })),
      term: { ...k.term },
      slots: k.slots.map((s) => ({ ...s })),
      blocked: k.blocked.map((b) => ({ ...b })),
      mode: 'keep',
      note: k.note,
    },
    rows: null,
    status: 'new',
    divisions: k.divisions.filter((x) => x.defaultOn).map((x) => x.id),
    v: 0,
    seq: 0,
  };
}

/** Rows for the Sessions tab once the plan is published (delivered rows stay as the tab shows them). */
export function toSessionRows(d: PlanDraft): PlanRow[] {
  return live(d.rows)
    .filter((r) => r.kind !== 'delivered')
    .sort((a, b) => (a.date + a.start < b.date + b.start ? -1 : 1))
    .map((r) => ({
      ...(r.kind === 'kept' && r.base ? r.base : {}),
      id: r.src ?? `kai-${r.rid}-${d.v}`,
      topic: r.topic,
      co: r.co,
      bloom: r.bloom,
      activity: r.act,
      origin: r.kind === 'kept' ? (r.base?.origin ?? 'kai') : 'planned',
      unit: r.unit,
      date: r.date,
      start: r.start,
      end: r.end,
      hours: r.hours,
      objective: r.obj,
    }));
}

export const WEEKDAY_OPTIONS = WEEKDAYS;
