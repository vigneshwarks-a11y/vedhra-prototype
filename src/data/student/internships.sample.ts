/** S10 Internships sample data (DESIGN §11 col 10; today Wed 2 Dec 2026). */

export const activeInternship = {
  initials: 'Rp',
  title: 'Software Engineer Intern · Razorpay',
  meta: 'Bangalore · Hybrid · 20 May to 30 Jul · ₹60,000 a month',
  week: 6,
  weeks: 10,
  mentor: 'Dr. Anika Rao',
  supervisor: 'Karthik V · Engineering',
  review: 'Fri 4 Dec · faculty check-in',
};

export const weekLog = {
  done: 'Shipped the refunds filter on the merchant dashboard; fixed 3 bugs',
  learnt: 'How the team reviews pull requests and runs load tests',
  blocker: 'Waiting for staging access for the reports page',
  hours: '38',
};

export type Application = { id: string; title: string; meta: string; status: { label: string; tone: 'success' | 'info' | 'neutral' | 'warning' }; action?: string };

export const applications: Application[] = [
  { id: 'zerodha', title: 'Frontend Intern · Zerodha', meta: 'Offer extended · answer by 2 Dec', status: { label: 'Offer', tone: 'success' }, action: 'Review offer' },
  { id: 'postman', title: 'DevRel Intern · Postman', meta: 'Applied 8 Nov · awaiting shortlist', status: { label: 'Applied', tone: 'info' } },
];

export type Opening = { id: string; initials: string; title: string; org: string; details: string; reason: string };

export const openings: Opening[] = [
  { id: 'flipkart', initials: 'Fl', title: 'Backend Intern', org: 'Flipkart · Bangalore', details: 'Summer 2027 · apply by 15 Dec', reason: 'Matches your payments-app project' },
  { id: 'swiggy', initials: 'Sw', title: 'Data Engineering Intern', org: 'Swiggy · Remote', details: 'Summer 2027 · apply by 20 Dec', reason: 'Uses PostgreSQL from DBMS' },
  { id: 'atlassian', initials: 'At', title: 'Platform Intern', org: 'Atlassian · Bangalore', details: 'Summer 2027 · apply by 18 Dec', reason: 'Uses Java from your Razorpay work' },
  { id: 'phonepe', initials: 'Ph', title: 'Payments Backend Intern', org: 'PhonePe · Pune', details: 'Summer 2027 · apply by 22 Dec', reason: 'Matches your payments-app project' },
  { id: 'cred', initials: 'Cr', title: 'Android Intern', org: 'CRED · Bangalore', details: 'Summer 2027 · apply by 30 Dec', reason: 'Software Engineering coursework' },
  { id: 'freshworks', initials: 'Fw', title: 'SDE Intern', org: 'Freshworks · Chennai', details: 'Summer 2027 · apply by 5 Jan', reason: 'Uses React from your projects' },
  { id: 'zoho', initials: 'Zo', title: 'Database Intern', org: 'Zoho · Chennai', details: 'Summer 2027 · apply by 8 Jan', reason: 'Uses PostgreSQL from DBMS' },
  { id: 'meesho', initials: 'Me', title: 'Backend Intern', org: 'Meesho · Remote', details: 'Summer 2027 · apply by 10 Jan', reason: 'Uses Java from your Razorpay work' },
];

export const documents = [
  { id: 'd1', name: 'Pratham_Cert.pdf', meta: 'Uploaded · verified' },
  { id: 'd2', name: 'TCS_Completion.pdf', meta: 'Uploaded · verified' },
];

/** S10.1 Job match: only verified courses, grades and projects. */
export type Requirement = { id: string; title: string; evidence: string; level: 'Strong' | 'Some' | 'Gap' };

export const flipkartMatch: Requirement[] = [
  { id: 'r1', title: 'Java or Go for backend services', evidence: 'Campus payments app (Java, Spring) · Razorpay internship', level: 'Strong' },
  { id: 'r2', title: 'SQL and data modelling', evidence: 'DBMS: 84.4% attendance, 8/10 quiz · payments app schema', level: 'Strong' },
  { id: 'r3', title: 'APIs and system design basics', evidence: 'Software Engineering coursework · payments app', level: 'Some' },
  { id: 'r4', title: 'Distributed systems or queues', evidence: 'Nothing yet in your courses or projects', level: 'Gap' },
];

