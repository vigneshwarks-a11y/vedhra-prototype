import { useEffect, useState, type ReactNode } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Icon, type IconName } from '@/components/Icon';
import { Avatar, IconButton } from '@/components/primitives';
import { usePortal } from '@/layout/PortalContext';
import { useKai } from '@/layout/KaiContext';

/** AskKaiPanel's own view key: 'full' opens it in the full view (fills the screen on phones). */
const ASK_VIEW_KEY = 'vedhra.askKai.view';
/** AppShell remounts the phone's Ask KAI panel on this event so it picks up the full view. */
export const ASK_FULL_EVENT = 'vedhra:student-ask-full';
/** The view the person chose before the phone forced the full view; put back when the panel closes. */
let viewBeforePhone: string | null | undefined;
function openAskFull(openPanel: () => void) {
  try {
    if (viewBeforePhone === undefined) viewBeforePhone = window.localStorage.getItem(ASK_VIEW_KEY);
    window.localStorage.setItem(ASK_VIEW_KEY, 'full');
  } catch {
    /* storage unavailable: the panel opens in its last view */
  }
  window.dispatchEvent(new Event(ASK_FULL_EVENT));
  openPanel();
}
import { studentNav } from '@/layout/studentNav';
import { SegmentedControl } from '@/components/controls';
import { StudentOverview } from '@/screens/student/home/StudentHome';
import { MobileAttendance, MobileFees, MobileHome, MobileTimetable } from './MobileScreens';
import s from './mobile.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/** Dedicated mobile layouts (S25.1–S25.5). Other pages reflow inside the mobile frame. */
const SCREENS: Record<string, { eyebrow: string; title: string; el: () => ReactNode }> = {
  '/student': { eyebrow: 'Wed 2 Dec · 7 days to end-sems', title: 'Good morning, Arjun', el: () => <MobileHome /> },
  '/student/timetable': { eyebrow: 'Week of 30 Nov', title: 'Timetable', el: () => <MobileTimetable /> },
  '/student/attendance': { eyebrow: 'Semester 6', title: 'Attendance', el: () => <MobileAttendance /> },
  '/student/fees': { eyebrow: 'Autumn 2026', title: 'Fee Payment', el: () => <MobileFees /> },
};

const TABS: { to: string; label: string; icon: IconName; kai?: boolean }[] = [
  { to: '/student', label: 'Home', icon: 'home' },
  { to: '/student/courses', label: 'Courses', icon: 'book' },
  { to: '/student/timetable', label: 'Timetable', icon: 'calendar' },
  { to: '/student/ask', label: 'Ask KAI', icon: 'sparkles', kai: true },
];

/**
 * A media query that only reports settled changes. Full-page screenshots, print preview and some window
 * managers resize the viewport for a moment (Chrome's captureBeyondViewport briefly reports a 1×1 viewport).
 * Reacting to that would swap the whole student shell and remount the page, restarting any flow in
 * progress, so changes wait until the size has held for 300 ms and degenerate sizes are ignored.
 */
export function useSettledMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    let timer: number | undefined;
    const settle = () => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        if (window.innerWidth < 200 || window.innerHeight < 200) return;
        setMatches(mq.matches);
      }, 300);
    };
    setMatches(mq.matches);
    mq.addEventListener('change', settle);
    return () => {
      mq.removeEventListener('change', settle);
      window.clearTimeout(timer);
    };
  }, [query]);
  return matches;
}

/** Whether the student portal should use the mobile layout (View = Mobile, or a narrow window). Width only. */
export function useStudentMobile() {
  const { view } = usePortal();
  const narrow = useSettledMediaQuery('(max-width: 767px)');
  return view === 'mobile' || (view === 'auto' && narrow);
}

/**
 * Student mobile shell (DESIGN §6.2, Figma S25): app bar (eyebrow, heading/lg title, bell, avatar), content
 * with 16 side padding, fixed 76px tab bar: Home · Courses · Timetable · Ask KAI (centre, KAI mark) · More.
 * On a desktop window with View = Mobile it renders as a 390-wide phone column.
 */
