import type { IconName } from '@/components/Icon';

/** S09 Career Prep sample data (DESIGN §11 col 9, persona Arjun R; today Wed 2 Dec 2026). */

export type FeedPost = {
  id: string;
  initials: string;
  author: string;
  meta: string;
  tag: string;
  tone: 'info' | 'neutral';
  text: string;
  link: { label: string; action: 'feedback' | 'register-workshop' | 'companies' | 'placements' | 'templates' };
};

export const feed: FeedPost[] = [
  {
    id: 'p1',
    initials: 'SJ',
    author: 'Sarah Jenkins',
    meta: 'Career counsellor · 15 min ago',
    tag: 'Feedback',
    tone: 'info',
    text: 'I’ve reviewed your résumé. Great background, but we need to quantify your achievements more clearly. My notes are on the Software Engineer version.',
    link: { label: 'View feedback', action: 'feedback' },
  },
  {
    id: 'p2',
    initials: 'CS',
    author: 'Career Studio',
    meta: 'Events · 1 hour ago',
    tag: 'Workshop',
    tone: 'neutral',
    text: 'Résumé review workshop tomorrow at 14:00. We’ll walk through the 5 most common mistakes and do live reviews. Limited seats.',
    link: { label: 'Register', action: 'register-workshop' },
  },
  {
    id: 'p3',
    initials: 'CC',
    author: 'Career Center',
    meta: 'Main office · 1 day ago',
    tag: 'Announcement',
    tone: 'neutral',
    text: 'Summer internship applications for 2027 open on 8 Dec. 42 companies have confirmed so far.',
    link: { label: 'See companies', action: 'companies' },
  },
];

export const announcements: FeedPost[] = [
  { ...feed[2], id: 'a1' },
  {
    id: 'a2',
    initials: 'PO',
    author: 'Placement office',
    meta: 'Placements · 3 days ago',
    tag: 'Announcement',
    tone: 'neutral',
    text: 'Placement opt-in for the 2027 cycle is open until 15 Jan 2027. Read both options before you choose.',
    link: { label: 'Open Placements', action: 'placements' },
  },
  {
    id: 'a3',
    initials: 'CS',
    author: 'Career Studio',
    meta: 'Events · 1 week ago',
    tag: 'Announcement',
    tone: 'neutral',
    text: 'New résumé templates for tech, design and research roles are in the library.',
    link: { label: 'View templates', action: 'templates' },
  },
];

export type CareerEvent = { id: string; initials: string; title: string; org: string; when: string; short: string; badge?: string; reason?: string };

export const careerEvents: CareerEvent[] = [
  { id: 'workshop', initials: 'RW', title: 'Résumé review workshop', org: 'Career Studio · Seminar room 2', when: 'Tomorrow · 14:00 to 15:30 · 18 seats left', short: 'Thu 3 Dec', badge: 'Tomorrow' },
  { id: 'mock', initials: 'MI', title: 'Mock interview day', org: 'Career Studio', when: 'Thu 3 Dec · 14:00 to 17:00 · 15-minute slots', short: 'Thu 3 Dec', reason: 'Matches your backend internship goal' },
  { id: 'fair', initials: 'GF', title: 'Graduate career fair: technology and product', org: 'Main auditorium', when: 'Sat 12 Dec · 10:00 to 16:00 · 40 companies', short: 'Sat 12 Dec' },
  { id: 'bootcamp', initials: 'CB', title: 'Consulting case interview bootcamp', org: 'Online', when: 'Wed 16 Dec · 18:00 to 20:00', short: 'Wed 16 Dec' },
];

export type CareerRow = { id: string; icon: IconName; title: string; meta: string; isNew?: boolean; view?: string };

