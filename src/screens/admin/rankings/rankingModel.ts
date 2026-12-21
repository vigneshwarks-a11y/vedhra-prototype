/**
 * Rankings & accreditation model (Rubina R-4.5): which frameworks are tracked (active / custom), their configured
 * targets, and the figures every framework page reads — recomputed from verified records (`recompute()`), so one HR
 * verification moves NBA, NIRF TLR and QS FSR together. Persisted under `vedhra.rankings.fw.v1`.
 *
 * Target changes for NIRF go through the target chain (`proposeTarget('ranking', …)`: VC proposes, Chairman approves).
 * The other frameworks have no entry in the target chain yet, so their proposals are kept here as "with the
 * Vice-Chancellor" (backend dependency: a governed target service per framework).
 */
import { useSyncExternalStore } from 'react';
import { FW_DIRECTORY, NIRF_CAT_OFFSET, NIRF_HIST, NIRF_PARAMS, type FwEntry, type FwRegion, type FwType, type NirfCat } from '@/data/admin/rankings.sample';
import { NIRF_PARAMS as KAI_PARAMS } from '@/data/admin/group.sample';
import { CAP_RECORDS, INDICATORS } from '@/data/admin/facultyCapacity.sample';
import { FRAMEWORKS } from '@/screens/admin/agents/rankingFw';
import { schoolCapacity, universityCapacity } from '@/store/capacityModel';
import { addsOf, indicatorsNow, indicatorNow, onRecordVerified, verifiedIds } from '@/store/indicators';
import { registerSearch, unregisterSearch } from '@/components/dataTrust';
import { logAudit } from '@/store/audit';
import { NIRF_NOW } from './nirfNow';

export type FwConfig = { category: string; target: string; targetYear: number; cycle: string; peers: string; status: 'proposed' | 'sent'; by: string; at: number };
/** An indicator the institution defines for a custom framework (searchable as soon as it is added) */
export type CustomInd = { id: string; name: string; weight: number; current: string; target: string; owner: string; by: string; at: number };
type State = { active: Record<string, boolean>; custom: FwEntry[]; config: Record<string, FwConfig>; customInd: Record<string, CustomInd[]>; recomputedAt: number; version: number };
const KEY = 'vedhra.rankings.fw.v1';
const seed = (): State => ({ active: {}, custom: [], config: {}, customInd: {}, recomputedAt: Date.now(), version: 0 });
let state: State = (() => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...seed(), ...JSON.parse(raw) };
  } catch {
    /* storage unavailable */
  }
  return seed();
})();
const subs = new Set<() => void>();
const save = (next: State) => {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* works for this visit */
  }
  subs.forEach((f) => f());
  registerAll();
};
export const rankingStateNow = () => state;
export const useRankingState = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state);

/** Every framework in the directory, with this browser's active flags, custom additions and configured targets applied */
export function directory(st: State = state): FwEntry[] {
  return [...FW_DIRECTORY, ...st.custom].map((f) => {
    const c = st.config[f.slug];
    return { ...f, active: st.active[f.slug] ?? f.active, ...(c ? { category: c.category, cycle: c.cycle, peers: c.peers } : {}) };
  });
}
export const fwBySlug = (slug: string, st: State = state) => directory(st).find((f) => f.slug === slug);

