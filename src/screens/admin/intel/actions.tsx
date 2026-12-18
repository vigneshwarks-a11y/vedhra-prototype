import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Card, CardHeader } from '@/components/composites';
import { InfoTip, Tabs, Toast } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { useAdminRole } from '@/screens/admin/adminRole';
import { AGEING, OVER90_CR, UNMARKED } from '@/data/admin/intel.sample';
import { CH_LABEL, type ActionItem, type ActionState, type Channel, type Recipient } from '@/screens/admin/kit/actionCatalogue';
import { ActionPanel, type SendResult } from '@/screens/admin/kit/ActionPanel';
import { logAction } from '@/screens/admin/kit/auditStore';
import { recordSend, recordUndo } from '@/screens/admin/kit/useActionHost';
import { makeRecipient } from '@/screens/admin/kit/actionCatalogue';
import type { AdminRole } from '@/screens/admin/adminRole';
import t from '@/components/table.module.css';
import a from './actions.module.css';
import s from './intel.module.css';

export { makeRecipient, ActionPanel };
export type { ActionItem, ActionState, Channel, Recipient, SendResult };
export type Ctx = { S: (v: number) => number; k: number; role: AdminRole };

/* ───────── action catalogue ───────── */
const nf = (v: number) => Math.round(v).toLocaleString('en-IN');
const cr = (v: number) => `₹${v.toFixed(2)} Cr`;
type Base = Omit<ActionItem, 'state' | 'statusText' | 'history' | 'replies' | 'acted' | 'channel' | 'progHead' | 'kind' | 'noun' | 'fields' | 'fmt' | 'col' | 'outcome'> &
  Partial<Pick<ActionItem, 'channel' | 'progHead' | 'kind' | 'noun' | 'fields' | 'fmt' | 'col' | 'outcome'>>;
const mk = (b: Base): ActionItem => ({
  channel: 'email',
  progHead: 'Programme',
  kind: 'student',
  noun: 'students',
  fields: ['name', 'programme'],
  fmt: 'amt',
  col: 'Amount due',
  outcome: 'Acted',
  ...b,
  state: 'todo',
  statusText: 'To do',
  history: [],
  replies: 0,
  acted: 0,
});

export type ActionKey =
  'fee90' | 'feeWeek' | 'feeRisk' | 'feeRecon' | 'feeRefund' | 'acAtt' | 'acUnmarked' | 'acRisk' | 'acCopo' | 'acClash' | 'exCond' | 'exPapers' | 'exSeat' | 'exInvig' | 'exLate' | 'rkScopus' | 'rkSurvey' | 'rkNaac' | 'bdHold' | 'bdChase';

