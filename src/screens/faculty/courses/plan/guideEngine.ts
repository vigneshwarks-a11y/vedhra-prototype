/**
 * Lesson planning with KAI: the guide's logic (pure functions, no React). What is left to plan per unit, the free
 * class dates, reading what the person typed, and the plan KAI writes. Sample generation only: no AI service is
 * connected. KAI never adds dates of its own and never replaces or moves existing sessions.
 */
import type { Bloom } from '@/data/courseSessions.sample';
import { coursePlans } from '@/data/courseSessions.sample';
import { KAI_VERBS, PLAN_WISHES, courseKaiPlans, type PlanOutcome, type PlanUnit } from '@/data/coursePlanKai.sample';
import type { PlanState } from '../workspace/CourseSessions.store';
import type { ConfirmedSyllabus } from './coursePlan.store';
import { currentPlan, dayOf, freeSlots, freshDraft, longDate, niceDate, parseISO, TODAY, type KaiRow, type PlanDraft, type PlanReq } from './planEngine';

/* ── Answers ── */
export type StepKey = 'syllabus' | 'units' | 'check' | 'dates' | 'notes';
export const STEP_KEYS: StepKey[] = ['syllabus', 'units', 'check', 'dates', 'notes'];
export type UnitEdit = { name: string; hours: number; co: string; topics: string[] };
export type Answers = {
  syllabus: boolean;
  /** Unit numbers ("Unit 4") to plan */
  units: string[];
  edits: Record<string, UnitEdit>;
  /** Wish chips (PLAN_WISHES values) */
  styles: string[];
  /** Wishes in the person's own words */
  notes: string;
  /** 0 = as many as the syllabus hours need */
  sessions: number;
  done: Partial<Record<StepKey, boolean>>;
  /** Steps whose value KAI read from typed text (✦ in the stepper) */
  inferred: Partial<Record<StepKey, boolean>>;
};
export const emptyAnswers = (): Answers => ({ syllabus: false, units: [], edits: {}, styles: [], notes: '', sessions: 0, done: {}, inferred: {} });
export const cloneAnswers = (a: Answers): Answers => JSON.parse(JSON.stringify(a)) as Answers;

/* ── Course context ── */
export type UnitState = 'none' | 'part' | 'full';
export type UnitInfo = PlanUnit & {
  n: number;
  topicList: string[];
  state: UnitState;
  /** Sessions already in the plan (delivered + upcoming) */
  planned: number;
  plannedHours: number;
  /** Syllabus topics no session covers yet */
  left: string[];
};
export type Slot = { date: string; start: string; end: string; h: number; room: string };
export type Syllabus = { name: string; version: number; confirmed: string } | null;
export type CourseCtx = {
  courseId: string;
  label: string;
  syllabus: Syllabus;
  units: UnitInfo[];
  outcomes: PlanOutcome[];
  req: PlanReq;
  base: KaiRow[];
  free: Slot[];
  slotH: number;
  term: string;
  termEnd: string;
  classes: string;
  ended: boolean;
  hod: { by: string; version: number } | null;
};

const topicsOf = (u: PlanUnit) => u.topics.split('\n').map((t) => t.trim()).filter(Boolean);
const covers = (row: string, topic: string) => {
  const r = row.toLowerCase();
  const t = topic.toLowerCase();
  return r.includes(t.slice(0, 14)) || t.includes(r.slice(0, 14));
};
export const unitNum = (no: string) => Number(no.replace(/\D+/g, '')) || 0;

