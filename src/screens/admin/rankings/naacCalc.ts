import { NAAC_CRITERIA, NAAC_GOALS, type NaacGoalId } from '@/data/admin/rankings.sample';
import { NAAC_METRICS } from '@/data/admin/naacPlan.sample';
import type { NaacState } from './naacStore';

export const todayMarks = NAAC_CRITERIA.reduce((a, c) => a + c.today, 0);
export const toCgpa = (marks: number) => (marks / 1000) * 4;
export const goalCgpaOf = (g: NaacGoalId) => NAAC_GOALS.find((x) => x.id === g)?.cgpa ?? null;
export const goalLabelOf = (g: NaacGoalId) => NAAC_GOALS.find((x) => x.id === g)?.label ?? 'Not set';

/** Marks the goal needs on top of today, and the marks the selected "this cycle" actions add. */
export function planNumbers(st: NaacState, dept: boolean) {
  const g = goalCgpaOf(st.grade);
  const need = g === null ? 0 : Math.max(0, Math.ceil((g / 4) * 1000 - todayMarks));
  const crit = (n: number) => !dept || NAAC_CRITERIA.find((c) => c.n === n)?.dept;
  const metrics = NAAC_METRICS.filter((m) => crit(m.criterion));
  const picked = metrics.filter((m) => st.plan[m.id].include);
  const land = picked.filter((m) => st.plan[m.id].cycle === 'this').reduce((a, m) => a + m.gain, 0);
  return { need, land, landed: todayMarks + land, picked: picked.length, total: metrics.length, metrics };
}
