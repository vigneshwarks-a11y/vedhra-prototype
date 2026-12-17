import { Button } from '@/components/Button';
import { findKaiTask, kaiTaskPath } from '@/data/kaiTasks.sample';

/** The faculty screen's “… with KAI” button: opens that screen's full-page KAI chat. Student screens use the KAI line. */
export function KaiTaskButton({ task, size }: { task: string; size?: 'sm' | 'md' }) {
  const t = findKaiTask('faculty', task);
  if (!t) return null;
  return (
    <Button variant="ai" size={size} to={kaiTaskPath(t)}>
      {t.title}
    </Button>
  );
}