/** Everything the guide needs about a course, from the syllabus, the timetable and the current session plan. */
export function courseCtx(courseId: string, code: string, title: string, sessions: PlanState | undefined, extraUnits: PlanUnit[], confirmed?: ConfirmedSyllabus): CourseCtx | null {
  const kp = courseKaiPlans[courseId];
  const d = freshDraft(courseId, extraUnits);
  if (!kp || !d) return null;
  const req = d.req;
  if (confirmed) {
    req.units = confirmed.units.map((u) => ({ ...u }));
    req.outcomes = confirmed.outcomes.map((o) => ({ ...o }));
    req.syl = { name: confirmed.name, src: 'upload', note: '' };
  }
  const syllabus: Syllabus = confirmed
    ? { name: confirmed.name, version: confirmed.version, confirmed: confirmed.confirmed }
    : kp.confirmed
      ? { name: kp.syllabus, version: kp.confirmed.version, confirmed: kp.confirmed.on }
      : null;
  const { delivered, kept } = currentPlan(courseId, req, sessions);
  const base = [...delivered, ...kept];
  const units: UnitInfo[] = req.units.map((u) => {
    const rows = base.filter((r) => r.unit === u.no);
    const list = topicsOf(u);
    const left = list.filter((t) => !rows.some((r) => covers(r.topic, t)));
    const plannedHours = rows.reduce((n, r) => n + (Number(r.hours) || 0), 0);
    const state: UnitState = !rows.length ? 'none' : left.length === 0 ? 'full' : 'part';
    return { ...u, n: unitNum(u.no), topicList: list, state, planned: rows.length, plannedHours, left };
  });
  const free = freeSlots(req, base);
  const hours = req.slots.map((s) => Math.max(0.5, (Number(s.end.slice(0, 2)) * 60 + Number(s.end.slice(3)) - Number(s.start.slice(0, 2)) * 60 - Number(s.start.slice(3))) / 60));
  const slotH = hours.length ? Math.min(...hours) : 1;
  // "Mon, Wed · 09:00–10:00 · Room 201; Fri · 11:00–12:00 · Room 201"
  const groups: { days: string[]; time: string; room: string }[] = [];
  req.slots.forEach((s) => {
    const time = `${s.start}–${s.end}`;
    const g = groups.find((x) => x.time === time && x.room === s.room);
    if (g) g.days.push(s.day);
    else groups.push({ days: [s.day], time, room: s.room });
  });
  return {
    courseId,
    label: `${code} ${title}`,
    syllabus,
    units,
    outcomes: req.outcomes,
    req,
    base,
    free,
    slotH,
    term: `${longDate(req.term.start)} to ${longDate(req.term.end)}`,
    termEnd: longDate(req.term.end),
    classes: groups.map((g) => `${g.days.join(', ')} · ${g.time} · ${g.room}`).join('; '),
    ended: req.term.end < TODAY,
    // No HoD approval step (not in the reference LMS): plans are added to the course directly.
    hod: null,
  };
}

export const plannable = (ctx: CourseCtx) => ctx.units.filter((u) => u.state !== 'full').map((u) => u.no);
export const unitByNo = (ctx: CourseCtx, no: string) => ctx.units.find((u) => u.no === no);

/** A unit as the plan will use it: the syllabus, with the person's edits on top. */
export function unitOf(ctx: CourseCtx, a: Answers, no: string) {
  const u = unitByNo(ctx, no)!;
  const e = a.edits[no];
  return {
    no,
    n: u.n,
    name: e?.name ?? u.name,
    hours: e?.hours ?? u.hours,
    co: e?.co ?? u.co,
    /** Topics to plan: every topic once edited, else what is left */
    topics: e ? e.topics : u.state === 'none' ? u.topicList : u.left,
    allTopics: e ? e.topics : u.topicList,
    state: u.state,
  };
}

/** About how many sessions a unit needs, from its hours (what is left of them for a part-planned unit). */
export function needed(ctx: CourseCtx, a: Answers, no: string) {
  const u = unitByNo(ctx, no);
  if (!u) return 0;
  const x = unitOf(ctx, a, no);
  const hours = u.state === 'none' || a.edits[no] ? x.hours : Math.max(ctx.slotH, x.hours - u.plannedHours);
  return hours > 0 ? Math.max(1, Math.ceil(hours / ctx.slotH)) : Math.max(1, x.topics.length);
}
export const totalNeeded = (ctx: CourseCtx, a: Answers) => a.units.reduce((n, v) => n + needed(ctx, a, v), 0);

