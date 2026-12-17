/**
 * SAMPLE DATA + LOGIC · Student KAI action registry (spec §6.1). Each action is declared once and used from chat,
 * from the KAI line and from item buttons. KAI fills what it already knows (screen, timetable, records), asks for the
 * rest in one card, and confirms by level: L0 just do it (Undo 10 s) · L1 one-tap Confirm · L2 review & Send ·
 * L3 summary + Confirm. Every L1–L3 run is written to the AI use log. Today: Wed 2 Dec 2026, 10:40.
 */
import { meals, weekMenu } from '@/data/student/campus.sample';
import { FEES, inr } from '@/data/student/fees.sample';
import { courseMarks } from '@/data/student/goals.sample';
import { studentCourses } from '@/data/student/courses.sample';
import { nextStepsAll } from '@/data/student/learn.sample';
import { logStudentUse } from '@/layout/askKai/kaiStatus';
import { watchPost } from '@/layout/askKai/watch';
import { learn } from '@/screens/student/learn/store';
import { campus, uid, type Card, type Level, type Topic } from '@/screens/student/campus/campusStore';

export type Row = [string, string];
export type Preview = { title: string; meta?: string; rows?: Row[]; rule?: string; to?: string; body?: string; confirm?: string; happens?: string[] };
export type KaiAction = {
  id: string;
  module: 'mess' | 'hostel' | 'fees' | 'academics';
  topic: Topic;
  /** Examples the intent router matches against (not regex) */
  intent: string[];
  level: Level;
  /** Fill slots from the message, the screen and records */
  slots: (text: string) => Record<string, string>;
  preview: (s: Record<string, string>) => Preview;
  /** Runs the action; returns the line shown on the card afterwards */
  run: (s: Record<string, string>, body?: string, msgId?: string) => string;
  undo?: (s: Record<string, string>) => void;
  /** Offered after success: label of the watch chip */
  watch?: string;
  log: (s: Record<string, string>) => string;
  /** Short reply line before the card */
  say?: (s: Record<string, string>) => string;
};

const NOW = '10:41';
const kai = (topic: Topic, text: string, card?: Card, extra: { source?: string; chips?: string[]; at?: string } = {}) => campus.post({ who: 'kai', topic, text, card, at: extra.at ?? NOW, source: extra.source, chips: extra.chips });

/* ───────────── Mess ───────────── */

const mealOf = (t: string) => (/breakfast|morning/.test(t) ? 'Breakfast' : /lunch|afternoon/.test(t) ? 'Lunch' : 'Dinner');
const mealInfo = (m: string) => meals.find((x) => x.name === m)!;
const CUTOFF: Record<string, string> = { Breakfast: '07:00', Lunch: '13:00', Dinner: '19:00' };
const CLOSES: Record<string, string> = { Breakfast: '09:30', Lunch: '14:30', Dinner: '21:30' };
const plus60 = (t: string) => `${String(Number(t.slice(0, 2)) + 1).padStart(2, '0')}${t.slice(2)}`;
/** The meal a complaint is about: the one just served (sample now 10:40 → breakfast). */
const lastMeal = () => 'Breakfast';

