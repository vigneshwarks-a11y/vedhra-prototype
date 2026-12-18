/**
 * SAMPLE DATA · Student pages added from Ken42's sidebar (16 Dec 2026): Course Enrolment, Electives, Documents,
 * Hostel notices, Resources, Career Events, Career Mentorship. Same student as the rest of the portal
 * (Arjun R, Semester 6, B.Tech CS, 84 of 160 credits, end-sems 27 Jan to 5 Feb).
 */
import type { BadgeTone } from '@/components/primitives';
import type { IconName } from '@/components/Icon';

/* ── Course Enrolment ── */
export type EnrolledCourse = { code: string; title: string; type: 'Core' | 'Lab' | 'Elective'; credits: number; faculty: string };
export const enrolledCourses: EnrolledCourse[] = [
  { code: 'CS-601', title: 'Data Structures', type: 'Core', credits: 4, faculty: 'Dr. Meera Iyer' },
  { code: 'CS-602', title: 'Operating Systems', type: 'Core', credits: 4, faculty: 'Prof. Rahul Desai' },
  { code: 'CS-603', title: 'Database Management Systems', type: 'Core', credits: 4, faculty: 'Dr. Kavita Menon' },
  { code: 'CS-604', title: 'Computer Networks', type: 'Core', credits: 3, faculty: 'Prof. Rahul Desai' },
  { code: 'CS-605', title: 'Software Engineering', type: 'Core', credits: 3, faculty: 'Prof. Anil Shah' },
  { code: 'MA-601', title: 'Discrete Mathematics', type: 'Core', credits: 3, faculty: 'Dr. Nandini Rao' },
];

export type SemesterRow = { sem: number; dates: string; credits: number | null; status: string; tone: BadgeTone };
export const semesters: SemesterRow[] = [
  { sem: 1, dates: 'Jan – May 2024', credits: 20, status: 'Completed', tone: 'success' },
  { sem: 2, dates: 'Jul – Dec 2024', credits: 22, status: 'Completed', tone: 'success' },
  { sem: 3, dates: 'Jan – May 2025', credits: 21, status: 'Completed', tone: 'success' },
  { sem: 4, dates: 'Jul – Dec 2025', credits: 21, status: 'Completed', tone: 'success' },
  { sem: 5, dates: 'Jan – May 2026', credits: 21, status: 'Completed', tone: 'success' },
  { sem: 6, dates: 'Jul – Dec 2026', credits: 21, status: 'Submitted', tone: 'info' },
  { sem: 7, dates: 'Jan – May 2027', credits: null, status: 'Opens 5 Jan', tone: 'neutral' },
  { sem: 8, dates: 'Jul – Dec 2027', credits: null, status: 'Upcoming', tone: 'neutral' },
];

/* ── Electives (Semester 7 picks) ── */
export type Elective = {
  code: string;
  title: string;
  kind: 'Professional' | 'Open' | 'Audit';
  credits: number;
  seatsLeft: number | null;
  seats: number | null;
  clash: 'none' | 'unknown';
  /** Why it fits, shown behind an info icon */
  fit: string[];
};
export const electives: Elective[] = [
  { code: 'CS-711', title: 'Machine Learning', kind: 'Professional', credits: 3, seatsLeft: 12, seats: 60, clash: 'none', fit: ['A in Data Structures', 'No clash with your classes', '18 classmates picked it'] },
  { code: 'CS-712', title: 'Cloud Computing', kind: 'Professional', credits: 3, seatsLeft: 30, seats: 60, clash: 'none', fit: ['Builds on Operating Systems', 'No clash with your classes'] },
  { code: 'MG-711', title: 'Entrepreneurship', kind: 'Open', credits: 3, seatsLeft: 0, seats: 70, clash: 'none', fit: ['Full: you would join the waitlist', 'Fits your Alumni Network interest'] },
  { code: 'MG-712', title: 'Digital Marketing', kind: 'Open', credits: 3, seatsLeft: 62, seats: 70, clash: 'none', fit: ['No clash with your classes', '8 learners picked it'] },
  { code: 'HU-711', title: 'Creative Writing', kind: 'Open', credits: 2, seatsLeft: null, seats: null, clash: 'unknown', fit: ['Timetable not published yet, so a clash can’t be ruled out'] },
  { code: 'CS-710', title: 'Professional Ethics and IPR', kind: 'Audit', credits: 0, seatsLeft: 56, seats: 70, clash: 'none', fit: ['Required audit course, no credits'] },
];
/** Already picked, in order */
export const electivePicksSeed = ['CS-711', 'CS-710'];

