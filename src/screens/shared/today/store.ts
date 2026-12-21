import { useSyncExternalStore } from 'react';
import type { CustomQuery, DisplayMode, Follow, Height, SavedView, Span, UserPriority, UserState } from './types';

/**
 * Today's saved state, per person and per institution (requirements §2: "persist report definitions, active cards,
 * order, dimensions, titles and display modes by university and user"). One localStorage key under `vedhra.` so the
 * admin Reset demonstration clears it. Prototype: kept in this browser only; a real deployment stores it per user on
 * the server so it follows the person across devices.
 */
export type Layout = {
  kpis: string[];
  reports: string[];
  spans: Record<string, Span>;
  heights: Record<string, Height>;
  titles: Record<string, string>;
  modes: Record<string, DisplayMode>;
  views: Record<string, string>;
};
type State = {
  /** `${userId}:${scope}` → layout */
  layouts: Record<string, Layout>;
  /** userId → the scope whose layout they saved last */
  last: Record<string, string>;
  /** userId → the institution selected on Today (restored after a reload) */
  sel?: Record<string, string>;
  /** userId → custom report definitions (saved queries) */
  custom: Record<string, CustomQuery[]>;
  users: Record<string, UserState>;
};

const KEY = 'vedhra.today.v1';
const empty = (): State => ({ layouts: {}, last: {}, custom: {}, users: {} });
function load(): State {
  try {
    const raw = JSON.parse(window.localStorage.getItem(KEY) ?? 'null');
    return raw && typeof raw === 'object' ? { ...empty(), ...raw } : empty();
  } catch {
    return empty();
  }
}
let state: State = load();
const listeners = new Set<() => void>();
function save(next: State) {
  state = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable: keeps working for this visit */
  }
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
};
// Another tab (or the demo reset) changed it
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === KEY || e.key === null) {
      state = load();
      listeners.forEach((l) => l());
    }
  });

export const todayNow = () => state;
export const useTodayStore = () => useSyncExternalStore(subscribe, todayNow, todayNow);

export const layoutKey = (user: string, scope: string) => `${user}:${scope}`;
export const defaultLayout = (kpis: string[], reports: string[]): Layout => ({ kpis: [...kpis], reports: [...reports], spans: {}, heights: {}, titles: {}, modes: {}, views: {} });

/**
 * The person's layout for this institution (Garima, 21 Dec: one layout per user × institution). Each institution keeps
 * its own cards, order, sizes, titles and modes; one the person has not personalised shows the role's defaults.
 * Changing the institution switches the layout and changing back restores it.
 */
export function layoutOf(st: State, user: string, scope: string, defaults: Layout): Layout {
  return st.layouts[layoutKey(user, scope)] ?? defaults;
}
export const hasSavedLayout = (st: State, user: string, scope: string) => !!st.layouts[layoutKey(user, scope)];

export function setLayout(user: string, scope: string, layout: Layout) {
  save({ ...state, layouts: { ...state.layouts, [layoutKey(user, scope)]: layout }, last: { ...state.last, [user]: scope } });
}
/** Forget this institution's personal layout (Cancel of an edit that started from the defaults) */
export function clearLayout(user: string, scope: string) {
  const layouts = { ...state.layouts };
  delete layouts[layoutKey(user, scope)];
  save({ ...state, layouts });
}
/** The institution the person last selected on Today (falls back to the role's default when it is no longer offered) */
export const selectedScopeOf = (st: State, user: string) => st.sel?.[user];
export const setSelectedScope = (user: string, scope: string) => {
  if (state.sel?.[user] !== scope) save({ ...state, sel: { ...(state.sel ?? {}), [user]: scope } });
};

/**
 * Stable keys (no duplicate records): the same subject added from Today, Ask Vedhra, Priorities or Following resolves to
 * one record. Text is compared without case, punctuation or a leading verb ("Add …", "Show …").
 */
