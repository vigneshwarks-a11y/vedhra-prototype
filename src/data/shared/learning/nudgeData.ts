import type { Nudge } from './actions';

/**
 * Early nudges KAI raises for Arjun R (CS23-018) from attendance, LMS logins and submissions (overall user flow:
 * Student → Early nudge). In step with the retention cohort: attendance 82% → 71% in 4 weeks, 2 late assignments in
 * Data Structures. SAMPLE DATA.
 */
export const NUDGES: Nudge[] = [
  {
    id: 'missed-os',
    signal: 'Missed classes',
    title: 'You missed 3 of the last 5 Operating Systems classes',
    evidence: 'Attendance in Operating Systems is 71.4% (20 of 28); overall attendance fell from 82% to 71% in 4 weeks.',
    source: 'Attendance register, 18 Dec',
    impact: 'Below 75% you may not be allowed to sit the end-semester exam. Attending the next 4 classes brings you back to 75%.',
    commit: 'I will attend the next 4 Operating Systems classes',
  },
  {
    id: 'no-lms',
    signal: 'No logins',
    title: 'No login to the Data Structures course page for 6 days',
    evidence: 'Last login on 12 Dec. Week 7 notes and the AVL practice set are not opened yet.',
    source: 'LMS activity log',
    impact: 'Students who skip a week of materials before the end-semester exam score about 9 marks lower in that course (last 3 years).',
    commit: 'I will open the Week 7 notes and the practice set this week',
  },
  {
    id: 'late-ds',
    signal: 'Late work',
    title: '2 Data Structures assignments were late',
    evidence: 'Trees and searching was 2 days late; Linked list implementation was 1 day late.',
    source: 'Submissions, CS-601',
    impact: 'A third late submission costs 10% of internal marks. You have 14 of 30 now and need 26 of 40 in the end-semester exam.',
    commit: 'I will submit the next assignment two days early',
  },
];