/* ── Documents ── */
export type DocStatus = 'action' | 'office' | 'verified' | 'issued';
export type StudentDoc = { id: string; title: string; purpose: string; by: string; date: string; status: DocStatus };
export const DOC_STATUS: Record<DocStatus, { label: string; tone: BadgeTone }> = {
  action: { label: 'Needs your action', tone: 'warning' },
  office: { label: 'With the office', tone: 'info' },
  verified: { label: 'Verified', tone: 'success' },
  issued: { label: 'Issued to you', tone: 'neutral' },
};
export const studentDocs: StudentDoc[] = [
  { id: 'd1', title: 'Income certificate 2025–26', purpose: 'Merit scholarship', by: 'Finance office', date: 'Due 15 Dec', status: 'action' },
  { id: 'd2', title: 'Bonafide certificate', purpose: 'Education loan', by: 'Academic office', date: 'Asked 28 Nov', status: 'office' },
  { id: 'd3', title: 'Semester 5 grade card', purpose: 'Results', by: 'Exam cell', date: '12 Jun', status: 'issued' },
  { id: 'd4', title: 'Fee receipt · Aug 2026', purpose: 'Fees', by: 'Finance office', date: '18 Aug', status: 'issued' },
  { id: 'd5', title: 'Class 12 marksheet', purpose: 'Admission', by: 'Admissions', date: '20 Jul 2023', status: 'verified' },
  { id: 'd6', title: 'Class 10 marksheet', purpose: 'Admission', by: 'Admissions', date: '20 Jul 2023', status: 'verified' },
  { id: 'd7', title: 'Aadhaar card', purpose: 'ID proof', by: 'Admissions', date: '20 Jul 2023', status: 'verified' },
  { id: 'd8', title: 'Transfer certificate', purpose: 'Admission', by: 'Admissions', date: '20 Jul 2023', status: 'verified' },
];

/* ── Hostel notices ── */
export type HostelMessage = { title: string; from: string; channel: string; date: string; body: string };
export const hostelMessages: HostelMessage[] = [
  { title: 'Water supply off in Block C', from: 'Hostel office', channel: 'Notice', date: 'Tue 1 Dec', body: 'Sat 5 Dec, 10:00 to 13:00. Store water the night before.' },
  { title: 'Room inspection', from: 'Warden', channel: 'Notice', date: 'Mon 30 Nov', body: 'Wed 2 Dec, after 18:00. Keep the room unlocked or be present.' },
  { title: 'Welcome to your hostel', from: 'Hostel office', channel: 'Email', date: '21 Jul', body: 'Block C, Room 214. Curfew 23:00. Warden desk 08:00 to 20:00.' },
  { title: 'Hostel fee received', from: 'Finance office', channel: 'Email', date: '2 May', body: '₹18,000 for the Autumn term, included in your term fee.' },
  { title: 'Your hostel room is allotted', from: 'Hostel office', channel: 'Email', date: '1 May', body: 'C-214, shared with Rohan M (B.Tech ECE).' },
];

