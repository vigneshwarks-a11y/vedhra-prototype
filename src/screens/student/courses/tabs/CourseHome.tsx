import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Badge, Progress } from '@/components/primitives';
import { StatStrip } from '@/components/composites';
import type { StudentCourse } from '@/data/student/courses.sample';
import { fmtClock, threadsFor } from '@/data/student/learn.sample';
import { courseMeta, daysUntil } from '@/data/student/lms.sample';
import { sessionName } from '@/screens/student/learn/StudentSession';
import { useLearn } from '@/screens/student/learn/store';
import type { CourseCtx } from '../StudentCourse';
import { useLms } from '../lmsStore';
import { courseSummary, sessionDone, type DueItem } from '../summary';
import s from '../lms.module.css';
import m from '../mirror.module.css';
// Same card styles as the faculty Course home, Quiz and Assignment tabs
import l from '@/screens/faculty/courses/workspace/lms.module.css';
import d from '@/screens/faculty/courses/CourseDetail.module.css';
import a from '@/screens/faculty/courses/workspace/CourseAssessments.module.css';

const ATTN_ICON = { danger: 'alert', warning: 'clock', info: 'message', ai: 'sparkles', success: 'check', neutral: 'task' } as const;

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

export function StatCard({ value, label, meta, icon, bar }: { value: string; label: string; meta?: string; icon: IconName; bar?: number }) {
  return (
    <div className={s.stat}>
      <p className={`body-sm text-secondary ${s.statHead}`}>
        <span className={s.statDot} aria-hidden="true" />
        <span className={s.statLabel}>{label}</span>
        <span className={s.statIcon} aria-hidden="true">
          <Icon name={icon} size={14} />
        </span>
      </p>
      <p className="numeric-lg text-primary">{value}</p>
      {bar !== undefined && <Progress className={s.statBar} value={bar} label={label} />}
      {meta && <p className="body-xs text-secondary">{meta}</p>}
    </div>
  );
}

/** Small tree drawing used as the session thumbnail. */
export function TreeThumb() {
  return (
    <span className={s.thumb} aria-hidden="true">
      <svg width="120" height="64" viewBox="0 0 120 64">
        <line x1="60" y1="12" x2="34" y2="34" />
        <line x1="60" y1="12" x2="86" y2="34" />
        <line x1="34" y1="34" x2="20" y2="54" />
        <line x1="86" y1="34" x2="100" y2="54" />
        <circle cx="60" cy="12" r="7" />
        <circle cx="34" cy="34" r="7" />
        <circle cx="86" cy="34" r="7" />
        <circle cx="20" cy="54" r="6" />
        <circle cx="100" cy="54" r="6" />
      </svg>
    </span>
  );
}

type DueTab = 'next' | 'coming' | 'released';
type Tone = 'danger' | 'warning' | 'info' | 'success' | 'neutral';
type Attn = { id: string; title: string; meta: string; badge: { label: string; tone: Tone }; action: { label: string; to?: string; onClick?: () => void; primary?: boolean } };

const dueBadge = (iso: string): Attn['badge'] => {
  const n = daysUntil(iso);
  if (n < 0) return { label: 'Overdue', tone: 'danger' };
  if (n === 0) return { label: 'Due today', tone: 'danger' };
  if (n <= 2) return { label: `Due in ${n} ${n === 1 ? 'day' : 'days'}`, tone: 'danger' };
  return { label: `Due in ${n} days`, tone: 'warning' };
};

/**
 * Course home, mirroring the faculty Course home: a stat strip (Syllabus covered · My learning progress · Marks
 * released · Due this week), Continue learning (resume the recording), Needs your attention (what's due soonest, catch-up, unread replies),
 * Progress by unit as unit cards, What's due, and Recent activity in this course.
 */