/* ── Steps ── */
export const wishLabel = (v: string) => PLAN_WISHES.find((w) => w.value === v)?.label ?? v;
export const instructions = (a: Answers) =>
  a.styles
    .map(wishLabel)
    .map((s) => `${s}.`)
    .concat(a.notes ? [a.notes] : [])
    .join(' ')
    .slice(0, 1000);
export const unitNames = (a: Answers) => a.units.join(', ');
export const datesOk = (ctx: CourseCtx, a: Answers) => !ctx.ended && ctx.free.length > 0 && ctx.free.length >= a.units.length;
export const requiredDone = (ctx: CourseCtx, a: Answers) => a.syllabus && !!ctx.syllabus && a.units.length > 0 && !!a.done.check && !!a.done.dates && datesOk(ctx, a);
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export function stepValue(ctx: CourseCtx, a: Answers, k: StepKey): string {
  if (k === 'syllabus') return a.syllabus && ctx.syllabus ? `${ctx.syllabus.name} · v${ctx.syllabus.version}` : '';
  if (k === 'units') return unitNames(a);
  if (k === 'check') return a.done.check ? (Object.keys(a.edits).length ? 'Checked, with changes' : 'Checked') : '';
  if (k === 'dates') return a.done.dates ? `${a.sessions ? `${plural(a.sessions, 'session')} · ` : ''}${plural(ctx.free.length, 'free class', 'free classes')}` : '';
  return instructions(a) || (a.done.notes ? 'Nothing special' : '');
}
export function stepFilled(ctx: CourseCtx, a: Answers, k: StepKey): boolean {
  if (k === 'syllabus') return a.syllabus && !!ctx.syllabus;
  if (k === 'units') return a.units.length > 0;
  if (k === 'check') return !!a.done.check;
  if (k === 'dates') return !!a.done.dates && datesOk(ctx, a);
  return !!a.done.notes;
}
export const STEP_LABEL: Record<StepKey, string> = { syllabus: 'Syllabus', units: 'Units', check: 'Check', dates: 'Class dates', notes: 'Wishes' };

/** The next question: the first required step not answered yet, then the optional wishes, then the summary. */
export function nextStep(ctx: CourseCtx, a: Answers): StepKey | 'final' {
  return STEP_KEYS.find((k) => !stepFilled(ctx, a, k) && (k !== 'notes' || !a.done.notes)) ?? 'final';
}

/** What KAI says about the class dates (step 4). */
export function datesText(ctx: CourseCtx, a: Answers): { text: string; kind: 'fit' | 'short' | 'fewer' | 'none' | 'ended' | 'cap' } {
  const base = `I'll put the sessions on the class dates from your timetable: ${ctx.term}, ${ctx.classes}. I never add dates of my own, and I skip the exams and holidays in the academic calendar.`;
  const free = ctx.free.length;
  if (ctx.ended)
    return { kind: 'ended', text: `${base} These class dates end on ${ctx.termEnd}, which has already passed, so there are no classes left to plan on. Ask for the timetable to be set to the current term, then open Lesson planning again.` };
  if (!free) return { kind: 'none', text: `${base} There are no free classes left in your timetable this term, so there is nothing I can plan. More classes have to be added to the timetable first.` };
  if (free < a.units.length)
    return { kind: 'fewer', text: `${base} There are only ${plural(free, 'free class', 'free classes')} left, fewer than the ${a.units.length} units you chose, so not every unit can get a session. Choose at most ${free} ${free === 1 ? 'unit' : 'units'}, or ask for more classes to be added to the timetable.` };
  if (a.sessions)
    return {
      kind: 'cap',
      text:
        a.sessions <= free
          ? `${base} You asked for ${plural(a.sessions, 'session')}, so I'll fit these units into ${a.sessions} of the ${free} free classes, shared out by each unit's hours.`
          : `${base} You asked for ${plural(a.sessions, 'session')}, but there are only ${free} free classes, so I'll use all ${free} of them, shared out by each unit's hours.`,
    };
  const need = totalNeeded(ctx, a);
  return need <= free
    ? { kind: 'fit', text: `${base} There are ${free} free classes left for the about ${need} sessions these units need, so everything fits.` }
    : { kind: 'short', text: `${base} There are only ${free} free classes for the about ${need} sessions these units need, so some sessions will cover two topics. No dates will be added.` };
}

