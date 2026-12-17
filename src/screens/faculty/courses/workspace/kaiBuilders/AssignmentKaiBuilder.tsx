import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { KaiBusy } from '@/components/composites';
import { Input, KaiWorking, TextArea } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { KaiBuilder, type BuilderAnswers, type BuilderStep } from '@/components/kai/KaiBuilder';
import type { Assignment, RubricRow } from '@/data/courseAssessments.sample';
import type { Course } from '@/data/courses.sample';
import { draftAssignment, fitRubric, parseAssignmentRequest, RUBRIC_REFINES, unitsFor, type AssignType, type RubricDraft } from '@/data/kaiGen.sample';
import { addAssignment, assignmentPath, formatDay, TODAY, useCourseAssessments } from '../assessmentStore';
import { answersKey, courseOutcomes, courseTopics } from './courseTopics';
import { cx as cxw, Field, KaiWizard, Note, NotifyPreview, prefersReducedMotion, SuccessState, useTrace, wz } from './KaiWizard';
import { windowIssues } from './QuizKaiBuilder';
import s from './kaiBuilders.module.css';
import { DateField } from '@/components/DateField';

type Crit = { criterion: string; excellent: string; adequate: string; needsWork: string };
export type AssignmentDraft = { title: string; brief: string; deliverables: string[]; rubric: (Crit & { weight: number })[]; outcomes: string[]; sources: string[] };

const TYPES = [
  { value: 'problems', label: 'Problem set' },
  { value: 'essay', label: 'Essay' },
  { value: 'project', label: 'Mini project' },
  { value: 'case', label: 'Case analysis' },
  { value: 'lab', label: 'Lab report' },
];
const EFFORT: Record<string, string> = { '2h': 'about 2 hours', '5h': 'about 5 hours', '10h': 'about 10 hours', team: 'a team project over two weeks' };
const WEIGHTS: Record<number, number[]> = { 3: [40, 35, 25], 4: [30, 30, 25, 15], 5: [25, 25, 20, 15, 15] };

const CRITERIA: Record<string, Crit[]> = {
  problems: [
    { criterion: 'Correct use of the models', excellent: 'Every answer applies the right model accurately', adequate: 'Most answers apply the right model', needsWork: 'Models confused or missing' },
    { criterion: 'Working shown', excellent: 'Each step is clear and justified', adequate: 'Main steps shown', needsWork: 'Answers without reasoning' },
    { criterion: 'Interpretation', excellent: 'Explains what each result means', adequate: 'Some interpretation', needsWork: 'No interpretation' },
    { criterion: 'Use of course material', excellent: 'Cites the right lecture or reading', adequate: 'Some references', needsWork: 'No references' },
    { criterion: 'Presentation', excellent: 'Clear and easy to follow', adequate: 'Mostly clear', needsWork: 'Hard to follow' },
  ],
  essay: [
    { criterion: 'Argument', excellent: 'A clear claim, developed throughout', adequate: 'A claim that is partly developed', needsWork: 'No clear claim' },
    { criterion: 'Use of evidence', excellent: 'Well-chosen studies, critically discussed', adequate: 'Relevant studies, described', needsWork: 'Little or no evidence' },
    { criterion: 'Understanding of theory', excellent: 'Accurate and nuanced', adequate: 'Accurate with gaps', needsWork: 'Inaccurate' },
    { criterion: 'Structure', excellent: 'Logical flow with signposting', adequate: 'Mostly logical', needsWork: 'Disorganised' },
    { criterion: 'Referencing', excellent: 'Consistent APA style', adequate: 'Minor errors', needsWork: 'Missing references' },
  ],
  project: [
    { criterion: 'Question and design', excellent: 'Focused question, sound design', adequate: 'Reasonable design with gaps', needsWork: 'Unclear question or design' },
    { criterion: 'Link to theory', excellent: 'Grounded in course models', adequate: 'Some link to theory', needsWork: 'No link to theory' },
    { criterion: 'Analysis', excellent: 'Results analysed and explained', adequate: 'Results described', needsWork: 'Results missing' },
    { criterion: 'Reflection', excellent: 'Honest limits and next steps', adequate: 'Some reflection', needsWork: 'No reflection' },
    { criterion: 'Presentation', excellent: 'Clear and well organised', adequate: 'Mostly clear', needsWork: 'Hard to follow' },
  ],
  case: [
    { criterion: 'Identifying the issue', excellent: 'Pinpoints the key memory process', adequate: 'Names a relevant process', needsWork: 'Misreads the case' },
    { criterion: 'Applying theory', excellent: 'Applies models precisely to the case', adequate: 'Applies models in general terms', needsWork: 'No theory applied' },
    { criterion: 'Use of evidence', excellent: 'Supports each point with research', adequate: 'Some support', needsWork: 'Unsupported claims' },
    { criterion: 'Recommendations', excellent: 'Practical and justified', adequate: 'Practical but thin', needsWork: 'None given' },
    { criterion: 'Clarity', excellent: 'Concise and clear', adequate: 'Mostly clear', needsWork: 'Unclear' },
  ],
  lab: [
    { criterion: 'Method', excellent: 'Replicable, clearly described', adequate: 'Mostly clear', needsWork: 'Cannot be replicated' },
    { criterion: 'Results', excellent: 'Accurate, well presented', adequate: 'Accurate, basic presentation', needsWork: 'Errors or missing' },
    { criterion: 'Discussion', excellent: 'Links results to theory and limits', adequate: 'Some link to theory', needsWork: 'No discussion' },
    { criterion: 'Introduction', excellent: 'Clear rationale and hypothesis', adequate: 'Hypothesis stated', needsWork: 'No hypothesis' },
    { criterion: 'Report format', excellent: 'Full APA format', adequate: 'Minor format errors', needsWork: 'Format not followed' },
  ],
};

