import { useCallback, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { Card, StatStrip } from '@/components/composites';
import { BackLink, Dialog, EmptyState, Toast } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { QUESTIONS, sampleBundles, type QuestionId } from '@/data/exams.sample';
import { fmt, setBooklets, setReview, useExamsStore, type BookletReview, type BookletState, type KaiOptions } from './examsStore';
import { LABEL_OF, MAX_OF, SECTION_OF, STATUS_BADGE, bookletStatus, isDecided, kaiAnswer, nextPending, similarityPercent, workingTotal } from './kaiCheck';
import { cx, useToastState } from './parts';
import s from './KaiReview.module.css';

const isQ = (v: string | null): v is QuestionId => QUESTIONS.some((q) => q.id === v);

function validate(raw: string, q: QuestionId): string | null {
  if (raw.trim() === '') return 'Enter a score.';
  const n = Number(raw);
  if (!Number.isFinite(n)) return 'Score must be a number.';
  if (n < 0 || n > MAX_OF[q]) return `Score must be between 0 and ${fmt(MAX_OF[q])}.`;
  if (Math.round(n * 2) !== n * 2) return 'Scores go in steps of 0.5.';
  return null;
}

/** F06.6b Review KAI scores (Figma 126:17538). `/exams/evaluation/:bookletId?view=review&q=q5`. */
export function KaiReview({ bundleId, activeId }: { bundleId: string; activeId: string }) {
  const bundle = sampleBundles.find((b) => b.id === bundleId)!;
  usePageBreadcrumb(`Exams / Evaluation / ${bundle.courseCode} / Review KAI scores`);
  useKaiLauncher({ context: 'About KAI scores', suggestions: ['Why did KAI suggest this score?', 'Which answers are flagged for similarity?'] });
  const store = useExamsStore();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { toast, setToast, close } = useToastState();
  const [saved, setSaved] = useState<string | null>(null);
  const closeSaved = useCallback(() => setSaved(null), []);
  const run = store.kai[bundleId];
  const o = run.ranWith;

  if (run.status !== 'done' || !o) {
    return (
      <>
        <BackLink to={`/exams/evaluation?bundle=${bundleId}`}>Back to all booklets</BackLink>
        <h1 className="heading-xl text-primary">Review KAI scores · {bundle.courseCode}</h1>
        <Card>
          <EmptyState
            icon="sparkles"
            title={run.status === 'running' ? 'KAI is still checking' : 'KAI has not checked this bundle'}
            body={run.status === 'running' ? 'Scores appear here when checking finishes.' : 'Add the question paper and model answer, then start KAI checking.'}
            action={
              <Button size="sm" to={`/exams/evaluation?bundle=${bundleId}&step=setup`}>
                {run.status === 'running' ? 'View progress' : 'Set up KAI checking'}
              </Button>
            }
          />
        </Card>
      </>
    );
  }

  const q: QuestionId = isQ(params.get('q')) ? (params.get('q') as QuestionId) : 'q1';
  const review = store.review;
  const statuses = bundle.booklets.map((b) => bookletStatus(bundle, b.id, review[b.id], o));
  const count = (st: string) => statuses.filter((x) => x === st).length;

  const go = (booklet: string, qq: QuestionId) => navigate(`/exams/evaluation/${booklet}?view=review&q=${qq}`, { replace: true });

  const decide = (entry: BookletReview[QuestionId] | undefined) => {
    const next: BookletReview = { ...review[activeId] };
    if (entry) next[q] = entry;
    else delete next[q];
    setReview({ [activeId]: next });
    if (entry?.status) {
      const n = nextPending(bundle, { ...review, [activeId]: next }, { booklet: activeId, q });
      if (n) go(n.booklet, n.q);
    }
  };

  const approvable = bundle.booklets.flatMap((b) =>
    QUESTIONS.filter((x) => {
      const a = kaiAnswer(bundle, b.id, x.id, o);
      return !isDecided(review[b.id]?.[x.id]) && !a.flag && a.score !== undefined;
    }).map((x) => ({ b: b.id, q: x.id, v: kaiAnswer(bundle, b.id, x.id, o).score! })),
  );
  const approveAll = () => {
    const before = review;
    const patch: Record<string, BookletReview> = {};
    for (const x of approvable) patch[x.b] = { ...(patch[x.b] ?? review[x.b]), [x.q]: { ...review[x.b]?.[x.q], status: 'approved', value: x.v } };
    setReview(patch);
    setToast({ message: `Approved ${approvable.length} KAI scores. Flagged answers still need you.`, undo: () => (setReview(before), close()) });
  };

  const dirty = bundle.booklets.some((b) => QUESTIONS.some((x) => isDecided(review[b.id]?.[x.id]) && review[b.id]?.[x.id]?.value !== store.booklets[b.id].scores[x.id]));
  const save = () => {
    const patch: Record<string, BookletState> = {};
    for (const b of bundle.booklets) {
      const scores = { ...store.booklets[b.id].scores };
      for (const x of QUESTIONS) {
        const e = review[b.id]?.[x.id];
        if (isDecided(e)) scores[x.id] = e!.value;
      }
      patch[b.id] = { scores, evaluated: QUESTIONS.every((x) => scores[x.id] !== undefined) };
    }
    setBooklets(patch);
    const n = Object.values(patch).filter((p) => p.evaluated).length;
    setSaved(`Saved ${n} ${n === 1 ? 'booklet' : 'booklets'} locally.`);
  };

  return (
    <>
      <BackLink to={`/exams/evaluation?bundle=${bundleId}`}>Back to all booklets</BackLink>
      <div className={s.head}>
        <div className={s.headText}>
          <h1 className="heading-xl text-primary">Review KAI scores · {bundle.courseCode}</h1>
          <p className="body-sm text-secondary">
            {bundle.courseName} · {bundle.exam} · {bundle.booklets.length} booklets · total out of 75
          </p>
        </div>
        <Button onClick={save}>Save</Button>
        <Button variant="primary" icon="check" disabled={!approvable.length} title={approvable.length ? undefined : 'No unflagged KAI scores left to approve'} onClick={approveAll}>
          Approve all reviewed
        </Button>
      </div>

      <StatStrip
        variant="compact"
        metaInline
        label="KAI review summary"
        stats={[
          { label: 'Scored by KAI', value: o.score ? `${bundle.booklets.length} of ${bundle.booklets.length}` : '0', meta: o.score ? 'against your model answer' : 'scoring was off' },
          { label: 'Approved', value: count('approved'), meta: 'by you' },
          { label: 'Edited', value: count('edited'), meta: 'you changed a score' },
          { label: 'Flagged', value: count('flagged'), meta: 'similarity or unclear writing', tone: count('flagged') ? 'warning' : undefined },
        ]}
      />

      <div className={s.cols}>
        <nav className={s.list} aria-label="Booklets">
          {bundle.booklets.map((b, i) => {
            const st = STATUS_BADGE[statuses[i]];
            return (
              <button
                key={b.id}
                type="button"
                className={s.bookletBtn}
                aria-current={b.id === activeId ? 'true' : undefined}
                onClick={() => go(b.id, nextPending(bundle, { [b.id]: review[b.id] ?? {} }, { booklet: b.id, q: 'q8' })?.q ?? 'q1')}
              >
                <span className={s.bookletText}>
                  <span className="label-md text-primary">{b.id}</span>
                  <span className="body-xs text-secondary tabular">{workingTotal(bundle, b.id, review[b.id], o)} / 75</span>
                </span>
                <Badge tone={st.tone}>{st.label}</Badge>
              </button>
            );
          })}
        </nav>

        <AnswerCard key={`${activeId}-${q}`} bundleId={bundleId} booklet={activeId} q={q} o={o} onQ={(qq) => setParams({ view: 'review', q: qq }, { replace: true })} onDecide={decide} />
      </div>

      <div className={s.foot}>
        {dirty && <Badge tone="warning">Unsaved approvals</Badge>}
        <p className="body-xs text-tertiary">Approved scores are marks only after you save.</p>
      </div>

      {toast && <Toast message={toast.message} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} onClose={close} />}
      {saved && <Toast tone="success" message={saved} onClose={closeSaved} />}
    </>
  );
}

