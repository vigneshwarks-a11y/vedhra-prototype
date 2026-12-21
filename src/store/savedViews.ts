/* eslint-disable @typescript-eslint/no-explicit-any */
import { useSyncExternalStore } from 'react';
import { SCHOOLS } from '@/data/admin/group.sample';
import { DATA_AS_OF } from '@/data/admin/institutionOps.sample';
import { ADMIN_ROLES } from '@/screens/admin/adminRole';
import { logAudit } from '@/store/audit';
import { registerSearch, unregisterSearch } from '@/components/dataTrust';

/**
 * Saved views (R-4.8.9, R-3 Ask → Save view): an Ask answer the person kept, with the question, the scope it was asked
 * for and a snapshot of the answer (summary and table) taken when it was saved. "Open analysis" reopens the snapshot and
 * can ask the same question again for today's figures. Per user, like follows. Saved in this browser under
 * `vedhra.savedViews.v1`; cross-device saving is a backend dependency.
 */
export type SavedView = {
  id: string;
  title: string;
  question: string;
  /** Institution scope the answer was for ('group', 'ku'…) */
  scope?: string;
  summary?: string;
  columns?: string[];
  rows?: string[][];
  source?: string;
  /** "As of" of the figures in the snapshot */
  asOf?: string;
  /** The period the answer covered ("AY 2026–27", "Term 1"…), kept as asked */
  period?: string;
  /** Evidence lines the answer rested on, with a link to each record where there is one */
  evidence?: { label: string; value: string; to?: string }[];
  /** Every source the answer cited (the snapshot keeps them even if the source changes later) */
  sources?: string[];
  pinnedToToday: boolean;
  isFollowed: boolean;
  createdAt: number;
  /** Where the analysis lives, if it is a page */
  route?: string;
};

const KEY = 'vedhra.savedViews.v1';
type State = Record<string, SavedView[]>;
const load = (): State => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
};
let state: State = load();
const subs = new Set<() => void>();
const save = (next: State) => {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* this visit only */
  }
  subs.forEach((f) => f());
  Object.keys(next).forEach(indexViews);
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};

/** Academic leaders start with one saved analysis built from the group's school figures (SCHOOLS in group.sample) */
function seedFor(user: string): SavedView[] {
  if (!['super', 'vc', 'dean'].includes(user)) return [];
  const rows = (SCHOOLS as any[]).map((s) => [s.name, String(s.students), String(s.faculty), `${(s.students / s.faculty).toFixed(1)}:1`, `${Math.round((s.phd / s.faculty) * 100)}%`, String(s.pubs), `₹${s.grants.toFixed(2)} Cr`]);
  const worst = [...(SCHOOLS as any[])].sort((a, b) => b.students / b.faculty - a.students / a.faculty)[0];
  const most = [...(SCHOOLS as any[])].sort((a, b) => b.pubs - a.pubs)[0];
  return [
    {
      id: 'sv-schools-faculty-research',
      title: 'Faculty strength and research across schools',
      question: 'Show me students, faculty, PhD share, publications and grants across all my schools.',
      scope: 'group',
      summary: `${most.name} leads on publications (${most.pubs}); ${worst.name} has the most students per faculty member (${(worst.students / worst.faculty).toFixed(1)}:1).`,
      columns: ['School', 'Students', 'Faculty', 'Students per faculty', 'PhD faculty', 'Scopus papers', 'Grants'],
      rows,
      source: 'Group data · faculty and research records',
      sources: ['Group data · faculty records (group.sample)', 'Research office · Scopus and grants register'],
      asOf: DATA_AS_OF.label,
      period: 'AY 2026–27',
      evidence: [
        { label: 'Most papers', value: `${most.name}: ${most.pubs} Scopus papers`, to: '/admin/explore/domain/faculty-quality' },
        { label: 'Highest load', value: `${worst.name}: ${(worst.students / worst.faculty).toFixed(1)} students per faculty member`, to: '/admin/explore/domain/faculty-quality' },
      ],
      route: '/admin/explore/domain/faculty-quality',
      pinnedToToday: true,
      isFollowed: true,
      createdAt: Date.parse('2026-12-18T09:30:00'),
    },
  ];
}
const seedCache = new Map<string, SavedView[]>();
const seeded = (user: string) => {
  if (!seedCache.has(user)) seedCache.set(user, seedFor(user));
  return seedCache.get(user)!;
};
const listOf = (user: string) => state[user] ?? seeded(user);
const setList = (user: string, f: (l: SavedView[]) => SavedView[]) => save({ ...state, [user]: f(listOf(user)) });
const audit = (user: string, action: string, record: string) => {
  const who = ADMIN_ROLES.find((r) => r.key === user)?.name;
  if (who) logAudit({ by: who, area: 'Following', action, record });
};
let n = 0;
/** Same question once case, punctuation and a leading verb ("Show…", "Add…") are ignored */
const sameText = (a: string, b: string) => {
  const c = (t: string) => t.toLowerCase().replace(/^\s*(show me|show|add|give me)\b\s*/, '').replace(/[^a-z0-9]+/g, ' ').trim();
  return c(a) === c(b);
};

