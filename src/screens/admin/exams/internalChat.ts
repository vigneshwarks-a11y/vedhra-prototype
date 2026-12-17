/**
 * “Check internal marks with KAI” (/admin/kai/internal-marks): built from the submitted marks when the chat opens.
 * KAI approves the submissions with no problems, drafts a return note for each flagged one, and reminds teachers
 * who haven't submitted. It asks what to ask for and by when, and changes nothing until the HOD confirms.
 */
import type { KaiTask, TaskAction } from '@/data/kaiTasks.sample';
import { HOD_SIGN } from '@/data/admin/approvals.sample';
import { EXAM_CELL_DUE, IM_COURSES, MARKS_DUE, approve, blocking, checksOf, imCourse, remind, returnMarks, statusOf, submissionOf, teacherName, waitingForMe, type IMCourse } from '@/store/internalMarks';

const teachersOf = (cs: IMCourse[]) => [...new Set(cs.map(teacherName))];
const line = (c: IMCourse) => `${c.code} · ${c.title} · ${teacherName(c)}`;

export function internalMarksChat(): KaiTask {
  const waiting = IM_COURSES.filter((c) => waitingForMe(statusOf(c))).map((c) => ({ c, checks: checksOf(c, submissionOf(c)!.values) }));
  const clean = waiting.filter((w) => w.checks.every((x) => x.ok));
  const flagged = waiting.filter((w) => w.checks.some((x) => !x.ok));
  const missing = IM_COURSES.filter((c) => statusOf(c) === 'not-submitted');
  const problems = (w: (typeof waiting)[number]) =>
    w.checks
      .filter((x) => !x.ok)
      .map((x) => x.text)
      .join('; ');

  const actions: TaskAction[] = [];
  if (clean.length)
    actions.push({
      id: 'approve',
      kai: true,
      label: `Approve the ${clean.length} ${clean.length === 1 ? 'course' : 'courses'} with no problems and send ${clean.length === 1 ? 'it' : 'them'} to the exam cell`,
      why: 'Every mark is in and nothing looks unusual. Remove a line to keep it for yourself',
      draft: { title: 'Approve (one course per line)', body: clean.map((w) => `${line(w.c)} · no problems found`).join('\n') },
      done: 'Approved · the exam cell has them',
    });
  if (flagged.length)
    actions.push({
      id: 'return',
      kai: true,
      label: `Return ${flagged.length === 1 ? flagged[0].c.code : `${flagged.length} courses`} to the ${flagged.length === 1 ? 'teacher' : 'teachers'} with a note`,
      why: flagged.map((w) => `${w.c.code}: ${problems(w)}`).join(' · '),
      draft: {
        title: 'Return notes (one course per line; the teacher sees the text after the colon)',
        body: flagged.map((w) => `${w.c.code} · ${teacherName(w.c)}: ${problems(w)}. {ask}`).join('\n'),
      },
      done: 'Returned with your notes · the teachers see them on their Internal exam page',
    });
  if (missing.length)
    actions.push({
      id: 'remind',
      label: `Remind ${teachersOf(missing).length === 1 ? teachersOf(missing)[0] : `${teachersOf(missing).length} teachers`} to submit`,
      why: `${missing.map((c) => c.code).join(', ')} · due ${MARKS_DUE}, and the exam cell needs them by ${EXAM_CELL_DUE}`,
      draft: {
        title: 'Reminder (courses one per line, then the message)',
        body: `${missing.map(line).join('\n')}\n\nPlease submit the internal marks for your course on Vedhra by {by}, so I can send them to the exam cell by ${EXAM_CELL_DUE}.\n\n${HOD_SIGN}`,
      },
      done: 'Reminders sent · submit by {by}',
    });

  const blocked = flagged.filter((w) => blocking(w.checks).length);
  return {
    id: 'internal-marks',
    portal: 'admin',
    title: 'Check internal marks with KAI',
    from: { label: 'Internal marks', to: '/admin/exams/internal' },
    sources: 'internal marks teachers submitted, the department averages, the exam calendar',
    noticed: waiting.length
      ? `${waiting.length} ${waiting.length === 1 ? 'course is' : 'courses are'} waiting for you. ${clean.length ? `${clean.length} ${clean.length === 1 ? 'has' : 'have'} no problems. ` : ''}${flagged.length ? `${flagged.length} ${flagged.length === 1 ? 'needs' : 'need'} a look${blocked.length ? `, and ${blocked.length === 1 ? 'one has' : `${blocked.length} have`} a blank mark the exam cell can’t take` : ''}.` : ''}`.trim()
      : missing.length
        ? `Nothing is waiting for you. ${missing.length} ${missing.length === 1 ? 'course hasn’t' : 'courses haven’t'} been submitted yet.`
        : 'Every course is with the exam cell.',
    points: [
      ...flagged.map((w) => `${w.c.code} ${w.c.title} (${teacherName(w.c)}): ${problems(w)}`),
      ...clean.map((w) => `${w.c.code} ${w.c.title} (${teacherName(w.c)}): every mark in, nothing unusual`),
      ...missing.map((c) => `${c.code} ${c.title} (${teacherName(c)}): not submitted, due ${MARKS_DUE}`),
    ].slice(0, 6),
    tiles: [
      { label: 'Waiting for you', value: String(waiting.length) },
      { label: 'No problems', value: String(clean.length) },
      { label: 'Need a look', value: String(flagged.length) },
      { label: 'Not submitted', value: String(missing.length) },
    ],
    actions,
    questions: [
      {
        id: 'ask',
        step: 'What to ask',
        ask: 'What should the return note ask the teacher to do?',
        forAction: 'return',
        options: [
          { id: 'fix', label: 'Fix the marks and resubmit', fill: { ask: `Please fix this and resubmit by ${MARKS_DUE}.` } },
          { id: 'explain', label: 'Explain them if they’re right, then resubmit', fill: { ask: 'If these marks are right, add a line on why and resubmit them as they are.' } },
          { id: 'rubric', label: 'Recheck them against the rubric', fill: { ask: `Please recheck these against the rubric and resubmit by ${MARKS_DUE}.` } },
        ],
      },
      {
        id: 'by',
        step: 'By when',
        ask: 'By when should they submit?',
        forAction: 'remind',
        options: [
          { id: 'thu', label: 'Thu 26 Nov', hint: 'Leaves you two days to check', fill: { by: 'Thu 26 Nov' } },
          { id: 'fri', label: 'Fri 27 Nov', hint: 'The last teaching day', fill: { by: 'Fri 27 Nov' } },
          { id: 'sat', label: `${MARKS_DUE}, the due date`, fill: { by: MARKS_DUE } },
        ],
      },
    ],
    onConfirm: (v, drafts) => {
      const codeOf = (ln: string) => ln.match(/^(PSY-\w+)/)?.[1];
      drafts.approve?.split('\n').forEach((ln) => {
        const code = codeOf(ln.trim());
        if (code && imCourse(code)) approve(code, 'with KAI');
      });
      drafts.return?.split('\n').forEach((ln) => {
        const m = ln.trim().match(/^(PSY-\w+)[^:]*:\s*(.+)$/);
        if (m && imCourse(m[1])) returnMarks(m[1], m[2].trim(), 'with KAI');
      });
      drafts.remind?.split('\n').forEach((ln) => {
        const code = codeOf(ln.trim());
        if (code && imCourse(code)) remind(code, v.by || MARKS_DUE, 'with KAI');
      });
    },
  };
}
