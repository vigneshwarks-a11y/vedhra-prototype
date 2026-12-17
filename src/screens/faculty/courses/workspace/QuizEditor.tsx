import { useEffect, useRef, useState, type ReactNode } from 'react';
import { InfoTip } from '@/components/InfoTip';
import { useParams, useSearchParams } from 'react-router-dom';
import { RefreshIcon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Alert, Card, CardHeader, KaiBusy, KaiNote } from '@/components/composites';
import { Dialog, EmptyState, Input, KaiWorking, SelectField, SidePanel, TextArea, Toast } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { useKaiLauncher } from '@/layout/KaiContext';
import type { Course } from '@/data/courses.sample';
import {
  BLOOM_LEVELS,
  importedQuestions,
  questionBank,
  quizDraftSteps,
  type Quiz,
  type QuizQuestion,
} from '@/data/courseAssessments.sample';
import {
  assessmentTitle,
  formatDay,
  listWords,
  setQuestions,
  TODAY,
  updateAssessment,
  updateQuestion,
  useAssessment,
} from './assessmentStore';
import { coursePath, CourseNotFound, CourseShell, findCourse } from './CourseShell';
import { QuizKaiBuilder, REGEN_CHIPS } from './kaiBuilders/QuizKaiBuilder';
import { KaiBuilder, type BuilderAnswers } from '@/components/kai/KaiBuilder';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import s from './QuizEditor.module.css';
import { useKaiParam } from '@/layout/kaiActions';
import { QuizEvaluate } from './QuizEvaluate';

type ToastState = { message: string; tone?: 'success' | 'neutral'; undo?: () => void };

const TIMES = ['08:00', '09:00', '10:00', '11:00', '12:00', '14:00', '15:00', '16:00', '17:00'];

/** F02.8 Course · Create quiz with KAI (Figma 113:15608). Route /courses/:courseId/assessments/quiz/:quizId */
export function QuizEditor() {
  const { courseId, quizId } = useParams();
  const course = findCourse(courseId);
  const [params] = useSearchParams();
  if (!course) return <CourseNotFound />;
  // Quiz tab → Evaluate (KAI LMS reference): grading question by question, then Release marks
  if (params.get('view') === 'evaluate') return <QuizEvaluate key={quizId} course={course} quizId={quizId ?? ''} />;
  return <QuizEditorPage key={quizId} course={course} quizId={quizId ?? ''} />;
}

