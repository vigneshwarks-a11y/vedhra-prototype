import { Button } from '@/components/Button';
import { findKaiTask } from '@/data/kaiTasks.sample';
import { openKaiTask } from './kaiTaskPopupBus';

/** The faculty screen's “… with KAI” button: opens that task as a pop-up over this page (KaiTaskPopup). */
export function KaiTaskButton({ task, size }: { task: string; size?: 'sm' | 'md' }) {
  const t = findKaiTask('faculty', task);
  if (!t) return null;
  return (
    <Button variant="ai" size={size} onClick={() => openKaiTask(t.id)}>
      {t.title}
    </Button>
  );
}
