import { useCallback, useEffect, useMemo, useState } from 'react';
import { InfoTip } from '@/components/InfoTip';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Alert, KaiNote, StatStrip } from '@/components/composites';
import { BackLink, Dialog, EmptyState, Input, Toast } from '@/components/controls';
import { KaiBuilder } from '@/components/kai/KaiBuilder';
import { Badge, type BadgeTone } from '@/components/primitives';
import t from '@/components/table.module.css';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { INTERNAL_COURSES, PHOTO_READS, type InternalCourse } from '@/data/internal.sample';
import { cellError, loadSaved, writeSaved, type MarkValues } from './store';
import { hodViewOf } from '@/store/internalMarks';
import { markScripts, questionsOf } from './kaiMarking';
import s from './Internal.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type Draft = { value: number; unsure?: boolean; reason?: string };
type Drafts = Record<string, Draft>;
const dkey = (roll: string, comp: string) => `${roll}:${comp}`;
const fmt = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

export function EnterMarks() {
  const { courseId = '' } = useParams();
  const course = INTERNAL_COURSES.find((c) => c.id === courseId);
  usePageBreadcrumb(`Internal exam / ${course?.code ?? 'Not found'}`);
  useKaiLauncher({
    context: 'About Internal exam',
    suggestions: ['Mark the scanned answer scripts', 'Flag outliers before I submit'],
  });

  return (
    <div className={s.page}>
      <BackLink to="/internal-exam">Back to Internal Exam</BackLink>
      {course ? (
        <MarksEditor key={course.id} course={course} />
      ) : (
        <section className={s.card}>
          <h1 className="visually-hidden">Enter internal marks</h1>
          <EmptyState
            icon="search"
            title="Course not found"
            body="This course is not in your internal exam list."
            action={<Button size="sm" to="/internal-exam">Back to Internal Exam</Button>}
          />
        </section>
      )}
    </div>
  );
}