function AnswerCard({
  bundleId,
  booklet,
  q,
  o,
  onQ,
  onDecide,
}: {
  bundleId: string;
  booklet: string;
  q: QuestionId;
  o: KaiOptions;
  onQ: (q: QuestionId) => void;
  onDecide: (e: BookletReview[QuestionId] | undefined) => void;
}) {
  const bundle = sampleBundles.find((b) => b.id === bundleId)!;
  const store = useExamsStore();
  const r = store.review[booklet] ?? {};
  const entry = r[q];
  const a = kaiAnswer(bundle, booklet, q, o);
  const kq = bundle.kai.questions[q];
  const [raw, setRaw] = useState(entry?.value !== undefined ? String(entry.value) : a.score !== undefined ? String(a.score) : '');
  const [compare, setCompare] = useState<{ a: string; b: string; owner: string } | null>(null);
  const [scan, setScan] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const err = validate(raw, q);
  const decided = isDecided(entry);
  const v = Number(raw);
  const max = fmt(MAX_OF[q]);

  const approve = () => !err && onDecide({ ...entry, status: v === a.score ? 'approved' : 'edited', value: v });
  const ownerEntry = (owner: string) => store.review[owner]?.[q];
  const toggleRefer = (owner: string) => {
    const e = ownerEntry(owner);
    setReview({ [owner]: { ...store.review[owner], [q]: { ...e, referred: !e?.referred } } });
  };

  return (
    <Card className={s.review} aria-labelledby="kr-title">
      <div className={s.reviewHead}>
        <div className={s.reviewHeadText}>
          <h2 id="kr-title" className="heading-sm text-primary">
            {booklet} · {LABEL_OF[q]} ({max} marks)
          </h2>
          <p className="body-xs text-secondary">
            Section {SECTION_OF[q]} · {kq.prompt}
          </p>
        </div>
        <button type="button" className={s.linkBtn} onClick={() => setScan(true)}>
          View scanned page
        </button>
      </div>

      <div className={s.qNav} role="group" aria-label="Questions">
        {QUESTIONS.map((x) => {
          const xa = kaiAnswer(bundle, booklet, x.id, o);
          const xe = r[x.id];
          const done = isDecided(xe);
          const flag = xa.flag && !done && !xe?.referred;
          return (
            <button key={x.id} type="button" className={s.qBtn} aria-current={x.id === q ? 'true' : undefined} onClick={() => onQ(x.id)}>
              {x.label}
              {done && (
                <span className={s.qDone}>
                  <Icon name="check" size={12} label="reviewed" />
                </span>
              )}
              {flag && (
                <span className={s.qFlag}>
                  <Icon name="alert" size={12} label="flagged" />
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className={s.answers}>
        <div className={s.answerBox}>
          <p className="label-sm text-secondary">Student answer (read by KAI)</p>
          <p className="body-sm text-primary">{a.answer}</p>
        </div>
        <div className={s.answerBox}>
          <p className="label-sm text-secondary">Your model answer</p>
          <p className="body-sm text-primary">{kq.model}</p>
        </div>
      </div>

      <div className={s.kaiBox}>
        <span className={s.kaiIcon}>
          <Icon name="sparkles" size={16} />
        </span>
        <div className={s.kaiText}>
          <p className="label-md text-primary">{a.score !== undefined ? `KAI suggests ${fmt(a.score)} / ${max}` : 'KAI did not score this answer'}</p>
          <p className="body-xs text-secondary">{a.reason}</p>
          <p className="body-xs text-tertiary">from the scanned booklet and your model answer</p>
        </div>
        <div className={s.scoreField}>
          <input
            ref={input}
            className={cx(s.scoreInput, raw !== '' && err && s.scoreInvalid)}
            inputMode="decimal"
            aria-label={`Score for ${LABEL_OF[q]}, out of ${max}`}
            aria-invalid={raw !== '' && err ? true : undefined}
            disabled={decided}
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && approve()}
          />
          <span className="body-sm text-secondary">/ {max}</span>
        </div>
      </div>
      {raw !== '' && err && !decided && (
        <p className={cx('body-xs', s.error)} role="alert">
          {err}
        </p>
      )}

      {a.flag?.kind === 'similarity' && (
        <div className={s.flag}>
          <span className={s.flagIcon}>
            <Icon name="alert" size={16} />
          </span>
          <p className="body-sm text-primary">
            Similarity check: {similarityPercent(a.flag, o)}% of this answer matches booklet {a.flag.with}.{' '}
            {o.excludeNotes ? 'Common wording from the course notes is already excluded.' : 'Wording from the course notes is included in this match.'} Decide whether to refer it to the
            exam cell.
          </p>
          <Button size="sm" onClick={() => setCompare({ a: booklet, b: (a.flag as { with: string }).with, owner: booklet })}>
            Compare side by side
          </Button>
        </div>
      )}
      {a.flag?.kind === 'unclear' && (
        <div className={s.flag}>
          <span className={s.flagIcon}>
            <Icon name="alert" size={16} />
          </span>
          <p className="body-sm text-primary">Unclear writing: {a.flag.note} Check the scanned page before you approve.</p>
          <Button size="sm" onClick={() => setScan(true)}>
            View scanned page
          </Button>
        </div>
      )}
      {a.related && (
        <div className={cx(s.flag, s.flagInfo)}>
          <span className={s.flagIcon}>
            <Icon name="info" size={16} />
          </span>
          <p className="body-sm text-primary">
            KAI found {a.related.percent}% overlap with {a.related.booklet} {LABEL_OF[q]}. The flag sits on that booklet.
          </p>
          <Button size="sm" onClick={() => setCompare({ a: booklet, b: a.related!.booklet, owner: a.related!.booklet })}>
            Compare side by side
          </Button>
        </div>
      )}

      {decided ? (
        <div className={s.actions}>
          <Badge tone="success">
            {entry!.status === 'edited' ? `Edited by you · ${fmt(entry!.value!)} / ${max}` : `Approved by you · ${fmt(entry!.value!)} / ${max}`}
          </Badge>
          {entry!.status === 'edited' && a.score !== undefined && <span className="body-xs text-secondary">KAI suggested {fmt(a.score)}</span>}
          {entry?.referred && <Badge tone="warning">Referred to exam cell (local)</Badge>}
          <Button size="sm" icon="edit" onClick={() => onDecide({ ...entry, status: undefined, value: undefined })}>
            Change
          </Button>
        </div>
      ) : (
        <div className={s.actions}>
          <Button size="sm" variant="primary" icon="check" disabled={!!err} title={err ?? undefined} onClick={approve}>
            {`Approve ${err ? '' : fmt(v)}`.trim()}
          </Button>
          <Button size="sm" icon="edit" onClick={() => (input.current?.focus(), input.current?.select())}>
            Edit score
          </Button>
          {a.flag && (
            <Button size="sm" onClick={() => toggleRefer(booklet)}>
              {entry?.referred ? 'Undo referral' : 'Refer to exam cell'}
            </Button>
          )}
          {entry?.referred && <Badge tone="warning">Referred to exam cell (local)</Badge>}
          {a.score !== undefined && v !== a.score && !err && <span className="body-xs text-secondary">Edited from KAI's {fmt(a.score)}</span>}
        </div>
      )}

      <Dialog
        open={!!compare}
        onClose={() => setCompare(null)}
        width={760}
        title={`Compare ${LABEL_OF[q]} answers`}
        description={
          compare
            ? (() => {
                const f = kaiAnswer(bundle, compare.owner, q, o).flag;
                return f?.kind === 'similarity' ? `${similarityPercent(f, o)}% match · ${o.excludeNotes ? 'course-note wording excluded' : 'course-note wording included'} · from the scanned booklets` : undefined;
              })()
            : undefined
        }
        footer={
          compare && (
            <>
              <Button onClick={() => setCompare(null)}>Close</Button>
              <Button variant="primary" onClick={() => (toggleRefer(compare.owner), setCompare(null))}>
                {ownerEntry(compare.owner)?.referred ? 'Undo referral' : 'Refer to exam cell'}
              </Button>
            </>
          )
        }
      >
        {compare && (
          <div className={s.compare}>
            {[compare.a, compare.b].map((id) => (
              <div key={id} className={s.answerBox}>
                <p className="label-sm text-secondary">
                  {id} · {LABEL_OF[q]}
                </p>
                <p className="body-sm text-primary">{kaiAnswer(bundle, id, q, o).answer}</p>
              </div>
            ))}
          </div>
        )}
      </Dialog>

      <Dialog open={scan} onClose={() => setScan(false)} width={560} title={`Scanned page · ${booklet}`} description={LABEL_OF[q]}>
        <div className={s.page}>
          <p className="label-md text-primary">
            {LABEL_OF[q]}. {kq.prompt}
          </p>
          <p className="body-md text-primary">
            {a.answer.split(/(\[[^\]]+\])/).map((part, i) =>
              part.startsWith('[') ? (
                <span key={i} className={s.illegible} aria-label="unreadable text">
                  {part}
                </span>
              ) : (
                <span key={i}>{part}</span>
              ),
            )}
          </p>
        </div>
      </Dialog>
    </Card>
  );
}
