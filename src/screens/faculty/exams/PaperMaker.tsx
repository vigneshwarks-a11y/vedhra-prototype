import { useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { useChartTip } from '@/components/ChartTip';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { Input, KaiWorking, PageHeader, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { courseOrder, courses } from '@/data/attendance.sample';
import s from './PaperMaker.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const DAILY = 30;
const LAUNCHER = { context: 'About the question paper maker', suggestions: ['How does KAI pick questions for each section?', 'Can I reuse questions from my question bank?'] as [string, string] };

type QType = 'mcq' | 'tf' | 'blank' | 'short' | 'long';
const TYPES: { id: QType; label: string; icon: 'check' | 'edit' | 'file' | 'layers' | 'quiz' }[] = [
  { id: 'mcq', label: 'Multiple choice', icon: 'check' },
  { id: 'tf', label: 'True or false', icon: 'quiz' },
  { id: 'blank', label: 'Fill in the blank', icon: 'edit' },
  { id: 'short', label: 'Short answer', icon: 'layers' },
  { id: 'long', label: 'Descriptive', icon: 'file' },
];
const typeLabel = (t: QType) => TYPES.find((x) => x.id === t)!.label;

/** attempt 0 = all of the set */
type Section = { id: string; type: QType; set: number; attempt: number; each: number };
const SEED: Section[] = [
  { id: 'A', type: 'mcq', set: 10, attempt: 0, each: 1 },
  { id: 'B', type: 'short', set: 6, attempt: 5, each: 4 },
  { id: 'C', type: 'long', set: 2, attempt: 1, each: 10 },
];
const answered = (x: Section) => (x.attempt === 0 ? x.set : Math.min(x.attempt, x.set));
const sectionMarks = (x: Section) => answered(x) * x.each;

type Level = 'balanced' | 'easy' | 'hard';
const LEVELS: { id: Level; label: string; diff: number[] }[] = [
  { id: 'balanced', label: 'Balanced', diff: [30, 50, 20] },
  { id: 'easy', label: 'Easy', diff: [50, 40, 10] },
  { id: 'hard', label: 'Challenging', diff: [10, 50, 40] },
];
const DIFF = ['Easy', 'Medium', 'Hard'];
const BLOOM = ['Remember', 'Understand', 'Apply', 'Analyse', 'Evaluate', 'Create'];
const BLOOM_SEED = [15, 25, 25, 20, 10, 5];

const COURSES = courseOrder.map((id) => ({ id, code: courses[id].code, name: courses[id].name, students: courses[id].roster.length }));
const initials = (n: string) =>
  n
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

/** SAMPLE question stems per course; KAI would draw these from the syllabus, notes and the question bank. */
const TOPICS: Record<string, string[]> = {
  'PSY-301': [
    'selective attention',
    'working memory',
    'schema theory',
    'the serial position effect',
    'encoding specificity',
    'cognitive load',
    'priming',
    'heuristics in decision making',
    'mental imagery',
    'forgetting curves',
  ],
  'PSY-512': [
    'place attachment',
    'crowding and density',
    'restorative environments',
    'noise stress',
    'pro-environmental behaviour',
    'defensible space',
    'wayfinding',
    'environmental risk perception',
    'biophilic design',
    'the tragedy of the commons',
  ],
  'PSY-503': [
    'operationalising a variable',
    'random sampling',
    'internal validity',
    'reliability',
    'confounding variables',
    'Likert scales',
    'informed consent',
    'type I and type II errors',
    'case study designs',
    'triangulation',
  ],
};
function stem(type: QType, topic: string, i: number) {
  switch (type) {
    case 'mcq':
      return `Which statement best describes ${topic}?`;
    case 'tf':
      return `True or false: ${topic} applies only in laboratory settings.`;
    case 'blank':
      return `The term for ${topic} is ________.`;
    case 'short':
      return i % 2 ? `Explain ${topic} with one example.` : `Outline two features of ${topic}.`;
    default:
      return i % 2 ? `Critically evaluate research on ${topic}.` : `Design a study to test ${topic}, and justify your choices.`;
  }
}
const BLOOM_FOR: Record<QType, string[]> = {
  mcq: ['Remember', 'Understand'],
  tf: ['Remember', 'Understand'],
  blank: ['Remember'],
  short: ['Understand', 'Apply', 'Analyse'],
  long: ['Analyse', 'Evaluate', 'Create'],
};

type DraftQ = { n: number; text: string; marks: number; bloom: string };
type Draft = { sections: { id: string; title: string; rule: string; marks: number; qs: DraftQ[] }[] };

function rule(x: Section) {
  if (x.attempt === 0 || x.attempt >= x.set) return `Answer all ${x.set} questions, ${x.each} ${x.each === 1 ? 'mark' : 'marks'} each.`;
  return `Answer any ${x.attempt} of ${x.set} questions, ${x.each} marks each.`;
}

function makeDraft(code: string, list: Section[]): Draft {
  const topics = TOPICS[code] ?? TOPICS['PSY-301'];
  let k = 0;
  return {
    sections: list.map((x) => ({
      id: x.id,
      title: typeLabel(x.type),
      rule: rule(x),
      marks: sectionMarks(x),
      qs: Array.from({ length: x.set }, (_, i) => {
        const topic = topics[k++ % topics.length];
        const blooms = BLOOM_FOR[x.type];
        return { n: i + 1, text: stem(x.type, topic, i), marks: x.each, bloom: blooms[i % blooms.length] };
      }),
    })),
  };
}

/** Ken42 Question paper maker: class and paper, sections, difficulty and thinking level, live preview, checklist, KAI draft. Nothing leaves the page. */
export function PaperMaker() {
  usePageBreadcrumb('Exams / Question paper maker');
  useKaiLauncher(LAUNCHER);
  const [course, setCourse] = useState(COURSES[0].id);
  const [title, setTitle] = useState('');
  const [total, setTotal] = useState(40);
  const [minutes, setMinutes] = useState(90);
  const [units, setUnits] = useState('');
  const [sections, setSections] = useState<Section[]>(SEED);
  const [level, setLevel] = useState<Level>('balanced');
  const [diff, setDiff] = useState<number[]>(LEVELS[0].diff);
  const [bloom, setBloom] = useState<number[]>(BLOOM_SEED);
  const [left, setLeft] = useState(DAILY);
  const [step, setStep] = useState<number | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [sent, setSent] = useState(false);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const topRef = useRef<HTMLDivElement>(null);
  const draftRef = useRef<HTMLDivElement>(null);

  const c = COURSES.find((x) => x.id === course)!;
  const paperTitle = title.trim() || `${c.code} question paper`;
  const sum = sections.reduce((n, x) => n + sectionMarks(x), 0);
  const diffSum = diff.reduce((a, b) => a + b, 0);
  const bloomSum = bloom.reduce((a, b) => a + b, 0);
  const checks = [
    { ok: sum === total, text: `Sections add up to ${total} marks`, fix: `Sections add up to ${sum} of ${total} marks` },
    { ok: diffSum === 100 && bloomSum === 100, text: 'Difficulty and Bloom mixes total 100%', fix: `Mixes total ${diffSum}% and ${bloomSum}%` },
    { ok: sections.length > 0, text: `${sections.length} sections`, fix: 'Add a section' },
  ];
  const toFix = checks.filter((x) => !x.ok).length;
  const running = step !== null;

  const patch = (id: string, p: Partial<Section>) => setSections((list) => list.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const addSection = () =>
    setSections((list) => {
      const id = String.fromCharCode(65 + list.length);
      return [...list, { id, type: 'short', set: 3, attempt: 0, each: 2 }];
    });
  const removeSection = (id: string) => setSections((list) => list.filter((x) => x.id !== id).map((x, i) => ({ ...x, id: String.fromCharCode(65 + i) })));
  const pickLevel = (l: Level) => {
    setLevel(l);
    setDiff(LEVELS.find((x) => x.id === l)!.diff);
  };

  const run = () => {
    setDraft(null);
    setSent(false);
    setStep(0);
    window.setTimeout(() => setStep(1), 500);
    window.setTimeout(() => setStep(2), 1000);
    window.setTimeout(() => {
      setStep(null);
      setDraft(makeDraft(c.code, sections));
      setLeft((n) => Math.max(0, n - 1));
      window.setTimeout(() => draftRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    }, 1500);
  };

  return (
    <div className={s.page} ref={topRef}>
      <PageHeader
        title="Question paper maker"
        actions={
          <>
            <Button to="/question-bank" icon="book">
              Question bank
            </Button>
            <span className={s.quota}>
              <Icon name="sparkles" size={14} />
              <span className="label-sm tabular">
                {left} of {DAILY} left today
              </span>
            </span>
          </>
        }
      />

      <div className={s.columns}>
        <div className={s.stack}>
          <Card aria-labelledby="pm-class" className={s.step}>
            <h2 id="pm-class" className={s.stepHead}>
              <span className={s.stepNum}>1</span>
              <span className="heading-sm text-primary">Class and paper</span>
            </h2>
            <div className={s.tiles} role="radiogroup" aria-label="Class">
              {COURSES.map((x) => (
                <button key={x.id} type="button" role="radio" aria-checked={course === x.id} className={cx(s.tile, course === x.id && s.tileOn)} onClick={() => setCourse(x.id)}>
                  <span className={s.tileMark}>{initials(x.name)}</span>
                  <span className={s.tileText}>
                    <span className="label-md text-primary">{x.name}</span>
                    <span className="body-xs text-tertiary">
                      {x.code} · {x.students} students
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <div className={s.fields}>
              <label className={cx(s.field, s.fieldWide)}>
                <span className="label-sm text-secondary">Title (optional)</span>
                <Input aria-label="Title" placeholder={`${c.code} question paper`} value={title} onChange={(e) => setTitle(e.target.value)} />
              </label>
              <div className={s.field}>
                <span className="label-sm text-secondary">Total marks</span>
                <Stepper label="Total marks" value={total} min={10} max={200} step={5} onChange={setTotal} />
              </div>
              <div className={s.field}>
                <span className="label-sm text-secondary">Minutes</span>
                <Stepper label="Minutes" value={minutes} min={15} max={240} step={15} onChange={setMinutes} />
              </div>
              <label className={cx(s.field, s.fieldHalf)}>
                <span className={cx('label-sm text-secondary', s.inline)}>
                  Units
                  <InfoTip label="Which units?" size={14}>
                    Leave empty for all units, or list unit numbers like 1,2. KAI draws questions only from these units.
                  </InfoTip>
                </span>
                <Input aria-label="Units" placeholder="All, or 1,2" value={units} onChange={(e) => setUnits(e.target.value)} />
              </label>
            </div>
          </Card>

          <Card aria-labelledby="pm-sections" className={s.step}>
            <div className={s.stepRow}>
              <h2 id="pm-sections" className={s.stepHead}>
                <span className={s.stepNum}>2</span>
                <span className="heading-sm text-primary">Sections</span>
              </h2>
              <Badge tone={sum === total ? 'success' : 'warning'}>
                {sum} of {total} marks
              </Badge>
            </div>
            <div className={s.sections}>
              {sections.map((x) => (
                <div key={x.id} className={s.section}>
                  <div className={s.sectionTop}>
                    <span className={s.sectionIcon} aria-hidden="true">
                      <Icon name={TYPES.find((t) => t.id === x.type)!.icon} size={16} />
                    </span>
                    <span className={s.sectionLetter}>{x.id}</span>
                    <select className={cx('body-sm', s.select)} aria-label={`Section ${x.id} type`} value={x.type} onChange={(e) => patch(x.id, { type: e.target.value as QType })}>
                      {TYPES.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.label}
                        </option>
                      ))}
                    </select>
                    <button type="button" className={s.remove} aria-label={`Remove section ${x.id}`} onClick={() => removeSection(x.id)}>
                      <Icon name="close" size={14} />
                    </button>
                  </div>
                  <div className={s.sectionGrid}>
                    <div className={s.field}>
                      <span className="label-sm text-secondary">Set</span>
                      <Stepper label={`Section ${x.id} questions set`} value={x.set} min={1} max={40} onChange={(v) => patch(x.id, { set: v, attempt: x.attempt > v ? 0 : x.attempt })} />
                    </div>
                    <div className={s.field}>
                      <span className="label-sm text-secondary">Attempt</span>
                      <Stepper label={`Section ${x.id} questions to attempt`} value={x.attempt} min={0} max={x.set - 1} display={x.attempt === 0 ? 'All' : undefined} onChange={(v) => patch(x.id, { attempt: v })} />
                    </div>
                    <div className={s.field}>
                      <span className="label-sm text-secondary">Marks each</span>
                      <Stepper label={`Section ${x.id} marks each`} value={x.each} min={1} max={30} onChange={(v) => patch(x.id, { each: v })} />
                    </div>
                  </div>
                  <div className={s.sectionFoot}>
                    <span className="body-xs text-secondary">
                      {answered(x)} to answer × {x.each}
                    </span>
                    <span className="body-xs text-secondary">
                      <span className="label-md text-primary tabular">{sectionMarks(x)}</span> marks
                    </span>
                  </div>
                </div>
              ))}
              <button type="button" className={s.addCard} onClick={addSection} disabled={sections.length >= 6}>
                <Icon name="plus" size={16} />
                <span className="label-md">Add a section</span>
              </button>
            </div>
          </Card>

          <Card aria-labelledby="pm-level" className={s.step}>
            <div className={s.stepRow}>
              <h2 id="pm-level" className={s.stepHead}>
                <span className={s.stepNum}>3</span>
                <span className="heading-sm text-primary">Difficulty and thinking level</span>
              </h2>
              <span className={s.seg} role="radiogroup" aria-label="Difficulty">
                {LEVELS.map((l) => (
                  <button key={l.id} type="button" role="radio" aria-checked={level === l.id} className={cx('label-sm', s.segBtn, level === l.id && s.segOn)} onClick={() => pickLevel(l.id)}>
                    {l.label}
                  </button>
                ))}
              </span>
            </div>
            <Mix title="Difficulty mix" labels={DIFF} values={diff} onChange={setDiff} />
            <Mix title="Bloom mix" labels={BLOOM} values={bloom} onChange={setBloom} />
          </Card>
        </div>

        <div className={cx(s.stack, s.sticky)}>
          <Card aria-labelledby="pm-preview" className={s.preview}>
            <div className={s.previewHead}>
              <h2 id="pm-preview" className="heading-sm text-primary">
                {paperTitle}
              </h2>
              <span className="body-xs text-secondary">
                {c.name} ({c.code})
              </span>
            </div>
            <div className={s.previewMeta}>
              <span className="label-sm text-primary">Time: {minutes} minutes</span>
              <span className="label-sm text-primary">Maximum marks: {total}</span>
            </div>
            {sections.map((x) => (
              <div key={x.id} className={s.previewSection}>
                <div className={s.previewRow}>
                  <span className="label-sm text-primary">
                    Section {x.id} · {typeLabel(x.type)}
                  </span>
                  <span className="label-sm text-primary tabular">{sectionMarks(x)} marks</span>
                </div>
                <span className={cx('body-xs text-secondary', s.italic)}>{rule(x)}</span>
                {Array.from({ length: Math.min(3, x.set) }, (_, i) => (
                  <div key={i} className={s.line}>
                    <span className="body-xs text-tertiary tabular">{i + 1}.</span>
                    <span className={s.bar} style={{ width: `${[88, 72, 80][i]}%` }} />
                    <span className="body-xs text-tertiary tabular">[{x.each}]</span>
                  </div>
                ))}
                {x.set > 3 && <span className={cx('body-xs text-tertiary', s.italic)}>and {x.set - 3} more</span>}
              </div>
            ))}
          </Card>

          <Card aria-labelledby="pm-ready" className={s.step}>
            <div className={s.stepRow}>
              <h2 id="pm-ready" className="heading-sm text-primary">
                Ready to draft?
              </h2>
              <Badge tone={toFix ? 'warning' : 'success'}>{toFix ? `${toFix} to fix` : 'Ready'}</Badge>
            </div>
            <ul className={s.checks}>
              {checks.map((x) => (
                <li key={x.text} className={s.check}>
                  <span className={x.ok ? 'text-success' : 'text-danger'}>
                    <Icon name={x.ok ? 'check' : 'alert'} size={16} />
                  </span>
                  <span className="body-sm text-primary">{x.ok ? x.text : x.fix}</span>
                </li>
              ))}
              <li className={s.check}>
                <span className="text-warning">
                  <Icon name="info" size={16} />
                </span>
                <span className={cx('body-sm text-primary', s.inline)}>
                  Uses your notes and question bank
                  <InfoTip label="What KAI reads" size={14}>
                    KAI uses the published syllabus, your uploaded course notes and your question bank for {c.code}. Questions from last year are flagged so the HOD doesn’t send the paper back.
                  </InfoTip>
                </span>
              </li>
            </ul>
            {running ? (
              <KaiWorking steps={['Reading the syllabus and notes', 'Picking questions per section', 'Balancing difficulty and Bloom levels']} current={step ?? 0} />
            ) : (
              <Button variant="ai" className={s.full} disabled={!!toFix || left === 0} onClick={run}>
                Make the draft
              </Button>
            )}
          </Card>
        </div>
      </div>

      {draft && (
        <div ref={draftRef}>
          <Card aria-labelledby="pm-draft" className={s.step}>
            <div className={s.stepRow}>
              <h2 id="pm-draft" className={cx('heading-sm text-primary', s.inline)}>
                Draft · {paperTitle}
                <Badge tone={sent ? 'info' : 'ai'}>{sent ? 'With HOD (local)' : 'Draft'}</Badge>
              </h2>
              <span className={s.inline}>
                <Button
                  size="sm"
                  variant="primary"
                  icon="send"
                  disabled={sent}
                  onClick={() => {
                    setSent(true);
                    setToast({ message: 'Sent for HOD review · local only', undo: () => setSent(false) });
                  }}
                >
                  Send for HOD review
                </Button>
                <Button size="sm" icon="download" onClick={() => setToast({ message: 'Draft PDF downloaded' })}>
                  Download PDF
                </Button>
                <Button size="sm" icon="edit" onClick={() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })}>
                  Edit sections
                </Button>
                <Button size="sm" icon="refresh" onClick={() => setDraft(null)}>
                  Clear
                </Button>
              </span>
            </div>
            <div className={s.previewMeta}>
              <span className="label-sm text-primary">Time: {minutes} minutes</span>
              <span className="label-sm text-primary">Maximum marks: {total}</span>
            </div>
            {draft.sections.map((sec) => (
              <section key={sec.id} className={s.draftSection} aria-label={`Section ${sec.id}`}>
                <div className={s.previewRow}>
                  <span className="label-md text-primary">
                    Section {sec.id} · {sec.title}
                  </span>
                  <span className="label-md text-primary tabular">{sec.marks} marks</span>
                </div>
                <span className={cx('body-xs text-secondary', s.italic)}>{sec.rule}</span>
                <ol className={s.qs}>
                  {sec.qs.map((q) => (
                    <li key={q.n} className={s.q}>
                      <span className="body-sm text-tertiary tabular">{q.n}.</span>
                      <span className="body-sm text-primary">{q.text}</span>
                      <span className={s.qMeta}>
                        <Badge tone="neutral">{q.bloom}</Badge>
                        <span className="label-sm text-primary tabular">[{q.marks}]</span>
                      </span>
                    </li>
                  ))}
                </ol>
              </section>
            ))}
            <p className={cx('body-xs text-tertiary', s.inline)}>
              Draft only · you review before it goes anywhere
              <InfoTip label="About this draft" size={14}>
                Questions are drafted by KAI for {c.code}. Edit or replace any of them in the question bank before sending.
              </InfoTip>
            </p>
          </Card>
        </div>
      )}

      {toast && (
        <Toast
          tone="success"
          message={toast.message}
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => {
                    toast.undo?.();
                    setToast(null);
                  },
                }
              : undefined
          }
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}

function Stepper({ label, value, min, max, step = 1, display, onChange }: { label: string; value: number; min: number; max: number; step?: number; display?: string; onChange: (v: number) => void }) {
  return (
    <span className={s.stepper} role="group" aria-label={label}>
      <button type="button" aria-label={`Decrease ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}>
        −
      </button>
      <span className="label-md text-primary tabular">{display ?? value}</span>
      <button type="button" aria-label={`Increase ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}>
        +
      </button>
    </span>
  );
}

function Mix({ title, labels, values, onChange }: { title: string; labels: string[]; values: number[]; onChange: (v: number[]) => void }) {
  const sum = values.reduce((a, b) => a + b, 0);
  const { bind, tipEl } = useChartTip();
  return (
    <div className={s.mix}>
      <div className={s.stepRow}>
        <span className="label-sm text-secondary">{title}</span>
        <span className={cx('label-sm tabular', sum === 100 ? 'text-success' : 'text-danger')}>{sum}%</span>
      </div>
      <div className={s.mixBar}>
        {tipEl}
        {values.map((v, i) => (
          <span
            key={i}
            style={{ width: `${(v / Math.max(sum, 100)) * 100}%`, opacity: 1 - i * (0.75 / Math.max(1, values.length - 1)) }}
            {...bind(labels[i], { title: title, rows: labels.map((l, j) => ({ label: l, value: `${values[j]}%` })), total: { label: 'Total', value: `${sum}%` } })}
          />
        ))}
      </div>
      <div className={s.mixCells} style={{ gridTemplateColumns: `repeat(${labels.length}, minmax(0, 1fr))` }}>
        {labels.map((l, i) => (
          <div key={l} className={s.mixCell}>
            <span className="body-xs text-secondary">{l}</span>
            <Stepper label={`${title} ${l}`} value={values[i]} min={0} max={100} step={5} display={`${values[i]}%`} onChange={(v) => onChange(values.map((x, j) => (j === i ? v : x)))} />
          </div>
        ))}
      </div>
    </div>
  );
}
