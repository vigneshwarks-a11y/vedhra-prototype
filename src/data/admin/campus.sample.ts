/**
 * SAMPLE DATA · Admin portal · People and term. Today is Tue 24 Nov 2026, in Odd 2026 (Jul to Dec).
 * Even 2027 (Jan to May) is being set up: its course offerings need teachers, then the term is published.
 * Faculty names match the rest of the prototype (Dr. Mallika K, Dr. Rao the Psychology HOD, the service-desk requesters).
 */
import { rosterCourses } from '@/data/students.sample';

/** requested: the HOD has asked the Principal to publish */
export type TermState = 'current' | 'draft' | 'requested' | 'published' | 'closed';
export type Term = { id: string; name: string; range: string; state: TermState; starts: string; keyDates: [string, string][] };

export const TERMS: Term[] = [
  {
    id: 'odd26',
    name: 'Odd 2026',
    range: 'Jul – Dec 2026',
    state: 'current',
    starts: 'Mon 13 Jul 2026',
    keyDates: [
      ['Classes started', 'Mon 13 Jul'],
      ['Mid-semester exams', '7 – 12 Sep'],
      ['Last teaching day', 'Fri 27 Nov'],
      ['End-semester exams', '1 – 18 Dec'],
    ],
  },
  {
    id: 'even27',
    name: 'Even 2027',
    range: 'Jan – May 2027',
    state: 'draft',
    starts: 'Mon 4 Jan 2027',
    keyDates: [
      ['Classes start', 'Mon 4 Jan'],
      ['Mid-semester exams', '22 – 27 Feb'],
      ['Last teaching day', 'Fri 23 Apr'],
      ['End-semester exams', '3 – 21 May'],
    ],
  },
];

export const DEPARTMENTS = ['Psychology', 'Computer Science', 'Mathematics', 'Physics', 'English', 'Commerce'] as const;
export type Department = (typeof DEPARTMENTS)[number];

export type Faculty = {
  id: string;
  name: string;
  initials: string;
  dept: Department;
  designation: string;
  email: string;
  /** Teaching hours a week this person can take */
  cap: number;
  /** Teaching hours a week in Odd 2026 */
  nowHours: number;
  expertise: string[];
  /** Course codes taught before */
  taught: string[];
  /** Signs in to the Faculty portal (the prototype's faculty persona) */
  persona?: boolean;
};

export const FACULTY: Faculty[] = [
  { id: 'mallika', name: 'Dr. Mallika K', initials: 'MK', dept: 'Psychology', designation: 'Asst. Professor', email: 'mallika.k@ku.edu.in', cap: 16, nowHours: 12, expertise: ['Cognitive psychology', 'Research methods', 'Environmental psychology'], taught: ['PSY-301', 'PSY-512', 'PSY-503', 'PSY-201', 'PSY-404', 'PSY-212L'], persona: true },
  { id: 'rao', name: 'Dr. Suresh Rao', initials: 'SR', dept: 'Psychology', designation: 'Professor and HOD', email: 'hod.psychology@ku.edu.in', cap: 8, nowHours: 6, expertise: ['Clinical psychology', 'Research supervision'], taught: ['PSY-602', 'PSY-612'] },
  { id: 'meenakshi', name: 'Dr. Meenakshi Iyer', initials: 'MI', dept: 'Psychology', designation: 'Assoc. Professor', email: 'meenakshi.i@ku.edu.in', cap: 14, nowHours: 12, expertise: ['Statistics', 'Psychometrics', 'Learning'], taught: ['PSY-306', 'PSY-305L', 'PSY-606'] },
  { id: 'arvind', name: 'Dr. Arvind Kumar', initials: 'AK', dept: 'Psychology', designation: 'Assoc. Professor', email: 'arvind.k@ku.edu.in', cap: 14, nowHours: 14, expertise: ['Clinical psychology', 'Health psychology'], taught: ['PSY-602', 'PSY-604'] },
  { id: 'fathima', name: 'Dr. Fathima Z', initials: 'FZ', dept: 'Psychology', designation: 'Asst. Professor', email: 'fathima.z@ku.edu.in', cap: 16, nowHours: 10, expertise: ['Developmental psychology', 'Counselling'], taught: ['PSY-302', 'PSY-610L'] },
  { id: 'ravi', name: 'Dr. Ravi Shankar', initials: 'RS', dept: 'Computer Science', designation: 'Assoc. Professor', email: 'ravi.s@ku.edu.in', cap: 14, nowHours: 12, expertise: ['Machine learning', 'Data science'], taught: ['CS-604', 'CS-503'] },
  { id: 'rahul', name: 'Prof. Rahul Desai', initials: 'RD', dept: 'Computer Science', designation: 'Professor', email: 'rahul.d@ku.edu.in', cap: 12, nowHours: 10, expertise: ['Operating systems', 'Cloud computing'], taught: ['CS-602', 'CS-606'] },
  { id: 'ananya', name: 'Prof. Ananya Iyer', initials: 'AI', dept: 'Mathematics', designation: 'Professor', email: 'ananya.i@ku.edu.in', cap: 12, nowHours: 12, expertise: ['Linear algebra', 'Probability'], taught: ['MA-601', 'MA-402'] },
  { id: 'farhan', name: 'Dr. Farhan Ali', initials: 'FA', dept: 'Physics', designation: 'Asst. Professor', email: 'farhan.a@ku.edu.in', cap: 16, nowHours: 14, expertise: ['Electronics', 'Optics'], taught: ['PH-301', 'PH-305L'] },
  { id: 'sneha', name: 'Dr. Sneha Kulkarni', initials: 'SK', dept: 'English', designation: 'Asst. Professor', email: 'sneha.k@ku.edu.in', cap: 16, nowHours: 12, expertise: ['Creative writing', 'Indian literature'], taught: ['OE-518', 'EN-503'] },
  { id: 'joseph', name: 'Prof. Joseph Mathew', initials: 'JM', dept: 'Commerce', designation: 'Assoc. Professor', email: 'joseph.m@ku.edu.in', cap: 14, nowHours: 12, expertise: ['Accounting', 'Taxation'], taught: ['CO-402', 'CO-404'] },
];

