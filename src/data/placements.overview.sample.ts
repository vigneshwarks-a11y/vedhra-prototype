/** Faculty Placements · Overview SAMPLE data (alerts, sessions, guidance trend, offers). Mentee counts come from MENTEES. */
import type { IconName } from '@/components/Icon';
import { MENTEES, type Mentee, type MenteeStatus } from './placements.sample';

export type PlacementAlert = { id: string; title: string; meta: string; tone: 'danger' | 'warning' | 'info'; detail: string; to: string };

export const PLACEMENT_ALERTS: PlacementAlert[] = [
  {
    id: 'a1',
    title: 'Vikram Reddy is not registered',
    meta: 'Closes 20 Dec',
    tone: 'danger',
    detail: 'Season registration closes on 20 Dec. Unregistered students can’t apply to any drive.',
    to: '/placements/mentees?filter=not-registered',
  },
  {
    id: 'a2',
    title: 'Arjun Nair below the Zoho cutoff',
    meta: 'CGPA 6.8 of 7.0',
    tone: 'warning',
    detail: 'Zoho asks for a 7.0 CGPA. Arjun is at 6.8 after semester 5, so he is held back from that drive.',
    to: '/placements/mentees?open=m4',
  },
  {
    id: 'a3',
    title: 'Nisha Thomas on hold',
    meta: 'Offer declined',
    tone: 'info',
    detail: 'Nisha declined an accepted offer, so the placement office froze her applications for 30 days.',
    to: '/placements/mentees?open=m9',
  },
];

export type WaitingTile = { id: string; label: string; count: number; icon: IconName; to: string };

export const WAITING_TILES: WaitingTile[] = [
  { id: 'requests', label: 'Mentor requests', count: 2, icon: 'user', to: '/placements/guidance' },
  { id: 'asked', label: 'Sessions asked for', count: 3, icon: 'message', to: '/placements/guidance' },
  { id: 'logs', label: 'Weekly logs to review', count: 6, icon: 'task', to: '/placements/internships' },
  { id: 'marks', label: 'Marks to enter', count: 4, icon: 'exam', to: '/placements/grades' },
];

/** Guidance sessions held per week, last 8 weeks. */
export const GUIDANCE_WEEKLY: { week: string; sessions: number }[] = [
  { week: '21 Oct', sessions: 2 },
  { week: '28 Oct', sessions: 3 },
  { week: '4 Nov', sessions: 1 },
  { week: '11 Nov', sessions: 4 },
  { week: '18 Nov', sessions: 3 },
  { week: '25 Nov', sessions: 5 },
  { week: '2 Dec', sessions: 2 },
  { week: '9 Dec', sessions: 4 },
];

export const OFFERS_BY_TIER: { tier: 'Dream' | 'Core' | 'Mass'; count: number; range: string }[] = [
  { tier: 'Dream', count: 1, range: '₹12 L+' },
  { tier: 'Core', count: 2, range: '₹6–12 L' },
  { tier: 'Mass', count: 1, range: 'Below ₹6 L' },
];

export type MentorSession = { id: string; menteeId: string; topic: string; day: string; time: string; mode: 'Cabin 12' | 'Online' };

export const NEXT_SESSIONS: MentorSession[] = [
  { id: 's1', menteeId: 'm4', topic: 'Resume review', day: 'Thu 17 Dec', time: '15:00', mode: 'Cabin 12' },
  { id: 's2', menteeId: 'm3', topic: 'Mock interview · Bosch', day: 'Fri 18 Dec', time: '11:00', mode: 'Online' },
  { id: 's3', menteeId: 'm11', topic: 'Choosing drives', day: 'Mon 21 Dec', time: '14:00', mode: 'Cabin 12' },
];

export const STATUS_TONE: Record<MenteeStatus, string> = {
  placed: 'var(--status-success, #1f8a4c)',
  interviewing: 'var(--brand-600, #173b9b)',
  searching: 'var(--status-warning, #b7791f)',
  'not-eligible': 'var(--status-danger, #c0392b)',
  'not-registered': 'var(--neutral-400, #9aa3b2)',
  'on-hold': 'var(--neutral-700, #3f4654)',
};

export const isInterning = (m: Mentee) => m.internship?.state === 'on-track' || m.internship?.state === 'log-overdue';

/** Applied, shortlisted, interviews, offers summed across mentees. */
export const seasonFunnel = () => {
  const t = MENTEES.reduce<[number, number, number, number]>((a, m) => [a[0] + m.apps[0], a[1] + m.apps[1], a[2] + m.apps[2], a[3] + m.apps[3]], [0, 0, 0, 0]);
  return [
    { label: 'Applications', value: t[0] },
    { label: 'Shortlisted', value: t[1] },
    { label: 'Interviews', value: t[2] },
    { label: 'Offers', value: t[3] },
  ];
};

export const READINESS_BANDS = [
  { label: '<50', min: 0, max: 49 },
  { label: '50–69', min: 50, max: 69 },
  { label: '70–84', min: 70, max: 84 },
  { label: '85+', min: 85, max: 100 },
];