const MESS: KaiAction[] = [
  {
    id: 'mess.latePlate',
    module: 'mess',
    topic: 'campus',
    intent: ['keep my plate', 'i will be late for dinner', 'save my dinner', 'keep dinner for me', 'late for lunch keep food', 'hold my meal'],
    level: 'L1',
    slots: (t) => ({ meal: /lunch/.test(t) ? 'Lunch' : 'Dinner' }),
    preview: (s) => ({
      title: `Late plate · ${s.meal} today`,
      meta: `Mess 2 · ${mealInfo(s.meal).menu}`,
      rows: [['Keep', `1 plate · ${mealInfo(s.meal).menu.split(', ').slice(0, 3).join(', ')}`], ['Collect by', `${plus60(CLOSES[s.meal])} at the counter`]],
      rule: `Request by ${CUTOFF[s.meal]} for ${s.meal.toLowerCase()}; collect within 60 min after closing (${CLOSES[s.meal]}).`,
      confirm: 'Confirm late plate',
    }),
    say: (s) => `${s.meal} closes at ${CLOSES[s.meal]}, so I’ll keep a plate for you.`,
    run: (s) => {
      campus.later(9000, () => kai('campus', `Reminder: your ${s.meal.toLowerCase()} plate is at the Mess 2 counter until ${plus60(CLOSES[s.meal])}.`, undefined, { at: s.meal === 'Dinner' ? '21:15' : '14:15' }));
      return `Done ✓ Your plate is kept. I’ll remind you at ${s.meal === 'Dinner' ? '21:15' : '14:15'}.`;
    },
    log: (s) => `Late plate · ${s.meal} today`,
  },
  {
    id: 'mess.packed',
    module: 'mess',
    topic: 'campus',
    intent: ['packed meal', 'i am sick can i get food in my room', 'parcel my lunch', 'send food i am unwell', 'packed dinner exam'],
    level: 'L1',
    slots: (t) => ({ meal: /lunch/.test(t) ? 'Lunch' : /breakfast/.test(t) ? 'Breakfast' : 'Lunch', reason: /exam/.test(t) ? 'Exam' : 'Unwell' }),
    preview: (s) => ({ title: `Packed meal · ${s.meal} today`, meta: `Reason: ${s.reason.toLowerCase()}`, rows: [['Collect', 'Mess 2 counter, or your roommate Rohan M can collect it'], ['Ready', `From ${s.meal === 'Lunch' ? '12:30' : '19:30'}`]], rule: 'Packed meals are for students who are unwell or have an exam at mealtime.', confirm: 'Confirm packed meal' }),
    run: () => 'Done ✓ Packed meal ordered. Feel better soon. If you need the medical room, it’s in the Admin block, ground floor, open 24 hours.',
    log: (s) => `Packed meal · ${s.meal}`,
  },
  {
    id: 'mess.off',
    module: 'mess',
    topic: 'campus',
    intent: ['mess off', 'mark mess-off', 'skip meals this weekend', 'i won’t eat in the mess', 'mess off saturday dinner', 'mark saturday dinner off'],
    level: 'L1',
    slots: (t) => (/fri.*sun|home/.test(t) ? { when: 'Fri 4 Dec dinner to Sun 6 Dec lunch · 6 meals', rebate: '₹240' } : { when: /weekend/.test(t) ? 'Sat 5 Dec · all meals' : /sunday/.test(t) ? 'Sun 6 Dec · all meals' : 'Sat 5 Dec · dinner', rebate: /weekend|all/.test(t) ? '₹200' : '₹40' }),
    preview: (s) => ({ title: `Mess-off · ${s.when}`, rows: [['Rebate', s.rebate], ['Left this month', '4 of 6 days before this']], rule: 'At least 24 h before the meal; 6 mess-off days a month.', confirm: 'Confirm mess-off' }),
    say: (s) => (s.when.includes('6 meals') ? 'And mess-off for the meals you’ll miss:' : s.when.includes('dinner') ? 'Saturday dinner overlaps something on your calendar, so you’d miss it anyway.' : `Mess-off for ${s.when}.`),
    run: (s) => `Done ✓ Mess-off set for ${s.when}. Rebate ${s.rebate}.`,
    undo: () => undefined,
    log: (s) => `Mess-off · ${s.when}`,
  },
  {
    id: 'mess.problem',
    module: 'mess',
    topic: 'requests',
    intent: ['hair in my food', 'found a hair in my dal', 'insect in food', 'dal ran out', 'plates are dirty', 'food was cold', 'water cooler not working in mess', 'food was bad', 'report a problem with the food', 'complaint about mess food'],
    level: 'L2',
    slots: (t) => ({ meal: /dinner/.test(t) ? 'Dinner' : /lunch/.test(t) ? 'Lunch' : lastMeal(), issue: /hair/.test(t) ? 'Hair in the food' : /insect|cockroach|fly/.test(t) ? 'Insect in the food' : /ran out|finished/.test(t) ? 'Item ran out' : /plate|dirty/.test(t) ? 'Dirty plates' : /cooler|water/.test(t) ? 'Water cooler not working' : 'Food quality' }),
    preview: (s) => ({
      title: `Report · Mess 2 · ${s.meal.toLowerCase()} today`,
      to: 'Mess committee (hygiene issues reach them the same day)',
      body: `Mess 2 · ${s.meal} · Wed 2 Dec · ${s.issue}.\n${s.issue === 'Hair in the food' ? 'Found a hair in my food at the counter.' : 'Please look into this.'}\nPhoto: add one if you have it.\nArjun R, Block C 214`,
      rule: 'A photo helps the committee act faster. Your name is shared with the committee only.',
      confirm: 'Send',
    }),
    say: () => 'Sorry about that. I’ll report it to the mess committee:',
    run: (s) => {
      campus.later(8000, () => kai('requests', 'The mess committee replied: kitchen staff have been reminded about hair caps, and the supervisor will check the line tomorrow. Want to rate tomorrow’s lunch?', undefined, { at: 'Thu 3 Dec · 09:30', chips: ['Rate tomorrow’s lunch'] }));
      return `Sent ✓ Reported to the mess committee (${s.issue.toLowerCase()}). I’ll tell you when they reply.`;
    },
    log: (s) => `Mess problem reported · ${s.issue}`,
  },
  {
    id: 'mess.rate',
    module: 'mess',
    topic: 'campus',
    intent: ['rate today’s lunch', 'rate the food', 'rate breakfast', 'food was good today', 'rate tomorrow’s lunch'],
    level: 'L0',
    slots: (t) => ({ meal: mealOf(t), stars: /bad|poor|terrible/.test(t) ? '2' : '4' }),
    preview: (s) => ({ title: `Rating · ${s.meal}`, rows: [['Rating', `${s.stars} of 5 · anonymous`]] }),
    run: (s) => `Rated ${s.meal.toLowerCase()} ${s.stars} of 5 ✓ Anonymous; the committee sees totals on Monday.`,
    undo: () => undefined,
    log: (s) => `Rated ${s.meal}`,
  },
  {
    id: 'study.block',
    module: 'academics',
    topic: 'academics',
    intent: ['add a study block tonight', 'add a study block', 'add to my plan', 'add to my study plan', 'block time to study tonight', 'schedule study time tonight'],
    level: 'L0',
    slots: (t) => {
      const named = t.match(/[“"](.+?)[”"]/)?.[1];
      const course = t.match(/\b(cs-\d{3})\b/)?.[1]?.toUpperCase() ?? '';
      const tomorrow = /tomorrow/.test(t);
      // Subject and length from the clarify step (“for operating systems”, “1 hour”)
      const subj = studentCourses.find((c) => t.includes(c.title.toLowerCase()) || (c.title === 'Database Management Systems' && /\bdbms\b/.test(t)));
      const mins = /90 ?min/.test(t) ? 90 : /\b(1 hour|60 ?min)\b/.test(t) ? 60 : 45;
      const endMin = 19 * 60 + mins;
      return { id: uid('st'), title: named ? nextStepsAll.find((x) => x.title.toLowerCase() === named)?.title ?? named[0].toUpperCase() + named.slice(1) : subj ? `${subj.title} revision` : 'Study block', course: course || subj?.code || '', iso: tomorrow ? '2026-12-03' : '2026-12-02', day: tomorrow ? 'Tomorrow' : 'Tonight', time: '19:00', end: `${String(Math.floor(endMin / 60)).padStart(2, '0')}:${String(endMin % 60).padStart(2, '0')}`, mins: String(mins) };
    },
    preview: (s) => ({ title: `Study block · ${s.day} ${s.time}–${s.end}`, rows: [['What', s.title], ['When', `${s.day}, ${s.time}–${s.end} · you’re free then`]] }),
    run: (s) => {
      learn.addTasks([{ id: s.id, title: s.title, iso: s.iso, time: s.time, mins: Number(s.mins) || 45, kind: 'other', course: s.course || undefined, kai: true }]);
      return `Added to your study plan ✓ ${s.day}, ${s.time}–${s.end} · ${s.title}`;
    },
    undo: (s) => learn.removeTasks([s.id]),
    log: (s) => `Study block · ${s.title}`,
  },
  {
    id: 'mess.guest',
    module: 'mess',
    topic: 'money',
    intent: ['guest meal for my parents', 'my parents are visiting can they eat', 'guest lunch pass', 'meal for a guest'],
    level: 'L3',
    slots: (t) => ({ day: /saturday/.test(t) ? 'Sat 5 Dec' : 'Sun 6 Dec', meal: /dinner/.test(t) ? 'Dinner' : 'Lunch', guests: /parents|two|2/.test(t) ? '2' : '1' }),
    preview: (s) => ({ title: `Guest meal pass · ${s.day}, ${s.meal.toLowerCase()}`, rows: [['Guests', s.guests], ['Charge', `₹${120 * Number(s.guests)} to your mess account`]], happens: [`₹${120 * Number(s.guests)} is added to your December mess bill`, 'Guests show the pass at the Mess 2 counter', 'Can’t be refunded after the meal starts'], confirm: `Confirm · ₹${120 * Number(s.guests)}` }),
    run: (s) => `Done ✓ Guest pass for ${s.guests} on ${s.day}, ${s.meal.toLowerCase()}. Show it at the counter.`,
    log: (s) => `Guest meal pass · ${s.day} · ${s.guests}`,
  },
  {
    id: 'mess.diet',
    module: 'mess',
    topic: 'requests',
    intent: ['switch me to non-veg plan', 'change my mess plan', 'change diet to jain', 'move to non veg mess'],
    level: 'L2',
    slots: (t) => ({ plan: /jain/.test(t) ? 'Jain' : /veg(?!.*non)/.test(t) && !/non/.test(t) ? 'Veg' : 'Non-veg' }),
    preview: (s) => ({ title: `Change mess plan to ${s.plan}`, to: 'Mess office', body: `Please move me from the Veg plan to the ${s.plan} plan from the next billing cycle (1 Jan).\nArjun R, Block C 214`, rule: 'Plan changes start from the next billing cycle.', confirm: 'Send' }),
    run: (s) => `Sent ✓ The mess office will switch you to ${s.plan} from 1 Jan.`,
    log: (s) => `Mess plan change · ${s.plan}`,
  },
];

