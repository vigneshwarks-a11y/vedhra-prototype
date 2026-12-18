import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, Progress } from '@/components/primitives';
import { Card, StatStrip } from '@/components/composites';
import { InfoTip, Tabs } from '@/components/controls';
import { studentCourses, type StudentCourse } from '@/data/student/courses.sample';
import { sem6 } from '@/data/student/results.sample';
import { dsGrades, practiceBank, practiceTopics, runningTotal, sessionsFor, standing, type GradeItem } from '@/data/student/learn.sample';
import { ConceptsCard, TopicStrengths } from './PracticeWithKai';
import { useLearn } from './store';
import { courseSummary, sessionDone } from '@/screens/student/courses/summary';
import { useLms } from '@/screens/student/courses/lmsStore';
import { examPapers } from '@/data/student/exams.sample';
import s from './learn.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

export function gradesFor(c: StudentCourse): GradeItem[] {
  if (c.id === 'cs-601') return dsGrades;
  const row = sem6.find((r) => r.id === c.id);
  const mine = row ? Number(row.score.split('/')[0]) : undefined;
  return [
    { id: 'q1', title: `Quiz 1 · ${row?.assessment ?? 'Foundations quiz'}`, type: 'Quiz', weight: 10, due: '20 Aug', avg: '7.0 / 10', mine, of: 10, status: 'released' },
    ...c.assignments.filter((a) => a.state === 'open').map<GradeItem>((a) => ({ id: a.id, title: a.title, type: 'Assignment', weight: 15, due: (a.meta.match(/Due \w+ (\d+ \w+)/)?.[1] ?? '—'), of: 30, status: 'open' })),
    { id: 'end', title: 'End-semester examination', type: 'Exam', weight: 65, due: examPapers.find((p) => p.code === c.code && p.type === 'End-sem')?.date.replace(/^\w+ /, '') ?? 'Feb', of: 100, status: 'upcoming' },
  ];
}

const gradedEvidence: Record<string, { text: string; pct?: number }> = {
  ll: { text: 'Assignment 1: 18 of 20', pct: 90 },
  sq: { text: 'Quiz 2: 7.5 of 10', pct: 75 },
  trav: { text: 'Quiz 3, Q5: 2 of 2', pct: 100 },
  bst: { text: 'Quiz 3, Q1–2: 2 of 4', pct: 50 },
  avl: { text: 'Not assessed yet' },
  btree: { text: 'Quiz 3, Q3–4: 1 of 4', pct: 25 },
};

function Check({ ok, children }: { ok: boolean; children: string }) {
  return (
    <li className={cx('body-sm text-primary', s.checkItem)}>
      {ok ? <Icon name="check" size={14} className={s.okIcon} /> : <span className={s.openDot} aria-hidden="true" />}
      <span>
        {children}
        <span className="visually-hidden">{ok ? ' · met' : ' · not yet'}</span>
      </span>
    </li>
  );
}

/** “Where you stand” with the same rules the lecturer sees, own values only. */
export function WhereYouStand({ total }: { total: number }) {
  const t = Math.round(total * 10) / 10;
  const keep = [standing.missedOfLast3 < 2, t >= 40, standing.inactiveDays < 10];
  const chal = [standing.firstAttempt >= 80, standing.good4 >= 3, standing.weeksActive >= 4, standing.quizTimeOk];
  const behind = keep.filter((x) => !x).length >= 2;
  const fast = chal.every(Boolean);
  const st = behind
    ? { label: 'Needs a catch-up', tone: s.standWarn, body: 'Start with the missed or low-scoring work below.' }
    : fast
      ? { label: 'Ready for a challenge', tone: s.standOk, body: 'Optional harder work may open.' }
      : { label: 'On track', tone: s.standInfo, body: 'Close to challenge work.' };
  return (
    <div className={s.stand}>
      {/* One status line, then the two checklists side by side */}
      <p className={s.standHead}>
        <span className="caption-overline text-tertiary">Where you stand</span>
        <span className={cx('heading-sm', st.tone)}>{st.label}</span>
        <span className="body-sm text-secondary">{st.body}</span>
      </p>
      <div className={s.standGrid}>
        <div>
          <p className="label-sm text-secondary">Keeping up</p>
          <ul className={s.checkList}>
            <Check ok={keep[0]}>{`No more than 1 of the last 3 items missed (you: ${standing.missedOfLast3})`}</Check>
            <Check ok={keep[1]}>{`Overall above the pass mark, 40% (you: ${t}%)`}</Check>
            <Check ok={keep[2]}>{`Logged in within 10 days (you: ${standing.inactiveDays} day ago)`}</Check>
          </ul>
        </div>
        <div>
          <p className="label-sm text-secondary">For challenge work</p>
          <ul className={s.checkList}>
            <Check ok={chal[0]}>{`First-attempt score 80% or more (you: ${standing.firstAttempt}%)`}</Check>
            <Check ok={chal[1]}>{`Good marks in 3 of the last 4 (${standing.good4} of 4)`}</Check>
            <Check ok={chal[2]}>{`Active every week (${standing.weeksActive} of 4)`}</Check>
            <Check ok={chal[3]}>Finish quizzes within the usual time</Check>
          </ul>
        </div>
      </div>
    </div>
  );
}

