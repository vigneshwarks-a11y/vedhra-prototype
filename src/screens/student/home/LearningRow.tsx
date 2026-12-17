import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { CardHeader } from '@/components/composites';
import { Progress } from '@/components/primitives';
import { studentCourses } from '@/data/student/courses.sample';
import { dayLabel, fmtClock, TODAY_ISO } from '@/data/student/learn.sample';
import { useLearn } from '@/screens/student/learn/store';
import { useLms } from '@/screens/student/courses/lmsStore';
import { courseSummary, sessionDone } from '@/screens/student/courses/summary';
import { sessionName } from '@/screens/student/learn/StudentSession';
import s from './StudentHome.module.css';

/**
 * Home learning cards (reference LMS student Home): Continue learning · How am I doing? · My week · Learning Picture.
 * Returned as sections so Home can show all four inside one "Your learning" card, split by dividers.
 * Built from the student's own sessions, released marks and plan.
 */
export function useLearningCards() {
  const completed = useLearn((st) => st.completed);
  const position = useLearn((st) => st.position);
  const tasks = useLearn((st) => st.tasks);
  const attempts = useLms((st) => st.attempts);
  const drafts = useLms((st) => st.drafts);
  const rows = studentCourses.map((c) => ({ c, sum: courseSummary(c, completed, attempts, drafts) }));

  const ds = rows.find((r) => r.c.id === 'cs-601') ?? rows[0];
  const cur = ds.sum.sessions.find((x) => x.status === 'progress' && !sessionDone(ds.c.id, x, completed)) ?? ds.sum.sessions.find((x) => !sessionDone(ds.c.id, x, completed));
  const at = cur ? (position[`${ds.c.id}:${cur.id}`] ?? cur.resumeAt) : undefined;

  const latest = rows
    .map(({ c, sum }) => ({ c, g: [...sum.grades].reverse().find((g) => g.status === 'released' && g.mine !== undefined) }))
    .filter((x) => x.g)
    .slice(0, 3);

  const today = tasks.filter((t) => t.iso === TODAY_ISO).sort((a, b) => a.time.localeCompare(b.time));
  const weekLeft = tasks.filter((t) => t.iso >= TODAY_ISO && t.iso <= '2026-12-06' && !t.done).length;

  const sessAll = rows.reduce((n, r) => n + r.sum.sessions.length, 0);
  const doneAll = rows.reduce((n, r) => n + r.sum.done, 0);

  const continueCard = (
    <section className={s.learnSection} aria-labelledby="sh-continue">
      <CardHeader id="sh-continue" title="Continue learning" />
      {cur ? (
        <div className={s.learnBody}>
          <span className="body-xs text-tertiary">
            {ds.c.code} {ds.c.title} · Unit {cur.unit}
          </span>
          <span className="label-md text-primary">{cur.recorded ? `Watch ${sessionName(cur).split(' · ')[0]}${at ? ` from ${fmtClock(at)}` : ''}: ${cur.title}` : `Prepare for ${sessionName(cur)}`}</span>
          <span className="body-xs text-secondary">
            {cur.status === 'progress' ? 'In progress' : 'Up next'} · {cur.recorded ? 'recording available' : 'session plan ready'}
          </span>
          <span className={s.continueRow}>
            <span className={s.grow}>
              <span className={s.learnBar}>
                <span className="body-xs text-secondary">Course progress</span>
                <span className="label-sm text-primary tabular">{ds.sum.learningPct}%</span>
              </span>
              <Progress value={ds.sum.learningPct} label={`${ds.c.code} course progress`} />
            </span>
            <Button size="sm" variant="primary" to={`/student/courses/${ds.c.id}/sessions/${cur.id}`}>
              Continue
            </Button>
          </span>
        </div>
      ) : (
        <p className="body-sm text-secondary">You’re up to date in every course.</p>
      )}
    </section>
  );

  const doingCard = (
    <section className={s.learnSection} aria-labelledby="sh-doing">
      <CardHeader id="sh-doing" title="How am I doing?" link={{ label: 'My progress', to: '/student/progress' }} />
      <ul className={s.lineList}>
        {latest.map(({ c, g }) => (
          <li key={c.id}>
            <Link to={`/student/courses/${c.id}?tab=grades`} className={s.lineItem}>
              <span className="label-sm text-primary">{c.code}</span>
              <span className={`body-xs text-secondary ${s.lineText}`}>{g!.title}</span>
              <span className="label-md text-primary tabular">
                {g!.mine} / {g!.of}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );

  const weekCard = (
    <section className={s.learnSection} aria-labelledby="sh-week">
      <CardHeader id="sh-week" title="My week" link={{ label: 'Study plan', to: '/student/study-plan' }} />
      <p className="label-sm text-secondary">Today, {dayLabel(TODAY_ISO)}</p>
      {today.length === 0 ? (
        <p className="body-sm text-secondary">No study tasks today.</p>
      ) : (
        <ul className={s.lineList}>
          {today.map((t) => (
            <li key={t.id}>
              <Link to={t.to ?? '/student/study-plan'} className={s.weekItem}>
                <span className="label-sm text-secondary tabular">{t.time}</span>
                <span className={s.rowText}>
                  <span className="label-md text-primary">{t.title}</span>
                  <span className="body-xs text-tertiary">Study · My Study Plan{t.done ? ' · done' : ''}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="body-xs text-tertiary">{weekLeft} study tasks left this week</p>
    </section>
  );

  const pictureCard = (
    <section className={s.learnSection} aria-labelledby="sh-picture">
      <CardHeader id="sh-picture" title="Learning Picture" link={{ label: 'My courses', to: '/student/courses' }} />
      <p className="body-xs text-secondary">
        {doneAll} of {sessAll} sessions completed · active courses
      </p>
      <ul className={s.picList}>
        {rows.slice(0, 4).map(({ c, sum }) => (
          <li key={c.id} className={s.learnPic}>
            <span className={`label-sm text-primary ${s.picName}`}>{c.title}</span>
            <Progress value={sum.learningPct} label={`${c.title} learning progress`} />
            <span className="label-sm text-primary tabular">{sum.learningPct}%</span>
          </li>
        ))}
      </ul>
    </section>
  );

  return { continueCard, doingCard, weekCard, pictureCard };
}
