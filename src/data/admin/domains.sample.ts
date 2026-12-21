/**
 * Explore domains (Rubina's /explore, 21 Dec 2026): the figures the app did not hold anywhere yet. Everything else on
 * the domain pages is read from the existing sources (group.sample.js, institutionOps, intel.sample, placement,
 * service desk, rankings). SAMPLE data.
 */

/**
 * End-semester pass rate by programme, odd semester 2025-26 (exam results, by the programme ids in intel.sample
 * PROGRAMMES). Weighted by learners they come to 86.1%, within a point of Ken42 University's campus pass rates in
 * group.sample.js (Bengaluru 86.4%, Pune 83.1%); B.Des is School of Design.
 */
export const PASS_BY_PROGRAMME: Record<string, number> = {
  cse: 90.2,
  aiml: 89.1,
  ece: 85.4,
  mech: 74.6,
  civil: 80.3,
  bba: 88.7,
  bcom: 87.9,
  bca: 82.1,
  psy: 86.2,
  llb: 84.0,
  mba: 92.4,
  bdes: 91.2,
};
export const PASS_SOURCE = 'Examination results · odd semester 2025-26';

/**
 * External brand and perception (R-4.2.10). Not in any Ken42 system: an employer survey agency, media monitoring and
 * the international office's own count. Shown as EXTERNAL ESTIMATES; a live feed needs the external connectors.
 */
export const BRAND_EXTERNAL = {
  employerRecall: { score: 41, peerMedian: 48, prev: 38, source: 'Employer perception survey 2025-26 (external agency) · estimate' },
  media: { mentions: 1840, positivePct: 62, prevPositivePct: 58, source: 'Media monitoring (external) · last 12 months · estimate' },
  international: { students: 46, countries: 11, prevStudents: 38, source: 'International office count · AY 2026-27' },
  byInstitution: [
    { inst: 'ku', recall: 44, positivePct: 64, note: 'Recruiter recall strongest in CS and Data Science' },
    { inst: 'sod', recall: 47, positivePct: 71, note: 'Design press coverage above peers' },
    { inst: 'onl', recall: 29, positivePct: 49, note: 'Low recall; complaints on support response times' },
  ],
};
