import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';
import { PageHeader } from '@/components/controls';

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/** Page header shared by every F05 frame. */
export function StudentsHeader() {
  return <PageHeader title="My Students" subtitle="Everyone you teach, mentor or supervise"
        actions={<KaiTaskButton task="follow-ups" />}
      />;
}
