import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, Progress } from '@/components/primitives';
import { Card, KaiNote } from '@/components/composites';
import { BackLink, Dialog, EmptyState, Input, KaiPromptBar, PageHeader, SegmentedControl, SelectField, Switch, Toast } from '@/components/controls';
import { QuestionCards } from './QuestionCards';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { useKaiParam } from '@/layout/kaiActions';
import { featureOn, logKaiAction, useKaiStatus } from '@/layout/askKai/kaiStatus';
import { BLOOMS, COURSE, DIFFICULTIES, OUTCOMES, STATUSES, TYPES, UNITS, unitLabel, weakItems, type BankQuestion, type CO } from '@/data/questionBank.sample';
import { removeFromBank, restoreBank, setStatus, useBank } from './qbStore';
import { AddToQuizDialog, MoodleImportDialog, QuestionFormDialog } from './QuestionForms';
import { WorkspaceMenu } from '@/screens/faculty/courses/workspace/WorkspaceMenu';
import { courses } from '@/data/courses.sample';
import { ImportDialog } from './ImportDialog';
import { WeakItemsDialog } from './WeakItemsDialog';
import { DIFF_TONE, Options, STATUS_TONE, Tags, cx, useConsent } from './parts';
import t from '@/components/table.module.css';
import s from './QuestionBank.module.css';

const LAUNCHER = { context: 'About the Question bank', suggestions: ['Which course outcomes need more questions?', 'Generate 4 questions on long-term memory'] as [string, string] };
const PROMPTS = ['Which course outcomes need more questions?', { label: 'Generate 4 questions on long-term memory', kind: 'draft' as const }, 'Which quiz questions did students find hardest?'];

type Filters = { q: string; unit: string; co: string; bloom: string; diff: string; type: string; topic: string; status: string };
const EMPTY: Filters = { q: '', unit: 'All', co: 'All', bloom: 'All', diff: 'All', type: 'All', topic: 'All', status: 'All' };
const REVIEW = 'Needs your review';
const WEAK_IDS = new Set(weakItems.filter((w) => w.suggestion !== 'Keep').map((w) => w.id));

type Dlg =
  | { kind: 'generate'; co?: CO }
  | { kind: 'import' }
  | { kind: 'variants'; id?: string }
  | { kind: 'weak' }
  | { kind: 'form'; edit?: BankQuestion }
  | { kind: 'moodle' }
  | { kind: 'addToQuiz'; q: BankQuestion }
  | { kind: 'delete'; q: BankQuestion }
  | null;

/** Courses you teach this term; only PSY-301 has a bank in this sample. */
const BANK_COURSES = courses.filter((c) => ['psy-301', 'psy-512', 'psy-503', 'psy-305l'].includes(c.id));
const VIEW_KEY = 'vedhra.qb.view.v1';
const readView = (): { view: 'table' | 'questions'; answers: boolean } => {
  try {
    return { view: 'table', answers: true, ...(JSON.parse(window.localStorage.getItem(VIEW_KEY) ?? '{}') as object) };
  } catch {
    return { view: 'table', answers: true };
  }
};
const marksLabel = (n: number) => `${n} ${n === 1 ? 'mark' : 'marks'}`;
type ToastState = { message: string; tone?: 'success'; undo?: () => void } | null;

/**
 * Question Bank (faculty). /question-bank lists one bank per course you teach; open a bank (/question-bank/:courseId)
 * to see its CO coverage and questions. Old links with filters (?kai=…, ?co=…) land on the PSY-301 bank.
 */
export function QuestionBank() {
  const { courseId } = useParams();
  const [params] = useSearchParams();
  if (!courseId && [...params.keys()].length) return <Navigate to={`/question-bank/${COURSE.id}?${params.toString()}`} replace />;
  return courseId ? <BankView key={courseId} courseId={courseId} /> : <BankHome />;
}

