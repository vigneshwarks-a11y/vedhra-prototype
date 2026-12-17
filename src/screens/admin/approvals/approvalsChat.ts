/**
 * “Clear today’s approvals with KAI” (/admin/kai/approvals): built from the live Approvals inbox when the chat opens.
 * KAI sorts the requests by what's ready, asks before drafting, and decides nothing until the HOD confirms.
 * Requests the HOD can't decide alone are recommended, and KAI can brief the Principal or the Controller on them.
 */
import type { KaiTask, TaskAction, TaskQuestion } from '@/data/kaiTasks.sample';
import { AP_KIND, HOD_SIGN } from '@/data/admin/approvals.sample';
import { approvalsSnapshot, approve, askInfo, daysLeft, dueText, failed, mine, type Approval } from './store';

const first = (a: Approval) => a.who.name.replace(/^(Dr\.|Prof\.|Ms\.|Mr\.|Mrs\.)\s+/, '').split(' ')[0];
/** A check the requester can fix by sending or paying something */
const fixable = (a: Approval) => failed(a).filter((c) => /not (uploaded|paid|attached)/i.test(c.text));
/** Lower-case the first letter only (keeps “14 Aug”, “₹500”) */
const lc = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const line = (a: Approval) => `${a.id} · ${a.title} · ${a.who.name} → ${mine(a) ? 'approve' : `recommend to the ${a.approver}`}`;

