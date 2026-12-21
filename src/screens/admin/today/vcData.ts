/* eslint-disable @typescript-eslint/no-explicit-any */
import { CAMPM, INST, INSTX, SCHOOLS } from '@/data/admin/group.sample';
import { CAMPUS_IDS, DATA_AS_OF, FACULTY_POSTS, HOSTELS, SCHOLARSHIPS, type CampusId } from '@/data/admin/institutionOps.sample';
import { DRIVER_OF_CAUSE } from '@/data/shared/atRiskCohort.sample';
import { atRiskSummary, countsByDriver, countsByTier } from '@/store/atRisk';
import { totals as placementTotals } from '@/data/shared/placement';
import { chairParts } from '@/screens/admin/chair/chairApi';
import { nirfScoreNow } from '@/screens/admin/rankings/rankingModel';
import type { Light } from '@/screens/shared/today/types';

/**
 * Scope helpers for the admin Today configs: every figure comes from the group data the cockpit and the modules read
 * (chairFactory's agg / finance / research over group.sample.js) or from institutionOps.sample.ts. Scope ids: 'group',
 * institutions ('ku', 'sod', 'onl') and Ken42 University's campuses ('ku-blr', 'ku-pune').
 */
export const agg = (scope: string): any => chairParts().agg(scope);
export const research = (scope: string): any => chairParts().research(scope);

export const campusesOf = (scope: string): CampusId[] => (scope === 'group' ? CAMPUS_IDS : scope === 'ku' ? ['ku-blr', 'ku-pune'] : CAMPUS_IDS.includes(scope as CampusId) ? [scope as CampusId] : []);
/** Institutions a scope covers (research, faculty and rankings are kept per institution) */
export const instsOf = (scope: string): string[] => (scope === 'group' ? (INST as any[]).map((i) => i.id) : (CAMPM as any)[scope] ? [(CAMPM as any)[scope].inst] : [scope]);
export const isCampus = (scope: string) => scope === 'ku-blr' || scope === 'ku-pune';
export const campusName = (c: string) => ({ 'ku-blr': 'Bengaluru', 'ku-pune': 'Pune', sod: 'School of Design', onl: 'Ken42 Online' })[c] ?? c;
export const instName = (i: string): string => (INST as any[]).find((x) => x.id === i)?.short ?? i;
export const UPDATED = DATA_AS_OF.label;

export const n = (x: number) => Math.round(x).toLocaleString('en-IN');
export const cr = (x: number, d = 2) => `₹${x.toFixed(d)} Cr`;
export const pct = (x: number, d = 1) => `${x.toFixed(d)}%`;
export const light = (v: number, green: number, amber: number): Light => (v >= green ? 'green' : v >= amber ? 'amber' : 'red');

/* students at risk (KAI early warning): read from the one at-risk store (src/store/atRisk.ts), so a student resolved
   or reopened anywhere moves Today too. Keys stay the early-warning cause names the reports use. */
const CAUSE_OF_DRIVER = Object.fromEntries(Object.entries(DRIVER_OF_CAUSE).map(([c, d]) => [d, c])) as Record<string, string>;
export function atRisk(scope: string) {
  const cs = campusesOf(scope);
  const byCampus = (c: CampusId) => {
    const d = countsByDriver(c);
    return Object.fromEntries(Object.entries(d).map(([k, v]) => [CAUSE_OF_DRIVER[k] ?? k, v])) as Record<string, number>;
  };
  const campuses = cs.map((c) => {
    const causes = byCampus(c);
    return { c, total: countsByTier(c).total, causes };
  });
  const byCause: Record<string, number> = {};
  campuses.forEach((x) => Object.entries(x.causes).forEach(([k, v]) => (byCause[k] = (byCause[k] ?? 0) + v)));
  const byYear = [0, 0, 0, 0];
  cs.forEach((c) => atRiskSummary(c).byYear.forEach((v, i) => (byYear[i] += v)));
  const total = campuses.reduce((a, x) => a + x.total, 0);
  return { total, byCause, byYear, campuses };
}

