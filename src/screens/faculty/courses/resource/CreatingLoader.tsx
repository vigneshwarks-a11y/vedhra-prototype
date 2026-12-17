import { useEffect, useState } from 'react';
import { Icon } from '@/components/Icon';
import { KaiOrb3D } from '@/components/kai/KaiOrb3D';
import { MAKE_OPTIONS, type MakeId } from '@/data/kaiResource.sample';
import s from './createResource.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/**
 * Creating loader (in the chat): orbiting KAI mark, %, live stage, bar, step list and a chip per material that
 * turns green when its draft is ready. Reduced motion: animations off and the progress runs faster.
 */
export function CreatingLoader({ title, stages, makes, onDone }: { title: string; stages: string[]; makes: MakeId[]; onDone: () => void }) {
  const [pct, setPct] = useState(0);
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    const t = window.setInterval(() => setPct((p) => Math.min(100, p + (p < 85 ? 1.8 : 1))), reduce ? 30 : 80);
    return () => window.clearInterval(t);
  }, [reduce]);
  const per = 100 / stages.length;
  const at = Math.min(stages.length - 1, Math.floor(pct / per));
  // Stages: [read plan, check sources, ...one per material, flag]. Material i is ready once its stage is passed.
  const partsDone = pct >= 100 ? makes.length : Math.max(0, Math.min(makes.length, at - 2));
  useEffect(() => {
    if (pct < 100) return;
    const t = window.setTimeout(onDone, 600);
    return () => window.clearTimeout(t);
  }, [pct, onDone]);
  const left = Math.max(1, Math.round(((100 - pct) / 100) * (4 + makes.length * 1.2)));

  return (
    <div className={s.loader} role="status" aria-live="polite" aria-label={`${title}, ${Math.round(pct)}%`}>
      <div className={s.loaderHead}>
        <KaiOrb3D
          size={56}
          progress={pct}
          done={pct >= 100}
          fallback={
            <span className={s.orbit} aria-hidden="true">
              <span className={s.orbitRing} />
              <span className={s.orbitDot} />
              <span className={s.orbitDot2} />
              <span className={s.orbitCore}>
                <Icon name="sparkles" size={20} />
              </span>
            </span>
          }
        />
        <span className={s.grow}>
          <span className="heading-sm text-primary">{title}</span>
          <span key={at} className={cx('body-sm text-brand', s.stageNow)}>
            {stages[at]}
          </span>
        </span>
        <span className={s.loaderPct}>
          <span className="heading-lg text-brand tabular">{Math.round(pct)}%</span>
          <span className="body-xs text-tertiary">{pct >= 100 ? 'Done' : `about ${left} s left`}</span>
        </span>
      </div>
      <div className={s.loaderBar} aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </div>
      <ol className={s.loaderSteps}>
        {stages.map((st, i) => (
          <li key={st} className={cx(i < at || pct >= 100 ? s.lsDone : i === at ? s.lsNow : s.lsNext)}>
            <span className={s.lsIcon} aria-hidden="true">
              {i < at || pct >= 100 ? <Icon name="check" size={12} /> : i === at ? <span className={s.spin} /> : null}
            </span>
            <span className="body-sm">{st}</span>
          </li>
        ))}
      </ol>
      <div className={s.loaderPreviews} aria-hidden="true">
        {makes.map((m, i) => {
          const o = MAKE_OPTIONS.find((x) => x.id === m)!;
          return (
            <div key={m} className={cx(s.lp, i < partsDone && s.lpReady)}>
              <Icon name={o.icon} size={14} />
              <span className="label-sm">{o.label}</span>
              {i < partsDone ? <Icon name="check" size={12} /> : <span className={s.shimmer} />}
            </div>
          );
        })}
      </div>
      <p className="body-xs text-tertiary">Sample generation (prototype). KAI drafts only from the approved syllabus, the session plan, your unit files and the question bank.</p>
    </div>
  );
}