function QuizEditorPage({ course, quizId }: { course: Course; quizId: string }) {
  const quiz = useAssessment(course.id, quizId, 'quiz');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [tried, setTried] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [keyOpen, setKeyOpen] = useState<null | { focus?: string }>(null);
  const [bankOpen, setBankOpen] = useState(false);
  const [genOpen, setGenOpen] = useState(false);
  useKaiParam('quiz', () => setGenOpen(true));

  useKaiLauncher({
    context: quiz ? `About ${assessmentTitle(quiz)}` : 'About this quiz',
    suggestions: ['Which questions still need my approval?', 'Draft one more Apply question'],
  });

  if (!quiz) {
    return (
      <CourseShell course={course} tab="quiz" crumb="Quiz">
        <EmptyState
          icon="quiz"
          title="Quiz not found"
          body="It may have been deleted, or the link is out of date."
          action={<Button to={coursePath(course.id, 'quiz')}>All quizzes</Button>}
        />
      </CourseShell>
    );
  }

  const editable = quiz.status === 'draft' && !quiz.drafting;
  const pending = quiz.questions.filter((q) => q.status !== 'approved');
  const pendingNums = pending.map((q) => `Q${quiz.questions.indexOf(q) + 1}`);
  const showAlert = tried && editable && pending.length > 0;
  const n = quiz.questions.length;

  const show = (t: ToastState) => setToast(t);

  const trySchedule = () => {
    if (pending.length > 0 || n === 0) {
      setTried(true);
      return;
    }
    setConfirmOpen(true);
  };

  const unschedule = () => {
    updateAssessment<Quiz>(course.id, quiz.id, { status: 'draft' });
    show({ message: `${quiz.label} unscheduled · students cannot see it`, undo: () => updateAssessment<Quiz>(course.id, quiz.id, { status: 'scheduled' }) });
  };

  const actions = quiz.status === 'draft' ? (
    <>
      <Button disabled={!editable} onClick={() => show({ message: 'Draft saved · students see nothing yet', tone: 'success' })}>
        Save draft
      </Button>
      <Button variant="primary" icon="calendar" onClick={trySchedule} disabled={!editable} title={!editable ? 'KAI is still drafting the questions' : undefined}>
        Approve and schedule
      </Button>
    </>
  ) : quiz.status === 'scheduled' ? (
    <Button onClick={unschedule}>Unschedule</Button>
  ) : (
    <Button to={coursePath(course.id, 'quiz')}>All quizzes</Button>
  );

  return (
    <CourseShell
      course={course}
      tab="quiz"
      crumb={quiz.status === 'draft' ? 'Quiz / New quiz' : `Quiz / ${quiz.label}`}
      actions={actions}
    >
      <div className={s.page}>
        {showAlert && (
          <Alert tone="danger" title={`${pending.length} ${pending.length === 1 ? 'question still needs' : 'questions still need'} your approval`}>
            {listWords(pendingNums)} {pending.length === 1 ? 'carries' : 'carry'} a ✦ tag. Approve or edit each one before scheduling.
            Students never see unapproved questions.
          </Alert>
        )}
        {tried && editable && n === 0 && (
          <Alert tone="danger" title="Add at least one question">
            The quiz has no questions. Add some from the question bank or import a paper.
          </Alert>
        )}
        <StatusAlert quiz={quiz} />

        <div className={s.columns}>
          <div className={s.main}>
            <Card>
              <div className={s.titleBlock}>
                <h2 className="heading-sm text-primary">{assessmentTitle(quiz)}</h2>
                <p className="body-xs text-secondary">
                  {n} {n === 1 ? 'question' : 'questions'} · {quiz.minutes} minutes · {quiz.attempts} · opens {formatDay(quiz.opens.date)}{' '}
                  {quiz.opens.time}
                </p>
              </div>
              <div className={s.sources}>
                <span className="label-sm text-secondary">Drafted from</span>
                {quiz.sources.map((src) => (
                  <Badge key={src}>{src}</Badge>
                ))}
              </div>
              {quiz.drafting ? (
                <DraftingSteps courseId={course.id} quiz={quiz} />
              ) : (
                <KaiNote source="Create Quiz with KAI">
                  Every question carries a ✦ tag until you edit or approve it. Students never see unapproved questions.
                </KaiNote>
              )}
            </Card>

            {!quiz.drafting && (
              <Card className={s.questions} aria-labelledby="questions-title">
                <div className={s.cardHeader}>
                  <h2 id="questions-title" className="heading-sm text-primary" style={{ flex: 1 }}>
                    Questions
                  </h2>
                  {editable && (
                    <button type="button" className={`label-sm ${s.textButton}`} onClick={() => setBankOpen(true)}>
                      Add from question bank
                    </button>
                  )}
                  {editable && (
                    <Button variant="ai" size="sm" onClick={() => setGenOpen(true)}>
                      Generate questions with KAI
                    </Button>
                  )}
                </div>
                {n === 0 && (
                  <EmptyState icon="quiz" title="No questions yet" body="Generate questions with KAI, add them from the question bank or import a paper." />
                )}
                {quiz.questions.map((q, i) => (
                  <QuestionRow
                    key={q.id}
                    courseId={course.id}
                    quiz={quiz}
                    q={q}
                    index={i}
                    editable={editable}
                    invalid={showAlert && q.status !== 'approved'}
                    onToast={show}
                    onCheck={() => setKeyOpen({ focus: q.id })}
                  />
                ))}
              </Card>
            )}
          </div>

          {!quiz.drafting && (
            <div className={s.side}>
              <AnswerKeyCard quiz={quiz} onOpen={() => setKeyOpen({})} />
              <CoverageCard quiz={quiz} />
              {editable && <ImportCard courseId={course.id} quiz={quiz} onToast={show} />}
            </div>
          )}
        </div>
      </div>

      {keyOpen && (
        <AnswerKeyPanel
          courseId={course.id}
          quiz={quiz}
          focus={keyOpen.focus}
          editable={editable}
          onClose={() => setKeyOpen(null)}
          onToast={show}
        />
      )}
      <QuizKaiBuilder
        open={genOpen}
        onClose={() => setGenOpen(false)}
        courseId={course.id}
        courseTitle={course.title}
        quiz={quiz}
        onAdded={(count, undo) =>
          show({ message: `${count} ${count === 1 ? 'question' : 'questions'} added as ✦ drafts · approve each one`, tone: 'success', undo })
        }
      />
      {bankOpen && <BankPanel courseId={course.id} quiz={quiz} onClose={() => setBankOpen(false)} onToast={show} />}
      {confirmOpen && (
        <ScheduleDialog
          quiz={quiz}
          students={course.roster.length}
          onClose={() => setConfirmOpen(false)}
          onConfirm={(opens) => {
            updateAssessment<Quiz>(course.id, quiz.id, { status: 'scheduled', opens });
            setConfirmOpen(false);
            setTried(false);
            show({ message: `${quiz.label} scheduled · opens ${formatDay(opens.date)} ${opens.time}`, tone: 'success' });
          }}
        />
      )}
      {toast && (
        <Toast
          message={toast.message}
          tone={toast.tone}
          onClose={() => setToast(null)}
          action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined}
        />
      )}
    </CourseShell>
  );
}

