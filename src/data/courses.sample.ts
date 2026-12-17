/**
 * SAMPLE DATA for F02 Courses (Figma 62:2) and the course workspace header (F02.1 112:15213,
 * F02.2 114:16662). Not real records. PSY-512 and PSY-503 detail data is invented in the same shape
 * (DESIGN §10: "other courses' detail views use the same layouts"). Tab content lives in
 * courseOverview / courseDiscussion / courseInsights / courseSettings .sample.ts.
 */
import type { BadgeTone } from '@/components/primitives';

export type CourseTone = 'info' | 'success' | 'warning' | 'danger';
export type CourseIcon = 'brain' | 'idea' | 'quiz' | 'layers';

export type RosterStudent = { id: string; name: string; roll: string; attendance: number };

export type ScheduleSlot = { day: string; time: string; room: string };

export type Course = {
  id: string;
  code: string;
  title: string;
  /** Card meta: "PSY-301 · Sem 3 · BA Psychology" */
  cardMeta: string;
  /** Detail meta under the title */
  detailMeta: string;
  semester: 3 | 5;
  tone: CourseTone;
  icon: CourseIcon;
  credits: string;
  kind: string;
  students: { label: string; tone: BadgeTone };
  cardNote: string;
  sessionsMarked: number;
  sessionsPending: number;
  roster: RosterStudent[];
  schedule: ScheduleSlot[];
  insight?: {
    title: string;
    body: string;
    source: string;
    draft: string;
    draftSource: string;
  };
  note: { text: string; source: string };
};

