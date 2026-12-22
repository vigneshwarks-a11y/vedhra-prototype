import { useSyncExternalStore } from 'react';
import { CAMPUS } from '@/data/admin/group.sample';
import { RECON } from '@/data/admin/intel.sample';
import { assign, assignmentsNow, shortName, subscribeAssignments, type Assignment } from '@/screens/admin/assign/assignStore';

/**
 * Systems and Access, live (simulated): connected systems, data checks, and what the CIO did about them. "Send to owner"
 * is a task in the shared Tasks workflow (assignStore), so the owner sees it under Tasks → With me, marks it done with a
 * reply, and the CIO verifies the data. Retry and Verify data change the simulated status, and a resolved item moves the
 * figures it was holding back on the affected stakeholders' dashboards:
 *  - payment gateway sync fixed → the unmatched payments are matched (Finance: Unreconciled payments, Fees, KAI home);
 *  - Pune attendance feed verified → the missing class records count (Dean, HOD, VC and cockpit attendance).
 * Saved in this browser under a vedhra. key, so Reset demonstration clears it.
 */
export type SysStatus = 'ok' | 'warn' | 'fail' | 'retrying';
type Sys = { name: string; what: string; status: SysStatus; last: string; owner: string };
type Check = { id: string; field: string; issue: string; owner: string; ownerKey: string; fixed: string };
export type Ev = { at: number; who: string; what: string };

const BASE_SYSTEMS: Sys[] = [
  { name: 'Student information system', what: 'Students, programmes, enrolment', status: 'ok', last: '06:00 today', owner: 'cio' },
  { name: 'Learning management system', what: 'Courses, assignments, attendance', status: 'ok', last: '06:05 today', owner: 'cio' },
  { name: 'Payment gateway (Razorpay)', what: 'Fee payments and refunds', status: 'fail', last: 'Failed 06:10 and 07:10', owner: 'cio' },
  { name: 'Finance ledger (Tally)', what: 'Budget and spend', status: 'ok', last: 'Yesterday 23:00', owner: 'cio' },
  { name: 'Admissions CRM', what: 'Enquiries and applications', status: 'warn', last: '2 days ago', owner: 'cio' },
  { name: 'Library and research (Scopus)', what: 'Publications for NIRF', status: 'ok', last: 'Mon 02:00', owner: 'cio' },
];
export const GATEWAY = 'Payment gateway (Razorpay)';
export const ALL_CHECKS: Check[] = [
  { id: 'chk-enrolled', field: 'Students enrolled (NIRF)', issue: 'Portal says 2,265; AISHE return says 2,198', owner: 'Registrar office', ownerKey: 'dean', fixed: 'Students enrolled agrees between the portal and AISHE for the NIRF upload' },
  { id: 'chk-phd', field: 'PhD graduates 2025', issue: '14 records without a thesis date', owner: 'Research office', ownerKey: 'research', fixed: 'PhD graduates 2025 complete for the NIRF upload' },
  { id: 'chk-salary', field: 'Placement salaries', issue: '61 offers missing a salary figure', owner: 'Placement cell', ownerKey: 'placement', fixed: 'Median salary for NIRF uses every offer' },
  { id: 'chk-attendance', field: 'Attendance (Pune campus)', issue: 'LMS feed missed 9 and 10 Dec: 1,240 class records not received, so Pune attendance reads 80.0%', owner: 'Dean of Academics', ownerKey: 'dean', fixed: 'Pune attendance 80.0% → 81.4% with the missing class records' },
];
/** Pune attendance once the missing class records are in (simulated) */
const PUNE_FIXED = 81.4;

type State = { sys: Record<string, { status: SysStatus; last: string }>; log: Record<string, Ev[]>; tasks: Record<string, string>; verified: Record<string, number> };
const KEY = 'vedhra.systems.v1';
const empty = (): State => ({ sys: {}, log: {}, tasks: {}, verified: {} });
let state: State = (() => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...empty(), ...JSON.parse(raw) };
  } catch {
    /* fresh */
  }
  return empty();
})();
// A retry left half-way (page closed) fails back to its last status
Object.entries(state.sys).forEach(([k, v]) => v.status === 'retrying' && (state.sys[k] = { ...v, status: BASE_SYSTEMS.find((s) => s.name === k)?.status ?? 'warn' }));
const subs = new Set<() => void>();
let ver = 0;
function save(next: State) {
  state = next;
  ver++;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* this visit only */
  }
  syncChecks();
  subs.forEach((f) => f());
}
// The owner's reply in Tasks changes the check's status here too
subscribeAssignments(() => {
  ver++;
  syncChecks();
  subs.forEach((f) => f());
});
export const useSystems = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => ver,
  );
export const systemsVersion = () => ver;
const now = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const logFor = (key: string, ev: Omit<Ev, 'at'>, st = state) => ({ ...st.log, [key]: [...(st.log[key] ?? []), { ...ev, at: Date.now() }] });

