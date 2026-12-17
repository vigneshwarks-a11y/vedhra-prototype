/**
 * SAMPLE DATA for 02 Courses (Figma 11:391). Not real records.
 * Replace with API data; keep the shapes.
 */
import type { ProgressTone } from '@/components/primitives';

export type CourseCard = {
  code: string;
  title: string;
  semester: 3 | 5;
  meta: string;
  students: string;
  attendance: string;
  atRisk: string;
  /** null = not started */
  covered: number | null;
  tone: ProgressTone;
  progressMeta: string;
  kaiNote: string;
  /** Only PSY-301 has a detail route in this build; all cards link there. */
  to: string;
};

export const sampleCourses: CourseCard[] = [
  {
    code: 'PSY-301',
    title: 'Cognitive Psychology',
    semester: 3,
    meta: 'Sem 3 · BA Psychology · 4 credits · Core',
    students: '8',
    attendance: '83%',
    atRisk: '3',
    covered: 58,
    tone: 'warning',
    progressMeta: 'Module 3 of 5 · Week 6',
    kaiNote: '1 week behind. Merging sessions 14 and 15 keeps IA-1 on 12 Dec.',
    to: '/courses/psy-301',
  },
  {
    code: 'PSY-512',
    title: 'Environmental Psychology',
    semester: 5,
    meta: 'Sem 5 · B.Tech ECE open elective · 3 credits',
    students: '5',
    attendance: '84%',
    atRisk: '1',
    covered: 64,
    tone: 'neutral',
    progressMeta: 'Module 2 of 4 · Week 6',
    kaiNote: "Yesterday's session is unmarked. 3 doubts to cover in Thursday's lab.",
    to: '/courses/psy-301',
  },
  {
    code: 'PSY-503',
    title: 'Research Methods',
    semester: 5,
    meta: 'Sem 5 · BA Psychology · 4 credits · Core',
    students: '5',
    attendance: '80%',
    atRisk: '2',
    covered: 70,
    tone: 'neutral',
    progressMeta: 'Module 3 of 5 · Week 6',
    kaiNote: 'Ahead of plan. Lab 4 dataset is ready to share.',
    to: '/courses/psy-301',
  },
  {
    code: 'PSY-305L',
    title: 'Psychometrics Practicum',
    semester: 3,
    meta: 'Sem 3 · BA Psychology · 2 credits · Lab',
    students: '0',
    attendance: 'N/A',
    atRisk: 'N/A',
    covered: null,
    tone: 'neutral',
    progressMeta: 'Starts Week 8',
    kaiNote: 'No roster yet. KAI can import it from the admissions list.',
    to: '/courses/psy-301',
  },
];
