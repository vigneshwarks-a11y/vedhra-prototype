/** Page name shown in the Ask KAI header ("Home · uses your courses, attendance and timetable"). */
const PAGES: [string, string][] = [
  ['/attendance/leave', 'Approvals'],
  ['/class-swaps', 'Approvals'],
  ['/exams/papers', 'Question papers'],
  ['/exams/evaluation', 'Evaluation'],
  ['/lesson-planner', 'Lesson planner'],
  ['/placements', 'Placements'],
  ['/support/new', 'Get help'],
  ['/courses', 'Courses'],
  ['/attendance', 'Attendance'],
  ['/timetable', 'Timetable'],
  ['/students', 'My Students'],
  ['/activities', 'Student activities'],
  ['/exams', 'Exams'],
  ['/question-bank', 'Question Bank'],
  ['/internal-exam', 'Internal exam'],
  ['/interview', 'Interview'],
  ['/thesis', 'Thesis Management'],
  ['/payroll', 'Payroll'],
  ['/events', 'Events'],
  ['/support', 'Service & Support'],
  ['/notifications', 'Notifications'],
  ['/settings', 'Settings'],
  ['/kai-settings', 'AI settings'],
];

import { allStudentNavItems, isStudentPath } from '../studentNav';
import { moduleReads } from './moduleAnswers.sample';

export function pageNameFor(pathname: string): string {
  if (isStudentPath(pathname)) {
    if (pathname.startsWith('/student/settings')) return 'Settings';
    if (pathname.startsWith('/student/study-plan')) return 'Study plan';
    if (pathname.startsWith('/student/notifications')) return 'Notifications';
    return allStudentNavItems.filter((n) => n.to !== '/student' && (pathname === n.to || pathname.startsWith(n.to + '/'))).sort((a, b) => b.to.length - a.to.length)[0]?.label ?? 'Home';
  }
  return PAGES.find(([p]) => pathname === p || pathname.startsWith(p + '/'))?.[1] ?? 'Home';
}

/** What KAI reads on this page, in the header subtitle */
export function pageSourcesFor(pathname: string): string {
  const name = pageNameFor(pathname);
  const reads = moduleReads({ student: isStudentPath(pathname), path: pathname });
  if (reads) return reads;
  if (name === 'Payroll') return 'uses your payslips and tax declarations';
  if (isStudentPath(pathname))
    return name === 'Fee Payment' ? 'uses your fee account and finance policy' : name === 'Service & Support' ? 'uses student policies and your requests' : 'uses your courses, attendance and timetable';
  if (name === 'Service & Support') return 'uses university policies and your requests';
  if (name === 'Thesis Management') return 'uses your scholars’ submissions and milestones';
  if (name === 'Events') return 'uses campus events and your timetable';
  return 'uses your courses, attendance and timetable';
}
