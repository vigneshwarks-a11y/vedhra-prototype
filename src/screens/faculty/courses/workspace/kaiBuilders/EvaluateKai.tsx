import { Fragment, useMemo, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Dialog, KaiWorking, RadioGroup } from '@/components/controls';
import type { Course } from '@/data/courses.sample';
import {
  copyPairs,
  evaluationDetail,
  evaluationKeys,
  paperScripts,
  SECOND_EVALUATOR,
  similarityRows,
  type Assignment,
  type EvalDetail,
  type EvalQuestion,
  type SimilarityRow,
} from '@/data/courseAssessments.sample';
import {
  setEvalKey,
  setIntegrity,
  setReview,
  setScansUploaded,
  setSecondReview,
  setSubmissions,
  updateAssessment,
  useCourseAssessments,
  type IntegrityDecision,
  type ReviewState,
  type SubmissionState,
} from '../assessmentStore';
import { cx, Field, KaiWizard, Note, prefersReducedMotion, SuccessState, Tag, useTrace, wz } from './KaiWizard';

/* ───────────── shared bits ───────────── */

const simTone = (v: number | null) => (v === null ? 'muted' : v > 30 ? 'bad' : v >= 15 ? 'warn' : 'ok');
export function SimilarityTag({ value, onClick }: { value: number | null; onClick?: () => void }) {
  const tag = <Tag tone={simTone(value)}>{value === null ? 'Could not check' : `${value}%${value > 30 ? ' ⚠' : ''}`}</Tag>;
  if (!onClick || value === null) return tag;
  return (
    <button type="button" className={wz.textButton} onClick={onClick} aria-label={`Similarity ${value}%: open matched sources`}>
      {tag}
    </button>
  );
}
const confTone = (v: number) => (v >= 80 ? 'ok' : v >= 50 ? 'warn' : 'bad');
const avg = (xs: number[]) => (xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : 0);
const sum = (xs: number[]) => xs.reduce((a, b) => a + (Number.isFinite(b) ? b : 0), 0);
const fmt = (n: number) => (Number.isFinite(n) ? String(Math.round(n * 10) / 10) : '—');

/** Highlight quoted phrases (“…”) from KAI's notes inside a response. */
function highlight(text: string, phrases: { text: string; bad?: boolean }[]): ReactNode {
  const hits = phrases
    .map((p) => ({ ...p, at: text.toLowerCase().indexOf(p.text.toLowerCase()) }))
    .filter((p) => p.text && p.at >= 0)
    .sort((a, b) => a.at - b.at);
  const out: ReactNode[] = [];
  let i = 0;
  hits.forEach((h, k) => {
    if (h.at < i) return;
    out.push(text.slice(i, h.at));
    out.push(
      <mark key={k} className={h.bad ? wz.markBad : wz.mark}>
        {text.slice(h.at, h.at + h.text.length)}
      </mark>,
    );
    i = h.at + h.text.length;
  });
  out.push(text.slice(i));
  return out;
}

const KIND_LABEL: Record<EvalQuestion['kind'], string> = { descriptive: 'Descriptive', numerical: 'Numerical', code: 'Code' };

/* ════════════════ Evaluate with KAI · 1 Answer key & rubric → 2 Review suggestions → 3 Release ════════════════ */

type Phase = 'key' | 'trace' | 'list' | 'compare' | 'release' | 'done';

export function EvaluateWizard({ open, onClose, course, assignment, subs, headerExtra }: { open: boolean; onClose: () => void; course: Course; assignment: Assignment; subs: SubmissionState[]; headerExtra?: ReactNode }) {
  if (!open) return null;
  return <EvaluateInner onClose={onClose} course={course} a={assignment} subs={subs} headerExtra={headerExtra} />;
}

