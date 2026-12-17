import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Card } from '@/components/composites';
import { InfoTip } from '@/components/controls';
import { FACULTY, type Faculty, type Student } from '@/data/admin/campus.sample';
import { useAdminRole } from '@/screens/admin/adminRole';
import { ActionPanel } from '@/screens/admin/kit/ActionPanel';
import { defineAction, forRecipients, type ActionItem, type Recipient } from '@/screens/admin/kit/actionCatalogue';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import n from './nextSteps.module.css';

/* Actions for People › Students and People › Faculty, plus the "Next steps" card on the records. */

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

/* ───────── Students ───────── */
const MENTORS = ['Dr. Suresh Rao', 'Prof. Anita Desai', 'Dr. Mohan Das'];
const NOTIFY = defineAction({
  id: 'stu-notify',
  type: 'notify',
  title: 'Notify students',
  audience: 'students',
  col: 'Roll no.',
  template: 'Hi {name}, a note from your department. Please check the Student portal for details.',
});
const NOTIFY_PARENTS = defineAction({
  id: 'stu-notify-parents',
  type: 'notify',
  title: 'Notify parents',
  audience: 'parents',
  col: 'Roll no.',
  template: 'Dear parent of {name}, a note from the department. Please check the parent update for details.',
});
const ASSIGN = defineAction({
  id: 'stu-assign',
  type: 'assign',
  title: 'Assign mentor',
  audience: 'students',
  col: 'Roll no.',
  ownerOptions: MENTORS,
  template: 'Hi {name}, {mentor} is now your mentor. Please book a short catch-up by {due date}.',
  fields: ['name', 'mentor', 'due date'],
});
const FLAG = defineAction({
  id: 'stu-flag',
  type: 'update',
  title: 'Flag as at risk',
  audience: 'students',
  col: 'Roll no.',
  updateField: { label: 'Risk flag', options: ['At risk', 'Watch', 'Clear flag'] },
});
// The reason is part of the choice (the kit's update panel has no free-text reason)
const HALL = defineAction({
  id: 'stu-hall',
  type: 'update',
  title: 'Hold or release hall ticket',
  audience: 'students',
  col: 'Roll no.',
  updateField: { label: 'Hall ticket', options: ['Hold: attendance below 75%', 'Hold: fee dues', 'Hold: disciplinary case', 'Release hall ticket'] },
});
const REQUEST_DOC = defineAction({
  id: 'stu-request',
  type: 'request',
  title: 'Request document',
  audience: 'students',
  col: 'Roll no.',
  template: 'Dear {name}, please upload the document we are missing on your record (for example your APAAR ID) by {due date}. Reply here if you need help.',
});
const REQUEST_APAAR: ActionItem = {
  ...REQUEST_DOC,
  key: 'stu-request-apaar',
  item: 'Request APAAR ID',
  template: 'Dear {name}, your APAAR ID is missing on your record. Please add it in the Student portal by {due date} so your credits can go to the Academic Bank of Credits.',
};

export const studentRec = (x: Student, i: number, parent = false): Recipient => ({ id: i, name: parent ? `Parent of ${x.name}` : x.name, prog: x.programme, val: x.roll, last: '—' });
const recs = (xs: Student[], parent = false) => xs.map((x, i) => studentRec(x, i, parent));
export const studentActions = (xs: Student[]): ActionItem[] => [
  forRecipients(NOTIFY, recs(xs)),
  forRecipients(NOTIFY_PARENTS, recs(xs, true)),
  forRecipients(ASSIGN, recs(xs)),
  forRecipients(FLAG, recs(xs)),
  forRecipients(HALL, recs(xs)),
  forRecipients(REQUEST_DOC, recs(xs)),
];
export const apaarRequest = (xs: Student[]) => forRecipients(REQUEST_APAAR, recs(xs), `${xs.length} without an APAAR ID`);

/** Sample signals for a student record (attendance and fees are invented, deterministic per student) */
export function studentSignals(st: Student) {
  const h = hash(st.id);
  const attendance = st.status === 'alumni' ? 100 : 62 + (h % 31);
  const feeDue = st.status !== 'alumni' && h % 5 === 0 ? 8000 + (h % 7) * 2000 : 0;
  return { attendance, feeDue };
}

