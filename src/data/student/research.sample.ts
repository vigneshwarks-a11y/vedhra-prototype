/**
 * SAMPLE DATA · Student Research (S08 For you 177:4441 · S08.1 All projects 195:15468 · S08.2 My applications 195:15833).
 * Research isn't in the HTML prototype yet: confirm with the product team (DESIGN §14 open items).
 */
export type ProjectStatus = 'open' | 'closing' | 'full';
export type ResearchProject = {
  id: string;
  initials: string;
  title: string;
  guide: string;
  org: string;
  details: string;
  status: ProjectStatus;
  reason?: string;
  forYou?: boolean;
};

export const projects: ResearchProject[] = [
  { id: 'btree', initials: 'MI', title: 'Cache-efficient B-tree variants', guide: 'Dr. Meera Iyer', org: 'Data Structures lab', details: '1 semester · 2 credits · 3 seats left', status: 'open', reason: 'You scored highest in Data Structures', forYou: true },
  { id: 'review', initials: 'AS', title: 'Code review tooling for student projects', guide: 'Prof. Anil Shah', org: 'Software Engineering', details: '2 semesters · 4 credits · 2 seats left', status: 'open', reason: 'Matches your hackathon project', forYou: true },
  { id: 'query', initials: 'KM', title: 'Query optimisation on campus data', guide: 'Dr. Kavita Menon', org: 'Databases', details: '1 semester · 2 credits · applications close 10 Dec', status: 'closing', forYou: true },
  { id: 'graph', initials: 'NR', title: 'Graph colouring for exam timetables', guide: 'Dr. Nandini Rao', org: 'Mathematics', details: '1 semester · 2 credits · 1 seat left', status: 'open' },
  { id: 'cpu', initials: 'RD', title: 'Energy-aware CPU scheduling', guide: 'Prof. Rahul Desai', org: 'Systems', details: '2 semesters · 4 credits · prerequisite: Operating Systems', status: 'full' },
  { id: 'net', initials: 'RD', title: 'Measuring campus Wi-Fi congestion', guide: 'Prof. Rahul Desai', org: 'Networks', details: '1 semester · 2 credits · 2 seats left', status: 'open' },
  { id: 'hash', initials: 'MI', title: 'Hash tables for streaming data', guide: 'Dr. Meera Iyer', org: 'Data Structures lab', details: '1 semester · 2 credits · 2 seats left', status: 'open' },
  { id: 'index', initials: 'KM', title: 'Indexing for library search', guide: 'Dr. Kavita Menon', org: 'Databases', details: '2 semesters · 4 credits · 1 seat left', status: 'open' },
  { id: 'test', initials: 'AS', title: 'Test generation for intro programming', guide: 'Prof. Anil Shah', org: 'Software Engineering', details: '1 semester · 2 credits · 3 seats left', status: 'open' },
  { id: 'comb', initials: 'NR', title: 'Combinatorics of seating plans', guide: 'Dr. Nandini Rao', org: 'Mathematics', details: '1 semester · 2 credits · applications close 12 Dec', status: 'closing' },
  { id: 'fs', initials: 'RD', title: 'File system tracing on lab machines', guide: 'Prof. Rahul Desai', org: 'Systems', details: '1 semester · 2 credits · prerequisite: Operating Systems', status: 'full' },
  { id: 'a11y', initials: 'AS', title: 'Accessibility audit of campus apps', guide: 'Prof. Anil Shah', org: 'Software Engineering', details: '1 semester · 2 credits · 4 seats left', status: 'open' },
  { id: 'sql', initials: 'KM', title: 'Teaching SQL with auto-graded labs', guide: 'Dr. Kavita Menon', org: 'Databases', details: '1 semester · 2 credits · 2 seats left', status: 'open' },
  { id: 'crypto', initials: 'NR', title: 'Number theory puzzles for outreach', guide: 'Dr. Nandini Rao', org: 'Mathematics', details: '1 semester · 2 credits · 2 seats left', status: 'open' },
];

export type Application = { id: string; title: string; guide: string; dept: string; applied: string; status: 'review' | 'waitlist' };
export const initialApplications: Application[] = [
  { id: 'ura', title: 'Undergraduate research assistant', guide: 'Dr. Nandini Rao', dept: 'Mathematics department', applied: 'Wed 25 Nov', status: 'review' },
];
export const applicationSteps = [
  { label: 'Applied', meta: 'Wed 25 Nov', state: 'done' },
  { label: 'Shortlist', meta: 'Expected by Mon 7 Dec', state: 'current' },
  { label: 'Short interview', meta: 'If shortlisted · 15 minutes', state: 'todo' },
  { label: 'Decision', meta: 'By Fri 11 Dec', state: 'todo' },
] as const;

export const researchCredits = { earned: 0, needed: 4, by: 'Semester 8' };
