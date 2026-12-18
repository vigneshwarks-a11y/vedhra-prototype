import { useSyncExternalStore } from 'react';
import {
  TIER_RANK,
  drives,
  pastDrives,
  profile,
  seedApplications,
  seedInterviews,
  seedOffers,
  seedRequirements,
  type Application,
  type Drive,
  type Interview,
  type Offer,
  type Requirement,
  type ResumeVersion,
  type Tier,
} from '@/data/student/placements.sample';
import type { TailorJob } from '@/data/student/resumeTailor.sample';

/**
 * Placements state for the session (survives route changes, resets on reload). Shared by the dashboard tabs,
 * the drive page, the application page and the proof wizard so every count stays in step.
 */
export type Participation = 'undecided' | 'in' | 'out';
export type CycleReg = { registered: boolean; registeredOn?: string; withdraw?: { reason: string; on: string } };

type State = {
  participation: Participation;
  outReason?: string;
  decidedOn?: string;
  cycles: Record<string, CycleReg>;
  apps: Application[];
  offers: Offer[];
  interviews: Interview[];
  requirements: Requirement[];
};

const initial = (): State => ({
  participation: 'undecided',
  cycles: { early: { registered: true, registeredOn: '20 Aug 2026' }, main: { registered: false }, summer: { registered: false } },
  apps: seedApplications.map((a) => ({ ...a, attachments: [...a.attachments] })),
  offers: seedOffers.map((o) => ({ ...o })),
  interviews: seedInterviews.map((i) => ({ ...i })),
  requirements: seedRequirements.map((r) => ({ ...r })),
});

// Saved in this browser so opting in and applying survive a reload (cleared by Reset demonstration)
const KEY = 'vedhra.student.placements.v1';
let state: State = (() => {
  try {
    const v = localStorage.getItem(KEY);
    if (v) return { ...initial(), ...JSON.parse(v) } as State;
  } catch {
    /* start fresh */
  }
  return initial();
})();
const subs = new Set<() => void>();
const set = (fn: (s: State) => State) => {
  state = fn(state);
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable */
  }
  subs.forEach((f) => f());
};

export const allDrives = [...drives, ...pastDrives];
export const driveById = (id: string) => allDrives.find((d) => d.id === id);
export const appDrive = (a: Application) => driveById(a.driveId)!;

