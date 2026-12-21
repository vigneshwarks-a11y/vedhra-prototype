import type { Category } from './brief.sample';
import { COACH_BELOW, FINAL_YEAR, PLACEMENT_GOAL, READY, programmeItem, totals as placementTotals } from '@/data/shared/placement';
import { RESEARCH, RESEARCH_RPC } from '@/screens/admin/journeys/ranking/researchData';
import { researchMeasures } from '@/screens/admin/journeys/ranking/rankingJourney';

/**
 * The institution's business plan for the year, as goals KAI can track. Each has a target, where it stands today and
 * a progress value (0–100). Picking one moves its category to the top of the brief, so its recommendations rank first.
 */
export type GoalSuggestion = { id: string; label: string; cat: Category; why: string; area: string; now: string; target: string; pct: number };
export const GOAL_SUGGESTIONS: Record<'super' | 'admin' | 'dept', GoalSuggestion[]> = {
  super: [
    { id: 'collect-95', area: 'Fees', label: 'Collect 95% of fees by 31 March', cat: 'fees', why: 'Group collections are at 89.0% of amounts due with 15 weeks to go', now: '89.0%', target: '95%', pct: 94 },
    { id: 'nirf-top100', area: 'Ranking', label: 'Reach the NIRF top 10', cat: 'rankings', why: 'Ken42 University (rank 18) is 4.5 points short of the estimated top-10 score', now: 'Score 63.5', target: '68.0 (top 10)', pct: 95 },
    { id: 'naac-a-plus', area: 'Accreditation', label: 'Get NAAC A+ at the next visit', cat: 'rankings', why: 'Ken42 University is up for review in 2027', now: 'CGPA 3.18', target: '3.26+', pct: 80 },
    { id: 'placements', area: 'Placements', label: 'Place 90% of the final-year batch', cat: 'student', why: '58% placed so far; most drives run January to March', now: '58%', target: '90%', pct: 64 },
    { id: 'budget', area: 'Budget', label: 'Keep spending within the 2026-27 budget', cat: 'fees', why: '3 heads will overrun at today’s pace; KAI has a plan', now: '68% used', target: '≤100%', pct: 68 },
  ],
  admin: [
    { id: 'collect-95', area: 'Fees', label: 'Collect 95% of fees by 31 March', cat: 'fees', why: 'Collections are at 89.0% of amounts due with 15 weeks to go', now: '89.0%', target: '95%', pct: 94 },
    { id: 'results-on-time', area: 'Examinations', label: 'Publish every result within 30 days', cat: 'exams', why: 'Two programmes missed it last term', now: '13 of 16', target: '16 of 16', pct: 81 },
    { id: 'attendance-75', area: 'Student success', label: 'Bring every student above 75% attendance', cat: 'student', why: '212 students are below 75% this term', now: '93%', target: '100%', pct: 93 },
    { id: 'naac-ready', area: 'Accreditation', label: 'Have NAAC data ready by January', cat: 'rankings', why: '38 of 96 metrics still need proof', now: '58 of 96', target: '96 of 96', pct: 60 },
    { id: 'support-sla', area: 'Service', label: 'Close every request within its SLA', cat: 'support', why: '14 requests are past SLA today', now: '88%', target: '100%', pct: 88 },
  ],
  dept: [
    { id: 'attendance-75', area: 'Student success', label: 'Bring every student above 75% attendance', cat: 'student', why: '46 students in the school are below 75%', now: '94%', target: '100%', pct: 94 },
    { id: 'marks-on-time', area: 'Teaching', label: 'Get internal marks in before the deadline', cat: 'faculty', why: '5 courses have not entered marks yet', now: '19 of 24', target: '24 of 24', pct: 79 },
    { id: 'pass-90', area: 'Results', label: 'Raise the pass rate to 90%', cat: 'student', why: 'Last term it was 86%', now: '86%', target: '90%', pct: 96 },
    { id: 'co-po', area: 'Accreditation', label: 'Meet CO–PO attainment in every course', cat: 'rankings', why: '3 courses are below target', now: '21 of 24', target: '24 of 24', pct: 88 },
    { id: 'feedback', area: 'Faculty', label: 'Lift faculty feedback above 4 out of 5', cat: 'faculty', why: '2 faculty scored below 3.5 last term', now: '3.9', target: '4.0+', pct: 97 },
    { id: 'placements', area: 'Placements', label: 'Place 90% of the school’s final years', cat: 'student', why: '61% placed; 3 drives left this term', now: '61%', target: '90%', pct: 68 },
  ],
};

