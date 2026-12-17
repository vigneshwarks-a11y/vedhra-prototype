import type { ReactNode } from 'react';
import { StatStrip } from '@/components/composites';
import { PageHeader } from '@/components/controls';
import { courseOrder, courses } from '@/data/attendance.sample';
import { sampleQuestionPapers } from '@/data/exams.sample';
import { SWAP_SEED } from '@/data/approvals.sample';
import { useAttendanceState } from '@/screens/faculty/attendance/attendanceStore';
import { useExamsStore } from '@/screens/faculty/exams/examsStore';

export type ApprovalsView = 'leave' | 'papers' | 'swaps';

/**
 * Ken42 faculty Approvals: page title and 4 counts. No in-page tabs: Leave / Question papers / Class swaps are already sidebar items.
 */
export function ApprovalsHeader({ view, actions }: { view: ApprovalsView; actions?: ReactNode }) {
  const leave = useAttendanceState().leave;
  const papers = useExamsStore().papers;
  const leaveOpen = courseOrder.reduce((n, id) => n + courses[id].leave.filter((r) => !leave[r.id]).length, 0);
  const sentBack = sampleQuestionPapers.filter((p) => papers[p.id]?.status === 'alteration').length;
  const asked = SWAP_SEED.filter((x) => x.state === 'waiting').length;
  const mine = SWAP_SEED.filter((x) => x.state === 'sent').length;

  const title = view === 'leave' ? 'Leave approvals' : view === 'papers' ? 'Question papers' : 'Class swaps';

  return (
    <>
      <PageHeader title={title} actions={actions} />
      <StatStrip
        label="Approvals"
        variant="compact"
        stats={[
          { label: 'Leave to decide', value: leaveOpen, meta: leaveOpen ? 'waiting' : 'none', tone: leaveOpen ? 'warning' : undefined },
          { label: 'Papers with HOD', value: sentBack, meta: sentBack ? 'sent back' : 'none', tone: sentBack ? 'danger' : undefined },
          { label: 'Swaps asked of me', value: asked, meta: asked ? 'to answer' : 'none', tone: asked ? 'warning' : undefined },
          { label: 'My open swaps', value: mine, meta: 'with colleagues' },
        ]}
      />
    </>
  );
}
