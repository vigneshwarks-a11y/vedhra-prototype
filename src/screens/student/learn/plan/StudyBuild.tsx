import { KaiOrb3D } from '@/components/kai/KaiOrb3D';
import { useEffect, useRef, useState } from 'react';
import { dayLabel } from '@/data/student/learn.sample';
import { cx, guideStyles as s, reduced } from '@/components/kai/guide/GuidePieces';
import { colourOf, plural, shortName, type Written } from './studyGuide';

const TICKS = ['Placing a block for “{t}”', 'Finding a free slot for “{t}”', 'Choosing how to study “{t}”', 'Checking “{t}” fits before the deadline'];

/**
 * Step 6 · KAI writes it: the “KAI at work” card inside KAI's message (same card as Lesson planning with KAI).
 * Orb, live ticker, percentage and bar, the steps so far, and one card per course that fills with dated tasks.
 * The plan is already computed; the card shows it being placed. Reduced motion: short timings, no typing.
 */
export function StudyBuild({ written, onFinish }: { written: Written; onFinish: () => void }) {
  const rm = reduced();
  const k = rm ? 0.15 : 1;
  const parts = [...new Set(written.tasks.map((t) => t.courseId))].map((id) => ({ id, tasks: written.tasks.filter((t) => t.courseId === id) }));
  const [found, setFound] = useState(false);
  const [doneParts, setDoneParts] = useState(0);
  const [lines, setLines] = useState<number[]>(() => parts.map(() => 0));
  const [check, setCheck] = useState<'off' | 'doing' | 'done'>('off');
  const [finished, setFinished] = useState(false);
  const [pct, setPct] = useState(0);
  const [ticker, setTicker] = useState('');
  const finishRef = useRef(onFinish);
  finishRef.current = onFinish;
  const since = useRef(Date.now());

  useEffect(() => {
    const timers: ReturnType<typeof setTimeout>[] = [];
    let t = 1300 * k;
    timers.push(setTimeout(() => setFound(true), t));
    parts.forEach((p, i) => {
      const shown = Math.min(p.tasks.length, 8);
      t += (1500 + 120 * shown) * k;
      timers.push(
        setTimeout(() => {
          setDoneParts(i + 1);
          since.current = Date.now();
          for (let j = 0; j < shown; j++) timers.push(setTimeout(() => setLines((l) => l.map((n, x) => (x === i ? Math.max(n, j + 1) : n))), (rm ? 0 : 140) * j));
        }, t),
      );
    });
    t += 500 * k + (rm ? 0 : 140 * 8);
    timers.push(setTimeout(() => setCheck('doing'), t));
    t += 1100 * k;
    timers.push(setTimeout(() => setCheck('done'), t));
    timers.push(setTimeout(() => setFinished(true), t + 200));
    timers.push(setTimeout(() => finishRef.current(), t + 1500 * k));
    return () => timers.forEach(clearTimeout);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const expected = 2 + parts.length;
  const doneSum = (found ? 1 : 0) + doneParts + (check === 'done' ? 1 : 0);
  useEffect(() => {
    const id = setInterval(() => {
      const creeping = Math.min(0.9, 0.15 + (Date.now() - since.current) / 6000);
      const goal = finished ? 100 : Math.max(2, Math.min(99, (100 * (doneSum + creeping)) / expected));
      setPct((p) => (goal > p ? Math.min(goal, p + Math.max(0.4, (goal - p) / 6)) : p));
    }, 250);
    return () => clearInterval(id);
  }, [doneSum, expected, finished]);

  const pool = finished
    ? ['Opening your plan…']
    : !found
      ? ['Finding your free time in the timetable']
      : doneParts < parts.length
        ? parts.slice(doneParts).flatMap((p) => p.tasks.map((tk, i) => TICKS[i % 4].replace('{t}', tk.topic)))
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
          <p className="heading-sm text-primary">KAI is planning your study</p>
          <p className={cx('body-sm text-secondary', s.ticker)}>{ticker || ' '}</p>
        </div>
        <p className={cx('numeric-md tabular', s.bcPct)}>{Math.floor(pct)}%</p>
      </div>
      <div className={s.bcBar}>
        <span style={{ width: `${pct}%` }} />
      </div>
      <ol className={s.bcSteps}>
        <li className={cx(s.bcStep, found && s.bcStepDone)}>
          <span className={s.bcMark}>{found ? '✓' : ''}</span>
          <span className="body-sm">{found ? `Found ${plural(written.freeSlots, 'free slot')} around your classes · placing ${plural(written.tasks.length, 'study block')}` : 'Finding your free time in the timetable'}</span>
        </li>
        {check !== 'off' && (
          <li className={cx(s.bcStep, check === 'done' && s.bcStepDone)}>
            <span className={s.bcMark}>{check === 'done' ? '✓' : ''}</span>
            <span className="body-sm">{check === 'done' ? `Checked the plan · ${plural(written.notes.length, 'note')} for you on the review` : 'Checking the plan'}</span>
          </li>
        )}
      </ol>
      {found && (
        <div className={s.bcParts}>
          {parts.map((p, i) => {
            const ok = i < doneParts;
            return (
              <div key={p.id} className={cx(s.bcPart, s[`c${colourOf(p.id)}`], ok && s.bcPartDone)}>
                <div className={s.bcPartHead}>
                  <span className="label-md text-primary">
                    {shortName(p.id)} · {plural(p.tasks.length, 'task')}
                  </span>
                  <span className={cx('body-xs', ok ? 'text-success' : 'text-ai')}>{ok ? '✓' : 'Placing…'}</span>
                </div>
                {ok ? (
                  <ol className={s.bcPreview}>
                    {p.tasks.slice(0, lines[i]).map((t) => (
                      <li key={t.rid} className="body-xs text-secondary">
                        {dayLabel(t.iso)} · {t.title}
                      </li>
                    ))}
                    {lines[i] >= Math.min(8, p.tasks.length) && p.tasks.length > 8 && <li className="body-xs text-tertiary">+{p.tasks.length - 8} more</li>}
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
    </div>
  );
}
