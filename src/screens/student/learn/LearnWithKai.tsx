import { useState, type MouseEvent } from 'react';
import { Icon, type IconName } from '@/components/Icon';
import { Button } from '@/components/Button';
import { AgentThread, AgentWorkspace, KaiMsg, KaiThinking, MeMsg, useKaiPace } from '@/components/kai/AgentWorkspace';
import { findKnowledge, knowledgeByKey, type TopicKnowledge } from '@/data/student/learn.sample';
import { logStudentUse } from '@/layout/askKai/kaiStatus';
import s from './learn.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

export type LearnSource = { text: string; src: string };
type Action = 'sum' | 'simple' | 'ex';
type Again = 'simpler' | 'example' | 'hindi' | 'steps';
type Answer = { title: string; src: string; base: string[]; body: { kind: 'p' | 'ol' | 'hi'; lines: string[]; note?: string }; again?: Again; k?: TopicKnowledge; pending?: boolean };
const AGAIN: [Again, string][] = [
  ['simpler', 'Simpler'],
  ['example', 'Another example'],
  ['hindi', 'हिंदी में'],
  ['steps', 'Step by step'],
];

const TITLES: Record<Action, string> = { sum: 'Summarize', simple: 'Explain Simply', ex: 'Give an Example' };
const sentences = (t: string) => t.split(/(?<=[.!?])\s+/).map((x) => x.trim()).filter((x) => x.length > 3);

/** Text the student highlighted (more than 8 characters), anywhere on the page. */
export function selectedText() {
  const t = String(window.getSelection() ?? '').trim();
  return t.length > 8 ? t : '';
}

/**
 * Learn with KAI (session and resource views): Summarize · Explain simply · Give an example · Ask KAI ·
 * Practice this topic. Works on the highlighted text first, else what the page passes in `getSource`
 * (transcript at the current time, the current section, or the lecturer's session plan). The answer card
 * names its source and offers “Not clear? Ask again”.
 */