/* ───────── Faculty ───────── */
const FNOTIFY_MARKS = defineAction({
  id: 'fac-marks',
  type: 'notify',
  title: 'Nudge about pending marks',
  audience: 'faculty',
  col: 'Detail',
  template: 'Hi {name}, some internal marks are still pending for your courses. Please enter them in the Faculty portal this week.',
});
const FNOTIFY_ATT = defineAction({
  id: 'fac-att',
  type: 'notify',
  title: 'Nudge about unmarked attendance',
  audience: 'faculty',
  col: 'Detail',
  template: 'Hi {name}, a few of your classes have no attendance marked. Please mark them in the Faculty portal today.',
});
const FREQUEST = defineAction({
  id: 'fac-request',
  type: 'request',
  title: 'Request document',
  audience: 'faculty',
  col: 'Detail',
  template: 'Dear {name}, please upload your PhD certificate and your Scopus or ORCID ID by {due date}. We use them for NIRF and NAAC.',
});
const FREASSIGN = defineAction({
  id: 'fac-reassign',
  type: 'assign',
  title: 'Reassign load',
  audience: 'faculty',
  col: 'Detail',
  template: 'Hi {name}, part of the teaching load is being reassigned to {mentor}. Please check Teaching assignments.',
});
const FESCALATE = defineAction({
  id: 'fac-escalate',
  type: 'escalate',
  title: 'Escalate',
  audience: 'staff',
  col: 'Detail',
  progHead: 'Role',
  template: 'Dear {name}, I am escalating a faculty follow-up that is past its date. Please review it today.',
});
export const facultyRec = (f: Faculty, i: number): Recipient => ({ id: i, name: f.name, prog: f.dept, val: f.designation, last: '—' });
const frecs = (xs: Faculty[]) => xs.map(facultyRec);
export const facultyActions = (xs: Faculty[], roleId: string): ActionItem[] => {
  const to = roleId === 'dept' ? { name: 'Dr. Kavitha Iyer', role: 'Registrar' } : { name: 'Dr. Suresh Rao', role: 'HOD' };
  const owners = FACULTY.filter((f) => !xs.some((x) => x.id === f.id) && f.dept === (xs[0]?.dept ?? f.dept)).map((f) => f.name);
  return [
    forRecipients(FNOTIFY_MARKS, frecs(xs)),
    forRecipients(FNOTIFY_ATT, frecs(xs)),
    forRecipients(FREQUEST, frecs(xs)),
    forRecipients({ ...FREASSIGN, assignTo: owners.length ? owners : ['Dr. Meenakshi Iyer'] }, frecs(xs)),
    forRecipients({ ...FESCALATE, item: `Escalate to ${to.role}` }, [{ id: 0, name: to.name, prog: to.role, val: `${xs.length} faculty`, last: '—' }], `${to.role}, about ${xs.length} faculty`),
  ];
};

/** Sample signals for a faculty record (invented, deterministic per person; Dr. Mallika matches the Faculty portal home) */
export function facultySignals(f: Faculty) {
  if (f.persona) return { pendingScripts: 5, unmarked: 2, missingId: true };
  const h = hash(f.id);
  return { pendingScripts: h % 3 === 0 ? 0 : 2 + (h % 9), unmarked: h % 4 === 0 ? 0 : 1 + (h % 4), missingId: h % 2 === 0 };
}

/* ───────── "Next steps" card on a record ───────── */
export type Step = { key: string; icon: IconName; tone: 'danger' | 'warning' | 'info'; label: string; reason: string; action: ActionItem; verb: string };

