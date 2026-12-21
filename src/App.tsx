import { Component, createElement, lazy, Suspense, type ComponentType, type ReactNode } from 'react';
import { createHashRouter, Navigate, RouterProvider } from 'react-router-dom';
import { AppShell } from '@/layout/AppShell';
import { Placeholder } from '@/screens/Placeholder';
import { studentLearnRoutes } from '@/screens/student/learn/routes';

/**
 * Each screen loads on its own (code-split in dev, inlined in the single-file build), so a screen
 * that is broken mid-edit only breaks its own route instead of the whole app.
 */
/** Keeps a screen that fails to load or render from taking down the shell. */
class ScreenBoundary extends Component<{ render: () => ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null };
  static getDerivedStateFromError(error: Error) {
    return { error };
  }
  private retry = () => this.setState({ error: null });
  private onHmr = () => {
    if (this.state.error) this.retry();
  };
  componentDidMount() {
    // A screen that broke while a file was mid-edit comes back by itself once the fix is saved.
    import.meta.hot?.on('vite:afterUpdate', this.onHmr);
  }
  componentWillUnmount() {
    import.meta.hot?.off('vite:afterUpdate', this.onHmr);
  }
  render() {
    if (!this.state.error) return this.props.render();
    return (
      <div role="alert">
        <h1 className="heading-xl text-primary">This screen could not load</h1>
        <p className="body-sm text-secondary">{this.state.error.message.split('\n')[0]}</p>
        <button type="button" className="label-md text-link" onClick={this.retry}>
          Try again
        </button>
      </div>
    );
  }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const RELOAD_KEY = 'vedhra.chunkReload';

/** Retries a screen whose file failed to load (e.g. a dev-server 500 while a file was being saved). */
async function loadWithRetry<M>(load: () => Promise<M>): Promise<M> {
  for (let attempt = 0; ; attempt++) {
    try {
      const m = await load();
      sessionStorage.removeItem(RELOAD_KEY);
      return m;
    } catch (err) {
      if (attempt < 2) {
        await wait(800 * (attempt + 1));
        continue;
      }
      // Browsers can remember a failed module fetch; one fresh page load clears that.
      const last = Number(sessionStorage.getItem(RELOAD_KEY) ?? 0);
      if (Date.now() - last > 15000) {
        sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
        location.reload();
        return new Promise<M>(() => {});
      }
      throw err;
    }
  }
}

function page<M extends Record<string, unknown>>(load: () => Promise<M>, name: keyof M & string) {
  type Screen = ComponentType<Record<string, unknown>>;
  // React.lazy keeps a failed load forever, so a failure swaps in a fresh one for the next try.
  const make = (): Screen =>
    lazy(() =>
      loadWithRetry(load).then(
        (m) => ({ default: m[name] as Screen }),
        (err) => {
          current = make();
          throw err;
        },
      ),
    );
  let current = make();
  return function Page(props: Record<string, unknown>) {
    return (
      <ScreenBoundary
        render={() => {
          const Screen = current;
          return (
            <Suspense fallback={<p className="body-sm text-tertiary">Loading…</p>}>
              <Screen {...props} />
            </Suspense>
          );
        }}
      />
    );
  };
}

