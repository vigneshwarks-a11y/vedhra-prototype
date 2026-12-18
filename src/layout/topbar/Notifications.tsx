import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/Button';
import { EmptyState, Toast } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/primitives';
import { markAllNotificationsRead, markNotificationRead, setNotifications, useNotifications } from './notificationStore';
import { notificationSettingsRoute, studentNotificationSettingsRoute, type NotificationSample } from '@/data/notifications.sample';
import { isStudentPath } from '../studentNav';
import { isAdminPath } from '../adminNav';
import { useAdminNotifications } from './adminNotifications';
import s from './topbar.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/**
 * Notifications (F01b Home · Notifications, 101:16246). The bell shows a dot while anything is
 * unread; the menu opens 6px below it. Rows open the related screen and mark themselves read.
 * Read state is local to this tab (sample data).
 */
export function Notifications() {
  // Each portal has its own notifications (student routes live under /student)
  const student = isStudentPath(useLocation().pathname);
  const portal = student ? 'student' : 'faculty';
  const admin = isAdminPath(useLocation().pathname);
  const portalItems = useNotifications(portal);
  // The admin portal has its own, per role, from the app's flows (tasks, targets, approvals)
  const adm = useAdminNotifications();
  const items = admin ? adm.items : portalItems;
  const [open, setOpen] = useState(false);
  const [showRead, setShowRead] = useState(false);
  const [toast, setToast] = useState<{ message: string; undo?: NotificationSample[]; undoRead?: string[] } | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const { pathname } = useLocation();

  const unread = items.filter((n) => n.unread).length;
  const closeToast = useCallback(() => setToast(null), []);

  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    setShowRead(false);
    if (refocus) wrapRef.current?.querySelector<HTMLButtonElement>('button')?.focus();
  }, []);

  // Close on route change
  useEffect(() => setOpen(false), [pathname]);

  // Esc and outside click close the menu
  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close(true);
      }
    };
    const onDown = (e: MouseEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) close(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [open, close]);

  const navTargets = () => [...(menuRef.current?.querySelectorAll<HTMLElement>('[data-nav]:not(:disabled)') ?? [])];

  const openMenu = (focusFirst: boolean) => {
    setOpen(true);
    if (focusFirst) requestAnimationFrame(() => navTargets()[0]?.focus());
  };

  const onMenuKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const els = navTargets();
    if (!els.length) return;
    const i = els.indexOf(document.activeElement as HTMLElement);
    let next = -1;
    if (e.key === 'ArrowDown') next = i < 0 ? 0 : (i + 1) % els.length;
    else if (e.key === 'ArrowUp') next = i <= 0 ? els.length - 1 : i - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = els.length - 1;
    if (next >= 0) {
      e.preventDefault();
      els[next].focus();
    }
  };

  const markRead = (id: string) => (admin ? adm.markRead(id) : markNotificationRead(portal, id));

  const markAllRead = () => {
    const message = `Marked ${unread} ${unread === 1 ? 'notification' : 'notifications'} as read`;
    if (admin) {
      const before = adm.readIds();
      adm.markAll();
      setToast({ message, undoRead: before });
    } else {
      const before = items;
      markAllNotificationsRead(portal);
      setToast({ message, undo: before });
    }
    requestAnimationFrame(() => menuRef.current?.querySelector<HTMLElement>('[data-nav]:not(:disabled)')?.focus());
  };

  const visible = unread > 0 || showRead ? items : [];

  return (
    <div
      ref={wrapRef}
      className={s.notifWrap}
      onBlur={(e) => {
        // Tabbing out of the trigger + menu closes it
        if (open && !wrapRef.current?.contains(e.relatedTarget as Node | null) && e.relatedTarget) close(false);
      }}
    >
      <IconButton
        icon="bell"
        aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
        aria-haspopup="true"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        className={cx(open && s.bellOpen)}
        onClick={() => (open ? close(false) : openMenu(false))}
        onKeyDown={(e) => {
          if (!open && (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            openMenu(true);
          }
        }}
      />
      {unread > 0 && <span className={s.bellDot} aria-hidden="true" />}

      {open && (
        <div ref={menuRef} id={menuId} className={s.notifMenu} role="dialog" aria-label="Notifications" onKeyDown={onMenuKey}>
          <div className={s.notifHeader}>
            <p className={s.notifTitle}>
              <span className="heading-sm">Notifications</span>
              <span className="label-sm text-secondary">{unread ? `${unread} unread` : 'All read'}</span>
            </p>
            <button type="button" className={cx('label-sm', s.textButton)} data-nav disabled={!unread} title={unread ? undefined : 'Everything is already read'} onClick={markAllRead}>
              Mark all read
            </button>
          </div>

          {visible.length === 0 ? (
            <EmptyState
              icon="check"
              title="You’re all caught up"
              body="No unread notifications."
              action={
                <Button variant="secondary" size="sm" onClick={() => setShowRead(true)} data-nav>
                  Show earlier ({items.length})
                </Button>
              }
            />
          ) : (
            <ul className={s.notifList} aria-label="Notifications list">
              {visible.map((n) => (
                <li key={n.id} className={s.notifItem} data-unread={n.unread || undefined}>
                  <Link
                    to={n.to}
                    className={s.notifLink}
                    data-nav
                    onClick={() => {
                      markRead(n.id);
                      close(false);
                    }}
                  >
                    <span className={cx(s.notifIcon, n.kai && s.notifIconKai)}>
                      <Icon name={n.icon} size={16} />
                    </span>
                    <span className={s.notifText}>
                      <span className="label-md">
                        {n.unread && <span className="visually-hidden">Unread: </span>}
                        {n.title}
                      </span>
                      <span className="body-xs text-secondary">{n.meta}</span>
                      <span className="body-xs text-tertiary">{n.time}</span>
                    </span>
                  </Link>
                  {n.unread && <IconButton icon="check" iconSize={16} className={s.markRead} aria-label={`Mark as read: ${n.title}`} title="Mark as read" onClick={() => markRead(n.id)} />}
                </li>
              ))}
            </ul>
          )}

          {!admin && <div className={s.notifFooter}>
            <Link to={student ? '/student/notifications' : '/notifications'} className={cx('label-sm', s.footerLink)} data-nav onClick={() => close(false)}>
              View all
            </Link>
            <Link to={student ? studentNotificationSettingsRoute : notificationSettingsRoute} className={cx('label-sm', s.footerLink)} data-nav onClick={() => close(false)}>
              Notification settings
            </Link>
          </div>}
        </div>
      )}

      {toast && (
        <Toast
          tone="success"
          message={toast.message}
          onClose={closeToast}
          action={
            toast.undo || toast.undoRead
              ? {
                  label: 'Undo',
                  onClick: () => {
                    if (toast.undoRead) adm.restore(toast.undoRead);
                    else setNotifications(portal, toast.undo!);
                    setToast(null);
                  },
                }
              : undefined
          }
        />
      )}
    </div>
  );
}
