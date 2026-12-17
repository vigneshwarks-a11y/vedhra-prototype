import { useEffect, useRef, useState } from 'react';
import { Icon } from '@/components/Icon';
import { KaiOrb3D } from '@/components/kai/KaiOrb3D';
import s from './kaiLoader.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/**
 * "KAI is creating" loader, same look as Create resource with KAI: orbiting KAI mark, live stage, %, bar and a step
 * checklist that names the real inputs. Calls `onDone` once when it reaches 100%. Respects prefers-reduced-motion.
 */
export function KaiLoader({
  title,
  steps,
  onDone,
  seconds = 4,
  source,
  compact,
}: {
  title: string;
  steps: string[];
  onDone: () => void;
  /** Rough length of the simulated run */
  seconds?: number;
  source?: string;
  compact?: boolean;
}) {
  const [pct, setPct] = useState(0);
  const done = useRef(onDone);
  done.current = onDone;
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  useEffect(() => {
    // Progress follows elapsed time, so a throttled background tab still finishes on time
    const start = Date.now();
    const total = seconds * 1000;
    const t = window.setInterval(() => setPct(Math.min(100, ((Date.now() - start) / total) * 100)), 60);
    return () => window.clearInterval(t);
  }, [seconds]);
  useEffect(() => {
    if (pct < 100) return;
    const t = window.setTimeout(() => done.current(), reduce ? 100 : 450);
    return () => window.clearTimeout(t);
  }, [pct, reduce]);
  const per = 100 / steps.length;
  const at = Math.min(steps.length - 1, Math.floor(pct / per));
  const left = Math.max(1, Math.round(((100 - pct) / 100) * seconds));
  const finished = pct >= 100;
  return (
    <div className={cx(s.loader, compact && s.compact)} role="status" aria-live="polite" aria-label={`${title}, ${Math.round(pct)}%`}>
      <div className={s.head}>
        <KaiOrb3D
          size={compact ? 40 : 56}
          progress={pct}
          done={finished}
          fallback={
            <span className={s.orbit} aria-hidden="true">
              <span className={s.ring} />
              <span className={s.dot} />
              <span className={s.dot2} />
              <span className={s.core}>
                <Icon name="sparkles" size={compact ? 16 : 20} />
              </span>
            </span>
          }
        />
        <span className={s.grow}>
          <span className="heading-sm text-primary">{title}</span>
          <span key={at} className={cx('body-sm text-brand', s.stage)}>
            {finished ? 'Done' : steps[at]}
          </span>
        </span>
        <span className={s.pct}>
          <span className="heading-lg text-brand tabular">{Math.round(pct)}%</span>
          <span className="body-xs text-tertiary">{finished ? 'Done' : `about ${left} s left`}</span>
        </span>
      </div>
      <div className={s.bar} aria-hidden="true">
        <span style={{ width: `${pct}%` }} />
      </div>
      <ol className={s.steps}>
        {steps.map((st, i) => {
          const state = i < at || finished ? 'done' : i === at ? 'now' : 'next';
          return (
            <li key={st} className={cx(state === 'done' ? s.done : state === 'now' ? s.now : s.next)}>
              <span className={s.icon} aria-hidden="true">
                {state === 'done' ? <Icon name="check" size={12} /> : state === 'now' ? <span className={s.spin} /> : null}
              </span>
              <span className="body-sm">{st}</span>
              <span className="visually-hidden">{state === 'done' ? ' · done' : state === 'now' ? ' · in progress' : ' · waiting'}</span>
            </li>
          );
        })}
      </ol>
      {source && <p className="body-xs text-tertiary">{source}</p>}
    </div>
  );
}