/* ── Reading typed text ── */
export type Update = { key: 'units'; mode: 'set' | 'add' | 'remove'; values: string[] } | { key: 'sessions'; value: number } | { key: 'notes'; text: string } | { key: 'styles'; values: string[] };
export type Reading = { updates: Update[]; understood: string[]; question?: string; missing: string[]; yes?: boolean };

const WORDS: Record<string, string> = { one: '1', two: '2', three: '3', four: '4', five: '5', six: '6', seven: '7', eight: '8', nine: '9', ten: '10', twelve: '12', fifteen: '15', twenty: '20' };
const STYLE_RX: [string, RegExp][] = [
  ['lab', /\blabs?\b[^.,;]*\b(every|each|per|a)\s+week|\bweekly\s+labs?\b/i],
  ['revision', /\brevision\b|\brevise\b|\bbefore (the )?exams?\b/i],
  ['practice', /\b(more )?practi[cs]e\b|\bexercises\b|\bworked problems\b/i],
  ['cases', /\bcase[- ]?stud(y|ies)\b|\bcases\b/i],
];
const NOTE_RX = /\b(language|simple|simpler|plain|examples?|group|discussion|quiz|quizzes|tutorials?|activit(y|ies)|videos?|homework|interactive|slow|pace|recap|real[- ]life|everyday|fridays?|mondays?|wednesdays?|hands[- ]on|demo|demonstrations?|stor(y|ies)|light|easy|harder|depth|reading|readings)\b/i;
const VAGUE_RX = /\b(not sure|unsure|hmm+|maybe|change|different|something|edit|update|redo|other|don'?t know|idk|help|what|wait)\b/i;
export const YES_RX = /^(yes|yep|yeah|ok|okay|sure|correct|right|fine|go ahead|looks (good|right|fine)|that'?s (right|fine|correct)|confirm|continue)\b/i;
const cleanClause = (c: string) =>
  c
    .trim()
    .replace(/^(and|also|but|please|plus|then)\s+/i, '')
    .replace(/[.!]+$/, '')
    .trim();

export function interpret(text: string, ctx: CourseCtx, a: Answers): Reading {
  const out: Reading = { updates: [], understood: [], missing: [] };
  let rest = ` ${text.replace(/[“”"]/g, '')} `;
  if (/\bunits?\b|\bpracticals?\b/i.test(rest)) rest = rest.replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)\b/gi, (w) => WORDS[w.toLowerCase()]);
  const known = new Set(ctx.units.map((u) => u.n));
  const prefix = ctx.units[0]?.no.replace(/\s*\d+$/, '') ?? 'Unit';

  // Units: "unit 3", "units 3 and 4", "units 4-6", "all units"
  const unitRx = /\b(?:units?|practicals?|u)\s*((?:\d+)(?:\s*(?:,|and|&|or|to|-|–)\s*\d+)*)/gi;
  const sets: { mode: 'set' | 'add' | 'remove'; nums: number[] }[] = [];
  rest = rest.replace(unitRx, (_m, list: string, offset: number, whole: string) => {
    const nums: number[] = [];
    list.replace(/(\d+)\s*(?:to|-|–)\s*(\d+)/g, (_x: string, x: string, y: string) => {
      for (let i = Number(x); i <= Number(y) && i - Number(x) < 20; i++) nums.push(i);
      return '';
    });
    (list.replace(/(\d+)\s*(?:to|-|–)\s*(\d+)/g, '').match(/\d+/g) ?? []).forEach((n) => nums.push(Number(n)));
    const before = whole.slice(Math.max(0, offset - 32), offset).toLowerCase();
    const mode = /\b(remove|drop|skip|without|except|exclude|leave out|not|no|don'?t)\b[^,.;]*$/.test(before) ? 'remove' : /\b(add|also|include|plus|and also)\b[^,.;]*$/.test(before) ? 'add' : 'set';
    sets.push({ mode, nums: [...new Set(nums)] });
    return ' ';
  });
  if (/\b(all|every|whole|all the|everything)\b[^.,;]*\b(units?|course|left|remaining)\b|\beverything left\b/i.test(rest)) {
    sets.push({ mode: 'set', nums: ctx.units.filter((u) => u.state !== 'full').map((u) => u.n) });
    rest = rest.replace(/\b(plan )?(all|every|the whole|everything)[^.,;]*\b(units?|course|left|remaining)\b/gi, ' ');
  }
  sets.forEach((st) => {
    const missing = st.nums.filter((n) => !known.has(n));
    missing.forEach((n) => out.missing.push(`${prefix} ${n}`));
    const values = st.nums.filter((n) => known.has(n)).map((n) => ctx.units.find((u) => u.n === n)!.no);
    if (!values.length) return;
    out.updates.push({ key: 'units', mode: st.mode, values });
    const ok = values.filter((v) => unitByNo(ctx, v)?.state !== 'full');
    if (!ok.length && st.mode !== 'remove') return;
    out.understood.push(st.mode === 'set' ? (ok.length === 1 ? `${ok[0]} only` : ok.join(', ')) : st.mode === 'add' ? `Add ${ok.join(', ')}` : `Without ${values.join(', ')}`);
  });

  // Sessions: "in about 4 sessions", "2 sessions per unit"
  rest = rest.replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten|twelve|fifteen|twenty)\b(?=\s+(sessions?|classes|lectures|periods))/gi, (w) => WORDS[w.toLowerCase()]);
  const sm = rest.match(/(\d+)\s*(sessions?|classes|lectures|periods|slots)(\s+(per|a|for each|each)\s+(unit|practical))?/i);
  if (sm) {
    let n = Number(sm[1]);
    if (sm[3]) {
      const count = Math.max(1, sets.length ? out.updates.filter((u) => u.key === 'units').reduce((x, u) => x + (u.key === 'units' ? u.values.length : 0), 0) : a.units.length);
      n *= count;
    }
    if (n > 0 && n <= 500) {
      out.updates.push({ key: 'sessions', value: n });
      out.understood.push(plural(n, 'session'));
    }
    rest = rest.replace(sm[0], ' ');
  }

  // Wishes and notes, clause by clause
  const styles: string[] = [];
  const notes: string[] = [];
  rest
    .split(/[,;.]|\band\b(?=\s+(?:keep|make|add|use|include|have|with|more|less|a|an|some|no|focus|start|end|put|give))|\bwith\b(?=\s+(?:a|an|some|more))/i)
    .map(cleanClause)
    .filter((c) => c.replace(/\b(only|just|plan|in|about|around|the|please|for|me|it|them|of|and|with)\b/gi, '').trim().length > 2)
    .forEach((c) => {
      const style = STYLE_RX.find(([, rx]) => rx.test(c));
      if (style) {
        if (!styles.includes(style[0])) styles.push(style[0]);
        // anything else in the clause ("a lab every week in simple language") still counts as a note
        const extra = cleanClause(c.replace(STYLE_RX.find(([v]) => v === style[0])![1], ''));
        if (extra && NOTE_RX.test(extra)) notes.push(extra);
      } else if (NOTE_RX.test(c)) notes.push(c.charAt(0).toLowerCase() + c.slice(1));
    });
  if (styles.length) {
    out.updates.push({ key: 'styles', values: styles });
    styles.forEach((v) => out.understood.push(wishLabel(v)));
  }
  if (notes.length) {
    const t = notes.join('. ');
    out.updates.push({ key: 'notes', text: t });
    notes.forEach((n) => out.understood.push(n));
  }
  if (!out.updates.length && !out.missing.length) {
    if (YES_RX.test(text.trim())) out.yes = true;
    else if (VAGUE_RX.test(text) || text.trim().split(/\s+/).length <= 2) out.question = 'Do you want to add or remove units, or change the notes or sessions?';
  }
  return out;
}

