/**
 * SAMPLE DATA for F09 Thesis Management (Figma 88:5959). Not real records.
 * Designed from the system (not in the HTML prototype); confirm with the product team.
 */
import type { BadgeTone } from '@/components/primitives';

export type Stage = 'Literature review' | 'Data collection' | 'Analysis' | 'Writing up';
export const stages: Stage[] = ['Literature review', 'Data collection', 'Analysis', 'Writing up'];

export type Scholar = {
  id: string;
  name: string;
  initials: string;
  topic: string;
  stage: Stage;
  /** 0–100 */
  progress: number;
  /** Last supervision meeting, "10 Nov" */
  lastMeeting: string;
  /** Days since 1 Nov, for sorting the last meeting */
  lastMeetingDay: number;
  status: { label: string; tone: BadgeTone };
};

export const scholars: Scholar[] = [
  {
    id: 's1',
    name: 'Priya N',
    initials: 'PN',
    topic: 'Working memory load in bilingual adolescents',
    stage: 'Data collection',
    progress: 55,
    lastMeeting: '10 Nov',
    lastMeetingDay: 10,
    status: { label: 'Review overdue', tone: 'danger' },
  },
  {
    id: 's2',
    name: 'Rahul Menon',
    initials: 'RM',
    topic: 'Sleep quality and exam performance',
    stage: 'Analysis',
    progress: 72,
    lastMeeting: '18 Nov',
    lastMeetingDay: 18,
    status: { label: 'On track', tone: 'success' },
  },
  {
    id: 's3',
    name: 'Sneha Kulkarni',
    initials: 'SK',
    topic: 'Digital wellbeing in first-year students',
    stage: 'Literature review',
    progress: 30,
    lastMeeting: '21 Nov',
    lastMeetingDay: 21,
    status: { label: 'Chapter submitted', tone: 'info' },
  },
  {
    id: 's4',
    name: 'Arvind Rao',
    initials: 'AR',
    topic: 'Stress appraisal among nursing students',
    stage: 'Writing up',
    progress: 88,
    lastMeeting: '2 Nov',
    lastMeetingDay: 2,
    status: { label: 'No meeting in 3 weeks', tone: 'warning' },
  },
];

export type DraftComment = {
  id: string;
  /** Where the margin comment sits in the chapter, "§3.2 · Sample size" */
  anchor: string;
  /** Warning = an issue KAI flagged in the chapter text; neutral = a suggestion */
  tone?: 'warning' | 'neutral';
  text: string;
};

/** F09.1 chapter pre-read (Figma 102:13982): an excerpt of the chapter with KAI-flagged passages */
export type ChapterExcerpt = {
  /** "Chapter 3 · Methods" */
  title: string;
  /** "Priya N · PhD Psychology · submitted 16 Nov · 42 pages · review 8 days overdue" */
  subtitle: string;
  sections: { heading: string; blocks: { text: string; flagged?: boolean }[] }[];
};

export type ThesisReview = {
  id: string;
  scholarId: string;
  name: string;
  initials: string;
  /** "PhD Psychology · Chapter 3 · Methods" */
  meta: string;
  /** "Submitted 16 Nov · 42 pages" */
  submitted: string;
  /** "Chapter 3" */
  short: string;
  due: { label: string; tone: BadgeTone };
  overdue: boolean;
  /** Label of the row button in the review queue */
  openLabel: string;
  /** KAI insight in the right column */
  insight: { source: string; title: string; body: string };
  /** Pre-read panel */
  summary: string;
  strengths: string[];
  needsWork: string[];
  comments: DraftComment[];
  /** What KAI adds on "Draft an overall comment" */
  overall: string;
  chapter: ChapterExcerpt;
};

