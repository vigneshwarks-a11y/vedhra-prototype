import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { KaiBullets } from '@/components/kai/AgentWorkspace';
import { Chip, guideStyles as gs } from '@/components/kai/guide/GuidePieces';
import type { Course } from '@/data/courses.sample';
import { fitRubric, RUBRIC_REFINES, unitsFor, type RubricDraft } from '@/data/kaiGen.sample';
import { addAssignment, assignmentPath, formatDay, removeAssessment, useCourseAssessments } from '../assessmentStore';
import { courseTopics } from './courseTopics';
import { CreateAssignmentWizard } from './AssignmentKaiBuilder';
import { ChatLink, GuidedChat, useFormMode, type GAnswers, type GQ } from './GuidedChat';
import { Note, Tag } from './KaiWizard';
import { windowIssues } from './QuizKaiBuilder';
import g from './guidedBuilders.module.css';

type Kind = 'essay' | 'case' | 'lab' | 'problems';
type Crit = {
  id: string;
  label: string;
  weight: number;
  reason: string;
  suggested?: boolean;
};

/** Brief templates and KAI-suggested rubric criteria per assignment type (PSY-301 sample content). */
const KINDS: Record<
  Kind,
  {
    label: string;
    hint: string;
    noun: string;
    tasks: (f: string) => string[];
    deliverables: string;
    criteria: Crit[];
  }
> = {
  essay: {
    label: 'Essay',
    hint: '1,000 to 1,200 words · argued answer',
    noun: 'Essay',
    tasks: (f) => [`Explain the main model of ${f} in your own words.`, 'Argue for or against one claim from class, using at least two studies.', 'Conclude with one implication for how students study.'],
    deliverables: '1,000 to 1,200 words as one PDF, references in APA style.',
    criteria: [
      {
        id: 'understanding',
        label: 'Understanding of the model',
        weight: 30,
        reason: 'Matches the unit’s course outcome',
        suggested: true,
      },
      {
        id: 'argument',
        label: 'Argument and evaluation',
        weight: 30,
        reason: 'Most marks were lost on this in Assignment 1',
        suggested: true,
      },
      {
        id: 'evidence',
        label: 'Use of evidence',
        weight: 25,
        reason: 'At least two studies from class',
        suggested: true,
      },
      {
        id: 'clarity',
        label: 'Clarity and referencing',
        weight: 15,
        reason: 'Department standard for every essay',
        suggested: true,
      },
      {
        id: 'reflection',
        label: 'Reflection on own learning',
        weight: 10,
        reason: 'Optional: adds a personal link',
      },
    ],
  },
  case: {
    label: 'Case study',
    hint: 'Analyse a real or vignette case',
    noun: 'Case study',
    tasks: (f) => [
      `Read the case of a student preparing for exams and identify where ${f} explains what happens.`,
      'Apply two concepts from class, quoting the case.',
      'Recommend one change the student should make, with evidence for it.',
    ],
    deliverables: '800 to 1,000 words as one PDF, with the case lines you quote.',
    criteria: [
      {
        id: 'diagnosis',
        label: 'Identifies the memory process in the case',
        weight: 30,
        reason: 'Core of CO3',
        suggested: true,
      },
      {
        id: 'application',
        label: 'Applies concepts with quotes from the case',
        weight: 30,
        reason: 'Checks transfer, not recall',
        suggested: true,
      },
      {
        id: 'recommendation',
        label: 'Evidence-based recommendation',
        weight: 25,
        reason: 'Links research to practice',
        suggested: true,
      },
      {
        id: 'clarity',
        label: 'Clarity and referencing',
        weight: 15,
        reason: 'Department standard',
        suggested: true,
      },
      {
        id: 'alternatives',
        label: 'Considers an alternative explanation',
        weight: 15,
        reason: 'Optional: rewards critical thinking',
      },
    ],
  },
  lab: {
    label: 'Lab report',
    hint: 'Run the task in Psych Lab 2, report it',
    noun: 'Lab report',
    tasks: (f) => [
      `Run the ${f} task in pairs: 20 trials per condition.`,
      'Record the raw data in the sheet provided and compute each condition mean.',
      'Plot the means and explain the difference using the model from class.',
    ],
    deliverables: 'Lab report (method, results table, plot, discussion) plus the data sheet.',
    criteria: [
      {
        id: 'method',
        label: 'Method followed and described',
        weight: 20,
        reason: 'Replicable by another pair',
        suggested: true,
      },
      {
        id: 'data',
        label: 'Data and calculations',
        weight: 35,
        reason: 'Most marks lost here in Lab 1',
        suggested: true,
      },
      {
        id: 'results',
        label: 'Plot and results',
        weight: 20,
        reason: 'APA-style figure',
        suggested: true,
      },
      {
        id: 'discussion',
        label: 'Discussion with the model',
        weight: 25,
        reason: 'Ties results to CO3',
        suggested: true,
      },
      {
        id: 'ethics',
        label: 'Consent and ethics note',
        weight: 10,
        reason: 'Optional: needed if outside the class',
      },
    ],
  },
  problems: {
    label: 'Problem set',
    hint: 'Short applied problems, each marked',
    noun: 'Problem set',
    tasks: (f) => [`Answer five short problems on ${f}, each with a one-line reason.`, 'Compute the effect size for the given data set.', 'Predict the result of one new experiment and justify it.'],
    deliverables: 'Answers in the template provided, as one PDF.',
    criteria: [
      {
        id: 'accuracy',
        label: 'Correct answers',
        weight: 40,
        reason: 'Checked against the key',
        suggested: true,
      },
      {
        id: 'working',
        label: 'Working and reasons shown',
        weight: 35,
        reason: 'Partial credit for method',
        suggested: true,
      },
      {
        id: 'prediction',
        label: 'Prediction justified with theory',
        weight: 25,
        reason: 'The one Apply-level task',
        suggested: true,
      },
      {
        id: 'presentation',
        label: 'Presentation',
        weight: 10,
        reason: 'Optional: neat, labelled answers',
      },
    ],
  },
};

