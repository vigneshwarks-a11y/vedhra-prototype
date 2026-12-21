/**
 * SAMPLE DATA · HOD Academics (Timetable and Attendance), Psychology, Odd 2026. Today is Tue 24 Nov 2026.
 * Dr. Mallika K's classes match her faculty timetable (data/timetable.sample.ts); `facKey` is the key of the
 * matching weekly-template entry, so a change published here moves the class in her portal. Nothing here is real.
 */

export type ClassKind = 'Lecture' | 'Tutorial' | 'Lab';
export type DeptClass = {
  id: string;
  /** JS weekday, 1 = Monday … 5 = Friday */
  day: number;
  start: string;
  end: string;
  code: string;
  title: string;
  kind: ClassKind;
  room: string;
  teacher: string;
  semester: number;
  students: number;
  /** Faculty weekly-template key (Dr. Mallika K's classes only) */
  facKey?: string;
};

const C = (id: string, day: number, start: string, end: string, code: string, title: string, kind: ClassKind, room: string, teacher: string, semester: number, students: number, facKey?: string): DeptClass => ({
  id,
  day,
  start,
  end,
  code,
  title,
  kind,
  room,
  teacher,
  semester,
  students,
  facKey,
});

/** The Psychology weekly timetable for Odd 2026 (BA Psychology, Semesters 3 and 5) */
export const DEPT_CLASSES: DeptClass[] = [
  C('psy301-mon', 1, '09:00', '10:00', 'PSY-301', 'Cognitive Psychology', 'Lecture', 'Room 201', 'mallika', 3, 8, 'cog-mon'),
  C('psy303-mon', 1, '10:00', '11:00', 'PSY-303', 'Statistics I', 'Lecture', 'Room 201', 'meenakshi', 3, 8),
  C('psy507-mon', 1, '11:00', '12:00', 'PSY-507', 'Social Psychology', 'Lecture', 'Room 114', 'arvind', 5, 10),
  C('psy503-mon', 1, '14:00', '15:00', 'PSY-503', 'Research Methods', 'Lecture', 'Room 114', 'mallika', 5, 5, 'rm-mon'),
  C('psy505-tue', 2, '09:00', '10:00', 'PSY-505', 'Clinical Psychology', 'Lecture', 'Room 114', 'rao', 5, 10),
  C('psy305-tue', 2, '10:00', '11:00', 'PSY-305', 'Personality', 'Lecture', 'Room 201', 'fathima', 3, 8),
  C('psy512-tue', 2, '11:00', '12:00', 'PSY-512', 'Environmental Psychology', 'Lecture', 'Lab 3B', 'mallika', 5, 5, 'env-tue'),
  C('psy301-wed', 3, '09:00', '10:00', 'PSY-301', 'Cognitive Psychology', 'Lecture', 'Room 201', 'mallika', 3, 8, 'cog-wed'),
  C('psy303-wed', 3, '10:00', '11:00', 'PSY-303', 'Statistics I', 'Lecture', 'Room 201', 'meenakshi', 3, 8),
  C('psy507-wed', 3, '14:00', '15:00', 'PSY-507', 'Social Psychology', 'Lecture', 'Room 114', 'arvind', 5, 10),
  C('psy505-thu', 4, '09:00', '10:00', 'PSY-505', 'Clinical Psychology', 'Lecture', 'Room 114', 'rao', 5, 10),
  C('psy512-thu', 4, '11:00', '12:00', 'PSY-512', 'Environmental Psychology', 'Lecture', 'Lab 3B', 'mallika', 5, 5, 'env-thu'),
  C('psy305-thu', 4, '12:00', '13:00', 'PSY-305', 'Personality', 'Tutorial', 'Room 201', 'fathima', 3, 8),
  C('psy503-thu', 4, '14:00', '16:00', 'PSY-503', 'Research Methods', 'Lab', 'Methods Lab', 'mallika', 5, 5, 'rm-thu'),
  C('psy303-fri', 5, '09:00', '10:00', 'PSY-303', 'Statistics I', 'Tutorial', 'Room 201', 'meenakshi', 3, 8),
  C('psy301-fri', 5, '11:00', '12:00', 'PSY-301', 'Cognitive Psychology', 'Tutorial', 'Room 201', 'mallika', 3, 8, 'cog-fri'),
  C('psy305l-fri', 5, '15:00', '17:00', 'PSY-305L', 'Psychometrics Practicum', 'Lab', 'Psych Lab 2', 'mallika', 3, 0, 'psy-fri'),
];

/**
 * The HOD's department, School of Computing: B.Tech CS Semester 6, the same week as the student portal's timetable
 * (data/student/timetable.sample.ts). Teachers are named in full (no faculty record in this sample).
 */
