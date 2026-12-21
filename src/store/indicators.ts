/**
 * Indicator record verification (Rubina R-4.6.8 / R-4.6.10). A Dean or HOD verifies a contributing record
 * (pending → verifying → verified); the record then counts, and every framework that uses it recomputes together
 * (NBA ratio, NIRF TLR, QS FSR …) through the Rankings model's `recompute()`. Each verification is written to the
 * audit log. Persisted in this browser under `vedhra.indicators.v1` (Reset demonstration clears it).
 * Production: the sign-off must go to the HR / SLcM record of truth (backend dependency).
 */
import { useSyncExternalStore } from 'react';
import { logAudit } from '@/store/audit';
import { CAP_RECORDS, INDICATORS, indicatorDef, type IndRecord, type IndicatorDef } from '@/data/admin/facultyCapacity.sample';
import { schoolCapacity, universityCapacity } from '@/store/capacityModel';

export type RecState = 'verifying' | 'verified';
/** `adds`: simulated additions recorded outside a record (e.g. a newly published paper, papers linked to author IDs) */
type State = { recs: Record<string, { state: RecState; by: string; at: number }>; adds?: Record<string, number> };
const KEY = 'vedhra.indicators.v1';
let state: State = (() => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as State;
      // A verification interrupted by a reload completes
      for (const k of Object.keys(s.recs ?? {})) if (s.recs[k].state === 'verifying') s.recs[k].state = 'verified';
      return { recs: s.recs ?? {}, adds: s.adds ?? {} };
    }
  } catch {
    /* storage unavailable */
  }
  return { recs: {} };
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
};
export const indicatorsNow = () => state;
export const useIndicators = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state);
export const verifiedIds = (st: State = state) => Object.keys(st.recs).filter((k) => st.recs[k].state === 'verified');
export const recState = (id: string, st: State = state): 'pending' | RecState => st.recs[id]?.state ?? 'pending';

/** Called after each verification: the Rankings model registers its recompute() here (no import back to it, so no cycle) */
const verifiedListeners = new Set<() => void>();
export const onRecordVerified = (f: () => void) => {
  verifiedListeners.add(f);
  return () => verifiedListeners.delete(f);
};

/** Verify one record: shows Verifying for a moment, then Verified; logs it and recomputes every framework. */
export function verifyRecord(id: string, who: string, title: string, done?: () => void) {
  if (state.recs[id]) return;
  save({ ...state, recs: { ...state.recs, [id]: { state: 'verifying', by: who, at: Date.now() } } });
  window.setTimeout(() => {
    save({ ...state, recs: { ...state.recs, [id]: { state: 'verified', by: who, at: Date.now() } } });
    logAudit({ by: who, area: 'Rankings', action: 'Verified record', record: title, detail: 'Counted in NBA, NIRF and QS; indicators recomputed' });
    verifiedListeners.forEach((f) => f());
    done?.();
  }, 900);
}

/** Simulated additions on top of the records: `publications` (new papers recorded), `linked-papers` (papers linked to author IDs) */
export const addsOf = (key: string, st: State = state) => st.adds?.[key] ?? 0;
/** Set an addition (absolute); every framework recomputes. Logged when `who` is given. */
export function setAdds(key: string, value: number, who?: string, detail?: string) {
  if (addsOf(key) === value) return;
  save({ ...state, adds: { ...(state.adds ?? {}), [key]: value } });
  if (who) logAudit({ by: who, area: 'Rankings', action: 'Recorded', record: key, detail: detail ?? `${key}: ${value}` });
  verifiedListeners.forEach((f) => f());
}

/* ── Indicator values (current, with verified records counted) ── */
const KU_FACULTY = () => universityCapacity().schools.reduce((a, s) => a + s.onRoll, 0);
/** Records shown on an indicator page */
export function recordsOf(d: IndicatorDef): IndRecord[] {
  if (d.capacity) {
    return CAP_RECORDS.filter((r) => r.school === d.capacity).map((r) => ({ id: r.id, title: r.title, dept: schoolCapacity(r.school).name, detail: r.detail, impact: r.costL ? `${r.impact} (est. ₹${r.costL} L a year)` : r.impact, office: r.office, kind: r.kind, intl: r.intl, costL: r.costL }));
  }
  if (d.slug === 'intl-faculty') {
    return CAP_RECORDS.filter((r) => r.intl).map((r) => ({ id: r.id, title: r.title, dept: schoolCapacity(r.school).name, detail: r.detail, impact: r.impact, office: r.office, kind: 'pending', adds: 100 / KU_FACULTY() }));
  }
  return d.records.map((r) => ({ ...r, kind: r.kind ?? 'pending' }));
}
export type IndicatorNow = { def: IndicatorDef; value: number; previous: number; trend: { label: string; value: number }[]; records: IndRecord[]; pending: number; vacant: number; formula: string; status: 'good' | 'poor' | 'pending' };
export function indicatorNow(slug: string, st: State = state): IndicatorNow | null {
  const d = indicatorDef(slug);
  if (!d) return null;
  const v = new Set(verifiedIds(st));
  const records = recordsOf(d);
  const pending = records.filter((r) => r.kind !== 'vacant' && !v.has(r.id)).length;
  const vacant = records.filter((r) => r.kind === 'vacant').length;
  let value: number, previous: number, trend: { label: string; value: number }[], formula: string;
  if (d.capacity) {
    const c = schoolCapacity(d.capacity, v);
    value = c.ratio;
    previous = c.years[1].ratio;
    trend = c.years.map((y) => ({ label: y.ay, value: Math.round(y.ratio * 10) / 10 }));
    formula = `Current ratio = students enrolled (${c.students.toLocaleString('en-IN')}) ÷ verified eligible faculty (${c.eligible}) = ${c.ratio.toFixed(1)}:1`;
  } else {
    value = d.base + records.filter((r) => v.has(r.id)).reduce((a, r) => a + (r.adds ?? 0), 0) + addsOf(d.slug, st);
    previous = d.previous;
    trend = d.trend.map((t, i) => (i === d.trend.length - 1 ? { ...t, value: Math.round(value * 100) / 100 } : t));
    formula = d.formula(value);
  }
  const meets = d.lowerBetter ? value <= d.target : value >= d.target;
  const status = meets ? 'good' : pending > 0 && (d.lowerBetter ? value <= d.peer * 1.2 : value >= d.peer * 0.9) ? 'pending' : 'poor';
  return { def: d, value, previous, trend, records, pending, vacant, formula, status };
}
export const allIndicators = (st: State = state) => INDICATORS.map((d) => indicatorNow(d.slug, st)!);
export const fmtInd = (d: IndicatorDef, v: number) => (d.unit === ':1' ? `${v.toFixed(1)}:1` : d.unit === '₹ Cr' ? `₹${v.toFixed(d.digits ?? 2)} Cr` : d.unit === '%' || d.unit === '% verified' ? `${v.toFixed(d.digits ?? 1)}%` : `${v.toFixed(d.digits ?? 1)} ${d.unit}`);
