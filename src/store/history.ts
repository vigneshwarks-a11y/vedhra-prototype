/* eslint-disable @typescript-eslint/no-explicit-any */
import { useMemo, useSyncExternalStore } from 'react';
import { HISTORY_SEED, CATEGORY_ROLES, type HistoryCategory, type HistoryDoc } from '@/data/admin/history.sample';
import { DATA_AS_OF } from '@/data/admin/institutionOps.sample';
import { recById, getBriefState, useBrief } from '@/screens/admin/brief/briefStore';
import { targetDef, targetsNow, useTargets, type TargetId } from '@/screens/admin/targets/targetStore';
import { chairParts } from '@/screens/admin/chair/chairApi';
import { ADMIN_ROLES, adminRoleNow } from '@/screens/admin/adminRole';
import { logAudit } from '@/store/audit';
import { registerSearch } from '@/components/dataTrust';

/**
 * Institutional history (Rubina's History page, R-4.9): one timeline of decisions, the assumptions stated at the time,
 * linked minutes and documents, and the outcome since. It reads, never copies:
 * - the group's earlier decisions (history.sample.ts, outcomes worked out from today's figures);
 * - the Chairman's decision log (PAST_DECISIONS) and the decisions he approves in Decisions & Approvals;
 * - targets approved on the owner → VC → Chairman route (targetStore);
 * - recommendations approved in the brief (briefStore's decision log);
 * - anything another module records with `history.record` (saved under `vedhra.history.v1`, with an audit entry).
 * Chairman and Vice-Chancellor see everything; other admin roles see their own area (CATEGORY_ROLES), read-only.
 */
export type { HistoryCategory, HistoryDoc };
export type HistoryOrigin = 'record' | 'decision-log' | 'cockpit' | 'target' | 'brief' | 'recorded';
export type HistoryEvent = {
  id: string;
  /** ISO date */
  eventDate: string;
  title: string;
  category: HistoryCategory;
  summary: string;
  decisionMakers: string;
  assumptions: string[];
  /** Subsequent outcome; undefined = not recorded yet */
  outcome?: string;
  outcomeTone?: 'success' | 'warning' | 'danger' | 'info';
  relatedRoute?: string;
  documents: HistoryDoc[];
  origin: HistoryOrigin;
};

const KEY = 'vedhra.history.v1';
let recorded: HistoryEvent[] = (() => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(raw) ? raw : [];
  } catch {
    return [];
  }
})();
const subs = new Set<() => void>();
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};

const MONTHS: Record<string, string> = { Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06', Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12' };
/** "12 Aug 2026" → "2026-08-12" */
const isoOf = (label: string) => {
  const m = label.match(/(\d{1,2})\s+([A-Z][a-z]{2})\w*\s+(\d{4})/);
  return m ? `${m[3]}-${MONTHS[m[2]]}-${m[1].padStart(2, '0')}` : DATA_AS_OF.iso.slice(0, 10);
};
/** A decision's category from its wording */
export function categoryOf(text: string): HistoryCategory {
  const t = text.toLowerCase();
  if (/naac|nba|accredit|ssr/.test(t)) return 'Accreditation';
  if (/nirf|rank|research|qs\b|publication/.test(t)) return 'Rankings';
  if (/intake|seat|admission|capacity|enrol/.test(t)) return 'Admissions & Capacity';
  if (/hostel|lab\b|building|block|campus|infrastructure|data cent/.test(t) && !/fee/.test(t)) return 'Infrastructure';
  if (/retention|attendance|at risk|student|pass rate|learner|placement/.test(t)) return 'Student Success';
  if (/budget|fee|collection|salary|faculty|finance|overdue|realloc|cr\b/.test(t)) return 'Faculty & Finance';
  return 'Governance';
}
const TARGET_CAT: Record<TargetId, HistoryCategory> = { intake: 'Admissions & Capacity', collection: 'Faculty & Finance', retention: 'Student Success', pass: 'Student Success', ranking: 'Rankings' };
const BRIEF_CAT: Record<string, HistoryCategory> = { fees: 'Faculty & Finance', student: 'Student Success', exams: 'Student Success', rankings: 'Rankings', faculty: 'Faculty & Finance', support: 'Governance', risk: 'Governance' };