const DELIVERABLES: Record<string, string[]> = {
  problems: ['Answers to all problems with working shown', 'A one-paragraph reflection on the hardest problem'],
  essay: ['An essay of about 1,500 words', 'A reference list in APA style'],
  project: ['A short project plan (1 page)', 'A 1,200-word report', 'A 5-minute recorded or in-class presentation'],
  case: ['A written case analysis of about 1,000 words', 'Two practical recommendations with reasons'],
  lab: ['A lab report with introduction, method, results and discussion', 'Raw data as an appendix'],
};

function draftFor(a: BuilderAnswers): AssignmentDraft {
  const topics = a.topics?.length ? a.topics : ['Working memory'];
  const topic = topics.join(' and ');
  const type = a.type?.[0] ?? 'case';
  const typeLabel = TYPES.find((t) => t.value === type)?.label ?? 'Assignment';
  const level = a.difficulty?.[0] ?? 'medium';
  const size = Number(a.rubric?.[0] ?? 4);
  const weights = WEIGHTS[size] ?? WEIGHTS[4];
  const effort = EFFORT[a.effort?.[0] ?? '5h'];
  const outcomes = a.outcomes ?? ['CO2'];
  const team = a.effort?.[0] === 'team';
  const levelLine =
    level === 'easy'
      ? 'Focus on explaining the core ideas accurately.'
      : level === 'hard'
        ? 'Go beyond the lectures: compare at least two models and judge which explains the evidence better.'
        : 'Use the models from class and apply them to a new situation.';
  const brief = [
    `In this ${typeLabel.toLowerCase()}, you will apply what you have learned about ${topic.toLowerCase()} to a real situation.`,
    team ? 'Work in teams of three or four and agree on roles at the start.' : 'Work on your own.',
    levelLine,
    `Use at least two sources from the course material and cite them.`,
    `It should take ${effort} and is assessed against ${outcomes.join(', ')}.`,
  ].join(' ');
  return {
    title: `${typeLabel}: ${topic}`,
    brief,
    deliverables: [...(DELIVERABLES[type] ?? DELIVERABLES.case), ...(team ? ['A short note on who did what'] : [])],
    rubric: (CRITERIA[type] ?? CRITERIA.case).slice(0, weights.length).map((c, i) => ({ ...c, weight: weights[i] })),
    outcomes,
    sources: ['Approved syllabus 2026-27', ...topics.map((t) => `Lecture slides · ${t}`)],
  };
}

