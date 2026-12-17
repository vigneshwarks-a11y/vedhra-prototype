import { Fragment, useState } from 'react';
import { Button } from '@/components/Button';
import { AgentStats, KaiBullets } from '@/components/kai/AgentWorkspace';
import { guideStyles as gs } from '@/components/kai/guide/GuidePieces';
import type { Course } from '@/data/courses.sample';
import { paperScripts, type Assignment } from '@/data/courseAssessments.sample';
import { formatDay, rubricTotal, setSubmissions, useCourseAssessments, type SubmissionState } from '../assessmentStore';
import { EvaluateWizard } from './EvaluateKai';
import { ChatLink, GuidedChat, useFormMode, type GAnswers, type GQ } from './GuidedChat';
import { Tag } from './KaiWizard';
import g from './guidedBuilders.module.css';

type Row = {
  id: string;
  name: string;
  submittedOn: string;
  words: number;
  marks: number[];
  feedback: string;
  flag?: string;
  conf: number;
  ok: boolean;
  was: SubmissionState['status'];
};

/**
 * Evaluate with KAI (Evaluate page → “Evaluate with KAI”, `?flow=evaluate`; `?form=1` = the form). One question at a
 * time: which assessment → which rubric → what KAI should do (marks, feedback, similarity) → whose submissions →
 * ✦ Evaluate → a review table (suggested marks per criterion, drafted feedback, flags) → approve one by one or all →
 * Confirm in the chat → toast with Undo. Faculty make every grading decision; release to students stays on the page.
 */
export function EvaluateKai({ open, onClose, course, assignment, subs }: { open: boolean; onClose: () => void; course: Course; assignment: Assignment; subs: SubmissionState[] }) {
  const mode = useFormMode();
  if (!open) return null;
  const close = () => {
    mode.toChat();
    onClose();
  };
  if (mode.form) return <EvaluateWizard open onClose={close} course={course} assignment={assignment} subs={subs} headerExtra={<ChatLink onClick={mode.toChat} />} />;
  return <EvaluateChat course={course} a={assignment} onClose={close} onForm={mode.toForm} />;
}

