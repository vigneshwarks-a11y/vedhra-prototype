import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { TextArea } from '@/components/controls';
import { AgentNote, AgentResult, AgentStats, AgentSuccess, AgentWorkspace, AnswerChips, KaiBullets, KaiMsg } from '@/components/kai/AgentWorkspace';
import { logKaiAction, useKaiStatus } from '@/layout/askKai/kaiStatus';
import { COURSE, weakItems, type BankQuestion } from '@/data/questionBank.sample';
import { addToBank, newId, useBank } from './qbStore';
import { KaiLoader, useKaiSteps } from './parts';
import { InterviewThread, TopAnchor, bankRail, useInterview } from './qbAgent';
import s from './QuestionBank.module.css';

type Action = 'Reword' | 'Replace' | 'Keep';
const STEPS = ['Reading attempt data from Quiz 1 and Quiz 2', 'Drafting revisions for the items you chose', 'Keeping each item’s CO and Bloom level'];
const ACTIONS: Action[] = ['Reword', 'Replace', 'Keep'];
const ACTION_HINT: Record<Action, string> = { Reword: 'Same question, clearer stem or options', Replace: 'A new question on the same CO', Keep: 'No change' };

/**
 * Weak items after quizzes, in the full-screen KAI workspace. KAI states the attempt data, then goes through each
 * flagged item (facility, discrimination, its suggestion) and asks Reword / Replace / Keep. Revisions are drafted,
 * reviewed, and added as Awaiting approval; the originals stay in the quizzes.
 */
