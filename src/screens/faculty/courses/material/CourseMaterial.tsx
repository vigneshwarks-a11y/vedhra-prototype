import { Navigate, useParams } from 'react-router-dom';

/**
 * Older “prepare material” routes, kept so existing links still work:
 *   /courses/:courseId/sessions/:sessionId/prepare/:step   (F02.4–F02.7 Upload → KAI reads → Review → Publish)
 *   /courses/:courseId/material/:step
 * There is now one prepare experience: “Prepare session with KAI” at /courses/:courseId/create-resource.
 * These redirect there with the session pre-selected; a link to the old Review or Publish step opens the
 * drafts straight in Review (?step=review).
 */
export function CourseMaterial() {
  const { courseId = '', sessionId, step } = useParams();
  const q = new URLSearchParams();
  if (sessionId) q.set('session', sessionId);
  if (step === 'review' || step === 'publish') q.set('step', 'review');
  const qs = q.toString();
  return <Navigate to={`/courses/${courseId}/create-resource${qs ? `?${qs}` : ''}`} replace />;
}