/* ── Writing the plan ── */
export type BuildPart = { unit: string; name: string; colour: number; titles: string[] };
export type Written = { draft: PlanDraft; parts: BuildPart[]; notes: string[]; placed: number; freeCount: number; topics: string[] };

const VERB_ROT: [string, Bloom][] = KAI_VERBS;
const METHOD_ROT: { method: string; act: string }[] = [
  { method: 'Lecture with examples', act: 'Lecture with examples, then a two-question check' },
  { method: 'Think-pair-share', act: 'Think-pair-share on a research finding' },
  { method: 'Demonstration', act: 'Short demonstration in class, then discuss the results' },
  { method: 'Case discussion', act: 'Case discussion in small groups' },
];
const lowerFirst = (t: string) => t.replace(/^([A-Z])([a-z])/, (_, x: string, y: string) => x.toLowerCase() + y);
const joinTopics = (t: string[]) => (t.length <= 1 ? t[0] ?? '' : t.length === 2 ? `${t[0]} and ${lowerFirst(t[1])}` : `${t.slice(0, -1).join(', ')} and ${lowerFirst(t[t.length - 1])}`);
const isoWeek = (d: string) => {
  const x = parseISO(d);
  const day = (x.getDay() + 6) % 7;
  x.setDate(x.getDate() - day);
  return x.toDateString();
};

