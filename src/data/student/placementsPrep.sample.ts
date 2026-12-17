import type { BadgeTone } from '@/components/primitives';
import type { IconName } from '@/components/Icon';

/* SAMPLE data · Student › Placements › Prepare (Ken42: Resume, Resource Library, Career Events, Career Mentorship). */

/* ── Resumes ── */
export type ResumeStatus = 'review' | 'approved' | 'reviewed' | 'draft';
export const RESUME_STATUS: Record<ResumeStatus, { label: string; tone: BadgeTone }> = {
  review: { label: 'In review', tone: 'info' },
  approved: { label: 'Approved', tone: 'success' },
  reviewed: { label: 'Reviewed', tone: 'warning' },
  draft: { label: 'Draft', tone: 'neutral' },
};
export type ResumeCard = { id: string; name: string; status: ResumeStatus; ats: number; updated: string; current?: boolean; feedback?: string; archived?: boolean };
export const resumeCards: ResumeCard[] = [
  { id: 'swe-v4', name: 'Software engineer', status: 'review', ats: 83, updated: 'Updated 1 h ago', current: true },
  { id: 'swe-v3', name: 'Software engineer', status: 'approved', ats: 87, updated: 'Updated 1 h ago', feedback: 'Clear one-page layout; projects show measurable results.' },
  { id: 'rev', name: 'Resume (revised)', status: 'approved', ats: 72, updated: 'Updated 23 Jan', feedback: 'Approved for applications. Add a GitHub link next time.' },
  { id: 'v1', name: 'Resume', status: 'reviewed', ats: 69, updated: 'Updated 14 Jan', feedback: 'Two pages is too long for a fresher: keep it to one. Group skills by type.' },
  { id: 'old', name: 'Internship resume', status: 'approved', ats: 64, updated: 'Updated 2 Jun 2025', archived: true },
];
export const skillsSeed = ['Java', 'Go', 'Python', 'SQL', 'React', 'Docker'];
export type PortfolioItem = { id: string; kind: 'cert' | 'link'; title: string; meta: string; status: 'Approved' | 'Pending review' };
export const portfolioSeed: PortfolioItem[] = [
  { id: 'p1', kind: 'cert', title: 'Internship completion certificate', meta: 'Razorpay · 2026 · PDF', status: 'Approved' },
  { id: 'p2', kind: 'cert', title: 'Oracle Certified Associate, Java SE', meta: 'Oracle · 2026 · PDF', status: 'Approved' },
  { id: 'p3', kind: 'link', title: 'GitHub profile', meta: 'github.com/arjunr', status: 'Pending review' },
];

/* ── Resume builder ── */
export type BuilderEntry = { id: string; title: string; org: string; from: string; to: string; bullets: string };
export type BuilderSectionId = 'summary' | 'experience' | 'projects' | 'skills' | 'education' | 'achievements' | 'certifications';
export const BUILDER_SECTIONS: { id: BuilderSectionId; label: string }[] = [
  { id: 'summary', label: 'Summary' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'skills', label: 'Skills' },
  { id: 'education', label: 'Education' },
  { id: 'achievements', label: 'Achievements' },
  { id: 'certifications', label: 'Certifications' },
];
export const builderSeed = {
  name: 'Arjun R',
  tagline: 'Software engineer in the making: backend, data and cloud',
  email: 'arjun.r@students.vedhra.demo',
  phone: '90000 00000',
  linkedin: 'linkedin.com/in/arjun-r',
  github: 'github.com/arjunr',
  location: 'Bengaluru',
  summary: 'Final-year computer science student who enjoys building backend services and making them fast. Comfortable with Java, Go and SQL; looking for a software engineering role on a product team.',
  experience: [
    {
      id: 'e1',
      title: 'Backend engineering intern',
      org: 'Razorpay',
      from: 'May 2026',
      to: 'Jul 2026',
      bullets: 'Built and shipped a feature end to end with my mentor’s team; it is now in production.\nCut a slow report from minutes to seconds by rewriting the queries and adding an index.',
    },
  ],
  projects: [
    { id: 'pr1', title: 'Campus canteen ordering app', org: 'Course project', from: 'Jun 2025', to: 'Aug 2025', bullets: 'Designed the API and the database.\nReact front end, Spring Boot API, PostgreSQL.' },
    {
      id: 'pr2',
      title: 'URL shortener with analytics',
      org: 'Personal project',
      from: 'Sep 2025',
      to: 'Oct 2025',
      bullets: 'Wrote it in Go with tests for every handler.\nLoad-tested to 5,000 requests a second on a single machine.',
    },
  ],
  skills: [
    { id: 's1', group: 'Languages', items: 'Java, Go, Python, SQL, JavaScript' },
    { id: 's2', group: 'Tools', items: 'Git, Docker, PostgreSQL, React, AWS' },
  ],
  education: [{ id: 'ed1', title: 'B.Tech Computer Science', org: 'Vedhra University', from: '2023', to: '2027', bullets: 'CGPA 8.80' }],
  achievements: [{ id: 'a1', title: 'Smart India Hackathon, national finalist', org: '', from: '2025', to: '', bullets: '' }],
  certifications: [{ id: 'c1', title: 'AWS Certified Cloud Practitioner', org: 'Amazon Web Services', from: '2025', to: '', bullets: '' }],
};
export type BuilderData = typeof builderSeed;

