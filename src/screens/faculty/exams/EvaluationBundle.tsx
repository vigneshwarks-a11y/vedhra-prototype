import { useState } from 'react';
import { InfoTip } from '@/components/InfoTip';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Badge, Progress } from '@/components/primitives';
import { Alert, Card, KaiInsight, StatStrip } from '@/components/composites';
import { BackLink, EmptyState, Input, SegmentedControl, Toast } from '@/components/controls';
import { useKai } from '@/layout/KaiContext';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { sampleBundles, type Bundle } from '@/data/exams.sample';
import { fmt, kaiSteps, sections, setBundleSubmitted, useExamsStore } from './examsStore';
import { STATUS_BADGE, bookletStatus, nextPending, openFlags } from './kaiCheck';
import { KaiSetup } from './KaiSetup';
import { cx, useToastState } from './parts';
import { ExamsTabs } from './ExamsTabs';
import { GradeDistribution } from './Exams';
import t from '@/components/table.module.css';
import s from './EvaluationBundle.module.css';

/** Sample: how each evaluator's average compares with the panel on PSY-503 Internal 1 */
const CONSISTENCY = [
  { who: 'You', booklets: 28, avg: 51.4 },
  { who: 'Dr. Anita Rao', booklets: 28, avg: 50.8 },
  { who: 'Dr. Rahul Mehta', booklets: 28, avg: 46.9, note: 'Q4 marked 1.4 lower' },
];
const CONS_PANEL = 49.7;

/**
 * F06.5 Evaluation bundle (Figma 78:4066). `?bundle=<id>` picks the bundle (PSY-503 by default).
 * `&step=setup` shows F06.5b Set up KAI checking (Figma 126:17842) as a state of this route.
 */
export function EvaluationBundle() {
  const [params] = useSearchParams();
  if (!params.get('bundle')) return <EvaluationList />;
  const bundle = sampleBundles.find((b) => b.id === params.get('bundle')) ?? sampleBundles[0];
  if (params.get('step') === 'setup') return <KaiSetup key={bundle.id} bundle={bundle} />;
  return <BundleView key={bundle.id} bundle={bundle} />;
}

