import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { SelectField, TextArea } from '@/components/controls';
import { AgentNote, AgentResult, AgentStats, AgentSuccess, AgentWorkspace, AnswerChips, KaiBullets, KaiMsg } from '@/components/kai/AgentWorkspace';
import { logKaiAction, useKaiStatus } from '@/layout/askKai/kaiStatus';
import { BLOOMS, COURSE, DIFFICULTIES, OUTCOMES, TYPES, samplePaper, type BankQuestion, type Bloom, type CO, type Difficulty, type QType } from '@/data/questionBank.sample';
import { addToBank, nearDuplicate, newId, useBank } from './qbStore';
import { KaiLoader, cx, useKaiSteps } from './parts';
import { InterviewThread, TopAnchor, bankRail, useInterview } from './qbAgent';
import s from './QuestionBank.module.css';

type Item = {
  key: number;
  text: string;
  options?: string[];
  answer: number | string;
  co: CO;
  bloom: Bloom;
  difficulty: Difficulty;
  type: QType;
  marks: number;
  unit: number;
  topic: string;
  check: { ok: boolean; text: string };
  dup: ReturnType<typeof nearDuplicate>;
  keep: boolean;
};

const STEPS = ['Splitting the paper into questions', 'Suggesting CO, Bloom level, difficulty and type', 'Solving each question independently', 'Checking for near-duplicates in the bank'];
const OCR_STEPS = ['Reading the scan with OCR', 'Finding question numbers and marks'];

const has = (t: string, re: RegExp) => re.test(t.toLowerCase());

/** KAI's suggestions for one question from an old paper (sample heuristics). */
function suggest(raw: string, key: number): Omit<Item, 'dup' | 'keep'> {
  const marks = +(/\[(\d+)\s*marks?\]/i.exec(raw)?.[1] ?? 2);
  let text = raw.replace(/^\s*Q?\s*\d+[.)]\s*/i, '').replace(/\s*\[\d+\s*marks?\]\s*$/i, '').trim();
  let options: string[] | undefined;
  const opt = /\s*\(a\)\s*(.+?)\s*\(b\)\s*(.+?)\s*\(c\)\s*(.+?)\s*\(d\)\s*(.+)$/i.exec(text);
  if (opt) {
    options = [opt[1], opt[2], opt[3], opt[4]].map((o) => o.trim().replace(/^./, (c) => c.toUpperCase()));
    text = text.slice(0, opt.index).trim();
  }
  const co: CO = has(text, /eyewitness|loftus|false memor|leading question/) ? 'CO4' : has(text, /^design|design a/) ? 'CO5' : has(text, /working memory|articulatory|phonological|sketchpad|executive|buffer/) ? 'CO2' : has(text, /forget|decay|encod|retriev|long-term|episodic|semantic|interference/) ? 'CO3' : 'CO1';
  const bloom: Bloom = has(text, /^(design|propose|create)/) ? 'Create' : has(text, /^evaluate|assess/) ? 'Evaluate' : has(text, /^why|compare|analy/) ? 'Analyse' : has(text, /estimate|calculate|compute|apply/) ? 'Apply' : has(text, /^(explain|describe)/) ? 'Understand' : 'Remember';
  const type: QType = options ? 'MCQ' : has(text, /estimate|calculate|how many/) ? 'Numerical' : marks >= 5 ? 'Descriptive' : 'Short answer';
  const difficulty: Difficulty = marks >= 5 ? 'Hard' : marks >= 3 ? 'Medium' : 'Easy';
  const unit = co === 'CO1' ? (has(text, /attention|selection|filter|cocktail/) ? 2 : 1) : co === 'CO2' ? 3 : co === 'CO3' ? 4 : 5;
  const topic = has(text, /attention|selection/) ? 'Selective attention' : has(text, /iconic|echoic|letters/) ? 'Sensory memory' : has(text, /executive/) ? 'Central executive' : has(text, /articulatory/) ? 'Dual-task studies' : has(text, /forget|decay/) ? 'Retrieval and forgetting' : has(text, /loftus|eyewitness/) ? 'Eyewitness testimony' : 'General';
  let answer: number | string = '';
  let check = { ok: false, text: 'Check answer: no model answer in the paper. KAI drafted one for your review.' };
  if (options) {
    const k = options.findIndex((o) => /central executive/i.test(o));
    answer = k >= 0 ? k : 0;
    check = k >= 0 ? { ok: true, text: `Reference solution: (${'abcd'[k]}) ${options[k]} · solved independently ✓` } : { ok: false, text: 'Check answer: KAI could not solve this one with confidence.' };
  } else if (type === 'Numerical') {
    const m = /(\d+)\s*of\s*(\d+)\s*letters.*?(\d+)\s*[×x]\s*(\d+)/i.exec(text);
    if (m) {
      const v = Math.round((+m[1] / +m[2]) * +m[3] * +m[4]);
      answer = `${v} letters`;
      check = { ok: true, text: `Reference solution: ${v} letters (${m[1]} of ${m[2]} × ${+m[3] * +m[4]}) · re-computed ✓` };
    }
  }
  return { key, text, options, answer, co, bloom, difficulty, type, marks, unit, topic, check };
}

