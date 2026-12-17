import { useState } from 'react';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { LEVEL_LABEL } from '@/data/kaiGen.sample';
import { allQs, paperChecks, schemeFor, type Paper } from './paperGen';
import s from './kaiPaper.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const BLOOMS = ['Remember', 'Understand', 'Apply', 'Analyse'] as const;
/** University-style Bloom spread (% of marks) KAI aims for */
export const BLOOM_TARGET: Record<string, number> = { Remember: 20, Understand: 30, Apply: 30, Analyse: 20 };

/** Paper draft: header, blueprint checks, sections with tags and per-question Replace/Remove, answer key. */
export function PaperPreview({
  paper,
  onReplace,
  onRemove,
  blueprint,
  schemes,
}: {
  paper: Paper;
  onReplace?: (id: string) => void;
  onRemove?: (id: string) => void;
  /** Show unit × marks and Bloom × marks tables (exam-cell paper) */
  blueprint?: boolean;
  /** Saved marking scheme lines per question id */
  schemes?: Record<string, string[]>;
}) {
  const [set, setSet] = useState<'A' | 'B'>('A');
  const checks = paperChecks(paper);
  const qs = allQs(paper);
  const total = qs.reduce((n, q) => n + q.marks, 0) || 1;
  const twoSets = paper.extras.includes('sets');
  let num = 0;

  return (
    <div className={s.paper}>
      <header className={s.paperHead}>
        <p className="caption-overline text-tertiary">{paper.exam} · draft</p>
        <p className="heading-sm text-primary">{paper.courseLabel}</p>
        <p className="body-sm text-secondary">
          Maximum marks {paper.marks} · {paper.minutes} minutes{twoSets ? ` · Set ${set}` : ''}
        </p>
        <ul className={cx('body-xs text-secondary', s.instr)}>
          {paper.instructions.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      </header>

      <ul className={s.checks} aria-label="Blueprint check">
        {checks.map((c) => (
          <li key={c.label} className={cx('label-sm', c.ok ? s.ok : s.warn)}>
            <Icon name={c.ok ? 'check' : 'alert'} size={14} />
            {c.label}
          </li>
        ))}
      </ul>

      {blueprint && (
        <div className={s.blueprint}>
          <table className={s.bp}>
            <caption className="label-sm text-primary">Unit × marks</caption>
            <tbody>
              {paper.units.map((u) => {
                const m = qs.filter((q) => q.topic === u).reduce((n, q) => n + q.marks, 0);
                return (
                  <tr key={u}>
                    <th scope="row" className="body-xs text-secondary">{u}</th>
                    <td className={cx('body-xs tabular', m ? 'text-primary' : s.warnText)}>{m || '0 · not covered'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <table className={s.bp}>
            <caption className="label-sm text-primary">Bloom × marks</caption>
            <tbody>
              {BLOOMS.map((b) => {
                const m = qs.filter((q) => q.bloom === b).reduce((n, q) => n + q.marks, 0);
                const pct = Math.round((m / total) * 100);
                const ok = Math.abs(pct - BLOOM_TARGET[b]) <= 15;
                return (
                  <tr key={b}>
                    <th scope="row" className="body-xs text-secondary">{b}</th>
                    <td className={cx('body-xs tabular', ok ? 'text-primary' : s.warnText)}>
                      {m} · {pct}% <span className="text-tertiary">(aim {BLOOM_TARGET[b]}%)</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {twoSets && (
        <div className={s.setTabs} role="group" aria-label="Paper set">
          {(['A', 'B'] as const).map((k) => (
            <button key={k} type="button" aria-pressed={set === k} className={cx('label-sm', s.setTab, set === k && s.setTabOn)} onClick={() => setSet(k)}>
              Set {k}
            </button>
          ))}
          <span className="body-xs text-tertiary">Set B: same blueprint, questions reordered within each part</span>
        </div>
      )}

      {paper.parts.map((pt) => {
        const list = set === 'B' ? [...pt.questions].reverse() : pt.questions;
        return (
          <section key={pt.name} className={s.part} aria-label={`Part ${pt.name}`}>
            <div className={s.partHead}>
              <p className="label-md text-primary">
                Part {pt.name} · {pt.title}
              </p>
              <p className="body-xs text-secondary tabular">
                {list.length > pt.answer ? `Answer any ${pt.answer} of ${list.length}` : `Answer all ${list.length}`} · {pt.answer} × {pt.each} = {pt.answer * pt.each}
              </p>
            </div>
            <ol className={s.qs}>
              {list.map((q) => {
                num += 1;
                return (
                  <li key={q.id} className={cx(s.q, q.repeatOf && s.qFlag)}>
                    <div className={s.qTop}>
                      <p className="body-sm text-primary">
                        <span className="label-md">{num}.</span> {q.text}
                      </p>
                      <span className="label-sm text-secondary tabular">[{q.marks}]</span>
                    </div>
                    {q.options && q.type === 'mcq' && <p className="body-xs text-secondary">({q.options.map((o, i) => `${'abcd'[i]}) ${o}`).join('  ')})</p>}
                    <div className={s.tags}>
                      <Badge tone="info">{q.co}</Badge>
                      <Badge>{q.bloom}</Badge>
                      <Badge tone={q.level === 'hard' ? 'warning' : q.level === 'easy' ? 'success' : 'neutral'}>{LEVEL_LABEL[q.level]}</Badge>
                      <span className={cx('body-xs text-tertiary', s.src)}>
                        <Icon name="file" size={12} />
                        {q.source}
                      </span>
                    </div>
                    {q.repeatOf && (
                      <p className={cx('body-xs', s.warnText)}>
                        <Icon name="alert" size={12} /> {q.repeatOf}. Replace it to keep the paper fresh.
                      </p>
                    )}
                    {schemes?.[q.id] && (
                      <ul className={cx('body-xs text-secondary', s.instr)}>
                        {schemes[q.id].map((l) => (
                          <li key={l}>{l}</li>
                        ))}
                      </ul>
                    )}
                    {(onReplace || onRemove) && (
                      <div className={s.qActions}>
                        {onReplace && (
                          <button type="button" className={cx('label-sm', s.textBtn)} onClick={() => onReplace(q.id)} aria-label={`Replace question ${num}`}>
                            Replace
                          </button>
                        )}
                        {onRemove && (
                          <button type="button" className={cx('label-sm', s.textBtn)} onClick={() => onRemove(q.id)} aria-label={`Remove question ${num}`}>
                            Remove
                          </button>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        );
      })}

      {paper.extras.includes('key') && (
        <details className={s.key}>
          <summary className="label-md text-primary">Answer key{paper.extras.includes('scheme') ? ' and marking scheme' : ''}</summary>
          <ol className={s.keyList}>
            {qs.map((q) => (
              <li key={q.id} className="body-xs text-secondary">
                <span className="text-primary">{q.answer}</span>
                {paper.extras.includes('scheme') && (
                  <ul className={s.instr}>
                    {schemeFor(q).map((l) => (
                      <li key={l}>{l}</li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ol>
        </details>
      )}
      <p className="body-xs text-tertiary">Source: {paper.source}. KAI drafted this; you decide what goes in.</p>
    </div>
  );
}
