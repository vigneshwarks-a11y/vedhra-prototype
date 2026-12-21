import { useMemo, useSyncExternalStore } from 'react';
import { logAudit } from '@/store/audit';
import { registerSearch } from '@/components/dataTrust/searchRegistry';
import { useAssignments, assignmentsNow } from '@/screens/admin/assign/assignStore';
import { DEFAULT_SLOT, MENTOR, RETENTION_TARGET, assignMentees, journeyNow, logSession, menteeTask, useJourney, type JourneyState, type Session } from '@/data/shared/retentionJourney';
import { AY, CAMPUSES, DEPTS, DRIVERS, PROGRAMMES, RESOLVED_EARLIER, RISK_BY_ID, RISK_COHORT, RISK_HISTORY, type Driver, type Intervention, type RiskStudent } from '@/data/shared/atRiskCohort.sample';

/**
 * Students at risk: ONE store for the admin page (Students at risk), the retention journey (Early warning, Students
 * needing attention, Recovery), the faculty mentor (Mentoring) and the student (Support plan).
 *
 * The cohort is RISK_COHORT (KAI early warning, 142 students). This store keeps what people did to it: the
 * intervention status (Unassigned → Assigned → In progress → Resolved), the owner (the faculty advisor) and the
 * history of every change (who, when, note). For the six retention-journey students it also reads the journey: a
 * mentor task from the HOD counts as Assigned and a session held by the mentor as In progress, so the journey screens
 * and this page always agree. Saved in this browser (localStorage `vedhra.atRisk.v1`), kept in step across tabs.
 */

export type { Driver, Intervention, RiskStudent } from '@/data/shared/atRiskCohort.sample';
export { RETENTION_TARGET };

export type HistoryEntry = {
  at: number;
  by: string;
  status: Intervention;
  owner: string;
  note?: string;
  what: 'Flagged' | 'Assigned' | 'Started' | 'Logged' | 'Resolved' | 'Reopened' | 'Session';
};
type Rec = { status: Intervention; owner: string; history: HistoryEntry[] };
type State = { recs: Record<string, Rec> };

const KEY = 'vedhra.atRisk.v1';
const empty = (): State => ({ recs: {} });
function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...empty(), ...JSON.parse(raw) } : empty();
  } catch {
    return empty();
  }
}
let state = load();
const subs = new Set<() => void>();
function save(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* memory only */
  }
  subs.forEach((f) => f());
}
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      state = load();
      subs.forEach((f) => f());
    }
  });
const subscribe = (f: () => void) => (subs.add(f), () => subs.delete(f));
export const atRiskStateNow = () => state;

const RANK: Record<Intervention, number> = {
  Unassigned: 0,
  Assigned: 1,
  'In progress': 2,
  Resolved: 3,
};
const DAY = 86_400_000;

/* ── one student as everyone sees it ── */
export type RiskRow = RiskStudent & {
  status: Intervention;
  owner: string;
  history: HistoryEntry[];
  multiple: boolean;
};

function seedHistory(s: RiskStudent): HistoryEntry[] {
  const h: HistoryEntry[] = [
    {
      at: s.seedAt,
      by: 'KAI early warning',
      status: 'Unassigned',
      owner: '',
      note: s.reason,
      what: 'Flagged',
    },
  ];
  if (RANK[s.seedStatus] >= 1)
    h.push({
      at: s.seedAt + DAY,
      by: s.dept === 'comp' ? 'HOD, School of Computing' : 'Head of school',
      status: 'Assigned',
      owner: s.advisor,
      what: 'Assigned',
    });
  if (RANK[s.seedStatus] >= 2)
    h.push({
      at: s.seedAt + 3 * DAY,
      by: s.advisor,
      status: 'In progress',
      owner: s.advisor,
      note: 'First mentoring meeting held',
      what: 'Started',
    });
  return h;
}
/** What the retention journey says about one of its six students */
function fromJourney(s: RiskStudent, j: JourneyState, a: ReturnType<typeof assignmentsNow>): HistoryEntry[] {
  if (!s.journey) return [];
  const out: HistoryEntry[] = [];
  const t = menteeTask(s.id, a);
  if (t) {
    const at = t.steps[0]?.at ?? Date.now();
    out.push({
      at,
      by: t.steps[0]?.by === 'dept' ? 'Dr. Suresh Rao (HOD)' : 'HOD',
      status: 'Assigned',
      owner: MENTOR,
      note: t.recommend,
      what: 'Assigned',
    });
  }
  (j.sessions[s.id] ?? []).forEach((x: Session) =>
    out.push({
      at: x.at,
      by: MENTOR,
      status: 'In progress',
      owner: MENTOR,
      note: `${x.kind} session${x.note ? `: ${x.note}` : ''}`,
      what: 'Session',
    }),
  );
  return out;
}

