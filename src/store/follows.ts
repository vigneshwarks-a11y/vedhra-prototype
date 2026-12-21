import { useSyncExternalStore } from 'react';
import { ADMIN_ROLES } from '@/screens/admin/adminRole';
import { subjectsFor } from '@/data/admin/followSubjects';
import { followAsFacultyWatch, unfollowFacultyWatch } from '@/layout/askKai/facultyWatch';
import { followAsStudentWatch, unfollowStudentWatch } from '@/layout/askKai/watch';
import { logAudit } from '@/store/audit';
import { registerSearch, unregisterSearch } from '@/components/dataTrust';

/**
 * Following (Rubina's Command & Decision Dashboard, R-4.8): the subjects a person follows, how often they want to
 * hear about each (cadence), whether it is pinned to Today, and KAI's learned suggestions ("Vedhra noticed") that wait
 * for Keep permanently or Dismiss. One store for the Following page, every Follow button and the Ask actions (Follow,
 * Pin). Kept per user: an admin persona key ('vc', 'finance'…), 'faculty' or 'student'. Faculty and student follows
 * also become KAI watches in their portals (facultyWatch / watch.ts), so KAI follows up there.
 *
 * Prototype: saved in this browser under `vedhra.follows.v1` (Reset demonstration clears it). Cross-device saving needs
 * a per-user service (backend dependency).
 */
export type Cadence = 'permanent' | 'semester' | 'material_change';
export const CADENCES: { id: Cadence; label: string }[] = [
  { id: 'permanent', label: 'Permanent' },
  { id: 'semester', label: 'Semester' },
  { id: 'material_change', label: 'Material change' },
];
export type FollowSubject = {
  /** Stable id of the thing followed (an indicator, a domain, a priority, a saved question) */
  id: string;
  title: string;
  /** Type tag: "Cross-functional indicator", "Domain", "Accreditation"… */
  subjectType: string;
  /** Latest change, one line */
  latestSignal?: string;
  /** Where Investigate goes */
  targetRoute?: string;
  /** The Ask question behind it, if it came from Ask */
  question?: string;
  source?: string;
  /**
   * Institutional scope of the subject: 'group' (default), an institution id ('ku', 'sod', 'onl'), or a narrower scope
   * written 'ku/comp' (department) or 'ku/comp/btech-cse' (programme). Part of the subject's identity.
   */
  scope?: string;
};
export type Follow = FollowSubject & {
  cadence: Cadence;
  pinnedToToday: boolean;
  /** explicit = the person chose it; learned = KAI suggested it */
  sourceKind: 'explicit' | 'learned';
  /** suggested = a learned subject waiting for Keep permanently or Dismiss */
  status: 'active' | 'suggested' | 'dismissed';
  createdAt: number;
  why?: string;
  /** Other ids the same subject arrived under (the same subject from another door): one record, many doors */
  aliases?: string[];
  /** When the cadence was last chosen (shown with the preference) */
  cadenceAt?: number;
};

/**
 * One record per subject (Garima, 21 Dec: "the same item added twice from different places must give one record"),
 * without merging distinct subjects (Garima, final gaps): the identity is subject id + kind + institutional scope.
 * - Door prefixes name the kind ("priority:g-ret" is the priority g-ret; "domain:fees" the fees domain; "ask-…" a
 *   saved question whose key already carries its scope), and known synonyms from two doors are one id (the Capacity
 *   page's "capacity-comp" and the suggestion "faculty-capacity-comp").
 * - Two subjects with their own ids never merge because they share a title or an investigation route.
 * - A subject typed by hand ("custom:…", "pin-…") has only its title: it joins a follow with the same title in the
 *   same scope, since it names that subject; it never joins one in another scope.
 */
