import { useSyncExternalStore } from 'react';
import type { AdminRoleId } from '@/screens/admin/adminRole';
import type { Channel } from '@/screens/admin/kit/actionCatalogue';

/* Settings for "Do all routine ones" on the daily brief. Settings only: nothing is ever sent from here. Saved per role in this browser. */
export type RoutineKind = { key: string; label: string; hint: string; live: boolean };

/** Notice types the brief may group. `live` ones are read by the brief today; the others apply when those screens join the brief. */
export const ROUTINE_KINDS: RoutineKind[] = [
  { key: 'brief-r-attn', label: 'Attendance notices to students', hint: 'Students below the 75% minimum.', live: true },
  { key: 'brief-r-faculty', label: 'Nudges about unmarked sessions', hint: 'Faculty with sessions left unmarked.', live: true },
  { key: 'brief-r-papers', label: 'Question paper reminders', hint: 'Papers past their due date.', live: true },
  { key: 'brief-r-overdue90', label: 'Fee reminders', hint: 'Fees overdue by more than 90 days.', live: true },
  { key: 'quality-office', label: 'Low-rated reply notices to offices', hint: 'Offices whose answers requesters rate low.', live: false },
  { key: 'audit-reminder', label: 'Follow-up reminders from the audit log', hint: 'Reminders to owners of open audit follow-ups.', live: false },
];

export type RoutinePrefs = { on: Record<string, boolean>; channel: Channel };
const KEY = 'vedhra.admin.routine.v1';
const DEFAULT: RoutinePrefs = { on: Object.fromEntries(ROUTINE_KINDS.map((k) => [k.key, true])), channel: 'both' };

let all: Partial<Record<AdminRoleId, RoutinePrefs>> = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
})();
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => (listeners.add(l), () => listeners.delete(l));

export const routinePrefs = (role: AdminRoleId): RoutinePrefs => {
  const p = all[role];
  return { on: { ...DEFAULT.on, ...p?.on }, channel: p?.channel ?? DEFAULT.channel };
};
export function setRoutinePrefs(role: AdminRoleId, patch: Partial<RoutinePrefs>) {
  const cur = routinePrefs(role);
  all = { ...all, [role]: { ...cur, ...patch } };
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
}
export const resetRoutinePrefs = (role: AdminRoleId) => {
  const { [role]: _x, ...rest } = all;
  void _x;
  all = rest;
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable */
  }
  listeners.forEach((l) => l());
};
export const useRoutinePrefs = (role: AdminRoleId) => {
  useSyncExternalStore(subscribe, () => all);
  return routinePrefs(role);
};