/** Goals for the functional heads (role-based brief, 17 Dec 2026). The others use their level's list, filtered by focus. */
export const PERSONA_GOALS: Record<string, GoalSuggestion[]> = {
  finance: [
    { id: 'collect-95', area: 'Fees', label: 'Collect 95% of fees by 31 March', cat: 'fees', why: 'Collections are at 89.0% of amounts due with 15 weeks to go', now: '89.0%', target: '95%', pct: 94 },
    { id: 'budget', area: 'Budget', label: 'Keep spending within the 2026-27 budget', cat: 'fees', why: 'Labs, IT and events will overrun at today’s pace', now: '68% used', target: '≤100%', pct: 68 },
    { id: 'recon-48h', area: 'Reconciliation', label: 'Match every payment within 48 hours', cat: 'fees', why: '361 payments are not matched today', now: '94%', target: '100%', pct: 94 },
  ],
  admissions: [
    { id: 'seats-95', area: 'Seats', label: 'Fill 95% of 2027 seats by 30 June', cat: 'student', why: 'MBA and B.Des are behind last year', now: '69%', target: '95%', pct: 73 },
    { id: 'decide-7d', area: 'Applications', label: 'Decide every application within 7 days', cat: 'student', why: '138 applications have waited longer', now: '67%', target: '100%', pct: 67 },
    { id: 'contact-48h', area: 'Enquiries', label: 'Contact every enquiry within 48 hours', cat: 'student', why: '310 enquiries are waiting', now: '75%', target: '100%', pct: 75 },
  ],
  cio: [
    { id: 'sync-999', area: 'Systems', label: 'Keep every data sync above 99.5%', cat: 'support', why: 'The payment gateway failed twice today', now: '98.7%', target: '99.5%', pct: 99 },
    { id: 'nirf-clean', area: 'Data quality', label: 'Pass every NIRF data check by January', cat: 'rankings', why: '3 fields fail checks', now: '42 of 45', target: '45 of 45', pct: 93 },
    { id: 'access-review', area: 'Access', label: 'Review who sees what every quarter', cat: 'support', why: '6 access requests are waiting', now: 'Due 31 Dec', target: 'Every quarter', pct: 50 },
  ],
  // Placement Head and Dean of Research (KAI home, 21 Dec 2026): read live from the one placement and research sources
  placement: [
    live({ id: 'place-goal', area: 'Placements', cat: 'student' }, () => {
      const t = placementTotals();
      const target = programmeItem()?.metric?.target ?? PLACEMENT_GOAL;
      return { label: `Place ${target}% of final-year students`, why: `${t.placed} of ${FINAL_YEAR} placed; most drives run January to March`, now: `${t.pct}%`, target: `${target}%`, pct: Math.min(100, Math.round((t.pct / target) * 100)) };
    }),
    live({ id: 'readiness-ready', area: 'Readiness', cat: 'student' }, () => {
      const t = placementTotals();
      return { label: `Bring every unplaced student to readiness ${READY}`, why: `${t.coach} are below ${COACH_BELOW} and need coaching`, now: `${t.ready} of ${t.unplaced}`, target: `${t.unplaced} of ${t.unplaced}`, pct: Math.round((t.ready / Math.max(1, t.unplaced)) * 100) };
    }),
  ],
  research: [
    live({ id: 'pubs-target', area: 'Publications', cat: 'rankings' }, () => {
      const { pubs, target } = researchMeasures();
      return { label: `${target} Scopus-indexed publications a year`, why: `${RESEARCH.pubsPrev} last year`, now: `${pubs}`, target: `${target}`, pct: Math.min(100, Math.round((pubs / target) * 100)) };
    }),
    live({ id: 'rpc-target', area: 'NIRF research', cat: 'rankings' }, () => ({ label: `NIRF research to ${RESEARCH_RPC.target} of 30`, why: 'Research and professional practice, 30 marks', now: `${RESEARCH_RPC.today}`, target: `${RESEARCH_RPC.target}`, pct: Math.round((RESEARCH_RPC.today / RESEARCH_RPC.target) * 100) })),
    live({ id: 'link-all', area: 'Data quality', cat: 'rankings' }, () => {
      const { linked, unlinked, pubs, readyPct } = researchMeasures();
      return { label: 'Link every paper to a Scopus author ID', why: `${unlinked} not linked before the NIRF data window`, now: `${linked} of ${pubs}`, target: `${pubs} of ${pubs}`, pct: readyPct };
    }),
  ],
};

/** A goal whose figures are read when shown (getters), so it follows the live source */
function live(base: Pick<GoalSuggestion, 'id' | 'area' | 'cat'>, read: () => Omit<GoalSuggestion, 'id' | 'area' | 'cat'>): GoalSuggestion {
  const g = { ...base } as GoalSuggestion;
  (['label', 'why', 'now', 'target', 'pct'] as const).forEach((k) => Object.defineProperty(g, k, { enumerable: true, get: () => read()[k] }));
  return g;
}
