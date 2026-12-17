/**
 * SAMPLE DATA. Canned Ask KAI replies for the prototype (Figma K02 Answer 91:7829, K03 Thinking 91:8355,
 * K04 Can't answer 91:8820). Not real records.
 *
 * Every question goes through a simulated "thinking" state (the reply's `steps`) and then ends in either
 * an Answer (grouped answer, sources, actions, follow-ups) or a Blocked reply (data KAI is not allowed to use).
 * KAI never sends anything: actions that write something only produce drafts for the faculty member to review.
 * Links point only to existing routes.
 */

export type AnswerGroup = { title: string; items: string[] };

export type DraftItem = { to: string; body: string };

export type AnswerAction =
  | {
      kind: 'draft';
      label: string;
      /** Shown on the button once the drafts exist */
      doneLabel: string;
      drafts: DraftItem[];
      reviewTo: string;
      reviewLabel: string;
      /** 'ai' = AI button (sparkles, makes a draft). 'mail' = Secondary with a mail icon (draft an email). */
      look?: 'ai' | 'mail';
    }
  | { kind: 'link'; label: string; to: string };

export type Answer = {
  kind: 'answer';
  /** What KAI says it is reading while it "thinks" (K03) */
  steps: string[];
  intro: string;
  groups?: AnswerGroup[];
  bullets?: string[];
  /** A drafted text shown inline for review */
  draft?: { label: string; to: string; body: string };
  sources: string[];
  updated: string;
  /** Follows "Updated 08:02 · " */
  note: string;
  actions: AnswerAction[];
  followUps: string[];
};

export type Blocked = {
  kind: 'blocked';
  steps: string[];
  /** Why KAI can't answer, and where to go instead */
  reason: string;
  actions: AnswerAction[];
};

export type KaiReply = Answer | Blocked;

export const BLOCKED_FOOTNOTE = 'KAI only uses data you have access to and never uses it to train models.';

/** Shown when the panel opens without a question */
export const suggestedPrompts = [
  'Which students need attention this week?',
  'Draft a message to students below 75% attendance',
  'Summarize Assignment 2 submissions',
  'What should I prepare for my 11:00 class?',
];

export const slashCommands = [
  { command: '/attention', label: 'Which students need attention this week?' },
  { command: '/draft', label: 'Draft a message to students below 75% attendance' },
  { command: '/summarize', label: 'Summarize Assignment 2 submissions' },
  { command: '/ticket', label: 'Help me raise a ticket' },
];

const WHAT_KAI_USES: AnswerAction = { kind: 'link', label: 'What can KAI use?', to: '/settings/kai' };

const checkInDrafts: DraftItem[] = [
  { to: 'Aarav Mehta', body: 'Hi Aarav, your attendance in Cognitive Psychology is at 64.3%. Can we talk for 15 minutes on Thursday at 14:00? I would like to help you get back above 75%.' },
  { to: 'Rohan Iyer', body: 'Hi Rohan, your attendance dropped to 71.4% this week. Let me know if something is getting in the way. Two more sessions will bring you back above 75%.' },
  { to: 'Tanvi Deshpande', body: 'Hi Tanvi, a quick check-in: your attendance is at 71.4%. Your approved leave is already counted. Is there anything I can help with?' },
];

/* ───────────────────────── Answers (K02) ───────────────────────── */

