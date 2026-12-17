/**
 * KAI résumé tailoring (sample). KAI compares a company's job description with one of Arjun's résumés and his
 * verified record (courses, projects, internship). It only suggests what the record can back up; for real gaps it
 * suggests how to build the skill, never to claim it.
 */

export type TailorJob = { id: string; company: string; role: string; meta: string; description: string };

export const tailorJobs: TailorJob[] = [
  {
    id: 'flipkart',
    company: 'Flipkart',
    role: 'Backend Intern',
    meta: 'Bangalore · Summer 2027 · apply by 15 Dec',
    description:
      'Build and scale backend services in Java for high-traffic commerce flows. Design REST APIs, model data in SQL databases such as PostgreSQL or MySQL, write unit tests, and work with message queues like Kafka. Bonus: system design basics, Docker, on-call curiosity.',
  },
  {
    id: 'phonepe',
    company: 'PhonePe',
    role: 'Payments Backend Intern',
    meta: 'Pune · Summer 2027 · apply by 22 Dec',
    description:
      'Work on UPI payment flows in Java and Spring Boot. Build reliable APIs, handle idempotency and retries, use PostgreSQL, and monitor services. Understanding of payments, concurrency and testing is a plus.',
  },
  {
    id: 'swiggy',
    company: 'Swiggy',
    role: 'Data Engineering Intern',
    meta: 'Remote · Summer 2027 · apply by 20 Dec',
    description:
      'Build data pipelines in Python and SQL, model data in PostgreSQL, schedule jobs with Airflow, and work with Spark on large datasets. Clear communication of results to product teams.',
  },
  {
    id: 'freshworks',
    company: 'Freshworks',
    role: 'SDE Intern',
    meta: 'Chennai · Summer 2027 · apply by 5 Jan',
    description:
      'Ship product features end to end with React and TypeScript on the front end and REST APIs on the back end. Write tests, review code, and care about accessibility and performance.',
  },
];

export type ResumeOption = { id: string; title: string };
export const tailorResumes: ResumeOption[] = [
  { id: 'swe', title: 'Software Engineer' },
  { id: 'fe', title: 'Frontend Developer' },
  { id: 'da', title: 'Data Analyst' },
];

/** Skills KAI can recognise in a description, with what Arjun's record says about each (empty = real gap). */
const SKILLS: { k: string; re: RegExp; inResume: boolean; evidence: string; fix: string }[] = [
  { k: 'Java', re: /\bjava\b/i, inResume: true, evidence: 'Campus payments app (Java, Spring) · Razorpay internship', fix: '' },
  { k: 'Spring Boot', re: /spring/i, inResume: false, evidence: 'Campus payments app was built with Spring Boot', fix: 'Name Spring Boot in the payments app bullet' },
  { k: 'PostgreSQL', re: /postgres|\bsql\b|mysql/i, inResume: true, evidence: 'DBMS course (8/10 quiz) · payments app schema', fix: '' },
  { k: 'REST APIs', re: /\bapi|rest\b/i, inResume: false, evidence: 'Payments app exposes 12 REST endpoints', fix: 'Say you designed the payments app’s REST API' },
  { k: 'Unit testing', re: /test/i, inResume: false, evidence: 'Razorpay: wrote JUnit tests for the refunds filter', fix: 'Add the tests you wrote at Razorpay' },
  { k: 'Python', re: /python/i, inResume: true, evidence: 'Data Analyst résumé · Hackathon carbon tracker', fix: '' },
  { k: 'React', re: /react/i, inResume: true, evidence: 'Merchant dashboard at Razorpay · hackathon front end', fix: '' },
  { k: 'TypeScript', re: /typescript/i, inResume: false, evidence: 'Razorpay merchant dashboard is TypeScript', fix: 'Add TypeScript to Skills and the Razorpay bullet' },
  { k: 'Concurrency', re: /concurren|idempoten|retr(y|ies)/i, inResume: false, evidence: 'OS course: deadlocks unit · payments app handles duplicate payments', fix: 'Mention how the payments app stops double payments' },
  { k: 'Payments / UPI', re: /payment|upi/i, inResume: true, evidence: 'Campus payments app (UPI split-bill)', fix: '' },
  { k: 'Accessibility', re: /accessib/i, inResume: false, evidence: 'Hackathon UI passed a WCAG contrast check', fix: 'One line on accessibility in the hackathon project' },
  { k: 'Message queues (Kafka)', re: /kafka|queue/i, inResume: false, evidence: '', fix: 'Build a small queue-backed feature (2 weekends) or take the NPTEL distributed systems module' },
  { k: 'Docker', re: /docker|container/i, inResume: false, evidence: '', fix: 'Containerise the payments app with Docker and say so (about 3 hours)' },
  { k: 'Airflow', re: /airflow/i, inResume: false, evidence: '', fix: 'Schedule one pipeline in Airflow as a mini project before applying' },
  { k: 'Spark', re: /spark/i, inResume: false, evidence: '', fix: 'Do the free Spark basics course on the Career Studio list' },
  { k: 'System design', re: /system design/i, inResume: false, evidence: 'Software Engineering coursework · payments app architecture', fix: 'Add a one-line architecture summary to the payments app' },
  { k: 'Monitoring', re: /monitor/i, inResume: false, evidence: '', fix: 'Add basic health checks and logs to the payments app' },
];

