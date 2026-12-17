import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card, KaiInsight } from '@/components/composites';
import { BackLink, Dialog, EmptyState, Toast } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKai } from '@/layout/KaiContext';
import { featureOn, logKaiAction, useKaiStatus } from '@/layout/askKai/kaiStatus';
import { COURSE, unitLabel, weakItems, type BankQuestion } from '@/data/questionBank.sample';
import { removeFromBank, setStatus, useBank } from './qbStore';
import { AddToQuizDialog, QuestionFormDialog } from './QuestionForms';
import { Options, STATUS_TONE, Tags, useConsent } from './parts';
import s from './QuestionDetail.module.css';

const marksLabel = (n: number) => `${n} ${n === 1 ? 'mark' : 'marks'}`;
const ORIGIN: Record<BankQuestion['origin'], string> = {
  faculty: 'Written by you',
  kai: 'Drafted by KAI',
  imported: 'Imported',
  variant: 'KAI variant',
  revision: 'KAI revision',
};

/** Question Bank · one question as its own page (opened from Preview). Prev / next walk the bank in list order. */
export function QuestionDetail() {
  const { qid = '' } = useParams();
  const bank = useBank();
  const navigate = useNavigate();
  const { ask } = useKai();
  const st = useKaiStatus();
  const { run, dialog: consentDialog } = useConsent();
  const [edit, setEdit] = useState(false);
  const [addTo, setAddTo] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone?: 'success'; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const idx = bank.findIndex((x) => x.id.toLowerCase() === qid.toLowerCase());
  const q = idx >= 0 ? bank[idx] : undefined;
  usePageBreadcrumb(q ? `Question Bank / ${q.id}` : 'Question Bank');

  if (!q) {
    return (
      <div className={s.page}>
        <BackLink to="/question-bank/psy-301">PSY-301 question bank</BackLink>
        <EmptyState icon="search" title="Question not found" body={`There is no question ${qid} in the ${COURSE.code} bank. It may have been deleted.`} />
      </div>
    );
  }

  const prev = idx > 0 ? bank[idx - 1] : undefined;
  const next = idx < bank.length - 1 ? bank[idx + 1] : undefined;
  const weak = weakItems.find((w) => w.id === q.id && w.suggestion !== 'Keep');
  const siblings = bank.filter((x) => x.id !== q.id && (x.variantOf === q.id || (q.variantOf && (x.id === q.variantOf || x.variantOf === q.variantOf))));
  const kaiBlocked = st.unavailable || !featureOn(st, COURSE.id, 'createQuiz');

  const approve = () => {
    const prevStatus = q.status;
    setStatus([q.id], 'Approved');
    logKaiAction(`Question bank · approved ${q.id}`, `${q.co} · ${q.bloom}`);
    setToast({ message: `${q.id} approved · it can now be used in quizzes`, tone: 'success', undo: () => setStatus([q.id], prevStatus) });
  };
  const del = () => {
    removeFromBank([q.id]);
    setConfirmDelete(false);
    logKaiAction(`Question bank · deleted ${q.id}`, q.text.slice(0, 60));
    navigate('/question-bank/psy-301');
  };

  return (
    <div className={s.page}>
      <div className={s.topRow}>
        <BackLink to="/question-bank/psy-301">PSY-301 question bank</BackLink>
        <nav className={s.pager} aria-label="Other questions">
          <span className="body-xs text-tertiary">
            {idx + 1} of {bank.length}
          </span>
          <Button size="sm" icon="chevron-left" disabled={!prev} to={prev ? `/question-bank/q/${prev.id}` : undefined} aria-label={prev ? `Previous question ${prev.id}` : 'No previous question'}>
            Previous
          </Button>
          <Button size="sm" disabled={!next} to={next ? `/question-bank/q/${next.id}` : undefined} aria-label={next ? `Next question ${next.id}` : 'No next question'}>
            <span className={s.nextInner}>
              Next
              <Icon name="chevron-right" size={16} />
            </span>
          </Button>
        </nav>
      </div>

      <header className={s.header}>
        <div className={s.headText}>
          <p className="caption-overline text-tertiary">
            {q.id} · {COURSE.code} · {unitLabel(q.unit)}
          </p>
          <h1 className="heading-lg text-primary">{q.text}</h1>
          <div className={s.headMeta}>
            <Badge tone={STATUS_TONE[q.status]}>{q.status}</Badge>
            <Tags q={q} />
          </div>
        </div>
        <div className={s.headActions}>
          <Button icon="edit" onClick={() => setEdit(true)}>
            Edit
          </Button>
          <Button icon="plus" onClick={() => setAddTo(true)}>
            Add to quiz
          </Button>
          {q.status === 'Approved' ? (
            <Button variant="ai" disabled={kaiBlocked} onClick={() => run(() => navigate(`/question-bank/variants?id=${q.id}`))}>
              Make variants with KAI
            </Button>
          ) : (
            <Button variant="primary" icon="check" onClick={approve}>
              Approve
            </Button>
          )}
        </div>
      </header>

      <div className={s.layout}>
        <div className={s.main}>
          <Card className={s.card} aria-labelledby="qd-answer">
            <h2 id="qd-answer" className="heading-sm text-primary">
              {q.options ? 'Options and answer' : 'Model answer'}
            </h2>
            {q.options ? (
              <Options options={q.options} answer={q.answer} />
            ) : (
              <p className={`body-md text-primary ${s.modelAnswer}`}>{String(q.answer)}</p>
            )}
            <div className={s.why}>
              <p className="label-sm text-primary">Why this is the answer</p>
              <p className="body-sm text-secondary">{q.why}</p>
            </div>
          </Card>

          {weak ? (
            <KaiInsight
              headingLevel={2}
              source={`from student responses in ${weak.usedIn}`}
              title={`${weak.suggestion} this question`}
              body={`${Math.round(weak.facility * 100)}% answered correctly · discrimination ${weak.discrimination.toFixed(2)}. ${weak.note}`}
              action={{ label: 'Rewrite with KAI', onClick: () => run(() => ask(`Rewrite ${q.id} so it separates stronger and weaker students better`)) }}
              secondaryAction={{ label: 'See all weak items', to: '/question-bank/psy-301?kai=weak' }}
            />
          ) : (
            <KaiInsight
              headingLevel={2}
              source={q.usedIn === 'Not used yet' ? 'from the bank and the Internal 2 blueprint' : `from student responses in ${q.usedIn}`}
              title={q.usedIn === 'Not used yet' ? `Not used yet · fits ${q.co} in Internal 2` : 'Working as intended'}
              body={
                q.usedIn === 'Not used yet'
                  ? `${q.co} is short of its Internal 2 target. This ${q.difficulty.toLowerCase()} ${q.type} item would help fill it.`
                  : 'Students who did well overall got this right more often than those who did not. No change needed.'
              }
              action={{ label: 'Ask KAI about this question', onClick: () => ask(`How did students do on ${q.id}, and is it a good fit for Internal 2?`) }}
            />
          )}

          {siblings.length > 0 && (
            <Card className={s.card} aria-labelledby="qd-related">
              <h2 id="qd-related" className="heading-sm text-primary">
                Related versions · {siblings.length}
              </h2>
              <ul className={s.related}>
                {siblings.map((x) => (
                  <li key={x.id}>
                    <Link to={`/question-bank/q/${x.id}`} className={s.relatedRow}>
                      <span className={s.relatedText}>
                        <span className="label-md text-primary">{x.text}</span>
                        <span className="body-xs text-secondary">
                          {x.id} · {x.co} · {x.difficulty}
                        </span>
                      </span>
                      <Badge tone={STATUS_TONE[x.status]}>{x.status}</Badge>
                      <Icon name="chevron-right" size={16} />
                    </Link>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <aside className={s.side} aria-label="Question details">
          <Card className={s.card}>
            <h2 className="heading-sm text-primary">Details</h2>
            <dl className={s.dl}>
              <dt>Course outcome</dt>
              <dd>{q.co}</dd>
              <dt>Bloom level</dt>
              <dd>{q.bloom}</dd>
              <dt>Difficulty</dt>
              <dd>{q.difficulty}</dd>
              <dt>Type</dt>
              <dd>
                {q.type} · {marksLabel(q.marks)}
              </dd>
              <dt>Unit</dt>
              <dd>{unitLabel(q.unit)}</dd>
              <dt>Topic</dt>
              <dd>{q.topic}</dd>
              <dt>Used in</dt>
              <dd>{q.usedIn}</dd>
              <dt>Source</dt>
              <dd>
                {ORIGIN[q.origin]}
                {q.drawnFrom ? ` · ${q.drawnFrom}` : ''}
              </dd>
              {q.variantOf && (
                <>
                  <dt>Variant of</dt>
                  <dd>
                    <Link to={`/question-bank/q/${q.variantOf}`} className="text-link">
                      {q.variantOf}
                    </Link>
                  </dd>
                </>
              )}
            </dl>
          </Card>
          <button type="button" className={`label-sm ${s.delete}`} onClick={() => setConfirmDelete(true)}>
            <Icon name="delete" size={16} /> Delete question
          </button>
        </aside>
      </div>

      <QuestionFormDialog open={edit} editing={edit ? q : null} onClose={() => setEdit(false)} onSaved={(m) => setToast({ message: m, tone: 'success' })} />
      <AddToQuizDialog question={addTo ? q : null} onClose={() => setAddTo(false)} onAdded={(m) => setToast({ message: m, tone: 'success' })} />
      <Dialog
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        title={`Delete ${q.id}?`}
        description="It leaves the bank. Quizzes and papers that already use it keep their copy."
        footer={
          <>
            <Button onClick={() => setConfirmDelete(false)}>Cancel</Button>
            <Button variant="danger" icon="delete" onClick={del}>
              Delete
            </Button>
          </>
        }
      />
      {consentDialog}
      {toast && <Toast message={toast.message} tone={toast.tone} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} onClose={closeToast} />}
    </div>
  );
}