export function rowsOf(st: State, j: JourneyState, a: ReturnType<typeof assignmentsNow>): RiskRow[] {
  return RISK_COHORT.map((s) => {
    const rec = st.recs[s.id];
    const derived = fromJourney(s, j, a);
    const history = [...seedHistory(s), ...derived, ...(rec?.history ?? [])].sort((x, y) => x.at - y.at);
    let status: Intervention = s.seedStatus;
    let owner = RANK[s.seedStatus] ? s.advisor : '';
    for (const e of derived) if (RANK[e.status] >= RANK[status]) ((status = e.status), (owner = e.owner));
    if (rec && (RANK[rec.status] >= RANK[status] || rec.history.some((e) => e.what === 'Reopened'))) ((status = rec.status), (owner = rec.owner || owner));
    return {
      ...s,
      status,
      owner: owner || '',
      history,
      multiple: s.drivers.length > 1,
    };
  });
}

let cache: {
  st: State;
  j: JourneyState;
  a: ReturnType<typeof assignmentsNow>;
  rows: RiskRow[];
} | null = null;
/** Every flagged student now (also outside React: the Today engine and Explore) */
export function riskRowsNow(): RiskRow[] {
  const j = journeyNow();
  const a = assignmentsNow();
  if (!cache || cache.st !== state || cache.j !== j || cache.a !== a) cache = { st: state, j, a, rows: rowsOf(state, j, a) };
  return cache.rows;
}
/** React: every flagged student, re-rendering on any change here, in the retention journey or in shared tasks */
export function useRiskRows(): RiskRow[] {
  const st = useSyncExternalStore(subscribe, atRiskStateNow, atRiskStateNow);
  const j = useJourney();
  const a = useAssignments();
  return useMemo(() => rowsOf(st, j, a), [st, j, a]);
}
export const riskRow = (id: string, rows = riskRowsNow()) => rows.find((r) => r.id === id);

/* ── actions (each one is kept in the student's history and in the audit log) ── */
function write(id: string, e: Omit<HistoryEntry, 'at'>) {
  const cur = riskRow(id);
  if (!cur) return;
  const entry: HistoryEntry = { ...e, at: Date.now() };
  const rec: Rec = {
    status: e.status,
    owner: e.owner,
    history: [...(state.recs[id]?.history ?? []), entry],
  };
  save({ ...state, recs: { ...state.recs, [id]: rec } });
  logAudit({
    by: e.by,
    area: 'Students at risk',
    action: `${e.what}: ${cur.name}`,
    record: id,
    detail: [e.owner && `Owner ${e.owner}`, e.note].filter(Boolean).join(' · ') || undefined,
  });
}
/**
 * Assign (or reassign) an advisor. For a retention-journey student given to Dr. Mallika K this is the HOD's hand-off
 * (assignMentees: a mentor task with KAI's remedial slot), so the faculty portal and the cockpit see it too.
 */
export function assignAdvisor(id: string, advisor: string, by: string, note?: string, roleKey = 'dept') {
  const s = RISK_BY_ID[id];
  if (!s) return;
  if (s.journey && advisor === MENTOR && !menteeTask(id)) assignMentees([{ id, slot: DEFAULT_SLOT[id] }], roleKey);
  const cur = riskRow(id)!;
  const status: Intervention = cur.status === 'In progress' && cur.owner === advisor ? 'In progress' : 'Assigned';
  write(id, {
    by,
    status,
    owner: advisor,
    note: note?.trim() || (cur.owner && cur.owner !== advisor ? `Reassigned from ${cur.owner}` : undefined),
    what: 'Assigned',
  });
}
/** The advisor starts the intervention (first meeting). For a journey student the mentor's session is logged too. */
export function startIntervention(id: string, by: string, note?: string, opts: { session?: Session['kind'] } = {}) {
  const cur = riskRow(id);
  if (!cur) return;
  if (cur.journey && opts.session) logSession(id, opts.session, note);
  write(id, {
    by,
    status: 'In progress',
    owner: cur.owner || by,
    note: note?.trim() || undefined,
    what: 'Started',
  });
}
/** A note or a session on an intervention already under way */
export function logIntervention(id: string, by: string, note: string, opts: { session?: Session['kind'] } = {}) {
  const cur = riskRow(id);
  if (!cur) return;
  if (cur.journey && opts.session) logSession(id, opts.session, note);
  write(id, {
    by,
    status: cur.status === 'Unassigned' ? 'In progress' : cur.status,
    owner: cur.owner || by,
    note: note.trim() || undefined,
    what: 'Logged',
  });
}
export function resolveIntervention(id: string, by: string, note?: string) {
  const cur = riskRow(id);
  if (!cur) return;
  write(id, {
    by,
    status: 'Resolved',
    owner: cur.owner,
    note: note?.trim() || undefined,
    what: 'Resolved',
  });
}
export function reopenIntervention(id: string, by: string, note?: string) {
  const cur = riskRow(id);
  if (!cur) return;
  write(id, {
    by,
    status: 'In progress',
    owner: cur.owner,
    note: note?.trim() || undefined,
    what: 'Reopened',
  });
}
/** Assign every unassigned student in `ids` to their faculty advisor (KAI's default) in one go */
export function assignDefaultAdvisors(ids: string[], by: string, roleKey: string) {
  const rows = riskRowsNow();
  const todo = ids.map((id) => rows.find((r) => r.id === id)).filter((r): r is RiskRow => !!r && r.status === 'Unassigned');
  todo.forEach((r) => assignAdvisor(r.id, r.advisor, by, 'Assigned to the student’s faculty advisor (KAI default)', roleKey));
  return todo.length;
}
export const resetAtRisk = () => save(empty());

