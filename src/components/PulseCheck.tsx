import { useState } from 'react';
import s from './pulseCheck.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/**
 * Pulse Check (Figma 170:403). Private wellbeing check-in for both portals. Only the person sees
 * the answer; nothing is shared unless they choose to.
 * Student: "How are you feeling this week?" Good / Okay / Rough. Faculty: "How’s your teaching week?" Good / Okay / Heavy.
 */
export function PulseCheck({
  question = 'How are you feeling this week?',
  options = ['Good', 'Okay', 'Rough'],
  onShare,
}: {
  question?: string;
  options?: [string, string, string];
  /** Offered after the hardest option, e.g. open counsellor support. */
  onShare?: () => void;
}) {
  const [answer, setAnswer] = useState<string | null>(null);
  return (
    <section className={s.card} aria-labelledby="pulse-q">
      <h2 id="pulse-q" className="heading-sm text-primary">
        {question}
      </h2>
      <div className={s.options} role="radiogroup" aria-labelledby="pulse-q">
        {options.map((o) => (
          <button key={o} type="button" role="radio" aria-checked={answer === o} className={cx('label-md', s.option, answer === o && s.on)} onClick={() => setAnswer(o)}>
            {o}
          </button>
        ))}
      </div>
      <p className="body-xs text-tertiary">
        {answer === options[2] && onShare ? (
          <>
            Thanks for telling us. Only you see this.{' '}
            <button type="button" className={cx('label-sm text-link', s.link)} onClick={onShare}>
              Talk to a counsellor
            </button>
          </>
        ) : answer ? (
          'Saved for you only. You can change it any time this week.'
        ) : (
          'Only you see this. You can share it with a counsellor if you want to.'
        )}
      </p>
    </section>
  );
}
