/* eslint-disable @typescript-eslint/no-explicit-any */
import { PLACEMENT_GOAL, placementNow, programmeItem } from '@/data/shared/placement';
import { chairState } from '@/screens/admin/chair/chairApi';

/**
 * The placement goal, one source: the placement objective assigned to the Placement Head (its outcome metric), else the
 * Strategic Goal / Priority "g-place" (the Chairman's placement objective merges into it and
 * sets its target), else PLACEMENT_GOAL. Today (VC, Chairman, Placement Head) and KAI home read this.
 */
export function placementGoalNow(): { target: number; title: string } {
  const obj = programmeItem(placementNow());
  let goal: any;
  try {
    goal = (chairState().goals ?? []).find((g: any) => g.id === 'g-place');
  } catch {
    goal = undefined;
  }
  const target = Number(obj?.metric?.target ?? goal?.target ?? PLACEMENT_GOAL);
  return { target, title: obj?.title ?? goal?.title ?? `Place ${target}% of final-year students` };
}

