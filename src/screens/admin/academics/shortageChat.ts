/**
 * “Act on the shortage list with KAI” (/admin/kai/shortage): built from the attendance rows when the chat opens.
 * KAI credits approved OD and leave the register still shows as absent, and drafts notices to everyone still
 * below 75%. It asks who to copy (parents only where consent is on file) and changes nothing until the HOD confirms.
 */
import type { KaiTask } from '@/data/kaiTasks.sample';
import { HOD_SIGN } from '@/data/admin/approvals.sample';
import { creditSessions } from '@/store/attendance';
import { attendanceRows, band, creditable, pctText, toRecover } from './attendanceRows';

export function shortageChat(): KaiTask {
  const rows = attendanceRows();
  const short = rows.filter((r) => band(r) !== 'ok').sort((a, b) => a.pct - b.pct);
  const toCredit = short.filter((r) => creditable(r).length);
  // After crediting, who would still be short
  const after = short.filter((r) => {
    const n = creditable(r).reduce((s, c) => s + c.sessions, 0);
    return ((r.attended + r.credited + n) / r.marked) * 100 < 75;
  });
  const low = short.filter((r) => band(r) === 'low');
  const creditLine = (r: (typeof short)[number]) => {
    const c = creditable(r)[0];
    return `${r.name} · ${r.course} · ${c.sessions} ${c.sessions === 1 ? 'session' : 'sessions'} · ${c.kind} approved (${pctText(r.pct)} → ${pctText(((r.attended + r.credited + c.sessions) / r.marked) * 100)})`;
  };

  return {
    id: 'shortage',
    portal: 'admin',
    title: 'Act on the shortage list with KAI',
    from: { label: 'Attendance', to: '/admin/academics/attendance' },
    sources: 'attendance registers, approved OD and leave, condonation requests',
    noticed: short.length
      ? `${short.length} ${short.length === 1 ? 'student is' : 'students are'} below 75% in a Psychology course. ${toCredit.length ? `${toCredit.length} of them ${toCredit.length === 1 ? 'has' : 'have'} approved OD or leave that isn’t in the register yet.` : ''}`.trim()
      : 'No one is below 75% right now.',
    points: short.slice(0, 6).map((r) => `${r.name}, ${r.course}: ${pctText(r.pct)}${creditable(r).length ? ' · approved ' + creditable(r)[0].kind.toLowerCase() + ' not credited' : r.cases.some((c) => c.approval) ? ' · condonation requested' : band(r) === 'low' ? ` · below 65%, needs ${toRecover(r)} classes in a row` : ''}`),
    tiles: [
      { label: 'Below 75%', value: String(short.length) },
      { label: 'Can be credited', value: String(toCredit.length) },
      { label: 'Still short after that', value: String(after.length) },
      { label: 'Below 65%', value: String(low.length) },
    ],
    actions: [
      ...(toCredit.length
        ? [
            {
              id: 'credit',
              kai: true,
              label: `Credit the approved OD and leave for ${toCredit.length} ${toCredit.length === 1 ? 'student' : 'students'}`,
              why: 'Approved already; the registers still show them absent. Remove a line to skip it',
              draft: { title: 'Credits (one per line)', body: toCredit.map(creditLine).join('\n') },
              done: `Credited · the teachers see the new figures in My Students`,
            },
          ]
        : []),
      ...(after.length
        ? [
            {
              id: 'notice',
              label: `Send attendance notices to the ${after.length} ${after.length === 1 ? 'student' : 'students'} still below 75%`,
              why: after.map((r) => `${r.name.split(' ')[0]} ${pctText(r.pct)}`).join(' · '),
              draft: {
                title: 'Notice (KAI adds each student’s own course and figure)',
                body: `Hello {name},\n\nYour attendance in {course} is {pct}, below the 75% needed to sit the end-semester exam. {ask}\n\n{cc}${HOD_SIGN}`,
              },
              done: `Notices sent to ${after.length} students · {ccdone}`,
            },
          ]
        : []),
    ],
    questions: [
      {
        id: 'ask',
        step: 'What you need',
        ask: 'What should the notice ask them to do?',
        forAction: 'notice',
        options: [
          { id: 'mentor', label: 'Meet their mentor this week to plan how to catch up', fill: { ask: 'Please meet your mentor this week to plan how to catch up.' } },
          { id: 'docs', label: 'Send any medical or OD papers by Fri 27 Nov', fill: { ask: 'If you were away for medical reasons or on OD, please send the papers by Fri 27 Nov so we can check them.' } },
          { id: 'attend', label: 'Attend every class until the end of term', fill: { ask: 'Please attend every class until the end of term; each one counts.' } },
        ],
      },
      {
        id: 'cc',
        step: 'Who else',
        ask: 'Who else should get a copy?',
        forAction: 'notice',
        options: [
          { id: 'none', label: 'Only the student', fill: { cc: '', ccdone: 'no copies' } },
          { id: 'mentor', label: 'Their mentor', fill: { cc: 'A copy goes to your mentor.\n\n', ccdone: 'mentors copied' } },
          { id: 'parents', label: 'Parents, where the student has agreed', hint: 'Only where consent is on file (DPDP)', fill: { cc: 'A copy goes to your parent, as you agreed.\n\n', ccdone: 'parents copied where consent is on file' } },
        ],
      },
    ],
    onConfirm: (_v, drafts) => {
      if (!drafts.credit) return;
      const now = attendanceRows();
      drafts.credit.split('\n').forEach((ln) => {
        const m = ln.match(/^(.+?) · (\S+) · (\d+) sessions? · (.+?) approved/);
        const r = m && now.find((x) => x.name === m[1].trim() && x.course === m[2]);
        if (r && m) creditSessions(r.studentId, r.name, r.course, +m[3], `${m[4]} approved`, 'with KAI');
      });
    },
  };
}