/* ── scopes and selectors (Today engine, Explore, the cockpit) ── */
/** 'group' | institution id ('ku', 'sod', 'onl') | campus id ('ku-blr', 'ku-pune', 'sod', 'onl') */
export type RiskScope = string;
export function inScope(r: RiskStudent, scope: RiskScope = 'group') {
  if (!scope || scope === 'group') return true;
  if (CAMPUSES.some((c) => c.id === scope) && scope !== 'sod' && scope !== 'onl') return r.campus === scope;
  return r.inst === scope || r.campus === scope;
}
/** Enrolled students in a scope (group.sample.js campuses) */
export function enrolledIn(scope: RiskScope = 'group') {
  return CAMPUSES.filter((c) => !scope || scope === 'group' || c.id === scope || c.inst === scope).reduce((n, c) => n + c.students, 0);
}
export const isOpen = (r: RiskRow) => r.status !== 'Resolved';

export type RiskSummary = {
  scope: RiskScope;
  enrolled: number;
  /** Flagged and not yet resolved */
  total: number;
  high: number;
  medium: number;
  pct: number;
  byDriver: Record<Driver, number>;
  multiple: number;
  byYear: number[];
  unassigned: number;
  active: number;
  coverage: number;
  resolved: number;
};
export function summarise(rows: RiskRow[], scope: RiskScope = 'group', enrolled = enrolledIn(scope)): RiskSummary {
  const all = rows.filter((r) => inScope(r, scope));
  const open = all.filter(isOpen);
  const byDriver = Object.fromEntries(DRIVERS.map((d) => [d, open.filter((r) => r.drivers[0] === d).length])) as Record<Driver, number>;
  const byYear = [1, 2, 3, 4].map((y) => open.filter((r) => r.year === y).length);
  const active = open.filter((r) => r.status === 'Assigned' || r.status === 'In progress').length;
  return {
    scope,
    enrolled,
    total: open.length,
    high: open.filter((r) => r.tier === 'High').length,
    medium: open.filter((r) => r.tier === 'Medium').length,
    pct: enrolled ? (open.length / enrolled) * 100 : 0,
    byDriver,
    multiple: open.filter((r) => r.multiple).length,
    byYear,
    unassigned: open.filter((r) => r.status === 'Unassigned').length,
    active,
    coverage: open.length ? (active / open.length) * 100 : 0,
    resolved: all.length - open.length,
  };
}
/** Counts for a scope right now (Today KPIs, Explore cards) */
export const atRiskSummary = (scope: RiskScope = 'group') => summarise(riskRowsNow(), scope);
export const countsByTier = (scope: RiskScope = 'group') => {
  const x = atRiskSummary(scope);
  return { total: x.total, high: x.high, medium: x.medium };
};
export const countsByDriver = (scope: RiskScope = 'group') => atRiskSummary(scope).byDriver;
export const useAtRiskSummary = (scope: RiskScope = 'group') => {
  const rows = useRiskRows();
  return useMemo(() => summarise(rows, scope), [rows, scope]);
};

/** At risk vs resolved for three academic years (archive scaled to the scope's share of enrolment); this year moves as interventions are resolved */
export function riskTrend(rows: RiskRow[], share = 1) {
  const resolvedNow = rows.filter((r) => !isOpen(r)).length;
  return [
    ...RISK_HISTORY.map((h) => ({ year: h.year, atRisk: Math.round(h.atRisk * share), resolved: Math.round(h.resolved * share) })),
    { year: AY, atRisk: rows.length + Math.round(RESOLVED_EARLIER * share), resolved: resolvedNow + Math.round(RESOLVED_EARLIER * share) },
  ];
}

/* ── the faculty and student portals ── */
/** A faculty advisor's open and resolved mentees */
export const menteesOf = (advisor: string, rows = riskRowsNow()) => rows.filter((r) => r.advisor === advisor || r.owner === advisor);
/** The student portal's own record, by journey id or name */
export const ownRisk = (id: string, rows = riskRowsNow()) => rows.find((r) => r.id === id);

export { PROGRAMMES as RISK_PROGRAMMES, DEPTS as RISK_DEPTS, CAMPUSES as RISK_CAMPUSES, DRIVERS as RISK_DRIVER_LIST };

/* Global search: every flagged student opens on Students at risk (HODs see their own department only) */
registerSearch(
  RISK_COHORT.map((r) => ({
    id: r.id,
    kind: 'Student at risk',
    title: r.name,
    sub: `${r.id} · ${PROGRAMMES.find((p) => p.id === r.prog)?.name ?? ''} · ${r.tier === 'High' ? 'High' : 'Moderate'} risk`,
    to: `/admin/intel/academic?tab=risk&q=${encodeURIComponent(r.id)}&student=${encodeURIComponent(r.id)}`,
    roles: r.dept === 'comp' ? ['super', 'vc', 'dean', 'dept'] : ['super', 'vc', 'dean'],
  })),
);
