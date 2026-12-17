import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { useChartTip } from '@/components/ChartTip';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card, KaiNote } from '@/components/composites';
import { KaiWorking, SelectField } from '@/components/controls';
import type { StudentCourse } from '@/data/student/courses.sample';
import { runningTotal } from '@/data/student/learn.sample';
import { gradeFor, insightFor, type InsightAction, type NextStep } from '@/data/student/courseInsights.sample';
import { gradesFor } from '@/screens/student/learn/CourseGrades';
import type { CourseCtx } from '../StudentCourse';
import { StatCard } from './CourseHome';
import { KaiChat } from '@/screens/student/kai/KaiChat';
import l from '../lms.module.css';
import s from './insights.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

const READ_STEPS = ['Reading your released marks', 'Comparing topics with your quiz answers', 'Checking attendance and activity', 'Writing what to do next'];
const PACE = {
  ahead: { label: 'Ready for a challenge', tone: 'success' as const },
  track: { label: 'On track overall', tone: 'info' as const },
  catchup: { label: 'Needs a catch-up', tone: 'warning' as const },
};
const TARGETS = ['O', 'A+', 'A', 'B+'] as const;
type Target = (typeof TARGETS)[number];
const TARGET_PCT: Record<Target, number> = { O: 90, 'A+': 80, A: 70, 'B+': 60 };
const ACTION_LABEL: Record<InsightAction, string> = { practice: 'Practise', tutor: 'Ask tutor', resources: 'Open', assignment: 'Open', quiz: 'Review', learning: 'Open' };

/**
 * Course › AI Insights. KAI’s read of the student’s own performance in this course: a plain-language summary, where marks
 * stand against the class average, what is going well, where to improve (with evidence and steps), study habits, a
 * target-grade what-if, and next steps. Built from own data only; KAI never changes marks.
 */