/** KAI insights: each proposes one concrete change, only from the student's verified records (sample). */
export type ResumeInsight = { id: string; title: string; why: string; section: BuilderSectionId; apply: (d: BuilderData) => BuilderData };
export const resumeInsights: ResumeInsight[] = [
  {
    id: 'i1',
    title: 'Add a number to “Campus canteen ordering app”',
    why: 'Your project record says 1,200 students used it in the first month.',
    section: 'projects',
    apply: (d) => ({
      ...d,
      projects: d.projects.map((p) => (p.id === 'pr1' ? { ...p, bullets: p.bullets.replace('Designed the API and the database.', 'Designed the API and the database; 1,200 students used it in the first month.') } : p)),
    }),
  },
  {
    id: 'i2',
    title: 'Add a result to the Razorpay internship',
    why: 'Your internship log for week 6 records the report going from 4 minutes to 3 seconds.',
    section: 'experience',
    apply: (d) => ({ ...d, experience: d.experience.map((e) => (e.id === 'e1' ? { ...e, bullets: e.bullets.replace('from minutes to seconds', 'from 4 minutes to 3 seconds') } : e)) }),
  },
  {
    id: 'i3',
    title: 'Name the role in the summary',
    why: 'Recruiters skim the first line. Your target in Placements is “Backend SDE”.',
    section: 'summary',
    apply: (d) => ({ ...d, summary: d.summary.replace('looking for a software engineering role on a product team.', 'looking for a backend SDE role on a product team.') }),
  },
];

/** ATS checks (sample rules over the builder data). */
export function atsChecks(d: BuilderData) {
  const bulletsWithNumbers = [...d.experience, ...d.projects].flatMap((e) => e.bullets.split('\n')).filter((b) => /\d/.test(b)).length;
  const summaryLen = d.summary.length;
  const checks = [
    { label: 'Summary 200–320 characters', ok: summaryLen >= 200 && summaryLen <= 320 },
    { label: 'Numbers in 3+ bullets', ok: bulletsWithNumbers >= 3 },
    { label: 'Two or more projects', ok: d.projects.length >= 2 },
    { label: 'Skills grouped by type', ok: d.skills.length >= 2 },
    { label: 'Contact details complete', ok: !!(d.email && d.phone && d.linkedin) },
    { label: 'Education complete', ok: d.education.length > 0 },
  ];
  const score = Math.round(60 + (checks.filter((c) => c.ok).length / checks.length) * 35);
  return { checks, score };
}

