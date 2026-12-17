/**
 * SAMPLE DATA for 11 Students (Figma 32:3118). Not real records.
 * Replace with API data; keep the shapes.
 */

export type Risk = 'high' | 'watch' | 'late' | 'ontrack';
export type CourseName = 'Cognitive' | 'Research Methods' | 'Environmental';

export type Activity = { id: string; text: string; date: string; tone: 'danger' | 'neutral' | 'success' | 'warning' };

export type Student = {
  id: string;
  name: string;
  initials: string;
  roll: string;
  programme: string;
  sem: number;
  course: CourseName;
  /** % this semester */
  attendance: number;
  /** % at the start of the semester, for "down from" */
  attendanceStart: number;
  work: { done: number; total: number };
  onTime: number;
  quizAvg: number;
  risk: Risk;
  /** Sort key for "Last active", in days ago */
  lastActiveDays: number;
  atRisk: boolean;
  advisee: boolean;
  missedThisWeek: boolean;
  email: string;
  summary: string;
  summarySource: string;
  activity: Activity[];
  notes: { id: string; text: string; date: string }[];
};

const lastActive = (d: number) => (d === 0 ? 'Today' : d === 1 ? 'Yesterday' : `${d} days ago`);
export const lastActiveLabel = lastActive;

type Seed = Omit<Student, 'initials' | 'programme' | 'sem' | 'email' | 'summary' | 'summarySource' | 'activity' | 'notes'> &
  Partial<Pick<Student, 'summary' | 'activity' | 'notes'>>;

const SOURCE = 'from attendance, submissions and quiz scores';

const seeds: Seed[] = [
  {
    id: 's1',
    name: 'Aarav Mehta',
    roll: 'PSY23-014',
    course: 'Cognitive',
    attendance: 64,
    attendanceStart: 86,
    work: { done: 3, total: 5 },
    onTime: 3,
    quizAvg: 8.0,
    risk: 'high',
    lastActiveDays: 2,
    atRisk: true,
    advisee: true,
    missedThisWeek: true,
    summary:
      'Attendance fell after week 3, mostly Monday 09:00. He missed 2 submissions but scores 8 of 10 on quizzes. This looks like a scheduling or engagement issue, not a gap in understanding.',
    activity: [
      { id: 'a1', text: 'Absent from Cognitive Psychology 09:00', date: 'Mon 23 Nov', tone: 'danger' },
      { id: 'a2', text: 'Logged in, opened Week 6 notes', date: 'Sun 22 Nov', tone: 'neutral' },
      { id: 'a3', text: 'Submitted Assignment 2, 2 days late', date: 'Thu 19 Nov', tone: 'warning' },
      { id: 'a4', text: 'Quiz 4 scored 8 of 10', date: 'Tue 17 Nov', tone: 'success' },
      { id: 'a5', text: 'Absent from Cognitive Psychology 09:00', date: 'Mon 16 Nov', tone: 'danger' },
    ],
    notes: [
      { id: 'n1', text: 'Mentioned a part-time job on Monday mornings.', date: '12 Nov' },
      { id: 'n2', text: 'Strong in class discussion when present.', date: '2 Oct' },
    ],
  },
  { id: 's2', name: 'Rohan Iyer', roll: 'PSY23-021', course: 'Cognitive', attendance: 71, attendanceStart: 82, work: { done: 5, total: 5 }, onTime: 5, quizAvg: 7.4, risk: 'watch', lastActiveDays: 0, atRisk: true, advisee: false, missedThisWeek: true },
  { id: 's3', name: 'Tanvi Deshpande', roll: 'PSY23-033', course: 'Cognitive', attendance: 71, attendanceStart: 79, work: { done: 4, total: 5 }, onTime: 4, quizAvg: 6.8, risk: 'watch', lastActiveDays: 1, atRisk: true, advisee: true, missedThisWeek: false },
  { id: 's4', name: 'Ananya Rao', roll: 'PSY23-007', course: 'Research Methods', attendance: 74, attendanceStart: 80, work: { done: 4, total: 6 }, onTime: 4, quizAvg: 7.1, risk: 'watch', lastActiveDays: 3, atRisk: false, advisee: false, missedThisWeek: true },
  { id: 's5', name: 'Niharika S', roll: 'PSY23-041', course: 'Cognitive', attendance: 86, attendanceStart: 88, work: { done: 3, total: 5 }, onTime: 2, quizAvg: 7.9, risk: 'late', lastActiveDays: 0, atRisk: false, advisee: true, missedThisWeek: false },
  { id: 's6', name: 'Dev Malhotra', roll: 'PSY23-012', course: 'Environmental', attendance: 84, attendanceStart: 85, work: { done: 4, total: 4 }, onTime: 4, quizAvg: 8.2, risk: 'ontrack', lastActiveDays: 0, atRisk: false, advisee: false, missedThisWeek: false },
  { id: 's7', name: 'Kavya Raman', roll: 'PSY23-029', course: 'Cognitive', attendance: 93, attendanceStart: 92, work: { done: 5, total: 5 }, onTime: 5, quizAvg: 9.1, risk: 'ontrack', lastActiveDays: 0, atRisk: false, advisee: true, missedThisWeek: false },
  { id: 's8', name: 'Ishaan Kapoor', roll: 'PSY23-018', course: 'Cognitive', attendance: 79, attendanceStart: 84, work: { done: 4, total: 5 }, onTime: 4, quizAvg: 7.6, risk: 'ontrack', lastActiveDays: 0, atRisk: false, advisee: false, missedThisWeek: true },
  { id: 's9', name: 'Meera Pillai', roll: 'PSY23-036', course: 'Cognitive', attendance: 100, attendanceStart: 100, work: { done: 5, total: 5 }, onTime: 5, quizAvg: 9.4, risk: 'ontrack', lastActiveDays: 0, atRisk: false, advisee: false, missedThisWeek: false },
  { id: 's10', name: 'Farhan Qureshi', roll: 'PSY23-015', course: 'Cognitive', attendance: 100, attendanceStart: 97, work: { done: 5, total: 5 }, onTime: 5, quizAvg: 8.7, risk: 'ontrack', lastActiveDays: 0, atRisk: false, advisee: true, missedThisWeek: false },
  { id: 's11', name: 'Sana Iqbal', roll: 'PSY23-039', course: 'Research Methods', attendance: 88, attendanceStart: 90, work: { done: 6, total: 6 }, onTime: 6, quizAvg: 8.5, risk: 'ontrack', lastActiveDays: 1, atRisk: false, advisee: false, missedThisWeek: false },
  { id: 's12', name: 'Arjun Nair', roll: 'PSY23-003', course: 'Environmental', attendance: 90, attendanceStart: 91, work: { done: 4, total: 4 }, onTime: 4, quizAvg: 8.0, risk: 'ontrack', lastActiveDays: 0, atRisk: false, advisee: true, missedThisWeek: false },
  { id: 's13', name: 'Priya Venkatesh', roll: 'PSY23-044', course: 'Research Methods', attendance: 92, attendanceStart: 90, work: { done: 6, total: 6 }, onTime: 6, quizAvg: 8.9, risk: 'ontrack', lastActiveDays: 0, atRisk: false, advisee: false, missedThisWeek: false },
  { id: 's14', name: 'Kabir Sethi', roll: 'PSY23-025', course: 'Environmental', attendance: 81, attendanceStart: 83, work: { done: 3, total: 4 }, onTime: 3, quizAvg: 7.2, risk: 'ontrack', lastActiveDays: 1, atRisk: false, advisee: false, missedThisWeek: false },
  { id: 's15', name: 'Riya Banerjee', roll: 'PSY23-031', course: 'Cognitive', attendance: 95, attendanceStart: 94, work: { done: 5, total: 5 }, onTime: 5, quizAvg: 9.0, risk: 'ontrack', lastActiveDays: 0, atRisk: false, advisee: false, missedThisWeek: false },
  { id: 's16', name: 'Aditya Kulkarni', roll: 'PSY23-002', course: 'Research Methods', attendance: 85, attendanceStart: 87, work: { done: 5, total: 6 }, onTime: 5, quizAvg: 7.7, risk: 'ontrack', lastActiveDays: 2, atRisk: false, advisee: false, missedThisWeek: false },
  { id: 's17', name: 'Zoya Khan', roll: 'PSY23-047', course: 'Environmental', attendance: 89, attendanceStart: 88, work: { done: 4, total: 4 }, onTime: 4, quizAvg: 8.3, risk: 'ontrack', lastActiveDays: 0, atRisk: false, advisee: false, missedThisWeek: false },
  { id: 's18', name: 'Nikhil Joshi', roll: 'PSY23-019', course: 'Cognitive', attendance: 83, attendanceStart: 86, work: { done: 5, total: 5 }, onTime: 5, quizAvg: 7.5, risk: 'ontrack', lastActiveDays: 0, atRisk: false, advisee: false, missedThisWeek: false },
];

