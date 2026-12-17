/* Admin · daily brief sample data. Numbers are consistent across the brief, intel tiles and decisions. */
export type RoleKey = 'super' | 'admin' | 'dept';
export type Category = 'student' | 'fees' | 'exams' | 'support' | 'rankings' | 'faculty' | 'risk';

export const CATEGORIES: { id: Category; label: string; hint: string }[] = [
  { id: 'student', label: 'Student success', hint: 'Attendance, progression and students who may fall behind.' },
  { id: 'fees', label: 'Fees and Collections', hint: 'Collections, overdue fees, reconciliation and refunds.' },
  { id: 'exams', label: 'Examinations', hint: 'Question papers, seating, results and exam timetable.' },
  { id: 'support', label: 'Support and service', hint: 'Questions to KAI and the help desk that reach staff.' },
  { id: 'rankings', label: 'Ranking and Accreditation', hint: 'NIRF and NAAC data readiness.' },
  { id: 'faculty', label: 'Faculty and teaching', hint: 'Marking, timetable and teaching delivery.' },
  { id: 'risk', label: 'Risk and compliance', hint: 'Always delivered. Seating, safety and statutory items.' },
];

/** A "what if" control on a recommendation. `factor` scales the modelled impact. */
export type Param = { id: string; label: string; options: { value: string; label: string; factor: number }[]; def: string };

export type RoleView = {
  title: string;
  why: string;
  /** Modelled impact before any change: ₹ lakh when unit is 'inr', otherwise a count of `unit` */
  impactBase: number;
  happened: string;
  evidence: { label: string; value: string }[];
  recommends: string;
  owner: string;
  due: string;
  /** Matching intel or work page */
  link: { to: string; label: string };
};

export type Rec = {
  id: string;
  category: Category;
  area: string;
  urgency: 1 | 2 | 3;
  urgencyLabel: string;
  confidence: number;
  raisedBy: string;
  /** 'inr' = ₹ lakh; anything else is a count of that unit */
  unit: string;
  /** ₹ lakh equivalent of one unit, for approval limits and thresholds (ignored for inr) */
  lakhPerUnit: number;
  params: Param[];
  views: Partial<Record<RoleKey, RoleView>>;
  /** Never sent up for approval (e.g. the timetable: whoever builds it publishes it). */
  noApproval?: boolean;
};

const nudge: Param = {
  id: 'nudge',
  label: 'Outreach',
  def: 'both',
  options: [
    { value: 'app', label: 'App message only', factor: 0.8 },
    { value: 'both', label: 'App and SMS', factor: 1 },
    { value: 'call', label: 'App, SMS and mentor call', factor: 1.15 },
  ],
};
const slots: Param = {
  id: 'slots',
  label: 'Remedial slots a week',
  def: '4',
  options: [
    { value: '2', label: '2 slots', factor: 0.85 },
    { value: '4', label: '4 slots', factor: 1 },
    { value: '6', label: '6 slots', factor: 1.1 },
  ],
};
const scope: Param = {
  id: 'scope',
  label: 'Coverage',
  def: 'all',
  options: [
    { value: 'worst', label: 'Worst-hit programmes first', factor: 0.6 },
    { value: 'all', label: 'All affected programmes', factor: 1 },
  ],
};
const channel: Param = {
  id: 'channel',
  label: 'Student notice',
  def: 'sms',
  options: [
    { value: 'none', label: 'No notice', factor: 0.7 },
    { value: 'sms', label: 'SMS and app', factor: 1 },
    { value: 'letter', label: 'SMS, app and letter', factor: 1.1 },
  ],
};

