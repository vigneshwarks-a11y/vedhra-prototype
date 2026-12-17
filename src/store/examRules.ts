import { useSyncExternalStore } from 'react';
import { markDraftsEdited } from '@/store/examSchedule';

/**
 * Scheduling rules and slot templates for the AI Exam Scheduler (kept in memory).
 * Changing a rule marks every draft timetable as edited so the admin knows to review it.
 */
export type AddedRule = { id: string; label: string; mode: 'Must' | 'Prefer' };
export type TemplateSlot = { id: string; label: string; start: string; end: string };
export type SlotTemplate = { id: string; name: string; slots: TemplateSlot[]; days: number; usedBy: string[] };
type State = {
  /** Policy rule id → reason it was turned off */
  off: Record<string, string>;
  added: AddedRule[];
  templates: SlotTemplate[];
};

let state: State = {
  off: {},
  added: [
    { id: 'pgweek', label: 'PG exams finish in the first 5 days', mode: 'Must' },
    { id: 'years', label: 'First years morning, second years evening', mode: 'Prefer' },
  ],
  templates: [
    {
      id: 't1',
      name: 'Exam slots',
      days: 10,
      usedBy: ['c1', 'c3'],
      slots: [
        { id: 'a', label: 'Morning', start: '10:00', end: '13:00' },
        { id: 'b', label: 'Evening', start: '15:00', end: '17:00' },
      ],
    },
    {
      id: 't2',
      name: 'Standard 3 h',
      days: 8,
      usedBy: [],
      slots: [
        { id: 'a', label: 'Morning', start: '09:30', end: '12:30' },
        { id: 'b', label: 'Evening', start: '14:00', end: '17:00' },
      ],
    },
    { id: 't3', name: 'Re-exam single slot', days: 5, usedBy: ['c2'], slots: [{ id: 'a', label: 'Morning', start: '10:00', end: '13:00' }] },
  ],
};
const subs = new Set<() => void>();
const set = (next: State, edited = false) => {
  state = next;
  subs.forEach((f) => f());
  if (edited) markDraftsEdited();
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
export const useExamRules = () => useSyncExternalStore(subscribe, () => state);

export const setPolicyOff = (id: string, reason: string) => set({ ...state, off: { ...state.off, [id]: reason } }, true);
export const setPolicyOn = (id: string) => {
  const off = { ...state.off };
  delete off[id];
  set({ ...state, off }, true);
};
export const addRule = (label: string, mode: 'Must' | 'Prefer') => set({ ...state, added: [...state.added, { id: `r${Date.now()}`, label, mode }] }, true);
export const removeRule = (id: string) => set({ ...state, added: state.added.filter((r) => r.id !== id) }, true);

export const saveTemplate = (t: Omit<SlotTemplate, 'id' | 'usedBy'> & { id?: string }) => {
  if (t.id) set({ ...state, templates: state.templates.map((x) => (x.id === t.id ? { ...x, ...t, id: x.id } : x)) }, true);
  else set({ ...state, templates: [...state.templates, { ...t, id: `t${Date.now()}`, usedBy: [] }] });
};
