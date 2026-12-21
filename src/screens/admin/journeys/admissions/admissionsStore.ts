import { useSyncExternalStore } from 'react';
import { ADM_FUNNEL, ADMISSIONS } from '@/data/admin/group.sample';
import { forItem, setProgress } from '@/screens/admin/assign/assignStore';
import { fmtTarget, targetsNow, type TEntry } from '@/screens/admin/targets/targetStore';
import { PROGRAMMES, SEATFILL_ITEM, SEATS_NOW, type TargetLine } from './intakeModel';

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

/** Seats filled per programme: accepted offers today plus every weekly report (simulated confirmations) */
export function filledOf(prog: string, st = state) {
  const base = PROGRAMMES.find((p) => p.prog === prog)?.accepted ?? 0;
  return base + st.weeks.reduce((n, w) => n + (w.gains[prog] ?? 0), 0);
}
/** Offers made per programme: the CRM's offers plus the waiting-list offers sent from the enrolment planning agent */
export function offeredOf(prog: string, st = state) {
  const base = PROGRAMMES.find((p) => p.prog === prog)?.offered ?? 0;
  return base + st.sent.filter((x) => x.prog === prog && x.kind === 'offers').reduce((n, x) => n + x.count, 0);
}
/**
 * Fee paid (seat confirmed): the CRM total (571) split across programmes in proportion to accepted offers, so the
 * programmes add up to the institution total exactly; every weekly confirmation is an accepted offer with the fee paid.
 */
const FEE_PAID_BASE = 571;
const FEE_SPLIT: Record<string, number> = (() => {
  const acc = PROGRAMMES.reduce((n, p) => n + p.accepted, 0);
  const raw = PROGRAMMES.map((p) => ({ prog: p.prog, v: (FEE_PAID_BASE * p.accepted) / acc }));
  const out = Object.fromEntries(raw.map((r) => [r.prog, Math.floor(r.v)]));
  let left = FEE_PAID_BASE - Object.values(out).reduce((a, b) => a + b, 0);
  raw.sort((a, b) => (b.v % 1) - (a.v % 1)).forEach((r) => { if (left-- > 0) out[r.prog] += 1; });
  return out;
})();
export const feePaidOf = (prog: string, st = state) => (FEE_SPLIT[prog] ?? 0) + st.weeks.reduce((n, w) => n + (w.gains[prog] ?? 0), 0);
/** Seats each programme is filling against: the approved 2027-28 lines once the Chairman approves, else this year's seats */
export function seatLines(): TargetLine[] | undefined {
  const lines = forItem(SEATFILL_ITEM)?.data?.lines as TargetLine[] | undefined;
  return lines?.length ? lines : undefined;
}
export const seatTargetOf = (prog: string) => seatLines()?.find((l) => l.prog === prog)?.proposed ?? PROGRAMMES.find((p) => p.prog === prog)?.seats ?? 0;

export type AdmRow = { prog: string; inst: string; seats: number; target: number; applied: number; offered: number; accepted: number; feePaid: number; fill: number; last: number };
/** Every programme's live admissions record: one source for the Admissions pages, Today, the cockpit and KAI home */
export const admissionsRows = (st = state): AdmRow[] =>
  PROGRAMMES.map((p) => {
    const accepted = filledOf(p.prog, st);
    const target = seatTargetOf(p.prog);
    return { prog: p.prog, inst: p.inst, seats: p.seats, target, applied: p.applied, offered: offeredOf(p.prog, st), accepted, feePaid: feePaidOf(p.prog, st), fill: (accepted / target) * 100, last: p.last };
  });
