import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { BackLink, Dialog, EmptyState, PageHeader, Toast } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { findStudentCourse } from '@/data/student/courses.sample';
import { findQuiz } from '@/data/student/lms.sample';
import { lms, setAttemptLive, useLms } from './lmsStore';
import { quizKey, quizState } from './summary';
import s from './lms.module.css';

const L = ['A', 'B', 'C', 'D'];
const mmss = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

/**
 * Official quiz flow: Before you start (rules) → timed attempt (answers save as you go, timer keeps running if you
 * leave, auto-submit at zero) → confirm submit → Submitted (marks appear when faculty release them).
 * Ask KAI is paused while the attempt is live.
 */
export function QuizAttempt() {
  const { courseId, quizId } = useParams();
  const c = findStudentCourse(courseId);
  const q = findQuiz(c, quizId);
  usePageBreadcrumb(`My Courses / ${c?.title ?? 'Course'} / Quiz / ${q?.title.split(' · ')[0] ?? 'Quiz'}`);
  const key = c && q ? quizKey(c, q) : '';
  const attempt = useLms((st) => st.attempts[key]);
  const attempts = useLms((st) => st.attempts);
  const [i, setI] = useState(0);
  const [confirm, setConfirm] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const [now, setNow] = useState(Date.now());

  const live = !!attempt && !attempt.submittedAt;
  const total = (q?.mins ?? 0) * 60;
  const left = attempt ? Math.max(0, total - Math.floor((now - attempt.startedAt) / 1000)) : total;

  useEffect(() => {
    setAttemptLive(live);
    return () => setAttemptLive(false);
  }, [live]);
  useEffect(() => {
    if (!live) return;
    const t = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [live]);
  useEffect(() => {
    if (live && left === 0) {
      lms.submitAttempt(key);
      setToast('Time’s up. Your answers were submitted automatically.');
    }
  }, [live, left, key]);

  if (!c || !q) return <EmptyState icon="quiz" title="Quiz not found" action={<Button size="sm" to={`/student/courses/${courseId ?? ''}?tab=quiz`}>Back to quizzes</Button>} />;

  const state = quizState(c, q, attempts);
  const back = <BackLink to={`/student/courses/${c.id}?tab=quiz`}>{c.title} · Faculty Assessments</BackLink>;
  const subtitle = `${c.code} · Unit ${q.unit} · ${q.questions} questions · ${q.mins} min · ${q.weight}`;
  const qs = q.qs ?? [];
  const answered = attempt ? attempt.answers.filter((x) => x !== null).length : 0;

  if (state === 'submitted' || attempt?.submittedAt)
    return (
      <div className={`${s.stack} ${s.narrow}`}>
        {back}
        <PageHeader title={q.title} subtitle={subtitle} actions={<Badge tone="info">Submitted · awaiting release</Badge>} />
        <Card aria-labelledby="qa-sub">
          <h2 id="qa-sub" className="heading-sm text-primary">
            Submitted
          </h2>
          <p className="body-sm text-primary">
            Your attempt is submitted{attempt?.submittedAt ? ` with ${answered} of ${qs.length} answered` : ''}. Your mark and the correct answers appear when {c.facultyShort} releases results.
          </p>
          <div className={s.row}>
            <Button to={`/student/courses/${c.id}?tab=quiz`}>Back to quizzes</Button>
          </div>
        </Card>
        {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
      </div>
    );

  if (state !== 'open' || !qs.length)
    return (
      <div className={`${s.stack} ${s.narrow}`}>
        {back}
        <PageHeader title={q.title} subtitle={subtitle} />
        <EmptyState icon="clock" title={state === 'upcoming' ? q.availability : state === 'released' ? 'Results released' : 'This quiz is closed'} body={state === 'released' ? 'Open the review from the Quiz tab.' : 'There’s nothing to attempt right now.'} action={<Button size="sm" to={`/student/courses/${c.id}?tab=quiz`}>Back to quizzes</Button>} />
      </div>
    );

  if (!attempt)
    return (
      <div className={`${s.stack} ${s.narrow}`}>
        {back}
        <PageHeader kaiLine={false} title={q.title} subtitle={subtitle} />
        <Card aria-labelledby="qa-rules">
          <h2 id="qa-rules" className="heading-sm text-primary">
            Before you start
          </h2>
          <ul className={`body-sm text-primary ${s.rules}`}>
            <li>
              {q.questions} questions · {q.mins} minutes. The timer starts when you begin and keeps running if you leave.
            </li>
            <li>One attempt. Answers save as you go.</li>
            <li>When time ends, your answers are submitted automatically.</li>
            <li>Closes {q.closes ?? q.availability}. Results appear when your faculty releases them.</li>
            <li>Ask KAI is paused during the attempt. This is your own work.</li>
          </ul>
          <div className={s.row}>
            <Button variant="primary" onClick={() => { lms.startAttempt(key, qs.length); setNow(Date.now()); }}>
              Start attempt
            </Button>
          </div>
        </Card>
      </div>
    );

  const cur = qs[i];
  const pick = attempt.answers[i];
  return (
    <div className={s.stack}>
      {back}
      <PageHeader
        kaiLine={false}
        title={q.title}
        subtitle={subtitle}
        actions={
          <span className={`label-md ${s.timer} ${left < 120 ? s.timerLow : ''}`} role="timer" aria-live={left < 60 ? 'polite' : 'off'}>
            <Icon name="clock" size={14} />
            {mmss(left)} left
          </span>
        }
      />
      <div className={s.row}>
        <div className={s.qnav} role="tablist" aria-label="Questions">
          {qs.map((_, k) => (
            <button key={k} type="button" role="tab" aria-selected={k === i} aria-label={`Question ${k + 1}${attempt.answers[k] !== null ? ', answered' : ''}`} className={`${s.qbtn} ${attempt.answers[k] !== null ? s.qbtnAnswered : ''} ${k === i ? s.qbtnOn : ''}`} onClick={() => setI(k)}>
              {k + 1}
            </button>
          ))}
        </div>
        <span className={s.grow} />
        <span className="body-xs text-tertiary">
          {answered}/{qs.length} answered · saved
        </span>
      </div>
      <Card aria-label={`Question ${i + 1} of ${qs.length}`}>
        <p className="body-xs text-tertiary">
          Question {i + 1} of {qs.length}
        </p>
        <p className="heading-md text-primary">{cur.q}</p>
        <div className={s.opts} role="radiogroup" aria-label="Answer options">
          {cur.o.map((o, k) => (
            <button key={o} type="button" role="radio" aria-checked={pick === k} className={`body-sm ${s.opt} ${pick === k ? s.optOn : ''}`} onClick={() => lms.answer(key, i, k)}>
              <span className={s.radio} aria-hidden="true" />
              {L[k]}. {o}
            </button>
          ))}
        </div>
      </Card>
      <div className={s.row}>
        <Button size="sm" disabled={i === 0} onClick={() => setI(i - 1)}>
          Previous
        </Button>
        <Button size="sm" disabled={i === qs.length - 1} onClick={() => setI(i + 1)}>
          Next
        </Button>
        <span className={s.grow} />
        <Button variant="primary" onClick={() => setConfirm(true)}>
          Submit quiz
        </Button>
      </div>
      <div className={s.pausedNote} role="note">
        <Icon name="pause" size={16} />
        <p className="body-sm text-secondary">
          <strong className="text-primary">Ask KAI is paused during your exam.</strong> An official quiz attempt is in progress. Ask KAI reopens after you submit.
        </p>
      </div>
      <Dialog
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Submit quiz?"
        footer={
          <>
            <Button onClick={() => setConfirm(false)}>Keep answering</Button>
            <Button
              variant="primary"
              onClick={() => {
                lms.submitAttempt(key);
                setConfirm(false);
                setToast('Quiz submitted. Results appear when your faculty releases them.');
              }}
            >
              Submit
            </Button>
          </>
        }
      >
        <p className="body-sm text-primary">
          You’ve answered {answered} of {qs.length}. {answered < qs.length ? `${qs.length - answered} unanswered will score zero. ` : ''}You can’t change answers after submitting.
        </p>
      </Dialog>
      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </div>
  );
}
