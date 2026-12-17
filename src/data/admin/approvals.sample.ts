/**
 * SAMPLE DATA · Admin portal · Approvals. Today is Tue 24 Nov 2026 (as in Student activities).
 * The inbox gathers three kinds of request:
 *  - OD requests still pending in Student activities (decided here, shown on the faculty Student activities page),
 *  - Service & Support requests waiting for an approver (decided here, shown in the requester's thread),
 *  - the admin-only requests below (other departments, no live portal behind them).
 * Signed in as the Head of Department (Psychology). The HOD decides what's in their power (approver 'HOD');
 * for the rest (Principal, Controller of Examinations) they recommend, and the request moves on with it.
 */

/** The signed-in HOD (SAMPLE) */
export const HOD = { name: 'Dr. Suresh Rao', short: 'Dr. Rao', initials: 'SR', dept: 'Psychology', role: 'HOD · Psychology' };
export const HOD_SIGN = `${HOD.name}\nHOD, ${HOD.dept}`;
/** True when the HOD's own decision is final; otherwise the HOD recommends to the approver named */
export const hodDecides = (approver: string) => /\bHOD\b/.test(approver);

export type ApKind = 'od' | 'leave' | 'timetable' | 'revaluation' | 'fees' | 'condonation' | 'elective' | 'other';
export const AP_KIND: Record<ApKind, string> = {
  od: 'On duty (OD)',
  leave: 'Staff leave',
  timetable: 'Timetable change',
  revaluation: 'Revaluation',
  fees: 'Fee extension',
  condonation: 'Attendance condonation',
  elective: 'Elective change',
  other: 'Other',
};

export type Check = { ok: boolean; text: string };
export type ApPerson = { name: string; initials: string; role: string; portal: 'student' | 'faculty' };

/** What's sample-specific about an approval (the store adds state, source and dates) */
export type ApSeed = {
  id: string;
  kind: ApKind;
  title: string;
  who: ApPerson;
  /** “Mon 23 Nov, 16:40” */
  raised: string;
  /** Decide by (absolute) and its label */
  due: Date;
  dueLabel: string;
  summary: string;
  facts: [string, string][];
  checks: Check[];
  policy: string;
  approver: string;
  /** What changes, and where, once approved */
  after: string;
  infoDraft: string;
  declineDraft: string;
};

export const TODAY = new Date(2026, 10, 24, 10, 15);
const d = (day: number, h = 17, m = 0) => new Date(2026, 10, day, h, m);

/** Extra detail for the OD requests that are pending in Student activities (keyed by activity id) */
export const OD_DETAIL: Record<string, Pick<ApSeed, 'raised' | 'summary' | 'checks' | 'policy' | 'infoDraft' | 'declineDraft'> & { recommended?: string; docs: string }> = {
  'a-vikram': {
    raised: 'Mon 23 Nov, 16:40',
    summary: 'Vikram plays in the inter-university football quarter-final on Thu 26 Nov. The Physical Director has recommended the OD, and only the Principal’s approval is left.',
    checks: [
      { ok: true, text: 'Within the OD cap: 6 of 10 days used, 7 after this' },
      { ok: true, text: 'Recommended by the Physical Director on 23 Nov' },
      { ok: true, text: 'Fixture letter from the university attached' },
    ],
    policy: 'Attendance policy 2026 · 3.6: approved OD counts as present, up to 10 days a semester',
    recommended: 'Physical Director',
    docs: 'Fixture letter (PDF)',
    infoDraft: 'Hi Vikram,\n\nBefore we approve your OD for Thursday, please share the team list from the Physical Director.\n\nThanks,\n' + HOD_SIGN,
    declineDraft: 'Hi Vikram,\n\nYour OD for Thursday’s quarter-final couldn’t be approved. {reason}\n\n' + HOD_SIGN,
  },
  'a-tanvi': {
    raised: 'Mon 23 Nov, 11:05',
    summary: 'Tanvi is in the inter-college debate at Lakeside College on Fri 27 Nov. The letter from the organisers is missing, so the HOD can’t approve yet.',
    checks: [
      { ok: true, text: 'Within the OD cap: 2 of 10 days used, 3 after this' },
      { ok: false, text: 'Letter from the debate organisers not uploaded' },
    ],
    policy: 'Attendance policy 2026 · 3.6: OD needs an invitation or letter from the organiser',
    docs: 'None yet',
    infoDraft: 'Hi Tanvi,\n\nTo approve your OD for the debate on Friday, please upload the letter from the organisers at Lakeside College by Thursday.\n\nThanks,\n' + HOD_SIGN,
    declineDraft: 'Hi Tanvi,\n\nYour OD for Friday’s debate couldn’t be approved. {reason}\n\n' + HOD_SIGN,
  },
};