function StatusAlert({ quiz }: { quiz: Quiz }) {
  if (quiz.status === 'scheduled')
    return (
      <Alert tone="info" title={`Scheduled · opens ${formatDay(quiz.opens.date)} ${quiz.opens.time}`}>
        Questions are locked while the quiz is scheduled. Unschedule it to make changes.
      </Alert>
    );
  if (quiz.status === 'open')
    return (
      <Alert tone="info" title={`Open · ${quiz.result ?? 'students are attempting it'}`}>
        Questions are locked while the quiz is open.
      </Alert>
    );
  if (quiz.status === 'closed')
    return (
      <Alert tone="info" title={`Closed ${quiz.closes ? formatDay(quiz.closes) : ''}`}>
        {quiz.result}
      </Alert>
    );
  return null;
}

/* ── KAI drafting a new quiz (simulated), then the drafted questions appear ── */
function DraftingSteps({ courseId, quiz }: { courseId: string; quiz: Quiz }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (step >= quizDraftSteps.length) {
      updateAssessment<Quiz>(courseId, quiz.id, { drafting: false });
      return;
    }
    const t = setTimeout(() => setStep((x) => x + 1), 1100);
    return () => clearTimeout(t);
  }, [step, courseId, quiz.id]);
  return (
    <KaiWorking
      title={`Drafting ${assessmentTitle(quiz)}`}
      steps={quizDraftSteps}
      current={step}
      source="Create Quiz with KAI · drafts only, nothing is shown to students"
    />
  );
}