export function MobileShell() {
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { set } = usePortal();
  const [more, setMore] = useState(false);
  useEffect(() => setMore(false), [pathname]);
  // Phone Home: the existing mobile home first, with Today (the command centre: KPIs, reports, brief) one tap away.
  // Not remembered: Home always opens on the mobile home.
  const [homeView, setHomeView] = useState<'home' | 'today'>('home');
  const { openPanel, panelOpen } = useKai();
  /** Ask KAI on a phone is the Ask KAI panel in its full view (fills the screen), not a separate page. */
  const openAsk = () => {
    setMore(false);
    openAskFull(() => openPanel());
  };
  // Closing the phone panel keeps the person's own desktop choice (floating or full) as it was
  useEffect(() => {
    if (panelOpen || viewBeforePhone === undefined) return;
    try {
      if (viewBeforePhone === null) window.localStorage.removeItem(ASK_VIEW_KEY);
      else window.localStorage.setItem(ASK_VIEW_KEY, viewBeforePhone);
    } catch {
      /* storage unavailable */
    }
    viewBeforePhone = undefined;
  }, [panelOpen]);
  // Links to /student/ask (notifications, briefs, older bookmarks) open the full panel over Home
  useEffect(() => {
    if (pathname !== '/student/ask') return;
    navigate(`/student${search}`, { replace: true });
    openAskFull(() => openPanel());
  }, [pathname, search, navigate, openPanel]);
  // Dedicated mobile layouts only for the plain page; ?step=, ?view=, ?task= open the full flow inside the frame
  const screen = search ? undefined : SCREENS[pathname];
  const navLabel = studentNav.flatMap((g) => g.items).find((i) => pathname.startsWith(i.to) && i.to !== '/student')?.label;
  const moreActive = !panelOpen && !TABS.some((t) => (t.to === '/student' ? pathname === '/student' : pathname.startsWith(t.to)));

  return (
    <div className={s.stage}>
      <div className={s.phone}>
        <header className={s.appBar}>
          <div className={s.titles}>
            {(screen?.eyebrow ?? '') && <p className={cx('caption-overline', s.eyebrow)}>{screen?.eyebrow}</p>}
            <h1 className="heading-lg text-primary">{screen?.title ?? navLabel ?? 'Vedhra'}</h1>
          </div>
          <IconButton icon="bell" aria-label="Notifications" />
          <button type="button" className={s.avatarBtn} aria-label="Switch to desktop view" title="Switch to desktop view" onClick={() => set('view', 'desktop')}>
            <Avatar initials="AR" size="sm" />
          </button>
        </header>
        <main className={s.content} id="main">
          {pathname === '/student' && screen && (
            <div className={s.homeSwitch}>
              <SegmentedControl<'home' | 'today'>
                label="Home view"
                value={homeView}
                onChange={setHomeView}
                items={[
                  { id: 'home', label: 'Home' },
                  { id: 'today', label: 'Today' },
                ]}
              />
            </div>
          )}
          {screen && pathname === '/student' && homeView === 'today' ? (
            <div className={s.reflow}>
              <StudentOverview />
            </div>
          ) : screen ? (
            screen.el()
          ) : (
            <div className={s.reflow}>
              <Outlet />
            </div>
          )}
        </main>
        <nav className={s.tabBar} aria-label="Student">
          {TABS.map((t) =>
            t.kai ? (
              <button key={t.to} type="button" className={cx(s.tab, panelOpen && s.tabOn)} aria-haspopup="dialog" aria-expanded={panelOpen} onClick={openAsk}>
                <span className={s.kaiMark} aria-hidden="true">
                  <Icon name="sparkles" size={16} />
                </span>
                <span className="label-sm">{t.label}</span>
              </button>
            ) : (
              <NavLink key={t.to} to={t.to} end={t.to === '/student'} className={({ isActive }) => cx(s.tab, isActive && !panelOpen && s.tabOn)}>
                <Icon name={t.icon} size={20} />
                <span className="label-sm">{t.label}</span>
              </NavLink>
            ),
          )}
          <button type="button" className={cx(s.tab, (more || moreActive) && s.tabOn)} aria-expanded={more} onClick={() => setMore((m) => !m)}>
            <Icon name="grid" size={20} />
            <span className="label-sm">More</span>
          </button>
        </nav>
        {more && (
          <div className={s.sheetScrim} onClick={() => setMore(false)}>
            <div className={s.sheet} role="dialog" aria-label="All pages" onClick={(e) => e.stopPropagation()}>
              {studentNav.slice(1).map((g, gi) => (
                <section key={gi}>
                  {g.label && <p className="caption-overline text-tertiary">{g.label}</p>}
                  <div className={s.sheetGrid}>
                    {g.items.map((i) => (
                      <Link key={i.to} to={i.to} className={s.sheetItem}>
                        <Icon name={i.icon} size={20} />
                        <span className="label-sm text-primary">{i.label}</span>
                        {i.count ? <span className={cx('label-sm', s.count)}>{i.count}</span> : null}
                      </Link>
                    ))}
                  </div>
                </section>
              ))}
              <button type="button" className={cx('label-sm text-link', s.desktopLink)} onClick={() => { set('view', 'desktop'); navigate(pathname); }}>
                Switch to desktop view
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
