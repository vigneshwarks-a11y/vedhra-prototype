import { Navigate, useParams } from 'react-router-dom';
import { Readiness } from './placement/Readiness';

export { PlacementHome } from './placement/PlacementHome';

/**
 * Placement role: readiness and career help (Rubina's placement readiness and career agent). /admin/placement/:page.
 * Drives, applications and offers pages were removed (not in Rubina's brief); old links land on Readiness.
 */
export function PlacementPages() {
  const { page } = useParams();
  if (page === 'readiness') return <Readiness />;
  return <Navigate to="/admin/placement/readiness" replace />;
}
