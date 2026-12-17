import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Badge } from '@/components/primitives';
import { Card, CardHeader, StatStrip } from '@/components/composites';
import { EmptyState, PageHeader, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { cgpa, pendingAssessments, sem6 } from '@/data/student/results.sample';
import {
  REVAL_KINDS,
  TIMELINE_STEPS,
  cgpaAfter,
  eligiblePapers,
  feeRange,
  gradeCards,
  kindFee,
  kindLabel,
  paperById,
  requestFee,
  submitReval,
  useRevalRequests,
  type RevalItem,
  type RevalKind,
  type RevalRequest,
} from '@/data/student/results.records';
import t from '@/components/table.module.css';
import s from './results.module.css';

const rupees = (n: number) => `₹${n.toLocaleString('en-IN')}`;
const BackLink = ({ to, label }: { to: string; label: string }) => (
  <Link to={to} className={`label-sm text-link ${s.back}`}>
    <Icon name="chevron-left" size={16} />
    {label}
  </Link>
);

/** Four-dot status timeline used in the My requests table. */
function MiniTimeline({ step }: { step: number }) {
  return (
    <span className={s.mini} role="img" aria-label={`${TIMELINE_STEPS[step - 1]}, step ${step} of ${TIMELINE_STEPS.length}`}>
      {TIMELINE_STEPS.map((x, i) => (
        <span key={x} className={`${s.dot} ${i < step ? s.dotOn : ''}`} title={x} />
      ))}
      <span className="body-xs text-secondary">{TIMELINE_STEPS[step - 1]}</span>
    </span>
  );
}

const papersLabel = (r: RevalRequest) => {
  const first = paperById(r.items[0].paperId).title;
  return r.items.length > 1 ? `${first} +${r.items.length - 1}` : first;
};
const kindsLabel = (r: RevalRequest) => [...new Set(r.items.flatMap((i) => i.kinds))].map(kindLabel).join(', ');

/* ───────────── Revaluation tab ───────────── */
export function RevaluationTab() {
  const requests = useRevalRequests();
  const nav = useNavigate();
  const loc = useLocation();
  const flash = (loc.state as { flash?: string } | null)?.flash;
  const [toast, setToast] = useState<string | null>(flash ?? null);
  useEffect(() => {
    if (flash) nav(loc.pathname + loc.search, { replace: true, state: null });
  }, [flash, nav, loc.pathname, loc.search]);
  const pending = new Set(requests.filter((r) => r.step < 4).flatMap((r) => r.items.map((i) => i.paperId)));
  return (
    <>
      <Card aria-labelledby="rv-elig">
        <div className={s.headRow}>
          <h2 id="rv-elig" className="heading-sm text-primary">
            Eligible papers
          </h2>
          <InfoTip label="About revaluation" size={14}>
            Semester 5 papers can be sent for photocopy, revaluation or retotalling until the last date. Fee per paper: {feeRange}.
          </InfoTip>
        </div>
        <div className={`${t.wrap} ${s.scroll}`}>
          <table className={t.table}>
            <thead>
              <tr>
                <th scope="col">Course</th>
                <th scope="col">Exam</th>
                <th scope="col">Marks</th>
                <th scope="col">Last date</th>
                <th scope="col">Fee</th>
                <th scope="col">
                  <span className="visually-hidden">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {eligiblePapers.map((p) => (
                <tr key={p.id}>
                  <td>
                    <span className={s.stack}>
                      <span className="label-md text-primary">{p.title}</span>
                      <span className="body-xs text-tertiary">{p.code}</span>
                    </span>
                  </td>
                  <td className="body-sm text-secondary">{p.exam}</td>
                  <td className="label-md text-primary tabular">
                    {p.marks} / {p.of}
                  </td>
                  <td className="body-sm text-primary tabular">{p.lastDate}</td>
                  <td className="body-sm text-secondary tabular">{feeRange}</td>
                  <td className={s.actionCell}>
                    {pending.has(p.id) ? (
                      <Badge tone="info">Requested</Badge>
                    ) : (
                      <Button size="sm" to={`/student/results/revaluation/new?course=${p.id}`}>
                        Apply
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card aria-labelledby="rv-req">
        <h2 id="rv-req" className="heading-sm text-primary">
          My requests
        </h2>
        {requests.length === 0 ? (
          <EmptyState icon="file" title="No requests yet" />
        ) : (
          <div className={`${t.wrap} ${s.scroll}`}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th scope="col">Request</th>
                  <th scope="col">Papers</th>
                  <th scope="col">Type</th>
                  <th scope="col">Fee</th>
                  <th scope="col">Submitted</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td className="label-md text-primary">{r.id}</td>
                    <td className="body-sm text-primary">{papersLabel(r)}</td>
                    <td className="body-sm text-secondary">{kindsLabel(r)}</td>
                    <td className="body-sm text-primary tabular">{rupees(r.fee)}</td>
                    <td className="body-sm text-secondary tabular">{r.submitted}</td>
                    <td>
                      <MiniTimeline step={r.step} />
                    </td>
                    <td className={s.actionCell}>
                      <Link to={`/student/results/revaluation/${r.id}`} className={s.iconBtn} aria-label={`View request ${r.id}`}>
                        <Icon name="eye" size={16} />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </>
  );
}

/* ───────────── Revaluation form (full page) ───────────── */
export function RevaluationForm() {
  usePageBreadcrumb('Results / Revaluation / New request');
  const [params] = useSearchParams();
  const nav = useNavigate();
  const requests = useRevalRequests();
  const pending = new Set(requests.filter((r) => r.step < 4).flatMap((r) => r.items.map((i) => i.paperId)));
  const open = eligiblePapers.filter((p) => !pending.has(p.id));
  const pre = params.get('course');
  const [pick, setPick] = useState<Record<string, RevalKind[]>>(() => (pre && open.some((p) => p.id === pre) ? { [pre]: ['revaluation'] } : {}));
  const [agree, setAgree] = useState(false);
  const toggle = (id: string, k: RevalKind) => setPick((cur) => ({ ...cur, [id]: cur[id]?.includes(k) ? cur[id].filter((x) => x !== k) : [...(cur[id] ?? []), k] }));
  const items: RevalItem[] = Object.entries(pick)
    .filter(([, k]) => k.length > 0)
    .map(([paperId, kinds]) => ({ paperId, kinds }));
  const total = requestFee(items);
  const ready = items.length > 0 && agree;
  const submit = () => {
    const r = submitReval(items);
    nav('/student/results?tab=revaluation', { state: { flash: `${r.id} submitted · ${rupees(r.fee)}` } });
  };
  return (
    <div className={s.page}>
      <BackLink to="/student/results?tab=revaluation" label="Revaluation" />
      <PageHeader
        title="New revaluation request"
        subtitle="Semester 5 · End-semester Dec 2025"
        kaiLine={false}
        actions={
          <Button variant="primary" onClick={submit} disabled={!ready}>
            Submit request
          </Button>
        }
      />
      <div className={s.columns}>
        <div className={s.left}>
          <Card aria-labelledby="rf-papers">
            <div className={s.headRow}>
              <h2 id="rf-papers" className="heading-sm text-primary">
                Pick papers
              </h2>
              <InfoTip label="About the options" size={14}>
                Photocopy shows your marked answer sheet. Revaluation has a second examiner mark it again, and the marks can go down as well as up. Retotalling only re-adds the marks.
              </InfoTip>
            </div>
            <div className={`${t.wrap} ${s.scroll}`}>
              <table className={t.table}>
                <thead>
                  <tr>
                    <th scope="col">Course</th>
                    <th scope="col">Marks</th>
                    {REVAL_KINDS.map((k) => (
                      <th key={k.id} scope="col">
                        {k.label}
                        <span className={`body-xs text-tertiary ${s.fee}`}>{rupees(k.fee)}</span>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {open.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <span className={s.stack}>
                          <span className="label-md text-primary">{p.title}</span>
                          <span className="body-xs text-tertiary">{p.code}</span>
                        </span>
                      </td>
                      <td className="body-sm text-primary tabular">
                        {p.marks} / {p.of}
                      </td>
                      {REVAL_KINDS.map((k) => (
                        <td key={k.id}>
                          <Checkbox checked={!!pick[p.id]?.includes(k.id)} onChange={() => toggle(p.id, k.id)} aria-label={`${k.label} for ${p.title}`} />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
        <div className={s.right}>
          <Card aria-labelledby="rf-fee">
            <CardHeader id="rf-fee" title="Fee summary" />
            {items.length === 0 ? (
              <p className="body-sm text-tertiary" style={{ margin: 0 }}>
                No papers picked
              </p>
            ) : (
              <div className={s.sumList}>
                {items.map((i) => (
                  <div key={i.paperId} className={s.sumRow}>
                    <span className={s.stack}>
                      <span className="label-md text-primary">{paperById(i.paperId).title}</span>
                      <span className="body-xs text-tertiary">{i.kinds.map(kindLabel).join(' · ')}</span>
                    </span>
                    <span className="body-sm text-primary tabular">{rupees(i.kinds.reduce((a, k) => a + kindFee(k), 0))}</span>
                  </div>
                ))}
              </div>
            )}
            <div className={`${s.sumRow} ${s.sumTotal}`}>
              <span className="label-md text-primary">Total</span>
              <span className="heading-sm text-primary tabular">{rupees(total)}</span>
            </div>
          </Card>
          <Card aria-labelledby="rf-decl">
            <CardHeader id="rf-decl" title="Declaration" />
            <label className={s.decl}>
              <Checkbox checked={agree} onChange={(e) => setAgree(e.target.checked)} aria-label="I agree to the declaration" />
              <span className="body-sm text-primary">I confirm these details are correct and accept the revised marks, even if lower.</span>
            </label>
          </Card>
        </div>
      </div>
    </div>
  );
}

/* ───────────── Request detail (full page) ───────────── */
export function RevaluationDetail() {
  const { reqId = '' } = useParams();
  const requests = useRevalRequests();
  const r = requests.find((x) => x.id === reqId);
  usePageBreadcrumb(`Results / Revaluation / ${reqId}`);
  if (!r)
    return (
      <div className={s.page}>
        <BackLink to="/student/results?tab=revaluation" label="Revaluation" />
        <EmptyState icon="file" title="Request not found" />
      </div>
    );
  const done = r.step >= 4;
  return (
    <div className={s.page}>
      <BackLink to="/student/results?tab=revaluation" label="Revaluation" />
      <PageHeader title={`Request ${r.id}`} subtitle={`Submitted ${r.submitted}`} kaiLine={false} actions={<Badge tone={done ? 'success' : 'info'}>{TIMELINE_STEPS[r.step - 1]}</Badge>} />
      <StatStrip
        label="Request summary"
        variant="compact"
        stats={[
          { label: 'Papers', value: r.items.length },
          { label: 'Type', value: kindsLabel(r) },
          { label: 'Fee', value: rupees(r.fee) },
          { label: 'Status', value: TIMELINE_STEPS[r.step - 1] },
        ]}
      />
      <div className={s.columns}>
        <Card aria-labelledby="rd-p" className={s.left}>
          <CardHeader id="rd-p" title="Papers" />
          <div className={`${t.wrap} ${s.scroll}`}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th scope="col">Course</th>
                  <th scope="col">Marks</th>
                  <th scope="col">Type</th>
                  <th scope="col">Fee</th>
                </tr>
              </thead>
              <tbody>
                {r.items.map((i) => {
                  const p = paperById(i.paperId);
                  return (
                    <tr key={i.paperId}>
                      <td>
                        <span className={s.stack}>
                          <span className="label-md text-primary">{p.title}</span>
                          <span className="body-xs text-tertiary">{p.code}</span>
                        </span>
                      </td>
                      <td className="body-sm text-primary tabular">
                        {p.marks} / {p.of}
                      </td>
                      <td className="body-sm text-secondary">{i.kinds.map(kindLabel).join(', ')}</td>
                      <td className="body-sm text-primary tabular">{rupees(i.kinds.reduce((a, k) => a + kindFee(k), 0))}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
        <Card aria-labelledby="rd-t">
          <CardHeader id="rd-t" title="Status" />
          <ol className={s.steps}>
            {TIMELINE_STEPS.map((x, i) => (
              <li key={x} className={`${s.step} ${i < r.step ? s.stepOn : ''}`}>
                <span className={s.stepIcon}>{i < r.step && <Icon name="check" size={12} />}</span>
                <span className={s.stack}>
                  <span className={`label-md ${i < r.step ? 'text-primary' : 'text-tertiary'}`}>{x}</span>
                  {i === r.step - 1 && <span className="body-xs text-secondary">{i === 0 ? r.submitted : i === 3 && r.outcome ? r.outcome : 'In progress'}</span>}
                </span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}

/* ───────────── Grade cards tab ───────────── */
export function GradeCardsTab() {
  return (
    <Card aria-labelledby="gc-list">
      <h2 id="gc-list" className="heading-sm text-primary">
        Grade cards
      </h2>
      <div className={`${t.wrap} ${s.scroll}`}>
        <table className={t.table}>
          <thead>
            <tr>
              <th scope="col">Semester</th>
              <th scope="col">SGPA</th>
              <th scope="col">Credits</th>
              <th scope="col">Result date</th>
              <th scope="col">Status</th>
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {gradeCards.map((g) => (
              <tr key={g.id}>
                <td>
                  <span className={s.stack}>
                    <span className="label-md text-primary">{g.label}</span>
                    <span className="body-xs text-tertiary">{g.term}</span>
                  </span>
                </td>
                <td className="label-md text-primary tabular">{g.sgpa.toFixed(2)}</td>
                <td className="body-sm text-primary tabular">{g.credits}</td>
                <td className="body-sm text-secondary tabular">{g.resultDate}</td>
                <td>
                  <Badge tone="success">{g.status}</Badge>
                </td>
                <td className={s.actionCell}>
                  <Link to={`/student/results/grade-card/${g.id}`} className={s.iconBtn} aria-label={`View ${g.label} grade card`}>
                    <Icon name="eye" size={16} />
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

/* ───────────── Grade card (full page) ───────────── */
export function GradeCardPage() {
  const { sem = '' } = useParams();
  const g = gradeCards.find((x) => x.id === sem);
  usePageBreadcrumb(`Results / Grade card / ${g?.label ?? ''}`);
  const [toast, setToast] = useState<string | null>(null);
  if (!g)
    return (
      <div className={s.page}>
        <BackLink to="/student/results?tab=grades" label="Grade cards" />
        <EmptyState icon="file" title="Grade card not found" />
      </div>
    );
  const download = () => {
    setToast('Choose “Save as PDF” in the print window');
    window.setTimeout(() => window.print(), 150);
  };
  return (
    <div className={s.page}>
      <BackLink to="/student/results?tab=grades" label="Grade cards" />
      <PageHeader
        title={`Grade card · ${g.label}`}
        subtitle={`${g.term} · Arjun R · B.Tech Computer Science`}
        kaiLine={false}
        actions={
          <Button variant="primary" icon="download" onClick={download}>
            Download PDF
          </Button>
        }
      />
      <div className={s.printArea}>
        <p className={s.printTitle}>Vedhra · Grade card · {g.label} · Arjun R</p>
        <StatStrip
          label="Grade card summary"
          variant="compact"
          stats={[
            { label: 'SGPA', value: g.sgpa.toFixed(2), tone: 'success' },
            { label: 'CGPA', value: cgpaAfter(g.id).toFixed(2), meta: g.id === 's5' ? 'after this semester' : undefined },
            { label: 'Credits', value: g.credits },
            { label: 'Result date', value: g.resultDate },
          ]}
        />
        <Card aria-labelledby="gc-rows">
          <h2 id="gc-rows" className="heading-sm text-primary">
            Course-wise grades
          </h2>
          <div className={`${t.wrap} ${s.scroll}`}>
            <table className={t.table}>
              <thead>
                <tr>
                  <th scope="col">Course</th>
                  <th scope="col">Credits</th>
                  <th scope="col">Internal</th>
                  <th scope="col">External</th>
                  <th scope="col">Total</th>
                  <th scope="col">Grade</th>
                  <th scope="col">Points</th>
                  <th scope="col">Result</th>
                </tr>
              </thead>
              <tbody>
                {g.rows.map((r) => (
                  <tr key={r.code}>
                    <td>
                      <span className={s.stack}>
                        <span className="label-md text-primary">{r.title}</span>
                        <span className="body-xs text-tertiary">{r.code}</span>
                      </span>
                    </td>
                    <td className="body-sm text-primary tabular">{r.credits}</td>
                    <td className="body-sm text-secondary tabular">{r.internal} / 40</td>
                    <td className="body-sm text-secondary tabular">{r.external} / 60</td>
                    <td className="label-md text-primary tabular">{r.internal + r.external}</td>
                    <td className="label-md text-primary">{r.grade}</td>
                    <td className="body-sm text-primary tabular">{r.points}</td>
                    <td>
                      <Badge tone="success">Pass</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

/* ───────────── Course marks breakdown (full page, was a pop-up) ───────────── */
export function CourseMarksPage() {
  const { course = '' } = useParams();
  const r = sem6.find((x) => x.id === course);
  usePageBreadcrumb(`Results / ${r?.title ?? ''}`);
  useKaiLauncher({ context: `About ${r?.title ?? 'this course'}`, suggestions: [`How am I doing in ${r?.title ?? 'this course'}?`, 'What should I focus on next?'] });
  if (!r)
    return (
      <div className={s.page}>
        <BackLink to="/student/results" label="Results" />
        <EmptyState icon="file" title="Course not found" />
      </div>
    );
  return (
    <div className={s.page}>
      <BackLink to="/student/results" label="Results" />
      <PageHeader
        title={`${r.title} · assessments`}
        subtitle={`${r.code} · ${r.lecturer}`}
        actions={
          r.explain ? (
            <Button icon="eye" to="/student/results?view=explain">
              Explain my marks
            </Button>
          ) : undefined
        }
      />
      <StatStrip
        label="Course summary"
        variant="compact"
        stats={[
          { label: 'Graded so far', value: r.score },
          { label: 'Credits', value: r.credits },
          { label: 'Pending', value: r.pending },
          { label: 'CGPA', value: cgpa.toFixed(2) },
        ]}
      />
      <Card aria-labelledby="cm-t">
        <h2 id="cm-t" className="heading-sm text-primary">
          Marks breakdown
        </h2>
        <div className={`${t.wrap} ${s.scroll}`}>
          <table className={t.table}>
            <thead>
              <tr>
                <th scope="col">Assessment</th>
                <th scope="col">Score</th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="body-sm text-primary">{r.assessment}</td>
                <td className="label-md text-primary tabular">{r.score}</td>
                <td>
                  <Badge tone="success">Graded</Badge>
                </td>
              </tr>
              {pendingAssessments.map((p) => (
                <tr key={p}>
                  <td className="body-sm text-primary">{p}</td>
                  <td className="body-sm text-tertiary">–</td>
                  <td>
                    <Badge>Pending</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
