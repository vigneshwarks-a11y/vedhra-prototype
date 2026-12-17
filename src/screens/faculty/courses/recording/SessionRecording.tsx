import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Alert, KaiNote } from '@/components/composites';
import { BackLink, Chip, Dialog, Input, PageHeader, SelectField, Stepper, TextArea, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKaiLauncher } from '@/layout/KaiContext';
import { findCourse, CourseNotFound } from '../workspace/CourseShell';
import { findPrepSession, lastDelivered, prepCourse, unitName, type PrepCourse } from '@/data/kaiResource.sample';
import { COVERAGE, announcement, chapters, detected, revisionQuestions, summary, transcript, type CoverageDecision } from '@/data/kaiRecording.sample';
import s from './recording.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const STEPS = ['Upload', 'Transcript & coverage', 'Confirm & share'];
const LAUNCHER = { context: 'Session recording', suggestions: ['What did I not cover in this session?', 'Draft an announcement for the recording'] as [string, string] };
type FileInfo = { name: string; mb: number; sample: boolean };
const mmss = (x: number) => `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;

/**
 * Session recording (faculty, UC-07). Route /courses/:courseId/recording?session=<id|number>.
 * Upload (choose a file, use the sample or record live; resumable upload) → Transcript & coverage (transcript,
 * chapters and trims, summary, announcement, revision questions, coverage decision per planned topic) →
 * Confirm & share → success. KAI drafts everything from the session plan (sample, no transcription service);
 * nothing reaches students until the faculty member confirms.
 */
export function SessionRecording() {
  const course = findCourse(useParams().courseId);
  const [params] = useSearchParams();
  if (!course) return <CourseNotFound />;
  const c = prepCourse(course.id, course.title, course.code);
  return <Flow key={params.get('session') ?? ''} c={c} courseId={course.id} title={course.title} initial={params.get('session')} />;
}

function Flow({ c, courseId, title, initial }: { c: PrepCourse; courseId: string; title: string; initial: string | null }) {
  usePageBreadcrumb(`Courses / ${c.code} / Session recording`);
  useKaiLauncher(LAUNCHER);
  const recordable = c.sessions.filter((x) => x.status !== 'planned');
  const start = findPrepSession(c, initial);
  const [sid, setSid] = useState((start && start.status !== 'planned' ? start : lastDelivered(c)).id);
  const w = c.sessions.find((x) => x.id === sid)!;
  const next = c.sessions.find((x) => x.n > w.n);

  const [step, setStep] = useState(0);
  const [file, setFile] = useState<FileInfo | null>(null);
  const [prog, setProg] = useState(0);
  const [phase, setPhase] = useState<'idle' | 'uploading' | 'paused' | 'processing'>('idle');
  const [err, setErr] = useState('');
  const [live, setLive] = useState(false);
  const [sec, setSec] = useState(0);
  const [noTranscript, setNoTranscript] = useState(false);
  const [hide, setHide] = useState<Record<number, boolean>>({});
  const [cuts, setCuts] = useState<{ a: string; b: string }[]>([]);
  const [trim, setTrim] = useState(false);
  const [cov, setCov] = useState<Record<number, CoverageDecision>>({});
  const [att, setAtt] = useState(false);
  const [ann, setAnn] = useState('');
  const [ok, setOk] = useState(false);
  const [done, setDone] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const proc = useRef<number>();

  const tr = useMemo(() => transcript(w), [w]);
  const ch = useMemo(() => chapters(w), [w]);
  const qs = useMemo(() => revisionQuestions(w), [w]);
  useEffect(() => setAnn(announcement(w, c.code)), [w, c.code]);

  // Upload ticks; interruption pauses; at 100% KAI processes, then the transcript step opens
  useEffect(() => {
    if (phase !== 'uploading') return;
    const id = window.setInterval(() => setProg((p) => Math.min(100, p + 8)), 180);
    return () => window.clearInterval(id);
  }, [phase]);
  useEffect(() => {
    if (phase === 'uploading' && prog >= 100) {
      setPhase('processing');
      proc.current = window.setTimeout(() => {
        setPhase('idle');
        setStep(1);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }, 1400);
    }
  }, [prog, phase]);
  useEffect(() => () => window.clearTimeout(proc.current), []);
  useEffect(() => {
    if (!live) return;
    const id = window.setInterval(() => setSec((x) => x + 1), 1000);
    return () => window.clearInterval(id);
  }, [live]);

  const pickSession = (v: string) => {
    setSid(v);
    setCov({});
    setHide({});
    setCuts([]);
    setErr('');
  };
  const upload = () => {
    if (!file) return setErr('Choose a recording, use the sample or record this class live first.');
    setErr('');
    setProg(0);
    setPhase('uploading');
  };
  const goStep = (n: number) => {
    if (n === 2) {
      const missing = w.outcomes.filter((_, i) => !cov[i]).length;
      if (missing) return setErr(`Mark every planned topic first (${missing} of ${w.outcomes.length} still to decide).`);
    }
    setErr('');
    setStep(n);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const share = () => {
    if (!ok) return setErr('Confirm that you’ve reviewed the transcript and coverage before sharing.');
    setErr('');
    setDone(true);
    setToast(`Shared with ${c.code} students. Coverage updated for S${w.n}.`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const reset = () => {
    setStep(0);
    setFile(null);
    setProg(0);
    setPhase('idle');
    setCov({});
    setHide({});
    setCuts([]);
    setOk(false);
    setAtt(false);
    setNoTranscript(false);
    setDone(false);
  };

  const notCovered = w.outcomes.filter((_, i) => cov[i] && cov[i] !== 'Covered');
  const hidden = ch.filter((_, i) => hide[i]);
  const decided = w.outcomes.filter((_, i) => cov[i]).length;

  return (
    <div className={s.page}>
      <BackLink to={`/courses/${courseId}/lesson-planning`}>{title} · Lesson Planning</BackLink>
      <PageHeader
        title="Session recording"
        subtitle={`${c.code} · ${unitName(c, w.unitId)} · S${w.n} ${w.topic} · ${w.date}`}
        actions={
          <Button icon="sparkles" to={`/courses/${courseId}/create-resource?session=${next?.id ?? w.id}`}>
            Prepare Session with KAI
          </Button>
        }
      />
      <div className={s.stepper}>
        <Stepper steps={STEPS} current={done ? 3 : step} />
      </div>

      {done ? (
        <section className={s.success} aria-labelledby="rec-done">
          <span className={s.successIcon} aria-hidden="true">
            <Icon name="check" size={24} />
          </span>
          <h2 id="rec-done" className="heading-lg text-primary">
            Shared with {c.code} students
          </h2>
          <p className="body-sm text-secondary">The S{w.n} recording is in {c.code} › Lesson Planning › S{w.n} › Materials. Labelled “Created with KAI, reviewed by you”.</p>
          <ul className={s.doneList}>
            <li>
              <Icon name="video" size={16} /> Recording ({file?.mb ?? 48} MB){hidden.length || cuts.length ? `, ${hidden.length} chapter${hidden.length === 1 ? '' : 's'} hidden and ${cuts.length} cut${cuts.length === 1 ? '' : 's'}` : ''}
            </li>
            <li>
              <Icon name="file" size={16} /> {noTranscript ? 'Transcript not shared (your choice)' : 'Transcript with timestamps'} · summary
            </li>
            <li>
              <Icon name="bell" size={16} /> Announcement posted to {c.code} students
            </li>
            <li>
              <Icon name="quiz" size={16} /> 5 revision questions added to the question bank as approved
            </li>
            <li>
              <Icon name="chart" size={16} /> Coverage for S{w.n}: {w.outcomes.filter((_, i) => cov[i] === 'Covered').length} covered, {w.outcomes.filter((_, i) => cov[i] === 'Partly covered').length} partly, {w.outcomes.filter((_, i) => cov[i] === 'Not covered').length} not covered
            </li>
            {notCovered.length > 0 && next && (
              <li>
                <Icon name="arrow-right" size={16} /> Carried forward to S{next.n} ({next.date}): {notCovered.map((o) => o.replace(/^CO\d+\s*·\s*/, '')).join('; ')}
              </li>
            )}
            {att && (
              <li>
                <Icon name="attendance" size={16} /> Attendance confirmed for S{w.n}
              </li>
            )}
          </ul>
          <div className={s.actions}>
            <Button variant="primary" to={`/courses/${courseId}/lesson-planning`}>
              Back to sessions
            </Button>
            {next && (
              <Button icon="sparkles" to={`/courses/${courseId}/create-resource?session=${next.id}`}>
                Prepare S{next.n} with KAI
              </Button>
            )}
            <Button icon="upload" onClick={reset}>
              Upload another recording
            </Button>
          </div>
        </section>
      ) : step === 0 ? (
        <section className={s.card} aria-label="Upload">
          <Alert tone="info" title="Recording notice">
            Students are told the session is recorded. KAI transcribes the recording with timestamps and drafts chapters, a summary and revision questions (sample transcript in this prototype).
          </Alert>
          <label className={s.field}>
            <span className="label-md text-primary">Session</span>
            <SelectField label="Session" value={sid} onChange={pickSession} disabled={phase !== 'idle'} options={recordable.map((x) => ({ value: x.id, label: `S${x.n} · ${x.topic} · ${x.date}${x.status === 'today' ? ' (today)' : ' (delivered)'}` }))} />
          </label>
          <div className={s.sourceRow}>
            <label className={cx(s.fileBtn, phase !== 'idle' && s.fileBtnOff)}>
              <input
                type="file"
                accept="video/*,audio/*"
                className="visually-hidden"
                disabled={phase !== 'idle'}
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) (setFile({ name: f.name, mb: Math.max(1, Math.round(f.size / 1048576)), sample: false }), setProg(0), setErr(''));
                  e.target.value = '';
                }}
              />
              <Icon name="upload" size={16} /> <span className="label-md">Choose recording</span>
            </label>
            <Button disabled={phase !== 'idle'} icon="video" onClick={() => (setFile({ name: `PSY-301-S${w.n}-recording.webm`, mb: 48, sample: true }), setProg(0), setErr(''))}>
              Use sample recording
            </Button>
            <Button disabled={phase !== 'idle'} icon="mic" onClick={() => (setSec(0), setLive(true))}>
              Record this class live
            </Button>
          </div>
          <p className="body-sm text-secondary">
            {file ? (
              <>
                <Icon name="file" size={14} /> {file.name} · {file.mb} MB
              </>
            ) : (
              'No file chosen. Upload the file from the classroom device, Zoom or Meet, or record live from the classroom device (simulated).'
            )}
          </p>
          {phase !== 'idle' && (
            <div className={s.progress}>
              <div className={s.bar} role="progressbar" aria-valuenow={prog} aria-valuemin={0} aria-valuemax={100} aria-label="Upload progress">
                <span style={{ width: `${prog}%` }} className={cx(phase === 'paused' && s.barPaused)} />
              </div>
              <div className={s.progressRow}>
                <span className="body-sm text-secondary tabular" aria-live="polite">
                  {phase === 'processing' ? 'Processing: KAI is transcribing and matching the session plan…' : phase === 'paused' ? `Interrupted at ${prog}%. Nothing is lost.` : `Uploading ${prog}%`}
                </span>
                {phase === 'uploading' && (
                  <Button size="sm" icon="close" onClick={() => (setPhase('paused'), setToast(`Upload interrupted. Resume continues from ${prog}%.`))}>
                    Simulate interruption
                  </Button>
                )}
                {phase === 'paused' && (
                  <Button size="sm" icon="refresh" onClick={() => (setPhase('uploading'), setToast('Resuming upload'))}>
                    Resume upload
                  </Button>
                )}
              </div>
            </div>
          )}
          {err && <Alert title="Can’t upload yet">{err}</Alert>}
          <div className={s.footer}>
            <Button to={`/courses/${courseId}/lesson-planning`}>Cancel</Button>
            <span className={s.grow} />
            <Button variant="primary" icon="upload" disabled={phase !== 'idle'} onClick={upload}>
              Upload and process
            </Button>
          </div>
        </section>
      ) : step === 1 ? (
        <section className={s.card} aria-label="Transcript and coverage">
          <div className={s.warn}>
            <Alert tone="warning" title="Sample output · poor audio detected 08:45–09:25">
              Review that part of the transcript before sharing.
            </Alert>
            <label className={s.toggle}>
              <input type="checkbox" checked={noTranscript} onChange={(e) => setNoTranscript(e.target.checked)} />
              <span className="label-md text-primary">Share the video without the transcript</span>
            </label>
          </div>
          <div className={s.cols}>
            <div className={s.pane}>
              <h2 className="heading-sm text-primary">Transcript</h2>
              <ol className={cx(s.transcript, noTranscript && s.dim)}>
                {tr.map((l) => (
                  <li key={l.t} className={cx(l.low && s.low)}>
                    <b className="tabular">{l.t}</b> <span>{l.text}</span>
                  </li>
                ))}
              </ol>
              <div className={s.paneHead}>
                <h3 className="heading-sm text-primary">Chapters</h3>
                <span className="body-xs text-tertiary">Untick to hide a segment from students</span>
                <span className={s.grow} />
                <Button size="sm" icon="edit" onClick={() => setTrim(true)}>
                  Trim by time
                </Button>
              </div>
              <ul className={s.chapters}>
                {ch.map((x, i) => (
                  <li key={x}>
                    <label>
                      <input type="checkbox" checked={!hide[i]} onChange={(e) => setHide((h) => ({ ...h, [i]: !e.target.checked }))} />
                      <span className={cx('body-sm', hide[i] ? 'text-tertiary' : 'text-primary')}>{x}</span>
                      {hide[i] && <Badge tone="neutral">Hidden</Badge>}
                    </label>
                  </li>
                ))}
              </ul>
              {cuts.length > 0 && (
                <p className="body-xs text-secondary">
                  Cut from the shared video: {cuts.map((x) => `${x.a}–${x.b}`).join(', ')}
                </p>
              )}
            </div>
            <div className={s.pane}>
              <h2 className="heading-sm text-primary">Summary</h2>
              <p className="body-sm text-primary">{summary(w)}</p>
              <h3 className="heading-sm text-primary">Announcement draft</h3>
              <TextArea aria-label="Announcement draft" rows={4} value={ann} onChange={(e) => setAnn(e.target.value)} />
              <h3 className="heading-sm text-primary">Five revision questions</h3>
              <ol className={cx('body-sm text-primary', s.qs)}>
                {qs.map((q) => (
                  <li key={q}>{q}</li>
                ))}
              </ol>
              <p className="body-xs text-tertiary">Added to the {c.code} question bank as approved when you share.</p>
            </div>
          </div>

          <h2 className="heading-sm text-primary">Coverage against the session plan</h2>
          <div className={t.wrap}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th scope="col">Planned topic</th>
                  <th scope="col">Detected in transcript</th>
                  <th scope="col">Your decision</th>
                </tr>
              </thead>
              <tbody>
                {w.outcomes.map((o, i) => (
                  <tr key={o} className={cx(err && !cov[i] && s.missing)}>
                    <td>{o}</td>
                    <td className="body-xs text-secondary">{detected(w, i)}</td>
                    <td>
                      <div className={s.decide} role="group" aria-label={`Decision for ${o}`}>
                        {COVERAGE.map((v) => (
                          <Chip key={v} solid selected={cov[i] === v} onClick={() => (setCov((x) => ({ ...x, [i]: v })), setErr(''))}>
                            {v}
                          </Chip>
                        ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="body-xs text-tertiary">
            {decided} of {w.outcomes.length} decided · every planned topic needs a decision. Anything not fully covered is carried forward to the next session.
          </p>
          <label className={s.toggle}>
            <input type="checkbox" checked={att} onChange={(e) => setAtt(e.target.checked)} />
            <span className="body-sm text-primary">Confirm attendance for this session (optional)</span>
          </label>
          {err && <Alert title="Can’t continue yet">{err}</Alert>}
          <div className={s.footer}>
            <Button icon="chevron-left" onClick={() => goStep(0)}>
              Back
            </Button>
            <span className={s.grow} />
            <Button variant="primary" icon="arrow-right" onClick={() => goStep(2)}>
              Continue
            </Button>
          </div>
        </section>
      ) : (
        <section className={s.card} aria-label="Confirm and share">
          <p className="body-sm text-primary">Sharing publishes the following to {c.code} students and updates the plan for S{w.n}:</p>
          <ul className={s.doneList}>
            <li>
              <Icon name="video" size={16} /> Recording ({file?.mb ?? 48} MB)
              {hidden.length ? `, without ${hidden.length} hidden chapter${hidden.length > 1 ? 's' : ''} (${hidden.join('; ')})` : ''}
              {cuts.length ? `, ${cuts.length} cut${cuts.length > 1 ? 's' : ''} (${cuts.map((x) => `${x.a}–${x.b}`).join(', ')})` : ''}
            </li>
            <li>
              <Icon name="file" size={16} /> {noTranscript ? 'No transcript: you chose to share the video without it' : 'Transcript with timestamps'} · summary
            </li>
            <li>
              <Icon name="bell" size={16} /> Announcement: “{ann}”
            </li>
            <li>
              <Icon name="quiz" size={16} /> 5 revision questions into the question bank
            </li>
            <li>
              <Icon name="chart" size={16} /> Coverage: {w.outcomes.map((o, i) => `${o.replace(/^CO\d+\s*·\s*/, '')} · ${cov[i]}`).join(' / ')}
            </li>
            {att && (
              <li>
                <Icon name="attendance" size={16} /> Attendance confirmed for S{w.n}
              </li>
            )}
          </ul>
          {notCovered.length > 0 && (
            <KaiNote source="From your coverage decisions">
              {notCovered.length} topic{notCovered.length > 1 ? 's' : ''} not fully covered will be carried forward to {next ? `S${next.n} · ${next.topic} (${next.date})` : 'the next session'}: {notCovered.map((o) => o.replace(/^CO\d+\s*·\s*/, '')).join('; ')}.
            </KaiNote>
          )}
          <label className={s.toggle}>
            <input type="checkbox" checked={ok} onChange={(e) => (setOk(e.target.checked), setErr(''))} />
            <span className="label-md text-primary">I’ve reviewed the transcript and coverage; share with students</span>
          </label>
          {err && <Alert title="Can’t share yet">{err}</Alert>}
          <div className={s.footer}>
            <Button icon="chevron-left" onClick={() => goStep(1)}>
              Back
            </Button>
            <span className={s.grow} />
            <Button variant="primary" icon="send" onClick={share}>
              Confirm and share
            </Button>
          </div>
        </section>
      )}

      <Dialog
        open={live}
        onClose={() => setLive(false)}
        width={440}
        title="Recording this class"
        description="Classroom device LH-204 · microphone on · students see “This session is recorded”. Simulated."
        footer={
          <>
            <Button onClick={() => setLive(false)}>Cancel</Button>
            <Button
              variant="primary"
              icon="check"
              onClick={() => {
                setLive(false);
                setFile({ name: `LH-204-live-S${w.n}.webm`, mb: Math.max(1, Math.round(sec * 0.9)), sample: true });
                setProg(0);
                setErr('');
                setToast('Recording saved from the classroom device. Choose Upload and process.');
              }}
            >
              Stop and save
            </Button>
          </>
        }
      >
        <p className={s.timer} aria-live="off">
          <span className={s.recDot} aria-hidden="true" /> <span className="tabular">{mmss(sec)}</span>
        </p>
      </Dialog>
      <TrimDialog open={trim} cuts={cuts} onAdd={(x) => setCuts((cs) => [...cs, x])} onRemove={(i) => setCuts((cs) => cs.filter((_, j) => j !== i))} onClose={() => setTrim(false)} />
      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </div>
  );
}

function TrimDialog({ open, cuts, onAdd, onRemove, onClose }: { open: boolean; cuts: { a: string; b: string }[]; onAdd: (c: { a: string; b: string }) => void; onRemove: (i: number) => void; onClose: () => void }) {
  const [a, setA] = useState('08:45');
  const [b, setB] = useState('09:25');
  const [err, setErr] = useState('');
  const add = () => {
    const ok = /^\d{1,2}:\d{2}$/.test(a) && /^\d{1,2}:\d{2}$/.test(b);
    const sec = (x: string) => Number(x.split(':')[0]) * 60 + Number(x.split(':')[1]);
    if (!ok || sec(a) >= sec(b)) return setErr('Enter a start and end time as mm:ss, with the start before the end.');
    setErr('');
    onAdd({ a, b });
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Trim the shared video"
      description="Cut parts you don’t want students to see, for example a private conversation. Cuts apply to the video and the transcript."
      footer={
        <Button variant="primary" onClick={onClose}>
          Done
        </Button>
      }
    >
      <div className={s.trimRow}>
        <label className={s.field}>
          <span className="label-md text-primary">From (mm:ss)</span>
          <Input aria-label="From" value={a} onChange={(e) => setA(e.target.value)} />
        </label>
        <label className={s.field}>
          <span className="label-md text-primary">To (mm:ss)</span>
          <Input aria-label="To" value={b} onChange={(e) => setB(e.target.value)} />
        </label>
        <Button icon="plus" onClick={add}>
          Add cut
        </Button>
      </div>
      {err && <Alert title="Check the times">{err}</Alert>}
      {cuts.length ? (
        <ul className={s.cuts}>
          {cuts.map((x, i) => (
            <li key={`${x.a}${x.b}${i}`}>
              <span className="body-sm tabular">
                {x.a}–{x.b}
              </span>
              <Button size="sm" icon="delete" onClick={() => onRemove(i)} aria-label={`Remove cut ${x.a} to ${x.b}`}>
                Remove
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="body-sm text-tertiary">No cuts yet.</p>
      )}
    </Dialog>
  );
}
