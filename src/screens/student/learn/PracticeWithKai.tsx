import { useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, Progress } from '@/components/primitives';
import { Card, CardHeader } from '@/components/composites';
import { BackLink, EmptyState, PageHeader } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { findStudentCourse } from '@/data/student/courses.sample';
import { practiceBank, practiceTopics, quizReviews, topicStrengths, type PracticeQ, type PracticeRun } from '@/data/student/learn.sample';
import { usePolicyGate } from './CourseTutor';
import { PracticeSetupAgent, type PracticeSetup } from './PracticeSetupAgent';
import { learn, useLearn, uid } from './store';
import s from './learn.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const L = ['A', 'B', 'C', 'D'];
const topicLabel = (k: string) => practiceTopics.find((t) => t.key === k)?.label ?? 'All topics';
const qById = (id: string) => practiceBank.find((q) => q.id === id)!;

/** Concepts to strengthen: from the student's own answers only (released quiz review + KAI practice). */
export function conceptsFrom(history: PracticeRun[]) {
  const map = new Map<string, { topic: string; n: number; from: string[] }>();
  const add = (topic: string, from: string) => {
    const e = map.get(topic) ?? { topic, n: 0, from: [] };
    e.n += 1;
    if (!e.from.includes(from)) e.from.push(from);
    map.set(topic, e);
  };
  quizReviews.q3.filter((q) => q.got < q.of).forEach((q) => add(q.topic, 'Quiz 3'));
  history.forEach((r) =>
    r.answers.forEach((a) => {
      const q = qById(a.id);
      if (q && a.pick !== q.a) add(q.topic, `Practice ${r.when.replace(/^\w+ /, '')}`);
    }),
  );
  return [...map.values()].sort((a, b) => b.n - a.n);
}

/** Readiness for the end-sem, from the topic strength (KAI's reading, shown on My progress). */
const MIDSEM_UNITS = [3, 4];
export const readinessFor = (pct: number) =>
  pct >= 75 ? { label: 'Ready for end-sem', tone: 'success' as const } : pct >= 55 ? { label: 'Needs 1 more practice', tone: 'warning' as const } : { label: 'At risk', tone: 'danger' as const };

export function TopicStrengths({ onPractise, readiness = false }: { onPractise: (topic: string) => void; /** My progress: add end-sem readiness labels and the units the end-sem covers */ readiness?: boolean }) {
  const sorted = [...topicStrengths].sort((a, b) => a.pct - b.pct);
  const inMid = sorted.filter((t) => MIDSEM_UNITS.includes(t.unit));
  const ready = inMid.filter((t) => t.pct >= 75).length;
  return (
    <Card aria-labelledby="ts-h">
      <div className={s.cardHead}>
        <h2 id="ts-h" className="heading-sm text-primary">
          My topic strengths
        </h2>
        <span className="body-xs text-tertiary">From your graded quiz and assignment answers</span>
      </div>
      {readiness && (
        <p className={`body-xs text-secondary ${s.midNote}`}>
          <Icon name="sparkles" size={12} /> The end-sem on Wed 27 Jan covers Units {MIDSEM_UNITS.join(' and ')}: {inMid.map((t) => t.label).join(', ')}. {ready} of {inMid.length} {ready === 1 ? 'is' : 'are'} ready. KAI’s reading of your answers, not a prediction of your mark.
        </p>
      )}
      <ul className={s.bars}>
        {sorted.map((t) => {
          const r = readinessFor(t.pct);
          return (
            <li key={t.key} className={`${s.barRow} ${readiness ? s.barRowReady : ''}`}>
              <span className="body-sm text-primary">
                {t.label}
                {readiness && <span className="body-xs text-tertiary"> · Unit {t.unit}{MIDSEM_UNITS.includes(t.unit) ? ', in end-sem' : ''}</span>}
              </span>
              <Progress value={t.pct} tone={t.pct >= 70 ? 'success' : t.pct >= 50 ? 'warning' : 'danger'} label={`${t.label} strength`} />
              <span className="label-sm text-primary tabular">{t.pct}%</span>
              {readiness && <Badge tone={r.tone}>{r.label}</Badge>}
            </li>
          );
        })}
      </ul>
      <div className={s.needs}>
        <span className="body-xs text-secondary">
          Needs work: <strong>{sorted[0].label}</strong>
        </span>
        <Button size="sm" variant="ai" icon="quiz" onClick={() => onPractise(sorted[0].key)}>
          Practise this
        </Button>
      </div>
    </Card>
  );
}