export function WeakItemsDialog({ open, onClose, onReview }: { open: boolean; onClose: () => void; onReview: () => void }) {
  const bank = useBank();
  const st = useKaiStatus();
  const iv = useInterview();
  const [actions, setActions] = useState<Record<string, Action>>(() => Object.fromEntries(weakItems.map((w) => [w.id, w.suggestion])));
  const [phase, setPhase] = useState<'chat' | 'working' | 'review' | 'added' | 'kept'>('chat');
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [count, setCount] = useState(0);
  const chosen = weakItems.filter((w) => actions[w.id] !== 'Keep');

  useEffect(() => {
    if (!open) return;
    iv.reset();
    setPhase('chat');
    setActions(Object.fromEntries(weakItems.map((w) => [w.id, w.suggestion])));
    iv.start(`item:${weakItems[0].id}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const answered = new Set(iv.log.filter((t) => t.k === 'me' && t.id).map((t) => (t as { id: string }).id));
  const step = useKaiSteps(STEPS, phase === 'working', () => setPhase('review'));

  const decide = (id: string, a: Action, said?: string) => {
    setActions((cur) => ({ ...cur, [id]: a }));
    const i = weakItems.findIndex((w) => w.id === id);
    const nextItem = weakItems[i + 1];
    iv.reply(said ?? `${a} ${id}`, () => iv.ask(nextItem ? `item:${nextItem.id}` : 'go'));
  };

  const draft = (said: string) => {
    if (!chosen.length || st.unavailable) return;
    setDrafts(Object.fromEntries(chosen.map((w) => [w.id, w.revised ?? ''])));
    iv.reply(said, () => setPhase('working'));
  };

  const add = () => {
    const items: BankQuestion[] = chosen.flatMap((w) => {
      const orig = bank.find((q) => q.id === w.id);
      if (!orig) return [];
      return [{ ...orig, id: newId(), text: drafts[w.id] ?? w.revised ?? orig.text, status: 'Awaiting approval' as const, usedIn: `Revision of ${w.id} (${w.usedIn})`, origin: 'revision' as const, variantOf: w.id }];
    });
    addToBank(items);
    setCount(items.length);
    logKaiAction(`Question bank · drafted ${items.length} revisions of weak items`, 'Quiz 1 and Quiz 2 attempt data · facility and discrimination');
    setPhase('added');
  };

  const back = () => {
    const at = iv.log.map((t) => t.k).lastIndexOf('me');
    if (at >= 0) iv.rewind(at);
    setPhase('chat');
  };

  const onType = (t: string) => {
    const low = t.toLowerCase();
    const open = iv.open ?? '';
    if (open.startsWith('item:')) {
      const id = open.slice(5);
      const a = /reword|rephrase|rewrite|clarif/.test(low) ? 'Reword' : /replace|new question|swap/.test(low) ? 'Replace' : /keep|leave|fine|no change/.test(low) ? 'Keep' : /your pick|suggest|agree|ok|yes/.test(low) ? weakItems.find((w) => w.id === id)!.suggestion : null;
      return a ? decide(id, a, t) : iv.notUnderstood(t, 'Tell me Reword, Replace or Keep for this question.');
    }
    if (open === 'go') {
      if (/draft|yes|go|start/.test(low)) return draft(t);
      return iv.notUnderstood(t, 'To change a decision, choose Change on it. Otherwise choose Draft revisions.');
    }
  };

  const render = (id: string, live: boolean) => {
    if (id.startsWith('item:')) {
      const w = weakItems.find((x) => x.id === id.slice(5))!;
      const orig = bank.find((q) => q.id === w.id);
      const easy = w.facility > 0.9;
      const hard = w.facility < 0.3;
      const weak = w.discrimination < 0.2;
      const n = weakItems.indexOf(w) + 1;
      return (
        <>
          <p className="body-md text-primary">
            <b>
              {n} of {weakItems.length} · {w.short}
            </b>{' '}
            <span className="body-xs text-tertiary">
              {w.id} · {w.usedIn}
            </span>
          </p>
          {orig && <p className="body-sm text-secondary">“{orig.text}”</p>}
          <AgentStats
            items={[
              { label: 'Facility (share correct)', value: w.facility.toFixed(2), tone: easy || hard ? 'warning' : 'success' },
              { label: 'Discrimination', value: w.discrimination.toFixed(2), tone: weak ? 'danger' : 'success' },
            ]}
          />
          <p className="body-sm text-primary">
            {(easy || hard) && <Badge tone="warning">{easy ? 'Too easy' : 'Too hard'}</Badge>} {weak && <Badge tone="danger">Weak discrimination</Badge>} {w.note}
          </p>
          <p className="body-md text-primary">
            <b>What should I do with it?</b>
          </p>
          {live && (
            <AnswerChips
              label={`Action for ${w.short}`}
              onPick={([v]) => decide(w.id, v as Action)}
              options={ACTIONS.map((a) => ({ value: a, label: a, hint: ACTION_HINT[a], kai: a === w.suggestion ? (a === 'Keep' ? 'It separates students well' : weak ? `Discrimination ${w.discrimination.toFixed(2)} is below 0.2` : 'Facility is out of range') : undefined }))}
              suggest={{ label: w.suggestion, onPick: () => decide(w.id, w.suggestion, `${w.suggestion} (KAI’s pick)`) }}
            />
          )}
        </>
      );
    }
    if (id === 'go')
      return (
        <>
          <p className="body-md text-primary">{chosen.length ? `I’ll draft ${chosen.length} ${chosen.length === 1 ? 'revision' : 'revisions'}:` : 'You chose to keep every item as it is.'}</p>
          <KaiBullets items={weakItems.map((w) => `${w.id} · ${w.short}: ${actions[w.id]}`)} />
          {live && st.unavailable && chosen.length > 0 && <AgentNote tone="warning">KAI is unavailable right now. You can still edit questions yourself in the bank.</AgentNote>}
          {live && (
            <AnswerChips
              label="Next step"
              onPick={([v]) => (v === 'draft' ? draft(`Draft ${chosen.length} ${chosen.length === 1 ? 'revision' : 'revisions'}`) : (iv.reply('Keep them all', () => setPhase('kept'))))}
              options={
                chosen.length
                  ? [{ value: 'draft', label: `Draft revisions for ${chosen.length} ${chosen.length === 1 ? 'question' : 'questions'}`, primary: true, disabled: st.unavailable }]
                  : [{ value: 'keep', label: 'Done · keep them all', primary: true }]
              }
            />
          )}
        </>
      );
    return null;
  };

  const intro = (
    <KaiMsg>
      <p className="body-md text-primary">
        I read the attempt data for <b>{COURSE.code}</b>:
      </p>
      <KaiBullets
        items={[
          'Quiz 1 and Quiz 2 · 8 students',
          `${weakItems.length} questions to look at, ${weakItems.filter((w) => w.suggestion !== 'Keep').length} I’d change`,
          'Facility is the share who got it right. Discrimination is how well it separates stronger and weaker students; below 0.2 is weak',
        ]}
      />
      <p className="body-xs text-secondary">I’ll go through them one at a time. Sample data.</p>
    </KaiMsg>
  );

  const rail = bankRail(bank, {
    tiles: [{ value: weakItems.length, label: 'items flagged from quizzes' }],
    scope: weakItems.map((w) => ({ label: `${w.id} · ${w.short}`, value: answered.has(`item:${w.id}`) ? actions[w.id] : undefined })),
    rules: [
      { tag: 'Attempt data', tone: 'info', text: 'Flags come only from Quiz 1 and Quiz 2 attempts (facility and discrimination)' },
      { tag: 'Same level', tone: 'success', text: 'Revisions keep each item’s CO and Bloom level; answers are re-checked' },
      { tag: 'Originals stay', tone: 'ai', text: 'Quizzes keep the original until you approve a revision' },
      { tag: 'Always', text: 'Nothing is added until you choose Add revisions for approval' },
    ],
    footnote: 'Nothing changes for students. Revisions wait as Awaiting approval.',
  });

  return (
    <AgentWorkspace
      open={open}
      title="Review weak questions with KAI"
      context={`${COURSE.code} ${COURSE.title} · after Quiz 1 and Quiz 2`}
      onExit={onClose}
      exitLabel="Close"
      exitHint="Nothing is added to the bank"
      steps={['Decide per item', 'Draft', 'Review & add']}
      current={phase === 'chat' ? 0 : phase === 'working' ? 1 : phase === 'review' ? 2 : 3}
      badge={phase === 'review' ? <Badge tone="ai">Ready for your OK</Badge> : undefined}
      rail={rail}
      composer={phase === 'chat' ? { placeholder: iv.open ? iv.open === 'go' ? 'Type “draft”, or change a decision above' : 'Or type “reword”, “replace” or “keep”' : 'KAI is thinking…', onSend: onType, disabled: iv.thinking || !iv.open } : false}
      scrollKey={phase === 'review' || phase === 'added' || phase === 'kept' ? undefined : `${iv.log.length}-${iv.thinking}-${phase}`}
      footer={
        phase === 'review' ? (
          <>
            <Button icon="chevron-left" onClick={back}>
              Back
            </Button>
            <span className={s.grow} />
            <Button variant="primary" onClick={add}>
              Add {chosen.length} revisions for approval
            </Button>
          </>
        ) : undefined
      }
    >
      {phase === 'added' || phase === 'kept' ? (
        <AgentSuccess
          title={phase === 'kept' ? 'No changes needed' : `${count} revised ${count === 1 ? 'question' : 'questions'} added as Awaiting approval`}
          actions={
            phase === 'kept' ? (
              <Button variant="primary" onClick={onClose}>
                Done
              </Button>
            ) : (
              <>
                <Button onClick={onClose}>Close</Button>
                <Button
                  variant="primary"
                  onClick={() => {
                    onReview();
                    onClose();
                  }}
                >
                  Review revisions in the bank
                </Button>
              </>
            )
          }
        >
          <p>{phase === 'kept' ? 'Every item stays in Quiz 1 and Quiz 2 as it is. Nothing was added to the bank.' : 'The originals stay in Quiz 1 and Quiz 2 until you approve a revision. Nothing has changed for students.'}</p>
        </AgentSuccess>
      ) : phase === 'review' ? (
        <>
          <TopAnchor />
          <AgentResult title={`${chosen.length} ${chosen.length === 1 ? 'revision' : 'revisions'} drafted`} meta="From Quiz 1 and Quiz 2 attempt data · edit any revision; it replaces nothing yet" actions={<Badge tone="ai">Draft · not in the bank</Badge>}>
          <ol className={s.cards}>
            {chosen.map((w) => {
              const orig = bank.find((q) => q.id === w.id);
              return (
                <li key={w.id} className={s.qCard}>
                  <p className="caption-overline text-tertiary">
                    {actions[w.id]} · {w.id} · {w.usedIn}
                  </p>
                  <p className="body-sm text-secondary">
                    <span className="label-sm text-primary">Before: </span>
                    {orig?.text}
                  </p>
                  <TextArea aria-label={`Revised ${w.id}`} rows={3} value={drafts[w.id] ?? ''} onChange={(e) => setDrafts((d) => ({ ...d, [w.id]: e.target.value }))} />
                  <p className="body-xs text-tertiary">
                    Keeps {orig?.co} · {orig?.bloom} · answer re-checked ✓
                  </p>
                </li>
              );
            })}
          </ol>
        </AgentResult>
        </>
      ) : (
        <InterviewThread
          intro={intro}
          iv={iv}
          render={render}
          canChange={phase === 'chat'}
          tail={
            phase === 'working' && (
              <KaiMsg>
                <KaiLoader title="KAI is drafting revisions" steps={STEPS} current={step} source="Source: Quiz 1 and Quiz 2 attempts · 8 students" />
              </KaiMsg>
            )
          }
        />
      )}
    </AgentWorkspace>
  );
}
