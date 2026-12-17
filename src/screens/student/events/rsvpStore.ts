import { useSyncExternalStore } from 'react';

/** Student RSVPs, shared by Events and All events (sample, this browser session only). */
export type Rsvp = { id: string; title: string; meta: string; status: 'Going' | 'Interested' };

let rsvps: Rsvp[] = [
  { id: 'kz', title: 'Kenzaa 2026: Tech Fest', meta: 'Sat 5 Dec · Central Lawn', status: 'Going' },
  { id: 'mi', title: 'Mock interview day', meta: 'Thu 3 Dec · Career Studio', status: 'Interested' },
];
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export function setRsvps(next: Rsvp[]) {
  rsvps = next;
  emit();
}
export const getRsvps = () => rsvps;
export function useRsvps() {
  return useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => rsvps,
  );
}
/** Mark interested, or remove an existing RSVP. Returns the list before, for Undo. */
export function toggleRsvp(id: string, title: string, meta: string) {
  const prev = rsvps;
  setRsvps(prev.some((r) => r.id === id) ? prev.filter((r) => r.id !== id) : [...prev, { id, title, meta, status: 'Interested' }]);
  return prev;
}
