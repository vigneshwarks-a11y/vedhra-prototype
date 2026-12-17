import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Dialog } from '@/components/controls';
import { AgentThread, AgentWorkspace, KaiMsg, KaiThinking, MeMsg } from '@/components/kai/AgentWorkspace';
import { Badge } from '@/components/primitives';
import type { StudentCourse } from '@/data/student/courses.sample';
import { findKnowledge, findSession, knowledge, sessionsFor, knowledgeByKey, tutorQuestions, type TopicKnowledge, type TutorQ } from '@/data/student/learn.sample';
import { logStudentUse } from '@/layout/askKai/kaiStatus';
import { lecturerDefault, setTutorMode, useTutorMode } from '@/layout/askKai/tutorMode';
import s from './learn.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/* ───────────── AI policy: shown before the first KAI request in a course ───────────── */

export function AiPolicyDialog({ open, onAccept, onDecline }: { open: boolean; onAccept: () => void; onDecline: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onDecline}
      title="Using AI in this course"
      description="Before your first AI request, here is how it works in Vedhra."
      width={520}
      footer={
        <>
          <Button onClick={onDecline}>Not now</Button>
          <Button variant="primary" onClick={onAccept}>
            I understand, continue
          </Button>
        </>
      }
    >
      <ul className={s.policyList}>
        <li className="body-sm text-primary">Answers come from this course’s sessions and materials. AI can still be wrong, so check what matters.</li>
        <li className="body-sm text-primary">AI help is for learning. It will not complete graded work for you.</li>
        <li className="body-sm text-primary">Vedhra records that you used AI, where and what kind, not your questions or the answers.</li>
        <li className="body-sm text-primary">You and your faculty can both see this record. Yours is under My progress.</li>
      </ul>
    </Dialog>
  );
}

/** Runs `fn` straight away. The per-course AI policy pop-up was removed (8 Dec 2026); `dialog` is kept for callers. */
export function usePolicyGate(_courseId: string) {
  const gate = useCallback((fn: () => void) => fn(), []);
  const dialog: ReactNode = null;
  return { gate, dialog, accepted: true };
}

/* ───────────── Course tutor ───────────── */

type Chip = { label: string; ask?: string; to?: string; run?: () => void };
type Quiz = { q: TutorQ; picked: number | null; checked: boolean };
type Msg = { id: number; who: 'me'; text: string } | { id: number; who: 'kai'; text: string; from?: string[]; chips?: Chip[]; quiz?: Quiz; tone?: 'refuse' | 'miss' };

const REFUSE = [
  /\b(write|do|solve|complete|finish|answer|code)\b[^.?!]{0,30}\b(my|the|this)\b[^.?!]{0,14}\b(assignment|homework|quiz|exam|test|lab|report)\b/i,
  /\bgive\b[^.?!]{0,10}\b(me|us)\b[^.?!]{0,10}\b(the )?(answers?|solutions?|code)\b/i,
];

let nextId = 1;
/** A guiding question for a topic (guide mode asks this before explaining) */
const guideQ = (k: TopicKnowledge) => `what problem ${/s$/.test(k.label) ? 'are' : 'is'} ${k.label} meant to solve, and what would go wrong without ${/s$/.test(k.label) ? 'them' : 'it'}?`;
const L = ['A', 'B', 'C', 'D'];

export function sessionLabel(courseId: string, id: string) {
  const x = findSession(courseId, id);
  if (!x) return id;
  return x.kind === 'Lab' ? x.title : `${x.kind} ${id.replace(/\D/g, '')} · ${x.title}`;
}

