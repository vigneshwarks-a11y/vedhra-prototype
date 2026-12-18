import { INSTX } from '@/data/admin/group.sample';

/**
 * Ken42 University's NIRF position today: the one source every screen reads (Rankings, KAI home, the cockpit, the
 * ranking programme). KAI estimate from the dataset, not an official rank.
 */
const N = INSTX.ku.nirf as { today: number; predicted: string; prevRank: number; band: string; goal: number; goalLabel: string; last: number };
export const NIRF_NOW = {
  /** Estimated score today */
  score: N.today as number,
  /** Predicted rank, e.g. "#18" */
  rank: N.predicted as string,
  /** Last published rank (NIRF 2025) */
  prevRank: N.prevRank as number,
  band: N.band as string,
  lastScore: N.last as number,
  goal: N.goal as number,
  goalLabel: N.goalLabel as string,
  /** One line for anywhere that names it: "NIRF #18 (score 63.5, estimate)" */
  label: `NIRF ${N.predicted} (score ${N.today}, estimate)`,
};