export function makeAction(key: ActionKey, c: Ctx): ActionItem | null {
  const { S, k, role } = c;
  const dept = role.id === 'dept';
  const pune = !dept;
  const sch = dept ? 'School of Computing' : role.scopeShort;
  switch (key) {
    case 'fee90': {
      const n = S(AGEING[4].students + AGEING[5].students);
      return mk({
        key,
        item: 'Overdue beyond 90 days',
        verb: 'Send follow-up',
        sentLabel: 'Follow-up sent',
        count: n,
        affected: `${nf(n)} students · ${cr(OVER90_CR * k)}`,
        owner: 'Accounts head',
        due: '31 Dec',
        channel: 'both',
        fmt: 'days',
        col: 'Overdue',
        outcome: 'Paid',
        segment: `${nf(n)} students and parents with fees overdue > 90 days · ${sch}`,
        fields: ['name', 'amount', 'due date'],
        template:
          'Dear {name}, your fee of {amount} has been overdue for over 90 days (due {due date}). Please pay through the student portal this week, or reply to set up an instalment plan. Parents are copied on this message.',
      });
    }
    case 'feeWeek': {
      const n = S(1240);
      return mk({
        key,
        item: 'Instalment due this week',
        verb: 'Send reminder',
        sentLabel: 'Reminder sent',
        count: n,
        affected: `${nf(n)} students · ${cr(2.1 * k)}`,
        owner: 'Student finance desk',
        due: '22 Dec',
        channel: 'both',
        outcome: 'Paid',
        segment: `${nf(n)} students with an instalment falling due in the next 7 days · ${sch}`,
        fields: ['name', 'amount', 'due date'],
        template: 'Hi {name}, a reminder that your instalment of {amount} is due on {due date}. Pay early on the portal to avoid a late fee.',
      });
    }
    case 'feeRisk': {
      const n = S(816);
      return mk({
        key,
        item: 'High payment risk: offer instalment plan',
        verb: 'Send follow-up',
        sentLabel: 'Instalment offer sent',
        count: n,
        affected: `${nf(n)} students`,
        owner: 'Student finance desk',
        due: '5 Jan',
        channel: 'email',
        outcome: 'Accepted',
        impactLakh: 40 * k,
        impactText: `late-fee waiver ${cr(0.4 * k)}`,
        segment: `${nf(n)} students high on payment-risk rules (2+ instalments overdue or > 90 days) · ${sch}`,
        fields: ['name', 'amount', 'due date'],
        template: 'Dear {name}, we know fees can be hard to manage. You can clear {amount} in three easy instalments with the late fee waived, if you accept by {due date}. Reply YES or choose a plan on the portal.',
      });
    }
    case 'feeRecon': {
      const n = S(361);
      return mk({
        key,
        item: 'Unreconciled payments: pause reminders',
        verb: 'Pause and notify',
        sentLabel: 'Reminders paused, notice sent',
        count: n,
        affected: `${nf(n)} transactions · ${cr(3.27 * k)}`,
        owner: 'Finance officer',
        due: '22 Dec',
        channel: 'inapp',
        outcome: 'Matched',
        segment: `${nf(n)} students whose successful payment is not matched to an invoice · ${sch}`,
        fields: ['name', 'amount'],
        template: 'Hi {name}, we have received your payment of {amount}. It is being matched to your invoice, so please ignore any reminder you may have received.',
      });
    }
    case 'feeRefund': {
      const n = S(31);
      return mk({
        key,
        item: 'Refunds pending: approve batch',
        verb: 'Approve batch',
        sentLabel: 'Refunds approved',
        count: n,
        affected: `${nf(n)} refunds · ${cr(0.38 * k)}`,
        owner: 'Registrar',
        due: '24 Dec',
        batch: true,
        impactLakh: 38 * k,
        impactText: cr(0.38 * k),
        outcome: 'Paid out',
        segment: `${nf(n)} refund requests awaiting approval · ${sch}`,
        col: 'Refund',
        template: '',
      });
    }
    case 'acAtt': {
      const n = S(675);
      return mk({
        key,
        item: 'Below 75% attendance: notify students and mentors',
        verb: 'Notify students',
        sentLabel: 'Attendance notice sent',
        count: n,
        affected: `${nf(n)} students`,
        owner: 'Class mentors',
        due: '3 Jan',
        channel: 'both',
        fmt: 'att',
        col: 'Attendance',
        segment: `${nf(n)} students below 75% who can still recover in the 4 weeks left · mentors copied · ${sch}`,
        fields: ['name', 'attendance', 'mentor'],
        template: 'Hi {name}, your attendance is {attendance}, below the 75% minimum. You can still recover by attending every class in the next 4 weeks. Your mentor {mentor} will check in with you.',
      });
    }
    case 'acUnmarked': {
      const n = Math.max(1, S(UNMARKED.length));
      return mk({
        key,
        item: 'Unmarked attendance: remind faculty',
        verb: 'Notify faculty',
        sentLabel: 'Reminder sent',
        count: n,
        affected: `${nf(S(1229))} sessions`,
        owner: 'Heads of department',
        due: '23 Dec',
        kind: 'faculty',
        noun: 'faculty',
        progHead: 'Department',
        fmt: 'num',
        col: 'Unmarked sessions',
        outcome: 'Marked',
        segment: `${n} faculty holding the most unmarked sessions · ${sch}`,
        fields: ['name', 'sessions'],
        template: 'Dear {name}, you have {sessions} sessions with attendance not yet marked. Unmarked sessions count as absent for students. Please mark them by 23 Dec.',
      });
    }
    case 'acRisk': {
      const n = S(699);
      return mk({
        key,
        item: 'At-risk students: assign mentors',
        verb: 'Assign owner',
        sentLabel: 'Mentors assigned',
        count: n,
        affected: `${nf(n)} students`,
        owner: 'HoD',
        due: '29 Dec',
        channel: 'inapp',
        fmt: 'txt',
        txt: ['Critical', 'High'],
        col: 'Risk band',
        outcome: 'Accepted',
        assignTo: ['Auto-balance across class mentors', 'Dr. Suresh Rao', 'Prof. Anita Desai', 'Dr. Mohan Das'],
        segment: `${nf(n)} students in the High or Critical risk band · ${sch}`,
        fields: ['name', 'mentor'],
        template: 'Hi {name}, {mentor} is your mentor for this term. Please book a 20-minute catch-up this week.',
      });
    }
    case 'acCopo': {
      const n = Math.max(2, S(23));
      return mk({
        key,
        item: 'CO/PO results missing: request from course owners',
        verb: 'Request evidence',
        sentLabel: 'Request sent',
        count: n,
        affected: `${nf(n)} courses`,
        owner: 'IQAC',
        due: '10 Jan',
        kind: 'faculty',
        noun: 'course owners',
        progHead: 'Department',
        fmt: 'txt',
        txt: ['CO not mapped', 'PO result missing', 'Both missing'],
        col: 'Missing',
        outcome: 'Submitted',
        segment: `${n} course owners with CO/PO attainment not yet uploaded · ${sch}`,
        fields: ['name', 'course'],
        template: 'Dear {name}, CO/PO attainment for {course} is not yet uploaded. Please submit it on the outcomes page by 10 Jan; it feeds our NAAC evidence.',
      });
    }
    case 'acClash': {
      const n = Math.max(1, S(14));
      return mk({
        key,
        item: 'Timetable clashes: notify timetable owner',
        verb: 'Notify faculty',
        sentLabel: 'Clash list sent',
        count: 2,
        affected: `${n} clashes`,
        owner: 'Timetable cell',
        due: '22 Dec',
        kind: 'faculty',
        noun: 'timetable owners',
        progHead: 'Department',
        fmt: 'num',
        col: 'Clashes',
        outcome: 'Resolved',
        segment: `${n} clashes (ME302 and others) to be resolved by the timetable cell · ${sch}`,
        fields: ['name', 'course'],
        template: 'Dear {name}, {course} has overlapping sessions in the current timetable. Please resolve the clashes by 22 Dec.',
      });
    }
    case 'exCond': {
      const n = S(1668);
      return mk({
        key,
        item: 'Ineligible or condonation band: notify and request documents',
        verb: 'Notify students',
        sentLabel: 'Notice sent',
        count: n,
        affected: `${nf(n)} students`,
        owner: 'Registrar',
        due: '20 Dec',
        channel: 'email',
        fmt: 'att',
        col: 'Attendance',
        outcome: 'Documents in',
        segment: `${nf(S(213))} projected ineligible and ${nf(n - S(213))} in the condonation band · ${sch}`,
        fields: ['name', 'attendance', 'due date'],
        template:
          'Dear {name}, your attendance is {attendance}, which puts your exam eligibility at risk. To apply for condonation, upload your supporting documents (medical certificate or approved leave) by {due date}.',
      });
    }
    case 'exPapers': {
      const n = S(76);
      return mk({
        key,
        item: 'Question papers not approved: remind setters',
        verb: 'Send reminder',
        sentLabel: 'Reminder sent',
        count: n,
        affected: `${nf(n)} papers`,
        owner: 'Controller of Exams',
        due: '23 Dec',
        kind: 'faculty',
        noun: 'setters and moderators',
        progHead: 'Department',
        fmt: 'txt',
        txt: ['Not submitted', 'In moderation', '9 days late'],
        col: 'Paper status',
        outcome: 'Submitted',
        segment: `${nf(n)} papers awaiting approval · ${sch}`,
        fields: ['name', 'paper', 'due date'],
        template: 'Dear {name}, the question paper for {paper} is not yet approved and is overdue. Please submit or moderate it by {due date} so printing can start.',
      });
    }
    case 'exSeat': {
      if (!pune) return null;
      return mk({
        key,
        item: 'Seating shortfall: notify exam cell',
        verb: 'Notify exam cell',
        sentLabel: 'Notice sent',
        count: 4,
        affected: '3 sessions',
        owner: 'Exam cell',
        due: '10 Jan',
        kind: 'faculty',
        noun: 'exam cell members',
        progHead: 'Department',
        fmt: 'txt',
        txt: ['Block C hall', 'Move to evening'],
        col: 'Suggested fix',
        outcome: 'Resolved',
        segment: '3 Pune sessions over seating capacity: 28 Jan, 4 Feb and 6 Feb',
        fields: ['name'],
        template: 'Dear {name}, three Pune sessions exceed room capacity (567 candidates for 504 seats). Please add the Block C hall or move one paper to the evening.',
      });
    }
    case 'exInvig': {
      const n = S(79);
      return mk({
        key,
        item: 'Invigilator duties unassigned: assign',
        verb: 'Assign duties',
        sentLabel: 'Duties assigned',
        count: n,
        affected: `${nf(n)} slots`,
        owner: 'Exam cell',
        due: '8 Jan',
        kind: 'faculty',
        noun: 'faculty',
        progHead: 'Department',
        fmt: 'date',
        col: 'Slot',
        outcome: 'Confirmed',
        assignTo: ['Auto-assign by workload', 'Exam cell to pick'],
        segment: `${nf(n)} open invigilator slots across the exam window · ${sch}`,
        fields: ['name', 'due date'],
        template: 'Dear {name}, you are assigned invigilation duty on {due date}. Please confirm or request a swap within 2 days.',
      });
    }
    case 'exLate': {
      if (dept) return null;
      return mk({
        key,
        item: 'Results late: remind evaluators',
        verb: 'Send reminder',
        sentLabel: 'Reminder sent',
        count: 9,
        affected: `${nf(S(167))} scripts`,
        owner: 'Controller of Exams',
        due: '18 Dec',
        kind: 'faculty',
        noun: 'evaluators',
        progHead: 'Department',
        fmt: 'num',
        col: 'Scripts left',
        outcome: 'Completed',
        segment: '9 evaluators in 3 programmes that will miss the 20 Dec target',
        fields: ['name', 'scripts'],
        template: 'Dear {name}, you have {scripts} scripts left to evaluate. Please finish by 20 Dec to keep results on 7 Jan.',
      });
    }
    case 'rkScopus':
      return mk({
        key,
        item: 'Scopus papers unlinked: request author IDs',
        verb: 'Request evidence',
        sentLabel: 'Request sent',
        count: 9,
        affected: '38 papers · 9 faculty',
        owner: 'Prof. Farhan Qureshi',
        due: '15 Jan',
        kind: 'faculty',
        noun: 'faculty',
        progHead: 'Department',
        fmt: 'num',
        col: 'Papers unlinked',
        outcome: 'Linked',
        segment: '9 faculty with papers not linked to a Scopus author ID',
        fields: ['name', 'papers'],
        template: 'Dear {name}, {papers} of your papers are not linked to your Scopus author ID. Please share your ID so we can link them before the NIRF data upload.',
      });
    case 'rkSurvey':
      return mk({
        key,
        item: 'Alumni and employer perception survey',
        verb: 'Send survey',
        sentLabel: 'Survey sent',
        count: 640,
        noun: 'alumni and employers',
        affected: '640 alumni and employers',
        owner: 'Ms. Divya Rao',
        due: '28 Feb',
        fmt: 'txt',
        txt: ['Alumni 2019', 'Alumni 2022', 'Employer'],
        col: 'Group',
        progHead: 'Programme',
        outcome: 'Responded',
        segment: '480 alumni and 160 employer contacts for the NIRF perception survey',
        fields: ['name'],
        template: 'Dear {name}, Ken42 University would value 5 minutes of your time for a short perception survey. Your answers help us improve and feed our national ranking.',
      });
    case 'rkNaac':
      return mk({
        key,
        item: 'NAAC criterion owners: milestone reminder',
        verb: 'Send reminder',
        sentLabel: 'Reminder sent',
        count: 7,
        affected: '7 criterion owners',
        owner: 'IQAC',
        due: '30 Jan',
        kind: 'faculty',
        noun: 'criterion owners',
        progHead: 'Criterion',
        fmt: 'date',
        col: 'SSR section due',
        outcome: 'On track',
        segment: '7 NAAC criterion owners ahead of the SSR deadline on 30 Jan 2027',
        fields: ['name', 'due date'],
        template: 'Dear {name}, a reminder that your SSR section is due on {due date}. Please upload the remaining evidence and confirm your draft.',
      });
    case 'bdHold':
      return mk({
        key,
        item: 'Hold lab and equipment orders above ₹5 lakh',
        verb: 'Send the hold',
        sentLabel: 'Hold sent',
        count: 14,
        affected: '11 HODs and 3 purchase officers',
        owner: 'Finance Head',
        due: '20 Dec',
        kind: 'faculty',
        noun: 'HODs and purchase officers',
        progHead: 'Department',
        fmt: 'date',
        col: 'Hold until',
        outcome: 'Acknowledged',
        segment: 'Every HOD with a lab or equipment budget, and the purchase office',
        fields: ['name', 'due date'],
        template: 'Dear {name}, to keep 2026-27 within budget, please place no new lab or equipment order above ₹5 lakh until {due date}, except safety items. Orders already placed are not affected. Reply if an order cannot wait.',
      });
    case 'bdChase':
      return mk({
        key,
        item: '2027-28 budget proposals not yet submitted',
        verb: 'Send reminder',
        sentLabel: 'Reminder sent',
        count: 2,
        affected: '2 departments in the School of Computing',
        owner: 'Finance Head',
        due: '15 Jan',
        kind: 'faculty',
        noun: 'HODs',
        progHead: 'Department',
        fmt: 'date',
        col: 'Proposal due',
        outcome: 'Submitted',
        segment: 'HODs whose 2027-28 proposal is a draft or was sent back',
        fields: ['name', 'due date'],
        template: 'Dear {name}, your 2027-28 budget proposal is due on {due date}. In Vedhra, open Budget › Budget Planning: KAI can fill each line from this year’s budget, and you only change what is different next year.',
      });
  }
}

