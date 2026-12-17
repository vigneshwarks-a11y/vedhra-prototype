/** NAAC goal plan sample for Ken42 University. Every number here is a KAI estimate, not an official score. */
export const NAAC_RANGE = 0.08;
export const NAAC_PREV = { grade: 'B++', cgpa: 2.84, year: 2021 };

export const OWNERS: Record<string, string> = {
  RM: 'Registrar',
  DR: 'Dean, Research',
  RK: 'HR head',
  RB: 'Research office',
  PC: 'Placement head',
  LJ: 'IQAC coordinator',
};
export const ownerOptions = Object.entries(OWNERS).map(([value, label]) => ({ value, label }));

/** Quantitative metrics are scored on numbers; qualitative ones are judged by the assessor from what is shown. */
export type MetricKind = 'quantitative' | 'qualitative';
export type StepType = 'Evidence' | 'Improve';
export type NaacStep = { id: string; type: StepType; title: string; how: string; effect: string; cost: string; when: string; owner: string };
export type NaacMetric = {
  id: string;
  name: string;
  criterion: number;
  kind: MetricKind;
  prev: string;
  current: string;
  target: string;
  owner: string;
  /** Marks (of 1,000) this metric adds if every step lands. */
  gain: number;
  /** Suggested cycle for the plan. */
  cycle: 'this' | 'next';
  /** Suggested due date shown in the plan. */
  due: string;
  action: string;
  data: [string, string][];
  why: { lead: string; rest: string }[];
  steps: NaacStep[];
};

const S = (id: string, type: StepType, title: string, how: string, effect: string, cost: string, when: string, owner: string): NaacStep => ({ id, type, title, how, effect, cost, when, owner });