function fromSeed(): HistoryEvent[] {
  return HISTORY_SEED.map((s) => ({ id: s.id, eventDate: s.eventDate, title: s.title, category: s.category, summary: s.summary, decisionMakers: s.decisionMakers, assumptions: s.assumptions, outcome: s.outcome(), relatedRoute: s.relatedRoute, documents: s.documents, origin: 'record' as const }));
}
/** The Chairman's decision log (Aug–Oct 2026) */
function fromDecisionLog(): HistoryEvent[] {
  let past: any[] = [];
  try {
    past = chairParts().PAST_DECISIONS ?? [];
  } catch {
    return [];
  }
  return past.map((d, i) => ({
    id: `dl-${i}`,
    eventDate: isoOf(d.approved),
    title: d.title,
    category: categoryOf(d.title),
    summary: `Approved by the Chairman on ${d.approved}. ${d.status}.`,
    decisionMakers: 'Chairman',
    assumptions: [`Expected: ${d.expected}`],
    outcome: `${d.outcome} (${d.status.toLowerCase()})`,
    outcomeTone: d.tone,
    relatedRoute: '/admin/chair/decisions',
    documents: [],
    origin: 'decision-log' as const,
  }));
}
/** Decisions the Chairman approved in Decisions & Approvals (the cockpit's saved state) */
function fromCockpit(): HistoryEvent[] {
  let decs: any[] = [];
  try {
    decs = JSON.parse(localStorage.getItem('vedhra.chair.state.v2') ?? 'null')?.decisions ?? [];
  } catch {
    return [];
  }
  // A decision Chair.tsx already recorded (`rec-ck-<id>`, with the real date and note) is listed once, from that record
  const done = new Set(recorded.map((r) => r.id));
  return decs
    .filter((d) => d.status === 'approved' && !done.has(`rec-ck-${d.id}`))
    .map((d) => ({
      id: `ck-${d.id}`,
      eventDate: DATA_AS_OF.iso.slice(0, 10),
      title: d.title,
      category: categoryOf(`${d.kind} ${d.title}`),
      summary: d.summary ?? '',
      decisionMakers: (d.workflow ?? ['Chairman']).join(' · '),
      assumptions: d.assumptions ?? [],
      outcome: undefined,
      relatedRoute: `/admin/chair/decisions/${d.id}`,
      documents: (d.evidence ?? []).map((e: string) => ({ title: e, docType: 'Evidence', excerpt: `Evidence KAI used for “${d.title}”.`, dateLabel: 'Dec 2026' })),
      origin: 'cockpit' as const,
    }));
}
function fromTargets(): HistoryEvent[] {
  const st = targetsNow();
  const out: HistoryEvent[] = [];
  (Object.keys(st) as TargetId[]).forEach((id) => {
    const e = st[id];
    const def = targetDef(id);
    e.history.forEach((h, i) => {
      if (!/^Approved/.test(h.what)) return;
      const proposal = [...e.history.slice(0, i)].reverse().find((x) => /^Proposed/.test(x.what));
      out.push({
        id: `tg-${id}-${h.at}`,
        eventDate: new Date(h.at).toISOString().slice(0, 10),
        title: `${def.label} target ${h.what.replace(/^Approved/, 'approved at')}`,
        category: TARGET_CAT[id],
        summary: `${def.ownerName} proposed it${proposal ? ` (${proposal.what.toLowerCase()})` : ''}${def.owner === 'vc' ? '' : '; the Vice-Chancellor reviewed it'} and ${h.who} approved it.`,
        decisionMakers: [...new Set([def.ownerName, ...(def.owner === 'vc' ? [] : ['Vice-Chancellor']), h.who])].join(' · '),
        assumptions: e.reason ? [e.reason] : [],
        outcome: undefined,
        relatedRoute: def.module,
        documents: [],
        origin: 'target',
      });
    });
  });
  return out;
}
function fromBrief(): HistoryEvent[] {
  return getBriefState()
    .history.filter((h) => h.action === 'Approved')
    .map((h) => {
      const rec = recById(h.recId);
      return {
        id: `br-${h.id}`,
        eventDate: new Date(h.at).toISOString().slice(0, 10),
        title: h.title,
        category: BRIEF_CAT[rec?.category ?? ''] ?? 'Governance',
        summary: `Approved by ${h.who} from the brief.`,
        decisionMakers: h.who,
        assumptions: [],
        outcome: undefined,
        relatedRoute: `/admin/decisions/${h.recId}`,
        documents: [],
        origin: 'brief' as const,
      };
    });
}

/** Everything, newest first */
export function allEvents(): HistoryEvent[] {
  return [...recorded, ...fromCockpit(), ...fromTargets(), ...fromBrief(), ...fromDecisionLog(), ...fromSeed()].sort((a, b) => b.eventDate.localeCompare(a.eventDate));
}
/** Chairman and Vice-Chancellor see all; other admin roles their own area; faculty and students none (governance records) */
export const canSeeCategory = (roleKey: string, c: HistoryCategory) => roleKey === 'super' || roleKey === 'vc' || CATEGORY_ROLES[c].includes(roleKey);
export const seesAllHistory = (roleKey: string) => roleKey === 'super' || roleKey === 'vc';