/* ───────────── Hostel ───────────── */

const HOSTEL: KaiAction[] = [
  {
    id: 'hostel.issue',
    module: 'hostel',
    topic: 'requests',
    intent: ['my fan is broken', 'fan making noise', 'light not working in my room', 'tap is leaking', 'room switch broken', 'wifi not working in my room', 'wi-fi isn’t working in my room', 'internet not working in my room', 'report a problem in my room'],
    level: 'L2',
    slots: (t) => ({ issue: /fan/.test(t) ? 'Ceiling fan making a loud noise' : /light|bulb|tube/.test(t) ? 'Room light not working' : /tap|leak|water/.test(t) ? 'Tap leaking' : /switch|socket/.test(t) ? 'Switch board broken' : /wi.?fi|internet/.test(t) ? 'Wi-Fi not working' : 'Room repair', visit: 'Thu 3 Dec · 09:00–11:00' }),
    preview: (s) => ({ title: `Hostel request · ${s.issue}`, to: 'Hostel maintenance · Block C', rows: [['Room', 'Block C · 214'], ['Best time to visit', `${s.visit} (you’re in class from 09:00; Rohan M is in)`]], body: `${s.issue} in C-214. Started this week. Please visit ${s.visit}.\nPhoto: add one if you have it.`, confirm: 'Send' }),
    run: (s) => {
      const id = `K42-IS-0${44 + campus.get().tickets.length}`;
      campus.addTicket({ id, title: s.issue, room: 'C-214', visit: s.visit, status: 'Raised', team: 'Hostel maintenance' });
      kai('requests', `Raised ${id}.`, { type: 'ticket', ticketId: id }, { chips: ['Tell me when it’s fixed'] });
      return `Sent ✓ ${id} is with hostel maintenance.`;
    },
    watch: 'Tell me when it’s fixed',
    log: (s) => `Hostel request · ${s.issue}`,
  },
  {
    id: 'hostel.leave',
    module: 'hostel',
    topic: 'requests',
    intent: ['i am going home friday to sunday', 'going home this weekend', 'request leave from hostel', 'home leave', 'night out request', 'i will be away from hostel'],
    level: 'L2',
    slots: (t) => (/night.?out/.test(t) && !/home/.test(t) ? { kind: 'Night-out', from: 'Sat 5 Dec · 18:30', to: 'Sat 5 Dec · 22:30', where: 'Indiranagar' } : { kind: 'Home leave', from: 'Fri 4 Dec · 17:00', to: 'Sun 6 Dec · 20:00', where: 'Home' }),
    preview: (s) => ({ title: `${s.kind} request`, to: 'Warden · Mr. Prakash', rows: [['From', s.from], ['Back', s.to], ['Going to', s.where]], body: `${s.kind} from ${s.from} to ${s.to}. ${s.kind === 'Home leave' ? 'Going home for the weekend; my parents know.' : ''}\nArjun R, Block C 214`, rule: s.kind === 'Home leave' ? 'Your DBMS lab on Friday ends at 16:00, so you have time to leave.' : 'Back before the 23:00 curfew.', confirm: 'Send' }),
    say: (s) => (s.kind === 'Home leave' ? 'I’ll request leave from the hostel and mark mess-off for the 6 meals you’ll miss (saves ₹240).' : 'Here’s the night-out request:'),
    run: (s) => {
      if (s.kind === 'Home leave') campus.later(7000, () => kai('requests', 'Leave approved ✓ Mess-off is set. Your DBMS lab on Friday ends at 16:00, so you have time to leave.', undefined, { at: '14:20' }));
      return `Sent ✓ ${s.kind} request is with the warden.`;
    },
    log: (s) => `${s.kind} request · ${s.from}`,
  },
  {
    id: 'hostel.guest',
    module: 'hostel',
    topic: 'requests',
    intent: ['can my parents stay overnight', 'register a guest', 'my friend is visiting', 'guest in hostel'],
    level: 'L2',
    slots: (t) => ({ who: /parent|mother|father|mom|dad/.test(t) ? 'Parents' : 'Friend', day: 'Sun 6 Dec' }),
    preview: (s) => ({ title: `Guest registration · ${s.who}`, to: 'Warden · Mr. Prakash', rows: [['When', `${s.day} · 10:00–19:00`], ['Where', 'Block C common room']], body: `${s.who} visiting on ${s.day}, 10:00–19:00. ${s.who === 'Parents' ? 'They’d like to stay overnight at the campus guest house.' : ''}\nArjun R, Block C 214`, rule: 'Guests can’t stay in rooms overnight. Parents can stay at the guest house with 2 days’ notice.', confirm: 'Send' }),
    say: () => 'Guests can’t stay overnight in rooms, but parents can stay at the guest house with 2 days’ notice.',
    run: (s) => `Sent ✓ Guest registration for ${s.who.toLowerCase()} on ${s.day}.`,
    log: (s) => `Guest registration · ${s.who}`,
  },
  {
    id: 'hostel.room',
    module: 'hostel',
    topic: 'requests',
    intent: ['i want to change rooms', 'room change request', 'move to another room', 'change my roommate'],
    level: 'L2',
    slots: () => ({}),
    preview: () => ({ title: 'Room change request', to: 'Hostel office', body: 'I’d like to request a room change for the next term. Reason: (add yours).\nArjun R, Block C 214', rule: 'Room changes open in the first week of the next term; the office replies within 5 working days.', confirm: 'Send' }),
    run: () => 'Sent ✓ Your room change request is with the hostel office.',
    log: () => 'Room change request',
  },
];

