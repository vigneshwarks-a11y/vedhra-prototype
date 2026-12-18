/* eslint-disable @typescript-eslint/no-explicit-any */
import { ADMISSIONS } from '@/data/admin/group.sample';

/**
 * The 2027 intake by programme (Admissions Head row of the overall user flow). One source for the Admissions pages,
 * the intake target sent for approval and the seat-fill objective: the programmes are the group's ADMISSIONS sample
 * (the same rows Admissions intelligence shows). Pure: no store, so targetStore can import it.
 */
export type ProgRow = { prog: string; inst: string; seats: number; applied: number; offered: number; accepted: number; fill: number; last: number };
export const PROGRAMMES: ProgRow[] = (ADMISSIONS as any[]).map((a) => ({ prog: a.prog, inst: a.inst, seats: a.seats, applied: a.applied, offered: a.offered, accepted: a.accepted, fill: a.fill, last: a.last }));
export const progByName = (p: string) => PROGRAMMES.find((x) => x.prog === p);

/** KAI's intake forecast for a programme on the current pace: offers still open convert at 30%, waiting applications at 0.5% */
export const forecastOf = (p: ProgRow) => Math.round(p.accepted + (p.offered - p.accepted) * 0.3 + (p.applied - p.offered) * 0.005);
/** Seats the programme could take next year: rooms, labs and faculty. B.Tech CS can add 60 seats at Pune (Rubina's case). */
export const capacityOf = (p: ProgRow) => (p.prog === 'B.Tech Computer Science' ? p.seats + 60 : p.seats);
/** Behind: filling more than 5 points slower than last year, and KAI forecasts empty seats */
export const isBehind = (p: ProgRow) => p.fill < p.last - 5 && forecastOf(p) < p.seats;

export type TargetLine = { prog: string; seats: number; forecast: number; capacity: number; proposed: number };
/** KAI's suggested target per programme: the capacity where demand is above it, otherwise this year's seats */
export const defaultProposal = (): TargetLine[] =>
  PROGRAMMES.map((p) => ({ prog: p.prog, seats: p.seats, forecast: forecastOf(p), capacity: capacityOf(p), proposed: forecastOf(p) > p.seats ? capacityOf(p) : p.seats }));
export const SEATS_NOW = PROGRAMMES.reduce((n, p) => n + p.seats, 0);
export const ACCEPTED_NOW = PROGRAMMES.reduce((n, p) => n + p.accepted, 0);
/** The group's intake target moves by the change in these programmes' seats (other institutions unchanged) */
export const groupTargetFor = (lines: TargetLine[], approvedGroup: number) => approvedGroup + lines.reduce((n, l) => n + l.proposed, 0) - SEATS_NOW;

/** Shared work model ids for the intake journey */
export const INTAKE_VC_ITEM = 'intake-target-27';
export const INTAKE_CHAIR_ITEM = 'intake-target-27-chair';
export const SEATFILL_ITEM = 'intake-seatfill-27';
export const INTAKE_TOPIC = 'Intake 2027-28';