export function setActive(slug: string, on: boolean, who: string) {
  const f = fwBySlug(slug);
  save({ ...state, active: { ...state.active, [slug]: on } });
  logAudit({ by: who, area: 'Rankings', action: on ? 'Framework tracked' : 'Framework paused', record: f?.name ?? slug });
}
export function saveConfig(slug: string, c: FwConfig) {
  save({ ...state, config: { ...state.config, [slug]: c } });
  logAudit({ by: c.by, area: 'Rankings', action: 'Framework configured', record: fwBySlug(slug)?.name ?? slug, detail: `Target ${c.target} by ${c.targetYear} · ${c.status === 'sent' ? 'sent to the Chairman' : 'with the Vice-Chancellor'}` });
}
export function addCustom(x: { name: string; region: FwRegion; type: FwType; target: string; indicators?: string[] }, who: string): FwEntry {
  const slug = `custom-${x.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${state.custom.length + 1}`;
  const f: FwEntry = { slug, name: x.name, methodology: 'Custom framework · methodology to be configured', region: 'Custom', type: x.type, category: x.region === 'Custom' ? 'Institution-defined' : `${x.region} framework`, current: 'Not assessed yet', target: x.target || 'Not set', targetYear: new Date().getFullYear() + 2, cycle: 'To be configured', lastPublished: '—', previous: '—', direction: 'Not started', nextReview: '—', active: true, peers: 'Not configured' };
  const names = (x.indicators ?? []).map((n) => n.trim()).filter(Boolean);
  const inds: CustomInd[] = names.map((n, i) => ({ id: `${slug}-i${i + 1}`, name: n, weight: Math.round(100 / names.length), current: 'Not measured', target: 'Not set', owner: who, by: who, at: Date.now() }));
  save({ ...state, custom: [...state.custom, f], customInd: { ...state.customInd, [slug]: inds } });
  logAudit({ by: who, area: 'Rankings', action: 'Custom framework added', record: x.name, detail: inds.length ? `${inds.length} indicators` : undefined });
  return f;
}
export const customIndicators = (slug: string, st: State = state): CustomInd[] => st.customInd?.[slug] ?? [];
/** Add an indicator to a framework (custom frameworks); registered in global search at once */
export function addIndicator(slug: string, x: { name: string; weight: number; current: string; target: string; owner: string }, who: string): CustomInd {
  const list = customIndicators(slug);
  const ind: CustomInd = { id: `${slug}-i${Date.now().toString(36)}`, ...x, by: who, at: Date.now() };
  save({ ...state, customInd: { ...state.customInd, [slug]: [...list, ind] } });
  logAudit({ by: who, area: 'Rankings', action: 'Indicator added', record: `${fwBySlug(slug)?.name ?? slug} · ${x.name}` });
  return ind;
}
export function updateIndicator(slug: string, id: string, patch: Partial<Omit<CustomInd, 'id'>>, who: string) {
  const list = customIndicators(slug).map((i) => (i.id === id ? { ...i, ...patch, by: who, at: Date.now() } : i));
  save({ ...state, customInd: { ...state.customInd, [slug]: list } });
  logAudit({ by: who, area: 'Rankings', action: 'Indicator updated', record: list.find((i) => i.id === id)?.name ?? id });
}
export function removeIndicator(slug: string, id: string, who: string) {
  const gone = customIndicators(slug).find((i) => i.id === id);
  save({ ...state, customInd: { ...state.customInd, [slug]: customIndicators(slug).filter((i) => i.id !== id) } });
  unregisterSearch('Indicator', id);
  logAudit({ by: who, area: 'Rankings', action: 'Indicator removed', record: gone?.name ?? id });
}

/**
 * Recompute every framework figure from the verified records (called after each verification). The figures are
 * derived on read from the indicator store; this marks the time and tells every page to re-read.
 */
export function recompute() {
  save({ ...state, recomputedAt: Date.now(), version: state.version + 1 });
}
// A record verified on any page (store/indicators.ts) recomputes every framework that uses it
onRecordVerified(recompute);

/* ── Derived figures ── */
/** KAI sensitivity estimates (sample): weighted NIRF points or QS score points per unit verified */
const SENS = {
  /** NIRF TLR points per eligible faculty verified (the PhD-data plan: +0.6 for 14 faculty) */
  tlrPerFaculty: 0.04,
  /** QS faculty–student score points per eligible faculty verified */
  qsFsPerFaculty: 0.35,
  /** NIRF RPC points per citation-per-paper recovered; QS CF points per citation-per-paper */
  rpcPerCite: 0.3,
  qsCfPerCite: 1.4,
  rpcPerPaper: 0.01,
  /** NIRF RPC points per existing paper linked to an author ID (linking all 38 ≈ +0.9) */
  rpcPerLinked: 0.9 / 38,
  rpcPerPatent: 0.05,
  rpcPerCr: 0.2,
  qsIfPerPct: 1.8,
};

export type NirfRow = { key: string; name: string; weight: number; y2023: number; y2024: number; y2025: number; now: number; target: number; peer: number; status: 'Healthy' | 'Pending verification' | 'Poor performance' | 'External estimate'; note: string; ind?: string; gain: number };
export type RankingNow = {
  verified: number;
  capVerified: number;
  /** rpcBoost: estimated NIRF research (RPC) points from verified research records, new papers and papers linked */
  nirf: { rows: NirfRow[]; totals: [number, number, number, number, number]; boost: number; rpcBoost: number };
  qs: { rows: { id: string; name: string; weight: string; score: number; peer: number; gap: number; target: number }[]; overall: number };
  nba: { csRatio: number; csAvg3: number; csEligible: number; csStudents: number; csPending: number; evidencePct: number };
  recomputedAt: number;
};

