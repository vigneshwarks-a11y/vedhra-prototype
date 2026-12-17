import type { ReactNode } from 'react';
import { PageHeader } from '@/components/controls';
import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';
import { INTERNAL_COURSES } from '@/data/internal.sample';
import { courseStatus } from '@/screens/faculty/internal/store';

export type ExamsTab = 'exams' | 'marks' | 'evaluation' | 'invigilation';

/** Marks entry courses still open (not submitted or approved, with students). */
export const openMarkCourses = () => INTERNAL_COURSES.filter((c) => c.students.length > 0 && courseStatus(c).rank !== 3);

const TITLES: Record<ExamsTab, string> = { exams: 'My exams', marks: 'Marks entry', evaluation: 'Evaluation', invigilation: 'Invigilation' };

/** Exams page header: the title follows the page. The sidebar already lists My exams / Marks entry / Evaluation / Invigilation, so there is no tab strip. */
export function ExamsTabs({ current, actions }: { current: ExamsTab; actions?: ReactNode }) {
  return <PageHeader title={TITLES[current]} icon="exam" actions={actions ?? <KaiTaskButton task="exam-work" />} />;
}
