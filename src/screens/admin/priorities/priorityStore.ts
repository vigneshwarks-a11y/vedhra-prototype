/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useSyncExternalStore } from 'react';
import { researchMeasures } from '@/screens/admin/journeys/ranking/rankingJourney';
import { chairParts, chairState } from '@/screens/admin/chair/chairApi';
import { adminRoleNow } from '@/screens/admin/adminRole';
import { assign, assignmentsNow, decide, recordOutcome, save as saveAssignments, sendUp, shortName, useAssignments, type Assignment } from '@/screens/admin/assign/assignStore';
import { setTargetValue, type TargetId } from '@/screens/admin/targets/targetStore';
import { logAudit } from '@/store/audit';
import { outcomeOf, useJourney } from '@/data/shared/retentionJourney';
import { totals as placedTotals } from '@/data/shared/placement';
// History reads the cockpit and the brief: loaded on demand, so no import cycle through the cockpit
const toHistory = (f: (h: typeof import('@/store/history')) => void) => void import('@/store/history').then(f);
import { registerSearch, unregisterSearch } from '@/components/dataTrust';
import { scopeLabel, scopeString, type ScopeParts } from '@/store/scope';
import { CATEGORIES, PILLAR_OF_CATEGORY, categoryOfGoal, seedGoals, topicOfCategory, type Option, type TopicId } from './priorityData';
/** Strategic Goals that carry a group target (targetStore): editing the goal's target edits that target */
const GOAL_TARGET: Record<string, TargetId> = { 'g-ret': 'retention', 'g-coll': 'collection' };

/**
 * Priorities store (Rubina's /priorities over our Strategic Goals). ONE list of objectives:
 * - the Chairman's Strategic Goals (chair state `vedhra.chair.state.v2`, approved with KAI; their figures stay live);
 * - three objectives the goals did not cover, worked out from the group's figures (priorityData seedGoals);
 * - priorities added here by hand or from Ask ("Set as a priority").
 * This store keeps only what the goals did not have: hand-added priorities, edits (status, progress note, labels), the
 * lens chosen and the options approved. Saved in this browser under `vedhra.priorities.v1` (Reset demonstration clears it).
 * A priority added by a role other than the Chairman or Vice-Chancellor is a proposal: owner → VC → Chairman, through
 * the shared Tasks approvals, and its stage is read back from them.
 */
export type StatusKind = 'healthy' | 'poor_performance' | 'pending_verification' | 'missing_data' | 'external_estimate';
export const STATUS: Record<StatusKind, { label: string; tone: 'success' | 'danger' | 'warning' | 'neutral' | 'info' }> = {
  healthy: { label: 'Healthy', tone: 'success' },
  poor_performance: { label: 'Poor performance', tone: 'danger' },
  pending_verification: { label: 'Pending verification', tone: 'warning' },
  missing_data: { label: 'Missing data', tone: 'neutral' },
  external_estimate: { label: 'External estimate', tone: 'info' },
};
/** The four the Update dialog offers (Rubina's select) */
export const STATUS_CHOICES: StatusKind[] = ['healthy', 'poor_performance', 'pending_verification', 'external_estimate'];
export type Health = 'all' | 'attention' | 'pending' | 'ontrack';
export const healthOf = (k: StatusKind): Exclude<Health, 'all'> => (k === 'poor_performance' ? 'attention' : k === 'pending_verification' || k === 'missing_data' ? 'pending' : 'ontrack');

export type Stage = 'active' | 'withVC' | 'vcApproved' | 'withChairman' | 'returned';
export const STAGE_LABEL: Record<Exclude<Stage, 'active'>, string> = { withVC: 'Proposed · with the Vice-Chancellor', vcApproved: 'Reviewed by the Vice-Chancellor · send to the Chairman', withChairman: 'Proposed · with the Chairman', returned: 'Returned' };

export type Objective = {
  id: string;
  title: string;
  category: string;
  topic: TopicId;
  owner: string;
  ownerKey?: string;
  currentText: string;
  targetText: string;
  /** Table columns (Priorities list): the baseline, current and target figures on their own, without the deadline */
  baselineValue?: string;
  currentValue?: string;
  targetValue?: string;
  /** 0–100 */
  progress: number;
  /** The insight line under the bar */
  note: string;
  statusKind: StatusKind;
  /** goalStatus label for goals with a measure (On track / At risk / Off track / Achieved), else the status label */
  statusLabel: string;
  origin: 'goal' | 'seed' | 'manual';
  stage: Stage;
  /** Numeric goal (goals and seeds): baseline, target, current, unit, history, deadline… */
  goal?: any;
  deadline?: string;
  review?: string;
  /** The approved option's target, once one is approved */
  plan?: string;
  /** Where its connected journey runs (Tasks objective, or the retention journey) */
  journeyTo?: string;
  createdBy?: string;
  /** Where a hand-added priority came from ('ask' = Ask Vedhra "Set as a priority"); its note keeps the question */
  from?: string;
  /** Figures are live from the shared sources (cannot be typed over) */
  live: boolean;
  /** Institutional scope: 'group', an institution ('ku'), a department ('ku/comp') or a programme ('ku/comp/…') */
  scope: string;
  scopeLabel: string;
};

