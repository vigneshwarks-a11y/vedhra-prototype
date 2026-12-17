import { useSyncExternalStore } from 'react';
import { findCourse } from '@/data/students.sample';
import { activityLog } from './activityLog';

/**
 * Message drafts saved "in your browser" (demo notice on F05.2). Nothing is ever sent.
 * Shared by New message, Student detail and the Activity tab.
 */
export type SavedItem = {
  id: string;
  kind: 'message' | 'check-in' | 'meeting';
  courseId: string;
  /** Student ids */
  recipients: string[];
  body: string;
  /** 24-hour time label, e.g. "10:24" */
  savedAt: string;
  /** Entry in the Activity feed, removed again on undo / delete */
  logId?: string;
};

const LOG_TITLE: Record<SavedItem['kind'], string> = {
  message: 'Message draft saved',
  'check-in': 'Check-in draft saved',
  meeting: 'Meeting request saved locally',
};

function logFor(item: Omit<SavedItem, 'id' | 'savedAt'>) {
  const course = findCourse(item.courseId);
  const names = item.recipients.map((id) => course?.students.find((st) => st.id === id)?.name ?? id);
  const to = names.length <= 2 ? names.join(' and ') : `${names.length} students`;
  return activityLog.add({ tag: 'Message', tone: 'neutral', title: `${LOG_TITLE[item.kind]} - ${to}`, courseName: course?.name ?? item.courseId });
}

const KEY = 'vedhra.students.saved';
let items: SavedItem[] = read();
const listeners = new Set<() => void>();

function read(): SavedItem[] {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as SavedItem[]) : [];
  } catch {
    return [];
  }
}

function commit(next: SavedItem[]) {
  items = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable: keep in memory */
  }
  listeners.forEach((l) => l());
}

export const savedStore = {
  add(item: Omit<SavedItem, 'id' | 'savedAt'>): SavedItem {
    const now = new Date();
    const saved: SavedItem = {
      ...item,
      logId: logFor(item),
      id: `sv-${now.getTime()}-${Math.round(Math.random() * 1e4)}`,
      savedAt: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
    };
    commit([saved, ...items]);
    return saved;
  },
  remove(id: string) {
    const item = items.find((i) => i.id === id);
    if (item?.logId) activityLog.remove(item.logId);
    commit(items.filter((i) => i.id !== id));
  },
  restore(item: SavedItem) {
    if (items.some((i) => i.id === item.id)) return;
    commit([{ ...item, logId: logFor(item) }, ...items]);
  },
};

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useSavedItems() {
  return useSyncExternalStore(subscribe, () => items);
}
