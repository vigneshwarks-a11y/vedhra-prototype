import { useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { EmptyState, Input, KaiWorking, PageHeader, TextArea, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { courseOrder, courses } from '@/data/attendance.sample';
import s from './EvaluationAssist.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const MAX_CHARS = 20000;
const MAX_BYTES = 20 * 1024 * 1024;
const DAILY = 300;
const LAUNCHER = { context: 'About Evaluation assist', suggestions: ['How does KAI suggest marks from a rubric?', 'Is the answer I paste stored anywhere?'] as [string, string] };

type Criterion = { id: string; name: string; marks: number; looksFor: string };
type Suggestion = { id: string; name: string; marks: number; of: number; why: string };

const SEED: Criterion[] = [
  { id: 'c1', name: 'Concept', marks: 4, looksFor: 'defines the idea correctly, key terms' },
  { id: 'c2', name: 'Evidence', marks: 3, looksFor: 'example, study, experiment, data' },
  { id: 'c3', name: 'Structure', marks: 3, looksFor: 'clear order, conclusion' },
];

const COURSES = courseOrder.map((id) => ({ id, code: courses[id].code, name: courses[id].name, students: courses[id].roster.length }));
const initials = (n: string) =>
  n
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

/** SAMPLE scoring: share of the criterion's words found in the answer, scaled by how much was written. Stands in for KAI. */
function suggest(answer: string, list: Criterion[]): Suggestion[] {
  const text = answer.toLowerCase();
  const words = text.split(/\W+/).filter(Boolean).length;
  const depth = Math.min(1, words / 120);
  return list.map((c) => {
    const keys = c.looksFor
      .toLowerCase()
      .split(/[^a-z]+/)
      .filter((w) => w.length > 3);
    const hits = keys.filter((k) => text.includes(k));
    const cover = keys.length ? hits.length / keys.length : 0.5;
    const marks = Math.round(c.marks * Math.min(1, 0.35 + 0.4 * cover + 0.35 * depth) * 2) / 2;
    const why = hits.length ? `Mentions ${hits.slice(0, 3).join(', ')}` : words < 40 ? 'Too short to show this' : 'Not clearly shown';
    return { id: c.id, name: c.name || 'Criterion', marks, of: c.marks, why };
  });
}

/** Ken42 Evaluation assist: pick the class, give one answer and a rubric, KAI suggests marks per criterion. Nothing is saved. */
export function EvaluationAssist() {
  usePageBreadcrumb('Exams / Evaluation assist');
  useKaiLauncher(LAUNCHER);
  const [course, setCourse] = useState<string | null>(COURSES[0]?.id ?? null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [file, setFile] = useState<string | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [rubric, setRubric] = useState<Criterion[]>(SEED);
  const [left, setLeft] = useState(DAILY);
  const [step, setStep] = useState<number | null>(null);
  const [result, setResult] = useState<Suggestion[] | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const total = rubric.reduce((n, c) => n + c.marks, 0);
  const checks = [
    { ok: answer.trim().length > 0, text: 'Answer given', fix: 'Paste or upload the answer' },
    { ok: rubric.length > 0 && rubric.every((c) => c.name.trim() && c.marks > 0), text: `${rubric.length} criteria · ${total} marks`, fix: 'Name each criterion and give it marks' },
    { ok: !!course, text: 'Class chosen', fix: 'Choose a class' },
  ];
  const toFix = checks.filter((c) => !c.ok).length;
  const running = step !== null;

  const patch = (id: string, p: Partial<Criterion>) => setRubric((list) => list.map((c) => (c.id === id ? { ...c, ...p } : c)));
  const addCriterion = () => setRubric((list) => [...list, { id: `c${Date.now()}`, name: '', marks: 2, looksFor: '' }]);

  const readFile = (f: File | undefined) => {
    if (!f) return;
    if (f.size > MAX_BYTES) return setFileError(`${f.name} is over 20 MB`);
    setFileError(null);
    setFile(f.name);
    if (/\.(txt|md)$/i.test(f.name)) f.text().then((t) => setAnswer(t.slice(0, MAX_CHARS)));
    else
      setAnswer(
        'Selective attention lets us focus on one input while filtering others. Broadbent’s filter model places the filter early, but the cocktail party effect shows some unattended information is still processed. Treisman’s attenuation model explains this: unattended input is weakened, not blocked. For example, in dichotic listening studies people notice their own name in the ignored ear. In conclusion, attention works more like a volume control than a switch.',
      );
  };

  const run = () => {
    setResult(null);
    setStep(0);
    window.setTimeout(() => setStep(1), 500);
    window.setTimeout(() => setStep(2), 1000);
    window.setTimeout(() => {
      setStep(null);
      setResult(suggest(answer, rubric));
      setLeft((n) => Math.max(0, n - 1));
    }, 1500);
  };

  const got = result?.reduce((n, r) => n + r.marks, 0) ?? 0;

  return (
    <div className={s.page}>
      <PageHeader
        title="Evaluation assist"
        actions={
          <span className={s.quota}>
            <Icon name="sparkles" size={14} />
            <span className="label-sm tabular">
              {left} of {DAILY} left today
            </span>
          </span>
        }
      />

      <div className={s.columns}>
        <div className={s.stack}>
          <Card aria-labelledby="ea-answer" className={s.step}>
            <h2 id="ea-answer" className={s.stepHead}>
              <span className={s.stepNum}>1</span>
              <span className="heading-sm text-primary">The answer</span>
            </h2>
            <div className={s.tiles} role="radiogroup" aria-label="Class">
              {COURSES.map((c) => (
                <button key={c.id} type="button" role="radio" aria-checked={course === c.id} className={cx(s.tile, course === c.id && s.tileOn)} onClick={() => setCourse(c.id)}>
                  <span className={s.tileMark}>{initials(c.name)}</span>
                  <span className={s.tileText}>
                    <span className="label-md text-primary">{c.name}</span>
                    <span className="body-xs text-tertiary">
                      {c.code} · {c.students} students
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <label className={s.field}>
              <span className="label-sm text-secondary">Question (optional)</span>
              <TextArea aria-label="Question" rows={2} value={question} onChange={(e) => setQuestion(e.target.value)} />
            </label>
            <label className={s.field}>
              <span className="label-sm text-secondary">Answer text</span>
              <TextArea aria-label="Answer text" rows={9} maxLength={MAX_CHARS} placeholder="Paste the answer" value={answer} onChange={(e) => setAnswer(e.target.value)} />
              <span className={cx('body-xs text-tertiary tabular', s.count)}>
                {answer.length.toLocaleString('en-IN')} / {MAX_CHARS.toLocaleString('en-IN')}
              </span>
            </label>
            <div className={s.fileRow}>
              <Button size="sm" icon="upload" onClick={() => fileRef.current?.click()}>
                Read from a file
              </Button>
              <input ref={fileRef} type="file" hidden accept=".pdf,.docx,.pptx,.txt,.md" onChange={(e) => (readFile(e.target.files?.[0]), (e.target.value = ''))} />
              <span className="body-xs text-tertiary">{file ?? 'PDF, DOCX, PPTX, TXT, MD · 20 MB'}</span>
              <InfoTip label="Is the file kept?" size={14}>
                The file is read once to fill the answer box and is not stored.
              </InfoTip>
            </div>
            {fileError && (
              <p role="alert" className="body-xs text-danger">
                {fileError}
              </p>
            )}
          </Card>

          <Card aria-labelledby="ea-rubric" className={s.step}>
            <div className={s.stepRow}>
              <h2 id="ea-rubric" className={s.stepHead}>
                <span className={s.stepNum}>2</span>
                <span className="heading-sm text-primary">Rubric</span>
              </h2>
              <span className={s.inline}>
                <Badge tone="neutral">{total} marks</Badge>
                <Button size="sm" icon="plus" onClick={addCriterion}>
                  Criterion
                </Button>
              </span>
            </div>
            <div className={s.criteria}>
              {rubric.map((c, i) => (
                <div key={c.id} className={s.criterion}>
                  <div className={s.criterionTop}>
                    <span className={s.criterionNum}>{i + 1}</span>
                    <Input aria-label={`Criterion ${i + 1} name`} placeholder="Criterion" value={c.name} onChange={(e) => patch(c.id, { name: e.target.value })} />
                    <button type="button" className={s.remove} aria-label={`Remove criterion ${i + 1}`} onClick={() => setRubric((list) => list.filter((x) => x.id !== c.id))}>
                      <Icon name="close" size={14} />
                    </button>
                  </div>
                  <div className={s.criterionBody}>
                    <Stepper label={`Marks for criterion ${i + 1}`} value={c.marks} onChange={(v) => patch(c.id, { marks: v })} />
                    <Input aria-label={`What criterion ${i + 1} looks for`} placeholder="Looks for…" value={c.looksFor} onChange={(e) => patch(c.id, { looksFor: e.target.value })} />
                  </div>
                </div>
              ))}
              <button type="button" className={s.addCard} onClick={addCriterion}>
                <Icon name="plus" size={16} />
                <span className="label-md">Add a criterion</span>
              </button>
            </div>
          </Card>
        </div>

        <div className={s.stack}>
          <Card aria-labelledby="ea-ready" className={s.step}>
            <div className={s.stepRow}>
              <h2 id="ea-ready" className="heading-sm text-primary">
                Ready to read?
              </h2>
              <Badge tone={toFix ? 'warning' : 'success'}>{toFix ? `${toFix} to fix` : 'Ready'}</Badge>
            </div>
            <ul className={s.checks}>
              {checks.map((c) => (
                <li key={c.text} className={s.check}>
                  <span className={c.ok ? 'text-success' : 'text-danger'}>
                    <Icon name={c.ok ? 'check' : 'alert'} size={16} />
                  </span>
                  <span className="body-sm text-primary">{c.ok ? c.text : c.fix}</span>
                </li>
              ))}
            </ul>
            <Button variant="ai" className={s.full} disabled={!!toFix || running || left === 0} onClick={run}>
              Suggest
            </Button>
          </Card>

          <Card aria-labelledby="ea-sugg" className={s.step}>
            <div className={s.stepRow}>
              <h2 id="ea-sugg" className="heading-sm text-primary">
                Suggestions
              </h2>
              {result && (
                <span className="numeric-md text-primary tabular">
                  {got} / {total}
                </span>
              )}
            </div>
            {running ? (
              <KaiWorking steps={['Reading the answer', 'Matching each criterion', 'Suggesting marks']} current={step ?? 0} />
            ) : result ? (
              <>
                <ul className={s.results}>
                  {result.map((r) => (
                    <li key={r.id} className={s.result}>
                      <span className={s.resultText}>
                        <span className="label-md text-primary">{r.name}</span>
                        <span className="body-xs text-secondary">{r.why}</span>
                      </span>
                      <span className="label-md text-primary tabular">
                        {r.marks} / {r.of}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className={cx('body-xs text-tertiary', s.inline)}>
                  Suggestion only · nothing saved
                  <InfoTip label="How KAI suggests" size={14}>
                    KAI compares the answer with what each criterion looks for. You decide the final marks in Marks entry or Evaluation.
                  </InfoTip>
                </p>
                <div className={s.inline}>
                  <Button
                    size="sm"
                    icon="copy"
                    onClick={() => {
                      navigator.clipboard?.writeText(result.map((r) => `${r.name}: ${r.marks}/${r.of}`).join('\n') + `\nTotal: ${got}/${total}`).catch(() => {});
                      setToast('Marks copied');
                    }}
                  >
                    Copy marks
                  </Button>
                  <Button size="sm" variant="secondary" icon="refresh" onClick={() => setResult(null)}>
                    Clear
                  </Button>
                </div>
              </>
            ) : (
              <div className={s.empty}>
                <EmptyState icon="sparkles" title="Nothing yet" />
              </div>
            )}
          </Card>
        </div>
      </div>
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (v: number) => void }) {
  return (
    <span className={s.stepper} role="group" aria-label={label}>
      <button type="button" aria-label="Fewer marks" disabled={value <= 1} onClick={() => onChange(value - 1)}>
        −
      </button>
      <span className="label-md text-primary tabular">{value}</span>
      <button type="button" aria-label="More marks" disabled={value >= 20} onClick={() => onChange(value + 1)}>
        +
      </button>
    </span>
  );
}