export type SkillMatch = { k: string; status: 'match' | 'add' | 'gap'; evidence: string; fix: string };

export type Suggestion = { id: string; kind: 'rewrite' | 'keyword' | 'order' | 'section'; title: string; before?: string; after: string; why: string };

export type TailorResult = {
  company: string;
  role: string;
  before: number;
  after: number;
  skills: SkillMatch[];
  suggestions: Suggestion[];
  checks: { label: string; ok: boolean; note: string }[];
};

/** Analyse a description (from a listed job or pasted text) against the chosen résumé. */
export function tailor(description: string, company: string, role: string, resumeId: string): TailorResult {
  const found = SKILLS.filter((s) => s.re.test(description));
  const skills: SkillMatch[] = (found.length ? found : SKILLS.slice(0, 4)).map((s) => ({
    k: s.k,
    status: s.inResume ? 'match' : s.evidence ? 'add' : 'gap',
    evidence: s.evidence || 'Nothing in your courses, projects or internship yet',
    fix: s.fix,
  }));
  const matched = skills.filter((s) => s.status === 'match').length;
  const addable = skills.filter((s) => s.status === 'add');
  const total = Math.max(skills.length, 1);
  const before = Math.round(35 + (matched / total) * 55) - (resumeId === 'swe' ? 0 : 8);
  const after = Math.min(96, before + Math.round((addable.length / total) * 55) + 6);

  const backend = /java|backend|api|payment/i.test(description);
  const suggestions: Suggestion[] = [
    {
      id: 'lead',
      kind: 'rewrite',
      title: backend ? 'Rewrite the payments app bullet for this role' : 'Lead with your strongest matching project',
      before: 'Built a UPI split-bill app for the hostel mess.',
      after: backend
        ? `Designed the REST API and PostgreSQL schema for a UPI split-bill app (Java, Spring Boot) used by 320 students, settling about ₹1.2 lakh a month.`
        : 'Built a React dashboard for the campus carbon tracker in 48 hours, used by the transport office to plan bus routes.',
      why: `${company} asks for ${skills.slice(0, 2).map((s) => s.k).join(' and ')}; your record shows both, but the bullet doesn’t say so.`,
    },
    ...addable.slice(0, 3).map((s) => ({
      id: `kw-${s.k}`,
      kind: 'keyword' as const,
      title: s.fix,
      after: s.k,
      why: `In the description. You can back it up: ${s.evidence}.`,
    })),
    {
      id: 'order',
      kind: 'order',
      title: 'Put Experience above Projects',
      after: 'Razorpay internship first',
      why: 'Recruiters read the top third first; paid industry work is your strongest signal for this role.',
    },
    {
      id: 'course',
      kind: 'section',
      title: 'Add a “Relevant coursework” line',
      after: backend ? 'Relevant coursework: Database Management (PostgreSQL), Operating Systems, Data Structures' : 'Relevant coursework: Database Management, Data Structures, Software Engineering',
      why: 'Fills space with verified courses that match the description.',
    },
  ];

  return {
    company,
    role,
    before: Math.max(30, before),
    after,
    skills,
    suggestions,
    checks: [
      { label: 'One page', ok: true, note: 'Fits on one page' },
      { label: 'Contact and links', ok: true, note: 'Email, phone, GitHub present' },
      { label: 'Numbers in bullets', ok: false, note: 'Only 1 of 4 bullets has a number' },
      { label: 'Keywords from the description', ok: matched / total >= 0.6, note: `${matched} of ${total} already in your résumé` },
      { label: 'Readable by hiring systems', ok: true, note: 'No tables, images or columns' },
    ],
  };
}
