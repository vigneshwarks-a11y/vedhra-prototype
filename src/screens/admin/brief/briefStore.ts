import { publishedNow } from '@/data/shared/publishedTimetable';
import { useSyncExternalStore } from 'react';
import { ADMIN_ROLES, type AdminRole, type AdminRoleId } from '@/screens/admin/adminRole';
import { assign } from '@/screens/admin/assign/assignStore';
import { CATEGORIES, DEFAULT_INDICATORS, INDICATORS, RECS, ROLE_SCALE, SUPPORT_ADMIN, QUESTION_TYPES_ADMIN, type Category, type Param, type Rec, type RoleView } from '@/data/admin/brief.sample';

/* ───────── formatting ───────── */
const inr = new Intl.NumberFormat('en-IN');
export const fmtN = (n: number) => inr.format(Math.round(n));
export function fmtLakh(l: number): string {
  if (l >= 100) return `₹${parseFloat((l / 100).toFixed(2))} Cr`;
  return `₹${l % 1 === 0 ? fmtN(l) : l.toFixed(1)} lakh`;
}
export const scaleN = (n: number, id: AdminRoleId) => Math.round(n * ROLE_SCALE[id]);
export const SUPPORT = (id: AdminRoleId) => ({
  raised: scaleN(SUPPORT_ADMIN.raised, id),
  answered: scaleN(SUPPORT_ADMIN.answered, id),
  pending: scaleN(SUPPORT_ADMIN.pending, id),
  pastSla: scaleN(SUPPORT_ADMIN.pastSla, id),
  escalated: scaleN(SUPPORT_ADMIN.escalated, id),
});
export const QUESTION_TYPES = (id: AdminRoleId) => QUESTION_TYPES_ADMIN.map((q) => ({ label: q.label, n: scaleN(q.n, id) }));

/* ───────── recommendation helpers ───────── */
export const recById = (id: string): Rec | undefined => RECS.find((r) => r.id === id);
export const viewFor = (rec: Rec, role: AdminRoleId): RoleView | undefined => rec.views[role];
export const defaultParams = (rec: Rec): Record<string, string> => Object.fromEntries(rec.params.map((p) => [p.id, p.def]));
const factor = (p: Param, v: string) => p.options.find((o) => o.value === v)?.factor ?? 1;
export function impactValue(rec: Rec, view: RoleView, params: Record<string, string>): number {
  return view.impactBase * rec.params.reduce((m, p) => m * factor(p, params[p.id] ?? p.def), 1);
}
export function impactLabel(rec: Rec, value: number): string {
  if (rec.unit === 'inr') return fmtLakh(value);
  const n = value >= 100 ? Math.round(value) : Math.round(value * 10) / 10;
  return `${fmtN(n)} ${rec.unit}`;
}
export const impactLakh = (rec: Rec, value: number) => (rec.unit === 'inr' ? value : value * rec.lakhPerUnit);
export const paramsChanged = (rec: Rec, params: Record<string, string>) => rec.params.some((p) => (params[p.id] ?? p.def) !== p.def);

/* ───────── types ───────── */
export type DStatus = 'open' | 'accepted' | 'pending' | 'approved' | 'returned' | 'deferred' | 'dismissed';
export type Decision = {
  recId: string;
  owner: AdminRoleId;
  status: DStatus;
  /** Saved "Your version"; absent when never modified */
  params?: Record<string, string>;
  /** What was finally accepted or approved */
  finalParams?: Record<string, string>;
  sentTo?: AdminRoleId;
  approvedBy?: string;
  reason?: string;
  reviewDate?: string;
  at: number;
};
export type HistoryEntry = { id: string; at: number; recId: string; title: string; who: string; whoRole: AdminRoleId; action: string; reason?: string };
export type Prefs = {
  priorities: Category[];
  indicators: string[];
  frequency: 'Daily' | 'Weekly' | 'Monthly';
  channel: BriefChannel;
  time: string;
  minImpactLakh: number;
  minConfidence: number;
  categories: Record<Category, boolean>;
  lowered: Category[];
  dismissCounts: Partial<Record<Category, number>>;
  /** Suggested business priorities the person picked in Tune my brief (ids from GOAL_SUGGESTIONS) */
  goals: string[];
};
/** Where the brief and KAI's alerts reach a person, so nothing depends on them logging in (Rubina, section 9) */
export type BriefChannel = 'In app' | 'Email' | 'WhatsApp';
// Email and in-app only (no WhatsApp / SMS); 'WhatsApp' stays in the type only so older saved choices still load
export const BRIEF_CHANNELS: BriefChannel[] = ['In app', 'Email'];
type State = { decisions: Record<string, Decision>; history: HistoryEntry[]; prefs: Partial<Record<AdminRoleId, Prefs>> };

