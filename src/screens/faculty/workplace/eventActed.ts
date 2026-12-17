/**
 * Which faculty events Mallika has acted on (registered, joined, added to calendar…), shared by the Events list and
 * the event detail page so both agree. Kept in memory for this visit, like the rest of the prototype.
 */
import { useSyncExternalStore } from 'react';
import { initiallyRegistered } from '@/data/events.sample';

let acted: string[] = [...initiallyRegistered];
const subs = new Set<() => void>();
export function setActed(next: string[] | ((a: string[]) => string[])) {
  acted = typeof next === 'function' ? next(acted) : next;
  subs.forEach((f) => f());
}
export const useActed = (): [string[], typeof setActed] => [
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => acted,
  ),
  setActed,
];