export { placementGoalNow } from './placementGoal';

/* placements: Ken42 University reads the live placement data (59.4%), the other institutions the group data */
export function placement(scope: string) {
  const live = placementTotals();
  const rows = campusesOf(scope).map((c) => {
    const a = agg(c);
    return { c, placed: a.placed as number, finalYear: a.finalYear as number, ctc: a.ctc as number, pct: (a.placed / a.finalYear) * 100 };
  });
  const finalYear = rows.reduce((x, r) => x + r.finalYear, 0);
  let placed = rows.reduce((x, r) => x + r.placed, 0);
  if (scope === 'ku' || scope === 'group') placed = placed - rows.filter((r) => r.c.startsWith('ku')).reduce((x, r) => x + r.placed, 0) + live.placed;
  const a = agg(scope);
  return { pct: scope === 'ku' ? live.pct : (placed / finalYear) * 100, placed, finalYear, offers: scope === 'ku' || scope === 'group' ? live.offers : undefined, ctc: a.ctc as number, prev: a.placementPrev as number, rows };
}

/* faculty posts by school (filled = SCHOOLS.faculty) */
export function faculty(scope: string) {
  const insts = instsOf(scope);
  const rows = (SCHOOLS as any[])
    .filter((s) => insts.includes(s.inst))
    .map((s) => {
      const p = FACULTY_POSTS[s.id];
      return { id: s.id as string, name: s.name as string, filled: s.faculty as number, sanctioned: p.sanctioned, open: p.sanctioned - s.faculty, attrition: p.attritionPct, offers: p.offers, students: s.students as number };
    });
  const filled = rows.reduce((x, r) => x + r.filled, 0);
  const sanctioned = rows.reduce((x, r) => x + r.sanctioned, 0);
  const offers = rows.reduce((x, r) => x + r.offers, 0);
  const attrition = rows.length ? rows.reduce((x, r) => x + r.attrition * r.filled, 0) / Math.max(1, filled) : 0;
  return { rows, filled, sanctioned, open: sanctioned - filled, offers, attrition, pct: sanctioned ? (filled / sanctioned) * 100 : 0 };
}

/* hostels */
export function hostels(scope: string) {
  const cs = campusesOf(scope);
  const rows = HOSTELS.filter((h) => cs.includes(h.campus));
  const beds = rows.reduce((x, r) => x + r.beds, 0);
  const occupied = rows.reduce((x, r) => x + r.occupied, 0);
  const waitlist = rows.reduce((x, r) => x + r.waitlist, 0);
  return { rows, beds, occupied, waitlist, pct: beds ? (occupied / beds) * 100 : 0 };
}

/* scholarships: AY 2026-27 to date, or last year from last year's utilisation */
export const SCHOLARSHIP_PERIODS = ['AY 2026-27', 'AY 2025-26'];
export function scholarships(scope: string, period = SCHOLARSHIP_PERIODS[0]) {
  const prev = period !== SCHOLARSHIP_PERIODS[0];
  const rows = SCHOLARSHIPS.filter((r) => campusesOf(scope).includes(r.campus)).map((r) => ({ ...r, disbursed: prev ? (r.allocated * r.prevUtil) / 100 : r.disbursed }));
  const allocated = rows.reduce((x, r) => x + r.allocated, 0);
  const disbursed = rows.reduce((x, r) => x + r.disbursed, 0);
  const recipients = rows.reduce((x, r) => x + r.recipients, 0);
  return { rows, allocated, disbursed, recipients, util: allocated ? (disbursed / allocated) * 100 : 0 };
}

/** NIRF for an institution; Ken42 University's score is the live Rankings figure (verified records raise it), one source with Rankings and the cockpit */
export const nirfOf = (scope: string): any => {
  const id = instsOf(scope)[0];
  const nf = (INSTX as any)[id].nirf;
  return id === 'ku' ? { ...nf, today: nirfScoreNow() } : nf;
};
export const naacOf = (scope: string): any => (INSTX as any)[instsOf(scope)[0]].naac;