/* ── One question row ── */
function QuestionRow({
  courseId,
  quiz,
  q,
  index,
  editable,
  invalid,
  onToast,
  onCheck,
}: {
  courseId: string;
  quiz: Quiz;
  q: QuizQuestion;
  index: number;
  editable: boolean;
  invalid: boolean;
  onToast: (t: ToastState) => void;
  onCheck: () => void;
}) {
  const [editing, setEditing] = useState(false);
  const busy = false;
  const [regenOpen, setRegenOpen] = useState(false);
  const [text, setText] = useState(q.text);
  const [answer, setAnswer] = useState(q.answer);
  const num = `Q${index + 1}`;
  const approved = q.status === 'approved';

  const approve = () => {
    if (q.check) {
      onCheck();
      return;
    }
    const before = { ...q };
    updateQuestion(courseId, quiz.id, q.id, { status: 'approved' });
    onToast({ message: `${num} approved`, tone: 'success', undo: () => updateQuestion(courseId, quiz.id, q.id, before) });
  };

  // Regenerate opens a KAI chat: what to change (chips) → KAI redrafts → the new version → Use it (needs approval again)
  const regenerate = (instruction = '') => {
    const before = { ...q };
    setRegenOpen(false);
    const alts = q.alternates ?? [];
    const next = alts[0] ?? q.text;
    updateQuestion(courseId, quiz.id, q.id, {
      text: next,
      alternates: [...alts.slice(1), q.text],
      status: 'draft',
      edited: false,
    });
    onToast({
      message: `${num} redrafted by KAI${instruction ? ` (${instruction.toLowerCase()})` : ''} · review it again`,
      undo: () => updateQuestion(courseId, quiz.id, q.id, before),
    });
  };
  const nextVersion = (q.alternates ?? [])[0] ?? q.text;

  const startEdit = () => {
    setText(q.text);
    setAnswer(q.answer);
    setEditing(true);
  };

  const save = () => {
    if (!text.trim()) return;
    const before = { ...q };
    updateQuestion(courseId, quiz.id, q.id, { text: text.trim(), answer: answer.trim(), status: 'approved', edited: true, check: undefined });
    setEditing(false);
    onToast({ message: `${num} saved and approved`, tone: 'success', undo: () => updateQuestion(courseId, quiz.id, q.id, before) });
  };

  const remove = () => {
    const list = quiz.questions;
    setQuestions(courseId, quiz.id, (qs) => qs.filter((x) => x.id !== q.id));
    onToast({ message: `${num} removed`, undo: () => setQuestions(courseId, quiz.id, () => list) });
  };

  const statusBadges: ReactNode[] = [<Badge key="co" tone="info">{`${q.outcome} · ${q.bloom}`}</Badge>];
  if (approved) {
    statusBadges.push(
      <Badge key="st" tone="success">
        Approved
      </Badge>,
    );
    if (q.edited) statusBadges.push(<Badge key="ed">Edited by you</Badge>);
  } else if (q.check) {
    statusBadges.push(
      <Badge key="st" tone="warning">
        ✦ Draft · check answer
      </Badge>,
    );
  } else {
    statusBadges.push(
      <Badge key="st" tone="ai">
        ✦ Draft
      </Badge>,
    );
  }
  // Provenance: where the question came from, and whether KAI re-solved the answer
  if (q.origin === 'bank') statusBadges.push(<Badge key="or" tone="success">From question bank · approved</Badge>);
  if (q.origin === 'import') statusBadges.push(<Badge key="or">Imported paper</Badge>);
  if (q.origin === 'kai' && !approved) statusBadges.push(<Badge key="or">New · KAI draft</Badge>);
  if (q.origin === 'faculty' && q.edited) statusBadges.push(<Badge key="or">Written by you</Badge>);
  if (q.verified === true && q.origin !== 'faculty') statusBadges.push(<Badge key="vf" tone="success">Answer verified</Badge>);
  if (q.verified === false && !approved) statusBadges.push(<Badge key="vf" tone="warning">Check answer</Badge>);

  return (
    <div className={`${s.row} ${invalid ? s.rowInvalid : ''}`}>
      <span className={`label-md ${s.num}`}>{num}</span>
      <div className={s.body}>
        {editing ? (
          <div className={s.editForm}>
            <label className={s.field}>
              <span className="label-sm text-secondary">Question</span>
              <TextArea aria-label={`${num} question`} rows={2} value={text} onChange={(e) => setText(e.target.value)} autoFocus />
            </label>
            <label className={s.field}>
              <span className="label-sm text-secondary">Expected answer</span>
              <Input aria-label={`${num} expected answer`} value={answer} onChange={(e) => setAnswer(e.target.value)} />
            </label>
            <div className={s.editActions}>
              <Button size="sm" icon="check" onClick={save} disabled={!text.trim()} title={!text.trim() ? 'The question cannot be empty' : undefined}>
                Save and approve
              </Button>
              <Button size="sm" onClick={() => setEditing(false)}>
                Cancel
              </Button>
              <Button size="sm" icon="delete" className={s.push} onClick={remove}>
                Remove question
              </Button>
            </div>
          </div>
        ) : editable && !approved ? (
          <button type="button" className={`label-md ${s.questionText}`} onClick={startEdit} title={`Edit ${num}`}>
            {q.text}
          </button>
        ) : (
          <p className={`label-md ${s.questionText}`}>{q.text}</p>
        )}
        {q.options && !editing && (
          <ol type="A" className={`body-sm ${s.options}`} aria-label={`${num} options`}>
            {q.options.map((o, k) => (
              <li key={k} className={k === q.correct ? s.optionRight : undefined}>
                {o}
                {k === q.correct && <span className="visually-hidden"> (correct answer)</span>}
              </li>
            ))}
          </ol>
        )}
        <div className={s.badges}>{statusBadges}</div>
        {q.check && !editing && <KaiNote>{q.check.note}</KaiNote>}
        {regenOpen && (
          <KaiTaskPanel
            open
            onClose={() => setRegenOpen(false)}
            title={`Regenerate ${num}`}
            context={`${assessmentTitle(quiz)} · uses ${quiz.sources.join(', ')}`}
            command={`Regenerate ${num}.`}
            intro={`I’ll redraft ${num} from the same sources and outcome (${q.outcome}, ${q.bloom}). The new version needs your approval again.`}
            questions={[{ id: 'how', label: 'Change', ask: `How should I change ${num}?`, options: [{ value: 'Another version', label: 'Just another version' }, ...REGEN_CHIPS.map((c) => ({ value: c, label: c }))], multi: true, suggest: ['Another version'] }]}
            steps={[{ text: `Read ${num} and its outcome ${q.outcome}` }, { text: 'Picked another question from the same sources' }, { text: 'Kept it as a draft for your approval' }]}
            resultTitle={`New ${num}`}
            preview={
              <>
                <p className="body-sm text-secondary">Now: {q.text}</p>
                <p className="label-md text-primary">New: {nextVersion}</p>
              </>
            }
            followUps={[{ label: 'Why this version?', reply: `It tests the same outcome (${q.outcome}) at ${q.bloom} level, from ${quiz.sources[0] ?? 'your sources'}, with different wording so students who saw the old one are not advantaged.` }]}
            confirmLabel="Use this version"
            onConfirm={() => regenerate()}
            footnote="The new version is a draft until you approve it. You can undo right after."
          />
        )}
      </div>
      {editable && !editing && (
        <div className={s.rowActions}>
          {busy ? (
            <KaiBusy>Redrafting {num}…</KaiBusy>
          ) : (
            <>
              {approved ? (
                <Button size="sm" icon="edit" onClick={startEdit}>
                  Edit
                </Button>
              ) : (
                <Button size="sm" icon="check" onClick={approve}>
                  Approve
                </Button>
              )}
              <Button size="sm" icon={RefreshIcon} onClick={() => setRegenOpen((v) => !v)} aria-expanded={regenOpen} aria-label={`Regenerate ${num}`}>
                Regenerate
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

/* ── Right column ── */
function rangeWords(nums: number[]) {
  if (nums.length === 0) return '';
  const consecutive = nums.every((x, i) => i === 0 || x === nums[i - 1] + 1);
  if (consecutive && nums.length > 2) return `Q${nums[0]} to Q${nums[nums.length - 1]}`;
  return listWords(nums.map((x) => `Q${x}`));
}

function AnswerKeyCard({ quiz, onOpen }: { quiz: Quiz; onOpen: () => void }) {
  const drafted = quiz.questions
    .map((q, i) => ({ q, n: i + 1 }))
    .filter(({ q }) => (q.origin === 'kai' || q.origin === 'import') && q.status === 'draft' && !q.edited);
  const checks = quiz.questions.map((q, i) => ({ q, n: i + 1 })).filter(({ q }) => q.check);
  let text: string;
  if (drafted.length === 0) text = 'Every answer is approved or written by you. Open the key to review explanations.';
  else {
    text = `Drafted for ${rangeWords(drafted.map((d) => d.n))} with a short explanation each.`;
    text += checks.length
      ? ` ${listWords(checks.map((c) => `Q${c.n}`))} ${checks.length === 1 ? 'needs' : 'need'} your check.`
      : ' All checks are done.';
  }
  return (
    <Card>
      <CardHeader title="Answer key and explanations" />
      <p className="body-sm text-secondary">{text}</p>
      <Button variant="ai" size="sm" className={s.aiButton} onClick={onOpen}>
        Review answer key
      </Button>
    </Card>
  );
}

function CoverageCard({ quiz }: { quiz: Quiz }) {
  const counts = new Map<string, number>();
  quiz.questions.forEach((q) => counts.set(q.bloom, (counts.get(q.bloom) ?? 0) + 1));
  const levels = BLOOM_LEVELS.filter((l) => l !== 'Evaluate' || counts.get(l));
  const outcomes = [...new Set(quiz.questions.map((q) => q.outcome))];
  return (
    <Card>
      <CardHeader title="Bloom and outcome coverage" />
      {levels.map((l) => {
        const c = counts.get(l) ?? 0;
        return (
          <div key={l} className={s.coverageRow}>
            <span className="body-sm text-primary">{l}</span>
            <span className={`label-sm tabular ${c ? 'text-secondary' : 'text-tertiary'}`}>
              {c === 0 ? 'No questions' : `${c} ${c === 1 ? 'question' : 'questions'}`}
            </span>
          </div>
        );
      })}
      {outcomes.length > 0 && <p className="body-xs text-tertiary">Outcomes covered: {outcomes.join(' · ')}</p>}
    </Card>
  );
}

function ImportCard({ courseId, quiz, onToast }: { courseId: string; quiz: Quiz; onToast: (t: ToastState) => void }) {
  // Import paper with KAI: pick a file → a KAI chat reads and splits it → the questions → Add as drafts
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<string | null>(null);
  const add = () => {
    const stamp = Date.now().toString(36);
    const added = importedQuestions.map((q) => ({ ...q, id: `${q.id}-${stamp}` }));
    const before = quiz.questions;
    setQuestions(courseId, quiz.id, (qs) => [...qs, ...added]);
    onToast({ message: `${added.length} questions imported as drafts · approve each one`, undo: () => setQuestions(courseId, quiz.id, () => before) });
    setFile(null);
  };
  return (
    <Card className={s.compactCard}>
      <CardHeader title="Have a paper already?" />
      <p className="body-xs text-secondary">
        Import a scanned or typed paper. KAI reads it, splits it into questions and drafts any missing answers for your review.
      </p>
      <Button variant="ai" size="sm" icon="upload" className={s.aiButton} onClick={() => input.current?.click()}>
        Import paper with KAI
      </Button>
      <input
        ref={input}
        className={s.fileInput}
        type="file"
        accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
        aria-label="Choose a paper to import"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) setFile(f.name);
          e.target.value = '';
        }}
      />
      {file && (
        <KaiTaskPanel
          open
          onClose={() => setFile(null)}
          title="Import paper with KAI"
          context={`${assessmentTitle(quiz)} · uses the paper you chose`}
          command={`Import ${file} into this quiz.`}
          steps={[{ text: `Read ${file}` }, { text: `Split it into ${importedQuestions.length} questions and tagged outcome and Bloom level` }, { text: 'The paper had no answers, so I drafted them for your review', warn: true }]}
          resultTitle={`${importedQuestions.length} questions from ${file}`}
          preview={
            <ol className="body-sm text-primary">
              {importedQuestions.map((q) => (
                <li key={q.id}>
                  {q.text} <span className="text-secondary">· {q.outcome} · {q.bloom}</span>
                </li>
              ))}
            </ol>
          }
          followUps={[{ label: 'Where do they go?', reply: 'To the end of this quiz as drafts marked “Imported paper”. Approve each one before you publish.' }]}
          confirmLabel={`Add ${importedQuestions.length} questions as drafts`}
          onConfirm={add}
          footnote="Added as drafts. Nothing is published until you approve each question and publish the quiz."
        />
      )}
    </Card>
  );
}

/* ── Answer key: a KAI chat. KAI asks each answer it is unsure about, one at a time, then hands back the key to edit and save ── */
function AnswerKeyPanel({
  courseId,
  quiz,
  focus,
  editable,
  onClose,
  onToast,
}: {
  courseId: string;
  quiz: Quiz;
  focus?: string;
  editable: boolean;
  onClose: () => void;
  onToast: (t: ToastState) => void;
}) {
  const [edited, setEdited] = useState<Record<string, { answer?: string; explanation?: string }>>({});
  const checks = editable ? quiz.questions.map((q, i) => ({ q, n: i + 1 })).filter(({ q }) => q.check) : [];
  // Focused question first
  checks.sort((x, y) => (x.q.id === focus ? -1 : y.q.id === focus ? 1 : 0));
  const suffix = (q: QuizQuestion, a: BuilderAnswers) => (a[q.id]?.[0] ? ` Expected answer mentions: ${a[q.id][0].toLowerCase()}.` : '');
  const answerOf = (q: QuizQuestion) => edited[q.id]?.answer ?? q.answer;
  const explOf = (q: QuizQuestion, a: BuilderAnswers) => edited[q.id]?.explanation ?? `${q.explanation}${suffix(q, a)}`;
  const drafted = quiz.questions.filter((q) => (q.origin === 'kai' || q.origin === 'import') && q.status === 'draft' && !q.edited).length;
  return (
    <KaiBuilder
      open
      onClose={onClose}
      title="Answer key and explanations"
      context={`${assessmentTitle(quiz)} · uses ${quiz.sources.join(', ')}`}
      intro={`I drafted the answer key for ${quiz.questions.length} questions${drafted ? ` (${drafted} still drafts)` : ''}, each with a short explanation. ${checks.length ? `${checks.length === 1 ? 'One answer needs' : `${checks.length} answers need`} your check first; I’ll ask one at a time.` : 'Nothing needs your check.'} Students never see answers before the quiz closes.`}
      pulled={{ lead: 'What I used:', bullets: quiz.sources }}
      steps={checks.map(({ q, n }) => ({ id: q.id, label: `Q${n} check`, ask: `Q${n} · ${q.text} ${q.check!.note} ${q.check!.question}`, options: q.check!.options.map((o) => ({ value: o, label: o })) }))}
      skipSummary
      persist={false}
      exitLabel={editable ? 'Cancel' : 'Close'}
      working={(a) => ['Reading every question and its sources', 'Checking each answer against the sources', ...(Object.keys(a).length ? [`Adding your ${Object.keys(a).length === 1 ? 'check' : 'checks'} to the explanations`] : [])]}
      resultTitle="Answer key"
      draftLead={editable ? 'Here’s the key. Edit any answer or explanation, then save it.' : 'Here’s the key. It is locked because the quiz is published.'}
      renderResult={(a) => (
        <div className={s.panelList}>
          {quiz.questions.map((q, i) => (
            <div key={q.id} className={`${s.panelItem} ${q.id === focus ? s.panelFocus : ''}`}>
              <p className="label-md text-primary">
                Q{i + 1} · {q.text}
              </p>
              <label className={s.field}>
                <span className="label-sm text-secondary">Answer</span>
                <TextArea aria-label={`Q${i + 1} answer`} rows={2} value={answerOf(q)} readOnly={!editable} onChange={(e) => setEdited((v) => ({ ...v, [q.id]: { ...v[q.id], answer: e.target.value } }))} />
              </label>
              <label className={s.field}>
                <span className="label-sm text-secondary">Explanation</span>
                <TextArea aria-label={`Q${i + 1} explanation`} rows={2} value={explOf(q, a)} readOnly={!editable} onChange={(e) => setEdited((v) => ({ ...v, [q.id]: { ...v[q.id], explanation: e.target.value } }))} />
              </label>
            </div>
          ))}
        </div>
      )}
      followUps={[
        { label: 'How did you check the answers?', reply: `Each answer is matched to a passage in ${quiz.sources.join(' or ')}. Where the source allows more than one reading, I asked you instead of guessing.` },
        { label: 'When do students see the key?', reply: 'Only after the quiz closes, and only the explanations you keep here.' },
      ]}
      confirmLabel={() => (editable ? 'Save answer key' : 'Done')}
      onConfirm={(a) => {
        if (!editable) return onClose();
        quiz.questions.forEach((q) => {
          const answer = answerOf(q);
          const explanation = explOf(q, a);
          const checked = !!a[q.id]?.[0];
          if (checked || answer !== q.answer || explanation !== q.explanation) {
            updateQuestion(courseId, quiz.id, q.id, { answer, explanation, ...(checked ? { check: undefined } : {}), ...(answer !== q.answer || edited[q.id]?.explanation !== undefined ? { edited: true } : {}) });
          }
        });
        onToast({ message: 'Answer key saved', tone: 'success' });
        onClose();
      }}
      footnote="Saved to the quiz as drafts you approve. Students never see answers before the quiz closes."
    />
  );
}

/* ── Question bank side panel ── */
function BankPanel({ courseId, quiz, onClose, onToast }: { courseId: string; quiz: Quiz; onClose: () => void; onToast: (t: ToastState) => void }) {
  const bank = questionBank[courseId] ?? [];
  const inQuiz = new Set(quiz.questions.map((q) => q.text));
  const [picked, setPicked] = useState<string[]>([]);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const add = () => {
    const stamp = Date.now().toString(36);
    const added = bank.filter((b) => picked.includes(b.id)).map((b) => ({ ...b, id: `${b.id}-${stamp}` }));
    const before = quiz.questions;
    setQuestions(courseId, quiz.id, (qs) => [...qs, ...added]);
    onToast({
      message: `${added.length} ${added.length === 1 ? 'question' : 'questions'} added from the question bank`,
      tone: 'success',
      undo: () => setQuestions(courseId, quiz.id, () => before),
    });
    onClose();
  };

  return (
    <SidePanel
      open
      onClose={onClose}
      title={<span className="heading-md">Add from question bank</span>}
      footer={
        <div className={s.panelFooter}>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            onClick={add}
            disabled={picked.length === 0}
            title={picked.length === 0 ? 'Pick at least one question' : undefined}
          >
            {picked.length === 0 ? 'Add questions' : `Add ${picked.length} ${picked.length === 1 ? 'question' : 'questions'}`}
          </Button>
        </div>
      }
    >
      <div className={s.panelList}>
        <InfoTip>Approved items only. Questions from the bank are already reviewed, so they are added as approved.</InfoTip>
        {bank.length === 0 && <EmptyState icon="quiz" title="The question bank is empty" body="Approved questions from past quizzes appear here." />}
        {bank.map((b) => {
          const used = inQuiz.has(b.text);
          const sel = picked.includes(b.id);
          return (
            <label
              key={b.id}
              className={`${s.bankItem} ${sel ? s.bankItemSelected : ''} ${used ? s.bankItemDisabled : ''}`}
            >
              <Checkbox aria-label={b.text} checked={sel} disabled={used} onChange={() => toggle(b.id)} />
              <span className={s.body}>
                <span className="label-md text-primary">{b.text}</span>
                <span className={s.badges}>
                  <Badge tone="info">{`${b.outcome} · ${b.bloom}`}</Badge>
                  {used && <Badge>Already in this quiz</Badge>}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </SidePanel>
  );
}

/** Opening dates offered in the schedule dialog: the next three weeks of weekdays (a popover date picker would be clipped by the dialog). */
function dateOptions(current: string) {
  const out: string[] = [];
  const d = new Date(2026, 10, 25);
  while (out.length < 15) {
    if (d.getDay() !== 0 && d.getDay() !== 6) {
      out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
    }
    d.setDate(d.getDate() + 1);
  }
  return out.includes(current) ? out : [current, ...out];
}

/* ── Schedule confirmation ── */
function ScheduleDialog({
  quiz,
  students,
  onClose,
  onConfirm,
}: {
  quiz: Quiz;
  students: number;
  onClose: () => void;
  onConfirm: (opens: { date: string; time: string }) => void;
}) {
  const [date, setDate] = useState(quiz.opens.date < TODAY ? TODAY : quiz.opens.date);
  const [time, setTime] = useState(quiz.opens.time);
  const n = quiz.questions.length;
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Schedule ${assessmentTitle(quiz)}?`}
      description={`All ${n} questions are approved. Students see the quiz only when it opens.`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon="calendar" onClick={() => onConfirm({ date, time })}>
            Schedule quiz
          </Button>
        </>
      }
    >
      <div className={s.dialogRows}>
        <div className={s.dialogRow}>
          <span className="label-md text-secondary">Opens</span>
          <div className={s.dialogInline}>
            <SelectField label="Opening date" value={date} onChange={setDate} options={dateOptions(date).map((d) => ({ value: d, label: formatDay(d) }))} />
            <SelectField label="Opening time" value={time} onChange={setTime} options={TIMES.map((t) => ({ value: t, label: t }))} />
          </div>
        </div>
        <div className={s.dialogRow}>
          <span className="label-md text-secondary">Format</span>
          <span className="body-sm text-primary">
            {n} questions · {quiz.minutes} minutes · {quiz.attempts}
          </span>
        </div>
        <div className={s.dialogRow}>
          <span className="label-md text-secondary">Students</span>
          <span className="body-sm text-primary">
            {students > 0
              ? `${students} students get an LMS notification when it opens`
              : 'No students enrolled yet · it will be visible once enrolment closes'}
          </span>
        </div>
      </div>
    </Dialog>
  );
}
