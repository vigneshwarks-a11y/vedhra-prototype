import { useRef, useState, type ReactNode } from 'react';
import { AnswerRecorder, fillerCount } from './AnswerRecorder';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { AgentResult, AgentSuccess, AgentThread, AgentWorkspace, KaiMsg, MeMsg, useKaiPace } from '@/components/kai/AgentWorkspace';
import { Chip, cx, guideStyles as gs } from '@/components/kai/guide/GuidePieces';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { logStudentUse } from '@/layout/askKai/kaiStatus';
import { mockCompanies, questionsFor, type MockQ } from '@/data/student/mockInterview.sample';
import { learn } from '@/screens/student/learn/store';

type Phase = 'setup' | 'interview' | 'done';
type Turn = { id: number } & ({ kind: 'me'; text: string } | { kind: 'kai'; node: ReactNode });
type Graded = { q: MockQ; answer: string; covered: string[]; missing: string[]; words: number; structure: boolean; example: boolean; secs?: number; fillers: number };
type SetupQ = { id: 'company' | 'round' | 'mode' | 'length' | 'feedback'; step: string; ask: string; options: { id: string; label: string; hint?: string }[] };

const SETUP: SetupQ[] = [
  { id: 'company', step: 'Company', ask: 'Which interview are you practising for?', options: mockCompanies.map((c) => ({ id: c.id, label: c.label, hint: c.hint })) },
  {
    id: 'round',
    step: 'Round',
    ask: 'What kind of questions?',
    options: [
      { id: 'technical', label: 'Technical', hint: 'Data structures, design, how the web works' },
      { id: 'hr', label: 'HR', hint: 'About you, why this company, teamwork' },
      { id: 'mixed', label: 'A mix of both', hint: 'Like a real first round' },
    ],
  },
  {
    id: 'mode',
    step: 'Answer by',
    ask: 'How do you want to answer?',
    options: [
      { id: 'speak', label: 'Speak my answers', hint: 'Closest to the real round · KAI also checks pace and filler words' },
      { id: 'video', label: 'Video: camera and voice', hint: 'See yourself as the interviewer would · video stays on this device' },
      { id: 'type', label: 'Type my answers', hint: 'Quiet place or no microphone' },
    ],
  },
  {
    id: 'length',
    step: 'Length',
    ask: 'How long do you have?',
    options: [
      { id: '3', label: '3 questions', hint: 'About 15 minutes' },
      { id: '5', label: '5 questions', hint: 'About 25 minutes' },
    ],
  },
  {
    id: 'feedback',
    step: 'Feedback',
    ask: 'When do you want feedback?',
    options: [
      { id: 'each', label: 'After each answer', hint: 'Learn as you go' },
      { id: 'end', label: 'Only at the end', hint: 'More like the real thing' },
    ],
  },
];

/** Score one typed answer against the points a good answer covers */
function grade(q: MockQ, answer: string, secs?: number): Graded {
  const l = answer.toLowerCase();
  const covered = q.points.filter((p) => p.re.test(l)).map((p) => p.label);
  const missing = q.points.filter((p) => !p.re.test(l)).map((p) => p.label);
  return {
    q,
    answer,
    covered,
    missing,
    words: answer.trim().split(/\s+/).filter(Boolean).length,
    structure: /\b(first|then|next|because|so|finally|after that|which means)\b/.test(l),
    example: /\b(for example|for instance|in my|when i|e\.g\.|like when|project|internship)\b/.test(l),
    secs,
    fillers: fillerCount(l),
  };
}
const outOf5 = (x: number) => Math.max(1, Math.min(5, Math.round(x * 5)));
const wpmOf = (g: Graded) => (g.secs ? Math.round(g.words / (g.secs / 60)) : 0);
/** 1 inside 120–160 wpm, falling off either side */
const paceScore = (w: number) => (w >= 120 && w <= 160 ? 1 : w < 120 ? Math.max(0.2, w / 120) : Math.max(0.2, 1 - (w - 160) / 100));
const quote = (s: string) => {
  const w = s.trim().split(/\s+/);
  return w.length > 18 ? `${w.slice(0, 18).join(' ')}…` : s.trim();
};
const fixFor = (label: string) =>
  ({
    Content: 'Before answering, list the 3 or 4 points you will cover, then go through them in order.',
    Depth: 'Add one “why” after each point: why it works, or what it costs.',
    Structure: 'Signpost: “First…, then…, so…”. For stories, use situation, what you did, result.',
    Examples: 'Tie each answer to something you built: the payments app or your Razorpay work.',
    Delivery: 'Pause instead of “um”, and slow down to about 140 words a minute.',
  })[label] ?? '';