type Manual = { id: string; title: string; category: string; owner: string; currentText: string; targetText: string; note: string; progress: number; createdBy: string; createdAt: number; from?: string; baselineText?: string; deadline?: string; scope?: string };
/**
 * What Update priority can change (Garima, 21 Dec: category, owner, baseline, current value, target, progress, deadline
 * and status all editable). For a measured objective the figures are numbers (`baseline`, `current`, `target`): a goal's
 * are written into the Strategic Goals (one source, the cockpit reads the same), a worked-out objective's are kept here;
 * its progress follows from them. A hand-added objective keeps text figures and a typed progress.
 */
export type Edit = Partial<Pick<Objective, 'title' | 'owner' | 'category' | 'currentText' | 'targetText' | 'note' | 'statusKind' | 'progress' | 'deadline'>> & { baselineText?: string; baseline?: number; current?: number; target?: number };
type State = { manual: Manual[]; edits: Record<string, Edit>; lens: Record<string, string>; approved: Record<string, Record<string, string>>; plan: Record<string, string> };

const KEY = 'vedhra.priorities.v1';
const empty = (): State => ({ manual: [], edits: {}, lens: {}, approved: {}, plan: {} });
let state: State = (() => {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) || 'null');
    return r ? { ...empty(), ...r } : empty();
  } catch {
    return empty();
  }
})();
const listeners = new Set<() => void>();
function save(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* this visit only */
  }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      try {
        state = { ...empty(), ...JSON.parse(e.newValue || 'null') };
      } catch {
        state = empty();
      }
      listeners.forEach((l) => l());
    }
  });
export const usePriorityState = () => useSyncExternalStore(subscribe, () => state);
export const priorityStateNow = () => state;

/* ── Who is who ── */
const PERSONA: [RegExp, string][] = [
  [/Vice-Chancellor|Karthik Rao|Chief Executive/, 'vc'],
  [/Finance Head|Priya Nair/, 'finance'],
  [/Dean of Academics|Lakshmi Rao/, 'dean'],
  [/Head of Admissions|Admissions Head|Ravi Kumar/, 'admissions'],
  [/Controller of Exam|Meera Kulkarni/, 'exams'],
  [/Dean, Research|Dean of Research|Farhan Qureshi/, 'research'],
  [/Placement|Nandini Shetty/, 'placement'],
  [/Chief Information|CIO|Arjun Bhat/, 'cio'],
  [/Suresh Rao|Head of Computing|Head of Department/, 'dept'],
  [/Chairman|Raghav Menon/, 'super'],
];
export const ownerKeyOf = (who: string) => PERSONA.find(([re]) => re.test(who))?.[1];
/** People an objective can be given to (the admin personas) */
export const OWNERS = [
  'Prof. Anil Deshpande, Vice-Chancellor',
  'Ms. Priya Nair, Finance Head',
  'Prof. Lakshmi Rao, Dean of Academics',
  'Mr. Ravi Kumar, Head of Admissions',
  'Dr. Meera Kulkarni, Controller of Examinations',
  'Prof. Farhan Qureshi, Dean of Research',
  'Ms. Nandini Shetty, Head of Placements',
  'Mr. Arjun Bhat, Chief Information and Digital Officer',
  'Dr. Suresh Rao, Head of Computing',
];
const FULL = new Set(['super', 'vc']);
export const canFull = (role: string) => FULL.has(role);
export const canEdit = (o: Objective, role: string) => canFull(role) || o.ownerKey === role || (o.origin === 'manual' && o.createdBy === role);
/** Lenses, options and Approve: Chairman, Vice-Chancellor and the objective's owner (requirements §C) */
export const canApprove = (o: Objective, role: string) => o.stage === 'active' && (canFull(role) || o.ownerKey === role);

