import { useCallback, useMemo, useState } from 'react';
import { ACTIONS, SEED_ACTS, actionById, recommend, type ActState, type Goal } from '@/data/admin/rankingsPlan.sample';
import { NIRF_PARAMS } from '@/data/admin/rankings.sample';

/** Score before any plan gain, from the parameter table (sample). */
export const BASE_SCORE = NIRF_PARAMS.reduce((a, p) => a + p.today, 0);

/**
 * State for the NIRF goal flow and the Data and actions tab. Lives in Rankings so it survives switching tabs.
 * goal = answers from the KAI chat; included = actions on the recommended path; assign = owner and due date chosen in
 * Confirm and assign; acts = actions that are in the plan (seeded ones are already under way); approved = path accepted.
 */
export function useNirfPlan() {
  const [goal, setGoalState] = useState<Goal | null>(null);
  const [included, setIncluded] = useState<Record<string, boolean>>({});
  const [assign, setAssign] = useState<Record<string, { owner: string; due: string }>>({});
  const [acts, setActs] = useState<Record<string, ActState>>(SEED_ACTS);
  const [approved, setApproved] = useState(false);

  const setGoal = useCallback((g: Goal | null) => {
    setGoalState(g);
    setApproved(false);
    if (!g) return;
    const rec = recommend(g, BASE_SCORE);
    setIncluded(Object.fromEntries(ACTIONS.map((a) => [a.id, rec.includes(a.id)])));
    setAssign(Object.fromEntries(ACTIONS.map((a) => [a.id, { owner: a.owner, due: a.due }])));
  }, []);

  const toggle = (id: string) => setIncluded((x) => ({ ...x, [id]: !x[id] }));
  const setOwner = (id: string, owner: string) => setAssign((x) => ({ ...x, [id]: { ...x[id], owner } }));
  const setDue = (id: string, due: string) => setAssign((x) => ({ ...x, [id]: { ...x[id], due } }));

  const approve = () => {
    setActs((cur) => {
      const next = { ...cur };
      ACTIONS.filter((a) => included[a.id]).forEach((a) => {
        const ass = assign[a.id] ?? { owner: a.owner, due: a.due };
        next[a.id] = next[a.id] ? { ...next[a.id], owner: ass.owner, due: ass.due, goal: true } : { owner: ass.owner, due: ass.due, status: 'todo', progress: 0, goal: true };
      });
      return next;
    });
    setApproved(true);
  };
  const addToPlan = (id: string) => setActs((c) => ({ ...c, [id]: { owner: actionById(id).owner, due: actionById(id).due, status: 'todo', progress: 0 } }));
  const patch = (id: string, p: Partial<ActState>) => setActs((c) => ({ ...c, [id]: { ...c[id], ...p } }));
  const acceptUpdate = (id: string) =>
    setActs((c) => {
      const a = c[id];
      if (!a?.update) return c;
      return { ...c, [id]: { ...a, progress: a.update.progress, status: a.update.progress >= 100 ? 'done' : 'progress', update: { ...a.update, pending: false, asked: false } } };
    });
  const askMore = (id: string) => setActs((c) => (c[id]?.update ? { ...c, [id]: { ...c[id], update: { ...c[id].update!, asked: true } } } : c));

  const gainIncluded = useMemo(() => ACTIONS.filter((a) => included[a.id]).reduce((t, a) => t + a.gain, 0), [included]);
  return { goal, setGoal, included, toggle, assign, setOwner, setDue, acts, approve, approved, addToPlan, patch, acceptUpdate, askMore, gainIncluded };
}
export type NirfPlan = ReturnType<typeof useNirfPlan>;
