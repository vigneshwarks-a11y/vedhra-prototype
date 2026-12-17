import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Upload04Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, Progress, type BadgeTone } from '@/components/primitives';
import { StatStrip } from '@/components/composites';
import { PageHeader } from '@/components/controls';
import t from '@/components/table.module.css';
import { useKai } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { KaiLauncher } from '@/layout/KaiLauncher';
import { sampleMarksCourses as courses, sampleMarksMeta as meta, type MarksCourse } from '@/data/internalMarks.sample';
import { GlyphButton, KaiPromptRow, cx } from './shared';
import s from './InternalMarks.module.css';

const STATUS: Record<MarksCourse['status'], (c: MarksCourse) => { label: string; tone: BadgeTone }> = {
  'not-started': () => ({ label: 'Not started', tone: 'neutral' }),
  draft: (c) => ({ label: `Draft · ${c.entered} of ${c.students}`, tone: 'warning' }),
  'no-students': () => ({ label: 'No students', tone: 'neutral' }),
  submitted: () => ({ label: 'Submitted', tone: 'success' }),
};

const READ_STEPS = ['Reading the file', 'Matching names to the PSY-301 roster', 'Checking every mark against the maximum'];
const ACCEPT = /\.(jpe?g|png|heic|xlsx|xls|csv)$/i;

type Import =
  | { state: 'idle' }
  | { state: 'reading'; file: string; progress: number }
  | { state: 'done'; file: string }
  | { state: 'error'; file: string };

type SortKey = 'name' | 'students' | null;