export const subjectKey = (t: string) => t.toLowerCase().replace(/[“”"'’]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
export const scopeOf = (s: Pick<FollowSubject, 'scope'>) => (s.scope && s.scope.trim() ? s.scope.trim().toLowerCase() : 'group');
const KIND_PREFIX: [RegExp, string][] = [
  [/^priority:/, 'priority'],
  [/^domain:/, 'domain'],
  [/^goal:/, 'business-priority'],
  [/^ask-/, 'question'],
  [/^(custom:|pin-)/, 'custom'],
  [/^(ind-|faculty-capacity-|capacity-)/, 'indicator'],
];
/** kind + canonical id of a subject id (door prefixes and known synonyms removed) */
export function identityOf(id0: string): { kind: string; cid: string } {
  // "<id>@<scope>": the record id of the same subject followed in a second scope (the scope is keyed separately)
  const id = id0.replace(/@[a-z0-9/_-]+$/, '');
  const hit = KIND_PREFIX.find(([re]) => re.test(id));
  if (!hit) return { kind: 'subject', cid: id };
  const [re, kind] = hit;
  const rest = id.replace(re, '');
  // "capacity-comp" (Capacity page) and "faculty-capacity-comp" (suggestions) are the same indicator
  if (/^(faculty-capacity-|capacity-)/.test(id)) return { kind, cid: `capacity:${rest}` };
  return { kind, cid: rest };
}
/** The idempotency key: kind | canonical id | scope */
export const followKey = (s: Pick<FollowSubject, 'id' | 'scope'>) => {
  const { kind, cid } = identityOf(s.id);
  return `${kind}|${cid}|${scopeOf(s)}`;
};
const isCustom = (id: string) => identityOf(id).kind === 'custom';
const keysOf = (f: Follow) => [f.id, ...(f.aliases ?? [])].map((id) => followKey({ id, scope: f.scope }));
export function matchFollow(list: Follow[], s: Pick<FollowSubject, 'id' | 'title' | 'targetRoute' | 'scope'>): Follow | undefined {
  const k = followKey(s);
  const byKey = list.find((f) => keysOf(f).includes(k));
  if (byKey) return byKey;
  // A hand-typed subject has only its title: same title and same scope
  const tk = subjectKey(s.title);
  const sc = scopeOf(s);
  return list.find((f) => scopeOf(f) === sc && subjectKey(f.title) === tk && (isCustom(s.id) || isCustom(f.id)));
}

const KEY = 'vedhra.follows.v1';
type State = Record<string, Follow[]>;
/**
 * Records saved before the identity key (21 Dec) had no scope: they are the group-level subject they were followed as.
 * Every stored record is kept (none is merged or dropped); only a missing scope is filled in.
 */
const migrate = (raw: State): State =>
  Object.fromEntries(Object.entries(raw).map(([u, l]) => [u, Array.isArray(l) ? l.map((f) => (f && typeof f === 'object' && !f.scope ? { ...f, scope: 'group' } : f)) : l]));
const load = (): State => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return raw && typeof raw === 'object' ? migrate(raw) : {};
  } catch {
    return {};
  }
};
/**
 * A followed subject that is one of the role's subjects keeps that subject's current destination (a route that was
 * corrected, or one the persona may open), so an older saved record never points to a page that does not exist.
 */
function repairRoutes(st: State): State {
  const out: State = {};
  for (const [u, l] of Object.entries(st)) {
    const role = ADMIN_ROLES.find((r) => r.key === u);
    if (!role || !Array.isArray(l)) {
      out[u] = l;
      continue;
    }
    const byId = new Map(subjectsFor(role.key, role.id).map((x) => [x.id, x.targetRoute]));
    out[u] = l.map((f) => (f && byId.has(f.id) && f.targetRoute !== byId.get(f.id) ? { ...f, targetRoute: byId.get(f.id) } : f));
  }
  return out;
}
let state: State = (() => {
  const st = load();
  try {
    return repairRoutes(st);
  } catch {
    return st;
  }
})();
const subs = new Set<() => void>();
const save = (next: State) => {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable: this visit only */
  }
  subs.forEach((f) => f());
  Object.keys(next).forEach(indexFollows);
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === KEY || e.key === null) {
      state = load();
      subs.forEach((f) => f());
    }
  });

