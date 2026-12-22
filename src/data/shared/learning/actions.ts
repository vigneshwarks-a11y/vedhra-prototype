import { assign, assignmentsNow, copiesOf, decisionOf, heldBy, sendUp, setProgress, type Assignment } from '@/screens/admin/assign/assignStore';
import { COHORT, STUDENT_ID, outcomeOf, sendPlan, journeyNow, type Mentee } from '@/data/shared/retentionJourney';
import { FEES, inr } from '@/data/student/fees.sample';
import { addSummary, answerNudge, confirmSlots, flagClash, savePlan, type AdjustedPlan } from './learningStore';
import { MENTOR, TOPIC } from './learnerData';

/**
 * Hand-offs from the Faculty and Student roles through the shared work model (overall user flow, section A):
 * plan to the student, help requests to the mentor, instalments to Finance, timetable clashes to the Dean, and the
 * mentor's session summary to the HOD. State is read back from the store (decisionOf, copiesOf), never kept twice.
 */
export const PLAN_ITEM = (id: string) => `fs-plan-${id}`;
export const HELP_ITEM = (nid: string) => `fs-help-${nid}`;
export const FEE_ITEM = `fs-fee-inst-${STUDENT_ID}`;
export const CLASH_ITEM = (slot: string) => `fs-clash-${slot.replace(/[^A-Za-z0-9]/g, '')}`;
export const SLOTS_ITEM = 'fs-tt-confirm';
export const PLANREQ_ITEM = `fs-planreq-${STUDENT_ID}`;

/** The student's copy of the plan task (only the demo student has a login) */
export const planTaskOf = (id = STUDENT_ID, st = assignmentsNow()) => copiesOf(PLAN_ITEM(id), st).find((a) => a.holder === 'student');

/** Mentor sends the plan she adjusted with KAI: the student sees it, the HOD's tracker counts it, Arjun gets a task */
export function sendAdjustedPlan(m: Mentee, plan: AdjustedPlan) {
  savePlan(m.id, plan);
  sendPlan(m.id);
  if (m.id !== STUDENT_ID) return;
  const open = planTaskOf(m.id);
  if (open && open.status === 'open') return;
  assign(
    {
      itemId: PLAN_ITEM(m.id),
      title: 'Your personal learning plan',
      area: 'Academic',
      happened: `${MENTOR} reviewed the plan KAI drafted from your marks, attendance and course outcomes and sent it to you.`,
      recommend: plan.steps[0],
      link: '/student/support-plan',
      kind: 'plan',
      topic: TOPIC,
      metric: { label: 'Attendance', unit: '%', baseline: m.attendance, target: 75, current: m.attendance },
    },
    'faculty',
    'student',
    plan.note,
  );
}

/** Keep the plan task's attendance metric on the MEASURED attendance (a ticked step changes only KAI's prediction) */
export function trackPlan(id = STUDENT_ID, by = 'student') {
  const t = planTaskOf(id);
  if (!t || t.status !== 'open') return;
  const row = outcomeOf(journeyNow()).rows.find((r) => r.id === id);
  if (row && t.metric && t.metric.current !== row.now) setProgress(t.id, row.now, by, `Attendance ${row.now}% measured (KAI predicts ${row.predicted}%)`);
}

/** Student asks the mentor for a plan (before one is sent) */
export function askForPlan(note: string) {
  const m = COHORT.find((x) => x.id === STUDENT_ID)!;
  return assign(
    {
      itemId: PLANREQ_ITEM,
      title: `${m.name} asks for a personal learning plan`,
      area: 'Academic',
      happened: m.reason,
      recommend: 'Open his KAI plan, answer three questions, adjust it and send it.',
      link: `/students/mentoring/${m.id}`,
      kind: 'task',
      topic: TOPIC,
    },
    'student',
    'faculty',
    note,
  );
}

export type Nudge = { id: string; title: string; evidence: string; source: string; impact: string; signal: 'Missed classes' | 'No logins' | 'Late work'; commit: string };

/** Student responds to a nudge with a commitment; KAI keeps watching the signal */
export const commitNudge = (n: Nudge, note?: string) => answerNudge(n.id, { kind: 'commit', note: note?.trim() || n.commit, at: Date.now() });