/* ── Building the one list ── */
function kindFromGoal(g: any, st: { label: string; tone: string }): StatusKind {
  if (st.tone === 'danger' || st.tone === 'warning') return 'poor_performance';
  if (g.kind) return g.kind as StatusKind;
  return g.estimate ? 'external_estimate' : 'healthy';
}
function unitWord(g: any) {
  if (g.unit === '%' || g.unit === '% of budget') return g.unit === '% of budget' ? ' of budget' : '';
  if (String(g.unit).startsWith('%')) return String(g.unit).slice(1);
  if (g.unit === '₹ LPA') return ' median';
  return ` ${g.unit}`;
}
function journeyOf(id: string, st: Record<string, Assignment>) {
  if (id === 'g-ret') return '/admin/retention?tab=goal';
  const a = Object.values(st).find((x) => x.kind === 'objective' && (x.data as { goalId?: string } | undefined)?.goalId === id);
  return a ? `/admin/assigned/${a.id}` : undefined;
}
function stageOf(m: Manual, st: Record<string, Assignment>): Stage {
  if (FULL.has(m.createdBy)) return 'active';
  const ap = Object.values(st)
    .filter((a) => a.itemId === `prio-${m.id}` && a.kind === 'approval')
    .sort((a, b) => b.steps[0].at - a.steps[0].at)[0];
  if (!ap) return 'active';
  if (ap.decision === 'returned') return 'returned';
  if (ap.holder === 'super') return ap.status === 'open' ? 'withChairman' : 'active';
  return ap.status === 'open' ? 'withVC' : 'vcApproved';
}

/** A goal's scope: the Strategic Goals and worked-out objectives are group-wide unless they name an institution */
const scopeOfGoal = (g: any): string => scopeString(typeof g?.scope === 'string' ? g.scope : g?.inst ? { institution: g.inst, department: g.dept, programme: g.programme } : 'group');
function fromNumeric(g0: any, origin: 'goal' | 'seed', P: any, st: Record<string, Assignment>, s: State, live: Record<string, number>): Objective {
  const e = s.edits[g0.id] ?? {};
  // A worked-out objective's edited figures and deadline (a goal's live in the Strategic Goals themselves)
  const g = { ...g0, ...(e.baseline != null ? { baseline: e.baseline } : {}), ...(e.current != null ? { current: e.current } : {}), ...(e.target != null ? { target: e.target } : {}), ...(e.deadline ? { deadline: e.deadline } : {}) };
  const goal = live[g.id] != null && e.current == null ? { ...g, current: live[g.id] } : g;
  const x = P.goalStatus(goal);
  const category = e.category ?? (origin === 'seed' ? g.category : categoryOfGoal(g));
  const proj = x.proj != null ? `Projected ${P.fmtGoal(goal, x.proj)} by ${goal.deadline}` : goal.seasonal ? 'Seasonal: compared with the same week last year' : '';
  const insight = [proj, ...(goal.risks ?? [])].filter(Boolean).join(' · ');
  const owner = e.owner ?? goal.owner;
  return {
    id: g.id,
    title: e.title ?? goal.title,
    category,
    topic: topicOfCategory(category),
    owner,
    ownerKey: ownerKeyOf(owner),
    currentText: `${P.fmtGoal(goal, goal.current)}${unitWord(goal)} (baseline ${P.fmtGoal(goal, goal.baseline)})`,
    targetText: e.targetText ?? `${P.fmtGoal(goal, goal.target)}${unitWord(goal)} by ${goal.deadline}`,
    baselineValue: `${P.fmtGoal(goal, goal.baseline)}${unitWord(goal)}`,
    currentValue: `${P.fmtGoal(goal, goal.current)}${unitWord(goal)}`,
    targetValue: e.targetText ?? `${P.fmtGoal(goal, goal.target)}${unitWord(goal)}`,
    progress: Math.max(0, Math.min(100, Math.round(x.pct))),
    note: e.note ?? insight,
    statusKind: e.statusKind ?? kindFromGoal(goal, x),
    statusLabel: x.label,
    origin,
    stage: 'active',
    goal,
    deadline: goal.deadline,
    review: goal.review,
    plan: s.plan[g.id],
    journeyTo: journeyOf(g.id, st),
    live: true,
    scope: scopeOfGoal(goal),
    scopeLabel: scopeLabel(scopeOfGoal(goal)),
  };
}
function fromManual(m: Manual, st: Record<string, Assignment>, s: State): Objective {
  const e = s.edits[m.id] ?? {};
  const kind = e.statusKind ?? (m.currentText ? 'pending_verification' : 'missing_data');
  const owner = e.owner ?? m.owner;
  const category = e.category ?? m.category;
  return {
    id: m.id,
    title: e.title ?? m.title,
    category,
    topic: topicOfCategory(category),
    baselineValue: m.baselineText || undefined,
    currentValue: (e.currentText ?? m.currentText) || undefined,
    targetValue: (e.targetText ?? s.plan[m.id] ?? m.targetText) || undefined,
    deadline: e.deadline ?? m.deadline,
    owner,
    ownerKey: ownerKeyOf(owner),
    currentText: e.currentText ?? m.currentText,
    targetText: e.targetText ?? s.plan[m.id] ?? m.targetText,
    progress: m.progress,
    note: e.note ?? m.note,
    statusKind: kind,
    statusLabel: STATUS[kind].label,
    origin: 'manual',
    stage: stageOf(m, st),
    plan: s.plan[m.id],
    journeyTo: journeyOf(m.id, st),
    createdBy: m.createdBy,
    from: m.from,
    live: false,
    scope: scopeString(m.scope),
    scopeLabel: scopeLabel(scopeString(m.scope)),
  };
}