export type Offering = {
  id: string;
  term: string;
  code: string;
  title: string;
  dept: Department;
  semester: number;
  section: string;
  programme: string;
  credits: number;
  kind: 'Core' | 'Elective' | 'Lab' | 'Project';
  /** Teaching hours a week */
  hours: number;
  students: number;
  teacher: string | null;
  /** KAI's pick for an unassigned offering, with the reason (load is added live) */
  suggest?: { teacher: string; why: string };
};

const O = (o: Omit<Offering, 'term' | 'section'> & { section?: string }): Offering => ({ term: 'even27', section: 'Section A', ...o });

export const OFFERINGS: Offering[] = [
  O({ id: 'psy-302', code: 'PSY-302', title: 'Developmental Psychology', dept: 'Psychology', semester: 4, programme: 'BA Psychology', credits: 4, kind: 'Core', hours: 4, students: 36, teacher: 'fathima' }),
  O({ id: 'psy-304', code: 'PSY-304', title: 'Biological Psychology', dept: 'Psychology', semester: 4, programme: 'BA Psychology', credits: 4, kind: 'Core', hours: 4, students: 36, teacher: null, suggest: { teacher: 'mallika', why: 'Cognitive psychology background; taught Cognitive Psychology (PSY-301), which this course builds on' } }),
  O({ id: 'psy-306', code: 'PSY-306', title: 'Statistics for Psychology', dept: 'Psychology', semester: 4, programme: 'BA Psychology', credits: 4, kind: 'Core', hours: 4, students: 36, teacher: 'meenakshi' }),
  O({ id: 'psy-308l', code: 'PSY-308L', title: 'Cognitive Psychology Lab', dept: 'Psychology', semester: 4, programme: 'BA Psychology', credits: 2, kind: 'Lab', hours: 3, students: 18, teacher: null, suggest: { teacher: 'mallika', why: 'Taught Cognitive Psychology (PSY-301) and the Experimental Psychology Lab (PSY-212L)' } }),
  O({ id: 'psy-602', code: 'PSY-602', title: 'Clinical Psychology', dept: 'Psychology', semester: 6, programme: 'BA Psychology', credits: 4, kind: 'Core', hours: 4, students: 34, teacher: 'arvind' }),
  O({ id: 'psy-604', code: 'PSY-604', title: 'Health Psychology', dept: 'Psychology', semester: 6, programme: 'BA Psychology', credits: 4, kind: 'Core', hours: 4, students: 34, teacher: null, suggest: { teacher: 'fathima', why: 'Counselling background. Dr. Arvind Kumar taught it before but would go over his 14 hours' } }),
  O({ id: 'psy-606', code: 'PSY-606', title: 'Psychology of Learning', dept: 'Psychology', semester: 6, programme: 'BA Psychology', credits: 3, kind: 'Elective', hours: 3, students: 22, teacher: null, suggest: { teacher: 'meenakshi', why: 'Taught it last year (PSY-606); learning is her research area' } }),
  O({ id: 'psy-610l', code: 'PSY-610L', title: 'Counselling Skills Lab', dept: 'Psychology', semester: 6, programme: 'BA Psychology', credits: 2, kind: 'Lab', hours: 3, students: 18, teacher: null, suggest: { teacher: 'fathima', why: 'Taught it last year (PSY-610L); counselling is her specialism' } }),
  O({ id: 'psy-612', code: 'PSY-612', title: 'Dissertation', dept: 'Psychology', semester: 6, programme: 'BA Psychology', credits: 6, kind: 'Project', hours: 2, students: 34, teacher: 'rao' }),
  O({ id: 'cs-604', code: 'CS-604', title: 'Machine Learning', dept: 'Computer Science', semester: 6, programme: 'B.Tech CS', credits: 4, kind: 'Core', hours: 4, students: 62, teacher: 'ravi' }),
  O({ id: 'cs-606', code: 'CS-606', title: 'Cloud Computing', dept: 'Computer Science', semester: 6, programme: 'B.Tech CS', credits: 3, kind: 'Elective', hours: 3, students: 40, teacher: null, suggest: { teacher: 'rahul', why: 'Taught it last year (CS-606); cloud computing is his specialism' } }),
];