export const reviews: ThesisReview[] = [
  {
    id: 'r1',
    scholarId: 's1',
    name: 'Priya N',
    initials: 'PN',
    meta: 'PhD Psychology · Chapter 3 · Methods',
    submitted: 'Submitted 16 Nov · 42 pages',
    short: 'Chapter 3',
    due: { label: 'Overdue', tone: 'danger' },
    overdue: true,
    openLabel: 'Open pre-read',
    insight: {
      source: 'from the submitted chapter and her approved proposal',
      title: 'Pre-read for Priya N · Chapter 3',
      body: 'The sampling plan says 120 participants but the power analysis supports 96. Two measures lack reliability figures. KAI drafted 6 margin comments for you to edit; nothing is shared with Priya until you send.',
    },
    summary:
      'A mixed-methods design with a survey of bilingual adolescents and 12 follow-up interviews. The design is clear, but the sample size does not match the power analysis and two of the four measures report no reliability figures.',
    strengths: ['Research questions map cleanly to each method', 'Ethics approval and consent forms are documented'],
    needsWork: [
      'Sampling plan says 120 participants; the power analysis supports 96 (p.11)',
      'No reliability figures for 2 of 4 measures (p.14)',
      'Interview analysis steps are not described (p.27)',
    ],
    comments: [
      { id: 'c1', anchor: '§3.2 · Sample size', tone: 'warning', text: 'Sampling plan says 120 but the power analysis supports 96. Explain the extra 24, for example expected attrition.' },
      { id: 'c2', anchor: '§3.3 · Measures', tone: 'warning', text: 'Two adapted measures have no reliability figures. Add pilot Cronbach’s alpha or cite validation in a similar group.' },
      { id: 'c3', anchor: '§3.2 · Recruitment', text: 'Say how schools were chosen within each type so the stratification is reproducible.' },
      { id: 'c4', anchor: '§3.4 · Procedure', text: 'Good detail on the school visits. Add how long each session took so the load is clear.' },
      { id: 'c5', anchor: '§3.6 · Analysis', text: 'Walk the reader through your thematic analysis steps. Braun and Clarke’s six phases would work well here.' },
      { id: 'c6', anchor: 'References', text: 'Sharma (2021) and Iyer (2019) are cited but missing from the reference list.' },
    ],
    overall:
      'A solid methods chapter. Fix the sample size and the two reliability figures first; the analysis section can follow in the next version.',
    chapter: {
      title: 'Chapter 3 · Methods',
      subtitle: 'Priya N · PhD Psychology · submitted 16 Nov · 42 pages · review 8 days overdue',
      sections: [
        {
          heading: '3.2 Participants and sampling',
          blocks: [
            { text: 'A total of 120 bilingual adolescents aged 13 to 16 will be recruited from four schools in Bengaluru using stratified random sampling by school type.' },
            { text: 'The a priori power analysis (α = .05, power = .80, f = 0.15) indicates a minimum sample of 96.', flagged: true },
            { text: 'Working memory will be measured with the Automated Operation Span task and a digit-span task, administered in both languages.' },
          ],
        },
        {
          heading: '3.3 Measures',
          blocks: [{ text: 'The Language Dominance Scale and the classroom load questionnaire will be adapted for this population.', flagged: true }],
        },
      ],
    },
  },
  {
    id: 'r2',
    scholarId: 's3',
    name: 'Sneha Kulkarni',
    initials: 'SK',
    meta: 'PhD Psychology · Chapter 2 · Literature review',
    submitted: 'Submitted 21 Nov · 35 pages',
    short: 'Chapter 2',
    due: { label: 'Due 5 Dec', tone: 'warning' },
    overdue: false,
    openLabel: 'Open chapter',
    insight: {
      source: 'from the submitted chapter and her approved proposal',
      title: 'Pre-read for Sneha Kulkarni · Chapter 2',
      body: 'The review covers 64 studies grouped by platform. Sections 2.4 and 2.5 overlap and the research gap comes late. KAI drafted 4 margin comments for you to edit; nothing is shared with Sneha until you send.',
    },
    summary:
      'A wide review of digital wellbeing research in first-year students, grouped by platform. The synthesis is strong, but two sections overlap and the gap statement only appears on the last page.',
    strengths: ['Clear inclusion criteria for the 64 studies', 'Good synthesis table in section 2.3'],
    needsWork: ['Sections 2.4 and 2.5 cover the same studies (p.19)', 'Research gap appears only on p.34', '5 sources are older than 2015'],
    comments: [
      { id: 'c1', anchor: '§2.4 · Overlap', tone: 'warning', text: 'Sections 2.4 and 2.5 discuss the same studies. Consider merging them under one heading.' },
      { id: 'c2', anchor: '§2.3 · Table 2.2', text: 'Add the sample size column so readers can weigh each study.' },
      { id: 'c3', anchor: '§2.6 · Recency', text: 'Can you add two or three studies from 2023 or later? The field moves quickly.' },
      { id: 'c4', anchor: '§2.7 · Summary', tone: 'warning', text: 'Bring the research gap forward to the chapter introduction so the reader knows where you are heading.' },
    ],
    overall: 'A well-organised review. Merging 2.4 and 2.5 and stating the gap early will make the argument much sharper.',
    chapter: {
      title: 'Chapter 2 · Literature review',
      subtitle: 'Sneha Kulkarni · PhD Psychology · submitted 21 Nov · 35 pages · review due 5 Dec',
      sections: [
        {
          heading: '2.4 Social media use and sleep',
          blocks: [
            { text: 'Eighteen studies link evening social media use with shorter sleep in first-year students, most of them cross-sectional surveys.' },
            { text: 'Studies in this group also report lower wellbeing scores, which section 2.5 discusses again for the same samples.', flagged: true },
          ],
        },
        {
          heading: '2.7 Summary',
          blocks: [
            { text: 'Across platforms, the evidence points to time of use rather than total time as the stronger predictor.' },
            { text: 'Few studies follow students across the first year, which is the gap this thesis addresses.', flagged: true },
          ],
        },
      ],
    },
  },
];