export function LearnWithKai({
  courseId,
  topicKey,
  getSource,
  gate,
  onAsk,
  onPractice,
  layout = 'bar',
}: {
  courseId: string;
  topicKey?: string;
  getSource: () => LearnSource | null;
  gate: (fn: () => void) => void;
  onAsk: (prefill: string) => void;
  onPractice: () => void;
  layout?: 'bar' | 'grid';
}) {
  /** The chat: each turn is what the student asked and KAI's answer. Opens as the KAI agent workspace. */
  const [turns, setTurns] = useState<{ me: string; ans: Answer }[]>([]);
  const [open, setOpen] = useState(false);
  const pace = useKaiPace(600);
  const ans = turns[turns.length - 1]?.ans ?? null;
  const say = (me: string, a: Answer, fresh = false) => {
    setOpen(true);
    setTurns((t) => [...(fresh ? [] : t), { me, ans: { ...a, pending: true } }]);
    pace.say(() => setTurns((t) => t.map((x, i) => (i === t.length - 1 ? { me, ans: a } : x))));
  };
  const setAns = (a: Answer, me: string, fresh = false) => say(me, a, fresh);
  const keep = (e: MouseEvent) => e.preventDefault(); // keep the text selection when a button is pressed

  const source = (): LearnSource | null => {
    const sel = selectedText();
    if (sel) return { text: sel, src: 'your selection' };
    return getSource();
  };
  const kFor = (text: string) => (courseId === 'cs-601' ? findKnowledge(text) ?? knowledgeByKey(topicKey ?? '') : undefined);

  const run = (a: Action) => {
    const src = source();
    gate(() => {
      if (!src) {
        setAns({ title: 'No source available', src: 'none', base: [], body: { kind: 'p', lines: ['There is no published text for this item yet, so KAI has nothing to work from.'] } }, TITLES[a], true);
        return;
      }
      logStudentUse(`Learn with KAI · ${TITLES[a]}`, `${courseId.toUpperCase()} · ${src.src}`);
      const sents = sentences(src.text);
      const k = kFor(src.text);
      let lines: string[] = [];
      let note: string | undefined;
      if (a === 'sum') lines = [sents.slice(0, 2).join(' ') || src.text];
      if (a === 'simple') {
        lines = [k ? k.simple : `In simple words: ${sents[0] ?? src.text}`];
        note = 'Explained simply by KAI from your course material. Check it against your notes.';
      }
      if (a === 'ex') {
        const e = sents.find((t) => /example|e\.g\.|for instance|insert \d|gives/i.test(t));
        lines = [e ?? k?.example ?? 'The source has no worked example for this part.'];
      }
      const quote = src.text.length > 80 ? `${src.text.slice(0, 80)}…` : src.text;
      setAns({ title: TITLES[a], src: src.src, base: lines, body: { kind: 'p', lines, note }, k }, `${TITLES[a]}: “${quote}”`, true);
    });
  };

  const again = (x: Again) => {
    if (!ans) return;
    const plain = ans.base.join(' ');
    const sent = sentences(plain);
    const k = ans.k ?? kFor(plain);
    let body: Answer['body'] = { kind: 'p', lines: [] };
    if (x === 'simpler') body = { kind: 'p', lines: [sent[0] ?? plain], note: `In one line: ${(sent[0] ?? plain).split(/[,;:]/)[0].replace(/\.$/, '')}.` };
    if (x === 'example') body = { kind: 'p', lines: [k ? (ans.base.includes(k.example) ? k.example2 : k.example) : 'Example: work the idea on a small input of five values, writing the state after each step.'] };
    if (x === 'hindi') body = { kind: 'hi', lines: [k?.hindi ?? 'इस विषय को एक छोटे उदाहरण पर चरण-दर-चरण हल करके देखें, फिर अपने नोट्स से मिलाएँ।'], note: 'Technical terms stay in English, as in class.' };
    if (x === 'steps') body = { kind: 'ol', lines: (sent.length > 1 ? sent : k ? sentences(k.explain) : [plain]).slice(0, 5) };
    setAns({ ...ans, body, again: x }, AGAIN.find(([id]) => id === x)?.[1] ?? 'Ask again');
  };

  const acts: { id: string; label: string; icon: IconName; onClick: () => void }[] = [
    { id: 'sum', label: 'Summarize', icon: 'file', onClick: () => run('sum') },
    { id: 'simple', label: 'Explain Simply', icon: 'idea', onClick: () => run('simple') },
    { id: 'ex', label: 'Give an Example', icon: 'layers', onClick: () => run('ex') },
    {
      id: 'ask',
      label: 'Ask KAI',
      icon: 'message',
      onClick: () => {
        const src = source();
        const t = src?.text ?? '';
        onAsk(t ? `About “${t.slice(0, 90)}${t.length > 90 ? '…' : ''}”: ` : '');
      },
    },
    { id: 'prac', label: 'Practice This Topic', icon: 'quiz', onClick: onPractice },
  ];

  return (
    <div className={s.learnWrap}>
      <div className={cx(s.learnBar, layout === 'grid' && s.learnGrid)} role="group" aria-label="Learn with KAI">
        <span className={cx('label-md text-ai', s.learnLabel)}>
          <Icon name="sparkles" size={14} />
          Learn with KAI
        </span>
        {acts.map((a) => (
          <button key={a.id} type="button" className={cx('label-sm', s.learnBtn)} onMouseDown={keep} onClick={a.onClick}>
            <Icon name={a.icon} size={14} />
            {a.label}
          </button>
        ))}
      </div>
      <AgentWorkspace
        open={open}
        title="Learn with KAI"
        context={ans ? `${courseId.toUpperCase()} · source: ${ans.src} · from this course’s material` : `${courseId.toUpperCase()} · from this course’s material`}
        onExit={() => setOpen(false)}
        exitLabel="Close"
        exitHint="Back to the page. Nothing is saved."
        width={720}
        scrollKey={`${turns.length}-${pace.thinking}`}
        rail={{
          title: 'What KAI is using',
          source: ans ? `Your ${ans.src}, from this course’s published material` : 'This course’s published material',
          rulesTitle: 'KAI will follow',
          rules: [
            { text: 'Answers only from this course’s material', tag: 'Source', tone: 'ai' },
            { text: 'Explains ideas. Never does graded work for you', tag: 'Policy', tone: 'neutral' },
          ],
          footnote: 'Check answers against your notes.',
        }}
        composer={{ placeholder: 'Ask the course tutor something else…', onSend: (t) => (setOpen(false), onAsk(t)), disabled: pace.thinking }}
      >
        <AgentThread label="Learn with KAI">
          {turns.map((t, i) => (
            <div key={i} style={{ display: 'contents' }}>
              <MeMsg>{t.me}</MeMsg>
              {!t.ans.pending && (
                <KaiMsg>
                  <p className="label-md text-primary">
                    {t.ans.title} <span className="body-xs text-tertiary">· source: {t.ans.src}</span>
                  </p>
                  {t.ans.body.kind === 'ol' ? (
                    <ol className={cx('body-sm text-primary', s.answerList)}>
                      {t.ans.body.lines.map((l) => (
                        <li key={l}>{l}</li>
                      ))}
                    </ol>
                  ) : (
                    t.ans.body.lines.map((l) => (
                      <p key={l} className="body-md text-primary" lang={t.ans.body.kind === 'hi' ? 'hi' : undefined}>
                        {l}
                      </p>
                    ))
                  )}
                  {t.ans.body.note && <p className="body-xs text-tertiary">{t.ans.body.note}</p>}
                </KaiMsg>
              )}
            </div>
          ))}
          {pace.thinking && <KaiThinking />}
          {!pace.thinking && ans && !ans.pending && (
            <div className={s.again} role="group" aria-label="Not clear? Ask again">
              {ans.base.length > 0 && <span className="body-xs text-secondary">Not clear? Ask again:</span>}
              {ans.base.length > 0 &&
                AGAIN.map(([id, label]) => (
                  <button key={id} type="button" className={cx('label-sm', s.againBtn)} onClick={() => again(id)}>
                    {label}
                  </button>
                ))}
              <Button size="sm" icon="quiz" onClick={() => (setOpen(false), onPractice())}>
                Practice this topic
              </Button>
            </div>
          )}
        </AgentThread>
      </AgentWorkspace>
    </div>
  );
}