export function NextSteps({ steps, who }: { steps: Step[]; who: string }) {
  const role = useAdminRole();
  const host = useActionHost();
  const [open, setOpen] = useState<string | null>(null);
  return (
    <Card className={n.card}>
      <div className={n.head}>
        <h2 className={n.title}>
          <span className={n.sparkle} aria-hidden="true">
            <Icon name="sparkles" size={16} />
          </span>
          Next steps
        </h2>
        <InfoTip label="About next steps">KAI suggests these from {who}’s record. Nothing is sent until you confirm.</InfoTip>
      </div>
      {steps.length === 0 ? (
        <p className={n.none}>
          <Icon name="check" size={16} /> Nothing needs doing
        </p>
      ) : (
        <ul className={n.list}>
          {steps.map((x) => (
            <li key={x.key} className={n.item}>
              <div className={n.row}>
                <span className={n.tile} data-tone={x.tone} aria-hidden="true">
                  <Icon name={x.icon} size={16} />
                </span>
                <span className={n.text}>
                  <span className="label-md text-primary">{x.label}</span>
                  <span className="body-sm text-secondary">{x.reason}</span>
                </span>
                <Button size="sm" aria-expanded={open === x.key} onClick={() => setOpen(open === x.key ? null : x.key)}>
                  {x.verb}
                </Button>
              </div>
              {open === x.key && (
                <div className={n.panel}>
                  <ActionPanel
                    item={x.action}
                    role={role}
                    onCancel={() => setOpen(null)}
                    onSend={(r) => {
                      host.report(x.action, r);
                      setOpen(null);
                    }}
                  />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
      {host.toast}
    </Card>
  );
}

const one = (it: ActionItem, p: Recipient) => forRecipients(it, [p]);

export function studentSteps(st: Student): Step[] {
  const { attendance, feeDue } = studentSignals(st);
  const p = studentRec(st, 0);
  const steps: Step[] = [];
  if (!st.apaar && st.status !== 'alumni')
    steps.push({ key: 'apaar', icon: 'file', tone: 'warning', label: 'APAAR ID missing', reason: 'Credits cannot reach the Academic Bank of Credits', verb: 'Request APAAR ID', action: one(REQUEST_APAAR, p) });
  if (attendance < 75)
    steps.push({
      key: 'att',
      icon: 'attendance',
      tone: attendance < 70 ? 'danger' : 'warning',
      label: `Attendance ${attendance}%`,
      reason: 'Below the 75% minimum',
      verb: 'Notify student',
      action: one(
        { ...NOTIFY, key: 'stu-att', item: 'Attendance below 75%', template: `Hi {name}, your attendance is ${attendance}%, below the 75% minimum. Please attend the remaining classes and see your mentor.` },
        p,
      ),
    });
  if (feeDue)
    steps.push({
      key: 'fee',
      icon: 'wallet',
      tone: 'warning',
      label: `Fee due ₹${feeDue.toLocaleString('en-IN')}`,
      reason: 'Instalment 2 is unpaid',
      verb: 'Notify student',
      action: one({ ...NOTIFY, key: 'stu-fee', item: 'Fee reminder', template: `Hi {name}, instalment 2 (₹${feeDue.toLocaleString('en-IN')}) is unpaid. Please pay in the Student portal.` }, p),
    });
  if (attendance < 70 && !st.hold) steps.push({ key: 'risk', icon: 'alert', tone: 'danger', label: 'Looks at risk', reason: 'Low attendance this term', verb: 'Flag as at risk', action: one(FLAG, p) });
  if (steps.length < 2 && st.status !== 'alumni')
    steps.push({ key: 'mentor', icon: 'user', tone: 'info', label: 'No mentor check-in', reason: 'Last one was over 30 days ago', verb: 'Assign mentor', action: one(ASSIGN, p) });
  return steps.slice(0, 3);
}

export function facultySteps(f: Faculty): Step[] {
  const { pendingScripts, unmarked, missingId } = facultySignals(f);
  const p = facultyRec(f, 0);
  const steps: Step[] = [];
  if (pendingScripts) steps.push({ key: 'marks', icon: 'check', tone: 'danger', label: `${pendingScripts} internal marks pending`, reason: 'Past the entry date', verb: 'Nudge', action: one(FNOTIFY_MARKS, p) });
  if (unmarked) steps.push({ key: 'att', icon: 'attendance', tone: 'warning', label: `${unmarked} classes with no attendance`, reason: 'From the last 7 days', verb: 'Nudge', action: one(FNOTIFY_ATT, p) });
  if (missingId) steps.push({ key: 'id', icon: 'file', tone: 'info', label: 'Scopus or ORCID ID missing', reason: 'Needed for NIRF and NAAC', verb: 'Request document', action: one(FREQUEST, p) });
  return steps.slice(0, 3);
}