let keySeq = 1;

const SRC_LABEL = { sample: 'PSY-301 mid-sem 2025 paper', paste: 'Pasted text' } as const;

/**
 * Import paper with KAI, in the full-screen KAI workspace. KAI says what it checks against (bank size, duplicates),
 * asks where the paper is (sample, scan, paste), shows the text to check, extracts questions with suggested CO, Bloom,
 * difficulty and type, and adds nothing until you approve.
 */
export function ImportDialog({ open, onClose, onReview }: { open: boolean; onClose: () => void; onReview: () => void }) {
  const bank = useBank();
  const st = useKaiStatus();
  const iv = useInterview();
  const [src, setSrc] = useState('');
  const [srcLabel, setSrcLabel] = useState('');
  const [phase, setPhase] = useState<'chat' | 'reading' | 'working' | 'review' | 'added'>('chat');
  const [items, setItems] = useState<Item[]>([]);
  const [err, setErr] = useState('');
  const [fileNote, setFileNote] = useState('');
  const [result, setResult] = useState({ approved: 0, check: 0 });
  const fileRef = useRef<HTMLInputElement>(null);
  const srcId = useId();

  useEffect(() => {
    if (!open) return;
    iv.reset();
    setPhase('chat');
    setItems([]);
    setErr('');
    setFileNote('');
    setSrc('');
    setSrcLabel('');
    iv.start('source');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const split = (text: string) =>
    text
      .split(/\n(?=\s*Q?\s*\d+[.)]\s)/i)
      .map((x) => x.trim())
      .filter(Boolean);

  const extract = () => {
    const parts = split(src);
    if (!parts.length) {
      setErr('Paste the questions from an old paper (one per numbered line), or use the sample paper.');
      return;
    }
    setErr('');
    setItems(
      parts.map((p) => {
        const it = suggest(p, keySeq++);
        const dup = nearDuplicate(it.text, bank);
        return { ...it, dup, keep: !dup };
      }),
    );
    iv.reply(`Extract ${parts.length} ${parts.length === 1 ? 'question' : 'questions'}`, () => setPhase('working'));
  };

  // Extracted → KAI asks which questions to add (multi-select, non-duplicates pre-ticked), then the review
  const step = useKaiSteps(STEPS, phase === 'working', () => {
    setPhase('chat');
    iv.ask('pick');
  });
  const ocrStep = useKaiSteps(OCR_STEPS, phase === 'reading', () => {
    setSrc(samplePaper);
    setPhase('chat');
    iv.ask('check');
  });

  const update = (key: number, patch: Partial<Item>) => setItems((all) => all.map((x) => (x.key === key ? { ...x, ...patch } : x)));
  const kept = items.filter((x) => x.keep);
  const dups = items.filter((x) => x.dup).length;

  const add = () => {
    const rows: BankQuestion[] = kept.map((x) => ({
      id: newId(),
      text: x.text,
      unit: x.unit,
      co: x.co,
      bloom: x.bloom,
      difficulty: x.difficulty,
      type: x.type,
      marks: x.marks,
      topic: x.topic,
      status: x.check.ok ? 'Approved' : 'Draft · check answer',
      options: x.options,
      answer: x.answer || 'Model answer drafted by KAI · needs your review',
      why: x.check.ok ? 'Reference solution checked on import.' : 'Imported from a past paper.',
      usedIn: 'Mid-sem 2025',
      origin: 'imported',
    }));
    addToBank(rows);
    const approved = rows.filter((r) => r.status === 'Approved').length;
    setResult({ approved, check: rows.length - approved });
    logKaiAction(`Question bank · imported ${rows.length} questions from a past paper`, 'Import paper with KAI · reference-solution check');
    setPhase('added');
  };

  /* ── Answers ── */
  const pickSample = (said?: string) => {
    setSrc(samplePaper);
    setSrcLabel(SRC_LABEL.sample);
    iv.reply(said ?? 'Use the PSY-301 mid-sem 2025 paper', () => iv.ask('check'));
  };
  const pickPaste = (said?: string, text?: string) => {
    setSrc(text ?? '');
    setSrcLabel(SRC_LABEL.paste);
    iv.reply(said ?? 'I’ll paste it', () => iv.ask('check'));
  };
  const onFile = (name: string) => {
    setFileNote(`Scan: ${name}`);
    setSrcLabel(`Scan · ${name}`);
    iv.reply(`Upload ${name}`, () => setPhase('reading'));
  };
  const backToCheck = () => {
    const at = iv.log.map((t) => t.k).lastIndexOf('me');
    if (at >= 0) iv.rewind(at);
    setPhase('chat');
  };

  const onType = (t: string) => {
    const low = t.toLowerCase();
    if (iv.open === 'source') {
      if (/\bq?\s*1[.)]/i.test(t) || /\[\d+\s*marks?\]/i.test(t)) return pickPaste(t.length > 60 ? `${t.slice(0, 60)}…` : t, t.replace(/\s+(?=Q\s*\d+[.)])/gi, '\n'));
      if (/sample|mid.?sem|2025/.test(low)) return pickSample(t);
      if (/upload|scan|pdf|file/.test(low)) return fileRef.current?.click();
      if (/paste|type/.test(low)) return pickPaste(t);
      return iv.notUnderstood(t, 'Pick the sample paper, upload a scan, or paste the questions. You can also paste them straight into the box below.');
    }
    if (iv.open === 'pick') {
      if (/\ball\b|every/.test(low)) {
        setItems((all) => all.map((x) => ({ ...x, keep: true })));
        return iv.reply(t, () => setPhase('review'));
      }
      const nums = [...low.matchAll(/\d+/g)].map((m) => +m[0]);
      if (nums.length) {
        setItems((all) => all.map((x, i) => ({ ...x, keep: nums.includes(i + 1) })));
        return iv.reply(t, () => setPhase('review'));
      }
      if (/continue|yes|ok|those/.test(low) && kept.length) return iv.reply(t, () => setPhase('review'));
      return iv.notUnderstood(t, 'Tick the questions above, or type their numbers, e.g. “1, 3 and 5”.');
    }
    if (iv.open === 'check') {
      if (/extract|yes|go|start|ok/.test(low)) return extract();
      if (/\bq?\s*\d+[.)]/i.test(t)) {
        setSrc((cur) => (cur ? `${cur}\n` : '') + t.replace(/\s+(?=Q\s*\d+[.)])/gi, '\n'));
        return;
      }
      return iv.notUnderstood(t, 'Edit the text in the box above, then choose Extract questions.');
    }
  };

  const found = split(src).length;
  const render = (id: string, live: boolean) => {
    if (id === 'source')
      return (
        <>
          <p className="body-md text-primary">
            <b>Where’s the paper?</b> Scanned PDFs are read with OCR first, and you check the text before I extract anything.
          </p>
          {live && (
            <AnswerChips
              label="Paper source"
              onPick={([v]) => (v === 'sample' ? pickSample() : v === 'upload' ? fileRef.current?.click() : pickPaste())}
              options={[
                { value: 'sample', label: 'Use the PSY-301 mid-sem 2025 paper', hint: 'Sample paper · 7 questions', kai: 'Last year’s mid-sem for this course' },
                { value: 'upload', label: 'Upload scanned paper (PDF)', hint: 'Read with OCR' },
                { value: 'paste', label: 'Paste the questions', hint: 'One per numbered line' },
              ]}
            />
          )}
        </>
      );
    if (id === 'check')
      return (
        <>
          <p className="body-md text-primary">
            {fileNote && srcLabel.startsWith('Scan') ? (
              <>
                I read <b>{fileNote.replace('Scan: ', '')}</b> with OCR. <b>Check the text</b>, fix anything I misread, then I’ll extract.
              </>
            ) : src ? (
              <>
                Here’s the paper. <b>Check the text</b>, then I’ll split it into questions.
              </>
            ) : (
              <>
                <b>Paste the questions</b> from the old paper, one per numbered line with marks in brackets.
              </>
            )}
          </p>
          <label className={s.field} htmlFor={srcId}>
            <span className="label-sm text-secondary">Question paper text</span>
            <TextArea
              id={srcId}
              aria-label="Old question paper"
              rows={8}
              value={src}
              readOnly={!live}
              onChange={(e) => (setSrc(e.target.value), setErr(''))}
              placeholder={'Q1. Define iconic memory. [2 marks]\nQ2. Explain early and late selection. [3 marks]'}
            />
          </label>
          {err && (
            <p className="body-sm text-danger" role="alert">
              {err}
            </p>
          )}
          {live && (
            <AnswerChips
              label="Extract"
              onPick={() => extract()}
              options={[{ value: 'go', label: found ? `Extract ${found} ${found === 1 ? 'question' : 'questions'}` : 'Extract questions', primary: true, disabled: st.unavailable }]}
            />
          )}
          {live && st.unavailable && <AgentNote tone="warning">KAI is unavailable right now. You can still add questions to the bank yourself.</AgentNote>}
        </>
      );
    if (id === 'pick')
      return (
        <>
          <p className="body-md text-primary">
            I found <b>{items.length} questions</b>. <b>Which should I add?</b> I ticked the ones that aren’t already in the bank; possible duplicates are left unticked.
          </p>
          {live ? (
            <AnswerChips
              label="Questions to add"
              multi
              value={kept.map((x) => String(x.key))}
              onToggle={(v) => setItems((all) => all.map((x) => (String(x.key) === v ? { ...x, keep: !x.keep } : x)))}
              onPick={(vals) => iv.reply(vals.length === items.length ? `All ${vals.length} questions` : `${vals.length} of ${items.length} questions`, () => setPhase('review'))}
              doneLabel="Continue"
              options={items.map((x, i) => ({
                value: String(x.key),
                label: `Q${i + 1} · ${x.text.length > 70 ? `${x.text.slice(0, 70)}…` : x.text}`,
                hint: `${x.co} · ${x.bloom} · ${x.type} · ${x.marks} ${x.marks === 1 ? 'mark' : 'marks'}${x.dup ? ` · possible duplicate of ${x.dup.id} (${x.dup.pct}%)` : ''}`,
                kai: x.dup ? undefined : x.check.ok ? 'Not in the bank · reference solution checked' : 'Not in the bank yet',
              }))}
            />
          ) : null}
        </>
      );
    return null;
  };

  const intro = (
    <KaiMsg>
      <p className="body-md text-primary">
        I’ll turn an old <b>{COURSE.code}</b> paper into bank questions. Here’s what I check against:
      </p>
      <KaiBullets
        items={[
          `${bank.length} questions already in the bank, for near-duplicates`,
          `${OUTCOMES.length} course outcomes and ${BLOOMS.length} Bloom levels to suggest tags`,
          'I solve each question myself: a checked reference solution means it can go in as Approved',
        ]}
      />
    </KaiMsg>
  );

  const reviewView = (
    <AgentResult
      title={`${items.length} questions found`}
      meta={`From ${srcLabel || 'the paper you added'} · checked against ${bank.length} bank questions`}
      actions={<Badge tone="ai">Suggested by KAI</Badge>}
    >
      <AgentStats
        items={[
          { label: 'Questions', value: items.length, tone: 'brand' },
          { label: 'Reference solution checked', value: items.filter((x) => x.check.ok).length, tone: 'success' },
          { label: 'Check answer', value: items.filter((x) => !x.check.ok).length, tone: 'warning' },
          { label: 'Possible duplicates', value: dups, tone: dups ? 'warning' : 'success' },
        ]}
      />
      <AgentNote>Review each one; possible duplicates of bank questions are unticked. Change any suggested tag before adding.</AgentNote>
      <ol className={s.cards}>
        {items.map((x, i) => (
          <li key={x.key} className={cx(s.qCard, !x.keep && s.qCardOff)}>
            <div className={s.qHead}>
              <Checkbox aria-label={`Keep question ${i + 1}`} checked={x.keep} onChange={(e) => update(x.key, { keep: e.target.checked })} />
              <input className={cx('body-sm', s.textInput, s.grow)} value={x.text} aria-label={`Question ${i + 1}`} onChange={(e) => update(x.key, { text: e.target.value })} />
            </div>
            <div className={s.suggestRow}>
              <SelectField size="sm" label={`Question ${i + 1} course outcome`} value={x.co} onChange={(v) => update(x.key, { co: v as CO })} options={OUTCOMES.map((o) => ({ value: o.id, label: o.id }))} />
              <SelectField size="sm" label={`Question ${i + 1} Bloom level`} value={x.bloom} onChange={(v) => update(x.key, { bloom: v as Bloom })} options={BLOOMS.map((o) => ({ value: o, label: o }))} />
              <SelectField size="sm" label={`Question ${i + 1} difficulty`} value={x.difficulty} onChange={(v) => update(x.key, { difficulty: v as Difficulty })} options={DIFFICULTIES.map((o) => ({ value: o, label: o }))} />
              <SelectField size="sm" label={`Question ${i + 1} type`} value={x.type} onChange={(v) => update(x.key, { type: v as QType })} options={TYPES.map((o) => ({ value: o, label: o }))} />
              <span className="body-xs text-secondary">
                {x.marks} {x.marks === 1 ? 'mark' : 'marks'} · suggested by KAI
              </span>
            </div>
            <p className={cx('body-xs', x.check.ok ? 'text-success' : 'text-warning')}>{x.check.text}</p>
            {x.dup && (
              <p className={cx('body-xs', s.dup)} role="note">
                <Icon name="alert" size={14} /> Possible duplicate ({x.dup.pct}% overlap) of {x.dup.id}: “{x.dup.text.slice(0, 90)}”
              </p>
            )}
          </li>
        ))}
      </ol>
    </AgentResult>
  );

  const rail = bankRail(bank, {
    scope: [
      { label: 'Paper', value: srcLabel || undefined },
      { label: 'Questions found', value: items.length ? String(items.length) : undefined },
      { label: 'Selected to add', value: items.length ? String(kept.length) : undefined },
      { label: 'Possible duplicates', value: items.length ? (dups ? `${dups} unticked` : 'None') : undefined },
    ],
    rules: [
      { tag: 'Duplicates', tone: 'warning', text: 'Questions 50% or more like a bank question are unticked' },
      { tag: 'Answer check', tone: 'ai', text: 'Only questions with a checked reference solution go in as Approved; the rest need you to check the answer' },
      { tag: 'Your call', tone: 'info', text: 'CO, Bloom, difficulty and type are suggestions you can change' },
      { tag: 'Always', text: 'Nothing is added until you choose Approve and add' },
    ],
    footnote: 'Your paper is only used for this import. KAI doesn’t keep it or use it to train models.',
  });

  return (
    <AgentWorkspace
      open={open}
      title="Import paper with KAI"
      context={`${COURSE.code} ${COURSE.title} · question bank`}
      onExit={onClose}
      exitLabel="Close"
      exitHint="Nothing is added to the bank"
      steps={['Add the paper', 'Extract', 'Review & add']}
      current={items.length && phase === 'chat' && iv.log.some((t) => t.k === 'q' && t.id === 'pick') ? 2 : phase === 'chat' || phase === 'reading' ? 0 : phase === 'working' ? 1 : phase === 'review' ? 2 : 3}
      badge={phase === 'review' ? <Badge tone="ai">Ready for your OK</Badge> : undefined}
      rail={rail}
      width={phase === 'review' ? 920 : 820}
      composer={phase === 'chat' ? { placeholder: iv.open ? iv.open === 'source' ? 'Or paste the questions here, e.g. “Q1. Define iconic memory. [2 marks]”' : iv.open === 'pick' ? 'Or type question numbers, e.g. “1, 6 and 7”, or “all”' : 'Add a question, or type “extract”' : 'KAI is thinking…', onSend: onType, disabled: iv.thinking || !iv.open } : false}
      scrollKey={phase === 'review' || phase === 'added' ? undefined : `${iv.log.length}-${iv.thinking}-${phase}`}
      footer={
        phase === 'review' ? (
          <>
            <Button icon="chevron-left" onClick={backToCheck}>
              Back
            </Button>
            <span className={cx('body-sm text-secondary', s.footNote)}>{kept.length} selected</span>
            <Button variant="primary" disabled={!kept.length} onClick={add}>
              Approve and add to bank
            </Button>
          </>
        ) : undefined
      }
    >
      <input
        ref={fileRef}
        type="file"
        accept=".pdf,image/*"
        hidden
        tabIndex={-1}
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (f) onFile(f.name);
        }}
      />
      {phase === 'added' ? (
        <AgentSuccess
          title={`${result.approved + result.check} questions added from the past paper`}
          actions={
            <>
              <Button onClick={onClose}>Close</Button>
              <Button
                variant="primary"
                onClick={() => {
                  onReview();
                  onClose();
                }}
              >
                See them in the bank
              </Button>
            </>
          }
        >
          <p>
            {result.approved} approved with a checked reference solution{result.check ? `; ${result.check} need you to check the model answer` : ''}. Duplicates you unticked were not added.
          </p>
        </AgentSuccess>
      ) : phase === 'review' ? (
        <>
          <TopAnchor />
          {reviewView}
        </>
      ) : (
        <InterviewThread
          intro={intro}
          iv={iv}
          render={render}
          canChange={phase === 'chat'}
          tail={
            (phase === 'reading' || phase === 'working') && (
              <KaiMsg>
                {phase === 'reading' ? (
                  <KaiLoader title="KAI is reading the scan" steps={OCR_STEPS} current={ocrStep} source={fileNote} />
                ) : (
                  <KaiLoader title="KAI is extracting questions" steps={STEPS} current={step} source={`Source: ${srcLabel || 'the paper you added'} · ${COURSE.code} bank for duplicates`} />
                )}
              </KaiMsg>
            )
          }
        />
      )}
    </AgentWorkspace>
  );
}
