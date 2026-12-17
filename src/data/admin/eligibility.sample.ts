/**
 * SAMPLE DATA · HOD Exams · Exam eligibility (hall tickets), Psychology, Odd 2026. Today is Tue 24 Nov 2026.
 * Attendance comes live from the Attendance page; this file holds what the department doesn't own: holds placed by
 * other offices, and the medical grounds on file for students in the 65 to 75% band. Nothing here is real.
 */

export const ELIG_DUE = 'Fri 27 Nov';
export const TICKETS_ON = 'Sat 28 Nov';
export const EXAMS_WINDOW = '1 – 18 Dec';
export const SUPPLEMENTARY = 'May 2027, with the Even 2027 end-semester exams';
export const ELIG_RULE = 'Academic regulations 2026 · 7.2 to 7.4: 75% in each paper to sit it; the Principal may condone 65 to 75% on medical grounds, on the HOD’s recommendation; below 65% the paper is taken in the supplementary exam';

/** A hold another office has placed. The HOD can't clear it; it blocks the hall ticket until that office does. */
export type OfficeHold = { id: string; studentId: string; office: 'Accounts' | 'Library'; what: string; clears: string };
export const OFFICE_HOLDS: OfficeHold[] = [
  { id: 'h-ishaan', studentId: 'psy23-045', office: 'Accounts', what: '₹12,000 tuition fee due since 15 Oct', clears: 'Accounts clears this once the fee is paid' },
  { id: 'h-neha', studentId: 'psy22-019', office: 'Library', what: '2 books overdue since 2 Nov', clears: 'The Library clears this when the books are back' },
];

/** Medical grounds on file for students in the 65 to 75% band (the basis for a condonation) */
export type MedicalGround = { studentId: string; course: string; text: string; approval?: string };
export const MEDICAL_GROUNDS: MedicalGround[] = [
  { studentId: 'psy23-061', course: 'PSY-303', text: 'Dengue, in hospital 2 to 10 Nov · certificate on file', approval: 'AP-4102' },
  { studentId: 'psy23-007', course: 'PSY-301', text: 'Medical leave Thu 12 Nov, approved by Dr. Mallika K · certificate on file' },
];