function MarksEditor({ course }: { course: InternalCourse }) {
  const navigate = useNavigate();
  const location = useLocation();
  const saved = useMemo(() => loadSaved(course.id), [course.id]);
  const [values, setValues] = useState<MarkValues>(saved?.values ?? {});
  const [savedJson, setSavedJson] = useState(JSON.stringify(saved?.values ?? {}));
  const [submitted, setSubmitted] = useState(!!saved?.submitted);
  const hodView = hodViewOf(course.id);
  const [drafts, setDrafts] = useState<Drafts>(() =>
    !saved && course.kaiDrafts
      ? Object.fromEntries(course.kaiDrafts.cells.map((c) => [dkey(c.roll, c.component), { value: c.value, unsure: c.unsure, reason: c.reason }]))
      : {},
  );
  const [draftSource, setDraftSource] = useState(course.kaiDrafts?.source ?? '');
  const [query, setQuery] = useState('');
  const [photoOpen, setPhotoOpen] = useState(!!(location.state as { importPhoto?: boolean } | null)?.importPhoto && course.students.length > 0);
  const [confirm, setConfirm] = useState<'leave' | 'submit' | null>(null);
  const [toast, setToast] = useState<{ message: string; tone?: 'success'; undo?: () => void } | null>(null);
  /** Submit pressed while marks are missing: Alert under the header card + blank cells outlined (Figma F07.1b 93:10353). */
  const [blocked, setBlocked] = useState(false);
  const closeToast = useCallback(() => setToast(null), []);

  // Clear the one-shot "open photo import" flag so a reload does not reopen it.
  useEffect(() => {
    if ((location.state as { importPhoto?: boolean } | null)?.importPhoto) navigate('.', { replace: true, state: null });
  }, [location.state, navigate]);

  const comps = course.components;
  const maxTotal = comps.reduce((n, c) => n + c.max, 0);

  /* ── Derived rows ── */
  const rows = course.students.map((st) => {
    const cells = comps.map((c) => {
      const raw = values[st.roll]?.[c.key] ?? '';
      const draft = raw === '' ? drafts[dkey(st.roll, c.key)] : undefined;
      return { comp: c, raw, err: cellError(raw, c.max), draft };
    });
    const filled = cells.filter((c) => c.raw.trim() !== '' && !c.err);
    const errors = cells.filter((c) => c.err).length;
    const hasDraft = cells.some((c) => c.draft);
    const complete = filled.length === comps.length;
    const total = filled.reduce((n, c) => n + Number(c.raw), 0);
    let status: { label: string; tone: BadgeTone };
    if (submitted) status = { label: 'Submitted', tone: 'success' };
    else if (errors) status = { label: 'Check marks', tone: 'danger' };
    else if (hasDraft) status = { label: 'KAI draft', tone: 'ai' };
    else if (complete) status = { label: 'Complete', tone: 'success' };
    else if (filled.length) status = { label: 'Partial', tone: 'warning' };
    else status = { label: 'Not entered', tone: 'neutral' };
    return { st, cells, errors, complete, total, status };
  });
  const completeRows = rows.filter((r) => r.complete);
  const avg = completeRows.length ? completeRows.reduce((n, r) => n + r.total, 0) / completeRows.length : null;
  const errorCount = rows.reduce((n, r) => n + r.errors, 0);
  const draftCount = Object.keys(drafts).filter((k) => {
    const [roll, comp] = k.split(':');
    return (values[roll]?.[comp] ?? '') === '';
  }).length;
  const unsureCount = Object.entries(drafts).filter(([k, d]) => {
    const [roll, comp] = k.split(':');
    return d.unsure && (values[roll]?.[comp] ?? '') === '';
  }).length;
  const dirty = JSON.stringify(values) !== savedJson;
  const n = course.students.length;

  const q = query.trim().toLowerCase();
  const visible = rows.filter((r) => !q || r.st.name.toLowerCase().includes(q) || r.st.roll.toLowerCase().includes(q));

  /* ── Actions ── */
  const setCell = (roll: string, comp: string, raw: string) => {
    setValues((v) => ({ ...v, [roll]: { ...v[roll], [comp]: raw } }));
    setDrafts((d) => {
      if (!d[dkey(roll, comp)]) return d;
      const next = { ...d };
      delete next[dkey(roll, comp)];
      return next;
    });
  };
  const acceptDrafts = (which: 'confident' | string) => {
    const take = Object.entries(drafts).filter(([k, d]) => (which === 'confident' ? !d.unsure : k === which));
    if (!take.length) return;
    setValues((v) => {
      const next = { ...v };
      take.forEach(([k, d]) => {
        const [roll, comp] = k.split(':');
        next[roll] = { ...next[roll], [comp]: fmt(d.value) };
      });
      return next;
    });
    setDrafts((d) => {
      const next = { ...d };
      take.forEach(([k]) => delete next[k]);
      return next;
    });
  };
  const discardDrafts = () => {
    const prev = drafts;
    setDrafts({});
    setToast({ message: `${draftCount} KAI ${draftCount === 1 ? 'draft' : 'drafts'} discarded`, undo: () => setDrafts(prev) });
  };
  const saveDraft = () => {
    const ok = writeSaved(course.id, { values, savedAt: new Date().toISOString() });
    setSavedJson(JSON.stringify(values));
    setToast(ok ? { message: 'Draft saved.', tone: 'success' } : { message: 'Draft kept for this visit only (browser storage is off)' });
  };
  const submit = () => {
    writeSaved(course.id, { values, savedAt: new Date().toISOString(), submitted: true });
    setSavedJson(JSON.stringify(values));
    setSubmitted(true);
    setConfirm(null);
    setToast({
      message: `Marks for ${n} students submitted (local)`,
      undo: () => {
        writeSaved(course.id, { values, savedAt: new Date().toISOString() });
        setSubmitted(false);
      },
    });
  };
  const reopen = () => {
    writeSaved(course.id, { values, savedAt: new Date().toISOString() });
    setSubmitted(false);
    setToast({ message: 'Marks reopened for editing' });
  };
  const leave = () => (dirty || draftCount ? setConfirm('leave') : navigate('/internal-exam'));
  const fillFromPhoto = () => {
    const read = PHOTO_READS[course.id];
    if (!read) return;
    const next: Drafts = { ...drafts };
    course.students.forEach((st) => {
      comps.forEach((c, i) => {
        const v = read.rows[st.roll]?.[i];
        if (v === undefined || (values[st.roll]?.[c.key] ?? '') !== '') return;
        const u = read.unsure.find((x) => x.roll === st.roll && x.component === c.key);
        next[dkey(st.roll, c.key)] = { value: v, unsure: !!u, reason: u?.reason };
      });
    });
    setDrafts(next);
    setDraftSource(`from ${read.file} · read just now`);
    setPhotoOpen(false);
  };
  /** KAI marked the scanned scripts for one component: those marks go in as drafts (blank cells only) */
  const fillFromScripts = (compKey: string) => {
    const run = markScripts(course, compKey);
    if (!run) return;
    const next: Drafts = { ...drafts };
    run.rows.forEach((m) => {
      if (m.missing || (values[m.roll]?.[compKey] ?? '') !== '') return;
      next[dkey(m.roll, compKey)] = { value: m.total, unsure: !!m.unsure, reason: m.unsure };
    });
    setDrafts(next);
    const comp = comps.find((c) => c.key === compKey);
    setDraftSource(`marked ${comp?.label ?? ''} from ${run.file} against your mark scheme`);
    setPhotoOpen(false);
    const missing = run.rows.filter((m) => m.missing).length;
    if (missing) setToast({ message: `${missing} ${missing === 1 ? 'script was' : 'scripts were'} not in the bundle; ${missing === 1 ? 'that cell stays' : 'those cells stay'} blank` });
  };

  /* ── Why Save / Submit cannot go ahead (always in words) ── */
  const saveReason = submitted
    ? 'Submitted marks are locked.'
    : errorCount
      ? `Fix ${errorCount} ${errorCount === 1 ? 'mark' : 'marks'} before saving.`
      : null;
  const blankRows = rows.filter((r) => !r.complete).length;
  const submitProblem = submitted
    ? null
    : errorCount
      ? `${errorCount} ${errorCount === 1 ? 'mark is' : 'marks are'} out of range. Fix ${errorCount === 1 ? 'it' : 'them'} before submitting.`
      : blankRows
        ? `${blankRows} ${blankRows === 1 ? 'student has' : 'students have'} blank components. Submitting needs every mark; save as draft to keep partial work.`
        : draftCount
          ? `${draftCount} KAI ${draftCount === 1 ? 'draft is' : 'drafts are'} not accepted yet. Accept or discard ${draftCount === 1 ? 'it' : 'them'} before submitting.`
          : null;
  const showBlocked = blocked && !!submitProblem;
  const trySubmit = () => {
    if (submitProblem) setBlocked(true);
    else {
      setBlocked(false);
      setConfirm('submit');
    }
  };

  if (n === 0) {
    return (
      <>
        <CourseHeader course={course} />
        <section className={s.card}>
          <EmptyState
            icon="users"
            title="No students enrolled yet"
            body={`Enrolment is still open for ${course.code}. Marks can be entered once students join.`}
            action={<Button size="sm" to="/internal-exam">Back to Internal Exam</Button>}
          />
        </section>
      </>
    );
  }

  return (
    <>
      <div className={s.headerCard}>
        <div className={s.headerText}>
          <h1 className="heading-lg text-primary">Enter Internal Marks</h1>
          <p className="body-sm text-secondary">
            {course.code} · {course.name}
          </p>
        </div>
        <Button variant="ai" disabled={submitted} title={submitted ? 'Submitted marks are locked' : undefined} onClick={() => setPhotoOpen(true)}>
          Fill marks with KAI
        </Button>
        <Button onClick={leave}>Cancel</Button>
        {submitted ? (
          <Button onClick={reopen}>Reopen for editing</Button>
        ) : (
          <Button disabled={!!saveReason} title={saveReason ?? undefined} onClick={saveDraft}>
            Save as draft
          </Button>
        )}
        <Button variant="primary" disabled={submitted} title={submitted ? 'Already submitted' : undefined} onClick={trySubmit}>
          {submitted ? 'Submitted (local)' : 'Submit (local)'}
        </Button>
      </div>

      {showBlocked && <Alert title="Can't submit yet">{submitProblem}</Alert>}
      {!submitted && hodView?.kind === 'returned' && (
        <Alert tone="warning" title="Returned by your HOD">
          {hodView.note}
        </Alert>
      )}
      {submitted && hodView?.kind === 'approved' && <Alert tone="success" title="Approved by your HOD">Sent to the exam cell {hodView.at.replace('Today, ', 'today at ')}.</Alert>}

      <CourseHeader course={course} metaOnly />

      <StatStrip
        variant="compact"
        label="Marks summary"
        stats={[
          { label: 'Students', value: String(n) },
          { label: 'Completed', value: `${completeRows.length} of ${n}` },
          { label: 'Class average', value: avg === null ? 'No complete rows' : `${fmt(Math.round(avg * 10) / 10)} of ${maxTotal}` },
        ]}
      />

      {draftCount > 0 ? (
        <KaiNote
          role="status"
          source={<>KAI {draftSource} · nothing is saved until you confirm</>}
          actions={
            <>
              {draftCount - unsureCount > 0 && (
                <Button size="sm" onClick={() => acceptDrafts('confident')}>
                  Accept {draftCount - unsureCount} {draftCount - unsureCount === 1 ? 'draft' : 'drafts'}
                </Button>
              )}
              <Button size="sm" onClick={discardDrafts}>
                Discard drafts
              </Button>
            </>
          }
        >
          {draftCount} {draftCount === 1 ? 'mark is' : 'marks are'} drafted in the grid (dashed).{' '}
          {unsureCount > 0
            ? `${unsureCount} ${unsureCount === 1 ? 'cell is' : 'cells are'} unsure and highlighted in amber; check ${unsureCount === 1 ? 'it' : 'them'} before saving.`
            : 'Review them before accepting.'}
        </KaiNote>
      ) : null}

      <section className={s.card} aria-label="Marks grid">
        <div className={s.gridTools}>
          <Input icon="search" width={260} placeholder="Search students" aria-label="Search students" value={query} onChange={(e) => setQuery(e.target.value)} />
          <span />
          <span className="body-xs text-secondary">Blank cells stay unmarked in drafts.</span>
        </div>

        {visible.length === 0 ? (
          <EmptyState
            icon="search"
            title="No students match"
            body={`Nothing matches “${query}”. Search by name or roll number.`}
            action={
              <Button size="sm" onClick={() => setQuery('')}>
                Clear search
              </Button>
            }
          />
        ) : (
          <div className={cx(t.wrap, s.tableWrap)}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th scope="col" className={s.colRoll}>Roll no.</th>
                  <th scope="col">Student</th>
                  {comps.map((c) => (
                    <th key={c.key} scope="col" className={s.colComp}>
                      {c.label} /{c.max}
                    </th>
                  ))}
                  <th scope="col" className={s.colTotal}>Total /{maxTotal}</th>
                  <th scope="col" className={s.colStatus}>Status</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((r) => (
                  <tr key={r.st.roll}>
                    <td className="label-md tabular">
                      {r.st.roll}
                    </td>
                    <th scope="row" className={cx('body-sm', s.rowHead)}>
                      {r.st.name}
                    </th>
                    {r.cells.map((c) => {
                      const id = `${r.st.roll}-${c.comp.key}`;
                      const shownValue = c.raw !== '' ? c.raw : c.draft ? fmt(c.draft.value) : '';
                      return (
                        <td key={c.comp.key}>
                          <div className={s.cellWrap}>
                            <input
                              id={id}
                              className={cx(
                                s.cellInput,
                                c.err && s.cellError,
                                showBlocked && c.raw.trim() === '' && !c.draft && s.cellMissing,
                                c.draft && (c.draft.unsure ? s.cellUnsure : s.cellDraft),
                              )}
                              inputMode="decimal"
                              autoComplete="off"
                              disabled={submitted}
                              value={shownValue}
                              aria-label={`${c.comp.label} for ${r.st.name}, out of ${c.comp.max}${c.draft ? `, KAI draft${c.draft.unsure ? ', unsure' : ''}` : ''}`}
                              aria-invalid={!!c.err || (showBlocked && c.raw.trim() === '' && !c.draft) || undefined}
                              aria-describedby={c.err || c.draft?.unsure ? `${id}-msg` : undefined}
                              onChange={(e) => setCell(r.st.roll, c.comp.key, e.target.value)}
                            />
                            {c.err && (
                              <span id={`${id}-msg`} className={s.cellMsg} role="alert">
                                {c.err}
                              </span>
                            )}
                            {c.draft?.unsure && (
                              <span id={`${id}-msg`} className={s.cellHint} title={c.draft.reason}>
                                Unsure ·
                                <button type="button" className={s.keepBtn} onClick={() => acceptDrafts(dkey(r.st.roll, c.comp.key))}>
                                  Keep {fmt(c.draft.value)}
                                </button>
                              </span>
                            )}
                          </div>
                        </td>
                      );
                    })}
                    <td className={cx('label-md', s.total)}>
                      {fmt(r.total)}
                      {!r.complete && '*'}
                    </td>
                    <td>
                      <Badge tone={r.status.tone}>{r.status.label}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="body-sm text-secondary tabular">
          1-{visible.length} of {visible.length === n ? n : `${visible.length} shown · ${n} total`} · * partial
        </p>
      </section>

      <FillDialog open={photoOpen} course={course} onClose={() => setPhotoOpen(false)} onPhoto={fillFromPhoto} onScripts={fillFromScripts} />

      <Dialog
        open={confirm === 'leave'}
        onClose={() => setConfirm(null)}
        title="Leave without saving?"
        description={[
          dirty && 'Your changes since the last save will be lost.',
          draftCount > 0 && `${draftCount} KAI ${draftCount === 1 ? 'draft' : 'drafts'} will be cleared.`,
        ]
          .filter(Boolean)
          .join(' ')}
        footer={
          <>
            <Button onClick={() => setConfirm(null)}>Keep editing</Button>
            <Button variant="danger" onClick={() => navigate('/internal-exam')}>
              Discard changes
            </Button>
          </>
        }
      />
      <Dialog
        open={confirm === 'submit'}
        onClose={() => setConfirm(null)}
        title={`Submit marks for ${course.code}?`}
        description={`${n} students · class average ${avg === null ? 'not available' : `${fmt(Math.round(avg * 10) / 10)} of ${maxTotal}`}. Submitting locks the grid until you reopen it.`}
        footer={
          <>
            <Button onClick={() => setConfirm(null)}>Cancel</Button>
            <Button variant="primary" onClick={submit}>
              Submit {n} marks
            </Button>
          </>
        }
      />
      {toast && (
        <Toast
          message={toast.message}
          tone={toast.tone}
          onClose={closeToast}
          action={toast.undo ? { label: 'Undo', onClick: () => { toast.undo?.(); setToast(null); } } : undefined}
        />
      )}
    </>
  );
}

function CourseHeader({ course, metaOnly }: { course: InternalCourse; metaOnly?: boolean }) {
  const max = course.components.reduce((n, c) => n + c.max, 0);
  return (
    <>
      {!metaOnly && (
        <div className={s.headerCard}>
          <div className={s.headerText}>
            <h1 className="heading-lg text-primary">Enter Internal Marks</h1>
            <p className="body-sm text-secondary">
              {course.code} · {course.name}
            </p>
          </div>
        </div>
      )}
      <dl className={s.meta} aria-label="Course details">
        <div>
          <dt className="caption-overline text-tertiary">Program</dt>
          <dd className="label-md text-primary">{course.program}</dd>
        </div>
        <div>
          <dt className="caption-overline text-tertiary">Semester</dt>
          <dd className="label-md text-primary">
            Semester {course.semester} · {course.section}
          </dd>
        </div>
        <div>
          <dt className="caption-overline text-tertiary">Assessment format</dt>
          <dd className="label-md text-primary">{course.format}</dd>
        </div>
        <div>
          <dt className="caption-overline text-tertiary">Components</dt>
          <dd className="label-md text-primary">{course.components.map((c) => `${c.label} ${c.max}`).join(' · ')}</dd>
        </div>
        <div>
          <dt className="caption-overline text-tertiary">Maximum</dt>
          <dd className="label-md text-primary">{max} marks</dd>
        </div>
      </dl>
    </>
  );
}

/* ── Fill marks with KAI: either KAI marks the scanned answer scripts against the mark scheme, or it reads a photo
   of the paper register. Both fill blank cells as drafts (simulated); nothing is saved until the teacher confirms. ── */
const READ_STEPS = ['Reading the photo', 'Matching roll numbers', 'Drafting marks'];

function FillDialog({ open, course, onClose, onPhoto, onScripts }: { open: boolean; course: InternalCourse; onClose: () => void; onPhoto: () => void; onScripts: (compKey: string) => void }) {
  const read = PHOTO_READS[course.id];
  const cells = read ? Object.values(read.rows).reduce((n, r) => n + r.length, 0) : 0;
  const file = read?.file ?? 'register.jpg';
  const scripts = (a: { source?: string[] }) => a.source?.[0] === 'scripts';
  const compOf = (a: Record<string, string[]>) => course.components.find((c) => c.key === a.component?.[0]);
  const runOf = (a: Record<string, string[]>) => (a.component?.[0] ? markScripts(course, a.component[0]) : null);
  const name = (roll: string) => course.students.find((x) => x.roll === roll)?.name ?? roll;
  return (
    <KaiBuilder
      open={open}
      onClose={onClose}
      title="Fill marks with KAI"
      context={`${course.code} · ${course.name} · ${course.students.length} students`}
      command="Fill the internal marks for me."
      intro="I can mark the scanned answer scripts against your mark scheme, or copy the marks from a photo of your paper register. Either way I fill blank cells as drafts; cells you already filled are kept, and nothing is saved until you confirm."
      pulled={{ bullets: [`${course.students.length} students on the roster`, `Columns: ${course.components.map((c) => `${c.label} (${c.max})`).join(', ')}`] }}
      steps={[
        {
          id: 'source',
          label: 'What to read',
          ask: 'What should I work from?',
          options: [
            { value: 'scripts', label: 'The answer scripts: mark them for me', hint: 'Scanned scripts, marked against your mark scheme' },
            { value: 'register', label: 'A photo of my mark register: copy the marks', hint: 'Marks you have already written on paper' },
          ],
        },
        {
          id: 'component',
          label: 'Assessment',
          ask: 'Which assessment are the scripts for?',
          when: scripts,
          options: course.components.map((c) => ({ value: c.key, label: `${c.label} (${c.max} marks)`, hint: `${questionsOf(c).length} questions` })),
        },
        {
          id: 'scheme',
          label: 'Mark scheme',
          ask: 'What should I mark against?',
          when: scripts,
          options: [
            { value: 'bank', label: 'The mark scheme saved with this paper', hint: 'Question Bank: model answers and marks for each point' },
            { value: 'key', label: 'An answer key I upload now', hint: 'PDF or photo of your key' },
          ],
        },
        {
          id: 'partial',
          label: 'Partial answers',
          ask: 'How should I treat partly right answers?',
          when: scripts,
          options: [
            { value: 'points', label: 'Marks for each point made, as in the scheme' },
            { value: 'flag', label: 'Flag them for me to decide' },
          ],
        },
        {
          id: 'scan',
          label: 'Scripts',
          ask: 'Which scripts should I mark?',
          when: scripts,
          options: [
            { value: 'sample', label: 'Use the scanned bundle', hint: 'Sample PDF, one script per student' },
            { value: 'camera', label: 'Scan them now', hint: 'On a phone this opens the camera, page by page' },
          ],
        },
        {
          id: 'photo',
          label: 'Photo',
          ask: 'Which photo should I read? Keep the roll numbers and all columns in frame.',
          when: (a) => a.source?.[0] === 'register',
          options: [
            { value: 'sample', label: `Use ${file}`, hint: 'Sample photo of the paper register' },
            { value: 'camera', label: 'Take a photo now', hint: 'On a phone this opens the camera' },
          ],
        },
      ]}
      skipSummary
      loader="ticks"
      persist={false}
      stages={['Choose', 'KAI works', 'Fill the grid']}
      working={(a) => {
        if (!scripts(a)) return [...READ_STEPS, ...(read && read.unsure.length ? [{ text: `${read.unsure.length} ${read.unsure.length === 1 ? 'cell is' : 'cells are'} unsure: check ${read.unsure.length === 1 ? 'it' : 'them'} before saving`, warn: true }] : [])];
        const run = runOf(a);
        const unsure = run?.rows.filter((m) => m.unsure).length ?? 0;
        const missing = run?.rows.filter((m) => m.missing).length ?? 0;
        return [
          `Reading ${run?.pages ?? 0} scanned pages`,
          'Matching each script to a roll number',
          `Marking ${run?.questions.length ?? 0} answers per script against the ${a.scheme?.[0] === 'key' ? 'answer key' : 'mark scheme'}`,
          'Adding up and checking each total',
          ...(unsure ? [{ text: `${unsure} ${unsure === 1 ? 'script needs' : 'scripts need'} your check`, warn: true }] : []),
          ...(missing ? [{ text: `${missing} ${missing === 1 ? 'script is' : 'scripts are'} missing from the bundle`, warn: true }] : []),
        ];
      }}
      resultTitle="Draft marks"
      renderResult={(a) => {
        if (!scripts(a))
          return read ? (
            <div className={s.dialogStack}>
              <p className="body-sm text-primary">
                Read {cells} of {cells} cells from {file}. {read.unsure.length > 0 ? `${read.unsure.length} ${read.unsure.length === 1 ? 'cell is' : 'cells are'} unsure:` : 'All cells read clearly.'}
              </p>
              {read.unsure.length > 0 && (
                <ul className={s.steps}>
                  {read.unsure.map((u) => (
                    <li key={`${u.roll}${u.component}`} className="body-xs text-secondary">
                      <Badge tone="warning">Unsure</Badge> {name(u.roll)} · {course.components.find((c) => c.key === u.component)?.label}: {u.reason}
                    </li>
                  ))}
                </ul>
              )}
              <p className="body-xs text-tertiary">Drafts appear dashed; nothing is saved until you confirm.</p>
            </div>
          ) : (
            <p className="body-sm text-secondary">KAI could not find a register layout in this photo.</p>
          );
        const run = runOf(a);
        const comp = compOf(a);
        if (!run || !comp) return <p className="body-sm text-secondary">No students to mark.</p>;
        return (
          <div className={s.dialogStack}>
            <p className="body-sm text-primary">
              Marked {run.rows.filter((m) => !m.missing).length} scripts for {comp.label} from {run.file}.{' '}
              {a.partial?.[0] === 'flag' ? 'Partly right answers are flagged for you.' : 'Partly right answers got marks for each point in the scheme.'}
            </p>
            <ul className={s.steps}>
              {run.rows.map((m) => (
                <li key={m.roll} className="body-xs text-secondary">
                  {m.missing ? (
                    <>
                      <Badge tone="warning">No script</Badge> {name(m.roll)}: not in the bundle, so the cell stays blank
                    </>
                  ) : (
                    <>
                      <strong className="text-primary">
                        {name(m.roll)} · {fmt(m.total)} of {comp.max}
                      </strong>{' '}
                      ({m.parts.map((v, i) => `${run.questions[i].label} ${fmt(v)}/${run.questions[i].max}`).join(', ')})
                      {m.unsure && (
                        <>
                          {' '}
                          <Badge tone="warning">Check</Badge> {m.unsure}
                        </>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ul>
            <InfoTip>Each mark is a draft you can change. Scripts marked “Check” stay highlighted in the grid until you look at them.</InfoTip>
          </div>
        );
      }}
      confirmLabel={(a) => (scripts(a) ? `Fill ${compOf(a)?.label ?? 'the'} column with drafts` : 'Fill grid with drafts')}
      confirmDisabled={(a) => (scripts(a) ? !runOf(a) : !read)}
      onConfirm={(a) => (scripts(a) && a.component?.[0] ? onScripts(a.component[0]) : onPhoto())}
      followUps={[
        { label: 'How does KAI mark an answer?', reply: 'It reads each answer, matches it to the points in your mark scheme, and gives the marks for each point it finds. When the handwriting is unclear, an answer runs onto a page that wasn’t scanned, or the method differs from your scheme, it marks what it can and flags the script for you.' },
        { label: 'Why are some cells unsure?', reply: 'Handwriting that could be two different digits, a smudged or crossed-out cell, or an answer KAI could not judge with confidence is marked unsure. Those cells stay highlighted in the grid until you check them.' },
      ]}
      footnote="KAI fills blank cells only, as drafts. You decide every mark; nothing is saved until you save or submit."
    />
  );
}
