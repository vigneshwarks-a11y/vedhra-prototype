import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import { Card, StatStrip } from '@/components/composites';
import type { StudentCourse } from '@/data/student/courses.sample';
import { practiceTopics } from '@/data/student/learn.sample';
import { quizzesFor, type OfficialQuiz } from '@/data/student/lms.sample';
import { ConceptsCard, TopicStrengths } from '@/screens/student/learn/PracticeWithKai';
import { useLearn } from '@/screens/student/learn/store';
import type { CourseCtx } from '../StudentCourse';
import { useLms } from '../lmsStore';
import { quizState } from '../summary';
import s from '../lms.module.css';
import m from '../mirror.module.css';
// Same list card, pills and quiz cards as the faculty Quiz tab
import l from '@/screens/faculty/courses/workspace/lms.module.css';
import a from '@/screens/faculty/courses/workspace/CourseAssessments.module.css';
import r from '@/screens/faculty/courses/workspace/CourseResources.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type View = 'faculty' | 'practice';
type Filter = 'all' | 'todo' | 'attempted';

const STATUS: Record<OfficialQuiz['state'], { label: string; tone: BadgeTone }> = {
  released: { label: 'Marks released', tone: 'success' },
  open: { label: 'Open now', tone: 'success' },
  submitted: { label: 'Submitted · awaiting release', tone: 'info' },
  upcoming: { label: 'Not open yet', tone: 'info' },
  closed: { label: 'Closed · not attempted', tone: 'neutral' },
};
/** Reference LMS filters: To do = open or not open yet; Attempted = submitted or released. Closed and not attempted shows under All only. */
const bucket = (st: OfficialQuiz['state']): Filter | 'closed' => (st === 'open' || st === 'upcoming' ? 'todo' : st === 'closed' ? 'closed' : 'attempted');

/** Quiz: Faculty Assessments (official, timed, no KAI) / My KAI Practice (ungraded, kept separate). */
export function CourseQuiz({ course: c, ctx, view: rawView }: { course: StudentCourse; ctx: CourseCtx; view: string | null }) {
  const view: View = rawView === 'practice' ? 'practice' : 'faculty';
  return (
    <>
      <div className={m.subPills} role="group" aria-label="Quiz type">
        {(
          [
            ['faculty', 'Faculty Assessments'],
            ['practice', 'My KAI Practice'],
          ] as const
        ).map(([id, label]) => (
          <button key={id} type="button" className={cx('label-md', r.unitPill, view === id && r.unitPillOn)} aria-pressed={view === id} onClick={() => ctx.setTab('quiz', id === 'faculty' ? undefined : { view: id })}>
            {label}
          </button>
        ))}
      </div>
      {view === 'faculty' ? <FacultyAssessments course={c} /> : <div className={s.stack}><MyKaiPractice course={c} ctx={ctx} /></div>}
    </>
  );
}

