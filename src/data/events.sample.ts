/**
 * SAMPLE DATA for F11 Events (Figma 88:6910). Not real records.
 * Events is not in the faculty HTML prototype. Its events reuse the Home "Campus updates" and
 * "For you right now" items (src/data/home.sample.ts), so titles, dates and wording match Home,
 * with dates set around the sample today (Tue 24 Nov 2026) and 24-hour times.
 */

export type EventType = 'conference' | 'workshop' | 'journal' | 'mentoring' | 'campus' | 'meeting' | 'research';

export const eventTypeLabel: Record<EventType, string> = {
  conference: 'Conference',
  workshop: 'Workshop',
  journal: 'Journal club',
  mentoring: 'Mentoring',
  campus: 'Campus',
  meeting: 'Department',
  research: 'Research',
};

/** What the card button does, and what the event says once the faculty member has acted (kept locally). */
export type EventAction = { label: string; done: string; undo: string };

export type FacultyEvent = {
  id: string;
  type: EventType;
  title: string;
  /** Date line next to the calendar icon */
  when: string;
  /** Second line, same wording as Home */
  meta: string;
  /** Date tile in "My registrations" */
  tile: { month: string; day: string };
  /** Row meta in "My registrations" */
  registrationMeta: string;
  /** KAI "why it's for you" note. Only on events picked for this faculty member. */
  why?: string;
  forYou?: boolean;
  featured?: boolean;
  action: EventAction;
  /** F11.1 Register dialog (Figma 101:15258). Events without it register in one click. */
  register?: RegisterForm;
};

/** What the Register dialog asks for. The first role is the default. */
export type RegisterForm = {
  description: string;
  roles: string[];
  /** Roles that need an abstract */
  abstractFor?: string[];
  options: { id: 'leave' | 'calendar' | 'scholars'; label: string; on: boolean }[];
};

/** Source line for the short "why" notes on event cards */
export const whySource = 'from your courses, supervision and publications';

export const events: FacultyEvent[] = [
  {
    id: 'npc',
    type: 'conference',
    title: 'National Psychology Conference',
    when: '14–16 Jan · IIT Bombay',
    meta: 'Three days of papers, symposia and workshops across cognitive, clinical and social psychology. Abstract due 18 Dec.',
    tile: { month: 'Jan', day: '14' },
    registrationMeta: 'IIT Bombay · 14–16 Jan',
    why: 'Why it’s for you: there is a full track on working memory, your Cognitive Psychology module and Priya N’s thesis topic. Your 2025 paper on attention load fits the poster call.',
    forYou: true,
    featured: true,
    action: { label: 'Register', done: 'Registered', undo: 'Cancel registration' },
    register: {
      description: 'IIT Bombay · 14–16 Jan. Duty leave is requested separately through HR.',
      roles: ['Presenter · poster', 'Presenter · paper', 'Attendee'],
      abstractFor: ['Presenter · poster', 'Presenter · paper'],
      options: [
        { id: 'leave', label: 'Open the duty leave form for 14–16 Jan', on: true },
        { id: 'calendar', label: 'Add to my calendar', on: true },
        { id: 'scholars', label: 'Tell my PhD scholars about this event', on: false },
      ],
    },
  },
  {
    id: 'fdp',
    type: 'workshop',
    title: 'Faculty workshop on AI in Teaching',
    when: 'Fri 4 Dec · Seminar Hall',
    meta: 'Open to all departments · Register by 2 Dec',
    tile: { month: 'Dec', day: '4' },
    registrationMeta: 'Seminar Hall · 10:00 to 13:00',
    why: 'Matches your interest in KAI drafting tools',
    forYou: true,
    action: { label: 'Register', done: 'Registered', undo: 'Cancel registration' },
    register: {
      description: 'Seminar Hall · Fri 4 Dec, 10:00 to 13:00. Registration closes 2 Dec.',
      roles: ['Participant', 'Session facilitator'],
      options: [
        { id: 'calendar', label: 'Add to my calendar', on: true },
        { id: 'scholars', label: 'Tell my PhD scholars about this event', on: false },
      ],
    },
  },
  {
    id: 'journal',
    type: 'journal',
    title: 'Journal club this Friday',
    when: 'Fri 27 Nov · 16:00 · Dept library',
    meta: 'New paper on memory and sleep',
    tile: { month: 'Nov', day: '27' },
    registrationMeta: 'Dept library · 16:00',
    why: 'Rahul Menon’s thesis is on sleep quality',
    forYou: true,
    action: { label: 'Join', done: 'Joined', undo: 'Leave' },
  },
  {
    id: 'mentor',
    type: 'mentoring',
    title: 'Mentor a startup at incubator',
    when: 'Ongoing · Incubator',
    meta: '3 student teams need a faculty mentor',
    tile: { month: 'Ongoing', day: '' },
    registrationMeta: 'Incubator · 3 student teams',
    why: 'One team is building a wellbeing app',
    forYou: true,
    action: { label: 'Mentor', done: 'Interest sent', undo: 'Withdraw' },
  },
  {
    id: 'convocation',
    type: 'campus',
    title: 'Convocation rehearsal on 10 Dec',
    when: 'Thu 10 Dec · 09:00 · Main ground',
    meta: 'Faculty arrival 09:00 · Robes from dept office',
    tile: { month: 'Dec', day: '10' },
    registrationMeta: 'Main ground · 09:00',
    forYou: true,
    action: { label: 'Add to calendar', done: 'In calendar', undo: 'Remove' },
  },
  {
    id: 'dept',
    type: 'meeting',
    title: 'Department review meeting',
    when: 'Mon 30 Nov · 16:00 · Conf Room A',
    meta: 'Curriculum and outcomes · Conf Room A, 16:00',
    tile: { month: 'Nov', day: '30' },
    registrationMeta: 'Conf Room A · 16:00',
    action: { label: 'Add to calendar', done: 'In calendar', undo: 'Remove' },
  },
  {
    id: 'grant',
    type: 'research',
    title: 'Internal research grant · Round 2',
    when: 'Open till 12 Dec · Research office',
    meta: 'Up to ₹2L · proposals open till 12 Dec',
    tile: { month: 'Dec', day: '12' },
    registrationMeta: 'Research office · proposal due 12 Dec',
    action: { label: 'Apply', done: 'Application started', undo: 'Withdraw' },
  },
];