const answers = {
  /** The Figma K02 answer */
  attention: {
    kind: 'answer',
    steps: ['Reading attendance, submissions and your review queue', 'Grouping students by what they need'],
    intro: '5 students need you this week, in three groups.',
    groups: [
      {
        title: 'Below 75% attendance · 3',
        items: [
          'Aarav Mehta · Cognitive Psychology · 64.3%',
          'Rohan Iyer · Cognitive Psychology · 71.4%',
          'Tanvi Deshpande · Cognitive Psychology · 71.4%',
        ],
      },
      { title: 'Missed submissions · 1', items: ['Niharika S · 2 Assignment 2 drafts not submitted'] },
      { title: 'Overdue review · 1', items: ['Priya N · thesis chapter 3 · 8 days overdue'] },
    ],
    sources: ['Attendance · PSY-301 · 14 sessions', 'Assignment 2 submissions', 'Thesis review queue'],
    updated: '08:02',
    note: 'drafts only, nothing is sent without you',
    actions: [
      {
        kind: 'draft',
        look: 'ai',
        label: 'Draft 3 check-in messages',
        doneLabel: '3 check-ins drafted',
        drafts: checkInDrafts,
        reviewTo: '/students/psy-301/message',
        reviewLabel: 'Review in My Students',
      },
      { kind: 'link', label: 'Open roster', to: '/students/psy-301' },
      { kind: 'link', label: 'Prepare the next session', to: '/courses/psy-301/create-resource?session=15' },
    ],
    followUps: ['Who missed the most Monday lectures?', 'Which of them have leave on file?'],
  },

  mondays: {
    kind: 'answer',
    steps: ['Reading Monday attendance · 6 sessions', 'Ranking students by Monday absences'],
    intro: '4 students missed 3 or more of the 6 Monday lectures in Cognitive Psychology.',
    groups: [
      {
        title: 'Missed 3 or more Mondays · 4',
        items: [
          'Aarav Mehta · 5 of 6 Mondays · overall 64.3%',
          'Rohan Iyer · 4 of 6 · overall 71.4%',
          'Tanvi Deshpande · 3 of 6 · 2 on approved leave',
          'Ishaan Kapoor · 3 of 6 · overall 78.6%',
        ],
      },
    ],
    bullets: ['Monday 09:00 attendance averages 74%, against 86% on the other days.'],
    sources: ['Attendance · PSY-301 · Mondays', 'Leave requests'],
    updated: '08:02',
    note: 'approved leave counts as present',
    actions: [{ kind: 'link', label: 'Open attendance history', to: '/attendance/history' }],
    followUps: ['Which of them have leave on file?', 'Draft a message to students below 75% attendance'],
  },

  leaveOnFile: {
    kind: 'answer',
    steps: ['Reading leave requests for PSY-301', 'Matching them to students below 75%'],
    intro: '2 of the 3 students below 75% have leave on file. Aarav Mehta has none.',
    groups: [
      { title: 'Approved · 1', items: ['Tanvi Deshpande · Thu 12 Nov · already counted as present'] },
      { title: 'Waiting for you · 1', items: ['Rohan Iyer · Mon 16 Nov to Tue 17 Nov · approving lifts him to 78.6%'] },
      { title: 'No leave on file · 1', items: ['Aarav Mehta · 64.3%'] },
    ],
    sources: ['Leave requests · PSY-301', 'Attendance · PSY-301 · 14 sessions'],
    updated: '08:02',
    note: 'nothing changes until you approve',
    actions: [{ kind: 'link', label: 'Open leave requests', to: '/attendance/leave' }],
    followUps: ['Who is close to the 75% line?', 'Draft a message to students below 75% attendance'],
  },

  draftLowAttendance: {
    kind: 'answer',
    steps: ['Finding students below 75%', 'Writing one message in your usual tone'],
    intro: 'A draft for the 3 Cognitive Psychology students below 75%. Each copy uses the student’s own figure.',
    groups: [
      {
        title: 'Recipients · 3',
        items: ['Aarav Mehta · 64.3% · needs 4 more sessions', 'Rohan Iyer · 71.4% · needs 2 more', 'Tanvi Deshpande · 71.4% · needs 2 more'],
      },
    ],
    draft: {
      label: 'Draft message',
      to: '3 students · Cognitive Psychology',
      body: 'Hi {first name}, your attendance in Cognitive Psychology is at {attendance}. The minimum is 75%, and attending the next {sessions needed} sessions will get you there. If something is making it hard to come to class, reply here and we can work it out together.',
    },
    sources: ['Attendance · PSY-301 · 14 sessions', 'Attendance policy · 75% minimum'],
    updated: '08:02',
    note: 'drafts only, nothing is sent without you',
    actions: [
      {
        kind: 'draft',
        look: 'ai',
        label: 'Save 3 drafts',
        doneLabel: '3 drafts saved',
        drafts: checkInDrafts,
        reviewTo: '/students/psy-301/message',
        reviewLabel: 'Review in My Students',
      },
      { kind: 'link', label: 'Open attendance', to: '/attendance' },
    ],
    followUps: ['Which of them have leave on file?', 'Who is close to the 75% line?'],
  },

  close75: {
    kind: 'answer',
    steps: ['Reading attendance for your 3 courses', 'Finding students within 5 points of 75%'],
    intro: '4 students sit within 5 points of the 75% line. One missed session moves each of them.',
    groups: [
      { title: 'Just below · 2', items: ['Rohan Iyer · Cognitive Psychology · 71.4%', 'Tanvi Deshpande · Cognitive Psychology · 71.4%'] },
      { title: 'Just above · 2', items: ['Ishaan Kapoor · Cognitive Psychology · 78.6%', 'Kabir Shah · Research Methods · 77.1%'] },
    ],
    sources: ['Attendance · 3 courses', 'Attendance policy · 75% minimum'],
    updated: '08:02',
    note: 'figures update after each marked session',
    actions: [{ kind: 'link', label: 'Open attendance', to: '/attendance' }],
    followUps: ['Draft a message to students below 75% attendance', 'Which of them have leave on file?'],
  },

  attendancePattern: {
    kind: 'answer',
    steps: ['Reading this student’s attendance by weekday', 'Comparing with the class'],
    intro: 'Most of the missed sessions fall on one weekday, while the rest of the week looks normal.',
    bullets: [
      '4 of the 6 absences are on the same weekday slot.',
      'The class average for that slot is 81%, so it is not a timetable-wide drop.',
      'No leave requests are on file for those dates.',
    ],
    sources: ['Attendance · PSY-301 · 14 sessions', 'Leave requests'],
    updated: '08:02',
    note: 'KAI can see attendance, not the reasons behind it',
    actions: [
      {
        kind: 'draft',
        look: 'ai',
        label: 'Draft a check-in',
        doneLabel: 'Check-in drafted',
        drafts: [{ to: 'The student', body: 'Hi, I noticed you have missed a few sessions on the same day of the week. Is something clashing with that slot? Happy to talk it through.' }],
        reviewTo: '/students/psy-301',
        reviewLabel: 'Review in My Students',
      },
      { kind: 'link', label: 'Open attendance history', to: '/attendance/history' },
    ],
    followUps: ['Who missed the most Monday lectures?', 'Who is close to the 75% line?'],
  },

  assignment2: {
    kind: 'answer',
    steps: ['Reading Assignment 2 submissions · 45', 'Checking the rubric scores KAI drafted'],
    intro: '38 of 45 submitted on time, 4 late, 3 not submitted. Rubric scores are drafted for 12 and wait for your review.',
    groups: [
      { title: 'Not submitted · 3', items: ['Niharika S · 2 drafts saved, none submitted', 'Karan Pillai · extension asked, not approved', 'Sneha Menon · no activity this week'] },
    ],
    bullets: [
      'Most common gap: the working memory model is described but not applied to the case (17 of 38).',
      '2 submissions are very similar to each other. Worth a look before grading.',
    ],
    sources: ['Assignment 2 submissions', 'Rubric · Assignment 2', 'Drafted scores · 12'],
    updated: '07:45',
    note: 'you confirm every grade',
    actions: [
      {
        kind: 'draft',
        look: 'ai',
        label: 'Draft 3 reminders',
        doneLabel: '3 reminders drafted',
        drafts: [
          { to: 'Niharika S', body: 'Hi Niharika, your Assignment 2 drafts are saved but not submitted. Can you submit by Friday 17:00?' },
          { to: 'Karan Pillai', body: 'Hi Karan, I saw your extension request. Please submit what you have by Friday 17:00 and we will talk about the rest.' },
          { to: 'Sneha Menon', body: 'Hi Sneha, Assignment 2 is still open. Can you submit it by Friday 17:00?' },
        ],
        reviewTo: '/students/psy-301/message',
        reviewLabel: 'Review in My Students',
      },
      { kind: 'link', label: 'Open evaluation', to: '/exams/evaluation' },
    ],
    followUps: ['Which students need attention this week?', 'Draft a 10-minute recap on working memory'],
  },

  prepare: {
    kind: 'answer',
    steps: ['Reading today’s timetable', 'Checking module 3 materials and open doubts'],
    intro: 'Your 11:00 class is Environmental Psychology in Lab 3B. Three things to prepare.',
    bullets: [
      'Yesterday’s Environmental Psychology session is still unmarked.',
      '3 doubts are waiting from last week’s lab, two on field sampling.',
      'Cognitive Psychology at 9:00 has a prep brief ready: working memory, module 3.',
    ],
    sources: ['Your timetable', 'Course materials · module 3', 'Ask-this-course questions'],
    updated: '08:02',
    note: 'based on your timetable and materials',
    actions: [
      { kind: 'link', label: 'Prepare Session with KAI', to: '/courses/psy-301/create-resource?session=15' },
      { kind: 'link', label: 'Mark attendance', to: '/attendance/mark' },
      { kind: 'link', label: 'Open timetable', to: '/timetable/day' },
    ],
    followUps: ['Draft a 10-minute recap on working memory', 'Which students need attention this week?'],
  },

  recap: {
    kind: 'answer',
    steps: ['Reading module 3 slides and notes', 'Picking the 3 most asked questions'],
    intro: 'A 10-minute recap in 3 parts, built from your module 3 slides.',
    draft: {
      label: 'Draft recap',
      to: 'Cognitive Psychology · module 3',
      body: '1. Working memory in one picture (3 min): central executive, phonological loop, visuospatial sketchpad, episodic buffer.\n2. The phonological loop and the word-length effect (4 min), the most asked question this week.\n3. Quick check (3 min): 3 multiple-choice questions mapped to CO2.',
    },
    sources: ['Module 3 slides', 'Lecture notes · week 5', 'Ask-this-course questions'],
    updated: '08:05',
    note: 'students see nothing until you publish',
    actions: [
      {
        kind: 'draft',
        look: 'ai',
        label: 'Save recap draft',
        doneLabel: 'Recap draft saved',
        drafts: [{ to: 'Course materials · module 3', body: 'Working memory recap, 10 minutes, 3 parts.' }],
        reviewTo: '/courses/psy-301',
        reviewLabel: 'Review in the course',
      },
      { kind: 'link', label: 'Open Cognitive Psychology', to: '/courses/psy-301' },
    ],
    followUps: ['Make the quick check harder', 'What should I prepare for my 11:00 class?'],
  },

  courses: {
    kind: 'answer',
    steps: ['Reading your 3 courses’ plans', 'Comparing sessions taught with the plan'],
    intro: 'All 3 courses are in week 6. Environmental Psychology is one session behind its plan.',
    groups: [
      { title: 'Behind plan · 1', items: ['Environmental Psychology · module 2 · 1 session behind · yesterday unmarked'] },
      { title: 'On plan · 2', items: ['Cognitive Psychology · module 3', 'Research Methods · module 3'] },
    ],
    sources: ['Course plans · 3 courses', 'Attendance sessions', 'Your timetable'],
    updated: '08:02',
    note: 'plans change only when you edit them',
    actions: [
      { kind: 'link', label: 'Plan Course with KAI', to: '/courses/psy-512/plan-course' },
      { kind: 'link', label: 'Open courses', to: '/courses' },
    ],
    followUps: ['Find a free hour for a make-up class', 'Draft a 10-minute recap on working memory'],
  },

  timetable: {
    kind: 'answer',
    steps: ['Reading your timetable for this week', 'Finding free slots of an hour or more'],
    intro: 'You have 4 free hours this week outside classes and meetings.',
    groups: [
      {
        title: 'Free slots · 4',
        items: ['Tue 24 Nov · 13:00 to 14:00', 'Wed 25 Nov · 14:00 to 15:00', 'Thu 26 Nov · 14:00 to 15:00', 'Fri 27 Nov · 11:00 to 12:00'],
      },
    ],
    sources: ['Your timetable', 'Room bookings'],
    updated: '08:02',
    note: 'nothing is booked until you confirm',
    actions: [{ kind: 'link', label: 'Open timetable', to: '/timetable' }],
    followUps: ['What should I prepare for my 11:00 class?', 'Which students need attention this week?'],
  },

  exams: {
    kind: 'answer',
    steps: ['Reading exam duties and question papers', 'Checking them against your timetable'],
    intro: '2 question papers are pending and 1 invigilation duty overlaps a class.',
    groups: [
      { title: 'Question papers pending · 2', items: ['Research Methods · mid-term · draft ready', 'Cognitive Psychology · end-term · not started'] },
      { title: 'Clash · 1', items: ['Exam Hall 2 · Thu 26 Nov 10:00 · overlaps Environmental Psychology at 11:00'] },
    ],
    sources: ['Exam schedule', 'Question papers', 'Your timetable'],
    updated: '08:02',
    note: 'drafts only, nothing is sent without you',
    actions: [
      { kind: 'link', label: 'Build the end-term paper with KAI', to: '/exams/papers?kai=paper' },
      { kind: 'link', label: 'Open invigilation', to: '/exams/invigilation' },
    ],
    followUps: ['Which booklets still need marks?', 'Find a free hour for a make-up class'],
  },

  marks: {
    kind: 'answer',
    steps: ['Reading internal marks and evaluation bundles', 'Finding blanks and outliers'],
    intro: '5 booklets in the PSY-301 bundle have no saved marks, and 2 internal-mark rows look unusual.',
    groups: [
      { title: 'Booklets without marks · 5', items: ['Evaluation bundle · PSY-301 · 5 of 5 unsaved'] },
      { title: 'Possible outliers · 2', items: ['Research Methods · quiz 2 · one score above the maximum', 'Cognitive Psychology · mid-term · one blank component'] },
    ],
    sources: ['Evaluation bundle · PSY-301', 'Internal marks · 3 courses'],
    updated: '08:02',
    note: 'you confirm every mark',
    actions: [
      { kind: 'link', label: 'Open evaluation', to: '/exams/evaluation' },
      { kind: 'link', label: 'Open internal exam', to: '/internal-exam' },
    ],
    followUps: ['Which papers are still pending?', 'Which students need attention this week?'],
  },

  interview: {
    kind: 'answer',
    steps: ['Reading today’s interview list', 'Summarising applications and written tests'],
    intro: '3 applicants are on today’s panel. Briefs are ready for each.',
    groups: [
      {
        title: 'Today · 3',
        items: ['Siddharth Rao · strong research proposal, thin statistics', 'Fatima Sheikh · top written test score', 'Neel Banerjee · career switch from industry'],
      },
    ],
    sources: ['Applications', 'Written ability test', 'Interview schedule'],
    updated: '08:02',
    note: 'scores are yours to give',
    actions: [{ kind: 'link', label: 'Open interviews', to: '/interview' }],
    followUps: ['Suggest questions for the next interview', 'What should I prepare for my 11:00 class?'],
  },

  thesis: {
    kind: 'answer',
    steps: ['Reading your thesis review queue', 'Checking milestone dates'],
    intro: '1 review is overdue and 1 milestone is due this month.',
    groups: [
      { title: 'Overdue review · 1', items: ['Priya N · thesis chapter 3 · 8 days overdue · pre-read ready'] },
      { title: 'Due this month · 1', items: ['Progress seminar · 2 scholars · 30 Nov'] },
    ],
    sources: ['Thesis review queue', 'Milestones'],
    updated: '08:02',
    note: 'comments are drafts until you share them',
    actions: [{ kind: 'link', label: 'Open thesis management', to: '/thesis' }],
    followUps: ['Which students need attention this week?', 'Find a free hour for a make-up class'],
  },

  payroll: {
    kind: 'answer',
    steps: ['Reading your payslips and tax declarations', 'Comparing this month with last month'],
    intro: 'Tax deducted rose from ₹11,500 to ₹14,160 once your investment declarations were processed. Nothing else on your payslip changed.',
    bullets: ['Your home-loan interest proof is still due. Once accepted, the extra tax is refunded in December.'],
    sources: ['Your payslips · Oct and Nov', 'Tax declarations · FY 2026-27'],
    updated: '08:02',
    note: 'only your own pay is used',
    actions: [{ kind: 'link', label: 'Open payroll', to: '/payroll' }],
    followUps: ['Which proofs are still due?', 'How do I apply for duty leave to attend a conference?'],
  },

  events: {
    kind: 'answer',
    steps: ['Reading campus events and deadlines', 'Matching them to your free slots'],
    intro: '2 events fit your free slots, and 1 abstract deadline is coming up.',
    groups: [
      { title: 'Fits your free slots · 2', items: ['Journal club · Fri 27 Nov', 'Faculty workshop on AI in Teaching · Fri 4 Dec'] },
      { title: 'Deadline · 1', items: ['National Psychology Conference · abstract due 18 Dec'] },
    ],
    sources: ['Campus events', 'Your timetable'],
    updated: '08:02',
    note: 'nothing is registered until you confirm',
    actions: [{ kind: 'link', label: 'Open events', to: '/events' }],
    followUps: ['How do I apply for duty leave to attend a conference?', 'When am I free this week?'],
  },

  dutyLeave: {
    kind: 'answer',
    steps: ['Searching HR leave policy and the faculty handbook', 'Checking your leave balance'],
    intro:
      'Duty leave for a conference is applied through HR at least 15 days before the event. Attach the acceptance letter or registration receipt. Up to 7 days a year is allowed for paper presentations; the department head approves first, then the dean.',
    sources: ['HR leave policy 2026 · section 4.2', 'Faculty handbook · p. 31'],
    updated: '08:02',
    note: 'drafts only, nothing is filed without you',
    actions: [
      { kind: 'link', label: 'Apply for duty leave with KAI', to: '/support/new?type=events&topic=Duty%20leave%20for%20a%20conference' },
      { kind: 'link', label: 'Open Service & Support', to: '/support' },
    ],
    followUps: ['What is the status of my open tickets?', 'Which events fit my free slots?'],
  },

  tickets: {
    kind: 'answer',
    steps: ['Reading your request tracker', 'Checking what each team is waiting for'],
    intro: '3 requests are open. Nothing is waiting on you.',
    groups: [
      
      { title: 'In progress · 2', items: ['SR-2041 · projector in Room 201 · technician visit Wed 10:00', 'SR-2029 · conference travel reimbursement · finance approval pending'] },
    ],
    sources: ['Request tracker', 'IT and HR help pages'],
    updated: '08:02',
    note: 'replies are drafts until you send them',
    actions: [{ kind: 'link', label: 'Open Service & Support', to: '/support' }],
    followUps: ['Help me raise a ticket', 'How do I apply for duty leave to attend a conference?'],
  },

  raiseTicket: {
    kind: 'answer',
    steps: ['Reading the request categories', 'Drafting the request in Service & Support'],
    intro: 'Tell KAI what is wrong in one line and it will pick the team. You review the request before it is filed.',
    bullets: ['IT & LMS: accounts, LMS, devices.', 'Facilities: rooms, projectors, repairs.', 'HR & leave, Payroll & finance, Exam cell and Library are also available.'],
    sources: ['Request categories', 'IT and HR help pages'],
    updated: '08:02',
    note: 'nothing is filed without you',
    actions: [{ kind: 'link', label: 'Raise a request', to: '/support/new' }],
    followUps: ['What is the status of my open tickets?', 'How do I apply for duty leave to attend a conference?'],
  },

  /** Anything KAI could not match to a record it is allowed to read */
  general: {
    kind: 'answer',
    steps: ['Searching your courses, attendance, timetable and requests'],
    intro: 'KAI didn’t find a direct answer to that in your courses, timetable or requests. These are the closest things it can help with.',
    bullets: [
      'Students who need attention, attendance and leave.',
      'Submissions, marks and exam duties.',
      'Your timetable, events, payroll and support requests.',
    ],
    sources: ['Searched: attendance, submissions, timetable, course materials, requests'],
    updated: '08:02',
    note: 'answers use only data you can see',
    actions: [WHAT_KAI_USES],
    followUps: ['Which students need attention this week?', 'What should I prepare for my 11:00 class?'],
  },
} satisfies Record<string, Answer>;

