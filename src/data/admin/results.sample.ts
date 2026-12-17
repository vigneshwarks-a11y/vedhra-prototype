/**
 * SAMPLE DATA · HOD Results (Exams → Results), Psychology. Today is Tue 24 Nov 2026.
 * The Even 2026 supplementary exams (for papers failed in May) ran 2 to 7 Nov. The exam cell has tabulated the
 * Psychology papers and sent them to the HOD for the department passing board's sign-off, due Thu 26 Nov.
 * Students come from the campus store (Psychology); Sana, Dev and Farhan have no APAAR ID on record. Nothing here is real.
 */

export type SuppPaper = {
  code: string;
  title: string;
  credits: number;
  /** Internal marks out of 30, carried from the May attempt */
  internal: number;
  /** External marks out of 70; null = absent */
  external: number | null;
};

export type SuppCandidate = { studentId: string; semesterSat: number; papers: SuppPaper[] };

export const SUPP_EXAM = {
  name: 'Even 2026 supplementary exams',
  held: '2 to 7 Nov',
  due: 'Thu 26 Nov',
  nextAttempt: 'May 2027',
};

/** University regulation 14.3 (moderation) and 12.1 (passing) */
export const PASS_RULE = {
  externalMin: 28,
  totalMin: 40,
  graceMax: 5,
  text: 'Pass: at least 28 of 70 in the exam and 40 of 100 overall.',
  graceText: 'Regulation 14.3: the passing board may add up to 5 grace marks to one paper per student, only if that makes the student pass.',
};

const P = (code: string, title: string, credits: number, internal: number, external: number | null): SuppPaper => ({ code, title, credits, internal, external });

const PSY402 = (i: number, e: number | null) => P('PSY-402', 'Psychological Testing', 4, i, e);
const PSY404 = (i: number, e: number | null) => P('PSY-404', 'Abnormal Psychology', 4, i, e);
const PSY206 = (i: number, e: number | null) => P('PSY-206', 'Statistics Basics', 3, i, e);
const PSY212L = (i: number, e: number | null) => P('PSY-212L', 'Experimental Psychology Lab', 2, i, e);

export const SUPP_CANDIDATES: SuppCandidate[] = [
  // Semester 5 students who sat Semester 4 papers
  { studentId: 'psy22-008', semesterSat: 4, papers: [PSY404(18, 27)] }, // 45 overall but 27/70: 1 short of the exam minimum
  { studentId: 'psy22-015', semesterSat: 4, papers: [PSY404(10, 27)] }, // 37: 3 short overall
  { studentId: 'psy22-027', semesterSat: 4, papers: [PSY402(8, 18)] }, // 26: 14 short, stays failed
  { studentId: 'psy22-041', semesterSat: 4, papers: [PSY404(15, null)] }, // absent
  { studentId: 'psy22-030', semesterSat: 4, papers: [PSY402(16, 34)] },
  { studentId: 'psy22-011', semesterSat: 4, papers: [PSY402(14, 38), PSY404(12, 30)] },
  { studentId: 'psy22-021', semesterSat: 4, papers: [PSY402(20, 44)] },
  // Semester 3 students who sat Semester 2 papers
  { studentId: 'psy23-014', semesterSat: 2, papers: [PSY206(12, 26), PSY212L(22, 40)] }, // PSY-206: 38, 2 short
  { studentId: 'psy23-036', semesterSat: 2, papers: [PSY206(15, 41)] },
  { studentId: 'psy23-045', semesterSat: 2, papers: [PSY212L(20, 52)] },
];

/** Grade scale (as on the student Results page) */
export const GRADES: [string, number, number][] = [
  ['O', 10, 90],
  ['A+', 9, 80],
  ['A', 8, 70],
  ['B+', 7, 60],
  ['B', 6, 50],
  ['C', 5, 40],
  ['F', 0, 0],
];
