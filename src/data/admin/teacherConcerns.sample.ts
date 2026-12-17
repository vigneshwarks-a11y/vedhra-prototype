/**
 * Complaints from students about a teacher (sample data). They follow a separate, confidential path:
 * KAI never answers them itself and never shows them to the teacher named. They go to the HOD of the teacher's
 * department (or the Dean when the complaint is about an HOD). Harassment goes straight to the Internal Complaints
 * Committee, as the law requires. The student can stay anonymous to the teacher.
 */
export type ConcernKind = 'marking' | 'conduct' | 'classes' | 'harassment';
export type TeacherConcern = {
  id: string;
  kind: ConcernKind;
  /** What the student wrote (shortened) */
  text: string;
  /** Shown to admins; never to the teacher */
  student: string;
  studentLine: string;
  anonymous: boolean;
  teacher: string;
  course: string;
  dept: string;
  /** Who handles it */
  owner: string;
  raised: string;
  daysOpen: number;
  /** Similar complaints about the same teacher this term */
  similar: number;
  evidence: string[];
};

export const CONCERN_KIND: Record<ConcernKind, { label: string; route: string; tone: 'warning' | 'danger' | 'neutral' }> = {
  marking: { label: 'Unfair marking', route: 'HOD reviews the marks', tone: 'warning' },
  conduct: { label: 'Behaviour in class', route: 'HOD meets the teacher', tone: 'warning' },
  classes: { label: 'Classes not taken', route: 'HOD checks attendance records', tone: 'neutral' },
  harassment: { label: 'Harassment', route: 'Internal Complaints Committee', tone: 'danger' },
};

export const TEACHER_CONCERNS: TeacherConcern[] = [
  {
    id: 'tc1',
    kind: 'marking',
    text: 'Internal 2 marks for our section are much lower than the other section for the same paper. Three of us asked to see the answer scripts and were told no.',
    student: 'Ananya Rao',
    studentLine: 'B.Tech CSE · Year 2 · Section B',
    anonymous: true,
    teacher: 'Dr. R. Menon',
    course: 'CS204 Data Structures',
    dept: 'Computer Science',
    owner: 'Dr. S. Kulkarni, HOD Computer Science',
    raised: '15 Dec',
    daysOpen: 2,
    similar: 4,
    evidence: ['Section B average 11.2 of 25 vs Section A 17.8', '4 similar complaints from Section B this term', 'Script viewing is allowed under the exam policy (clause 6.2)'],
  },
  {
    id: 'tc2',
    kind: 'conduct',
    text: 'The teacher makes fun of students who ask questions in class. Many of us have stopped asking.',
    student: 'Rahul Verma',
    studentLine: 'BBA · Year 1',
    anonymous: true,
    teacher: 'Prof. A. Shah',
    course: 'BBA102 Business Economics',
    dept: 'Management',
    owner: 'Dr. N. Iyer, HOD Management',
    raised: '12 Dec',
    daysOpen: 5,
    similar: 2,
    evidence: ['Course feedback score 2.6 of 5 (department 3.9)', '2 similar complaints this term'],
  },
  {
    id: 'tc3',
    kind: 'harassment',
    text: 'Messages from a faculty member late at night that made me uncomfortable. I have screenshots.',
    student: 'Name withheld',
    studentLine: 'B.Sc · Year 3',
    anonymous: true,
    teacher: 'Name held by the committee',
    course: '—',
    dept: 'Sciences',
    owner: 'Internal Complaints Committee (chair: Dr. M. Pillai)',
    raised: '16 Dec',
    daysOpen: 1,
    similar: 0,
    evidence: ['Screenshots attached by the student (visible to the committee only)'],
  },
];
