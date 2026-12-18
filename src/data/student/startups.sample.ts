/**
 * SAMPLE DATA · Startups & Alumni (Career). Alumni founders who opted in to hear from students, campus startup
 * support, and the ideas KAI can read from Arjun R's own projects. Not real people or companies.
 * Today is Wed 2 Dec 2026; end-sems run Wed 27 Jan to Fri 5 Feb.
 */

export type Domain = 'Fintech' | 'Edtech' | 'SaaS' | 'Climate' | 'Health' | 'Investor';
export type OpenTo = 'Mentoring' | 'Idea feedback' | 'Hiring interns' | 'Co-founder intros' | 'Angel investing' | 'Pitch reviews';

export type Founder = {
  id: string;
  name: string;
  initials: string;
  batch: string;
  startup: string;
  what: string;
  domain: Domain;
  stage: string;
  city: string;
  openTo: OpenTo[];
  /** Replies to students usually within */
  replies: string;
  /** Why KAI matches this founder to Arjun's payments idea */
  fit?: string;
};

export const founders: Founder[] = [
  { id: 'neha', name: 'Neha Agarwal', initials: 'NA', batch: 'B.Tech CS 2016', startup: 'PayNest', what: 'UPI payments for college canteens and fests', domain: 'Fintech', stage: 'Seed · 18 people', city: 'Bengaluru', openTo: ['Mentoring', 'Idea feedback', 'Hiring interns'], replies: '2 days', fit: 'Built campus payments, the same problem as your app' },
  { id: 'siddharth', name: 'Siddharth Jain', initials: 'SJ', batch: 'B.Tech CS 2018', startup: 'Tilly (acquired by Razorpay)', what: 'Split bills for student groups', domain: 'Fintech', stage: 'Acquired 2024', city: 'Bengaluru', openTo: ['Mentoring', 'Pitch reviews'], replies: '4 days', fit: 'Took a student payments app to an exit; now at Razorpay, where you interned' },
  { id: 'karan', name: 'Karan Mehta', initials: 'KM', batch: 'B.Tech IT 2014', startup: 'LedgerLoop', what: 'Invoicing for small businesses', domain: 'SaaS', stage: 'Series A · 60 people', city: 'Pune', openTo: ['Mentoring', 'Angel investing'], replies: '1 week', fit: 'Sells to small merchants, like canteen owners' },
  { id: 'riya', name: 'Riya Sen', initials: 'RS', batch: 'B.Tech CS 2019', startup: 'StudyStack', what: 'Peer tutoring for engineering students', domain: 'Edtech', stage: 'Pre-seed · 6 people', city: 'Remote', openTo: ['Idea feedback', 'Co-founder intros', 'Hiring interns'], replies: '2 days', fit: 'Launched first on this campus; knows the E-Cell route' },
  { id: 'vivek', name: 'Vivek Nair', initials: 'VN', batch: 'B.Tech CS 2020', startup: 'ShiftLabs', what: 'Developer tools for API testing', domain: 'SaaS', stage: 'Bootstrapped · 9 people', city: 'Chennai', openTo: ['Mentoring', 'Hiring interns'], replies: '3 days' },
  { id: 'fatima', name: 'Fatima Sheikh', initials: 'FS', batch: 'B.Tech ECE 2017', startup: 'GreenGrid', what: 'Solar monitoring for apartment blocks', domain: 'Climate', stage: 'Seed · 22 people', city: 'Hyderabad', openTo: ['Mentoring', 'Idea feedback'], replies: '5 days' },
  { id: 'ananya', name: 'Ananya Kulkarni', initials: 'AK', batch: 'B.Pharm 2015', startup: 'CareCircle', what: 'Home-care nurses on demand', domain: 'Health', stage: 'Series A · 140 people', city: 'Mumbai', openTo: ['Mentoring', 'Co-founder intros'], replies: '1 week' },
  { id: 'arvind', name: 'Arvind Rao', initials: 'AR', batch: 'MBA 2012', startup: 'Ken Alumni Angels', what: 'Angel network of 120 alumni', domain: 'Investor', stage: '34 startups backed', city: 'Bengaluru', openTo: ['Pitch reviews', 'Angel investing'], replies: '1 week', fit: 'Reviews student pitches before demo day' },
];