const NotificationsFaculty = page(() => import('@/screens/shared/NotificationsRoutes'), 'FacultyNotifications');
const NotificationsStudent = page(() => import('@/screens/shared/NotificationsRoutes'), 'StudentNotifications');
const Home = page(() => import('@/screens/faculty/home/Home'), 'Home');
const Courses = page(() => import('@/screens/faculty/courses/Courses'), 'Courses');
const CourseDetail = page(() => import('@/screens/faculty/courses/CourseDetail'), 'CourseDetail');
const CourseMaterial = page(() => import('@/screens/faculty/courses/material/CourseMaterial'), 'CourseMaterial');
const CourseSessions = page(() => import('@/screens/faculty/courses/workspace/CourseSessions'), 'CourseSessions');
const SessionDetail = page(() => import('@/screens/faculty/courses/workspace/SessionDetail'), 'SessionDetail');
const CourseResources = page(() => import('@/screens/faculty/courses/workspace/CourseResources'), 'CourseResources');
const CourseQuizzes = page(() => import('@/screens/faculty/courses/workspace/CourseAssessments'), 'CourseQuizzes');
const CourseAssignments = page(() => import('@/screens/faculty/courses/workspace/CourseAssessments'), 'CourseAssignments');
const CourseParticipants = page(() => import('@/screens/faculty/courses/workspace/CourseParticipants'), 'CourseParticipants');
const CourseGrades = page(() => import('@/screens/faculty/courses/workspace/CourseGrades'), 'CourseGrades');
const CourseReport = page(() => import('@/screens/faculty/courses/workspace/CourseReport'), 'CourseReport');
const CourseTabRedirect = page(() => import('@/screens/faculty/courses/workspace/CourseTabRedirect'), 'CourseTabRedirect');
const QuizEditor = page(() => import('@/screens/faculty/courses/workspace/QuizEditor'), 'QuizEditor');
const AssignmentEditor = page(() => import('@/screens/faculty/courses/workspace/AssignmentEditor'), 'AssignmentEditor');
const EvaluateAssessment = page(() => import('@/screens/faculty/courses/workspace/EvaluateAssessment'), 'EvaluateAssessment');
const CourseDiscussion = page(() => import('@/screens/faculty/courses/workspace/CourseDiscussion'), 'CourseDiscussion');
const CourseInsights = page(() => import('@/screens/faculty/courses/workspace/CourseInsights'), 'CourseInsights');
const CreateResource = page(() => import('@/screens/faculty/courses/resource/CreateResource'), 'CreateResource');
const SessionRecording = page(() => import('@/screens/faculty/courses/recording/SessionRecording'), 'SessionRecording');
const CourseSettings = page(() => import('@/screens/faculty/courses/workspace/CourseSettings'), 'CourseSettings');
const AttendanceOverview = page(() => import('@/screens/faculty/attendance/AttendanceOverview'), 'AttendanceOverview');
const MarkSession = page(() => import('@/screens/faculty/attendance/MarkSession'), 'MarkSession');
const AttendanceHistory = page(() => import('@/screens/faculty/attendance/AttendanceHistory'), 'AttendanceHistory');
const LeaveRequests = page(() => import('@/screens/faculty/attendance/LeaveRequests'), 'LeaveRequests');
const Timetable = page(() => import('@/screens/faculty/timetable/Timetable'), 'Timetable');
const LessonPlanner = page(() => import('@/screens/faculty/timetable/LessonPlanner'), 'LessonPlanner');
const TeachingPlan = page(() => import('@/screens/faculty/timetable/TeachingPlan'), 'TeachingPlan');
const MyStudents = page(() => import('@/screens/faculty/students/MyStudents'), 'MyStudents');
const StudentActivities = page(() => import('@/screens/faculty/activities/StudentActivities'), 'StudentActivities');
const RosterRedirect = page(() => import('@/screens/faculty/students/MyStudents'), 'RosterRedirect');
const NewMessage = page(() => import('@/screens/faculty/students/NewMessage'), 'NewMessage');
const StudentDetail = page(() => import('@/screens/faculty/students/StudentDetail'), 'StudentDetail');
const Mentoring = page(() => import('@/screens/faculty/students/Mentoring'), 'Mentoring');
const PortalTasks = page(() => import('@/screens/shared/journey/PortalWork'), 'PortalTasks');
const SupportPlan = page(() => import('@/screens/student/progress/SupportPlan'), 'SupportPlan');
const Exams = page(() => import('@/screens/faculty/exams/Exams'), 'Exams');
const QuestionPapers = page(() => import('@/screens/faculty/exams/QuestionPapers'), 'QuestionPapers');
const UploadPaper = page(() => import('@/screens/faculty/exams/UploadPaper'), 'UploadPaper');
const Invigilation = page(() => import('@/screens/faculty/exams/Invigilation'), 'Invigilation');
const EvaluationBundle = page(() => import('@/screens/faculty/exams/EvaluationBundle'), 'EvaluationBundle');
const BookletMarks = page(() => import('@/screens/faculty/exams/BookletMarks'), 'BookletMarks');
const ExamTimetableKai = page(() => import('@/screens/faculty/exams/timetable/ExamTimetableKai'), 'ExamTimetableKai');
const InternalExam = page(() => import('@/screens/faculty/internal/InternalExam'), 'InternalExam');
const EnterMarks = page(() => import('@/screens/faculty/internal/EnterMarks'), 'EnterMarks');
const Interview = page(() => import('@/screens/faculty/interview/Interview'), 'Interview');
const Scoresheet = page(() => import('@/screens/faculty/interview/Scoresheet'), 'Scoresheet');
const Thesis = page(() => import('@/screens/faculty/workplace/Thesis'), 'Thesis');
const ThesisPreRead = page(() => import('@/screens/faculty/workplace/ThesisPreRead'), 'ThesisPreRead');
const Events = page(() => import('@/screens/faculty/workplace/Events'), 'Events');
const EventDetail = page(() => import('@/screens/faculty/workplace/EventDetail'), 'EventDetail');
const Payroll = page(() => import('@/screens/faculty/workplace/Payroll'), 'Payroll');
const Support = page(() => import('@/screens/faculty/workplace/Support'), 'Support');
const KaiSettings = page(() => import('@/screens/faculty/kai/KaiSettings'), 'KaiSettings');
const StudentCourses = page(() => import('@/screens/student/courses/StudentCourses'), 'StudentCourses');
const StudentCourse = page(() => import('@/screens/student/courses/StudentCourse'), 'StudentCourse');
const StudentAttendance = page(() => import('@/screens/student/attendance/StudentAttendance'), 'StudentAttendance');
const StudentLeaveForm = page(() => import('@/screens/student/attendance/StudentLeaveForm'), 'StudentLeaveForm');
const StudentTimetable = page(() => import('@/screens/student/timetable/StudentTimetable'), 'StudentTimetable');
const StudentFaculty = page(() => import('@/screens/student/faculty/StudentFaculty'), 'StudentFaculty');
const CourseEnrolment = page(() => import('@/screens/student/ken/CourseEnrolment'), 'CourseEnrolment');
const Electives = page(() => import('@/screens/student/ken/Electives'), 'Electives');
const Documents = page(() => import('@/screens/student/ken/Documents'), 'Documents');
const HostelNotices = page(() => import('@/screens/student/ken/HostelNotices'), 'HostelNotices');
const Resources = page(() => import('@/screens/student/ken/Resources'), 'Resources');
const CareerEvents = page(() => import('@/screens/student/ken/CareerEvents'), 'CareerEvents');
const CareerMentorship = page(() => import('@/screens/student/ken/CareerMentorship'), 'CareerMentorship');
const ResumeList = page(() => import('@/screens/student/prep/ResumeList'), 'ResumeList');
const ResumeBuilder = page(() => import('@/screens/student/prep/ResumeBuilder'), 'ResumeBuilder');
const EvaluationAssist = page(() => import('@/screens/faculty/exams/EvaluationAssist'), 'EvaluationAssist');
const ClassSwaps = page(() => import('@/screens/faculty/approvals/ClassSwaps'), 'ClassSwaps');
const StudentExams = page(() => import('@/screens/student/exams/StudentExams'), 'StudentExams');
const StudentResults = page(() => import('@/screens/student/results/StudentResults'), 'StudentResults');
const RevaluationForm = page(() => import('@/screens/student/results/ResultsPages'), 'RevaluationForm');
const RevaluationDetail = page(() => import('@/screens/student/results/ResultsPages'), 'RevaluationDetail');
const GradeCardPage = page(() => import('@/screens/student/results/ResultsPages'), 'GradeCardPage');
const CourseMarksPage = page(() => import('@/screens/student/results/ResultsPages'), 'CourseMarksPage');
const StudentResearch = page(() => import('@/screens/student/research/StudentResearch'), 'StudentResearch');
const CareerPrep = page(() => import('@/screens/student/career/CareerPrep'), 'CareerPrep');
const KaiTaskChat = page(() => import('@/screens/shared/kaiTask/KaiTaskChat'), 'KaiTaskChat');
const RetiredTaskRedirect = page(() => import('@/layout/askKai/student/RetiredTaskRedirect'), 'RetiredTaskRedirect');
const StudentKaiTaskRoute = page(() => import('@/layout/askKai/student/RetiredTaskRedirect'), 'StudentKaiTaskRoute');
const AlumniNetwork = page(() => import('@/screens/student/startups/AlumniNetwork'), 'AlumniNetwork');
const StartupGuide = page(() => import('@/screens/student/startups/StartupGuide'), 'StartupGuide');
const StudentInternships = page(() => import('@/screens/student/internships/StudentInternships'), 'StudentInternships');
const StudentPlacements = page(() => import('@/screens/student/placements/StudentPlacements'), 'StudentPlacements');
const PlacementApply = page(() => import('@/screens/student/placements/ApplyWizard'), 'ApplyWizard');
const PlacementDrive = page(() => import('@/screens/student/placements/DriveDetail'), 'DriveDetail');
const PlacementApplication = page(() => import('@/screens/student/placements/ApplicationDetail'), 'ApplicationDetail');
const PlacementProof = page(() => import('@/screens/student/placements/ProofWizard'), 'ProofWizard');
const MockInterview = page(() => import('@/screens/student/placements/MockInterview'), 'MockInterview');
const InterviewRoom = page(() => import('@/screens/student/placements/InterviewRoom'), 'InterviewRoom');
const HostelGatePass = page(() => import('@/screens/student/hostel/HostelGatePass'), 'HostelGatePass');
const PaperMaker = page(() => import('@/screens/faculty/exams/PaperMaker'), 'PaperMaker');
const PlacementsOverview = page(() => import('@/screens/faculty/placements/PlacementsOverview'), 'PlacementsOverview');
const MyMentees = page(() => import('@/screens/faculty/placements/MyMentees'), 'MyMentees');
const Guidance = page(() => import('@/screens/faculty/placements/Guidance'), 'Guidance');
const InternshipReviews = page(() => import('@/screens/faculty/placements/InternshipReviews'), 'InternshipReviews');
const InternshipGrades = page(() => import('@/screens/faculty/placements/InternshipGrades'), 'InternshipGrades');
const StudentHostel = page(() => import('@/screens/student/hostel/StudentHostel'), 'StudentHostel');
const StudentMess = page(() => import('@/screens/student/mess/StudentMess'), 'StudentMess');
const CampusServices = page(() => import('@/screens/student/services/CampusServices'), 'CampusServices');
const StudentEvents = page(() => import('@/screens/student/events/StudentEvents'), 'StudentEvents');
const AllEvents = page(() => import('@/screens/student/events/AllEvents'), 'AllEvents');
const AllClubs = page(() => import('@/screens/student/clubs/AllClubs'), 'AllClubs');
const ClubActivity = page(() => import('@/screens/student/clubs/ClubActivity'), 'ClubActivity');
const StudentSports = page(() => import('@/screens/student/sports/StudentSports'), 'StudentSports');
const FacilityBooking = page(() => import('@/screens/student/facilities/FacilityBooking'), 'FacilityBooking');
const FeePayment = page(() => import('@/screens/student/fees/FeePayment'), 'FeePayment');
const FeedbackSurveys = page(() => import('@/screens/student/feedback/FeedbackSurveys'), 'FeedbackSurveys');
const StudentRaisePage = page(() => import('@/screens/shared/raise/RaisePages'), 'StudentRaisePage');
const FacultyRaiseChatPage = page(() => import('@/screens/shared/raise/RaisePages'), 'FacultyRaiseChatPage');
const StudentSupport = page(() => import('@/screens/student/support/StudentSupport'), 'StudentSupport');
const RequestCenter = page(() => import('@/screens/admin/serviceDesk/RequestCenter'), 'RequestCenter');
const ReplyQuality = page(() => import('@/screens/admin/serviceDesk/ReplyQuality'), 'ReplyQuality');
const AdminBrief = page(() => import('@/screens/admin/brief/AdminBrief'), 'AdminBrief');
const ChairPage = page(() => import('@/screens/admin/chair/Chair'), 'ChairPage');
const Assigned = page(() => import('@/screens/admin/assign/Assigned'), 'Assigned');
const PlanWithKai = page(() => import('@/screens/admin/journeys/retention/PlanWithKai'), 'PlanWithKai');
const RetentionHub = page(() => import('@/screens/admin/journeys/retention/RetentionHub'), 'RetentionHub');
const AdminDecisions = page(() => import('@/screens/admin/brief/Decisions'), 'Decisions');
const TuneBrief = page(() => import('@/screens/admin/brief/TuneBrief'), 'TuneBrief');
const AcademicIntel = page(() => import('@/screens/admin/intel/IntelCentre'), 'AcademicIntel');
const ExamIntel = page(() => import('@/screens/admin/intel/IntelCentre'), 'ExamIntel');
const FeeIntel = page(() => import('@/screens/admin/intel/IntelCentre'), 'FeeIntel');
const BudgetIntel = page(() => import('@/screens/admin/intel/BudgetIntel'), 'BudgetIntel');
const Rankings = page(() => import('@/screens/admin/rankings/Rankings'), 'Rankings');
const Approvals = page(() => import('@/screens/admin/approvals/Approvals'), 'Approvals');
const AuditLog = page(() => import('@/screens/admin/audit/AuditLog'), 'AuditLog');
const AdminStudents = page(() => import('@/screens/admin/people/Students'), 'Students');
const ImportStudents = page(() => import('@/screens/admin/people/ImportStudents'), 'ImportStudents');
const FacultyList = page(() => import('@/screens/admin/people/FacultyList'), 'FacultyList');
const StudentRecord = page(() => import('@/screens/admin/people/StudentRecord'), 'StudentRecord');
const FacultyRecord = page(() => import('@/screens/admin/people/FacultyRecord'), 'FacultyRecord');
const Assignments = page(() => import('@/screens/admin/people/Assignments'), 'Assignments');
const TermCalendar = page(() => import('@/screens/admin/term/TermCalendar'), 'TermCalendar');
const DeptTimetable = page(() => import('@/screens/admin/academics/DeptTimetable'), 'DeptTimetable');
const DeptAttendance = page(() => import('@/screens/admin/academics/DeptAttendance'), 'DeptAttendance');
const ClassRecord = page(() => import('@/screens/admin/academics/ClassRecord'), 'ClassRecord');
const AttendanceRecord = page(() => import('@/screens/admin/academics/AttendanceRecord'), 'AttendanceRecord');
const EventsOd = page(() => import('@/screens/admin/campus/EventsOd'), 'EventsOd');
const EventOdDetail = page(() => import('@/screens/admin/campus/EventOdDetail'), 'EventOdDetail');
const ProofReview = page(() => import('@/screens/admin/campus/ProofReview'), 'ProofReview');
const InternalMarks = page(() => import('@/screens/admin/exams/InternalMarks'), 'InternalMarks');
const InternalRecord = page(() => import('@/screens/admin/exams/InternalRecord'), 'InternalRecord');
const ExamEligibility = page(() => import('@/screens/admin/exams/ExamEligibility'), 'ExamEligibility');
const EligibilityRecord = page(() => import('@/screens/admin/exams/EligibilityRecord'), 'EligibilityRecord');
const DeptResults = page(() => import('@/screens/admin/exams/DeptResults'), 'DeptResults');
const ResultRecord = page(() => import('@/screens/admin/exams/ResultRecord'), 'ResultRecord');
const ExamCycles = page(() => import('@/screens/admin/examScheduler/ExamCycles'), 'ExamCycles');
const TimetableAgentEntry = page(() => import('@/screens/admin/agents/TimetableAgentEntry'), 'TimetableAgentEntry');
const ExamScheduleKai = page(() => import('@/screens/admin/examScheduler/ExamScheduleKai'), 'ExamScheduleKai');
const AccreditationKai = page(() => import('@/screens/admin/rankings/AccreditationKai'), 'AccreditationKai');
const ActionPage = page(() => import('@/screens/admin/act/ActionPage'), 'ActionPage');
const PlanCourse = page(() => import('@/screens/faculty/courses/plan/PlanCourse'), 'PlanCourse');
const TeacherConcernPage = page(() => import('@/screens/admin/serviceDesk/TeacherConcerns'), 'TeacherConcernPage');
const AdmissionsIntel = page(() => import('@/screens/admin/intel/AdmissionsIntel'), 'AdmissionsIntel');
const PlacementPages = page(() => import('@/screens/admin/roles/PlacementPages'), 'PlacementPages');
const ResearchPages = page(() => import('@/screens/admin/roles/ResearchPages'), 'ResearchPages');
const SystemsAccess = page(() => import('@/screens/admin/systems/SystemsAccess'), 'SystemsAccess');
const DraftBuilder = page(() => import('@/screens/admin/examScheduler/DraftBuilder'), 'DraftBuilder');
const ExamRecord = page(() => import('@/screens/admin/examScheduler/ExamRecord'), 'ExamRecord');
const PublishDraft = page(() => import('@/screens/admin/examScheduler/PublishDraft'), 'PublishDraft');
const ChangeInvigilator = page(() => import('@/screens/admin/examScheduler/ChangeInvigilator'), 'ChangeInvigilator');
const SchedulingRules = page(() => import('@/screens/admin/examScheduler/Rules'), 'SchedulingRules');
const AddRulePage = page(() => import('@/screens/admin/examScheduler/Rules'), 'AddRulePage');
const SlotTemplates = page(() => import('@/screens/admin/examScheduler/Templates'), 'SlotTemplates');
const TemplateForm = page(() => import('@/screens/admin/examScheduler/Templates'), 'TemplateForm');
const SchedulingReports = page(() => import('@/screens/admin/examScheduler/SchedulingReports'), 'SchedulingReports');
const StudentAskKai = page(() => import('@/screens/student/ask/StudentAskKai'), 'StudentAskKai');
const FacultyProfile = page(() => import('@/screens/shared/profile/MyProfile'), 'FacultyProfile');
const StudentProfile = page(() => import('@/screens/shared/profile/MyProfile'), 'StudentProfile');
const FacultyTuneBrief = page(() => import('@/screens/faculty/brief/FacultyTuneBrief'), 'FacultyTuneBrief');
const StudentTuneBrief = page(() => import('@/screens/student/brief/StudentTuneBrief'), 'StudentTuneBrief');
const AdminConnectors = page(() => import('@/screens/admin/settings/Connectors'), 'Connectors');
const AdminGoogleSetup = page(() => import('@/screens/admin/settings/GoogleSetup'), 'GoogleSetup');
// Command & Decision Dashboard (Rubina, 21 Dec 2026): Priorities, Explore, Rankings deep pages, Following, History
const AdminPriorities = page(() => import('@/screens/admin/priorities/Priorities'), 'default');
const AdminPriorityDetail = page(() => import('@/screens/admin/priorities/PriorityDetail'), 'default');
const AdminExplore = page(() => import('@/screens/admin/explore/ExploreHub'), 'default');
const AdminDomainPage = page(() => import('@/screens/admin/explore/DomainPage'), 'default');
const AdminFwDeepDive = page(() => import('@/screens/admin/rankings/FwDeepDive'), 'default');
const AdminIndicator = page(() => import('@/screens/admin/rankings/Indicator'), 'default');
const AdminCapacity = page(() => import('@/screens/admin/rankings/Capacity'), 'default');
const AdminScenarios = page(() => import('@/screens/admin/rankings/Scenarios'), 'default');
const AdminFollowing = page(() => import('@/screens/admin/following/Following'), 'default');
const AdminHistory = page(() => import('@/screens/admin/history/History'), 'default');
const ConnectedAccounts = page(() => import('@/screens/shared/connectors/ConnectedAccounts'), 'ConnectedAccounts');
const ConnectConsent = page(() => import('@/screens/shared/connectors/ConnectedAccounts'), 'ConnectConsent');
const StudentKaiSettings = page(() => import('@/screens/student/settings/StudentKaiSettings'), 'StudentKaiSettings');
const StudentHome = page(() => import('@/screens/student/home/StudentHome'), 'StudentHome');
import { HOD_PORTAL_VISIBLE } from '@/config/portals';
const Foundations = page(() => import('@/screens/Foundations'), 'Foundations');