/* ───────────── Fees ───────────── */

const FEES_ACTIONS: KaiAction[] = [
  {
    id: 'fees.split',
    module: 'fees',
    topic: 'money',
    intent: ['split my fee', 'pay in instalments', 'can i pay later', 'instalment plan', 'pay the fee in two parts'],
    level: 'L3',
    slots: () => ({}),
    preview: () => ({ title: 'Instalment plan · Autumn 2026', rows: [['Instalment 1', `${inr(FEES.instalment)} · now`], ['Instalment 2', `${inr(FEES.instalment)} · by 15 Jan 2027`], ['Late fee', 'None if set up by Mon 7 Dec']], happens: ['Your ₹34,200 due on 15 Dec becomes two payments of ₹17,100', 'The first payment opens on the payment screen', 'Cancelling the plan later needs Finance'], confirm: 'Set up the plan' }),
    run: () => 'Done ✓ Plan set up. Pay instalment 1 from Fee Payment when you’re ready; I’ll remind you 7 days and 1 day before each due date.',
    log: () => 'Instalment plan set up',
  },
  {
    id: 'fees.pay',
    module: 'fees',
    topic: 'money',
    intent: ['pay my fee', 'pay now', 'pay the outstanding fee', 'make a payment'],
    level: 'L3',
    slots: () => ({}),
    preview: () => ({ title: `Pay ${inr(FEES.due)}`, rows: [['For', 'Autumn 2026 balance'], ['Due', '15 Dec']], happens: ['Opens the payment screen with the amount filled in', 'You pay there with UPI, net banking or card', 'The receipt comes to arjun.r@ken.edu'], confirm: 'Go to payment' }),
    run: () => 'Opening the payment screen…',
    log: () => 'Started fee payment',
  },
  {
    id: 'fees.receipt',
    module: 'fees',
    topic: 'money',
    intent: ['download receipt', 'fee receipt for education loan', 'fee certificate', 'payment receipt'],
    level: 'L0',
    slots: () => ({}),
    preview: () => ({ title: 'Fee receipt · RC-2026-08814', rows: [['Paid', '₹24,000 · 18 Aug 2026 · UPI']] }),
    run: () => 'Downloaded ✓ Receipt RC-2026-08814 (₹24,000). For an education loan, the bank may also want the fee certificate; say “fee certificate” and I’ll get it.',
    log: () => 'Downloaded fee receipt',
  },
  {
    id: 'fees.dispute',
    module: 'fees',
    topic: 'money',
    intent: ['i paid but it shows pending', 'payment shows failed but money was deducted', 'paid but not updated', 'transaction failed money taken'],
    level: 'L2',
    slots: () => ({ txn: 'UTR 4339 2187 6610', amount: '₹17,100', when: 'today 09:52' }),
    preview: (s) => ({ title: 'Payment dispute', to: 'Finance office', rows: [['Amount', s.amount], ['When', s.when], ['Reference', s.txn]], body: `My ${s.amount} UPI payment ${s.when} shows Failed on the portal, but the money was taken (${s.txn}). Please match it and send the receipt.\nArjun R`, rule: 'The gateway confirms success, so don’t pay again.', confirm: 'Send' }),
    say: () => 'The payment gateway confirms it went through, so please don’t pay again. I’ll send Finance the reference:',
    run: () => {
      campus.later(8000, () => kai('money', 'Finance matched your payment ✓ Receipt RC-2026-12031 is in your email.', undefined, { at: '16:05' }));
      return 'Sent ✓ Finance usually matches it within 24 hours.';
    },
    log: () => 'Payment dispute · Finance',
  },
  {
    id: 'fees.scholarship',
    module: 'fees',
    topic: 'money',
    intent: ['is my scholarship applied', 'scholarship status', 'send income certificate', 'merit scholarship'],
    level: 'L2',
    slots: () => ({}),
    preview: () => ({ title: 'Reply on SR-3102 · merit scholarship', to: 'Finance · Kavya M', rows: [['Attaching', 'Income certificate 2025–26 (from your documents, 12 Aug)']], body: 'Hi Kavya, attached is my 2025–26 income certificate for the merit scholarship.\nArjun R', rule: 'Your scholarship comes off what you owe once Finance has this.', confirm: 'Send' }),
    say: () => 'Not yet: Finance is waiting for your income certificate (SR-3102). I found it in your documents:',
    run: () => 'Sent ✓ I’ll tell you when Finance applies the scholarship.',
    log: () => 'Scholarship document sent',
  },
];