export const RECS: Rec[] = [
  {
    id: 'r-attn',
    category: 'student',
    area: 'Academic',
    urgency: 2,
    urgencyLabel: '4 teaching weeks left',
    confidence: 84,
    raisedBy: 'Attendance agent',
    unit: 'students',
    lakhPerUnit: 0.03,
    params: [nudge, slots],
    views: {
      admin: {
        title: '675 students can still clear the attendance minimum',
        why: 'With 4 teaching weeks left, most can recover if reached this week.',
        impactBase: 675,
        happened: '675 of 699 students below 75% are within reach of the minimum if they attend 9 of the next 10 sessions.',
        evidence: [
          { label: 'Below 75%', value: '699' },
          { label: 'Within reach', value: '675' },
          { label: 'Teaching weeks left', value: '4' },
          { label: 'Past recovery rate', value: '71%' },
        ],
        recommends: 'Send a personal nudge today and open 4 remedial slots a week for the 675. Mentors call the 120 closest to the line.',
        owner: 'Dr. Kavitha Iyer, Registrar',
        due: 'Fri 18 Dec',
        link: { to: '/admin/intel/academic', label: 'Open academic intelligence' },
      },
      super: {
        title: '1,034 students across the group can still clear the attendance minimum',
        why: 'Ken42 University holds 65% of them; 4 teaching weeks left.',
        impactBase: 1034,
        happened: '1,034 of 1,126 students below 75% are within reach across the three institutions.',
        evidence: [
          { label: 'Below 75%', value: '1,126' },
          { label: 'Within reach', value: '1,034' },
          { label: 'Ken42 University', value: '675' },
          { label: 'Past recovery rate', value: '71%' },
        ],
        recommends: 'Ask each Registrar to send a personal nudge and open remedial slots this week.',
        owner: 'Dr. Raghav Menon, Chairman',
        due: 'Fri 18 Dec',
        link: { to: '/admin/intel/academic', label: 'Open academic intelligence' },
      },
      dept: {
        title: '121 School of Computing students can still clear the attendance minimum',
        why: '4 teaching weeks left; most are in Year 2.',
        impactBase: 121,
        happened: '121 of 126 students below 75% in the school are within reach of the minimum.',
        evidence: [
          { label: 'Below 75%', value: '126' },
          { label: 'Within reach', value: '121' },
          { label: 'Year 2', value: '74' },
          { label: 'Past recovery rate', value: '73%' },
        ],
        recommends: 'Send a personal nudge today and ask mentors to call the 22 closest to the line.',
        owner: 'Dr. Suresh Rao, Head',
        due: 'Fri 18 Dec',
        link: { to: '/admin/intel/academic', label: 'Open academic intelligence' },
      },
    },
  },
  {
    id: 'r-mech',
    category: 'student',
    area: 'Academic',
    urgency: 2,
    urgencyLabel: 'Before term end',
    confidence: 78,
    raisedBy: 'Attendance agent',
    unit: 'students',
    lakhPerUnit: 0.1,
    params: [slots, scope],
    views: {
      admin: {
        title: 'B.Tech Mechanical attendance is 76.1%; Year 2 is at 70.7%',
        why: 'Lowest programme in the university and 5 points under the average.',
        impactBase: 142,
        happened: 'Year 2 Mechanical has fallen for 3 weeks running, mostly in lab sessions.',
        evidence: [
          { label: 'Programme', value: '76.1%' },
          { label: 'Year 2', value: '70.7%' },
          { label: 'University average', value: '82.2%' },
          { label: 'Students at risk', value: '142' },
        ],
        recommends: 'Meet the Mechanical head this week and reschedule the lab clash that hits Year 2 on Tuesdays.',
        owner: 'Dr. Kavitha Iyer, Registrar',
        due: 'Mon 21 Dec',
        link: { to: '/admin/intel/academic', label: 'Open academic intelligence' },
      },
      super: {
        title: 'B.Tech Mechanical is the lowest programme in the group at 76.1%',
        why: 'Year 2 is at 70.7%; no other programme is below 78%.',
        impactBase: 142,
        happened: 'Only Ken42 University offers B.Tech Mechanical; Year 2 has fallen for 3 weeks running.',
        evidence: [
          { label: 'Programme', value: '76.1%' },
          { label: 'Year 2', value: '70.7%' },
          { label: 'Group average', value: '81.4%' },
          { label: 'Students at risk', value: '142' },
        ],
        recommends: 'Ask the Registrar for a recovery plan for Year 2 Mechanical by Monday.',
        owner: 'Dr. Raghav Menon, Chairman',
        due: 'Mon 21 Dec',
        link: { to: '/admin/intel/academic', label: 'Open academic intelligence' },
      },
    },
  },
  {
    id: 'r-faculty',
    category: 'faculty',
    area: 'Academic',
    urgency: 1,
    urgencyLabel: 'This month',
    confidence: 80,
    raisedBy: 'Attendance agent',
    unit: 'students',
    lakhPerUnit: 0.02,
    params: [scope],
    views: {
      admin: {
        title: '5 faculty account for 29% of unmarked sessions',
        why: 'Late marking hides who is below the minimum until it is too late.',
        impactBase: 310,
        happened: '412 sessions are unmarked; 5 of 211 faculty hold 119 of them.',
        evidence: [
          { label: 'Unmarked sessions', value: '412' },
          { label: 'Held by 5 faculty', value: '29%' },
          { label: 'Students affected', value: '310' },
          { label: 'Oldest', value: '19 days' },
        ],
        recommends: 'Send the 5 a reminder with their list, and ask heads to clear the backlog before Friday.',
        owner: 'Dr. Kavitha Iyer, Registrar',
        due: 'Fri 18 Dec',
        link: { to: '/admin/intel/academic', label: 'Open academic intelligence' },
      },
      super: {
        title: '9 faculty across the group account for 27% of unmarked sessions',
        why: 'Late marking hides who is below the minimum.',
        impactBase: 470,
        happened: '634 sessions are unmarked across the group; 9 faculty hold 171.',
        evidence: [
          { label: 'Unmarked sessions', value: '634' },
          { label: 'Held by 9 faculty', value: '27%' },
          { label: 'Students affected', value: '470' },
          { label: 'Oldest', value: '19 days' },
        ],
        recommends: 'Ask each Registrar to clear the backlog before Friday.',
        owner: 'Dr. Raghav Menon, Chairman',
        due: 'Fri 18 Dec',
        link: { to: '/admin/intel/academic', label: 'Open academic intelligence' },
      },
      dept: {
        title: '2 School of Computing faculty account for 31% of unmarked sessions',
        why: 'Late marking hides who is below the minimum.',
        impactBase: 54,
        happened: '74 sessions are unmarked in the school; 2 of 38 faculty hold 23.',
        evidence: [
          { label: 'Unmarked sessions', value: '74' },
          { label: 'Held by 2 faculty', value: '31%' },
          { label: 'Students affected', value: '54' },
          { label: 'Oldest', value: '12 days' },
        ],
        recommends: 'Remind both with their list and clear the backlog before Friday.',
        owner: 'Dr. Suresh Rao, Head',
        due: 'Fri 18 Dec',
        link: { to: '/admin/intel/academic', label: 'Open academic intelligence' },
      },
    },
  },
  {
    id: 'r-papers',
    category: 'exams',
    area: 'Examination',
    urgency: 3,
    urgencyLabel: '9 days past due',
    confidence: 91,
    raisedBy: 'Exam operations agent',
    unit: 'inr',
    lakhPerUnit: 1,
    params: [
      {
        id: 'escalate',
        label: 'Chase',
        def: 'heads',
        options: [
          { value: 'mail', label: 'Reminder mail', factor: 1.25 },
          { value: 'heads', label: 'Heads call each setter', factor: 1 },
          { value: 'backup', label: 'Heads call and backup setters', factor: 0.7 },
        ],
      },
      {
        id: 'print',
        label: 'Printing',
        def: 'normal',
        options: [
          { value: 'normal', label: 'Normal run', factor: 1 },
          { value: 'rush', label: 'Rush run', factor: 0.85 },
        ],
      },
    ],
    views: {
      admin: {
        title: '76 question papers are not approved, 9 days past due',
        why: 'Printing needs 10 working days before the 27 Jan exams.',
        impactBase: 38,
        happened: '199 of 275 papers are approved. 76 are still with setters or reviewers.',
        evidence: [
          { label: 'Approved', value: '199 of 275' },
          { label: 'Not approved', value: '76' },
          { label: 'Past due', value: '9 days' },
          { label: 'Printing cut-off', value: '10 Jan' },
        ],
        recommends: 'Heads call each setter today and assign backup setters for papers still blank on Monday.',
        owner: 'Controller of Examinations',
        due: 'Fri 18 Dec',
        link: { to: '/admin/intel/exams', label: 'Open examination intelligence' },
      },
      super: {
        title: '112 question papers across the group are not approved',
        why: 'Printing needs 10 working days before 27 Jan; 76 are at Ken42 University.',
        impactBase: 58,
        happened: '241 of 353 papers are approved across the three institutions.',
        evidence: [
          { label: 'Approved', value: '241 of 353' },
          { label: 'Not approved', value: '112' },
          { label: 'Ken42 University', value: '76' },
          { label: 'Printing cut-off', value: '10 Jan' },
        ],
        recommends: 'Ask Registrars to call setters today and assign backups for papers still blank on Monday.',
        owner: 'Dr. Raghav Menon, Chairman',
        due: 'Fri 18 Dec',
        link: { to: '/admin/intel/exams', label: 'Open examination intelligence' },
      },
      dept: {
        title: '11 School of Computing question papers are not approved',
        why: 'Printing needs 10 working days before the 27 Jan exams.',
        impactBase: 5.4,
        happened: '39 of 50 school papers are approved. 11 are with setters or reviewers.',
        evidence: [
          { label: 'Approved', value: '39 of 50' },
          { label: 'Not approved', value: '11' },
          { label: 'Past due', value: '9 days' },
          { label: 'Printing cut-off', value: '10 Jan' },
        ],
        recommends: 'Call each setter today and assign backup setters for papers still blank on Monday.',
        owner: 'Dr. Suresh Rao, Head',
        due: 'Fri 18 Dec',
        link: { to: '/admin/intel/exams', label: 'Open examination intelligence' },
      },
    },
  },
  {
    id: 'r-seating',
    category: 'risk',
    area: 'Examination',
    urgency: 3,
    urgencyLabel: '30-day window',
    confidence: 95,
    raisedBy: 'Exam operations agent',
    unit: 'inr',
    lakhPerUnit: 1,
    params: [
      {
        id: 'fix',
        label: 'Fix',
        def: 'hall',
        options: [
          { value: 'split', label: 'Split into extra sessions', factor: 0.8 },
          { value: 'hall', label: 'Add a hall', factor: 1 },
          { value: 'move', label: 'Move to Bengaluru', factor: 1.4 },
        ],
      },
    ],
    views: {
      admin: {
        title: '3 Pune exam sessions exceed seating capacity',
        why: '567 candidates for 504 seats; a safety and compliance breach if left.',
        impactBase: 12,
        happened: 'The Pune centre has 63 candidates more than seats across 3 sessions on 27 and 28 Jan.',
        evidence: [
          { label: 'Candidates', value: '567' },
          { label: 'Seats', value: '504' },
          { label: 'Shortfall', value: '63' },
          { label: 'Sessions', value: '3' },
        ],
        recommends: 'Add one hall at the Pune centre for the 3 sessions. It is cheaper than moving candidates.',
        owner: 'Controller of Examinations',
        due: 'Mon 21 Dec',
        link: { to: '/admin/intel/exams', label: 'Open examination intelligence' },
      },
      super: {
        title: '3 Pune exam sessions exceed seating capacity',
        why: '567 candidates for 504 seats at Ken42 University; no other institution is short.',
        impactBase: 12,
        happened: 'The Pune centre has 63 candidates more than seats across 3 sessions on 27 and 28 Jan.',
        evidence: [
          { label: 'Candidates', value: '567' },
          { label: 'Seats', value: '504' },
          { label: 'Shortfall', value: '63' },
          { label: 'Institution', value: 'University' },
        ],
        recommends: 'Ask the Registrar to add one hall at the Pune centre.',
        owner: 'Dr. Raghav Menon, Chairman',
        due: 'Mon 21 Dec',
        link: { to: '/admin/intel/exams', label: 'Open examination intelligence' },
      },
    },
  },
  {
    id: 'r-supp',
    category: 'exams',
    area: 'Examination',
    urgency: 3,
    urgencyLabel: 'Due 20 Dec',
    confidence: 82,
    raisedBy: 'Exam operations agent',
    unit: 'students',
    lakhPerUnit: 0.02,
    params: [
      {
        id: 'eval',
        label: 'Evaluation',
        def: 'extra',
        options: [
          { value: 'normal', label: 'Normal pace', factor: 1.2 },
          { value: 'extra', label: 'Extra evaluators', factor: 1 },
          { value: 'weekend', label: 'Extra evaluators and weekend', factor: 0.7 },
        ],
      },
    ],
    views: {
      admin: {
        title: 'Supplementary results: 3 programmes will miss 20 Dec',
        why: 'Students who need these results to register for the next term are waiting.',
        impactBase: 410,
        happened: 'Evaluation for 3 programmes is behind by 2 to 4 days at the current pace.',
        evidence: [
          { label: 'Programmes late', value: '3' },
          { label: 'Students waiting', value: '410' },
          { label: 'Behind by', value: '2 to 4 days' },
          { label: 'Evaluators free', value: '14' },
        ],
        recommends: 'Add the 14 free evaluators to the 3 programmes and publish in two batches.',
        owner: 'Controller of Examinations',
        due: 'Sat 19 Dec',
        link: { to: '/admin/intel/exams', label: 'Open examination intelligence' },
      },
      super: {
        title: 'Supplementary results: 4 programmes in the group will miss 20 Dec',
        why: '3 are at Ken42 University; 588 students are waiting.',
        impactBase: 588,
        happened: 'Evaluation is behind by 2 to 4 days in 4 programmes.',
        evidence: [
          { label: 'Programmes late', value: '4' },
          { label: 'Students waiting', value: '588' },
          { label: 'Ken42 University', value: '3' },
          { label: 'Behind by', value: '2 to 4 days' },
        ],
        recommends: 'Ask the Registrar to add free evaluators and publish in two batches.',
        owner: 'Dr. Raghav Menon, Chairman',
        due: 'Sat 19 Dec',
        link: { to: '/admin/intel/exams', label: 'Open examination intelligence' },
      },
      dept: {
        title: 'Supplementary results: 1 School of Computing programme will miss 20 Dec',
        why: '98 students need these to register for the next term.',
        impactBase: 98,
        happened: 'MCA evaluation is behind by 3 days at the current pace.',
        evidence: [
          { label: 'Programme', value: 'MCA' },
          { label: 'Students waiting', value: '98' },
          { label: 'Behind by', value: '3 days' },
          { label: 'Evaluators free', value: '3' },
        ],
        recommends: 'Add the 3 free evaluators to MCA and publish on 21 Dec.',
        owner: 'Dr. Suresh Rao, Head',
        due: 'Sat 19 Dec',
        link: { to: '/admin/intel/exams', label: 'Open examination intelligence' },
      },
    },
  },
  {
    id: 'r-unrec',
    category: 'fees',
    area: 'Fees and support',
    urgency: 3,
    urgencyLabel: 'Growing daily',
    confidence: 88,
    raisedBy: 'Fee reconciliation agent',
    unit: 'inr',
    lakhPerUnit: 1,
    params: [
      {
        id: 'pause',
        label: 'Overdue reminders',
        def: 'pause',
        options: [
          { value: 'keep', label: 'Keep sending', factor: 1.3 },
          { value: 'pause', label: 'Pause for these students', factor: 1 },
        ],
      },
      {
        id: 'batch',
        label: 'Reconciliation',
        def: 'daily',
        options: [
          { value: 'weekly', label: 'Weekly batch', factor: 1.2 },
          { value: 'daily', label: 'Daily batch', factor: 1 },
          { value: 'live', label: 'Live matching', factor: 0.8 },
        ],
      },
    ],
    views: {
      admin: {
        title: '₹3.27 Cr of successful payments are not reconciled',
        why: 'Those students get overdue reminders and ask KAI about it.',
        impactBase: 327,
        happened: '1,184 payments went through the gateway but are not matched to a fee demand.',
        evidence: [
          { label: 'Unreconciled', value: '₹3.27 Cr' },
          { label: 'Payments', value: '1,184' },
          { label: 'Reminders sent', value: '612' },
          { label: 'Fee questions', value: '41 this week' },
        ],
        recommends: 'Pause overdue reminders for these students and match payments daily until the backlog clears.',
        owner: 'Finance Officer',
        due: 'Fri 18 Dec',
        link: { to: '/admin/intel/fees', label: 'Open fee intelligence' },
      },
      super: {
        title: '₹4.12 Cr of successful payments across the group are not reconciled',
        why: 'Ken42 University holds 79% of it; students get overdue reminders.',
        impactBase: 412,
        happened: '1,502 payments are not matched to a fee demand across the three institutions.',
        evidence: [
          { label: 'Unreconciled', value: '₹4.12 Cr' },
          { label: 'Payments', value: '1,502' },
          { label: 'Ken42 University', value: '79%' },
          { label: 'Fee questions', value: '52 this week' },
        ],
        recommends: 'Ask Finance to pause reminders for these students and match daily.',
        owner: 'Dr. Raghav Menon, Chairman',
        due: 'Fri 18 Dec',
        link: { to: '/admin/intel/fees', label: 'Open fee intelligence' },
      },
      dept: {
        title: '₹0.59 Cr of School of Computing payments are not reconciled',
        why: 'Those students get overdue reminders and ask KAI about it.',
        impactBase: 59,
        happened: '213 payments from school students are not matched to a fee demand.',
        evidence: [
          { label: 'Unreconciled', value: '₹0.59 Cr' },
          { label: 'Payments', value: '213' },
          { label: 'Reminders sent', value: '110' },
          { label: 'Fee questions', value: '7 this week' },
        ],
        recommends: 'Ask Finance to pause reminders for these students and match daily.',
        owner: 'Dr. Suresh Rao, Head',
        due: 'Fri 18 Dec',
        link: { to: '/admin/intel/fees', label: 'Open fee intelligence' },
      },
    },
  },
  {
    id: 'r-overdue90',
    category: 'fees',
    area: 'Fees',
    urgency: 2,
    urgencyLabel: 'Before term close',
    confidence: 74,
    raisedBy: 'Collections agent',
    unit: 'inr',
    lakhPerUnit: 1,
    params: [
      {
        id: 'focus',
        label: 'Focus',
        def: 'top',
        options: [
          { value: 'all', label: 'All accounts', factor: 1.1 },
          { value: 'top', label: 'Top 300 accounts', factor: 1 },
          { value: 'top100', label: 'Top 100 accounts', factor: 0.75 },
        ],
      },
      {
        id: 'plan',
        label: 'Instalment offer',
        def: 'offer',
        options: [
          { value: 'none', label: 'No offer', factor: 0.7 },
          { value: 'offer', label: 'Offer a 3-part plan', factor: 1 },
        ],
      },
    ],
    views: {
      admin: {
        title: 'Focus follow-up on ₹16.98 Cr overdue beyond 90 days',
        why: 'Older dues are the least likely to be paid; 300 accounts hold most of it.',
        impactBase: 1698,
        happened: 'Dues older than 90 days have grown for 4 months; 300 accounts hold 71% of the amount.',
        evidence: [
          { label: 'Beyond 90 days', value: '₹16.98 Cr' },
          { label: 'Top 300 accounts', value: '71%' },
          { label: 'Past recovery rate', value: '38%' },
          { label: 'Overdue this term', value: '₹8.21 Cr' },
        ],
        recommends: 'Assign the top 300 accounts to named staff and offer a 3-part plan before term close.',
        owner: 'Finance Officer',
        due: 'Mon 21 Dec',
        link: { to: '/admin/intel/fees', label: 'Open fee intelligence' },
      },
      super: {
        title: 'Ken42 University holds 82% of ₹20.7 Cr overdue beyond 90 days',
        why: 'Group-wide older dues are growing; one institution drives it.',
        impactBase: 2070,
        happened: 'Of ₹20.7 Cr beyond 90 days, ₹16.98 Cr sits at Ken42 University.',
        evidence: [
          { label: 'Beyond 90 days', value: '₹20.7 Cr' },
          { label: 'Ken42 University', value: '82%' },
          { label: 'School of Design', value: '11%' },
          { label: 'Ken42 Online', value: '7%' },
        ],
        recommends: 'Ask the Registrar to run a focused follow-up with named owners and an instalment offer.',
        owner: 'Dr. Raghav Menon, Chairman',
        due: 'Mon 21 Dec',
        link: { to: '/admin/intel/fees', label: 'Open fee intelligence' },
      },
    },
  },
  {
    id: 'r-fee-escal',
    category: 'support',
    area: 'Support',
    urgency: 2,
    urgencyLabel: 'This week',
    confidence: 86,
    raisedBy: 'Service desk agent',
    unit: 'students',
    lakhPerUnit: 0.05,
    params: [channel],
    views: {
      admin: {
        title: '41 fee questions were escalated this week from unreconciled payments',
        why: 'KAI cannot answer them until the payments are matched.',
        impactBase: 41,
        happened: 'Students who paid are told they are overdue, ask KAI, and it hands the question to staff.',
        evidence: [
          { label: 'Escalated this week', value: '41' },
          { label: 'Open past SLA', value: '9' },
          { label: 'Linked to unreconciled', value: '88%' },
          { label: 'Median wait', value: '2.4 days' },
        ],
        recommends: 'Send these 41 students a notice that their payment is being matched, and close the tickets in bulk once matched.',
        owner: 'Support lead',
        due: 'Fri 18 Dec',
        link: { to: '/admin/requests', label: 'Open Support & Request' },
      },
      super: {
        title: '52 fee questions across the group were escalated from unreconciled payments',
        why: '41 are at Ken42 University; KAI cannot answer until matched.',
        impactBase: 52,
        happened: 'Students who paid are told they are overdue, ask KAI, and it hands the question to staff.',
        evidence: [
          { label: 'Escalated this week', value: '52' },
          { label: 'Ken42 University', value: '41' },
          { label: 'Linked to unreconciled', value: '88%' },
          { label: 'Median wait', value: '2.4 days' },
        ],
        recommends: 'Ask each support lead to send a matching notice and close tickets in bulk.',
        owner: 'Dr. Raghav Menon, Chairman',
        due: 'Fri 18 Dec',
        link: { to: '/admin/requests', label: 'Open Support & Request' },
      },
      dept: {
        title: '7 School of Computing fee questions were escalated from unreconciled payments',
        why: 'KAI cannot answer them until the payments are matched.',
        impactBase: 7,
        happened: 'Students who paid are told they are overdue, ask KAI, and it hands the question to staff.',
        evidence: [
          { label: 'Escalated this week', value: '7' },
          { label: 'Open past SLA', value: '2' },
          { label: 'Linked to unreconciled', value: '86%' },
          { label: 'Median wait', value: '2.1 days' },
        ],
        recommends: 'Ask support to send a matching notice and close the tickets once matched.',
        owner: 'Dr. Suresh Rao, Head',
        due: 'Fri 18 Dec',
        link: { to: '/admin/requests', label: 'Open Support & Request' },
      },
    },
  },
  {
    id: 'r-nirf',
    category: 'rankings',
    area: 'Rankings',
    urgency: 1,
    urgencyLabel: 'Submission in 6 weeks',
    confidence: 77,
    raisedBy: 'Rankings agent',
    unit: 'NIRF points',
    lakhPerUnit: 2,
    params: [
      {
        id: 'who',
        label: 'Data owner',
        def: 'heads',
        options: [
          { value: 'office', label: 'Registrar office collects', factor: 0.9 },
          { value: 'heads', label: 'Programme heads submit', factor: 1 },
        ],
      },
    ],
    views: {
      admin: {
        title: 'Teaching-learning data for NIRF is missing for 2 programmes',
        why: 'Missing data scores zero on that section.',
        impactBase: 4,
        happened: 'Faculty-student ratio and sanctioned intake are not filed for B.Tech Mechanical and MBA.',
        evidence: [
          { label: 'Programmes missing', value: '2' },
          { label: 'Fields blank', value: '11' },
          { label: 'Submission in', value: '6 weeks' },
          { label: 'Points at stake', value: 'Up to 4' },
        ],
        recommends: 'Ask the two programme heads to file the 11 fields by 8 Jan.',
        owner: 'Dr. Kavitha Iyer, Registrar',
        due: 'Fri 8 Jan',
        link: { to: '/admin/rankings', label: 'Open rankings' },
      },
      super: {
        title: 'Teaching-learning data for NIRF is missing for 3 programmes in the group',
        why: 'Missing data scores zero on that section.',
        impactBase: 6,
        happened: 'Two at Ken42 University and one at Ken42 School of Design have unfiled fields.',
        evidence: [
          { label: 'Programmes missing', value: '3' },
          { label: 'Fields blank', value: '16' },
          { label: 'Submission in', value: '6 weeks' },
          { label: 'Points at stake', value: 'Up to 6' },
        ],
        recommends: 'Ask each Registrar to file the fields by 8 Jan.',
        owner: 'Dr. Raghav Menon, Chairman',
        due: 'Fri 8 Jan',
        link: { to: '/admin/rankings', label: 'Open rankings' },
      },
      dept: {
        title: 'Teaching-learning data for NIRF is missing for 1 School of Computing programme',
        why: 'Missing data scores zero on that section.',
        impactBase: 2,
        happened: 'Sanctioned intake and faculty-student ratio are not filed for MCA.',
        evidence: [
          { label: 'Programme', value: 'MCA' },
          { label: 'Fields blank', value: '5' },
          { label: 'Submission in', value: '6 weeks' },
          { label: 'Points at stake', value: 'Up to 2' },
        ],
        recommends: 'File the 5 fields by 8 Jan.',
        owner: 'Dr. Suresh Rao, Head',
        due: 'Fri 8 Jan',
        link: { to: '/admin/rankings', label: 'Open rankings' },
      },
    },
  },
  {
    id: 'r-timetable',
    noApproval: true,
    category: 'faculty',
    area: 'Academic',
    urgency: 2,
    urgencyLabel: 'Publish by 4 Jan',
    confidence: 90,
    raisedBy: 'Timetable agent',
    unit: 'clashes',
    lakhPerUnit: 0.8,
    params: [
      {
        id: 'method',
        label: 'Resolve by',
        def: 'move',
        options: [
          { value: 'move', label: 'Moving sessions', factor: 1 },
          { value: 'rooms', label: 'Moving rooms first', factor: 0.9 },
          { value: 'manual', label: 'Manual review', factor: 1.1 },
        ],
      },
    ],
    views: {
      admin: {
        title: 'Even 2027 timetable: 14 clashes left to resolve before publishing',
        why: 'Students and faculty plan their term from it.',
        impactBase: 14,
        happened: '9 room clashes and 5 faculty clashes remain after the last automatic pass.',
        evidence: [
          { label: 'Clashes left', value: '14' },
          { label: 'Room', value: '9' },
          { label: 'Faculty', value: '5' },
          { label: 'Publish by', value: '4 Jan' },
        ],
        recommends: 'Accept the 11 suggested moves and review the 3 that need a faculty decision.',
        owner: 'Dr. Kavitha Iyer, Registrar',
        due: 'Wed 23 Dec',
        link: { to: '/admin/academics/timetable', label: 'Open timetable' },
      },
      super: {
        title: 'Even 2027 timetable: 19 clashes left across the group',
        why: '14 are at Ken42 University; publishing is on 4 Jan.',
        impactBase: 19,
        happened: 'Clashes remain after the last automatic pass at all three institutions.',
        evidence: [
          { label: 'Clashes left', value: '19' },
          { label: 'Ken42 University', value: '14' },
          { label: 'School of Design', value: '3' },
          { label: 'Publish by', value: '4 Jan' },
        ],
        recommends: 'Ask each Registrar to accept the suggested moves.',
        owner: 'Dr. Raghav Menon, Chairman',
        due: 'Wed 23 Dec',
        link: { to: '/admin/academics/timetable', label: 'Open timetable' },
      },
      dept: {
        title: 'Even 2027 timetable: 3 School of Computing clashes left to resolve',
        why: 'Students and faculty plan their term from it.',
        impactBase: 3,
        happened: '2 room clashes and 1 faculty clash remain in the school.',
        evidence: [
          { label: 'Clashes left', value: '3' },
          { label: 'Room', value: '2' },
          { label: 'Faculty', value: '1' },
          { label: 'Publish by', value: '4 Jan' },
        ],
        recommends: 'Accept the 2 suggested moves and decide the faculty clash.',
        owner: 'Dr. Suresh Rao, Head',
        due: 'Wed 23 Dec',
        link: { to: '/admin/academics/timetable', label: 'Open timetable' },
      },
    },
  },
];