export function ConceptsCard({ courseId, onPractise, reviewLabel = 'Review' }: { courseId: string; onPractise: (topic: string) => void; /** "Review session" on My KAI Practice, "Review" on Grades (reference wording) */ reviewLabel?: string }) {
  const history = useLearn((st) => st.practice);
  const list = useMemo(() => conceptsFrom(history.filter((h) => h.courseId === courseId)), [history, courseId]);
  return (
    <Card aria-labelledby="cs-h">
      <div className={s.cardHead}>
        <h2 id="cs-h" className="heading-sm text-ai">
          <Icon name="sparkles" size={14} /> Concepts to Strengthen
        </h2>
        <span className="body-xs text-tertiary">From your own answers only</span>
      </div>
      {list.length === 0 && <p className="body-sm text-secondary">Nothing to revisit. Every answer so far is right.</p>}
      <ul className={s.plainList}>
        {list.slice(0, 4).map((x) => {
          const t = practiceTopics.find((p) => p.key === x.topic);
          return (
            <li key={x.topic} className={s.conceptRow}>
              <span className={s.col}>
                <span className="label-md text-primary">{t?.label ?? x.topic}</span>
                <span className="body-xs text-tertiary">
                  {x.n} answer{x.n === 1 ? '' : 's'} to revisit · {x.from.join(', ')}
                </span>
              </span>
              {t && (
                <Button size="sm" to={`/student/courses/${courseId}/sessions/${t.session}`}>
                  {reviewLabel}
                </Button>
              )}
              <Button size="sm" variant="ai" icon="quiz" onClick={() => onPractise(x.topic)}>
                Practise
              </Button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

type View = { kind: 'setup' } | { kind: 'run'; qs: PracticeQ[]; i: number; picks: (number | null)[]; checked: boolean } | { kind: 'results'; run: PracticeRun };

/** Practice with KAI: setup with live match count, ungraded run, results with explanations, history. */
export function PracticeWithKai() {
  const { courseId } = useParams();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const c = findStudentCourse(courseId);
  usePageBreadcrumb(`My Courses / ${c?.title ?? 'Course'} / Practice with KAI`);
  useKaiLauncher({ context: 'About practice', suggestions: ['Which topic should I practise first?', 'Explain my last mistake'] });
  const initialTopic = params.get('topic') ?? 'all';
  const [topic, setTopic] = useState(practiceTopics.some((t) => t.key === initialTopic) ? initialTopic : undefined);
  const allHistory = useLearn((st) => st.practice);
  // ?run=<id> (Quiz › My KAI Practice › Results) opens that run's results
  const [view, setView] = useState<View>(() => {
    const run = allHistory.find((h) => h.id === params.get('run') && h.courseId === courseId);
    return run ? { kind: 'results', run } : { kind: 'setup' };
  });
  const history = useMemo(() => allHistory.filter((h) => h.courseId === courseId), [allHistory, courseId]);
  // Agent-mode setup opens straight away on arrival (unless a past run's results were asked for)
  const [agent, setAgent] = useState(view.kind === 'setup' && courseId === 'cs-601');
  const [runMeta, setRunMeta] = useState({ unit: 4, topic: 'all', diff: 'any' });
  const { gate, dialog } = usePolicyGate(courseId ?? '');

  if (!c) return <EmptyState icon="quiz" title="Course not found" />;
  if (c.id !== 'cs-601')
    return (
      <div className={s.page}>
        <BackLink to={`/student/courses/${c.id}?tab=quiz&view=practice`}>{c.title} · My KAI Practice</BackLink>
        <PageHeader title="Practice with KAI" subtitle={`${c.code} · self-practice`} actions={<Badge>Ungraded</Badge>} />
        <EmptyState
          icon="quiz"
          title={`${c.facultyShort} hasn’t published a practice question bank yet`}
          body="You can still make a practice quiz from the published notes."
          action={
            <Button variant="ai" to={`/student/courses/${c.id}?kai=quiz`}>
              Make a practice quiz
            </Button>
          }
        />
      </div>
    );

  const pickTopic = (k: string) => {
    const t = practiceTopics.find((p) => p.key === k);
    if (t) setTopic(k);
    setView({ kind: 'setup' });
    setAgent(true);
    setParams({ topic: k }, { replace: true });
    window.scrollTo({ top: 0 });
  };
  const start = (setup: PracticeSetup) =>
    gate(() => {
      setAgent(false);
      setRunMeta({ unit: setup.unit, topic: setup.topic, diff: setup.diff });
      setView({ kind: 'run', qs: setup.qs, i: 0, picks: setup.qs.map(() => null), checked: false });
    });

  const finish = (qs: PracticeQ[], picks: (number | null)[]) => {
    const answers = qs.map((q, i) => ({ id: q.id, pick: picks[i] ?? -1 }));
    const run: PracticeRun = { id: uid('ph'), courseId: c.id, when: 'Wed 2 Dec', unit: runMeta.unit, topic: runMeta.topic, diff: runMeta.diff, answers, n: qs.length, score: answers.filter((a) => qById(a.id).a === a.pick).length };
    learn.addPractice(run);
    setView({ kind: 'results', run });
  };

  const subtitle = view.kind === 'results' ? `${c.code} · Unit ${view.run.unit} · ${topicLabel(view.run.topic)} · ${view.run.when}` : `${c.code} · self-practice, never part of official grades`;

  return (
    <div className={s.page}>
      <BackLink to={`/student/courses/${c.id}?tab=quiz&view=practice`}>{c.title} · My KAI Practice</BackLink>
      <PageHeader title={view.kind === 'results' ? 'Practice results' : 'Practice with KAI'} subtitle={subtitle} actions={<Badge>Ungraded</Badge>} />

      <div className={s.columns}>
        <div className={s.left}>
          {view.kind === 'setup' && (
            <Card aria-labelledby="pr-setup">
              <h2 id="pr-setup" className="heading-sm text-primary">
                Set up a practice set with KAI
              </h2>
              <p className="body-sm text-secondary">
                KAI asks which unit and topics to practise, suggests the ones your answers say need work, and previews the set before you start. Questions come only from {c.facultyShort}’s published practice bank. Ungraded and never shared.
              </p>
              <div className={s.navRow}>
                <span className={s.grow} />
                <Button onClick={() => navigate(`/student/courses/${c.id}?tab=quiz&view=practice`)}>Back to My KAI Practice</Button>
                <Button variant="ai" onClick={() => setAgent(true)}>
                  Set up with KAI
                </Button>
              </div>
            </Card>
          )}

          {view.kind === 'run' && <Runner view={view} setView={setView} onFinish={finish} onQuit={() => setView({ kind: 'setup' })} />}

          {view.kind === 'results' && (
            <Card aria-label="Practice results">
              <div className={s.resultHead}>
                <span className="numeric-lg text-primary tabular">{Math.round((view.run.score / view.run.n) * 100)}%</span>
                <span className="body-sm text-secondary">
                  {view.run.score} of {view.run.n} correct · ungraded, kept in your practice history only
                </span>
                <span className={s.grow} />
                <Button onClick={() => { setView({ kind: 'setup' }); setAgent(true); }}>Practise again</Button>
                <Button variant="primary" onClick={() => navigate(`/student/courses/${c.id}?tab=grades`)}>
                  Done
                </Button>
              </div>
              <ol className={s.plainList}>
                {view.run.answers.map((a, i) => {
                  const q = qById(a.id);
                  const ok = a.pick === q.a;
                  return (
                    <li key={a.id} className={cx(s.reviewRow, ok ? s.rowOk : s.rowBad)}>
                      <p className="label-md text-primary">
                        {i + 1}. {q.q}
                      </p>
                      <p className="body-sm text-primary">
                        <Icon name={ok ? 'check' : 'close'} size={14} className={ok ? s.okIcon : s.badIcon} /> Your answer: {a.pick >= 0 ? q.o[a.pick] : 'skipped'} · Correct: {q.o[q.a]}
                      </p>
                      <p className="body-xs text-secondary">{q.ex}</p>
                    </li>
                  );
                })}
              </ol>
            </Card>
          )}

          <Card aria-labelledby="pr-hist">
            <CardHeader id="pr-hist" title={`Practice history · ${history.length}`} />
            <table className={s.table}>
              <thead>
                <tr>
                  <th className="caption-overline text-tertiary">When</th>
                  <th className="caption-overline text-tertiary">Topic</th>
                  <th className="caption-overline text-tertiary">Score</th>
                  <th>
                    <span className="visually-hidden">Open</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="body-sm text-primary">{h.when}</td>
                    <td className="body-sm text-primary">
                      Unit {h.unit} · {topicLabel(h.topic)}
                    </td>
                    <td className="body-sm text-primary tabular">
                      {h.score} / {h.n} <span className="body-xs text-tertiary">not counted</span>
                    </td>
                    <td>
                      <Button size="sm" onClick={() => setView({ kind: 'results', run: h })}>
                        View
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </div>
        <div className={s.right}>
          <ConceptsCard courseId={c.id} onPractise={pickTopic} reviewLabel="Review session" />
          <TopicStrengths onPractise={pickTopic} />
        </div>
      </div>
      <PracticeSetupAgent course={c} open={agent} onClose={() => setAgent(false)} history={history} initialTopic={topic} onStart={start} />
      {dialog}
    </div>
  );
}

function Runner({
  view,
  setView,
  onFinish,
  onQuit,
}: {
  view: Extract<View, { kind: 'run' }>;
  setView: (v: View) => void;
  onFinish: (qs: PracticeQ[], picks: (number | null)[]) => void;
  onQuit: () => void;
}) {
  const { qs, i, picks, checked } = view;
  const q = qs[i];
  const pick = picks[i];
  const last = i === qs.length - 1;
  return (
    <Card aria-label={`Question ${i + 1} of ${qs.length}`}>
      <div className={s.navRow}>
        <span className="label-sm text-secondary">
          Question {i + 1} of {qs.length}
        </span>
        <span className={s.grow} />
        <Badge>Ungraded</Badge>
      </div>
      <Progress value={((i + (checked ? 1 : 0)) / qs.length) * 100} label="Practice progress" />
      <p className="heading-md text-primary">{q.q}</p>
      <div className={s.opts} role="radiogroup" aria-label="Answer options">
        {q.o.map((o, k) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={pick === k}
            disabled={checked}
            className={cx('body-sm', s.opt, pick === k && s.optOn, checked && k === q.a && s.optRight, checked && pick === k && k !== q.a && s.optWrong)}
            onClick={() => setView({ ...view, picks: picks.map((p, j) => (j === i ? k : p)) })}
          >
            <span className="label-sm">{L[k]}</span>
            {o}
          </button>
        ))}
      </div>
      {checked && (
        <div className={s.verdict} role="status">
          <p className="body-sm text-primary">
            <strong>{pick === q.a ? 'Correct.' : 'Not quite.'}</strong> {q.ex}
          </p>
        </div>
      )}
      <div className={s.navRow}>
        <Button size="sm" onClick={onQuit}>
          Stop
        </Button>
        <span className={s.grow} />
        {!checked ? (
          <Button variant="primary" disabled={pick === null} onClick={() => setView({ ...view, checked: true })}>
            Check answer
          </Button>
        ) : last ? (
          <Button variant="primary" onClick={() => onFinish(qs, picks)}>
            See results
          </Button>
        ) : (
          <Button variant="primary" onClick={() => setView({ ...view, i: i + 1, checked: false })}>
            Next question
          </Button>
        )}
      </div>
    </Card>
  );
}
