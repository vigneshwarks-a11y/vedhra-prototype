import { useSyncExternalStore } from 'react';
import { SEED, TEAMS, TODAY, TYPES, YDAY, type SupportCase } from '@/data/student/supportRequests.sample';

/** In-memory request list shared by the history, the detail page and the Raise panel (survives route changes). */
let cases: SupportCase[] = SEED.map((c) => ({ ...c, thread: [...c.thread] }));
let nextId = 3109;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const supportStore = {
  subscribe(f: () => void) {
    subs.add(f);
    return () => subs.delete(f);
  },
  get: () => cases,
  nextId: () => `SR-${nextId++}`,
  add(c: SupportCase) {
    cases = [c, ...cases];
    emit();
  },
  update(id: string, fn: (c: SupportCase) => SupportCase) {
    cases = cases.map((c) => (c.id === id ? fn(c) : c));
    emit();
  },
};

export function useCases() {
  return useSyncExternalStore(supportStore.subscribe, supportStore.get);
}

export const teamOf = (c: SupportCase) => TEAMS['team' in c.res && c.res.team ? c.res.team : TYPES[c.type].team];
export const when = (day: string, time: string) => (day === TODAY ? `Today, ${time}` : day === YDAY ? `Yesterday, ${time}` : day);
export const dayLabel = (day: string) => (day === TODAY ? 'Today' : day === YDAY ? 'Yesterday' : day);
export const nowTime = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};
export const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function counts(list: SupportCase[]) {
  const n = { all: 0, open: 0, you: 0, resolved: 0, kai: 0 };
  list.forEach((c) => {
    n.all++;
    if (c.status === 'resolved') n.resolved++;
    else n.open++;
    if (c.status === 'you') n.you++;
    if (c.res.state === 'kai') n.kai++;
  });
  return n;
}