/** Shares `total` sessions over units by weight (each unit at least one). */
function share(total: number, weights: number[]) {
  const n = weights.length;
  if (!n) return [];
  if (total <= n) return weights.map((_, i) => (i < total ? 1 : 0));
  const sum = weights.reduce((x, w) => x + Math.max(0.1, w), 0);
  const raw = weights.map((w) => (Math.max(0.1, w) / sum) * (total - n));
  const out = raw.map((r) => 1 + Math.floor(r));
  let left = total - out.reduce((x, y) => x + y, 0);
  raw
    .map((r, i) => ({ i, f: r - Math.floor(r) }))
    .sort((p, q) => q.f - p.f)
    .forEach(({ i }) => {
      if (left > 0) {
        out[i]++;
        left--;
      }
    });
  return out;
}

/** KAI writes the sessions for the chosen units on the free class dates. Existing sessions stay as they are. */
export function writePlan(ctx: CourseCtx, a: Answers, v = 0): Written {
  const draft: PlanDraft = {
    req: { ...ctx.req, units: ctx.req.units.map((u) => (a.edits[u.no] ? { ...u, name: a.edits[u.no].name, hours: a.edits[u.no].hours, co: a.edits[u.no].co, topics: a.edits[u.no].topics.join('\n') } : { ...u })), note: instructions(a) },
    // Existing sessions stay exactly as they are: locked, so the checks and the publish step only look at KAI's new rows
    rows: ctx.base.map((r) => ({ ...r, locked: true })),
    status: 'new',
    divisions: (courseKaiPlans[ctx.courseId]?.divisions ?? []).filter((x) => x.defaultOn).map((x) => x.id),
    v,
    seq: 0,
  };
  const chosen = ctx.units.filter((u) => a.units.includes(u.no)).map((u) => unitOf(ctx, a, u.no));
  const needs = chosen.map((u) => needed(ctx, a, u.no));
  const want = a.sessions ? a.sessions : needs.reduce((x, y) => x + y, 0);
  const total = Math.min(want, ctx.free.length);
  const counts = total >= needs.reduce((x, y) => x + y, 0) && !a.sessions ? needs : share(total, a.sessions ? chosen.map((u) => u.hours || u.topics.length) : needs);
  const notes: string[] = [];
  const parts: BuildPart[] = [];
  const allTopics: string[] = [];
  let si = 0;
  let seq = 0;
  const lab = a.styles.includes('lab');
  const labWeeks = new Set<string>();
  const labRoom = ctx.req.slots.find((s) => /lab/i.test(s.room))?.room ?? 'Psych Lab 2';
  chosen.forEach((u, ui) => {
    const n = counts[ui] ?? 0;
    const colour = ui % 6;
    const topics = u.topics.length ? u.topics : [`${u.name}: practice`];
    // group topics into n sessions (two topics share a session when there are fewer classes than topics)
    const groups: string[][] = [];
    if (n >= topics.length) {
      // one session per topic; extra classes become practice sessions, and a review topic stays last
      const reviewLast = /review/i.test(topics[topics.length - 1] ?? '');
      const core = reviewLast ? topics.slice(0, -1) : topics;
      core.forEach((t) => groups.push([t]));
      const extras = n - topics.length;
      for (let i = 0; i < extras; i++) groups.push([!reviewLast && i === extras - 1 ? `${u.no} review` : `Practice: ${core[i % Math.max(1, core.length)] ?? u.name}`]);
      if (reviewLast) groups.push([topics[topics.length - 1]]);
    } else {
      for (let i = 0; i < n; i++) groups.push(topics.slice(Math.floor((i * topics.length) / n), Math.floor(((i + 1) * topics.length) / n)));
      if (n > 0) notes.push(`${u.no} has ${plural(n, 'session')} for ${plural(topics.length, 'topic')}, so some sessions cover two topics.`);
    }
    const titles: string[] = [];
    groups.forEach((g, gi) => {
      const slot = ctx.free[si++];
      if (!slot) return;
      seq++;
      const k = (gi + ui + v) % VERB_ROT.length;
      const [verb, bloom] = VERB_ROT[k];
      let m = METHOD_ROT[(gi + ui + v) % METHOD_ROT.length];
      if (a.styles.includes('practice') && gi % 3 === 2) m = { method: 'Practice session', act: 'Practice session: worked problems in pairs, then a check' };
      if (a.styles.includes('cases') && gi % 3 === 1) m = { method: 'Case discussion', act: 'Case study in small groups, then each group reports back' };
      if (/review|revision/i.test(g[0])) m = { method: 'Revision', act: 'Revision with practice questions, then discuss the most-missed item' };
      if (lab && !labWeeks.has(isoWeek(slot.date)) && dayOf(slot.date) !== 'Mon') {
        labWeeks.add(isoWeek(slot.date));
        m = { method: 'Lab activity', act: `Lab activity · ${labRoom}` };
      }
      const title = joinTopics(g);
      titles.push(title);
      allTopics.push(...g);
      draft.rows!.push({
        rid: `g${seq}`,
        unit: u.no,
        kind: 'new',
        topic: title,
        date: slot.date,
        start: slot.start,
        end: slot.end,
        hours: slot.h,
        obj: `Students can ${verb} ${lowerFirst(g.join(' and ').replace(/^Practice: /, ''))}.`,
        co: u.co.split(/[\s,;]+/)[0] || u.co,
        bloom,
        act: m.act,
        method: m.method,
        topics: g,
        locked: false,
      });
    });
    parts.push({ unit: u.no, name: u.name, colour, titles });
  });
  // A revision session before the end-semester exams, if a free class is left
  if (a.styles.includes('revision')) {
    const slot = ctx.free[si];
    const last = chosen[chosen.length - 1];
    if (slot && last) {
      si++;
      seq++;
      draft.rows!.push({ rid: `g${seq}`, unit: last.no, kind: 'new', topic: `Revision before the end-semester exams`, date: slot.date, start: slot.start, end: slot.end, hours: slot.h, obj: `Students can apply what they learnt in ${chosen.map((c) => c.no).join(', ')} to exam-style questions.`, co: last.co.split(/[\s,;]+/)[0] || last.co, bloom: 'Apply', act: 'Revision with past exam questions in pairs', method: 'Revision', topics: [], locked: false });
      parts[parts.length - 1]?.titles.push('Revision before the end-semester exams');
    } else notes.push('There was no free class left for a revision session before the exams.');
  }
  const placed = si > ctx.free.length ? ctx.free.length : si;
  const blocked = ctx.req.blocked.filter((b) => b.to >= TODAY).map((b) => b.label.toLowerCase());
  if (blocked.length) notes.push(`No session is placed in the ${blocked.slice(0, 2).join(' or the ')}; those dates come from the academic calendar.`);
  if (lab) notes.push(`Lab sessions are marked “Lab activity”. Book ${labRoom} for them.`);
  if (a.notes) notes.push(`Your note is kept with the plan: “${a.notes}”.`);
  return { draft, parts, notes, placed, freeCount: ctx.free.length, topics: allTopics };
}

