import { forwardRef, Fragment, useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { adminRoleNow } from '@/screens/admin/adminRole';
import { createPortal } from 'react-dom';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { Avatar, IconButton } from '@/components/primitives';
import { Toast } from '@/components/controls';
import { facultyNav, type NavGroup } from './nav';
import { isStudentPath } from './studentNav';
import { adminNavPathFor, isAdminPath } from './adminNav';
import { usePortal, type PortalSettings } from './PortalContext';
import s from './Shell.module.css';
import vedhraLogo from '@/assets/brand/vedhra-inverted-wordmark.svg';

export type SidebarUser = { name: string; initials: string; role: string; /** ID line on the profile card, e.g. "Roll no. CS23-018 · This admission". */ idLine?: string };

type SidebarProps = {
  collapsed: boolean;
  onToggle: () => void;
  user: SidebarUser;
  /** Defaults to the faculty IA. */
  nav?: NavGroup[];
  /** Student sidebar: labelled groups collapse (Figma Sidebar / Student 168:254). */
  collapsibleGroups?: boolean;
  /** Accordion (student and faculty): every labelled section collapses, only one is open at a time; Sign out and Settings sit at the foot. */
  accordion?: boolean;
  /** Small line under the brand name (SaaS skin), e.g. "Faculty workspace". */
  workspace?: string;
  /** Rendered under the brand (admin "View as" switch). */
  topSlot?: ReactNode;
};

const IS_MAC = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

type SegOption<V extends string> = { value: V; label: string; disabled?: boolean };

/** Full-width segmented radio row used in the profile menu (Figma 95:12480). */
export function SettingRow<K extends keyof PortalSettings>({
  name,
  label,
  options,
  hint,
  value: valueOverride,
  onPick,
}: {
  name: K;
  label: string;
  options: SegOption<PortalSettings[K] & string>[];
  hint?: string;
  /** Overrides the stored value (e.g. Portal follows the route). */
  value?: PortalSettings[K];
  onPick?: (v: PortalSettings[K]) => void;
}) {
  const portal = usePortal();
  const value = valueOverride ?? portal[name];
  const id = useId();
  return (
    <div className={s.setting}>
      <p id={id} className="label-sm text-secondary">
        {label}
      </p>
      <div role="radiogroup" aria-labelledby={id} className={s.seg}>
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={value === o.value}
            disabled={o.disabled}
            className={`label-sm ${s.segItem} ${value === o.value ? s.segItemActive : ''}`}
            onClick={() => (onPick ? onPick(o.value) : portal.set(name, o.value))}
          >
            {o.label}
          </button>
        ))}
      </div>
      {hint && <p className="body-xs text-tertiary">{hint}</p>}
    </div>
  );
}

/** Profile menu (Figma F01a · Menu · Profile 95:12470), opens above the profile button. */
const ProfileMenu = forwardRef<HTMLDivElement, { user: SidebarUser; onClose: () => void; onSignOut: () => void; style?: CSSProperties }>(function ProfileMenu({ user, onClose, onSignOut, style }, ref) {
  const { pathname } = useLocation();

  return (
    <div ref={ref} style={style} className={s.menu} role="dialog" aria-label="Profile">
      <div className={s.menuUser}>
        <Avatar initials={user.initials} size="sm" />
        <div className={s.menuUserText}>
          <span className="label-md text-primary">{user.name}</span>
          <span className="body-xs text-secondary">{user.role}</span>
        </div>
      </div>
      <hr className={s.menuDivider} />
      <Link className={`label-md ${s.menuItem}`} to={isStudentPath(pathname) ? '/student/profile' : '/profile'} onClick={onClose}>
        <Icon name="user" size={16} />
        My profile
      </Link>
      <Link className={`label-md ${s.menuItem}`} to={isStudentPath(pathname) ? '/student/settings/kai' : '/settings/kai'} onClick={onClose}>
        <Icon name="settings" size={16} />
        KAI settings
      </Link>
      <button
        type="button"
        className={`label-md ${s.menuItem}`}
        onClick={() => {
          onClose();
          onSignOut();
        }}
      >
        <Icon name="close" size={16} />
        Sign out
      </button>
    </div>
  );
});