export const FOUNDER_COUNT = 48;
export const MENTOR_COUNT = 21;

export const domains: ('All' | Domain)[] = ['All', 'Fintech', 'Edtech', 'SaaS', 'Climate', 'Health', 'Investor'];

export type Support = { id: string; title: string; meta: string; when: string; tone: 'info' | 'warning' | 'success' | 'neutral'; tag: string; why?: string };
export const campusSupport: Support[] = [
  { id: 'ecell', title: 'Entrepreneurship Cell · Demo day', meta: 'Pitch to alumni founders and Ken Alumni Angels · 5 minutes each', when: 'Sat 19 Dec · apply by Thu 10 Dec', tone: 'warning', tag: 'Apply soon', why: 'Takes student apps with a working prototype' },
  { id: 'incubator', title: 'Ken Incubator · Pre-incubation', meta: '6 months · a desk, ₹50,000 and a faculty mentor', when: 'Applications close Fri 15 Jan', tone: 'info', tag: 'Open', why: 'Your prototype qualifies' },
  { id: 'grant', title: 'Alumni Seed Grant', meta: 'Up to ₹2,00,000 · needs a prototype and 20 users', when: 'Rolling · decisions monthly', tone: 'info', tag: 'Open' },
  { id: 'semester', title: 'Startup semester', meta: 'Take a semester off and return · HOD and Dean approve', when: 'Ask by 31 Dec for Semester 7', tone: 'neutral', tag: 'Policy' },
  { id: 'ip', title: 'IP and legal clinic', meta: 'Company registration, trademarks and founder agreements', when: 'First Thursday each month · 16:00', tone: 'neutral', tag: 'Free' },
];

export type Need = { id: string; label: string; why: string; kai?: boolean };
export const needs: Need[] = [
  { id: 'mentor', label: 'A mentor who has done it', why: '2 alumni founders built payments products', kai: true },
  { id: 'feedback', label: 'Feedback on the idea', why: 'Before you spend more weekends on it', kai: true },
  { id: 'incubation', label: 'Incubation and a desk', why: 'E-Cell demo day is Sat 19 Dec', kai: true },
  { id: 'cofounder', label: 'A co-founder', why: 'Someone for design or sales' },
  { id: 'funding', label: 'Seed funding', why: 'Alumni Seed Grant needs 20 users first' },
  { id: 'legal', label: 'Legal and IP help', why: 'Company registration, trademarks' },
  { id: 'customers', label: 'First customers', why: 'Canteens and fest teams on campus' },
];

export type IdeaPick = { id: string; label: string; why: string; kai?: boolean; domain: Domain };
export const ideaPicks: IdeaPick[] = [
  { id: 'pay', label: 'Campus payments app → UPI payments for canteens and fests', why: 'Your Java and Spring app · Razorpay internship', kai: true, domain: 'Fintech' },
  { id: 'tutor', label: 'Peer tutoring for juniors', why: 'You did best in Data Structures', domain: 'Edtech' },
  { id: 'review', label: 'Code review tool for student projects', why: 'Your hackathon project', domain: 'SaaS' },
];

export const stages = [
  { id: 'idea', label: 'Just an idea', why: 'Nothing built yet' },
  { id: 'prototype', label: 'Prototype built', why: 'Your payments app runs on campus test data', kai: true },
  { id: 'users', label: 'First users', why: 'People use it without you asking' },
  { id: 'revenue', label: 'Earning money', why: 'Someone has paid for it' },
];

export type IntroStatus = 'Sent' | 'Accepted' | 'Declined';
export type Intro = { id: string; founderId: string; ask: string; note: string; sent: string; status: IntroStatus; reply?: string };
export const seedIntros: Intro[] = [
  { id: 'in-1', founderId: 'vivek', ask: 'Mentoring call', note: 'Would love 20 minutes on building developer tools while in college.', sent: 'Tue 24 Nov', status: 'Accepted', reply: '20-minute call · Sat 5 Dec, 11:00 · video link in your email' },
];