export type Milestone = { id: string; date: string; scholar: string; title: string };

export const milestones: Milestone[] = [
  { id: 'm1', date: '30 Nov', scholar: 'Rahul Menon', title: 'Progress seminar · Seminar Room 2' },
  { id: 'm2', date: '5 Dec', scholar: 'Sneha Kulkarni', title: 'Chapter 2 feedback due' },
  { id: 'm3', date: '12 Dec', scholar: 'Arvind Rao', title: 'Pre-submission review' },
  { id: 'm4', date: '15 Jan', scholar: 'Priya N', title: 'Doctoral committee meeting' },
];

export type MeetingNote = { id: string; who: string; date: string; text: string };

export const meetingNotes: MeetingNote[] = [
  { id: 'n1', who: 'Rahul Menon', date: '18 Nov', text: 'Agreed to rerun the regression with sleep latency as a covariate. Draft results section by 30 Nov.' },
  { id: 'n2', who: 'Sneha Kulkarni', date: '21 Nov', text: 'Walked through the chapter 2 structure. Sneha will send the revised outline after feedback.' },
  { id: 'n3', who: 'Priya N', date: '10 Nov', text: 'Data collection at 2 of 3 schools is done. Third school visit planned for the first week of December.' },
];

/** The meeting nudge for the scholar without a recent meeting */
export const meetingNudge = {
  scholarId: 's4',
  name: 'Arvind Rao',
  text: 'Arvind Rao has not had a supervision meeting in 3 weeks. KAI can suggest a slot from your free hours.',
  source: 'from meeting notes and your timetable',
  /** Free slots KAI suggests in turn */
  slots: ['Thu 26 Nov · 15:00 to 15:30', 'Fri 27 Nov · 11:30 to 12:00', 'Mon 30 Nov · 16:00 to 16:30'],
};
