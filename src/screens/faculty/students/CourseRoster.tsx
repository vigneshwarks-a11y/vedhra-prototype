import { useCallback, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { KaiInsight } from '@/components/composites';
import { EmptyState, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { attendancePct, findCourse, formatPct, isAtRisk } from '@/data/students.sample';
import { CourseTop, RosterTable } from './RosterView';
import { StudentsHeader } from './parts';
import s from './students.module.css';

function listNames(names: string[]) {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
}

/** F05.1 Course roster (77:2887) */
export function CourseRoster() {
  const { courseId } = useParams();
  const course = findCourse(courseId);
  const [selected, setSelected] = useState<string[]>([]);
  const [insightOpen, setInsightOpen] = useState(true);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  usePageBreadcrumb(`My Students / ${course?.name ?? 'Course'}`);
  useKaiLauncher({
    context: `About ${course?.name ?? 'this course'}`,
    suggestions: ['Who is close to the 75% line?', 'Draft a check-in for at-risk students'],
  });

  if (!course) {
    return (
      <>
        <StudentsHeader />
        <div className={s.emptyCard}>
          <EmptyState icon="book" title="Course not found" body="This course is not in your list." action={<Button size="sm" to="/students">Back to My Students</Button>} />
        </div>
      </>
    );
  }

  const atRisk = course.students.filter((st) => isAtRisk(st, course));
  const riskList = listNames(atRisk.map((st) => `${st.name} (${formatPct(attendancePct(st, course))})`));

  return (
    <>
      {/* F05.1 / F05.1a (94:10795): no page header; selection actions live in the roster's selection bar */}
      <CourseTop course={course} />
      {insightOpen && atRisk.length > 0 && (
        <KaiInsight
          title={`${atRisk.length} student${atRisk.length > 1 ? 's are' : ' is'} at risk in this course`}
          body={`${riskList} ${atRisk.length > 1 ? 'are' : 'is'} below 75%. Select them to send a check-in; KAI drafts it, you edit and send.`}
          source={`from attendance · ${course.sessionsMarked} marked sessions`}
          action={{
            label: 'Select at-risk students',
            kind: 'plain',
            onClick: () => setSelected(atRisk.map((st) => st.id)),
          }}
          dismissLabel="Dismiss"
          onDismiss={() => {
            setInsightOpen(false);
            setToast({ message: 'Insight dismissed', undo: () => setInsightOpen(true) });
          }}
        />
      )}
      <RosterTable course={course} selected={selected} onSelect={setSelected} />
      {toast && (
        <Toast
          message={toast.message}
          action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined}
          onClose={closeToast}
        />
      )}
    </>
  );
}