const initialsOf = (name: string) =>
  name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

const genericSummary = (s: Seed) => {
  const first = s.name.split(' ')[0];
  if (s.risk === 'watch')
    return `${first}’s attendance is ${s.attendance}%, down from ${s.attendanceStart}%. Submissions are ${s.onTime} of ${s.work.total} on time and quizzes average ${s.quizAvg.toFixed(1)} of 10. A short check-in now may stop the slide.`;
  if (s.risk === 'late')
    return `${first} attends well (${s.attendance}%) but ${s.work.total - s.onTime} submissions came in late. Quiz scores are steady at ${s.quizAvg.toFixed(1)} of 10, so this looks like a time-management issue.`;
  return `${first} is on track: ${s.attendance}% attendance, ${s.onTime} of ${s.work.total} submissions on time and a quiz average of ${s.quizAvg.toFixed(1)} of 10. Nothing needs your attention.`;
};

const genericActivity = (s: Seed): Activity[] => [
  s.missedThisWeek
    ? { id: 'g1', text: `Absent from ${s.course === 'Cognitive' ? 'Cognitive Psychology' : s.course === 'Environmental' ? 'Environmental Psychology' : 'Research Methods'}`, date: 'Mon 23 Nov', tone: 'danger' }
    : { id: 'g1', text: 'Attended all sessions this week', date: 'Mon 23 Nov', tone: 'success' },
  { id: 'g2', text: 'Logged in, opened Week 6 notes', date: s.lastActiveDays === 0 ? 'Tue 24 Nov' : 'Sun 22 Nov', tone: 'neutral' },
];

export const sampleStudents: Student[] = seeds.map((s) => ({
  ...s,
  initials: initialsOf(s.name),
  programme: 'BA Psychology',
  sem: 3,
  email: `${s.name.toLowerCase().replace(/[^a-z]+/g, '.')}@ken.edu.in`,
  summary: s.summary ?? genericSummary(s),
  summarySource: SOURCE,
  activity: s.activity ?? genericActivity(s),
  notes: s.notes ?? [],
}));

export const sampleSummaryGeneratedAt = '08:02';
