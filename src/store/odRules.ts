import { useSyncExternalStore } from 'react';
import { logAudit } from './audit';

/**
 * OD rules for Psychology (HOD portal → Campus life → OD rules), within the college's Attendance policy 3.6.
 * Events and OD and the KAI chat read these: the cap decides who the HOD can approve and who goes to the Principal.
 */
export type OdRules = {
  /** OD days a student can use in a semester */
  cap: number;
  /** Days after the event to hand in proof of participation */
  proofDays: number;
  /** What happens when proof doesn't arrive in time */
  lapse: 'absent' | 'remind';
  /** Who approves OD for department events (the HOD, or the Psychology Society's faculty coordinator) */
  deptEvents: 'HOD' | 'Society coordinator';
};
export const COLLEGE_MAX_CAP = 10;
export const DEFAULT_RULES: OdRules = { cap: 10, proofDays: 3, lapse: 'absent', deptEvents: 'HOD' };

let rules: OdRules = DEFAULT_RULES;
const subs = new Set<() => void>();
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
export const useOdRules = () => useSyncExternalStore(subscribe, () => rules);
export const odRules = () => rules;

export const RULE_LABEL: { [K in keyof OdRules]: (v: OdRules[K]) => string } = {
  cap: (v) => `${v} OD days a semester`,
  proofDays: (v) => `proof within ${v} ${v === 1 ? 'day' : 'days'}`,
  lapse: (v) => (v === 'absent' ? 'no proof: the OD lapses and counts as absent' : 'no proof: remind the student, the OD stands'),
  deptEvents: (v) => (v === 'HOD' ? 'department events approved by the HOD' : 'department events approved by the Society coordinator'),
};

export function saveRules(next: OdRules, note = '') {
  const prev = rules;
  const changed = (Object.keys(next) as (keyof OdRules)[]).filter((k) => next[k] !== prev[k]);
  if (!changed.length) return prev;
  rules = next;
  subs.forEach((f) => f());
  logAudit({ area: 'OD rules', action: note ? 'Undid a change' : 'Changed the rules', record: 'Psychology OD rules', detail: changed.map((k) => (RULE_LABEL[k] as (v: unknown) => string)(next[k])).join(' · ') });
  return prev;
}
