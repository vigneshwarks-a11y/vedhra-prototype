import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { Dialog, EmptyState, KaiPromptBar, PageHeader, Tabs, TextArea, Toast } from '@/components/controls';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { completedSurveys, openSurveys, type Survey } from '@/data/student/feedback.sample';
import f from '../fees/fees.module.css';
import s from './feedback.module.css';

type Tab = 'open' | 'completed';
type Done = { title: string; meta: string; responses: number };
let store: { open: Survey[]; done: Done[] } = { open: openSurveys, done: completedSurveys };

const LAUNCHER = { context: 'About surveys', suggestions: ['Who sees my answers?', 'Which surveys close soon?'] as [string, string] };
const TASK = 'Remind me before surveys close';

/** S20 Feedback & Surveys (Open 181:7629 · Completed 195:16125). `?tab=` picks the tab. KAI never fills in surveys. */
export function FeedbackSurveys() {
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();
  const [params, setParams] = useSearchParams();
  const tab: Tab = params.get('tab') === 'completed' ? 'completed' : 'open';
  const setTab = (t: Tab) => setParams(t === 'open' ? {} : { tab: t }, { replace: true });
  const [data, setDataState] = useState(store);
  const setData = (d: typeof store) => {
    store = d;
    setDataState(d);
  };
  const [activeId, setActiveId] = useState(data.open[0]?.id);
  const active = data.open.find((x) => x.id === activeId) ?? data.open[0];
  const [answers, setAnswers] = useState<Record<string, Record<number, string>>>(() => Object.fromEntries(openSurveys.map((x) => [x.id, x.answers])));
  const [task, setTask] = useState(false);
  const [reminders, setReminders] = useState(false);
  const [results, setResults] = useState<Done | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const a = active ? (answers[active.id] ?? {}) : {};
  const setAnswer = (i: number, v: string) => active && setAnswers((m) => ({ ...m, [active.id]: { ...m[active.id], [i]: v } }));
  const complete = active ? active.questions.every((q, i) => q.kind === 'text' || a[i]) : false;

  const submit = () => {
    if (!active) return;
    const rest = data.open.filter((x) => x.id !== active.id);
    setData({ open: rest, done: [{ title: active.title, meta: 'Submitted 2 Dec 2026', responses: 6 }, ...data.done] });
    setActiveId(rest[0]?.id);
    setToast('Thanks. Your answers were sent anonymously');
  };

  const others = data.open.filter((x) => x.id !== active?.id);

  return (
    <div className={f.page}>
      <PageHeader title="Feedback & Surveys" subtitle="Short, anonymous surveys that shape your courses and campus" />
      <KaiPromptBar topic="surveys" onAsk={(q) => (q === TASK ? setTask(true) : ask(q))} prompts={['Who sees my answers?', 'Which surveys close soon?', { label: TASK, kind: 'draft' }]} />
      <Tabs
        label="Surveys"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'open', label: 'Open', count: data.open.length },
          { id: 'completed', label: 'Completed', count: data.done.length },
        ]}
      />
      <div className={f.columns}>
        {tab === 'open' ? (
          active ? (
            <Card className={f.main} aria-labelledby="fs-title">
              <div className={s.head}>
                <h2 id="fs-title" className="heading-sm text-primary">
                  {active.title}
                </h2>
                <p className="body-xs text-tertiary">{active.meta}</p>
              </div>
              {active.questions.map((q, i) => (
                <fieldset key={q.text} className={s.q}>
                  <legend className="label-md text-primary">
                    {i + 1}. {q.text}
                  </legend>
                  {q.kind === 'choice' ? (
                    <div className={s.choices}>
                      {q.options.map((o) => (
                        <button key={o} type="button" aria-pressed={a[i] === o} className={`body-sm ${s.choice} ${a[i] === o ? s.choiceOn : ''}`} onClick={() => setAnswer(i, o)}>
                          {o}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <TextArea aria-label={q.text} rows={3} placeholder={q.placeholder} value={a[i] ?? ''} onChange={(e) => setAnswer(i, e.target.value)} />
                  )}
                </fieldset>
              ))}
              <div className={f.actionsSplit}>
                <p className="body-xs text-tertiary">Anonymous. {active.id === 'midsem-os' ? 'Prof. Desai sees' : 'Staff see'} only combined results from at least 10 students.</p>
                <Button variant="primary" icon="send" disabled={!complete} onClick={submit}>
                  Submit
                </Button>
              </div>
            </Card>
          ) : (
            <Card>
              <EmptyState title="You’re all caught up" />
            </Card>
          )
        ) : (
          <Card aria-labelledby="fs-done">
            <h2 id="fs-done" className="heading-sm text-primary">
              Completed · {data.done.length}
            </h2>
            <ul className={f.history}>
              {data.done.map((d) => (
                <li key={d.title}>
                  <span className={f.tick}>
                    <Icon name="check" size={14} />
                  </span>
                  <span className={f.grow}>
                    <span className="label-md text-primary">{d.title}</span>
                    <span className="body-xs text-tertiary">{d.meta}</span>
                  </span>
                  <Button size="sm" onClick={() => setResults(d)}>
                    Results
                  </Button>
                  <Badge tone="success">Submitted</Badge>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <div className={f.side}>
          <Card aria-labelledby="fs-also">
            <div className={s.cardHead}>
              <h2 id="fs-also" className="heading-sm text-primary">
                {tab === 'open' ? 'Also open' : 'Open now'}
              </h2>
              {data.open.length > 0 && !reminders && (
                <Button variant="ai" size="sm" icon="sparkles" onClick={() => setTask(true)}>
                  Set survey reminders
                </Button>
              )}
            </div>
            {(tab === 'open' ? others : data.open).length === 0 ? (
              <p className="body-sm text-secondary">Nothing else is open.</p>
            ) : (
              <ul className={f.history}>
                {(tab === 'open' ? others : data.open).map((o) => (
                  <li key={o.id}>
                    <button
                      type="button"
                      className={s.rowBtn}
                      onClick={() => {
                        setActiveId(o.id);
                        setTab('open');
                      }}
                    >
                      <span className={f.tick}>
                        <Icon name="message" size={14} />
                      </span>
                      <span className={f.grow}>
                        <span className="label-md text-primary">{o.title}</span>
                        <span className="body-xs text-tertiary">
                          {o.closes} · {o.minutes} minutes
                        </span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
          <div className={f.kaiCard}>
            <Icon name="sparkles" size={14} />
            <p className="body-sm text-primary">KAI never fills in surveys for you, and your answers aren’t used to personalise KAI.{reminders ? ' Reminders are on: a day before each survey closes.' : ''}</p>
          </div>
          <Card aria-labelledby="fs-diff">
            <h2 id="fs-diff" className="heading-sm text-primary">
              Your feedback made a difference
            </h2>
            <p className="body-sm text-secondary">Last term’s feedback added a weekly doubt hour.</p>
          </Card>
        </div>
      </div>

      <Dialog
        open={!!results}
        onClose={() => setResults(null)}
        title={results?.title ?? ''}
        description={
          results && results.responses >= 10
            ? `${results.responses} students responded. Results are combined; no one’s answers can be seen on their own.`
            : 'Results stay hidden until at least 10 students respond, so no one can be identified.'
        }
        footer={<Button onClick={() => setResults(null)}>Close</Button>}
      >
        {results && results.responses >= 10 ? (
          <ul className={s.results}>
            {[
              ['Overall satisfaction', 78],
              ['Would recommend', 71],
              ['Changes made from feedback', 3],
            ].map(([k, v]) => (
              <li key={k as string} className="body-sm">
                <span className="text-secondary">{k}</span>
                <span className="tabular text-primary">{k === 'Changes made from feedback' ? v : `${v}%`}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="body-sm text-secondary">{results?.responses ?? 0} of 10 responses so far.</p>
        )}
      </Dialog>

      <KaiTaskPanel
        open={task}
        onClose={() => setTask(false)}
        context="Feedback & Surveys · uses survey close dates only"
        command="Remind me before surveys close."
        steps={[{ text: `Found ${data.open.length} open surveys and their close dates` }, { text: 'Picked a reminder one day before each closes, at 6 pm' }, { text: 'KAI won’t answer surveys for you' }]}
        resultTitle="Survey reminders"
        resultIcon="bell"
        rows={data.open.map((o) => ({ label: o.title, value: `6 pm the day before · ${o.closes.toLowerCase()}` }))}
        confirmLabel="Turn on reminders"
        onConfirm={() => {
          setTask(false);
          setReminders(true);
          setToast('Survey reminders turned on');
        }}
        footnote=""
      />
      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </div>
  );
}