/** Sessions KAI wrote, in date order. */
export const newRows = (d: PlanDraft | null | undefined) => (d?.rows ?? []).filter((r) => r.kind === 'new').sort((x, y) => (x.date + x.start < y.date + y.start ? -1 : 1));

/** KAI rewrites sessions with an instruction (sample: fixed patterns, no AI service). */
export function rewriteRows(rows: KaiRow[], instruction: string, ctxRoom = 'Psych Lab 2') {
  const t = instruction.toLowerCase();
  rows.forEach((r, i) => {
    r.rewritten = true;
    if (/active|engag|interactive/.test(t)) {
      const opts = [
        { method: 'Think-pair-share', act: 'Think-pair-share, then two pairs present', bloom: 'Analyse' as Bloom },
        { method: 'Case discussion', act: 'Jigsaw reading in groups of three, then a class debrief', bloom: 'Analyse' as Bloom },
        { method: 'Demonstration', act: 'Mini-experiment with the class’s own data', bloom: 'Apply' as Bloom },
      ];
      Object.assign(r, opts[i % opts.length]);
    } else if (/quiz/.test(t)) {
      r.act = `${r.act.split(',')[0]}, then a five-question practice quiz`;
      if (i === rows.length - 1) r.method = 'Practice session';
    } else if (/lab/.test(t)) {
      if (i === 0 || i % 3 === 0) Object.assign(r, { method: 'Lab activity', act: `Lab activity · ${ctxRoom}`, bloom: 'Apply' as Bloom });
    } else if (/simple|plain|easy|language/.test(t)) {
      r.obj = r.obj.replace(/^Students can (\w+)/, (_m, v: string) => `Students can ${v === 'evaluate' || v === 'analyse' ? 'explain' : v}`).replace(/\.$/, ', in plain words.');
      if (r.bloom === 'Evaluate' || r.bloom === 'Analyse') r.bloom = 'Understand';
    } else {
      r.act = `${r.act.replace(/ · as you asked:.*$/, '')} · as you asked: ${instruction.trim().replace(/[.]+$/, '')}`;
    }
  });
}

/** "27/11/26, 14:47" */
export function stamp(d = new Date()) {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${String(d.getFullYear()).slice(2)}, ${p(d.getHours())}:${p(d.getMinutes())}`;
}

/** Date range of a plan: "21 Dec to 12 Feb" */
export function rangeOf(rows: KaiRow[]) {
  const dated = rows.filter((r) => r.date).map((r) => r.date).sort();
  if (!dated.length) return '';
  const f = niceDate(dated[0]).replace(/^\w+ /, '');
  const l = niceDate(dated[dated.length - 1]).replace(/^\w+ /, '');
  return f === l ? f : `${f} to ${l}`;
}

export const hasDelivered = (courseId: string) => (coursePlans[courseId]?.delivered.length ?? 0) > 0;
