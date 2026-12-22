import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { LinkGuard } from './linkGuard';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { PORTAL_HOME, PORTAL_LOCK } from '@/config/portals';
import { AskKaiPanel } from './AskKaiPanel';
import { BreadcrumbProvider, useBreadcrumbOverride } from './BreadcrumbContext';
import { KaiProvider } from './KaiContext';
import { PortalProvider, usePortal } from './PortalContext';
import { allNavItems, facultyNav } from './nav';
import { isStudentPath, studentCrumbFor, studentNav } from './studentNav';
import { KaiLauncher } from './KaiLauncher';
import { useAdminRole } from '@/screens/admin/adminRole';
import { adminNavFor, adminNavPath, allAdminNavItems, isAdminPath } from './adminNav';
import { blockedReason, useAccessVersion } from '@/screens/admin/roleAccess';
import { canOpenRoute } from '@/data/admin/followSubjects';
import { NoAccess } from '@/screens/admin/NoAccess';
import { Sidebar } from './Sidebar';
import { GlobalRaise } from './GlobalRaise';
import { StudentStateLayer } from './StudentStates';
import { ASK_FULL_EVENT, MobileShell, useSettledMediaQuery, useStudentMobile } from '@/screens/student/mobile/MobileShell';
import { TopBar } from './TopBar';
import s from './Shell.module.css';

const COLLAPSE_QUERY = '(max-width: 1023px)';

/** SAMPLE user until auth is wired (Figma Sidebar / Faculty 63:420). */
const sampleUser = { name: 'Mallika K', initials: 'MK', role: 'Asst. Professor · Psychology', idLine: 'Employee ID F-1042' };
/** SAMPLE student (DESIGN §11 persona). */
const sampleStudent = { name: 'Arjun R', initials: 'AR', role: 'Semester 6 · B.Tech CS', idLine: 'Roll no. CS23-018' };

function useBreadcrumb() {
  const { pathname } = useLocation();
  const override = useBreadcrumbOverride();
  const adminRole = useAdminRole();
  if (override) return override;
  if (pathname === '/' || pathname === '/student') return 'Home';
  if (isStudentPath(pathname)) {
    if (pathname.startsWith('/student/settings')) return 'KAI settings';
    if (pathname.startsWith('/student/ask')) return 'Ask KAI';
    return studentCrumbFor(pathname) ?? 'Page not found';
  }
  if (isAdminPath(pathname)) {
    if (pathname === '/admin/kai/quality') return 'Reply quality / Improve KAI’s replies with KAI';
    if (pathname === '/admin/kai/queue') return 'Support & Request / Work through the queue with KAI';
    if (pathname === '/admin/kai/approvals') return 'Approvals / Clear today’s approvals with KAI';
    if (pathname === '/admin/kai/assign') return 'Faculty / Assign teachers with KAI';
    if (pathname === '/admin/kai/timetable') return 'Academic / Build the Even 2027 timetable with KAI';
    if (pathname === '/admin/kai/shortage') return 'Academic / Act on the shortage list with KAI';
    if (pathname === '/admin/kai/event-od') return 'Events and OD / Approve event OD with KAI';
    if (pathname === '/admin/kai/internal-marks') return 'Examination / Check internal marks with KAI';
    if (pathname === '/admin/kai/eligibility') return 'Examination / Prepare the eligibility list with KAI';
    if (pathname === '/admin/kai/results') return 'Examination / Check the results with KAI';
    if (pathname === '/admin/kai/exam-schedule') return 'Examination / Create the exam timetable with KAI';
    if (pathname.startsWith('/admin/act/')) return 'Take action';
    if (pathname === '/admin/kai/accreditation') return 'Ranking and Accreditation / Ask KAI';
    if (pathname === '/admin/people/students/import') return 'Students / Import students';
    if (pathname === '/admin/settings/brief') return adminRole.key === 'super' ? 'Chairman’s Cockpit / Tune KAI brief' : 'Home / Tune my brief';
    const SECTION_PAGE: [string, string][] = [
      ['/admin/academics/attendance', 'Academic / Attendance'],
      ['/admin/academics/timetable', 'Academic / Timetable'],
      ['/admin/term', 'Academic / Term calendar'],
      ['/admin/exams/cycles', 'Examination / Exam timetable'],
      ['/admin/exams/internal', 'Examination / Internal marks'],
      ['/admin/exams/eligibility', 'Examination / Eligibility'],
      ['/admin/exams/results', 'Examination / Results'],
    ];
    if (pathname.startsWith('/admin/decisions')) return 'Tasks / Decision';
    if (pathname.startsWith('/admin/assigned/')) return 'Tasks / Task';
    if (pathname.startsWith('/admin/plan/')) return 'Tasks / Plan with KAI';
    if (pathname.startsWith('/admin/retention')) return 'Tasks / Goal: retention to 96%';
    if (pathname.startsWith('/admin/chair/decisions')) return 'Tasks / Decisions & Approvals';
    const sp = SECTION_PAGE.find(([p]) => pathname === p || pathname.startsWith(p + '/'));
    if (sp) return sp[1];
    const a = allAdminNavItems.filter((n) => pathname === n.to || (n.to !== '/admin' && pathname.startsWith(n.to + '/'))).sort((x, y) => y.to.length - x.to.length)[0];
    return a?.label ?? 'Page not found';
  }
  if (pathname.startsWith('/foundations')) return 'Foundations';
  if (pathname === '/priorities') return 'My priorities';
  const match = allNavItems.filter((n) => n.to !== '/' && pathname.startsWith(n.to)).sort((a, b) => b.to.length - a.to.length)[0];
  if (pathname.startsWith('/settings')) return 'KAI settings';
  return match?.label ?? 'Page not found';
}

