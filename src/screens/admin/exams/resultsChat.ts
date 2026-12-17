/**
 * “Check the results with KAI” (/admin/kai/results): built from the supplementary results when the chat opens.
 * KAI finds the papers grace marks would pass (Regulation 14.3), asks students without an APAAR ID for it, and drafts
 * the department's result note. It changes nothing until the HOD confirms; signing stays on the Results page.
 */
import type { KaiTask, TaskAction, TaskQuestion } from '@/data/kaiTasks.sample';
import { HOD_SIGN } from '@/data/admin/approvals.sample';
import { PASS_RULE, SUPP_EXAM } from '@/data/admin/results.sample';
import { logAudit } from '@/store/audit';
import { applyGrace, askForApaar, counts, failText, graceCandidates, graced, resultRows, resultsSnapshot } from '@/store/results';

export function resultsChat(): KaiTask {
  const st = resultsSnapshot();
  const rows = resultRows(st);
  const c = counts(rows);
  const cands = st.stage === 'check' ? graceCandidates(rows) : [];
  const noId = rows.filter((x) => !x.apaar && !st.asked[x.studentId]);
  const repeat = rows.filter((x) => x.outcome === 'fail' || x.outcome === 'absent');
  const papers = [...new Set(rows.flatMap((x) => x.papers.map((q) => q.code)))].map((code) => {
    const sat = rows.flatMap((x) => x.papers.filter((q) => q.code === code && !q.absent));
    return `${code} ${sat[0]?.title ?? ''}: ${sat.filter((q) => q.pass).length} of ${sat.length} passed`;
  });

  const given = graced(rows);
  const graceLine = given.length
    ? `Grace marks under Regulation 14.3: ${given.map(({ r, p }) => `${r.name} (${p.code}, ${p.grace})`).join(', ')}.`
    : cands.length
      ? `Grace marks under Regulation 14.3: ${cands.length} ${cands.length === 1 ? 'paper is' : 'papers are'} within range; decided when the results are signed.`
      : 'No grace marks were needed.';

  const actions: TaskAction[] = [];
  if (cands.length)
    actions.push({
      id: 'grace',
      kai: true,
      label: `Add grace marks to the ${cands.length} ${cands.length === 1 ? 'paper' : 'papers'} they would pass`,
      why: 'Regulation 14.3: up to 5 marks in one paper per student, only if it makes them pass. Remove a line to leave it',
      draft: { title: 'Grace marks (one per line)', body: cands.map(({ r, p }) => `${r.name} · ${p.code} · ${p.short} grace ${p.short === 1 ? 'mark' : 'marks'} (${failText(p)})`).join('\n') },
      done: 'Grace marks added · sign the results on the Results page',
      open: { label: 'Open Results', to: '/admin/exams/results' },
    });
  if (noId.length)
    actions.push({
      id: 'apaar',
      label: `Ask ${noId.length} ${noId.length === 1 ? 'student' : 'students'} for their APAAR ID`,
      why: `${noId.map((x) => x.name).join(', ')}: without it their credits can’t go to ABC`,
      draft: {
        title: 'Message (KAI adds each student’s name)',
        body: `Hello {name},\n\nYour ${SUPP_EXAM.name.replace('Even 2026 ', '')} results are with the exam cell. To send your credits to the Academic Bank of Credits we need your 12-digit APAAR ID. You’ll find it in DigiLocker or the ABC app. Please send it to the Psychology office by {by}.\n\n{cc}${HOD_SIGN}`,
      },
      done: `Asked ${noId.length} students · reply by {by} · {ccdone}`,
    });
  actions.push({
    id: 'note',
    label: 'Draft the result note for the department',
    why: 'For the Psychology faculty meeting and the IQAC file',
    draft: {
      title: 'Result note',
      body: `${SUPP_EXAM.name}: Psychology\n\n${c.passed} of ${c.students} students passed. ${c.failed} failed and ${c.absent} ${c.absent === 1 ? 'was' : 'were'} absent.\n{body}\n\n${HOD_SIGN}`,
    },
    done: 'Note shared with the Psychology faculty',
  });

  const questions: TaskQuestion[] = [
    {
      id: 'by',
      step: 'Reply by',
      ask: 'By when should they send the ID?',
      forAction: 'apaar',
      options: [
        { id: 'fri', label: 'Fri 27 Nov', fill: { by: 'Fri 27 Nov' } },
        { id: 'mon', label: 'Mon 30 Nov', fill: { by: 'Mon 30 Nov' } },
        { id: 'week', label: 'Fri 4 Dec', fill: { by: 'Fri 4 Dec' } },
      ],
    },
    {
      id: 'cc',
      step: 'Who else',
      ask: 'Who else should get a copy?',
      forAction: 'apaar',
      options: [
        { id: 'none', label: 'Only the student', fill: { cc: '', ccdone: 'no copies' } },
        { id: 'mentor', label: 'Their mentor', fill: { cc: 'A copy goes to your mentor.\n\n', ccdone: 'mentors copied' } },
        { id: 'parents', label: 'Parents, where the student has agreed', hint: 'Only where consent is on file (DPDP)', fill: { cc: 'A copy goes to your parent, as you agreed.\n\n', ccdone: 'parents copied where consent is on file' } },
      ],
    },
    {
      id: 'include',
      step: 'What to include',
      ask: 'What should the note cover?',
      forAction: 'note',
      options: [
        { id: 'papers', label: 'Pass rate for each paper', fill: { body: `\n${papers.join('\n')}` } },
        { id: 'repeat', label: `Who sits again in ${SUPP_EXAM.nextAttempt}`, fill: { body: repeat.length ? `\nSitting again in ${SUPP_EXAM.nextAttempt}: ${repeat.map((x) => x.name).join(', ')}. Their mentors will plan the preparation.` : '\nNo one needs to sit again.' } },
        {
          id: 'all',
          label: 'Both, plus the grace marks given',
          fill: { body: `\n${papers.join('\n')}\n\n${graceLine}\n${repeat.length ? `Sitting again in ${SUPP_EXAM.nextAttempt}: ${repeat.map((x) => x.name).join(', ')}.` : ''}` },
        },
      ],
    },
  ];

  return {
    id: 'results',
    portal: 'admin',
    title: 'Check the results with KAI',
    from: { label: 'Results', to: '/admin/exams/results' },
    sources: 'the exam cell’s tabulated marks, internal marks from May, APAAR IDs on student records',
    noticed:
      st.stage === 'check'
        ? `The ${SUPP_EXAM.name} for ${c.students} Psychology students are with you to sign by ${SUPP_EXAM.due}. ${cands.length ? `${cands.length} ${cands.length === 1 ? 'paper fails' : 'papers fail'} by ${PASS_RULE.graceMax} marks or less, so grace would pass ${cands.length === 1 ? 'it' : 'them'}.` : 'No paper is within grace range.'}${noId.length ? ` ${noId.length} students have no APAAR ID.` : ''}`
        : `The results are ${st.stage === 'sent' ? 'with the exam cell' : 'published'}, so grace marks can’t change now.${noId.length ? ` ${noId.length} students still need to send an APAAR ID.` : ''}`,
    points: [
      ...cands.map(({ r, p }) => `${r.name}, ${p.code}: ${failText(p)} · ${p.short} grace ${p.short === 1 ? 'mark' : 'marks'} would pass it`),
      ...rows.filter((x) => x.outcome === 'fail' && !x.papers.some((q) => q.canGrace)).map((x) => `${x.name}: ${x.papers.filter((q) => !q.pass).map((q) => `${q.code} ${q.short} short`).join(', ')}, more than grace allows`),
      ...rows.filter((x) => x.outcome === 'absent').map((x) => `${x.name}: absent, next attempt ${SUPP_EXAM.nextAttempt}`),
      ...noId.map((x) => `${x.name}: no APAAR ID`),
    ].slice(0, 8),
    tiles: [
      { label: 'Students', value: String(c.students) },
      { label: 'Grace candidates', value: String(cands.length) },
      { label: 'Failed or absent', value: String(c.failed + c.absent) },
      { label: 'No APAAR ID', value: String(noId.length) },
    ],
    actions,
    questions,
    onConfirm: (v, drafts) => {
      if (drafts.grace) {
        const now = resultRows();
        drafts.grace.split('\n').forEach((ln) => {
          const m = ln.match(/^(.+?) · (\S+) · \d+ grace/);
          const r = m && now.find((x) => x.name === m[1].trim());
          if (r && m) applyGrace(r.studentId, m[2], 'with KAI');
        });
      }
      if (drafts.apaar) askForApaar(noId.map((x) => x.studentId), v.by || 'Mon 30 Nov', 'with KAI');
      if (drafts.note) logAudit({ area: 'Results', action: 'Shared the result note with KAI', record: 'Psychology faculty', detail: SUPP_EXAM.name });
    },
  };
}
