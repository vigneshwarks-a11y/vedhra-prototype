import { useSyncExternalStore } from 'react';

/**
 * Admin audit log: every decision and change made in the admin portal (approvals, people, term, assignments).
 * In memory for the prototype; the service desk keeps its own request history, merged on the Audit log page.
 */
export type AuditEntry = { at: number; by: string; area: string; action: string; record: string; detail?: string };

/** The signed-in HOD, Psychology (SAMPLE; same as HOD in data/admin/approvals.sample.ts) */
export const ADMIN_NAME = 'Dr. Suresh Rao';

let audit: AuditEntry[] = [];
const subs = new Set<() => void>();
export function logAudit(e: Omit<AuditEntry, 'at' | 'by'> & { by?: string }) {
  audit = [{ at: Date.now(), by: e.by ?? ADMIN_NAME, ...e }, ...audit];
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
export const auditEntries = () => audit;
export const useAuditLog = () => useSyncExternalStore(subscribe, () => audit);
