import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Alert, Card, CardHeader, KaiNote } from '@/components/composites';
import { Dialog, EmptyState, Input, KaiWorking, TextArea, Toast } from '@/components/controls';
import { DatePicker } from '@/components/DatePicker';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { useKaiLauncher } from '@/layout/KaiContext';
import type { Course } from '@/data/courses.sample';
import { assignmentDraftSteps, type Assignment, type RubricRow } from '@/data/courseAssessments.sample';
import {
  assessmentTitle,
  evaluatePath,
  formatDay,
  listWords,
  rubricTotal,
  TODAY,
  updateAssessment,
  useAssessment,
} from './assessmentStore';
import { coursePath, CourseNotFound, CourseShell, findCourse } from './CourseShell';
import { AssignmentKaiBuilder } from './kaiBuilders/AssignmentKaiBuilder';
import { KaiBuilder, type BuilderAnswers } from '@/components/kai/KaiBuilder';
import s from './AssignmentEditor.module.css';
import { useKaiParam } from '@/layout/kaiActions';

type ToastState = { message: string; tone?: 'success' | 'neutral'; undo?: () => void };
type CellField = 'criterion' | 'excellent' | 'adequate' | 'needsWork' | 'marks';
const TEXT_FIELDS: { key: Exclude<CellField, 'marks'>; label: string }[] = [
  { key: 'criterion', label: 'Criterion' },
  { key: 'excellent', label: 'Excellent' },
  { key: 'adequate', label: 'Adequate' },
  { key: 'needsWork', label: 'Needs work' },
];

/** F02.9 Course · Create assignment with KAI (Figma 113:16047). Route /courses/:courseId/assessments/assignment/:assignmentId */
export function AssignmentEditor() {
  const { courseId, assignmentId } = useParams();
  const course = findCourse(courseId);
  if (!course) return <CourseNotFound />;
  return <AssignmentEditorPage key={assignmentId} course={course} assignmentId={assignmentId ?? ''} />;
}

