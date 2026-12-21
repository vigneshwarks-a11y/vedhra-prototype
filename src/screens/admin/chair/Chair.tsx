import { useLocation } from 'react-router-dom';
import { Placeholder } from '@/screens/Placeholder';
import { chair } from './chairApi';
import { Cockpit } from './Cockpit';
import { Goals } from './Goals';

/** Kept for existing imports: the API lives in chairApi.tsx (no page imports, so no cycle through the cockpit) */
export { agentTaskOf, chairParts, chairState, startAgentTask } from './chairApi';

export function ChairCockpit() {
  return <Cockpit parts={chair().parts} />;
}

/**
 * /admin/chair/:page(/:id). Rubina, 18 Dec: the earlier cockpit's agentic task management (budget with scenarios,
 * ranking strategy, new programme feasibility, resource optimisation, board report) and strategic objective tracking
 * come back as Agentic Tasks and Strategic Goals. Decisions stay in Tasks.
 */
export function ChairPage() {
  const { pathname } = useLocation();
  const page = pathname.split('/')[3];
  if (page === 'cockpit') return <ChairCockpit />;
  if (page === 'goals') return <Goals parts={chair().parts} />;
  if (page === 'tasks' || page === 'performance' || page === 'finance' || page === 'decisions') {
    const Route = chair().Route;
    return <Route />;
  }
  return <Placeholder title="Page not found" />;
}