export const flipkartTweaks = [
  { id: 't1', icon: 'arrow-right' as const, title: 'Move the payments app to the top', meta: 'It’s your strongest backend evidence' },
  { id: 't2', icon: 'edit' as const, title: 'Mention PostgreSQL by name', meta: 'The job description asks for it' },
];

/* ── Ken42-style Internships page (Dec 2026): tabs My internship / Browse / My applications / Credits & requirements ── */

/** Header line under the title. */
export const internProgramme = 'B.Tech CSE · 2023 intake · Main campus';

/** Open work from the faculty mentor or the Internship Cell. */
export const assignments = [{ id: 'as1', title: 'Mid-internship report', meta: 'Dr. Anika Rao · due Fri 18 Dec', status: { label: 'Open', tone: 'warning' as const } }];

export const mentors = [
  { id: 'm1', initials: 'AR', name: 'Dr. Anika Rao', role: 'Faculty mentor', email: 'anika.rao@ken.edu' },
  { id: 'm2', initials: 'KV', name: 'Karthik V', role: 'Supervisor', email: 'karthik.v@razorpay.example' },
];

export const internResources = [
  { id: 'r1', title: 'Weekly log: what good looks like', meta: 'Placement office · PDF' },
  { id: 'r2', title: 'NOC template for internships', meta: 'Internship Cell · template' },
];

export const pastInternships = [{ id: 'p1', title: 'Summer Intern · TCS', meta: 'May to Jul 2025 · 8 weekly logs', status: { label: 'Completed', tone: 'success' as const } }];

/** Credits: 6 of 8 earned; Razorpay's 2 post after the final evaluation. */
export const credits = [
  { id: 'c1', title: 'Summer Intern · TCS', credits: 4, status: { label: 'Posted', tone: 'success' as const } },
  { id: 'c2', title: 'Pratham volunteering', credits: 2, status: { label: 'Posted', tone: 'success' as const } },
  { id: 'c3', title: 'Software Engineer Intern · Razorpay', credits: 2, status: { label: 'After final evaluation', tone: 'neutral' as const } },
];

export const requirements = [
  { id: 'q1', title: 'Registered with the Internship Cell', meta: 'Razorpay · approved 12 May', done: true },
  { id: 'q2', title: 'NOC signed by your HoD', meta: 'Signed 14 May', done: true },
  { id: 'q3', title: 'Weekly logs', meta: '6 of 10 sent', done: false },
  { id: 'q4', title: 'Final report and supervisor evaluation', meta: 'Due 30 Jul', done: false },
];

/** Registration form options. */
export const INDUSTRIES = ['Choose an industry', 'Software and internet', 'Fintech and banking', 'Consulting', 'Manufacturing', 'Research and NGOs', 'Other'] as const;
export const WORK_MODES = ['Choose a work mode', 'On-site', 'Hybrid', 'Remote'] as const;
export const PAY_TYPES = ['Choose', 'Paid', 'Unpaid', 'Other benefit'] as const;
export const PAY_FREQ = ['Choose', 'Monthly', 'One-time', 'Weekly'] as const;

/** What KAI reads from the sample offer letter (simulated). */
export const offerLetterFill = {
  company: 'Groww (Nextbillion Technology Pvt Ltd)',
  website: 'groww.in',
  industry: 'Fintech and banking',
  role: 'Backend Engineering Intern',
  team: 'Mutual funds platform',
  mode: 'Hybrid',
  location: 'Bangalore, Karnataka',
  start: '2027-05-17',
  end: '2027-07-23',
  payType: 'Paid',
  stipend: '45000',
  freq: 'Monthly',
  supervisor: 'Neha Kulkarni',
  supTitle: 'Engineering Manager',
  supEmail: 'neha.k@groww.example',
};