export const placementStore = {
  subscribe(f: () => void) {
    subs.add(f);
    return () => subs.delete(f);
  },
  get: () => state,

  decide(p: Exclude<Participation, 'undecided'>, reason?: string) {
    set((s) => ({
      ...s,
      participation: p,
      outReason: p === 'out' ? reason : undefined,
      decidedOn: 'Wed 2 Dec 2026',
      cycles: { ...s.cycles, main: p === 'in' ? { registered: true, registeredOn: '2 Dec 2026' } : { registered: false } },
    }));
  },
  /** "Change selection": back to the choice screen; the earlier choice stays until a new one is confirmed. */
  reopen() {
    set((s) => ({ ...s, participation: 'undecided' }));
  },

  optInCycle(id: string) {
    set((s) => ({ ...s, cycles: { ...s.cycles, [id]: { registered: true, registeredOn: '2 Dec 2026' } } }));
  },
  requestCycleWithdraw(id: string, reason: string) {
    set((s) => ({ ...s, cycles: { ...s.cycles, [id]: { ...s.cycles[id], withdraw: { reason, on: 'Wed 2 Dec' } } } }));
  },

  apply(driveId: string, resume: ResumeVersion) {
    const id = `app-${driveId}`;
    set((s) => ({
      ...s,
      apps: [
        {
          id,
          driveId,
          at: 0,
          state: 'process',
          status: 'Submitted · awaiting shortlist',
          tone: 'info',
          submittedOn: 'Wed 2 Dec 2026',
          approvedBy: 'Sent to the placement office for routing',
          resumeId: resume.id,
          resumeRevision: resume.revision,
          attachments: [],
          stageNote: 'Your application is with the placement office. They route it to the recruiter after the drive closes.',
        },
        ...s.apps.filter((a) => a.id !== id),
      ],
    }));
    return id;
  },
  requestWithdraw(appId: string, reason: string) {
    set((s) => ({ ...s, apps: s.apps.map((a) => (a.id === appId ? { ...a, withdraw: { reason, on: 'Wed 2 Dec' } } : a)) }));
  },

  bookSlot(interviewId: string, label: string) {
    const [date, time] = label.split(' · ');
    set((s) => ({
      ...s,
      interviews: s.interviews.map((i) => (i.id === interviewId ? { ...i, needsSlot: false, date, time: `${time}–${addMinutes(time, 45)}`, joinNote: `The link opens 15 minutes before, at ${addMinutes(time, -15)} on ${date}.` } : i)),
      apps: s.apps.map((a) => (a.id === s.interviews.find((i) => i.id === interviewId)?.appId ? { ...a, status: `Tech 1 on ${date}`, tone: 'info', stageNote: `Technical interview 1 booked for ${date} at ${time} (video call, 45 minutes).` } : a)),
    }));
  },

  /** Accept: the tier policy releases pending offers at or below this tier and closes in-process drives it freezes. */
  accept(offerId: string) {
    set((s) => {
      const offer = s.offers.find((o) => o.id === offerId)!;
      const rank = TIER_RANK[offer.tier];
      const frozenApp = (a: Application) => a.state === 'process' && TIER_RANK[appDrive(a).tier] <= rank;
      const closedApps = new Set(s.apps.filter(frozenApp).map((a) => a.id));
      return {
        ...s,
        offers: s.offers.map((o) =>
          o.id === offerId
            ? { ...o, state: 'accepted', note: 'Accepted Wed 2 Dec · placement office notified' }
            : o.state === 'pending' && TIER_RANK[o.tier] <= rank
              ? { ...o, state: 'released', note: `Released under the one-offer rule when you accepted ${offer.company}` }
              : o,
        ),
        apps: s.apps.map((a) =>
          a.id === offer.appId
            ? { ...a, state: 'accepted', status: 'Offer accepted', tone: 'success' }
            : closedApps.has(a.id)
              ? { ...a, state: 'closed', status: 'Closed · tier freeze', tone: 'neutral', closedReason: `Closed when you accepted the ${offer.tier} offer from ${offer.company}.` }
              : s.offers.some((o) => o.appId === a.id && o.id !== offerId && o.state === 'pending' && TIER_RANK[o.tier] <= rank)
                ? { ...a, state: 'closed', status: 'Offer released', tone: 'neutral', closedReason: `Released under the one-offer rule when you accepted ${offer.company}.` }
                : a,
        ),
        interviews: s.interviews.map((i) => (closedApps.has(i.appId) && !i.past ? { ...i, cancelled: true } : i)),
      };
    });
  },
  decline(offerId: string, reason: string) {
    set((s) => {
      const offer = s.offers.find((o) => o.id === offerId)!;
      return {
        ...s,
        offers: s.offers.map((o) => (o.id === offerId ? { ...o, state: 'declined', note: `Declined Wed 2 Dec · ${reason}` } : o)),
        apps: s.apps.map((a) => (a.id === offer.appId ? { ...a, state: 'closed', status: 'Offer declined', tone: 'neutral', closedReason: `You declined the offer on Wed 2 Dec (${reason}).` } : a)),
      };
    });
  },
  uploadOffer(o: { company: string; role: string; ctc: number; file: string }) {
    const tier: Tier = o.ctc >= 20 ? 'Super-Dream' : o.ctc >= 12 ? 'Dream' : 'Regular';
    set((s) => ({
      ...s,
      offers: [
        ...s.offers,
        {
          id: `of-up-${s.offers.length}`,
          company: o.company,
          logo: o.company.slice(0, 2),
          role: o.role,
          tier,
          ctc: o.ctc,
          location: 'Off-campus',
          workMode: 'To confirm',
          roleType: 'Full-time',
          received: 'Wed 2 Dec',
          respondBy: 'As per the letter',
          file: o.file,
          industry: 'To confirm',
          alumni: 0,
          eligibility: 'Off-campus',
          joining: 'As per the letter',
          state: 'verifying',
          offCampus: true,
          note: 'Submitted Wed 2 Dec · placement office verifies within 2 working days (by Fri 4 Dec)',
        },
      ],
    }));
  },

  submitProof(reqId: string, proof: NonNullable<Requirement['proof']>) {
    set((s) => ({ ...s, requirements: s.requirements.map((r) => (r.id === reqId ? { ...r, status: 'review', proof } : r)) }));
  },
};