/* ── Students ── */
export type StudentStatus = 'active' | 'hold' | 'alumni';
export type Student = {
  id: string;
  name: string;
  initials: string;
  roll: string;
  programme: string;
  dept: Department;
  semester: number;
  section: string;
  email: string;
  status: StudentStatus;
  /** Why the account is on hold */
  hold?: string;
  /** 12-digit APAAR ID (Academic Bank of Credits); missing on some records */
  apaar?: string;
  /** Joins in a later term (imported) */
  joins?: string;
  /** Signs in to the Student portal (the prototype's student persona) */
  persona?: boolean;
};

const apaar = (n: number) => String(400_000_000_000 + n * 7_919_113).slice(0, 12);
const roster = [...new Map(rosterCourses.flatMap((c) => c.students.map((st) => [st.id, st] as const))).values()];
const NO_APAAR = new Set(['psy23-036', 'psy22-030', 'psy22-008']);

export const STUDENTS: Student[] = [
  ...roster.map((st, i): Student => ({
    id: st.id,
    name: st.name,
    initials: st.initials,
    roll: st.roll,
    programme: st.programme,
    dept: 'Psychology',
    semester: st.id.startsWith('psy23') ? 3 : 5,
    section: 'Section A',
    email: st.email,
    status: 'active',
    apaar: NO_APAAR.has(st.id) ? undefined : apaar(i + 1),
  })),
  { id: '22cs1047', name: 'Arjun R', initials: 'AR', roll: '22CS1047', programme: 'B.Tech CS', dept: 'Computer Science', semester: 6, section: 'Section B', email: 'arjun.r@ku.edu.in', status: 'active', apaar: apaar(40), persona: true },
  { id: '22cs1088', name: 'Rohan V', initials: 'RV', roll: '22CS1088', programme: 'B.Tech CS', dept: 'Computer Science', semester: 6, section: 'Section B', email: 'rohan.v@ku.edu.in', status: 'active', apaar: apaar(41) },
  { id: 'psy23-061', name: 'Divya Menon', initials: 'DM', roll: 'PSY23-061', programme: 'BA Psychology', dept: 'Psychology', semester: 3, section: 'Section A', email: 'divya.menon@student.demo', status: 'hold', hold: 'Hall ticket on hold: attendance 71.2%, condonation pending', apaar: apaar(42) },
  { id: '24co3015', name: 'Kiran S', initials: 'KS', roll: '24CO3015', programme: 'B.Com', dept: 'Commerce', semester: 4, section: 'Section A', email: 'kiran.s@ku.edu.in', status: 'active', apaar: undefined },
  { id: '24en1009', name: 'Nisha P', initials: 'NP', roll: '24EN1009', programme: 'BA English', dept: 'English', semester: 5, section: 'Section A', email: 'nisha.p@ku.edu.in', status: 'active', apaar: apaar(43) },
  { id: '21ps1102', name: 'Karthik Rao', initials: 'KR', roll: '21PS1102', programme: 'BA Psychology', dept: 'Psychology', semester: 6, section: 'Section A', email: 'karthik.r@alumni.ku.edu.in', status: 'alumni', apaar: apaar(44) },
];

