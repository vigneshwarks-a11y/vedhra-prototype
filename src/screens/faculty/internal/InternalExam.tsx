import { useCallback, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { share, useChartTip } from '@/components/ChartTip';
import { KaiInsight } from '@/components/composites';
import { EmptyState, Input, PageHeader, SelectField, Toast } from '@/components/controls';
import { Badge, IconButton, Progress } from '@/components/primitives';
import { Card } from '@/components/composites';
import { ExamsTabs } from '@/screens/faculty/exams/ExamsTabs';
import t from '@/components/table.module.css';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { INTERNAL_COURSES, type InternalCourse } from '@/data/internal.sample';
import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';
import { courseStatus } from './store';
import { hodViewOf } from '@/store/internalMarks';
import { KaiBuilder, type BuilderAnswers } from '@/components/kai/KaiBuilder';
import s from './Internal.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type SortKey = 'name' | 'code' | 'students' | 'status';
const SORTS: { value: SortKey; label: string }[] = [
  { value: 'name', label: 'Course name' },
  { value: 'code', label: 'Course code' },
  { value: 'students', label: 'Students' },
  { value: 'status', label: 'Status' },
];

/** Page header shared by the F07 frames. */
export function InternalHeader() {
  return <PageHeader title="Internal Mark Evaluation" subtitle="Courses and internal marks" actions={<KaiTaskButton task="internal-exam" />} />;
}

/** Ken42 Marks entry top: overall marks progress and progress by class (least complete first). */
function MarksProgress() {
  const { bind, tipEl } = useChartTip();
  const list = INTERNAL_COURSES.filter((c) => c.students.length > 0).map((c) => {
    const st = courseStatus(c);
    const bucket: 'submitted' | 'draft' | 'none' = st.rank === 3 ? 'submitted' : st.rank === 2 ? 'none' : 'draft';
    return { c, st, bucket, n: c.students.length };
  });
  const sum = (b: string) => list.filter((x) => x.bucket === b).reduce((n, x) => n + x.n, 0);
  const total = list.reduce((n, x) => n + x.n, 0);
  const sub = sum('submitted');
  const draft = sum('draft');
  const pct = (v: number) => (total ? Math.round((v / total) * 100) : 0);
  const order = { none: 0, draft: 1, submitted: 2 };
  return (
    <div className={s.progressRow}>
      <Card aria-labelledby="mp-title" className={s.progressCard}>
        <div className={s.progressHead}>
          <h2 id="mp-title" className="heading-sm text-primary">
            Marks progress
          </h2>
          <span className="body-xs text-tertiary">{total} learner marks</span>
        </div>
        <p className={s.bigPct}>
          <span className="numeric-lg text-primary">{pct(sub)}%</span>
          <span className="body-sm text-secondary">
            submitted · {list.filter((x) => x.bucket === 'submitted').length} of {list.length} courses
          </span>
        </p>
        {tipEl}
        <div className={s.stack}>
          {[
            { id: 'Submitted', n: sub, cls: s.stackSub, color: 'var(--bg-brand)' },
            { id: 'Draft', n: draft, cls: s.stackDraft, color: 'var(--status-warning, #d08a1b)' },
          ].map((seg) => (
            <span
              key={seg.id}
              className={seg.cls}
              style={{ width: `${pct(seg.n)}%` }}
              {...bind(seg.id, {
                title: 'Marks progress',
                rows: [
                  { label: 'Submitted', value: `${sub} · ${share(sub, total)}`, color: 'var(--bg-brand)' },
                  { label: 'Draft', value: `${draft} · ${share(draft, total)}`, color: 'var(--status-warning, #d08a1b)' },
                  { label: 'Not entered', value: `${total - sub - draft} · ${share(total - sub - draft, total)}`, color: 'var(--bg-muted)' },
                ],
                total: { label: 'Learner marks', value: String(total) },
              })}
            />
          ))}
        </div>
        <dl className={s.legend}>
          {[
            ['Submitted', sub, s.dotSub],
            ['Draft', draft, s.dotDraft],
            ['Not entered', total - sub - draft, s.dotNone],
          ].map(([label, v, dot]) => (
            <div key={label as string}>
              <dt className="body-xs text-secondary">
                <span className={cx(s.dot, dot as string)} />
                {label as string}
              </dt>
              <dd className="label-md text-primary tabular">{v as number}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <Card aria-labelledby="mp-class" className={s.progressCard}>
        <div className={s.progressHead}>
          <h2 id="mp-class" className="heading-sm text-primary">
            By class
          </h2>
        </div>
        <ul className={s.classList}>
          {[...list]
            .sort((a, b) => order[a.bucket] - order[b.bucket])
            .map((x) => (
              <li key={x.c.id}>
                <span className={s.classTop}>
                  <span className="label-md text-primary">
                    {x.c.code} · {x.c.name}
                  </span>
                  <Badge tone={x.st.tone}>{x.st.label}</Badge>
                </span>
                <Progress
                  value={x.bucket === 'submitted' ? 100 : x.bucket === 'draft' ? 50 : 0}
                  tone={x.bucket === 'submitted' ? 'success' : x.bucket === 'draft' ? 'warning' : 'neutral'}
                  label={`${x.c.code} marks progress`}
                />
              </li>
            ))}
        </ul>
      </Card>
    </div>
  );
}

export function InternalExam() {
  usePageBreadcrumb('Exams / Marks entry');
  useKaiLauncher({
    context: 'About Internal exam',
    suggestions: ['Which course should I evaluate first?', 'Flag outliers before I submit'],
  });
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('name');
  const [perPage, setPerPage] = useState('5');
  const [page, setPage] = useState(1);
  const [insight, setInsight] = useState(true);
  const [importOpen, setImportOpen] = useState(false);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = INTERNAL_COURSES.map((c) => ({ c, st: courseStatus(c) })).filter(({ c }) => !q || c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q) || c.format.toLowerCase().includes(q));
    const cmp: Record<SortKey, (a: (typeof list)[0], b: (typeof list)[0]) => number> = {
      name: (a, b) => a.c.name.localeCompare(b.c.name),
      code: (a, b) => a.c.code.localeCompare(b.c.code),
      students: (a, b) => b.c.students.length - a.c.students.length || a.c.name.localeCompare(b.c.name),
      status: (a, b) => a.st.rank - b.st.rank || a.c.name.localeCompare(b.c.name),
    };
    return list.sort(cmp[sort]);
  }, [query, sort]);

  const size = Number(perPage);
  const pages = Math.max(1, Math.ceil(rows.length / size));
  const current = Math.min(page, pages);
  const shown = rows.slice((current - 1) * size, current * size);
  const from = rows.length ? (current - 1) * size + 1 : 0;
  const to = Math.min(current * size, rows.length);

  return (
    <div className={s.page}>
      <ExamsTabs current="marks" actions={<KaiTaskButton task="internal-exam" />} />
      <MarksProgress />

      {insight && (
        <KaiInsight
          title="PSY-503 scripts scored in draft"
          body="5 scripts scored as drafts, 1 flagged"
          source="· from uploaded scripts and your rubric · updated 08:02"
          action={{ label: 'Review drafted scores', kind: 'plain', onClick: () => navigate('/internal-exam/psy-503') }}
          onDismiss={() => {
            setInsight(false);
            setToast({ message: 'Insight hidden', undo: () => setInsight(true) });
          }}
        />
      )}

      <section className={s.card} aria-labelledby="ie-title">
        <div className={s.cardHead}>
          <div className={s.cardTitle}>
            <h2 id="ie-title" className="heading-md text-primary">
              Internal Mark Evaluation
            </h2>
          </div>
          <Input
            icon="search"
            width={260}
            placeholder="Search courses"
            aria-label="Search courses"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
          <label className={s.sortGroup}>
            <span className="body-sm text-secondary">Sort</span>
            <SelectField value={sort} onChange={setSort} options={SORTS} label="Sort courses by" />
          </label>
          <Button variant="ai" onClick={() => setImportOpen(true)}>
            Import marks
          </Button>
        </div>

        {shown.length === 0 ? (
          <EmptyState
            icon="search"
            title="No courses match"
            body={`Nothing matches “${query}”. Try a course name or code.`}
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
                  <th scope="col">Course name</th>
                  <th scope="col">Course code</th>
                  <th scope="col">Format</th>
                  <th scope="col">Semester</th>
                  <th scope="col">Students</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="visually-hidden">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {shown.map(({ c, st }) => {
                  const empty = c.students.length === 0;
                  return (
                    <tr
                      key={c.id}
                      className={empty ? undefined : t.clickable}
                      onClick={(e) => {
                        if (empty || (e.target as HTMLElement).closest('a,button')) return;
                        navigate(`/internal-exam/${c.id}`);
                      }}
                    >
                      <td className="label-md">
                        {empty ? (
                          c.name
                        ) : (
                          <Link to={`/internal-exam/${c.id}`} className={s.rowLink}>
                            {c.name}
                          </Link>
                        )}
                      </td>
                      <td>{c.code}</td>
                      <td>{c.format}</td>
                      <td>Sem {c.semester}</td>
                      <td className="tabular">{c.students.length}</td>
                      <td>
                        <Badge tone={st.tone}>{st.label}</Badge>
                        <HodLine courseId={c.id} />
                      </td>
                      <td className={s.actionCell}>
                        <Button
                          size="sm"
                          variant="secondary"
                          disabled={empty}
                          title={empty ? 'No students are enrolled yet, so there is nothing to evaluate' : undefined}
                          aria-label={empty ? `Evaluate ${c.name}, unavailable: no students enrolled` : `Evaluate ${c.name}`}
                          onClick={() => navigate(`/internal-exam/${c.id}`)}
                        >
                          Evaluate
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className={s.pagination}>
          <span className="body-sm text-secondary tabular">
            {from}-{to} of {rows.length}
          </span>
          <label className={s.sortGroup}>
            <span className="body-sm text-secondary">Rows per page</span>
            <SelectField
              value={perPage}
              onChange={(v) => {
                setPerPage(v);
                setPage(1);
              }}
              options={[
                { value: '2', label: '2' },
                { value: '5', label: '5' },
                { value: '10', label: '10' },
              ]}
              label="Rows per page"
            />
          </label>
          <div className={s.pageBtns}>
            <IconButton icon="chevron-left" iconSize={16} appearance="secondary" aria-label="Previous page" disabled={current <= 1} onClick={() => setPage(current - 1)} />
            <span className="body-sm text-secondary tabular" aria-live="polite">
              {current}/{pages}
            </span>
            <IconButton icon="chevron-right" iconSize={16} appearance="secondary" aria-label="Next page" disabled={current >= pages} onClick={() => setPage(current + 1)} />
          </div>
        </div>
      </section>

      <ImportDialog open={importOpen} onClose={() => setImportOpen(false)} onContinue={(c) => navigate(`/internal-exam/${c.id}`, { state: { importPhoto: true } })} />
      {toast && (
        <Toast
          message={toast.message}
          onClose={closeToast}
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => {
                    toast.undo?.();
                    setToast(null);
                  },
                }
              : undefined
          }
        />
      )}
    </div>
  );
}

function ImportDialog({ open, onClose, onContinue }: { open: boolean; onClose: () => void; onContinue: (c: InternalCourse) => void }) {
  const ready = INTERNAL_COURSES.filter((c) => c.students.length > 0);
  const empty = INTERNAL_COURSES.filter((c) => c.students.length === 0);
  const pick = (a: BuilderAnswers) => INTERNAL_COURSES.find((c) => c.id === a.course?.[0]);
  return (
    <KaiBuilder
      open={open}
      onClose={onClose}
      title="Import marks with KAI"
      context="Internal Mark Evaluation · uses your rosters and a photo of your paper register"
      command="Import marks from my paper register."
      intro="I can fill the marks grid from a photo of your paper register. First, which course?"
      pulled={{
        bullets: [`${ready.length} of your courses have students enrolled`, ...(empty.length ? [`${empty.map((c) => c.code).join(', ')}: no students enrolled yet, nothing to import`] : [])],
      }}
      steps={[
        {
          id: 'course',
          label: 'Course',
          ask: 'Which course are these marks for?',
          options: ready.map((c) => ({ value: c.id, label: `${c.name} · ${c.code}`, hint: `${c.students.length} students · ${c.components.map((x) => `${x.label} ${x.max}`).join(' · ')}` })),
        },
      ]}
      skipSummary
      loader="ticks"
      persist={false}
      stages={['Pick a course', 'KAI checks', 'Open the grid']}
      working={(a) => {
        const c = pick(a);
        return c ? [`Opened the ${c.code} roster: ${c.students.length} students`, `Matched the columns: ${c.components.map((x) => x.label).join(', ')}`, 'Ready to read your register photo'] : [];
      }}
      resultTitle="Next: read the register photo"
      renderResult={(a) => {
        const c = pick(a);
        return c ? <p className="body-sm text-primary">I’ll open the {c.code} marks grid and ask for the photo there. KAI fills blank cells as drafts; nothing is saved until you confirm.</p> : null;
      }}
      confirmLabel={(a) => `Import for ${pick(a)?.code ?? 'course'}`}
      confirmIcon="arrow-right"
      onConfirm={(a) => {
        const c = pick(a);
        if (c) onContinue(c);
      }}
      footnote="Nothing is saved until you confirm the marks in the grid."
    />
  );
}

/** What the HOD did with these marks, under the status badge */
function HodLine({ courseId }: { courseId: string }) {
  const hod = hodViewOf(courseId);
  if (!hod) return null;
  const text = hod.kind === 'returned' ? `“${hod.note}”` : hod.kind === 'approved' ? 'Sent to the exam cell' : `Your HOD asked for these by ${hod.by}`;
  return <span className={cx('body-xs', hod.kind === 'returned' ? 'text-warning' : 'text-secondary', s.hodLine)}>{text}</span>;
}