export const NAAC_METRICS: NaacMetric[] = [
  {
    id: '1.4.1',
    name: 'Feedback on the curriculum',
    criterion: 1,
    kind: 'qualitative',
    prev: 'Students only',
    current: '2 of 4 groups',
    target: 'All 4 groups, action taken',
    owner: 'LJ',
    gain: 3,
    cycle: 'this',
    due: '2027-01-15',
    action: 'Collect employer and alumni feedback and publish the action-taken report',
    data: [
      ['Groups asked', '2 of 4'],
      ['Action-taken report', 'Not published'],
    ],
    why: [{ lead: 'Feedback is collected from students and teachers only.', rest: ' NAAC looks for students, teachers, employers and alumni, analysed, acted on and published.' }],
    steps: [
      S(
        'ev',
        'Evidence',
        'Collect employer and alumni feedback on the curriculum',
        'A short online form to 40 recruiters and 500 alumni, analysed with the student and teacher feedback.',
        'All 4 groups covered',
        '₹0',
        '1 month',
        'LJ',
      ),
      S(
        'atr',
        'Improve',
        'Publish the feedback analysis and action-taken report on the website',
        'The board of studies records the changes made, then the report goes on the website.',
        'Moves the answer to the top band',
        '₹0',
        'After the next board of studies',
        'LJ',
      ),
    ],
  },
  {
    id: '2.4.2',
    name: 'Teachers with a PhD',
    criterion: 2,
    kind: 'quantitative',
    prev: '31% (Cycle 1)',
    current: '38% · 118 of 312',
    target: '45% · about 140 of 312',
    owner: 'RK',
    gain: 14,
    cycle: 'this',
    due: '2027-01-20',
    action: 'Support PhD completions and hire PhD-qualified teachers',
    data: [
      ['Full-time teachers', '312'],
      ['With a PhD', '118'],
      ['In final year of PhD', '21'],
    ],
    why: [
      { lead: '118 of 312 teachers (38%) have a PhD.', rest: ' Every completed PhD and every PhD-qualified hire moves this metric.' },
      { lead: '9 PhD certificates are missing', rest: ' from the faculty profiles, so the answer cannot be approved yet.' },
    ],
    steps: [
      S('ev', 'Evidence', 'Collect the 9 missing PhD certificates', 'NAAC asks for each teacher with university and year of award, backed by the certificate.', 'The answer can be approved', '₹0', 'This week', 'RM'),
      S('fin', 'Improve', 'Support the 21 teachers in the final year of a PhD to submit', 'Two days a week of study leave and help with thesis fees.', '+21 → 139 teachers (45%)', '₹10.5 lakh', '12 months', 'DR'),
      S(
        'hire',
        'Improve',
        'Fill the 12 open posts with PhD-qualified teachers only',
        'The faculty plan already has 12 hires. A PhD as a condition counts each hire here too.',
        '+12 with a PhD',
        'Included in hiring',
        '4 to 6 months',
        'RK',
      ),
    ],
  },
  {
    id: '2.6.3',
    name: 'Pass percentage of final-year students',
    criterion: 2,
    kind: 'quantitative',
    prev: '89% (Cycle 1)',
    current: '92% · 1,021 of 1,108',
    target: '95%',
    owner: 'RM',
    gain: 10,
    cycle: 'next',
    due: '2027-03-31',
    action: 'Remedial classes for students with backlogs',
    data: [
      ['Appeared', '1,108'],
      ['Passed', '1,021'],
      ['Backlogs in 2 courses', '96'],
    ],
    why: [{ lead: '1,021 of 1,108 students passed (92%).', rest: ' Most of the gap is 96 students with backlogs in Engineering Mathematics II or Engineering Mechanics.' }],
    steps: [
      S('ev', 'Evidence', 'Upload the university result sheets for every programme', 'Programme-wise pass percentages backed by the university notification.', 'The answer can be approved', '₹0', 'This week', 'RM'),
      S(
        'back',
        'Improve',
        'Remedial classes for the 96 students with backlogs',
        '4 extra hours a week for 8 weeks, then a supplementary exam before the final semester.',
        'About +58 pass → 97%',
        '₹19.2 lakh',
        'Next semester',
        'RK',
      ),
    ],
  },
  {
    id: '3.3.1',
    name: 'Research papers per teacher',
    criterion: 3,
    kind: 'quantitative',
    prev: '33 papers (Cycle 1)',
    current: '41 papers',
    target: '55 papers',
    owner: 'DR',
    gain: 8,
    cycle: 'this',
    due: '2027-01-25',
    action: 'Set up research groups and add links for papers without a DOI',
    data: [
      ['Papers listed', '41'],
      ['Without journal link or DOI', '5'],
      ['Active researchers', '22'],
    ],
    why: [
      { lead: '41 papers in UGC-CARE or indexed journals over 5 years', rest: ', about 0.13 per teacher. 22 teachers write most of them.' },
      { lead: '5 papers (4, 9, 17, 22, 30) have no journal link or DOI,', rest: ' which the peer team will ask for.' },
    ],
    steps: [
      S(
        'ev',
        'Evidence',
        'Add journal links and DOIs for papers 4, 9, 17, 22 and 30',
        'Every paper needs a link to the journal page or DOI and proof the journal is in the UGC-CARE list for that year.',
        'All 41 papers can count',
        '₹0',
        '2 weeks',
        'RB',
      ),
      S(
        'grp',
        'Improve',
        'Set up 22 research groups, one around each active researcher',
        'Each gets 2 PhD scholars and a ₹50,000 seed grant, aiming at one extra paper a year.',
        '+6 papers in 12 months',
        '₹11 lakh',
        'This semester',
        'DR',
      ),
      S(
        'sch',
        'Improve',
        'Require scholars in year 3+ to publish one paper before thesis submission',
        'About 90 scholars are in year 3 or later. The academic council adds the condition.',
        '+4 papers in 12 months',
        '₹0 (policy)',
        'Next academic council',
        'DR',
      ),
      S(
        'inc',
        'Improve',
        'Pay ₹25,000 per Q1 or Q2 paper and set up a ₹5 lakh fee fund',
        'Moves papers into better journals as well as raising the count.',
        '+2 papers, better journals',
        '₹8 lakh a year',
        'From next quarter',
        'DR',
      ),
    ],
  },
  {
    id: '3.5.1',
    name: 'Active collaborations (MoUs)',
    criterion: 3,
    kind: 'quantitative',
    prev: '5 MoUs (Cycle 1)',
    current: '9 MoUs · 2 with reports',
    target: '12 active MoUs',
    owner: 'PC',
    gain: 4,
    cycle: 'next',
    due: '2027-04-30',
    action: 'Write activity reports and sign 3 new MoUs',
    data: [
      ['MoUs', '9'],
      ['With activity reports', '2'],
    ],
    why: [{ lead: '9 MoUs, but only 2 have activity reports.', rest: ' NAAC counts collaborations by the activities carried out, not the signed paper.' }],
    steps: [
      S('ev', 'Evidence', 'Write activity reports for the 7 MoUs that have none', 'For each MoU: what was done, dates and participants.', 'All 9 can count', '₹0', '1 month', 'PC'),
      S('new', 'Improve', 'Sign 3 MoUs with companies that already take our interns', 'Formalise the 3 most active internship partners.', '+3 → 12 MoUs', '₹0', '3 months', 'PC'),
    ],
  },
  {
    id: '5.2.1',
    name: 'Placement of graduates',
    criterion: 5,
    kind: 'quantitative',
    prev: '55% (Cycle 1)',
    current: '62% · 612 of 980',
    target: '70%',
    owner: 'PC',
    gain: 9,
    cycle: 'this',
    due: '2027-01-30',
    action: 'Collect offer letters and train students with no offer',
    data: [
      ['Graduates', '980'],
      ['Placed', '612'],
      ['Never registered', '95'],
      ['No offer', '85'],
    ],
    why: [
      { lead: '612 of 980 graduates placed (62%).', rest: ' 95 never registered with the placement cell, and 85 registered but got no offer.' },
      { lead: '48 offer letters are missing,', rest: ' so those placements cannot be counted.' },
    ],
    steps: [
      S('ev', 'Evidence', 'Collect the 48 missing offer letters', 'NAAC counts a placement only with an offer letter or appointment order.', '+48 placements can count', '₹0', '2 weeks', 'PC'),
      S('reg', 'Improve', 'Register every final-year student with the placement cell', '95 graduates never registered, so they never got interviews.', 'About +40 placed', '₹0', 'Start of final year', 'PC'),
      S('emp', 'Improve', 'Aptitude and interview training for the 85 who got no offer', '12 weeks of training before the placement drive.', 'About +25 placed', '₹6 lakh', 'Jul to Sep', 'PC'),
    ],
  },
  {
    id: '5.2.3',
    name: 'Students qualifying in GATE, CAT or NET',
    criterion: 5,
    kind: 'quantitative',
    prev: 'Not reported',
    current: '0 recorded',
    target: 'At least 40 recorded',
    owner: 'PC',
    gain: 5,
    cycle: 'next',
    due: '2027-02-28',
    action: 'Recover score cards and start free GATE coaching',
    data: [
      ['Qualifiers recorded', '0'],
      ['Final-year students', '980'],
    ],
    why: [{ lead: 'No GATE, CAT or NET results are recorded,', rest: ' so the metric scores zero even though students do qualify.' }],
    steps: [
      S('ev', 'Evidence', 'Collect GATE, CAT and NET score cards for the last 5 years', 'The exam cell and an alumni survey can recover most results.', 'Turns zero into a real number', '₹0', '1 month', 'PC'),
      S('coach', 'Improve', 'Free GATE coaching for 120 final-year students', 'Weekend coaching from September to January.', 'About +25 qualifiers a year', '₹6 lakh', 'Sep to Jan', 'PC'),
    ],
  },
  {
    id: '6.3.3',
    name: 'Staff training programmes',
    criterion: 6,
    kind: 'quantitative',
    prev: '12 programmes (Cycle 1)',
    current: '18 · 11 with proof',
    target: '25 programmes',
    owner: 'RK',
    gain: 3,
    cycle: 'this',
    due: '2027-01-15',
    action: 'Collect proof for 7 programmes and run 7 more',
    data: [
      ['Programmes', '18'],
      ['With attendance proof', '11'],
    ],
    why: [{ lead: '18 training programmes for teaching and non-teaching staff,', rest: ' but only 11 have attendance sheets and brochures.' }],
    steps: [
      S('ev', 'Evidence', 'Collect attendance sheets and brochures for 7 programmes', 'Each needs a brochure or circular and a signed attendance list.', 'All 18 can count', '₹0', '2 weeks', 'RK'),
      S('fdp', 'Improve', 'Run 7 more programmes this year, two each term', 'Mix faculty development and administrative training.', '+7 → 25 programmes', '₹3.5 lakh', 'This academic year', 'RK'),
    ],
  },
];