/**
 * The measured value of each goal, the same figure on Strategic Goals, Priorities and the cockpit (Gap 1): an approved
 * objective's KPI (moved only by measured or simulated outcomes, never by tasks done), and first-year retention from the
 * retention journey's measured weeks even before an objective exists.
 */
export function liveGoalValues(st: Record<string, Assignment>): Record<string, number> {
  // Publication output follows the Dean of Research's recorded papers (research tasks never add to it)
  const live: Record<string, number> = { 'g-ret': outcomeOf().retention, 'g-pubs': researchMeasures().pubs };
  Object.values(st).forEach((a) => {
    const gid = (a.data as { goalId?: string } | undefined)?.goalId;
    if (gid && a.kind === 'objective' && a.metric) live[gid] = a.metric.current;
  });
  // Measures with a shared source win over a stored copy: retention (measured weeks), placement (placement records)
  live['g-ret'] = outcomeOf().retention;
  live['g-place'] = placedTotals().pct;
  return live;
}
/** Every objective, for the page that renders (reads the chair goals, assignments and this store) */
export function useObjectives(): Objective[] {
  const P = chairParts();
  const journey = useJourney();
  const ch = P.useST();
  const st = useAssignments();
  const s = usePriorityState();
  const list = useMemo(() => {
    const live = liveGoalValues(st);
    const goals = (ch.goals as any[]).filter((g) => g.status !== 'proposed').map((g) => fromNumeric(g, 'goal', P, st, s, live));
    const seeds = seedGoals().map((g) => fromNumeric(g, 'seed', P, st, s, live));
    const manual = s.manual.map((m) => fromManual(m, st, s));
    return [...goals, ...seeds, ...manual];
  }, [ch, st, s, P, journey]);
  // Global search (R-3.19): every priority, by title, category and owner
  useEffect(() => {
    unregisterSearch('Priority');
    registerSearch(list.map((o) => ({ id: o.id, kind: 'Priority', title: o.title, sub: `${o.category} · ${o.owner.split(',')[0]}${o.scope !== 'group' ? ` · ${o.scopeLabel}` : ''}`, to: `/admin/priorities/${o.id}` })));
  }, [list]);
  return list;
}

/* ── Actions ── */
const audit = (action: string, detail?: string) => logAudit({ by: adminRoleNow().name, area: 'Priorities', action, record: action, detail });
const nextId = () => `p-${Date.now().toString(36)}`;

export type NewPriority = { scope?: ScopeParts | string; title: string; category?: string; owner?: string; currentText?: string; targetText?: string; note?: string; progress?: number; from?: string; baselineText?: string; deadline?: string };