/** First visit: the persona follows the first subjects of their role (two pinned) and KAI suggests two more */
function seedFor(user: string): Follow[] {
  const role = ADMIN_ROLES.find((r) => r.key === user);
  if (!role) return [];
  const subj = subjectsFor(role.key, role.id);
  const at = Date.parse('2026-12-18T08:00:00');
  const mk = (i: number, kind: 'explicit' | 'learned'): Follow | null => {
    const s = subj[i];
    if (!s) return null;
    return {
      id: s.id,
      title: s.title,
      subjectType: s.subjectType,
      latestSignal: s.signal(),
      targetRoute: s.targetRoute,
      source: s.source,
      cadence: i === 0 ? 'material_change' : i === 1 ? 'permanent' : 'semester',
      pinnedToToday: kind === 'explicit' && i < 2,
      sourceKind: kind,
      status: kind === 'explicit' ? 'active' : 'suggested',
      createdAt: at,
      why: kind === 'learned' ? `Suggested by KAI: part of the ${role.level} role and close to your brief's priorities` : undefined,
    };
  };
  return [mk(0, 'explicit'), mk(1, 'explicit'), mk(2, 'explicit'), mk(3, 'learned'), mk(4, 'learned')].filter((x): x is Follow => !!x);
}
const listOf = (user: string): Follow[] => state[user] ?? seeded(user);
const setList = (user: string, f: (l: Follow[]) => Follow[]) => save({ ...state, [user]: f(listOf(user)) });
const audit = (user: string, action: string, record: string) => {
  const who = ADMIN_ROLES.find((r) => r.key === user)?.name ?? (user === 'faculty' ? 'Faculty' : user === 'student' ? 'Student' : user);
  if (ADMIN_ROLES.some((r) => r.key === user)) logAudit({ by: who, area: 'Following', action, record });
};
const mirrorAdd = (user: string, s: FollowSubject) => {
  if (user === 'faculty') followAsFacultyWatch(s.id, s.title);
  if (user === 'student') followAsStudentWatch(s.id, s.title);
};
const mirrorStop = (user: string, id: string) => {
  if (user === 'faculty') unfollowFacultyWatch(id);
  if (user === 'student') unfollowStudentWatch(id);
};