const r1 = (x: number) => Math.round(x * 10) / 10;
let cache: { key: string; v: RankingNow } | null = null;
/** Figures for every framework, from the published data plus the records verified since. Category: NIRF table. */
export function rankingNow(cat: NirfCat = 'university'): RankingNow {
  const ist = indicatorsNow();
  const key = `${cat}|${state.version}|${Object.keys(ist.recs).length}|${verifiedIds(ist).join(',')}|${JSON.stringify(ist.adds ?? {})}`;
  if (cache && cache.key === key) return cache.v;
  const ver = new Set(verifiedIds(ist));
  const capVerified = CAP_RECORDS.filter((r) => r.kind === 'pending' && ver.has(r.id)).length;
  const gainOf = (slug: string) => {
    const i = indicatorNow(slug, ist)!;
    return i.value - i.def.base;
  };
  const cites = gainOf('research-citations');
  const papers = gainOf('publications');
  const patents = gainOf('patents');
  const crore = gainOf('sponsored-research');
  const intl = gainOf('intl-faculty');
  const boostOf: Record<string, number> = { TLR: capVerified * SENS.tlrPerFaculty, RPC: cites * SENS.rpcPerCite + papers * SENS.rpcPerPaper + addsOf('linked-papers', ist) * SENS.rpcPerLinked + patents * SENS.rpcPerPatent + crore * SENS.rpcPerCr, GO: 0, OI: 0, PR: 0 };
  const off = NIRF_CAT_OFFSET[cat];
  /* eslint-disable-next-line @typescript-eslint/no-explicit-any */
  const kai = KAI_PARAMS as any[];
  const totalW = 100;
  const rows: NirfRow[] = NIRF_PARAMS.map((p) => {
    const k = kai.find((x) => x.id === p.key);
    const share = (p.weight / totalW) * off;
    const [a, b] = NIRF_HIST[p.key];
    const now = r1(p.today + boostOf[p.key] + share);
    const target = r1((k?.kaiTarget ?? p.goal) + share);
    const peer = r1((k ? p.today / (k.peer / 100) : p.goal) + share);
    const status: NirfRow['status'] = p.key === 'PR' ? 'External estimate' : now >= target ? 'Healthy' : p.evidence !== 'complete' && target - now < 1.2 ? 'Pending verification' : 'Poor performance';
    const note = p.key === 'TLR' ? `Includes eligible faculty (${universityCapacity(ver).eligible} across Ken42 University, verified records only).` : p.key === 'RPC' ? `${p.suggest}; citation quality trails peers.` : p.key === 'PR' ? 'Surveyed by NIRF among academic peers and employers; cannot be calculated from internal data alone.' : p.suggest;
    return { key: p.key, name: p.name, weight: p.weight, y2023: r1(a + share), y2024: r1(b + share), y2025: r1(p.last + share), now, target, peer, status, note, ind: p.key === 'TLR' ? 'cs-faculty-capacity' : p.key === 'RPC' ? 'research-citations' : undefined, gain: Math.max(0, r1(target - now)) };
  });
  const sumOf = (f: (r: NirfRow) => number) => r1(rows.reduce((x, r) => x + f(r), 0));
  const boost = r1(Object.values(boostOf).reduce((a, b) => a + b, 0));
  const qsBoost: Record<string, number> = { FS: capVerified * SENS.qsFsPerFaculty, CF: cites * SENS.qsCfPerCite, IF: intl * SENS.qsIfPerPct };
  const qsRows = FRAMEWORKS.QS.params.map((p) => {
    const score = r1(p.today + (qsBoost[p.id] ?? 0));
    return { id: p.id, name: p.name, weight: p.weight, score, peer: p.peer, gap: r1(score - p.peer), target: p.target };
  });
  const overall = r1(qsRows.reduce((x, p) => x + (p.score * parseFloat(p.weight)) / 100, 0));
  const cs = schoolCapacity('comp', ver);
  const outcomes = indicatorNow('nba-outcomes', ist)!;
  const v: RankingNow = {
    verified: ver.size,
    capVerified,
    nirf: { rows, totals: [sumOf((r) => r.y2023), sumOf((r) => r.y2024), sumOf((r) => r.y2025), sumOf((r) => r.now), sumOf((r) => r.target)], boost, rpcBoost: Math.round(boostOf.RPC * 100) / 100 },
    qs: { rows: qsRows, overall },
    nba: { csRatio: cs.ratio, csAvg3: cs.avg3, csEligible: cs.eligible, csStudents: cs.students, csPending: cs.pending, evidencePct: outcomes.value },
    recomputedAt: state.recomputedAt,
  };
  cache = { key, v };
  return v;
}
/** The NIRF score today including verified records (NIRF_NOW.score is the dataset estimate before them) */
export const nirfScoreNow = () => r1(NIRF_NOW.score + rankingNow().nirf.boost);

/* ── Search (R-4.5.34): frameworks and indicators ── */
function registerAll() {
  registerSearch([
    ...directory().map((f) => ({ id: f.slug, kind: 'Framework', title: f.name, sub: `${f.type} · ${f.current}`, to: `/admin/rankings/fw/${f.slug}`, roles: ['super', 'vc', 'dean', 'research', 'dept'] })),
    ...INDICATORS.map((d) => ({ id: d.slug, kind: 'Indicator', title: d.title, sub: `${d.usedBy.join(', ')} · ${d.responsible}`, to: `/admin/rankings/indicator/${d.slug}`, roles: ['super', 'vc', 'dean', 'research', 'dept'] })),
    ...directory().flatMap((f) => customIndicators(f.slug).map((i) => ({ id: i.id, kind: 'Indicator', title: i.name, sub: `${f.name} · custom indicator · owner ${i.owner}`, to: `/admin/rankings/fw/${f.slug}?ind=${encodeURIComponent(i.id)}`, roles: ['super', 'vc', 'dean', 'research', 'dept'] }))),
    { id: 'faculty-capacity', kind: 'Indicator', title: 'Connected analysis · Faculty capacity', sub: 'NBA, NIRF and QS from one faculty record', to: '/admin/rankings/capacity', roles: ['super', 'vc', 'dean', 'research', 'dept'] },
  ]);
}
registerAll();