export const metricById = (id: string | null) => NAAC_METRICS.find((m) => m.id === id);

/** Progress an owner has reported on a step already in the plan. */
export type StepStatus = 'notstarted' | 'progress' | 'review' | 'overdue' | 'accepted' | 'asked';
export type StepState = { inPlan: boolean; status: StepStatus; update?: { by: string; when: string; note: string }; reminded?: boolean };

export const SEED_STEPS: Record<string, StepState> = {
  '3.3.1|ev': { inPlan: true, status: 'review', update: { by: 'RB', when: '2 days ago', note: 'Added DOIs for papers 4, 9 and 17. Papers 22 and 30 are waiting on the journal to confirm the UGC-CARE year.' } },
  '3.3.1|grp': { inPlan: true, status: 'progress', update: { by: 'DR', when: '1 week ago', note: '14 of 22 research groups formed. Seed grants released for 9.' } },
  '2.4.2|ev': { inPlan: true, status: 'overdue', update: { by: 'RM', when: '9 days ago', note: '4 of 9 certificates collected. Waiting for the rest from departments.' } },
  '2.4.2|fin': { inPlan: true, status: 'progress', update: { by: 'DR', when: '3 days ago', note: 'Study leave approved for 21 teachers. 6 have submitted their thesis.' } },
  '5.2.1|ev': { inPlan: true, status: 'progress', update: { by: 'PC', when: '4 days ago', note: '31 of 48 offer letters collected and uploaded.' } },
  '5.2.1|reg': { inPlan: true, status: 'accepted', update: { by: 'PC', when: '2 weeks ago', note: 'Registration made compulsory in the final-year handbook. All 95 now registered.' } },
};

export const LIMIT_OPTIONS = ['No new hiring', 'Budget up to ₹25 lakh', 'No policy changes', 'Evidence fixes only', 'Little time in exam weeks'];
export const WHEN_OPTIONS = [
  { label: 'SSR deadline, 30 Jan 2027', date: '2027-01-30' },
  { label: 'Peer team visit, Apr 2027', date: '2027-04-15' },
  { label: 'Result, Jun 2027', date: '2027-06-30' },
];
