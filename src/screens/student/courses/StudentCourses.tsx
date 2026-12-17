import cs from './courseCard.module.css';
import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { EmptyState, PageHeader, SegmentedControl } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { studentCourses, type StudentCourse } from '@/data/student/courses.sample';
import { dayLabel, threadsFor, weekdayOf } from '@/data/student/learn.sample';
import { assignmentsFor, courseMeta, daysUntil, quizzesFor } from '@/data/student/lms.sample';
import { useLearn } from '@/screens/student/learn/store';
import { useLms } from './lmsStore';
import { courseSummary, type DueItem } from './summary';
// Same layout and styles as the faculty My courses page (F02), so both portals look alike.
import s from '@/screens/faculty/courses/Courses.module.css';
import m from './mirror.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

const LAUNCHER = { context: 'About your courses', suggestions: ['Which course needs my attention this week?', 'Summarise what’s new across my courses'] as [string, string] };

/** Past-semester courses (view only, no workspace in the prototype). */
const ARCHIVED = [
  { id: 'cs-501', code: 'CS-501', title: 'Design and Analysis of Algorithms', meta: '4 credits · Lecture · Section A · Dr. Meera Iyer', grade: 'Final grade A', counts: '6 quizzes · 4 assignments · 11 threads' },
  { id: 'cs-502', code: 'CS-502', title: 'Object-Oriented Programming', meta: '4 credits · Lecture · Section A · Prof. Anil Shah', grade: 'Final grade A+', counts: '5 quizzes · 5 assignments · 8 threads' },
  { id: 'cs-503l', code: 'CS-503L', title: 'Digital Logic Lab', meta: '2 credits · Lab · Section A · Dr. Nandini Rao', grade: 'Final grade B+', counts: '2 quizzes · 8 assignments · 4 threads' },
];

const TERMS = [
  { value: 'sem6', label: 'Semester 6', range: 'Aug – Dec 2026' },
  { value: 'sem5', label: 'Semester 5', range: 'Jan – May 2026' },
];

type Tab = 'all' | 'progress' | 'upcoming' | 'archived';

/**
 * S02 My courses, mirroring the faculty My courses page: academic term card, status tabs with counts, search, and one
 * card per course (code tile, status, meta, your learning progress with the next thing due, counts). The whole card
 * opens the course workspace. Past-semester courses sit under Archived, view only.
 */