export function usePlacements() {
  return useSyncExternalStore(placementStore.subscribe, placementStore.get);
}

/* ── Derived ── */
export function acceptedTier(s: State): Tier | null {
  const acc = s.offers.filter((o) => o.state === 'accepted');
  if (!acc.length) return null;
  return acc.reduce((t, o) => (TIER_RANK[o.tier] > TIER_RANK[t] ? o.tier : t), acc[0].tier);
}

export type DriveStatus =
  | { kind: 'applied'; app: Application }
  | { kind: 'ineligible'; reason: string; short: string }
  | { kind: 'frozen'; reason: string; short: string }
  | { kind: 'notRegistered'; reason: string; short: string }
  | { kind: 'closed'; reason: string; short: string }
  | { kind: 'eligible' };

export function driveStatus(s: State, d: Drive): DriveStatus {
  const app = s.apps.find((a) => a.driveId === d.id);
  if (app) return { kind: 'applied', app };
  if (d.rule.branches && !d.rule.branches.includes(profile.branch))
    return { kind: 'ineligible', short: 'Not eligible · branch', reason: `${d.company} is open to ${d.rule.branches.join(' and ')} only. You’re in Computer Science (CSE).` };
  if (profile.cgpa < d.rule.cgpa)
    return { kind: 'ineligible', short: 'Not eligible · CGPA', reason: `Your CGPA ${profile.cgpa.toFixed(2)} is below the ${d.rule.cgpa.toFixed(1)} cutoff for this drive.` };
  const t = acceptedTier(s);
  if (t && TIER_RANK[d.tier] <= TIER_RANK[t])
    return { kind: 'frozen', short: 'Frozen · tier rule', reason: t === 'Super-Dream' ? 'You accepted a Super-Dream offer, so you’re frozen for this cycle.' : `You accepted a ${t} offer, so you can apply only to ${t === 'Regular' ? 'Dream and Super-Dream' : 'Super-Dream'} drives.` };
  if (d.daysLeft < 0) return { kind: 'closed', short: 'Closed', reason: `Applications ${d.deadline.toLowerCase()}.` };
  if (!s.cycles[d.cycle]?.registered) return { kind: 'notRegistered', short: 'Opt in to apply', reason: 'You haven’t opted in to this placement cycle.' };
  return { kind: 'eligible' };
}

export function counts(s: State) {
  const inProcess = s.apps.filter((a) => a.state === 'process').length;
  const offersPending = s.offers.filter((o) => o.state === 'pending').length;
  const offerApps = s.apps.filter((a) => a.state === 'offer' || a.state === 'accepted').length;
  const closed = s.apps.filter((a) => a.state === 'closed').length;
  const upcoming = s.interviews.filter((i) => !i.past && !i.cancelled).length;
  const openDrives = drives.filter((d) => d.cycle === 'main' && driveStatus(s, d).kind === 'eligible').length;
  return { inProcess, offersPending, active: inProcess + offersPending, offerApps, closed, all: s.apps.length, upcoming, openDrives };
}

export const stageShort = (stage: string) =>
  stage.replace('Online assessment', 'OA').replace('Technical interview ', 'Tech ').replace('Technical interview', 'Tech').replace('Résumé shortlist', 'Shortlist').replace(' interview', '');

export function addMinutes(hhmm: string, mins: number) {
  const [h, m] = hhmm.split(':').map(Number);
  const t = h * 60 + m + mins;
  return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`;
}

export const lpa = (n: number) => `₹${n % 1 ? n.toFixed(1) : n} LPA`;

/** A drive as a job for the KAI résumé tailor (Career Prep’s ResumeTailor). */
export const driveJob = (d: Drive): TailorJob => ({
  id: `pl-${d.id}`,
  company: d.company,
  role: d.role,
  meta: `${d.location} · ${lpa(d.ctc)} · ${d.deadline}`,
  description: `${d.about} ${d.responsibilities.join('. ')}. Skills: ${d.skills.map((k) => k.name).join(', ')}.`,
});