/* ── Resource Library ── */
export type LibCat = 'assessments' | 'content' | 'courses' | 'workshops' | 'external';
export const LIB_CATS: { id: LibCat; label: string; icon: IconName }[] = [
  { id: 'assessments', label: 'Assessments', icon: 'quiz' },
  { id: 'content', label: 'Content bank', icon: 'file' },
  { id: 'courses', label: 'Courses', icon: 'book' },
  { id: 'workshops', label: 'Workshops', icon: 'video' },
  { id: 'external', label: 'External', icon: 'link' },
];
export type LibItem = { id: string; cat: LibCat; title: string; meta: string; about: string; tag?: 'Required' | 'Recommended' | 'Optional'; size: string; saved?: boolean; link?: boolean };
export const libItems: LibItem[] = [
  {
    id: 'r1',
    cat: 'assessments',
    title: 'Aptitude practice set: quant and logical',
    meta: 'Aptitude · PDF',
    about: '120 questions with worked answers, in the recruiter test pattern.',
    tag: 'Recommended',
    size: 'PDF · 1 MB',
  },
  {
    id: 'r2',
    cat: 'content',
    title: 'Internship weekly log: what good looks like',
    meta: 'Internal PDF',
    about: 'Three logs your mentor would approve, three they’d send back.',
    tag: 'Required',
    size: 'PDF · 1 MB',
    saved: true,
  },
  { id: 'r3', cat: 'content', title: 'NOC template for internships', meta: 'Template', about: 'The no-objection certificate your HoD signs.', tag: 'Required', size: 'DOCX · 40 KB' },
  { id: 'r4', cat: 'content', title: 'Placement handbook 2026-27', meta: 'Interview prep · PDF', about: 'Calendar, one-offer rule, dream lock, cut-offs.', tag: 'Required', size: 'PDF · 2 MB', saved: true },
  { id: 'r5', cat: 'content', title: 'One-page resume template', meta: 'Resume · Template', about: 'The layout the placement office approves fastest.', tag: 'Required', size: 'DOCX · 60 KB' },
  {
    id: 'r6',
    cat: 'courses',
    title: 'Technical interview prep: data structures',
    meta: 'Interview prep · PDF',
    about: 'Topics every interview touches, two problems each.',
    tag: 'Recommended',
    size: 'PDF · 1 MB',
    saved: true,
  },
  { id: 'r7', cat: 'courses', title: 'Resume writing: from projects to impact', meta: 'Resume · PDF', about: 'Turn what you built into bullets a recruiter reads.', tag: 'Recommended', size: 'PDF · 1 MB', saved: true },
  { id: 'r8', cat: 'workshops', title: 'Offers, negotiation and joining', meta: 'Industry · Recording', about: 'CTC vs in-hand, background checks, reneging.', tag: 'Recommended', size: 'Video · 48 min' },
  {
    id: 'r9',
    cat: 'external',
    title: 'The STAR method for behavioural interviews',
    meta: 'External link',
    about: 'Situation, task, action, result.',
    tag: 'Recommended',
    size: 'en.wikipedia.org',
    saved: true,
    link: true,
  },
  { id: 'r10', cat: 'external', title: 'Industry primer: fintech in India', meta: 'External link', about: 'Payments, lending and UPI before fintech interviews.', tag: 'Optional', size: 'en.wikipedia.org', link: true },
];
export const learningPlatforms = [
  { name: 'Coursera', about: 'University courses and certificates' },
  { name: 'edX', about: 'Courses from universities worldwide' },
  { name: 'LinkedIn Learning', about: 'Business and technology courses' },
  { name: 'Microsoft Learn', about: 'Cloud, data and developer paths' },
  { name: 'HackerRank', about: 'Coding practice and assessments' },
  { name: 'LeetCode', about: 'Interview problem practice' },
  { name: 'Google Skillshop', about: 'Google tools and marketing' },
  { name: 'freeCodeCamp', about: 'Free web development curriculum' },
];

