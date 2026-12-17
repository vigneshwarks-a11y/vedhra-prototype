import { useSyncExternalStore } from 'react';
import { gatePassSeed, hostelReqSeed, type GatePass, type HostelReq } from '@/data/student/hostel.ken.sample';

/** Local hostel state (gate passes and requests) that survives switching tabs during this visit. Nothing is sent. */
type State = { passes: GatePass[]; reqs: HostelReq[] };
let state: State = { passes: gatePassSeed, reqs: hostelReqSeed };
const subs = new Set<() => void>();

export const hostelStore = {
  set(next: Partial<State>) {
    state = { ...state, ...next };
    subs.forEach((f) => f());
  },
  get: () => state,
};

export function useHostel() {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => state,
  );
}
