import { useChartTip } from '@/components/ChartTip';
import { InfoTip } from '@/components/InfoTip';
import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card, CardHeader, KaiNote, StatStrip } from '@/components/composites';
import { KaiPromptBar, PageHeader, Tabs, TextArea, Toast } from '@/components/controls';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { cgpa, creditsEarned, gradeScale, osQuiz, recheckMessage, reviseTopics, sem6, sem6Credits, sgpaBySemester, whatIfCgpa } from '@/data/student/results.sample';
import { AcademicsTabs } from '../shared/AcademicsTabs';
import { KaiBullets } from '@/components/kai/AgentWorkspace';
import { KaiChat } from '@/screens/student/kai/KaiChat';
import { GradeCardsTab, RevaluationTab } from './ResultsPages';
import s from './results.module.css';

type Tab = 'marks' | 'grades' | 'revaluation';

type ToastState = { message: string; undo?: () => void } | null;
const LAUNCHER = { context: 'About your results', suggestions: ['Why did my Operating Systems quiz drop?', 'What SGPA do I need to keep my CGPA above 8.8?'] as [string, string] };
const EXPLAIN_LAUNCHER = { context: 'About your Operating Systems quiz', suggestions: ['What did the rubric expect for Q3?', 'How do I avoid losing marks like Q4?'] as [string, string] };
const SGPA_OPTIONS = ['8.0', '8.5', '9.0', '9.5', '10.0'] as const;

/** S07 Results (177:3832) · S07.1 Explain my marks (`?view=explain`, 177:4192) · S07.2 Recheck request task (190:12561). */
export function StudentResults() {
  const [params, setParams] = useSearchParams();
  const explain = params.get('view') === 'explain';
  const [recheckOpen, setRecheckOpen] = useState(false);
  const [recheckSent, setRecheckSent] = useState(false);
  const [message, setMessage] = useState(recheckMessage);
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  const send = () => {
    setRecheckOpen(false);
    setEditing(false);
    setRecheckSent(true);
    setToast({ message: 'Sent to Prof. Desai · you’ll see the reply in Messages', undo: () => setRecheckSent(false) });
  };

  const panel = (
    <KaiTaskPanel
      open={recheckOpen}
      onClose={() => {
        setRecheckOpen(false);
        setEditing(false);
      }}
      context="Results · uses your answer sheet and the rubric"
      command="Ask Prof. Desai to recheck Q4 on the OS quiz."
      steps={[
        { text: 'Compared your Q4 answer with the rubric' },
        { text: 'Your answer explains the time quantum but not the effect on response time', warn: true },
        { text: 'Honest view: a recheck may not change the mark' },
      ]}
      resultTitle="Message to Prof. Rahul Desai"
      resultIcon="message"
      rows={[{ label: 'About', value: 'Foundations quiz · Q4 · 1 of 3' }]}
      preview={editing ? <TextArea aria-label="Message to Prof. Desai" className={s.edit} value={message} onChange={(e) => setMessage(e.target.value)} /> : <p className={`body-sm text-secondary ${s.msg}`}>{message}</p>}
      confirmLabel="Send to Prof. Desai"
      confirmIcon="send"
      onConfirm={send}
      editLabel="Edit message"
      onEdit={() => setEditing((v) => !v)}
      blocked={!message.trim()}
      footnote="KAI can’t change marks. Only Prof. Desai can."
    />
  );
  const toastEl = toast && (
    <Toast
      tone="success"
      message={toast.message}
      action={
        toast.undo
          ? {
              label: 'Undo',
              onClick: () => {
                toast.undo?.();
                setToast(null);
              },
            }
          : undefined
      }
      onClose={() => setToast(null)}
    />
  );

  return (
    <>
      {explain ? (
        <ExplainMarks onRecheck={() => setRecheckOpen(true)} recheckSent={recheckSent} />
      ) : (
        <ResultsOverview onExplain={() => setParams({ view: 'explain' })} onRecheck={() => setRecheckOpen(true)} recheckSent={recheckSent} onToast={(m, undo) => setToast({ message: m, undo })} />
      )}
      {panel}
      {toastEl}
    </>
  );
}