/** Student books help: a task to the mentor with the evidence */
export function bookHelp(n: Nudge, helpWith: string, note: string) {
  const m = COHORT.find((x) => x.id === STUDENT_ID)!;
  const taskId = assign(
    {
      itemId: HELP_ITEM(n.id),
      title: `${m.name} asked for help: ${helpWith.toLowerCase()}`,
      area: 'Academic',
      happened: `${n.title}. ${n.evidence} (${n.source})`,
      recommend: helpWith === 'A remedial session' ? `Book him into the next remedial session and log it in your session log.` : 'Hold a 20-minute check-in this week and log it in your session log.',
      link: `/students/mentoring/${m.id}`,
      kind: 'task',
      topic: TOPIC,
    },
    'student',
    'faculty',
    note,
  );
  answerNudge(n.id, { kind: 'help', note: note.trim() || undefined, at: Date.now(), taskId, helpWith });
  return taskId;
}

/** The mentor's reply on a task, once she marked it done */
export const replyOf = (a?: Assignment) => (a && a.status === 'done' ? a.steps.filter((s) => s.what === 'Done').pop() : undefined);

/** Fees: ask Finance for an instalment plan (Finance approves or sends back in Tasks → Decisions) */
export function askInstalment(note: string, due: number) {
  const half = Math.round(due / 2);
  return sendUp(
    {
      itemId: FEE_ITEM,
      title: `Instalment request: Arjun R (CS23-018), ${inr(due)}`,
      area: 'Fees',
      happened: `Autumn 2026 dues of ${inr(due)} were due on ${FEES.dueDate}. ${FEES.paid ? `${inr(FEES.paid)} already paid this term.` : ''}`,
      recommend: `Approve two instalments of ${inr(half)}: now and by ${FEES.secondDue}. KAI: he has paid every term on time since 2024; attendance has dropped, so a fee hold would add pressure.`,
      link: '/admin/intel/fees',
      topic: 'Autumn 2026 fees',
    },
    'student',
    'finance',
    note,
  );
}
export const feeDecision = () => decisionOf(FEE_ITEM);

/** Timetable: confirm my slots (an update for the Dean) or flag a clash (an approval for the Dean) */
export function confirmMySlots(semester: string, n: number) {
  const id = assign(
    {
      itemId: SLOTS_ITEM,
      title: `${MENTOR} confirmed her ${semester} slots`,
      area: 'Academic',
      happened: `${n} slots checked against her other teaching, mentoring and invigilation. No clash.`,
      recommend: 'Nothing to change. Mark done once noted.',
      link: '/admin/academics/timetable',
      kind: 'task',
      topic: `${semester} timetable`,
    },
    'faculty',
    'dean',
  );
  confirmSlots(id);
  return id;
}
export function flagSlotClash(semester: string, slot: string, reason: string, proposal: string) {
  const itemId = CLASH_ITEM(slot);
  const approvalId = sendUp(
    {
      itemId,
      title: `Timetable clash: ${MENTOR}, ${slot}`,
      area: 'Academic',
      happened: reason,
      recommend: proposal ? `Move it to ${proposal}. KAI checked: room free, no other clash for the section.` : 'Find another slot for this class.',
      link: '/admin/academics/timetable',
      topic: `${semester} timetable`,
    },
    'faculty',
    'dean',
    reason,
  );
  flagClash({ slot, reason, proposal, approvalId, at: Date.now() });
  return approvalId;
}

/** Mentoring and remedial-slot work the HOD (or Dean) handed this faculty member, open */
export const hodTasks = (st = assignmentsNow()) =>
  heldBy('faculty', st).filter((a) => ['dept', 'dean'].includes(a.steps[0].by) || a.steps[0].by.startsWith('dept:'));

/** Mentor sends a summary of sessions up to the HOD as a task (the per-student mentee tasks track themselves) */
export function sendSummaryToHod(summary: string) {
  const id = assign(
    { itemId: `fs-summary-${Date.now().toString(36)}`, title: `Mentoring summary from ${MENTOR}`, area: 'Academic', happened: summary, link: '/admin/retention?tab=recovery', kind: 'task', topic: TOPIC },
    'faculty',
    'dept',
  );
  addSummary(id);
  return id;
}