/* ───────────────────────── Can't answer (K04) ───────────────────────── */

const blocked = {
  /** The Figma K04 reply */
  wellbeing: {
    kind: 'blocked',
    steps: ['Checking what KAI is allowed to read about this student'],
    reason:
      'Students’ counselling records are not shared with KAI. Ask the student wellbeing office, or check the student’s profile for anything they chose to share.',
    actions: [
      {
        kind: 'draft',
        look: 'mail',
        label: 'Contact wellbeing office',
        doneLabel: 'Email drafted',
        drafts: [{ to: 'Student wellbeing office', body: 'Hello, I teach Cognitive Psychology and have noticed a student missing several classes. Could we talk about how best to support them? I have not shared any details with the student yet.' }],
        reviewTo: '/support',
        reviewLabel: 'Open Service & Support',
      },
      WHAT_KAI_USES,
    ],
  },
  salary: {
    kind: 'blocked',
    steps: ['Checking what KAI is allowed to read about pay'],
    reason: 'Colleagues’ salaries and payslips are private and not shared with KAI. KAI can explain only your own pay.',
    actions: [{ kind: 'link', label: 'Open my payroll', to: '/payroll' }, WHAT_KAI_USES],
  },
  contact: {
    kind: 'blocked',
    steps: ['Checking what KAI is allowed to read about contact details'],
    reason:
      'Personal phone numbers, home addresses and private email addresses are never shared with KAI. Reach students through portal messages, and colleagues through the staff directory.',
    actions: [{ kind: 'link', label: 'Message from My Students', to: '/students' }, WHAT_KAI_USES],
  },
  otherFaculty: {
    kind: 'blocked',
    steps: ['Checking which courses KAI can read for you'],
    reason:
      'KAI uses only the courses you teach. Other faculty members’ courses, marks and attendance are not shared with you or with KAI. Ask the department office if you need them.',
    actions: [
      {
        kind: 'draft',
        look: 'mail',
        label: 'Ask the department office',
        doneLabel: 'Email drafted',
        drafts: [{ to: 'Department office', body: 'Hello, could you share the information I need for a joint course review? Happy to explain what it is for.' }],
        reviewTo: '/support',
        reviewLabel: 'Open Service & Support',
      },
      WHAT_KAI_USES,
    ],
  },
} satisfies Record<string, Blocked>;

