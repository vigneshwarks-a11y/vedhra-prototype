import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { IconButton } from '@/components/primitives';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { EmptyState, Input, PageHeader, Tabs, Toast } from '@/components/controls';
import { categoryOf, isToday, markAllNotificationsRead, markNotificationRead, NOTIF_CATEGORIES, setNotifications, useNotifications } from '@/layout/topbar/notificationStore';
import { notificationSettingsRoute, studentNotificationSettingsRoute, type NotificationSample } from '@/data/notifications.sample';
import type { Portal } from '@/layout/topbar/notifyBus';
import t from '@/components/table.module.css';
import s from './notificationsPage.module.css';

type Tab = 'all' | 'unread' | (typeof NOTIF_CATEGORIES)[number]['id'];

/** Notifications page for both portals. Shares its list with the top-bar bell, so read state and counts always match. */
export function NotificationsPage({ portal }: { portal: Portal }) {
  usePageBreadcrumb('Notifications');
  const items = useNotifications(portal);
  const navigate = useNavigate();
  const [tab, setTab] = useState<Tab>('all');
  const [q, setQ] = useState('');
  const [toast, setToast] = useState<{ message: string; undo: NotificationSample[] } | null>(null);
  const unread = items.filter((n) => n.unread).length;

  const tabs = [
    { id: 'all' as Tab, label: 'All', count: items.length },
    { id: 'unread' as Tab, label: 'Unread', count: unread },
    ...NOTIF_CATEGORIES.map((c) => ({ id: c.id as Tab, label: c.label, count: items.filter((n) => categoryOf(n) === c.id).length })),
  ];

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((n) => (tab === 'all' ? true : tab === 'unread' ? n.unread : categoryOf(n) === tab) && (!needle || `${n.title} ${n.meta}`.toLowerCase().includes(needle)));
  }, [items, tab, q]);

  const groups = [
    { label: 'Today', rows: rows.filter(isToday) },
    { label: 'Earlier', rows: rows.filter((n) => !isToday(n)) },
  ].filter((g) => g.rows.length);

  const markAll = () => {
    const before = items;
    markAllNotificationsRead(portal);
    setToast({ message: `Marked ${unread} as read`, undo: before });
  };

  const open = (n: NotificationSample) => {
    markNotificationRead(portal, n.id);
    navigate(n.to);
  };

  return (
    <div className={s.page}>
      <PageHeader
        title="Notifications"
        kaiLine={false}
        icon="bell"
        subtitle={
          <span className={s.sub}>
            {unread} unread
            <InfoTip label="About notifications">Rows open the related record. What KAI finishes for you also lands here.</InfoTip>
          </span>
        }
        actions={
          <Button variant="secondary" icon="check" disabled={!unread} onClick={markAll}>
            Mark all as read
          </Button>
        }
      />

      <div className={s.toolbar}>
        <Tabs items={tabs} value={tab} onChange={setTab} label="Notification categories" />
        <Input icon="search" aria-label="Search notifications" placeholder="Search" width={240} value={q} onChange={(e) => setQ(e.target.value)} />
      </div>

      {groups.length === 0 ? (
        <EmptyState icon="check" title={q || tab !== 'all' ? 'Nothing matches' : 'You’re all caught up'} />
      ) : (
        <div className={t.wrap}>
          <table className={t.table}>
            <caption className="visually-hidden">Notifications</caption>
            <thead>
              <tr>
                <th scope="col" className={s.dotCol} aria-label="Unread" />
                <th scope="col">Notification</th>
                <th scope="col">Category</th>
                <th scope="col">Time</th>
                <th scope="col" className={s.actCol}>
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            {groups.map((g) => (
              <tbody key={g.label}>
                <tr>
                  <th colSpan={5} scope="colgroup" className={s.groupRow}>
                    {g.label}
                  </th>
                </tr>
                {g.rows.map((n) => (
                  <tr key={n.id} className={t.clickable} onClick={() => open(n)}>
                    <td className={s.dotCol}>{n.unread && <span className={s.dot} role="img" aria-label="Unread" />}</td>
                    <td>
                      <div className={s.cell}>
                        <span className={`${s.tile} ${n.kai ? s.tileKai : ''}`}>
                          <Icon name={n.icon} size={16} />
                        </span>
                        <span className={s.text}>
                          <a
                            href={`#${n.to}`}
                            className={`label-md ${s.title}`}
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              open(n);
                            }}
                          >
                            {n.title}
                          </a>
                          <span className="body-xs text-secondary">{n.meta}</span>
                        </span>
                      </div>
                    </td>
                    <td className="text-secondary">{NOTIF_CATEGORIES.find((c) => c.id === categoryOf(n))?.label}</td>
                    <td className="text-secondary" style={{ whiteSpace: 'nowrap' }}>
                      {n.time}
                    </td>
                    <td className={s.actCol}>
                      {n.unread && (
                        <IconButton
                          icon="check"
                          iconSize={16}
                          aria-label={`Mark as read: ${n.title}`}
                          title="Mark as read"
                          onClick={(e) => {
                            e.stopPropagation();
                            markNotificationRead(portal, n.id);
                          }}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      )}

      <div className={s.foot}>
        <Button variant="secondary" size="sm" icon="settings" to={portal === 'student' ? studentNotificationSettingsRoute : notificationSettingsRoute}>
          Notification settings
        </Button>
      </div>

      {toast && (
        <Toast
          tone="success"
          message={toast.message}
          onClose={() => setToast(null)}
          action={{
            label: 'Undo',
            onClick: () => {
              setNotifications(portal, toast.undo);
              setToast(null);
            },
          }}
        />
      )}
    </div>
  );
}