/** "Draft an assignment with KAI" for F02.9. Fills the editor only after the faculty picks "Use this draft". */
export function AssignmentKaiBuilder({
  open,
  onClose,
  courseId,
  courseTitle,
  assignment,
  onUse,
}: {
  open: boolean;
  onClose: () => void;
  courseId: string;
  courseTitle: string;
  assignment: Assignment;
  onUse: (patch: Pick<Assignment, 'topic' | 'brief' | 'outcomes' | 'rubric'>) => void;
}) {
  const topics = courseTopics(courseId, '');
  const [edits, setEdits] = useState<Record<string, { title?: string; brief?: string }>>({});

  const steps: BuilderStep[] = [
    {
      id: 'topics',
      label: 'Lessons',
      ask: 'Which lessons should the assignment cover?',
      multi: true,
      options: topics.map((t) => ({ value: t.value, label: t.label, hint: t.co })),
      suggest: [topics.find((t) => assignment.topic.toLowerCase().includes(t.value.toLowerCase()))?.value ?? topics[0]?.value].filter(Boolean) as string[],
      why: 'Closest to this assignment’s topic.',
    },
    { id: 'type', label: 'Type', ask: 'What kind of assignment?', options: TYPES, suggest: ['case'], why: 'Case analysis fits applied memory topics.' },
    {
      id: 'difficulty',
      label: 'Difficulty',
      ask: 'How demanding should it be?',
      options: [
        { value: 'easy', label: 'Easy' },
        { value: 'medium', label: 'Medium' },
        { value: 'hard', label: 'Hard' },
      ],
      suggest: ['medium'],
    },
    {
      id: 'effort',
      label: 'Expected effort',
      ask: 'How much time should students spend?',
      options: [
        { value: '2h', label: '2 hours' },
        { value: '5h', label: '5 hours' },
        { value: '10h', label: '10 hours' },
        { value: 'team', label: 'Team project' },
      ],
      suggest: ['5h'],
      why: 'Fits one week alongside the other courses.',
    },
    {
      id: 'outcomes',
      label: 'Outcomes',
      ask: 'Which course outcomes should it assess?',
      multi: true,
      options: ['CO1', 'CO2', 'CO3', 'CO4'].map((v) => ({ value: v, label: v })),
      suggest: assignment.outcomes.filter((o) => ['CO1', 'CO2', 'CO3', 'CO4'].includes(o)).length ? assignment.outcomes.filter((o) => ['CO1', 'CO2', 'CO3', 'CO4'].includes(o)) : ['CO2', 'CO3'],
    },
    {
      id: 'rubric',
      label: 'Rubric size',
      ask: 'How many rubric criteria?',
      options: ['3', '4', '5'].map((v) => ({ value: v, label: `${v} criteria` })),
      suggest: ['4'],
    },
  ];

  const finalDraft = (a: BuilderAnswers): AssignmentDraft => {
    const d = draftFor(a);
    const e = edits[answersKey(a)] ?? {};
    return { ...d, title: e.title ?? d.title, brief: e.brief ?? d.brief };
  };

  const renderResult = (a: BuilderAnswers) => {
    const key = answersKey(a);
    const d = finalDraft(a);
    const total = d.rubric.reduce((n, r) => n + r.weight, 0);
    const edit = (patch: { title?: string; brief?: string }) => setEdits((m) => ({ ...m, [key]: { ...m[key], ...patch } }));
    return (
      <div className={s.result}>
        <label className={s.field}>
          <span className="label-sm text-secondary">Title</span>
          <Input aria-label="Draft title" value={d.title} onChange={(e) => edit({ title: e.target.value })} />
        </label>
        <label className={s.field}>
          <span className="label-sm text-secondary">Brief</span>
          <TextArea aria-label="Draft brief" rows={5} value={d.brief} onChange={(e) => edit({ brief: e.target.value })} />
        </label>
        <div className={s.field}>
          <span className="label-sm text-secondary">Deliverables</span>
          <ul className={`body-sm text-primary ${s.deliverables}`}>
            {d.deliverables.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
        </div>
        <div className={s.field}>
          <div className={s.bar}>
            <span className="label-sm text-secondary">Rubric</span>
            <Badge tone={total === 100 ? 'success' : 'warning'}>Weights total {total}%</Badge>
          </div>
          <table className={`body-xs ${s.rubric}`}>
            <thead>
              <tr>
                <th scope="col">Criterion</th>
                <th scope="col" className={s.num}>
                  Weight
                </th>
                <th scope="col">Excellent</th>
                <th scope="col">Adequate</th>
              </tr>
            </thead>
            <tbody>
              {d.rubric.map((r) => (
                <tr key={r.criterion}>
                  <th scope="row" className="label-sm text-primary">
                    {r.criterion}
                  </th>
                  <td className={`tabular ${s.num}`}>{r.weight}%</td>
                  <td className="text-secondary">{r.excellent}</td>
                  <td className="text-secondary">{r.adequate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className={s.badges}>
          {d.outcomes.map((o) => (
            <Badge key={o} tone="info">
              {o}
            </Badge>
          ))}
        </div>
        <div className={s.sources}>
          <span className="body-xs text-tertiary">Sources</span>
          {d.sources.map((x) => (
            <Badge key={x} tone="ai">
              {x}
            </Badge>
          ))}
        </div>
      </div>
    );
  };

  return (
    <KaiBuilder
      open={open}
      onClose={onClose}
      title="Draft an assignment"
      context={`${courseTitle} · uses your syllabus and course outcomes`}
      intro={`I’ll draft a brief, deliverables and a rubric for ${assignment.label}. You can edit the title and brief before using it.`}
      steps={steps}
      working={(a) => [
        'Reading the approved syllabus and outcomes',
        `Drafting the brief for ${(a.topics ?? []).join(' and ') || 'the lessons'}`,
        `Drafting a ${a.rubric?.[0] ?? 4}-criterion rubric from ${(a.outcomes ?? []).join(', ')}`,
      ]}
      renderResult={renderResult}
      confirmLabel={() => 'Use this draft'}
      onConfirm={(a) => {
        const d = finalDraft(a);
        // Keep the assignment's own total (e.g. 15 marks): weights are percentages, scaled to that total
        const existing = (assignment.rubric ?? []).reduce((n: number, r: RubricRow) => n + (r.marks ?? 0), 0) || 100;
        const scaled = d.rubric.map((r) => Math.round((r.weight / 100) * existing));
        scaled[scaled.length - 1] += existing - scaled.reduce((n, m) => n + m, 0);
        const rubric: RubricRow[] = d.rubric.map((r, i) => ({ id: `kai-r${Date.now()}-${i}`, criterion: r.criterion, excellent: r.excellent, adequate: r.adequate, needsWork: r.needsWork, marks: scaled[i] }));
        const brief = `${d.brief}\n\nDeliverables: ${d.deliverables.join('; ')}.`;
        onUse({ topic: d.title, brief, outcomes: d.outcomes, rubric });
      }}
      footnote="KAI drafts; you decide. Students see nothing until you publish."
      pulled={{
        lead: 'Here’s what I pulled:',
        bullets: [
          `${topics.length} lessons from the approved syllabus 2026-27`,
          `${courseOutcomes(courseId).length} course outcomes (${courseOutcomes(courseId).join(', ')})`,
          `${assignment.label}${(assignment.rubric ?? []).length ? `: ${(assignment.rubric ?? []).reduce((n: number, r: RubricRow) => n + (r.marks ?? 0), 0)} marks in the current rubric` : ''}`,
        ],
      }}
      rail={{
        source: `${courseTitle} · approved syllabus, outcomes and lecture slides`,
        tiles: (a) => [
          { value: topics.length, label: 'lessons' },
          { value: courseOutcomes(courseId).length, label: 'outcomes' },
          { value: a.rubric?.[0] ?? '–', label: 'rubric criteria' },
          { value: (assignment.rubric ?? []).reduce((n: number, r: RubricRow) => n + (r.marks ?? 0), 0) || 100, label: 'total marks' },
        ],
        rules: [
          { tag: 'Always', text: 'Rubric weights add up to the assignment’s total' },
          { tag: 'Always', text: 'Every criterion maps to a course outcome' },
          { tag: 'Always', text: 'Sources listed with the draft' },
          { tag: 'Your OK', tone: 'ai', text: 'Fills the editor only when you choose Use this draft' },
        ],
      }}
    />
  );
}

/* ════════════════════ Create Assignment with KAI · 3-step wizard ════════════════════
 * 1 Requirements (plain words fill the form: type, unit, topic, marks, due) → 2 Generate and review (title,
 * instructions, tasks, deliverables + a rubric that must add up to the total, Refine rubric with KAI)
 * → 3 Save (due date checks, notify preview) → done. Nothing reaches students until Publish.
 */

const ATYPES: AssignType[] = ['Assignment', 'Lab', 'Mini-project', 'Report'];

export function CreateAssignmentWizard({ open, onClose, course, headerExtra }: { open: boolean; onClose: () => void; course: Course; headerExtra?: ReactNode }) {
  if (!open) return null;
  return <AssignmentWizardInner onClose={onClose} course={course} headerExtra={headerExtra} />;
}

function AssignmentWizardInner({ onClose, course, headerExtra }: { onClose: () => void; course: Course; headerExtra?: ReactNode }) {
  const navigate = useNavigate();
  const { items } = useCourseAssessments(course.id);
  const units = useMemo(() => unitsFor(course.id, courseTopics(course.id, '')), [course.id]);
  const [step, setStep] = useState<'req' | 'gen' | 'rev' | 'save' | 'done'>('req');
  const [nl, setNl] = useState('');
  const [nlDone, setNlDone] = useState<{ ok: boolean; text: string } | null>(null);
  const [unit, setUnit] = useState(units[3]?.no ?? units[0]?.no ?? 'Unit 1');
  const [type, setType] = useState<AssignType>('Assignment');
  const [topic, setTopic] = useState('');
  const [marks, setMarks] = useState(20);
  const [due, setDue] = useState('2026-12-04');
  const [instr, setInstr] = useState('');
  const [criteria, setCriteria] = useState('');
  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [tasks, setTasks] = useState('');
  const [deliverables, setDeliverables] = useState('');
  const [rubric, setRubric] = useState<RubricDraft[]>([]);
  const [refining, setRefining] = useState<string | null>(null);
  const [refineOpen, setRefineOpen] = useState(false);
  const [notify, setNotify] = useState(true);
  const [preview, setPreview] = useState(false);
  const [result, setResult] = useState<{ kind: 'draft' | 'publish'; id: string; label: string } | null>(null);

  const u = units.find((x) => x.no === unit) ?? units[0];
  const unitName = u ? `${u.no} · ${u.name}` : unit;
  const marksBad = !(marks >= 5 && marks <= 100);

  const fillForm = () => {
    const text = nl.trim();
    if (!text) {
      setNlDone({ ok: false, text: 'Describe the assignment first, for example “20-mark lab on the Stroop effect, due 4 Dec, pair work allowed”.' });
      return;
    }
    const { found, said } = parseAssignmentRequest(text, units);
    if (!said.length) {
      setNlDone({ ok: false, text: 'KAI couldn’t find any details in that. Mention a type, marks, a unit or topic, or a due date.' });
      return;
    }
    if (found.marks) setMarks(Number(found.marks));
    if (found.type) setType(found.type as AssignType);
    if (found.unit) setUnit(String(found.unit));
    if (found.topic) setTopic(String(found.topic));
    if (found.due) setDue(String(found.due));
    if (found.instr) setInstr(String(found.instr));
    setNlDone({ ok: true, text: `Filled: ${said.join(' · ')}. Check the fields, then generate.` });
  };

  const trace = [
    `Reading ${unitName} in the approved syllabus`,
    `Drafting a ${type.toLowerCase()} brief${topic ? ` on ${topic}` : ''} mapped to ${u?.co ?? 'CO1'}`,
    `Drafting a rubric that adds up to ${marks} marks`,
    'Checking the due date against the term calendar',
  ];
  const at = useTrace(trace.length, step === 'gen', () => {
    const d = draftAssignment({ type, unitName: u?.name ?? unit, topic, marks, due, instr, criteria, co: u?.co ?? 'CO1' });
    setTitle(d.title);
    setInstructions(d.instructions);
    setTasks(d.tasks.map((x, i) => `${i + 1}. ${x}`).join('\n'));
    setDeliverables(d.deliverables);
    setRubric(d.rubric);
    setStep('rev');
  });

  const total = rubric.reduce((a, r) => a + (Number.isFinite(r.marks) ? r.marks : 0), 0);
  const rubricOk = total === marks && rubric.length > 0 && rubric.every((r) => r.criterion.trim() && r.marks > 0);
  const reviewErrors = [
    !title.trim() && 'Add a title.',
    !instructions.trim() && 'Add instructions.',
    !tasks.trim() && 'Add at least one task.',
    !rubricOk && (total !== marks ? `The rubric adds up to ${total}, not ${marks}.` : 'Every criterion needs a name and marks.'),
  ].filter(Boolean) as string[];

  const refine = (label: string) => {
    const r = RUBRIC_REFINES.find((x) => x.label === label);
    if (!r) return;
    setRefining(label);
    window.setTimeout(
      () => {
        setRubric((rows) => r.apply(rows, marks));
        setRefining(null);
        setRefineOpen(false);
      },
      prefersReducedMotion() ? 0 : 800,
    );
  };

  const others = items.filter((i) => i.status !== 'draft').map((i) => (i.kind === 'assignment' ? { label: i.label, date: i.due.date, verb: 'is due' } : { label: i.label, date: i.opens.date, verb: 'opens' }));
  const dueIssues = windowIssues(due, due, others);
  const dueBlock = dueIssues.block.filter((x) => !/closing date/.test(x)).map((x) => x.replace('The opening date is in the past.', 'The due date is in the past.'));

  const save = (kind: 'draft' | 'publish') => {
    const res = addAssignment(course.id, {
      topic: title.replace(/^[A-Za-z-]+ · /, '').trim() || title.trim(),
      brief: `${instructions.trim()}\n\nTasks:\n${tasks.trim()}\n\nSubmit: ${deliverables.trim()}`,
      due: { date: due, time: '23:59' },
      outcomes: [u?.co ?? 'CO1'],
      rubric: rubric.map((r, i) => ({
        id: `r${i + 1}`,
        criterion: r.criterion,
        excellent: 'Fully meets the criterion with clear evidence',
        adequate: 'Partly meets the criterion',
        needsWork: 'Does not yet meet the criterion',
        marks: r.marks,
      })),
      aiPolicy: ['Course tutor can explain the models', 'Tutor will not write or rewrite answers', 'Students see their own AI use log'],
      status: kind === 'publish' ? 'open' : 'draft',
      createdWithKai: true,
      submissions: kind === 'publish' ? { done: 0, total: course.roster.length } : undefined,
      refinements: [],
    });
    setResult({ kind, ...res });
    setStep('done');
  };

  const stepIndex = step === 'req' ? 0 : step === 'gen' || step === 'rev' ? 1 : step === 'save' ? 2 : 3;
  let body: ReactNode = null;
  let footer: ReactNode = null;

  if (step === 'req') {
    body = (
      <>
        <Field label="Describe the assignment in plain words (KAI fills the form)">
          <div className={wz.nlRow}>
            <input
              className={wz.control}
              aria-label="Describe the assignment in plain words"
              value={nl}
              placeholder="e.g. 20-mark lab on the Stroop effect, due 4 Dec, pair work allowed"
              onChange={(e) => setNl(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fillForm()}
            />
            <Button size="sm" variant="ai" onClick={fillForm}>
              Fill the form
            </Button>
          </div>
        </Field>
        {nlDone && (
          <p className={cxw('body-xs', nlDone.ok ? wz.filled : 'text-danger')} role="status">
            {nlDone.text}
          </p>
        )}
        <div className={wz.grid3}>
          <Field label="Course">
            <input className={wz.control} value={`${course.code} · ${course.title}`} readOnly aria-label="Course" />
          </Field>
          <Field label="Unit">
            <select className={wz.control} value={unit} onChange={(e) => setUnit(e.target.value)} aria-label="Unit">
              {units.map((x) => (
                <option key={x.no} value={x.no}>
                  {x.no} · {x.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Assessment type">
            <select className={wz.control} value={type} onChange={(e) => setType(e.target.value as AssignType)} aria-label="Assessment type">
              {ATYPES.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Topic">
            <input className={wz.control} value={topic} placeholder="e.g. the Stroop effect" onChange={(e) => setTopic(e.target.value)} aria-label="Topic" />
          </Field>
          <Field label="Total marks" error={marksBad ? 'Enter 5 to 100 marks' : undefined}>
            <input className={cxw(wz.control, marksBad && wz.controlInvalid)} type="number" min={5} max={100} value={marks} onChange={(e) => setMarks(Number(e.target.value))} aria-label="Total marks" />
          </Field>
          <DateField label="Due date" value={due} onChange={setDue} />
        </div>
        <div className={wz.grid2}>
          <Field label="Instructions for KAI">
            <input className={wz.control} value={instr} placeholder="e.g. pair work allowed" onChange={(e) => setInstr(e.target.value)} aria-label="Instructions for KAI" />
          </Field>
          <Field label="Evaluation criteria (optional)">
            <input className={wz.control} value={criteria} placeholder="e.g. use of evidence, clarity" onChange={(e) => setCriteria(e.target.value)} aria-label="Evaluation criteria" />
          </Field>
        </div>
      </>
    );
    footer = (
      <>
        <span className="body-xs text-tertiary">Nothing reaches students until you publish.</span>
        <span className={wz.grow} />
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" icon="sparkles" disabled={marksBad} title={marksBad ? 'Fix the total marks' : undefined} onClick={() => setStep('gen')}>
          Generate assignment
        </Button>
      </>
    );
  } else if (step === 'gen') {
    body = <KaiWorking title="KAI is drafting your assignment" steps={trace} current={at} source={`From the approved syllabus · ${unitName} · drafts only`} />;
    footer = (
      <>
        <span className={wz.grow} />
        <Button onClick={() => setStep('req')}>Stop</Button>
      </>
    );
  } else if (step === 'rev') {
    body = (
      <div className={wz.split}>
        <div className={wz.stack}>
          <Note tone="ai">Drafted by KAI from {unitName}. Edit anything; students see nothing until you publish.</Note>
          <Field label="Title">
            <input className={wz.control} value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" />
          </Field>
          <Field label="Instructions">
            <textarea className={wz.control} rows={4} value={instructions} onChange={(e) => setInstructions(e.target.value)} aria-label="Instructions" />
          </Field>
          <Field label="Tasks">
            <textarea className={wz.control} rows={4} value={tasks} onChange={(e) => setTasks(e.target.value)} aria-label="Tasks" />
          </Field>
          <Field label="Submission expectations">
            <input className={wz.control} value={deliverables} onChange={(e) => setDeliverables(e.target.value)} aria-label="Submission expectations" />
          </Field>
        </div>
        <aside className={wz.aside} aria-label="Rubric">
          <p className="heading-sm text-primary">
            Rubric ·{' '}
            <span className={total === marks ? 'text-success' : 'text-danger'}>
              {total} of {marks} marks
            </span>
          </p>
          {rubric.map((r, i) => (
            <div key={i} className={wz.row} style={{ flexWrap: 'nowrap' }}>
              <input
                className={cxw(wz.control, wz.grow, !r.criterion.trim() && wz.controlInvalid)}
                value={r.criterion}
                aria-label={`Criterion ${i + 1}`}
                onChange={(e) => setRubric((l) => l.map((x, k) => (k === i ? { ...x, criterion: e.target.value } : x)))}
              />
              <input
                className={cxw(wz.markInput, !(r.marks > 0) && wz.controlInvalid)}
                type="number"
                min={0}
                value={Number.isFinite(r.marks) ? r.marks : ''}
                aria-label={`Marks for criterion ${i + 1}`}
                onChange={(e) => setRubric((l) => l.map((x, k) => (k === i ? { ...x, marks: e.target.value === '' ? NaN : Number(e.target.value) } : x)))}
              />
              <button type="button" className={cxw('label-sm', wz.textButton)} aria-label={`Remove criterion ${i + 1}`} onClick={() => setRubric((l) => l.filter((_, k) => k !== i))}>
                Remove
              </button>
            </div>
          ))}
          {total !== marks && (
            <p className="body-xs text-danger" role="status">
              {total < marks ? `${marks - total} marks left to give out.` : `${total - marks} marks over the total.`}{' '}
              <button
                type="button"
                className={cxw('label-sm', wz.textButton)}
                onClick={() =>
                  setRubric((l) =>
                    fitRubric(
                      l.map((x) => ({ ...x, marks: x.marks > 0 ? x.marks : 1 })),
                      marks,
                    ),
                  )
                }
              >
                Scale to {marks}
              </button>
            </p>
          )}
          <Button size="sm" icon="plus" onClick={() => setRubric((l) => [...l, { criterion: '', marks: 0 }])}>
            Criterion
          </Button>
          {refining ? (
            <KaiBusy>Refining the rubric · {refining.toLowerCase()}…</KaiBusy>
          ) : refineOpen ? (
            <div className={wz.popover} role="group" aria-label="Refine rubric with KAI">
              <p className="label-sm text-ai">How should KAI refine the rubric?</p>
              <div className={wz.chips}>
                {RUBRIC_REFINES.map((r) => (
                  <button key={r.label} type="button" className={cxw('label-sm', wz.chip, wz.chipAi)} onClick={() => refine(r.label)}>
                    {r.label}
                  </button>
                ))}
              </div>
              <Button size="sm" onClick={() => setRefineOpen(false)}>
                Cancel
              </Button>
            </div>
          ) : (
            <Button size="sm" variant="ai" onClick={() => setRefineOpen(true)}>
              Refine rubric with KAI
            </Button>
          )}
          <p className="body-xs text-tertiary">KAI keeps the total at {marks}. Every change stays a draft.</p>
        </aside>
      </div>
    );
    footer = (
      <>
        <Button onClick={() => setStep('req')}>Back</Button>
        <span className={wz.grow} />
        {reviewErrors.length > 0 && <span className={cxw('body-xs text-danger', wz.footNote)}>{reviewErrors[0]}</span>}
        <Button variant="primary" disabled={reviewErrors.length > 0} title={reviewErrors[0]} onClick={() => setStep('save')}>
          Next
        </Button>
      </>
    );
  } else if (step === 'save') {
    body = (
      <>
        <Note tone="info">
          <strong>{title}</strong> · {marks} marks · rubric {rubric.length} criteria. Save as a draft (hidden from students) or publish now.
        </Note>
        <div className={wz.grid3}>
          <DateField label="Due date" value={due} onChange={setDue} />
          <Field label="Due time">
            <input className={wz.control} value="23:59" readOnly aria-label="Due time" />
          </Field>
          <Field label="Students">
            <input className={wz.control} value={`All ${course.roster.length} students · ${course.code}`} readOnly aria-label="Students" />
          </Field>
        </div>
        <div className={wz.row}>
          <label className={wz.checkRow}>
            <Checkbox checked={notify} onChange={() => setNotify((v) => !v)} aria-label="Notify students when it is published" />
            <span className="body-sm text-primary">Notify students when it is published</span>
          </label>
          <Button size="sm" icon="eye" onClick={() => setPreview(true)}>
            Preview notification
          </Button>
        </div>
        {dueBlock.length > 0 && (
          <Note tone="bad">
            <strong>Can’t publish yet.</strong> {dueBlock.join(' ')}
          </Note>
        )}
        {dueIssues.warn.length > 0 && (
          <Note tone="warn">
            <strong>Check before publishing:</strong> {dueIssues.warn.join(' ')}
          </Note>
        )}
        <NotifyPreview
          open={preview}
          onClose={() => setPreview(false)}
          to={`${course.roster.length} students · ${course.code}`}
          subject={`${course.code} · New ${type.toLowerCase()}: ${title}`}
          body={`Hello everyone,\n\n${title} is now open. It is worth ${marks} marks and is due on ${formatDay(due)} at 23:59.\n\nThe brief, tasks and rubric are on the course page. Post questions in the Discussion tab.\n\nDr. Mallika K`}
        />
      </>
    );
    footer = (
      <>
        <Button onClick={() => setStep('rev')}>Back</Button>
        <span className={wz.grow} />
        <Button onClick={() => save('draft')}>Save draft</Button>
        <Button variant="primary" icon="send" disabled={dueBlock.length > 0 || due < TODAY} title={dueBlock[0]} onClick={() => save('publish')}>
          Publish
        </Button>
      </>
    );
  } else if (result) {
    body = (
      <SuccessState
        title={result.kind === 'publish' ? `${result.label} published` : `${result.label} saved as a draft`}
        body={
          result.kind === 'publish'
            ? `It’s in the assessments table and open to students, due ${formatDay(due)} at 23:59.${notify ? ` ${course.roster.length} students were notified.` : ''}`
            : 'It’s in the assessments table; students can’t see drafts.'
        }
      >
        <Button onClick={onClose}>Back to assignments</Button>
        <Button variant="primary" onClick={() => navigate(assignmentPath(course.id, result.id))}>
          Open {result.label}
        </Button>
      </SuccessState>
    );
  }

  return (
    <KaiWizard
      open
      onClose={onClose}
      title="Create Assignment with KAI"
      headerExtra={headerExtra}
      context={`${course.code} · ${unitName}`}
      steps={['Requirements', 'Generate and review', 'Save']}
      current={stepIndex}
      footer={footer}
      rail={{
        source: `${course.code} ${course.title} · approved syllabus, outcomes and unit material`,
        tiles: [
          { value: units.length, label: 'units' },
          { value: courseOutcomes(course.id).length, label: 'outcomes' },
          { value: course.roster.length, label: 'students' },
          { value: items.filter((x) => x.kind === 'assignment').length, label: 'assignments so far' },
        ],
        scope: [
          { label: 'Unit', value: unitName },
          { label: 'Type', value: type },
          { label: 'Marks', value: marks },
          { label: 'Due', value: formatDay(due) },
        ],
        rulesTitle: 'KAI will follow',
        rules: [
          { tag: 'Always', text: 'Rubric adds up to the total marks' },
          { tag: 'Always', text: 'Due date checked against holidays and the exam period' },
          { tag: 'Your OK', tone: 'ai', text: 'Nothing reaches students until you publish' },
        ],
        footnote: 'KAI drafts; you decide. Students see nothing until you publish.',
      }}
    >
      {body}
    </KaiWizard>
  );
}