/**
 * AI mock interview (/student/placements/mock-interview). KAI asks what to practise (company, round, length, when
 * to give feedback), then asks the questions one at a time. The student types each answer; KAI checks it against
 * the points a good answer covers (from past rounds and the placement office) and ends with a scorecard and what to
 * practise next. Practice feedback only: it never predicts the real result.
 */
export function MockInterview() {
  usePageBreadcrumb('Placements / Mock interview with KAI');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const pace = useKaiPace(700);
  const idRef = useRef(1);
  const pre = mockCompanies.find((c) => c.id === params.get('company'));
  const [ans, setAns] = useState<Record<SetupQ['id'], string>>({ company: pre?.id ?? 'goldman', round: pre?.round ?? 'technical', mode: 'speak', length: '3', feedback: 'each' });
  const [si, setSi] = useState(0);
  const [phase, setPhase] = useState<Phase>('setup');
  const [qs, setQs] = useState<MockQ[]>([]);
  const [qi, setQi] = useState(0);
  const [graded, setGraded] = useState<Graded[]>([]);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [planned, setPlanned] = useState(false);
  const push = (t: Omit<Turn, 'id'> & Record<string, unknown>) => setTurns((v) => [...v, { ...(t as Turn), id: idRef.current++ }]);
  const company = mockCompanies.find((c) => c.id === ans.company)!;
  const labelOf = (q: SetupQ) => q.options.find((o) => o.id === ans[q.id])?.label ?? '';

  const askQ = (list: MockQ[], i: number) =>
    push({
      kind: 'kai',
      node: (
        <>
          <p className="caption-overline text-tertiary">
            Question {i + 1} of {list.length}
            {list[i].behavioural ? ' · tell it as a short story: situation, what you did, result' : ''}
          </p>
          <p className="body-md text-primary">{list[i].q}</p>
        </>
      ),
    });

  const nextSetup = () => {
    if (si + 1 < SETUP.length) return setSi(si + 1);
    const list = questionsFor(ans.company, ans.round as 'technical' | 'hr' | 'mixed', Number(ans.length));
    setQs(list);
    setQi(0);
    setPhase('interview');
    logStudentUse('Mock interview', 'Placements');
    pace.say(() => {
      push({ kind: 'kai', node: <p className="body-md text-primary">Let’s start. Answer in your own words, as you would out loud. There’s no time limit here; in the real round aim for 1 to 2 minutes each.</p> });
      askQ(list, 0);
    });
  };

  const onAnswer = (text: string, secs?: number) => {
    const a = text.trim();
    if (!a || phase !== 'interview') return;
    push({ kind: 'me', text: a });
    const g = grade(qs[qi], a, secs);
    const all = [...graded, g];
    setGraded(all);
    pace.say(() => {
      if (ans.feedback === 'each')
        push({
          kind: 'kai',
          node: (
            <>
              <p className="body-md text-primary">
                {g.covered.length === g.q.points.length ? 'Strong answer.' : g.covered.length >= g.q.points.length / 2 ? 'Good start.' : 'Let’s build this one up.'}
                {g.covered.length > 0 && ` You covered ${g.covered.join(', ')}.`}
                {g.missing.length > 0 && ` Add ${g.missing.join(', ')}.`}
                {g.words < 30 ? ' It was short; say a little more about why.' : ''}
                {g.secs ? ` ${Math.round(g.secs)} seconds, ${wpmOf(g)} words a minute${g.fillers ? `, ${g.fillers} filler ${g.fillers === 1 ? 'word' : 'words'}` : ''}.` : ''}
              </p>
            </>
          ),
        });
      if (qi + 1 < qs.length) {
        setQi(qi + 1);
        askQ(qs, qi + 1);
      } else {
        setPhase('done');
      }
    });
  };

  // Scorecard
  const avg = (f: (g: Graded) => number) => (graded.length ? graded.reduce((n, g) => n + f(g), 0) / graded.length : 0);
  const spoken = graded.filter((g) => g.secs);
  const spokenMins = spoken.reduce((n, g) => n + (g.secs ?? 0), 0) / 60;
  const avgWpm = spoken.length ? Math.round(spoken.reduce((n, g) => n + g.words, 0) / Math.max(spokenMins, 0.1)) : 0;
  const fillersPerMin = spoken.length ? spoken.reduce((n, g) => n + g.fillers, 0) / Math.max(spokenMins, 0.1) : 0;
  const scores = [
    { label: 'Content', v: outOf5(avg((g) => g.covered.length / g.q.points.length)), why: 'the points a good answer covers' },
    { label: 'Depth', v: outOf5(avg((g) => Math.min(1, g.words / 70))), why: 'enough detail, not one-liners' },
    { label: 'Structure', v: outOf5(avg((g) => (g.structure ? 1 : 0.4))), why: 'first, then, because, so' },
    { label: 'Examples', v: outOf5(avg((g) => (g.example ? 1 : 0.3))), why: 'something you actually did' },
    ...(spoken.length
      ? [
          {
            label: 'Delivery',
            v: outOf5((spoken.reduce((n, g) => n + paceScore(wpmOf(g)), 0) / spoken.length) * 0.6 + Math.max(0, 1 - fillersPerMin / 8) * 0.4),
            why: `${avgWpm} words a minute (aim for 120 to 160) · ${fillersPerMin.toFixed(1)} filler words a minute`,
          },
        ]
      : []),
  ];
  const overall = scores.length ? scores.reduce((n, x) => n + x.v, 0) / scores.length : 0;
  const band = overall >= 4 ? { label: 'Strong practice round', tone: 'success' as const } : overall >= 3 ? { label: 'Nearly there', tone: 'info' as const } : { label: 'Needs more practice', tone: 'warning' as const };
  const strongest = [...scores].sort((a, b) => b.v - a.v)[0];
  const weakestSkill = [...scores].sort((a, b) => a.v - b.v)[0];
  const weakest = [...graded].sort((a, b) => a.covered.length / a.q.points.length - b.covered.length / b.q.points.length)[0];
  const addPractice = () => {
    if (!weakest) return;
    learn.addTasks([{ id: `mock-${Date.now()}`, title: `Interview practice: ${weakest.missing[0] ?? 'answer structure'}`, iso: '2026-12-03', time: '18:00', mins: 30, kind: 'other', kai: true }]);
    setPlanned(true);
  };

  const steps = [...SETUP.map((q) => q.step), 'Interview', 'Scorecard'];
  const current = phase === 'setup' ? si : phase === 'interview' ? SETUP.length : SETUP.length + 1;
  const stepValues = [...SETUP.map((q, i) => (phase !== 'setup' || i < si ? labelOf(q) : undefined)), phase === 'interview' ? `${qi + 1} of ${qs.length}` : phase === 'done' ? `${qs.length} answered` : undefined, phase === 'done' ? 'Ready' : undefined];

  return (
    <AgentWorkspace
      variant="page"
      title="Mock interview with KAI"
      context="Arjun R · B.Tech CS Semester 6 · questions from past rounds and the placement office’s notes"
      onExit={() => navigate('/student/placements?tab=interviews')}
      exitLabel="Placements"
      exitHint="Back to Placements"
      steps={steps}
      current={current}
      stepValues={stepValues}
      railActions={
        phase === 'done' ? (
          <Button variant="primary" className={gs.full} to="/student/placements?tab=interviews">
            Back to Placements
          </Button>
        ) : undefined
      }
      rail={{
        source: 'Questions from past rounds (placement archive) and the placement office’s notes',
        tiles: [
          { label: 'Questions', value: phase === 'setup' ? '—' : String(qs.length) },
          { label: 'Answered', value: String(graded.length) },
        ],
        rulesTitle: 'KAI follows',
        rules: [
          { text: 'Practice feedback only; it doesn’t predict the real result', tag: 'Honest', tone: 'warning' },
          { text: 'Your answers stay private; nothing goes to recruiters', tag: 'Privacy', tone: 'neutral' },
          { text: 'Checks your answer against what past rounds looked for', tag: 'Grounded', tone: 'ai' },
        ],
      }}
      composer={{
        placeholder: phase === 'interview' ? (ans.mode === 'type' ? 'Type your answer as you would say it…' : 'Or type your answer here instead…') : phase === 'setup' ? 'Pick above, or tell me what you want to practise' : 'Ask about your answers, or type “again” to retry',
        onSend: (t) => (phase === 'interview' ? onAnswer(t) : /again|retry|restart/i.test(t) ? window.location.reload() : undefined),
        disabled: pace.thinking || phase === 'setup',
      }}
      scrollKey={`${turns.length}-${phase}-${si}-${qi}-${pace.thinking}`}
    >
      <AgentThread>
        <KaiMsg>
          <p className="body-md text-primary">Let’s practise an interview. I’ll ask a few questions one at a time, you answer in your own words, and I’ll tell you what was strong and what to add.</p>
        </KaiMsg>
        {SETUP.slice(0, si + 1).map((q, i) => {
          const live = phase === 'setup' && i === si;
          return (
            <div key={q.id} style={{ display: 'contents' }}>
              <KaiMsg>
                <p className="body-md text-primary">{q.ask}</p>
                <div className={gs.chips} role="group" aria-label={q.step}>
                  {q.options.map((o) => (
                    <Chip key={o.id} toggle on={ans[q.id] === o.id} label={o.label} reason={o.hint} disabled={!live} onClick={() => setAns((a) => ({ ...a, [q.id]: o.id, ...(q.id === 'company' ? { round: mockCompanies.find((c) => c.id === o.id)?.round ?? a.round } : {}) }))} />
                  ))}
                </div>
                {live && (
                  <div className={gs.actions}>
                    <Button variant="primary" onClick={nextSetup}>
                      {si + 1 < SETUP.length ? 'Continue' : 'Start the interview'}
                    </Button>
                  </div>
                )}
              </KaiMsg>
              {(phase !== 'setup' || i < si) && <MeMsg>{labelOf(q)}</MeMsg>}
            </div>
          );
        })}
        {turns.map((x) => (x.kind === 'me' ? <MeMsg key={x.id}>{x.text}</MeMsg> : <KaiMsg key={x.id}>{x.node}</KaiMsg>))}
        {phase === 'interview' && !pace.thinking && (
          <KaiMsg>
            {ans.mode === 'type' ? (
              <p className="body-xs text-tertiary">Type your answer in the box below and press Enter.</p>
            ) : (
              <AnswerRecorder key={qi} video={ans.mode === 'video'} onDone={(text, secs) => onAnswer(text, secs)} />
            )}
          </KaiMsg>
        )}
        {phase === 'done' && (
          <>
            <KaiMsg>
              <p className="body-md text-primary">
                Here’s your scorecard for {company.label}. {weakest && weakest.missing.length ? `The biggest gain is in “${weakest.q.q}”: add ${weakest.missing.join(', ')}.` : 'You covered the key points well.'}
              </p>
              <AgentResult title="Evaluation" meta={<Badge tone={band.tone}>{band.label}</Badge>}>
                <ul className="body-sm text-primary" style={{ margin: 0, paddingLeft: 18, display: 'grid', gap: 6 }}>
                  <li>
                    <strong>Overall {overall.toFixed(1)} / 5</strong> across {graded.length} {graded.length === 1 ? 'answer' : 'answers'}
                    {spoken.length ? `, ${Math.round(spokenMins * 60)} seconds spoken` : ''}.
                  </li>
                  {strongest && (
                    <li>
                      Strongest: <strong>{strongest.label}</strong> ({strongest.why}).
                    </li>
                  )}
                  {weakestSkill && weakestSkill.v < 4 && (
                    <li>
                      Work on: <strong>{weakestSkill.label}</strong>. {fixFor(weakestSkill.label)}
                    </li>
                  )}
                  {weakest && weakest.missing.length > 0 && (
                    <li>
                      Biggest gain: in “{weakest.q.q}”, you said “{quote(weakest.answer)}”. Add {weakest.missing.join(', ')}.
                    </li>
                  )}
                </ul>
              </AgentResult>
              <AgentResult title="Scorecard" meta="Practice feedback · out of 5">
                <ul className={cx('body-sm')} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: 8 }}>
                  {scores.map((x) => (
                    <li key={x.label} style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
                      <span className="label-md text-primary" style={{ width: 90 }}>
                        {x.label}
                      </span>
                      <Badge tone={x.v >= 4 ? 'success' : x.v >= 3 ? 'info' : 'warning'}>{x.v} / 5</Badge>
                      <span className="body-xs text-secondary">{x.why}</span>
                    </li>
                  ))}
                </ul>
              </AgentResult>
              {graded.map((g, i) => (
                <AgentResult key={i} title={`Q${i + 1}. ${g.q.q}`} meta={`${g.covered.length} of ${g.q.points.length} key points`}>
                  <p className="body-sm text-secondary" style={{ margin: 0 }}>
                    {g.covered.length ? `Covered: ${g.covered.join(', ')}. ` : ''}
                    {g.missing.length ? `Add next time: ${g.missing.join(', ')}.` : 'Nothing missing.'}
                  </p>
                  <p className="body-xs text-tertiary" style={{ margin: 0 }}>
                    You said: “{quote(g.answer)}”{g.secs ? ` · ${Math.round(g.secs)} s · ${wpmOf(g)} words a minute · ${g.fillers} filler ${g.fillers === 1 ? 'word' : 'words'}` : ''}
                  </p>
                  {g.missing.length > 0 && (
                    <p className="body-xs text-secondary" style={{ margin: 0 }}>
                      A stronger answer: {[...g.covered, ...g.missing].map((x, k) => `${k + 1}) ${x}`).join(' ')}
                      {g.q.behavioural ? ', told as situation, what you did, result.' : '.'}
                    </p>
                  )}
                </AgentResult>
              ))}
            </KaiMsg>
            <AgentSuccess
              title="Interview done"
              actions={
                <>
                  <Button variant="primary" onClick={addPractice} disabled={planned}>
                    {planned ? 'Added to your study plan ✓' : 'Add 30 min practice to my plan'}
                  </Button>
                  <Button onClick={() => window.location.reload()}>Practise again</Button>
                </>
              }
            >
              Practice feedback, not a prediction. Seniors say the real {company.label.split(' · ')[0]} round also asks you to think out loud, so try answering these aloud too.
            </AgentSuccess>
          </>
        )}
      </AgentThread>
    </AgentWorkspace>
  );
}

