import { Link } from 'react-router-dom';
import { useCallback, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import { useKai } from './KaiContext';
import { GlobalSearch, todayAskHandler, useSearchHotkey } from '@/screens/shared/today/search';
import { facultySearch } from '@/screens/faculty/home/today/facultyToday';
import { studentSearch } from '@/screens/student/home/today/studentToday';
import { useLocation } from 'react-router-dom';
import { isStudentPath } from './studentNav';
import { allAdminNavItems, isAdminPath } from './adminNav';
import { Notifications } from './topbar/Notifications';
import { AdminRoleSwitch } from '@/screens/admin/AdminRoleSwitch';
import { AdminSearch } from '@/screens/admin/today/AdminToday';
import s from './Shell.module.css';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/**
 * KAI Command Bar (7:95), faculty and student portals. Click, ⌘K / Ctrl+K from anywhere, or the sidebar's Quick search
 * opens global search (the same engine as admin's AdminSearch): pages, courses and actions as before, plus goals,
 * priorities, follows, saved views and reports, read when the box opens so new ones are found at once. Esc closes it
 * and returns focus here.
 */
const FAC_SUGGEST = ['Who needs attention this week?', 'How are my mentees doing?', 'What marking is due?'];
const STU_SUGGEST = ['What is due this week?', 'Can I miss a class this week?', 'How is my support plan going?'];
function KaiCommandBar({ student }: { student: boolean }) {
  const { panelOpen, closePanel, openPanel } = useKai();
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const openSearch = useCallback(
    (o: boolean) => {
      if (o && panelOpen) closePanel();
      setOpen(o);
    },
    [panelOpen, closePanel],
  );
  useSearchHotkey(openSearch);

  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`${s.topIconBtn} visually-hidden`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-keyshortcuts={isMac ? 'Meta+K' : 'Control+K'}
        aria-label={`Search (${isMac ? '⌘K' : 'Ctrl K'})`}
        title={`Search · ${isMac ? '⌘K' : 'Ctrl K'}`}
        onClick={() => openSearch(true)}
      >
        <Icon name="search" size={20} />
      </button>
      <GlobalSearch
        open={open}
        onClose={close}
        items={student ? studentSearch : facultySearch}
        suggestions={student ? STU_SUGGEST : FAC_SUGGEST}
        onAsk={(q) => (todayAskHandler() ?? openPanel)(q)}
      />
    </>
  );
}

/** Where an admin breadcrumb part goes: the sidebar item with that label, or a page that is not in the sidebar. */
const ADMIN_CRUMB: Record<string, string> = { Home: '/admin', Decisions: '/admin/decisions', Tasks: '/admin/assigned', Approvals: '/admin/approvals', 'Reply quality': '/admin/quality' };
function adminCrumbTo(label: string, _trail: string[]): string | undefined {
  return ADMIN_CRUMB[label] ?? allAdminNavItems.find((n) => n.label === label)?.to;
}

/** Top Bar: breadcrumb trail on the left; search, calendar, Ask KAI, notifications and portal switch on the right. */
export function TopBar({ breadcrumb }: { breadcrumb: string }) {
  const { pathname } = useLocation();
  const student = isStudentPath(pathname);
  const admin = isAdminPath(pathname);
  if (admin)
    return (
      <header className={s.topBar}>
        <nav className={`label-md ${s.breadcrumb}`} aria-label="Breadcrumb">
          {breadcrumb.split(' / ').map((part, i, all) => (
            <span key={i} className={s.crumb} aria-current={i === all.length - 1 ? 'page' : undefined}>
              {i > 0 && <Icon name="chevron-right" size={14} />}
              {i < all.length - 1 && adminCrumbTo(part, all.slice(0, i + 1)) ? (
                <Link to={adminCrumbTo(part, all.slice(0, i + 1))!} className={`text-tertiary ${s.crumbLink}`}>
                  {part}
                </Link>
              ) : (
                <span className={i === all.length - 1 ? 'text-primary' : 'text-tertiary'}>{part}</span>
              )}
            </span>
          ))}
        </nav>
        <div className={s.topActions}>
          {/* Global search (⌘K, sidebar Quick search): students, departments, projects, frameworks, indicators, priorities */}
          <AdminSearch />
          <AdminRoleSwitch />
          <span className={s.topDivider} aria-hidden="true" />
          <Link to="/admin/academics/timetable" className={s.topIconBtn} aria-label="Timetable" title="Timetable">
            <Icon name="calendar" size={20} />
          </Link>
          <Notifications />
          {/* No gear here: admin Settings lives in the sidebar */}
        </div>
      </header>
    );
  return (
    <header className={`${s.topBar} ${s.topBarKen}`}>
      <div className={s.topLeft}>
        {/* Cloudflare-style trail: where you are (no module switcher: the sidebar holds every area) */}
        <nav className={s.topCrumbs} aria-label="Breadcrumb">
          {breadcrumb
            .split(' / ')
            .filter((part, i) => part && !(i === 0 && /^academics$/i.test(part)))
            .map((part, i, all) => (
              <span key={i} className={s.crumb} aria-current={i === all.length - 1 ? 'page' : undefined}>
                {i === 0 ? null : <Icon name="chevron-right" size={14} />}
                <span className={i === all.length - 1 ? s.crumbNow : undefined}>{part}</span>
              </span>
            ))}
        </nav>
      </div>
      <div className={s.topActions}>
        <KaiCommandBar student={student} />
        <Link to={student ? '/student/timetable' : '/timetable'} className={s.topIconBtn} aria-label="Timetable" title="Timetable">
          <Icon name="calendar" size={20} />
        </Link>
        <Notifications />
        {/* No gear here: Settings is the gear at the bottom of the sidebar */}
      </div>
    </header>
  );
}