export const defaultPrefs = (): Prefs => ({
  priorities: CATEGORIES.map((c) => c.id),
  indicators: DEFAULT_INDICATORS,
  frequency: 'Daily',
  channel: 'In app',
  time: '08:00',
  minImpactLakh: 2,
  minConfidence: 60,
  categories: Object.fromEntries(CATEGORIES.map((c) => [c.id, true])) as Record<Category, boolean>,
  lowered: [],
  dismissCounts: {},
  goals: [],
});

/* ───────── persistence ───────── */
const DKEY = 'vedhra.admin.decisions.v2'; // v2: the timetable no longer goes up for approval
const PKEY = (r: AdminRoleId) => `vedhra.admin.prefs.v1.${r}`;
const DAY = 86400000;
const now = Date.now();

function seed(): Pick<State, 'decisions' | 'history'> {
  const d: Decision[] = [
    { recId: 'r-overdue90', owner: 'admin', status: 'pending', sentTo: 'super', at: now - DAY - 3600000 * 5 },
  ];
  return {
    decisions: Object.fromEntries(d.map((x) => [`${x.owner}:${x.recId}`, x])),
    history: [
      {
        id: 'h-seed-1',
        at: d[0].at,
        recId: 'r-overdue90',
        title: 'Focus follow-up on ₹7.01 Cr overdue beyond 90 days',
        who: 'Prof. Anil Deshpande',
        whoRole: 'admin',
        action: 'Sent for approval',
        reason: 'Above the ₹25 lakh limit',
      },
    ],
  };
}

function load(): State {
  let base = seed();
  try {
    const raw = localStorage.getItem(DKEY);
    if (raw) base = JSON.parse(raw);
  } catch {
    /* use seed */
  }
  const prefs: State['prefs'] = {};
  for (const r of ADMIN_ROLES) {
    try {
      const raw = localStorage.getItem(PKEY(r.id));
      if (raw) {
        const saved = { ...defaultPrefs(), ...JSON.parse(raw) };
        if (!BRIEF_CHANNELS.includes(saved.channel)) saved.channel = 'In app';
        prefs[r.id] = saved;
      }
    } catch {
      /* defaults */
    }
  }
  return { ...base, prefs };
}