export const savedViews = {
  list: (user: string): SavedView[] => listOf(user),
  get: (user: string, id: string): SavedView | undefined => listOf(user).find((v) => v.id === id),
  pinnedToToday: (user: string): SavedView[] => listOf(user).filter((v) => v.pinnedToToday),
  /** Ask → Save view. Saving the same question for the same scope again replaces the older snapshot. */
  save(user: string, v: Omit<SavedView, 'id' | 'createdAt' | 'pinnedToToday' | 'isFollowed'> & Partial<Pick<SavedView, 'pinnedToToday' | 'isFollowed'>>): SavedView {
    // Idempotent (Garima, 21 Dec: no duplicate records): the same question for the same scope is one saved view. Saving
    // it again refreshes its snapshot and keeps its id, pin and follow state, so links to it keep working.
    const same = (x: SavedView) => sameText(x.question, v.question) && (x.scope ?? '') === (v.scope ?? '');
    const prev = listOf(user).find(same);
    const view: SavedView = { pinnedToToday: false, isFollowed: false, ...(prev ? { pinnedToToday: prev.pinnedToToday, isFollowed: prev.isFollowed } : {}), ...v, id: prev?.id ?? `sv-${Date.now()}-${n++}`, createdAt: Date.now() };
    setList(user, (l) => [view, ...l.filter((x) => x.id !== view.id && !same(x))]);
    audit(user, prev ? 'Updated a saved view' : 'Saved a view', view.title);
    return view;
  },
  remove(user: string, id: string) {
    const v = listOf(user).find((x) => x.id === id);
    setList(user, (l) => l.filter((x) => x.id !== id));
    if (v) audit(user, 'Removed a saved view', v.title);
  },
  setPinned(user: string, id: string, on: boolean) {
    setList(user, (l) => l.map((x) => (x.id === id ? { ...x, pinnedToToday: on } : x)));
  },
  setFollowed(user: string, id: string, on: boolean) {
    setList(user, (l) => l.map((x) => (x.id === id ? { ...x, isFollowed: on } : x)));
  },
};

export function useSavedViews(user: string): SavedView[] {
  return useSyncExternalStore(subscribe, () => state[user] ?? seeded(user));
}

/** Global search: saved views reopen on Following */
function indexViews(user: string) {
  unregisterSearch('Saved view', `${user}:`);
  registerSearch(listOf(user).map((v) => ({ id: `${user}:${v.id}`, kind: 'Saved view', title: v.title, sub: `Saved view · ${v.question}`, to: `/admin/following?tab=saved&view=${encodeURIComponent(v.id)}`, roles: [user] })));
}
if (typeof window !== 'undefined') window.setTimeout(() => ['super', 'vc', 'dean', ...Object.keys(state)].forEach(indexViews), 0);