/* ── Career events ── */
export type EventStatus = 'going' | 'attended' | 'missed' | 'open' | 'full';
export type CEvent = {
  id: string;
  type: string;
  org: string;
  title: string;
  about: string;
  day: string;
  time: string;
  venue: string;
  going: number;
  left: number;
  when: 'today' | 'weekend' | 'next' | 'later' | 'past';
  status: EventStatus;
  likes: number;
  liked?: boolean;
  comments: number;
};
export const cEvents: CEvent[] = [
  {
    id: 'ev1',
    type: 'Pre-placement talk',
    org: 'Swiggy',
    title: 'Product at Swiggy',
    about: 'Associate PM programme, with a live teardown.',
    day: 'Fri 4 Dec',
    time: '16:00 – 17:00',
    venue: 'Online',
    going: 16,
    left: 184,
    when: 'weekend',
    status: 'going',
    likes: 7,
    liked: true,
    comments: 1,
  },
  {
    id: 'ev2',
    type: 'Mock interview',
    org: 'Placement office',
    title: 'Mock interview drive',
    about: '15-minute mocks with alumni panels, written feedback.',
    day: 'Wed 2 Dec',
    time: '14:00 – 17:00',
    venue: 'Lecture Hall 101',
    going: 20,
    left: 30,
    when: 'today',
    status: 'open',
    likes: 5,
    comments: 5,
  },
  {
    id: 'ev3',
    type: 'Pre-placement talk',
    org: 'Google India',
    title: 'Google pre-placement talk',
    about: 'University graduate role and how host matching works.',
    day: 'Tue 8 Dec',
    time: '16:30 – 17:30',
    venue: 'Online',
    going: 25,
    left: 275,
    when: 'next',
    status: 'open',
    likes: 8,
    comments: 5,
  },
  {
    id: 'ev4',
    type: 'Resume review',
    org: 'Placement office',
    title: 'Resume clinic: one page, real impact',
    about: 'Bring a printed copy; reviewed line by line.',
    day: 'Thu 10 Dec',
    time: '15:00 – 17:00',
    venue: 'Seminar Room',
    going: 16,
    left: 44,
    when: 'next',
    status: 'open',
    likes: 2,
    comments: 2,
  },
  {
    id: 'ev5',
    type: 'Pre-placement talk',
    org: 'Razorpay',
    title: 'Building payments at scale',
    about: 'Two engineers on how payments work behind a tap.',
    day: 'Mon 21 Dec',
    time: '16:30 – 17:30',
    venue: 'Lecture Hall 101 · online too',
    going: 16,
    left: 0,
    when: 'later',
    status: 'full',
    likes: 3,
    comments: 1,
  },
  {
    id: 'ev6',
    type: 'Pre-placement talk',
    org: 'Microsoft India',
    title: 'Microsoft pre-placement talk',
    about: 'The India Development Center’s SWE role.',
    day: 'Fri 13 Nov',
    time: '16:00 – 17:15',
    venue: 'Main Auditorium',
    going: 28,
    left: 222,
    when: 'past',
    status: 'attended',
    likes: 7,
    comments: 1,
  },
  {
    id: 'ev7',
    type: 'Pre-placement talk',
    org: 'Amazon',
    title: 'Amazon pre-placement talk',
    about: 'SDE I role and the interview loop.',
    day: 'Sun 9 Aug',
    time: '16:00 – 17:15',
    venue: 'Main Auditorium',
    going: 28,
    left: 222,
    when: 'past',
    status: 'missed',
    likes: 9,
    comments: 6,
  },
];
export const EVENT_STATUS: Record<EventStatus, { label: string; tone: BadgeTone }> = {
  going: { label: 'You’re going', tone: 'info' },
  attended: { label: 'You attended', tone: 'success' },
  missed: { label: 'Missed', tone: 'neutral' },
  open: { label: 'Open', tone: 'neutral' },
  full: { label: 'Full', tone: 'warning' },
};

/* ── Career mentorship ── */
export const myMentor = { name: 'Dr Prakash Hegde', initials: 'PH', role: 'Professor · School of Computer Science', since: '8 May 2026', available: 'Tue and Thu afternoons', room: 'Placement Cell, Room 103' };
export type MSession = { id: string; topic: string; day: string; time: string; mode: 'In person' | 'Online'; venue: string; past?: boolean; requested?: boolean; notes?: string };
export const mSessions: MSession[] = [
  { id: 'ms1', topic: 'Final-round interview preparation', day: 'Sat 5 Dec', time: '10:00 – 10:45', mode: 'In person', venue: 'Placement Cell, Room 103' },
  { id: 'ms2', topic: 'Resume review', day: 'Thu 12 Nov', time: '15:00 – 15:30', mode: 'Online', venue: 'Google Meet', past: true, notes: 'Cut to one page; lead bullets with results.' },
  {
    id: 'ms3',
    topic: 'Choosing between backend and data roles',
    day: 'Tue 20 Oct',
    time: '16:00 – 16:30',
    mode: 'In person',
    venue: 'Room 103',
    past: true,
    notes: 'Apply backend first; keep the data project as a talking point.',
  },
];
export const mRequests = [{ id: 'mr1', title: 'Career · Dr Prakash Hegde', meta: 'Mentor assigned 8 May', status: 'Approved' as const }];
/** Free 30-minute slots where both your timetable and the mentor's calendar are open (sample). */
export const freeSlots = [
  { day: 'Thu 3 Dec', date: '2026-12-03', time: '15:00', why: 'After Computer Networks' },
  { day: 'Tue 8 Dec', date: '2026-12-08', time: '16:00', why: 'No class after 15:00' },
  { day: 'Thu 10 Dec', date: '2026-12-10', time: '14:30', why: 'Free afternoon' },
];
