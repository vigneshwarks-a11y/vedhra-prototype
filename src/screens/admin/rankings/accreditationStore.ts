import { useSyncExternalStore } from 'react';

/**
 * Accreditation work that outlives a tab: evidence uploads, action plans and report versions (prototype; saved in
 * this browser). Modelled on the KenAccredit prototype: upload proof per item → IQAC approves → the report is built
 * from approved answers → draft download → head of institution signs a version off → download the signed-off
 * report and supporting files → upload on the NAAC / NIRF portal and record it here (Vedhra never submits for you).
 */
export type Upload = { name: string; size: number; by: string; at: number };
export type EvidenceState = { files: Upload[]; approved: boolean };

export type ActionStatus = 'On track' | 'Behind' | 'Done';
export type ActionUpdate = { who: string; at: number; text: string };
export type PlanAction = {
  id: string;
  fw: 'NAAC' | 'NIRF';
  area: string;
  title: string;
  owner: string;
  due: string;
  steps: { text: string; done: boolean }[];
  updates: ActionUpdate[];
  dept: boolean;
  /** Ranking programme (journey 3): the Tasks item the VC sent to the owner for this action */
  taskId?: string;
};

export type ReportVersion = { v: number; at: number; by: string; signedBy?: string; signedAt?: number };
export type ReportState = { versions: ReportVersion[]; sentForSignOff: boolean; submitted?: { date: string; ref: string; by: string } };

type State = { evidence: Record<string, EvidenceState>; actions: PlanAction[]; reports: Record<string, ReportState> };

const DAY = 86400000;
const now = Date.now();
const SEED_ACTIONS: PlanAction[] = [
  {
    id: 'a1',
    fw: 'NAAC',
    area: 'Criterion 3 · Research',
    title: 'Raise papers in UGC-CARE and Scopus journals',
    owner: 'Prof. Farhan Qureshi · Dean of Research',
    due: '28 Feb 2027',
    dept: true,
    steps: [
      { text: 'Link 212 faculty papers to Scopus author IDs', done: true },
      { text: 'Pay article fees for 12 accepted papers from the research fund', done: true },
      { text: 'Run two writing workshops for early-career faculty', done: false },
      { text: 'Upload first pages of every paper as proof for 3.3.1', done: false },
    ],
    updates: [{ who: 'Prof. Farhan Qureshi', at: now - 2 * DAY, text: '174 of 212 papers linked. 38 left, authors emailed.' }],
  },
  {
    id: 'a2',
    fw: 'NAAC',
    area: 'Criterion 3 · Collaboration',
    title: 'Show activity under every MoU',
    owner: 'IQAC (Dean of Academics) · Prof. Kavya N.',
    due: '15 Jan 2027',
    dept: false,
    steps: [
      { text: 'List the 14 active MoUs and their contact person', done: true },
      { text: 'Collect one activity report per MoU (visit, project, internship)', done: false },
      { text: 'Upload signed MoUs and activity reports for 3.5.1', done: false },
    ],
    updates: [{ who: 'Prof. Kavya N.', at: now - 6 * DAY, text: '5 of 14 activity reports received. Peer team flagged this in 2021.' }],
  },
  {
    id: 'a3',
    fw: 'NIRF',
    area: 'Perception',
    title: 'Run the alumni and employer survey',
    owner: 'Ms. Nandini Shetty · Placement Head',
    due: '20 Jan 2027',
    dept: false,
    steps: [
      { text: 'Approve the 10-question survey', done: true },
      { text: 'Send to 4,200 alumni and 180 employers', done: false },
      { text: 'Chase non-responders twice', done: false },
    ],
    updates: [],
  },
  {
    id: 'a4',
    fw: 'NAAC',
    area: 'Criterion 2 · Teaching',
    title: 'Close the gap in teacher qualifications (2.4.2)',
    owner: 'Dr. Suresh Rao · HOD, Computing',
    due: '21 Nov 2026',
    dept: true,
    steps: [
      { text: 'Collect PhD certificates from 18 faculty', done: true },
      { text: 'Verify NET / SET certificates', done: false },
    ],
    updates: [{ who: 'Dr. Suresh Rao', at: now - 9 * DAY, text: '6 certificates still missing.' }],
  },
  {
    id: 'a5',
    fw: 'NIRF',
    area: 'Teaching, learning and resources',
    title: 'Fix the student count before the data window',
    owner: 'Registrar office',
    due: '10 Jan 2027',
    dept: false,
    steps: [
      { text: 'Match the portal count (2,265) with the AISHE return (2,198)', done: false },
      { text: 'Get the corrected count signed by the Registrar', done: false },
    ],
    updates: [],
  },
  // Ranking programme (journey 3): NIRF evidence the VC requests from each owner
  {
    id: 'n1',
    fw: 'NIRF',
    area: 'Research and professional practice',
    title: 'Link 38 Scopus papers to author IDs and file grant proof',
    owner: 'Prof. Farhan Qureshi · Dean of Research',
    due: '15 Jan 2027',
    dept: true,
    steps: [
      { text: 'Export the 38 unlinked papers by department', done: true },
      { text: 'Collect Scopus author IDs from 9 faculty', done: false },
      { text: 'Upload the linked list and grant sanction letters', done: false },
    ],
    updates: [],
  },
  {
    id: 'n2',
    fw: 'NIRF',
    area: 'Graduation outcomes',
    title: 'Median salary and higher-studies proof from placement records',
    owner: 'Ms. Nandini Shetty · Placement Head',
    due: '20 Jan 2027',
    dept: false,
    steps: [
      { text: 'Pull the 61 offers with no salary recorded', done: false },
      { text: 'Collect offer letters from those students', done: false },
      { text: 'Tag higher-study exits and compute the median per programme', done: false },
    ],
    updates: [],
  },
  {
    id: 'n3',
    fw: 'NIRF',
    area: 'Outreach and inclusivity',
    title: 'Sustainability and accessibility evidence',
    owner: 'IQAC (Dean of Academics)',
    due: '25 Jan 2027',
    dept: false,
    steps: [
      { text: 'Facilities audit: ramps, lifts, accessible toilets', done: false },
      { text: 'Energy and waste figures for 2025-26', done: false },
      { text: 'Upload 12 proof items', done: false },
    ],
    updates: [],
  },
];