/* ───────────── Academics ───────────── */

const ACADEMICS: KaiAction[] = [
  {
    id: 'acad.leaveLetter',
    module: 'academics',
    topic: 'academics',
    intent: ['write a leave letter to my hod', 'leave application for college', 'letter for leave', 'medical leave letter', 'duty leave letter', 'apply for leave on friday', 'duty leave for the debate', 'apply leave'],
    level: 'L2',
    slots: (t) => ({ reason: /medical|sick|unwell/.test(t) ? 'medical' : /debate|event|hackathon|duty/.test(t) ? 'duty' : 'personal', dates: 'Fri 4 Dec' }),
    preview: (s) => ({
      title: `Leave letter · ${s.dates}`,
      to: 'Dr. Rao · HoD, Computer Science',
      body: `Dear Dr. Rao,\n\nI request ${s.reason === 'duty' ? 'duty leave' : 'leave'} on ${s.dates} ${s.reason === 'medical' ? 'as I am unwell (medical certificate attached)' : s.reason === 'duty' ? 'to represent the department at the inter-college debate (invitation attached)' : 'for a personal reason'}. I will miss DBMS, Software Engineering and the OS lab, and I will catch up on the material.\n\nThank you,\nArjun R\nB.Tech CS, Semester 6 · CS23-041`,
      rule: 'Duty leave counts as present once approved. Medical leave needs a certificate.',
      confirm: 'Send',
    }),
    run: () => 'Sent ✓ Dr. Rao usually replies within a day. I’ll tell you when the leave is approved.',
    log: (s) => `Leave letter · ${s.dates}`,
  },
];

