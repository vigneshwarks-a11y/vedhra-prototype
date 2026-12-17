import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { Card, KaiNote } from '@/components/composites';
import { KaiReview } from './KaiReview';
import { kaiAnswer } from './kaiCheck';
import { BackLink, EmptyState, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { QUESTIONS, type QuestionId, type Scores } from '@/data/exams.sample';
import { droppedB, findBooklet, fmt, hasAnyScore, sections, setBooklets, setReview, useExamsStore, type BookletReview, type BookletState } from './examsStore';
import { cx } from './parts';
import s from './BookletMarks.module.css';

type Raw = Record<string, Partial<Record<QuestionId, string>>>;

const SECTIONS = [
  { id: 'A', label: 'Section A', qs: ['q1', 'q2', 'q3'] },
  { id: 'B', label: 'Section B · best 2 of 3', qs: ['q4', 'q5', 'q6'] },
  { id: 'C', label: 'Section C', qs: ['q7', 'q8'] },
] as const;
const MAX: Record<QuestionId, number> = Object.fromEntries(QUESTIONS.map((q) => [q.id, q.max])) as Record<QuestionId, number>;
const LABEL: Record<QuestionId, string> = Object.fromEntries(QUESTIONS.map((q) => [q.id, q.label])) as Record<QuestionId, string>;

/** Returns an error message, or null when the cell is blank or valid. Marks go in steps of 0.5. */
function validate(raw: string | undefined, q: QuestionId): string | null {
  if (raw === undefined || raw.trim() === '') return null;
  const n = Number(raw);
  if (!Number.isFinite(n)) return `${LABEL[q]} must be a number`;
  if (n < 0) return `${LABEL[q]} cannot be below 0`;
  if (n > MAX[q]) return `${LABEL[q]} is above ${fmt(MAX[q])}`;
  if (Math.round(n * 2) !== n * 2) return `${LABEL[q]} goes in steps of 0.5`;
  return null;
}

const toScores = (r: Partial<Record<QuestionId, string>> = {}): Scores => {
  const out: Scores = {};
  for (const q of QUESTIONS) {
    const v = r[q.id];
    if (v !== undefined && v.trim() !== '' && validate(v, q.id) === null) out[q.id] = Number(v);
  }
  return out;
};
const toRaw = (sc: Scores) => Object.fromEntries(Object.entries(sc).map(([k, v]) => [k, String(v)])) as Partial<Record<QuestionId, string>>;

/** F06.6 Enter booklet marks (Figma 78:4396). Shows the whole bundle; `:bookletId` is the active row. */
export function BookletMarks() {
  const { bookletId = '' } = useParams();
  const [params] = useSearchParams();
  const found = findBooklet(bookletId);
  usePageBreadcrumb(found ? `Exams / Evaluation / ${found.bundle.courseCode} / Enter marks` : 'Exams / Evaluation');
  useKaiLauncher({ context: 'About entering marks', suggestions: ['Why is RESMETH-BF38993 flagged?', 'How does best 2 of 3 work in Section B?'] });

  if (!found) {
    return (
      <>
        <BackLink to="/exams/evaluation">Back to all booklets</BackLink>
        <h1 className="visually-hidden">Enter marks</h1>
        <Card>
          <EmptyState icon="search" title="Booklet not found" body={`No booklet with ID ${bookletId} in your bundles.`} action={<Button size="sm" to="/exams/evaluation">Open evaluation bundle</Button>} />
        </Card>
      </>
    );
  }
  return <MarksOrReview bundleId={found.bundle.id} activeId={bookletId} view={params.get('view')} />;
}

/** F06.6b (`?view=review`) is the default once KAI has checked the bundle; `?view=grid` is the manual F06.6 grid. */
function MarksOrReview({ bundleId, activeId, view }: { bundleId: string; activeId: string; view: string | null }) {
  const store = useExamsStore();
  const done = store.kai[bundleId].status === 'done';
  if (view === 'review' || (view !== 'grid' && done)) return <KaiReview key={bundleId} bundleId={bundleId} activeId={activeId} />;
  return <MarksGrid key={bundleId} bundleId={bundleId} activeId={activeId} />;
}

function MarksGrid({ bundleId, activeId }: { bundleId: string; activeId: string }) {
  const navigate = useNavigate();
  const store = useExamsStore();
  const { bundle } = findBooklet(activeId)!;
  const booklets = bundle.booklets;
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const run = store.kai[bundleId];
  const kaiDone = run.status === 'done' && !!run.ranWith;

  const savedRaw = useMemo<Raw>(() => Object.fromEntries(booklets.map((b) => [b.id, toRaw(store.booklets[b.id].scores)])), [booklets, store.booklets]);
  const [raw, setRaw] = useState<Raw>(savedRaw);
  const dirty = booklets.some((b) => QUESTIONS.some((q) => (raw[b.id]?.[q.id] ?? '') !== (savedRaw[b.id]?.[q.id] ?? '')));

  const errors = booklets.flatMap((b) =>
    QUESTIONS.map((q) => {
      const e = validate(raw[b.id]?.[q.id], q.id);
      return e ? { key: `${b.id}-${q.id}`, text: `${b.id}: ${e}` } : null;
    }).filter(Boolean),
  ) as { key: string; text: string }[];

  // Focus the active booklet's first cell when the route changes.
  const rowRefs = useRef<Record<string, HTMLTableRowElement | null>>({});
  useEffect(() => {
    const row = rowRefs.current[activeId];
    if (!row || row.contains(document.activeElement)) return;
    row.scrollIntoView({ block: 'nearest' });
    row.querySelector<HTMLInputElement>('input')?.focus({ preventScroll: true });
  }, [activeId]);

  const setCell = (id: string, q: QuestionId, v: string) => setRaw((r) => ({ ...r, [id]: { ...r[id], [q]: v } }));

  /** Save is always available (Figma F06.6a 93:9570): it saves whatever is entered and reports the count. */
  const save = () => {
    const patch: Record<string, BookletState> = Object.fromEntries(
      booklets.map((b) => {
        const sc = toScores(raw[b.id]);
        return [b.id, { scores: sc, evaluated: hasAnyScore(sc) }];
      }),
    );
    setBooklets(patch);
    // Keep KAI review in step: a saved mark counts as approved (same as KAI) or edited.
    if (kaiDone) {
      const rv: Record<string, BookletReview> = {};
      for (const b of booklets) {
        const r: BookletReview = { ...store.review[b.id] };
        for (const q of QUESTIONS) {
          const v = patch[b.id].scores[q.id];
          if (v === undefined) continue;
          const k = kaiAnswer(bundle, b.id, q.id, run.ranWith!).score;
          r[q.id] = { ...r[q.id], value: v, status: v === k ? 'approved' : 'edited' };
        }
        rv[b.id] = r;
      }
      setReview(rv);
    }
    const evaluated = Object.values(patch).filter((p) => p.evaluated).length;
    setToast(`Saved ${evaluated} ${evaluated === 1 ? 'booklet' : 'booklets'} locally.`);
  };

  const saveReason = errors.length ? `Fix ${errors.length} mark${errors.length > 1 ? 's' : ''} before saving.` : null;

  return (
    <>
      <BackLink to={`/exams/evaluation?bundle=${bundleId}`}>Back to all booklets</BackLink>

      <Card className={s.head} aria-labelledby="bm-title">
        <div className={s.headText}>
          <h1 id="bm-title" className="heading-lg text-primary">
            Enter marks · {bundle.courseCode}
          </h1>
          <p className="body-sm text-secondary">
            {bundle.courseName} · {booklets.length} booklets · total out of 75
          </p>
          {run.status === 'idle' && <p className="body-xs text-tertiary">KAI has not checked this bundle yet.</p>}
        </div>
        {kaiDone ? (
          <Button variant="secondary" to={`/exams/evaluation/${activeId}?view=review`}>Review KAI scores</Button>
        ) : (
run.status === 'running' ? (
          <Button variant="ai" disabled>KAI is checking…</Button>
        ) : (
          <Button variant="ai" to={`/exams/evaluation?bundle=${bundleId}&step=setup`}>Set up KAI checking</Button>
        )
        )}
        <Button variant="primary" disabled={!!saveReason} onClick={save} aria-describedby="bm-save-reason">
          Save
        </Button>
      </Card>

      <p className={cx('body-xs', s.notice)}>Blank cells count as 0. Section B: best 2 of 3 answers count.</p>

      {kaiDone && (
        <KaiNote source={`from your model answer and the scanned booklets · checked today, ${run.finishedAt}`}>
          KAI suggested a score for every answer. Approve or edit them in Review KAI scores; marks you save here count as your decision.
        </KaiNote>
      )}

      <Card className={s.grid} aria-label="Marks grid">
        <div className={s.scroll}>
          <table className={s.table}>
            <colgroup>
              <col />
              {SECTIONS.map((sec) => (
                <Fragment key={sec.id}>
                  {sec.qs.map((q) => (
                    <col key={q} style={{ width: sec.id === 'C' ? 78 : 74 }} />
                  ))}
                  <col style={{ width: 62 }} />
                </Fragment>
              ))}
              <col style={{ width: 92 }} />
            </colgroup>
            <thead>
              <tr className={s.groupRow}>
                <th scope="colgroup">
                  <span className="visually-hidden">Booklet</span>
                </th>
                {SECTIONS.map((sec) => (
                  <th key={sec.id} scope="colgroup" colSpan={sec.qs.length + 1}>
                    {sec.label}
                  </th>
                ))}
                <th scope="colgroup">
                  <span className="visually-hidden">Total</span>
                </th>
              </tr>
              <tr className={s.colRow}>
                <th scope="col">Booklet</th>
                {SECTIONS.map((sec) => (
                  <Fragment key={sec.id}>
                    {sec.qs.map((q) => (
                      <th key={q} scope="col">
                        {LABEL[q]} /{fmt(MAX[q])}
                      </th>
                    ))}
                    <th scope="col">Sec {sec.id}</th>
                  </Fragment>
                ))}
                <th scope="col">Total /75</th>
              </tr>
            </thead>
            <tbody>
              {booklets.map((b) => {
                const r = raw[b.id] ?? {};
                const sc = toScores(r);
                const sum = sections(sc);
                const dropped = droppedB(sc);
                const active = b.id === activeId;
                const secVal = { A: sum.a, B: sum.b, C: sum.c };
                return (
                  <tr
                    key={b.id}
                    ref={(el) => (rowRefs.current[b.id] = el)}
                    className={cx(s.row, active && s.rowActive)}
                    aria-current={active ? 'true' : undefined}
                    onFocus={() => !active && navigate(`/exams/evaluation/${b.id}`, { replace: true })}
                  >
                    <th scope="row">
                      <div className={s.booklet}>
                        <span className={s.bookletId}>{b.id}</span>
                        <span className="body-xs text-secondary tabular">{b.barcode}</span>
                        {store.booklets[b.id].evaluated && <Badge tone="success">Evaluated</Badge>}
                      </div>
                    </th>
                    {SECTIONS.map((sec) => (
                      <Fragment key={sec.id}>
                        {sec.qs.map((q) => {
                          const v = r[q] ?? '';
                          const err = validate(v, q);
                          const isDropped = sec.id === 'B' && dropped === q;
                          return (
                            <td key={q}>
                              <div className={s.cell}>
                                <input
                                  className={cx(s.input, err && s.inputInvalid, isDropped && s.inputDropped)}
                                  inputMode="decimal"
                                  autoComplete="off"
                                  aria-label={`${LABEL[q]} out of ${fmt(MAX[q])}, ${b.id}${isDropped ? ', not counted (best 2 of 3)' : ''}`}
                                  aria-invalid={err ? true : undefined}
                                  title={err ?? (isDropped ? 'Not counted: best 2 of 3' : undefined)}
                                                                    value={v}
                                  onChange={(e) => setCell(b.id, q, e.target.value)}
                                />
                              </div>
                            </td>
                          );
                        })}
                        <td className={s.num}>{fmt(secVal[sec.id])}</td>
                      </Fragment>
                    ))}
                    <td className={cx(s.num, 'label-md')}>{fmt(sum.total)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className={s.foot}>
          {errors.length > 0 && (
            <ul className={cx('body-xs', s.errors)} role="alert">
              {errors.map((e) => (
                <li key={e.key}>{e.text}</li>
              ))}
            </ul>
          )}
          <div className={s.footLine}>
            {dirty && <Badge tone="warning">Unsaved changes</Badge>}
            <p id="bm-save-reason" className="body-xs text-tertiary">
              {saveReason && dirty ? `${saveReason} ` : ''}Unsaved edits are discarded if you leave without saving.
            </p>
          </div>
        </div>
      </Card>

      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </>
  );
}
