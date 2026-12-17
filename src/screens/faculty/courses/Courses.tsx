import { CountIcons } from '@/components/CountIcons';
import { useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { EmptyState, PageHeader, SegmentedControl } from '@/components/controls';
import tb from '@/components/table.module.css';
import { coursePlans } from '@/data/courseSessions.sample';
import { useKaiLauncher } from '@/layout/KaiContext';
import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';
import { coursePrompts, courses, type Course } from '@/data/courses.sample';
import { discussionThreads } from '@/data/courseDiscussion.sample';
import { useUnitCoverage } from './workspace/coverage';
import { useCourseAssessments } from './workspace/assessmentStore';
import { upcomingFor, useCampus } from '@/store/campus';
import { useTimetable } from '@/store/timetable';
import s from './Courses.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

const LAUNCHER = {
  context: 'About your courses',
  suggestions: [coursePrompts[0], coursePrompts[2]] as [string, string],
};

/** Past-term courses (view only, no workspace in the prototype). */
const ARCHIVED = [
  { id: 'psy-201', code: 'PSY-201', title: 'Introduction to Psychology', meta: 'Lecture · 42 students', pct: 100, counts: '8 quizzes · 4 assignments · 12 threads · 5 COs' },
  { id: 'psy-404', code: 'PSY-404', title: 'Social Psychology', meta: 'Lecture · 36 students', pct: 100, counts: '6 quizzes · 3 assignments · 9 threads · 5 COs' },
  { id: 'psy-212l', code: 'PSY-212L', title: 'Experimental Psychology Lab', meta: 'Lab · 18 students', pct: 96, counts: '2 quizzes · 6 assignments · 3 threads · 4 COs' },
];

const TERMS = [
  { value: 'odd26', label: 'Odd 2026', range: 'Jul – Dec 2026' },
  { value: 'even26', label: 'Even 2026', range: 'Jan – May 2026' },
  { value: 'odd25', label: 'Odd 2025', range: 'Jul – Dec 2025' },
];

type Tab = 'all' | 'progress' | 'upcoming' | 'archived';

/** Overline + page header shared by Courses and Course detail. */
export function CoursesHeader({ subtitle = 'Courses you teach this term.' }: { subtitle?: string }) {
  return <PageHeader title="My courses" subtitle={subtitle} actions={<KaiTaskButton task="courses" />} />;
}

type View = 'card' | 'list';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const shortDate = (iso: string) => {
  const [, m, d] = iso.split('-').map(Number);
  return `${d} ${MONTHS[m - 1]}`;
};
const plural = (n: number, w: string) => `${n} ${w === 'quiz' ? (n === 1 ? 'quiz' : 'quizzes') : `${w}${n === 1 ? '' : 's'}`}`;

/** Card and list rows share these figures: "Quiz 2 closes 28 Nov", counts with COs. */
function useCourseSummary(c: Course) {
  const cov = useUnitCoverage(c.id);
  const { items } = useCourseAssessments(c.id);
  const quizzes = items.filter((i) => i.kind === 'quiz').length;
  const assignments = items.filter((i) => i.kind === 'assignment').length;
  const threads = discussionThreads[c.id]?.length ?? 0;
  const cos = coursePlans[c.id]?.outcomes.length ?? 0;
  const nx = items.find((i) => i.status === 'open' || i.status === 'scheduled') ?? items.find((i) => i.status === 'draft');
  let next = '';
  if (nx) {
    if (nx.kind === 'quiz') next = nx.closes ? `${nx.label} closes ${shortDate(nx.closes)}` : `${nx.label} opens ${shortDate(nx.opens.date)}`;
    else next = `${nx.label} due ${shortDate(nx.due.date)}`;
  }
  const counts = `${plural(quizzes, 'quiz')} · ${plural(assignments, 'assignment')} · ${plural(threads, 'thread')}${cos ? ` · ${cos} COs` : ''}`;
  const kindLabel = c.kind === 'Lab' ? 'Lab' : 'Lecture';
  const meta = `${kindLabel} · ${c.students.label}`;
  return { pct: cov.pct, next, counts, meta };
}

/**
 * F02 My courses (matches the KAI LMS reference): academic term card, status tabs with counts, search, and one card
 * per course (code tile, status, meta, syllabus covered with the next item, counts). The whole card opens the course.
 */
export function Courses() {
  useKaiLauncher(LAUNCHER);
  const [term, setTerm] = useState('odd26');
  const [tab, setTab] = useState<Tab>('all');
  const [q, setQ] = useState('');
  const [view, setView] = useState<View>('card');
  const termId = useId();
  const current = term === 'odd26';

  const match = (t: string) => !q.trim() || t.toLowerCase().includes(q.trim().toLowerCase());
  const active = current ? courses.filter((c) => match(`${c.title} ${c.code} ${c.kind} section a`)) : [];
  const archived = ARCHIVED.filter((a) => match(`${a.title} ${a.code} ${a.meta}`));
  // Next-term courses her HOD assigned to her, once that term is published (Admin → Term and calendar)
  const campus = useCampus();
  const tt = useTimetable();
  /** Class times from the HOD's timetable for that term, e.g. “Mon 09:00, Wed 15:00 · Room 201” */
  const timesOf = (code: string, term: string) => {
    const sl = tt.draft?.term === term ? tt.draft.slots.filter((x) => x.code === code) : [];
    if (!sl.length) return 'class times to follow';
    const DAY = ['', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
    return `${sl
      .sort((x, y) => x.day - y.day || x.start.localeCompare(y.start))
      .map((x) => `${DAY[x.day]} ${x.start}`)
      .join(', ')} · ${[...new Set(sl.map((x) => x.room))].join(', ')}`;
  };
  const upcoming = current ? upcomingFor('mallika', campus).filter(({ o }) => match(`${o.title} ${o.code} ${o.kind}`)) : [];
  const counts = { all: active.length + upcoming.length + archived.length, progress: active.length, upcoming: upcoming.length, archived: archived.length };
  const showActive = tab === 'all' || tab === 'progress';
  const showUpcoming = tab === 'all' || tab === 'upcoming';
  const showArchived = tab === 'all' || tab === 'archived';
  const shown = (showActive ? active.length : 0) + (showUpcoming ? upcoming.length : 0) + (showArchived ? archived.length : 0);
  const t = TERMS.find((x) => x.value === term)!;

  return (
    <>
      <CoursesHeader subtitle={`${active.length} active${upcoming.length ? ` · ${upcoming.length} next term` : ''}`} />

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
        {/* Term as a compact dropdown in the toolbar (it used to be a full-width card) */}
        <label className={cx(s.termSelect, s.termCompact)} title={`Courses you teach in ${t.label}`} id={termId}>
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
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search your courses…" aria-label="Search your courses" />
        </label>
        <SegmentedControl<View>
          label="Course view"
          value={view}
          onChange={setView}
          items={[
            {
              id: 'card',
              label: (
                <span className={s.segLabel}>
                  <Icon name="grid" size={14} /> Card
                </span>
              ),
            },
            {
              id: 'list',
              label: (
                <span className={s.segLabel}>
                  <Icon name="task" size={14} /> List
                </span>
              ),
            },
          ]}
        />
      </div>
      <p className={cx('body-xs text-tertiary', s.showing)} aria-live="polite">
        Showing {shown ? `1–${shown}` : '0'} of {shown}
      </p>

      {shown && view === 'list' ? (
        <div className={tb.wrap}>
          <table className={tb.table} aria-label="Courses">
            <thead>
              <tr>
                <th scope="col">Course code</th>
                <th scope="col">Course name</th>
                <th scope="col">Syllabus covered</th>
                <th scope="col">Teaching progress</th>
                <th scope="col">Status</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {showActive && active.map((c) => <CourseRow key={c.id} course={c} />)}
              {showUpcoming &&
                upcoming.map(({ o, term }) => (
                  <tr key={o.id}>
                    <td className="label-md">{o.code}</td>
                    <td>
                      <span className={s.rowName}>
                        <span className="label-md text-primary">{o.title}</span>
                        <span className="body-xs text-secondary">
                          {o.credits} credits · {o.kind} · {timesOf(o.code, o.term)}
                        </span>
                      </span>
                    </td>
                    <td>–</td>
                    <td className="text-secondary">Starts {term.starts.replace(/ 20\d\d$/, '')}</td>
                    <td>
                      <Badge tone="info">Upcoming</Badge>
                    </td>
                    <td>
                      <span className="body-sm text-tertiary">{term.name}</span>
                    </td>
                  </tr>
                ))}
              {showArchived &&
                archived.map((a) => (
                  <tr key={a.id}>
                    <td className="label-md">{a.code}</td>
                    <td>
                      <span className={s.rowName}>
                        <span className="label-md text-primary">{a.title}</span>
                        <span className="body-xs text-secondary">{a.meta}</span>
                      </span>
                    </td>
                    <td>{a.pct}%</td>
                    <td className="text-secondary">Term closed</td>
                    <td>
                      <Badge>Closed</Badge>
                    </td>
                    <td>
                      <span className="body-sm text-tertiary">View only</span>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      ) : shown ? (
        <ul className={s.grid} aria-label="Courses">
          {showActive &&
            active.map((c) => (
              <li key={c.id}>
                <CourseCard course={c} />
              </li>
            ))}
          {showUpcoming &&
            upcoming.map(({ o, term }) => (
              <li key={o.id}>
                <div className={s.card} aria-label={`${o.title}, upcoming in ${term.name}`}>
                  <div className={s.cardHead}>
                    <span className={s.codeTile}>{o.code}</span>
                    <span className={s.headText}>
                      <span className={s.titleRow}>
                        <span className="heading-sm text-primary">{o.title}</span>
                        <Badge tone="info">Upcoming</Badge>
                      </span>
                      <span className="body-sm text-secondary">
                        {o.credits} credits · {o.kind} · {o.section} · {o.students} students
                      </span>
                    </span>
                  </div>
                  <div className={s.coverRow}>
                    <span className="body-sm text-secondary">
                      {term.name} · Semester {o.semester}
                    </span>
                    <span className={cx('body-sm', s.next)}>Starts {term.starts.replace(/ 20\d\d$/, '')}</span>
                  </div>
                  <span className={s.bar} aria-hidden="true">
                    <span style={{ width: '0%' }} />
                  </span>
                  <span className="body-sm text-secondary">{timesOf(o.code, o.term)} · assigned by your HOD</span>
                </div>
              </li>
            ))}
          {showArchived &&
            archived.map((a) => (
              <li key={a.id}>
                <div className={cx(s.card, s.cardClosed)} aria-label={`${a.title}, term closed`}>
                  <div className={s.cardHead}>
                    <span className={s.codeTile}>{a.code}</span>
                    <span className={s.headText}>
                      <span className={s.titleRow}>
                        <span className="heading-sm text-primary">{a.title}</span>
                        <Badge>Closed</Badge>
                      </span>
                      <span className="body-sm text-secondary">{a.meta}</span>
                    </span>
                  </div>
                  <div className={s.coverRow}>
                    <span className="body-sm text-secondary">{a.pct}% covered</span>
                    <span className={cx('body-sm', s.next)}>Term closed</span>
                  </div>
                  <span className={s.bar} aria-hidden="true">
                    <span style={{ width: `${a.pct}%` }} />
                  </span>
                  <CountIcons text={a.counts} />
                </div>
              </li>
            ))}
        </ul>
      ) : (
        <div className={s.emptyCard}>
          <EmptyState
            icon="book"
            title={tab === 'upcoming' ? 'No upcoming courses' : 'No courses match'}
            body={tab === 'upcoming' ? 'Courses for next term appear here once they are assigned to you.' : 'Try another search or tab.'}
          />
        </div>
      )}
    </>
  );
}

function CourseRow({ course: c }: { course: Course }) {
  const m = useCourseSummary(c);
  return (
    <tr>
      <td className="label-md">{c.code}</td>
      <td>
        <span className={s.rowName}>
          <span className="label-md text-primary">{c.title}</span>
          <span className="body-xs text-secondary">{m.meta}</span>
        </span>
      </td>
      <td>{m.pct}%</td>
      <td className="text-secondary">{m.next || 'Nothing open'}</td>
      <td>
        <Badge tone="success">Active</Badge>
      </td>
      <td>
        <Link to={`/courses/${c.id}`} className={cx('label-md', s.rowLink)}>
          Open course
        </Link>
      </td>
    </tr>
  );
}

function CourseCard({ course: c }: { course: Course }) {
  const m = useCourseSummary(c);
  return (
    <Link to={`/courses/${c.id}`} className={s.card} aria-label={`Open ${c.title}`}>
      <div className={s.cardHead}>
        <span className={cx(s.codeTile, s.codeTileActive)}>{c.code}</span>
        <span className={s.headText}>
          <span className={s.titleRow}>
            <span className="heading-sm text-primary">{c.title}</span>
            <Badge tone="success">Active</Badge>
          </span>
          <span className="body-sm text-secondary">{m.meta}</span>
        </span>
      </div>
      <div className={s.coverRow}>
        <span className="body-sm text-secondary">{m.pct}% covered</span>
        {m.next && <span className={cx('body-sm', s.next)}>{m.next}</span>}
      </div>
      <span className={s.bar} aria-hidden="true">
        <span style={{ width: `${m.pct}%` }} />
      </span>
      <CountIcons text={m.counts} />
    </Link>
  );
}