/** 13 Internal Marks (Figma 22:2291) */
export function InternalMarks() {
  usePageBreadcrumb('Exams / Internal marks');
  const { ask } = useKai();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [imp, setImp] = useState<Import>({ state: 'idle' });
  const [dragging, setDragging] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: null, dir: 1 });

  // Simulated KAI reading: progress then result. KAI fills a draft; the faculty checks every row.
  useEffect(() => {
    if (imp.state !== 'reading') return;
    if (imp.progress >= 100) {
      const id = setTimeout(() => setImp({ state: 'done', file: imp.file }), 300);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setImp({ ...imp, progress: Math.min(100, imp.progress + 12) }), 220);
    return () => clearTimeout(id);
  }, [imp]);

  const startImport = (file: File | undefined) => {
    if (!file) return;
    if (!ACCEPT.test(file.name)) {
      setImp({ state: 'error', file: file.name });
      return;
    }
    setImp({ state: 'reading', file: file.name, progress: 0 });
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    startImport(e.dataTransfer.files?.[0]);
  };

  const stats = useMemo(() => {
    const notStarted = courses.filter((c) => c.status === 'not-started' || c.status === 'no-students').length;
    const empty = courses.filter((c) => c.students === 0).length;
    const toGrade = courses.filter((c) => c.status !== 'submitted').reduce((n, c) => n + c.students, 0);
    return [
      { label: 'Courses', value: String(courses.length), meta: 'this term' },
      { label: 'Not started', value: String(notStarted), meta: `${empty} has no students` },
      { label: 'IA-1 grading lock', value: `${meta.lockDays} days`, meta: meta.lockAt },
      { label: 'Students', value: String(toGrade), meta: 'to grade' },
    ];
  }, []);

  const rows = useMemo(() => {
    if (!sort.key) return courses;
    return [...courses].sort((a, b) =>
      sort.key === 'name' ? a.name.localeCompare(b.name) * sort.dir : (a.students - b.students) * sort.dir,
    );
  }, [sort]);

  // One Primary: the first course that can be started.
  const primaryCode = rows.find((c) => c.status === 'not-started')?.code;

  const sortBy = (key: Exclude<SortKey, null>) =>
    setSort((prev) => (prev.key === key ? { key, dir: prev.dir === 1 ? -1 : 1 } : { key, dir: 1 }));
  const ariaSort = (key: Exclude<SortKey, null>) => (sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : 'none');

  return (
    <>
      <PageHeader title="Internal marks" subtitle="Enter, check and submit internal assessment marks for your courses" />
      <KaiPromptRow prompts={meta.prompts} onPick={ask} />

      <StatStrip stats={stats} label="Internal marks at a glance" />

      {/* Import from photo or spreadsheet */}
      <section
        className={cx(s.drop, dragging && s.dropActive)}
        aria-label="Import marks from a photo or spreadsheet"
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <span className={s.dropIcon}>
          <Icon name="camera" size={20} />
        </span>
        <div className={s.dropText} aria-live="polite">
          {imp.state === 'idle' && (
            <>
              <p className="label-md text-primary">{dragging ? 'Drop to import' : 'Import marks from a photo or spreadsheet'}</p>
              <p className="body-xs text-secondary">
                Drop a photo of your mark register or an Excel file. KAI fills the grid and flags anything over the maximum or hard to read. You check every row before submitting.
              </p>
            </>
          )}
          {imp.state === 'reading' && (
            <>
              <p className="label-md text-primary">
                {READ_STEPS[Math.min(READ_STEPS.length - 1, Math.floor(imp.progress / 34))]} · {imp.file}
              </p>
              <div className={s.progressRow}>
                <Progress value={imp.progress} width={240} label="KAI reading progress" />
                <span className="body-xs text-secondary tabular">{imp.progress}%</span>
              </div>
            </>
          )}
          {imp.state === 'done' && (
            <>
              <p className="label-md text-primary">KAI filled 8 rows for Cognitive Psychology from {imp.file}</p>
              <p className="body-xs text-secondary">2 cells need your check: one is over the maximum and one is hard to read. Nothing is submitted until you do.</p>
            </>
          )}
          {imp.state === 'error' && (
            <>
              <p className={cx("label-md", s.danger)}>{imp.file} can’t be read</p>
              <p className="body-xs text-secondary">Use a photo (JPG, PNG, HEIC) or a spreadsheet (XLSX, XLS, CSV).</p>
            </>
          )}
        </div>
        {imp.state === 'done' ? (
          <div className={s.dropActions}>
            <Button onClick={() => setImp({ state: 'idle' })}>Discard import</Button>
            <Button variant="ai" to="/internal-marks/entry">
              Review 8 rows
            </Button>
          </div>
        ) : imp.state === 'reading' ? (
          <Button onClick={() => setImp({ state: 'idle' })}>Cancel</Button>
        ) : (
          <GlyphButton glyph={Upload04Icon} onClick={() => fileRef.current?.click()}>
            {imp.state === 'error' ? 'Try another file' : 'Upload file'}
          </GlyphButton>
        )}
        <input
          ref={fileRef}
          type="file"
          accept=".jpg,.jpeg,.png,.heic,.xlsx,.xls,.csv"
          className="visually-hidden"
          tabIndex={-1}
          aria-hidden="true"
          onChange={(e) => {
            startImport(e.target.files?.[0]);
            e.target.value = '';
          }}
        />
      </section>

      <div className={t.wrap}>
        <table className={t.table}>
          <caption className="visually-hidden">Courses with internal marks to enter</caption>
          <thead>
            <tr>
              <th scope="col" aria-sort={ariaSort('name')}>
                <SortButton label="Course" active={sort.key === 'name'} dir={sort.dir} onClick={() => sortBy('name')} />
              </th>
              <th scope="col" className={s.colFormat}>Format</th>
              <th scope="col" className={s.colSem}>Semester</th>
              <th scope="col" className={s.colStudents} aria-sort={ariaSort('students')}>
                <SortButton label="Students" active={sort.key === 'students'} dir={sort.dir} onClick={() => sortBy('students')} />
              </th>
              <th scope="col" className={s.colStatus}>Status</th>
              <th scope="col" className={s.colAction}>
                <span className="visually-hidden">Action</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((c) => {
              const st = STATUS[c.status](c);
              const disabled = c.students === 0;
              const open = () => !disabled && navigate('/internal-marks/entry');
              return (
                <tr key={c.code} className={disabled ? undefined : t.clickable} onClick={open}>
                  <th scope="row">
                    <span className="label-md text-primary" style={{ display: 'block' }}>
                      {c.name}
                    </span>
                    <span className="body-xs text-tertiary">{c.code}</span>
                  </th>
                  <td>{c.format}</td>
                  <td>{c.semester}</td>
                  <td className="tabular">{c.students}</td>
                  <td>
                    <Badge tone={st.tone}>{st.label}</Badge>
                  </td>
                  <td className={s.colAction} onClick={(e) => e.stopPropagation()}>
                    {disabled ? (
                      <Button size="sm" icon={null} disabled title="No students enrolled yet" aria-label={`Evaluate ${c.name}: unavailable, no students enrolled`}>
                        Evaluate
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        icon={null}
                        variant={c.code === primaryCode ? 'primary' : 'secondary'}
                        to="/internal-marks/entry"
                        aria-label={`${c.status === 'draft' ? 'Continue' : 'Evaluate'} ${c.name}`}
                      >
                        {c.status === 'draft' ? 'Continue' : 'Evaluate'}
                      </Button>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <KaiLauncher />
    </>
  );
}

function SortButton({ label, active, dir, onClick }: { label: string; active: boolean; dir: 1 | -1; onClick: () => void }) {
  return (
    <button type="button" className={s.sortBtn} onClick={onClick}>
      {label}
      <span aria-hidden="true" className={active ? s.sortOn : s.sortOff}>
        {active && dir === -1 ? '↓' : '↑'}
      </span>
    </button>
  );
}