function ShellFrame() {
  const [collapsed, setCollapsed] = useState(() => window.matchMedia(COLLAPSE_QUERY).matches);

  // View setting (profile menu): Mobile = icon sidebar, Desktop = full sidebar, Auto = follow the window width.
  // Settled query: a momentary resize (full-page screenshot, print) must not toggle the sidebar.
  const { view } = usePortal();
  const narrowWindow = useSettledMediaQuery(COLLAPSE_QUERY);
  useEffect(() => {
    if (view === 'mobile') return setCollapsed(true);
    if (view === 'desktop') return setCollapsed(false);
    setCollapsed(narrowWindow);
  }, [view, narrowWindow]);

  const breadcrumb = useBreadcrumb();
  const { pathname } = useLocation();
  const student = isStudentPath(pathname);
  const admin = isAdminPath(pathname);
  const adminRole = useAdminRole();
  useAccessVersion(); // sidebar follows edits in Systems and Access
  const blocked = admin ? blockedReason(adminRole.key, pathname, adminNavPath(pathname)) : null;
  const canOpen = useCallback(
    (to: string) => {
      if (!admin || !to.startsWith('/admin')) return true;
      // The role map plus the Explore domain's own roles (a domain the role may not open gets no link either)
      return canOpenRoute(adminRole.key, to);
    },
    [admin, adminRole.key],
  );
  const studentMobile = useStudentMobile();
  // Browser tab name follows the portal, so open tabs read Student / Faculty / Admin
  useEffect(() => {
    document.title = `Vedhra · ${admin ? 'Admin' : student ? 'Student' : 'Faculty'} portal`;
  }, [admin, student]);
  // The phone's Ask KAI tab asks for the panel's full view; remounting the panel makes it read that view
  const [askKey, setAskKey] = useState(0);
  useEffect(() => {
    const on = () => setAskKey((k) => k + 1);
    window.addEventListener(ASK_FULL_EVENT, on);
    return () => window.removeEventListener(ASK_FULL_EVENT, on);
  }, []);
  if (student && studentMobile)
    return (
      <>
        <MobileShell />
        <AskKaiPanel key={askKey} />
      </>
    );

  return (
    <LinkGuard.Provider value={canOpen}>
    <div className={s.shell} data-app-shell="" data-view={view} data-collapsed={collapsed || undefined} data-skin="saas" data-canvas="">
      <Sidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed((c) => !c)}
        user={admin ? { name: adminRole.name, initials: adminRole.initials, role: adminRole.title } : student ? sampleStudent : sampleUser}
        nav={admin ? adminNavFor(adminRole.key) : student ? studentNav : facultyNav}
        collapsibleGroups
        accordion
        workspace={admin ? 'Admin workspace' : student ? undefined : 'Faculty workspace'}
      />
      <div className={s.canvasFrame} aria-hidden="true" />
      <div className={s.main}>
        <TopBar breadcrumb={breadcrumb} />
        <main className={s.content} id="main" data-portal={admin ? 'admin' : student ? 'student' : 'faculty'}>
          {student ? (
            <StudentStateLayer>
              <Outlet />
            </StudentStateLayer>
          ) : blocked ? (
            <NoAccess key={pathname} reason={blocked} />
          ) : (
            <Outlet />
          )}
        </main>
      </div>
      {admin ? (
        <AskKaiPanel />
      ) : (
        <>
          <KaiLauncher />
          <AskKaiPanel />
          <GlobalRaise />
        </>
      )}
    </div>
    </LinkGuard.Provider>
  );
}

/** Standalone single-portal file: any other portal's address goes to this portal's home. */
function PortalGate({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  if (!PORTAL_LOCK) return <>{children}</>;
  const here = isAdminPath(pathname) ? 'admin' : isStudentPath(pathname) ? 'student' : 'faculty';
  return here === PORTAL_LOCK ? <>{children}</> : <Navigate to={PORTAL_HOME[PORTAL_LOCK]} replace />;
}

export function AppShell() {
  return (
    <PortalProvider>
      <KaiProvider>
        <BreadcrumbProvider>
          <PortalGate>
            <ShellFrame />
          </PortalGate>
        </BreadcrumbProvider>
      </KaiProvider>
    </PortalProvider>
  );
}
