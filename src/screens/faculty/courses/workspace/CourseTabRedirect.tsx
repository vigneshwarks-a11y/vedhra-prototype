import { Navigate, useLocation, useParams } from 'react-router-dom';

/**
 * Older course-tab routes, kept so existing links keep working after the workspace moved to the KAI LMS tab set:
 *   /sessions → /lesson-planning · /discussion → /forum · /assessments → /quiz (or /assignment for ?kai=assignment)
 * The query string (?kai=…) is carried over so Ask KAI actions still open their builders.
 */
export function CourseTabRedirect({ to }: { to: 'lesson-planning' | 'forum' | 'assessments' }) {
  const { courseId = '' } = useParams();
  const { search } = useLocation();
  const target = to === 'assessments' ? (new URLSearchParams(search).get('kai') === 'assignment' ? 'assignment' : 'quiz') : to;
  return <Navigate to={`/courses/${courseId}/${target}${search}`} replace />;
}
