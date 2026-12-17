import { useCallback, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { BackLink, Dialog, EmptyState, PageHeader, TextArea, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { findStudentCourse } from '@/data/student/courses.sample';
import { daysUntil, findAssignment } from '@/data/student/lms.sample';
import { lms, nowLabel, useLms } from './lmsStore';
import { asgKey } from './summary';
import { assignmentStatus } from './tabs/CourseAssignments';
import s from './lms.module.css';

/**
 * Assignment page: instructions, evaluation criteria (rubric), reference material, upload, note to faculty,
 * Save draft / Submit (with confirm), message the lecturer. No KAI writing here: the pre-submit checklist is the
 * student's own tick list against the rubric.
 */
export function AssignmentDetail() {
  const { courseId, assignmentId } = useParams();
  const c = findStudentCourse(courseId);
  const a = findAssignment(c, assignmentId);
  usePageBreadcrumb(`My Courses / ${c?.title ?? 'Course'} / Assignment`);
  useKaiLauncher({ context: 'About this assignment', suggestions: ['Explain the rubric in plain words', 'Which topics does this assignment cover?'] });
  const drafts = useLms((st) => st.drafts);
  const messages = useLms((st) => (c && a ? st.messages[asgKey(c, a)] : undefined));
  const key = c && a ? asgKey(c, a) : '';
  const d = drafts[key];
  const [file, setFile] = useState<string | undefined>(d?.file);
  const [note, setNote] = useState(d?.note ?? '');
  const [checks, setChecks] = useState<boolean[]>(d?.checks ?? a?.checklist?.map((x) => x.ok) ?? []);
  const [confirm, setConfirm] = useState(false);
  const [msg, setMsg] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  if (!c || !a) return <EmptyState icon="task" title="Assignment not found" action={<Button size="sm" to={`/student/courses/${courseId ?? ''}?tab=assignment`}>Back to assignments</Button>} />;

  const { state, sub, grade } = assignmentStatus(c, a, drafts);
  const open = state === 'pending';
  const left = daysUntil(a.dueIso);
  const submitted = d?.submittedAt;

  return (
    <div className={s.stack}>
      <BackLink to={`/student/courses/${c.id}?tab=assignment`}>{c.title} · Assignments</BackLink>
      <PageHeader title={a.title} subtitle={`${c.code} · Unit ${a.unit} · ${a.weight === 'Ungraded' ? 'Ungraded' : `${a.weight} · ${a.marks} marks`}`} actions={<Badge tone={grade?.tone ?? sub.tone}>{grade?.label ?? sub.label}</Badge>} />

      <div className={s.detail}>
        <div className={s.stack}>
          <Card aria-labelledby="ad-ins">
            <h2 id="ad-ins" className="heading-sm text-primary">
              Instructions
            </h2>
            <p className="body-md text-primary">{a.instructions}</p>
          </Card>

          <Card aria-labelledby="ad-rub">
            <h2 id="ad-rub" className="heading-sm text-primary">
              Evaluation criteria
            </h2>
            {a.rubric ? (
              <table className={s.table}>
                <thead>
                  <tr>
                    <th className="caption-overline text-tertiary">Criterion</th>
                    <th className="caption-overline text-tertiary">What earns the marks</th>
                    <th className={`caption-overline text-tertiary ${s.right}`}>Marks</th>
                  </tr>
                </thead>
                <tbody>
                  {a.rubric.map((r) => (
                    <tr key={r.criterion}>
                      <td className="label-md text-primary">{r.criterion}</td>
                      <td className="body-sm text-secondary">{r.detail}</td>
                      <td className={`body-sm text-primary tabular ${s.right}`}>{r.marks}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p className="body-sm text-secondary">
                {a.weight === 'Ungraded' ? 'Ungraded.' : `Weight ${a.weight}.`} Your faculty hasn’t published a rubric for this assignment.
              </p>
            )}
          </Card>

          {a.checklist && open && (
            <Card aria-labelledby="ad-chk">
              <div className={s.head}>
                <h2 id="ad-chk" className={`heading-sm text-primary ${s.grow}`}>
                  Before you submit
                </h2>
                <span className="body-xs text-tertiary">Your own check against the rubric · {checks.filter(Boolean).length} of {checks.length} present</span>
              </div>
              {a.checklist.map((x, i) => (
                <label key={x.text} className={`body-sm text-primary ${s.checkRow}`}>
                  <input
                    type="checkbox"
                    checked={!!checks[i]}
                    onChange={(e) => {
                      const next = checks.map((v, j) => (j === i ? e.target.checked : v));
                      setChecks(next);
                      lms.saveDraft(key, { checks: next });
                    }}
                  />
                  {x.text}
                  {!checks[i] && <Badge tone="warning">Missing</Badge>}
                </label>
              ))}
            </Card>
          )}

          <Card aria-labelledby="ad-ref">
            <h2 id="ad-ref" className="heading-sm text-primary">
              Reference material from your faculty
            </h2>
            {a.attachments.length === 0 && <p className="body-sm text-secondary">No attachments for this assignment.</p>}
            {a.attachments.map((f) => (
              <div key={f.name} className={s.attach}>
                <span className={`label-sm ${s.extTile}`}>{f.ext}</span>
                <span className={s.col} style={{ flex: 1 }}>
                  <span className="label-md text-primary">{f.name}</span>
                  <span className="body-xs text-tertiary">{f.size} · sample attachment</span>
                </span>
                <Button size="sm" icon="download" onClick={() => setToast(`Downloaded ${f.name}`)}>
                  Download
                </Button>
              </div>
            ))}
          </Card>
        </div>

        <div className={s.stack}>
          <div className={s.dueCard}>
            <span className="body-sm text-secondary">Due</span>
            <span className="heading-sm text-primary">{a.due}</span>
            <span className={s.grow} />
            {open && <span className="label-sm text-brand">{left > 0 ? `${left} day${left === 1 ? '' : 's'} left` : left === 0 ? 'Due today' : 'Past due'}</span>}
          </div>

          {open && (
            <Card aria-labelledby="ad-sub">
              <h2 id="ad-sub" className="heading-sm text-primary">
                Submit your work
              </h2>
              <label className={s.drop}>
                <input type="file" aria-label="Choose a file" onChange={(e) => setFile(e.target.files?.[0]?.name)} />
                <Icon name="upload" size={20} />
                <span className="label-md text-primary">{file ?? 'Choose a file'}</span>
                <span className="body-xs text-tertiary">{file ? 'Choose again to replace it' : 'One file, e.g. a .zip with source and report'}</span>
              </label>
              <label className={s.col} style={{ gap: 6 }}>
                <span className="label-md text-primary">
                  Note to your faculty <span className="body-xs text-tertiary">optional</span>
                </span>
                <TextArea aria-label="Note to your faculty" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
              </label>
              <div className={s.row}>
                <Button
                  onClick={() => {
                    lms.saveDraft(key, { file, note, savedAt: nowLabel() });
                    setToast('Draft saved. Nothing is submitted yet.');
                  }}
                >
                  Save draft
                </Button>
                <span className={s.grow} />
                <Button variant="primary" disabled={!file} onClick={() => setConfirm(true)}>
                  Submit assignment
                </Button>
              </div>
              <p className="body-xs text-tertiary">
                {d?.savedAt ? `Draft saved ${d.savedAt}. ` : ''}You can’t edit after submitting.
              </p>
            </Card>
          )}

          {!open && (
            <Card aria-labelledby="ad-st">
              <h2 id="ad-st" className="heading-sm text-primary">
                {state === 'upcoming' ? 'Not open yet' : 'Your submission'}
              </h2>
              {state === 'upcoming' ? (
                <p className="body-sm text-secondary">Submission opens closer to the deadline. {c.facultyShort} will post a notification.</p>
              ) : (
                <>
                  <p className="body-sm text-primary">
                    <Icon name="check" size={14} /> Submitted {submitted ?? a.submittedOn ?? ''}
                    {d?.file ? ` · ${d.file}` : ''}
                  </p>
                  {state === 'awaiting' && <p className="body-sm text-secondary">Awaiting grading. Your mark and feedback appear here when {c.facultyShort} releases them.</p>}
                  {state === 'released' && (
                    <>
                      <p className="heading-md text-primary">{a.mark}</p>
                      {a.feedback && (
                        <div className={s.feedback}>
                          <p className="label-sm text-secondary">Feedback from {c.faculty}</p>
                          <p className="body-sm text-primary">{a.feedback}</p>
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </Card>
          )}
        </div>
      </div>

      <Card aria-labelledby="ad-msg">
        <h2 id="ad-msg" className="heading-sm text-primary">
          Message {c.faculty} about this assignment
        </h2>
        {messages?.map((m, i) => (
          <div key={i} className={s.msg}>
            <p className="body-xs text-tertiary">You · {m.at}</p>
            <p className="body-sm text-primary">{m.text}</p>
          </div>
        ))}
        <TextArea aria-label={`Message ${c.faculty}`} rows={4} placeholder={`Ask about ${a.title.split(' · ')[0]}: what you tried and where you’re stuck`} value={msg} onChange={(e) => setMsg(e.target.value)} />
        <div className={s.row}>
          <span className={`body-xs text-tertiary ${s.grow}`}>To {c.faculty} · about {a.title.split(' · ')[0]}. Sent from your Vedhra account; replies come to Messages.</span>
          <Button
            disabled={!msg.trim()}
            onClick={() => {
              lms.addMessage(key, msg.trim());
              setMsg('');
              setToast(`Message sent to ${c.faculty}`);
            }}
          >
            Send message
          </Button>
        </div>
      </Card>

      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Submit assignment?"
        description={`${a.title} · ${file ?? ''}`}
        footer={
          <>
            <Button onClick={() => setConfirm(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                lms.saveDraft(key, { file, note, submittedAt: nowLabel() });
                setConfirm(false);
                setToast(`Submitted to ${c.facultyShort}. You’ll be notified when it’s graded.`);
              }}
            >
              Submit
            </Button>
          </>
        }
      >
        <p className="body-sm text-primary">You can’t edit or replace the file after submitting.</p>
        {checks.some((x) => !x) && <p className="body-sm text-warning">Your checklist still shows {checks.filter((x) => !x).length} missing {checks.filter((x) => !x).length === 1 ? 'item' : 'items'}. You can submit anyway.</p>}
      </Dialog>
      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </div>
  );
}