let state: State = load();
const listeners = new Set<() => void>();
function commit(next: State, savePrefsFor?: AdminRoleId) {
  state = next;
  try {
    localStorage.setItem(DKEY, JSON.stringify({ decisions: next.decisions, history: next.history }));
    if (savePrefsFor && next.prefs[savePrefsFor]) localStorage.setItem(PKEY(savePrefsFor), JSON.stringify(next.prefs[savePrefsFor]));
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const getBriefState = (): State => state;
export function useBrief(): State {
  return useSyncExternalStore(subscribe, () => state);
}
export const prefsOf = (s: State, role: AdminRoleId): Prefs => s.prefs[role] ?? defaultPrefs();

/* ───────── queries ───────── */
export const dkey = (owner: AdminRoleId, recId: string) => `${owner}:${recId}`;
export const roleById = (id: AdminRoleId): AdminRole => ADMIN_ROLES.find((r) => r.id === id)!;
export const approverOf = (role: AdminRole): AdminRoleId | null => (role.id === 'dept' ? 'admin' : role.id === 'admin' ? 'super' : null);
/** The decision this role sees for a recommendation: its own, else one sent up to it */
export function decisionFor(s: State, role: AdminRoleId, recId: string): Decision | undefined {
  return s.decisions[dkey(role, recId)] ?? Object.values(s.decisions).find((d) => d.recId === recId && d.status === 'pending' && d.sentTo === role);
}
export const statusOf = (s: State, role: AdminRoleId, recId: string): DStatus => s.decisions[dkey(role, recId)]?.status ?? 'open';

/** The view to show for a decision (the sender's view for something sent up) */
export function viewForDecision(rec: Rec, role: AdminRoleId, d?: Decision): { view: RoleView; viewRole: AdminRoleId } | undefined {
  const viewRole = d && d.owner !== role ? d.owner : role;
  const view = viewFor(rec, viewRole);
  return view ? { view, viewRole } : undefined;
}

export type RankedRec = { rec: Rec; view: RoleView; score: number; status: DStatus; lowered: boolean; value: number; lakh: number };
export function scoreRec(rec: Rec, view: RoleView, params: Record<string, string>, prefs: Prefs): { score: number; value: number; lakh: number; lowered: boolean } {
  const value = impactValue(rec, view, params);
  const lakh = impactLakh(rec, value);
  const impactPts = Math.min(1, Math.log10(1 + lakh) / 3.3) * 40;
  const urgencyPts = rec.urgency * 10;
  const confPts = rec.confidence * 0.2;
  const idx = prefs.priorities.indexOf(rec.category);
  const prioPts = (CATEGORIES.length - Math.max(idx, 0)) * 4;
  const lowered = prefs.lowered.includes(rec.category) && rec.category !== 'risk';
  return { score: impactPts + urgencyPts + confPts + prioPts - (lowered ? 60 : 0), value, lakh, lowered };
}
/** Everything this role can see, ranked, with the thresholds not applied */
export function rankedFor(s: State, role: AdminRoleId): RankedRec[] {
  const prefs = prefsOf(s, role);
  const out: RankedRec[] = [];
  for (const rec of RECS) {
    const view = viewFor(rec, role);
    if (!view) continue;
    const d = s.decisions[dkey(role, rec.id)];
    out.push({ rec, view, ...scoreRec(rec, view, defaultParams(rec), prefs), status: d?.status ?? 'open' });
  }
  return out.sort((a, b) => b.score - a.score);
}
export const passesPrefs = (r: RankedRec, prefs: Prefs) => r.rec.category === 'risk' || (prefs.categories[r.rec.category] && r.lakh >= prefs.minImpactLakh && r.rec.confidence >= prefs.minConfidence);
export const briefFor = (s: State, role: AdminRoleId) => {
  const prefs = prefsOf(s, role);
  // A published timetable (Timetable agent) has no clashes left: KAI stops raising them
  return rankedFor(s, role).filter((r) => (r.status === 'open' || r.status === 'returned') && passesPrefs(r, prefs) && !(r.rec.id === 'r-timetable' && publishedNow()));
};
/** Items sent up to this role that wait for its decision */
export const awaitingMe = (s: State, role: AdminRoleId) => Object.values(s.decisions).filter((d) => d.status === 'pending' && d.sentTo === role);

/* ───────── actions ───────── */
let hid = 0;
function log(h: Omit<HistoryEntry, 'id' | 'at'>): HistoryEntry {
  return { ...h, id: `h-${Date.now()}-${hid++}`, at: Date.now() };
}
function setDecision(owner: AdminRoleId, rec: Rec, patch: Partial<Decision> & { status: DStatus }, entry: { action: string; reason?: string; actor?: AdminRole }) {
  const role = entry.actor ?? roleById(owner);
  const key = dkey(owner, rec.id);
  const prev = state.decisions[key];
  const dec: Decision = { ...prev, recId: rec.id, owner, sentTo: undefined, reason: undefined, reviewDate: undefined, finalParams: undefined, approvedBy: undefined, ...patch, at: Date.now() };
  const view = viewFor(rec, owner) ?? Object.values(rec.views)[0]!;
  commit({
    ...state,
    decisions: { ...state.decisions, [key]: dec },
    history: [log({ recId: rec.id, title: view.title, who: role.name, whoRole: role.id, action: entry.action, reason: entry.reason }), ...state.history],
  });
}
const paramsNow = (rec: Rec, owner: AdminRoleId) => state.decisions[dkey(owner, rec.id)]?.params ?? defaultParams(rec);

export const acceptRec = (role: AdminRoleId, rec: Rec) => setDecision(role, rec, { status: 'accepted', finalParams: paramsNow(rec, role), params: state.decisions[dkey(role, rec.id)]?.params }, { action: 'Accepted' });
export function sendForApproval(role: AdminRole, rec: Rec) {
  const to = approverOf(role);
  if (!to) return;
  setDecision(role.id, rec, { status: 'pending', sentTo: to, params: state.decisions[dkey(role.id, rec.id)]?.params }, { action: 'Sent for approval', reason: `Above the ₹${role.approveLimitLakh} lakh limit` });
}
export const saveModify = (role: AdminRoleId, rec: Rec, params: Record<string, string>) =>
  setDecision(role, rec, { status: state.decisions[dkey(role, rec.id)]?.status === 'returned' ? 'returned' : 'open', params }, { action: 'Modified', reason: describeParams(rec, params) });
export const deferRec = (role: AdminRoleId, rec: Rec, reviewDate: string, reason: string) =>
  setDecision(role, rec, { status: 'deferred', reviewDate, reason, params: state.decisions[dkey(role, rec.id)]?.params }, { action: 'Deferred', reason: `${reason}, review ${reviewDate}` });
export function dismissRec(role: AdminRoleId, rec: Rec, reason: string): Category | null {
  setDecision(role, rec, { status: 'dismissed', reason }, { action: 'Dismissed', reason });
  if (rec.category === 'risk') return null;
  const prefs = prefsOf(state, role);
  const n = (prefs.dismissCounts[rec.category] ?? 0) + 1;
  const lower = n >= 2 && !prefs.lowered.includes(rec.category);
  commit({ ...state, prefs: { ...state.prefs, [role]: { ...prefs, dismissCounts: { ...prefs.dismissCounts, [rec.category]: n }, lowered: lower ? [...prefs.lowered, rec.category] : prefs.lowered } } }, role);
  return lower ? rec.category : null;
}
export function reopenRec(role: AdminRoleId, rec: Rec) {
  const key = dkey(role, rec.id);
  const prev = state.decisions[key];
  if (!prev) return;
  setDecision(role, rec, { status: 'open', params: prev.params }, { action: 'Reopened' });
}
export function approveRec(approver: AdminRole, d: Decision) {
  const rec = recById(d.recId);
  if (!rec) return;
  const key = dkey(d.owner, d.recId);
  const dec: Decision = { ...d, status: 'approved', finalParams: d.params ?? defaultParams(rec), approvedBy: approver.name, sentTo: d.sentTo, at: Date.now() };
  const view = viewFor(rec, d.owner)!;
  commit({ ...state, decisions: { ...state.decisions, [key]: dec }, history: [log({ recId: rec.id, title: view.title, who: approver.name, whoRole: approver.id, action: 'Approved' }), ...state.history] });
  // Approving hands it back to whoever sent it up, as a task they carry out (and can assign to departments)
  const sender = senderOf(d.recId);
  if (sender && sender !== approver.key)
    assign(
      { itemId: `dec-${rec.id}`, title: view.title, area: rec.area, approved: true, happened: view.happened, recommend: `${view.recommends} (${describeParams(rec, dec.finalParams ?? {})})`, impact: impactLabel(rec, impactValue(rec, view, dec.finalParams ?? {})), link: `/admin/decisions/${rec.id}` },
      approver.key,
      sender,
    );
}
/** The persona who sent a decision up for approval (from the decision log) */
export function senderOf(recId: string, st = state): string | undefined {
  const h = st.history.find((x) => x.recId === recId && x.action === 'Sent for approval');
  return h ? ADMIN_ROLES.find((r) => r.name === h.who)?.key : undefined;
}
export function returnRec(approver: AdminRole, d: Decision, reason: string) {
  const rec = recById(d.recId);
  if (!rec) return;
  const key = dkey(d.owner, d.recId);
  const view = viewFor(rec, d.owner)!;
  commit({
    ...state,
    decisions: { ...state.decisions, [key]: { ...d, status: 'returned', reason, sentTo: undefined, at: Date.now() } },
    history: [log({ recId: rec.id, title: view.title, who: approver.name, whoRole: approver.id, action: 'Returned for revision', reason }), ...state.history],
  });
}
export function setPrefs(role: AdminRoleId, patch: Partial<Prefs>) {
  commit({ ...state, prefs: { ...state.prefs, [role]: { ...prefsOf(state, role), ...patch } } }, role);
}
export function undoLowered(role: AdminRoleId, cat: Category) {
  const p = prefsOf(state, role);
  setPrefs(role, { lowered: p.lowered.filter((c) => c !== cat), dismissCounts: { ...p.dismissCounts, [cat]: 0 } });
}
export function resetPrefs(role: AdminRoleId) {
  setPrefs(role, defaultPrefs());
}

/*
 * The channel each persona picked under Delivery, by persona key ('finance', 'vc'). Brief prefs are saved per rights
 * tier (every institution admin shares 'admin'), so the person's own choice is kept here too: KAI pushes their alerts
 * there. Nobody has chosen yet → undefined, and proactive alerts go in-app.
 */
const CKEY = 'vedhra.admin.channel.v1';
let personaChannels: Record<string, BriefChannel> = (() => {
  try {
    const raw = JSON.parse(localStorage.getItem(CKEY) ?? '{}');
    return Object.fromEntries(Object.entries(raw).filter(([, v]) => BRIEF_CHANNELS.includes(v as BriefChannel))) as Record<string, BriefChannel>;
  } catch {
    return {};
  }
})();
const saveChannels = (next: Record<string, BriefChannel>) => {
  personaChannels = next;
  try {
    localStorage.setItem(CKEY, JSON.stringify(next));
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
};
export const personaChannel = (key: string): BriefChannel | undefined => personaChannels[key];
export const usePersonaChannel = (key: string): BriefChannel | undefined => useSyncExternalStore(subscribe, () => personaChannels[key]);
export function setPersonaChannel(persona: { id: AdminRoleId; key: string }, channel: BriefChannel) {
  saveChannels({ ...personaChannels, [persona.key]: channel });
  setPrefs(persona.id, { channel });
}
export function resetPersonaChannel(key: string) {
  const { [key]: _x, ...rest } = personaChannels;
  void _x;
  saveChannels(rest);
}

export function describeParams(rec: Rec, params: Record<string, string>): string {
  return rec.params.map((p) => `${p.label}: ${p.options.find((o) => o.value === (params[p.id] ?? p.def))?.label}`).join(' · ');
}
export const paramLabel = (p: Param, v: string) => p.options.find((o) => o.value === v)?.label ?? '';
export const catLabel = (c: Category) => CATEGORIES.find((x) => x.id === c)!.label;
export const INDICATOR_LABEL = (id: string) => INDICATORS.find((i) => i.id === id)?.label ?? id;

export const STATUS_LABEL: Record<DStatus, string> = {
  open: 'Needs a decision',
  accepted: 'Accepted',
  pending: 'Awaiting approval',
  approved: 'Approved',
  returned: 'Returned',
  deferred: 'Deferred',
  dismissed: 'Dismissed',
};
export const STATUS_TONE: Record<DStatus, 'neutral' | 'danger' | 'warning' | 'success' | 'info'> = {
  open: 'info',
  accepted: 'success',
  pending: 'warning',
  approved: 'success',
  returned: 'danger',
  deferred: 'neutral',
  dismissed: 'neutral',
};

export function timeAgo(at: number): string {
  const m = Math.round((Date.now() - at) / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m} min ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} h ago`;
  return new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + ', ' + new Date(at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}