function ResultsOverview({ onExplain, onRecheck, recheckSent, onToast }: { onExplain: () => void; onRecheck: () => void; recheckSent: boolean; onToast: (m: string, undo?: () => void) => void }) {
  const { bind, tipEl } = useChartTip();
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();
  const [scaleOpen, setScaleOpen] = useState(false);
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'grades' ? 'grades' : params.get('tab') === 'revaluation' ? 'revaluation' : 'marks';
  const [whatIf, setWhatIf] = useState(false);
  const [slider, setSlider] = useState(9);
  const [explainChat, setExplainChat] = useState(false);
  const lost = osQuiz.filter((q) => q.got < q.of);
  const max = 10;
  const min = 8;
  const best = Math.max(...sgpaBySemester.map((x) => x.value));

  return (
    <div className={s.page}>
      <PageHeader
        title="Results"
        actions={
          <>
            <>
              {/* Two header actions: this one and the screen’s “… with KAI” button (added by the page header) */}
              <Button icon="download" onClick={() => onToast('Unofficial summary downloaded · semesters 1 to 5')}>
                Unofficial summary
              </Button>
            </>
          </>
        }
      />
      <KaiPromptBar
        topic="your results"
        onAsk={ask}
        prompts={['Why did my Operating Systems quiz drop?', 'What SGPA do I need to keep my CGPA above 8.8?', { label: 'Make a revision plan for my weakest topics', kind: 'draft' }]}
      />
      <AcademicsTabs current="results" />
      <Tabs<Tab>
        label="Results sections"
        value={tab}
        onChange={(id) => setParams(id === 'marks' ? {} : { tab: id })}
        items={[
          { id: 'marks', label: 'Marks breakdown' },
          { id: 'grades', label: 'Grade cards' },
          { id: 'revaluation', label: 'Revaluation' },
        ]}
      />
      {tab === 'grades' && <GradeCardsTab />}
      {tab === 'revaluation' && <RevaluationTab />}
      {tab === 'marks' && (
        <>
          <StatStrip
            label="Results summary"
            variant="compact"
            stats={[
              { label: 'CGPA', value: cgpa.toFixed(2), meta: 'semesters 1 to 5' },
              { label: 'Sem 5 SGPA', value: '9.25', tone: 'success', meta: 'published 14 Jan 2026' },
              { label: 'Credits earned', value: creditsEarned, meta: 'in published terms' },
              { label: 'Sem 6', value: 'In progress', meta: `${sem6Credits} credits registered` },
            ]}
          />
          <div className={s.columns}>
            <Card aria-labelledby="rs-sem6" className={s.left}>
              <div className={s.headRow}>
                <h2 id="rs-sem6" className="heading-sm text-primary">
                  Semester 6 · graded so far <InfoTip>End-semester results aren’t published yet. Pending assessments are not counted as zero.</InfoTip>
                </h2>
                <button type="button" className={`label-sm text-link ${s.link}`} onClick={() => setScaleOpen((v) => !v)} aria-expanded={scaleOpen}>
                  Grade scale
                </button>
              </div>
              {scaleOpen && (
                <table className={s.scale}>
                  <thead>
                    <tr>
                      <th className="caption-overline text-tertiary">Grade</th>
                      <th className="caption-overline text-tertiary">Points</th>
                      <th className="caption-overline text-tertiary">Marks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {gradeScale.map(([g, p, m]) => (
                      <tr key={g}>
                        <td className="label-md text-primary">{g}</td>
                        <td className="body-sm text-primary tabular">{p}</td>
                        <td className="body-sm text-secondary">{m}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              <table className={s.table}>
                <thead>
                  <tr>
                    <th className="caption-overline text-tertiary">Course</th>
                    <th className="caption-overline text-tertiary">Credits</th>
                    <th className="caption-overline text-tertiary">Graded so far</th>
                    <th className="caption-overline text-tertiary">Pending</th>
                    <th>
                      <span className="visually-hidden">Action</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {sem6.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <span className={s.stack}>
                          <span className="label-md text-primary">{r.title}</span>
                          <span className="body-xs text-tertiary">{r.code}</span>
                        </span>
                      </td>
                      <td className="body-sm text-primary tabular">{r.credits}</td>
                      <td>
                        <span className={s.stack}>
                          <span className="label-md text-primary tabular">{r.score}</span>
                          <span className="body-xs text-tertiary">{r.assessment}</span>
                        </span>
                      </td>
                      <td className="body-sm text-primary">{r.pending} pending</td>
                      <td>
                        <span className={s.rowEnd}>
                          {r.explain && <Badge tone="warning">Below your usual</Badge>}
                          <Link to={`/student/results/${r.id}`} className={`label-sm text-link ${s.link}`}>
                            Assessments
                          </Link>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
            <div className={s.right}>
              <Card aria-labelledby="rs-sgpa">
                <CardHeader id="rs-sgpa" title="SGPA by semester" />
                <div className={s.chart}>
                  {tipEl}
                  {sgpaBySemester.map((x, i) => (
                    <div
                      key={x.sem}
                      className={`${s.bar} ${x.value === best ? s.best : ''}`}
                      {...bind(x.sem, {
                        title: x.sem,
                        rows: [
                          { label: 'SGPA', value: x.value.toFixed(2), color: 'var(--brand-600, #173b9b)' },
                          ...(i > 0 ? [{ label: 'Change', value: `${x.value >= sgpaBySemester[i - 1].value ? '+' : '-'}${Math.abs(x.value - sgpaBySemester[i - 1].value).toFixed(2)}` }] : []),
                          ...(x.value === best ? [{ label: 'Note', value: 'Best so far' }] : []),
                        ],
                      })}
                    >
                      <span className={`body-xs ${x.value === best ? 'text-success' : 'text-primary'} tabular`}>{x.value.toFixed(2)}</span>
                      <span style={{ height: `${((x.value - min) / (max - min)) * 100 + 20}%` }} />
                      <span className="body-xs text-secondary">{x.sem}</span>
                    </div>
                  ))}
                </div>
              </Card>
              <Card aria-labelledby="rs-whatif">
                <CardHeader id="rs-whatif" title="CGPA what-if" />
                <p className={`body-sm text-primary ${s.big}`} aria-live="polite">
                  If you keep Semester 6 at {slider.toFixed(1)} SGPA, your CGPA moves from {cgpa.toFixed(2)} to <strong>{whatIfCgpa(slider).toFixed(2)}</strong>.
                </p>
                {/* Plain arithmetic, so a slider, not an AI step */}
                <label className={s.slider}>
                  <span className="body-xs text-secondary">Semester 6 SGPA</span>
                  <input type="range" min={6} max={10} step={0.1} value={slider} onChange={(e) => setSlider(Number(e.target.value))} aria-valuetext={`${slider.toFixed(1)} SGPA, CGPA ${whatIfCgpa(slider).toFixed(2)}`} />
                  <span className={`body-xs text-tertiary tabular ${s.sliderEnds}`}>
                    <span>6.0</span>
                    <span>{slider < 8.8 ? 'Lowers CGPA' : slider >= 9.8 ? 'CGPA 9.0' : 'Holds CGPA'}</span>
                    <span>10.0</span>
                  </span>
                </label>
                <p className="body-xs text-tertiary" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 4 }}>
                  Estimate
                  <InfoTip label="How this is worked out" size={14}>
                    Worked out from your {creditsEarned} published credits and {sem6Credits} registered this term.
                  </InfoTip>
                </p>
              </Card>
              <p className="body-xs text-tertiary" style={{ margin: 0, display: 'flex', alignItems: 'center', gap: 4 }}>
                Unofficial summary
                <InfoTip label="About this summary" size={14}>
                  This summary is an unofficial reference. Use your official records for any formal purpose.
                </InfoTip>
              </p>
            </div>
          </div>
        </>
      )}
      <KaiChat
        open={whatIf}
        onClose={() => setWhatIf(false)}
        title="CGPA what-if"
        context="Results · uses your published credits and grade points"
        intro={`Let’s see how Semester 6 moves your CGPA. I use your ${creditsEarned} published credits and the ${sem6Credits} you are registered for this term.`}
        steps={[
          {
            id: 'sgpa',
            ask: 'Which Semester 6 SGPA should I try?',
            label: 'Semester 6 SGPA',
            options: SGPA_OPTIONS.map((v) => ({ value: v, label: v, hint: `CGPA ${whatIfCgpa(Number(v)).toFixed(2)}` })),
            suggest: ['9.0'],
            why: '9.0 is your pace from graded work so far.',
          },
        ]}
        working={(a) => ['Read your published credits and grade points', `Added ${sem6Credits} credits at ${a.sgpa?.[0] ?? '9.0'} SGPA`, 'Worked out the new CGPA']}
        resultTitle="CGPA what-if"
        renderResult={(a) => {
          const v = Number(a.sgpa?.[0] ?? '9.0');
          return (
            <p className="body-md text-primary">
              If you keep Semester 6 at {v.toFixed(1)} SGPA, your CGPA moves from {cgpa.toFixed(2)} to <strong>{whatIfCgpa(v).toFixed(2)}</strong>.
            </p>
          );
        }}
        followUps={[
          { label: 'Compare every score', reply: <KaiBullets items={SGPA_OPTIONS.map((v) => `${v} SGPA → CGPA ${whatIfCgpa(Number(v)).toFixed(2)}`)} /> },
          { label: 'Is this official?', reply: 'No. It is a planning estimate from your published results. Your official CGPA comes from the exam cell.' },
        ]}
        confirmLabel="Show this on my results"
        onConfirm={(a) => {
          setWhatIf(false);
          setSlider(Number(a.sgpa?.[0] ?? '9.0'));
        }}
        footnote="A what-if only. Nothing about your marks changes."
      />
      <KaiChat
        open={explainChat}
        onClose={() => setExplainChat(false)}
        title="Explain my marks"
        context="Results · uses your answer sheet and the rubric"
        command="Explain my Operating Systems quiz marks."
        intro="Here’s how your Foundations quiz was marked, question by question. I only explain how the rubric was applied. I can’t change marks."
        steps={[]}
        working={() => ['Read your answer sheet for the Foundations quiz', 'Matched each answer to Prof. Desai’s rubric', { text: `Found where marks were lost: ${lost.map((q) => q.no).join(' and ')}`, warn: true }]}
        draftLead="Here’s the explanation. Ask me about any question, or open the full breakdown."
        resultTitle="Operating Systems · Foundations quiz · 6 of 10"
        renderResult={() => (
          <ul className={s.qList}>
            {osQuiz.map((q) => (
              <li key={q.no} className={`${s.q} ${q.kai ? s.kai : ''}`}>
                <div className={s.qHead}>
                  <span className="body-sm text-tertiary">{q.no}</span>
                  <span className="label-md text-primary">{q.text}</span>
                  <Badge tone={q.got === q.of ? 'success' : 'warning'}>
                    {q.got} / {q.of}
                  </Badge>
                </div>
                <p className={`body-sm ${q.kai ? 'text-primary' : 'text-secondary'} ${s.qNote}`}>{q.note}</p>
              </li>
            ))}
          </ul>
        )}
        followUps={[
          {
            label: 'What did the rubric expect for Q3?',
            reply: 'All four deadlock conditions, each named and explained in a line: mutual exclusion, hold and wait, no pre-emption and circular wait. You named the first two, so you got 1 of 3.',
          },
          {
            label: 'How do I avoid losing marks like Q4?',
            reply: 'When a question asks “why”, say the effect too. For Q4 the rubric wanted how the time quantum changes response time: a smaller quantum means faster first responses but more context switches.',
          },
          { label: 'What should I revise?', reply: <KaiBullets items={reviseTopics.map((t) => `${t.title} · ${t.meta}`)} /> },
        ]}
        onRevise={(text) =>
          /recheck|desai|wrong|unfair/i.test(text)
            ? 'If you think Q4 was missed, choose “Ask Prof. Desai to recheck” below. I’ll draft the message; only Prof. Desai can change a mark.'
            : 'I can explain any question from the rubric. Try one of the questions above, or open the full breakdown.'
        }
        confirmLabel="Open the full breakdown"
        confirmIcon="arrow-right"
        onConfirm={() => {
          setExplainChat(false);
          onExplain();
        }}
        secondary={
          recheckSent
            ? undefined
            : {
                label: 'Ask Prof. Desai to recheck',
                icon: 'message',
                onClick: () => {
                  setExplainChat(false);
                  onRecheck();
                },
              }
        }
        footnote="Only Prof. Desai can change marks."
      />
    </div>
  );
}

function ExplainMarks({ onRecheck, recheckSent }: { onRecheck: () => void; recheckSent: boolean }) {
  usePageBreadcrumb('Results / Operating Systems');
  useKaiLauncher(EXPLAIN_LAUNCHER);
  const { ask } = useKai();
  const onAsk = (q: string) => (/prof\. desai/i.test(q) && /draft|ask prof|recheck/i.test(q) ? onRecheck() : ask(q));
  return (
    <div className={s.page}>
      <PageHeader
        title="Operating Systems · Foundations quiz"
        subtitle="CS-602 · 6 of 10"
        actions={
          <>
            <Button icon="message" onClick={onRecheck} disabled={recheckSent}>
              {recheckSent ? 'Sent to Prof. Desai' : 'Ask Prof. Desai'}
            </Button>
          </>
        }
      />
      <KaiPromptBar topic="this quiz" onAsk={onAsk} prompts={['What did the rubric expect for Q3?', 'How do I avoid losing marks like Q4?', { label: 'Draft a question for Prof. Desai', kind: 'draft' }]} />
      <div className={s.columns}>
        <Card aria-labelledby="ex-q" className={s.left}>
          <CardHeader id="ex-q" title="Question by question" />
          <ul className={s.qList}>
            {osQuiz.map((q) => (
              <li key={q.no} className={`${s.q} ${q.kai ? s.kai : ''}`}>
                <div className={s.qHead}>
                  <span className="body-sm text-tertiary">{q.no}</span>
                  <span className="label-md text-primary">{q.text}</span>
                  <Badge tone={q.got === q.of ? 'success' : 'warning'}>
                    {q.got} / {q.of}
                  </Badge>
                </div>
                {q.kai ? (
                  <p className={`body-sm text-primary ${s.qNote}`}>
                    <Icon name="sparkles" size={14} />
                    {q.note}
                  </p>
                ) : (
                  <p className={`body-sm text-secondary ${s.qNote}`}>{q.note}</p>
                )}
                {q.kai && (
                  <div className={s.qActions}>
                    <button type="button" className={`label-sm text-link ${s.link}`} onClick={() => ask(`What did the rubric expect for ${q.no}?`)}>
                      See the rubric
                    </button>
                    {q.no === 'Q4' &&
                      (recheckSent ? (
                        <Badge tone="info">Recheck requested</Badge>
                      ) : (
                        <button type="button" className={`label-sm text-link ${s.link}`} onClick={onRecheck}>
                          Ask for a recheck
                        </button>
                      ))}
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Card>
        <div className={s.right}>
          <Card aria-labelledby="ex-rev">
            <CardHeader id="ex-rev" title="What to revise" />
            {reviseTopics.map((t) => (
              <div key={t.title} className={s.revise}>
                <Icon name="file" size={16} />
                <span className={s.stack}>
                  <span className="label-md text-primary">{t.title}</span>
                  <span className="body-xs text-tertiary">{t.meta}</span>
                </span>
              </div>
            ))}
            <div>
              <Button size="sm" variant="ai" onClick={() => ask('Quiz me on deadlock conditions and scheduling response time')}>
                Practise these 2 topics
              </Button>
            </div>
          </Card>
          <KaiNote source="KAI explains how the rubric was applied. It can’t change marks. If you think something was missed, ask Prof. Desai.">Only Prof. Desai can change marks.</KaiNote>
        </div>
      </div>
    </div>
  );
}