/** Course hub › Grades: running total, where you stand, insights, details by topic, graded items. */
export function CourseGrades({ course }: { course: StudentCourse }) {
  const navigate = useNavigate();
  const items = gradesFor(course);
  const { pct, assessed } = runningTotal(items);
  const released = items.filter((g) => g.status === 'released');
  const pending = items.filter((g) => g.status !== 'released');
  const completed = useLearn((st) => st.completed);
  const allHistory = useLearn((st) => st.practice);
  const history = useMemo(() => allHistory.filter((h) => h.courseId === course.id), [allHistory, course.id]);
  const sess = sessionsFor(course.id);
  const doneN = sess.filter((x) => sessionDone(course.id, x, completed)).length;
  const isDs = course.id === 'cs-601';
  const practise = (k: string) => navigate(`/student/courses/${course.id}/practice?topic=${k}`);


  // Still to be assessed: full width under the columns for CS-601 (one line per item, so the columns end level);
  // in the right column for other courses, where it is the only side card.
  const stillCard = (
    <Card aria-labelledby="gr-still">
      <div className={s.cardHead}>
        <h2 id="gr-still" className="heading-sm text-primary">
          Still to be assessed
        </h2>
        <span className="body-xs text-tertiary">Next items in the gradebook</span>
      </div>
      <ul className={isDs ? s.stillGrid : s.plainList}>
        {pending.slice(0, 3).map((g) => (
          <li key={g.id} className={s.stillRow}>
            <Badge tone={g.status === 'open' ? 'info' : 'neutral'}>{g.status === 'open' ? 'Open' : 'Upcoming'}</Badge>
            <span className="body-sm text-primary">{g.title}</span>
            <span className="body-xs text-tertiary tabular">
              {g.weight}% · {g.due}
            </span>
          </li>
        ))}
      </ul>
    </Card>
  );

  return (
    <div className={s.col} style={{ gap: 'var(--layout-gap)' }}>
      <StatStrip
        label={`${course.code} grades at a glance`}
        variant="compact"
        stats={[
          { label: 'Running total', value: `${pct.toFixed(1)}%`, bar: pct, meta: 'Official marks only' },
          { label: 'Assessed so far', value: `${assessed}%`, bar: assessed, meta: `${100 - assessed}% of the course still to come` },
          { label: 'Marks released', value: String(released.length), meta: `of ${items.length} graded items` },
          { label: 'Still to be assessed', value: String(pending.length), meta: pending[0] ? `Next: ${pending[0].title}` : 'Nothing left' },
        ]}
      />
      <div className={s.columns}>
        <div className={s.left}>
          <Card aria-labelledby="gr-total">
            {/* Slim running-total row; the counts already in the strip above are not repeated */}
            <div className={s.totalSlim}>
              <span id="gr-total" className="caption-overline text-tertiary">
                Running total · official
              </span>
              <span className="numeric-md text-primary tabular">{pct.toFixed(1)}%</span>
              <Progress value={assessed} label="Share of the course assessed" className={s.totalBar} />
              <span className="body-xs text-tertiary">
                {assessed}% assessed · {100 - assessed}% to come · {doneN} of {sess.length} sessions completed
              </span>
            </div>
            <p className="body-xs text-tertiary">
              {assessed}% assessed so far <InfoTip>Weighted across the {assessed}% of the course assessed so far. Not a projected grade. Results released by {course.faculty}.</InfoTip>
            </p>
            <WhereYouStand total={pct} />
          </Card>
          {isDs && (
            <Card aria-label="What your results say">
              <div className={s.insightsGrid}>
                <div>
                  <span className="caption-overline text-tertiary">What is improving</span>
                  <p className="body-sm text-primary">Assignment 1 18/20 and lab record 9/10, up from 80% on Quiz 1.</p>
                </div>
                <div>
                  <span className="caption-overline text-tertiary">What needs attention</span>
                  <p className="body-sm text-primary">Quizzes went 8 → 7.5 → 5 out of 10.</p>
                </div>
                <div>
                  <span className="caption-overline text-tertiary">What we know so far</span>
                  <ul className={s.tight}>
                    <li className="body-sm text-primary">
                      <strong>{released.length}</strong> released results
                    </li>
                    <li className="body-sm text-primary">
                      <strong>{history.length}</strong> self-practice sessions, not counted
                    </li>
                    <li className="body-sm text-primary">
                      <strong>{pending.length}</strong> pending: {pending.slice(0, 2).map((p) => p.title.split(' · ')[0]).join(', ')} and more
                    </li>
                  </ul>
                </div>
                <div>
                  <span className="caption-overline text-tertiary">What to do next</span>
                  <div className={s.col} style={{ gap: 6 }}>
                    <Link className={cx('label-sm', s.nextLink)} to="/student/goals/new?q=Master%20B-trees%208%2F10">
                      <Icon name="plus" size={14} />
                      New goal: master B-trees
                      <Icon name="chevron-right" size={14} />
                    </Link>
                    <Link className={cx('label-sm', s.nextLink)} to={`/student/courses/${course.id}/sessions/l14`}>
                      <Icon name="video" size={14} />
                      Watch Lecture 14 from 18:40
                      <Icon name="chevron-right" size={14} />
                    </Link>
                  </div>
                </div>
              </div>
            </Card>
          )}
        </div>
        <div className={s.right}>
          {isDs && <TopicStrengths onPractise={practise} />}
          {isDs && <ConceptsCard courseId={course.id} onPractise={practise} />}
          {!isDs && stillCard}
        </div>
      </div>
      {isDs && stillCard}

      {isDs && <GradeDetails course={course} />}

      <Card aria-labelledby="gr-items">
        <div className={s.cardHead}>
          <h2 id="gr-items" className="heading-sm text-primary">
            Graded items
          </h2>
          <span className="body-xs text-tertiary">Only you see these</span>
        </div>
        <div className={s.tableWrap}>
          <table className={cx(s.table, s.tableDense)}>
            <thead>
              <tr>
                <th className="caption-overline text-tertiary">Assessment</th>
                <th className="caption-overline text-tertiary">Type</th>
                <th className="caption-overline text-tertiary">Weight</th>
                <th className="caption-overline text-tertiary">Due</th>
                <th className="caption-overline text-tertiary">Class average</th>
                <th className="caption-overline text-tertiary">Your mark</th>
                <th className="caption-overline text-tertiary">Status</th>
                <th>
                  <span className="visually-hidden">Review</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((g) => (
                <tr key={g.id}>
                  <td className="label-md text-primary">{g.title}</td>
                  <td className="body-sm text-secondary">{g.type}</td>
                  <td className="body-sm text-primary tabular">{g.weight}%</td>
                  <td className="body-sm text-primary">{g.due}</td>
                  <td className="body-sm text-secondary tabular">{g.status === 'released' ? g.avg : '—'}</td>
                  <td className="label-md text-primary tabular">{g.status === 'released' && g.mine !== undefined ? `${g.mine} / ${g.of}` : '—'}</td>
                  <td>
                    <Badge tone={g.status === 'released' ? 'success' : g.status === 'open' ? 'info' : 'neutral'}>{g.status === 'released' ? 'Released' : g.status === 'open' ? 'Open' : 'Upcoming'}</Badge>
                  </td>
                  <td>
                    {g.status === 'released' && g.type === 'Quiz' && (
                      <Button size="sm" to={`/student/courses/${course.id}/quizzes/${g.id}`}>
                        Review
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="body-xs text-tertiary">KAI can’t change marks. To ask about one, message {course.facultyShort} or use Explain my marks in Results.</p>
      </Card>
    </div>
  );
}

/** Course outcome each topic's unit maps to (from the session plans). */
const UNIT_CO: Record<number, string> = { 1: 'CO1', 2: 'CO2', 3: 'CO3', 4: 'CO3', 5: 'CO4', 6: 'CO5' };
type DetailTab = 'topic' | 'course' | 'outcome';
type TopicStatus = { l: string; tone: 'neutral' | 'success' | 'warning' };
const topicStatus = (pct?: number): TopicStatus => (pct === undefined ? { l: 'Not assessed yet', tone: 'neutral' } : pct >= 70 ? { l: 'Secure', tone: 'success' } : { l: 'Revisit', tone: 'warning' });

/**
 * Details (reference LMS): By topic · By course · By outcome. Graded evidence counts; self-practice is shown but never
 * counted. By topic hides topics with no graded evidence until "Show N topics not assessed yet". Used on Grades and on
 * My progress → By course.
 */
export function GradeDetails({ course }: { course: StudentCourse }) {
  const navigate = useNavigate();
  const [tab, setTab] = useState<DetailTab>('topic');
  const [showAll, setShowAll] = useState(false);
  const completed = useLearn((st) => st.completed);
  const allHistory = useLearn((st) => st.practice);
  const attempts = useLms((st) => st.attempts);
  const drafts = useLms((st) => st.drafts);
  const history = useMemo(() => allHistory.filter((h) => h.courseId === course.id), [allHistory, course.id]);
  const practise = (k: string) => navigate(`/student/courses/${course.id}/practice?topic=${k}`);
  const practice = (topic: string) => {
    let n = 0;
    let ok = 0;
    history.forEach((h) =>
      h.answers.forEach((a) => {
        const q = practiceBank.find((x) => x.id === a.id);
        if (q?.topic === topic) {
          n += 1;
          if (q.a === a.pick) ok += 1;
        }
      }),
    );
    return { n, ok };
  };
  const topics = practiceTopics.map((t) => ({ t, g: gradedEvidence[t.key], co: UNIT_CO[t.unit] ?? 'CO1', st: topicStatus(gradedEvidence[t.key]?.pct) }));
  const notAssessed = topics.filter((x) => x.g.pct === undefined).length;
  const shown = showAll ? topics : topics.filter((x) => x.g.pct !== undefined);
  const cos = [...new Set(topics.map((x) => x.co))].map((co) => {
    const rows = topics.filter((x) => x.co === co);
    const graded = rows.filter((x) => x.g.pct !== undefined);
    const pct = graded.length ? graded.reduce((n, x) => n + (x.g.pct ?? 0), 0) / graded.length : undefined;
    const sp = rows.reduce((acc, x) => {
      const p = practice(x.t.key);
      return { n: acc.n + p.n, ok: acc.ok + p.ok };
    }, { n: 0, ok: 0 });
    return { co, taught: rows.length, graded: graded.length ? graded.map((x) => x.g.text).join(' · ') : 'Not assessed yet', pct, sp, st: pct === undefined ? { l: 'No evidence', tone: 'neutral' as const } : topicStatus(pct) };
  });
  const courses = studentCourses.map((c) => ({ c, sum: courseSummary(c, completed, attempts, drafts) }));
  const blurb = tab === 'course' ? 'all courses this term' : tab === 'outcome' ? 'by course outcome' : 'by topic';

  return (
    <Card aria-labelledby="gr-details">
      <div className={s.cardHead}>
        <h2 id="gr-details" className="heading-sm text-primary">
          Details
        </h2>
        <span className="body-xs text-tertiary">
          {course.code} · {blurb} · graded evidence counts; self-practice is shown but not counted
        </span>
      </div>
      <Tabs<DetailTab>
        label="Details view"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'topic', label: 'By topic' },
          { id: 'course', label: 'By course' },
          { id: 'outcome', label: 'By outcome' },
        ]}
      />
      <div className={s.tableWrap}>
        {tab === 'topic' && (
          <table className={cx(s.table, s.tableDense)}>
            <thead>
              <tr>
                <th className="caption-overline text-tertiary">Topic</th>
                <th className="caption-overline text-tertiary">Unit</th>
                <th className="caption-overline text-tertiary">CO</th>
                <th className="caption-overline text-tertiary">Graded evidence</th>
                <th className="caption-overline text-tertiary">Self-practice</th>
                <th className="caption-overline text-tertiary">Status</th>
                <th>
                  <span className="visually-hidden">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map(({ t, g, co, st }) => {
                const p = practice(t.key);
                return (
                  <tr key={t.key}>
                    <td className="body-sm text-primary">{t.label}</td>
                    <td className="body-sm text-primary">Unit {t.unit}</td>
                    <td className="body-sm text-primary">{co}</td>
                    <td className={cx('body-sm', g.pct === undefined ? 'text-tertiary' : 'text-primary')}>{g.text}</td>
                    <td className="body-sm text-primary tabular">
                      {p.n ? `${p.ok} / ${p.n}` : '—'} <span className="body-xs text-tertiary">not counted</span>
                    </td>
                    <td>
                      <Badge tone={st.tone}>{st.l}</Badge>
                    </td>
                    <td>
                      {st.tone === 'success' ? (
                        <Button size="sm" to={`/student/courses/${course.id}/sessions/${t.session}`}>
                          Review
                        </Button>
                      ) : (
                        <Button size="sm" variant={st.tone === 'warning' ? 'ai' : 'secondary'} icon="quiz" onClick={() => practise(t.key)}>
                          Practise
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {tab === 'course' && (
          <table className={cx(s.table, s.tableDense)}>
            <thead>
              <tr>
                <th className="caption-overline text-tertiary">Course</th>
                <th className="caption-overline text-tertiary">Running total</th>
                <th className="caption-overline text-tertiary">Released results</th>
                <th className="caption-overline text-tertiary">Learning progress</th>
                <th>
                  <span className="visually-hidden">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {courses.map(({ c, sum }) => (
                <tr key={c.id}>
                  <td className="body-sm text-primary">
                    <span className="label-md">{c.code}</span> {c.title}
                  </td>
                  <td className="body-sm text-primary tabular">
                    {sum.assessed ? `${Math.round(sum.runningPct * 10) / 10}%` : '—'} <span className="body-xs text-tertiary">{sum.assessed}% assessed</span>
                  </td>
                  <td className="body-sm text-primary tabular">{sum.released.length}</td>
                  <td className="body-sm text-primary tabular">{sum.learningPct}%</td>
                  <td>
                    <Button size="sm" to={`/student/courses/${c.id}?tab=grades`}>
                      Details
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {tab === 'outcome' && (
          <table className={cx(s.table, s.tableDense)}>
            <thead>
              <tr>
                <th className="caption-overline text-tertiary">Outcome</th>
                <th className="caption-overline text-tertiary">Topics taught</th>
                <th className="caption-overline text-tertiary">Graded evidence</th>
                <th className="caption-overline text-tertiary">Self-practice</th>
                <th className="caption-overline text-tertiary">Status</th>
              </tr>
            </thead>
            <tbody>
              {cos.map((o) => (
                <tr key={o.co}>
                  <td className="label-md text-primary">{o.co}</td>
                  <td className="body-sm text-primary tabular">{o.taught}</td>
                  <td className={cx('body-sm', o.pct === undefined ? 'text-tertiary' : 'text-primary')}>{o.graded}</td>
                  <td className="body-sm text-primary tabular">{o.sp.n ? `${o.sp.ok} / ${o.sp.n}` : '—'}</td>
                  <td>
                    <Badge tone={o.st.tone}>{o.st.l}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      {tab === 'topic' && notAssessed > 0 && (
        <Button size="sm" icon={showAll ? 'chevron-up' : 'chevron-down'} aria-expanded={showAll} onClick={() => setShowAll((v) => !v)}>
          {showAll ? 'Show assessed topics only' : `Show ${notAssessed} ${notAssessed === 1 ? 'topic' : 'topics'} not assessed yet`}
        </Button>
      )}
    </Card>
  );
}