export function CourseHome({ course: c, ctx }: { course: StudentCourse; ctx: CourseCtx }) {
  const completed = useLearn((st) => st.completed);
  const position = useLearn((st) => st.position);
  const attempts = useLms((st) => st.attempts);
  const drafts = useLms((st) => st.drafts);
  const [due, setDue] = useState<DueTab>('next');
  const sum = courseSummary(c, completed, attempts, drafts);
  const meta = courseMeta(c);
  const current = sum.sessions.find((x) => x.status === 'progress' && !sessionDone(c.id, x, completed)) ?? sum.sessions.find((x) => !sessionDone(c.id, x, completed));
  const at = current ? position[`${c.id}:${current.id}`] ?? current.resumeAt : undefined;
  const base = `/student/courses/${c.id}`;

  const attention: Attn[] = [
    ...sum.dueNext.map<Attn>((d) => ({
      id: d.key,
      title: d.title,
      meta: `${d.kind} · ${d.meta.replace(`${c.code} · `, '').split(' · ')[0]}`,
      badge: dueBadge(d.iso),
      action: d.action ? { label: d.action.label, to: d.action.to, primary: true } : { label: 'Open', onClick: () => ctx.setTab(d.kind === 'Quiz' ? 'quiz' : 'assignment') },
    })),
    ...(c.behind ? [{ id: 'behind', title: 'Catch up before the next quiz', meta: 'Lectures and notes unread', badge: { label: 'Behind', tone: 'warning' as Tone }, action: { label: 'My Learning', onClick: () => ctx.setTab('learning') } }] : []),
    ...threadsFor(c.id)
      .filter((t) => t.unread)
      .map<Attn>((t) => ({ id: `t-${t.id}`, title: `New reply in “${t.title}”`, meta: `Discussion Forum · ${t.posts.slice(-1)[0]?.when ?? ''}`, badge: { label: 'Unread', tone: 'info' }, action: { label: 'Open', onClick: () => ctx.setTab('forum', { thread: t.id }) } })),
  ].slice(0, 3);

  const activity: { id: string; text: string; when: string }[] = [
    ...c.announcements.map((a, i) => ({ id: `an-${i}`, text: `Announcement · ${a.text}`, when: a.when })),
    ...c.materials.filter((m) => m.isNew).map((m) => ({ id: `m-${m.title}`, text: `${c.facultyShort} added ${m.title}`, when: m.added })),
    ...sum.marksReleased.slice(-2).map((m) => ({ id: `mk-${m.key}`, text: `Marks released · ${m.title}`, when: m.meta.split(' · ').slice(-1)[0] })),
    ...threadsFor(c.id)
      .slice(0, 2)
      .map((t) => ({ id: `th-${t.id}`, text: `${t.posts.slice(-1)[0]?.who ?? 'Someone'} posted in “${t.title}”`, when: t.posts.slice(-1)[0]?.when ?? '' })),
  ].slice(0, 4);

  const units = c.units.map((u, i) => {
    const list = sum.sessions.filter((x) => x.unit === i + 1);
    const done = list.filter((x) => sessionDone(c.id, x, completed)).length;
    return { u, i, list, done };
  });
  const dueLists: Record<DueTab, { items: DueItem[]; empty: string; label: string }> = {
    next: { items: sum.dueNext, empty: 'Nothing due right now.', label: 'Due next' },
    coming: { items: sum.comingUp, empty: 'Nothing scheduled yet.', label: 'Coming up' },
    released: { items: sum.marksReleased, empty: `${c.facultyShort} hasn’t released any marks yet.`, label: 'Marks released' },
  };

  return (
    <>
      <StatStrip
        label={`${c.code} at a glance`}
        variant="compact"
        stats={[
          { label: 'Syllabus covered', value: `${c.syllabus}%`, bar: c.syllabus, meta: `${meta.contactDone} of ${meta.contactPlanned} hours` },
          { label: 'My learning progress', value: `${sum.learningPct}%`, bar: sum.learningPct, meta: `${sum.done} of ${sum.sessions.length} sessions` },
          { label: 'Marks released', value: String(sum.released.length), meta: sum.assessed ? `Running ${sum.runningPct.toFixed(1)}%` : 'Official results only' },
          { label: 'Due this week', value: String(sum.dueThisWeek), tone: sum.dueThisWeek ? 'warning' : undefined, meta: sum.dueNext[0] ? `Next: ${sum.dueNext[0].title.split(' · ')[0]}` : 'Quizzes and assignments' },
        ]}
      />

      {current && (
        <section className={m.continueCard} aria-labelledby="cont-title">
          <span className={m.continueIcon} aria-hidden="true">
            <Icon name="video" size={20} />
          </span>
          <div className={m.continueText}>
            <p className="label-sm text-secondary">Continue learning</p>
            <h2 id="cont-title" className="heading-sm text-primary">
              {current.recorded ? `Watch ${sessionName(current).split(' · ')[0]}${at ? ` from ${fmtClock(at)}` : ''}: ${current.title}` : `Prepare for ${sessionName(current)}`}
            </h2>
            <p className="body-xs text-secondary">
              Unit {current.unit} · {current.date}
            </p>
          </div>
          <Progress value={sum.learningPct} width={140} label={`Course progress ${sum.learningPct}%`} />
          <span className="label-sm text-secondary tabular">{sum.learningPct}%</span>
          <Button size="sm" onClick={() => ctx.setTab('learning')}>
            My Learning
          </Button>
          <Button size="sm" variant="primary" to={`${base}/sessions/${current.id}`}>
            Continue
          </Button>
        </section>
      )}

      <section className={l.listCard} aria-labelledby="attn-title">
        <div className={d.sectionHead}>
          <h2 id="attn-title" className="heading-md text-primary">
            Needs your attention
          </h2>
        </div>
        {attention.length ? (
          <ul className={d.attnList}>
            {attention.map((a) => (
              <li key={a.id} className={d.attnRow}>
                <span className={cx(d.attnTile, d[`attn_${a.badge.tone}`])} aria-hidden>
                  <Icon name={ATTN_ICON[a.badge.tone as keyof typeof ATTN_ICON] ?? 'task'} size={16} />
                </span>
                <div className={d.attnText}>
                  <p className="label-md text-primary">{a.title}</p>
                  <p className="body-xs text-tertiary">{a.meta}</p>
                </div>
                <Badge tone={a.badge.tone}>{a.badge.label}</Badge>
                <Button size="sm" to={a.action.to} onClick={a.action.onClick}>
                  {a.action.label}
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className={cx('body-sm text-secondary', l.empty)}>Nothing needs you in this course right now.</p>
        )}
      </section>

      <div className={d.columns}>
        <div className={d.col}>
          <section className={l.listCard} aria-labelledby="units-title">
            <div className={d.coverageHead}>
              <div className={d.coverageTitle}>
                <h2 id="units-title" className="heading-lg text-primary">
                  Progress by unit
                </h2>
              </div>
              {/* Sessions completed and contact hours are in the strip above, so they are not repeated here */}
            </div>
            <ul className={cx(d.units, m.unitsCompact)} aria-label="Progress by unit">
              {units.map(({ u, i, list, done }) => {
                const pct = list.length ? Math.round((done / list.length) * 100) : 0;
                const action = !list.length ? null : done === list.length ? 'Review' : done > 0 || list.some((x) => x.status === 'progress') ? 'Continue' : 'Start';
                const target = list.find((x) => !sessionDone(c.id, x, completed)) ?? list[0];
                return (
                  <li key={u.title} className={cx(d.unit, m.unitCompact)}>
                    <div className={d.unitTop}>
                      <span className="caption-overline text-tertiary">Unit {i + 1}</span>
                      <span className={cx('heading-md tabular', pct >= 100 ? 'text-success' : 'text-secondary')}>{pct}%</span>
                    </div>
                    <p className={cx('label-md text-primary', d.unitName)}>{u.title}</p>
                    <div className={d.unitBar} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={`Unit ${i + 1} ${u.title} completed`}>
                      {pct > 0 && <span className={cx(d.unitFill, pct >= 100 && d.unitFillDone)} style={{ width: `${pct}%` }} />}
                    </div>
                    <p className="body-xs text-tertiary">{list.length ? `${done} / ${list.length} sessions` : 'Not scheduled yet'}</p>
                    {action && (
                      <Link className={cx('label-sm', l.link)} to={action === 'Start' ? `${base}?tab=learning&unit=${i + 1}` : `${base}/sessions/${target.id}`} aria-label={`${action} unit ${i + 1}`}>
                        {action}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
            <div className={d.coverageFoot}>
              <button type="button" className={cx('label-sm', l.link, m.linkBtn)} onClick={() => ctx.setTab('learning')}>
                Open My Learning
              </button>
            </div>
          </section>

          <section className={l.listCard} aria-labelledby="due-title">
            <div className={a.head}>
              <div className={l.listHeadText}>
                <h2 id="due-title" className="heading-md text-primary">
                  What’s due
                </h2>
              </div>
            </div>
            <div className={a.toolbar}>
              <div className={a.pills} role="group" aria-label="What’s due">
                {(['next', 'coming', 'released'] as DueTab[]).map((k) => (
                  <button key={k} type="button" className={cx('label-md', a.pill, due === k && a.pillOn)} aria-pressed={due === k} onClick={() => setDue(k)}>
                    {dueLists[k].label} <span className={cx('label-sm tabular', a.pillCount)}>{dueLists[k].items.length}</span>
                  </button>
                ))}
              </div>
            </div>
            {dueLists[due].items.length ? (
              <ul className={m.dueList}>
                {dueLists[due].items.map((x) => (
                  <li key={x.key} className={l.row}>
                    <div className={l.rowText}>
                      <p className="label-md text-primary">{x.title}</p>
                      <p className="body-xs text-tertiary">
                        {x.kind} · {x.meta.replace(`${c.code} · `, '').split(' · ')[0]}
                      </p>
                    </div>
                    {x.action && (
                      <Button size="sm" to={x.action.to}>
                        {x.action.label}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className={cx('body-sm text-secondary', l.empty)}>{dueLists[due].empty}</p>
            )}
          </section>
        </div>

        <section className={cx(l.listCard, d.activity)} aria-labelledby="act-title">
          <div className={d.sectionHead}>
            <h2 id="act-title" className="heading-md text-primary">
              Recent activity in this course
            </h2>
          </div>
          {activity.length ? (
            <ul className={d.activityList}>
              {activity.map((x) => (
                <li key={x.id} className={d.activityRow}>
                  <p className="label-md text-primary">{x.text}</p>
                  <p className="body-xs text-tertiary tabular">{x.when}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className={cx('body-sm text-secondary', l.empty)}>No activity yet.</p>
          )}
        </section>
      </div>
    </>
  );
}
