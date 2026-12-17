/**
 * Runtime notifications for the top-bar bell. Anything KAI finishes for the person (a plan set up, a request
 * sent, a room booked) is announced here so it also shows in Notifications, not only in the chat.
 * Kept in memory for this visit; the sample notifications stay as they are.
 */
import type { NotificationSample } from '@/data/notifications.sample';

export type Portal = 'student' | 'faculty';
type Listener = (portal: Portal, n: NotificationSample) => void;

const listeners = new Set<Listener>();
const backlog: { portal: Portal; n: NotificationSample }[] = [];
let seq = 0;

/** Add a notification (unread, KAI colour) to the bell of `portal`. */
export function notify(portal: Portal, n: Omit<NotificationSample, 'id' | 'unread' | 'time'> & { time?: string }) {
  const item: NotificationSample = { id: `rt-${Date.now().toString(36)}-${seq++}`, unread: true, time: n.time ?? 'Just now', kai: true, ...n };
  backlog.unshift({ portal, n: item });
  listeners.forEach((l) => l(portal, item));
  return item.id;
}

/** Subscribe; also returns the notifications already raised this visit (newest first). */
export function onNotify(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
export const notifiedSoFar = (portal: Portal) => backlog.filter((b) => b.portal === portal).map((b) => b.n);
