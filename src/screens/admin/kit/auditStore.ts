import { useSyncExternalStore } from 'react';
import type { AdminRole, AdminRoleId } from '@/screens/admin/adminRole';

export type ActionAuditKind = 'Send' | 'Approve' | 'Reject' | 'Undo' | 'Mark done' | 'Auto-closed';
export type ActionAuditEntry = { id: string; at: number; who: string; whoRole: AdminRoleId; action: ActionAuditKind; title: string; count: number; noun?: string; channel?: string; text?: string; approval?: string };

/** Session store of actions taken from the kit (not saved across reloads). Newest first. */
let entries: ActionAuditEntry[] = [];
const listeners = new Set<() => void>();
let n = 0;

export function logAction(role: AdminRole | null, e: Omit<ActionAuditEntry, 'id' | 'at' | 'who' | 'whoRole'>) {
  entries = [{ id: `act-${++n}`, at: Date.now(), who: role?.name ?? 'System', whoRole: role?.id ?? 'admin', ...e }, ...entries];
  listeners.forEach((l) => l());
}
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
export const useActionAudit = () => useSyncExternalStore(subscribe, () => entries);
