/** One shared notification list per portal, so the top-bar bell and the Notifications page always agree. */
import { useSyncExternalStore } from 'react';
import { notificationsSample, studentNotificationsSample, type NotificationSample } from '@/data/notifications.sample';
import { notifiedSoFar, onNotify, type Portal } from './notifyBus';

const state: Record<Portal, NotificationSample[]> = {
  faculty: [...notifiedSoFar('faculty'), ...notificationsSample],
  student: [...notifiedSoFar('student'), ...studentNotificationsSample],
};
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());
const set = (p: Portal, items: NotificationSample[]) => {
  state[p] = items;
  emit();
};

onNotify((p, n) => {
  if (!state[p].some((x) => x.id === n.id)) set(p, [n, ...state[p]]);
});

export const getNotifications = (p: Portal) => state[p];
export const setNotifications = set;
export const markNotificationRead = (p: Portal, id: string) =>
  set(
    p,
    state[p].map((n) => (n.id === id ? { ...n, unread: false } : n)),
  );
export const markAllNotificationsRead = (p: Portal) =>
  set(
    p,
    state[p].map((n) => ({ ...n, unread: false })),
  );

export function useNotifications(p: Portal) {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => state[p],
  );
}

export type NotifCategory = 'academics' | 'exams' | 'requests' | 'kai';
export const NOTIF_CATEGORIES: { id: NotifCategory; label: string }[] = [
  { id: 'academics', label: 'Academics' },
  { id: 'exams', label: 'Exams' },
  { id: 'requests', label: 'Requests' },
  { id: 'kai', label: 'KAI' },
];
export function categoryOf(n: NotificationSample): NotifCategory {
  if (n.kai) return 'kai';
  if (/\/exams/.test(n.to) || n.icon === 'exam') return 'exams';
  if (/\/support|\/leave|approvals/.test(n.to) || n.icon === 'wallet') return 'requests';
  return 'academics';
}
/** Sample times are text; anything from today is "Today", the rest "Earlier". */
export const isToday = (n: NotificationSample) => !/yesterday|day|mon |tue |wed |thu |fri |sat |sun /i.test(n.time);
