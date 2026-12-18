import { useSyncExternalStore } from 'react';
import { assign, assignmentsNow, decisionOf, sendUp, setProgress, type Assignment, type Metric } from '@/screens/admin/assign/assignStore';
import { GROUP_AT_RISK, RETENTION_NOW, markDepts, markPlan, syncRetention } from '@/data/shared/retentionJourney';

/**
 * Plan with KAI (VC row of the overall flow): KAI turns an objective the Chairman sent into a plan by school, the VC
 * edits it, approves within the ₹ limit or sends it to the Chairman, then assigns each action as a shared item with an
 * owner, due date and outcome metric. Drafts and their state are kept here; the work itself lives in assignStore.
 */
export type PlanRow = {
  id: string;
  school: string;
  action: string;
  /** Holder key in the shared model ('dean', 'dept', 'dept:mech', 'finance', 'ext:onl' …) */
  owner: string;
  /** ₹ lakh */
  cost: number;
  /** Predicted impact, in the objective's unit */
  impact: number;
  milestones: string;
  /** Working days from approval to the first milestone */
  dueDays: number;
  /** The plan's lead: gets the `plan` item; the others get `action` items under it */
  lead?: boolean;
  /** Students at risk in this school (retention only) */
  atRisk?: number;
};
export type PlanDraft = { rows: PlanRow[]; status: 'draft' | 'approved' | 'sent' | 'assigned'; at: number; approvedBy?: string; planItemId?: string; assigned?: string[] };

const KEY = 'vedhra.journey.plans.v1';
let state: Record<string, PlanDraft> = (() => {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? '{}');
  } catch {
    return {};
  }
})();
const subs = new Set<() => void>();
function save(next: Record<string, PlanDraft>) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* memory only */
  }
  subs.forEach((f) => f());
}
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      try {
        state = JSON.parse(e.newValue ?? '{}');
      } catch {
        state = {};
      }
      subs.forEach((f) => f());
    }
  });
export const usePlans = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state);

export const isRetention = (a: Assignment) => (a.data as { journey?: string } | undefined)?.journey === 'retention-objective' || /retention/i.test(a.title);

