import type { IconName } from '@/components/Icon';
import type { AdminRole } from '@/screens/admin/adminRole';

/* ───────── shared types (the intel Action queue uses these too) ───────── */
/** 'whatsapp' is a person's own push channel (Tune my brief); notices to students and staff stay email and in-app */
export type Channel = 'email' | 'inapp' | 'both' | 'whatsapp';
export type Recipient = { id: number; name: string; prog: string; val: string; last: string };
export type ActionState = 'todo' | 'sent' | 'done';
export type ActionType = 'notify' | 'request' | 'assign' | 'approve' | 'escalate' | 'schedule' | 'update' | 'followup';
export type Audience = 'students' | 'parents' | 'faculty' | 'staff';

export type ActionItem = {
  key: string;
  item: string;
  affected: string;
  owner: string;
  due: string;
  /** Primary verb on the row, e.g. Send follow-up */
  verb: string;
  /** Past tense used in the toast, e.g. "Follow-up sent" */
  sentLabel: string;
  noun: string;
  count: number;
  segment: string;
  progHead: string;
  col: string;
  fmt: 'amt' | 'att' | 'days' | 'num' | 'date' | 'txt';
  txt?: string[];
  outcome: string;
  template: string;
  fields: string[];
  channel: Channel;
  /** Approve a batch: no message, one decision */
  batch?: boolean;
  /** Rupee impact in lakh, tested against the role's approval limit */
  impactLakh?: number;
  impactText?: string;
  assignTo?: string[];
  people?: Recipient[];
  kind: 'student' | 'faculty';
  state: ActionState;
  statusText: string;
  history: { at: string; text: string }[];
  replies: number;
  acted: number;
  /** Catalogue type. Items without one behave as before (legacy intel actions). */
  type?: ActionType;
  audience?: Audience;
  /** 'update' actions: the field being changed and the choices for its new value */
  updateField?: { label: string; options: string[] };
};

/* ───────── the eight action types ───────── */
type TypeDef = {
  /** First is the default verb */
  verbs: string[];
  /** Past tense for the toast */
  sent: string;
  icon: IconName;
  outcome: string;
  template: string;
  fields: string[];
  /** Audit line. {who} {verb} {title} {count} {noun} {channel} */
  audit: string;
  /** Shows the message editor and channel list */
  message: boolean;
};
export const CATALOGUE: Record<ActionType, TypeDef> = {
  notify: {
    verbs: ['Notify'],
    sent: 'Notice sent',
    icon: 'bell',
    outcome: 'Read',
    template: 'Hi {name}, a quick note from the university about {title}. Please check the portal for details.',
    fields: ['name', 'programme'],
    audit: '{who} sent "{title}" to {count} {noun} via {channel}',
    message: true,
  },
  request: {
    verbs: ['Request'],
    sent: 'Request sent',
    icon: 'send',
    outcome: 'Submitted',
    template: 'Dear {name}, please submit the items for {title} by {due date}. Reply here if you need more time.',
    fields: ['name', 'due date'],
    audit: '{who} requested "{title}" from {count} {noun} via {channel}',
    message: true,
  },
  assign: {
    verbs: ['Assign'],
    sent: 'Assigned',
    icon: 'user',
    outcome: 'Accepted',
    template: 'Hi {name}, {mentor} has been assigned to you for {title}. Please book a short catch-up this week.',
    fields: ['name', 'mentor'],
    audit: '{who} assigned {count} {noun}: "{title}"',
    message: true,
  },
  approve: { verbs: ['Approve', 'Reject'], sent: 'Approved', icon: 'check', outcome: 'Paid out', template: '', fields: [], audit: '{who} {verb} "{title}" for {count} {noun}', message: false },
  escalate: {
    verbs: ['Escalate'],
    sent: 'Escalated',
    icon: 'alert',
    outcome: 'Resolved',
    template: 'Dear {name}, "{title}" has been escalated to you as it is past its target date. Please review it today.',
    fields: ['name'],
    audit: '{who} escalated "{title}" ({count} {noun}) via {channel}',
    message: true,
  },
  schedule: {
    verbs: ['Schedule'],
    sent: 'Scheduled',
    icon: 'calendar',
    outcome: 'Confirmed',
    template: 'Dear {name}, you are scheduled for {title} on {due date}. Please confirm or ask for another slot.',
    fields: ['name', 'due date'],
    audit: '{who} scheduled "{title}" for {count} {noun} via {channel}',
    message: true,
  },
  update: { verbs: ['Update'], sent: 'Record updated', icon: 'edit', outcome: 'Updated', template: '', fields: [], audit: '{who}: {title} on {count} {noun}', message: false },
  followup: {
    verbs: ['Follow up', 'Close'],
    sent: 'Follow-up sent',
    icon: 'refresh',
    outcome: 'Replied',
    template: 'Hi {name}, following up on {title}. Please reply or complete it this week so we can close it.',
    fields: ['name'],
    audit: '{who} followed up on "{title}" with {count} {noun} via {channel}',
    message: true,
  },
};

