import { useSyncExternalStore } from 'react';

/**
 * Local activity feed shown on My Students · Activity (Figma F05.4a 94:10618).
 * Attendance drafts, leave decisions and saved messages write an entry here. Browser only; nothing is delivered.
 */
export type ActivityTag = 'Leave' | 'Attendance' | 'Message';
export type ActivityEntry = {
  id: string;
  tag: ActivityTag;
  tone: 'danger' | 'success' | 'info' | 'neutral';
  /** e.g. "Leave approved locally - Niharika S" */
  title: string;
  courseName: string;
  /** epoch ms */
  at: number;
};

const KEY = 'vedhra.activity.v1';
let entries: ActivityEntry[] = read();
const listeners = new Set<() => void>();

function read(): ActivityEntry[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as ActivityEntry[]) : [];
  } catch {
    return [];
  }
}

function commit(next: ActivityEntry[]) {
  entries = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable: keep in memory */
  }
  listeners.forEach((l) => l());
}

export const activityLog = {
  add(entry: Omit<ActivityEntry, 'id' | 'at'>): string {
    const at = Date.now();
    const id = `act-${at}-${Math.round(Math.random() * 1e4)}`;
    commit([{ ...entry, id, at }, ...entries]);
    return id;
  },
  remove(id: string) {
    commit(entries.filter((e) => e.id !== id));
  },
};

export function useActivity() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => entries,
  );
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** "24 Nov 2026, 10:47 am" (Figma copy) */
export function formatActivityTime(ms: number) {
  const d = new Date(ms);
  const h = d.getHours();
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}, ${hh}:${String(d.getMinutes()).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}