export function StudentCourses() {
  useKaiLauncher(LAUNCHER);
  const [term, setTerm] = useState('sem6');
  const [tab, setTab] = useState<Tab>('all');
  const [q, setQ] = useState('');
  const [layout, setLayout] = useState<'card' | 'list'>('card');
  const termId = useId();
  const current = term === 'sem6';

  const match = (t: string) => !q.trim() || t.toLowerCase().includes(q.trim().toLowerCase());
  const active = current ? studentCourses.filter((c) => match(`${c.title} ${c.code} ${c.faculty} lecture section a`)) : [];
  const archived = ARCHIVED.filter((a) => match(`${a.title} ${a.code} ${a.meta}`));
  const counts = { all: active.length + archived.length, progress: active.length, upcoming: 0, archived: archived.length };
  const showActive = tab === 'all' || tab === 'progress';
  const showArchived = tab === 'all' || tab === 'archived';
  const shown = (showActive ? active.length : 0) + (showArchived ? archived.length : 0);
  const t = TERMS.find((x) => x.value === term)!;

  return (
    <div className={m.page}>
      <PageHeader
        title="My courses"
        actions={
          <SegmentedControl<'card' | 'list'>
            label="Layout"
            value={layout}
            onChange={setLayout}
            items={[
              { id: 'card', label: 'Card' },
              { id: 'list', label: 'List' },
            ]}
          />
        }
      />

      <div className={s.toolbar}>
        <div className={s.tabs} role="tablist" aria-label="Filter courses">
          {(
            [
              ['all', 'All'],
              ['progress', 'Active'],
              ['upcoming', 'Upcoming'],
              ['archived', 'Closed'],
            ] as const
          ).map(([id, label]) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} className={cx('label-md', s.tab, tab === id && s.tabOn)} onClick={() => setTab(id)}>
              {label} ({counts[id]})
            </button>
          ))}
        </div>
        <div className={s.toolRight}>
          {/* Term as a compact dropdown in the toolbar (it used to be a full-width “Academic term” card) */}
          <label className={cx(s.termSelect, s.termCompact)} title="Every figure below is for the selected term" id={termId}>
            <span className="visually-hidden">Academic term</span>
            <Icon name="calendar" size={14} />
            <select value={term} onChange={(e) => setTerm(e.target.value)}>
              {TERMS.map((x) => (
                <option key={x.value} value={x.value}>
                  {x.label} · {x.range}
                </option>
              ))}
            </select>
            <span className={s.termText} aria-hidden="true">
              <span className="label-md text-primary">{t.label}</span>
              <span className="body-sm text-secondary">· {t.range}</span>
            </span>
            <Icon name="chevron-down" size={14} />
          </label>
          <label className={s.search}>
            <Icon name="search" size={16} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search courses" aria-label="Search courses" />
          </label>
        </div>
      </div>

      {shown && layout === 'list' ? (
        <CourseTable active={showActive ? active : []} archived={showArchived ? archived : []} />
      ) : shown ? (
        <ul className={s.grid} aria-label="Courses">
          {showActive &&
            active.map((c) => (
              <li key={c.id}>
                <CourseCard course={c} />
              </li>
            ))}
          {showArchived &&
            archived.map((a) => (
              <li key={a.id}>
                <div className={cx(s.card, s.cardClosed)} aria-label={`${a.title}, completed last semester`}>
                  <div className={s.cardHead}>
                    <span className={s.codeTile}>{a.code}</span>
                    <span className={s.headText}>
                      <span className={s.titleRow}>
                        <span className="heading-sm text-primary">{a.title}</span>
                        <Badge>Closed</Badge>
                      </span>
                      <span className="body-sm text-secondary">{`${a.meta.split(' · ').slice(-1)[0]} · ${a.meta.split(' · ')[0]}`}</span>
                    </span>
                  </div>
                  <div className={s.coverRow}>
                    <span className={cx('body-sm', s.next)}>Completed · {a.grade}</span>
                  </div>
                  <span className={s.bar} aria-hidden="true">
                    <span style={{ width: '100%' }} />
                  </span>
                  <CardStats items={statsFromText(a.counts)} />
                </div>
              </li>
            ))}
        </ul>
      ) : (
        <div className={s.emptyCard}>
          <EmptyState icon="book" title={tab === 'upcoming' ? 'No upcoming courses' : 'No courses match'} />
        </div>
      )}
    </div>
  );
}

/** "Assignment 2 · Trees & searching · due Sun" (or "· due today" / "· opens Thu"). */
export function nextLabel(d: DueItem | undefined) {
  if (!d) return undefined;
  const n = d.iso ? daysUntil(d.iso) : NaN;
  const verb = d.kind === 'Exam' ? 'on' : 'due';
  const when = Number.isNaN(n) || n < 0 ? '' : n === 0 ? ` · ${verb} today` : n === 1 ? ` · ${verb} tomorrow` : n < 7 ? ` · ${verb} ${weekdayOf(d.iso)}` : ` · ${verb} ${dayLabel(d.iso)}`;
  return `${d.title}${when}`;
}

function CourseCard({ course: c }: { course: StudentCourse }) {
  const completed = useLearn((st) => st.completed);
  const extraThreads = useLearn((st) => st.threads);
  const attempts = useLms((st) => st.attempts);
  const drafts = useLms((st) => st.drafts);
  const sum = courseSummary(c, completed, attempts, drafts);
  const quizzes = quizzesFor(c).length;
  const assignments = assignmentsFor(c).length;
  const threads = threadsFor(c.id).length + extraThreads.filter((t) => t.courseId === c.id).length;
  const next = nextLabel(sum.dueNext[0] ?? sum.comingUp[0]);
  return (
    <Link to={`/student/courses/${c.id}`} className={s.card} aria-label={`Open ${c.title}`}>
      <div className={s.cardHead}>
        <span className={cx(s.codeTile, s.codeTileActive)}>{c.code}</span>
        <span className={s.headText}>
          <span className={s.titleRow}>
            <span className="heading-sm text-primary">{c.title}</span>
            <Badge tone="success">Active</Badge>
          </span>
          <span className="body-sm text-secondary">
            {c.faculty} · {c.credits} credits
          </span>
        </span>
      </div>
      <div className={s.coverRow}>
        <span className="body-sm text-secondary">{sum.learningPct}% complete</span>
        {next && <span className={cx('body-sm', s.next)}>{next}</span>}
      </div>
      <span className={s.bar} aria-hidden="true">
        <span style={{ width: `${sum.learningPct}%` }} />
      </span>
      <CardStats
        items={[
          ['Quizzes', quizzes],
          ['Assignments', assignments],
          ['Discussions', threads],
        ]}
      />
    </Link>
  );
}