/** Ken42 Exams › Evaluation: counts, answer-script bundles (Open / Submitted / All), grade distribution. */
function EvaluationList() {
  usePageBreadcrumb('Exams / Evaluation');
  useKaiLauncher({ context: 'About evaluation', suggestions: ['Which bundle should I mark first?', 'How does KAI check booklets?'] });
  const { ask } = useKai();
  const navigate = useNavigate();
  const store = useExamsStore();
  const [show, setShow] = useState<'open' | 'submitted' | 'all'>('open');
  const info = sampleBundles.map((b) => {
    const done = b.booklets.filter((k) => store.booklets[k.id].evaluated).length;
    const submitted = !!store.submittedBundles[b.id];
    const kai = store.kai[b.id].status;
    const status = submitted
      ? { label: 'Submitted', tone: 'success' as const }
      : done === 0
        ? { label: 'Not started', tone: 'neutral' as const }
        : done === b.booklets.length
          ? { label: 'Ready to submit', tone: 'info' as const }
          : { label: 'In progress', tone: 'warning' as const };
    return { b, done, submitted, kai, status };
  });
  const open = info.filter((x) => !x.submitted);
  const toMark = open.reduce((n, x) => n + x.b.booklets.length - x.done, 0);
  const inOpen = open.reduce((n, x) => n + x.b.booklets.length, 0);
  const rows = info.filter((x) => show === 'all' || (show === 'open' ? !x.submitted : x.submitted));

  return (
    <div className={s.listPage}>
      <ExamsTabs current="evaluation" />
      <StatStrip
        label="Evaluation summary"
        variant="compact"
        stats={[
          { label: 'Bundles open', value: open.length, meta: 'due this week', tone: open.length ? 'warning' : undefined },
          { label: 'Booklets to mark', value: toMark, meta: `of ${inOpen} in open bundles` },
          { label: 'Submitted', value: info.length - open.length, meta: `of ${info.length} bundles` },
          { label: 'Revaluations', value: 0, meta: 'assigned to you' },
        ]}
      />
      <Card aria-labelledby="ev-scripts" className={s.listCard}>
        <div className={s.listHead}>
          <h2 id="ev-scripts" className="heading-sm text-primary">
            Answer script evaluation
          </h2>
          <SegmentedControl<'open' | 'submitted' | 'all'>
            label="Show bundles"
            value={show}
            onChange={setShow}
            items={[
              { id: 'open', label: 'Open' },
              { id: 'submitted', label: 'Submitted' },
              { id: 'all', label: 'All' },
            ]}
          />
        </div>
        {rows.length ? (
          <ul className={s.bundleGrid}>
            {rows.map(({ b, done, status, kai }) => (
              <li key={b.id}>
                <Link to={`/exams/evaluation?bundle=${b.id}`} className={s.bundleCard}>
                  <span className={s.bundleTop}>
                    <span className={s.bundleText}>
                      <span className="label-md text-primary">
                        {b.courseCode} · {b.courseName}
                      </span>
                      <span className="body-xs text-secondary">
                        {b.exam} · {b.booklets.length} booklets · due {b.due}
                      </span>
                    </span>
                    <span className={s.bundleBadges}>
                      <Badge tone={status.tone}>{status.label}</Badge>
                      {kai === 'done' && <Badge tone="ai">KAI scored</Badge>}
                    </span>
                  </span>
                  <span className={s.bundleBar}>
                    <Progress value={(done / b.booklets.length) * 100} label={`${b.courseCode} booklets marked`} />
                    <span className="label-sm text-secondary tabular">
                      {done}/{b.booklets.length}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState title={show === 'submitted' ? 'Nothing submitted yet' : 'No open bundles'} />
        )}
      </Card>
      <GradeDistribution onAsk={ask} onStudents={(to) => navigate(to)} />
    </div>
  );
}

function BundleView({ bundle }: { bundle: Bundle }) {
  usePageBreadcrumb(`Exams / Evaluation / ${bundle.courseCode}`);
  useKaiLauncher({
    context: `About the ${bundle.courseCode} bundle`,
    suggestions: ['Which booklets still need marks?', `Why is a ${bundle.courseCode} booklet flagged?`],
  });
  const navigate = useNavigate();
  const store = useExamsStore();
  const { toast, setToast, close } = useToastState();
  const [query, setQuery] = useState('');
  const [insightOpen, setInsightOpen] = useState(true);
  /** Submit pressed with unsaved booklets or unreviewed flags: inline Alert under the header card (Figma F06.5a 93:10988). */
  const [blocked, setBlocked] = useState(false);
  const run = store.kai[bundle.id];
  const kaiDone = run.status === 'done' && !!run.ranWith;
  const flags = kaiDone ? openFlags(bundle, store.review, run.ranWith!) : [];
  const pending = kaiDone ? nextPending(bundle, store.review) : null;
  const setupTo = `/exams/evaluation?bundle=${bundle.id}&step=setup`;
  const reviewTo = (id: string, q?: string) => `/exams/evaluation/${id}?view=review${q ? `&q=${q}` : ''}`;

  const total = bundle.booklets.length;
  const evaluated = bundle.booklets.filter((b) => store.booklets[b.id].evaluated).length;
  const allDone = evaluated === total;
  const submitted = !!store.submittedBundles[bundle.id];
  const nextBooklet = bundle.booklets.find((b) => !store.booklets[b.id].evaluated) ?? bundle.booklets[0];
  const resumeTo = kaiDone ? (pending ? reviewTo(pending.booklet, pending.q) : reviewTo(nextBooklet.id)) : `/exams/evaluation/${nextBooklet.id}`;
  const q = query.trim().toLowerCase();
  const rows = bundle.booklets.filter((b) => !q || b.id.toLowerCase().includes(q) || b.barcode.includes(q));

  const submit = () => {
    if (!allDone || flags.length) {
      setBlocked(true);
      return;
    }
    setBlocked(false);
    setBundleSubmitted(bundle.id, true);
    setToast({
      message: `${bundle.courseCode} bundle submitted (local). Not sent to the exam cell.`,
      undo: () => {
        setBundleSubmitted(bundle.id, false);
        setToast(null);
      },
    });
  };

  const missing = total - evaluated;

  return (
    <>
      <BackLink to="/exams/evaluation">Back to Evaluation</BackLink>

      <Card className={s.head} aria-labelledby="eb-title">
        <div className={s.headText}>
          <div className={s.titleRow}>
            <h1 id="eb-title" className="heading-lg text-primary">
              Evaluation bundle · {bundle.courseCode}
            </h1>
            {submitted && <Badge tone="success">Submitted (local)</Badge>}
          </div>
          <p className="body-sm text-secondary">
            {bundle.courseName} · {bundle.exam} · {total} answer booklets · each out of 75
          </p>
        </div>
        {allDone ? (
          <>
            <Button to={kaiDone ? reviewTo(bundle.booklets[0].id) : `/exams/evaluation/${bundle.booklets[0].id}`}>Review marks</Button>
            <Button variant="primary" disabled={submitted} title={submitted ? 'Already submitted' : undefined} onClick={submit}>
              Submit bundle
            </Button>
          </>
        ) : (
          <>
            <Button variant="primary" to={resumeTo}>
              Resume evaluation
            </Button>
            <Button onClick={submit}>Submit bundle</Button>
          </>
        )}
      </Card>

      {blocked && (!allDone || flags.length > 0) && (
        <Alert title="Can't submit this bundle">
          {!allDone && `${missing} ${missing === 1 ? 'booklet has' : 'booklets have'} no saved marks. Evaluate and save every booklet before submitting.`}
          {!allDone && flags.length > 0 && ' '}
          {flags.length > 0 &&
            `${flags.length} flagged ${flags.length === 1 ? 'answer needs' : 'answers need'} your review (${flags.map((f) => `${f.booklet} ${f.q.toUpperCase()}`).join(', ')}). Approve, edit or refer each one to the exam cell.`}
        </Alert>
      )}

      {insightOpen && !submitted && run.status === 'idle' && (
        <KaiInsight
          source={`${bundle.kai.scans} · ready from the exam cell`}
          title={`KAI can check these ${total} booklets`}
          body="Add the question paper and your model answer. KAI suggests a score for each answer with its reasoning and flags answers that are similar between booklets. You approve or edit every score."
          action={{ label: 'Set up KAI checking', to: setupTo }}
          secondaryAction={{ label: 'Not now', onClick: () => setInsightOpen(false) }}
        />
      )}
      {run.status === 'running' && (
        <KaiInsight
          source="from your model answer and the scanned booklets"
          title={`KAI is checking ${total} booklets`}
          working={`${kaiSteps(run.options, total)[run.step] ?? 'Finishing'}… step ${run.step + 1} of ${kaiSteps(run.options, total).length}`}
        />
      )}
      {insightOpen && kaiDone && !allDone && (
        <KaiInsight
          source={`from your model answer and ${total} scanned booklets · checked today, ${run.finishedAt}`}
          title={`Scores suggested for ${total} booklets${flags.length ? `, ${flags.length} flagged` : ''}`}
          body={
            flags.length
              ? `${flags.map((f) => `${f.booklet} ${f.q.toUpperCase()}`).join(', ')} ${flags.length === 1 ? 'needs' : 'need'} your review before the bundle can be submitted. Every score stays a suggestion until you approve or edit it.`
              : 'Every score stays a suggestion until you approve or edit it.'
          }
          action={{ label: pending ? 'Review KAI scores' : 'Open review', kind: 'plain', to: flags[0] ? reviewTo(flags[0].booklet, flags[0].q) : resumeTo }}
          secondaryAction={{ label: 'Check settings', to: setupTo }}
        />
      )}

      {bundle.courseCode === 'PSY-503' && (
        <Card aria-labelledby="eb-consistency">
          <div className={s.consHead}>
            <div>
              <h2 id="eb-consistency" className="heading-sm text-primary">
                Marking consistency · before marks go out
              </h2>
              <p className="body-xs text-secondary">
                {bundle.exam} is marked by 3 evaluators. Each average is compared with the whole panel ({CONS_PANEL} of 75).
              </p>
            </div>
            <Button size="sm" to="/kai/exam-work?focus=moderate">
              Plan moderation
            </Button>
          </div>
          <ul className={s.consList}>
            {CONSISTENCY.map((c) => (
              <li key={c.who} className={s.consRow}>
                <span className="label-md text-primary">{c.who}</span>
                <span className="body-sm text-secondary tabular">{c.booklets} booklets</span>
                <span className="label-md text-primary tabular">{c.avg.toFixed(1)} avg</span>
                <span className={`body-sm tabular ${Math.abs(c.avg - CONS_PANEL) >= 2 ? 'text-warning' : 'text-secondary'}`}>
                  {c.avg >= CONS_PANEL ? '+' : '−'}
                  {Math.abs(c.avg - CONS_PANEL).toFixed(1)} vs panel
                </span>
                {c.note ? <Badge tone="warning">{c.note}</Badge> : <Badge tone="success">In line</Badge>}
              </li>
            ))}
          </ul>
          <InfoTip>12 booklets differ by 3 or more marks from the second marker. No marks change until the course coordinator confirms.</InfoTip>
        </Card>
      )}

      <Card className={s.booklets} aria-label="Answer booklets">
        <div className={s.toolbar}>
          <Input icon="search" width={260} placeholder="Search booklets" aria-label="Search booklets by ID or barcode" value={query} onChange={(e) => setQuery(e.target.value)} />
          <p className="body-sm text-secondary" aria-live="polite">
            {evaluated} of {total} evaluated
          </p>
        </div>

        {rows.length ? (
          <div className={cx(t.wrap, s.tableWrap)}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th scope="col">Booklet ID</th>
                  <th scope="col" style={{ width: 180 }}>
                    Barcode
                  </th>
                  <th scope="col" style={{ width: 150 }}>
                    Total marks / 75
                  </th>
                  <th scope="col" style={{ width: 140 }}>
                    Status
                  </th>
                  <th scope="col" style={{ width: 130 }}>
                    KAI
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((b) => {
                  const st = store.booklets[b.id];
                  const to = kaiDone ? reviewTo(b.id) : `/exams/evaluation/${b.id}`;
                  return (
                    <tr key={b.id} className={t.clickable} onClick={() => navigate(to)}>
                      <th scope="row">
                        <Link to={to} className={s.idLink} onClick={(e) => e.stopPropagation()}>
                          {b.id}
                        </Link>
                      </th>
                      <td className="tabular">{b.barcode}</td>
                      <td className="tabular">{st.evaluated ? fmt(sections(st.scores).total) : '-'}</td>
                      <td>{st.evaluated ? <Badge tone="success">Evaluated</Badge> : <Badge>Not evaluated</Badge>}</td>
                      <td>
                        {kaiDone ? (
                          <Badge tone={STATUS_BADGE[bookletStatus(bundle, b.id, store.review[b.id], run.ranWith!)].tone}>{STATUS_BADGE[bookletStatus(bundle, b.id, store.review[b.id], run.ranWith!)].label}</Badge>
                        ) : run.status === 'running' ? (
                          <Badge tone="ai">Checking</Badge>
                        ) : (
                          <span className="body-sm text-tertiary">Not checked</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            icon="search"
            title="No booklets match"
            body={`Nothing matches "${query}". Search by booklet ID or barcode.`}
            action={
              <Button size="sm" onClick={() => setQuery('')}>
                Clear search
              </Button>
            }
          />
        )}
      </Card>

      {toast && <Toast message={toast.message} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} onClose={close} />}
    </>
  );
}
