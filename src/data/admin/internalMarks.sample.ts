/**
 * SAMPLE DATA · HOD Exams · Internal marks, Psychology, Odd 2026. Today is Tue 24 Nov 2026.
 * Teachers submit internal marks by Sat 28 Nov; the HOD checks them and sends them to the exam cell by Mon 30 Nov.
 * Dr. Mallika K's courses are not here: they come from her own entries in the faculty portal (data/internal.sample.ts
 * plus what she saved in this browser). Nothing here is real.
 */
import type { InternalStudent, MarkComponent } from '@/data/internal.sample';
import { INTERNAL_COURSES } from '@/data/internal.sample';

export const MARKS_DUE = 'Sat 28 Nov';
export const EXAM_CELL_DUE = 'Mon 30 Nov';
/** How long a sample teacher takes to answer (resubmit, or submit after a reminder) in the prototype */
export const TEACHER_REPLY_MS = 8000;

/** One mark per student per component; null = blank */
export type SampleValues = Record<string, Record<string, number | null>>;

export type SampleCourse = {
  code: string;
  title: string;
  teacher: string;
  semester: number;
  programme: string;
  components: MarkComponent[];
  students: InternalStudent[];
  /** Already submitted (time label + sortable stamp) */
  submitted?: { at: string; stamp: number; values: SampleValues };
  /** Already decided before today */
  decided?: { state: 'approved'; at: string; note: string };
  /** What the teacher sends back after a return (the prototype simulates the reply) */
  onReturn?: { patch: SampleValues; reply: string };
  /** What the teacher sends after a reminder */
  onRemind?: { values: SampleValues; reply: string };
};

const SEM3 = INTERNAL_COURSES[0].students; // the PSY-301 cohort, BA Psychology Semester 3
const DIVYA: InternalStudent = { roll: 'PSY23-061', name: 'Divya Menon' };
/** BA Psychology Semester 5 (the PSY-512 and PSY-503 groups together) */
const SEM5 = [...INTERNAL_COURSES[1].students, ...INTERNAL_COURSES[3].students];

const rows = (students: InternalStudent[], keys: string[], marks: (number | null)[][]): SampleValues =>
  Object.fromEntries(students.map((st, i) => [st.roll, Object.fromEntries(keys.map((k, j) => [k, marks[i]?.[j] ?? null]))]));

const QAM: MarkComponent[] = [
  { key: 'quiz', label: 'Quiz', max: 10 },
  { key: 'assignment', label: 'Assignment', max: 15 },
  { key: 'midterm', label: 'Mid-term', max: 25 },
];

export const SAMPLE_COURSES: SampleCourse[] = [
  {
    code: 'PSY-303',
    title: 'Statistics I',
    teacher: 'meenakshi',
    semester: 3,
    programme: 'BA Psychology',
    components: QAM,
    students: [...SEM3, DIVYA],
    submitted: {
      at: 'Mon 23 Nov, 16:40',
      stamp: Date.UTC(2026, 10, 23, 11, 10),
      // Divya's Mid-term is blank (she was in hospital); everyone has 14 or 15 of 15 on the Assignment
      values: rows(
        [...SEM3, DIVYA],
        ['quiz', 'assignment', 'midterm'],
        [
          [7, 15, 18],
          [9, 15, 22],
          [5, 14, 14],
          [6, 15, 17],
          [4, 14, 12],
          [8, 15, 21],
          [6, 14, 16],
          [7, 15, 19],
          [6, 14, null],
        ],
      ),
    },
    onReturn: {
      patch: { 'PSY23-061': { midterm: 15 } },
      reply: 'Divya sat the Mid-term late on Fri 20 Nov after her medical leave: 15 of 25, now added. The Assignment was a take-home data exercise with a worked rubric, so high marks are expected; I checked them again and they stand.',
    },
  },
  {
    code: 'PSY-305',
    title: 'Personality',
    teacher: 'fathima',
    semester: 3,
    programme: 'BA Psychology',
    components: [
      { key: 'test1', label: 'Test 1', max: 20 },
      { key: 'presentation', label: 'Presentation', max: 10 },
      { key: 'test2', label: 'Test 2', max: 20 },
    ],
    students: SEM3,
    submitted: {
      at: 'Fri 20 Nov, 11:15',
      stamp: Date.UTC(2026, 10, 20, 5, 45),
      values: rows(SEM3, ['test1', 'presentation', 'test2'], [
        [14, 7, 15],
        [17, 9, 16],
        [11, 6, 12],
        [13, 8, 14],
        [9, 6, 10],
        [16, 8, 17],
        [12, 7, 13],
        [15, 8, 14],
      ]),
    },
  },
  {
    code: 'PSY-505',
    title: 'Clinical Psychology',
    teacher: 'rao',
    semester: 5,
    programme: 'BA Psychology',
    components: [
      { key: 'case', label: 'Case study', max: 20 },
      { key: 'test', label: 'Test', max: 30 },
    ],
    students: SEM5,
    submitted: {
      at: 'Fri 20 Nov, 09:30',
      stamp: Date.UTC(2026, 10, 20, 4, 0),
      values: rows(SEM5, ['case', 'test'], [
        [15, 22],
        [13, 19],
        [17, 25],
        [12, 18],
        [16, 23],
        [14, 21],
        [12, 17],
        [16, 24],
        [10, 15],
        [14, 20],
      ]),
    },
    decided: { state: 'approved', at: 'Fri 20 Nov, 09:35', note: 'Your own course, sent to the exam cell when you submitted it' },
  },
  {
    code: 'PSY-507',
    title: 'Social Psychology',
    teacher: 'arvind',
    semester: 5,
    programme: 'BA Psychology',
    components: [
      { key: 'project', label: 'Field project', max: 20 },
      { key: 'test', label: 'Test', max: 30 },
    ],
    students: SEM5,
    onRemind: {
      reply: 'Sorry for the delay. The field project reports took longer to mark. All marks are in now.',
      values: rows(SEM5, ['project', 'test'], [
        [14, 20],
        [12, 18],
        [17, 24],
        [11, 16],
        [15, 22],
        [13, 21],
        [12, 19],
        [16, 23],
        [9, 14],
        [14, 19],
      ]),
    },
  },
];