/** Labelled counts at the foot of a course card: words, not bare icons. */
function CardStats({ items }: { items: [string, number][] }) {
  return (
    <dl className={cs.stats}>
      {items.map(([label, n]) => (
        <div key={label} className={cs.stat}>
          <dt>{label}</dt>
          <dd>{n}</dd>
        </div>
      ))}
    </dl>
  );
}

/** '6 quizzes · 4 assignments · 11 threads' → labelled pairs. */
function statsFromText(text: string): [string, number][] {
  const n = (re: RegExp) => Number(text.match(re)?.[1] ?? 0);
  return [
    ['Quizzes', n(/(\d+) quiz/)],
    ['Assignments', n(/(\d+) assignment/)],
    ['Discussions', n(/(\d+) thread/)],
  ];
}

/** "Unit 4 · Balanced trees: AVL and B-trees" (the unit in progress, else the next one). */
function currentUnit(c: StudentCourse) {
  const i = c.units.findIndex((u) => u.status === 'progress');
  const j = i >= 0 ? i : c.units.findIndex((u) => u.status === 'todo');
  return j >= 0 ? `Unit ${j + 1} · ${c.units[j].title}` : undefined;
}

/** List layout: one row per course with the same facts as the cards. */
function CourseTable({ active, archived }: { active: StudentCourse[]; archived: typeof ARCHIVED }) {
  const completed = useLearn((st) => st.completed);
  const attempts = useLms((st) => st.attempts);
  const drafts = useLms((st) => st.drafts);
  return (
    <div className={m.tableWrap}>
      <table className={m.table}>
        <thead>
          <tr>
            <th className="caption-overline text-tertiary">Course</th>
            <th className="caption-overline text-tertiary">Status</th>
            <th className="caption-overline text-tertiary">Lecturer</th>
            <th className="caption-overline text-tertiary">Progress</th>
            <th className="caption-overline text-tertiary">Current</th>
            <th className="caption-overline text-tertiary">Next</th>
          </tr>
        </thead>
        <tbody>
          {active.map((c) => {
            const sum = courseSummary(c, completed, attempts, drafts);
            return (
              <tr key={c.id}>
                <td>
                  <Link className="label-md text-link" to={`/student/courses/${c.id}`}>
                    {c.code} · {c.title}
                  </Link>
                  <p className="body-xs text-tertiary">
                    {c.credits} credits · {courseMeta(c).type} · {courseMeta(c).participants} participants
                  </p>
                </td>
                <td>
                  <Badge tone="success">Active</Badge>
                </td>
                <td className="body-sm text-primary">{c.faculty}</td>
                <td className="body-sm text-primary tabular">{sum.learningPct}%</td>
                <td className="body-sm text-primary">{currentUnit(c) ?? '—'}</td>
                <td className="body-sm text-secondary">{nextLabel(sum.dueNext[0] ?? sum.comingUp[0]) ?? '—'}</td>
              </tr>
            );
          })}
          {archived.map((a) => (
            <tr key={a.id}>
              <td>
                <span className="label-md text-primary">
                  {a.code} · {a.title}
                </span>
                <p className="body-xs text-tertiary">{a.meta.split(' · ').slice(0, 2).join(' · ')}</p>
              </td>
              <td>
                <Badge>Closed</Badge>
              </td>
              <td className="body-sm text-primary">{a.meta.split(' · ').slice(-1)[0]}</td>
              <td className="body-sm text-primary tabular">100%</td>
              <td className="body-sm text-primary">Completed</td>
              <td className="body-sm text-secondary">{a.grade}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