const DUES: Record<string, { label: string; hint: string }> = {
  '2026-11-30': { label: 'Mon 30 Nov, 23:59', hint: 'Only 6 days to work' },
  '2026-12-03': {
    label: 'Thu 3 Dec, 23:59',
    hint: '9 days to work · before the exam week',
  },
  '2026-12-04': {
    label: 'Fri 4 Dec, 23:59',
    hint: 'Assignment 3 is due the same day',
  },
};
const SETTINGS = [
  {
    value: 'similarity',
    label: 'Similarity check on submit',
    hint: 'Within the class, the 2025 batch and course material',
    kai: 'Used for every PSY-301 assignment so far',
  },
  {
    value: 'pdf',
    label: 'One PDF file, up to 10 MB',
    hint: 'Same as Assignment 1',
    kai: 'Fits the evaluate flow',
  },
  {
    value: 'late',
    label: 'Late submissions up to 2 days',
    hint: '10% off per day, per the course settings',
    kai: 'Course policy',
  },
  {
    value: 'rubric',
    label: 'Show the rubric to students',
    hint: 'Visible with the brief',
  },
  {
    value: 'pairs',
    label: 'Pair work allowed',
    hint: 'One submission per pair',
  },
];

const MONTHS3 = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/**
 * Create assignment with KAI (Assignments tab → “Create Assignment with KAI”, `?kai=create`; `?form=1` = the form).
 * One question at a time: unit → type → total marks → rubric criteria (✦ suggested) → due date → submission settings →
 * ✦ Create assignment → brief and rubric in the feed (edit, regenerate, refine) → Publish in the chat → toast with Undo.
 */