export function approvalsChat(): KaiTask {
  const pending = approvalsSnapshot().filter((a) => a.state === 'pending');
  const ready = pending.filter((a) => a.checks.length > 0 && failed(a).length === 0);
  const missing = pending.filter((a) => fixable(a).length > 0);
  const judgement = pending.filter((a) => !ready.includes(a) && !missing.includes(a));
  const soon = pending.filter((a) => daysLeft(a) <= 1);
  // Only requests going on past the HOD need briefing; the HOD decides the rest here
  const onward = pending.filter((a) => !mine(a));
  const approvers = [...new Set(onward.map((a) => a.approver))];

  const actions: TaskAction[] = [];
  const questions: TaskQuestion[] = [];

  if (ready.length)
    actions.push({
      id: 'ready',
      kai: true,
      label: `Approve or recommend the ${ready.length} ${ready.length === 1 ? 'request' : 'requests'} where every policy check is met`,
      why: 'Each is within policy and has its documents; delete a line below to leave it out',
      draft: { title: 'To approve (one per line)', body: ready.map(line).join('\n') },
      done: 'Done · requests you decide are approved and the requesters notified; the rest go on with your recommendation',
    });
  if (missing.length) {
    actions.push({
      id: 'missing',
      kai: true,
      label: `Ask for what’s missing on ${missing.length} ${missing.length === 1 ? 'request' : 'requests'}`,
      why: missing.map((a) => `${first(a)}: ${lc(fixable(a)[0].text)}`).join(' · '),
      draft: {
        title: 'Messages to send',
        body: missing
          .map(
            (a) =>
              `${a.id} → ${a.who.name}\nHi ${first(a)},\n\nYour request “${a.title}” is nearly ready. One thing is missing: ${lc(fixable(a)[0].text).replace(/ not (uploaded|paid|attached)$/i, '')}. Please send it {by} so I can decide in time.\n\n${HOD_SIGN}`,
          )
          .join('\n\n———\n\n'),
      },
      done: `${missing.length} ${missing.length === 1 ? 'message' : 'messages'} sent · the requests move to Waiting`,
    });
    questions.push({
      id: 'by',
      step: 'Deadline',
      ask: 'By when should they send it?',
      forAction: 'missing',
      options: [
        { id: 'tomorrow', label: 'By tomorrow, 17:00', fill: { by: 'by tomorrow, 17:00' } },
        { id: 'two', label: 'Within 2 working days', fill: { by: 'within 2 working days' } },
        { id: 'event', label: 'Before the decide-by date on each request', fill: { by: 'before the date on your request' } },
      ],
    });
  }
  if (approvers.length) {
    actions.push({
      id: 'approvers',
      label: `Brief the ${approvers.join(' and the ')} on the ${onward.length} ${onward.length === 1 ? 'request' : 'requests'} going to them`,
      why: onward.map((a) => `${a.id}: ${failed(a)[0] ? lc(failed(a)[0].text) : 'all checks met'}`).join(' · '),
      draft: {
        title: 'Note from the HOD',
        body: `Hello,\n\nThese Psychology requests need your approval after mine:\n\n${approvers
          .map(
            (ap) =>
              `${ap}\n${onward
                .filter((a) => a.approver === ap)
                .map((a) => `• ${a.title} (${a.who.name}), ${dueText(a).toLowerCase()}${failed(a).length ? `: ${lc(failed(a)[0].text)}` : ''}`)
                .join('\n')}`,
          )
          .join('\n\n')}\n\n{ask}\n\n${HOD_SIGN}`,
      },
      done: 'Sent to {who}',
    });
    questions.push(
      {
        id: 'who',
        step: 'Approvers',
        ask: 'Who should get it?',
        multi: true,
        forAction: 'approvers',
        options: approvers.map((ap) => ({ id: ap, label: ap, fill: { who: ap } })),
      },
      {
        id: 'ask',
        step: 'What you need',
        ask: 'What should the message ask them to do?',
        forAction: 'approvers',
        options: [
          { id: 'decide', label: 'Decide before the dates shown', fill: { ask: 'Please decide before the dates shown, or tell me what you need.' } },
          { id: 'call', label: 'Take 10 minutes with me today to go through them', fill: { ask: 'Could we take 10 minutes today to go through them together?' } },
          { id: 'fyi', label: 'Nothing, it’s for their information', fill: { ask: 'No action needed yet, this is for your information.' } },
        ],
      },
    );
  }

  return {
    id: 'approvals',
    portal: 'admin',
    title: 'Clear today’s approvals with KAI',
    from: { label: 'Approvals', to: '/admin/approvals' },
    sources: 'the Approvals inbox, the policies each request cites, and the attached documents',
    noticed: `${pending.length} ${pending.length === 1 ? 'request is' : 'requests are'} waiting for a decision. ${ready.length} meet every policy check, and ${soon.length} ${soon.length === 1 ? 'is' : 'are'} due today or tomorrow.`,
    points: [
      ...soon.map((a) => `${a.title} (${a.who.name}) · ${dueText(a).toLowerCase()}`),
      ...missing.filter((a) => !soon.includes(a)).map((a) => `${a.title}: ${lc(fixable(a)[0].text)}`),
      ...judgement.map((a) => `${AP_KIND[a.kind]} for ${a.who.name}: ${failed(a)[0] ? lc(failed(a)[0].text) : 'needs a judgement call'}`),
    ].slice(0, 5),
    tiles: [
      { label: 'To decide', value: String(pending.length) },
      { label: 'Due today or tomorrow', value: String(soon.length) },
      { label: 'All checks met', value: String(ready.length) },
      { label: 'Something missing', value: String(missing.length) },
    ],
    actions,
    questions,
    onConfirm: (_vars, drafts) => {
      const now = approvalsSnapshot();
      const byId = (id: string) => now.find((a) => a.id === id && a.state === 'pending');
      if (drafts.ready)
        drafts.ready.split('\n').forEach((ln) => {
          const a = byId(ln.split(' · ')[0].trim());
          if (a) approve(a, 'with KAI');
        });
      if (drafts.missing)
        drafts.missing.split(/\n+———\n+/).forEach((block) => {
          const m = block.match(/^(\S+) →[^\n]*\n([\s\S]+)$/);
          const a = m && byId(m[1]);
          if (a) askInfo(a, m![2].trim());
        });
    },
  };
}
