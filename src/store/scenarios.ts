/**
 * Saved scenarios (Rubina R-4.7.11–16): named faculty-capacity scenarios per user (admin persona key). Saving,
 * loading and deleting never touch operational data — the levers are only replayed through `project()`.
 * Kept in this browser under `vedhra.scenarios.v1` (Reset demonstration clears it). Cross-device saving per user needs
 * a scenario service (backend dependency).
 */
import { useSyncExternalStore } from 'react';
import { logAudit } from '@/store/audit';
import type { SchoolId } from '@/data/admin/facultyCapacity.sample';
import { project, schoolCapacity, type Levers } from '@/store/capacityModel';

export type SavedScenario = { id: string; name: string; school: SchoolId; levers: Levers; at: number; ratio: number; costL: number; students: number; faculty: number };
type State = Record<string, SavedScenario[]>;
const KEY = 'vedhra.scenarios.v1';
let state: State = (() => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return raw && typeof raw === 'object' ? raw : {};
  } catch {
    return {};
  }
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
const snap = (name: string, school: SchoolId, levers: Levers, at: number): SavedScenario => {
  const r = project(schoolCapacity(school), levers);
  return { id: `sc-${at.toString(36)}`, name, school, levers, at, ratio: r.ratio, costL: r.costL, students: r.students, faculty: r.faculty };
};
/** Two examples so the list is not empty on first visit (the user can delete them) */
const seed = (): SavedScenario[] => {
  const base = schoolCapacity('comp');
  const t = Date.now() - 3 * 86400000;
  return [snap(`Verify ${base.pending} pending + fill ${base.vacant} sanctioned posts`, 'comp', { verified: base.pending, vacancies: base.vacant, appointments: 0, intake: 0 }, t), snap('+60 B.Tech CS seats with full staffing', 'comp', { verified: base.pending, vacancies: base.vacant, appointments: 4, intake: 60 }, t + 1000)];
};
const seedCache = new Map<string, SavedScenario[]>();
const listOf = (user: string) => state[user] ?? (seedCache.get(user) ?? (seedCache.set(user, seed()), seedCache.get(user)!));

export const useScenarios = (user: string) => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => listOf(user));
export const scenariosOf = (user: string) => listOf(user);
export function saveScenario(user: string, who: string, name: string, school: SchoolId, levers: Levers): SavedScenario {
  const s = snap(name, school, levers, Date.now());
  save({ ...state, [user]: [s, ...listOf(user)] });
  logAudit({ by: who, area: 'Scenarios', action: 'Scenario saved', record: name, detail: `Ratio ${s.ratio.toFixed(1)}:1 · ₹${s.costL.toFixed(1)} L a year` });
  return s;
}
export function deleteScenario(user: string, who: string, id: string) {
  const s = listOf(user).find((x) => x.id === id);
  save({ ...state, [user]: listOf(user).filter((x) => x.id !== id) });
  if (s) logAudit({ by: who, area: 'Scenarios', action: 'Scenario deleted', record: s.name });
}