/** Totals = the sum of the programmes (never a separate number); enrolment % = seats filled (accepted offers) / seat target */
export function admissionsTotals(st = state) {
  const rows = admissionsRows(st);
  const sum = (f: (r: AdmRow) => number) => rows.reduce((n, r) => n + f(r), 0);
  const t = { seats: sum((r) => r.target), seatsNow: SEATS_NOW, applied: sum((r) => r.applied), offered: sum((r) => r.offered), accepted: sum((r) => r.accepted), feePaid: sum((r) => r.feePaid) };
  const byInst = (inst: string) => {
    const rs = rows.filter((r) => r.inst === inst);
    const s2 = (f: (r: AdmRow) => number) => rs.reduce((n, r) => n + f(r), 0);
    return { seats: s2((r) => r.target), offered: s2((r) => r.offered), accepted: s2((r) => r.accepted), feePaid: s2((r) => r.feePaid) };
  };
  return { ...t, enrolPct: (t.accepted / t.seats) * 100, acceptance: Math.round((t.accepted / t.offered) * 1000) / 10, simulated: st.weeks.reduce((n, w) => n + Object.values(w.gains).reduce((a, b) => a + b, 0), 0), weeks: st.weeks.length, byInst, rows };
}
/**
 * The group's 2027-28 intake target these programmes sit in ("900 of the 1,580"): the approved figure once the
 * Chairman approves, the proposal while it is with the VC or the Chairman, else this year's approved target.
 */
export function groupIntakeTarget(t: TEntry = targetsNow().intake) {
  const v = t.next ?? (t.status === 'proposed' || t.status === 'withChairman' ? t.proposed ?? t.value : t.value);
  const state2 = t.next != null ? 'approved' : t.status === 'proposed' ? 'proposed, with the VC' : t.status === 'withChairman' ? 'proposed, with the Chairman' : t.status === 'returned' ? 'returned to Admissions' : 'approved';
  return { value: v, label: fmtTarget('intake', v), state: state2 };
}

/*
 * The group sample's admissions funnel and programme rows read these live records, so every existing reader (cockpit,
 * VC and Admissions Today, KAI home, Explore, Priorities) shows the same figures after a weekly report. Enquiries and
 * applications stay the CRM's.
 */
const live = (o: object, props: Record<string, () => number>) =>
  Object.entries(props).forEach(([k, get]) => Object.defineProperty(o, k, { get, enumerable: true, configurable: true }));
live(ADM_FUNNEL, {
  seats: () => admissionsTotals().seats,
  offers: () => admissionsTotals().offered,
  accepted: () => admissionsTotals().accepted,
  feePaid: () => admissionsTotals().feePaid,
  offerAcceptance: () => admissionsTotals().acceptance,
});
(ADMISSIONS as { prog: string }[]).forEach((a) =>
  live(a, {
    offered: () => offeredOf(a.prog),
    accepted: () => filledOf(a.prog),
    fill: () => Math.round((filledOf(a.prog) / (PROGRAMMES.find((p) => p.prog === a.prog)?.seats ?? 1)) * 1000) / 10,
  }),
);
export const filledTotal = (st = state) => PROGRAMMES.reduce((n, p) => n + filledOf(p.prog, st), 0);

/**
 * The weekly report (SIMULATED in the prototype: KAI would read the week's confirmations from the admissions CRM): the
 * usual pace, plus what the sent offers, logged calls and campaigns brought in. Each confirmation moves offers accepted,
 * fee paid and seats filled for its programme, and the seat-fill objective, so the Chairman's cockpit shows it.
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
    // A confirmation is an offer accepted with the fee paid: never more than the offers still open
    const open = Math.max(0, offeredOf(p.prog, { ...state, sent }) - filledOf(p.prog));
    gains[p.prog] = Math.min(room, open, g);
  });
  const next: State = { sent, weeks: [...state.weeks, { n, at: Date.now(), gains, total: 0 }] };
  next.weeks[next.weeks.length - 1].total = filledTotal(next);
  save(next);
  const obj = forItem(SEATFILL_ITEM);
  if (obj) setProgress(obj.id, filledTotal(next), 'admissions', `Week ${n}: ${filledTotal(next)} seats filled (+${Object.values(gains).reduce((a, b) => a + b, 0)} this week)`);
  return gains;
}
