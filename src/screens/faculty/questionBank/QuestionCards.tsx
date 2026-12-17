import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { UNITS, weakItems, type BankQuestion } from '@/data/questionBank.sample';
import { DIFF_TONE, STATUS_TONE, cx } from './parts';
import s from './questionCards.module.css';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const PAGE = 20;
const marks = (n: number) => `${n} ${n === 1 ? 'mark' : 'marks'}`;
/** A model answer as 2–3 key points (split on sentences and semicolons). */
const points = (a: string) => a.split(/(?<=[.;])\s+/).map((x) => x.replace(/[.;]$/, '').trim()).filter(Boolean).map((x) => x.charAt(0).toUpperCase() + x.slice(1));

type Props = {
  rows: BankQuestion[];
  showAnswers: boolean;
  selected: string[];
  onSelect: (ids: string[]) => void;
  onApprove: (q: BankQuestion) => void;
  kaiTag: boolean;
};

/**
 * Questions view of a bank: each question as students see it in an exam, grouped by unit. "Show answers" adds the
 * correct option, model answers and marking; weak items carry KAI's note and how students answered.
 */
export function QuestionCards({ rows, showAnswers, selected, onSelect, onApprove, kaiTag }: Props) {
  const [limit, setLimit] = useState(PAGE);
  const shown = rows.slice(0, limit);
  const units = UNITS.map((u) => ({ u, qs: shown.filter((q) => q.unit === u.no) })).filter((g) => g.qs.length);
  const toggle = (id: string) => onSelect(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  let n = 0;
  return (
    <div className={s.list}>
      {units.map(({ u, qs }) => (
        <section key={u.no} aria-labelledby={`qc-u${u.no}`} className={s.group}>
          <h3 id={`qc-u${u.no}`} className={cx('label-md text-secondary', s.groupHead)}>
            Unit {u.no} · {u.name} <span className="text-tertiary">· {qs.length} {qs.length === 1 ? 'question' : 'questions'}</span>
          </h3>
          {qs.map((q) => {
            n += 1;
            const weak = weakItems.find((w) => w.id === q.id);
            const on = selected.includes(q.id);
            return (
              <article key={q.id} className={cx(s.card, on && s.cardOn)} aria-labelledby={`qc-${q.id}`}>
                <div className={s.meta}>
                  <Checkbox checked={on} onChange={() => toggle(q.id)} aria-label={`Select ${q.id} for a paper`} />
                  <span className={cx('label-sm text-secondary', s.pill)}>{q.id}</span>
                  <span className={cx('label-sm', s.pill)}>
                    {q.co} · {q.bloom}
                  </span>
                  <span className={cx('label-sm', s.pill)}>
                    {q.type} · {marks(q.marks)}
                  </span>
                  <Badge tone={DIFF_TONE[q.difficulty]}>{q.difficulty}</Badge>
                  <span className="body-xs text-tertiary">{q.usedIn === 'Not used yet' ? 'Not used yet' : `Used in ${q.usedIn}`}</span>
                  <span className={s.metaEnd}>
                    {q.origin === 'kai' && kaiTag && (
                      <Badge tone="ai">
                        <Icon name="sparkles" size={12} /> KAI
                      </Badge>
                    )}
                    <Badge tone={STATUS_TONE[q.status]}>{q.status}</Badge>
                  </span>
                </div>

                <p id={`qc-${q.id}`} className={s.stem}>
                  <span className={s.num}>Q{n}.</span> {q.text}
                </p>

                {q.type === 'MCQ' && q.options ? (
                  <ol className={s.options} aria-label="Options">
                    {q.options.map((o, i) => {
                      const right = showAnswers && i === q.answer;
                      const pct = showAnswers ? weak?.picks?.[i] : undefined;
                      return (
                        <li key={i} className={cx(s.option, right && s.optionRight)}>
                          <span className={s.letter}>{LETTERS[i]}</span>
                          <span className={cx('body-md', s.optText)}>{o}</span>
                          {right && <Icon name="check" size={16} />}
                          {pct !== undefined && (
                            <span className={s.pct} aria-label={`${pct}% of students chose ${LETTERS[i]}`}>
                              <span className={s.bar}>
                                <span style={{ width: `${pct}%` }} />
                              </span>
                              <span className="body-xs tabular text-secondary">{pct}%</span>
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                ) : showAnswers ? (
                  <div className={s.answer}>
                    {q.type === 'Numerical' && (
                      <>
                        <p className="body-sm">
                          <span className="label-sm">Answer:</span> {String(q.answer)}
                        </p>
                        <p className="body-sm text-secondary">
                          <span className="label-sm">Working:</span> {q.why}
                        </p>
                      </>
                    )}
                    {q.type === 'Short answer' && (
                      <>
                        <p className="label-sm">Model answer · {marks(q.marks)}</p>
                        <ul className="body-sm">
                          {points(String(q.answer)).map((x) => (
                            <li key={x}>{x}</li>
                          ))}
                        </ul>
                      </>
                    )}
                    {q.type === 'Descriptive' && (
                      <details className={s.details}>
                        <summary className="label-sm">Model answer and marking · {marks(q.marks)}</summary>
                        <ul className="body-sm">
                          {points(String(q.answer)).map((x) => (
                            <li key={x}>{x}</li>
                          ))}
                        </ul>
                        <p className="body-xs text-secondary">What it checks: {q.why}</p>
                      </details>
                    )}
                  </div>
                ) : (
                  <div className={s.blank} aria-hidden="true">
                    {Array.from({ length: q.type === 'Descriptive' ? 4 : q.type === 'Numerical' ? 1 : 2 }, (_, i) => (
                      <span key={i} />
                    ))}
                  </div>
                )}

                {weak && weak.suggestion !== 'Keep' && (
                  <p className={cx('body-sm', s.note)}>
                    <span className={cx('label-sm', s.noteHead)}>
                      ✦ KAI · {weak.usedIn} · {Math.round(weak.facility * 100)}% got it right · {weak.suggestion.toLowerCase()} suggested
                    </span>
                    <span>{weak.note}</span>
                  </p>
                )}

                <div className={s.foot}>
                  <span className="body-xs text-tertiary">{q.topic}</span>
                  <span className={s.footActions}>
                    <Link to={`/question-bank/q/${q.id}`} className="label-sm text-link">
                      Open
                    </Link>
                    {q.status !== 'Approved' && (
                      <Button size="sm" icon="check" onClick={() => onApprove(q)} aria-label={`Approve ${q.id}`}>
                        Approve
                      </Button>
                    )}
                  </span>
                </div>
              </article>
            );
          })}
        </section>
      ))}
      {rows.length > limit && (
        <Fragment>
          <Button className={s.more} onClick={() => setLimit((x) => x + PAGE)}>
            Show {Math.min(PAGE, rows.length - limit)} more of {rows.length - limit}
          </Button>
        </Fragment>
      )}
    </div>
  );
}