/** Case and punctuation do not make a new priority ("NIRF top 10?" = "nirf top 10") */
export const priorityKey = (t: string) => t.toLowerCase().replace(/[“”"'’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
/**
 * The idempotency key of an objective: its subject (the normalised title) AND its institutional scope (institution,
 * department, programme). "Raise retention to 90%" for Ken42 University and for the School of Design are two
 * objectives; the same title in the same scope, from any door, is one.
 */
export const objectiveKey = (title: string, scope?: ScopeParts | string) => `${priorityKey(title)}@${scopeString(scope)}`;
/** The objective already on the list with this title in this scope (Strategic Goals, worked-out and hand-added) */
export function findPriority(title: string, scope?: ScopeParts | string): { id: string; title: string; scope: string } | undefined {
  if (!priorityKey(title)) return undefined;
  const k = objectiveKey(title, scope);
  const goals = ((chairState().goals ?? []) as any[]).filter((g) => g.status !== 'proposed').map((g) => ({ id: g.id as string, title: (state.edits[g.id]?.title ?? g.title) as string, scope: scopeOfGoal(g) }));
  const seeds = seedGoals().map((g) => ({ id: g.id, title: state.edits[g.id]?.title ?? g.title, scope: scopeOfGoal(g) }));
  const manual = state.manual.map((m) => ({ id: m.id, title: state.edits[m.id]?.title ?? m.title, scope: scopeString(m.scope) }));
  return [...goals, ...seeds, ...manual].find((x) => objectiveKey(x.title, x.scope) === k);
}
/** Measures that are one objective whatever the wording (a goal already carries them): the subject of the duplicate check */
const SUBJECTS: RegExp[] = [/retention|retain/, /\bplace\b|\bplacement|\bplaced\b/, /collect/, /nirf.*\brank|\brank.*nirf/];
const subjectOf = (title: string) => SUBJECTS.findIndex((re) => re.test(priorityKey(title)));
/**
 * The ONE duplicate check for both creation doors (Strategic Goals' "New objective with KAI" and "Add priority"):
 * the same normalised title in the same institutional scope, or the same measure (retention, placement, collections,
 * NIRF) in the same scope. Returns the existing record to open instead of creating another.
 */
export function findEquivalent(title: string, scope?: ScopeParts | string): { id: string; title: string; scope: string; goal: boolean } | undefined {
  const exact = findPriority(title, scope);
  const goalIds = new Set(((chairState().goals ?? []) as any[]).map((g) => g.id as string));
  if (exact) return { ...exact, goal: goalIds.has(exact.id) };
  const sub = subjectOf(title);
  if (sub < 0) return undefined;
  const sc = scopeString(scope);
  // A title that names one institution or campus ("Raise Online retention to 92%") is not the group's measure
  if (sc === 'group' && /\bonline\b|school of design|\bsod\b|\bpune\b|bengaluru|ken42 university/i.test(title)) return undefined;
  const goals = ((chairState().goals ?? []) as any[]).filter((g) => g.status !== 'proposed').map((g) => ({ id: g.id as string, title: (state.edits[g.id]?.title ?? g.title) as string, scope: scopeOfGoal(g), goal: true }));
  const seeds = seedGoals().map((g) => ({ id: g.id, title: state.edits[g.id]?.title ?? g.title, scope: scopeOfGoal(g), goal: false }));
  const manual = state.manual.map((m) => ({ id: m.id, title: state.edits[m.id]?.title ?? m.title, scope: scopeString(m.scope), goal: false }));
  return [...goals, ...seeds, ...manual].find((x) => x.scope === sc && subjectOf(x.title) === sub);
}
/**
 * Add a priority. Chairman and Vice-Chancellor: it is active at once. Anyone else: a proposal to the Vice-Chancellor,
 * who sends it on to the Chairman (Tasks → Decisions). Returns its id and page.
 */
export function addPriority(p: NewPriority, by = adminRoleNow().key): { id: string; to: string; proposed: boolean; existing?: boolean } {
  // One record per subject: the same priority set from Today, Ask, Explore or here again opens the one already there
  const scope = scopeString(p.scope);
  const dup = findEquivalent(p.title, scope);
  if (dup) {
    audit('Opened an existing priority instead of adding a duplicate', dup.title);
    return { id: dup.id, to: `/admin/priorities/${dup.id}`, proposed: false, existing: true };
  }
  const id = nextId();
  const category = p.category && CATEGORIES.some((c) => c.name === p.category) ? p.category : guessCategory(p.title);
  const m: Manual = {
    id,
    title: p.title.trim(),
    category,
    owner: p.owner?.trim() || adminRoleNow().name + ', ' + adminRoleNow().title.split(' · ')[0],
    currentText: p.currentText?.trim() ?? '',
    targetText: p.targetText?.trim() ?? '',
    note: p.note?.trim() ?? '',
    progress: Math.max(0, Math.min(100, Math.round(p.progress ?? 0))),
    baselineText: p.baselineText?.trim() || undefined,
    deadline: p.deadline?.trim() || undefined,
    createdBy: by,
    createdAt: Date.now(),
    from: p.from,
    scope,
  };
  save({ ...state, manual: [...state.manual, m] });
  indexPriorities();
  const proposed = !FULL.has(by);
  if (proposed)
    sendUp({ itemId: `prio-${id}`, title: `Proposed priority: ${m.title}`, area: 'Strategic objective', recommend: `Review the proposed priority and send it to the Chairman. ${m.targetText ? `Target: ${m.targetText}.` : ''}`, link: `/admin/priorities/${id}`, topic: m.title.length > 42 ? `${m.title.slice(0, 40)}…` : m.title }, by, 'vc', 'Proposed in Priorities');
  audit(proposed ? 'Proposed a priority' : 'Added a priority', m.title);
  return { id, to: `/admin/priorities/${id}`, proposed };
}
const guessCategory = (t: string) => {
  const x = t.toLowerCase();
  if (/nirf|rank|qs\b/.test(x)) return 'Rankings';
  if (/naac|nba|accredit/.test(x)) return 'Accreditation';
  if (/hostel|lab|campus|infrastructure|building/.test(x)) return 'Infrastructure';
  if (/budget|spend|fee|collect|cost/.test(x)) return 'Finance & Budget';
  if (/place|salary|ctc|employ/.test(x)) return 'Placements';
  if (/brand|perception|reputation|media/.test(x)) return 'Brand & Reputation';
  if (/faculty|phd|teacher|attrition/.test(x)) return 'Faculty & Academics';
  if (/research|publication|grant|patent/.test(x)) return 'Research';
  if (/risk|retention|dropout|attendance|pass/.test(x)) return 'Student Success';
  return 'Admissions';
};

/**
 * Ask → "Set as a priority" (Today engine): adds the question or answer as a priority, with the figures the answer
 * gave as the current position. Same rules as Add priority (a proposal unless Chairman or Vice-Chancellor).
 */
export function setAsPriority(payload: { scope?: ScopeParts | string; title: string; category?: string; current?: string; target?: string; note?: string; owner?: string; source?: string }) {
  return addPriority({ title: payload.title, category: payload.category, currentText: payload.current, targetText: payload.target, note: payload.note ?? (payload.source ? `From Ask Vedhra · ${payload.source}` : 'From Ask Vedhra'), owner: payload.owner, from: 'ask', scope: payload.scope });
}

export function updatePriority(o: Objective, patch: Edit) {
  const P = chairParts();
  const num = (v?: number) => v != null && Number.isFinite(v);
  // A Strategic Goal's title, owner, figures and deadline live in the goals themselves (one source: the cockpit,
  // Strategic Goals and this page read the same goal)
  if (o.origin === 'goal') {
    const g: Record<string, unknown> = {};
    if (patch.title) g.title = patch.title;
    if (patch.owner) g.owner = patch.owner;
    if (num(patch.baseline)) g.baseline = patch.baseline;
    if (num(patch.current)) g.current = patch.current;
    if (num(patch.target)) g.target = patch.target;
    // The goal's title names its target ("Collect 95% of fees due"): keep it saying the new one
    const cur = ((chairState().goals ?? []) as any[]).find((y) => y.id === o.id);
    if (num(patch.target) && !patch.title && cur && typeof cur.title === 'string' && cur.target != null) g.title = cur.title.replace(new RegExp(`\\b${cur.target}%`), `${patch.target}%`);
    if (patch.deadline) g.deadline = patch.deadline;
    if (Object.keys(g).length) P.setST((x: any) => ({ goals: x.goals.map((y: any) => (y.id === o.id ? { ...y, ...g, ...(num(patch.current) && Array.isArray(y.history) ? { history: [...y.history.slice(0, -1), patch.current] } : {}) } : y)) }));
    // One record: the approved objective in Tasks (its owner's KPI) and the group target follow the goal
    const obj = Object.values(assignmentsNow()).find((a) => a.kind === 'objective' && (a.data as { goalId?: string } | undefined)?.goalId === o.id && a.metric);
    if (obj?.metric && (num(patch.target) || num(patch.baseline) || patch.owner)) {
      const ms = Object.values(assignmentsNow()).filter((a) => a.metric && a.metric.label === obj.metric!.label && (a.id === obj.id || a.parentId === obj.id));
      const next = { ...assignmentsNow() };
      for (const a of ms) next[a.id] = { ...a, metric: { ...a.metric!, ...(num(patch.target) ? { target: patch.target! } : {}), ...(num(patch.baseline) ? { baseline: patch.baseline! } : {}) } };
      saveAssignments(next);
    }
    if (obj?.metric && num(patch.current)) recordOutcome(obj.id, patch.current!, adminRoleNow().key, `${obj.metric.label}: ${patch.current}${obj.metric.unit ?? ''} (recorded in Strategic Goals)`);
    const tid = GOAL_TARGET[o.id];
    if (tid && num(patch.target)) setTargetValue(tid, patch.target!, adminRoleNow().name);
  }
  const keep: Edit = { ...patch };
  if (o.origin === 'goal') {
    delete keep.title;
    delete keep.owner;
    delete keep.baseline;
    delete keep.current;
    delete keep.target;
    delete keep.deadline;
  }
  if (o.live) {
    // Measured objectives: progress follows from baseline, current and target; the text forms are derived
    delete keep.currentText;
    delete keep.targetText;
    delete keep.progress;
    delete keep.baselineText;
  }
  if (o.origin === 'manual') {
    const m = state.manual.find((x) => x.id === o.id);
    if (m) {
      const nm: Manual = {
        ...m,
        ...(patch.title ? { title: patch.title } : {}),
        ...(patch.owner ? { owner: patch.owner } : {}),
        ...(patch.category && CATEGORIES.some((c) => c.name === patch.category) ? { category: patch.category } : {}),
        ...(patch.currentText != null ? { currentText: patch.currentText } : {}),
        ...(patch.targetText != null ? { targetText: patch.targetText } : {}),
        ...(patch.baselineText != null ? { baselineText: patch.baselineText } : {}),
        ...(patch.deadline != null ? { deadline: patch.deadline } : {}),
        ...(patch.note != null ? { note: patch.note } : {}),
        ...(patch.progress != null ? { progress: Math.max(0, Math.min(100, Math.round(patch.progress))) } : {}),
      };
      const ed = { ...state.edits[o.id] };
      if (patch.statusKind) ed.statusKind = patch.statusKind;
      // Hand-added figures live on the priority itself; drop older edit copies so one value wins
      delete ed.title;
      delete ed.owner;
      delete ed.category;
      delete ed.currentText;
      delete ed.targetText;
      delete ed.note;
      delete ed.deadline;
      save({ ...state, manual: state.manual.map((x) => (x.id === o.id ? nm : x)), edits: { ...state.edits, [o.id]: ed } });
      indexPriorities();
      audit('Updated a priority', describe(o, patch));
      return;
    }
  }
  save({ ...state, edits: { ...state.edits, [o.id]: { ...state.edits[o.id], ...keep } } });
  audit('Updated a priority', describe(o, patch));
  // A measured objective's target, baseline or deadline changing is an institutional decision: it goes on History
  if (o.goal && (num(patch.target) || num(patch.baseline) || (patch.deadline && patch.deadline !== o.deadline))) {
    const g = o.goal;
    toHistory(({ history, categoryOf }) => history.record({
      eventDate: new Date().toISOString().slice(0, 10),
      title: `${patch.title ?? o.title}: target revised`,
      category: categoryOf(`${o.category} ${o.title}`),
      summary: `Baseline ${patch.baseline ?? g.baseline} · target ${patch.target ?? g.target}${g.unit && String(g.unit).startsWith('%') ? '%' : ` ${g.unit ?? ''}`} by ${patch.deadline ?? g.deadline} (was ${g.baseline} → ${g.target} by ${g.deadline}). Updated in Priorities.`,
      decisionMakers: adminRoleNow().name,
      assumptions: patch.note ? [patch.note] : [],
      relatedRoute: `/admin/priorities/${o.id}`,
    }));
  }
}
const describe = (o: Objective, p: Edit) => {
  const what = Object.keys(p).filter((k) => (p as Record<string, unknown>)[k] != null && (p as Record<string, unknown>)[k] !== '');
  return `${p.title ?? o.title}${what.length ? ` (${what.join(', ')})` : ''}`;
};

export const setLens = (id: string, lens: string) => save({ ...state, lens: { ...state.lens, [id]: lens } });

/**
 * Approve an option: it joins the shared work model under the objective (objective → plan → action → task). The
 * objective's accountable owner holds the objective (created now if the Chairman had not sent it out yet); the
 * option's owner gets the action in Tasks, with the origin chip back to this priority.
 */
export function approveOption(o: Objective, opt: Option, lens: string, by = adminRoleNow().key) {
  const st = assignmentsNow();
  const topic = o.title.length > 42 ? `${o.title.slice(0, 40)}…` : o.title;
  let parent = Object.values(st).find((a) => a.kind === 'objective' && (a.data as { goalId?: string } | undefined)?.goalId === o.id);
  if (!parent) {
    const holder = o.ownerKey && o.ownerKey !== 'super' ? o.ownerKey : 'vc';
    const metric = o.goal ? { label: o.title, unit: o.goal.unit === '%' ? '%' : '', baseline: +o.goal.baseline, target: +o.goal.target, current: +o.goal.current } : undefined;
    const id = assign({ itemId: `obj-${o.id}-${holder}`, kind: 'objective', topic, title: o.title, area: 'Strategic objective', approved: true, happened: `Priority set in Priorities (${o.category}). Option approved: ${opt.title}.`, recommend: 'Open Plan with KAI: a plan by school with actions, owners, cost and predicted impact.', link: `/admin/priorities/${o.id}`, metric, data: { journey: 'objective', goalId: o.id } }, by, holder, `Accountable: ${o.title}`);
    parent = assignmentsNow()[id];
  }
  assign({ itemId: `prio-opt-${o.id}-${opt.id}`, kind: 'action', parentId: parent?.id, topic, title: opt.title, area: 'Strategic objective', approved: true, happened: `Approved in Priorities for “${o.title}”.`, recommend: opt.summary, impact: `${opt.impact} · Cost: ${opt.cost} · Trade-off: ${opt.tradeOff}`, link: `/admin/priorities/${o.id}`, data: { journey: 'action', goalId: o.id, optionId: opt.id, objectiveId: parent?.id } }, by, opt.ownerKey, opt.summary);
  save({ ...state, approved: { ...state.approved, [o.id]: { ...state.approved[o.id], [lens]: opt.id } }, plan: { ...state.plan, [o.id]: opt.targetLabel } });
  audit('Approved a priority option', `${o.title}: ${opt.title}`);
  // The decision, its assumption and its expected outcome go on the institutional timeline (History)
  toHistory(({ history, categoryOf }) => history.record({
    id: `prio-opt-${o.id}-${opt.id}`,
    eventDate: new Date().toISOString().slice(0, 10),
    title: `${opt.title} (for “${o.title}”)`,
    category: categoryOf(`${o.category} ${o.title}`),
    summary: `Option approved in Priorities. Expected impact: ${opt.impact}. Cost: ${opt.cost}. Owner: ${opt.owner}.`,
    decisionMakers: adminRoleNow().name,
    assumptions: [opt.summary, `Trade-off accepted: ${opt.tradeOff}`],
    relatedRoute: `/admin/priorities/${o.id}`,
  }));
  return shortName(opt.ownerKey);
}

/** VC review and Chairman approval of a proposed priority (the same items Tasks → Decisions shows) */
export function reviewProposal(o: Objective, how: 'forward' | 'approve' | 'return', by = adminRoleNow().key) {
  const st = assignmentsNow();
  const open = Object.values(st).filter((a) => a.itemId === `prio-${o.id}` && a.kind === 'approval' && a.status === 'open');
  if (how === 'return') {
    open.forEach((a) => decide(a.id, by, 'returned', 'Returned from Priorities'));
    audit('Returned a proposed priority', o.title);
    return;
  }
  if (how === 'forward') {
    open.filter((a) => a.holder === 'vc').forEach((a) => decide(a.id, by, 'approved', 'Reviewed; sent to the Chairman'));
    sendUp({ itemId: `prio-${o.id}`, title: `Proposed priority: ${o.title}`, area: 'Strategic objective', recommend: `Reviewed by the Vice-Chancellor. Approve to make it a group priority.${o.targetText ? ` Target: ${o.targetText}.` : ''}`, link: `/admin/priorities/${o.id}`, topic: o.title.length > 42 ? `${o.title.slice(0, 40)}…` : o.title }, by, 'super', 'Reviewed by the Vice-Chancellor');
    audit('Sent a proposed priority to the Chairman', o.title);
    return;
  }
  // Chairman approves (at any stage)
  if (!open.some((a) => a.holder === 'super')) {
    open.forEach((a) => decide(a.id, by, 'approved', 'Approved by the Chairman'));
    const id = sendUp({ itemId: `prio-${o.id}`, title: `Proposed priority: ${o.title}`, area: 'Strategic objective', link: `/admin/priorities/${o.id}` }, by, 'super');
    decide(id, by, 'approved', 'Approved in Priorities');
  } else open.forEach((a) => decide(a.id, by, 'approved', 'Approved in Priorities'));
  audit('Approved a priority', o.title);
}

/**
 * Global search without opening Priorities first: every objective (goals, worked-out and hand-added) is registered at
 * start, again whenever one is added or renamed, each opening its own page. The Priorities page refreshes the same
 * entries (same ids) with live owners.
 */
export function indexPriorities() {
  try {
    const goals = ((chairState().goals ?? []) as any[]).filter((g) => g.status !== 'proposed').map((g) => ({ id: g.id as string, title: (g.title as string) ?? '', category: categoryOfGoal(g), owner: String(g.owner ?? '') }));
    const seeds = seedGoals().map((g) => ({ id: g.id, title: state.edits[g.id]?.title ?? g.title, category: state.edits[g.id]?.category ?? g.category, owner: state.edits[g.id]?.owner ?? g.owner }));
    const manual = state.manual.map((m) => ({ id: m.id, title: m.title, category: m.category, owner: m.owner, scope: scopeString(m.scope) }));
    registerSearch([...goals, ...seeds, ...manual].map((o: { id: string; title: string; category: string; owner: string; scope?: string }) => ({ id: o.id, kind: 'Priority', title: o.title, sub: `${o.category} · ${o.owner.split(',')[0]}${o.scope && o.scope !== 'group' ? ` · ${scopeLabel(o.scope)}` : ''}`, to: `/admin/priorities/${o.id}` })));
  } catch {
    /* the cockpit is not ready yet: the Priorities page indexes when it opens */
  }
}
if (typeof window !== 'undefined') window.setTimeout(indexPriorities, 0);

/** Pillar for a hand-added priority shown in Strategic Goals */
export const pillarOf = (o: Objective) => PILLAR_OF_CATEGORY[o.category] ?? 'growth';