const KEY = 'vedhra.admin.accreditation.v1';
/** Saved plans from before the ranking programme get its new actions and today's owner names */
const RENAME: [RegExp, string][] = [
  [/Dr\. Meera Nair · Dean, Research/, 'Prof. Farhan Qureshi · Dean of Research'],
  [/^Prof\. Kavya N\. · IQAC$/, 'IQAC (Dean of Academics) · Prof. Kavya N.'],
  [/^Placement cell$/, 'Ms. Nandini Shetty · Placement Head'],
];
function upgrade(st: State): State {
  const have = new Set(st.actions.map((a) => a.id));
  const actions = [...st.actions, ...SEED_ACTIONS.filter((a) => !have.has(a.id))].map((a) => ({ ...a, owner: RENAME.reduce((o, [re, to]) => o.replace(re, to), a.owner) }));
  return { ...st, actions };
}
let state: State = (() => {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return upgrade(JSON.parse(raw) as State);
  } catch {
    /* fresh */
  }
  return { evidence: {}, actions: SEED_ACTIONS, reports: { ssr: { versions: [{ v: 1, at: now - 4 * DAY, by: 'Prof. Kavya N.' }], sentForSignOff: false } } };
})();
const listeners = new Set<() => void>();
function commit(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* this visit only */
  }
  listeners.forEach((l) => l());
}
export function useAccreditation() {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => {
        listeners.delete(l);
      };
    },
    () => state,
  );
}

/* evidence */
export function addUploads(id: string, files: FileList, by: string) {
  const prev = state.evidence[id] ?? { files: [], approved: false };
  const add = [...files].map((f) => ({ name: f.name, size: f.size, by, at: Date.now() }));
  commit({ ...state, evidence: { ...state.evidence, [id]: { files: [...prev.files, ...add], approved: false } } });
}
export function approveUploads(id: string) {
  const prev = state.evidence[id];
  if (prev) commit({ ...state, evidence: { ...state.evidence, [id]: { ...prev, approved: true } } });
}

/* action plans */
export function toggleStep(id: string, i: number) {
  commit({ ...state, actions: state.actions.map((a) => (a.id === id ? { ...a, steps: a.steps.map((s, j) => (j === i ? { ...s, done: !s.done } : s)) } : a)) });
}
export function addUpdate(id: string, who: string, text: string) {
  commit({ ...state, actions: state.actions.map((a) => (a.id === id ? { ...a, updates: [{ who, at: Date.now(), text }, ...a.updates] } : a)) });
}
export function addAction(a: Omit<PlanAction, 'id' | 'updates'>) {
  commit({ ...state, actions: [...state.actions, { ...a, id: `a${Date.now()}`, updates: [] }] });
}
/** Ranking programme: the action went to its owner as a task in Tasks */
export function linkTask(id: string, taskId: string) {
  commit({ ...state, actions: state.actions.map((a) => (a.id === id ? { ...a, taskId } : a)) });
}
export const accreditationNow = () => state;
export const progressOf = (a: PlanAction) => (a.steps.length ? a.steps.filter((s) => s.done).length / a.steps.length : 0);
export const statusOf = (a: PlanAction): ActionStatus => {
  const p = progressOf(a);
  if (p === 1) return 'Done';
  const due = Date.parse(a.due);
  return !Number.isNaN(due) && due < Date.now() + 7 * DAY && p < 0.75 ? 'Behind' : 'On track';
};

/* reports */
const rep = (id: string): ReportState => state.reports[id] ?? { versions: [], sentForSignOff: false };
function setRep(id: string, r: ReportState) {
  commit({ ...state, reports: { ...state.reports, [id]: r } });
}
export function saveVersion(id: string, by: string) {
  const r = rep(id);
  setRep(id, { ...r, versions: [...r.versions, { v: r.versions.length + 1, at: Date.now(), by }] });
}
export function sendForSignOff(id: string) {
  const r = rep(id);
  setRep(id, { ...r, sentForSignOff: true });
}
export function signOff(id: string, by: string) {
  const r = rep(id);
  const versions = r.versions.length ? r.versions : [{ v: 1, at: Date.now(), by }];
  const last = versions[versions.length - 1];
  setRep(id, { ...r, sentForSignOff: false, versions: [...versions.slice(0, -1), { ...last, signedBy: by, signedAt: Date.now() }] });
}
export function recordSubmission(id: string, date: string, ref: string, by: string) {
  setRep(id, { ...rep(id), submitted: { date, ref, by } });
}
export const reportOf = rep;
