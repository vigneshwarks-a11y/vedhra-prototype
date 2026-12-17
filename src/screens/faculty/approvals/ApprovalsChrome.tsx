import type { ReactNode } from 'react';
import { StatStrip } from '@/components/composites';
import { PageHeader } from '@/components/controls';
import { courseOrder, courses } from '@/data/attendance.sample';
import { SWAP_SEED } from '@/data/approvals.sample';
import { useAttendanceState } from '@/screens/faculty/attendance/attendanceStore';

export type ApprovalsView = 'leave' | 'papers' | 'swaps';

/**
 * Faculty Approvals: page title and 3 counts. Approvals are Leave and Class swaps (question papers are exam work, under Exams).
 */
export function ApprovalsHeader({ view, actions }: { view: ApprovalsView; actions?: ReactNode }) {
  const leave = useAttendanceState().leave;
  const leaveOpen = courseOrder.reduce((n, id) => n + courses[id].leave.filter((r) => !leave[r.id]).length, 0);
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
          { label: 'Leave to decide', value: leaveOpen, meta: leaveOpen ? 'across all your courses' : 'none', tone: leaveOpen ? 'warning' : undefined },
          { label: 'Swaps asked of me', value: asked, meta: asked ? 'to answer' : 'none', tone: asked ? 'warning' : undefined },
          { label: 'My open swaps', value: mine, meta: 'with colleagues' },
        ]}
      />
    </>
  );
}