/* ───────── state hook ───────── */
const nowHm = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const caps = (i: ActionItem) => ({ r: Math.max(1, Math.round(i.count * 0.22)), a: Math.max(1, Math.round(i.count * 0.1)) });

/** Per-page To do / Sent / Done store. Sent items track replies and the outcome, and close themselves once the outcome target is reached. */
export function useActionQueue(initial: ActionItem[]) {
  const role = useAdminRole();
  const [items, setItems] = useState(initial);
  const [msg, setMsg] = useState<{ text: string; undo?: () => void } | null>(null);
  const close = useCallback(() => setMsg(null), []);
  const notify = useCallback((m: string, undo?: () => void) => setMsg({ text: m, undo }), []);
  const queue = (x: ActionItem | null) => {
    if (!x) return;
    setItems((cur) => (cur.some((c) => c.key === x.key) ? cur : [...cur, { ...x, statusText: 'Queued' }]));
    setMsg({ text: `Queued: ${x.item}` });
  };
  const patch = useCallback((key: string, fn: (i: ActionItem) => ActionItem) => setItems((cur) => cur.map((i) => (i.key === key ? fn(i) : i))), []);
  const live = items.some((i) => i.state === 'sent' && i.statusText.startsWith('Sent'));
  useEffect(() => {
    if (!live) return;
    const id = setInterval(() => {
      setItems((cur) =>
        cur.map((i) => {
          if (i.state !== 'sent' || !i.statusText.startsWith('Sent')) return i;
          const c = caps(i);
          if (i.replies >= c.r && i.acted >= c.a) return i;
          const step = Math.max(1, Math.round(i.count * 0.03));
          const replies = Math.min(c.r, i.replies + step);
          return { ...i, replies, acted: Math.min(c.a, i.acted + (replies > i.acted * 2 ? Math.max(1, Math.round(step / 2)) : 0)) };
        }),
      );
    }, 2200);
    return () => clearInterval(id);
  }, [live]);
  /* auto-close: once the outcome target is reached the item moves to Done */
  const finished = items.filter((i) => i.state === 'sent' && i.statusText.startsWith('Sent') && i.replies >= caps(i).r && i.acted >= caps(i).a);
  const finishedKeys = finished.map((i) => i.key).join('|');
  useEffect(() => {
    if (!finished.length) return;
    finished.forEach((i) => logAction(null, { action: 'Auto-closed', title: i.item, count: i.acted, noun: i.noun, text: `"${i.item}" closed automatically: ${i.acted} ${i.outcome.toLowerCase()}` }));
    setItems((cur) =>
      cur.map((i) =>
        finishedKeys.split('|').includes(i.key) ? { ...i, state: 'done', statusText: 'Done', history: [...i.history, { at: `Today ${nowHm()}`, text: `Closed automatically: ${i.acted} ${i.outcome.toLowerCase()}` }] } : i,
      ),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [finishedKeys]);
  const todo = items.filter((i) => i.state === 'todo').length;
  return { items, queue, patch, notify, role, todo, toast: msg ? <Toast message={msg.text} tone="success" action={msg.undo ? { label: 'Undo', onClick: msg.undo } : undefined} onClose={close} /> : null };
}
export type ActionQueue = ReturnType<typeof useActionQueue>;

/* ───────── the queue table ───────── */
type Flt = 'todo' | 'sent' | 'done';
function History({ item, onDone }: { item: ActionItem; onDone: () => void }) {
  return (
    <div className={a.panel}>
      <div className={a.secHead}>
        <span className="label-md text-primary">History</span>
        {item.state === 'sent' && item.statusText.startsWith('Sent') && (
          <span className="body-sm text-secondary tabular">
            Replies {item.replies} · {item.outcome} {item.acted}
          </span>
        )}
      </div>
      <ul className={a.hist}>
        {item.history.map((h, i) => (
          <li key={i} className="body-sm">
            <span className="text-tertiary">{h.at}</span>
            <span>{h.text}</span>
          </li>
        ))}
      </ul>
      {item.state === 'sent' && (
        <div className={a.footer}>
          <Button onClick={onDone} icon="check">
            Mark done
          </Button>
        </div>
      )}
    </div>
  );
}

export function ActionQueueCard({ queue, subject, extraInfo, onSent }: { queue: ActionQueue; subject: string; extraInfo?: ReactNode; onSent?: (item: ActionItem, r: SendResult) => void }) {
  const role = useAdminRole();
  const [flt, setFlt] = useState<Flt>('todo');
  const [open, setOpen] = useState<{ key: string; preview: boolean } | null>(null);
  const count = (s: Flt) => queue.items.filter((i) => i.state === s).length;
  const rows = queue.items.filter((i) => i.state === flt);
  const send = (it: ActionItem, r: SendResult) => {
    const at = `Today ${nowHm()}`;
    const rejected = r.decision === 'reject';
    const text = rejected
      ? `Rejected by ${role.name}${r.reason ? `: ${r.reason}` : ''}`
      : r.approval
        ? `Sent for approval to ${r.approval} (${r.sent} ${it.noun})`
        : r.decision === 'approve'
          ? `Approved by ${role.name}${r.reason ? `: ${r.reason}` : ''}`
          : `${it.verb} by ${role.name} via ${CH_LABEL[r.channel]} to ${r.sent} ${it.noun}${r.excluded ? `, ${r.excluded} excluded` : ''}${r.when ? `, scheduled ${r.when}` : ''}${r.owner ? `, owner ${r.owner}` : ''}`;
    queue.patch(it.key, (x) => ({
      ...x,
      state: rejected ? 'done' : 'sent',
      statusText: rejected ? 'Rejected' : r.approval ? `Awaiting approval · ${r.approval}` : r.when ? `Scheduled · ${r.when}` : `Sent · today ${nowHm()}`,
      history: [...x.history, { at, text }],
    }));
    recordSend(role, it, r);
    queue.notify(r.toast, () => {
      queue.patch(it.key, () => it);
      recordUndo(role, it, r.sent);
      setFlt('todo');
      queue.notify('Undone');
    });
    setOpen(null);
    setFlt(rejected ? 'done' : 'sent');
    onSent?.(it, r);
  };
  const done = (it: ActionItem) => {
    queue.patch(it.key, (x) => ({ ...x, state: 'done', statusText: 'Done', history: [...x.history, { at: `Today ${nowHm()}`, text: `Marked done by ${role.name}` }] }));
    logAction(role, { action: 'Mark done', title: it.item, count: it.count, noun: it.noun, text: `${role.name} marked "${it.item}" done` });
    setOpen(null);
  };
  return (
    <Card className={s.tableCard} aria-label="Action queue">
      <CardHeader
        title={
          <span className={a.secHead}>
            Action queue · {queue.todo} to do
            <InfoTip label="About the action queue">{extraInfo ?? `Do each action here: pick who it goes to, edit the KAI draft and send. Owners are suggestions for ${subject}. Sending is a demo.`}</InfoTip>
          </span>
        }
      />
      <Tabs<Flt>
        className={a.tabsIn}
        label="Action status"
        value={flt}
        onChange={(v) => {
          setFlt(v);
          setOpen(null);
        }}
        items={[
          { id: 'todo', label: 'To do', count: count('todo') },
          { id: 'sent', label: 'Sent', count: count('sent') },
          { id: 'done', label: 'Done', count: count('done') },
        ]}
      />
      <div className={t.wrap} style={{ border: 0, borderRadius: 0, borderTop: '1px solid var(--border-subtle)' }}>
        <table className={t.table} aria-label="Action queue">
          <thead>
            <tr>
              <th>Item</th>
              <th>Affected</th>
              <th>Suggested owner</th>
              <th>Due</th>
              <th>Status</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className={`body-sm text-tertiary ${a.empty}`}>
                  Nothing here yet
                </td>
              </tr>
            )}
            {rows.map((it) => {
              const isOpen = open?.key === it.key;
              return (
                <RowPair key={it.key}>
                  <tr>
                    <td>{it.item}</td>
                    <td>{it.affected}</td>
                    <td>{it.owner}</td>
                    <td>{it.due}</td>
                    <td>
                      <Badge tone={it.state === 'done' ? 'success' : it.state === 'sent' ? (it.statusText.startsWith('Awaiting') ? 'warning' : 'info') : it.statusText === 'Queued' ? 'info' : 'neutral'}>
                        {it.statusText}
                      </Badge>
                      {it.state === 'sent' && it.statusText.startsWith('Sent') && (
                        <p className={`body-xs text-tertiary ${a.track}`}>
                          Replies {it.replies} · {it.outcome} {it.acted}
                        </p>
                      )}
                    </td>
                    <td>
                      <span className={a.rowActs}>
                        {it.state === 'todo' ? (
                          <>
                            <button type="button" className={`label-sm ${a.link}`} onClick={() => setOpen(isOpen && open?.preview ? null : { key: it.key, preview: true })}>
                              <Icon name="eye" size={14} /> Preview
                            </button>
                            <span className={a.verbSlot}>
                              <Button size="sm" onClick={() => setOpen(isOpen && !open?.preview ? null : { key: it.key, preview: false })}>
                                {it.verb}
                              </Button>
                            </span>
                          </>
                        ) : (
                          <Button size="sm" onClick={() => setOpen(isOpen ? null : { key: it.key, preview: false })}>
                            {isOpen ? 'Hide history' : 'History'}
                          </Button>
                        )}
                      </span>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr className={a.panelRow}>
                      <td colSpan={6}>
                        {it.state === 'todo' ? (
                          <ActionPanel key={`${it.key}${open?.preview}`} item={it} role={role} startPreview={open?.preview} onSend={(r) => send(it, r)} onCancel={() => setOpen(null)} />
                        ) : (
                          <History item={it} onDone={() => done(it)} />
                        )}
                      </td>
                    </tr>
                  )}
                </RowPair>
              );
            })}
          </tbody>
        </table>
      </div>
      {queue.toast}
    </Card>
  );
}
const RowPair = ({ children }: { children: ReactNode }) => <>{children}</>;
