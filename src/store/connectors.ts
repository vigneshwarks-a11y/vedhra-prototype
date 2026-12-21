import { useSyncExternalStore } from 'react';

/** Google email connector (kept in memory, simulated: no real sign-in or network calls). The admin sets it up once for the college; each person then connects their own college mailbox. */
export type PortalKey = 'faculty' | 'student' | 'admin';
export type Permissions = { readInbox: boolean; draftReplies: boolean; sendMail: boolean };
export type Workspace = { status: 'off' | 'on'; domain: string; permissions: Permissions; audiences: { faculty: boolean; students: boolean; admin: boolean }; setupBy: string; setupAt: string };
export type KaiUse = { inboxInBrief: boolean; draftReplies: boolean; sendOnMyBehalf: boolean };
export type Personal = { connected: boolean; email: string; kaiUse: KaiUse; connectedAt: string };
type State = { workspace: Workspace; personal: Record<PortalKey, Personal> };

export const SAMPLE_EMAIL: Record<PortalKey, string> = { faculty: 'mallika.k@ken42.edu.in', student: 'arjun.r@ken42.edu.in', admin: 'registrar.office@ken42.edu.in' };
/** Sample counts for the admin overview */
export const CONNECTED_COUNTS: Record<PortalKey, { done: number; total: number; label: string }> = {
  faculty: { done: 214, total: 380, label: 'faculty' },
  student: { done: 1240, total: 5200, label: 'students' },
  admin: { done: 9, total: 14, label: 'admin staff' },
};
export const TODAY_LABEL = '17 Dec 2026';

const blankPersonal = (p: PortalKey): Personal => ({ connected: false, email: SAMPLE_EMAIL[p], kaiUse: { inboxInBrief: true, draftReplies: true, sendOnMyBehalf: false }, connectedAt: '' });
const initial = (): State => ({
  workspace: { status: 'off', domain: 'ken42.edu.in', permissions: { readInbox: true, draftReplies: true, sendMail: false }, audiences: { faculty: true, students: true, admin: true }, setupBy: '', setupAt: '' },
  personal: { faculty: blankPersonal('faculty'), student: blankPersonal('student'), admin: blankPersonal('admin') },
});

// Saved in the browser so a setup made in the admin portal carries over to the faculty and student portals
const KEY = 'vedhra.connectors.v1';
const load = (): State => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...initial(), ...JSON.parse(raw) };
  } catch {
    /* storage unavailable */
  }
  return initial();
};
let state: State = load();
const subs = new Set<() => void>();
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
const set = (next: State) => {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable */
  }
  subs.forEach((f) => f());
};
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key !== KEY) return;
    state = load();
    subs.forEach((f) => f());
  });
export const useConnectors = () => useSyncExternalStore(subscribe, () => state);
/** Current state outside React (Today KPIs) */
export const connectorsNow = () => state;

/** Audience flags are named faculty / students / admin; portals are faculty / student / admin */
export const audienceKey = (p: PortalKey) => (p === 'student' ? 'students' : p);
export const allowedFor = (st: State, p: PortalKey) => st.workspace.status === 'on' && st.workspace.audiences[audienceKey(p)];

export function saveWorkspace(w: Omit<Workspace, 'status' | 'setupBy' | 'setupAt'>) {
  set({ ...state, workspace: { ...w, status: 'on', setupBy: 'Dr. Kavitha Iyer', setupAt: TODAY_LABEL } });
}
export function turnOffWorkspace() {
  set({
    ...state,
    workspace: { ...state.workspace, status: 'off' },
    personal: { faculty: { ...state.personal.faculty, connected: false }, student: { ...state.personal.student, connected: false }, admin: { ...state.personal.admin, connected: false } },
  });
}
export function connectMailbox(p: PortalKey) {
  const w = state.workspace.permissions;
  const kaiUse: KaiUse = { inboxInBrief: w.readInbox, draftReplies: w.draftReplies, sendOnMyBehalf: false };
  set({ ...state, personal: { ...state.personal, [p]: { ...state.personal[p], connected: true, connectedAt: TODAY_LABEL, kaiUse } } });
}
export function disconnectMailbox(p: PortalKey) {
  set({ ...state, personal: { ...state.personal, [p]: { ...state.personal[p], connected: false } } });
}
export function setKaiUse(p: PortalKey, patch: Partial<KaiUse>) {
  set({ ...state, personal: { ...state.personal, [p]: { ...state.personal[p], kaiUse: { ...state.personal[p].kaiUse, ...patch } } } });
}