export const ACTIONS: KaiAction[] = [...MESS, ...HOSTEL, ...FEES_ACTIONS, ...ACADEMICS];
export const actionById = (id: string) => ACTIONS.find((a) => a.id === id);

/* ───────────── Intent router (examples, not regex) ───────────── */

const STOP = new Set(['the', 'and', 'for', 'my', 'me', 'is', 'a', 'an', 'to', 'i', 'it', 'in', 'of', 'on', 'can', 'will', 'be', 'am', 'are', 'this', 'that', 'please', 'kai', 'you', 'do', 'get', 'with', 'from', 'at', 'have', 'some']);
const stem = (w: string) => w.replace(/['’]s$/, '').replace(/(ing|ed|es|s)$/, '');
const words = (t: string) => t.toLowerCase().replace(/[^a-z0-9\s-]/g, ' ').split(/\s+/).filter((w) => !STOP.has(w)).map(stem).filter((w) => w.length > 1 && !STOP.has(w));

/** Best action for a message: token overlap with each example, normalised by the example’s length. */
export function matchAction(text: string): KaiAction | null {
  const m = new Set(words(text));
  let best: { a: KaiAction; score: number } | null = null;
  for (const a of ACTIONS) {
    for (const ex of a.intent) {
      const w = words(ex);
      if (!w.length) continue;
      const hit = w.filter((x) => m.has(x)).length;
      const score = hit / w.length + (hit >= 2 ? 0.15 : 0);
      if (!best || score > best.score) best = { a, score };
    }
  }
  return best && best.score >= 0.6 ? best.a : null;
}

/* ───────────── Running actions ───────────── */

/** Posts the action’s card (L0 runs straight away with Undo; L1–L3 wait for the student). */
export function startAction(a: KaiAction, text: string) {
  const slots = a.slots(text.toLowerCase());
  const p = a.preview(slots);
  if (a.level === 'L0') {
    const note = a.run(slots);
    campus.post({ who: 'kai', topic: a.topic, at: NOW, card: { type: 'action', actionId: a.id, slots, state: 'done', note } });
    return;
  }
  campus.post({ who: 'kai', topic: a.topic, at: NOW, text: a.say?.(slots), card: { type: 'action', actionId: a.id, slots, state: 'open', body: p.body } });
  if (a.id === 'hostel.leave' && slots.kind === 'Home leave') startAction(actionById('mess.off')!, 'mess off home fri to sun');
}

export function confirmAction(msgId: string, actionId: string, slots: Record<string, string>, body?: string) {
  const a = actionById(actionId);
  if (!a) return;
  const note = a.run(slots, body, msgId);
  campus.updateCard(msgId, { state: 'done', note, body } as Partial<Card>);
  logStudentUse(`${a.level} · ${a.log(slots)}`, `KAI chat · ${a.module}`);
  if (a.id === 'fees.pay') window.location.hash = '#/student/fees?pay=1';
}

export function undoAction(msgId: string, actionId: string, slots: Record<string, string>) {
  actionById(actionId)?.undo?.(slots);
  campus.updateCard(msgId, { state: 'undone', note: 'Undone.' } as Partial<Card>);
}

/* ───────────── Watches (spec §7) ───────────── */

export function watch(label: string, kind: 'status' | 'time' | 'match' | 'threshold', topic: Topic, until?: string) {
  const id = uid('w');
  campus.addWatch({ id, label, kind, topic, until, created: 'Wed 2 Dec' });
  campus.post({ who: 'kai', topic, at: NOW, text: 'I’ll keep an eye on it.', card: { type: 'watch', watchId: id } });
  return id;
}

/** “Tell me when it’s fixed”: watch the latest hostel ticket, then post the updates. */
export function watchLatestTicket() {
  const t = campus.get().tickets.slice(-1)[0];
  if (!t) return false;
  const id = watch(`${t.id} · ${t.title.toLowerCase()} · until it’s fixed`, 'status', 'requests');
  campus.later(5000, () => {
    if (campus.get().watches.find((w) => w.id === id)?.stopped) return;
    campus.updateTicket(t.id, { status: 'Visit booked' });
    watchPost(id, 'requests', `Maintenance booked a visit for ${t.visit}. Rohan will be in the room.`, { type: 'ticket', ticketId: t.id }, { at: '15:40' });
  });
  campus.later(11000, () => {
    if (campus.get().watches.find((w) => w.id === id)?.stopped) return;
    campus.updateTicket(t.id, { status: 'Fixed' });
    watchPost(id, 'requests', `Your ${t.title.toLowerCase().includes('fan') ? 'fan' : 'request'} ${t.id} is fixed ✓`, { type: 'ticket', ticketId: t.id }, { at: 'Thu 3 Dec · 10:20', chips: ['Close the request'] });
    campus.stopWatch(id);
  });
  return true;
}

/** Menu match: “tell me when biryani is on”. */
export function watchMenu(item: string) {
  const it = item.toLowerCase();
  const hit = weekMenu.find((d) => `${d.b} ${d.l} ${d.d}`.toLowerCase().includes(it));
  const where = hit ? (hit.b.toLowerCase().includes(it) ? 'breakfast' : hit.l.toLowerCase().includes(it) ? 'lunch' : 'dinner') : '';
  kai('campus', hit ? `${item[0].toUpperCase()}${item.slice(1)} is on ${hit.day} ${hit.day.includes('Mon') ? 'Nov' : 'Dec'} ${where} this week.` : `${item[0].toUpperCase()}${item.slice(1)} isn’t on this week’s Mess 2 menu.`, undefined, { source: 'Mess 2 menu · updated 07:30' });
  const id = watch(`${item} on the Mess 2 menu`, 'match', 'campus', 'until you stop it');
  // The mess posts next week’s menu overnight: the match comes in at 05:50 and waits for quiet hours to end
  campus.later(9000, () =>
    watchPost(id, 'campus', `Next week’s Mess 2 menu is out: ${item} is on Wed 9 Dec lunch.`, undefined, { at: 'Thu 3 Dec · 05:50', source: 'Mess 2 menu · week of 7 Dec', chips: ['What’s on the menu this week?'] }),
  );
}

/* ───────────── Attendance what-if (spec §9.3) ───────────── */

/** Friday’s classes and what missing them does, per subject (75% to sit the end-sem). */
export function whatIfFriday() {
  const fri = [
    { code: 'CS-603', name: 'DBMS', time: '09:00' },
    { code: 'CS-605', name: 'Software Engineering', time: '10:00' },
    { code: 'CS-602', name: 'Operating Systems lab', time: '14:00–16:00' },
  ];
  return fri.map((f) => {
    const c = courseMarks.find((x) => x.code === f.code)!;
    const now = (c.attended / c.held) * 100;
    const after = (c.attended / (c.held + 1)) * 100;
    return { ...f, now, after };
  });
}

export { kai as postKai };
