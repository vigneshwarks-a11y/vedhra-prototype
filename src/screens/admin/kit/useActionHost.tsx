import { useCallback, useState, type ReactNode } from 'react';
import { Toast } from '@/components/controls';
import { useAdminRole, type AdminRole } from '@/screens/admin/adminRole';
import { CATALOGUE, CH_LABEL, auditText, typeOf, type ActionItem } from './actionCatalogue';
import type { SendResult } from './ActionPanel';
import { logAction } from './auditStore';

/** Write a Send, Approve or Reject entry for a finished panel */
export function recordSend(role: AdminRole, it: ActionItem, r: SendResult) {
  const type = typeOf(it);
  const action = r.decision === 'approve' ? 'Approve' : r.decision === 'reject' ? 'Reject' : 'Send';
  const channel = type && !CATALOGUE[type].message ? undefined : CH_LABEL[r.channel];
  logAction(role, {
    action,
    title: it.item,
    count: r.sent,
    noun: it.noun,
    channel,
    approval: r.approval ?? undefined,
    text: auditText(type, { who: role.name, verb: r.decision === 'reject' ? 'Reject' : r.decision === 'approve' ? 'Approve' : it.verb, title: it.item, count: r.sent, noun: it.noun, channel }),
  });
}
export const recordUndo = (role: AdminRole, it: ActionItem, count: number) => logAction(role, { action: 'Undo', title: it.item, count, noun: it.noun, text: `${role.name} undid "${it.item}"` });

/**
 * Toast-with-Undo and audit writing for screens that use ActionBar or RowActions (no queue).
 * report() logs the entry and shows the toast; Undo calls onUndo and logs an Undo entry.
 */
export function useActionHost(): ActionHost {
  const role = useAdminRole();
  const [t, setT] = useState<{ text: string; undo?: () => void } | null>(null);
  const close = useCallback(() => setT(null), []);
  const report = useCallback(
    (it: ActionItem, r: SendResult, onUndo?: () => void) => {
      recordSend(role, it, r);
      setT({
        text: r.toast,
        undo: () => {
          onUndo?.();
          recordUndo(role, it, r.sent);
          setT({ text: 'Undone' });
        },
      });
    },
    [role],
  );
  return { report, toast: t ? <Toast message={t.text} tone="success" action={t.undo ? { label: 'Undo', onClick: t.undo } : undefined} onClose={close} /> : null };
}
export type ActionHost = { report: (it: ActionItem, r: SendResult, onUndo?: () => void) => void; toast: ReactNode };