/** Events the faculty member has already acted on (Figma: "Registered · 1"). */
export const initiallyRegistered = ['fdp'];

export const deadlines = [
  { id: 'd1', label: 'Workshop registration closes', date: '2 Dec' },
  { id: 'd3', label: 'Research grant proposals', date: '12 Dec' },
  { id: 'd2', label: 'Conference abstract due', date: '18 Dec' },
];

export const abstractInsight = {
  title: 'Abstract draft for the National Psychology Conference',
  body: 'KAI drafted a 250-word abstract from your 2025 attention-load paper, in the conference’s required format. Review and edit it before you submit; nothing is sent from here.',
  source: 'from your publication and the call for papers',
};

export const abstractSteps = [
  'Reading your 2025 paper on attention load',
  'Checking the call for papers and poster format',
  'Drafting a 250-word abstract',
];

export const abstractDraft = `Title: Attention load and working-memory capacity in undergraduate learners

Background. Cognitive load theory predicts that tasks with high attentional demand reduce the capacity available for working-memory maintenance, yet classroom evidence remains limited.

Method. 142 undergraduate psychology students completed a dual-task paradigm in which a visual search task (low, medium and high load) ran alongside a verbal span task. Accuracy and response times were recorded across three sessions held two weeks apart, and participants reported their sleep duration and perceived effort before each session.

Results. Verbal span fell by 18% from low to high load (p < .01), with the steepest drop between medium and high load. Response times rose in step with load, and errors clustered in the final third of each block. Students who reported more sleep the previous night showed a smaller decline, while self-reported effort did not predict span.

Conclusion. Attention load sets a practical ceiling on what students can hold in mind during lectures. Short recaps and reduced visual clutter during new material may protect working memory. Implications for lecture design, for assessment timing and for the role of the episodic buffer in Baddeley’s model are discussed, along with limits of a single-institution sample and next steps for a classroom field study across two semesters.

Keywords: attention load, working memory, dual task, cognitive load, teaching`;

export const abstractDraftSource = 'Drafted by KAI from your 2025 attention-load paper and the conference call for papers · 250-word limit';

/** Scholars the conference can be shared with (from Thesis Management). */
export const scholars = [
  { id: 's1', name: 'Priya N', meta: 'MA · working memory' },
  { id: 's2', name: 'Vikram K', meta: 'PhD · attention and learning' },
  { id: 's3', name: 'Rahul Menon', meta: 'PhD · sleep quality' },
];

export const eventsPrompts = [
  'Which events fit my research?',
  { label: 'Draft an abstract for the conference', kind: 'draft' as const },
  'What is on this week?',
];