/**
 * Faculty routes (DESIGN.md §10, Figma page 03 Faculty Screens). Hash routing so the single-file
 * build works from file:// and any static host. Figma node ids are in each screen's doc comment.
 */
const router = createHashRouter([
  {
    path: '/',
    element: <AppShell />,
    children: [
      // F01 Home: ?phase=setup|teaching|closure (also set from the profile menu), tabs Teaching / Campus & you
      { index: true, element: <Home /> },
      // F02 Courses
      { path: 'courses', element: <Courses /> },
      // Course workspace, KAI LMS tab order: Course home · Lesson Planning · Resources · Quiz · Assignment ·
      // Discussion Forum · Participants · AI insights · Grades (+ Settings from the header)
      { path: 'courses/:courseId', element: <CourseDetail /> },
      { path: 'courses/:courseId/lesson-planning', element: <CourseSessions /> },
      { path: 'courses/:courseId/lesson-planning/:sessionNo', element: <SessionDetail /> },
      { path: 'courses/:courseId/resources', element: <CourseResources /> },
      { path: 'courses/:courseId/quiz', element: <CourseQuizzes /> },
      { path: 'courses/:courseId/assignment', element: <CourseAssignments /> },
      { path: 'courses/:courseId/forum', element: <CourseDiscussion /> },
      { path: 'courses/:courseId/participants', element: <CourseParticipants /> },
      { path: 'courses/:courseId/grades', element: <CourseGrades /> },
      { path: 'courses/:courseId/report', element: <CourseReport /> },
      // Older tab routes redirect (links in Ask KAI, Home cards, notifications)
      { path: 'courses/:courseId/sessions', element: <CourseTabRedirect to="lesson-planning" /> },
      { path: 'courses/:courseId/create-resource', element: <CreateResource /> },
      { path: 'courses/:courseId/plan-course', element: <PlanCourse /> },
      { path: 'courses/:courseId/recording', element: <SessionRecording /> },
      { path: 'courses/:courseId/sessions/:sessionId/prepare', element: <Navigate to="upload" replace /> },
      { path: 'courses/:courseId/sessions/:sessionId/prepare/:step', element: <CourseMaterial /> },
      { path: 'courses/:courseId/assessments', element: <CourseTabRedirect to="assessments" /> },
      { path: 'courses/:courseId/assessments/quiz/:quizId', element: <QuizEditor /> },
      { path: 'courses/:courseId/assessments/assignment/:assignmentId', element: <AssignmentEditor /> },
      { path: 'courses/:courseId/assessments/:assessmentId/evaluate', element: <EvaluateAssessment /> },
      { path: 'courses/:courseId/discussion', element: <CourseTabRedirect to="forum" /> },
      { path: 'courses/:courseId/insights', element: <CourseInsights /> },
      { path: 'courses/:courseId/settings', element: <CourseSettings /> },
      // Older links to the material flow (now "Prepare session with KAI", F02.4–F02.7)
      { path: 'courses/:courseId/material', element: <Navigate to="upload" replace /> },
      { path: 'courses/:courseId/material/:step', element: <CourseMaterial /> },
      // F03 Attendance
      { path: 'attendance', element: <AttendanceOverview /> },
      { path: 'attendance/mark', element: <MarkSession mode="mark" /> },
      { path: 'attendance/session/:sessionId', element: <MarkSession mode="edit" /> },
      { path: 'attendance/history', element: <AttendanceHistory /> },
      { path: 'attendance/leave', element: <LeaveRequests /> },
      { path: 'class-swaps', element: <ClassSwaps /> },
      // F04 Timetable
      { path: 'timetable', element: <Timetable view="week" /> },
      { path: 'timetable/day', element: <Timetable view="day" /> },
      { path: 'timetable/month', element: <Timetable view="month" /> },
      { path: 'timetable/agenda', element: <Timetable view="agenda" /> },
      // F04.3 / F04.4 KAI teaching plan
      { path: 'timetable/plan', element: <TeachingPlan /> },
      { path: 'lesson-planner', element: <LessonPlanner /> },
      // F05 My Students
      { path: 'activities', element: <StudentActivities /> },
      { path: 'students', element: <MyStudents tab="courses" /> },
      { path: 'students/activity', element: <MyStudents tab="activity" /> },
      { path: 'students/mentoring', element: <Mentoring /> },
      { path: 'students/mentoring/:id', element: <Mentoring /> },
      { path: 'tasks', element: <PortalTasks who="faculty" /> },
      { path: 'students/:courseId', element: <RosterRedirect /> },
      { path: 'students/:courseId/message', element: <NewMessage /> },
      { path: 'students/:courseId/:studentId', element: <StudentDetail /> },
      // F06 Exams
      { path: 'exams', element: <Exams /> },
      { path: 'exams/timetable/new', element: <ExamTimetableKai /> },
      { path: 'exams/papers', element: <QuestionPapers /> },
      { path: 'exams/papers/upload', element: <UploadPaper /> },
      { path: 'exams/invigilation', element: <Invigilation /> },
      { path: 'exams/evaluation', element: <EvaluationBundle /> },
      { path: 'exams/evaluation-assist', element: <EvaluationAssist /> },
      { path: 'exams/evaluation/:bookletId', element: <BookletMarks /> },
      // F07 Internal exam
      { path: 'internal-exam', element: <InternalExam /> },
      { path: 'internal-exam/:courseId', element: <EnterMarks /> },
      // F08 Interview
      { path: 'interview', element: <Interview /> },
      { path: 'interview/:applicantId', element: <Scoresheet /> },
      // F09–F12: not in the HTML prototype, designed from the system with sample data
      { path: 'thesis', element: <Thesis /> },
      { path: 'thesis/:scholarId/pre-read', element: <ThesisPreRead /> },
      { path: 'payroll', element: <Payroll /> },
      { path: 'events', element: <Events /> },
      { path: 'events/:eventId', element: <EventDetail /> },
      // F12 Service & Support: request history, request detail, Raise a request panel
      { path: 'notifications', element: <NotificationsFaculty /> },
      // Help & requests: your requests first; Raise a request opens its own KAI chat screen (with Talk to office support)
      { path: 'support', element: <Support /> },
      { path: 'support/new', element: <FacultyRaiseChatPage /> },
      { path: 'support/:requestId', element: <Support /> },
      { path: 'question-paper-maker', element: <PaperMaker /> },
      // Placements module (mentor view)
      { path: 'placements', element: <PlacementsOverview /> },
      { path: 'placements/mentees', element: <MyMentees /> },
      { path: 'placements/guidance', element: <Guidance /> },
      { path: 'placements/internships', element: <InternshipReviews /> },
      { path: 'placements/grades', element: <InternshipGrades /> },
      { path: 'question-bank', element: createElement(page(() => import('@/screens/faculty/questionBank/QuestionBank'), 'QuestionBank')) },
      { path: 'question-bank/generate', element: createElement(page(() => import('@/screens/faculty/questionBank/QbAgentPage'), 'QbGeneratePage')) },
      { path: 'question-bank/q/:qid', element: createElement(page(() => import('@/screens/faculty/questionBank/QuestionDetail'), 'QuestionDetail')) },
      { path: 'question-bank/variants', element: createElement(page(() => import('@/screens/faculty/questionBank/QbAgentPage'), 'QbVariantsPage')) },
      { path: 'question-bank/:courseId', element: createElement(page(() => import('@/screens/faculty/questionBank/QuestionBank'), 'QuestionBank')) },
      { path: 'settings/kai', element: <KaiSettings /> },
      { path: 'settings/connectors', element: <ConnectedAccounts portal="faculty" /> },
      { path: 'settings/connectors/google', element: <ConnectConsent portal="faculty" /> },
      { path: 'brief/tune', element: <FacultyTuneBrief /> },
      // WP-11: Professional growth (CAS) as the faculty member's priorities; Today's "Add to my goals" lands here too
      { path: 'priorities', element: createElement(page(() => import('@/screens/faculty/growth/Growth'), 'Growth')) },
      { path: 'profile', element: <FacultyProfile /> },
      { path: 'foundations', element: <Foundations /> },
      // Student portal (DESIGN §11, Figma 04 Student Screens). Same shell; sidebar, profile and brief switch on /student.
      { path: 'student', element: <StudentHome /> },
      { path: 'student/courses', element: <StudentCourses /> },
      { path: 'student/courses/:courseId', element: <StudentCourse /> },
      ...studentLearnRoutes,
      { path: 'student/attendance', element: <StudentAttendance /> },
      { path: 'student/attendance/leave/:id', element: <StudentLeaveForm /> },
      { path: 'student/timetable', element: <StudentTimetable /> },
      { path: 'student/support-plan', element: <SupportPlan /> },
      { path: 'student/tasks', element: <PortalTasks who="student" /> },
      { path: 'student/faculty', element: <StudentFaculty /> },
      { path: 'student/exams', element: <StudentExams /> },
      { path: 'student/results', element: <StudentResults /> },
      { path: 'student/results/revaluation/new', element: <RevaluationForm /> },
      { path: 'student/results/revaluation/:reqId', element: <RevaluationDetail /> },
      { path: 'student/results/grade-card/:sem', element: <GradeCardPage /> },
      { path: 'student/results/:course', element: <CourseMarksPage /> },
      { path: 'student/research', element: <StudentResearch /> },
      { path: 'student/career', element: <CareerPrep /> },
      { path: 'student/kai/campus', element: <RetiredTaskRedirect /> },
      { path: 'student/kai/:task', element: <StudentKaiTaskRoute /> },
      { path: 'kai/:task', element: <KaiTaskChat /> },
      { path: 'student/startups', element: <AlumniNetwork /> },
      { path: 'student/alumni', element: <AlumniNetwork /> },
      { path: 'student/startups/new', element: <StartupGuide /> },
      { path: 'student/internships', element: <StudentInternships /> },
      { path: 'student/placements', element: <StudentPlacements /> },
      { path: 'student/placements/drives/:driveId', element: <PlacementDrive /> },
      { path: 'student/placements/drives/:driveId/apply', element: <PlacementApply /> },
      { path: 'student/placements/applications/:appId', element: <PlacementApplication /> },
      { path: 'student/placements/proofs/new', element: <PlacementProof /> },
      { path: 'student/placements/mock-interview', element: <MockInterview /> },
      { path: 'student/placements/interviews/:ivId/room', element: <InterviewRoom /> },
      { path: 'student/hostel', element: <StudentHostel /> },
      { path: 'student/mess', element: <StudentMess /> },
      { path: 'student/services', element: <CampusServices /> },
      { path: 'student/events', element: <StudentEvents /> },
      { path: 'student/events/all', element: <AllEvents /> },
      { path: 'student/clubs', element: <ClubActivity /> },
      { path: 'student/clubs/all', element: <AllClubs /> },
      { path: 'student/sports', element: <StudentSports /> },
      { path: 'student/facilities', element: <FacilityBooking /> },
      { path: 'student/fees', element: <FeePayment /> },
      { path: 'student/feedback', element: <FeedbackSurveys /> },
      { path: 'student/support', element: <StudentSupport /> },
      { path: 'student/support/new', element: <StudentRaisePage /> },
      { path: 'student/support/:requestId', element: <StudentSupport /> },
      { path: 'student/ask', element: <StudentAskKai /> },
      { path: 'student/brief/tune', element: <StudentTuneBrief /> },
      { path: 'student/settings/kai', element: <StudentKaiSettings /> },
      { path: 'student/settings/connectors', element: <ConnectedAccounts portal="student" /> },
      { path: 'student/settings/connectors/google', element: <ConnectConsent portal="student" /> },
      { path: 'student/notifications', element: <NotificationsStudent /> },
      { path: 'student/profile', element: <StudentProfile /> },
      { path: 'student/enrolment', element: <CourseEnrolment /> },
      { path: 'student/electives', element: <Electives /> },
      { path: 'student/documents', element: <Documents /> },
      { path: 'student/hostel/notices', element: <HostelNotices /> },
      { path: 'student/hostel/gate', element: <HostelGatePass /> },
      // Hostel requests are raised and tracked in Help with every other request
      { path: 'student/hostel/requests', element: <Navigate to="/student/support" replace /> },
      { path: 'student/resources', element: <Resources /> },
      { path: 'student/career-events', element: <CareerEvents /> },
      { path: 'student/career-mentorship', element: <CareerMentorship /> },
      { path: 'student/resume', element: <ResumeList /> },
      { path: 'student/resume/:resumeId', element: <ResumeBuilder /> },
      { path: 'student/*', element: <Placeholder title="This student page is being built" /> },
      // Admin · Service desk: requests from both portals that KAI handed to a person
      { path: 'admin', element: HOD_PORTAL_VISIBLE ? <AdminBrief /> : <Navigate to="/" replace /> },
      // Rubina's Chairman cockpit (17 Dec 2026), with Strategic Goals and Agentic Tasks (18 Dec)
      { path: 'admin/chair/:page', element: HOD_PORTAL_VISIBLE ? <ChairPage /> : <Navigate to="/" replace /> },
      { path: 'admin/chair/:page/:id', element: HOD_PORTAL_VISIBLE ? <ChairPage /> : <Navigate to="/" replace /> },
      { path: 'admin/assigned', element: HOD_PORTAL_VISIBLE ? <Assigned /> : <Navigate to="/" replace /> },
      { path: 'admin/assigned/:id', element: HOD_PORTAL_VISIBLE ? <Assigned /> : <Navigate to="/" replace /> },
      { path: 'admin/plan/:id', element: HOD_PORTAL_VISIBLE ? <PlanWithKai /> : <Navigate to="/" replace /> },
      { path: 'admin/retention', element: HOD_PORTAL_VISIBLE ? <RetentionHub /> : <Navigate to="/" replace /> },
      // Decisions live inside Tasks; the old list address opens that tab
      { path: 'admin/decisions', element: HOD_PORTAL_VISIBLE ? <Navigate to="/admin/assigned?tab=decisions" replace /> : <Navigate to="/" replace /> },
      { path: 'admin/decisions/:recId', element: HOD_PORTAL_VISIBLE ? <AdminDecisions /> : <Navigate to="/" replace /> },
      { path: 'admin/settings/connectors', element: HOD_PORTAL_VISIBLE ? <AdminConnectors /> : <Navigate to="/" replace /> },
      { path: 'admin/settings/connectors/google', element: HOD_PORTAL_VISIBLE ? <AdminGoogleSetup /> : <Navigate to="/" replace /> },
      { path: 'admin/settings/connectors/mailbox', element: HOD_PORTAL_VISIBLE ? <ConnectConsent portal="admin" /> : <Navigate to="/" replace /> },
      { path: 'admin/settings/brief', element: HOD_PORTAL_VISIBLE ? <TuneBrief /> : <Navigate to="/" replace /> },
      { path: 'admin/intel/academic', element: HOD_PORTAL_VISIBLE ? <AcademicIntel /> : <Navigate to="/" replace /> },
      { path: 'admin/intel/exams', element: HOD_PORTAL_VISIBLE ? <ExamIntel /> : <Navigate to="/" replace /> },
      { path: 'admin/intel/fees', element: HOD_PORTAL_VISIBLE ? <FeeIntel /> : <Navigate to="/" replace /> },
      { path: 'admin/budget', element: HOD_PORTAL_VISIBLE ? <BudgetIntel /> : <Navigate to="/" replace /> },
      // Old address, from when Budget sat under Intelligence
      { path: 'admin/intel/budget', element: HOD_PORTAL_VISIBLE ? <BudgetIntel /> : <Navigate to="/" replace /> },
      { path: 'admin/rankings', element: HOD_PORTAL_VISIBLE ? <Rankings /> : <Navigate to="/" replace /> },
      { path: 'admin/rankings/fw/:slug', element: HOD_PORTAL_VISIBLE ? <AdminFwDeepDive /> : <Navigate to="/" replace /> },
      { path: 'admin/rankings/indicator/:slug', element: HOD_PORTAL_VISIBLE ? <AdminIndicator /> : <Navigate to="/" replace /> },
      { path: 'admin/rankings/capacity', element: HOD_PORTAL_VISIBLE ? <AdminCapacity /> : <Navigate to="/" replace /> },
      { path: 'admin/rankings/scenarios', element: HOD_PORTAL_VISIBLE ? <AdminScenarios /> : <Navigate to="/" replace /> },
      { path: 'admin/priorities', element: HOD_PORTAL_VISIBLE ? <AdminPriorities /> : <Navigate to="/" replace /> },
      { path: 'admin/priorities/:id', element: HOD_PORTAL_VISIBLE ? <AdminPriorityDetail /> : <Navigate to="/" replace /> },
      { path: 'admin/explore', element: HOD_PORTAL_VISIBLE ? <AdminExplore /> : <Navigate to="/" replace /> },
      { path: 'admin/explore/domain/:slug', element: HOD_PORTAL_VISIBLE ? <AdminDomainPage /> : <Navigate to="/" replace /> },
      { path: 'admin/following', element: HOD_PORTAL_VISIBLE ? <AdminFollowing /> : <Navigate to="/" replace /> },
      { path: 'admin/history', element: HOD_PORTAL_VISIBLE ? <AdminHistory /> : <Navigate to="/" replace /> },
      { path: 'admin/approvals', element: HOD_PORTAL_VISIBLE ? <Approvals /> : <Navigate to="/" replace /> },
      { path: 'admin/approvals/:approvalId', element: HOD_PORTAL_VISIBLE ? <Approvals /> : <Navigate to="/" replace /> },
      { path: 'admin/audit', element: HOD_PORTAL_VISIBLE ? <AuditLog /> : <Navigate to="/" replace /> },
      { path: 'admin/people/students', element: HOD_PORTAL_VISIBLE ? <AdminStudents /> : <Navigate to="/" replace /> },
      { path: 'admin/people/students/import', element: HOD_PORTAL_VISIBLE ? <ImportStudents /> : <Navigate to="/" replace /> },
      { path: 'admin/people/students/:studentId', element: HOD_PORTAL_VISIBLE ? <StudentRecord /> : <Navigate to="/" replace /> },
      { path: 'admin/people/faculty', element: HOD_PORTAL_VISIBLE ? <FacultyList /> : <Navigate to="/" replace /> },
      { path: 'admin/people/faculty/:facultyId', element: HOD_PORTAL_VISIBLE ? <FacultyRecord /> : <Navigate to="/" replace /> },
      { path: 'admin/people/assignments', element: HOD_PORTAL_VISIBLE ? <Assignments /> : <Navigate to="/" replace /> },
      { path: 'admin/term', element: HOD_PORTAL_VISIBLE ? <TermCalendar /> : <Navigate to="/" replace /> },
      { path: 'admin/academics/timetable', element: HOD_PORTAL_VISIBLE ? <DeptTimetable /> : <Navigate to="/" replace /> },
      { path: 'admin/academics/timetable/:date/:classId', element: HOD_PORTAL_VISIBLE ? <ClassRecord /> : <Navigate to="/" replace /> },
      { path: 'admin/academics/attendance', element: HOD_PORTAL_VISIBLE ? <DeptAttendance /> : <Navigate to="/" replace /> },
      { path: 'admin/academics/attendance/:studentId/:course', element: HOD_PORTAL_VISIBLE ? <AttendanceRecord /> : <Navigate to="/" replace /> },
      { path: 'admin/campus/events', element: HOD_PORTAL_VISIBLE ? <EventsOd /> : <Navigate to="/" replace /> },
      { path: 'admin/campus/events/:eventKey', element: HOD_PORTAL_VISIBLE ? <EventOdDetail /> : <Navigate to="/" replace /> },
      { path: 'admin/campus/events/:eventKey/proof/:actId', element: HOD_PORTAL_VISIBLE ? <ProofReview /> : <Navigate to="/" replace /> },
      { path: 'admin/campus/od-rules', element: <Navigate to="/admin/campus/events" replace /> },
      { path: 'admin/exams/internal', element: HOD_PORTAL_VISIBLE ? <InternalMarks /> : <Navigate to="/" replace /> },
      { path: 'admin/exams/internal/:courseCode', element: HOD_PORTAL_VISIBLE ? <InternalRecord /> : <Navigate to="/" replace /> },
      { path: 'admin/exams/eligibility', element: HOD_PORTAL_VISIBLE ? <ExamEligibility /> : <Navigate to="/" replace /> },
      { path: 'admin/exams/eligibility/:studentId', element: HOD_PORTAL_VISIBLE ? <EligibilityRecord /> : <Navigate to="/" replace /> },
      { path: 'admin/exams/results', element: HOD_PORTAL_VISIBLE ? <DeptResults /> : <Navigate to="/" replace /> },
      { path: 'admin/exams/results/:studentId', element: HOD_PORTAL_VISIBLE ? <ResultRecord /> : <Navigate to="/" replace /> },
      { path: 'admin/exams/cycles', element: HOD_PORTAL_VISIBLE ? <ExamCycles /> : <Navigate to="/" replace /> },
      { path: 'admin/exams/cycles/:cycleId/draft', element: HOD_PORTAL_VISIBLE ? <DraftBuilder /> : <Navigate to="/" replace /> },
      { path: 'admin/exams/cycles/:cycleId/exams/:examId', element: HOD_PORTAL_VISIBLE ? <ExamRecord /> : <Navigate to="/" replace /> },
      { path: 'admin/exams/cycles/:cycleId/exams/:examId/invigilator', element: HOD_PORTAL_VISIBLE ? <ChangeInvigilator /> : <Navigate to="/" replace /> },
      { path: 'admin/exams/cycles/:cycleId/publish', element: HOD_PORTAL_VISIBLE ? <PublishDraft /> : <Navigate to="/" replace /> },
      { path: 'admin/exams/rules', element: HOD_PORTAL_VISIBLE ? <SchedulingRules /> : <Navigate to="/" replace /> },
      { path: 'admin/exams/rules/new', element: HOD_PORTAL_VISIBLE ? <AddRulePage /> : <Navigate to="/" replace /> },
      { path: 'admin/exams/templates', element: HOD_PORTAL_VISIBLE ? <SlotTemplates /> : <Navigate to="/" replace /> },
      { path: 'admin/exams/templates/new', element: HOD_PORTAL_VISIBLE ? <TemplateForm /> : <Navigate to="/" replace /> },
      { path: 'admin/exams/templates/:id', element: HOD_PORTAL_VISIBLE ? <TemplateForm /> : <Navigate to="/" replace /> },
      { path: 'admin/exams/reports', element: HOD_PORTAL_VISIBLE ? <SchedulingReports /> : <Navigate to="/" replace /> },
      { path: 'admin/requests', element: HOD_PORTAL_VISIBLE ? <RequestCenter /> : <Navigate to="/" replace /> },
      { path: 'admin/requests/concern/:id', element: HOD_PORTAL_VISIBLE ? <TeacherConcernPage /> : <Navigate to="/" replace /> },
      { path: 'admin/requests/:requestId', element: HOD_PORTAL_VISIBLE ? <RequestCenter /> : <Navigate to="/" replace /> },
      { path: 'admin/quality', element: HOD_PORTAL_VISIBLE ? <ReplyQuality /> : <Navigate to="/" replace /> },
      { path: 'admin/kai/timetable', element: HOD_PORTAL_VISIBLE ? <TimetableAgentEntry /> : <Navigate to="/" replace /> },
      { path: 'admin/kai/exam-schedule', element: HOD_PORTAL_VISIBLE ? <ExamScheduleKai /> : <Navigate to="/" replace /> },
      { path: 'admin/kai/accreditation', element: HOD_PORTAL_VISIBLE ? <AccreditationKai /> : <Navigate to="/" replace /> },
      { path: 'admin/intel/admissions', element: HOD_PORTAL_VISIBLE ? <AdmissionsIntel /> : <Navigate to="/" replace /> },
      { path: 'admin/placement/:page', element: HOD_PORTAL_VISIBLE ? <PlacementPages /> : <Navigate to="/" replace /> },
      { path: 'admin/research/:page', element: HOD_PORTAL_VISIBLE ? <ResearchPages /> : <Navigate to="/" replace /> },
      { path: 'admin/systems', element: HOD_PORTAL_VISIBLE ? <SystemsAccess /> : <Navigate to="/" replace /> },
      { path: 'admin/act/:key', element: HOD_PORTAL_VISIBLE ? <ActionPage /> : <Navigate to="/" replace /> },
      { path: 'admin/kai/:task', element: HOD_PORTAL_VISIBLE ? <KaiTaskChat /> : <Navigate to="/" replace /> },
      { path: '*', element: <Placeholder title="Page not found" /> },
    ],
  },
]);

export function App() {
  return <RouterProvider router={router} />;
}
