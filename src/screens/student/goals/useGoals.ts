import { useMemo } from 'react';
import { useLearn } from '@/screens/student/learn/store';
import type { Ctx } from './model';

/** Goals and the records they read. Selects raw arrays only; anything filtered is derived outside the selector. */
export function useGoals() {
  const myGoals = useLearn((st) => st.myGoals);
  const planGoals = useLearn((st) => st.goals);
  const tasks = useLearn((st) => st.tasks);
  const practice = useLearn((st) => st.practice);
  const ctx: Ctx = useMemo(() => ({ tasks, practice }), [tasks, practice]);
  const active = useMemo(() => myGoals.filter((g) => g.state === 'active'), [myGoals]);
  const activePlans = useMemo(() => planGoals.filter((g) => g.status === 'active'), [planGoals]);
  return { myGoals, active, planGoals, activePlans, tasks, ctx };
}

/** The last removed goal, so the Goals hub can offer Undo after the detail page navigates back. */
export const removal: { last: { goal: import('./types').StudentGoal; index: number; tasks: import('@/data/student/learn.sample').PlanTask[] } | null } = { last: null };