/* ── Support summary (admin figures; other levels scale) ── */
export const SUPPORT_ADMIN = { raised: 4812, answered: 3945, pending: 611, pastSla: 74, escalated: 23 };
export const QUESTION_TYPES_ADMIN: { label: string; n: number }[] = [
  { label: 'Fees and payments', n: 1386 },
  { label: 'Exams and results', n: 902 },
  { label: 'Attendance', n: 611 },
  { label: 'Certificates and documents', n: 744 },
  { label: 'Hostel and transport', n: 498 },
  { label: 'Placements', n: 331 },
  { label: 'Other', n: 340 },
];
export const ROLE_SCALE: Record<RoleKey, number> = { super: 3, admin: 1, dept: 0.18 };

/* ── Intelligence tiles ── */
export type IntelTile = {
  id: 'academic' | 'exams' | 'fees';
  label: string;
  status: 'On track' | 'Watch' | 'At risk';
  a: { label: string; value: string };
  b: { label: string; value: string };
  to: string;
  icon: 'attendance' | 'exam' | 'wallet';
};
export const INTEL: Record<RoleKey, IntelTile[]> = {
  admin: [
    { id: 'academic', label: 'Academic', status: 'Watch', a: { label: 'Average attendance', value: '82.2%' }, b: { label: 'Students needing attention', value: '699' }, to: '/admin/intel/academic', icon: 'attendance' },
    { id: 'exams', label: 'Examination', status: 'At risk', a: { label: 'Question papers approved', value: '199 of 275' }, b: { label: 'Seating shortfalls', value: '3' }, to: '/admin/intel/exams', icon: 'exam' },
    { id: 'fees', label: 'Fees and Collections', status: 'Watch', a: { label: 'Overdue', value: '₹8.21 Cr' }, b: { label: 'Collection due to date', value: '89.0%' }, to: '/admin/intel/fees', icon: 'wallet' },
  ],
  super: [
    { id: 'academic', label: 'Academic', status: 'Watch', a: { label: 'Average attendance', value: '81.4%' }, b: { label: 'Students needing attention', value: '1,126' }, to: '/admin/intel/academic', icon: 'attendance' },
    { id: 'exams', label: 'Examination', status: 'At risk', a: { label: 'Question papers approved', value: '241 of 353' }, b: { label: 'Seating shortfalls', value: '3' }, to: '/admin/intel/exams', icon: 'exam' },
    { id: 'fees', label: 'Fees and Collections', status: 'Watch', a: { label: 'Overdue', value: '₹10.01 Cr' }, b: { label: 'Collection due to date', value: '87.2%' }, to: '/admin/intel/fees', icon: 'wallet' },
  ],
  dept: [
    {
      id: 'academic',
      label: 'Academic',
      status: 'On track',
      a: { label: 'Average attendance', value: '84.0%' },
      b: { label: 'Students needing attention', value: '126' },
      to: '/admin/intel/academic',
      icon: 'attendance',
    },
    { id: 'exams', label: 'Examination', status: 'Watch', a: { label: 'Question papers approved', value: '39 of 50' }, b: { label: 'Seating shortfalls', value: '0' }, to: '/admin/intel/exams', icon: 'exam' },
    { id: 'fees', label: 'Fees and Collections', status: 'On track', a: { label: 'Overdue', value: '₹1.48 Cr' }, b: { label: 'Collection due to date', value: '91.5%' }, to: '/admin/intel/fees', icon: 'wallet' },
  ],
};

