import { lazy, Suspense, type ComponentType } from 'react';
import type { RouteObject } from 'react-router-dom';

/** Student course workspace routes (sessions, resources, practice, quiz review, study plan). Lazy, like App's screens. */
function lazyPage<M extends Record<string, unknown>>(load: () => Promise<M>, name: keyof M & string) {
  const Lazy = lazy(() => load().then((m) => ({ default: m[name] as ComponentType })));
  return (
    <Suspense fallback={<p className="body-sm text-tertiary">Loading…</p>}>
      <Lazy />
    </Suspense>
  );
}

export const studentLearnRoutes: RouteObject[] = [
  { path: 'student/courses/:courseId/sessions/:sessionId', element: lazyPage(() => import('./StudentSession'), 'StudentSession') },
  { path: 'student/courses/:courseId/resources/:resourceId', element: lazyPage(() => import('./StudentResource'), 'StudentResource') },
  { path: 'student/courses/:courseId/practice', element: lazyPage(() => import('./PracticeWithKai'), 'PracticeWithKai') },
  { path: 'student/courses/:courseId/quizzes/:quizId', element: lazyPage(() => import('./QuizReview'), 'QuizReview') },
  { path: 'student/courses/:courseId/quizzes/:quizId/attempt', element: lazyPage(() => import('../courses/QuizAttempt'), 'QuizAttempt') },
  { path: 'student/courses/:courseId/assignments/:assignmentId', element: lazyPage(() => import('../courses/AssignmentDetail'), 'AssignmentDetail') },
  { path: 'student/progress', element: lazyPage(() => import('../progress/MyProgress'), 'MyProgress') },
  { path: 'student/goals', element: lazyPage(() => import('../goals/GradeGoals'), 'GradeGoals') },
  { path: 'student/goals/new', element: lazyPage(() => import('../goals/GoalGuide'), 'GoalGuide') },
  { path: 'student/goals/:goalId', element: lazyPage(() => import('../goals/GoalDetail'), 'GoalDetail') },
  { path: 'student/progress/goals/*', element: lazyPage(() => import('../goals/GradeGoals'), 'OldGoalRedirect') },
  { path: 'student/study-plan', element: lazyPage(() => import('./StudyPlan'), 'StudyPlan') },
  { path: 'student/study-plan/new', element: lazyPage(() => import('./plan/StudyPlanGuide'), 'StudyPlanGuide') },
];
