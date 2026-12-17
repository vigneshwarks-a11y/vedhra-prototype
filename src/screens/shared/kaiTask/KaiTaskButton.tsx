import { Button } from '@/components/Button';
import { findKaiTask } from '@/data/kaiTasks.sample';
import { useNavigate } from 'react-router-dom';

/** The faculty screen's “… with KAI” button: opens that task as a full-page KAI chat (#/kai/<task>). */
export function KaiTaskButton({ task, size }: { task: string; size?: 'sm' | 'md' }) {
  const navigate = useNavigate();
  const t = findKaiTask('faculty', task);
  if (!t) return null;
  return (
    <Button variant="ai" size={size} onClick={() => navigate(`/kai/${t.id}`)}>
      {t.title}
    </Button>
  );
}