function EvaluateInner({ onClose, course, a, subs, headerExtra }: { onClose: () => void; course: Course; a: Assignment; subs: SubmissionState[]; headerExtra?: ReactNode }) {
  const state = useCourseAssessments(course.id);
  const keyData = evaluationKeys[course.id]?.[a.id];
  const details = evaluationDetail[course.id]?.[a.id] ?? {};
  const paper = paperScripts[course.id]?.[a.id] ?? [];
  const approvedKey = state.evalKeys?.[a.id];
  const scansDone = !!state.scans?.[a.id];
  const reviews = state.reviews?.[a.id] ?? {};
  const second = !!state.secondReview?.[a.id];

  const [phase, setPhase] = useState<Phase>('key');
  const [key, setKey] = useState<EvalQuestion[]>(() => approvedKey ?? keyData?.empty ?? []);
  const [keyApproved, setKeyApproved] = useState(!!approvedKey);
  const [draftOpen, setDraftOpen] = useState(false);
  const [testsRun, setTestsRun] = useState<Record<string, 'running' | 'ok' | 'fail'>>(approvedKey ? Object.fromEntries(approvedKey.filter((q) => q.kind === 'code').map((q) => [q.id, 'ok'])) : {});
  const [scanOpen, setScanOpen] = useState(false);
  const [current, setCurrent] = useState<string | null>(null);
  const [simFor, setSimFor] = useState<string | null>(null);
  const [confirmRelease, setConfirmRelease] = useState(false);
  const [releasedCount, setReleasedCount] = useState(0);

  const max = sum(key.map((q) => q.marks));
  const lms = subs.filter((x) => !paper.includes(x.studentId));
  const scanned = subs.filter((x) => paper.includes(x.studentId));
  const inScope = scansDone ? subs : lms;
  const manualByScan = (id: string) => (details[id]?.scan?.legibility ?? 100) < 60;

  /* key validation */
  const keyErrors: string[] = [];
  key.forEach((q) => {
    if (!(q.marks > 0)) keyErrors.push(`${q.id}: marks must be more than 0.`);
    if (q.kind === 'descriptive' && (!q.model.trim() || !(q.concepts ?? []).some((c) => c.trim()))) keyErrors.push(`${q.id}: add a model answer and at least one key concept.`);
    if (q.kind === 'numerical' && (!Number.isFinite(q.expected) || q.expected === undefined)) keyErrors.push(`${q.id}: add the expected value.`);
    if (q.kind === 'code' && (!q.model.trim() || !(q.tests ?? []).some((c) => c.trim()))) keyErrors.push(`${q.id}: add a reference solution and test cases.`);
    if (q.kind === 'code' && testsRun[q.id] !== 'ok') keyErrors.push(`${q.id}: run the test cases on the reference solution.`);
  });

  const patchKey = (id: string, p: Partial<EvalQuestion>) => {
    setKey((l) => l.map((q) => (q.id === id ? { ...q, ...p } : q)));
    setKeyApproved(false);
    if (p.model !== undefined || p.tests !== undefined) setTestsRun((r) => ({ ...r, [id]: undefined as never }));
  };

  const runTests = (q: EvalQuestion) => {
    setTestsRun((r) => ({ ...r, [q.id]: 'running' }));
    window.setTimeout(() => setTestsRun((r) => ({ ...r, [q.id]: (q.tests ?? []).some((t) => t.includes('→')) && q.model.trim() ? 'ok' : 'fail' })), prefersReducedMotion() ? 0 : 900);
  };

  /* trace */
  const trace = [
    `Reading ${inScope.length} submissions (${lms.length} from the LMS${scansDone ? `, ${scanned.length} scanned` : ''})`,
    'Matching each answer to the key, concept by concept',
    `Checking numerical answers within ±${key.find((q) => q.kind === 'numerical')?.tolerance ?? 2}%`,
    `Running ${key.find((q) => q.kind === 'code')?.tests?.filter(Boolean).length ?? 0} test cases in the sandbox for each code answer`,
    'Checking similarity within the class, the 2025 batch and course material',
    'Ordering by confidence, lowest first',
  ];
  const at = useTrace(trace.length, phase === 'trace', () => setPhase('list'), 500);

  /* rows for review */
  const rows = useMemo(() => {
    return inScope
      .map((x) => {
        const d = details[x.studentId];
        const manual = manualByScan(x.studentId);
        const r = reviews[x.studentId];
        const suggested = manual ? key.map(() => NaN) : x.scores.slice(0, key.length);
        return { x, d, manual, r, suggested, conf: d ? avg(d.confidence) : 0 };
      })
      .sort((p, q) => Number(p.manual) - Number(q.manual) || p.conf - q.conf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inScope.length, reviews, key]);

  const reviewed = rows.filter((r) => r.r).length;
  const approved = rows.filter((r) => r.r && (r.r.state === 'approved' || r.r.state === 'edited'));
  const order = rows.map((r) => r.x.studentId);

  const startEvaluate = () => {
    setEvalKey(course.id, a.id, key);
    setPhase('trace');
  };

  const nextAfter = (id: string) => {
    const i = order.indexOf(id);
    const rest = [...order.slice(i + 1), ...order.slice(0, i)];
    return rest.find((sid) => !reviews[sid] && sid !== id && !rows.find((r) => r.x.studentId === sid)?.manual) ?? null;
  };

  const decide = (id: string, state: ReviewState, marks: number[], feedback: string) => {
    setReview(course.id, a.id, id, { state, marks, feedback });
    const next = nextAfter(id);
    if (next) setCurrent(next);
    else {
      setCurrent(null);
      setPhase('list');
    }
  };

  const doRelease = () => {
    const ids = new Set(approved.map((r) => r.x.studentId));
    const list = subs.map((x) => {
      if (!ids.has(x.studentId)) return x;
      const rv = reviews[x.studentId];
      return {
        ...x,
        scores: rv.marks,
        status: 'confirmed' as const,
        released: !second,
        flagReviewed: true,
        overall: rv.feedback || x.overall,
        edited: rv.state === 'edited' ? x.edited.map(() => true) : x.edited,
      };
    });
    setSubmissions(course.id, a.id, list);
    if (second) setSecondReview(course.id, a.id, true);
    else if (list.every((x) => x.released)) updateAssessment<Assignment>(course.id, a.id, { status: 'released' });
    setReleasedCount(ids.size);
    setConfirmRelease(false);
    setPhase('done');
  };

  const stepIndex = phase === 'key' || phase === 'trace' ? 0 : phase === 'list' || phase === 'compare' ? 1 : phase === 'release' ? 2 : 3;
  let body: ReactNode = null;
  let footer: ReactNode = null;

  if (phase === 'key') {
    body = (
      <>
        <div className={wz.grid3}>
          <div className={wz.section}>
            <span className="body-xs text-tertiary">Assignment</span>
            <span className="label-md text-primary">
              {a.label} · {a.topic}
            </span>
            <span className="body-xs text-secondary">
              Due {a.due.date.slice(8)} {['', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(a.due.date.slice(5, 7))]}, {a.due.time} · marked out of {max}
            </span>
          </div>
          <div className={wz.section}>
            <span className="body-xs text-tertiary">Answer key</span>
            <span className="label-md text-primary">{keyApproved ? 'Approved key for this assignment' : 'Key not approved yet'}</span>
            <span className="body-xs text-secondary">
              {key.length} questions · {max} marks · {keyErrors.length ? `${keyErrors.length} to fix` : 'ready'}
            </span>
          </div>
          <div className={wz.section}>
            <span className="body-xs text-tertiary">Submissions</span>
            <span className="label-md text-primary">{inScope.length} ready to evaluate</span>
            <span className="body-xs text-secondary">
              {lms.length} from the LMS · {scanned.length} on paper {scansDone ? '(scanned)' : '(not uploaded yet)'}
            </span>
          </div>
        </div>
        <div className={wz.grid3}>
          {key.map((q) => (
            <KeyCard key={q.id} q={q} onChange={(p) => patchKey(q.id, p)} tests={testsRun[q.id]} onRunTests={() => runTests(q)} />
          ))}
        </div>
        <div className={wz.row}>
          <span className="label-md text-primary">Submissions to evaluate</span>
          {lms.map((x) => (
            <Tag key={x.studentId} tone="ok">
              {x.name} · LMS
            </Tag>
          ))}
          {scanned.map((x) => (
            <Tag key={x.studentId} tone={scansDone ? (manualByScan(x.studentId) ? 'warn' : 'ok') : 'muted'}>
              {x.name} · {scansDone ? (manualByScan(x.studentId) ? 'manual queue' : 'scan') : 'paper, not uploaded'}
            </Tag>
          ))}
        </div>
        {scansDone && <ScanTable subs={scanned} details={details} />}
        <label className={wz.checkRow}>
          <Checkbox checked={second} onChange={() => setSecondReview(course.id, a.id, !second)} aria-label="Require second-evaluator review before release" />
          <span className="body-sm text-primary">Require second-evaluator review before release ({SECOND_EVALUATOR})</span>
        </label>
        {keyErrors.length > 0 && (
          <Note tone="warn">
            <strong>Before KAI can evaluate:</strong> {keyErrors.slice(0, 3).join(' ')}
            {keyErrors.length > 3 ? ` And ${keyErrors.length - 3} more.` : ''} Or use ✦ Draft answer key.
          </Note>
        )}
        {draftOpen && keyData && (
          <Dialog
            open
            onClose={() => setDraftOpen(false)}
            width={720}
            title="Draft answer key with KAI"
            description={`KAI drafts a key ${keyData.source}. It is used only after you approve it.`}
            footer={
              <>
                <Button onClick={() => setDraftOpen(false)}>Discard</Button>
                <Button
                  variant="primary"
                  icon="check"
                  onClick={() => {
                    setKey(keyData.draft);
                    setKeyApproved(true);
                    setTestsRun({});
                    setDraftOpen(false);
                  }}
                >
                  Approve key
                </Button>
              </>
            }
          >
            <table className={cx(wz.table, wz.kv)}>
              <tbody>
                {keyData.draft.map((q) => (
                  <tr key={q.id}>
                    <th scope="row">
                      {q.id} · {KIND_LABEL[q.kind]} ({q.marks})
                    </th>
                    <td>
                      {q.kind === 'descriptive' && `${q.model} Key concepts: ${(q.concepts ?? []).join('; ')}.`}
                      {q.kind === 'numerical' && `${q.model} (± ${q.tolerance}%). Steps: ${q.steps}.`}
                      {q.kind === 'code' && `Reference solution handles empty lists and rounds to 1 decimal. Tests: ${(q.tests ?? []).join(' · ')}.`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="body-xs text-tertiary">After approving, run the code test cases on the reference solution before evaluating.</p>
          </Dialog>
        )}
        {scanOpen && (
          <ScanUploadDialog
            subs={scanned}
            details={details}
            onClose={() => setScanOpen(false)}
            onDone={() => {
              setScansUploaded(course.id, a.id);
              setScanOpen(false);
            }}
          />
        )}
      </>
    );
    footer = (
      <>
        <span className="body-xs text-tertiary">{inScope.length} submissions ready</span>
        <span className={wz.grow} />
        <Button variant="ai" onClick={() => setDraftOpen(true)} disabled={!keyData}>
          Draft answer key
        </Button>
        <Button icon="upload" onClick={() => setScanOpen(true)} disabled={scansDone || scanned.length === 0} title={scansDone ? 'Scans already uploaded' : undefined}>
          {scansDone ? 'Scans uploaded' : 'Upload scanned scripts'}
        </Button>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" icon="sparkles" disabled={keyErrors.length > 0} title={keyErrors[0]} onClick={startEvaluate}>
          Evaluate with KAI
        </Button>
      </>
    );
  } else if (phase === 'trace') {
    body = <KaiWorking title="KAI is suggesting marks" steps={trace} current={at} source="Suggestions only · no mark is saved or released until you approve it" />;
    footer = (
      <>
        <span className={wz.grow} />
        <Button onClick={() => setPhase('key')}>Stop</Button>
      </>
    );
  } else if (phase === 'list') {
    body = (
      <>
        <p className="body-sm text-secondary">
          {a.label} · {a.topic} · lowest confidence first. Open each submission, compare it with the answer key, then approve, edit or reject the suggested marks. Names are hidden while you mark.
        </p>
        <table className={wz.table}>
          <thead>
            <tr>
              <th scope="col">Student</th>
              {key.map((q) => (
                <th key={q.id} scope="col">
                  {q.id}
                </th>
              ))}
              <th scope="col">Suggested /{max}</th>
              <th scope="col">Confidence</th>
              <th scope="col">Similarity</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="visually-hidden">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ x, d, manual, r, suggested, conf }) => {
              const marks = r ? r.marks : suggested;
              return (
                <tr key={x.studentId}>
                  <td>
                    <span className="label-md text-primary">{d?.anon ?? x.studentId}</span>
                    <br />
                    <span className="body-xs text-tertiary">{paper.includes(x.studentId) ? 'Scanned script' : 'LMS submission'}</span>
                  </td>
                  {key.map((q, i) => (
                    <td key={q.id} className={wz.numCell}>
                      {manual && !r ? '—' : `${fmt(marks[i])} / ${q.marks}`}
                    </td>
                  ))}
                  <td className={wz.numCell}>
                    <strong>{manual && !r ? '—' : fmt(sum(marks))}</strong>
                  </td>
                  <td>{manual ? <Tag>No suggestion</Tag> : <Tag tone={confTone(conf)}>{conf}%</Tag>}</td>
                  <td>
                    <SimilarityTag value={d?.similarity ?? null} onClick={() => setSimFor(x.studentId)} />
                  </td>
                  <td>
                    <ReviewTag state={r?.state} manual={manual} />
                  </td>
                  <td>
                    <Button size="sm" variant={!r ? 'primary' : 'secondary'} onClick={() => (setCurrent(x.studentId), setPhase('compare'))} aria-label={`${manual ? 'Mark' : 'Compare'} ${d?.anon ?? x.name}`}>
                      {manual && !r ? 'Mark manually' : r ? 'Open' : 'Compare'}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.some((r) => r.manual) && <Note tone="warn">Scripts the scan could not read go to your manual queue with no KAI suggestion. Mark them from the paper script.</Note>}
      </>
    );
    footer = (
      <>
        <Button onClick={() => setPhase('key')}>Back</Button>
        <span className={wz.grow} />
        <span className="body-xs text-secondary">
          {reviewed}/{rows.length} reviewed · nothing is released yet
        </span>
        <Button variant="primary" disabled={approved.length === 0} title={approved.length === 0 ? 'Approve at least one suggestion first' : undefined} onClick={() => setPhase('release')}>
          Continue to release
        </Button>
      </>
    );
  } else if (phase === 'compare' && current) {
    const row = rows.find((r) => r.x.studentId === current)!;
    body = (
      <CompareView
        key={current}
        row={row}
        keyQs={key}
        index={order.indexOf(current)}
        total={order.length}
        paper={paper.includes(current)}
        onBack={() => (setCurrent(null), setPhase('list'))}
        onSimilarity={() => setSimFor(current)}
        onDecide={(state, marks, feedback) => decide(current, state, marks, feedback)}
        onUndo={() => setReview(course.id, a.id, current, null)}
      />
    );
    footer = null;
  } else if (phase === 'release') {
    body = (
      <>
        <Note tone="ai">
          {a.label} · {a.topic}. Nothing has been released yet: only approved marks are released, and only when you confirm.
          {second ? ` Second-evaluator review is on: ${SECOND_EVALUATOR} checks these marks before students see them.` : ''}
        </Note>
        <table className={wz.table}>
          <thead>
            <tr>
              <th scope="col">Student</th>
              <th scope="col">Mark</th>
              <th scope="col">Feedback</th>
              <th scope="col">Release</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ x, d, r, manual }) => {
              const ok = r && (r.state === 'approved' || r.state === 'edited');
              return (
                <tr key={x.studentId}>
                  <td>
                    {x.name} <span className="text-tertiary">({d?.anon})</span>
                  </td>
                  <td className={wz.numCell}>{r && r.marks.every(Number.isFinite) ? `${fmt(sum(r.marks))} / ${max}` : '—'}</td>
                  <td className="body-sm">{r?.feedback || <span className="text-tertiary">—</span>}</td>
                  <td>
                    {ok ? (
                      <Tag tone="ok">{second ? 'Second review' : 'Gradebook'}</Tag>
                    ) : (
                      <Tag tone="warn">{r?.state === 'manual' || manual ? 'Manual queue' : r?.state === 'rejected' ? 'Rejected · mark it' : 'Not reviewed'}</Tag>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </>
    );
    footer = (
      <>
        <Button onClick={() => setPhase('list')}>Back</Button>
        <span className={wz.grow} />
        <span className="body-xs text-secondary">Only approved marks are included. The rest stay with you.</span>
        <Button variant="primary" icon="send" onClick={() => setConfirmRelease(true)}>
          {second ? `Send ${approved.length} ${approved.length === 1 ? 'mark' : 'marks'} to ${SECOND_EVALUATOR}` : `Release ${approved.length} approved mark${approved.length === 1 ? '' : 's'}`}
        </Button>
      </>
    );
  } else if (phase === 'done') {
    const left = rows.filter((r) => !(r.r && (r.r.state === 'approved' || r.r.state === 'edited')));
    body = (
      <SuccessState
        title={second ? `${releasedCount} ${releasedCount === 1 ? 'mark' : 'marks'} sent for second review` : `${releasedCount} mark${releasedCount === 1 ? '' : 's'} released`}
        body={
          (second
            ? `${SECOND_EVALUATOR} has them for review. Students see nothing until the second review is done.`
            : 'Students were notified in the LMS and can see their marks and feedback in the gradebook.') +
          (left.length ? ` ${left.length} still with you: ${left.map((r) => r.x.name).join(', ')}.` : '')
        }
      >
        <Button variant="primary" onClick={onClose}>
          Back to evaluation
        </Button>
      </SuccessState>
    );
  }

  return (
    <KaiWizard
      open
      onClose={onClose}
      title="Evaluate with KAI"
      headerExtra={headerExtra}
      context={`${a.label} · ${a.topic}`}
      badge={<Tag tone="warn">Sample data</Tag>}
      steps={['Answer key & rubric', 'Review suggestions', 'Release']}
      current={stepIndex}
      footer={footer}
      width={1120}
      rail={{
        source: `${course.code} submissions, your answer key and course material · sample data`,
        tiles: [
          { value: inScope.length, label: 'submissions in scope' },
          { value: key.length, label: `questions · ${fmt(max)} marks` },
          { value: `${reviewed} of ${rows.length}`, label: 'reviewed by you' },
          { value: approved.length, label: 'marks ready' },
        ],
        scope: [
          { label: 'Answer key', value: keyApproved ? 'Approved' : keyErrors.length ? `${keyErrors.length} to fix` : undefined },
          { label: 'Paper scripts', value: paper.length ? (scansDone ? `${scanned.length} scanned and read` : `${scanned.length} not uploaded`) : 'None' },
          { label: 'Release to', value: phase === 'release' || phase === 'done' ? (second ? SECOND_EVALUATOR : 'Students') : undefined },
        ],
        rules: [
          { tag: 'You decide', tone: 'ai', text: 'KAI suggests marks; you approve or edit every one' },
          { tag: 'Lowest first', tone: 'info', text: 'Low-confidence and hard-to-read scripts come first; unreadable ones are marked by hand' },
          { tag: 'Advisory', tone: 'warning', text: 'Similarity never changes a mark' },
          { tag: 'Always', text: 'Students see nothing until you release' },
        ],
        footnote: 'Released marks change only through a re-evaluation request.',
      }}
    >
      {body}
      {simFor && <SimilarityQuick courseId={course.id} assessmentId={a.id} studentId={simFor} anon={details[simFor]?.anon ?? ''} onClose={() => setSimFor(null)} />}
      {confirmRelease && (
        <Dialog
          open
          onClose={() => setConfirmRelease(false)}
          title={second ? `Send ${approved.length} ${approved.length === 1 ? 'mark' : 'marks'} to ${SECOND_EVALUATOR}?` : `Release ${approved.length} ${approved.length === 1 ? 'mark' : 'marks'} to students?`}
          description={
            second
              ? 'They review each mark and feedback. Students see nothing until the review is done.'
              : 'Students see their marks and feedback in the LMS gradebook and get a notification. Released marks can only change through a re-evaluation request.'
          }
          footer={
            <>
              <Button onClick={() => setConfirmRelease(false)}>Cancel</Button>
              <Button variant="primary" icon="send" onClick={doRelease}>
                {second ? 'Send for review' : `Release ${approved.length} ${approved.length === 1 ? 'mark' : 'marks'}`}
              </Button>
            </>
          }
        >
          <p className="body-sm text-primary">{approved.map((r) => `${r.x.name} (${fmt(sum(r.r!.marks))} / ${max})`).join(', ')}</p>
        </Dialog>
      )}
    </KaiWizard>
  );
}

function ReviewTag({ state, manual }: { state?: ReviewState; manual?: boolean }) {
  if (state === 'approved') return <Tag tone="ok">Approved</Tag>;
  if (state === 'edited') return <Tag tone="ok">Approved · edited</Tag>;
  if (state === 'rejected') return <Tag tone="bad">Rejected</Tag>;
  if (state === 'manual' || manual) return <Tag tone="warn">Manual queue</Tag>;
  return <Tag>To review</Tag>;
}

function KeyCard({ q, onChange, tests, onRunTests }: { q: EvalQuestion; onChange: (p: Partial<EvalQuestion>) => void; tests?: 'running' | 'ok' | 'fail'; onRunTests: () => void }) {
  return (
    <div className={wz.section}>
      <p className="label-md text-primary">
        {q.id} · {q.title}
      </p>
      <div className={wz.row}>
        <Tag tone="info">{KIND_LABEL[q.kind]}</Tag>
        <input className={wz.markInput} type="number" min={1} value={q.marks} onChange={(e) => onChange({ marks: Number(e.target.value) })} aria-label={`${q.id} marks`} />
        <span className="body-xs text-secondary">marks</span>
      </div>
      <Field label={q.kind === 'code' ? 'Reference solution' : 'Model answer'}>
        <textarea className={cx(wz.control, q.kind === 'code' && wz.mono)} rows={3} value={q.model} onChange={(e) => onChange({ model: e.target.value })} aria-label={`${q.id} ${q.kind === 'code' ? 'reference solution' : 'model answer'}`} />
      </Field>
      {q.kind === 'descriptive' && (
        <Field label="Key concepts (one per line; equal marks each)">
          <textarea className={wz.control} rows={4} value={(q.concepts ?? []).join('\n')} onChange={(e) => onChange({ concepts: e.target.value.split('\n') })} aria-label={`${q.id} key concepts`} />
        </Field>
      )}
      {q.kind === 'numerical' && (
        <>
          <div className={wz.grid2}>
            <Field label={`Expected value (${q.unit ?? ''})`}>
              <input
                className={wz.control}
                inputMode="decimal"
                value={q.expected ?? ''}
                onChange={(e) => onChange({ expected: e.target.value === '' ? undefined : Number(e.target.value) })}
                aria-label={`${q.id} expected value`}
              />
            </Field>
            <Field label="Tolerance (%)">
              <input className={wz.control} inputMode="decimal" value={q.tolerance ?? ''} onChange={(e) => onChange({ tolerance: Number(e.target.value) })} aria-label={`${q.id} tolerance`} />
            </Field>
          </div>
          <p className="body-xs text-tertiary">Within tolerance: full marks · within 25%: half marks · otherwise 0.</p>
          <Field label="Step marks and error carried forward">
            <input className={wz.control} value={q.steps ?? ''} onChange={(e) => onChange({ steps: e.target.value })} placeholder="e.g. method 1 · substitution 1 · final value 2" aria-label={`${q.id} step marks`} />
          </Field>
        </>
      )}
      {q.kind === 'code' && (
        <>
          <Field label="Test cases (one per line: call → expected)">
            <textarea className={cx(wz.control, wz.mono)} rows={3} value={(q.tests ?? []).join('\n')} onChange={(e) => onChange({ tests: e.target.value.split('\n') })} aria-label={`${q.id} test cases`} />
          </Field>
          <p className="body-xs text-tertiary">Test cases run in an isolated sandbox: no internet and no LMS access.</p>
          <div className={wz.row}>
            <Button size="sm" icon="play" onClick={onRunTests} disabled={tests === 'running'}>
              {tests === 'running' ? 'Running…' : 'Run test cases'}
            </Button>
            {tests === 'ok' && <Tag tone="ok">{(q.tests ?? []).filter(Boolean).length} of {(q.tests ?? []).filter(Boolean).length} pass on the reference</Tag>}
            {tests === 'fail' && <Tag tone="bad">Tests could not run: write each as “call → expected”</Tag>}
          </div>
        </>
      )}
    </div>
  );
}

function ScanTable({ subs, details }: { subs: SubmissionState[]; details: Record<string, EvalDetail> }) {
  return (
    <table className={wz.table} aria-label="Scanned scripts">
      <thead>
        <tr>
          <th scope="col">Scanned script</th>
          <th scope="col">Pages</th>
          <th scope="col">Legibility</th>
          <th scope="col">What happens</th>
        </tr>
      </thead>
      <tbody>
        {subs.map((x) => {
          const sc = details[x.studentId]?.scan;
          const bad = (sc?.legibility ?? 100) < 60;
          return (
            <tr key={x.studentId}>
              <td>
                {x.name} · {sc?.file}
              </td>
              <td className={wz.numCell}>{sc?.pages}</td>
              <td>
                <Tag tone={bad ? 'bad' : 'ok'}>{sc?.legibility}%</Tag> <span className="body-xs text-tertiary">{sc?.note}</span>
              </td>
              <td>{bad ? <Tag tone="warn">Unreadable → manual queue, no KAI suggestion</Tag> : <Tag tone="ok">Legible → KAI suggests marks</Tag>}</td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function ScanUploadDialog({ subs, details, onClose, onDone }: { subs: SubmissionState[]; details: Record<string, EvalDetail>; onClose: () => void; onDone: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<string[]>([]);
  const [reading, setReading] = useState(false);
  const [read, setRead] = useState(false);
  const steps = [`Reading ${files.length || subs.length} scans`, 'Checking legibility page by page', 'Sending unreadable pages to your manual queue'];
  const at = useTrace(steps.length, reading, () => (setReading(false), setRead(true)), 500);
  return (
    <Dialog
      open
      onClose={onClose}
      width={680}
      title="Upload scanned scripts"
      description={`Paper scripts for ${subs.map((x) => x.name).join(' and ')}. Unreadable pages never get a KAI suggestion; you mark them.`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={!read} title={!read ? 'Add the scans first' : undefined} onClick={onDone}>
            Add to evaluation
          </Button>
        </>
      }
    >
      <div className={wz.stack}>
        {!reading && !read && (
          <div className={wz.row}>
            <Button icon="upload" onClick={() => input.current?.click()}>
              Choose PDF or image files
            </Button>
            <Button onClick={() => (setFiles(subs.map((x) => details[x.studentId]?.scan?.file ?? '')), setReading(true))}>Use the scans from the exam office ({subs.length})</Button>
            <input
              ref={input}
              className={wz.visuallyHiddenFile}
              type="file"
              multiple
              accept=".pdf,.jpg,.jpeg,.png"
              aria-label="Choose scanned scripts"
              onChange={(e) => {
                const f = [...(e.target.files ?? [])].map((x) => x.name);
                if (f.length) {
                  setFiles(f);
                  setReading(true);
                }
                e.target.value = '';
              }}
            />
          </div>
        )}
        {reading && <KaiWorking steps={steps} current={at} source="Scans are read inside the LMS; nothing leaves it" />}
        {read && <ScanTable subs={subs} details={details} />}
      </div>
    </Dialog>
  );
}

function CompareView({
  row,
  keyQs,
  index,
  total,
  paper,
  onBack,
  onSimilarity,
  onDecide,
  onUndo,
}: {
  row: { x: SubmissionState; d?: EvalDetail; manual: boolean; r?: { state: ReviewState; marks: number[]; feedback: string }; suggested: number[] };
  keyQs: EvalQuestion[];
  index: number;
  total: number;
  paper: boolean;
  onBack: () => void;
  onSimilarity: () => void;
  onDecide: (state: ReviewState, marks: number[], feedback: string) => void;
  onUndo: () => void;
}) {
  const { d, manual, r, suggested } = row;
  const [marks, setMarks] = useState<number[]>(r?.marks ?? suggested);
  const [feedback, setFeedback] = useState(r?.feedback ?? d?.feedback ?? '');
  const max = sum(keyQs.map((q) => q.marks));
  const bad = marks.map((m, i) => !(Number.isFinite(m) && m >= 0 && m <= keyQs[i].marks && Math.round(m * 2) === m * 2));
  const anyBad = bad.some(Boolean);
  const changed = marks.some((m, i) => m !== suggested[i]);
  const total2 = sum(marks);
  const quotes = (note: string) => [...note.matchAll(/“([^”]+)”/g)].map((m) => m[1]);
  return (
    <div className={wz.stack}>
      <div className={wz.row}>
        <Button size="sm" icon="chevron-left" onClick={onBack}>
          All submissions
        </Button>
        <span className="heading-sm text-primary">{d?.anon}</span>
        <Tag>{paper ? 'Scanned script' : 'LMS submission'} · name hidden while marking</Tag>
        {d && <SimilarityTag value={d.similarity} onClick={onSimilarity} />}
        <span className={wz.grow} />
        <span className="body-sm text-primary">
          Suggested <strong>{manual ? '—' : fmt(sum(suggested))}</strong> · Your total <strong>{anyBad ? '—' : fmt(total2)}</strong> / {max}
        </span>
        <ReviewTag state={r?.state} manual={manual} />
      </div>
      {manual ? (
        <Note tone="warn">The scan of this script is unreadable ({d?.scan?.note}). KAI made no suggestion: enter marks from the paper script.</Note>
      ) : (
        <Note tone="warn">Prototype: the text below stands in for the extracted file contents (no file store or text extraction is connected).</Note>
      )}
      {keyQs.map((q, i) => {
        const conf = d?.confidence[i] ?? 0;
        const phrases =
          i === 0
            ? (d?.checks ?? []).flatMap((c) => quotes(c.note).map((t) => ({ text: t, bad: c.state === 'wrong' })))
            : i === 1
              ? [{ text: String(d?.responses[1] ?? '').match(/[\d.]+ ?ms/)?.[0] ?? '' }]
              : [];
        return (
          <div key={q.id} className={wz.section}>
            <div className={wz.sectionHead}>
              <span className="label-md text-primary">
                {q.id} · {q.title}
              </span>
              <span className={wz.grow} />
              {!manual && <Tag tone={confTone(conf)}>Confidence {conf}%</Tag>}
              <label className={wz.checkRow}>
                <span className="body-sm text-secondary">Mark</span>
                <input
                  className={cx(wz.markInput, bad[i] && wz.controlInvalid)}
                  type="number"
                  step={0.5}
                  min={0}
                  max={q.marks}
                  value={Number.isFinite(marks[i]) ? marks[i] : ''}
                  onChange={(e) => setMarks((m) => m.map((v, k) => (k === i ? (e.target.value === '' ? NaN : Number(e.target.value)) : v)))}
                  aria-label={`${q.id} mark out of ${q.marks}`}
                  aria-invalid={bad[i] || undefined}
                />
                <span className="body-sm text-secondary">/ {q.marks}</span>
              </label>
              {!manual && <span className="body-xs text-tertiary">suggested {fmt(suggested[i])}</span>}
            </div>
            {bad[i] && <span className="body-xs text-danger">Enter 0 to {q.marks} in steps of 0.5</span>}
            <div className={wz.panes}>
              <div className={wz.pane}>
                <span className="body-xs text-tertiary">Answer key</span>
                <span className={cx('body-sm text-primary', q.kind === 'code' && wz.mono)}>{q.model}</span>
              </div>
              <div className={wz.pane}>
                <span className="body-xs text-tertiary">Student response</span>
                <span className={cx('body-sm text-primary', q.kind === 'code' && wz.mono)}>{manual ? 'See the paper script.' : highlight(d?.responses[i] ?? '', phrases)}</span>
              </div>
            </div>
            {!manual && i === 0 && d && (
              <ul className={wz.checklist} aria-label="Key concepts">
                {d.checks.map((c) => (
                  <li key={c.concept} className="body-sm">
                    <span className={cx(wz.dot, wz[`dot_${c.state}`])} aria-hidden="true" />
                    <strong>{c.concept}</strong>
                    <span className="body-xs text-tertiary">
                      {c.state === 'match' ? 'Covered' : c.state === 'partial' ? 'Partly covered' : c.state === 'wrong' ? 'Incorrect' : 'Missing'} · {c.note}
                    </span>
                  </li>
                ))}
                <li className="body-xs text-tertiary">
                  {d.checks.filter((c) => c.state === 'match').length} of {d.checks.length} key concepts matched, {d.checks.filter((c) => c.state === 'partial').length} partly,{' '}
                  {d.checks.filter((c) => c.state === 'wrong').length} incorrect
                </li>
              </ul>
            )}
            {!manual && i === 1 && d && <p className="body-xs text-secondary">{d.numeric}</p>}
            {!manual && i === 2 && d && (
              <ul className={wz.checklist} aria-label="Test results">
                {d.tests.map((t) => (
                  <li key={t.name} className="body-sm">
                    <span className={cx(wz.dot, t.pass ? wz.dot_match : wz.dot_wrong)} aria-hidden="true" />
                    <span className={wz.mono}>{t.name}</span>
                    <span className="body-xs text-tertiary">{t.pass ? 'Pass' : 'Fail'}</span>
                  </li>
                ))}
                <li className="body-xs text-tertiary">Ran in the sandbox · {d.tests.filter((t) => t.pass).length} of {d.tests.length} pass</li>
              </ul>
            )}
          </div>
        );
      })}
      <Field label="Feedback to the student (✦ KAI draft, edit freely)">
        <textarea className={wz.control} rows={3} value={feedback} onChange={(e) => setFeedback(e.target.value)} aria-label="Feedback to the student" />
      </Field>
      <div className={wz.row}>
        <Button onClick={onBack}>Back to list</Button>
        {r && (
          <Button size="sm" onClick={onUndo}>
            Undo decision
          </Button>
        )}
        <span className={wz.grow} />
        <span className="body-xs text-tertiary">
          {index + 1} of {total}
        </span>
        <Button onClick={() => onDecide('manual', marks, feedback)}>Send for manual review</Button>
        {!manual && <Button onClick={() => onDecide('rejected', keyQs.map(() => NaN), feedback)}>Reject suggestion</Button>}
        <Button variant="primary" icon="check" disabled={anyBad} title={anyBad ? 'Fix the marks first' : undefined} onClick={() => onDecide(changed || manual ? 'edited' : 'approved', marks, feedback)}>
          {anyBad ? 'Approve' : `Approve ${fmt(total2)} / ${max}`}
        </Button>
      </div>
    </div>
  );
}

/** Small similarity breakdown opened from a review row. Advisory: it never changes the suggested marks. */
function SimilarityQuick({ courseId, assessmentId, studentId, anon, onClose }: { courseId: string; assessmentId: string; studentId: string; anon: string; onClose: () => void }) {
  const row = similarityRows[courseId]?.[assessmentId]?.find((r) => r.studentId === studentId);
  const d = evaluationDetail[courseId]?.[assessmentId]?.[studentId];
  return (
    <Dialog open onClose={onClose} width={760} title={`Similarity · ${anon}`} description="Green below 15% · amber 15–30% · red above 30%. Quotations, references and template text are excluded." footer={<Button variant="primary" onClick={onClose}>Back to marking</Button>}>
      <div className={wz.stack}>
        <div className={wz.row}>
          <SimilarityTag value={d?.similarity ?? null} />
          <span className="body-xs text-tertiary">Sample data · no similarity service is connected</span>
        </div>
        {row && row.sources.length ? (
          <table className={wz.table}>
            <thead>
              <tr>
                <th scope="col">Matched source</th>
                <th scope="col">Share</th>
                <th scope="col">Matched passage</th>
              </tr>
            </thead>
            <tbody>
              {row.sources.map((s) => (
                <tr key={s.source}>
                  <td>{s.source}</td>
                  <td className={wz.numCell}>{s.share}%</td>
                  <td>{s.passage}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="body-sm text-secondary">No matched sources above the short-match threshold.</p>
        )}
        <p className="body-xs text-secondary">
          AI-writing indicator: {row?.aiIndicator ?? 'low'} (advisory, not conclusive). Similarity never changes the suggested marks; you decide.
        </p>
      </div>
    </Dialog>
  );
}

/* ════════════════ Similarity review (advisory) ════════════════ */

const EXCL = [
  { id: 'quote', label: 'Exclude quotations' },
  { id: 'reference', label: 'Exclude references' },
  { id: 'template', label: 'Exclude template text' },
  { id: 'short', label: 'Exclude short matches (< 8 words)' },
] as const;
type ExclId = (typeof EXCL)[number]['id'];

const DECISION_LABEL: Record<IntegrityDecision, string> = { none: 'No action', discuss: 'Discuss with the student', refer: 'Refer to the academic integrity committee' };

export function SimilarityReview({ open, onClose, course, assignment, subs }: { open: boolean; onClose: () => void; course: Course; assignment: Assignment; subs: SubmissionState[] }) {
  const state = useCourseAssessments(course.id);
  const rows = similarityRows[course.id]?.[assignment.id] ?? [];
  const decisions = state.integrity?.[`sim:${assignment.id}`] ?? {};
  const [enabled, setEnabled] = useState(true);
  const [current, setCurrent] = useState<string | null>(null);
  const [excl, setExcl] = useState<Record<ExclId, boolean>>({ quote: true, reference: true, template: true, short: false });
  const [resub, setResub] = useState<Record<string, boolean>>({});
  const [resubFor, setResubFor] = useState<SimilarityRow | null>(null);
  const [resubText, setResubText] = useState('');
  const [saved, setSaved] = useState<string | null>(null);
  const nameOf = (id: string) => subs.find((x) => x.studentId === id)?.name ?? id;
  const pct = (r: SimilarityRow) => r.sources.filter((s) => !(s.kind in excl && excl[s.kind as ExclId])).reduce((a, s) => a + s.share, 0);

  const download = () => {
    const csv = [['Student', 'File', 'Extraction', 'Similarity %', 'AI-writing indicator (advisory)', 'Decision'], ...rows.map((r) => [nameOf(r.studentId), r.file, r.extraction, r.extraction === 'ok' ? String(pct(r)) : 'could not check', r.aiIndicator, DECISION_LABEL[decisions[r.studentId] ?? 'none']])]
      .map((l) => l.map((c) => `"${c}"`).join(','))
      .join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    const el = document.createElement('a');
    el.href = url;
    el.download = `${course.code}-${assignment.label.replace(/\s+/g, '')}-similarity.csv`;
    el.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setSaved('Similarity report downloaded (advisory · sample data)');
  };

  if (!open) return null;
  const cur = rows.find((r) => r.studentId === current);
  return (
    <KaiWizard
      open
      onClose={onClose}
      icon="filter"
      title="Similarity review"
      context={`${assignment.label} · ${assignment.topic}`}
      badge={<Tag tone="warn">Sample data</Tag>}
      headerExtra={
        <Button size="sm" icon="download" onClick={download}>
          Similarity report
        </Button>
      }
      width={1080}
      rail={{
        source: 'This class, the 2025 batch and course material · sample comparisons',
        tiles: [
          { value: rows.length, label: 'submissions' },
          { value: rows.filter((r) => r.extraction === 'ok' && pct(r) > 30).length, label: 'over 30%' },
          { value: rows.filter((r) => r.extraction !== 'ok').length, label: 'could not check' },
          { value: Object.values(decisions).filter((d) => d && d !== 'none').length, label: 'decisions recorded' },
        ],
        scope: [
          { label: 'Checking', value: enabled ? 'On for this assignment' : 'Off' },
          { label: 'Excluded', value: EXCL.filter((x) => excl[x.id]).map((x) => x.label.replace('Exclude ', '')).join(', ') || 'Nothing' },
        ],
        rules: [
          { tag: 'Advisory', tone: 'warning', text: 'Similarity never changes a grade' },
          { tag: 'Sources', tone: 'info', text: 'Internet sources only when the institution licenses them' },
          { tag: 'Not proof', tone: 'neutral', text: 'The AI-writing indicator is advisory, not conclusive' },
          { tag: 'Always', text: 'Nothing is sent to a student until you confirm' },
        ],
      }}
    >
      <Note tone="warn">
        <strong>Advisory only.</strong> No similarity service is connected; matches below are sample comparisons with this class, the 2025 batch and course material. Internet sources are checked only when the institution
        licenses them. Similarity never changes a grade.
      </Note>
      {saved && <Note tone="ok">{saved}</Note>}
      <div className={wz.row}>
        <label className={wz.checkRow}>
          <Checkbox checked={enabled} onChange={() => setEnabled((v) => !v)} aria-label="Similarity checking enabled for this assignment" />
          <span className="body-sm text-primary">Similarity checking enabled for this assignment</span>
        </label>
        <label className={wz.checkRow}>
          <Checkbox checked={false} disabled aria-label="Also check internet and published sources" />
          <span className="body-sm text-tertiary">Also check internet and published sources (needs the institution’s licence)</span>
        </label>
      </div>
      {!enabled ? (
        <Note tone="info">Similarity checking is off for this assignment. Turn it on to see matches; nothing is checked while it is off.</Note>
      ) : !cur ? (
        <>
          <table className={wz.table}>
            <thead>
              <tr>
                <th scope="col">Submission</th>
                <th scope="col">File</th>
                <th scope="col">Extraction</th>
                <th scope="col">Similarity</th>
                <th scope="col">Decision</th>
                <th scope="col">
                  <span className="visually-hidden">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.studentId}>
                  <td>
                    <span className="label-md text-primary">{nameOf(r.studentId)}</span>
                    <br />
                    <span className="body-xs text-tertiary">{r.studentId.toUpperCase()} · before the due date</span>
                  </td>
                  <td>{r.file}</td>
                  <td>{r.extraction === 'ok' ? <Tag tone="ok">Text extracted</Tag> : <Tag>Failed</Tag>}</td>
                  <td>{r.extraction === 'ok' ? <SimilarityTag value={pct(r)} /> : <Tag>Could not check</Tag>}</td>
                  <td className="body-sm">{decisions[r.studentId] ? DECISION_LABEL[decisions[r.studentId]] : '—'}</td>
                  <td>
                    {r.extraction === 'ok' ? (
                      <Button size="sm" onClick={() => (setCurrent(r.studentId), setSaved(null))} aria-label={`Compare ${nameOf(r.studentId)}`}>
                        Compare
                      </Button>
                    ) : resub[r.studentId] ? (
                      <Tag tone="info">Resubmission requested</Tag>
                    ) : (
                      <Button
                        size="sm"
                        onClick={() => {
                          setResubFor(r);
                          setResubText(
                            `Hi ${nameOf(r.studentId).split(' ')[0]}, the file you submitted for ${assignment.label} (${r.file}) could not be read: ${r.failNote?.toLowerCase()} Please upload a clearer copy by Friday 23:59. Your submission time stays as it was. Dr. Mallika K`,
                          );
                        }}
                      >
                        Request resubmission
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="body-xs text-tertiary">Bands: green below 15%, amber 15–30%, red above 30%. Default exclusions: quotations, references and the assignment template.</p>
          {resubFor && (
            <Dialog
              open
              onClose={() => setResubFor(null)}
              title={`Request a resubmission from ${nameOf(resubFor.studentId)}?`}
              description="✦ Drafted by KAI. It goes to the student’s LMS inbox only when you click Send request."
              footer={
                <>
                  <Button onClick={() => setResubFor(null)}>Cancel</Button>
                  <Button
                    variant="primary"
                    icon="send"
                    disabled={!resubText.trim()}
                    onClick={() => {
                      setResub((m) => ({ ...m, [resubFor.studentId]: true }));
                      setSaved(`Resubmission request sent to ${nameOf(resubFor.studentId)}. Their mark is unchanged.`);
                      setResubFor(null);
                    }}
                  >
                    Send request
                  </Button>
                </>
              }
            >
              <textarea className={wz.control} rows={5} value={resubText} onChange={(e) => setResubText(e.target.value)} aria-label="Resubmission message" />
            </Dialog>
          )}
        </>
      ) : (
        <SimilarityCompare
          row={cur}
          name={nameOf(cur.studentId)}
          pct={pct(cur)}
          excl={excl}
          setExcl={setExcl}
          decision={decisions[cur.studentId]}
          onBack={() => setCurrent(null)}
          onDecide={(d) => {
            setIntegrity(course.id, `sim:${assignment.id}`, cur.studentId, d);
            setSaved(`Decision recorded for ${nameOf(cur.studentId)}: ${DECISION_LABEL[d]}. The grade is unchanged.`);
            setCurrent(null);
          }}
        />
      )}
    </KaiWizard>
  );
}

function SimilarityCompare({
  row,
  name,
  pct,
  excl,
  setExcl,
  decision,
  onBack,
  onDecide,
}: {
  row: SimilarityRow;
  name: string;
  pct: number;
  excl: Record<ExclId, boolean>;
  setExcl: (f: (e: Record<ExclId, boolean>) => Record<ExclId, boolean>) => void;
  decision?: IntegrityDecision;
  onBack: () => void;
  onDecide: (d: IntegrityDecision) => void;
}) {
  const [d, setD] = useState<IntegrityDecision>(decision ?? 'none');
  const kindOf = (src?: string) => row.sources.find((s) => s.source === src)?.kind;
  const isExcl = (src?: string) => {
    const k = kindOf(src);
    return !!k && k in excl && excl[k as ExclId];
  };
  return (
    <div className={wz.stack}>
      <div className={wz.row}>
        <Button size="sm" icon="chevron-left" onClick={onBack}>
          All submissions
        </Button>
        <span className="heading-sm text-primary">{name}</span>
        <span className="body-xs text-tertiary">{row.file}</span>
        <span className={wz.grow} />
        <span className="body-sm text-primary">Similarity</span>
        <SimilarityTag value={pct} />
      </div>
      <div className={wz.chips} role="group" aria-label="Exclusions">
        {EXCL.map((e) => (
          <label key={e.id} className={cx('label-sm', wz.chip)}>
            <Checkbox checked={excl[e.id]} onChange={() => setExcl((m) => ({ ...m, [e.id]: !m[e.id] }))} aria-label={e.label} />
            {e.label}
          </label>
        ))}
      </div>
      <div className={wz.panes}>
        <div className={wz.section}>
          <span className="label-md text-primary">Submission (extracted text)</span>
          {row.highlights.map((h, i) => (
            <p key={i} className="body-sm text-primary">
              … <span className={isExcl(h.source) ? wz.excluded : wz.markBad}>{h.text}</span> …
            </p>
          ))}
        </div>
        <div className={wz.section}>
          <span className="label-md text-primary">Matched sources</span>
          {row.sources.map((s) => {
            const ex = s.kind in excl && excl[s.kind as ExclId];
            return (
              <div key={s.source}>
                <p className="body-sm text-primary">
                  <strong>{s.source}</strong> · {s.share}% {ex && <span className="text-tertiary">(excluded)</span>}
                </p>
                <p className="body-xs text-tertiary">{s.passage}</p>
              </div>
            );
          })}
        </div>
      </div>
      <Note tone={row.aiIndicator === 'low' ? 'info' : 'warn'}>
        <strong>AI-writing indicator: {row.aiIndicator}</strong> (advisory, not conclusive). It is a reason to talk with the student, never evidence on its own.
      </Note>
      <div className={wz.section}>
        <RadioGroup<IntegrityDecision>
          label="Decision"
          value={d}
          onChange={setD}
          options={[
            { value: 'none', label: 'No action', description: 'Matches are expected (course material, quotations).' },
            { value: 'discuss', label: 'Discuss with the student', description: 'KAI can draft a neutral message for you to send.' },
            { value: 'refer', label: 'Refer to the academic integrity committee', description: 'Follows the institution’s process. You add the evidence.' },
          ]}
        />
        <p className="body-xs text-tertiary">Your decision is recorded for this check only. Similarity never changes a grade.</p>
        <div className={wz.row}>
          <Button variant="primary" icon="check" onClick={() => onDecide(d)}>
            Save decision
          </Button>
          <Button onClick={onBack}>Cancel</Button>
        </div>
      </div>
    </div>
  );
}

/* ════════════════ Copy check between students ════════════════ */

export function CopyCheck({ open, onClose, course, assignment, subs }: { open: boolean; onClose: () => void; course: Course; assignment: Assignment; subs: SubmissionState[] }) {
  const state = useCourseAssessments(course.id);
  const pairs = copyPairs[course.id]?.[assignment.id] ?? [];
  const decisions = state.integrity?.[`copy:${assignment.id}`] ?? {};
  const [current, setCurrent] = useState<number | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [running, setRunning] = useState(true);
  const steps = [`Comparing ${subs.length} submissions pair by pair (${(subs.length * (subs.length - 1)) / 2} pairs)`, 'Ignoring the starter code and the assignment template', 'Ranking pairs by match'];
  const at = useTrace(steps.length, open && running, () => setRunning(false), 450);
  const nameOf = (id: string) => subs.find((x) => x.studentId === id)?.name ?? id;
  if (!open) return null;
  const p = current === null ? null : pairs[current];
  const pid = (i: number) => `${pairs[i].a}|${pairs[i].b}`;
  return (
    <KaiWizard
      open
      onClose={onClose}
      icon="copy"
      title="Copy check between students"
      context={`${assignment.label} · ${assignment.topic}`}
      badge={<Tag tone="ai">Sample output</Tag>}
      width={980}
      rail={{
        source: `${subs.length} submissions for ${assignment.label} · starter code and template ignored`,
        tiles: [
          { value: (subs.length * (subs.length - 1)) / 2, label: 'pairs compared' },
          { value: pairs.length, label: 'pairs at 5% or more' },
          { value: pairs.filter((x) => x.match > 30).length, label: 'over 30%' },
          { value: Object.values(decisions).filter((d) => d && d !== 'none').length, label: 'decisions recorded' },
        ],
        rules: [
          { tag: 'Advisory', tone: 'warning', text: 'A match never changes a mark' },
          { tag: 'Ignored', tone: 'info', text: 'Starter code and the assignment template are left out' },
          { tag: 'You decide', tone: 'ai', text: 'Discuss or refer is your decision; KAI only ranks pairs' },
        ],
      }}
    >
      <p className="body-sm text-secondary">
        Green under 15%, amber 15–30%, red over 30%. A match never changes a mark. <Tag tone="warn">To confirm: similarity engine and licensed sources</Tag>
      </p>
      {saved && <Note tone="ok">{saved}</Note>}
      {running ? (
        <KaiWorking title="KAI is comparing submissions" steps={steps} current={at} />
      ) : !p ? (
        <table className={wz.table}>
          <thead>
            <tr>
              <th scope="col">Students</th>
              <th scope="col">Match</th>
              <th scope="col">What matches</th>
              <th scope="col">Decision</th>
              <th scope="col">
                <span className="visually-hidden">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {pairs.map((pr, i) => (
              <tr key={pid(i)}>
                <td>
                  <strong>{nameOf(pr.a)}</strong> and <strong>{nameOf(pr.b)}</strong>
                </td>
                <td>
                  <SimilarityTag value={pr.match} />
                </td>
                <td className="body-sm">{pr.what}</td>
                <td className="body-sm">{decisions[pid(i)] ? (decisions[pid(i)] === 'none' ? 'Not a concern' : 'Discuss with both') : '—'}</td>
                <td>
                  <Button size="sm" onClick={() => (setCurrent(i), setSaved(null))} aria-label={`Compare ${nameOf(pr.a)} and ${nameOf(pr.b)}`}>
                    Compare
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className={wz.stack}>
          <div className={wz.row}>
            <Button size="sm" icon="chevron-left" onClick={() => setCurrent(null)}>
              All pairs
            </Button>
            <span className="heading-sm text-primary">
              {nameOf(p.a)} and {nameOf(p.b)}
            </span>
            <SimilarityTag value={p.match} />
          </div>
          {p.passages.map((ps, i) => (
            <div key={i} className={wz.panes}>
              <div className={wz.pane}>
                <span className="body-xs text-tertiary">{nameOf(p.a)}</span>
                <span className={cx('body-sm text-primary', /def |return/.test(ps.a) && wz.mono)}>
                  <mark className={wz.markBad}>{ps.a}</mark>
                </span>
              </div>
              <div className={wz.pane}>
                <span className="body-xs text-tertiary">{nameOf(p.b)}</span>
                <span className={cx('body-sm text-primary', /def |return/.test(ps.b) && wz.mono)}>
                  <mark className={wz.markBad}>{ps.b}</mark>
                </span>
              </div>
            </div>
          ))}
          <p className="body-xs text-tertiary">{p.what} Matches can come from working together on allowed parts; talk to both students before deciding anything.</p>
          <div className={wz.row}>
            {(['none', 'discuss'] as const).map((dc) => (
              <Button
                key={dc}
                variant={dc === 'discuss' ? 'primary' : 'secondary'}
                onClick={() => {
                  setIntegrity(course.id, `copy:${assignment.id}`, pid(current!), dc);
                  setSaved(`${nameOf(p.a)} and ${nameOf(p.b)}: ${dc === 'none' ? 'not a concern' : 'marked to discuss with both'}. Marks are unchanged.`);
                  setCurrent(null);
                }}
              >
                {dc === 'none' ? 'Not a concern' : 'Discuss with both'}
              </Button>
            ))}
          </div>
        </div>
      )}
      {!running && (
        <Fragment>
          <span className="body-xs text-tertiary">Pairs under 5% are hidden. Nothing here is shown to students.</span>
        </Fragment>
      )}
    </KaiWizard>
  );
}
