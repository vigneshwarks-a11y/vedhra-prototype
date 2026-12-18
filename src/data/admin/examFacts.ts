import { EXAMS } from './examSchedule.sample';
import { ROLE_K } from './intel.sample';

/**
 * END-ODD-26, the end-semester exams: ONE source for the Controller of Examinations' Home, the Examination overview,
 * KAI's alerts and the Examination Scheduling and Eligibility agent. Figures are at group level; screens scale them with
 * `S()` (the Controller sees Ken42 University, whose exams are the ones the scheduler places). SAMPLE data.
 */
const KU_EXAMS = EXAMS.length;
/** Group figures (whole numbers); the Controller's share is 0.8 of each */
const G_EXAMS = Math.round(KU_EXAMS / ROLE_K.admin);
const G_APPROVED = Math.round(G_EXAMS * 0.725);
export const EXAM_FACTS = {
  cycle: 'END-ODD-26',
  /** First exam and the date hall tickets are issued */
  start: '27 Jan',
  startIso: '2027-01-27',
  hallTickets: '15 Jan',
  hallTicketsIso: '2027-01-15',
  /** Printing needs every paper 14 days before the first exam */
  printBy: '13 Jan',
  printByIso: '2027-01-13',
  exams: G_EXAMS,
  papersApproved: G_APPROVED,
  papersLate: G_EXAMS - G_APPROVED,
  daysLate: 9,
  /** Eligibility: students still to decide, and those in the 65–75% condonation band among them */
  toDecide: 1668,
  condonationBand: 1455,
  eligiblePct: 77,
};
/** At the Controller's scale (Ken42 University) */
export const ctl = (v: number) => Math.round(v * ROLE_K.admin);
