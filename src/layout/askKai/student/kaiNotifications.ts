/**
 * Student Ask KAI → Notifications. Whatever KAI finishes in the chat (an action done, a room booked, a request
 * raised) also lands in the top-bar bell, so the student sees it later and can open the related page.
 * Registered once (side-effect import from StudentKaiWindow).
 */
import { notify } from '@/layout/topbar/notifyBus';
import { campus } from '@/screens/student/campus/campusStore';
import { actionById } from './actions';

const here = () => (window.location.hash.replace(/^#/, '').split('?')[0] || '/student').replace(/^(?!\/student)/, '/student');

let registered = false;
export function registerKaiNotifications() {
  if (registered) return;
  registered = true;
  campus.onDone((e) => {
    if (e.kind === 'action') {
      const a = actionById(e.card.actionId);
      if (!a) return;
      const p = a.preview(e.card.slots);
      const sent = a.level === 'L2';
      notify('student', {
        icon: sent ? 'send' : 'check',
        title: `${sent ? 'Sent' : 'Done'} · ${p.title}`,
        meta: e.card.note ?? (p.to ? `To ${p.to}` : p.meta ?? 'Done by KAI in Ask KAI'),
        to: here(),
      });
    } else if (e.kind === 'booking') {
      const b = e.booking;
      notify('student', {
        icon: 'calendar',
        title: `${b.status === 'Confirmed' ? 'Booked' : b.status} · ${b.name}`,
        meta: `${b.day} · ${b.start}–${b.end} · ${b.place}`,
        to: '/student/facilities',
      });
    } else {
      const t = e.ticket;
      notify('student', {
        icon: 'support',
        title: `Request raised · ${t.title}`,
        meta: `${t.team} · ${t.room}${t.visit ? ` · visit ${t.visit}` : ''}`,
        to: '/student/support',
      });
    }
  });
}
