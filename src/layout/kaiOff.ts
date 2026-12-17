/**
 * "KAI off" switch for moments where KAI must not be reachable, e.g. a live placement interview (campus rules treat
 * live AI help as an unauthorised aid). While on, the floating Ask KAI pill is hidden.
 */
import { useSyncExternalStore } from 'react';

let off = false;
const subs = new Set<() => void>();
export function setKaiOff(v: boolean) {
  off = v;
  subs.forEach((f) => f());
}
export const useKaiOff = () =>
  useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => off,
  );
