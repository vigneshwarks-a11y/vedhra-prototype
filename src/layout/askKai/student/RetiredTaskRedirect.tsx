import { useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useKai } from '@/layout/KaiContext';
import { about } from '@/screens/student/campus/chat/campusKai';
import { campus } from '@/screens/student/campus/campusStore';
import { RETIRED_TASKS } from './retiredTasks';
import { findKaiTask } from '@/data/kaiTasks.sample';
import { KaiTaskChat } from '@/screens/shared/kaiTask/KaiTaskChat';

/**
 * /student/kai/:task and /student/kai/campus are retired (spec §12 step 6). An old link goes back to its screen
 * and opens the one KAI chat on the same job, or on the item it was about.
 */
export function RetiredTaskRedirect() {
  const { task = 'campus' } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { ask, openPanel } = useKai();
  useEffect(() => {
    const r = RETIRED_TASKS[task] ?? (params.get('start') ? RETIRED_TASKS[params.get('start')!] : undefined);
    navigate(params.get('from') ?? r?.to ?? '/student', { replace: true });
    const ab = params.get('about');
    if (ab) {
      campus.newChat('Ask KAI');
      about(ab);
      openPanel();
    } else if (r) ask(r.ask);
    else openPanel();
  }, [task]); // eslint-disable-line react-hooks/exhaustive-deps
  return null;
}

/** /student/kai/:task: a screen's “… with KAI” agent chat when one exists; otherwise an old link redirects. */
export function StudentKaiTaskRoute() {
  const { task } = useParams();
  return findKaiTask('student', task) ? <KaiTaskChat /> : <RetiredTaskRedirect />;
}