function EvaluateChat({ course, a: current, onClose, onForm }: { course: Course; a: Assignment; onClose: () => void; onForm: () => void }) {
  const { items, submissions } = useCourseAssessments(course.id);
  const assignments = items.filter((x): x is Assignment => x.kind === 'assignment');
  const [ans, setAns] = useState<GAnswers>({});
  const [rows, setRows] = useState<Row[]>([]);

  const pick = (x: GAnswers) => assignments.find((y) => y.id === x.assessment?.[0]) ?? current;
  const a = pick(ans);
  const subs = submissions[a.id] ?? [];
  const max = rubricTotal(a);
  const todo = (submissions[current.id] ?? []).filter((x) => x.status !== 'confirmed').length;
  // Counts as they were when the chat opened, so answers in the rail don’t change after you confirm
  const [openAtStart] = useState<Record<string, number>>(() => Object.fromEntries(assignments.map((y) => [y.id, (submissions[y.id] ?? []).filter((s) => s.status !== 'confirmed').length])));
  const flagged = (submissions[current.id] ?? []).filter((x) => x.flag).length;

  const questions = (x: GAnswers): GQ[] => {
    const sel = pick(x);
    const list = submissions[sel.id] ?? [];
    const open = openAtStart[sel.id] ?? list.filter((s) => s.status !== 'confirmed').length;
    return [
      {
        id: 'assessment',
        label: 'Assessment',
        ask: 'Which assessment should I evaluate? I picked the one whose submissions are in.',
        options: assignments.map((y) => {
          const n = submissions[y.id]?.length ?? 0;
          return {
            value: y.id,
            label: `${y.label} · ${y.topic}`,
            hint: n ? `${n} submissions · due ${formatDay(y.due.date)}` : `No submissions yet · due ${formatDay(y.due.date)}`,
            disabled: !n,
          };
        }),
        suggest: [current.id],
      },
      {
        id: 'rubric',
        label: 'Rubric',
        ask: 'Which rubric should I mark against?',
        options: [
          {
            value: 'rubric',
            label: `${sel.label} rubric · ${sel.rubric.length} criteria · ${rubricTotal(sel)} marks`,
            hint: sel.rubric.map((r) => `${r.criterion} (${r.marks})`).join(' · '),
          },
          {
            value: 'key',
            label: 'Rubric plus the answer key',
            hint: 'Q2 value within ±2% · Q3 test cases run in the sandbox',
          },
        ],
        suggest: ['key'],
        why: 'The key makes the Q2 and Q3 suggestions exact; Q1 is judged on the rubric descriptors.',
      },
      {
        id: 'tasks',
        label: 'What KAI does',
        ask: 'What should I do for each submission? You confirm every mark.',
        multi: true,
        options: [
          {
            value: 'marks',
            label: 'Suggest marks per criterion',
            hint: 'With my confidence for each',
            kai: 'You approve or change each one',
          },
          {
            value: 'feedback',
            label: 'Draft feedback',
            hint: 'One short paragraph per student, from my notes on each criterion',
            kai: 'Saves the most time',
          },
          {
            value: 'similarity',
            label: 'Flag similarity',
            hint: 'Within the class, the 2025 batch and course material',
            kai: `${flagged} already flagged on submission`,
          },
          {
            value: 'order',
            label: 'Put the least certain first',
            hint: 'Lowest confidence at the top',
          },
        ],
        suggest: ['marks', 'feedback', 'similarity'],
      },
      {
        id: 'scope',
        label: 'Submissions',
        ask: 'Whose submissions?',
        options: [
          {
            value: 'todo',
            label: `Only the ${open} not confirmed yet`,
            hint: 'Your confirmed marks stay as they are',
          },
          {
            value: 'all',
            label: `All ${list.length} submissions`,
            hint: 'Re-checks confirmed ones too; nothing changes unless you approve',
          },
        ],
        suggest: ['todo'],
      },
    ];
  };

  const build = (x: GAnswers) => {
    setAns(x);
    const sel = pick(x);
    const list = (submissions[sel.id] ?? []).filter((s) => x.scope?.[0] === 'all' || s.status !== 'confirmed');
    const tasks = x.tasks ?? [];
    const r: Row[] = list.map((s) => {
      const total = s.scores.reduce((p, n) => p + n, 0);
      const conf = s.flag ? 46 : s.words < 880 ? 58 : total >= rubricTotal(sel) - 2 ? 92 : 78;
      return {
        id: s.studentId,
        name: s.name,
        submittedOn: s.submittedOn,
        words: s.words,
        marks: tasks.includes('marks') ? [...s.scores] : s.scores.map(() => NaN),
        feedback: tasks.includes('feedback') ? s.comments.join(' ') : '',
        flag: tasks.includes('similarity') && s.flag ? s.flag.title : undefined,
        conf,
        ok: false,
        was: s.status,
      };
    });
    if (tasks.includes('order')) r.sort((p, q) => p.conf - q.conf);
    setRows(r);
    const fl = r.filter((y) => y.flag).length;
    return `Done. I evaluated ${r.length} submissions against the ${x.rubric?.[0] === 'key' ? 'rubric and answer key' : 'rubric'}. Suggested marks and drafted feedback are in the table${fl ? `; ${fl} is flagged for possible copied text, which is a prompt to check, not a finding` : ''}. Approve one by one, change any mark, or approve all. Nothing is saved until you confirm.`;
  };

  const patch = (id: string, p: Partial<Row>) => setRows((l) => l.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const totalOf = (r: Row) => r.marks.reduce((p, n) => p + (Number.isFinite(n) ? n : 0), 0);
  const valid = (r: Row) => r.marks.every((n, i) => Number.isFinite(n) && n >= 0 && n <= a.rubric[i].marks);
  const approved = rows.filter((r) => r.ok);
  const avg = rows.length ? Math.round((rows.reduce((p, r) => p + totalOf(r), 0) / rows.length) * 10) / 10 : 0;

  return (
    <GuidedChat
      title="Evaluate with KAI"
      context={`${course.code} · ${current.label} · ${current.topic} · from the submissions, the rubric, the answer key and the similarity check`}
      exitLabel="Evaluate"
      onClose={onClose}
      onForm={onForm}
      draftsKey={`evaluate-${course.id}`}
      draftsLabel="Your unfinished evaluations"
      draftsIntro="Evaluations you started with KAI whose marks are not confirmed yet."
      draftTitle={(x) => `${pick(x).label} · ${(x.tasks ?? []).length} KAI tasks`}
      introLead={`Let’s evaluate ${current.label} · ${current.topic}. I read the submissions, the rubric and the answer key. Here’s what I pulled:`}
      introBullets={[
        `${(submissions[current.id] ?? []).length} submissions, due ${formatDay(current.due.date)}; ${todo} not confirmed yet${paperScripts[course.id]?.[current.id]?.length ? `, ${paperScripts[course.id][current.id].length} on paper (scanned)` : ''}`,
        `Rubric: ${current.rubric.map((r) => `${r.criterion} (${r.marks})`).join(' · ')} = ${rubricTotal(current)} marks`,
        current.id === 'a1' ? 'Answer key: Stroop interference 102 ms (±2%) and 3 test cases for stroop_effect()' : 'Answer key: none approved yet; I mark against the rubric descriptors',
        `Similarity check on submission: ${flagged} flagged (possible copied text)`,
        'Past submissions: the 2025 batch is in the similarity corpus',
      ]}
      questions={questions}
      parse={(text) => {
        const l = text.toLowerCase();
        const out: GAnswers = {};
        const said: string[] = [];
        const t: string[] = [];
        if (/mark|score/.test(l)) t.push('marks');
        if (/feedback|comment/.test(l)) t.push('feedback');
        if (/similar|cop|plagiar/.test(l)) t.push('similarity');
        if (t.length) {
          out.tasks = t;
          said.push(t.map((v) => (v === 'marks' ? 'suggest marks' : v === 'feedback' ? 'draft feedback' : 'flag similarity')).join(', '));
        }
        if (/\ball\b/.test(l)) ((out.scope = ['all']), said.push('all submissions'));
        if (/key/.test(l)) ((out.rubric = ['key']), said.push('rubric plus the answer key'));
        return { answers: out, said };
      }}
      createLabel="Evaluate submissions"
      loader={{
        title: 'KAI is evaluating the submissions',
        steps: (x) => [
          `Reading ${(submissions[pick(x).id] ?? []).filter((s) => x.scope?.[0] === 'all' || s.status !== 'confirmed').length} submissions, including the scanned scripts`,
          'Matching each answer to the rubric, criterion by criterion',
          ...(x.rubric?.[0] === 'key' ? ['Checking Q2 values and running the Q3 test cases'] : []),
          ...(x.tasks?.includes('feedback') ? ['Drafting feedback for each student'] : []),
          ...(x.tasks?.includes('similarity') ? ['Checking similarity within the class and the 2025 batch'] : []),
        ],
        source: 'Submissions · rubric · answer key · similarity check',
      }}
      onBuild={build}
      review={({ locked, done }) => (
        <div className={g.review}>
          <div className={g.head}>
            <div>
              <p className="heading-sm text-primary">
                {a.label} · suggested marks {done && <Tag tone="ok">Confirmed</Tag>}
              </p>
              <p className="body-xs text-secondary">
                {rows.length} submissions · out of {max} · {approved.length} approved by you
              </p>
            </div>
            {!locked && rows.some((r) => !r.ok) && (
              <Button size="sm" variant="primary" icon="check" disabled={!rows.some((r) => !r.ok && valid(r))} onClick={() => setRows((l) => l.map((r) => (valid(r) ? { ...r, ok: true } : r)))}>
                Approve all {rows.filter((r) => !r.ok && valid(r)).length}
              </Button>
            )}
          </div>
          <AgentStats
            items={[
              {
                label: 'Average suggested',
                value: `${avg} / ${max}`,
                tone: 'brand',
              },
              {
                label: 'Approved',
                value: `${approved.length} / ${rows.length}`,
                tone: 'success',
              },
              {
                label: 'Flagged',
                value: rows.filter((r) => r.flag).length,
                tone: 'warning',
              },
              {
                label: 'Low confidence',
                value: rows.filter((r) => r.conf < 60).length,
              },
            ]}
          />
          <div className={g.tableWrap}>
            <table className={g.table}>
              <thead>
                <tr>
                  <th scope="col" className="label-sm text-secondary">
                    Student
                  </th>
                  {a.rubric.map((c, i) => (
                    <th key={c.id} scope="col" className={`label-sm text-secondary ${g.num}`} title={c.criterion}>
                      Q{i + 1} /{c.marks}
                    </th>
                  ))}
                  <th scope="col" className={`label-sm text-secondary ${g.num}`}>
                    Total
                  </th>
                  <th scope="col" className="label-sm text-secondary">
                    Your decision
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <Fragment key={r.id}>
                    <tr>
                      <td>
                        <p className="label-md text-primary">{r.name}</p>
                        <p className="body-xs text-secondary">
                          {r.submittedOn} · {r.words} words · KAI confidence {r.conf}%
                        </p>
                      </td>
                      {r.marks.map((m, i) => (
                        <td key={i} className={g.num}>
                          <input
                            className={`${g.field} ${g.marks}`}
                            type="number"
                            min={0}
                            max={a.rubric[i].marks}
                            step={0.5}
                            value={Number.isFinite(m) ? m : ''}
                            readOnly={locked || r.ok}
                            aria-label={`${r.name} · ${a.rubric[i].criterion}`}
                            onChange={(e) =>
                              patch(r.id, {
                                marks: r.marks.map((x, k) => (k === i ? (e.target.value === '' ? NaN : Number(e.target.value)) : x)),
                              })
                            }
                          />
                        </td>
                      ))}
                      <td className={`label-md text-primary tabular ${g.num}`}>
                        {totalOf(r)} / {max}
                      </td>
                      <td>
                        {r.ok ? (
                          <span className={g.line}>
                            <Tag tone="ok">Approved</Tag>
                            {!locked && (
                              <Button size="sm" onClick={() => patch(r.id, { ok: false })} aria-label={`Undo approval for ${r.name}`}>
                                Change
                              </Button>
                            )}
                          </span>
                        ) : (
                          !locked && (
                            <Button
                              size="sm"
                              variant="primary"
                              icon="check"
                              disabled={!valid(r)}
                              title={valid(r) ? undefined : 'Enter a mark for every criterion'}
                              onClick={() => patch(r.id, { ok: true })}
                              aria-label={`Approve ${r.name}`}
                            >
                              Approve
                            </Button>
                          )
                        )}
                      </td>
                    </tr>
                    <tr>
                      <td colSpan={a.rubric.length + 3}>
                        <div className={g.line}>
                          {r.flag && <Tag tone="warn">⚠ {r.flag}</Tag>}
                          {r.was === 'confirmed' && <Tag>Confirmed before</Tag>}
                          <Tag tone="ai">✦ Suggested by KAI</Tag>
                        </div>
                        {r.feedback !== '' || !locked ? (
                          <textarea
                            className={g.field}
                            rows={2}
                            value={r.feedback}
                            placeholder="Feedback for the student (optional)"
                            readOnly={locked || r.ok}
                            aria-label={`Feedback for ${r.name}`}
                            onChange={(e) => patch(r.id, { feedback: e.target.value })}
                          />
                        ) : null}
                      </td>
                    </tr>
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
      followUps={[
        {
          id: 'flag',
          label: 'Explain the flag',
          run: () => {
            const f = subs.find((s) => s.flag);
            return f ? (
              <>
                <p className="body-md text-primary">
                  {f.name}: {f.flag?.title}.
                </p>
                <KaiBullets items={[f.flag?.body ?? '', `Source: ${f.flag?.source}`, 'My suggested marks ignore the flag. Decide on the integrity question first, then approve or change the marks.']} />
              </>
            ) : (
              'No submission is flagged.'
            );
          },
        },
      ]}
      onReviewText={(text) => {
        if (/approve all/i.test(text)) {
          setRows((l) => l.map((r) => (valid(r) ? { ...r, ok: true } : r)));
          return 'Approved every row with a full set of marks. Confirm when you’re ready.';
        }
        return null;
      }}
      confirm={{
        railLabel: approved.length ? `Confirm ${approved.length} mark${approved.length === 1 ? '' : 's'}` : 'Confirm marks',
        icon: 'check',
        disabled: approved.length === 0,
        disabledTitle: 'Approve at least one student first',
        prompt: () => (
          <>
            <p className="body-md text-primary">
              Confirm marks for {approved.length} student
              {approved.length === 1 ? '' : 's'}? They are saved as confirmed in the gradebook. Students see them only when you release marks on the Evaluate page.
            </p>
            <dl className={g.rows}>
              <div className={g.row}>
                <dt className="body-sm text-secondary">Approved</dt>
                <dd className="label-md text-primary">{approved.map((r) => `${r.name} ${totalOf(r)}`).join(' · ')}</dd>
              </div>
              <div className={g.row}>
                <dt className="body-sm text-secondary">Not approved, stay as KAI drafts</dt>
                <dd className="label-md text-primary">{rows.length - approved.length}</dd>
              </div>
            </dl>
          </>
        ),
        confirmLabel: `Confirm ${approved.length} mark${approved.length === 1 ? '' : 's'}`,
        run: () => {
          const before = subs.map((s) => ({ ...s }));
          const byId = new Map(approved.map((r) => [r.id, r]));
          setSubmissions(
            course.id,
            a.id,
            subs.map((s) => {
              const r = byId.get(s.studentId);
              if (!r) return s;
              return {
                ...s,
                scores: r.marks,
                status: 'confirmed' as const,
                flagReviewed: true,
                overall: r.feedback || s.overall,
                edited: r.marks.map((m, i) => m !== s.scores[i]),
              };
            }),
          );
          const n = approved.length;
          return {
            message: `Confirmed ${n} mark${n === 1 ? '' : 's'} for ${a.label}. They’re in the gradebook as confirmed; release them to students from the Evaluate page when you’re ready.`,
            toast: `${n} mark${n === 1 ? '' : 's'} confirmed · not released to students`,
            undo: () => {
              setSubmissions(course.id, a.id, before);
              return 'I put the marks back as they were. The suggestions above are open again.';
            },
          };
        },
      }}
      doneActions={
        <Button variant="primary" className={gs.full} onClick={onClose}>
          Back to Evaluate
        </Button>
      }
      finalSteps={['KAI evaluates', 'Review and approve', 'Confirm marks']}
      finalValues={() => [`${rows.length} suggested`, `${approved.length} approved`, 'Confirmed']}
      rail={(x) => ({
        source: `${pick(x).label} submissions · rubric · answer key · similarity check`,
        tiles: [
          {
            label: 'Submissions',
            value: (submissions[pick(x).id] ?? []).length,
          },
          {
            label: 'Not confirmed',
            value: (submissions[pick(x).id] ?? []).filter((s) => s.status !== 'confirmed').length,
          },
          { label: 'Rubric marks', value: rubricTotal(pick(x)) },
          {
            label: 'Flagged',
            value: (submissions[pick(x).id] ?? []).filter((s) => s.flag).length,
          },
        ],
        rulesTitle: 'KAI will follow',
        rules: [
          {
            tag: 'Always',
            text: 'Marks only from the rubric and the answer key',
            tone: 'neutral',
          },
          {
            tag: 'Integrity',
            text: 'A similarity flag is a prompt to check, never a finding',
            tone: 'warning',
          },
          {
            tag: 'Your OK',
            text: 'You approve every mark; release stays on the Evaluate page',
            tone: 'ai',
          },
        ],
        footnote: 'KAI suggests marks and feedback. You decide every grade.',
      })}
      placeholder="Type what you want, e.g. “suggest marks and draft feedback for everyone not confirmed”"
    />
  );
}
