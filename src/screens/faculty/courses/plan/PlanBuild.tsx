import { KaiOrb3D } from '@/components/kai/KaiOrb3D';
import { useEffect, useRef, useState } from 'react';
import { plural, type Written } from './guideEngine';
import s from './planCourse.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const TICKS = ['Writing a session on “{t}”', 'Linking “{t}” to its course outcome', 'Choosing how to teach “{t}”', 'Planning a class activity for “{t}”'];

/**
 * Step 6 · KAI writes it: the “KAI at work” card inside KAI's message. Orb, a live line saying what KAI is doing,
 * percentage and bar, the steps so far, and one card per unit that fills in as it is written (sample timing: the plan
 * is already computed, the card shows it being written). Reduced motion: no typing, no shimmer, short timings.
 */
export function PlanBuild({ written, onFinish }: { written: Written; onFinish: () => void }) {
  const rm = reduced();
  const k = rm ? 0.15 : 1;
  const units = written.parts;
  const [classes, setClasses] = useState(false);
  const [doneUnits, setDoneUnits] = useState(0);
  const [lines, setLines] = useState<number[]>(() => units.map(() => 0));
  const [check, setCheck] = useState<'off' | 'doing' | 'done'>('off');
  const [finished, setFinished] = useState(false);
  const [pct, setPct] = useState(0);
  const [ticker, setTicker] = useState('');
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const since = useRef(Date.now());

  // Timeline
  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let t = 1300 * k;
    timers.push(setTimeout(() => setClasses(true), t));
    units.forEach((u, i) => {
      t += (1500 + 160 * u.titles.length) * k;
      timers.push(
        setTimeout(() => {
          setDoneUnits(i + 1);
          since.current = Date.now();
          u.titles.forEach((_, j) => timers.push(setTimeout(() => setLines((p) => p.map((n, x) => (x === i ? Math.max(n, j + 1) : n))), (rm ? 0 : 140) * j)));
        }, t),
      );
    });
    t += 500 * k + (rm ? 0 : 140 * (units[units.length - 1]?.titles.length ?? 0));
    timers.push(setTimeout(() => setCheck('doing'), t));
    t += 1100 * k;
    timers.push(setTimeout(() => setCheck('done'), t));
    timers.push(setTimeout(() => setFinished(true), t + 200));
    timers.push(setTimeout(() => finishRef.current(), t + 1500 * k));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Percentage: each part counts 1; a part in progress creeps towards 0.9
  const expected = 2 + units.length;
  const doneSum = (classes ? 1 : 0) + doneUnits + (check === 'done' ? 1 : 0);
  useEffect(() => {
    const id = setInterval(() => {
      const creeping = Math.min(0.9, 0.15 + (Date.now() - since.current) / 6000);
      const goal = finished ? 100 : Math.max(2, Math.min(99, (100 * (doneSum + creeping)) / expected));
      setPct((p) => (goal > p ? Math.min(goal, p + Math.max(0.4, (goal - p) / 6)) : p));
    }, 250);
    return () => clearInterval(id);
  }, [doneSum, expected, finished]);

  // Ticker: what KAI is doing, typed in, a new line every 2.6s
  const pool = finished
    ? ['Opening your plan…']
    : !classes
      ? ['Finding the free class dates in your timetable']
      : doneUnits < units.length
        ? units.slice(doneUnits).flatMap((u) => u.titles.map((tt, i) => TICKS[i % 4].replace('{t}', tt)))
        : ['Checking the plan'];
  const poolKey = pool.join('|');
  useEffect(() => {
    let li = 0;
    let typing: ReturnType<typeof setInterval> | undefined;
    const say = (text: string) => {
      if (typing) clearInterval(typing);
      if (rm) return setTicker(text);
      let i = 0;
      const step = Math.max(1, Math.ceil(text.length / 30));
      typing = setInterval(() => {
        i += step;
        setTicker(text.slice(0, i));
        if (i >= text.length && typing) clearInterval(typing);
      }, 18);
    };
    say(pool[0]);
    const id = setInterval(() => say(pool[++li % pool.length]), 2600);
    return () => {
      clearInterval(id);
      if (typing) clearInterval(typing);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [poolKey]);

  const placing = written.draft.rows?.filter((r) => r.kind === 'new').length ?? 0;
  const noteCount = written.notes.length;
  return (
    <div className={s.bc} role="status" aria-live="polite">
      <div className={s.bcHead}>
        <KaiOrb3D
          size={64}
          progress={pct}
          done={finished}
          fallback={
            <div className={cx(s.orb, finished && s.orbDone)} aria-hidden="true">
              <span />
              <span />
              <span />
              <i>✦</i>
            </div>
          }
        />
        <div className={s.bcTitles}>
          <p className="heading-sm text-primary">KAI is planning your lessons</p>
          <p className={cx('body-sm text-secondary', s.ticker)}>{ticker || ' '}</p>
        </div>
        <p className={cx('numeric-md tabular', s.bcPct)}>{Math.floor(pct)}%</p>
      </div>
      <div className={s.bcBar}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <ol className={s.bcSteps}>
        <li className={cx(s.bcStep, classes && s.bcStepDone)}>
          <span className={s.bcMark}>{classes ? '✓' : ''}</span>
          <span className="body-sm">{classes ? `Found ${plural(written.freeCount, 'free class date')} · placing ${plural(placing, 'session')} on them` : 'Finding the free class dates in your timetable'}</span>
        </li>
        {check !== 'off' && (
          <li className={cx(s.bcStep, check === 'done' && s.bcStepDone)}>
            <span className={s.bcMark}>{check === 'done' ? '✓' : ''}</span>
            <span className="body-sm">{check === 'done' ? (noteCount ? `Checked the plan · ${plural(noteCount, 'note')} for you on the review` : 'Checked the plan') : 'Checking the plan'}</span>
          </li>
        )}
      </ol>
      {classes && (
        <div className={s.bcParts}>
          {units.map((u, i) => {
            const ok = i < doneUnits;
            return (
              <div key={u.unit} className={cx(s.bcPart, s[`c${u.colour}`], ok && s.bcPartDone)}>
                <div className={s.bcPartHead}>
                  <span className="label-md text-primary">
                    {u.unit} · {u.name}
                  </span>
                  <span className={cx('body-xs', ok ? 'text-success' : 'text-ai')}>{ok ? '✓' : 'Writing…'}</span>
                </div>
                {ok ? (
                  <ol className={s.bcPreview}>
                    {u.titles.slice(0, lines[i]).map((t, j) => (
                      <li key={j} className="body-xs text-secondary">
                        {t}
                      </li>
                    ))}
                  </ol>
                ) : (
                  <div className={s.bcShimmer} aria-hidden="true">
                    <span />
                    <span />
                    <span />
                    <span />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
      <p className="body-xs text-tertiary">You can leave this page. The plan waits for you in “Your unfinished plans” until you add it to the course.</p>
    </div>
  );
}