export const follows = {
  /** Everything for a user, suggestions and dismissed included */
  all: (user: string): Follow[] => listOf(user),
  /** Subjects actively followed */
  active: (user: string): Follow[] => listOf(user).filter((f) => f.status === 'active'),
  /** KAI's learned suggestions awaiting a decision */
  suggested: (user: string): Follow[] => listOf(user).filter((f) => f.status === 'suggested'),
  /** Followed subjects pinned to Today (Today shows these in the leadership brief) */
  pinnedToToday: (user: string): Follow[] => listOf(user).filter((f) => f.status === 'active' && f.pinnedToToday),
  // By the subject's identity (id + kind + scope, aliases included); a title-only id ("pin-…", a faculty slug) also
  // finds a hand-typed follow of the same title. Two subjects with their own ids never match by title.
  isFollowing: (user: string, id: string, scope?: string): boolean => {
    const k = followKey({ id, scope });
    return listOf(user).some((f) => f.status === 'active' && (f.id === id || f.aliases?.includes(id) || keysOf(f).includes(k)));
  },
  /** The follow record this subject would join (by id, alias, page or title), if any */
  find: (user: string, s: Pick<FollowSubject, 'id' | 'title' | 'targetRoute' | 'scope'>): Follow | undefined => matchFollow(listOf(user), s),
  /** Follow a subject (from a Follow button, Ask or "+ Follow subject"). Re-following keeps its cadence. */
  add(user: string, s: FollowSubject, o: { cadence?: Cadence; pin?: boolean } = {}): Follow {
    const prev = matchFollow(listOf(user), s);
    // The same subject from another place joins the existing record (its id stays; the new id becomes an alias)
    // A record id is unique per user: the same id in another scope (a department's view of a domain) gets its own
    const taken = !prev && listOf(user).some((f) => f.id === s.id);
    const id = prev?.id ?? (taken ? `${s.id}@${scopeOf(s)}` : s.id);
    const aliases = [...new Set([...(prev?.aliases ?? (s as Partial<Follow>).aliases ?? []), ...(prev && prev.id !== s.id ? [s.id] : [])])];
    const next: Follow = {
      ...prev,
      ...s,
      ...(prev ? { title: prev.title, targetRoute: prev.targetRoute ?? s.targetRoute, source: prev.source ?? s.source, question: prev.question ?? s.question, subjectType: prev.subjectType } : {}),
      id,
      scope: prev ? scopeOf(prev) : scopeOf(s),
      aliases: aliases.length ? aliases : undefined,
      // The preference stays with the subject: following it again from another place keeps the cadence chosen
      cadence: o.cadence ?? prev?.cadence ?? 'material_change',
      cadenceAt: o.cadence ? Date.now() : prev?.cadenceAt,
      pinnedToToday: o.pin ?? prev?.pinnedToToday ?? false,
      sourceKind: prev?.sourceKind ?? 'explicit',
      status: 'active',
      createdAt: prev?.createdAt ?? Date.now(),
    };
    setList(user, (l) => [...l.filter((f) => f !== prev && f.id !== id), next]);
    mirrorAdd(user, { ...s, id });
    if (!prev || prev.status !== 'active') audit(user, 'Followed', s.title);
    return next;
  },
  /** Follow and pin to Today in one step (Ask → Pin) */
  pin(user: string, s: FollowSubject): Follow {
    return follows.add(user, s, { pin: true });
  },
  unfollow(user: string, id: string) {
    const f = listOf(user).find((x) => x.id === id || x.aliases?.includes(id));
    const rid = f?.id ?? id;
    setList(user, (l) => l.filter((x) => x.id !== rid));
    mirrorStop(user, rid);
    if (f) audit(user, 'Unfollowed', f.title);
  },
  /** The record for an id (its own or an alias from another door) */
  byId: (user: string, id: string): Follow | undefined => listOf(user).find((x) => x.id === id || x.aliases?.includes(id)),
  /** Rubina's Permanent | Semester | Material change: a preference saved with the subject (nothing is scheduled from it) */
  setCadence(user: string, id: string, cadence: Cadence) {
    const f = follows.byId(user, id);
    if (!f) return;
    setList(user, (l) => l.map((x) => (x.id === f.id ? { ...x, cadence, cadenceAt: Date.now() } : x)));
    audit(user, 'Changed follow cadence', `${f.title}: ${CADENCES.find((c) => c.id === cadence)?.label ?? cadence}`);
  },
  setPinned(user: string, id: string, on: boolean) {
    const f = follows.byId(user, id);
    const rid = f?.id ?? id;
    setList(user, (l) => l.map((x) => (x.id === rid ? { ...x, pinnedToToday: on } : x)));
    if (f) audit(user, on ? 'Pinned to Today' : 'Unpinned from Today', f.title);
  },
  /** Vedhra noticed → Keep permanently */
  accept(user: string, id: string) {
    const f = listOf(user).find((x) => x.id === id);
    setList(user, (l) => l.map((x) => (x.id === id ? { ...x, status: 'active', cadence: 'permanent', createdAt: Date.now() } : x)));
    if (f) {
      mirrorAdd(user, f);
      audit(user, 'Kept a suggested subject', f.title);
    }
  },
  /** Vedhra noticed → Dismiss (KAI does not suggest it again) */
  dismiss(user: string, id: string) {
    const f = listOf(user).find((x) => x.id === id);
    setList(user, (l) => l.map((x) => (x.id === id ? { ...x, status: 'dismissed' } : x)));
    if (f) audit(user, 'Dismissed a suggested subject', f.title);
  },
  /** Refresh the latest-change lines from the sources (admin personas) */
  refresh(user: string) {
    const role = ADMIN_ROLES.find((r) => r.key === user);
    if (!role) return;
    const subj = new Map(subjectsFor(role.key, role.id).map((s) => [s.id, s]));
    setList(user, (l) => l.map((f) => (subj.has(f.id) ? { ...f, latestSignal: subj.get(f.id)!.signal() } : f)));
  },
};

/** Re-renders when anyone's follows change; returns this user's list */
export function useFollows(user: string): Follow[] {
  return useSyncExternalStore(subscribe, () => state[user] ?? seeded(user));
}
// A stable seed per user until the first change (useSyncExternalStore needs the same object between renders)
const seedCache = new Map<string, Follow[]>();
function seeded(user: string): Follow[] {
  if (!seedCache.has(user)) seedCache.set(user, seedFor(user));
  return seedCache.get(user)!;
}

/** Global search: each person finds what they follow (R-4.8.11) */
function indexFollows(user: string) {
  unregisterSearch('Following', `${user}:`);
  registerSearch(
    listOf(user)
      .filter((f) => f.status === 'active')
      .map((f) => ({ id: `${user}:${f.id}`, kind: 'Following', title: f.title, sub: `Following · ${f.subjectType}`, to: f.targetRoute ?? '/admin/following', roles: [user] })),
  );
}
if (typeof window !== 'undefined') window.setTimeout(() => [...new Set([...Object.keys(state), ...ADMIN_ROLES.map((r) => r.key)])].forEach(indexFollows), 0);