/** KAI's plan by school for an objective: retention has its own; anything else gets a plan from its subject */
export function kaiPlanFor(a: Assignment): PlanRow[] {
  const m = a.metric;
  if (isRetention(a)) {
    return [
      { id: 'dean', school: 'All schools (Dean of Academics)', action: 'Run the early-warning review weekly with the HODs; hold remedial slots in every timetable', owner: 'dean', cost: 1.5, impact: 0.2, milestones: 'Weekly review from 8 Jan; remedial slots in the even-semester timetable', dueDays: 5, lead: true },
      { id: 'computing', school: 'School of Computing', action: 'Mentoring and remedial sessions for 38 at-risk students', owner: 'dept', cost: 4.2, impact: 0.4, milestones: 'Mentors and slots assigned by 8 Jan; every student above 75% attendance by 20 Jan', dueDays: 5, atRisk: 38 },
      { id: 'engineering', school: 'School of Engineering', action: 'Remedial maths and peer tutors for 29 students who failed mid-semester papers', owner: 'dept:mech', cost: 3.6, impact: 0.3, milestones: 'Peer tutors named by 10 Jan; re-test pass rate 80%', dueDays: 7, atRisk: 29 },
      { id: 'business', school: 'School of Business', action: 'Instalment talks and mentoring for 24 students under fee stress', owner: 'dept:mgmt', cost: 2.8, impact: 0.3, milestones: 'Every student met by 15 Jan; no withdrawal for fees', dueDays: 7, atRisk: 24 },
      { id: 'design', school: 'School of Design', action: 'Studio mentors for 22 students with studio absences', owner: 'dept:prod', cost: 2.4, impact: 0.2, milestones: 'Studio mentors in place by 12 Jan', dueDays: 6, atRisk: 22 },
      { id: 'online', school: 'Ken42 Online', action: 'Re-engagement calls for 29 learners with no LMS activity for 10 or more days', owner: 'ext:onl', cost: 3.5, impact: 0.4, milestones: 'Every learner called within 48 hours; weekly LMS goals', dueDays: 3, atRisk: 29 },
      { id: 'finance', school: 'Accounts (all schools)', action: 'Instalment plans for students in fee stress flagged by KAI', owner: 'finance', cost: 1.0, impact: 0.1, milestones: 'Instalment rules agreed by 10 Jan', dueDays: 5 },
    ];
  }
  const gap = m ? Math.abs(m.target - m.current) : 1;
  const share = (f: number) => Math.round(gap * f * 10) / 10;
  const t = a.title.toLowerCase();
  if (/collect|fee/.test(t))
    return [
      { id: 'finance', school: 'Accounts (all institutions)', action: 'Instalment plans and a 30-60-90 day follow-up for every overdue account', owner: 'finance', cost: 3, impact: share(0.4), milestones: 'Follow-up running in every campus by 15 Jan', dueDays: 5, lead: true },
      { id: 'computing', school: 'School of Computing', action: 'HOD and mentors talk to students two instalments behind', owner: 'dept', cost: 0.5, impact: share(0.15), milestones: 'All students contacted by 20 Jan', dueDays: 7 },
      { id: 'business', school: 'School of Business', action: 'Mentor check-ins for students in fee stress', owner: 'dept:mgmt', cost: 0.5, impact: share(0.15), milestones: 'All students contacted by 20 Jan', dueDays: 7 },
      { id: 'online', school: 'Ken42 Online', action: 'Success coaches call learners behind on fees', owner: 'ext:onl', cost: 4, impact: share(0.3), milestones: 'Calls within a week of a missed instalment', dueDays: 5 },
    ];
  if (/place/.test(t))
    return [
      { id: 'placement', school: 'Placement cell (all schools)', action: 'Readiness score for every final-year student; coach those below 60', owner: 'placement', cost: 6, impact: share(0.5), milestones: 'Readiness scored by 15 Jan; every student below 60 coached by March', dueDays: 5, lead: true },
      { id: 'computing', school: 'School of Computing', action: 'Interview practice and project showcases in the final semester', owner: 'dept', cost: 2, impact: share(0.25), milestones: 'Mock interviews for every final-year student by 31 Jan', dueDays: 10 },
      { id: 'dean', school: 'All schools (Dean of Academics)', action: 'Industry electives and internships counted for credit', owner: 'dean', cost: 1.5, impact: share(0.25), milestones: 'Academic Council approval in February', dueDays: 15 },
    ];
  if (/nirf|rank/.test(t))
    return [
      { id: 'research', school: 'Research (all schools)', action: 'Close the publications and grants gap: 300 Scopus-linked papers a year', owner: 'research', cost: 150, impact: share(0.45), milestones: 'Incentive scheme live by April', dueDays: 10, lead: true },
      { id: 'dean', school: 'All schools (Dean of Academics, with IQAC)', action: 'Upload missing evidence for teaching, learning and resources; hire PhD faculty', owner: 'dean', cost: 20, impact: share(0.3), milestones: 'All five evidence gaps closed by January', dueDays: 7 },
      { id: 'placement', school: 'Placement cell', action: 'Graduation outcomes: placements and higher studies evidence', owner: 'placement', cost: 15, impact: share(0.25), milestones: 'Placement data verified by February', dueDays: 10 },
    ];
  return [
    { id: 'dean', school: 'All schools (Dean of Academics)', action: `Lead the work on: ${a.title}`, owner: 'dean', cost: 3, impact: share(0.4), milestones: 'Plan running in every school within a month', dueDays: 7, lead: true },
    { id: 'admissions', school: 'Admissions office', action: 'Programme-level targets and weekly tracking', owner: 'admissions', cost: 4, impact: share(0.3), milestones: 'Targets agreed by 15 Jan', dueDays: 7 },
    { id: 'finance', school: 'Accounts', action: 'Budget for the plan in FY 2027-28', owner: 'finance', cost: 0.5, impact: share(0.3), milestones: 'In the FY 2027-28 draft', dueDays: 10 },
  ];
}

export function draftFor(a: Assignment, st = state): PlanDraft {
  return st[a.id] ?? { rows: kaiPlanFor(a), status: 'draft', at: Date.now() };
}
export const setRows = (a: Assignment, rows: PlanRow[]) => save({ ...state, [a.id]: { ...draftFor(a), rows, status: 'draft' } });
export const totalCost = (rows: PlanRow[]) => Math.round(rows.reduce((n, r) => n + (+r.cost || 0), 0) * 10) / 10;
export const totalImpact = (rows: PlanRow[]) => Math.round(rows.reduce((n, r) => n + (+r.impact || 0), 0) * 10) / 10;
const r1 = (x: number) => Math.round(x * 10) / 10;
/** Where KAI predicts the metric ends if every action delivers */
export const predicted = (a: Assignment, rows: PlanRow[]) => (a.metric ? r1(a.metric.current + (a.metric.target >= a.metric.baseline ? 1 : -1) * totalImpact(rows)) : undefined);

