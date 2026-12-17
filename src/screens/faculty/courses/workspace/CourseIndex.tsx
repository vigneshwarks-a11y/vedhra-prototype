import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/primitives';
import type { Course } from '@/data/courses.sample';
import { coursePlans } from '@/data/courseSessions.sample';
import { useUnitCoverage } from './coverage';
import { useCourseResources } from './resourcesStore';
import { editorPath, TODAY, useCourseAssessments } from './assessmentStore';
import s from './CourseIndex.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

type Item = {
  key: string;
  label: string;
  to: string;
  /** Sessions: delivered or not yet. Other items show a type tag instead. */
  status?: 'delivered' | 'planned';
  tag?: 'Resources' | 'Quiz' | 'Assignment';
  /** Route that counts as “this item is open” */
  match: string;
};
type Section = { id: string; title: string; hours: string; items: Item[] };

/* Panel open state and collapsed sections, kept while moving between course tabs (until a full reload). */
let openState = false;
const collapsedState: Record<string, Set<string>> = {};

export function useCourseIndexOpen() {
  const [open, setOpen] = useState(openState);
  useEffect(() => {
    openState = open;
  }, [open]);
  return [open, setOpen] as const;
}

const unitOf = (text: string) => text.match(/\bUnit\s*(\d+)/i)?.[1];
const words = (text: string) => new Set(text.toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 4));
const narrow = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 1023px)').matches;

/**
 * Course index (KAI LMS faculty portal ☰ panel): the course outline by unit, with each unit's contact hours,
 * its sessions (green dot = delivered, hollow = not yet) and its resources, quizzes and assignments.
 * Clicking an item opens it; the item for the current page is highlighted.
 */
export function CourseIndex({ course, onClose }: { course: Course; onClose: () => void }) {
  const cov = useUnitCoverage(course.id);
  const res = useCourseResources(course.id);
  const { items: assessments } = useCourseAssessments(course.id);
  const { pathname } = useLocation();
  const base = `/courses/${course.id}`;
  const [collapsed, setCollapsed] = useState<Set<string>>(() => collapsedState[course.id] ?? new Set());
  useEffect(() => {
    collapsedState[course.id] = collapsed;
  }, [course.id, collapsed]);

  const plan = coursePlans[course.id];
  const firstDetail = plan?.firstNumber ?? 1;

  const { sections, done, total, next } = useMemo(() => {
    const unitNos = cov.units.map((u) => u.no);
    const findUnit = (text: string) => {
      const n = unitOf(text);
      return n && unitNos.includes(`Unit ${n}`) ? `Unit ${n}` : 'general';
    };
    /** Quizzes and assignments: the “Unit n” they name, else the unit whose name shares the most words with the topic. */
    const unitByTopic = (text: string) => {
      const named = findUnit(text);
      if (named !== 'general') return named;
      const w = words(text);
      let best = 'general';
      let score = 0;
      for (const u of cov.units) {
        const n = [...words(u.name)].filter((x) => w.has(x)).length;
        if (n > score) {
          score = n;
          best = u.no;
        }
      }
      return best;
    };
    const delivered = cov.deliveredRows as { unit: string; topic?: string }[];
    const sessions: (Item & { unit: string })[] = [
      ...delivered.map((d, i) => ({ unit: d.unit, n: i + 1, topic: d.topic ?? 'Delivered session', status: 'delivered' as const })),
      ...cov.rows.map((r, i) => ({ unit: r.unit, n: delivered.length + i + 1, topic: r.topic, status: 'planned' as const })),
    ].map((x) => {
      const to = x.n >= firstDetail ? `${base}/lesson-planning/${x.n}` : `${base}/lesson-planning`;
      return { key: `s${x.n}`, unit: x.unit, label: `Session ${x.n} · ${x.topic}`, status: x.status, to, match: `${base}/lesson-planning/${x.n}` };
    });
    const extras: (Item & { unit: string })[] = [
      ...res.files.map((f) => ({ key: `r-${f.id}`, unit: findUnit(f.unit), label: f.name, tag: 'Resources' as const, to: `${base}/resources`, match: `${base}/resources#${f.id}` })),
      ...res.h5p.map((h) => ({ key: `h-${h.id}`, unit: findUnit(h.unit), label: h.name, tag: 'Resources' as const, to: `${base}/resources`, match: `${base}/resources#${h.id}` })),
      ...assessments.map((a) => {
        const text = a.kind === 'quiz' ? [a.topic, ...a.sources].join(' ') : `${a.topic} ${a.brief}`;
        return { key: `a-${a.id}`, unit: unitByTopic(text), label: `${a.label} · ${a.topic}`, tag: a.kind === 'quiz' ? ('Quiz' as const) : ('Assignment' as const), to: editorPath(course.id, a), match: editorPath(course.id, a) };
      }),
    ];
    const all = [...sessions, ...extras];
    const general: Section = { id: 'general', title: 'General', hours: '0 / 0 hrs', items: all.filter((x) => x.unit === 'general') };
    const units: Section[] = cov.units.map((u) => ({
      id: u.no,
      title: u.name,
      hours: `${u.delivered} / ${u.hours} hrs`,
      items: all.filter((x) => x.unit === u.no),
    }));
    const nextRow = cov.rows.findIndex((r) => !r.date || r.date >= TODAY);
    return {
      sections: [general, ...units],
      done: delivered.length,
      total: delivered.length + cov.rows.length,
      next: nextRow < 0 ? delivered.length : delivered.length + nextRow + 1,
    };
  }, [cov, res, assessments, base, course.id, firstDetail]);

  // At drawer widths, Esc and following a link close the panel
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && narrow() && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const toggle = (id: string) =>
    setCollapsed((cur) => {
      const nextSet = new Set(cur);
      if (nextSet.has(id)) nextSet.delete(id);
      else nextSet.add(id);
      return nextSet;
    });

  return (
    <aside className={s.panel} aria-labelledby="course-index-title">
      <div className={s.head}>
        <div className={s.headText}>
          <h2 id="course-index-title" className="label-md text-primary">
            Course index
          </h2>
          <p className="body-xs text-tertiary">
            {cov.pct}% covered · session {Math.min(next, total) || done} of {total}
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
                  {sec.items.length === 0 && <li className={cx('body-xs text-tertiary', s.none)}>Nothing in this section yet</li>}
                  {sec.items.map((it) => {
                    const current = pathname === it.match;
                    return (
                      <li key={it.key}>
                        <Link to={it.to} className={cx('body-sm', s.item, current && s.itemOn)} aria-current={current ? 'page' : undefined} title={it.label} onClick={() => narrow() && onClose()}>
                          <span
                            className={cx(s.dot, it.status === 'delivered' && s.dotDone, it.status === 'planned' && s.dotPlanned, !it.status && s.dotItem)}
                            aria-label={it.status === 'delivered' ? 'Delivered' : it.status === 'planned' ? 'Not delivered yet' : undefined}
                          />
                          <span className={s.truncate}>{it.label}</span>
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
