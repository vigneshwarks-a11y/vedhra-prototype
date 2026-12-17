import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Badge, type BadgeTone } from '@/components/primitives';
import type { StudentCourse } from '@/data/student/courses.sample';
import { assignmentsFor, type CourseAssignment } from '@/data/student/lms.sample';
import { useLms, type AsgDraft } from '../lmsStore';
import { asgKey } from '../summary';
// Same list card, pills and cards as the faculty Assignment tab
import l from '@/screens/faculty/courses/workspace/lms.module.css';
import k from '@/screens/faculty/courses/workspace/CourseAssessments.module.css';
import mm from '../mirror.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');


/** Live status: a submission made in this browser moves a pending assignment to awaiting grading. */
export function assignmentStatus(c: StudentCourse, a: CourseAssignment, drafts: Record<string, AsgDraft>) {
  const d = drafts[asgKey(c, a)];
  const state = a.state === 'pending' && d?.submittedAt ? 'awaiting' : a.state;
  const sub: { label: string; tone: BadgeTone } =
    state === 'pending' ? (d?.savedAt ? { label: 'Draft saved', tone: 'warning' } : { label: 'Not submitted', tone: 'warning' }) : state === 'upcoming' ? { label: 'Not open yet', tone: 'neutral' } : { label: 'Submitted', tone: 'success' };
  const grade: { label: string; tone: BadgeTone } | null = state === 'released' ? { label: `Released · ${a.mark}`, tone: 'success' } : state === 'awaiting' ? { label: 'Awaiting grading', tone: 'info' } : null;
  return { state, sub, grade };
}

type Filter = 'all' | 'pending' | 'completed' | 'upcoming';
/** Reference LMS filters: Pending = open or awaiting grading · Completed = marks released · Upcoming = not open yet. */
const bucket = (state: string): Filter => (state === 'upcoming' ? 'upcoming' : state === 'released' ? 'completed' : 'pending');

/**
 * Assignment, mirroring the faculty Assignment tab: All / Pending / Completed / Upcoming pills and one card per assignment with
 * its submission and grade status, due date, marks and Submit / Open. The assignment page holds the instructions,
 * rubric, upload and submit. No KAI: the submission is the student's own work.
 */
export function CourseAssignments({ course: c }: { course: StudentCourse }) {
  const drafts = useLms((st) => st.drafts);
  const [filter, setFilter] = useState<Filter>('all');
  const rows = assignmentsFor(c).map((a) => ({ a, ...assignmentStatus(c, a, drafts) }));
  const count = (f: Filter) => rows.filter((x) => f === 'all' || bucket(x.state) === f).length;
  const list = rows.filter((x) => filter === 'all' || bucket(x.state) === filter);

  return (
    <section className={l.listCard} aria-labelledby="as-title">
      <div className={k.head}>
        <div className={l.listHeadText}>
          <h2 id="as-title" className="heading-md text-primary">
            Assignments
          </h2>
          <p className="body-sm text-secondary">Submit before the deadline.</p>
        </div>
      </div>
      <div className={k.toolbar}>
        <div className={k.pills} role="group" aria-label="Filter assignments">
          {(['all', 'pending', 'completed', 'upcoming'] as Filter[]).map((f) => (
            <button key={f} type="button" className={cx('label-md', k.pill, filter === f && k.pillOn)} aria-pressed={filter === f} onClick={() => setFilter(f)}>
              {f === 'all' ? 'All' : f === 'pending' ? 'Pending' : f === 'completed' ? 'Completed' : 'Upcoming'} <span className={cx('label-sm tabular', k.pillCount)}>{count(f)}</span>
            </button>
          ))}
        </div>
      </div>
      {list.length === 0 ? (
        <p className={cx('body-sm text-secondary', l.empty)}>No assignments here. Switch to All to see every one.</p>
      ) : (
        <ul className={k.cards}>
          {list.map(({ a, state, sub, grade }) => {
            const b = bucket(state);
            const to = `/student/courses/${c.id}/assignments/${a.id}`;
            return (
              <li key={a.id} className={k.card}>
                <div className={cx(k.cardTop, mm.cardTopCompact)}>
                  <div className={k.cardMain}>
                    <Link to={to} className={cx('heading-sm', k.title)}>
                      {a.title}
                    </Link>
                    <div className={k.titleRow}>
                      {grade ? <Badge tone={grade.tone}>{grade.label}</Badge> : <Badge tone={sub.tone}>{sub.label}</Badge>}
                      <Badge tone={b === 'completed' ? 'success' : b === 'upcoming' ? 'info' : 'warning'}>{b === 'completed' ? 'Completed' : b === 'upcoming' ? 'Upcoming' : 'Pending'}</Badge>
                    </div>
                    <p className="body-sm text-secondary tabular">
                      {a.weight === 'Ungraded' ? `Ungraded · ${a.marks} marks` : `${a.marks} marks · ${a.weight}`} · Due {a.due} · Unit {a.unit}
                    </p>
                  </div>
                  <div className={k.stats}>
                    <div className={k.stat}>
                      <span className="heading-sm text-primary tabular">{state === 'pending' || state === 'upcoming' ? '—' : a.submittedOn?.split(',')[0] ?? 'Today'}</span>
                      <span className="body-xs text-tertiary">Submitted</span>
                    </div>
                    <div className={k.stat}>
                      <span className="heading-sm text-primary tabular">{state === 'released' && a.mark ? a.mark : '—'}</span>
                      <span className="body-xs text-tertiary">Mark</span>
                    </div>
                  </div>
                  <div className={k.cardActions}>
                    <Button size="sm" variant={state === 'pending' ? 'primary' : 'secondary'} to={to}>
                      {state === 'pending' ? 'Open and submit' : 'Open'}
                    </Button>
                  </div>
                </div>
                <p className={cx('body-sm text-secondary', k.cardFoot)}>
                  {state === 'released' ? `Marks released by ${c.facultyShort}` : state === 'awaiting' ? `Waiting for ${c.facultyShort} to grade` : state === 'upcoming' ? 'Submission is not open yet' : `${a.attachments.length} ${a.attachments.length === 1 ? 'file' : 'files'} attached to the brief`}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