export function CourseInsights({ course: c, ctx }: { course: StudentCourse; ctx: CourseCtx }) {
  const { bind, tipEl } = useChartTip();
  const ins = insightFor(c);
  const [step, setStep] = useState(0);
  const [open, setOpen] = useState<string | null>(ins.improve[0]?.title ?? null);
  const [target, setTarget] = useState<Target>('A+');
  const [planned, setPlanned] = useState(false);
  const [planChat, setPlanChat] = useState(false);

  // A short “KAI is reading” pass the first time the tab opens.
  useEffect(() => {
    if (step >= READ_STEPS.length) return;
    const t = window.setTimeout(() => setStep((n) => n + 1), 320);
    return () => window.clearTimeout(t);
  }, [step]);

  const items = gradesFor(c);
  const released = items.filter((g) => g.status === 'released' && g.mine !== undefined);
  const total = runningTotal(items);
  const classAvg = (() => {
    const w = released.filter((g) => g.avg).reduce((n, g) => n + g.weight, 0);
    const got = released.reduce((n, g) => n + (g.avg ? (parseFloat(g.avg) / g.of) * g.weight : 0), 0);
    return w ? (got / w) * 100 : 0;
  })();
  const remaining = items.filter((g) => g.status !== 'released').reduce((n, g) => n + g.weight, 0);
  const earned = (total.pct / 100) * total.assessed;
  const projected = gradeFor(total.pct);
  const need = remaining ? ((TARGET_PCT[target] - earned) / remaining) * 100 : 0;
  const attendance = Math.round((c.attended / c.held) * 100);
  const pace = PACE[ins.pace];
  const diff = total.pct - classAvg;

  const run = (a: InsightAction, prefill?: string) => {
    if (a === 'practice') ctx.openBuilder('quiz');
    else if (a === 'tutor') ctx.openTutor(prefill);
    else ctx.setTab(a === 'quiz' ? 'grades' : a);
  };
  const stepAction = (n: NextStep) => run(n.action, n.action === 'tutor' ? ins.improve[0]?.tutor : undefined);

  if (step < READ_STEPS.length) {
    return (
      <Card>
        <KaiWorking title={`KAI is reading your ${c.title} work`} steps={READ_STEPS} current={step} source="Your marks, attendance and activity in this course · only you see this" />
      </Card>
    );
  }

  return (
    <div className={s.page}>
      {/* ── KAI’s read ── */}
      <section className={s.hero} aria-labelledby="ai-head">
        <div className={s.heroTop}>
          <span className={cx('label-sm text-ai', s.inline)}>
            <Icon name="sparkles" size={14} /> KAI’s read on your performance
          </span>
          <Badge tone={pace.tone}>{pace.label}</Badge>
        </div>
        <h2 id="ai-head" className="heading-md text-primary">
          {ins.headline}
        </h2>
        <p className="body-md text-secondary">{ins.summary}</p>
        <p className="body-xs text-tertiary">
          From {released.length} graded {released.length === 1 ? 'item' : 'items'}, {c.attended} of {c.held} classes and your activity · updated today 06:00 · only you see this
        </p>
        <div className={s.row}>
          <Button size="sm" variant="ai" onClick={() => ctx.openTutor(`Based on my marks in ${c.title}, what should I focus on this week?`)}>
            Talk it through with the tutor
          </Button>
          <Button size="sm" icon="refresh" onClick={() => setStep(0)}>
            Refresh
          </Button>
        </div>
      </section>

      <div className={l.stats}>
        <StatCard value={`${total.pct.toFixed(1)}%`} label="Running score" meta={`${total.assessed}% of the course graded`} icon="chart" bar={total.pct} />
        <StatCard value={`${diff >= 0 ? '+' : ''}${diff.toFixed(1)}`} label="Points vs class average" meta={`Class average ${classAvg.toFixed(1)}% on the same items`} icon={diff >= 0 ? 'trend-up' : 'trend-down'} />
        <StatCard value={projected.g} label="Projected grade" meta={`If you keep this pace · ${projected.p} grade points`} icon="target" />
        <StatCard value={`${attendance}%`} label="Attendance" meta={attendance >= 75 ? '75% minimum · safe' : '75% minimum · below'} icon="attendance" bar={attendance} />
      </div>

      <div className={s.columns}>
        <div className={s.col}>
          {/* ── Trend ── */}
          <Card aria-labelledby="ai-trend">
            <div className={s.head}>
              <h3 id="ai-trend" className="heading-sm text-primary">
                Your marks vs the class
              </h3>
              <span className={s.legend}>
                <span className={cx('body-xs text-secondary', s.inline)}>
                  <i className={s.keyYou} /> You
                </span>
                <span className={cx('body-xs text-secondary', s.inline)}>
                  <i className={s.keyAvg} /> Class average
                </span>
              </span>
            </div>
            <ul className={s.trend}>
              {tipEl}
              {released.map((g) => {
                const mine = ((g.mine ?? 0) / g.of) * 100;
                const avg = g.avg ? (parseFloat(g.avg) / g.of) * 100 : undefined;
                const low = avg !== undefined && mine < avg;
                return (
                  <li
                    key={g.id}
                    className={s.trendRow}
                    {...bind(g.id, {
                      title: g.title,
                      rows: [
                        { label: 'You', value: `${g.mine ?? 0} / ${g.of} · ${Math.round(mine)}%`, color: 'var(--brand-600, #173b9b)' },
                        ...(avg !== undefined ? [{ label: 'Class average', value: `${Math.round(avg)}%`, color: 'var(--neutral-400)' }] : []),
                      ],
                    })}
                    role="listitem"
                  >
                    <span className="body-sm text-primary">{g.title}</span>
                    <span className={s.track} aria-hidden="true">
                      <span className={cx(s.fill, low && s.fillLow)} style={{ width: `${mine}%` }} />
                      {avg !== undefined && <span className={s.avgMark} style={{ left: `${avg}%` }} />}
                    </span>
                    <span className={cx('label-sm tabular', low ? 'text-warning' : 'text-primary')}>
                      {Math.round(mine)}%<span className="visually-hidden">{avg !== undefined ? `, class average ${Math.round(avg)}%` : ''}</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>

          {/* ── Where to improve ── */}
          <Card aria-labelledby="ai-improve">
            <div className={s.head}>
              <h3 id="ai-improve" className="heading-sm text-primary">
                Where you need to improve
              </h3>
              <span className="body-xs text-tertiary">{ins.improve.length} areas · most marks at stake first</span>
            </div>
            <ul className={s.list}>
              {ins.improve.map((a, i) => {
                const isOpen = open === a.title;
                return (
                  <li key={a.title} className={cx(s.area, isOpen && s.areaOpen)}>
                    <button type="button" className={s.areaHead} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : a.title)}>
                      <span className={cx('label-sm', s.rank)}>{i + 1}</span>
                      <span className={s.areaText}>
                        <span className="label-md text-primary">{a.title}</span>
                        <span className="body-xs text-secondary">{a.evidence}</span>
                      </span>
                      {a.pct !== undefined ? <Badge tone={a.pct < 50 ? 'danger' : 'warning'}>{a.pct}%</Badge> : <Badge>New</Badge>}
                      <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={16} />
                    </button>
                    {isOpen && (
                      <div className={s.areaBody}>
                        <p className="body-sm text-primary">
                          <strong>Why it matters: </strong>
                          {a.why}
                        </p>
                        <p className="label-sm text-secondary">How to fix it</p>
                        <ol className={s.steps}>
                          {a.steps.map((st) => (
                            <li key={st} className="body-sm text-primary">
                              {st}
                            </li>
                          ))}
                        </ol>
                        <div className={s.row}>
                          <Button size="sm" variant="ai" onClick={() => run('practice')}>
                            Practise this
                          </Button>
                          <Button size="sm" icon="message" onClick={() => run('tutor', a.tutor)}>
                            Ask the tutor
                          </Button>
                          {a.resource && (
                            <Button size="sm" icon="file" onClick={() => run('resources')}>
                              {a.resource}
                            </Button>
                          )}
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>

          {/* ── Next steps ── */}
          <Card aria-labelledby="ai-next">
            <div className={s.head}>
              <h3 id="ai-next" className="heading-sm text-primary">
                Your next steps
              </h3>
              <span className="body-xs text-tertiary">About {ins.nextSteps.reduce((n, x) => n + x.minutes, 0)} minutes in all</span>
            </div>
            <ul className={s.list}>
              {ins.nextSteps.map((n) => (
                <li key={n.title} className={s.next}>
                  <span className={s.areaText}>
                    <span className="label-md text-primary">{n.title}</span>
                    <span className="body-xs text-secondary">
                      {n.meta} · {n.minutes} min
                    </span>
                  </span>
                  <Button size="sm" onClick={() => stepAction(n)}>
                    {ACTION_LABEL[n.action]}
                  </Button>
                </li>
              ))}
            </ul>
            <div className={s.row}>
              <Button size="sm" variant="ai" icon="calendar" disabled={planned} onClick={() => setPlanChat(true)}>
                {planned ? 'Added to My Study Plan' : 'Add these to My Study Plan'}
              </Button>
              <KaiChat
                open={planChat}
                onClose={() => setPlanChat(false)}
                title="Add next steps to My Study Plan"
                context={`${c.title} · uses your timetable and study plan · only you see this`}
                intro={`I’ll put your ${ins.nextSteps.length} next steps for ${c.title} into this week, about ${ins.nextSteps.reduce((n, x) => n + x.minutes, 0)} minutes in all, around your classes.`}
                pulled={{ lead: 'The steps:', bullets: ins.nextSteps.map((n) => `${n.title} · ${n.minutes} min`) }}
                steps={[
                  {
                    id: 'when',
                    ask: 'When do you like to study?',
                    label: 'When',
                    options: [
                      { value: 'eve', label: 'Evenings', hint: 'After 18:00, one step a day' },
                      { value: 'gap', label: 'Gaps between classes', hint: 'Short steps fit between lectures' },
                      { value: 'wkd', label: 'Weekend', hint: 'All steps on Sat and Sun' },
                    ],
                    suggest: ['eve'],
                    why: 'Your evenings this week have the longest free blocks.',
                  },
                ]}
                working={() => ['Read your timetable for this week', 'Kept clear of classes and deadlines', `Placed ${ins.nextSteps.length} steps`]}
                resultTitle={`${ins.nextSteps.length} study tasks this week`}
                renderResult={(a) => {
                  const w = a.when?.[0] ?? 'eve';
                  const days = w === 'wkd' ? ['Sat', 'Sun'] : ['Wed', 'Thu', 'Fri', 'Sat'];
                  const time = w === 'eve' ? '18:30' : w === 'gap' ? '12:00' : '10:00';
                  return (
                    <ul className={s.list}>
                      {ins.nextSteps.map((n, i) => (
                        <li key={n.title} className="body-sm text-primary">
                          <strong>
                            {days[i % days.length]} {time}
                          </strong>{' '}
                          · {n.title} · {n.minutes} min
                        </li>
                      ))}
                    </ul>
                  );
                }}
                followUps={[{ label: 'Does missing one affect my grade?', reply: 'No. Study tasks are personal. Missing one never changes your marks.' }]}
                confirmLabel={`Add ${ins.nextSteps.length} to My Study Plan`}
                confirmIcon="calendar"
                onConfirm={() => {
                  setPlanChat(false);
                  setPlanned(true);
                  ctx.toast(`${ins.nextSteps.length} steps added to My Study Plan this week`, () => setPlanned(false));
                }}
                footnote="Nothing is added until you confirm. You can undo from the message that follows."
              />
            </div>
          </Card>
        </div>

        <div className={s.col}>
          {/* ── Strengths ── */}
          <Card aria-labelledby="ai-good">
            <h3 id="ai-good" className="heading-sm text-primary">
              What’s going well
            </h3>
            <ul className={s.list}>
              {ins.strengths.map((x) => (
                <li key={x.title} className={s.good}>
                  <Icon name="check" size={16} className={s.okIcon} />
                  <span className={s.areaText}>
                    <span className="label-md text-primary">
                      {x.title} <span className="text-success tabular">{x.pct}%</span>
                    </span>
                    <span className="body-xs text-secondary">{x.evidence}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          {/* ── Habits ── */}
          <Card aria-labelledby="ai-habits">
            <h3 id="ai-habits" className="heading-sm text-primary">
              Study habits
            </h3>
            <p className="body-xs text-secondary" style={{ margin: 0 }}>
              {ins.paceBody}
            </p>
            <ul className={s.list}>
              {ins.habits.map((h) => (
                <li key={h.label} className={s.habit}>
                  <span className={cx(s.dot, h.ok ? s.dotOk : s.dotWarn)} aria-hidden="true" />
                  <span className={s.areaText}>
                    <span className="label-md text-primary">
                      {h.label}: <span className={h.ok ? 'text-primary' : 'text-warning'}>{h.you}</span>
                      <span className="visually-hidden">{h.ok ? ' · fine' : ' · needs work'}</span>
                    </span>
                    <span className="body-xs text-tertiary">Target: {h.target}</span>
                    <span className="body-xs text-secondary">{h.tip}</span>
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          {/* ── Target what-if ── */}
          <Card aria-labelledby="ai-target">
            <h3 id="ai-target" className="heading-sm text-primary">
              Reach your target grade
            </h3>
            <div className={s.row}>
              <SelectField<Target> id="ai-target-pick" label="Target grade" size="sm" value={target} onChange={setTarget} options={TARGETS.map((t) => ({ value: t, label: `${t} · ${TARGET_PCT[t]}%+` }))} />
            </div>
            <p className="body-sm text-primary" aria-live="polite" style={{ margin: 0 }}>
              {need <= 0
                ? `You have already secured enough marks for ${target}.`
                : need > 100
                  ? `${target} is out of reach this term: it would need ${Math.round(need)}% on the remaining ${remaining}%.`
                  : `You need about ${Math.round(need)}% across the remaining ${remaining}% of the course (assignment, quiz and exams) to get ${target}.`}
            </p>
            {need > 0 && need <= 100 && (
              <p className="body-xs text-secondary" style={{ margin: 0 }}>
                {need > total.pct + 5 ? 'That is above your current pace. The areas on the left are where those extra marks are.' : 'That is at or below your current pace. Keep going.'}
              </p>
            )}
          </Card>

          <KaiNote>Based only on your own marks and activity.</KaiNote>
        </div>
      </div>
    </div>
  );
}