function AssignmentEditorPage({ course, assignmentId }: { course: Course; assignmentId: string }) {
  const a = useAssessment(course.id, assignmentId, 'assignment');
  const [toast, setToast] = useState<ToastState | null>(null);
  const [tried, setTried] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [draftOpen, setDraftOpen] = useState(false);
  useKaiParam('assignment', () => setDraftOpen(true));

  useKaiLauncher({
    context: a ? `About ${assessmentTitle(a)}` : 'About this assignment',
    suggestions: ['Is the rubric aligned with CO2 and CO3?', 'Draft a shorter version of the brief'],
  });

  if (!a) {
    return (
      <CourseShell course={course} tab="assignment" crumb="Assignment">
        <EmptyState
          icon="file"
          title="Assignment not found"
          body="It may have been deleted, or the link is out of date."
          action={<Button to={coursePath(course.id, 'assignment')}>All assignments</Button>}
        />
      </CourseShell>
    );
  }

  const editable = a.status === 'draft' && !a.drafting;
  const update = (patch: Partial<Assignment>, byHand = true) => {
    updateAssessment<Assignment>(course.id, a.id, byHand ? { ...patch, edited: true } : patch);
  };
  const show = (t: ToastState) => setToast(t);

  /* Validation (shown after the first publish attempt) */
  const errors: string[] = [];
  const topicMissing = !a.topic.trim();
  const briefMissing = !a.brief.trim();
  const duePast = a.due.date <= TODAY;
  const emptyCells = a.rubric.flatMap((r) => [
    ...TEXT_FIELDS.filter((f) => !r[f.key].trim()).map((f) => `${r.id}.${f.key}`),
    ...(!(r.marks > 0) ? [`${r.id}.marks`] : []),
  ]);
  if (topicMissing) errors.push('a title');
  if (briefMissing) errors.push('a brief');
  if (duePast) errors.push('a due date after today');
  if (a.rubric.length === 0) errors.push('at least one rubric criterion');
  if (emptyCells.length) errors.push(`${emptyCells.length} empty rubric ${emptyCells.length === 1 ? 'cell' : 'cells'}`);
  const showErrors = tried && editable && errors.length > 0;

  const tryPublish = () => {
    if (errors.length) {
      setTried(true);
      return;
    }
    setConfirmOpen(true);
  };

  const actions = a.status === 'draft' ? (
    <>
      <Button disabled={!editable} onClick={() => show({ message: 'Draft saved · students see nothing yet', tone: 'success' })}>
        Save draft
      </Button>
      <Button variant="primary" icon="send" onClick={tryPublish} disabled={!editable} title={!editable ? 'KAI is still drafting the brief' : undefined}>
        Publish assignment
      </Button>
    </>
  ) : a.status === 'open' ? (
    <Button
      onClick={() => {
        update({ status: 'draft' }, false);
        show({ message: `${a.label} unpublished · students cannot see it`, undo: () => update({ status: 'open' }, false) });
      }}
    >
      Unpublish
    </Button>
  ) : a.status === 'evaluating' || a.status === 'released' ? (
    <Button variant="ai" to={a.status === 'released' ? evaluatePath(course.id, a.id) : `${evaluatePath(course.id, a.id)}?flow=evaluate`}>
      {a.status === 'released' ? 'View marks' : 'Evaluate with KAI'}
    </Button>
  ) : (
    <Button to={coursePath(course.id, 'assignment')}>All assignments</Button>
  );

  return (
    <CourseShell
      course={course}
      tab="assignment"
      crumb={a.status === 'draft' ? 'Assignment / New assignment' : `Assignment / ${a.label}`}
      actions={actions}
    >
      <div className={s.page}>
        {showErrors && (
          <Alert tone="danger" title="Fill in the missing details to publish">
            The assignment needs {listWords(errors)}. The fields are outlined below.
          </Alert>
        )}
        {a.status === 'open' && (
          <Alert tone="info" title={`Published · due ${formatDay(a.due.date)} · ${a.due.time}`}>
            Students can see the brief and rubric. Unpublish it to make changes.
          </Alert>
        )}
        {(a.status === 'evaluating' || a.status === 'released') && (
          <Alert tone="info" title={a.status === 'released' ? 'Marks released' : `Closed · ${a.submissions?.done ?? 0} of ${a.submissions?.total ?? 0} submitted`}>
            The brief and rubric are locked. {a.status === 'evaluating' ? 'Evaluate with KAI drafts feedback from this rubric.' : ''}
          </Alert>
        )}

        <div className={s.columns}>
          <div className={s.main}>
            <BriefCard
              course={course}
              a={a}
              editable={editable}
              tried={tried}
              update={update}
              onToast={show}
              onDraftWithKai={() => setDraftOpen(true)}
              invalid={{ topic: tried && topicMissing, brief: tried && briefMissing, due: tried && duePast }}
            />
            {!a.drafting && (
              <RubricCard a={a} editable={editable} update={update} highlight={showErrors ? new Set(emptyCells) : new Set()} />
            )}
          </div>
          {!a.drafting && (
            <div className={s.side}>
              <Card>
                <CardHeader title="Student AI use for this assignment" />
                {a.aiPolicy.map((p) => (
                  <div key={p} className={s.policyRow}>
                    <span className={s.policyIcon}>
                      <Icon name="check" size={16} />
                    </span>
                    <span className="body-sm text-primary">{p}</span>
                  </div>
                ))}
              </Card>
              <KaiNote source="Evaluate with KAI">
                After submissions close, Evaluate with KAI drafts rubric-based feedback for each student. You confirm every mark before
                release.
              </KaiNote>
            </div>
          )}
        </div>
      </div>

      {confirmOpen && (
        <Dialog
          open
          onClose={() => setConfirmOpen(false)}
          title={`Publish ${assessmentTitle(a)}?`}
          description={`Students in ${course.code} see the brief and rubric in the LMS. Nothing else is shared.`}
          footer={
            <>
              <Button onClick={() => setConfirmOpen(false)}>Cancel</Button>
              <Button
                variant="primary"
                icon="send"
                onClick={() => {
                  update({ status: 'open' }, false);
                  setConfirmOpen(false);
                  setTried(false);
                  show({ message: `${a.label} published · due ${formatDay(a.due.date)} ${a.due.time}`, tone: 'success' });
                }}
              >
                Publish assignment
              </Button>
            </>
          }
        >
          <div className={s.dialogRows}>
            <div className={s.dialogRow}>
              <span className="label-md text-secondary">Due</span>
              <span className="body-sm text-primary">
                {formatDay(a.due.date)} · {a.due.time}
              </span>
            </div>
            <div className={s.dialogRow}>
              <span className="label-md text-secondary">Marks</span>
              <span className="body-sm text-primary">
                {rubricTotal(a)} · {a.rubric.length} rubric criteria · outcomes {a.outcomes.join(' · ')}
              </span>
            </div>
            <div className={s.dialogRow}>
              <span className="label-md text-secondary">Students</span>
              <span className="body-sm text-primary">
                {course.roster.length > 0 ? `${course.roster.length} students get an LMS notification` : 'No students enrolled yet'}
              </span>
            </div>
            <div className={s.dialogRow}>
              <span className="label-md text-secondary">Student AI use</span>
              <span className="body-sm text-primary">{a.aiPolicy.join(' · ')}</span>
            </div>
          </div>
        </Dialog>
      )}
      <AssignmentKaiBuilder
        open={draftOpen}
        onClose={() => setDraftOpen(false)}
        courseId={course.id}
        courseTitle={course.title}
        assignment={a}
        onUse={(patch) => {
          const before = { topic: a.topic, brief: a.brief, outcomes: a.outcomes, rubric: a.rubric, edited: a.edited, createdWithKai: a.createdWithKai };
          updateAssessment<Assignment>(course.id, a.id, { ...patch, createdWithKai: true, edited: false });
          setDraftOpen(false);
          show({ message: 'KAI draft added to the editor · students see nothing until you publish', tone: 'success', undo: () => updateAssessment<Assignment>(course.id, a.id, before) });
        }}
      />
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

/* ── Brief card ── */
function BriefCard({
  course,
  a,
  editable,
  update,
  onToast,
  onDraftWithKai,
  invalid,
}: {
  course: Course;
  a: Assignment;
  editable: boolean;
  tried: boolean;
  update: (patch: Partial<Assignment>, byHand?: boolean) => void;
  onToast: (t: ToastState) => void;
  onDraftWithKai: () => void;
  invalid: { topic: boolean; brief: boolean; due: boolean };
}) {
  const [mode, setMode] = useState<'view' | 'edit' | 'refine'>('view');
  const [topic, setTopic] = useState(a.topic);
  const [brief, setBrief] = useState(a.brief);
  /** Edits the faculty makes to KAI's suggested brief inside the chat */
  const [briefEdit, setBriefEdit] = useState<string | null>(null);
  const kaiDraft = a.createdWithKai && !a.edited && a.status === 'draft';

  const startEdit = () => {
    setTopic(a.topic);
    setBrief(a.brief);
    setMode('edit');
  };

  const refinements =
    a.refinements.length > 0
      ? a.refinements
      : [
          { prompt: 'Make it shorter', brief: a.brief.split('. ').slice(0, 2).join('. ').replace(/\.?$/, '.') },
          { prompt: 'Add a worked example', brief: `${a.brief} Example: name the model, then link it to one moment from your own week.` },
        ];

  const useProposal = (brief: string) => {
    const before = a.brief;
    update({ brief }, false);
    setMode('view');
    onToast({ message: 'Brief updated with the KAI draft', undo: () => update({ brief: before }, false) });
  };
  const chosen = (ans: BuilderAnswers) => refinements[Number(ans.how?.[0] ?? 0)] ?? refinements[0];

  return (
    <Card className={`${kaiDraft ? s.briefAi : ''} ${invalid.topic || invalid.brief ? s.invalid : ''}`}>
      <div className={s.briefTop}>
        {a.drafting ? (
          <Badge tone="ai">✦ Drafting with KAI</Badge>
        ) : kaiDraft ? (
          <Badge tone="ai">✦ Drafted with KAI</Badge>
        ) : (
          <Badge>{a.createdWithKai ? 'Drafted with KAI · edited by you' : 'Written by you'}</Badge>
        )}
        <span className={s.spacer} />
        {editable && mode === 'view' && (
          <>
            <Button size="sm" icon="edit" onClick={startEdit}>
              Edit
            </Button>
            <Button size="sm" variant="ai" onClick={() => setMode('refine')}>
              Refine with KAI
            </Button>
            <Button size="sm" variant="ai" onClick={onDraftWithKai}>
              Draft with KAI
            </Button>
          </>
        )}
      </div>

      {a.drafting ? (
        <DraftingSteps courseId={course.id} a={a} />
      ) : mode === 'edit' ? (
        <div className={s.form}>
          <label className={s.field}>
            <span className="label-sm text-secondary">Title</span>
            <Input aria-label="Assignment title" value={topic} onChange={(e) => setTopic(e.target.value)} />
          </label>
          <label className={s.field}>
            <span className="label-sm text-secondary">Brief</span>
            <TextArea aria-label="Assignment brief" rows={4} value={brief} onChange={(e) => setBrief(e.target.value)} />
          </label>
          <div className={s.formActions}>
            <Button
              size="sm"
              icon="check"
              onClick={() => {
                update({ topic: topic.trim(), brief: brief.trim() });
                setMode('view');
                onToast({ message: 'Brief saved', tone: 'success' });
              }}
            >
              Save brief
            </Button>
            <Button size="sm" onClick={() => setMode('view')}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <>
          <h2 className={`heading-md ${invalid.topic ? 'text-danger' : 'text-primary'}`}>
            {a.label} · {a.topic || 'Untitled'}
          </h2>
          <p className={`body-md ${s.briefText}`}>{a.brief || <span className="text-danger">No brief yet</span>}</p>
        </>
      )}

      {mode === 'refine' && !a.drafting && (
        <KaiBuilder
          open
          onClose={() => (setMode('view'), setBriefEdit(null))}
          title="Refine the brief with KAI"
          context={`${assessmentTitle(a)} · uses your brief and outcomes ${a.outcomes.join(' · ')}`}
          intro="I’ll refine the brief and show you the new version next to yours. Nothing changes until you use it."
          pulled={{ lead: 'What I’m using:', bullets: [`Your current brief (${a.brief.split(' ').length} words)`, `Outcomes ${a.outcomes.join(', ')}`, `The rubric: ${rubricTotal(a)} marks`] }}
          steps={[{ id: 'how', label: 'Refinement', ask: 'How should I refine the brief?', options: refinements.map((r, i) => ({ value: String(i), label: r.prompt })), suggest: ['0'], why: 'Shorter briefs get fewer clarification questions from students.' }]}
          skipSummary
          persist={false}
          exitLabel="Keep mine"
          working={(ans) => ['Reading your brief and outcomes', `Refining · ${chosen(ans).prompt.toLowerCase()}`, 'Keeping the outcomes and marks as they are']}
          resultTitle="Suggested brief"
          draftLead="Here’s the refined brief. Edit it, then use it, or keep yours."
          renderResult={(ans) => (
            <TextArea aria-label="Suggested brief" rows={5} value={briefEdit ?? chosen(ans).brief} onChange={(e) => setBriefEdit(e.target.value)} />
          )}
          followUps={[
            { label: 'What changed?', reply: (ans) => `I applied “${chosen(ans).prompt}”. Your brief had ${a.brief.split(' ').length} words; this one has ${chosen(ans).brief.split(' ').length}. Outcomes ${a.outcomes.join(', ')} and the marks stay the same.` },
          ]}
          secondary={{ label: 'Try another refinement', icon: 'refresh', onClick: () => (setBriefEdit(null), setMode('view'), setTimeout(() => setMode('refine'), 0)) }}
          confirmLabel={() => 'Use this brief'}
          onConfirm={(ans) => (useProposal(briefEdit ?? chosen(ans).brief), setBriefEdit(null))}
          footnote="The brief updates as a draft. Students see nothing until you publish."
        />
      )}

      {!a.drafting && (
        <div className={s.facts}>
          <div className={s.fact}>
            <span className="caption-overline text-tertiary">Due</span>
            {editable ? (
              <DatePicker
                className={invalid.due ? s.dueInvalid : undefined}
                value={a.due.date}
                today={TODAY}
                min="2026-11-25"
                onApply={(d) => {
                  update({ due: { ...a.due, date: d } });
                  onToast({ message: `Due date set to ${formatDay(d)} · ${a.due.time}`, tone: 'success' });
                }}
                label="Due date"
                triggerText={`${formatDay(a.due.date)} · ${a.due.time}`}
                align="start"
                footerNote="Due at 23:59 on the chosen day"
              />
            ) : (
              <span className={`tabular ${s.factValue}`}>
                {formatDay(a.due.date)} · {a.due.time}
              </span>
            )}
            {invalid.due && <span className="body-xs text-danger">Pick a date after today</span>}
          </div>
          <div className={s.fact}>
            <span className="caption-overline text-tertiary">Outcomes</span>
            <span className={s.factValue}>{a.outcomes.join(' · ')}</span>
          </div>
          <div className={s.fact}>
            <span className="caption-overline text-tertiary">Marks</span>
            <span className={`tabular ${s.factValue}`}>{rubricTotal(a)}</span>
          </div>
        </div>
      )}
    </Card>
  );
}

function DraftingSteps({ courseId, a }: { courseId: string; a: Assignment }) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (step >= assignmentDraftSteps.length) {
      updateAssessment<Assignment>(courseId, a.id, { drafting: false });
      return;
    }
    const t = setTimeout(() => setStep((x) => x + 1), 1100);
    return () => clearTimeout(t);
  }, [step, courseId, a.id]);
  return (
    <KaiWorking
      title={`Drafting ${assessmentTitle(a)}`}
      steps={assignmentDraftSteps}
      current={step}
      source="Create Assignment with KAI · drafts only, nothing is shown to students"
    />
  );
}