export function CourseTutor({
  course,
  open,
  onClose,
  prefill,
  topicKey,
}: {
  course: StudentCourse;
  open: boolean;
  onClose: () => void;
  /** Text placed in the box when opened (e.g. "About “…”: " from Learn with KAI). */
  prefill?: string;
  /** Topic of the page the tutor was opened from (session or resource). */
  topicKey?: string;
}) {
  const navigate = useNavigate();
  const isDs = course.id === 'cs-601';
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [lastKey, setLastKey] = useState<string | undefined>(topicKey);
  // Tutor mode: “guide” asks the student to try first; `awaiting` is the topic of the guiding question just asked
  const mode = useTutorMode(course.id);
  const [awaiting, setAwaiting] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => {
    if (!open) return;
    if (prefill !== undefined) setDraft(prefill);
    if (topicKey) setLastKey(topicKey);
    setMsgs((m) =>
      m.length
        ? m
        : [
            {
              id: nextId++,
              who: 'kai',
              text: `Hi Arjun. I’m your ${course.code} course tutor. I answer from this course’s sessions and materials and show where each answer came from. I won’t complete graded work for you, but I can explain, check your reasoning and quiz you.`,
            },
          ],
    );
    const t = window.setTimeout(() => inputRef.current?.focus(), 60);
    return () => window.clearTimeout(t);
  }, [open, prefill, topicKey, course.code]);
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [msgs, busy]);

  const fac = course.facultyShort;
  const fromChips = (ids?: string[]) =>
    ids && ids.length ? (
      <div className={s.fromRow}>
        <span className="caption-overline text-tertiary">From</span>
        {ids.map((id) => (
          <Link key={id} className={cx('label-sm', s.fromChip)} to={`/student/courses/${course.id}/sessions/${id}`} onClick={onClose}>
            <Icon name="video" size={12} />
            {sessionLabel(course.id, id)}
          </Link>
        ))}
      </div>
    ) : null;

  const quizFor = (key: string | undefined, hard?: boolean, not?: string): Quiz | null => {
    const pool = tutorQuestions.filter((q) => (!key || q.key === key) && q.q !== not);
    const pick = pool.find((q) => !!q.hard === !!hard) ?? pool[0] ?? tutorQuestions.find((q) => q.q !== not && !!q.hard === !!hard);
    return pick ? { q: pick, picked: null, checked: false } : null;
  };

  const compose = (q: string): Omit<Msg & { who: 'kai' }, 'id'> => {
    const low = q.toLowerCase();
    // The student's own attempt after a guiding question: build on it, then fill the gap
    if (awaiting && !/^(hint for|just explain|quiz me|explain|what|how|why|compare)\b/.test(low) && !REFUSE.some((r) => r.test(low))) {
      const k = knowledgeByKey(awaiting);
      setAwaiting(null);
      if (k) {
        const words = new Set(low.split(/\W+/).filter((w) => w.length > 3));
        const hits = k.simple.toLowerCase().split(/\W+/).filter((w) => w.length > 3 && words.has(w)).length;
        return {
          who: 'kai',
          text: `${hits >= 2 ? 'Good, you’ve got the core of it.' : hits === 1 ? 'You’re on the right track.' : 'Thanks for trying. Let’s build it up.'} Here’s the full picture:\n\n${k.explain}`,
          from: k.sessions.slice(0, 2),
          chips: [{ label: 'Check me with a question', ask: `Quiz me on ${k.label}` }],
        };
      }
    }
    if (REFUSE.some((r) => r.test(low))) {
      const k = findKnowledge(low) ?? knowledgeByKey(lastKey ?? '') ?? (isDs ? knowledge[0] : undefined);
      const where = k && isDs ? ` (it sits in ${sessionLabel(course.id, k.sessions[0])})` : '';
      return {
        who: 'kai',
        tone: 'refuse',
        text: `I can’t complete graded work for you. That’s set by ${fac}’s AI policy for this course. What I can do is explain the idea behind it${where}, check your reasoning, or give you a similar practice question. Which would help?`,
        from: k && isDs ? [k.sessions[0]] : [],
        chips: [
          { label: 'Explain the idea', ask: `Explain ${k?.label ?? 'the idea'} simply` },
          { label: 'Check my reasoning', ask: 'Here is my reasoning so far: ' },
          { label: 'Similar practice question', ask: `Quiz me on ${k?.label ?? course.title}` },
        ],
      };
    }
    if (/\b(due|deadlines?|upcoming|what.?s next|this week)\b/.test(low)) {
      return { who: 'kai', text: `Coming up in ${course.title}: ${course.comingUp.map((x) => `${x.title} (${x.meta})`).join('; ')}.`, chips: [{ label: 'Add to My Study Plan', to: '/student/study-plan' }] };
    }
    if (/quiz me|test me|practice question|similar practice/.test(low)) {
      if (!isDs) return { who: 'kai', text: `Question 1: from ${course.units.find((u) => u.status === 'progress')?.title ?? course.units[0].title}, what is the main idea in one sentence? Answer below and I’ll check it against ${fac}’s notes.` };
      const k = findKnowledge(low) ?? knowledgeByKey(lastKey ?? '') ?? knowledge[0];
      const qz = quizFor(k.key);
      if (k) setLastKey(k.key);
      return qz ? { who: 'kai', text: `Here’s one on ${k.label}. Pick an answer, then check it.`, quiz: qz, from: [qz.q.session] } : { who: 'kai', text: 'There are no practice questions for this topic yet.' };
    }
    if (/compare|difference|\bvs\.?\b|versus/.test(low) && isDs) {
      const hits = knowledge.filter((k) => k.re.test(low));
      const a = hits[0] ?? knowledgeByKey(lastKey ?? 'avl') ?? knowledge[0];
      const b = hits[1] ?? (a.key === 'btree' ? knowledgeByKey('avl') : a.key === 'avl' ? knowledgeByKey('btree') : knowledgeByKey('avl'))!;
      setLastKey(a.key);
      return {
        who: 'kai',
        text: `${a.label} vs ${b.label}:\n\n• ${a.label}: ${a.summary}\n• ${b.label}: ${b.summary}\n\nIn short: ${a.key === 'btree' || b.key === 'btree' ? 'AVL trees are binary and rebalance with rotations; B-trees are wide and rebalance by splitting, which suits disks.' : 'pick the one whose guarantees match the operation you need most.'}`,
        from: [...a.sessions.slice(0, 1), ...b.sessions.slice(0, 1)],
      };
    }
    const k: TopicKnowledge | undefined = isDs ? findKnowledge(low) ?? (/\b(this|it|that)\b/.test(low) && lastKey ? knowledgeByKey(lastKey) : undefined) : undefined;
    if (!isDs) {
      const m = course.materials[0];
      return {
        who: 'kai',
        text: `From ${m?.title ?? 'the course notes'}: ${fac} covers this in ${course.units.find((u) => u.status === 'progress')?.title ?? course.units[0].title}. The key idea and the class example are on the first pages. If that doesn’t answer it, ask ${fac} in the Q&A forum: I only answer from what the lecturer has published.`,
        chips: [{ label: `Ask ${fac} in the Q&A forum`, run: () => toForum(q) }],
      };
    }
    if (!k)
      return {
        who: 'kai',
        tone: 'miss',
        text: `I couldn’t find that in this course’s sessions or materials, so I’d rather not guess. You can ask ${fac} directly in the Q&A forum, or rephrase it using a term from the course, like “balance factor” or “B-tree split”.`,
        chips: [{ label: `Ask ${fac} in the Q&A forum`, run: () => toForum(q) }],
      };
    setLastKey(k.key);
    // Guide mode: ask the student to try first, unless they asked for an example/summary or to “just explain”
    if (mode === 'guide' && !/just explain|explain it now|full explanation|another example|example|instance|show me|summar|recap|key points/.test(low)) {
      setAwaiting(k.key);
      return {
        who: 'kai',
        text: `Let’s work it out together first. In your own words: ${guideQ(k)} Type what you think, even if you’re not sure. I’ll build on it.`,
        from: k.sessions.slice(0, 1),
        chips: [
          { label: 'Give me a hint', ask: `Hint for ${k.label}` },
          { label: 'Just explain it', ask: `Just explain ${k.label}` },
        ],
      };
    }
    if (/^hint for /.test(low)) return { who: 'kai', text: `Hint: ${k.simple.split(/(?<=[.!?])\s/)[0]} Now try again: ${guideQ(k)}`, from: k.sessions.slice(0, 1), chips: [{ label: 'Just explain it', ask: `Just explain ${k.label}` }] };
    if (/another example/.test(low)) return { who: 'kai', text: k.example2, from: k.sessions.slice(0, 1) };
    if (/example|instance|show me|walk me/.test(low)) return { who: 'kai', text: `Here is a concrete one:\n\n${k.example}`, from: k.sessions.slice(0, 1) };
    if (/simpl|easy|plain words|like i/.test(low)) return { who: 'kai', text: k.simple, from: k.sessions.slice(0, 1) };
    if (/summar|short version|recap|key points/.test(low)) return { who: 'kai', text: k.summary, from: k.sessions.slice(0, 1) };
    return { who: 'kai', text: k.explain, from: k.sessions.slice(0, 2) };
  };

  const toForum = (q: string) => {
    onClose();
    navigate(`/student/courses/${course.id}?tab=forum&ask=${encodeURIComponent(q.replace(/^About “[^”]*”:\s*/, '').trim() || q)}`);
  };

  const send = (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    setMsgs((m) => [...m, { id: nextId++, who: 'me', text: q }]);
    logStudentUse('Course tutor chat', `${course.code} · Course tutor`);
    setDraft('');
    setBusy(true);
    timer.current = window.setTimeout(() => {
      setMsgs((m) => [...m, { id: nextId++, ...compose(q) } as Msg]);
      setBusy(false);
    }, 650);
  };

  const updateQuiz = (id: number, patch: Partial<Quiz>) =>
    setMsgs((m) => m.map((x) => (x.id === id && x.who === 'kai' && x.quiz ? { ...x, quiz: { ...x.quiz, ...patch } } : x)));

  const nextQuiz = (prev: TutorQ, harder: boolean) => {
    const qz = quizFor(prev.key, harder, prev.q) ?? quizFor(undefined, harder, prev.q);
    if (!qz) return;
    setMsgs((m) => [...m, { id: nextId++, who: 'me', text: harder ? 'A harder one, please' : 'Another on the same idea' }, { id: nextId++, who: 'kai', text: harder ? 'Here’s a harder one.' : 'Try this one.', quiz: qz, from: [qz.q.session] }]);
  };

  const modeAsk = (mode: 'example' | 'simple' | 'summary' | 'compare') => {
    const k = knowledgeByKey(lastKey ?? '') ?? (isDs ? knowledge[0] : undefined);
    const topic = k?.label ?? course.title;
    send(mode === 'example' ? `Give me an example of ${topic}` : mode === 'simple' ? `Explain ${topic} simply` : mode === 'summary' ? `Summarise ${topic}` : `Compare ${topic} with a related topic`);
  };

  if (!open) return null;

  const tries = isDs ? ['Explain AVL rotations simply', 'What’s due this week?', 'Quiz me on Unit 4', 'Compare AVL trees and B-trees'] : [course.prompts[0], 'What’s due this week?', 'Quiz me on this unit'];

  const topic = knowledgeByKey(lastKey ?? '')?.label;
  const unitNow = course.units.find((u) => u.status === 'progress') ?? course.units[0];

  return (
    <AgentWorkspace
      title="Course tutor"
      context={`${course.code} ${course.title} · answers from ${fac}’s sessions and materials`}
      icon="sparkles"
      onExit={onClose}
      exitLabel="Close"
      badge={<Badge tone="ai">Learning help</Badge>}
      scrollKey={`${msgs.length}-${busy}`}
      composer={false}
      rail={{
        source: `${fac}’s published sessions, materials and practice bank`,
        tiles: [
          { value: sessionsFor(course.id).length || course.units.length, label: 'sessions' },
          { value: course.materials.length, label: 'materials' },
          { value: `${course.units.filter((u) => u.status === 'done').length} of ${course.units.length}`, label: 'units covered' },
          { value: isDs ? tutorQuestions.length : '—', label: 'practice questions' },
        ],
        scope: [
          { label: 'Course', value: `${course.code} · Section A` },
          { label: 'Current unit', value: unitNow.title },
          { label: 'Topic', value: topic },
        ],
        rulesTitle: 'The tutor will',
        rules: [
          { text: 'Answer only from this course’s sessions and materials', tag: 'Sources', tone: 'ai' },
          { text: 'Show the session each answer came from', tag: 'Citations', tone: 'info' },
          { text: 'Not complete graded work for you', tag: `${fac}’s AI policy`, tone: 'warning' },
          { text: 'Send you to the Q&A forum when the material doesn’t cover it', tag: 'No guessing', tone: 'neutral' },
        ],
        footnote: 'AI can be wrong, so check what matters. Vedhra records that you used the tutor, not your questions or the answers.',
      }}
      footer={
        <div className={s.col} style={{ gap: 8, width: '100%' }}>
          <div className={s.modes} role="radiogroup" aria-label="Tutor mode">
            <button type="button" role="radio" aria-checked={mode === 'guide'} className={cx('label-sm', s.modeChip, mode === 'guide' && s.modeChipOn)} onClick={() => setTutorMode(course.id, 'guide')} title="Asks you to try first, then explains">
              Guide me
            </button>
            <button type="button" role="radio" aria-checked={mode === 'explain'} className={cx('label-sm', s.modeChip, mode === 'explain' && s.modeChipOn)} onClick={() => { setTutorMode(course.id, 'explain'); setAwaiting(null); }} title="Explains straight away">
              Just explain
            </button>
            <span className="body-xs text-tertiary">{lecturerDefault(course.id) === 'guide' ? `${fac} suggests “Guide me” for this course` : 'You choose how the tutor answers'}</span>
          </div>
          <div className={s.modes} role="group" aria-label="Answer style">
            <button type="button" className={cx('label-sm', s.modeChip)} onClick={() => modeAsk('example')}>
              Example
            </button>
            <button type="button" className={cx('label-sm', s.modeChip)} onClick={() => modeAsk('simple')}>
              Simple
            </button>
            <button type="button" className={cx('label-sm', s.modeChip)} onClick={() => modeAsk('summary')}>
              Summarise
            </button>
            {isDs && (
              <button type="button" className={cx('label-sm', s.modeChip)} onClick={() => modeAsk('compare')}>
                Compare
              </button>
            )}
            <button type="button" className={cx('label-sm', s.modeChip)} onClick={() => send(`Quiz me on ${knowledgeByKey(lastKey ?? '')?.label ?? course.title}`)}>
              <Icon name="quiz" size={12} />
              Quiz me
            </button>
          </div>
          <form
            className={s.tutorComposer}
            onSubmit={(e) => {
              e.preventDefault();
              send(draft);
            }}
          >
            <Icon name="sparkles" size={16} />
            <input ref={inputRef} className="body-sm" aria-label={`Ask about ${course.title}`} placeholder={`Ask anything about ${course.title}, e.g. “explain AVL rotations with an example”`} value={draft} onChange={(e) => setDraft(e.target.value)} />
            <Button type="submit" size="sm" variant="ai" icon="send" disabled={!draft.trim() || busy}>
              Send
            </Button>
          </form>
        </div>
      }
    >
      <AgentThread label="Conversation with the course tutor">
        {msgs.map((m) =>
          m.who === 'me' ? (
            <MeMsg key={m.id}>{m.text}</MeMsg>
          ) : (
            <KaiMsg key={m.id} className={cx(m.tone === 'refuse' && s.kaiRefuse)}>
              <p className="body-md text-primary" style={{ whiteSpace: 'pre-line', margin: 0 }}>
                {m.text}
              </p>
              {m.quiz && <QuizCard quiz={m.quiz} onPick={(i) => updateQuiz(m.id, { picked: i })} onCheck={() => updateQuiz(m.id, { checked: true })} onNext={(h) => nextQuiz(m.quiz!.q, h)} />}
              {fromChips(m.from)}
              {m.chips && (
                <div className={s.chips}>
                  {m.chips.map((c) =>
                    c.to ? (
                      <Button key={c.label} size="sm" to={c.to}>
                        {c.label}
                      </Button>
                    ) : (
                      <Button
                        key={c.label}
                        size="sm"
                        onClick={() => {
                          if (c.run) c.run();
                          else if (c.ask && c.ask.endsWith(': ')) {
                            setDraft(c.ask);
                            inputRef.current?.focus();
                          } else if (c.ask) send(c.ask);
                        }}
                      >
                        {c.label}
                      </Button>
                    ),
                  )}
                </div>
              )}
              {m.id === msgs[0]?.id && msgs.length === 1 && (
                <div className={s.col} style={{ gap: 8, marginTop: 8 }}>
                  <span className="caption-overline text-tertiary">Try asking</span>
                  <div className={s.chips}>
                    {tries.map((q) => (
                      <button key={q} type="button" className={cx('label-sm', s.tryChip)} onClick={() => send(q)}>
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </KaiMsg>
          ),
        )}
        {busy && <KaiThinking label={`KAI is reading ${fac}’s material…`} />}
      </AgentThread>
    </AgentWorkspace>
  );
}

function QuizCard({ quiz, onPick, onCheck, onNext }: { quiz: Quiz; onPick: (i: number) => void; onCheck: () => void; onNext: (harder: boolean) => void }) {
  const { q, picked, checked } = quiz;
  const ok = picked === q.a;
  return (
    <div className={s.quizCard}>
      <p className="label-md text-primary">{q.q}</p>
      <div className={s.opts} role="radiogroup" aria-label="Answer options">
        {q.o.map((o, i) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={picked === i}
            disabled={checked}
            className={cx('body-sm', s.opt, picked === i && s.optOn, checked && i === q.a && s.optRight, checked && picked === i && i !== q.a && s.optWrong)}
            onClick={() => onPick(i)}
          >
            <span className="label-sm">{L[i]}</span>
            {o}
          </button>
        ))}
      </div>
      {!checked ? (
        <div>
          <Button size="sm" variant="ai" icon="check" disabled={picked === null} onClick={onCheck}>
            Check
          </Button>
        </div>
      ) : (
        <div className={s.verdict} role="status">
          <p className="body-sm text-primary">
            <strong>{ok ? 'Correct.' : 'Not quite.'}</strong> The answer is {L[q.a]}) {q.o[q.a]}. {q.ex}
          </p>
          <p className="body-sm text-secondary">{ok ? 'Want a harder one?' : 'Want to try another on the same idea?'}</p>
          <div className={s.chips}>
            {ok ? (
              <Button size="sm" variant="ai" onClick={() => onNext(true)}>
                Harder one
              </Button>
            ) : (
              <Button size="sm" variant="ai" onClick={() => onNext(false)}>
                Try another
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/** Small helper so pages can show "Course tutor" consistently. */
export function TutorButton({ onClick, children = 'Course tutor' }: { onClick: () => void; children?: ReactNode }) {
  return (
    <Button variant="ai" onClick={onClick}>
      {children}
    </Button>
  );
}
