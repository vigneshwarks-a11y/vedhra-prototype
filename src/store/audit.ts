import { useSyncExternalStore } from 'react';

/**
 * Admin audit log: every decision and change made in the admin portal (approvals, people, term, assignments, access,
 * follows, history). The service desk keeps its own request history, merged on the Audit log page.
 *
 * Prototype: saved in this browser under `vedhra.audit.v1` (Reset demonstration clears it, and the seed below comes
 * back). The first visit starts from a short, realistic history of the week before the demo date so the CIO's
 * "Recent changes" and the Audit log are not empty. A real deployment writes an append-only, server-side audit trail
 * (backend dependency).
 */
export type AuditEntry = { at: number; by: string; area: string; action: string; record: string; detail?: string };

/** The signed-in HOD, Psychology (SAMPLE; same as HOD in data/admin/approvals.sample.ts) */
export const ADMIN_NAME = 'Dr. Suresh Rao';

const KEY = 'vedhra.audit.v1';
/** The demo date (DATA_AS_OF in institutionOps.sample.ts: 21 Dec 2026, 08:00) */
const AS_OF = Date.parse('2026-12-21T08:00:00');
const H = 3_600_000;
const at = (daysAgo: number, hour: number) => AS_OF - daysAgo * 24 * H + (hour - 8) * H;

/** SAMPLE history of the week before the demo date (newest first). People and records are the app's own. */
const SEED: AuditEntry[] = [
  { at: at(0, 7.5), by: 'Mr. Arjun Bhat', area: 'Systems & access', action: 'Retried a failed sync', record: 'SLcM → Vedhra student records', detail: 'Second failure this morning; ticket raised with the vendor' },
  { at: at(1, 17), by: 'Mr. Arjun Bhat', area: 'Systems & access', action: 'Approved an access request', record: 'Ms. Priya Nair · Budgeting (edit)', detail: 'Finance Head, own institution only' },
  { at: at(1, 15), by: 'Dr. Meera Kulkarni', area: 'Exam eligibility', action: 'Ran eligibility', record: 'End-semester examinations, Jan 2027', detail: '3,412 eligible · 184 short of attendance' },
  { at: at(1, 11), by: 'Prof. Anil Deshpande', area: 'Approvals', action: 'Approved', record: 'Condonation of attendance · School of Computing', detail: 'Sent on to the Controller of Examinations' },
  { at: at(2, 16), by: 'Prof. Lakshmi Rao', area: 'Timetable', action: 'Published', record: 'Class timetable · Even semester 2026-27', detail: 'Published to the faculty and student portals' },
  { at: at(2, 10), by: 'Mr. Arjun Bhat', area: 'Systems & access', action: 'Changed a role', record: 'Prof. Farhan Qureshi · Dean of Research', detail: 'Research pages added; rankings view-only' },
  { at: at(3, 14), by: 'Ms. Priya Nair', area: 'Budgeting', action: 'Entered the income forecast', record: 'FY 2027-28 income', detail: 'Consolidated from the three institutions' },
  { at: at(3, 9), by: 'Dr. Raghav Menon', area: 'Systems & access', action: 'Reviewed role access', record: 'Admin roles · Ken42 Group', detail: 'No changes' },
  { at: at(4, 12), by: 'Prof. Farhan Qureshi', area: 'Rankings', action: 'Linked papers to author IDs', record: 'Scopus · School of Computing', detail: '12 papers linked' },
  { at: at(5, 15), by: 'Mr. Ravi Kumar', area: 'Admissions', action: 'Updated seat matrix', record: 'Admissions 2027 · B.Tech CSE', detail: 'Seats unchanged; category split corrected' },
  { at: at(6, 11), by: 'Mr. Arjun Bhat', area: 'Systems & access', action: 'Connected a system', record: 'Scopus author feed', detail: 'Daily sync at 06:00' },
];

const load = (): AuditEntry[] => {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return Array.isArray(raw) ? raw : SEED;
  } catch {
    return SEED;
  }
};
let audit: AuditEntry[] = typeof localStorage === 'undefined' ? SEED : load();
const subs = new Set<() => void>();
const persist = () => {
  try {
    localStorage.setItem(KEY, JSON.stringify(audit.slice(0, 500)));
  } catch {
    /* storage unavailable: this visit only */
  }
};
export function logAudit(e: Omit<AuditEntry, 'at' | 'by'> & { by?: string }) {
  audit = [{ at: Date.now(), by: e.by ?? ADMIN_NAME, ...e }, ...audit];
  persist();
  subs.forEach((f) => f());
}
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
// Another tab or the demo reset changed it
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === KEY || e.key === null) {
      audit = load();
      subs.forEach((f) => f());
    }
  });
export const auditEntries = () => audit;
export const useAuditLog = () => useSyncExternalStore(subscribe, () => audit);