export const canon = (t: string) =>
  t
    .toLowerCase()
    .replace(/utili[sz]ation/g, 'utilisation')
    .replace(/^\s*(\+\s*)?(add report|add|create|generate|build|show me|show|pin|make|give me|report on)\b[:\s]*/, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
/** One key per subject: the measure, breakdown and institution when Vedhra read them (period aside: a followed subject spans periods), else the question */
export const subjectKey = (c: { question: string; scope?: string; metric?: string; dimension?: string; period?: string }) =>
  c.metric ? `m-${c.metric}-${c.dimension ?? ''}-${c.scope ?? ''}` : `q-${canon(c.question).replace(/\s+/g, '-').slice(0, 60)}-${c.scope ?? ''}`;

/* ── Custom reports ── */
export const customOf = (st: State, user: string) => st.custom[user] ?? [];
/** The same saved query (measure, breakdown, period, institution, visual) is one custom report, however often it is pinned */
export const sameQuery = (a: Pick<CustomQuery, 'metric' | 'dimension' | 'period' | 'scope' | 'visual'>, b: Pick<CustomQuery, 'metric' | 'dimension' | 'period' | 'scope' | 'visual'>) =>
  a.metric === b.metric && a.dimension === b.dimension && a.period === b.period && a.scope === b.scope && a.visual === b.visual;
/** Add a custom report definition, or return the existing one for the same query (idempotent) */
export function addCustom(user: string, q: Omit<CustomQuery, 'id' | 'createdAt'>): CustomQuery & { existed?: boolean } {
  const prev = customOf(state, user).find((c) => sameQuery(c, q));
  if (prev) return { ...prev, existed: true };
  const c: CustomQuery = { ...q, id: `c-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`, createdAt: Date.now(), lastRun: Date.now() };
  save({ ...state, custom: { ...state.custom, [user]: [...customOf(state, user), c] } });
  return c;
}
/** Re-run a custom report from its saved query: records when it last ran */
export function markCustomRun(user: string, id: string) {
  save({ ...state, custom: { ...state.custom, [user]: customOf(state, user).map((c) => (c.id === id ? { ...c, lastRun: Date.now() } : c)) } });
}
/** Delete a custom report: its definition and every card of it in this person's layouts (other people are untouched) */
export function deleteCustom(user: string, id: string) {
  const layouts = Object.fromEntries(
    Object.entries(state.layouts).map(([k, l]) => (k.startsWith(`${user}:`) ? [k, { ...l, reports: l.reports.filter((r) => r !== id) }] : [k, l])),
  );
  save({ ...state, layouts, custom: { ...state.custom, [user]: customOf(state, user).filter((c) => c.id !== id) } });
}

/* ── Saved views, follows and priorities ── */
const emptyUser = (): UserState => ({ saved: [], following: [], priorities: [] });
export const userOf = (st: State, user: string) => st.users[user] ?? emptyUser();
function setUser(user: string, f: (u: UserState) => UserState) {
  save({ ...state, users: { ...state.users, [user]: f(userOf(state, user)) } });
}
const uid = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
const sameView = (a: Pick<SavedView, 'question' | 'scope' | 'key'>, b: Pick<SavedView, 'question' | 'scope' | 'key'>) => (a.key && b.key ? a.key === b.key : canon(a.question) === canon(b.question) && a.scope === b.scope);
/** Save view (idempotent): saving the same analysis again refreshes its snapshot and keeps its id */
export function saveView(user: string, v: Omit<SavedView, 'id' | 'at'>): SavedView {
  const prev = userOf(state, user).saved.find((x) => sameView(x, v));
  const item: SavedView = { ...v, id: prev?.id ?? uid(), at: Date.now() };
  setUser(user, (u) => ({ ...u, saved: [item, ...u.saved.filter((x) => x.id !== item.id)] }));
  return item;
}
export const removeView = (user: string, id: string) => setUser(user, (u) => ({ ...u, saved: u.saved.filter((x) => x.id !== id) }));
/** Follow (idempotent by key, else by title) */
export function follow(user: string, f: Omit<Follow, 'id' | 'at'>) {
  const prev = userOf(state, user).following.find((x) => (f.key && x.key === f.key) || canon(x.title) === canon(f.title));
  const item: Follow = { ...prev, ...f, id: prev?.id ?? uid(), at: prev?.at ?? Date.now() };
  setUser(user, (u) => ({ ...u, following: [item, ...u.following.filter((x) => x.id !== item.id)] }));
}
export const unfollow = (user: string, id: string) => setUser(user, (u) => ({ ...u, following: u.following.filter((x) => x.id !== id) }));
export const isFollowing = (st: State, user: string, title: string) => userOf(st, user).following.some((f) => canon(f.title) === canon(title));
/** Set as a priority / Add to my goals (idempotent by key, else by title): returns the one record */
export function addPriority(user: string, p: Omit<UserPriority, 'id' | 'at'>): UserPriority & { existed?: boolean } {
  const prev = userOf(state, user).priorities.find((x) => (p.key && x.key === p.key) || canon(x.title) === canon(p.title));
  if (prev) {
    if (p.to && prev.to !== p.to) setUser(user, (u) => ({ ...u, priorities: u.priorities.map((x) => (x.id === prev.id ? { ...x, to: p.to } : x)) }));
    return { ...prev, to: p.to ?? prev.to, existed: true };
  }
  const item = { ...p, id: uid(), at: Date.now() };
  setUser(user, (u) => ({ ...u, priorities: [item, ...u.priorities] }));
  return item;
}
export function setPriorityLink(user: string, id: string, to: string) {
  setUser(user, (u) => ({ ...u, priorities: u.priorities.map((x) => (x.id === id ? { ...x, to } : x)) }));
}
export const removePriority = (user: string, id: string) => setUser(user, (u) => ({ ...u, priorities: u.priorities.filter((x) => x.id !== id) }));
/** "Changes since your last review": the time the person last opened Today */
export const markReviewed = (user: string) => setUser(user, (u) => ({ ...u, lastReview: Date.now() }));

/**
 * Global search over what the person made on Today (live: read when search opens): their custom reports, the
 * priorities or goals they set from Ask Vedhra and their saved analyses. `home` is their Today, `priorities` the page
 * that lists their priorities or goals.
 */
export function todaySearchItems(user: string, home: string, priorities: string): import('./types').SearchItem[] {
  const st = state;
  const u = userOf(st, user);
  return [
    ...customOf(st, user).map((c) => ({ id: `my-c-${c.id}`, kind: 'Reports' as const, title: c.title, meta: `Your custom report · ${c.period}`, to: home, words: `custom report indicator ${c.prompt}` })),
    ...u.priorities.map((p) => ({ id: `my-p-${p.id}`, kind: 'Priorities' as const, title: p.title, meta: 'Set from Ask Vedhra', to: p.to ?? priorities, words: 'priority goal' })),
    ...u.saved.map((v) => ({ id: `my-s-${v.id}`, kind: 'Saved views' as const, title: v.title, meta: v.snapshot ? `${v.snapshot.scopeLabel}${v.snapshot.period ? ` · ${v.snapshot.period}` : ''}` : v.question, to: home, words: `saved view analysis ${v.question}` })),
  ];
}