/* ── Rubric: a real table, every cell editable while the assignment is a draft ── */
function RubricCard({
  a,
  editable,
  update,
  highlight,
}: {
  a: Assignment;
  editable: boolean;
  update: (patch: Partial<Assignment>) => void;
  highlight: Set<string>;
}) {
  const [editing, setEditing] = useState<{ row: string; field: CellField } | null>(null);
  const [draft, setDraft] = useState('');

  const open = (row: RubricRow, field: CellField) => {
    setDraft(String(row[field]));
    setEditing({ row: row.id, field });
  };
  const commit = () => {
    if (!editing) return;
    const { row, field } = editing;
    const rubric = a.rubric
      .map((r) =>
        r.id === row ? { ...r, [field]: field === 'marks' ? Math.max(0, Math.min(100, Math.round(Number(draft) || 0))) : draft.trim() } : r,
      )
      // A criterion left completely empty is removed
      .filter((r) => r.id !== row || r.criterion || r.excellent || r.adequate || r.needsWork || r.marks > 0);
    update({ rubric });
    setEditing(null);
  };
  const addRow = () => {
    const id = `r${Date.now().toString(36)}`;
    update({ rubric: [...a.rubric, { id, criterion: '', excellent: '', adequate: '', needsWork: '', marks: 0 }] });
    setDraft('');
    setEditing({ row: id, field: 'criterion' });
  };

  const cell = (r: RubricRow, field: CellField, label: string) => {
    const isEditing = editing?.row === r.id && editing.field === field;
    const value = r[field];
    const empty = highlight.has(`${r.id}.${field}`);
    if (isEditing) {
      return field === 'marks' ? (
        <input
          className={`tabular ${s.markInput}`}
          type="number"
          min={0}
          max={100}
          aria-label={`${r.criterion || 'New criterion'} marks`}
          value={draft}
          autoFocus
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit();
            if (e.key === 'Escape') setEditing(null);
          }}
        />
      ) : (
        <textarea
          className={s.cellInput}
          aria-label={`${r.criterion || 'New criterion'} · ${label}`}
          value={draft}
          rows={2}
          autoFocus
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              commit();
            }
            if (e.key === 'Escape') setEditing(null);
          }}
        />
      );
    }
    const cls =
      field === 'criterion' ? 'label-md text-primary' : field === 'marks' ? 'label-md text-primary tabular' : 'body-xs text-secondary';
    return (
      <button
        type="button"
        className={`${cls} ${s.cell} ${empty ? s.cellEmpty : ''}`}
        disabled={!editable}
        onClick={() => open(r, field)}
        aria-label={editable ? `Edit ${label} for ${r.criterion || 'new criterion'}: ${value || 'empty'}` : undefined}
      >
        {value === '' || (field === 'marks' && !value) ? <span className="text-tertiary">{editable ? 'Add' : 'None'}</span> : value}
      </button>
    );
  };

  return (
    <Card className={s.rubric} aria-labelledby="rubric-title">
      <div className={s.rubricHeader}>
        <div className={s.rubricTitle}>
          <h2 id="rubric-title" className="heading-sm text-primary">
            Rubric
          </h2>
          <p className="body-xs text-secondary">
            Drafted from {listWords(a.outcomes)}
            {editable ? ' · edit any cell' : ' · locked'}
          </p>
        </div>
        {editable && (
          <button type="button" className={`label-sm ${s.textButton}`} onClick={addRow}>
            Add criterion
          </button>
        )}
      </div>
      <table className={s.rubricTable}>
        <thead>
          <tr>
            <th scope="col">Criterion</th>
            <th scope="col" className={s.colLevel}>
              Excellent
            </th>
            <th scope="col" className={s.colLevel}>
              Adequate
            </th>
            <th scope="col" className={s.colLevel}>
              Needs work
            </th>
            <th scope="col" className={s.colMarks}>
              Marks
            </th>
          </tr>
        </thead>
        <tbody>
          {a.rubric.map((r) => (
            <tr key={r.id}>
              <th scope="row">{cell(r, 'criterion', 'criterion')}</th>
              <td>{cell(r, 'excellent', 'excellent')}</td>
              <td>{cell(r, 'adequate', 'adequate')}</td>
              <td>{cell(r, 'needsWork', 'needs work')}</td>
              <td>{cell(r, 'marks', 'marks')}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  );
}