/* ── Import: Even 2027 lateral entries into BA Psychology Semester 4 (the sample CSV) ── */
export type ImportIssue =
  | { kind: 'fixed'; field: string; from: string; to: string; why: string }
  | { kind: 'needs'; field: string; text: string; options: { id: string; label: string; value?: string }[] };
export type ImportRow = { line: number; name: string; roll: string; dob: string; email: string; programme: string; apaar: string; phone: string; issues: ImportIssue[] };

export const IMPORT_FILE = { name: 'even-2027-lateral-entry.csv', rows: 10, from: 'Admissions office · uploaded 23 Nov' };

export const IMPORT_ROWS: ImportRow[] = [
  { line: 2, name: 'Riya Sharma', roll: 'PSY25-101', dob: '2006-03-14', email: 'riya.sharma@student.demo', programme: 'BA Psychology', apaar: '418302957716', phone: '98450 11203', issues: [{ kind: 'fixed', field: 'Name', from: 'RIYA SHARMA', to: 'Riya Sharma', why: 'Names are stored in title case' }] },
  { line: 3, name: 'Mohammed Irfan', roll: 'PSY25-102', dob: '2005-11-02', email: 'mohammed.irfan@student.demo', programme: 'BA Psychology', apaar: '418302966102', phone: '90080 22314', issues: [{ kind: 'fixed', field: 'Date of birth', from: '02/11/2005', to: '2005-11-02', why: 'Dates read as day/month/year, stored as year-month-day' }] },
  { line: 4, name: 'Lakshmi Narayanan', roll: 'PSY25-103', dob: '2006-01-21', email: 'lakshmi.n@student.demo', programme: 'BA Psychology', apaar: '418302970045', phone: '94480 70021', issues: [] },
  { line: 5, name: 'Aditya Kulkarni', roll: 'PSY25-104', dob: '2005-08-30', email: 'aditya.k@student.demo', programme: 'BA Psychology', apaar: '418302981137', phone: '99000 31876', issues: [{ kind: 'fixed', field: 'Programme', from: 'B.A Psych', to: 'BA Psychology', why: 'Matched to the programme list' }] },
  { line: 6, name: 'Sara Thomas', roll: 'PSY25-105', dob: '2006-05-09', email: 'sara.thomas@student.demo', programme: 'BA Psychology', apaar: '418302990421', phone: '98861 40912', issues: [] },
  { line: 7, name: 'Harsh Vardhan', roll: 'PSY25-106', dob: '2005-12-17', email: 'harsh.v@student.demo', programme: 'BA Psychology', apaar: '41830299', phone: '97411 22987', issues: [{ kind: 'needs', field: 'APAAR ID', text: 'The APAAR ID has 8 digits; it needs 12. Credits can’t be uploaded to the Academic Bank of Credits without it.', options: [{ id: 'later', label: 'Import now and flag the ID as missing' }, { id: 'skip', label: 'Leave this student out for now' }] }] },
  { line: 8, name: 'Pooja Reddy', roll: 'PSY25-107', dob: '2006-02-25', email: 'pooja.reddy@student.demo', programme: 'BA Psychology', apaar: '418303004468', phone: '90363 55102', issues: [{ kind: 'fixed', field: 'Phone', from: '+91-9036355102', to: '90363 55102', why: 'Phone numbers stored without the country code' }] },
  { line: 9, name: 'Nikhil Joseph', roll: 'PSY25-107', dob: '2006-07-04', email: 'nikhil.j@student.demo', programme: 'BA Psychology', apaar: '418303011290', phone: '98451 66230', issues: [{ kind: 'needs', field: 'Roll number', text: 'PSY25-107 is also on line 8 (Pooja Reddy). Roll numbers must be unique.', options: [{ id: 'next', label: 'Give Nikhil the next free number, PSY25-111', value: 'PSY25-111' }, { id: 'skip', label: 'Leave this student out for now' }] }] },
  { line: 10, name: 'Ayesha Khan', roll: 'PSY25-108', dob: '2006-04-12', email: 'ayesha.khan@student.demo', programme: 'BA Psychology', apaar: '418303020873', phone: '98804 71456', issues: [{ kind: 'fixed', field: 'Email', from: '(empty)', to: 'ayesha.khan@student.demo', why: 'Made from the college pattern firstname.lastname@student.demo' }] },
  { line: 11, name: 'Rahul Menon', roll: 'PSY25-109', dob: '2005-10-19', email: 'rahul.menon@student.demo', programme: 'BA Psychology', apaar: '418303031554', phone: '99459 80347', issues: [] },
];
