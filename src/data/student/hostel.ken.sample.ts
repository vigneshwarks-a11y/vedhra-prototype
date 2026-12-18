/**
 * SAMPLE DATA · Student Hostel (Ken42 Hostel module: My hostel / Gate pass / Requests / Fines and notices).
 * Arjun R · Block C · Room 214 · shared with Rohan M. Today is Wed 2 Dec 2026.
 */
import type { BadgeTone } from '@/components/primitives';

export const allotment = {
  ref: 'HA-26-000214',
  route: 'Direct allotment',
  since: '21 Jul 2026',
  steps: [
    { label: 'Applied', meta: '13 Apr 2026' },
    { label: 'Room allocated', meta: 'Block C · 214' },
    { label: 'Fee paid', meta: 'Paid' },
    { label: 'Checked in', meta: '21 Jul 2026' },
  ],
};

export const room = [
  { label: 'Room', value: 'Block C · 214 · bed B' },
  { label: 'Hostel', value: 'Vedhra Boys’ Hostel' },
  { label: 'Category', value: 'Twin sharing non-AC' },
  { label: 'Roommate', value: 'Rohan M · B.Tech ECE' },
  { label: 'Warden', value: 'Mr. Prakash · ext 214' },
  { label: 'Curfew', value: '23:00' },
];

export const fee = [
  { label: 'Hostel fee and deposit', value: '₹1,25,000' },
  { label: 'Paid', value: '₹1,25,000' },
  { label: 'Balance', value: '₹0' },
  { label: 'Pay by', value: '—' },
];

export const hostelDocs = ['Anti-ragging undertaking', 'Guardian ID', 'Hostel agreement', 'Local guardian', 'Medical fitness', 'Photos'];

export type PassType = 'Day outpass' | 'Night out' | 'Home leave';
export type GuardianState = 'ok' | 'na' | 'waiting';
export type PassStatus = 'pending' | 'approved' | 'completed' | 'expired';
export type GatePass = { id: string; type: PassType; place: string; reason: string; from: string; to: string; guardian: GuardianState; status: PassStatus };

export const GUARDIAN: Record<GuardianState, { label: string; tone: BadgeTone }> = {
  ok: { label: 'Guardian OK', tone: 'success' },
  na: { label: 'Not needed', tone: 'neutral' },
  waiting: { label: 'Waiting', tone: 'warning' },
};
export const PASS_STATUS: Record<PassStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: 'Pending', tone: 'warning' },
  approved: { label: 'Approved', tone: 'info' },
  completed: { label: 'Completed', tone: 'success' },
  expired: { label: 'Expired', tone: 'neutral' },
};

export const gatePassSeed: GatePass[] = [
  { id: 'GP-83', type: 'Night out', place: 'Lonavala · class trip', reason: 'Batch trip before the end-sems', from: '28 Nov 2026, 17:00', to: '29 Nov 2026, 20:00', guardian: 'ok', status: 'expired' },
  { id: 'GP-82', type: 'Day outpass', place: 'City centre', reason: 'Parts for the DBMS lab project', from: '24 Nov 2026, 10:00', to: '24 Nov 2026, 19:00', guardian: 'na', status: 'completed' },
  { id: 'GP-81', type: 'Home leave', place: 'Home, Nashik', reason: 'Diwali with family', from: '6 Nov 2026, 07:30', to: '10 Nov 2026, 19:30', guardian: 'ok', status: 'completed' },
];

export type ReqType = 'Room change' | 'Maintenance' | 'Mess' | 'Other';
export type ReqStatus = 'waiting' | 'progress' | 'done';
export type HostelReq = { id: string; type: ReqType; detail: string; status: ReqStatus; withWhom: string; raised: string };

export const REQ_STATUS: Record<ReqStatus, { label: string; tone: BadgeTone }> = {
  waiting: { label: 'Waiting for approval', tone: 'warning' },
  progress: { label: 'In progress', tone: 'info' },
  done: { label: 'Done', tone: 'success' },
};

export const REQ_OWNER: Record<ReqType, string> = { 'Room change': 'Chief warden', Maintenance: 'Maintenance desk', Mess: 'Mess committee', Other: 'Warden' };

export const hostelReqSeed: HostelReq[] = [
  { id: 'HSR-19', type: 'Maintenance', detail: 'Wi-Fi in C-wing drops every evening after 21:00', status: 'waiting', withWhom: 'Maintenance desk', raised: '30 Nov 2026' },
  { id: 'HSR-18', type: 'Room change', detail: 'Bed next to the corridor door; late-night noise during exams', status: 'done', withWhom: '—', raised: '27 Jul 2026' },
];