/** Sidebar / Faculty (Figma component 8:68): brand + collapse, nav groups, profile with portal settings menu. */
export function Sidebar({ collapsed, onToggle, user, nav = facultyNav, collapsibleGroups = false, accordion = false, workspace, topSlot }: SidebarProps) {
  const { pathname: rawPath, search } = useLocation();
  // An admin KAI chat or a page folded into another (Approvals → Support & Request) lights its owner
  // Student Clubs live under Events & Clubs
  // The Chairman tunes the KAI brief of his cockpit, so that page lights the cockpit
  const chairTune = rawPath === '/admin/settings/brief' && adminRoleNow().key === 'super';
  const currentPath = chairTune ? '/admin/chair/cockpit' : isAdminPath(rawPath) ? adminNavPathFor(adminRoleNow().key, rawPath) : /^\/student\/clubs(\/|$)/.test(rawPath) ? '/student/events' : rawPath;
  const navigate = useNavigate();
  // Items may carry a query (Payment history = /student/fees?tab=history): those match only with that query
  const matches = (to: string) => {
    const [path, query] = to.split('?');
    if (query) return currentPath === path && new URLSearchParams(search).toString().includes(query);
    return currentPath === path || (path !== '/' && path !== '/student' && path !== '/admin' && currentPath.startsWith(path + '/'));
  };
  /** The current page's item: the longest matching path, so /exams/evaluation lights Evaluation, not My exams too. */
  const activeTo = nav.flatMap((g) => g.items).reduce<string | null>((best, i) => (matches(i.to) && (!best || i.to.length > best.length) ? i.to : best), null);
  const holds = (g: NavGroup) => g.items.some((i) => i.to === activeTo);
  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>({});
  const nested = (g: NavGroup) => !!g.label && !!g.icon;
  // Accordion: one open section, following the current page until the person opens another
  const homeGroup = nav.find((g) => g.label && holds(g))?.label ?? null;
  const [openOne, setOpenOne] = useState<string | null>(homeGroup);
  useEffect(() => setOpenOne(homeGroup), [homeGroup]);
  const isOpen = (g: NavGroup) => (accordion ? !g.label || g.label === openOne : (!collapsibleGroups && !nested(g)) || !g.label || collapsed || (openGroups[g.label] ?? holds(g)));
  const toggleGroup = (g: NavGroup) => (accordion ? setOpenOne((k) => (k === g.label ? null : g.label!)) : setOpenGroups((o) => ({ ...o, [g.label!]: !isOpen(g) })));
  // Accordion: the profile card opens My profile. Admin has no profile page, so its card only shows who is signed in.
  const profilePath = isAdminPath(currentPath) ? null : isStudentPath(currentPath) ? '/student/profile' : '/profile';
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  /* Profile photo (Ken42 camera badge): picked straight from the file chooser, no pop-up. Kept in this browser only. */
  const photoKey = `vedhra.photo.${user.initials}`;
  const [photo, setPhoto] = useState<string | null>(() => {
    try {
      return localStorage.getItem(photoKey);
    } catch {
      return null;
    }
  });
  const [photoToast, setPhotoToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const savePhoto = (v: string | null) => {
    setPhoto(v);
    try {
      if (v) localStorage.setItem(photoKey, v);
      else localStorage.removeItem(photoKey);
    } catch {
      /* storage full or blocked: the photo still shows for this visit */
    }
  };
  const pickPhoto = (f: File | undefined) => {
    if (!f) return;
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return setPhotoToast({ message: 'Use a JPG, PNG or WebP photo' });
    if (f.size > 2 * 1024 * 1024) return setPhotoToast({ message: 'Photo must be 2 MB or smaller' });
    const prev = photo;
    const url = URL.createObjectURL(f);
    const img = new Image();
    img.onload = () => {
      // Square crop, 160px: small enough to keep in local storage
      const c = document.createElement('canvas');
      c.width = c.height = 160;
      const side = Math.min(img.width, img.height);
      c.getContext('2d')?.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, 160, 160);
      URL.revokeObjectURL(url);
      savePhoto(c.toDataURL('image/jpeg', 0.85));
      setPhotoToast({ message: 'Profile photo updated', undo: () => savePhoto(prev) });
    };
    img.src = url;
  };
  const wrapRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  // The menu (280 wide) is wider than the sidebar, so it floats above the page (portal, fixed position)
  // anchored 6px above the profile button instead of being clipped by the sidebar's scroll area.
  const [menuPos, setMenuPos] = useState<CSSProperties>({});
  useLayoutEffect(() => {
    if (!open) return;
    const place = () => {
      const r = btnRef.current?.getBoundingClientRect();
      if (r) setMenuPos({ position: 'fixed', left: r.left, top: r.bottom + 6 });
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
    };
  }, [open, collapsed]);
  const { pathname } = useLocation();

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (!wrapRef.current?.contains(target) && !menuRef.current?.contains(target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        btnRef.current?.focus();
      }
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    // Long navs (HOD) get a denser layout on short screens so the whole nav fits without scrolling
    <aside className={s.sidebar} data-collapsed={collapsed || undefined} data-accordion={accordion || undefined} data-dense={(!accordion && nav.reduce((n, g) => n + g.items.length, 0) > 14) || undefined}>
      <div className={s.brand}>
        {/* Collapsed: the small V tile (no icon-only Vedhra mark has been supplied). Expanded: the supplied Vedhra logo,
            inverted version for the dark sidebar (brand guidelines p.3), shown without its tagline at this size. */}
        <span className={`${s.brandMark} ${s.showWhenCollapsed}`} aria-hidden="true">
          V
        </span>
        <span className={`${s.brandName} ${s.brandStack} ${s.hideWhenCollapsed}`}>
          <img className={s.brandLogo} src={vedhraLogo} alt="Vedhra" width={104} height={47} />
          {workspace && <span className={`body-xs ${s.brandSub}`}>{workspace}</span>}
        </span>
        <IconButton icon="sidebar" aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'} aria-expanded={!collapsed} onClick={onToggle} />
      </div>

      {topSlot && !collapsed && <div className={s.topSlot}>{topSlot}</div>}

      {/* Ken42-style profile card: avatar, name, programme or role, ID line. Opens the profile and portal settings menu. */}
      <div className={s.profileWrap} ref={wrapRef}>
        {open && createPortal(<ProfileMenu ref={menuRef} style={menuPos} user={user} onClose={() => setOpen(false)} onSignOut={() => setToast('Signed out (demo). Nothing was changed.')} />, document.body)}
        <button
          ref={btnRef}
          type="button"
          className={s.profileCard}
          data-static={(accordion && !profilePath) || undefined}
          tabIndex={accordion && !profilePath ? -1 : undefined}
          aria-haspopup={accordion ? undefined : 'dialog'}
          aria-expanded={accordion ? undefined : open}
          aria-label={accordion ? (profilePath ? `${user.name}, open my profile` : `${user.name}, ${user.role}`) : `${user.name}, profile and portal settings`}
          onClick={() => (accordion ? profilePath && navigate(profilePath) : setOpen((o) => !o))}
        >
          <span className={s.profileAvatar} aria-hidden="true">
            {photo ? <img src={photo} alt="" /> : user.initials}
          </span>
          <span className={`${s.profileCardText} ${s.hideWhenCollapsed}`}>
            <span className="heading-sm">{user.name}</span>
            <span className={`body-xs ${s.profileRole}`}>{user.role}</span>
            {user.idLine && <span className={`body-xs ${s.profileId}`}>{user.idLine}</span>}
          </span>
          {!accordion && (
            <span className={`${s.profileGear} ${s.hideWhenCollapsed}`} aria-hidden="true">
              <Icon name="chevron-down" size={16} />
            </span>
          )}
        </button>
        <button
          type="button"
          className={`${s.photoBtn} ${s.hideWhenCollapsed}`}
          aria-label={photo ? 'Change profile photo' : 'Add a profile photo'}
          title="Profile photo · JPG, PNG or WebP up to 2 MB"
          onClick={() => fileRef.current?.click()}
        >
          <Icon name="camera" size={12} />
        </button>
        <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => (pickPhoto(e.target.files?.[0]), (e.target.value = ''))} />
      </div>

      {/* Quick search: opens the same command palette as ⌘K / Ctrl K */}
      <button
        type="button"
        className={s.quickSearch}
        aria-label="Quick search"
        title={collapsed ? 'Quick search' : undefined}
        onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: IS_MAC, ctrlKey: !IS_MAC }))}
      >
        <Icon name="search" size={16} />
        <span className={s.hideWhenCollapsed}>Quick search…</span>
        <kbd className={s.hideWhenCollapsed}>{IS_MAC ? '⌘K' : 'Ctrl K'}</kbd>
      </button>

      <nav className={s.nav} aria-label="Main">
        {nav.map((group, gi) => (
          <div key={group.label ?? gi} className={s.navGroup} role="group" aria-label={group.label ?? group.section}>
            {group.section && group.section !== nav[gi - 1]?.section && !collapsed && <p className={s.navSection}>{group.section}</p>}
            {group.label && nested(group) ? (
              <button
                type="button"
                className={`label-md ${s.navItem} ${s.navParent} ${accordion ? '' : s.hideWhenCollapsed} ${holds(group) ? s.navParentOn : ''}`}
                aria-expanded={isOpen(group)}
                title={collapsed ? group.label : undefined}
                aria-label={collapsed ? group.label : undefined}
                onClick={() => {
                  if (!collapsed) return toggleGroup(group);
                  if (accordion) setOpenOne(group.label!);
                  else setOpenGroups((o) => ({ ...o, [group.label!]: true }));
                  onToggle();
                }}
              >
                <Icon name={group.icon!} size={20} />
                <span className={`${s.navLabel} ${s.hideWhenCollapsed}`}>{group.label}</span>
                <span className={s.navChev} aria-hidden="true">
                  <Icon name={isOpen(group) ? 'chevron-down' : 'chevron-right'} size={16} />
                </span>
              </button>
            ) : (
              group.label &&
              (collapsibleGroups ? (
                <button type="button" className={`caption-overline ${s.navGroupLabel} ${s.navGroupToggle} ${s.hideWhenCollapsed}`} aria-expanded={isOpen(group)} onClick={() => toggleGroup(group)}>
                  {group.label}
                  <Icon name={isOpen(group) ? 'chevron-down' : 'chevron-right'} size={14} />
                </button>
              ) : (
                <p className={`caption-overline ${s.navGroupLabel} ${s.hideWhenCollapsed}`}>{group.label}</p>
              ))
            )}
            {isOpen(group) && (
              <ul className={`${s.navList} ${nested(group) ? s.navNested : ''}`}>
                {group.items.map((item) => (
                  <Fragment key={item.to}>
                  <li>
                    <NavLink
                      to={item.to}
                      end={item.to === '/' || item.to === '/student' || item.to === '/admin'}
                      className={({ isActive }) =>
                        `${s.navItem} ${(activeTo ? item.to === activeTo : isActive) ? s.navItemActive : ''}`
                      }
                      title={collapsed ? item.label : undefined}
                      aria-label={collapsed ? item.label : item.count ? `${item.label}, ${item.count} waiting` : undefined}
                    >
                      <Icon name={item.icon} size={20} />
                      <span className={`label-md ${s.navLabel} ${s.hideWhenCollapsed}`}>{item.label}</span>
                      {item.count ? <span className={`label-sm tabular ${s.navCount}`}>{item.count}</span> : null}
                    </NavLink>
                  </li>
                  </Fragment>
                ))}
              </ul>
            )}
          </div>
        ))}
      </nav>

      {accordion ? (
        /* Accordion sidebar foot: Sign out, with Settings beside it unless the nav has its own Settings section */
        <div className={s.sideFoot}>
          <button
            type="button"
            className={`label-md ${s.logout}`}
            onClick={() => setToast('Signed out (demo). Nothing was changed.')}
            title={collapsed ? 'Sign out' : undefined}
            aria-label={collapsed ? 'Sign out' : undefined}
          >
            <Icon name="logout" size={20} />
            <span className={s.hideWhenCollapsed}>Sign out</span>
          </button>
          {/* Hidden when the nav already carries a Settings section or Settings pages (admin) */}
          {!nav.some((g) => g.label === 'Settings' || g.items.some((i) => i.caption === 'Settings')) && (
            <Link to={isStudentPath(currentPath) ? '/student/settings/kai' : '/settings/kai'} className={s.sideFootIcon} aria-label="Settings" title="Settings">
              <Icon name="settings" size={20} />
            </Link>
          )}
        </div>
      ) : (
        <button type="button" className={`label-md ${s.logout}`} onClick={() => setToast('Signed out (demo). Nothing was changed.')} title={collapsed ? 'Logout' : undefined} aria-label={collapsed ? 'Logout' : undefined}>
          <Icon name="logout" size={20} />
          <span className={s.hideWhenCollapsed}>Logout</span>
        </button>
      )}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
      {photoToast && <Toast message={photoToast.message} onClose={() => setPhotoToast(null)} action={photoToast.undo ? { label: 'Undo', onClick: () => (photoToast.undo?.(), setPhotoToast(null)) } : undefined} />}
    </aside>
  );
}