export const notifications: CareerRow[] = [
  { id: 'n1', icon: 'message', title: 'Sarah Jenkins commented on your résumé', meta: 'Software Engineer · 15 min ago', isNew: true, view: '/student/career?view=resume' },
  { id: 'n2', icon: 'calendar', title: 'Résumé review workshop starts tomorrow at 14:00', meta: 'Career Studio · 1 hour ago', isNew: true },
  { id: 'n3', icon: 'sparkles', title: 'A new internship matches your projects', meta: 'Backend Intern · Flipkart · 2 hours ago', isNew: true, view: '/student/internships?view=match' },
  { id: 'n4', icon: 'check', title: 'Your mentor session is confirmed', meta: 'Fri 4 Dec · Sarah Jenkins · yesterday', isNew: true },
  { id: 'n5', icon: 'task', title: 'Postman reviewed your application', meta: 'DevRel Intern · 3 days ago' },
];

export const activity: CareerRow[] = [
  { id: 'm1', icon: 'edit', title: 'You updated your Software Engineer résumé', meta: 'Fri 27 Nov' },
  { id: 'm2', icon: 'calendar', title: 'You registered for the Résumé review workshop', meta: 'Thu 26 Nov' },
  { id: 'm3', icon: 'users', title: 'You booked a mentor session with Sarah Jenkins', meta: 'Wed 25 Nov' },
  { id: 'm4', icon: 'task', title: 'You applied to DevRel Intern · Postman', meta: 'Sun 8 Nov' },
  { id: 'm5', icon: 'check', title: 'You accepted an offer from Razorpay', meta: 'Mon 4 May' },
];

export type Resume = { id: string; title: string; updated: string; feedback?: boolean };

export const resumes: Resume[] = [
  { id: 'swe', title: 'Software Engineer', updated: 'Updated 27 Nov · 2 comments', feedback: true },
  { id: 'fe', title: 'Frontend Developer', updated: 'Updated 2 Nov' },
  { id: 'da', title: 'Data Analyst', updated: 'Updated 14 Oct' },
];

export const mentors = [
  { id: 'sj', name: 'Sarah Jenkins', role: 'Career counsellor', next: 'next slot Fri 4 Dec' },
  { id: 'vk', name: 'Vikram Kulkarni', role: 'Alumnus · Backend engineer, Flipkart', next: 'next slot Tue 8 Dec' },
  { id: 'pn', name: 'Priya Nair', role: 'Alumna · Product manager, Zerodha', next: 'next slot Thu 3 Dec' },
];

/** S09.1 Résumé · Software Engineer: sections and KAI suggestions (only from verified profile, projects, courses). */
export type ResumeSection = { overline: string; items: { id: string; title: string; bullet?: string }[] };

export const resumeSections: ResumeSection[] = [
  {
    overline: 'Projects',
    items: [
      { id: 'payments', title: 'Campus payments app · team of 4', bullet: 'Built a UPI split-bill app for the hostel mess.' },
      { id: 'hack', title: 'Hackathon · AI for sustainability', bullet: 'Built a carbon tracker for campus buses in 48 hours.' },
    ],
  },
  { overline: 'Experience', items: [{ id: 'razorpay', title: 'Software Engineer Intern · Razorpay', bullet: 'Working on the merchant dashboard (May to Jul 2026).' }] },
  { overline: 'Skills', items: [{ id: 'skills', title: 'Java, Python, React, PostgreSQL, Git' }] },
];

export const impactSuggestion = {
  target: 'payments',
  before: 'Built a UPI split-bill app for the hostel mess.',
  after: 'Built a UPI split-bill app used by 320 hostel students, settling about ₹1.2 lakh a month.',
};

export const otherSuggestions: { id: 'lead' | 'verbs'; icon: IconName; title: string; meta: string }[] = [
  { id: 'lead', icon: 'arrow-right', title: 'Lead with the Razorpay internship', meta: 'Recruiters read the top third first' },
  { id: 'verbs', icon: 'edit', title: 'Add 2 more action verbs', meta: '“Worked on” → “Shipped”, “Improved”' },
];

export const mockQuestions = [
  'Walk me through the campus payments app. What would you change?',
  'How would you design an API for splitting a bill between 4 people?',
  'Tell me about a bug you fixed at Razorpay.',
  'When would you pick PostgreSQL over a document store?',
  'What happens when two payments for the same bill arrive at once?',
];