export function CreateAssignmentKai({ open, onClose, course }: { open: boolean; onClose: () => void; course: Course }) {
  const mode = useFormMode();
  if (!open) return null;
  const close = () => {
    mode.toChat();
    onClose();
  };
  if (mode.form) return <CreateAssignmentWizard open onClose={close} course={course} headerExtra={<ChatLink onClick={mode.toChat} />} />;
  return <AssignmentChat course={course} onClose={close} onForm={mode.toForm} />;
}

function AssignmentChat({ course, onClose, onForm }: { course: Course; onClose: () => void; onForm: () => void }) {
  const navigate = useNavigate();
  const { items } = useCourseAssessments(course.id);
  const units = useMemo(() => unitsFor(course.id, courseTopics(course.id, '')), [course.id]);
  const assignments = items.filter((x) => x.kind === 'assignment');
  const students = course.roster.length;
  const nextUnit = units[3]?.no ?? units[0]?.no ?? 'Unit 1';

  const [a, setA] = useState<GAnswers>({});
  const [topic, setTopic] = useState('');
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [tasks, setTasks] = useState('');
  const [deliverables, setDeliverables] = useState('');
  const [rubric, setRubric] = useState<RubricDraft[]>([]);
  const [version, setVersion] = useState(1);
  const [notify, setNotify] = useState(true);
  const [result, setResult] = useState<{ id: string; label: string } | null>(null);

  const kindOf = (ans: GAnswers) => (ans.type?.[0] as Kind) ?? 'essay';
  const unitOf = (ans: GAnswers) => units.find((u) => u.no === ans.unit?.[0]) ?? units[3] ?? units[0];

  const questions = (ans: GAnswers): GQ[] => {
    const k = KINDS[kindOf(ans)];
    const due = ans.due?.[0];
    return [
      {
        id: 'unit',
        label: 'Unit and topic',
        ask: 'Which unit should the assignment assess? I picked the unit you are teaching now.',
        options: units.map((u) => ({
          value: u.no,
          label: `${u.no} · ${u.name}`,
          hint: `${u.co}${assignments.some((x) => x.kind === 'assignment' && x.outcomes.includes(u.co)) ? ' · already assessed once' : ' · not assessed yet'}`,
        })),
        suggest: [nextUnit],
        why: 'Unit 4 runs Sessions 15 to 24, including the levels of processing lab on Fri 4 Dec.',
      },
      {
        id: 'type',
        label: 'Assignment type',
        ask: 'What type of assignment?',
        options: (Object.keys(KINDS) as Kind[]).map((v) => ({
          value: v,
          label: KINDS[v].label,
          hint: KINDS[v].hint,
        })),
        suggest: ['case'],
        why: 'Assignment 1 was a log with short answers; a case study checks transfer to a new situation.',
      },
      {
        id: 'marks',
        label: 'Total marks',
        ask: 'Out of how many marks?',
        options: ['10', '15', '20', '25', ...(ans.marks?.[0] && !['10', '15', '20', '25'].includes(ans.marks[0]) ? [ans.marks[0]] : [])].map((v) => ({
          value: v,
          label: `${v} marks`,
          hint: v === '20' ? 'Matches the 20% weight in the assessment plan' : undefined,
        })),
        suggest: ['20'],
      },
      {
        id: 'rubric',
        label: 'Rubric criteria',
        ask: `Which criteria should the ${k.label.toLowerCase()} rubric use? I weighted them to add up to your total.`,
        multi: true,
        options: k.criteria.map((c) => ({
          value: c.id,
          label: c.label,
          hint: `${c.weight}% weight`,
          kai: c.suggested ? c.reason : undefined,
        })),
        suggest: k.criteria.filter((c) => c.suggested).map((c) => c.id),
      },
      {
        id: 'due',
        label: 'Due date',
        ask: 'When is it due? I checked the term calendar and your other deadlines; exams start on 27 Jan.',
        options: [
          ...Object.entries(DUES),
          ...(due && !DUES[due]
            ? [
                [
                  due,
                  {
                    label: `${formatDay(due)}, 23:59`,
                    hint: 'From what you typed',
                  },
                ] as const,
              ]
            : []),
        ].map(([value, d]) => ({ value, label: d.label, hint: d.hint })),
        suggest: ['2026-12-03'],
      },
      {
        id: 'settings',
        label: 'Submission settings',
        ask: 'How should students submit?',
        multi: true,
        optional: true,
        options: SETTINGS,
        suggest: ['similarity', 'pdf', 'late'],
      },
    ];
  };

  const parse = (text: string) => {
    const l = text.toLowerCase();
    const out: GAnswers = {};
    const said: string[] = [];
    const kind: Kind | null = /case/.test(l) ? 'case' : /essay/.test(l) ? 'essay' : /lab/.test(l) ? 'lab' : /problem/.test(l) ? 'problems' : null;
    if (kind) {
      out.type = [kind];
      said.push(KINDS[kind].label.toLowerCase());
    }
    const um = /unit\s*(\d)/.exec(l);
    const unit = um ? units.find((u) => u.no === `Unit ${um[1]}`) : units.find((u) => u.keywords.test(l));
    if (unit) {
      out.unit = [unit.no];
      said.push(`${unit.no} · ${unit.name}`);
    }
    const t = /(?:on|about|covering)\s+([a-z0-9 ’'&-]+?)(?:\s+due\b|\s+for\b|,|\.|$)/.exec(l);
    if (t) {
      setTopic(t[1].trim().replace(/^(the|a|an)\s+/, ''));
      said.push(`topic “${t[1].trim()}”`);
    }
    const m = /(\d+)\s*-?\s*marks?/.exec(l);
    if (m) {
      out.marks = [m[1]];
      said.push(`${m[1]} marks`);
    }
    const dt = /due\s+(?:on\s+)?(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/.exec(l);
    if (dt) {
      const iso = `2026-${String(MONTHS3.indexOf(dt[2]) + 1).padStart(2, '0')}-${dt[1].padStart(2, '0')}`;
      out.due = [iso];
      said.push(`due ${formatDay(iso)}`);
    }
    if (/pair/.test(l)) {
      out.settings = ['similarity', 'pdf', 'late', 'pairs'];
      said.push('pair work allowed');
    }
    return { answers: out, said };
  };

  const draft = (ans: GAnswers, v: number) => {
    const u = unitOf(ans);
    const k = KINDS[kindOf(ans)];
    const marks = Number(ans.marks?.[0] ?? 20);
    const focusRaw = topic || u.name.split(':')[0];
    const focus = focusRaw.toLowerCase().startsWith('long-term') ? 'long-term memory' : focusRaw.toLowerCase();
    const crit = k.criteria.filter((c) => (ans.rubric ?? []).includes(c.id));
    const rows = (crit.length ? crit : k.criteria.filter((c) => c.suggested)).map((c) => ({ criterion: c.label, marks: c.weight }));
    setTitle(`${k.noun} · ${focus[0].toUpperCase()}${focus.slice(1)}`);
    setInstructions(
      v % 2
        ? `${marks}-mark ${k.label.toLowerCase()} on ${focus} (${u.no} · ${u.name}). Learning outcome: ${u.co}. Work on your own unless pair work is allowed, and cite every source you use.`
        : `This ${k.label.toLowerCase()} asks you to use what you learned about ${focus} in ${u.no} on something new. It is worth ${marks} marks and maps to ${u.co}. Cite every source, including the session slides.`,
    );
    setTasks(
      k
        .tasks(focus)
        .map((x, i) => `${i + 1}. ${x}`)
        .join('\n'),
    );
    setDeliverables(k.deliverables);
    setRubric(fitRubric(rows, marks));
  };

  const build = (ans: GAnswers) => {
    setA(ans);
    setVersion(1);
    draft(ans, 1);
    return 'Done. Here’s the brief and the rubric, below. Edit any part, refine the rubric, or ask me to redraft the brief. Students see nothing until you publish.';
  };

  const marks = Number(a.marks?.[0] ?? 20);
  const total = rubric.reduce((s, r) => s + (Number.isFinite(r.marks) ? r.marks : 0), 0);
  const due = a.due?.[0] ?? '2026-12-03';
  const u = unitOf(a);
  const others = items.filter((i) => i.status !== 'draft').map((i) => (i.kind === 'assignment' ? { label: i.label, date: i.due.date, verb: 'is due' } : { label: i.label, date: i.opens.date, verb: 'opens' }));
  const issues = windowIssues(due, due, others);
  const block = issues.block.filter((x) => !/closing date/.test(x)).map((x) => x.replace('The opening date is in the past.', 'The due date is in the past.'));
  const problems = [!title.trim() && 'Add a title.', !tasks.trim() && 'Add at least one task.', total !== marks && `The rubric adds up to ${total}, not ${marks}.`, ...block].filter(Boolean) as string[];
  const settingsLabels = SETTINGS.filter((x) => (a.settings ?? []).includes(x.value)).map((x) => x.label);

  return (
    <GuidedChat
      title="Create assignment with KAI"
      context={`${course.code} ${course.title} · from the syllabus units, the CO mapping, published sessions and past rubrics`}
      exitLabel="Assignments"
      onClose={onClose}
      onForm={onForm}
      draftsKey={`assignment-${course.id}`}
      draftsLabel="Your unfinished assignments"
      draftsIntro="Assignments you started with KAI that are not saved to the course yet."
      draftTitle={(ans) => `${KINDS[kindOf(ans)].label} · ${unitOf(ans)?.no ?? 'no unit yet'}`}
      introLead={`Let’s set an assignment for ${course.code}. I used the syllabus, the CO mapping, your published sessions and the rubrics you used before. Here’s what I pulled:`}
      introBullets={[
        `${units.length} syllabus units; ${units.map((x) => `${x.no} → ${x.co}`).join(', ')}`,
        '14 published sessions; Unit 4 (long-term memory) starts with Session 15 and has a lab on Fri 4 Dec',
        `${assignments.length} assignments so far: ${assignments.map((x) => `${x.label} · ${x.topic}`).join('; ')}`,
        'Past rubrics: Assignment 1 (3 criteria, 15 marks, 8 submissions); most marks were lost on applying theory',
        `Assessment plan: assignments carry 20% · ${students} students · end-semester exams from 27 Jan`,
      ]}
      questions={questions}
      parse={parse}
      createLabel="Create assignment"
      loader={{
        title: 'KAI is drafting your assignment',
        steps: (ans) => [
          `Reading ${unitOf(ans).no} · ${unitOf(ans).name} in the syllabus`,
          `Drafting a ${KINDS[kindOf(ans)].label.toLowerCase()} brief mapped to ${unitOf(ans).co}`,
          `Weighting the rubric to add up to ${ans.marks?.[0] ?? 20} marks`,
          'Checking the due date against the term calendar',
        ],
        source: 'Syllabus · CO mapping · past rubrics',
      }}
      onBuild={build}
      review={({ locked, done }) => (
        <div className={g.review}>
          <div className={g.head}>
            <div>
              <p className="heading-sm text-primary">{done ? 'Published brief' : `Brief · draft ${version}`}</p>
              <p className="body-xs text-secondary">
                {u.no} · {u.name} · {u.co} · {marks} marks · due {formatDay(due)}, 23:59
              </p>
            </div>
            {!locked && (
              <div className={g.headActions}>
                <Button
                  size="sm"
                  variant="ai"
                  onClick={() => {
                    setVersion((v) => v + 1);
                    draft(a, version + 1);
                  }}
                >
                  Regenerate brief
                </Button>
              </div>
            )}
          </div>
          <label className="label-sm text-secondary">
            Title
            <input className={g.field} value={title} readOnly={locked} onChange={(e) => setTitle(e.target.value)} />
          </label>
          <label className="label-sm text-secondary">
            Instructions
            <textarea className={g.field} rows={3} value={instructions} readOnly={locked} onChange={(e) => setInstructions(e.target.value)} />
          </label>
          <label className="label-sm text-secondary">
            Tasks
            <textarea className={g.field} rows={4} value={tasks} readOnly={locked} onChange={(e) => setTasks(e.target.value)} />
          </label>
          <label className="label-sm text-secondary">
            What students submit
            <input className={g.field} value={deliverables} readOnly={locked} onChange={(e) => setDeliverables(e.target.value)} />
          </label>
          <div className={g.head}>
            <p className="label-md text-primary">
              Rubric · {total} of {marks} marks
            </p>
            {!locked && (
              <div className={g.headActions}>
                {RUBRIC_REFINES.map((r) => (
                  <Button key={r.label} size="sm" variant="ai" onClick={() => setRubric((rows) => r.apply(rows, marks))}>
                    {r.label}
                  </Button>
                ))}
              </div>
            )}
          </div>
          <div className={g.tableWrap}>
            <table className={g.table}>
              <thead>
                <tr>
                  <th scope="col" className="label-sm text-secondary">
                    Criterion
                  </th>
                  <th scope="col" className={`label-sm text-secondary ${g.num}`}>
                    Marks
                  </th>
                </tr>
              </thead>
              <tbody>
                {rubric.map((r, i) => (
                  <tr key={i}>
                    <td>
                      <input
                        className={g.field}
                        value={r.criterion}
                        readOnly={locked}
                        aria-label={`Criterion ${i + 1}`}
                        onChange={(e) => setRubric((rows) => rows.map((x, k) => (k === i ? { ...x, criterion: e.target.value } : x)))}
                      />
                    </td>
                    <td className={g.num}>
                      <input
                        className={`${g.field} ${g.marks}`}
                        type="number"
                        min={1}
                        value={r.marks}
                        readOnly={locked}
                        aria-label={`Marks for ${r.criterion}`}
                        onChange={(e) => setRubric((rows) => rows.map((x, k) => (k === i ? { ...x, marks: Number(e.target.value) } : x)))}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className={g.line}>
            <Tag tone="ai">✦ Drafted by KAI</Tag>
            <Tag tone="info">{u.co}</Tag>
            {settingsLabels.map((x) => (
              <Tag key={x}>{x}</Tag>
            ))}
          </div>
          {!locked && problems.length > 0 && <Note tone="warn">Before publishing: {problems.join(' ')}</Note>}
        </div>
      )}
      followUps={[
        {
          id: 'why',
          label: 'Why these weights?',
          run: () => (
            <>
              <p className="body-md text-primary">How I weighted the rubric:</p>
              <KaiBullets items={KINDS[kindOf(a)].criteria.filter((c) => rubric.some((r) => r.criterion === c.label)).map((c) => `${c.label}: ${c.reason}`)} />
            </>
          ),
        },
      ]}
      onReviewText={(text) => {
        const r = RUBRIC_REFINES.find((x) => text.toLowerCase().includes(x.label.toLowerCase().split(' ')[0]) && text.toLowerCase().includes(x.label.toLowerCase().split(' ').slice(-1)[0]));
        if (r) {
          setRubric((rows) => r.apply(rows, marks));
          return `Done: ${r.label.toLowerCase()}. The rubric still adds up to ${marks}.`;
        }
        if (/regenerate|redraft|rewrite/.test(text.toLowerCase())) {
          setVersion((v) => v + 1);
          draft(a, version + 1);
          return 'Redrafted the brief. The rubric is unchanged.';
        }
        return null;
      }}
      confirm={{
        railLabel: 'Publish assignment',
        icon: 'check',
        disabled: problems.length > 0,
        disabledTitle: problems[0],
        prompt: () => (
          <>
            <p className="body-md text-primary">
              Publish “{title}”? The {students} students see it now, due {formatDay(due)} at 23:59.
            </p>
            <dl className={g.rows}>
              <div className={g.row}>
                <dt className="body-sm text-secondary">Unit and outcome</dt>
                <dd className="label-md text-primary">
                  {u.no} · {u.co}
                </dd>
              </div>
              <div className={g.row}>
                <dt className="body-sm text-secondary">Rubric</dt>
                <dd className="label-md text-primary">
                  {rubric.length} criteria · {total} marks
                </dd>
              </div>
              <div className={g.row}>
                <dt className="body-sm text-secondary">Submission</dt>
                <dd className="label-md text-primary">{settingsLabels.join(' · ') || 'Default settings'}</dd>
              </div>
            </dl>
            {issues.warn.length > 0 && <Note tone="warn">Check first: {issues.warn.join(' ')}</Note>}
            <div className={gs.chips}>
              <Chip toggle suggested on={notify} label={`Notify the ${students} students`} reason="One LMS notification and email with the brief" onClick={() => setNotify((v) => !v)} />
            </div>
          </>
        ),
        confirmLabel: 'Publish assignment',
        run: () => {
          const res = addAssignment(course.id, {
            topic: title.replace(/^[A-Za-z -]+ · /, '').trim() || title.trim(),
            brief: `${instructions.trim()}\n\nTasks:\n${tasks.trim()}\n\nSubmit: ${deliverables.trim()}`,
            due: { date: due, time: '23:59' },
            outcomes: [u.co],
            rubric: rubric.map((r, i) => ({
              id: `r${i + 1}`,
              criterion: r.criterion,
              excellent: 'Fully meets the criterion with clear evidence',
              adequate: 'Partly meets the criterion',
              needsWork: 'Does not yet meet the criterion',
              marks: r.marks,
            })),
            aiPolicy: ['Course tutor can explain the models', 'Tutor will not write or rewrite answers', 'Students see their own AI use log'],
            status: 'open',
            createdWithKai: true,
            submissions: { done: 0, total: students },
            refinements: [],
            unit: u.no,
          });
          setResult(res);
          return {
            message: `${res.label} · ${title} is published, due ${formatDay(due)} at 23:59${notify ? `. The ${students} students were notified` : ''}. It’s in the assignments table.`,
            toast: `${res.label} published${notify ? ` · ${students} students notified` : ''}`,
            undo: () => {
              removeAssessment(course.id, res.id);
              return `I unpublished ${res.label} and took it off the course. The brief above is a draft again.`;
            },
          };
        },
      }}
      doneActions={
        <>
          <Button variant="primary" className={gs.full} onClick={() => result && navigate(assignmentPath(course.id, result.id))}>
            Open {result?.label ?? 'assignment'}
          </Button>
          <Button className={gs.full} onClick={onClose}>
            Back to assignments
          </Button>
        </>
      }
      finalSteps={['KAI drafts it', 'Review brief and rubric', 'Publish']}
      finalValues={() => [`${rubric.length} criteria · ${total} marks`, 'Checked by you', 'Published']}
      rail={(ans) => ({
        source: `${course.code} syllabus · CO mapping · published sessions · past rubrics`,
        tiles: [
          { label: 'Syllabus units', value: units.length },
          { label: 'Assignments so far', value: assignments.length },
          { label: 'Total marks', value: ans.marks?.[0] ?? 20 },
          { label: 'Students', value: students },
        ],
        rulesTitle: 'KAI will follow',
        rules: [
          {
            tag: 'Always',
            text: 'The rubric adds up to the total marks',
            tone: 'neutral',
          },
          {
            tag: 'Calendar',
            text: 'No due date on a holiday or in the exam week',
            tone: 'info',
          },
          {
            tag: 'Policy',
            text: 'The course AI-use rules are attached to the brief',
            tone: 'neutral',
          },
          {
            tag: 'Your OK',
            text: 'Students see it only after you publish',
            tone: 'ai',
          },
        ],
        footnote: 'KAI drafts the brief and rubric. You check and publish them.',
      })}
      placeholder="Type what you want, e.g. “case study on encoding, 20 marks, due 4 Dec”"
    />
  );
}
