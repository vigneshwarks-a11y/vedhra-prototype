import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { RefreshIcon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/Button';
import { Alert, Card, KaiBusy, KaiNote, StatStrip } from '@/components/composites';
import { Dialog, EmptyState, SidePanel, Toast } from '@/components/controls';
import { Badge, type BadgeTone } from '@/components/primitives';
import { useKaiLauncher } from '@/layout/KaiContext';
import type { Course } from '@/data/courses.sample';
import { draftFeedback, sampleSubmissions, type Assignment, type FeedbackTone } from '@/data/courseAssessments.sample';
import { CopyCheck, SimilarityReview } from './kaiBuilders/EvaluateKai';
import { EvaluateKai } from './kaiBuilders/EvaluateChat';
import { cx, wz } from './kaiBuilders/KaiWizard';
import { KaiBuilder, type BuilderAnswers } from '@/components/kai/KaiBuilder';
import {
  listWords,
  rubricTotal,
  setSubmissions,
  submissionTotal,
  updateAssessment,
  updateSubmission,
  useCourseAssessments,
  type SubmissionState,
} from './assessmentStore';
import { coursePath, CourseNotFound, CourseShell, findCourse } from './CourseShell';
import s from './EvaluateAssessment.module.css';

type ToastState = { message: string; tone?: 'success' | 'neutral'; undo?: () => void };

/** F02.10 Course · Evaluate with KAI (Figma 113:16321). Route /courses/:courseId/assessments/:assessmentId/evaluate */
export function EvaluateAssessment() {
  const { courseId, assessmentId } = useParams();
  const course = findCourse(courseId);
  if (!course) return <CourseNotFound />;
  return <EvaluatePage key={assessmentId} course={course} assessmentId={assessmentId ?? ''} />;
}

function rowStatus(x: SubmissionState): { label: string; tone: BadgeTone } {
  if (x.released) return { label: 'Released', tone: 'info' };
  if (x.status === 'confirmed') return { label: 'Confirmed', tone: 'success' };
  if (x.status === 'flagged' && !x.flagReviewed) return { label: 'Flagged', tone: 'warning' };
  return { label: '✦ Draft', tone: 'ai' };
}

/** Whole or half marks (Evaluate with KAI allows steps of 0.5) */
const scoreValid = (v: number, max: number) => Number.isFinite(v) && v >= 0 && v <= max && Math.round(v * 2) === v * 2;

function EvaluatePage({ course, assessmentId }: { course: Course; assessmentId: string }) {
  const { items, submissions } = useCourseAssessments(course.id);
  const a = items.find((i) => i.id === assessmentId);
  const subs = submissions[assessmentId] ?? [];
  const [selectedId, setSelectedId] = useState(subs[0]?.studentId ?? '');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [releaseOpen, setReleaseOpen] = useState(false);
  const [submissionOpen, setSubmissionOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  // ?flow=evaluate|similarity|copy (from the Assignment tab's row actions) opens that KAI window straight away
  const [params] = useSearchParams();
  const [flow, setFlow] = useState<'evaluate' | 'similarity' | 'copy' | null>(() => {
    const f = params.get('flow');
    return f === 'evaluate' || f === 'similarity' || f === 'copy' ? f : null;
  });
  const [fbOpen, setFbOpen] = useState(false);

  const label = a?.label ?? 'Assessment';
  useKaiLauncher({
    context: `About Evaluate · ${label}`,
    suggestions: ['Why is Ishaan Kapoor flagged?', 'Which students lost marks on referencing?'],
  });

  if (!a || a.kind !== 'assignment' || subs.length === 0) {
    return (
      <CourseShell course={course} tab="assignment" crumb={`${label} / Evaluate`} title={`Evaluate · ${label}`}>
        <EmptyState
          icon="file"
          title={a ? 'Nothing to evaluate yet' : 'Assessment not found'}
          body={a ? 'Submissions appear here after the assignment closes.' : 'It may have been deleted, or the link is out of date.'}
          action={<Button to={coursePath(course.id, 'assignment')}>All assignments</Button>}
        />
      </CourseShell>
    );
  }

  const assignment = a as Assignment;
  const max = rubricTotal(assignment);
  const sel = subs.find((x) => x.studentId === selectedId) ?? subs[0];
  const confirmed = subs.filter((x) => x.status === 'confirmed');
  const toRelease = confirmed.filter((x) => !x.released);
  const flagged = subs.filter((x) => x.status === 'flagged' && !x.flagReviewed);
  const notReady = subs.filter((x) => x.status !== 'confirmed');
  const show = (t: ToastState) => setToast(t);

  const patch = (p: Partial<SubmissionState>) => updateSubmission(course.id, assignment.id, sel.studentId, p);
  const snapshot = () => subs.map((x) => ({ ...x }));

  const locked = sel.status === 'confirmed' || sel.released;
  const invalid = sel.scores.map((v, i) => !scoreValid(v, assignment.rubric[i]?.marks ?? 0));
  const flagOpen = sel.status === 'flagged' && !sel.flagReviewed;
  const canConfirm = !invalid.some(Boolean) && !flagOpen;
  const total = submissionTotal(sel);

  const confirmAndNext = () => {
    const before = snapshot();
    patch({ status: 'confirmed' });
    const order = subs.map((x) => x.studentId);
    const start = order.indexOf(sel.studentId);
    const next = [...order.slice(start + 1), ...order.slice(0, start)].find(
      (id) => subs.find((x) => x.studentId === id)?.status !== 'confirmed',
    );
    if (next) setSelectedId(next);
    show({
      message: next ? `${sel.name} confirmed · ${total} / ${max}` : `All ${subs.length} confirmed · release when ready`,
      tone: 'success',
      undo: () => {
        setSubmissions(course.id, assignment.id, before);
        setSelectedId(sel.studentId);
      },
    });
  };

  const redraft = () => {
    const before = snapshot();
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      updateSubmission(course.id, assignment.id, sel.studentId, {
        comments: sel.redraft,
        redraft: sel.comments,
        edited: sel.scores.map(() => false),
      });
      show({ message: `Feedback for ${sel.name} redrafted by KAI`, undo: () => setSubmissions(course.id, assignment.id, before) });
    }, 1400);
  };

  const release = () => {
    const ids = new Set(toRelease.map((x) => x.studentId));
    const next = subs.map((x) => (ids.has(x.studentId) ? { ...x, released: true } : x));
    setSubmissions(course.id, assignment.id, next);
    if (next.every((x) => x.released)) updateAssessment<Assignment>(course.id, assignment.id, { status: 'released' });
    setReleaseOpen(false);
    show({ message: `${ids.size} ${ids.size === 1 ? 'mark' : 'marks'} released to students`, tone: 'success' });
  };

  const n = toRelease.length;

  return (
    <CourseShell
      course={course}
      tab="assignment"
      crumb={`${assignment.label} / Evaluate`}
      title={`Evaluate · ${assignment.label}`}
      meta={`${course.code} · ${course.title} · ${subs.length} submissions · rubric drafted feedback`}
      actions={
        <>
          <Button icon="filter" onClick={() => setFlow('similarity')}>
            Similarity check
          </Button>
          <Button icon="copy" onClick={() => setFlow('copy')}>
            Copy check
          </Button>
          <Button variant="ai" onClick={() => setFlow('evaluate')}>
            Evaluate with KAI
          </Button>
          <Button onClick={() => show({ message: 'Marks saved · nothing released', tone: 'success' })}>Save</Button>
          <Button
            variant="primary"
            icon="send"
            disabled={n === 0}
            title={n === 0 ? (confirmed.length ? 'Every confirmed mark is already released' : 'Confirm at least one student first') : undefined}
            onClick={() => setReleaseOpen(true)}
          >
            {n === 0 ? 'Release marks' : `Release ${n} ${n === 1 ? 'mark' : 'marks'}`}
          </Button>
        </>
      }
    >
      <div className={s.page}>
        <StatStrip
          variant="compact"
          metaInline
          label="Evaluation summary"
          stats={[
            { label: 'Submitted', value: `${subs.length} of ${assignment.submissions?.total ?? subs.length}` },
            { label: 'Feedback drafted', value: subs.length, meta: '✦ by KAI' },
            { label: 'Confirmed', value: confirmed.length, meta: 'by you' },
            { label: 'Flagged', value: flagged.length, meta: 'possible copied text', tone: flagged.length ? 'warning' : undefined },
          ]}
        />

        <div className={s.columns}>
          <ul className={s.list} aria-label="Submissions">
            {subs.map((x) => {
              const st = rowStatus(x);
              const active = x.studentId === sel.studentId;
              return (
                <li key={x.studentId}>
                  <button
                    type="button"
                    className={`${s.item} ${active ? s.itemSelected : ''}`}
                    aria-current={active ? 'true' : undefined}
                    onClick={() => (setSelectedId(x.studentId), setFbOpen(false))}
                  >
                    <span className={s.itemText}>
                      <span className="label-md text-primary">{x.name}</span>
                      <span className="body-xs text-secondary tabular">
                        {submissionTotal(x)} / {max}
                      </span>
                    </span>
                    <Badge tone={st.tone}>{st.label}</Badge>
                  </button>
                </li>
              );
            })}
          </ul>

          <Card className={s.feedback} aria-labelledby="feedback-title">
            <div className={s.header}>
              <div className={s.headerText}>
                <h2 id="feedback-title" className="heading-sm text-primary">
                  {sel.name} · {assignment.label}
                </h2>
                <p className="body-xs text-secondary">
                  Submitted {sel.submittedOn} · {sel.words} words
                </p>
              </div>
              <button type="button" className={`label-sm ${s.textButton}`} onClick={() => setSubmissionOpen(true)}>
                Open submission
              </button>
            </div>

            {sel.flag && flagOpen && (
              <Alert tone="warning" title={sel.flag.title}>
                <p>{sel.flag.body}</p>
                <p className="body-xs text-tertiary">{sel.flag.source}</p>
                <div className={s.flagActions}>
                  <Button size="sm" onClick={() => setSubmissionOpen(true)}>
                    Open submission
                  </Button>
                  <Button
                    size="sm"
                    icon="check"
                    onClick={() => {
                      patch({ flagReviewed: true });
                      show({ message: `Flag on ${sel.name} marked as reviewed`, undo: () => patch({ flagReviewed: false }) });
                    }}
                  >
                    Mark as reviewed
                  </Button>
                </div>
              </Alert>
            )}

            {assignment.rubric.map((r, i) => {
              const value = sel.scores[i];
              const bad = invalid[i];
              const edited = sel.edited[i];
              return (
                <div key={r.id} className={s.criterion}>
                  <div className={s.criterionTop}>
                    <span className={`label-md text-primary ${s.criterionName}`}>{r.criterion}</span>
                    {!locked && (edited ? <Badge>Edited by you</Badge> : <Badge tone="ai">✦ Draft</Badge>)}
                    <input
                      className={`tabular ${s.score} ${bad ? s.scoreInvalid : ''}`}
                      type="number"
                      inputMode="decimal"
                      step={0.5}
                      min={0}
                      max={r.marks}
                      aria-label={`${r.criterion} score out of ${r.marks}`}
                      aria-invalid={bad || undefined}
                      readOnly={locked}
                      value={Number.isFinite(value) ? value : ''}
                      onChange={(e) => {
                        const v = e.target.value === '' ? NaN : Number(e.target.value);
                        patch({
                          scores: sel.scores.map((x, j) => (j === i ? v : x)),
                          edited: sel.edited.map((x, j) => (j === i ? true : x)),
                        });
                      }}
                    />
                    <span className="body-sm text-secondary tabular">/ {r.marks}</span>
                  </div>
                  {bad && <span className="body-xs text-danger">Enter 0 to {r.marks} in steps of 0.5</span>}
                  <textarea
                    className={s.comment}
                    aria-label={`${r.criterion} comment`}
                    rows={1}
                    readOnly={locked}
                    value={sel.comments[i] ?? ''}
                    onChange={(e) =>
                      patch({
                        comments: sel.comments.map((x, j) => (j === i ? e.target.value : x)),
                        edited: sel.edited.map((x, j) => (j === i ? true : x)),
                      })
                    }
                  />
                </div>
              );
            })}

            {sel.overall && (
              <div className={s.criterion}>
                <span className="label-md text-primary">Overall feedback</span>
                <textarea
                  className={s.comment}
                  aria-label="Overall feedback"
                  rows={2}
                  readOnly={locked}
                  value={sel.overall}
                  onChange={(e) => patch({ overall: e.target.value })}
                />
              </div>
            )}

            {!locked && !fbOpen && (
              <div className={s.flagActions}>
                <Button size="sm" variant="ai" onClick={() => setFbOpen(true)}>
                  Draft feedback
                </Button>
                <span className="body-xs text-tertiary">Drafted from the rubric and your scores. Nothing is sent until you release.</span>
              </div>
            )}
            {!locked && fbOpen && (
              <DraftFeedbackPanel
                key={sel.studentId}
                sel={sel}
                rubric={assignment.rubric}
                suggested={sampleSubmissions[course.id]?.[assignment.id]?.find((x) => x.studentId === sel.studentId)?.scores ?? sel.scores}
                onDiscard={() => setFbOpen(false)}
                onUse={(lines, overall, scores) => {
                  const before = snapshot();
                  patch({
                    comments: lines,
                    overall,
                    ...(scores ? { scores } : {}),
                    edited: sel.edited.map(() => false),
                  });
                  setFbOpen(false);
                  show({ message: `Feedback for ${sel.name} filled in as a ✦ draft · edit it before you confirm`, undo: () => setSubmissions(course.id, assignment.id, before) });
                }}
              />
            )}

            <div className={s.total}>
              <span className="heading-sm text-primary">Total</span>
              <span className="numeric-md text-primary">
                {total} / {max}
              </span>
            </div>

            <KaiNote source="Evaluate with KAI · every step is in the KAI activity log">
              Scores and comments are drafted from your rubric. Nothing is released until you confirm each student.
            </KaiNote>

            <div className={s.actions}>
              {sel.released ? (
                <p className="body-sm text-secondary">Released to {sel.name}. Marks can be changed through a re-evaluation request.</p>
              ) : locked ? (
                <>
                  <Badge tone="success">Confirmed by you</Badge>
                  <Button
                    size="sm"
                    icon="edit"
                    onClick={() => {
                      patch({ status: 'draft' });
                      show({ message: `${sel.name} reopened for changes` });
                    }}
                  >
                    Reopen
                  </Button>
                </>
              ) : busy ? (
                <KaiBusy>Redrafting feedback for {sel.name}…</KaiBusy>
              ) : (
                <>
                  <Button
                    size="sm"
                    variant="primary"
                    icon="check"
                    disabled={!canConfirm}
                    title={!canConfirm ? (flagOpen ? 'Review the flag first' : 'Fix the scores first') : undefined}
                    onClick={confirmAndNext}
                  >
                    Confirm and next
                  </Button>
                  <Button size="sm" icon={RefreshIcon} onClick={redraft}>
                    Redraft feedback
                  </Button>
                  {!canConfirm && (
                    <span className="body-xs text-secondary">{flagOpen ? 'Review the flag before confirming.' : 'Fix the scores before confirming.'}</span>
                  )}
                </>
              )}
            </div>
          </Card>
        </div>
      </div>

      <EvaluateKai open={flow === 'evaluate'} onClose={() => setFlow(null)} course={course} assignment={assignment} subs={subs} />
      <SimilarityReview open={flow === 'similarity'} onClose={() => setFlow(null)} course={course} assignment={assignment} subs={subs} />
      <CopyCheck open={flow === 'copy'} onClose={() => setFlow(null)} course={course} assignment={assignment} subs={subs} />

      {submissionOpen && (
        <SidePanel
          open
          onClose={() => setSubmissionOpen(false)}
          title={
            <span className="heading-md">
              {sel.name} · {assignment.label}
            </span>
          }
        >
          <div className={s.excerpt}>
            <p className="body-xs text-tertiary">
              Submitted {sel.submittedOn} · {sel.words} words · excerpt
            </p>
            {sel.excerpt.map((p) => (
              <p key={p} className="body-md text-primary">
                {p}
              </p>
            ))}
            {sel.flag && <KaiNote source={sel.flag.source}>{sel.flag.body}</KaiNote>}
          </div>
        </SidePanel>
      )}

      {releaseOpen && (
        <Dialog
          open
          onClose={() => setReleaseOpen(false)}
          title={`Release ${n} ${n === 1 ? 'mark' : 'marks'} to students?`}
          description="Students see their marks and feedback in the LMS. Released marks can only be changed through a re-evaluation request."
          footer={
            <>
              <Button onClick={() => setReleaseOpen(false)}>Cancel</Button>
              <Button variant="primary" icon="send" onClick={release}>
                Release {n} {n === 1 ? 'mark' : 'marks'}
              </Button>
            </>
          }
        >
          <div className={s.dialogList}>
            <p className="body-sm text-primary">
              Released now: {listWords(toRelease.map((x) => x.name))}.
            </p>
            {notReady.length > 0 && (
              <p className="body-sm text-secondary">
                Not released yet:{' '}
                {listWords(notReady.map((x) => `${x.name} (${x.status === 'flagged' && !x.flagReviewed ? 'flagged' : 'not confirmed'})`))}.
              </p>
            )}
          </div>
        </Dialog>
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

const TONES: FeedbackTone[] = ['Encouraging', 'Direct', 'Detailed'];

/**
 * ✦ Draft feedback (grading view): KAI drafts per-criterion comments and an overall note from the rubric and the
 * scores, in the tone the faculty picks. Use fills the fields as a draft; nothing reaches the student until release.
 */
function DraftFeedbackPanel({
  sel,
  rubric,
  suggested,
  onUse,
  onDiscard,
}: {
  sel: SubmissionState;
  rubric: Assignment['rubric'];
  suggested: number[];
  onUse: (lines: string[], overall: string, scores?: number[]) => void;
  onDiscard: () => void;
}) {
  // A KAI chat: tone → whether to fill the mark → KAI drafts from the rubric → edit → Use (fills the fields as a draft)
  const [variant, setVariant] = useState(0);
  const [overallEdit, setOverallEdit] = useState<string | null>(null);
  const toneOf = (a: BuilderAnswers) => (a.tone?.[0] as FeedbackTone) ?? 'Encouraging';
  const fillOf = (a: BuilderAnswers) => (a.fill?.[0] ?? 'yes') === 'yes';
  const draftOf = (a: BuilderAnswers) => draftFeedback(sel.name, rubric, fillOf(a) ? suggested : sel.scores, toneOf(a), variant);
  const same = suggested.join() === sel.scores.join();
  return (
    <KaiBuilder
      open
      onClose={onDiscard}
      title={`Draft feedback · ${sel.name}`}
      context="Uses the rubric and the scores · a draft until you confirm"
      intro={`I’ll draft per-criterion comments and an overall note for ${sel.name}. Nothing reaches the student until you release marks.`}
      pulled={{ lead: 'What I’m using:', bullets: [`The rubric: ${rubric.length} criteria`, `Scores now: ${sel.scores.join(' · ')}`, same ? 'My suggested marks match yours' : `My suggested marks: ${suggested.join(' · ')}`] }}
      steps={[
        { id: 'tone', label: 'Tone', ask: 'What tone should the feedback have?', options: TONES.map((t) => ({ value: t, label: t })), suggest: ['Encouraging'], why: 'Encouraging feedback is read more often by students with lower marks.' },
        {
          id: 'fill',
          label: 'Marks',
          ask: same ? 'Should I also fill the mark? It is the same as now.' : 'Should I also fill the mark with my suggestion?',
          options: [
            { value: 'yes', label: 'Yes, fill the mark', hint: same ? 'Same as now' : 'KAI’s suggestion' },
            { value: 'no', label: 'No, keep my scores' },
          ],
          suggest: ['yes'],
        },
      ]}
      skipSummary
      persist={false}
      exitLabel="Discard"
      working={(a) => ['Reading the rubric and the scores', `Writing ${rubric.length} criterion comments in a ${toneOf(a).toLowerCase()} tone`, 'Writing the overall note']}
      resultTitle={`Feedback for ${sel.name}`}
      draftLead="Here’s the feedback. Edit the overall note, then use it."
      renderResult={(a) => {
        const draft = draftOf(a);
        const basis = fillOf(a) ? suggested : sel.scores;
        return (
          <>
            {rubric.map((r, i) => {
              const got = basis[i] ?? 0;
              const ratio = r.marks ? got / r.marks : 0;
              return (
                <div key={r.id} className={wz.panelCard}>
                  <div className={wz.row}>
                    <span className="label-md text-primary">{r.criterion}</span>
                    <span className={wz.grow} />
                    <span className="label-sm text-secondary tabular">
                      {got} / {r.marks}
                    </span>
                  </div>
                  <div className={wz.bar} aria-hidden="true">
                    <div className={cx(wz.barFill, ratio < 0.55 ? wz.barBad : ratio < 0.85 ? wz.barWarn : undefined)} style={{ width: `${Math.round(ratio * 100)}%` }} />
                  </div>
                  <p className="body-sm text-secondary">{draft.lines[i]}</p>
                </div>
              );
            })}
            <textarea className={wz.control} rows={3} value={overallEdit ?? draft.overall} onChange={(e) => setOverallEdit(e.target.value)} aria-label="Overall feedback draft" />
            <p className="body-xs text-secondary">
              Total {draft.total} / {draft.max}
              {fillOf(a) ? ' · fills the mark' : ' · your scores stay'}
            </p>
          </>
        );
      }}
      followUps={[
        { label: 'Why this feedback?', reply: 'Each comment follows the rubric level the score reaches: strengths first, then one concrete next step for criteria below full marks.' },
      ]}
      onRevise={(t) => (setOverallEdit((o) => `${o ?? ''}${o ? ' ' : ''}${t}`.trim()), `Added “${t}” to the overall note above.`)}
      secondary={{ label: 'Redraft', icon: 'refresh', onClick: () => (setVariant((v) => v + 1), setOverallEdit(null)) }}
      confirmLabel={() => 'Use this feedback'}
      onConfirm={(a) => {
        const draft = draftOf(a);
        onUse(draft.lines, (overallEdit ?? draft.overall).trim(), fillOf(a) ? suggested : undefined);
      }}
      footnote="Fills the fields as a draft. Nothing reaches the student until you release marks."
    />
  );
}