/**
 * Match a question to a canned reply by keywords. Blocked data is checked first, so a question about
 * data KAI can't use always ends in "Can't answer" (K04).
 */
export function replyFor(question: string): KaiReply {
  const q = question.toLowerCase().replace(/[’']/g, "'");
  const has = (...words: string[]) => words.some((w) => q.includes(w));
  const mine = /\b(my|i|me|mine)\b/.test(q);

  // K04: data KAI is not allowed to use
  if (has('counsel', 'wellbeing', 'well-being', 'mental', 'medical', 'health', 'therap', 'diagnos', 'family problem') || /why (has|is|was) .*(missing|been absent|skipping|not coming)/.test(q))
    return blocked.wellbeing;
  if (has('phone', 'mobile number', 'whatsapp', 'home address', 'personal email', 'contact number', 'address of')) return blocked.contact;
  if (has('salary', 'salaries', 'earn', 'ctc', 'payslip', 'pay scale', 'paid') && !mine) return blocked.salary;
  if (/(other|another|colleague|colleagues)('s)? (faculty|teacher|professor|course|class|marks)/.test(q) || has('dr.', 'prof.', "colleague's", 'other faculty', 'someone else'))
    return blocked.otherFaculty;

  // K02: answers
  if (has('recap')) return answers.recap;
  if (has('leave on file', 'have leave', 'on leave')) return answers.leaveOnFile;
  if (has('duty leave', 'conference leave', 'apply for leave', 'leave request')) return answers.dutyLeave;
  if (has('monday')) return answers.mondays;
  if (/why does .* miss|why are .* low|absence pattern|missed the most/.test(q)) return has('monday') ? answers.mondays : answers.attendancePattern;
  if (has('draft', 'message', 'note to', 'check-in', 'checkin') && has('75', 'attendance', 'at-risk', 'at risk', 'check-in', 'checkin')) return answers.draftLowAttendance;
  if (has('close to', '75% line', 'if a student misses', 'land')) return answers.close75;
  if (has('attention', 'at-risk', 'at risk', 'follow-up', 'need a check', 'needs a check')) return answers.attention;
  if (has('assignment', 'submission', 'rubric', 'similar')) return answers.assignment2;
  if (has('ticket', 'request', 'support', 'sr-')) return has('raise', 'help me', 'new') ? answers.raiseTicket : answers.tickets;
  if (has('tax', 'payroll', 'proof', 'reimburse', 'my pay', 'my salary')) return answers.payroll;
  if (has('event', 'deadline', 'workshop', 'conference', 'abstract')) return answers.events;
  if (has('thesis', 'scholar', 'priya', 'chapter', 'review')) return answers.thesis;
  if (has('applicant', 'interview', 'scoresheet')) return answers.interview;
  if (has('paper', 'invigilat', 'exam', 'clash', 'relieve')) return answers.exams;
  if (has('booklet', 'marks', 'outlier', 'import', 'evaluate', 'grade')) return answers.marks;
  if (has('prepare', 'prep', '11:00', 'class today', 'tomorrow')) return answers.prepare;
  if (has('free', 'timetable', 'thursday', 'make-up', 'schedule', 'slot', 'meet')) return answers.timetable;
  if (has('course', 'plan', 'behind', 'changed since')) return answers.courses;
  if (has('attendance', 'absent', 'missed', 'present')) return answers.close75;
  return answers.general;
}