export const CH_LABEL: Record<Channel, string> = { email: 'Email', inapp: 'In-app', both: 'Email + in-app', whatsapp: 'WhatsApp' };
// Email and in-app only, or both together, for every audience. No SMS / WhatsApp.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export const channelsFor = (_audience: Audience | 'student' | 'faculty'): Channel[] => ['email', 'inapp', 'both'];
export const audienceOf = (it: ActionItem): Audience => it.audience ?? (it.kind === 'faculty' ? 'faculty' : 'students');
export const typeOf = (it: ActionItem): ActionType | undefined => it.type ?? (it.batch ? 'approve' : undefined);

const SINGULAR: Record<string, string> = {
  students: 'student',
  parents: 'parent',
  batches: 'batch',
  courses: 'course',
  refunds: 'refund',
  classes: 'class',
  papers: 'paper',
  items: 'item',
  requests: 'request',
  claims: 'claim',
  tasks: 'task',
  offices: 'office',
  evaluators: 'evaluator',
  owners: 'owner',
  'course owners': 'course owner',
  'criterion owners': 'criterion owner',
  'timetable owners': 'timetable owner',
  'exam cell members': 'exam cell member',
  'setters and moderators': 'setter or moderator',
};
/** Singular noun for a count of 1 ("1 student", not "1 students"). */
export const nounFor = (noun: string, n: number) => (n === 1 ? (SINGULAR[noun] ?? noun) : noun);

export const auditText = (type: ActionType | undefined, v: { who: string; verb: string; title: string; count: number; noun: string; channel?: string }) =>
  (type ? CATALOGUE[type].audit : '{who}: {verb} on "{title}" for {count} {noun} via {channel}')
    .replace('{who}', v.who)
    .replace(
      '{verb}',
      v.verb
        .toLowerCase()
        .replace(/^approve$/, 'approved')
        .replace(/^reject$/, 'rejected'),
    )
    .replace('{title}', v.title)
    .replace('{count}', String(v.count))
    .replace('{noun}', nounFor(v.noun, v.count))
    .replace('{channel}', v.channel ?? 'the portal');

/* ───────── a concrete action, defined by a screen ───────── */
export type ActionDefinition = {
  id: string;
  type: ActionType;
  title: string;
  audience: Audience;
  /** Who it goes to: a list, or a generator that is given the count */
  recipients?: Recipient[] | ((n: number) => Recipient[]);
  /** Count when recipients is a generator or left out */
  count?: number;
  /** Impact in ₹ Cr, tested against the role's approval limit */
  impactCr?: number;
  /** Shown text e.g. "21 Dec" */
  due?: string;
  owner?: string;
  /** Owner choices for assign and request */
  ownerOptions?: string[];
  verb?: string;
  template?: string;
  fields?: string[];
  outcome?: string;
  segment?: string;
  /** Recipient table columns */
  progHead?: string;
  col?: string;
  channel?: Channel;
  updateField?: { label: string; options: string[] };
};
const NOUN: Record<Audience, string> = { students: 'students', parents: 'parents', faculty: 'faculty', staff: 'staff' };

export function defineAction(d: ActionDefinition): ActionItem {
  const c = CATALOGUE[d.type];
  const people = Array.isArray(d.recipients) ? d.recipients : typeof d.recipients === 'function' ? d.recipients(d.count ?? 0) : undefined;
  const count = people?.length ?? d.count ?? 0;
  const faculty = d.audience === 'faculty' || d.audience === 'staff';
  const allowed = channelsFor(d.audience);
  const noun = NOUN[d.audience];
  return {
    key: d.id,
    item: d.title,
    affected: `${count.toLocaleString('en-IN')} ${noun}`,
    owner: d.owner ?? '',
    due: d.due ?? '',
    verb: d.verb ?? c.verbs[0],
    sentLabel: c.sent,
    noun,
    count,
    segment: d.segment ?? `${count.toLocaleString('en-IN')} ${noun}`,
    progHead: d.progHead ?? (faculty ? 'Department' : 'Programme'),
    col: d.col ?? 'Detail',
    fmt: 'txt',
    outcome: d.outcome ?? c.outcome,
    template: d.template ?? c.template.replace('{title}', d.title),
    fields: d.fields ?? c.fields,
    channel: d.channel && allowed.includes(d.channel) ? d.channel : allowed[0],
    batch: d.type === 'approve' ? true : undefined,
    impactLakh: d.impactCr !== undefined ? d.impactCr * 100 : undefined,
    impactText: d.impactCr !== undefined ? `₹${d.impactCr.toFixed(2)} Cr` : undefined,
    assignTo: d.ownerOptions,
    people,
    kind: faculty ? 'faculty' : 'student',
    state: 'todo',
    statusText: 'To do',
    history: [],
    replies: 0,
    acted: 0,
    type: d.type,
    audience: d.audience,
    updateField: d.updateField,
  };
}