export const courses: Course[] = [
  {
    id: 'psy-301',
    code: 'PSY-301',
    title: 'Cognitive Psychology',
    cardMeta: 'PSY-301 · Sem 3 · BA Psychology',
    detailMeta: 'PSY-301 · Section A · Semester 3 · 4 credits · Core · 8 students',
    semester: 3,
    tone: 'info',
    icon: 'brain',
    credits: '4 credits',
    kind: 'Core',
    students: { label: '8 students', tone: 'success' },
    cardNote: '3 at risk · a recap on working memory is drafted',
    sessionsMarked: 14,
    sessionsPending: 1,
    roster: [
      { id: 'psy23-014', name: 'Aarav Mehta', roll: 'PSY23-014', attendance: 64.3 },
      { id: 'psy23-031', name: 'Niharika S', roll: 'PSY23-031', attendance: 85.7 },
      { id: 'psy23-007', name: 'Rohan Iyer', roll: 'PSY23-007', attendance: 71.4 },
      { id: 'psy23-022', name: 'Kavya Raman', roll: 'PSY23-022', attendance: 92.9 },
      { id: 'psy23-045', name: 'Ishaan Kapoor', roll: 'PSY23-045', attendance: 78.6 },
      { id: 'psy23-052', name: 'Meera Pillai', roll: 'PSY23-052', attendance: 100 },
      { id: 'psy23-018', name: 'Tanvi Deshpande', roll: 'PSY23-018', attendance: 71.4 },
      { id: 'psy23-036', name: 'Farhan Qureshi', roll: 'PSY23-036', attendance: 100 },
    ],
    schedule: [
      { day: 'Mon · Lecture', time: '09:00-10:00', room: 'Room 201' },
      { day: 'Wed · Lecture', time: '09:00-10:00', room: 'Room 201' },
      { day: 'Fri · Tutorial', time: '11:00-12:00', room: 'Room 201' },
    ],
    insight: {
      title: '3 students are below 75%',
      body: 'Aarav Mehta, Rohan Iyer and Tanvi Deshpande each missed 2 of the last 4 Monday lectures. A short check-in message is drafted for you to edit before anything is sent.',
      source: '· from your roster and 14 marked sessions',
      draft:
        'Hi, I noticed you have missed 2 of our last 4 Monday lectures in Cognitive Psychology. Your attendance is now below 75%, which affects eligibility for Internal 2. Is something making Monday mornings hard? Reply here or see me after Wednesday’s lecture and we can work out a plan.',
      draftSource: 'Drafted by KAI from attendance for 14 marked sessions',
    },
    note: {
      text: 'Wednesday’s lecture is the last before Internal 2. A 10-minute recap on Baddeley’s model is ready from your Module 3 slides.',
      source: 'from Ask-this-course questions · updated 08:02',
    },
  },
  {
    id: 'psy-512',
    code: 'PSY-512',
    title: 'Environmental Psychology',
    cardMeta: 'PSY-512 · Sem 5 · B.Tech ECE (open elective)',
    detailMeta: 'PSY-512 · Open elective · Semester 5 · 3 credits · Elective · 5 students',
    semester: 5,
    tone: 'success',
    icon: 'idea',
    credits: '3 credits',
    kind: 'Elective',
    students: { label: '5 students', tone: 'success' },
    cardNote: 'Yesterday’s session is unmarked · 1 tap to mark',
    sessionsMarked: 11,
    sessionsPending: 1,
    roster: [
      { id: 'ece22-104', name: 'Arjun R', roll: 'ECE22-104', attendance: 90.9 },
      { id: 'ece22-117', name: 'Sneha Kulkarni', roll: 'ECE22-117', attendance: 81.8 },
      { id: 'ece22-121', name: 'Vikram Shah', roll: 'ECE22-121', attendance: 100 },
      { id: 'ece22-132', name: 'Divya Menon', roll: 'ECE22-132', attendance: 90.9 },
      { id: 'ece22-140', name: 'Kabir Anand', roll: 'ECE22-140', attendance: 81.8 },
    ],
    schedule: [
      { day: 'Mon · Lecture', time: '11:00-12:00', room: 'Lab 3B' },
      { day: 'Thu · Field study', time: '14:00-16:00', room: 'Lab 3B' },
    ],
    note: {
      text: 'Yesterday’s session is still unmarked. Everyone starts as present, so marking takes one tap per absentee.',
      source: 'from your timetable and attendance · updated 08:02',
    },
  },
  {
    id: 'psy-503',
    code: 'PSY-503',
    title: 'Research Methods',
    cardMeta: 'PSY-503 · Sem 5 · BA Psychology',
    detailMeta: 'PSY-503 · Section A · Semester 5 · 4 credits · Core · 5 students',
    semester: 5,
    tone: 'warning',
    icon: 'quiz',
    credits: '4 credits',
    kind: 'Core',
    students: { label: '5 students', tone: 'success' },
    cardNote: 'Ahead of plan · quiz on sampling ready to review',
    sessionsMarked: 13,
    sessionsPending: 0,
    roster: [
      { id: 'psy22-009', name: 'Ananya Iyer', roll: 'PSY22-009', attendance: 92.3 },
      { id: 'psy22-015', name: 'Rahul Verma', roll: 'PSY22-015', attendance: 84.6 },
      { id: 'psy22-021', name: 'Fatima Sheikh', roll: 'PSY22-021', attendance: 100 },
      { id: 'psy22-028', name: 'Nikhil Rao', roll: 'PSY22-028', attendance: 76.9 },
      { id: 'psy22-033', name: 'Simran Gill', roll: 'PSY22-033', attendance: 92.3 },
    ],
    schedule: [
      { day: 'Tue · Lecture', time: '10:00-11:00', room: 'Room 105' },
      { day: 'Thu · Lecture', time: '10:00-11:00', room: 'Room 105' },
    ],
    note: {
      text: 'You are one session ahead of plan. A 10-question quiz on sampling is drafted from Module 3 for you to review.',
      source: 'from your lesson plan and Module 3 slides · updated 08:02',
    },
  },
  {
    id: 'psy-305l',
    code: 'PSY-305L',
    title: 'Psychometrics Practicum',
    cardMeta: 'PSY-305L · Sem 3 · BA Psychology',
    detailMeta: 'PSY-305L · Batch B (enrolment open) · Semester 3 · 2 credits · Lab · No students yet',
    semester: 3,
    tone: 'danger',
    icon: 'layers',
    credits: '2 credits',
    kind: 'Lab',
    students: { label: 'No students yet', tone: 'warning' },
    cardNote: 'No roster yet · KAI can draft lab sheets from the syllabus',
    sessionsMarked: 0,
    sessionsPending: 0,
    roster: [],
    schedule: [{ day: 'Fri · Lab', time: '15:00-17:00', room: 'Psych Lab 2' }],
    note: {
      text: 'KAI can prepare lab sheets for the first 3 practicals while enrolment is open. Nothing is shared with students until you publish.',
      source: 'from the PSY-305L syllabus',
    },
  },
];

export const coursePrompts = [
  'Which course needs my attention this week?',
  'Summarise doubts across all courses',
  'Draft a recap for Cognitive Psychology',
];

export const findCourse = (id: string | undefined) => courses.find((c) => c.id === id?.toLowerCase());