/* ───── Connected systems ───── */
export const sysStatus = (name: string) => state.sys[name]?.status ?? BASE_SYSTEMS.find((s) => s.name === name)!.status;
export const sysLast = (name: string) => state.sys[name]?.last ?? BASE_SYSTEMS.find((s) => s.name === name)!.last;
export const gatewayFailing = () => sysStatus(GATEWAY) !== 'ok';
/** The rows the page and the CIO's Today read: status and last sync are live */
export const SYSTEMS: Sys[] = BASE_SYSTEMS.map((b) => {
  const row = { ...b };
  Object.defineProperty(row, 'status', { get: () => sysStatus(b.name), enumerable: true });
  Object.defineProperty(row, 'last', { get: () => sysLast(b.name), enumerable: true });
  return row;
});
/** Retry a sync: it runs (simulated, about 1.5 s) and succeeds; the history records who ran it and what it moved */
export function retrySync(name: string, who: string) {
  if (sysStatus(name) === 'ok' || sysStatus(name) === 'retrying') return;
  save({ ...state, sys: { ...state.sys, [name]: { status: 'retrying', last: sysLast(name) } }, log: logFor(name, { who, what: 'Retry started' }) });
  const unmatched = unmatchedNow();
  setTimeout(() => {
    const moved = name === GATEWAY ? `; ${unmatched.txns} payments (₹${unmatched.amount.toFixed(2)} Cr) matched to students, so Finance no longer sees them as overdue` : '';
    save({ ...state, sys: { ...state.sys, [name]: { status: 'ok', last: `${now()} today` } }, log: logFor(name, { who: 'KAI', what: `Sync succeeded${moved}` }) });
  }, 1500);
}
export const sysLog = (name: string) => state.log[name] ?? [];

/* ───── Unmatched payments (Finance) follow the gateway ───── */
const RECON_BASE = (RECON as { source: string; txns: number; older: number; amount: number }[]).map((r) => ({ ...r }));
(RECON as { source: string }[]).forEach((r, i) =>
  (['txns', 'older', 'amount'] as const).forEach((k) => Object.defineProperty(r, k, { get: () => (gatewayFailing() ? RECON_BASE[i][k] : 0), enumerable: true, configurable: true })),
);
export const unmatchedNow = () => ({ txns: gatewayFailing() ? RECON_BASE.reduce((n, r) => n + r.txns, 0) : 0, amount: gatewayFailing() ? RECON_BASE.reduce((n, r) => n + r.amount, 0) : 0 });

/* ───── Data checks ───── */
export type CheckStatus = 'open' | 'sent' | 'fixed' | 'resolved';
export const taskOf = (id: string): Assignment | undefined => (state.tasks[id] ? assignmentsNow()[state.tasks[id]] : undefined);
export function checkStatus(id: string): CheckStatus {
  if (state.verified[id]) return 'resolved';
  const t = taskOf(id);
  if (!t) return 'open';
  return t.status === 'done' ? 'fixed' : 'sent';
}
/** Failing checks only (the CIO's Today and KPI count these); the page lists ALL_CHECKS with their status */
export const CHECKS: Check[] = [];
function syncChecks() {
  CHECKS.splice(0, CHECKS.length, ...ALL_CHECKS.filter((c) => checkStatus(c.id) !== 'resolved'));
}
syncChecks();
/** Send to owner: a task in the owner's Tasks (shared workflow), with the records to fix */
export function sendCheck(id: string, by: string) {
  const c = ALL_CHECKS.find((x) => x.id === id)!;
  if (taskOf(id)?.status === 'open') return state.tasks[id];
  const tid = assign(
    {
      itemId: `sys-${id}`,
      kind: 'task',
      title: `Fix the data: ${c.field}`,
      area: 'Systems',
      happened: c.issue,
      recommend: `Correct the records at source and reply here when done. The CIO then verifies the data; once it passes, ${c.fixed.charAt(0).toLowerCase()}${c.fixed.slice(1)}.`,
      impact: 'Blocks the NIRF upload until it passes',
      link: '/admin/systems?tab=data',
      topic: 'Data checks',
    },
    by,
    c.ownerKey,
    'Records to fix are attached in Systems and Access → Data checks.',
  );
  save({ ...state, tasks: { ...state.tasks, [id]: tid }, log: logFor(id, { who: by, what: `Sent to ${shortName(c.ownerKey)} (${c.owner}) in Tasks` }) });
  return tid;
}
/** Verify data: re-run the check. It passes once the owner has fixed the records; otherwise it still fails. */
export function verifyCheck(id: string, who: string): boolean {
  const c = ALL_CHECKS.find((x) => x.id === id)!;
  const st = checkStatus(id);
  if (st === 'resolved') return true;
  if (st !== 'fixed') {
    save({ ...state, log: logFor(id, { who: 'KAI', what: st === 'open' ? 'Check re-run: still failing. Send it to the owner to fix the records.' : `Check re-run: still failing. ${shortName(c.ownerKey)} has not fixed the records yet.` }) });
    return false;
  }
  save({ ...state, verified: { ...state.verified, [id]: Date.now() }, log: logFor(id, { who, what: `Verified: check passes. ${c.fixed}.` }) });
  return true;
}
/** Resolution history: the CIO's actions here and the owner's steps in Tasks, oldest first */
export function checkHistory(id: string): Ev[] {
  const t = taskOf(id);
  const fromTask: Ev[] = (t?.steps ?? []).filter((s) => s.what === 'Done' || s.what === 'Passed').map((s) => ({ at: s.at, who: shortName(s.by), what: s.what === 'Done' ? `Marked fixed${s.note ? `: “${s.note}”` : ''}` : `Passed to ${s.to ? shortName(s.to) : 'a colleague'}` }));
  return [...(state.log[id] ?? []), ...fromTask].sort((a, b) => a.at - b.at);
}

/* ───── Attendance follows the verified feed ───── */
const pune = (CAMPUS as { id: string; attendance: number }[]).find((c) => c.id === 'ku-pune');
if (pune) {
  const base = pune.attendance;
  Object.defineProperty(pune, 'attendance', { get: () => (state.verified['chk-attendance'] ? PUNE_FIXED : base), enumerable: true, configurable: true });
}