/* ── Resources ── */
export type ResourceCat = 'assessments' | 'content' | 'courses' | 'workshops' | 'external';
export const RESOURCE_CATS: { id: ResourceCat; label: string }[] = [
  { id: 'assessments', label: 'Assessments' },
  { id: 'content', label: 'Content bank' },
  { id: 'courses', label: 'Courses' },
  { id: 'workshops', label: 'Workshops' },
  { id: 'external', label: 'External' },
];
export type CareerResource = { id: string; title: string; about: string; cat: ResourceCat; tag?: 'Required' | 'Recommended'; format: string; saved?: boolean };
export const careerResources: CareerResource[] = [
  { id: 'r1', title: 'Aptitude practice set', about: '120 questions with worked answers', cat: 'assessments', tag: 'Recommended', format: 'PDF · 1 MB' },
  { id: 'r2', title: 'Placement handbook 2026–27', about: 'Calendar, one-offer rule, dress code', cat: 'content', tag: 'Required', format: 'PDF · 2 MB' },
  { id: 'r3', title: 'One-page résumé template', about: 'The format the placement office approves fastest', cat: 'content', tag: 'Required', format: 'DOCX · 80 KB', saved: true },
  { id: 'r4', title: 'NOC template for internships', about: 'Signed by your HoD before you start', cat: 'content', tag: 'Required', format: 'PDF · 60 KB' },
  { id: 'r5', title: 'Internship weekly log samples', about: 'Three approved logs, three sent back', cat: 'content', format: 'PDF · 1 MB', saved: true },
  { id: 'r6', title: 'Data structures interview checklist', about: 'Topics every software interview touches', cat: 'courses', tag: 'Recommended', format: 'PDF · 1 MB', saved: true },
  { id: 'r7', title: 'SQL for interviews', about: '6 short videos with practice queries', cat: 'courses', format: 'Video · 48 min' },
  { id: 'r8', title: 'Group discussion workshop', about: 'Recording of the 20 Nov session', cat: 'workshops', format: 'Video · 1 h 10 min', saved: true },
  { id: 'r9', title: 'Mock tests on PrepPortal', about: 'Free access with your college email', cat: 'external', format: 'Link' },
  { id: 'r10', title: 'LinkedIn profile course', about: 'LinkedIn Learning, 1 hour', cat: 'external', format: 'Link', saved: true },
];

/* ── Career Events ── */
export type CareerEvent = { id: string; title: string; kind: string; when: string; where: string; seats: string; past?: boolean; registered?: boolean };
export const careerEvents: CareerEvent[] = [
  { id: 'e1', title: 'Résumé review workshop', kind: 'Workshop', when: 'Thu 3 Dec · 14:00', where: 'Seminar hall 2', seats: '12 left' },
  { id: 'e2', title: 'Mock interview day', kind: 'Practice', when: 'Thu 3 Dec · 10:00', where: 'Placement cell', seats: '4 left', registered: true },
  { id: 'e3', title: 'Graduate career fair: technology and product', kind: 'Fair', when: 'Sat 12 Dec · 09:30', where: 'Main auditorium', seats: 'Open' },
  { id: 'e4', title: 'Consulting case interview bootcamp', kind: 'Workshop', when: 'Wed 16 Dec · 15:00', where: 'Online', seats: '40 left' },
  { id: 'e5', title: 'Alumni talk: from intern to SDE', kind: 'Talk', when: 'Fri 18 Dec · 17:00', where: 'Online', seats: 'Open' },
  { id: 'e6', title: 'Aptitude test practice', kind: 'Practice', when: 'Fri 20 Nov · 10:00', where: 'Lab 4', seats: '', past: true, registered: true },
  { id: 'e7', title: 'Pre-placement talk: Infosys', kind: 'Talk', when: 'Sat 14 Nov · 11:00', where: 'Main auditorium', seats: '', past: true, registered: true },
];

/* ── Career Mentorship ── */
export const mentor = { name: 'Sarah Jenkins', initials: 'SJ', role: 'Career counsellor', since: '8 May 2026', room: 'Placement cell, Room 103' };
export type MentorSession = { id: string; topic: string; when: string; mode: string; past?: boolean };
export const mentorSessions: MentorSession[] = [
  { id: 'm1', topic: 'Final-round interview preparation', when: 'Fri 4 Dec · 10:00 – 10:45', mode: 'In person' },
  { id: 'm2', topic: 'Résumé feedback: Software Engineer', when: 'Fri 27 Nov · 16:00 – 16:30', mode: 'Online', past: true },
  { id: 'm3', topic: 'Choosing between product and service roles', when: 'Fri 6 Nov · 16:00 – 16:30', mode: 'In person', past: true },
];
export const mentorSlots = ['Tue 8 Dec · 16:00', 'Thu 10 Dec · 11:00', 'Fri 11 Dec · 16:00'];
export const mentorTopics = ['Interview practice', 'Résumé review', 'Career choice', 'Offer decision'];

/** Icons for resource categories */
export const RESOURCE_ICON: Record<ResourceCat, IconName> = { assessments: 'quiz', content: 'file', courses: 'book', workshops: 'video', external: 'link' };