/* ── What changed since the last brief ── */
export type Change = { metric: string; value: string; delta: string; dir: 'up' | 'down'; good: boolean; note: string };
export const CHANGES: Record<RoleKey, Change[]> = {
  admin: [
    { metric: 'Average attendance', value: '82.2%', delta: '0.6 pts', dir: 'up', good: true, note: 'After Monday nudges' },
    { metric: 'Question papers approved', value: '199', delta: '12', dir: 'up', good: true, note: '76 still open' },
    { metric: 'Overdue fees', value: '₹8.21 Cr', delta: '₹0.34 Cr', dir: 'up', good: false, note: 'Unreconciled payments' },
    { metric: 'Escalated to admin', value: '23', delta: '5', dir: 'down', good: true, note: 'Fewer fee tickets' },
  ],
  super: [
    { metric: 'Average attendance', value: '81.4%', delta: '0.4 pts', dir: 'up', good: true, note: 'All three institutions' },
    { metric: 'Question papers approved', value: '241', delta: '17', dir: 'up', good: true, note: '112 still open' },
    { metric: 'Overdue fees', value: '₹10.01 Cr', delta: '₹0.41 Cr', dir: 'up', good: false, note: 'Mostly University' },
    { metric: 'Escalated to admin', value: '69', delta: '8', dir: 'down', good: true, note: 'Across the group' },
  ],
  dept: [
    { metric: 'Average attendance', value: '84.0%', delta: '0.9 pts', dir: 'up', good: true, note: 'Year 2 improving' },
    { metric: 'Question papers approved', value: '39', delta: '3', dir: 'up', good: true, note: '11 still open' },
    { metric: 'Overdue fees', value: '₹1.48 Cr', delta: '₹0.05 Cr', dir: 'up', good: false, note: 'Unreconciled payments' },
    { metric: 'Escalated to admin', value: '4', delta: '1', dir: 'down', good: true, note: 'School tickets' },
  ],
};

/* ── Indicators the user can pin (up to 4) ── */
export type Indicator = { id: string; label: string; admin: number | string; kind: 'count' | 'text'; scale?: boolean };
export const INDICATORS: { id: string; label: string }[] = [
  { id: 'raised', label: 'Questions raised' },
  { id: 'answered', label: 'Answered by KAI' },
  { id: 'pending', label: 'Pending with staff' },
  { id: 'pastSla', label: 'Open past SLA' },
  { id: 'escalated', label: 'Escalated to admin today' },
  { id: 'attendance', label: 'Average attendance' },
  { id: 'attention', label: 'Students needing attention' },
  { id: 'papers', label: 'Question papers approved' },
  { id: 'overdue', label: 'Overdue fees' },
  { id: 'collection', label: 'Collection due to date' },
];
export const DEFAULT_INDICATORS = ['pastSla', 'attendance', 'overdue', 'papers'];