let n = 0;
export const history = {
  forRole: (roleKey: string): HistoryEvent[] => allEvents().filter((e) => canSeeCategory(roleKey, e.category)),
  /** Latest events this role can see (Today's "Recent updates") */
  recent: (roleKey: string, count = 3): HistoryEvent[] => history.forRole(roleKey).slice(0, count),
  /** Another module records an institutional decision (approval, policy, outcome). Logged to the Audit log. */
  record(e: Omit<HistoryEvent, 'id' | 'origin' | 'documents'> & { id?: string; documents?: HistoryDoc[] }): HistoryEvent {
    const ev: HistoryEvent = { documents: [], ...e, id: e.id ?? `rec-${Date.now()}-${n++}`, origin: 'recorded' };
    recorded = [ev, ...recorded.filter((x) => x.id !== ev.id)];
    try {
      localStorage.setItem(KEY, JSON.stringify(recorded));
    } catch {
      /* this visit only */
    }
    logAudit({ by: adminRoleNow().name, area: 'History', action: 'Recorded a decision', record: ev.title, detail: ev.category });
    subs.forEach((f) => f());
    indexHistory();
    return ev;
  },
  /** Add or update the subsequent outcome of a recorded decision */
  setOutcome(id: string, outcome: string) {
    recorded = recorded.map((x) => (x.id === id ? { ...x, outcome } : x));
    try {
      localStorage.setItem(KEY, JSON.stringify(recorded));
    } catch {
      /* this visit only */
    }
    subs.forEach((f) => f());
  },
  /** Search items for the global search (R-4.9.11) */
  searchItems: (roleKey: string) =>
    history.forRole(roleKey).map((e) => ({ id: e.id, kind: 'History', title: e.title, sub: `${e.category} · ${monthLabel(e.eventDate)}`, to: `/admin/history?q=${encodeURIComponent(e.title)}` })),
};

/** Re-renders when any source changes */
export function useHistory(roleKey: string): HistoryEvent[] {
  const rec = useSyncExternalStore(subscribe, () => recorded);
  const t = useTargets();
  const b = useBrief();
  const ck = chairParts().useST();
  return useMemo(() => history.forRole(roleKey), [roleKey, rec, t, b, ck]); // eslint-disable-line react-hooks/exhaustive-deps
}

export const monthLabel = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { month: 'short', year: 'numeric' });

/**
 * "Ask institutional memory": answers only from recorded decisions (never made up). Returns the decisions that match
 * the question's words, best first; an empty list means nothing on record answers it.
 */
const STOP = new Set(['why', 'did', 'we', 'the', 'what', 'and', 'for', 'our', 'was', 'were', 'how', 'who', 'when', 'in', 'on', 'of', 'a', 'an', 'to', 'is', 'are', 'did', 'do']);
const SYN: Record<string, string[]> = { cs: ['computer', 'computing', 'cs'], hiring: ['hiring', 'recruit', 'posts', 'faculty'], missed: ['missed', 'trailed', 'above', 'below', 'behind', 'not delivered', 'partly'], expand: ['expand', 'grow', 'additional', 'intake'] };
export function memoryAnswer(question: string, events: HistoryEvent[]): HistoryEvent[] {
  const words = question
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 1 && !STOP.has(w));
  if (!words.length) return [];
  const scored = events.map((e) => {
    const hay = `${e.title} ${e.summary} ${e.category} ${e.assumptions.join(' ')} ${e.outcome ?? ''} ${e.eventDate.slice(0, 4)}`.toLowerCase();
    const score = words.reduce((a, w) => a + ((SYN[w] ?? [w]).some((x) => hay.includes(x)) ? 1 : 0), 0);
    return { e, score };
  });
  const best = Math.max(...scored.map((x) => x.score));
  if (best < Math.min(2, words.length)) return [];
  return scored
    .filter((x) => x.score >= Math.max(2, best - 1))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.e);
}

/** Global search (R-4.9.11): every event, visible to the roles that may see its category */
export function indexHistory() {
  try {
    registerSearch(
      allEvents().map((e) => ({
        id: e.id,
        kind: 'History',
        title: e.title,
        sub: `${e.category} · ${monthLabel(e.eventDate)}`,
        to: `/admin/history?q=${encodeURIComponent(e.title)}`,
        roles: ADMIN_ROLES.map((r) => r.key).filter((k) => canSeeCategory(k, e.category)),
      })),
    );
  } catch {
    /* the cockpit is not ready yet: the History page indexes again when it opens */
  }
}
if (typeof window !== 'undefined') window.setTimeout(indexHistory, 0);