/** Requests with no live portal behind them */
export const SAMPLE_APPROVALS: ApSeed[] = [
  {
    id: 'AP-4107',
    kind: 'timetable',
    title: 'Move Friday’s Cognitive Psychology tutorial to Monday',
    who: { name: 'Dr. Mallika K', initials: 'MK', role: 'Asst. Professor · Psychology', portal: 'faculty' },
    raised: 'Tue 24 Nov, 08:50',
    due: d(26),
    dueLabel: 'Thu 26 Nov',
    summary: 'Dr. Mallika K is on exam duty on Fri 27 Nov at 11:00 and wants to move the PSY-301 tutorial to Mon 30 Nov, 11:00. Room 201 and all 8 students are free then.',
    facts: [
      ['Class', 'PSY-301 Cognitive Psychology · tutorial'],
      ['From', 'Fri 27 Nov, 11:00 to 12:00 · Room 201'],
      ['To', 'Mon 30 Nov, 11:00 to 12:00 · Room 201'],
      ['Reason', 'Exam invigilation, Hall 2'],
    ],
    checks: [
      { ok: true, text: 'Room 201 is free on Mon 30 Nov, 11:00' },
      { ok: true, text: 'No timetable clash for the 8 students' },
      { ok: true, text: 'Within the 2 changes a month allowed per course' },
    ],
    policy: 'Timetable rules 2026 · 4.2: the HOD approves one-off class moves',
    approver: 'HOD',
    after: 'The class moves in Dr. Mallika K’s timetable and the 8 students’ timetables, with a notification.',
    infoDraft: 'Hi Dr. Mallika,\n\nCould you confirm the tutorial plan for Monday stays the same?\n\nThanks,\n' + HOD_SIGN,
    declineDraft: 'Hi Dr. Mallika,\n\nThe tutorial move couldn’t be approved. {reason}\n\n' + HOD_SIGN,
  },
  {
    id: 'AP-4102',
    kind: 'condonation',
    title: 'Attendance condonation, medical (dengue)',
    who: { name: 'Divya Menon', initials: 'DM', role: 'BA Psychology · Semester 3', portal: 'student' },
    raised: 'Sat 21 Nov, 12:20',
    due: d(25),
    dueLabel: 'Wed 25 Nov',
    summary: 'Divya was in hospital for 9 days with dengue and is at 71.2%, inside the 65 to 75% band that can be condoned. The certificate is attached; the ₹500 condonation fee isn’t paid yet.',
    facts: [
      ['Attendance', '71.2% (needs 75%)'],
      ['Absent', '2 to 10 Nov · 9 days'],
      ['Document', 'Medical certificate, City Hospital'],
      ['Hall ticket', 'On hold until this is decided'],
    ],
    checks: [
      { ok: true, text: 'Medical certificate attached and signed' },
      { ok: true, text: 'Between 65% and 75%, so it can be condoned' },
      { ok: false, text: 'Condonation fee of ₹500 not paid' },
    ],
    policy: 'Academic regulations 2026 · 7.4: the Principal may condone 65 to 75% on medical grounds, on the HOD’s recommendation',
    approver: 'Principal',
    after: 'Divya’s hall ticket is released, and her Attendance page shows “Condoned, medical”.',
    infoDraft: 'Hi Divya,\n\nYour condonation is ready for approval. Please pay the ₹500 condonation fee on the Fee Payment page, and we’ll release your hall ticket.\n\n' + HOD_SIGN,
    declineDraft: 'Hi Divya,\n\nYour condonation request couldn’t be approved. {reason}\n\n' + HOD_SIGN,
  },
  {
    id: 'AP-4098',
    kind: 'revaluation',
    title: 'Revaluation, PSY-302 Research Methods',
    who: { name: 'Rohan V', initials: 'RV', role: 'BA Psychology · Semester 5', portal: 'student' },
    raised: 'Fri 20 Nov, 15:10',
    due: d(27),
    dueLabel: 'Fri 27 Nov',
    summary: 'Rohan scored 38 of 100 in the Research Methods end-semester exam and asks for revaluation. He applied within 7 days of the results and paid the fee.',
    facts: [
      ['Paper', 'PSY-302 Research Methods · end-semester'],
      ['Marks', '38 / 100 (pass mark 40)'],
      ['Fee', '₹750 paid on 20 Nov'],
    ],
    checks: [
      { ok: true, text: 'Applied within 7 days of results (published 16 Nov)' },
      { ok: true, text: 'Revaluation fee paid' },
      { ok: true, text: 'First revaluation for this paper' },
    ],
    policy: 'Examination regulations 2026 · 9.1: the HOD forwards the request; the Controller of Examinations sends the paper for revaluation',
    approver: 'Controller of Examinations',
    after: 'The script goes to a second evaluator, and Rohan’s Results page shows “Revaluation in progress”.',
    infoDraft: 'Hi Rohan,\n\nCould you tell us which questions you’d like rechecked?\n\n' + HOD_SIGN,
    declineDraft: 'Hi Rohan,\n\nYour revaluation request couldn’t be accepted. {reason}\n\n' + HOD_SIGN,
  },
  {
    id: 'AP-4095',
    kind: 'other',
    title: 'Change dissertation supervisor',
    who: { name: 'Kiran S', initials: 'KS', role: 'MA Psychology · Semester 3', portal: 'student' },
    raised: 'Thu 19 Nov, 18:30',
    due: d(30),
    dueLabel: 'Mon 30 Nov',
    summary: 'Kiran’s supervisor, Dr. Nair, goes on sabbatical from January. Kiran asks to move the dissertation (memory and sleep in shift workers) to Dr. Mallika K, who has agreed and has 1 of 4 supervision slots free.',
    facts: [
      ['From', 'Dr. Nair · on sabbatical from 4 Jan'],
      ['To', 'Dr. Mallika K · 3 of 4 slots used'],
      ['Topic', 'Memory and sleep in shift workers'],
    ],
    checks: [
      { ok: true, text: 'Dr. Mallika K has agreed in writing' },
      { ok: true, text: 'Within her 4-student supervision limit' },
      { ok: true, text: 'Ethics approval carries over (same protocol)' },
    ],
    policy: 'PG regulations 2026 · 6.2: the HOD approves a change of supervisor',
    approver: 'HOD',
    after: 'Kiran’s dissertation moves to Dr. Mallika K, and it shows on her Advisees page.',
    infoDraft: 'Hi Kiran,\n\nCould you share a short handover note from Dr. Nair on where the dissertation stands?\n\n' + HOD_SIGN,
    declineDraft: 'Hi Kiran,\n\nThe supervisor change couldn’t be approved. {reason}\n\n' + HOD_SIGN,
  },
  {
    id: 'AP-4091',
    kind: 'elective',
    title: 'Change open elective after week 2',
    who: { name: 'Nisha P', initials: 'NP', role: 'BA Psychology · Semester 5', portal: 'student' },
    raised: 'Wed 18 Nov, 10:45',
    due: d(27),
    dueLabel: 'Fri 27 Nov',
    summary: 'Nisha wants to move from Digital Marketing to Creative Writing. The change window closed on 14 Aug, so it needs an exception. Creative Writing has 3 seats left.',
    facts: [
      ['From', 'OE-512 Digital Marketing'],
      ['To', 'OE-518 Creative Writing'],
      ['Reason', 'Timetable clash with a new minor'],
    ],
    checks: [
      { ok: true, text: 'Creative Writing has 3 of 40 seats left' },
      { ok: false, text: 'Past the week-2 change deadline (14 Aug)' },
      { ok: true, text: 'Attended 9 of 11 Digital Marketing classes' },
    ],
    policy: 'Academic regulations 2026 · 5.1: changes after week 2 need the HOD’s exception',
    approver: 'HOD',
    after: 'Nisha’s courses, timetable and attendance move to Creative Writing.',
    infoDraft: 'Hi Nisha,\n\nCould you share the timetable clash with your minor (a screenshot is fine)?\n\n' + HOD_SIGN,
    declineDraft: 'Hi Nisha,\n\nYour elective change couldn’t be approved. {reason}\n\n' + HOD_SIGN,
  },
];

export const DECLINE_REASONS = ['Missing document', 'Outside the policy', 'Too late to change', 'Duplicate request'];
