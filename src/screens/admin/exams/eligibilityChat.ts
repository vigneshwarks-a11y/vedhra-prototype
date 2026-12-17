/**
 * “Prepare the eligibility list with KAI” (/admin/kai/eligibility): built from the live eligibility rows when the chat
 * opens. KAI recommends the condonations that have medical grounds, reminds students whose hall ticket another office
 * is holding, and drafts notices to students who can't sit a paper. It asks before drafting and changes nothing until
 * the HOD confirms. Certifying the list stays a button on the Exam eligibility page.
 */
import type { KaiTask, TaskAction } from '@/data/kaiTasks.sample';
import { HOD_SIGN } from '@/data/admin/approvals.sample';
import { ELIG_DUE, OFFICE_HOLDS, SUPPLEMENTARY, TICKETS_ON } from '@/data/admin/eligibility.sample';
import { approvalsSnapshot, approve } from '@/screens/admin/approvals/store';
import { eligibilityRows, eligibilitySnapshot, markNotices, PAPER, recommendCondonation, remindHold } from '@/store/eligibility';
import { pctText } from '@/screens/admin/academics/attendanceRows';

export function eligibilityChat(): KaiTask {
  const rows = eligibilityRows();
  const step = eligibilitySnapshot().cert.step;
  const toRecommend = rows.flatMap((r) => r.papers.filter((x) => x.status === 'recommend').map((x) => ({ r, x })));
  const notEligible = rows.filter((r) => !r.notice && r.papers.some((x) => !PAPER[x.status].eligible && !PAPER[x.status].open));
  const holds = rows.flatMap((r) => r.holds.filter((h) => !h.cleared && !h.reminded).map((h) => ({ r, h })));
  const toCredit = rows.filter((r) => r.papers.some((x) => x.status === 'credit'));
  const withPrincipal = rows.filter((r) => r.papers.some((x) => x.status === 'principal'));
  const papersOut = (r: (typeof rows)[number]) => r.papers.filter((x) => !PAPER[x.status].eligible && !PAPER[x.status].open);

  const actions: TaskAction[] = [];
  if (toRecommend.length)
    actions.push({
      id: 'recommend',
      label: `Recommend condonation for ${toRecommend.length} ${toRecommend.length === 1 ? 'student' : 'students'} with medical grounds`,
      why: 'Between 65 and 75%, with a medical certificate on file. The Principal decides. Remove a line to skip it',
      draft: {
        title: 'Recommendations to the Principal (one per line)',
        body: toRecommend.map(({ r, x }) => `${r.name} · ${x.row.course} · ${pctText(x.row.pct)} · ${x.ground?.text}${x.approval ? ` · ${x.approval.id}` : ''}`).join('\n'),
      },
      done: 'Recommended to the Principal · you’ll see the decision on Exam eligibility',
    });
  if (holds.length)
    actions.push({
      id: 'remind',
      kai: true,
      label: `Remind ${holds.length} ${holds.length === 1 ? 'student' : 'students'} whose hall ticket another office is holding`,
      why: holds.map(({ r, h }) => `${r.name.split(' ')[0]}: ${h.office}`).join(' · '),
      draft: {
        title: 'Reminder (KAI adds each student’s own hold)',
        body: `Hello {name},\n\nThe {office} has a hold on your record: {what}. Your hall ticket for the end-semester exams can’t be issued until it’s cleared. Hall tickets are issued on ${TICKETS_ON}; {by}\n\n${HOD_SIGN}`,
      },
      done: `Reminders sent to ${holds.map(({ r }) => r.name).join(', ')}`,
    });
  if (notEligible.length)
    actions.push({
      id: 'notice',
      label: `Tell the ${notEligible.length} ${notEligible.length === 1 ? 'student' : 'students'} who can’t sit a paper`,
      why: notEligible.map((r) => `${r.name.split(' ')[0]} (${papersOut(r).map((x) => x.row.course).join(', ')})`).join(' · '),
      draft: {
        title: 'Notice (KAI adds each student’s own paper and figure)',
        body: `Hello {name},\n\nYour attendance in {course} is {pct}, so {course} won’t be on your hall ticket for the end-semester exams. {next}\n\n{cc}${HOD_SIGN}`,
      },
      done: `Notices sent to ${notEligible.length} ${notEligible.length === 1 ? 'student' : 'students'} · {ccdone}`,
    });

  return {
    id: 'eligibility',
    portal: 'admin',
    title: 'Prepare the eligibility list with KAI',
    from: { label: 'Exam eligibility', to: '/admin/exams/eligibility' },
    sources: 'attendance registers, credits, condonation requests and holds from Accounts and the Library',
    noticed:
      step === 'draft'
        ? `The list is due to the exam cell ${ELIG_DUE}. ${toRecommend.length + toCredit.length + withPrincipal.length ? `${toRecommend.length + toCredit.length + withPrincipal.length} ${toRecommend.length + toCredit.length + withPrincipal.length === 1 ? 'student still needs' : 'students still need'} a decision before then.` : 'Every decision is made.'}`
        : step === 'sent'
          ? 'You’ve certified the list; it’s with the exam cell. Notices and reminders can still go out.'
          : 'The exam cell has issued the hall tickets. Notices and reminders can still go out.',
    points: [
      ...toRecommend.map(({ r, x }) => `${r.name}, ${x.row.course}: ${pctText(x.row.pct)} · medical grounds on file, condonation needs your recommendation`),
      ...toCredit.map((r) => `${r.name}: approved OD or leave not credited yet (do it on Attendance, or with “Act on the shortage list with KAI”)`),
      ...withPrincipal.map((r) => `${r.name}: condonation with the Principal`),
      ...notEligible.map((r) => `${r.name}: can’t sit ${papersOut(r).map((x) => `${x.row.course} (${pctText(x.row.pct)})`).join(', ')}`),
      ...holds.map(({ r, h }) => `${r.name}: ${h.office} hold, ${h.what}`),
    ].slice(0, 8),
    tiles: [
      { label: 'Condonation to recommend', value: String(toRecommend.length) },
      { label: 'Can’t sit a paper', value: String(rows.filter((r) => papersOut(r).length).length) },
      { label: 'Office holds', value: String(rows.filter((r) => r.holds.some((h) => !h.cleared)).length) },
      { label: 'List', value: step === 'draft' ? `Due ${ELIG_DUE}` : step === 'sent' ? 'With the exam cell' : 'Tickets issued' },
    ],
    actions,
    questions: [
      {
        id: 'by',
        step: 'By when',
        ask: 'By when should they clear the hold?',
        forAction: 'remind',
        options: [
          { id: 'thu', label: 'By Thu 26 Nov', fill: { by: 'please clear it by Thu 26 Nov so we can include you.' } },
          { id: 'fri', label: `By ${ELIG_DUE}, when the list goes`, fill: { by: `please clear it by ${ELIG_DUE}, when the list goes to the exam cell.` } },
          { id: 'asap', label: 'As soon as they can', fill: { by: 'please clear it as soon as you can.' } },
        ],
      },
      {
        id: 'next',
        step: 'What next',
        ask: 'What should the notice tell them about what happens next?',
        forAction: 'notice',
        options: [
          { id: 'supp', label: 'They take it in the supplementary exam', fill: { next: `You can take it in the supplementary exam (${SUPPLEMENTARY}); registration opens in March.` } },
          { id: 'meet', label: 'Meet the HOD this week', fill: { next: 'Please meet me this week so we can talk about what happens next.' } },
          { id: 'appeal', label: 'They can appeal if a session was marked wrongly', fill: { next: `If you think a session was marked wrongly, you can appeal to the exam cell with evidence by ${ELIG_DUE}.` } },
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
    onConfirm: (vars, drafts) => {
      if (drafts.recommend) {
        const now = eligibilityRows();
        const apps = approvalsSnapshot();
        drafts.recommend.split('\n').forEach((ln) => {
          const m = ln.match(/^(.+?) · (\S+) · /);
          const r = m && now.find((x) => x.name === m[1].trim());
          const x = r && r.papers.find((y) => y.row.course === m![2] && y.status === 'recommend');
          if (!r || !x) return;
          const ap = x.approval && apps.find((a) => a.id === x.approval!.id);
          if (ap) approve(ap, 'Recommended with KAI');
          else recommendCondonation(r.id, r.name, x.row.course, 'with KAI');
        });
      }
      if (drafts.remind) holds.forEach(({ r, h }) => remindHold(OFFICE_HOLDS.find((o) => o.id === h.id)!, r.name, 'with KAI'));
      if (drafts.notice) markNotices(notEligible.map((r) => ({ studentId: r.id, name: r.name })), `Not eligible notice${vars.ccdone ? ` · ${vars.ccdone}` : ''}`, 'with KAI');
    },
  };
}
