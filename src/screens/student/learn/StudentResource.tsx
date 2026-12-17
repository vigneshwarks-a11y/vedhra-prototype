import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { BackLink, EmptyState, PageHeader, TextArea, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { findStudentCourse } from '@/data/student/courses.sample';
import { dayLabel, findKnowledge, findResource, practiceTopics } from '@/data/student/learn.sample';
import { CourseTutor, usePolicyGate } from './CourseTutor';
import { LearnWithKai } from './LearnWithKai';
import { addResourceToPlan } from './planActions';
import { learn, useLearn } from './store';
import { lms } from '@/screens/student/courses/lmsStore';
import s from './learn.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/** Resource viewer: sections, Learn with KAI (selection-aware), Ask KAI about this, Add to my study plan, notes. */
export function StudentResource() {
  const { courseId, resourceId } = useParams();
  const navigate = useNavigate();
  const c = findStudentCourse(courseId);
  const r = findResource(courseId, resourceId);
  const key = `${courseId}:res:${resourceId}`;
  const done = useLearn((st) => !!st.completed[key]);
  const note = useLearn((st) => st.notes[key] ?? '');
  const planned = useLearn((st) => st.tasks.find((t) => t.to === `/student/courses/${courseId}/resources/${resourceId}` && !t.done));
  usePageBreadcrumb(`My Courses / ${c?.title ?? 'Course'} / ${r?.title ?? 'Resource'}`);
  useKaiLauncher({ context: r ? `About ${r.title}` : 'About this resource', suggestions: ['Summarise this resource', 'Quiz me on this'] });
  const [sec, setSec] = useState(0);
  const [tutor, setTutor] = useState<{ open: boolean; prefill?: string }>({ open: false });
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const { gate, dialog } = usePolicyGate(courseId ?? '');
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(
      (es) => {
        const vis = es.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (vis) setSec(Number((vis.target as HTMLElement).dataset.i));
      },
      { rootMargin: '-20% 0px -60% 0px' },
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, [resourceId]);
  useEffect(() => {
    if (courseId && resourceId) lms.markOpened(`${courseId}:${resourceId}`);
  }, [courseId, resourceId]);

  if (!c || !r) return <EmptyState icon="file" title="Resource not found" body="It may have been removed by your lecturer." action={<Button size="sm" to={`/student/courses/${courseId ?? ''}?tab=resources`}>Back to resources</Button>} />;

  const topic = (c.id === 'cs-601' && findKnowledge(`${r.title} ${r.sections.map((x) => x[1]).join(' ')}`)?.key) || practiceTopics.find((p) => p.unit === r.unit)?.key || 'avl';
  const go = (i: number) => {
    setSec(i);
    refs.current[i]?.scrollIntoView({ block: 'start', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };
  const addPlan = () => {
    const t = addResourceToPlan(c.id, r.id, r.title);
    setToast({ msg: `Added to My Study Plan · ${dayLabel(t.iso)}, ${t.time}`, undo: () => learn.removeTasks([t.id]) });
  };
  const download = () => {
    try {
      const b = new Blob([`Sample copy of “${r.title}” (${c.code}).\n\n${r.sections.map(([h, t]) => `${h}\n${t}`).join('\n\n')}\n`], { type: 'text/plain' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(b);
      a.download = `${r.title.replace(/[^\w]+/g, '-')}.txt`;
      a.click();
      URL.revokeObjectURL(a.href);
      setToast({ msg: 'Downloaded a copy of this resource' });
    } catch {
      setToast({ msg: 'Download isn’t available in this browser' });
    }
  };

  return (
    <div className={s.page}>
      <BackLink to={`/student/courses/${c.id}?tab=resources`}>{c.title} · Resources</BackLink>
      <PageHeader
        title={r.title}
        subtitle={`${c.code} · Unit ${r.unit} · ${r.kind}`}
        actions={
          <>
            {done && <Badge tone="success">Completed</Badge>}
            <Button variant="ai" onClick={() => gate(() => setTutor({ open: true, prefill: `About “${r.title}”: ` }))}>
              Ask KAI about this
            </Button>
          </>
        }
      />
      <div className={s.resGrid}>
        <Card className={s.toc} aria-label="Sections">
          <p className="heading-sm text-primary">Sections</p>
          <ol className={s.tocList}>
            {r.sections.map(([h], i) => (
              <li key={h}>
                <button type="button" className={cx('body-sm', s.tocBtn, i === sec && s.tocOn)} aria-current={i === sec ? 'true' : undefined} onClick={() => go(i)}>
                  {i + 1}. {h}
                </button>
              </li>
            ))}
          </ol>
        </Card>

        <div className={s.doc}>
          {r.sections.map(([h, body], i) => (
            <section key={h} ref={(el) => (refs.current[i] = el)} data-i={i} className={cx(s.page2, i === sec && s.page2On)} aria-label={h} onClick={() => setSec(i)}>
              <p className="body-xs text-tertiary">
                {r.kind === 'Slides' ? 'Slide' : 'Section'} {i + 1} of {r.sections.length}
              </p>
              <h2 className="heading-lg text-primary">{h}</h2>
              <p className="body-md text-primary">{body}</p>
            </section>
          ))}
        </div>

        <div className={s.resSide}>
          <Card>
            <LearnWithKai
              layout="grid"
              courseId={c.id}
              topicKey={topic}
              gate={gate}
              getSource={() => ({ text: r.sections[sec][1], src: `${r.kind === 'Slides' ? 'slide' : 'section'} ${sec + 1} · ${r.sections[sec][0]}` })}
              onAsk={(prefill) => gate(() => setTutor({ open: true, prefill }))}
              onPractice={() => navigate(`/student/courses/${c.id}/practice?topic=${topic}`)}
            />
          </Card>
          <Card>
            {planned ? (
              <div className={s.col} style={{ gap: 8 }}>
                <p className="body-sm text-primary">
                  <Icon name="check" size={14} className={s.okIcon} /> In your study plan · {dayLabel(planned.iso)}, {planned.time}
                </p>
                <Button size="sm" icon="calendar" to="/student/study-plan">
                  Open my study plan
                </Button>
              </div>
            ) : (
              <Button icon="calendar" onClick={addPlan}>
                Add to my study plan
              </Button>
            )}
            <div className={s.notes}>
              <label className="label-md text-primary" htmlFor="res-notes">
                My notes <span className="body-xs text-tertiary">private</span>
              </label>
              <TextArea id="res-notes" aria-label="My notes" rows={5} value={note} onChange={(e) => learn.setNote(key, e.target.value)} />
            </div>
            <Button icon="download" onClick={download}>
              Download original ({r.size})
            </Button>
            {done ? (
              <Button icon="check" onClick={() => learn.setCompleted(key, false)}>
                Completed · undo
              </Button>
            ) : (
              <Button
                variant="primary"
                icon="check"
                onClick={() => {
                  learn.setCompleted(key, true);
                  setToast({ msg: `${r.title} marked as completed`, undo: () => learn.setCompleted(key, false) });
                }}
              >
                Mark as completed
              </Button>
            )}
          </Card>
        </div>
      </div>
      <CourseTutor course={c} open={tutor.open} prefill={tutor.prefill} topicKey={topic} onClose={() => setTutor({ open: false })} />
      {dialog}
      {toast && <Toast tone="success" message={toast.msg} action={toast.undo ? { label: 'Undo', onClick: () => { toast.undo?.(); setToast(null); } } : undefined} onClose={closeToast} />}
    </div>
  );
}
