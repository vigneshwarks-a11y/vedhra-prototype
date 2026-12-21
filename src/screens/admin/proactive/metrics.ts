import { ADM_FUNNEL, ADMISSIONS, CAMPUS, INSTX } from '@/data/admin/group.sample';
import { targetDef, targetsNow } from '@/screens/admin/targets/targetStore';
import { forItem } from '@/screens/admin/assign/assignStore';
import { filledTotal } from '@/screens/admin/journeys/admissions/admissionsStore';
import { nirfScoreNow } from '@/screens/admin/rankings/rankingModel';
import { SEATFILL_ITEM, type TargetLine } from '@/screens/admin/journeys/admissions/intakeModel';

/**
 * One source per metric (overall user flow, Rule 3: "same metric reads from one source everywhere"). Homes, KAI
 * insights and notifications read these instead of typing the figure again, so the Chairman's KAI home, his cockpit,
 * Fees and Collections and Rankings always agree.
 * - Group collections: the cockpit's live target figure (targetStore 'collection': collected against amounts due).
 * - NIRF: the Ken42 University estimate in the group data, the same value Rankings shows (score and predicted band).
 * - Seat fill: the admissions funnel the cockpit drills into.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
const C = CAMPUS as any[];
const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((a, x) => a + f(x), 0);
const DAY = 86400000;

/** Group fees collected against amounts due, as the cockpit shows it */
export function groupCollections() {
  const pct = targetDef('collection').now();
  const target = targetsNow().collection.value;
  const overdue = sum(C, (c) => c.fee.overdue);
  // The institution with the most overdue
  const byInst = new Map<string, number>();
  C.forEach((c) => byInst.set(c.inst, (byInst.get(c.inst) ?? 0) + c.fee.overdue));
  const top = [...byInst.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  return {
    pct,
    label: `${pct.toFixed(1)}%`,
    target,
    targetLabel: `${target}%`,
    overdue,
    overdueLabel: `₹${overdue.toFixed(2)} Cr`,
    topInst: top === 'ku' ? 'Ken42 University' : top === 'sod' ? 'School of Design' : 'Ken42 Online',
  };
}

/** NIRF for Ken42 University: the Rankings page's estimate (score) and predicted rank band */
export function nirfKu() {
  // KU's score is the live Rankings figure (verified faculty records raise it): one NIRF number everywhere
  const n = { ...(INSTX as any).ku.nirf, today: nirfScoreNow() };
  const d = (INSTX as any).sod.nirf;
  return {
    score: n.today as number,
    goal: n.goal as number,
    gap: Math.round((n.goal - n.today) * 10) / 10,
    rank: n.predicted as string,
    prevRank: n.prevRank as number,
    framework: n.framework as string,
    goalLabel: n.goalLabel as string,
    /** School of Design in NIRF Architecture */
    design: { score: d.today as number, goal: d.goal as number, gap: Math.round((d.goal - d.today) * 10) / 10, rank: d.predicted as string, goalLabel: d.goalLabel as string },
    /** NIRF data file due date (Rankings · Reports) */
    due: '2027-01-15',
    dueLabel: '15 Jan',
  };
}

/** Days from today to an ISO date (0 when past) */
export const daysUntil = (iso: string) => Math.max(0, Math.ceil((new Date(`${iso}T00:00:00`).getTime() - Date.now()) / DAY));

/**
 * 2027 seats filled (Ken42 University and School of Design programmes): the same base as Admissions → Seat fill. This
 * year's seats until the 2027-28 target is approved, then the approved seats; filled includes the weekly reports.
 */
export function seatFill() {
  const f = ADM_FUNNEL as any;
  const lines = forItem(SEATFILL_ITEM)?.data?.lines as TargetLine[] | undefined;
  const seats: number = lines?.length ? lines.reduce((n, l) => n + l.proposed, 0) : f.seats;
  const accepted: number = filledTotal();
  const pct = (accepted / seats) * 100;
  const behind = (ADMISSIONS as any[]).filter((p) => p.fill < p.last * 0.9).sort((a, b) => a.fill - b.fill);
  return { pct, label: `${Math.round(pct)}%`, accepted, seats, behind: behind.map((p) => p.prog as string) };
}
