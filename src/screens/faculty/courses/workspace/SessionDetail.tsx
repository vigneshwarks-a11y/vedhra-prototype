import { useState, useSyncExternalStore } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Alert, Card, KaiNote } from '@/components/composites';
import { BackLink, Dialog, EmptyState, TextArea, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import type { Course } from '@/data/courses.sample';
import { coursePlans } from '@/data/courseSessions.sample';
import { findPrepSession, prepCourse, stripCo } from '@/data/kaiResource.sample';
import type { CourseResource } from '@/data/courseResources.sample';
import { niceDate } from '../plan/planEngine';
import { datedRows } from '../plan/sessionKai';
import { CourseNotFound, CourseShell, coursePath, findCourse } from './CourseShell';
import { setPlan, usePlan } from './CourseSessions.store';
import { noRecordSessions, sessionMaterials, setResources, useCourseResources } from './resourcesStore';
import { editorPath, formatDay, statusBadge, useCourseAssessments } from './assessmentStore';
import { useUnitCoverage } from './coverage';
import l from './lms.module.css';
import s from './SessionDetail.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/* Activities linked to a session (Add activity / Unlink) and the faculty's own notes, per course › session.
   A small module store, kept until a full reload. */
type SessionExtra = { links?: string[]; notes?: string; likes?: boolean };
let extras: Record<string, SessionExtra> = {};
const listeners = new Set<() => void>();
const keyOf = (courseId: string, n: number) => `${courseId}:${n}`;
function setExtra(courseId: string, n: number, patch: SessionExtra) {
  const k = keyOf(courseId, n);
  extras = { ...extras, [k]: { ...extras[k], ...patch } };
  listeners.forEach((f) => f());
}
function useExtra(courseId: string, n: number): SessionExtra | undefined {
  return useSyncExternalStore(
    (f) => {
      listeners.add(f);
      return () => listeners.delete(f);
    },
    () => extras[keyOf(courseId, n)],
  );
}

/**
 * Session view on Lesson Planning (`/courses/:courseId/lesson-planning/:sessionNo`), as in the KAI LMS reference:
 * header actions (Edit session plan, Delete), About this session, Learning outcomes, Session materials (Preview),
 * Activities for this session (Add activity, Open, Unlink), How it runs, Before this session, Session recording,
 * Interactive module (SCORM), H5P interactive content and Your notes. ✦ Prepare session drafts the materials.
 */
export function SessionDetail() {
  const { courseId, sessionNo } = useParams();
  const course = findCourse(courseId);
  if (!course) return <CourseNotFound />;
  return <Detail key={`${course.id}-${sessionNo}`} course={course} n={Number(sessionNo)} />;
}

function Detail({ course, n }: { course: Course; n: number }) {
  const plan = coursePlans[course.id];
  const state = usePlan(course.id);
  const res = useCourseResources(course.id);
  const assess = useCourseAssessments(course.id);
  const cov = useUnitCoverage(course.id);
  const extra = useExtra(course.id, n);
  const navigate = useNavigate();
  const [preview, setPreview] = useState<CourseResource | null>(null);
  const [adding, setAdding] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [notes, setNotes] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  useKaiLauncher({ context: `About session S${n}`, suggestions: ['What should students read before this session?', 'Draft a 5-minute warm-up for this session'] });
  const base = `/courses/${course.id}`;

  const all = plan ? [...plan.delivered.map((d) => ({ ...d, delivered: true as const })), ...(state && state.status !== 'none' ? state.rows : [])] : [];
  const idx = plan ? n - plan.firstNumber : -1;
  const row = idx >= 0 ? all[idx] : undefined;
  const prep = findPrepSession(prepCourse(course.id, course.title, course.code), String(n));

  if (!row && !prep) {
    return (
      <CourseShell course={course} tab="planning" crumb="Lesson Planning">
        <BackLink to={coursePath(course.id, 'planning')}>Lesson Planning</BackLink>
        <Card>
          <EmptyState icon="calendar" title={`Session S${n} is not in the plan`} body="It may have been removed, or the plan has changed." action={<Button to={coursePath(course.id, 'planning')}>Back to Lesson Planning</Button>} />
        </Card>
      </CourseShell>
    );
  }

  const delivered = row ? 'delivered' in row && !!row.delivered : prep?.status === 'delivered';
  const dated = row && !delivered ? datedRows(course.id, state).rows.find((x) => x.id === row.id) : undefined;
  const when = dated?.date ? `${niceDate(dated.date)} · ${dated.start}–${dated.end}` : prep?.date ?? '';
  const unit = dated?.unit ?? (row && 'unit' in row ? row.unit : undefined) ?? prep?.unitId?.replace(/^u/, 'Unit ') ?? '';
  const unitTitle = cov.units.find((u) => u.no === unit)?.name;
  const topic = row?.topic ?? prep!.topic;
  const activity = row?.activity ?? prep?.method ?? '';
  const hours = (row && 'hours' in row && row.hours) || dated?.hours || 1;
  const lab = /lab/i.test(activity);
  const room = lab ? 'Lab 3B' : course.schedule[0]?.room ?? 'To be set';
  const slot = course.schedule.map((x) => `${x.day.split(' ')[0]} ${x.time.split('-')[0]}`).join(' · ');
  const mats = sessionMaterials(res, n);
  const noRec = !!noRecordSessions[course.id]?.[n];
  const recording = mats.find((m) => m.kind === 'Recording' && !m.kai);
  const others = mats.filter((m) => m !== recording);
  const outcomes = (row && 'outcomes' in row && row.outcomes?.length ? row.outcomes : undefined) ?? prep?.outcomes ?? (row ? [`${row.co} · ${('objective' in row && row.objective) || topic}`] : []);
  const about = (row && 'description' in row && row.description) || prep?.desc || '';
  const before = prep?.prep ?? '';
  const scorm = res.scorm.find((x) => x.unit === unit && !x.hidden);
  const h5p = res.h5p.filter((h) => h.unit === unit);

  // Linked activities: seeded by topic, then whatever the faculty adds or unlinks
  const seedLinks = assess.items
    .filter((a) => !('practice' in a && a.practice))
    .filter((a) => `${topic} ${unitTitle ?? ''}`.toLowerCase().includes(a.topic.toLowerCase()))
    .slice(0, 2)
    .map((a) => a.id);
  const links = extra?.links ?? seedLinks;
  const linked = links.map((id) => assess.items.find((a) => a.id === id)).filter((a): a is NonNullable<typeof a> => !!a);
  const nQuiz = linked.filter((a) => a.kind === 'quiz').length;
  const nAsg = linked.length - nQuiz;
  const noteText = notes ?? extra?.notes ?? '';
  const editable = !!row && !delivered;

  const deleteSession = () => {
    if (!row || delivered || !state) return;
    setPlan(course.id, { rows: state.rows.filter((r) => r.id !== row.id), ...(state.status === 'published' ? { status: 'draft' as const } : {}) });
    setConfirmDelete(false);
    navigate(coursePath(course.id, 'planning'));
  };

  return (
    <CourseShell
      course={course}
      tab="planning"
      crumb={`Lesson Planning / S${n}`}
      title={`S${n} · ${topic}`}
      meta={[`Session ${n} · ${unit}`, when, `${delivered ? hours : 0} of ${hours} ${hours === 1 ? 'hour' : 'hours'} delivered`, activity, delivered ? 'Delivered' : 'Upcoming'].filter(Boolean).join(' · ')}
      actions={
        <>
          {editable && (
            <Button icon="edit" to={`${coursePath(course.id, 'planning')}?edit=${n}`}>
              Edit session plan
            </Button>
          )}
          {editable && (
            <Button className={s.danger} onClick={() => setConfirmDelete(true)}>
              Delete
            </Button>
          )}
          <Button variant="ai" to={`${base}/create-resource?session=${n}`}>
            Prepare session
          </Button>
        </>
      }
    >
      <BackLink to={coursePath(course.id, 'planning')}>All units</BackLink>
      <div className={l.columns}>
        <div className={l.col}>
          <Card aria-labelledby="about-title">
            <div className={s.head}>
              <h2 id="about-title" className="caption-overline text-secondary">
                About this session
              </h2>
              {about && <span className="body-xs text-tertiary tabular">{about.trim().split(/\s+/).length} words</span>}
            </div>
            <p className="body-sm text-primary">{about || 'No description yet. Add one from Edit session plan, or let ✦ Assist with KAI draft it.'}</p>
          </Card>

          <Card aria-labelledby="lo-title">
            <h2 id="lo-title" className="caption-overline text-secondary">
              Learning outcomes
            </h2>
            <ul className={s.bullets}>
              {outcomes.map((o) => (
                <li key={o} className="body-sm text-primary">
                  {/^CO\d/.test(o) ? o : stripCo(o)}
                </li>
              ))}
            </ul>
          </Card>

          <section className={l.listCard} aria-labelledby="mat-title">
            <div className={l.listHead}>
              <div className={l.listHeadText}>
                <h2 id="mat-title" className="heading-sm text-primary">
                  Session materials
                </h2>
              </div>
              <span className="body-xs text-secondary">
                {others.length} {others.length === 1 ? 'attachment' : 'attachments'}
              </span>
            </div>
            {others.map((m) => (
              <div key={m.id} className={l.row}>
                <span className={cx(l.fileIcon, m.kai && l.fileIconAi)} aria-hidden="true">
                  <Icon name={m.kai ? 'sparkles' : 'file'} size={16} />
                </span>
                <div className={l.rowText}>
                  <p className="label-md text-primary">{m.material ?? m.name}</p>
                  <p className={cx('body-xs', m.kai ? 'text-ai' : 'text-secondary')}>{m.kai ? (m.hidden ? 'Created with KAI · draft, not yet reviewed' : 'Created with KAI, reviewed by you') : `${m.kind} · ${m.meta}`}</p>
                </div>
                {m.kai && m.hidden ? (
                  <Button size="sm" variant="ai" to={`${base}/create-resource?session=${n}&step=review`}>
                    Review
                  </Button>
                ) : (
                  <Badge tone={m.hidden ? 'neutral' : 'success'}>{m.hidden ? 'Hidden' : 'Published'}</Badge>
                )}
                <Button size="sm" onClick={() => setPreview(m)}>
                  Preview
                </Button>
              </div>
            ))}
            {others.length === 0 && (
              <div className={l.row}>
                <p className="body-sm text-secondary">No materials for this session yet.</p>
                <Button size="sm" variant="ai" to={`${base}/create-resource?session=${n}`}>
                  Prepare Session with KAI
                </Button>
              </div>
            )}
          </section>

          <section className={l.listCard} aria-labelledby="act-title">
            <div className={l.listHead}>
              <div className={l.listHeadText}>
                <h2 id="act-title" className="heading-sm text-primary">
                  Activities for this session
                </h2>
                <p className="body-xs text-secondary">
                  {nQuiz} {nQuiz === 1 ? 'quiz' : 'quizzes'} · {nAsg} {nAsg === 1 ? 'assignment' : 'assignments'}
                </p>
              </div>
              <Button size="sm" icon="plus" onClick={() => setAdding(true)}>
                Add activity
              </Button>
            </div>
            {linked.map((a) => {
              const b = statusBadge(a);
              return (
                <div key={a.id} className={l.row}>
                  <span className={l.fileIcon} aria-hidden="true">
                    <Icon name={a.kind === 'quiz' ? 'quiz' : 'task'} size={16} />
                  </span>
                  <div className={l.rowText}>
                    <p className="label-md text-primary">
                      {a.label} · {a.topic} <Badge tone="info">{a.kind === 'quiz' ? 'Quiz' : 'Assignment'}</Badge>
                    </p>
                    <p className="body-xs text-secondary">
                      {a.kind === 'quiz' ? `${a.questions.length} questions · ${a.minutes} min${a.closes ? ` · closes ${formatDay(a.closes)}` : ''}` : `Due ${a.due.date}, ${a.due.time} · individual submission`}
                    </p>
                  </div>
                  <Badge tone={b.tone}>{b.label}</Badge>
                  <Button size="sm" to={editorPath(course.id, a)}>
                    {a.kind === 'quiz' ? 'Open quiz' : 'Open'}
                  </Button>
                  <Button
                    size="sm"
                    className={s.danger}
                    onClick={() => {
                      const prev = links;
                      setExtra(course.id, n, { links: links.filter((id) => id !== a.id) });
                      setToast({ message: `${a.label} unlinked from S${n} · it stays in the course`, undo: () => setExtra(course.id, n, { links: prev }) });
                    }}
                  >
                    Unlink
                  </Button>
                </div>
              );
            })}
            {linked.length === 0 && (
              <div className={l.row}>
                <p className="body-sm text-secondary">No quiz or assignment linked to this session yet.</p>
              </div>
            )}
          </section>
        </div>

        <div className={l.col}>
          <Card aria-labelledby="how-title">
            <h2 id="how-title" className="caption-overline text-secondary">
              How it runs
            </h2>
            <span>
              <Badge tone="info">{lab ? 'Lab' : 'In-campus'}</Badge>
            </span>
            <dl className={l.kv}>
              <dt className="body-sm">Where</dt>
              <dd className="body-sm">{room}</dd>
              <dt className="body-sm">Slot</dt>
              <dd className="body-sm">{when || slot}</dd>
            </dl>
          </Card>

          {before && (
            <Card aria-labelledby="before-title" className={s.before}>
              <h2 id="before-title" className="caption-overline text-secondary">
                Before this session
              </h2>
              <p className="body-sm text-primary">{before}</p>
            </Card>
          )}

          <Card aria-labelledby="rec-title">
            <div className={s.head}>
              <h2 id="rec-title" className="caption-overline text-secondary">
                Session recording
              </h2>
              {recording && <span className="body-xs text-tertiary tabular">{recording.meta.split(' · ')[0]}</span>}
            </div>
            {noRec ? (
              <p className="body-sm text-secondary">You chose not to record this session. Students see “No recording for this session”.</p>
            ) : recording ? (
              <>
                <div className={s.player}>
                  <Icon name="play" size={20} />
                  <span className="label-md">{recording.name}</span>
                  <span className="body-xs tabular">0:00 / {recording.meta.split(' · ')[0]}</span>
                </div>
                <div className={s.recFoot}>
                  <span className="body-xs text-secondary tabular">
                    {recording.downloads ?? 0} views · {(extra?.likes ? 1 : 0) + 3} likes
                  </span>
                  <Button size="sm" icon="heart" aria-pressed={!!extra?.likes} onClick={() => setExtra(course.id, n, { likes: !extra?.likes })}>
                    {extra?.likes ? 'Liked' : 'Like'}
                  </Button>
                  <Button size="sm" icon="play" onClick={() => setPreview(recording)}>
                    Play
                  </Button>
                </div>
              </>
            ) : (
              <>
                <p className="body-sm text-secondary">{delivered ? 'No recording uploaded yet.' : 'Upload the recording after class. KAI drafts chapters, a summary and revision questions for you to check.'}</p>
                <span>
                  <Button size="sm" icon="upload" to={`${base}/recording?session=${n}`}>
                    Upload recording
                  </Button>
                </span>
              </>
            )}
          </Card>

          {scorm && (
            <Card aria-labelledby="scorm-title">
              <h2 id="scorm-title" className="caption-overline text-secondary">
                Interactive module
              </h2>
              <p className="label-md text-primary">{scorm.name}</p>
              <p className="body-xs text-secondary">
                {scorm.version} · {scorm.minutes} · {scorm.attempts}
              </p>
              <p className="body-xs text-secondary tabular">
                {scorm.completed} of {course.roster.length} completed{scorm.avg !== null ? ` · average ${scorm.avg}%` : ''}
              </p>
              <Button size="sm" icon="play" to={`${coursePath(course.id, 'resources')}?tab=scorm`}>
                Launch module
              </Button>
            </Card>
          )}

          <section className={l.listCard} aria-labelledby="h5p-title">
            <div className={l.listHead}>
              <div className={l.listHeadText}>
                <h2 id="h5p-title" className="caption-overline text-secondary">
                  H5P interactive content
                </h2>
              </div>
              <Button size="sm" icon="plus" to={`${coursePath(course.id, 'resources')}?tab=h5p`}>
                Add
              </Button>
            </div>
            {h5p.map((h) => (
              <div key={h.id} className={l.row}>
                <div className={l.rowText}>
                  <p className="label-md text-primary">{h.name}</p>
                  <p className="body-xs text-secondary">
                    {h.type}
                    {h.minutes ? ` · ${h.minutes} min` : ''}
                    {h.co ? ` · ${h.co}` : ''}
                    {h.hidden ? ' · hidden from students' : ''}
                  </p>
                </div>
                <Button size="sm" icon="play" to={`${coursePath(course.id, 'resources')}?tab=h5p`}>
                  Open
                </Button>
                <Button
                  size="sm"
                  className={s.danger}
                  onClick={() => {
                    const prev = res.h5p;
                    setResources(course.id, (r) => ({ h5p: r.h5p.filter((x) => x.id !== h.id) }));
                    setToast({ message: `${h.name} deleted`, undo: () => setResources(course.id, () => ({ h5p: prev })) });
                  }}
                >
                  Delete
                </Button>
              </div>
            ))}
            {h5p.length === 0 && (
              <div className={l.row}>
                <p className="body-sm text-secondary">No H5P activities in {unit || 'this unit'} yet.</p>
              </div>
            )}
          </section>

          <Card aria-labelledby="notes-title">
            <h2 id="notes-title" className="caption-overline text-secondary">
              Your notes
            </h2>
            <TextArea aria-label="Your notes" rows={3} placeholder="Only you see these. For example: what landed well, what to change next year." value={noteText} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== null && setExtra(course.id, n, { notes })} />
          </Card>

          <KaiNote source="From the approved syllabus, the session plan and the unit files · drafts only">
            Prepare session drafts notes, slides, a short video and practice questions for S{n}. Nothing reaches students until you publish it.
          </KaiNote>
        </div>
      </div>

      {preview && (
        <Dialog open onClose={() => setPreview(null)} title={preview.name} description={`${preview.kind} · ${preview.meta}`} footer={<Button onClick={() => setPreview(null)}>Close</Button>}>
          <Alert tone="info" title="Preview only">
            {preview.kai && preview.hidden ? 'Draft created with KAI, not yet reviewed. Students cannot see it.' : preview.hidden ? 'Hidden from students.' : 'Visible to students.'} No file viewer is connected in this prototype.
          </Alert>
        </Dialog>
      )}

      {adding && (
        <Dialog open onClose={() => setAdding(false)} title={`Add activity to S${n}`} description="Link a quiz or assignment from this course. Students see it on the session." footer={<Button onClick={() => setAdding(false)}>Done</Button>}>
          <div className={l.dialogBody}>
            {assess.items
              .filter((a) => !links.includes(a.id))
              .map((a) => (
                <div key={a.id} className={s.pick}>
                  <span className="body-sm text-primary">
                    {a.label} · {a.topic}
                  </span>
                  <Badge tone={statusBadge(a).tone}>{statusBadge(a).label}</Badge>
                  <Button
                    size="sm"
                    icon="link"
                    onClick={() => {
                      setExtra(course.id, n, { links: [...links, a.id] });
                      setToast({ message: `${a.label} linked to S${n}` });
                    }}
                  >
                    Link
                  </Button>
                </div>
              ))}
            {assess.items.every((a) => links.includes(a.id)) && <p className="body-sm text-secondary">Every quiz and assignment is already linked.</p>}
            <p className="body-xs text-secondary">Need a new one? Create it from the Quiz or Assignment tab, then link it here.</p>
          </div>
        </Dialog>
      )}

      {confirmDelete && (
        <Dialog
          open
          onClose={() => setConfirmDelete(false)}
          title={`Delete S${n} from the plan?`}
          description={`${topic} is removed from the session plan. You can add it again from Lesson Planning.`}
          footer={
            <>
              <Button onClick={() => setConfirmDelete(false)}>Cancel</Button>
              <Button icon="delete" variant="danger" onClick={deleteSession}>
                Delete session
              </Button>
            </>
          }
        />
      )}

      {toast && <Toast message={toast.message} onClose={() => setToast(null)} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </CourseShell>
  );
}