function FacultyAssessments({ course: c }: { course: StudentCourse }) {
  const attempts = useLms((st) => st.attempts);
  const [filter, setFilter] = useState<Filter>('all');
  const quizzes = quizzesFor(c).map((q) => ({ q, state: quizState(c, q, attempts) }));
  const list = quizzes.filter((x) => filter === 'all' || bucket(x.state) === filter);
  const count = (f: Filter) => quizzes.filter((x) => f === 'all' || bucket(x.state) === f).length;
  const released = quizzes.filter((x) => x.state === 'released' && x.q.score !== undefined);
  const avg = released.length ? Math.round(released.reduce((n, x) => n + (x.q.score ?? 0), 0) / released.length) : null;
  const base = `/student/courses/${c.id}/quizzes`;

  return (
    <section className={l.listCard} aria-labelledby="fa-title">
      <div className={a.head}>
        <div className={l.listHeadText}>
          <h2 id="fa-title" className="heading-md text-primary">
            Faculty assessments
          </h2>
          <p className="body-sm text-secondary">Official quizzes set by {c.facultyShort}. Timed, your own work: KAI pauses while an attempt is in progress.</p>
        </div>
      </div>
      <StatStrip
        label="Faculty assessments at a glance"
        variant="compact"
        stats={[
          { label: 'Official quizzes', value: quizzes.length },
          { label: 'Attempted', value: count('attempted') },
          { label: 'Average of released results', value: avg === null ? '—' : `${avg}%` },
        ]}
      />
      <div className={a.toolbar}>
        <div className={a.pills} role="group" aria-label="Filter quizzes">
          {(['all', 'todo', 'attempted'] as Filter[]).map((f) => (
            <button key={f} type="button" className={cx('label-md', a.pill, filter === f && a.pillOn)} aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f === 'all' ? 'All' : f === 'todo' ? 'To do' : 'Attempted'} <span className={cx('label-sm tabular', a.pillCount)}>{count(f)}</span>
            </button>
          ))}
        </div>
        <span className={l.spacer} />
        <span className="body-xs text-tertiary">As of Wed 2 Dec 2026</span>
      </div>
      {list.length === 0 ? (
        <p className={cx('body-sm text-secondary', l.empty)}>No quizzes here. Switch to All to see every one.</p>
      ) : (
        <ul className={a.cards}>
          {list.map(({ q, state }) => {
            const done = bucket(state) !== 'todo';
            const score = state === 'released' && q.score !== undefined ? q.score : undefined;
            const tried = state === 'submitted' && q.state === 'open' ? '1 of 1' : q.attempts;
            return (
              <li key={q.id} className={a.card}>
                <div className={cx(a.cardTop, m.cardTopCompact)}>
                  <div className={a.cardMain}>
                    <div className={a.titleRow}>
                      <span className="heading-sm text-primary">{q.title}</span>
                      <Badge tone={STATUS[state].tone}>{STATUS[state].label}</Badge>
                      {state !== 'closed' && <Badge tone={done ? 'success' : 'warning'}>{done ? 'Completed' : 'Pending'}</Badge>}
                    </div>
                    <p className="body-sm text-secondary tabular">
                      {q.questions} questions · {q.mins} min · {q.weight} · {state === 'submitted' && q.state === 'open' ? 'Submitted today' : q.availability}
                    </p>
                  </div>
                  <div className={a.stats}>
                    <div className={a.stat}>
                      <span className="heading-sm text-primary tabular">{tried.replace(' of ', ' / ')}</span>
                      <span className="body-xs text-tertiary">Attempts</span>
                    </div>
                    <div className={a.stat}>
                      <span className="heading-sm text-primary tabular">{score !== undefined ? `${score}%` : '—'}</span>
                      <span className="body-xs text-tertiary">Your score</span>
                    </div>
                  </div>
                  <div className={a.cardActions}>
                    {state === 'released' && q.reviewId && (
                      <Button size="sm" to={`${base}/${q.reviewId}`}>
                        Review
                      </Button>
                    )}
                    {state === 'open' && (
                      <Button size="sm" variant="primary" to={`${base}/${q.id}/attempt`}>
                        Start
                      </Button>
                    )}
                    {state === 'submitted' && (
                      <Button size="sm" to={`${base}/${q.id}/attempt`}>
                        View status
                      </Button>
                    )}
                    {(state === 'upcoming' || state === 'closed') && (
                      <Button size="sm" disabled title={state === 'upcoming' ? 'Not open yet' : 'This quiz has closed'}>
                        Start
                      </Button>
                    )}
                  </div>
                </div>
                <div className={cx(a.cardBody, m.cardBodyCompact)}>
                  <div className={l.tags}>
                    <Badge tone="info">Unit {q.unit} · {c.units[q.unit - 1]?.title}</Badge>
                    <Badge>Set by {c.facultyShort}</Badge>
                  </div>
                  {score !== undefined && (
                    <div className={a.track} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={score} aria-label={`${q.title} score`}>
                      <span className={a.fill} style={{ width: `${score}%` }} />
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

const KIT_ICON: Record<string, IconName> = { layers: 'layers', quiz: 'quiz', file: 'file' };

function MyKaiPractice({ course: c, ctx }: { course: StudentCourse; ctx: CourseCtx }) {
  const navigate = useNavigate();
  const all = useLearn((st) => st.practice);
  const history = useMemo(() => all.filter((h) => h.courseId === c.id), [all, c.id]);
  const isDs = c.id === 'cs-601';
  const practice = `/student/courses/${c.id}/practice`;
  const avg = history.length ? Math.round((history.reduce((n, h) => n + h.score / h.n, 0) / history.length) * 100) : null;
  const topics = new Set(history.map((h) => h.topic)).size;
  const practise = (k: string) => navigate(`${practice}?topic=${k}`);
  const topicLabel = (k: string) => practiceTopics.find((t) => t.key === k)?.label ?? 'All topics';

  return (
    <>
      <div className={s.hero}>
        <span className={s.heroMark} aria-hidden="true">
          <Icon name="sparkles" size={20} />
        </span>
        <span className={s.col} style={{ flex: 1 }}>
          <span className="heading-sm text-primary">Practice with KAI</span>
          <span className="body-sm text-secondary">
            Choose a unit and topic, answer at your own pace and see explanations. Ungraded and kept separate from faculty assessments.
          </span>
        </span>
        {isDs ? (
          <Button variant="ai" to={practice}>
            Start practice
          </Button>
        ) : (
          <Button variant="ai" onClick={() => ctx.openBuilder('quiz')}>
            Make a practice quiz
          </Button>
        )}
      </div>

      <div className={s.split}>
        <div className={s.stack}>
          <Card aria-labelledby="mp-h">
            <div className={s.head}>
              <h2 id="mp-h" className="heading-sm text-primary">
                My practice so far
              </h2>
              <span className="body-xs text-tertiary">Self-practice only</span>
            </div>
            <div className={s.miniStats}>
              <div className={s.miniStat}>
                <span className="numeric-md text-primary">{history.length}</span>
                <span className="body-xs text-secondary">Sessions completed</span>
              </div>
              <div className={s.miniStat}>
                <span className="numeric-md text-primary">{avg === null ? '—' : `${avg}%`}</span>
                <span className="body-xs text-secondary">Average practice score</span>
              </div>
              <div className={s.miniStat}>
                <span className="numeric-md text-primary">{topics}</span>
                <span className="body-xs text-secondary">Topics practised</span>
              </div>
            </div>
          </Card>
          <Card aria-labelledby="kit-h">
            <div className={s.head}>
              <h2 id="kit-h" className={`heading-sm text-primary ${s.grow}`}>
                Study kit
              </h2>
              <span className="body-xs text-tertiary">From {c.facultyShort}’s published material</span>
            </div>
            <div>
              {ctx.kit.map((k, i) => (
                <button key={`${k.title}-${i}`} type="button" className={s.kitRow} onClick={() => ctx.openBuilder(k.icon === 'layers' ? 'cards' : k.icon === 'quiz' ? 'quiz' : 'summary')}>
                  <Icon name={KIT_ICON[k.icon] ?? 'file'} size={16} />
                  <span className={s.col} style={{ flex: 1 }}>
                    <span className="label-md text-primary">{k.title}</span>
                    <span className="body-xs text-tertiary">{k.meta}</span>
                  </span>
                </button>
              ))}
            </div>
            <div className={s.chips}>
              <Button size="sm" variant="ai" onClick={() => ctx.openBuilder('quiz')}>
                Make a practice quiz
              </Button>
              <Button size="sm" icon="layers" onClick={() => ctx.openBuilder('cards')}>
                Make flashcards
              </Button>
              <Button size="sm" icon="file" onClick={() => ctx.openBuilder('summary')}>
                Summarise a unit
              </Button>
            </div>
          </Card>
        </div>
        <div className={s.stack}>
          {isDs ? (
            <>
              <TopicStrengths onPractise={practise} />
              <ConceptsCard courseId={c.id} onPractise={practise} reviewLabel="Review session" />
            </>
          ) : (
            <Card aria-label="Topic strengths">
              <p className="body-sm text-secondary">Topic strengths appear once {c.facultyShort} releases a quiz with question-level marks.</p>
            </Card>
          )}
        </div>
      </div>

      <Card className={s.tableCard} aria-labelledby="ph-h">
        <div className={s.head}>
          <h2 id="ph-h" className="heading-sm text-primary">
            Practice history
          </h2>
          <span className="body-xs text-tertiary">
            {history.length} session{history.length === 1 ? '' : 's'}
          </span>
        </div>
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th className="caption-overline text-tertiary">Practice</th>
                <th className="caption-overline text-tertiary">Unit</th>
                <th className="caption-overline text-tertiary">Difficulty</th>
                <th className="caption-overline text-tertiary">Questions</th>
                <th className="caption-overline text-tertiary">Score</th>
                <th className="caption-overline text-tertiary">Date</th>
                <th className={`caption-overline text-tertiary ${s.right}`}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {history.map((h) => (
                <tr key={h.id}>
                  <td>
                    <span className={s.col}>
                      <span className="label-md text-primary">{topicLabel(h.topic)}</span>
                      <span className="body-xs text-tertiary">{c.code}</span>
                    </span>
                  </td>
                  <td className="body-sm text-primary">Unit {h.unit}</td>
                  <td className="body-sm text-primary">{h.diff === 'any' ? 'Any' : h.diff[0].toUpperCase() + h.diff.slice(1)}</td>
                  <td className="body-sm text-primary tabular">{h.n}</td>
                  <td className="body-sm text-primary tabular">
                    <strong>{Math.round((h.score / h.n) * 100)}%</strong> <span className="body-xs text-tertiary">{h.score}/{h.n}</span>
                  </td>
                  <td className="body-sm text-primary">{h.when}</td>
                  <td className={s.right}>
                    <span className={s.actions}>
                      <Button size="sm" to={`${practice}?run=${h.id}`}>
                        Results
                      </Button>
                      <Button size="sm" to={`${practice}?topic=${h.topic}`}>
                        Practise again
                      </Button>
                    </span>
                  </td>
                </tr>
              ))}
              {history.length === 0 && (
                <tr>
                  <td colSpan={7} className="body-sm text-secondary">
                    No practice yet. Practice never counts towards your grades.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </>
  );
}
