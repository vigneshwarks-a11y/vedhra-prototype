import { Link } from 'react-router-dom';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import { recentSeed } from '@/data/commands.sample';
import { useKai } from './KaiContext';
import { CommandPalette } from './topbar/CommandPalette';
import { useLocation } from 'react-router-dom';
import { isStudentPath } from './studentNav';
import { allAdminNavItems, isAdminPath } from './adminNav';
import { Notifications } from './topbar/Notifications';
import { AdminRoleSwitch } from '@/screens/admin/AdminRoleSwitch';
import s from './Shell.module.css';

const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/**
 * KAI Command Bar (7:95). Click, typing, or ⌘K / Ctrl+K from anywhere opens the command palette
 * (F01c, 101:17117); Esc closes it and returns focus here.
 */
function KaiCommandBar() {
  const { inputRef, setQuery, panelOpen, closePanel } = useKai();
  const [open, setOpen] = useState(false);
  const [recents, setRecents] = useState<string[]>(recentSeed);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const openPalette = useCallback(
    (initial = '') => {
      if (panelOpen) closePanel();
      setQuery(initial);
      setOpen(true);
    },
    [panelOpen, closePanel, setQuery],
  );

  const close = useCallback(() => {
    setOpen(false);
    setQuery('');
    triggerRef.current?.focus();
  }, [setQuery]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (open) {
          inputRef.current?.focus();
          inputRef.current?.select();
        } else openPalette();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [inputRef, open, openPalette]);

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
        onClick={() => openPalette()}
      >
        <Icon name="search" size={20} />
      </button>
      {open && <CommandPalette onClose={close} recents={recents} onOpened={(id) => setRecents((r) => [id, ...r.filter((x) => x !== id)].slice(0, 5))} />}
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
          {/* Hidden trigger: ⌘K / Ctrl K and the sidebar "Quick search…" open the admin search */}
          <KaiCommandBar />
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
        <KaiCommandBar />
        <Link to={student ? '/student/timetable' : '/timetable'} className={s.topIconBtn} aria-label="Timetable" title="Timetable">
          <Icon name="calendar" size={20} />
        </Link>
        <Notifications />
        {/* No gear here: Settings is the gear at the bottom of the sidebar */}
      </div>
    </header>
  );
}
