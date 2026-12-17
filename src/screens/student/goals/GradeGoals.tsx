import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PageHeader, Toast } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { learn } from '@/screens/student/learn/store';
import { GoalsHub } from './GoalsHub';
import { removal } from './useGoals';

/** /student/goals · Plan & Goals › Grade goals: its own page (no longer a tab inside My progress). */
export function GradeGoals() {
  usePageBreadcrumb('Plan & Goals / Grade goals');
  const location = useLocation();
  const navigate = useNavigate();
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  // A goal removed on its own page comes back here with Undo
  useEffect(() => {
    const removed = (location.state as { removed?: string } | null)?.removed;
    if (!removed || !removal.last) return;
    const r = removal.last;
    setToast({ message: `“${removed}” removed${r.tasks.length ? ` with its ${r.tasks.length} study-plan tasks` : ''}`, undo: () => learn.restoreMyGoal(r) });
    navigate({ search: location.search }, { replace: true, state: null });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.state]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-16)' }}>
      <PageHeader title="Grade goals" subtitle="Set a goal and KAI lists what to do this week" />
      <GoalsHub onToast={(message, undo) => setToast({ message, undo })} />
      {toast && (
        <Toast
          tone="success"
          message={toast.message}
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => {
                    toast.undo?.();
                    setToast(null);
                  },
                }
              : undefined
          }
          onClose={closeToast}
        />
      )}
    </div>
  );
}

/** Old /student/progress/goals/… links keep working */
export function OldGoalRedirect() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  useEffect(() => navigate(pathname.replace('/student/progress/goals', '/student/goals') + search, { replace: true }), [pathname, search, navigate]);
  return null;
}
