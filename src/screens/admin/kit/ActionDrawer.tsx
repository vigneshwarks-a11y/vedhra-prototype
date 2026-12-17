import { useEffect, useState, useSyncExternalStore, type ReactNode } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Toast } from '@/components/controls';
import type { ActionItem } from './actionCatalogue';

/**
 * One place to do an action from any button. open(item) goes to the action page (/admin/act/:key), which shows who it
 * goes to, KAI's draft and Send, with a back button to the page it came from. Sent actions are remembered here, so the
 * button that opened it shows "Sent" when you come back, and a toast confirms what went out.
 */
type Handoff = { item: ActionItem; back: string };
let handoff: Handoff | null = null;
let sent: Record<string, string> = {};
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const takeHandoff = () => handoff;
export function markSent(key: string, toast: string) {
  sent = { ...sent, [key]: toast };
  emit();
}
const useSent = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => sent,
  );

export function useActionDrawer() {
  const nav = useNavigate();
  const loc = useLocation();
  const done = useSent();
  const [toast, setToast] = useState<string | null>(null);
  const incoming = (loc.state as { sentToast?: string } | null)?.sentToast;
  useEffect(() => {
    if (!incoming) return;
    setToast(incoming);
    nav(loc.pathname + loc.search, { replace: true, state: null });
  }, [incoming, loc.pathname, loc.search, nav]);
  const open = (it: ActionItem | null) => {
    if (!it) return;
    handoff = { item: it, back: loc.pathname + loc.search };
    nav(`/admin/act/${it.key}`);
  };
  const node: ReactNode = toast ? <Toast message={toast} tone="success" onClose={() => setToast(null)} /> : null;
  return { open, node, done };
}
export type ActionDrawer = ReturnType<typeof useActionDrawer>;
