/**
 * “Approve event OD with KAI” (/admin/kai/event-od): built from the OD requests waiting for the HOD when the chat
 * opens. KAI checks each student against the OD cap and the classes they'll miss, approves the ones within the
 * rules, sends the over-cap ones to the Principal, reminds students whose proof is overdue, and tells the teachers.
 * Nothing changes until the HOD confirms; the lines are editable.
 */
import type { KaiTask } from '@/data/kaiTasks.sample';
import { HOD_SIGN } from '@/data/admin/approvals.sample';
import { activities } from '@/data/studentActivities.sample';
import { odRules } from '@/store/odRules';
import { approveOd, askForDoc, canApprove, classesMissed, docMissing, dayLabel, eventsFrom, overCap, proofOverdue, remindProof, studentOf, teachersAffected, toPrincipal, usedAfter, waitingForMe, type EventRow } from './eventOd';

const nm = (id: string) => studentOf(id)?.name ?? id;

export function eventOdChat(): KaiTask {
  const rules = odRules();
  const events = eventsFrom();
  const waiting = events.flatMap((e) => e.acts.filter(waitingForMe).map((a) => ({ e, a })));
  const ok = waiting.filter((x) => canApprove(x.e, x.a));
  const docs = waiting.filter((x) => docMissing(x.a) && !x.a.reminded);
  const over = waiting.filter((x) => !docMissing(x.a) && overCap(x.e, x.a));
  const proof = events.flatMap((e) => e.acts.filter((a) => proofOverdue(e, a) && !a.reminded).map((a) => ({ e, a })));
  const okEvents = [...new Set(ok.map((x) => x.e))];
  const teachers = [...new Set(okEvents.flatMap((e) => teachersAffected(e, ok.filter((x) => x.e === e).map((x) => x.a))))];
  const missed = ok.reduce((n, x) => n + classesMissed(x.e, x.a.studentId).length, 0);
  const line = (x: { e: EventRow; a: (typeof activities)[number] }) => {
    const m = classesMissed(x.e, x.a.studentId);
    return `${nm(x.a.studentId)} · ${x.e.title} · ${x.a.odUsed} → ${usedAfter(x.e, x.a)} of ${rules.cap} OD days · misses ${m.length ? m.map((c) => `${c.code} ${c.start}`).join(', ') : 'no classes'}`;
  };
  const byEvent = [...new Set(waiting.map((x) => x.e))].map((e) => `${waiting.filter((x) => x.e === e).length} for ${e.title.replace(/,.*$/, '')} (${e.dates.map(dayLabel).join(', ')})`).join(' and ');

  return {
    id: 'event-od',
    portal: 'admin',
    title: 'Approve event OD with KAI',
    from: { label: 'Events and OD', to: '/admin/campus/events' },
    sources: 'OD requests, OD days used, Psychology timetable, OD rules',
    noticed: waiting.length
      ? `${waiting.length} OD ${waiting.length === 1 ? 'request is' : 'requests are'} waiting for you: ${byEvent}. ${ok.length} ${ok.length === 1 ? 'is' : 'are'} ready to approve${over.length ? `; ${over.map((x) => nm(x.a.studentId)).join(' and ')} would go over the ${rules.cap}-day cap` : ''}${docs.length ? `; ${docs.map((x) => nm(x.a.studentId)).join(' and ')} still ${docs.length === 1 ? 'owes' : 'owe'} a document` : ''}.`
      : proof.length
        ? `No OD requests are waiting. ${proof.length} students still owe proof from an event.`
        : 'No OD requests are waiting, and all proof is in.',
    points: [
      ...ok.map((x) => `${nm(x.a.studentId)}: ${x.a.odUsed} → ${usedAfter(x.e, x.a)} of ${rules.cap} days · ${classesMissed(x.e, x.a.studentId).length} ${classesMissed(x.e, x.a.studentId).length === 1 ? 'class' : 'classes'} missed`),
      ...docs.map((x) => `${nm(x.a.studentId)}: ${x.a.missing?.toLowerCase()} not in yet`),
      ...over.map((x) => `${nm(x.a.studentId)}: would be ${usedAfter(x.e, x.a)} of ${rules.cap} days, so only the Principal can approve it`),
      ...(proof.length ? [`${proof.length} students haven’t sent proof for ${proof[0].e.title}`] : []),
    ].slice(0, 7),
    tiles: [
      { label: 'Waiting for you', value: String(waiting.length) },
      { label: 'Ready to approve', value: String(ok.length) },
      { label: 'Over the cap', value: String(over.length) },
      { label: 'Classes missed', value: String(missed) },
    ],
    actions: [
      ...(ok.length
        ? [
            {
              id: 'approve',
              kai: true,
              label: `Approve OD for the ${ok.length} ${ok.length === 1 ? 'student' : 'students'} ready`,
              why: 'Organiser’s letter on file; approved OD counts as present. Remove a line to leave it',
              draft: { title: 'Approve (one per line)', body: ok.map(line).join('\n') },
              done: `OD approved · ${teachers.join(', ') || 'their teachers'} see it on Student activities`,
            },
          ]
        : []),
      ...(over.length
        ? [
            {
              id: 'principal',
              kai: true,
              label: `Send ${over.length === 1 ? `${nm(over[0].a.studentId)}’s request` : `${over.length} over-cap requests`} to the Principal`,
              why: `Over the ${rules.cap}-day cap; only the Principal can approve`,
              draft: { title: 'Note to the Principal', body: `Dear Principal,\n\n${over.map((x) => `${nm(x.a.studentId)} has asked for OD for ${x.e.title} (${x.e.dates.map(dayLabel).join(', ')}). It would take them to ${usedAfter(x.e, x.a)} OD days this semester, over the cap of ${rules.cap}.`).join('\n')}\n\n{recommend}\n\n${HOD_SIGN}` },
              done: 'Sent to the Principal',
            },
          ]
        : []),
      ...(docs.length
        ? [
            {
              id: 'docs',
              label: `Ask ${docs.length === 1 ? nm(docs[0].a.studentId) : `${docs.length} students`} for the missing ${docs.length === 1 ? 'document' : 'documents'}`,
              why: docs.map((x) => `${nm(x.a.studentId)}: ${x.a.missing?.toLowerCase()}`).join(' · '),
              draft: { title: 'Message', body: `Hello {name},\n\nTo approve your OD for ${docs[0].e.title}, please upload the ${docs[0].a.missing?.replace(/^Letter/, 'letter')} on the Service & Support page by {by}.\n\n${HOD_SIGN}` },
              done: `Asked ${docs.length} ${docs.length === 1 ? 'student' : 'students'}`,
            },
          ]
        : []),
      ...(teachers.length
        ? [
            {
              id: 'teachers',
              label: `Tell the ${teachers.length} ${teachers.length === 1 ? 'teacher' : 'teachers'} whose classes they’ll miss`,
              why: teachers.join(', '),
              draft: { title: 'Message to teachers (KAI adds each teacher’s own students and classes)', body: `Hello {name},\n\nThese students are on approved OD and will miss your class:\n{students}\n\nApproved OD counts as present. {ask}\n\n${HOD_SIGN}` },
              done: `Told ${teachers.length} ${teachers.length === 1 ? 'teacher' : 'teachers'}`,
            },
          ]
        : []),
      ...(proof.length
        ? [
            {
              id: 'proof',
              label: `Remind the ${proof.length} students whose proof is overdue`,
              why: `${proof[0].e.title} · proof was due ${rules.proofDays} days after the event`,
              draft: { title: 'Reminder', body: `Hello {name},\n\nWe haven’t received your participation certificate for ${proof[0].e.title} yet. Please upload it on the Service & Support page this week; without it the OD lapses and the day counts as absent.\n\n${HOD_SIGN}` },
              done: `Reminded ${proof.length} students`,
            },
          ]
        : []),
    ],
    questions: [
      {
        id: 'recommend',
        step: 'Your view',
        ask: 'What should the note to the Principal recommend?',
        forAction: 'principal',
        options: [
          { id: 'yes', label: 'Recommend approving it', fill: { recommend: 'I recommend approving it: the student is representing the department and their attendance is above 75%.' } },
          { id: 'no', label: 'Recommend declining it', fill: { recommend: 'I don’t recommend it: the cap has already been used this semester.' } },
          { id: 'neutral', label: 'No recommendation, for your decision', fill: { recommend: 'I’m leaving this to your decision.' } },
        ],
      },
      {
        id: 'by',
        step: 'By when',
        ask: 'By when should they send it?',
        forAction: 'docs',
        options: [
          { id: 'wed', label: 'Wed 25 Nov', fill: { by: 'Wed 25 Nov' } },
          { id: 'thu', label: 'Thu 26 Nov', fill: { by: 'Thu 26 Nov' } },
          { id: 'day', label: 'The day before the event', fill: { by: 'the day before the event' } },
        ],
      },
      {
        id: 'ask',
        step: 'For teachers',
        ask: 'What should the teachers do about the missed classes?',
        forAction: 'teachers',
        options: [
          { id: 'notes', label: 'Share the class notes with them', fill: { ask: 'Please share the class notes with them afterwards.' } },
          { id: 'none', label: 'Nothing, it’s for their information', fill: { ask: 'No action needed.' } },
          { id: 'makeup', label: 'Let them take any quiz they miss later', fill: { ask: 'If there’s a quiz that day, please let them take it later.' } },
        ],
      },
    ],
    onConfirm: (_v, drafts) => {
      const now = eventsFrom();
      const find = (ln: string) => {
        const [who, title] = ln.split(' · ');
        const e = now.find((x) => x.title === title?.trim());
        const a = e?.acts.find((x) => nm(x.studentId) === who?.trim());
        return e && a ? { e, a } : null;
      };
      if (drafts.approve) {
        const hits = drafts.approve.split('\n').map(find).filter(Boolean) as { e: EventRow; a: (typeof activities)[number] }[];
        [...new Set(hits.map((h) => h.e))].forEach((e) => approveOd(e, hits.filter((h) => h.e === e && waitingForMe(h.a)).map((h) => h.a.id), 'with KAI'));
      }
      if (drafts.docs) docs.forEach((x) => askForDoc(x.e, x.a.id, 'with KAI'));
      if (drafts.principal) over.forEach((x) => toPrincipal(x.e, x.a.id, 'with KAI'));
      if (drafts.proof) [...new Set(proof.map((x) => x.e))].forEach((e) => remindProof(e, proof.filter((x) => x.e === e).map((x) => x.a.id)));
    },
  };
}