/** The VC approves within the limit */
export const approveDraft = (a: Assignment, by: string) => save({ ...state, [a.id]: { ...draftFor(a), status: 'approved', approvedBy: by } });
/** Above the limit: an approval to the Chairman (his Tasks → Decisions and his Home) */
export function sendDraftUp(a: Assignment, by: string, to: string, limit: number) {
  const d = draftFor(a);
  const tot = totalCost(d.rows);
  const p = predicted(a, d.rows);
  sendUp(
    {
      itemId: `plan-${a.id}`,
      title: `Approve the plan for “${a.title}” · ₹${tot} lakh`,
      area: a.area,
      topic: a.topic,
      happened: `₹${tot} lakh is above the Vice-Chancellor’s ₹${limit} lakh limit.`,
      recommend: d.rows.map((r) => `${r.school}: ${r.action} (₹${r.cost} lakh)`).join('; '),
      impact: a.metric && p !== undefined ? `${a.metric.label}: ${a.metric.current}${a.metric.unit ?? ''} → ${p}${a.metric.unit ?? ''} predicted` : undefined,
      link: `/admin/plan/${a.id}`,
      data: { journey: 'plan-approval', objectiveId: a.id, total: tot },
    },
    by,
    to,
    `Above my ₹${limit} lakh limit; please approve so I can assign the actions.`,
  );
  save({ ...state, [a.id]: { ...d, status: 'sent' } });
}
/** The plan's state, with the Chairman's decision when it was sent up */
export function statusOf(a: Assignment, st = assignmentsNow(), ps = state): PlanDraft['status'] | 'returned' {
  const d = draftFor(a, ps);
  if (d.status === 'sent') {
    const dec = decisionOf(`plan-${a.id}`, st);
    if (dec?.decision === 'approved') return 'approved';
    if (dec?.decision === 'returned') return 'returned';
  }
  return d.status;
}
export function dueOf(r: PlanRow) {
  const d = new Date();
  let n = 0;
  while (n < r.dueDays) {
    d.setDate(d.getDate() + 1);
    if (d.getDay() !== 0 && d.getDay() !== 6) n++;
  }
  d.setHours(17, 0, 0, 0);
  return d.getTime();
}

/**
 * Assign the plan: the lead row becomes a `plan` item under the objective, every other row an `action` under the plan.
 * Each has an owner, a due date and an outcome metric; the cockpit follows the objective's metric.
 */
export function assignDraft(a: Assignment, by: string, rows: (PlanRow & { due: number })[]) {
  const ret = isRetention(a);
  const lead = rows.find((r) => r.lead) ?? rows[0];
  const m: Metric = a.metric ?? { label: 'Progress', unit: '%', baseline: 0, target: 100, current: 0 };
  const planId = assign(
    {
      itemId: `plan-item-${a.id}`,
      kind: 'plan',
      topic: a.topic,
      parentId: a.id,
      title: ret ? `Retention recovery plan · ${m.target}%` : `Plan: ${a.title}`,
      area: a.area,
      happened: ret ? `KAI found ${GROUP_AT_RISK} at-risk students across the group; first-year retention ${RETENTION_NOW}% against ${m.target}%.` : `${m.label} ${m.current}${m.unit ?? ''} against ${m.target}${m.unit ?? ''}.`,
      recommend: `${lead.action}. Milestones: ${lead.milestones}. Actions with the HODs and offices: ${rows.filter((r) => r !== lead).map((r) => r.school).join(', ')}.`,
      impact: `₹${totalCost(rows)} lakh in all; predicted ${m.label}: ${predicted(a, rows)}${m.unit ?? ''}`,
      link: ret ? '/admin/retention?tab=report' : `/admin/plan/${a.id}`,
      metric: { ...m },
      data: { journey: ret ? 'retention-plan' : 'plan', objectiveId: a.id },
    },
    by,
    lead.owner,
    `Approved plan, ₹${totalCost(rows)} lakh. You lead it; the actions are with their owners.`,
    lead.due,
  );
  // Retention: the lead's work is the plan itself. Any other objective: the lead also gets its own action, so every
  // row reports a contribution and the objective's measure moves with them
  const ids = rows
    .filter((r) => r !== lead || !ret)
    .map((r) =>
      assign(
        {
          itemId: `act-${a.id}-${r.id}`,
          kind: 'action',
          topic: a.topic,
          parentId: planId,
          title: `${r.school}: ${r.action}`,
          area: a.area,
          happened: r.atRisk ? `${r.atRisk} students at risk in ${r.school}.` : undefined,
          recommend: `Milestones: ${r.milestones}. Budget ₹${r.cost} lakh.`,
          impact: `Predicted +${r.impact}${m.unit ?? ''} on ${m.label}`,
          link: ret ? (r.owner === 'dept' ? '/admin/retention?tab=attention' : '/admin/intel/academic?tab=risk') : `/admin/plan/${a.id}`,
          metric: ret ? { label: 'Cohort recovered', unit: '%', baseline: 0, target: 100, current: 0 } : { label: `Contribution: ${m.label}`, unit: m.unit, baseline: 0, target: r.impact || 1, current: 0 },
          data: { journey: ret ? 'retention-action' : 'action', objectiveId: a.id, school: r.school, atRisk: r.atRisk },
        },
        by,
        r.owner,
        `${r.milestones}. Report progress here.`,
        r.due,
      ),
    );
  save({ ...state, [a.id]: { ...draftFor(a), rows, status: 'assigned', planItemId: planId, assigned: [planId, ...ids] } });
  if (ret) {
    markPlan();
    markDepts();
    syncRetention();
  } else setProgress(planId, m.current, by, 'Plan assigned');
  return [planId, ...ids];
}
