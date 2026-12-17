import { Fragment, useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import {
  AgentNote,
  AgentResult,
  AgentStats,
  AgentThread,
  AgentWorkspace,
  AnswerChips,
  KaiBullets,
  KaiMsg,
  KaiThinking,
  MeMsg,
  useKaiPace,
  type AgentOption,
} from '@/components/kai/AgentWorkspace';
import type { StudentCourse } from '@/data/student/courses.sample';
import { practiceBank, practiceTopics, topicStrengths, type Difficulty, type PracticeQ, type PracticeRun } from '@/data/student/learn.sample';
import { conceptsFrom } from './PracticeWithKai';

type StepId = 'unit' | 'topics' | 'diff' | 'count';
type Answers = { unit?: string; topics?: string[]; diff?: string; count?: string };
const STEPS: StepId[] = ['unit', 'topics', 'diff', 'count'];
const LABEL: Record<StepId, string> = { unit: 'Unit', topics: 'Topics', diff: 'Difficulty', count: 'Questions' };
const DIFF_LABEL: Record<string, string> = { any: 'Any difficulty', easy: 'Easy', medium: 'Medium', hard: 'Hard' };

export type PracticeSetup = { unit: number; topic: string; diff: string; qs: PracticeQ[] };

/**
 * Practice with KAI setup in the shared agent workspace (DESIGN §2.1): KAI says what it pulled (the lecturer's practice
 * bank, your strengths and the answers you missed), then asks one question at a time: unit, topics (multi-select with
 * ✦ KAI suggested pre-ticked and the reason), difficulty and size. It previews the set, and nothing starts until you
 * choose Start practice. Practice is ungraded and never shared.
 */
export function PracticeSetupAgent({
  course: c,
  open,
  onClose,
  history,
  initialTopic,
  onStart,
}: {
  course: StudentCourse;
  open: boolean;
  onClose: () => void;
  history: PracticeRun[];
  initialTopic?: string;
  onStart: (setup: PracticeSetup) => void;
}) {
  const pace = useKaiPace(650);
  const [answers, setAnswers] = useState<Answers>({});
  const [at, setAt] = useState<number>(-1);
  const [pending, setPending] = useState<string[]>([]);

  const concepts = useMemo(() => conceptsFrom(history), [history]);
  const seen = useMemo(() => new Set(history.flatMap((h) => h.answers.map((a) => a.id))), [history]);
  const weakest = [...topicStrengths].sort((a, b) => a.pct - b.pct)[0];
  const preset = practiceTopics.find((t) => t.key === initialTopic);
  const suggestUnit = String(preset?.unit ?? weakest.unit);
  const units = c.units.slice(0, 4).map((u, i) => ({ no: String(i + 1), title: u.title, n: practiceBank.filter((q) => q.unit === i + 1).length }));
  const strengthOf = (key: string) => topicStrengths.find((t) => t.key === key)?.pct;
  const missesOf = (key: string) => concepts.find((x) => x.topic === key)?.n ?? 0;

  const unit = answers.unit ?? suggestUnit;
  const unitTopics = practiceTopics.filter((t) => String(t.unit) === unit);
  const suggestTopics = (() => {
    if (preset && String(preset.unit) === unit) return [preset.key];
    const weak = unitTopics.filter((t) => (strengthOf(t.key) ?? 100) < 70 || missesOf(t.key) > 0).map((t) => t.key);
    return weak.length ? weak : unitTopics.map((t) => t.key);
  })();
  const topicWhy = (key: string) => {
    if (preset?.key === key) return 'You chose to practise this';
    const st = strengthOf(key);
    const miss = missesOf(key);
    if (miss) return `${miss} ${miss === 1 ? 'answer' : 'answers'} to revisit from your quizzes and practice`;
    if (st !== undefined && st < 70) return `Your strength here is ${st}%`;
    return 'Covers the whole unit';
  };
  const poolFor = (a: Answers, diff = a.diff ?? 'any') => practiceBank.filter((q) => String(q.unit) === (a.unit ?? suggestUnit) && (a.topics ?? suggestTopics).includes(q.topic) && (diff === 'any' || q.diff === diff));
  const suggestDiff = (() => {
    const base = poolFor(answers, 'any');
    return base.filter((q) => q.diff === 'medium').length >= 3 ? 'medium' : 'any';
  })();
  const pool = poolFor(answers);
  const want = Number(answers.count ?? 5);
  const qs = [...pool].sort((a, b) => Number(seen.has(a.id)) - Number(seen.has(b.id))).slice(0, want);
  const unseen = qs.filter((q) => !seen.has(q.id)).length;

  /** Typed messages and KAI's short replies for the open question (cleared when the question changes) */
  const [typed, setTyped] = useState<{ id: number; me: string; kai: string }[]>([]);
  useEffect(() => setTyped([]), [at]);

  // Fresh conversation each time it opens
  useEffect(() => {
    if (!open) return;
    setAnswers({});
    setPending([]);
    setAt(-1);
    pace.say(() => setAt(0), 600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const step: StepId | 'preview' | undefined = at >= STEPS.length ? 'preview' : STEPS[at];
  useEffect(() => {
    if (step === 'topics') setPending(suggestTopics);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step, answers.unit]);

  const answer = (id: StepId, vals: string[]) => {
    const next: Answers = { ...answers, [id]: id === 'topics' ? vals : vals[0] };
    if (id === 'unit' && answers.unit !== vals[0]) delete next.topics;
    setAnswers(next);
    setAt(-1);
    const nextIdx = STEPS.findIndex((st) => !next[st]);
    pace.say(() => setAt(nextIdx < 0 ? STEPS.length : nextIdx));
  };
  const change = (id: StepId) => {
    pace.cancel();
    setAt(STEPS.indexOf(id));
  };
  const shown = (id: StepId) => {
    const v = answers[id];
    if (!v) return '';
    if (id === 'unit') return `Unit ${v} · ${units.find((u) => u.no === v)?.title}`;
    if (id === 'topics') return (v as string[]).map((k) => practiceTopics.find((t) => t.key === k)?.label ?? k).join(', ');
    if (id === 'diff') return DIFF_LABEL[v as string];
    return `${v} questions`;
  };

  const ask = (id: StepId) => {
    if (id === 'unit')
      return (
        <KaiMsg key="q-unit">
          <p className="body-md text-primary">Which unit do you want to practise?</p>
          <AnswerChips
            label="Unit"
            layout="list"
            onPick={(v) => answer('unit', v)}
            options={units.map<AgentOption>((u) => ({
              value: u.no,
              label: `Unit ${u.no} · ${u.title}`,
              hint: `${u.n} questions in ${c.facultyShort}’s bank${u.no === suggestUnit ? ` · ${preset ? `you picked ${preset.label}` : `your weakest topic, ${weakest.label}, is ${weakest.pct}%`}` : ''}`,
              icon: 'book',
              badge: u.no === suggestUnit ? '✦ KAI suggested' : undefined,
            }))}
          />
        </KaiMsg>
      );
    if (id === 'topics')
      return (
        <KaiMsg key={`q-topics-${unit}`}>
          <p className="body-md text-primary">Which topics in Unit {unit}? I ticked the ones your answers say need work.</p>
          <p className="body-xs text-secondary">Change the ticks if you like, then choose Continue.</p>
          <AnswerChips
            label="Topics"
            multi
            doneLabel="Continue"
            value={pending}
            onToggle={(v) => setPending((p) => (p.includes(v) ? p.filter((x) => x !== v) : [...p, v]))}
            onPick={(v) => answer('topics', v)}
            options={unitTopics.map<AgentOption>((t) => ({
              value: t.key,
              label: t.label,
              hint: `${practiceBank.filter((q) => q.topic === t.key).length} questions${strengthOf(t.key) !== undefined ? ` · strength ${strengthOf(t.key)}%` : ''}`,
              kai: suggestTopics.includes(t.key) ? topicWhy(t.key) : undefined,
            }))}
          />
        </KaiMsg>
      );
    if (id === 'diff') {
      const base = poolFor(answers, 'any');
      return (
        <KaiMsg key="q-diff">
          <p className="body-md text-primary">How hard should the questions be?</p>
          <AnswerChips
            label="Difficulty"
            layout="list"
            onPick={(v) => answer('diff', v)}
            options={(['any', 'easy', 'medium', 'hard'] as const).map<AgentOption>((d) => {
              const n = d === 'any' ? base.length : base.filter((q) => q.diff === (d as Difficulty)).length;
              return {
                value: d,
                label: DIFF_LABEL[d],
                hint: `${n} ${n === 1 ? 'question matches' : 'questions match'}${d === suggestDiff ? (d === 'medium' ? ' · stretches you without guessing' : ' · the widest mix for these topics') : ''}`,
                icon: d === 'hard' ? 'flash' : d === 'easy' ? 'check' : 'target',
                disabled: n === 0,
                badge: d === suggestDiff ? '✦ KAI suggested' : undefined,
              };
            })}
          />
        </KaiMsg>
      );
    }
    const n = pool.length;
    return (
      <KaiMsg key="q-count">
        <p className="body-md text-primary">How many questions? {n} match so far.</p>
        <AnswerChips
          label="Questions"
          onPick={(v) => answer('count', v)}
          options={['3', '5', '10'].map<AgentOption>((v) => ({ value: v, label: `${v} questions`, hint: `about ${Number(v) * 2} min${Number(v) > n ? ` · only ${n} available` : ''}`, kai: v === '5' ? 'Enough to show a pattern' : undefined }))}
          suggest={{ label: '5 questions', onPick: () => answer('count', ['5']) }}
        />
      </KaiMsg>
    );
  };

  const ready = step === 'preview';
  const start = () => onStart({ unit: Number(unit), topic: (answers.topics ?? []).length === 1 ? answers.topics![0] : 'all', diff: answers.diff ?? 'any', qs });

  /** The composer: typing answers the open question, the same as clicking an option. */
  const reply = (me: string, kai: string) => setTyped((x) => [...x, { id: Date.now(), me, kai }]);
  const onType = (text: string) => {
    const t = text.trim();
    const low = t.toLowerCase();
    if (!t) return;
    if (step === 'unit') {
      const no = low.match(/\b([1-4])\b/)?.[1] ?? units.find((u) => low.includes(u.title.toLowerCase()))?.no;
      if (no) return answer('unit', [no]);
      return reply(t, `Which unit? Type a number from 1 to ${units.length}, or pick one above.`);
    }
    if (step === 'topics') {
      const hits = unitTopics.filter((x) => low.includes(x.label.toLowerCase()) || x.label.toLowerCase().split(/\W+/).some((w) => w.length > 3 && low.includes(w)));
      if (hits.length) return answer('topics', hits.map((x) => x.key));
      if (/^(ok|yes|continue|go|done|all|looks good)/.test(low)) return answer('topics', /all/.test(low) ? unitTopics.map((x) => x.key) : pending.length ? pending : suggestTopics);
      return reply(t, `Unit ${unit} has ${unitTopics.map((x) => x.label).join(', ')}. Name one, or type “continue” to use the ticked topics.`);
    }
    if (step === 'diff') {
      const d = (['easy', 'medium', 'hard'] as const).find((x) => low.includes(x)) ?? (/any|mix|all/.test(low) ? 'any' : undefined);
      if (d) return answer('diff', [d]);
      return reply(t, 'Easy, medium, hard, or a mix?');
    }
    if (step === 'count') {
      const n = low.match(/\d+/)?.[0];
      if (n) return answer('count', [String(Math.min(10, Math.max(1, Number(n))))]);
      return reply(t, 'How many questions? 3, 5 or 10 works well.');
    }
    if (ready) {
      if (/start|go|begin|yes/.test(low) && qs.length) return start();
      if (/change|edit|back/.test(low)) return change('topics');
      return reply(t, 'Type “start” to begin, or “change” to pick different topics.');
    }
  };
  const placeholder =
    step === 'unit' ? 'Type a unit, e.g. “Unit 3”' : step === 'topics' ? 'Name a topic, or type “continue”' : step === 'diff' ? 'Easy, medium, hard or a mix' : step === 'count' ? 'How many questions, e.g. 5' : ready ? 'Type “start”, or “change” to pick again' : 'KAI is thinking…';
  return (
    <AgentWorkspace
      open={open}
      title="Practice with KAI"
      context={`${c.code} ${c.title} · ungraded self-practice`}
      onExit={onClose}
      exitLabel="Close"
      steps={['Choose', 'Preview', 'Practise']}
      current={ready ? 1 : 0}
      badge={ready ? <Badge tone="ai">Ready when you are</Badge> : undefined}
      scrollKey={`${at}-${pace.thinking}-${typed.length}`}
      composer={{ placeholder, onSend: onType, disabled: pace.thinking || at < 0 }}
      rail={{
        source: `${c.facultyShort}’s published practice bank and your own answers`,
        tiles: [
          { value: practiceBank.length, label: 'questions in the bank' },
          { value: history.length, label: 'practice sessions' },
          { value: concepts.length, label: 'concepts to revisit' },
          { value: `${weakest.pct}%`, label: `weakest · ${weakest.label}` },
        ],
        scope: STEPS.map((id) => ({ label: LABEL[id], value: answers[id] ? shown(id) : undefined })),
        rulesTitle: 'KAI will follow',
        rules: [
          { tag: 'Always', text: `Only questions from ${c.facultyShort}’s practice bank` },
          { tag: 'Always', text: 'Questions you haven’t seen come first' },
          { tag: 'Always', text: 'Every answer is explained', tone: 'ai' },
          { tag: 'Never', text: 'Counted towards grades or shared', tone: 'success' },
        ],
        footnote: 'Practice stays in your practice history. Your lecturer and classmates don’t see it.',
      }}
      footer={
        ready ? (
          <>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p className="label-md text-primary">{qs.length ? `${qs.length} questions ready` : 'No questions match'}</p>
              <p className="body-xs text-secondary">Ungraded. You can stop at any time.</p>
            </div>
            <Button icon="edit" onClick={() => change('topics')}>
              Change
            </Button>
            <Button variant="primary" icon="play" disabled={!qs.length} onClick={start}>
              Start practice
            </Button>
          </>
        ) : undefined
      }
    >
      <AgentThread>
        <KaiMsg>
          <p className="body-md text-primary">I’ll set up an ungraded practice set from {c.facultyShort}’s question bank. Here’s what I pulled:</p>
          <KaiBullets
            items={[
              `${practiceBank.length} practice questions across ${units.length} units of ${c.title}`,
              `Your topic strengths: weakest is ${weakest.label} at ${weakest.pct}%`,
              concepts.length ? `${concepts.length} concepts to revisit from your own answers (${concepts.slice(0, 2).map((x) => practiceTopics.find((t) => t.key === x.topic)?.label ?? x.topic).join(', ')})` : 'No missed answers to revisit yet',
              `${history.length} practice ${history.length === 1 ? 'session' : 'sessions'} so far · ${seen.size} questions already seen`,
            ]}
          />
        </KaiMsg>

        {STEPS.map((id) =>
          answers[id] && step !== id ? (
            <Fragment key={id}>
              <KaiMsg tone="quiet">
                <p className="body-sm text-secondary">{id === 'unit' ? 'Which unit do you want to practise?' : id === 'topics' ? `Which topics in Unit ${unit}?` : id === 'diff' ? 'How hard should the questions be?' : 'How many questions?'}</p>
              </KaiMsg>
              <MeMsg onChange={() => change(id)} changeLabel={`Change ${LABEL[id]}`}>
                {shown(id)}
              </MeMsg>
            </Fragment>
          ) : null,
        )}

        {step && step !== 'preview' && ask(step)}

        {ready && (
          <KaiMsg>
            <p className="body-md text-primary">Here’s your practice set. Start when you’re ready.</p>
            <AgentResult title={`Unit ${unit} · ${shown('topics')}`} meta={`${DIFF_LABEL[answers.diff ?? 'any']} · ungraded`}>
              <AgentStats
                items={[
                  { label: 'Questions', value: qs.length, tone: 'brand' },
                  { label: 'Not seen before', value: unseen, tone: unseen ? 'success' : 'neutral' },
                  { label: 'About', value: `${qs.length * 2} min` },
                ]}
              />
              <ol className="body-sm text-primary" style={{ margin: 0, paddingLeft: 20, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {qs.map((q) => (
                  <li key={q.id}>
                    {practiceTopics.find((t) => t.key === q.topic)?.label} · {q.diff}
                    {seen.has(q.id) ? <span className="text-tertiary"> · seen before</span> : ''}
                  </li>
                ))}
              </ol>
            </AgentResult>
            {pool.length < want && <AgentNote tone="warning">Only {pool.length} questions match these choices, so the set has {pool.length}.</AgentNote>}
          </KaiMsg>
        )}

        {typed.map((m) => (
          <Fragment key={m.id}>
            <MeMsg>{m.me}</MeMsg>
            <KaiMsg>
              <p className="body-md text-primary">{m.kai}</p>
            </KaiMsg>
          </Fragment>
        ))}

        {pace.thinking && <KaiThinking />}
      </AgentThread>
    </AgentWorkspace>
  );
}