export const CS_CLASSES: DeptClass[] = [
  C('cs-ds-mon', 1, '09:00', '10:00', 'CS-601', 'Data Structures', 'Lecture', 'Room 304', 'Dr. Meera Iyer', 6, 64),
  C('cs-os-mon', 1, '10:00', '11:00', 'CS-602', 'Operating Systems', 'Lecture', 'Room 302', 'Prof. Rahul Desai', 6, 64),
  C('cs-dsl-mon', 1, '14:00', '16:00', 'CS-601L', 'Data Structures Lab', 'Lab', 'Lab 1', 'Dr. Meera Iyer', 6, 32),
  C('cs-dbms-tue', 2, '09:00', '10:00', 'CS-603', 'Database Management Systems', 'Lecture', 'Room 305', 'Dr. Kavita Menon', 6, 64),
  C('cs-cn-tue', 2, '10:00', '11:00', 'CS-604', 'Computer Networks', 'Lecture', 'Room 302', 'Prof. Rahul Desai', 6, 64),
  C('cs-dm-tue', 2, '14:00', '15:00', 'MA-601', 'Discrete Mathematics', 'Tutorial', 'Room 208', 'Dr. Nandini Rao', 6, 64),
  C('cs-os-wed', 3, '09:00', '10:00', 'CS-602', 'Operating Systems', 'Lecture', 'Room 302', 'Prof. Rahul Desai', 6, 64),
  C('cs-se-wed', 3, '11:00', '12:00', 'CS-605', 'Software Engineering', 'Lecture', 'Room 304', 'Prof. Anil Shah', 6, 64),
  C('cs-dbmsl-wed', 3, '14:00', '16:00', 'CS-603L', 'DBMS Lab', 'Lab', 'Lab 3', 'Dr. Kavita Menon', 6, 32),
  C('cs-ds-thu', 4, '09:00', '10:00', 'CS-601', 'Data Structures', 'Lecture', 'Room 304', 'Dr. Meera Iyer', 6, 64),
  C('cs-dm-thu', 4, '10:00', '11:00', 'MA-601', 'Discrete Mathematics', 'Lecture', 'Room 208', 'Dr. Nandini Rao', 6, 64),
  C('cs-cn-thu', 4, '14:00', '15:00', 'CS-604', 'Computer Networks', 'Lecture', 'Room 302', 'Prof. Rahul Desai', 6, 64),
  C('cs-dbms-fri', 5, '09:00', '10:00', 'CS-603', 'Database Management Systems', 'Lecture', 'Room 305', 'Dr. Kavita Menon', 6, 64),
  C('cs-se-fri', 5, '10:00', '11:00', 'CS-605', 'Software Engineering', 'Lecture', 'Room 304', 'Prof. Anil Shah', 6, 64),
  C('cs-osl-fri', 5, '14:00', '16:00', 'CS-602L', 'Operating Systems Lab', 'Lab', 'Lab 2', 'Prof. Rahul Desai', 6, 32),
];
export const CS_ROOMS = ['Room 208', 'Room 302', 'Room 304', 'Room 305', 'Lab 1', 'Lab 2', 'Lab 3'];
export const isCsClass = (id: string) => id.startsWith('cs-');

export const ROOMS = ['Room 114', 'Room 118', 'Room 201', 'Room 205', 'Lab 3B', 'Methods Lab', 'Psych Lab 2'];
/** Other fixed commitments a teacher has (not classes): a move can't land on these */
export const BUSY: { teacher: string; day: number; start: string; end: string; what: string }[] = [
  { teacher: 'mallika', day: 2, start: '15:00', end: '16:00', what: 'Mentorship, advisee group' },
  { teacher: 'mallika', day: 4, start: '10:00', end: '11:00', what: 'Office hours' },
];
/** Last teaching day of Odd 2026 (Term and calendar); the week after is for make-up classes */
export const TERM_LAST_DAY = '2026-11-27';
export const TT_TODAY = '2026-11-24';

/** Class moves that an approval in the Approvals inbox makes when the HOD approves it */
export const APPROVAL_MOVES: Record<string, { classId: string; fromDate: string; to: { date: string; start: string; end: string; room: string }; reason: string }> = {
  'AP-4107': { classId: 'psy301-fri', fromDate: '2026-11-27', to: { date: '2026-11-30', start: '11:00', end: '12:00', room: 'Room 201' }, reason: 'Exam invigilation, Hall 2' },
};

/* ── Attendance ── */

/** Attendance in courses taught by others (Dr. Mallika K's courses come from her own registers) */
export const OTHER_ATTENDANCE: { studentId: string; name: string; initials: string; roll: string; course: string; title: string; teacher: string; attended: number; marked: number }[] = [
  { studentId: 'psy23-061', name: 'Divya Menon', initials: 'DM', roll: 'PSY23-061', course: 'PSY-303', title: 'Statistics I', teacher: 'meenakshi', attended: 42, marked: 59 },
];

export type AttCase = {
  id: string;
  studentId: string;
  course: string;
  kind: 'OD' | 'Medical leave';
  text: string;
  /** Sessions it covers that are marked absent */
  sessions: number;
  /** Approved, so the sessions can be credited */
  approved: boolean;
  /** The condonation request in Approvals, if any */
  approval?: string;
};

export const ATT_CASES: AttCase[] = [
  { id: 'c-sana', studentId: 'psy22-008', course: 'PSY-503', kind: 'OD', text: 'State psychology paper presentation, Thu 5 Nov · OD approved by the HOD', sessions: 1, approved: true },
  { id: 'c-kabir', studentId: 'psy22-011', course: 'PSY-512', kind: 'Medical leave', text: 'Fever, Tue 10 Nov · leave approved, certificate on file', sessions: 1, approved: true },
  { id: 'c-tanvi', studentId: 'psy23-018', course: 'PSY-301', kind: 'OD', text: 'Family function, Mon 16 to Tue 17 Nov · leave still pending with Dr. Mallika K', sessions: 1, approved: false },
  { id: 'c-divya', studentId: 'psy23-061', course: 'PSY-303', kind: 'Medical leave', text: 'Dengue, 2 to 10 Nov · in hospital 9 days', sessions: 0, approved: true, approval: 'AP-4102' },
];