/** The same action aimed at a chosen set of people (bulk bar or one row) */
export function forRecipients(it: ActionItem, people: Recipient[], segment?: string): ActionItem {
  return {
    ...it,
    people,
    count: people.length,
    affected: `${people.length.toLocaleString('en-IN')} ${nounFor(it.noun, people.length)}`,
    segment: segment ?? `${people.length.toLocaleString('en-IN')} ${nounFor(it.noun, people.length)} selected`,
  };
}

/* ───────── deterministic sample people (when a screen gives only a count) ───────── */
const FIRST = [
  'Aarav',
  'Ananya',
  'Rohan',
  'Priya',
  'Karthik',
  'Sneha',
  'Vikram',
  'Divya',
  'Arjun',
  'Meera',
  'Siddharth',
  'Kavya',
  'Rahul',
  'Ishita',
  'Aditya',
  'Neha',
  'Varun',
  'Pooja',
  'Harsh',
  'Lakshmi',
  'Nikhil',
  'Tanvi',
  'Manav',
  'Shreya',
];
const LAST = ['Sharma', 'Iyer', 'Reddy', 'Nair', 'Patel', 'Gupta', 'Menon', 'Kulkarni', 'Das', 'Rao', 'Singh', 'Joshi', 'Pillai', 'Bhat', 'Chopra', 'Verma', 'Naidu', 'Banerjee', 'Shetty', 'Desai'];
const PROGS = ['B.Tech CSE', 'BBA', 'BA Psychology', 'BCA', 'B.Tech ECE', 'B.Tech CSE (AI&ML)', 'B.Com', 'BA LL.B.'];
const PROGS_DEPT = ['B.Tech CSE', 'B.Tech CSE (AI&ML)', 'BCA'];
const DEPTS = ['Mechanical', 'Civil', 'ECE', 'Computing', 'Law', 'Business'];
const LAST_CONTACT = ['Never', '3 Dec', '8 Dec', '12 Dec', '14 Dec', '2 weeks ago', 'Yesterday'];

function seeded(seed: number) {
  let x = seed >>> 0;
  return () => {
    x = (x + 0x6d2b79f5) >>> 0;
    let r = Math.imul(x ^ (x >>> 15), 1 | x);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);
const inr = (n: number) => `₹${Math.round(n).toLocaleString('en-IN')}`;

export function makeRecipient(it: ActionItem, i: number, dept: boolean): Recipient {
  const r = seeded(hash(it.key) * 1000 + i);
  const f = FIRST[Math.floor(r() * FIRST.length)];
  const l = LAST[Math.floor(r() * LAST.length)];
  const fac = it.kind === 'faculty';
  const progs = dept ? PROGS_DEPT : PROGS;
  const name = fac ? `${r() < 0.5 ? 'Dr.' : 'Prof.'} ${f[0]}. ${l}` : `${f} ${l}`;
  const prog = fac ? DEPTS[Math.floor(r() * DEPTS.length)] : progs[Math.floor(r() * progs.length)];
  const val =
    it.fmt === 'amt'
      ? inr(8000 + Math.floor(r() * 90) * 1000)
      : it.fmt === 'att'
        ? `${(58 + r() * 16).toFixed(1)}%`
        : it.fmt === 'days'
          ? `${91 + Math.floor(r() * 120)} days`
          : it.fmt === 'num'
            ? String(1 + Math.floor(r() * 40))
            : it.fmt === 'date'
              ? `${10 + Math.floor(r() * 18)} Dec`
              : (it.txt ?? ['—'])[Math.floor(r() * (it.txt?.length ?? 1))];
  return { id: i, name, prog, val, last: LAST_CONTACT[Math.floor(r() * LAST_CONTACT.length)] };
}

/** Fill merge fields with one recipient's values */
export function fillMessage(msg: string, r: Recipient | undefined, it: ActionItem) {
  if (!r) return msg;
  const map: Record<string, string> = {
    metric: r.prog,
    name: r.name,
    programme: r.prog,
    amount: r.val,
    attendance: r.val,
    sessions: r.val,
    scripts: r.val,
    papers: r.val,
    reason: r.val,
    course: r.prog === 'Mechanical' ? 'ME302' : 'your course',
    paper: 'your paper',
    mentor: 'Dr. Suresh Rao',
    'due date': it.fmt === 'date' ? r.val : it.due,
  };
  return msg.replace(/\{([^}]+)\}/g, (m, k) => map[k] ?? m);
}

export type { AdminRole };
