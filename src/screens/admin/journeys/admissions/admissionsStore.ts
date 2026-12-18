import { useSyncExternalStore } from 'react';
import { forItem, setProgress } from '@/screens/admin/assign/assignStore';
import { PROGRAMMES, SEATFILL_ITEM, type TargetLine } from './intakeModel';

/**
 * What the Admissions Head sends and assigns from the enrolment planning agent, and the weekly seat-fill reports.
 * Counsellors have no login in this demo: their calls are recorded here, against each named counsellor, under the
 * Admissions Head, who logs the result. Offers and campaigns are a sent log. Saved in this browser (vedhra. key, so
 * Reset demonstration clears it).
 */
export const COUNSELLORS = ['Farah K', 'Arjun S', 'Neha P'];
export type SentKind = 'offers' | 'calls' | 'campaign';
export type Sent = {
  id: string;
  prog: string;
  kind: SentKind;
  label: string;
  count: number;
  /** Counsellor for calls; audience for offers and campaigns */
  to: string;
  at: number;
  status: 'sent' | 'assigned' | 'done';
  /** Calls: offer holders who accepted after the call */
  result?: number;
  /** Week the effect was counted in seat fill */
  counted?: number;
};
export type Week = { n: number; at: number; gains: Record<string, number>; total: number };
type State = { sent: Sent[]; weeks: Week[] };

const KEY = 'vedhra.admissions.journey.v1';
let state: State = load();
const subs = new Set<() => void>();
function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* fresh */
  }
  return { sent: [], weeks: [] };
}
function save(next: State) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* this visit only */
  }
  subs.forEach((f) => f());
}
export const useAdmissionsJourney = () =>
  useSyncExternalStore(
    (f) => (subs.add(f), () => subs.delete(f)),
    () => state,
  );
export const admissionsJourneyNow = () => state;

/** Record what the Admissions Head approved from the agent: offers and a campaign sent, calls split across counsellors */
export function sendPlan(prog: string, plan: { offers: number; calls: number; campaign?: string; scholarships: number }) {
  const at = Date.now();
  const k = `${prog.replace(/[^A-Za-z]/g, '').toLowerCase()}-${at.toString(36)}`;
  const out: Sent[] = [];
  if (plan.offers > 0) out.push({ id: `of-${k}`, prog, kind: 'offers', label: `${plan.offers} offers to waiting applicants, ranked by fit`, count: plan.offers, to: 'Applicants on the waiting list', at, status: 'sent' });
  if (plan.calls > 0) {
    const per = Math.ceil(plan.calls / COUNSELLORS.length);
    COUNSELLORS.forEach((c, i) => {
      const n = Math.min(per, plan.calls - per * i);
      if (n > 0) out.push({ id: `cl-${k}-${i}`, prog, kind: 'calls', label: `Call ${n} offer holders who have not accepted`, count: n, to: c, at, status: 'assigned' });
    });
  }
  if (plan.campaign) out.push({ id: `cp-${k}`, prog, kind: 'campaign', label: `${plan.campaign}${plan.scholarships ? ` with ${plan.scholarships} scholarship seats` : ''}`, count: plan.scholarships, to: 'Applicants and enquiries for the programme', at, status: 'sent' });
  save({ ...state, sent: [...out, ...state.sent] });
  return out;
}
/** A counsellor's calls are done: how many offer holders accepted */
export function logCalls(id: string, accepted: number) {
  save({ ...state, sent: state.sent.map((x) => (x.id === id ? { ...x, status: 'done', result: accepted } : x)) });
}

/** Seats filled per programme: accepted offers today plus every weekly report */
export function filledOf(prog: string, st = state) {
  const base = PROGRAMMES.find((p) => p.prog === prog)?.accepted ?? 0;
  return base + st.weeks.reduce((n, w) => n + (w.gains[prog] ?? 0), 0);
}
export const filledTotal = (st = state) => PROGRAMMES.reduce((n, p) => n + filledOf(p.prog, st), 0);

/**
 * The weekly report (KAI reads the week's confirmations from the admissions CRM): the usual pace, plus what the sent
 * offers, logged calls and campaigns brought in. It moves the seat-fill objective, so the Chairman's cockpit shows it.
 */
export function reportWeek(lines: TargetLine[]) {
  const n = state.weeks.length + 1;
  const gains: Record<string, number> = {};
  const sent = state.sent.map((x) => ({ ...x }));
  PROGRAMMES.forEach((p) => {
    const line = lines.find((l) => l.prog === p.prog);
    const room = Math.max(0, (line?.proposed ?? p.seats) - filledOf(p.prog));
    let g = Math.round(p.seats * 0.012);
    sent
      .filter((x) => x.prog === p.prog && !x.counted && (x.status === 'done' || x.kind !== 'calls'))
      .forEach((x) => {
        g += x.kind === 'offers' ? Math.round(x.count * 0.4) : x.kind === 'calls' ? x.result ?? 0 : 4 + Math.round(x.count * 0.8);
        x.counted = n;
      });
    gains[p.prog] = Math.min(room, g);
  });
  const next: State = { sent, weeks: [...state.weeks, { n, at: Date.now(), gains, total: 0 }] };
  next.weeks[next.weeks.length - 1].total = filledTotal(next);
  save(next);
  const obj = forItem(SEATFILL_ITEM);
  if (obj) setProgress(obj.id, filledTotal(next), 'admissions', `Week ${n}: ${filledTotal(next)} seats filled (+${Object.values(gains).reduce((a, b) => a + b, 0)} this week)`);
  return gains;
}
