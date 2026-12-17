import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/primitives';
import type { StudentCourse } from '@/data/student/courses.sample';
import { findResource, resourceIdFor, sessionsFor } from '@/data/student/learn.sample';
import { assignmentsFor, h5pFor, quizzesFor, resourceUnit, scormFor } from '@/data/student/lms.sample';
import { sessionName } from '@/screens/student/learn/StudentSession';
import { useLearn } from '@/screens/student/learn/store';
import { useLms } from './lmsStore';
import { quizState, sessionDone } from './summary';
// Same panel and styles as the faculty ☰ Course index.
import s from '@/screens/faculty/courses/workspace/CourseIndex.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

type Item = { key: string; unit: string; label: string; to: string; status?: 'done' | 'todo'; tag?: 'Resource' | 'Quiz' | 'Assignment'; next?: boolean };
type Section = { id: string; title: string; hours: string; items: Item[] };

/* Panel open state and collapsed sections, kept while moving between tabs and pages (until a full reload). */
let openState = false;
const collapsedState: Record<string, Set<string>> = {};

export function useStudentIndexOpen() {
  const [open, setOpen] = useState(openState);
  useEffect(() => {
    openState = open;
  }, [open]);
  return [open, setOpen] as const;
}

const narrow = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches;

/**
 * Student Course index (☰ in the course tab bar), mirroring the faculty panel: the course outline by unit with your
 * sessions (green dot = you completed it, hollow = not yet) and the unit's resources, quizzes and assignments.
 * Clicking an item opens it; the page you are on is highlighted.
 */
export function StudentCourseIndex({ course: c, onClose }: { course: StudentCourse; onClose: () => void }) {
  const completed = useLearn((st) => st.completed);
  const attempts = useLms((st) => st.attempts);
  const { pathname, search } = useLocation();
  const here = `${pathname}${search}`;
  const base = `/student/courses/${c.id}`;
  const [collapsed, setCollapsed] = useState<Set<string>>(() => collapsedState[c.id] ?? new Set());
  useEffect(() => {
    collapsedState[c.id] = collapsed;
  }, [c.id, collapsed]);

  const { sections, done, total, nextNo } = useMemo(() => {
    const sessions = sessionsFor(c.id);
    const nextSession = sessions.find((x) => !sessionDone(c.id, x, completed));
    const items: Item[] = [
      ...sessions.map((x) => ({
        key: `s-${x.id}`,
        unit: String(x.unit),
        label: sessionName(x),
        to: `${base}/sessions/${x.id}`,
        status: sessionDone(c.id, x, completed) ? ('done' as const) : ('todo' as const),
        next: x === nextSession,
      })),
      ...c.materials.map((m) => {
        const rid = resourceIdFor(c.id, m.title);
        return { key: `r-${rid}`, unit: String(resourceUnit(c, m.title, findResource(c.id, rid)?.unit)), label: m.title, tag: 'Resource' as const, to: `${base}/resources/${rid}` };
      }),
      ...h5pFor(c).map((h) => ({ key: `h-${h.id}`, unit: String(h.unit), label: h.name, tag: 'Resource' as const, to: `${base}?tab=resources&view=h5p` })),
      ...scormFor(c).map((p) => ({ key: `p-${p.id}`, unit: String(p.unit), label: p.name, tag: 'Resource' as const, to: `${base}?tab=resources&view=scorm` })),
      ...quizzesFor(c).map((q) => {
        const st = quizState(c, q, attempts);
        const to = st === 'released' && q.reviewId ? `${base}/quizzes/${q.reviewId}` : st === 'open' || st === 'submitted' ? `${base}/quizzes/${q.id}/attempt` : `${base}?tab=quiz`;
        return { key: `q-${q.id}`, unit: String(q.unit), label: q.title, tag: 'Quiz' as const, to };
      }),
      ...assignmentsFor(c).map((a) => ({ key: `a-${a.id}`, unit: String(a.unit), label: a.title, tag: 'Assignment' as const, to: `${base}/assignments/${a.id}` })),
    ];
    const unitNos = c.units.map((_, i) => String(i + 1));
    const general: Section = { id: 'general', title: 'General', hours: '', items: items.filter((x) => !unitNos.includes(x.unit)) };
    const units: Section[] = c.units.map((u, i) => {
      const list = items.filter((x) => x.unit === String(i + 1));
      const ss = list.filter((x) => x.status);
      return { id: String(i + 1), title: `Unit ${i + 1} · ${u.title}`, hours: ss.length ? `${ss.filter((x) => x.status === 'done').length} / ${ss.length} done` : '', items: list };
    });
    const d = sessions.filter((x) => sessionDone(c.id, x, completed)).length;
    return { sections: general.items.length ? [general, ...units] : units, done: d, total: sessions.length, nextNo: nextSession ? sessions.indexOf(nextSession) + 1 : sessions.length };
  }, [c, completed, attempts, base]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && narrow() && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggle = (id: string) =>
    setCollapsed((cur) => {
      const n = new Set(cur);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const pct = total ? Math.round((done / total) * 100) : 0;

  return (
    <aside className={s.panel} aria-labelledby="course-index-title">
      <div className={s.head}>
        <div className={s.headText}>
          <h2 id="course-index-title" className="label-md text-primary">
            Course index
          </h2>
          <p className="body-xs text-tertiary">
            {pct}% complete · session {nextNo} of {total}
          </p>
        </div>
        <IconButton icon="close" iconSize={16} aria-label="Close course index" onClick={onClose} />
      </div>
      <div className={s.body}>
        {sections.map((sec) => {
          const isOpen = !collapsed.has(sec.id);
          return (
            <section key={sec.id} className={s.section}>
              <button type="button" className={s.sectionHead} aria-expanded={isOpen} onClick={() => toggle(sec.id)}>
                <Icon name={isOpen ? 'chevron-down' : 'chevron-right'} size={12} className={s.chev} />
                <span className={cx('label-md text-primary', s.truncate)} title={sec.title}>
                  {sec.title}
                </span>
                <span className="body-xs text-tertiary tabular">{sec.hours}</span>
              </button>
              {isOpen && (
                <ul className={s.items}>
                  {sec.items.length === 0 && <li className={cx('body-xs text-tertiary', s.none)}>Nothing in this unit yet</li>}
                  {sec.items.map((it) => {
                    const current = here === it.to;
                    return (
                      <li key={it.key}>
                        <Link to={it.to} className={cx('body-sm', s.item, current && s.itemOn)} aria-current={current ? 'page' : undefined} title={it.label} onClick={() => narrow() && onClose()}>
                          <span
                            className={cx(s.dot, it.status === 'done' && s.dotDone, it.status === 'todo' && s.dotPlanned, !it.status && s.dotItem)}
                            aria-label={it.status === 'done' ? 'Completed' : it.status === 'todo' ? 'Not completed yet' : undefined}
                          />
                          <span className={s.truncate}>{it.label}</span>
                          {it.next && <span className={cx('caption-overline', s.tag)}>Up next</span>}
                          {it.tag && <span className={cx('caption-overline', s.tag)}>{it.tag}</span>}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </aside>
  );
}