/** The list of banks: one card per course, with how many questions it holds and what needs attention. */
function BankHome() {
  usePageBreadcrumb('Question Bank');
  useKaiLauncher(LAUNCHER);
  const bank = useBank();
  const navigate = useNavigate();
  const approved = bank.filter((q) => q.status === 'Approved').length;
  const toReview = bank.length - approved;
  const short = OUTCOMES.map((o) => ({ ...o, count: bank.filter((q) => q.co === o.id).length }))
    .filter((o) => o.count < o.target)
    .sort((x, y) => x.count / x.target - y.count / y.target);
  return (
    <div className={s.page}>
      <PageHeader
        title="Question Bank"
        subtitle="One bank per course"
        actions={
          <Button variant="ai" onClick={() => navigate('/question-bank/generate')}>
            Generate with KAI
          </Button>
        }
      />
      <ul className={s.bankGrid} aria-label="Your question banks">
        {BANK_COURSES.map((c) => {
          const has = c.id === COURSE.id;
          return (
            <li key={c.id}>
              <Link to={`/question-bank/${c.id}`} className={cx(s.bankCard, !has && s.bankCardEmpty)}>
                <span className={s.bankTop}>
                  <span className={s.bankIcon} aria-hidden="true">
                    <Icon name="quiz" size={20} />
                  </span>
                  <span className={s.bankName}>
                    <span className="label-md text-primary">{c.code}</span>
                    <span className="body-sm text-secondary">{c.title}</span>
                  </span>
                </span>
                {has ? (
                  <>
                    <span className={s.bankCount}>
                      <span className="heading-md text-primary tabular">{bank.length}</span>
                      <span className="body-sm text-secondary">questions · {approved} approved</span>
                    </span>
                    <Progress value={Math.round((approved / Math.max(1, bank.length)) * 100)} tone="success" label={`${approved} of ${bank.length} approved`} />
                    <span className={s.bankFoot}>
                      {toReview > 0 && <Badge tone="warning">{toReview} to review</Badge>}
                      {short[0] && (
                        <span className="body-xs text-secondary">
                          {short[0].id} short: {short[0].count} of {short[0].target} for Internal 2
                        </span>
                      )}
                    </span>
                  </>
                ) : (
                  <span className={s.bankCount}>
                    <span className="body-sm text-tertiary">No questions yet</span>
                    <span className="label-sm text-link">Start this bank →</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/**
 * One course's bank (PSY-301 Cognitive Psychology in this sample). CO coverage, filters, the question list, and KAI tools:
 * Generate with KAI, Import paper with KAI, Make variants and Weak items. Every KAI output is a draft until approved.
 */
function BankView({ courseId }: { courseId: string }) {
  const course = BANK_COURSES.find((c) => c.id === courseId);
  usePageBreadcrumb(`Question Bank / ${course?.code ?? 'Bank'}`);
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();
  const bank = useBank();
  const st = useKaiStatus();
  const [f, setF] = useState<Filters>(EMPTY);
  const otherCourse = courseId !== COURSE.id ? course : undefined;
  const [view, setView] = useState(readView);
  useEffect(() => {
    try {
      window.localStorage.setItem(VIEW_KEY, JSON.stringify(view));
    } catch {
      /* storage unavailable */
    }
  }, [view]);
  const [picked, setPicked] = useState<string[]>([]);
  const [dlg, setDlg] = useState<Dlg>(null);
  const [preview, setPreview] = useState<BankQuestion | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const { run, dialog: consentDialog } = useConsent();

  const genOff = !featureOn(st, COURSE.id, 'createQuiz');
  const kaiBlocked = st.unavailable || genOff;
  const blockedTitle = st.unavailable ? 'KAI is unavailable right now' : genOff ? 'Create quiz with KAI is off for PSY-301 in AI settings' : undefined;
  const open = (d: NonNullable<Dlg>) => run(() => setDlg(d));

  // Generate and Make variants open the full-page KAI agent chat
  const navigate = useNavigate();
  const go = (to: string) => run(() => navigate(to));
  useKaiParam('generate', () => go('/question-bank/generate'));
  useKaiParam('import', () => open({ kind: 'import' }));
  useKaiParam('weak', () => setDlg({ kind: 'weak' }));

  const topics = useMemo(() => [...new Set(bank.map((q) => q.topic))].sort(), [bank]);
  const coverage = OUTCOMES.map((o) => ({ ...o, count: bank.filter((q) => q.co === o.id).length, approved: bank.filter((q) => q.co === o.id && q.status === 'Approved').length }));
  const weakest = [...coverage].sort((a, b) => a.count / a.target - b.count / b.target)[0];
  const toReview = bank.filter((q) => q.status !== 'Approved').length;

  const rows = bank.filter(
    (q) =>
      (!f.q || q.text.toLowerCase().includes(f.q.toLowerCase()) || q.id.toLowerCase().includes(f.q.toLowerCase())) &&
      (f.unit === 'All' || String(q.unit) === f.unit) &&
      (f.co === 'All' || q.co === f.co) &&
      (f.bloom === 'All' || q.bloom === f.bloom) &&
      (f.diff === 'All' || q.difficulty === f.diff) &&
      (f.type === 'All' || q.type === f.type) &&
      (f.topic === 'All' || q.topic === f.topic) &&
      (f.status === 'All' || (f.status === REVIEW ? q.status !== 'Approved' : q.status === f.status)),
  );
  const filtered = JSON.stringify(f) !== JSON.stringify(EMPTY);
  const set = (k: keyof Filters) => (v: string) => setF((cur) => ({ ...cur, [k]: v }));

  const approve = (q: BankQuestion) => {
    const prev = q.status;
    setStatus([q.id], 'Approved');
    logKaiAction(`Question bank · approved ${q.id} (${q.origin === 'kai' ? 'KAI draft' : q.origin})`, `${q.co} · ${q.bloom} · ${q.drawnFrom ?? q.usedIn}`);
    setToast({ message: `${q.id} approved · it can now be used in quizzes`, tone: 'success', undo: () => setStatus([q.id], prev) });
    if (preview?.id === q.id) setPreview(null);
  };

  const review = () => setF({ ...EMPTY, status: REVIEW });
  const say = (message: string) => setToast({ message, tone: 'success' });
  const del = (q: BankQuestion) => {
    const snapshot = bank;
    removeFromBank([q.id]);
    setDlg(null);
    setToast({ message: `${q.id} deleted from the bank · quizzes that already use it keep their copy`, undo: () => restoreBank(snapshot) });
  };
  const moreItems = [
    { label: 'Import questions (Moodle format)', icon: 'upload' as const, onClick: () => setDlg({ kind: 'moodle' }) },
    { label: 'Import paper with KAI', ai: true, icon: 'sparkles' as const, disabled: kaiBlocked, hint: blockedTitle, onClick: () => open({ kind: 'import' }) },
    { label: 'Make variants', ai: true, icon: 'sparkles' as const, disabled: kaiBlocked, hint: blockedTitle, onClick: () => go('/question-bank/variants') },
  ];

  return (
    <div className={s.page}>
      <BackLink to="/question-bank">Question Bank</BackLink>
      <PageHeader
        title={`${course?.code ?? COURSE.code} ${course?.title ?? COURSE.title}`}
        subtitle={otherCourse ? 'No questions in this bank yet.' : `${bank.length} reusable questions`}
        actions={
          otherCourse ? undefined : (
            <>
              <Button icon="alert" onClick={() => setDlg({ kind: 'weak' })}>
                Weak items ({WEAK_IDS.size})
              </Button>
              <WorkspaceMenu label="More question bank actions" text="More" size="md" items={moreItems} />
              <Button variant="ai" disabled={kaiBlocked} title={blockedTitle} onClick={() => go('/question-bank/generate')}>
                Generate with KAI
              </Button>
              <Button variant="primary" icon="plus" onClick={() => setDlg({ kind: 'form' })}>
                Add question
              </Button>
            </>
          )
        }
      />
      <KaiPromptBar prompts={PROMPTS} onAsk={ask} topic="the Question bank" />

      {genOff && (
        <KaiNote action={{ label: 'Open AI settings', to: '/settings/kai?tab=where' }} source="AI settings · Where AI appears">
          Create quiz with KAI is off for PSY-301, so KAI question tools are hidden here. You can still review and approve questions.
        </KaiNote>
      )}

      {otherCourse && (
        <Card className={s.card}>
          <EmptyState
            icon="quiz"
            title={`No questions in ${otherCourse.code} yet`}
            body="Questions you add, import or approve from KAI drafts for this course appear here, each mapped to a CO and a Bloom level."
            action={<Button to="/question-bank">Back to all banks</Button>}
          />
        </Card>
      )}

      {!otherCourse && (<>
      <Card className={s.card} aria-labelledby="qb-coverage">
        <div className={s.cardHead}>
          <h2 id="qb-coverage" className="caption-overline text-tertiary">
            CO coverage in this course
          </h2>
          <span className="body-xs text-tertiary">Questions per outcome · target for Internal 2 · select one to filter</span>
        </div>
        <div className={s.coGrid}>
          {coverage.map((c) => {
            const pct = Math.min(100, Math.round((c.count / c.target) * 100));
            const low = c.count < c.target;
            return (
              <button
                key={c.id}
                type="button"
                className={cx(s.coTile, f.co === c.id && s.coTileOn)}
                aria-pressed={f.co === c.id}
                title={c.label}
                onClick={() => setF((cur) => ({ ...cur, co: cur.co === c.id ? 'All' : c.id }))}
              >
                <span className={s.coTop}>
                  <span className="label-md text-primary">{c.id}</span>
                  <span className="label-sm text-secondary tabular">
                    {c.count} / {c.target} Q
                  </span>
                </span>
                <Progress value={pct} tone={low ? 'warning' : 'success'} label={`${c.id}: ${c.count} of ${c.target} questions`} />
                <span className="body-xs text-tertiary">{low ? `${c.target - c.count} short · ${c.approved} approved` : `On target · ${c.approved} approved`}</span>
              </button>
            );
          })}
        </div>
        {weakest.count < weakest.target && (
          <KaiNote
            source="From the bank and the Internal 2 blueprint"
            actions={
              <Button size="sm" variant="ai" disabled={kaiBlocked} title={blockedTitle} onClick={() => go(`/question-bank/generate?co=${weakest.id}`)}>
                Generate {weakest.id} questions
              </Button>
            }
          >
            {weakest.id} ({weakest.label.toLowerCase()}) has {weakest.count} of the {weakest.target} questions Internal 2 needs.
          </KaiNote>
        )}
      </Card>

      <Card className={s.card} aria-labelledby="qb-list">
        <div className={s.cardHead}>
          <h2 id="qb-list" className="heading-sm text-primary">
            Questions <span className="body-sm text-secondary">· {rows.length} shown</span>
          </h2>
          {toReview > 0 && (
            <button type="button" className={cx('label-sm text-link', s.linkBtn)} onClick={review}>
              {toReview} need your review →
            </button>
          )}
        </div>
        <div className={s.viewBar}>
          <SegmentedControl<'table' | 'questions'>
            label="How to show questions"
            value={view.view}
            onChange={(v) => setView((x) => ({ ...x, view: v }))}
            items={[
              { id: 'table', label: 'Table' },
              { id: 'questions', label: 'Questions' },
            ]}
          />
          {view.view === 'questions' && (
            <span className={s.viewToggle}>
              <Switch checked={view.answers} onChange={(v) => setView((x) => ({ ...x, answers: v }))} label="Show answers" />
              <span className="label-md text-primary" aria-hidden="true" onClick={() => setView((x) => ({ ...x, answers: !x.answers }))}>
                Show answers
              </span>
            </span>
          )}
          {picked.length > 0 && (
            <span className={s.pickBar} role="status">
              <span className="body-sm">
                {picked.length} selected · {bank.filter((q) => picked.includes(q.id)).reduce((m, q) => m + q.marks, 0)} marks
              </span>
              <Button size="sm" onClick={() => setPicked([])}>
                Clear
              </Button>
              <Button
                size="sm"
                variant="primary"
                icon="plus"
                onClick={() => {
                  const ids = picked;
                  setPicked([]);
                  setToast({ message: `${ids.length} ${ids.length === 1 ? 'question' : 'questions'} added to the PSY-301 Internal 2 paper draft`, tone: 'success', undo: () => setPicked(ids) });
                }}
              >
                Add to paper
              </Button>
            </span>
          )}
        </div>
        <div className={s.filters} role="group" aria-label="Filter questions">
          <Input icon="search" placeholder="Search or ID" aria-label="Search questions" value={f.q} onChange={(e) => set('q')(e.target.value)} width={220} />
          <SelectField size="sm" className={s.filterSel} label="Unit" active={f.unit !== 'All'} value={f.unit} onChange={set('unit')} options={[{ value: 'All', label: 'All units' }, ...UNITS.map((u) => ({ value: String(u.no), label: unitLabel(u.no) }))]} />
          <SelectField size="sm" label="Course outcome" active={f.co !== 'All'} value={f.co} onChange={set('co')} options={[{ value: 'All', label: 'All COs' }, ...OUTCOMES.map((o) => ({ value: o.id, label: o.id }))]} />
          <SelectField size="sm" label="Bloom level" active={f.bloom !== 'All'} value={f.bloom} onChange={set('bloom')} options={[{ value: 'All', label: 'Any Bloom level' }, ...BLOOMS.map((b) => ({ value: b, label: b }))]} />
          <SelectField size="sm" label="Difficulty" active={f.diff !== 'All'} value={f.diff} onChange={set('diff')} options={[{ value: 'All', label: 'Any difficulty' }, ...DIFFICULTIES.map((b) => ({ value: b, label: b }))]} />
          <SelectField size="sm" label="Type" active={f.type !== 'All'} value={f.type} onChange={set('type')} options={[{ value: 'All', label: 'All types' }, ...TYPES.map((b) => ({ value: b, label: b }))]} />
          <SelectField size="sm" className={s.filterSel} label="Topic" active={f.topic !== 'All'} value={f.topic} onChange={set('topic')} options={[{ value: 'All', label: 'All topics' }, ...topics.map((b) => ({ value: b, label: b }))]} />
          <SelectField size="sm" label="Status" active={f.status !== 'All'} value={f.status} onChange={set('status')} options={[{ value: 'All', label: 'Any status' }, { value: REVIEW, label: REVIEW }, ...STATUSES.map((b) => ({ value: b, label: b }))]} />
          {filtered && (
            <Button size="sm" icon="close" onClick={() => setF(EMPTY)}>
              Clear filters
            </Button>
          )}
        </div>

        {rows.length === 0 ? (
          <EmptyState icon="search" title="No questions match these filters" body="Clear a filter, or generate questions for this outcome with KAI." action={<Button onClick={() => setF(EMPTY)}>Clear filters</Button>} />
        ) : view.view === 'questions' ? (
          <QuestionCards rows={rows} showAnswers={view.answers} selected={picked} onSelect={setPicked} onApprove={approve} kaiTag={st.policy.markDrafts} />
        ) : (
          <div className={cx(t.wrap, s.tableWrap)}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th scope="col">Question · topic</th>
                  <th scope="col">CO · Bloom</th>
                  <th scope="col">Type · marks</th>
                  <th scope="col">Status</th>
                  <th scope="col">Used in</th>
                  <th scope="col" className={s.actionsCol}>
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((q) => (
                  <tr key={q.id}>
                    <td className={s.qCell}>
                      <span className="label-md text-primary">{q.text}</span>
                      <span className={s.qMeta}>
                        <Badge>Topic: {q.topic}</Badge>
                        <span className="body-xs text-tertiary">
                          {q.id} · Unit {q.unit}
                        </span>
                        {q.origin === 'kai' && st.policy.markDrafts && (
                          <Badge tone="ai">
                            <Icon name="sparkles" size={12} /> KAI
                          </Badge>
                        )}
                        {WEAK_IDS.has(q.id) && <Badge tone="danger">Weak item</Badge>}
                      </span>
                    </td>
                    <td>
                      <span className={s.stackXs}>
                        <Badge tone="info">{q.co}</Badge>
                        <span className="body-xs text-secondary">{q.bloom}</span>
                      </span>
                    </td>
                    <td>
                      <span className={s.stackXs}>
                        <span className="body-sm">
                          {q.type} · {marksLabel(q.marks)}
                        </span>
                        <Badge tone={DIFF_TONE[q.difficulty]}>{q.difficulty}</Badge>
                      </span>
                    </td>
                    <td>
                      <Badge tone={STATUS_TONE[q.status]}>{q.status}</Badge>
                    </td>
                    <td className="body-sm text-secondary">{q.usedIn}</td>
                    <td className={s.actionsCol}>
                      <span className={s.rowActions}>
                        <Button size="sm" icon={null} to={`/question-bank/q/${q.id}`} aria-label={`Open ${q.id}`}>
                          Open
                        </Button>
                        {q.status !== 'Approved' && (
                          <Button size="sm" icon="check" onClick={() => approve(q)} aria-label={`Approve ${q.id}`}>
                            Approve
                          </Button>
                        )}
                        <WorkspaceMenu
                          label={`Actions for ${q.id}`}
                          trigger="dots"
                          items={[
                            { label: 'Open', icon: 'eye', onClick: () => navigate(`/question-bank/q/${q.id}`) },
                            { label: 'Add to quiz', icon: 'plus', onClick: () => setDlg({ kind: 'addToQuiz', q }) },
                            { label: 'Edit', icon: 'edit', onClick: () => setDlg({ kind: 'form', edit: q }) },
                            { label: 'Delete', icon: 'delete', danger: true, onClick: () => setDlg({ kind: 'delete', q }) },
                          ]}
                        />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      </>)}

      <Dialog
        open={!!preview}
        onClose={() => setPreview(null)}
        title="Preview question"
        description={preview ? `${preview.co} · ${preview.bloom} · ${preview.difficulty} · ${preview.type} · ${marksLabel(preview.marks)}` : undefined}
        width={600}
        footer={
          preview && (
            <>
              <Button onClick={() => setPreview(null)}>Close</Button>
              <Button
                icon="edit"
                onClick={() => {
                  const q = preview;
                  setPreview(null);
                  setDlg({ kind: 'form', edit: q });
                }}
              >
                Edit
              </Button>
              {preview.status === 'Approved' ? (
                <Button
                  variant="ai"
                  disabled={kaiBlocked}
                  title={blockedTitle}
                  onClick={() => {
                    const id = preview.id;
                    setPreview(null);
                    go(`/question-bank/variants?id=${id}`);
                  }}
                >
                  Make variants
                </Button>
              ) : (
                <Button variant="primary" icon="check" onClick={() => approve(preview)}>
                  Approve
                </Button>
              )}
            </>
          )
        }
      >
        {preview && (
          <div className={s.stack}>
            <p className="label-md text-primary">{preview.text}</p>
            {preview.options ? (
              <Options options={preview.options} answer={preview.answer} />
            ) : (
              <p className="body-sm text-secondary">
                <span className="label-sm text-primary">Model answer: </span>
                {String(preview.answer)}
              </p>
            )}
            <p className="body-sm text-secondary">
              <span className="label-sm text-primary">Why: </span>
              {preview.why}
            </p>
            <Tags q={preview} />
            <p className="body-xs text-tertiary">
              {unitLabel(preview.unit)} · Topic: {preview.topic}
            </p>
            <p className="body-xs text-tertiary">
              <Badge tone={STATUS_TONE[preview.status]}>{preview.status}</Badge> · ID {preview.id} · used in: {preview.usedIn}
              {preview.drawnFrom ? ` · Drawn from ${preview.drawnFrom}` : ''}
              {preview.variantOf ? ` · from ${preview.variantOf}` : ''}
            </p>
          </div>
        )}
      </Dialog>

      <ImportDialog open={dlg?.kind === 'import'} onClose={() => setDlg(null)} onReview={review} />
      <WeakItemsDialog open={dlg?.kind === 'weak'} onClose={() => setDlg(null)} onReview={review} />
      <QuestionFormDialog open={dlg?.kind === 'form'} editing={dlg?.kind === 'form' ? dlg.edit : null} onClose={() => setDlg(null)} onSaved={say} />
      <MoodleImportDialog open={dlg?.kind === 'moodle'} onClose={() => setDlg(null)} onImported={say} />
      <AddToQuizDialog question={dlg?.kind === 'addToQuiz' ? dlg.q : null} onClose={() => setDlg(null)} onAdded={say} />
      <Dialog
        open={dlg?.kind === 'delete'}
        onClose={() => setDlg(null)}
        title={dlg?.kind === 'delete' ? `Delete ${dlg.q.id}?` : ''}
        description="It leaves the bank. Quizzes and papers that already use it keep their copy. You can undo this straight after."
        footer={
          <>
            <Button onClick={() => setDlg(null)}>Cancel</Button>
            <Button variant="danger" icon="delete" onClick={() => dlg?.kind === 'delete' && del(dlg.q)}>
              Delete question
            </Button>
          </>
        }
      >
        {dlg?.kind === 'delete' && <p className="label-md text-primary">{dlg.q.text}</p>}
      </Dialog>
      {consentDialog}

      {toast && <Toast message={toast.message} tone={toast.tone} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}
