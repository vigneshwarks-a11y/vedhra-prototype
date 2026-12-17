import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { TextArea } from '@/components/controls';
import { AgentLoader } from '@/components/kai/AgentWorkspace';
import type { KaiTask, TaskAction, TaskQuestion } from '@/data/kaiTasks.sample';
import { MicButton } from '@/components/kai/MicButton';
import { AttachButton, withAttachments, type Attachment } from '@/components/kai/AttachButton';
import { BackLink } from '@/components/controls';
import { KaiTaskOpening } from './KaiTaskOpening';
import ak from '@/layout/askKai/AskKai.module.css';
import { KaiReport, type ReportData } from './KaiReport';
import type { Suggestion } from './kaiTaskSuggestions';
import f from './kaiChat.module.css';

type TaskOption = TaskQuestion['options'][number];
type Phase = 'pick' | 'ask' | 'build' | 'review' | 'done';

export type TimelineChatProps = {
  t: KaiTask;
  firstName: string;
  phase: Phase;
  actions: TaskAction[];
  picked: string[];
  onToggle: (id: string) => void;
  onStart: () => void;
  onStartCustom: (text: string) => void;
  chosen: TaskAction[];
  onChange: () => void;
  flow: TaskQuestion[];
  qi: number;
  onBack: () => void;
  question?: TaskQuestion;
  options: TaskOption[];
  selected: string[];
  onChoose: (id: string) => void;
  other: string;
  onOther: (text: string) => void;
  otherId: string;
  answered: boolean;
  labelOf: (q: TaskQuestion) => string;
  whenPicker: ReactNode;
  onNext: (wish?: string) => void;
  drafts: Record<string, string>;
  onDraft: (id: string, text: string) => void;
  onBuilt: () => void;
  onConfirm: () => void;
  doneLine: (a: TaskAction) => string;
  watching: boolean;
  followFor: (label: string) => string;
  reply: ReactNode;
  onType: (text: string) => void;
  thinking: boolean;
  sources: string;
  suggestions: { top: Suggestion[]; more: Suggestion[] };
  asked: string[];
  onTap: (x: Suggestion | '__insight') => void;
  thread: { id: number; me: boolean; node: ReactNode }[];
  onNewChat: () => void;
};

const cx = (...v: (string | false | undefined)[]) => v.filter(Boolean).join(' ');

import tl from './timelineChat.module.css';

type State = 'done' | 'now' | 'later' | 'busy';

/** Icon for a question step, from what it asks about */
const iconFor = (q: TaskQuestion): IconName =>
  q.id === 'when' || /time|when|date|slot|hour|day/i.test(q.step)
    ? 'clock'
    : /who|student|people|invigilat|mentor/i.test(q.step)
      ? 'users'
      : /tone/i.test(q.step)
        ? 'edit'
        : /where|post|channel|send/i.test(q.step)
          ? 'send'
          : /check|review|what to/i.test(q.step)
            ? 'eye'
            : q.id === 'wish'
              ? 'message'
              : /room|place|venue/i.test(q.step)
                ? 'location'
                : 'task';

/**
 * One row of the run: an icon tile on the line says what the step is (search, jobs, time, people, draft…), its
 * colour says where it stands: done = soft brand with a small ✓, now = solid brand, later = dashed, busy = spinner.
 */
function Step({ state, icon, title, meta, action, children }: { state: State; icon: IconName; title: ReactNode; meta?: ReactNode; action?: ReactNode; children?: ReactNode }) {
  return (
    <li className={tl.step} data-state={state}>
      <span className={tl.mark} aria-hidden="true">
        {state === 'busy' ? <span className={tl.spin} /> : <Icon name={icon} size={14} />}
        {state === 'done' && (
          <span className={tl.tick}>
            <Icon name="check" size={12} />
          </span>
        )}
      </span>
      <div className={tl.body}>
        <div className={tl.head}>
          <span className={state === 'later' ? 'body-sm text-tertiary' : state === 'now' ? 'label-md text-primary' : 'body-sm text-primary'}>{title}</span>
          {meta && <span className="body-xs text-tertiary">{meta}</span>}
          {action && <span className={tl.headAction}>{action}</span>}
        </div>
        {children}
      </div>
    </li>
  );
}

/**
 * Faculty “… with KAI” task chat as an agent run (Mobbin: Manus, Lindy, Relevance AI). One centred column that reads
 * like a work log: what KAI checked (✓), the jobs picked, each question as the live step on the line, the drafts as
 * file rows you open, then “Task done”. Same state and logic as the prompt-first view (KaiTaskChat).
 */
export function TimelineChat(p: TimelineChatProps) {
  const { t, phase } = p;
  const [msg, setMsg] = useState('');
  const [files, setFiles] = useState<Attachment[]>([]);
  // KAI report: off → building (spinner step) → ready (report card in the run)
  const [report, setReport] = useState<'off' | 'busy' | 'ready'>('off');
  const reportRef = useRef<HTMLSpanElement>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [wish, setWish] = useState('');
  const task = t.title.replace(/ with KAI$/, '');
  const count = p.chosen.length;
  const n = (k: number, one: string, many: string) => `${k} ${k === 1 ? one : many}`;
  const flowState = (i: number): State => (phase === 'ask' ? (i < p.qi ? 'done' : i === p.qi ? 'now' : 'later') : 'done');
  const draftState: State = phase === 'build' ? 'busy' : phase === 'review' || phase === 'done' ? 'done' : 'later';
  // Bring the step that needs you into view as the run moves on
  const runRef = useRef<HTMLOListElement>(null);
  const smooth = (): ScrollBehavior => (window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth');
  const makeReport = () => {
    setReport('busy');
    window.setTimeout(() => setReport('ready'), 1400);
    window.setTimeout(() => reportRef.current?.scrollIntoView({ block: 'start', behavior: smooth() }), 60);
  };
  useEffect(() => {
    if (report === 'ready') reportRef.current?.scrollIntoView({ block: 'start', behavior: smooth() });
  }, [report]);
  const jobs = phase === 'pick' ? t.actions.filter((a) => p.picked.includes(a.id)) : p.chosen;
  const reportData: ReportData = {
    t,
    who: p.firstName,
    date: new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
    jobs: jobs.map((a) => ({ label: a.label, status: phase === 'done' ? p.doneLine(a) : phase === 'review' ? 'Drafted, waiting for your OK' : 'Planned', done: phase === 'done' })),
    answers: p.flow.filter((q, i) => q.id !== 'wish' && (phase === 'ask' ? i < p.qi : phase !== 'pick')).map((q) => ({ step: q.step, value: p.labelOf(q) || 'Skipped' })),
    follow: p.watching ? [...new Set(p.chosen.map((a) => p.followFor(a.label)))] : [],
  };
  useEffect(() => {
    const el = runRef.current?.querySelector<HTMLElement>('[data-state="now"]') ?? runRef.current?.lastElementChild;
    if (phase !== 'pick') (el as HTMLElement | null)?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  }, [phase, p.qi]);

  const opening = phase === 'pick' && p.thread.length === 0 && !p.thinking;
  const ctxLine = `Uses ${t.sources}. ${t.portal === 'student' ? 'Only your own records.' : 'Actions need your confirmation.'}`;
  /** Typed text, from the opening composer or the bottom one */
  const send = (text: string, typed = text) => {
    // Built-in AI commands work at any step (on what was typed, not on attached file names)
    if (/\b(report|export|pdf)\b/i.test(typed)) return makeReport();
    if (/\b(summary|summari[sz]e|overview)\b/i.test(typed)) return makeReport();
    // A question (or “also …”) is answered in the chat; anything else is a job in the user's own words
    if (phase === 'pick' && (/\?\s*$/.test(typed) || /^(what|which|who|why|how|when|where|is|are|can|do|does|tell|show)\b/i.test(typed) || /\b(also|add)\b/i.test(typed))) p.onType(typed);
    else if (phase === 'pick') p.onStartCustom(text);
    else p.onType(text);
  };

  return (
    <div className={cx(ak.panelFull, tl.shell)}>
      <header className={ak.header}>
        {opening ? <BackLink to={t.from.to}>{t.from.label}</BackLink> : <h1 className={cx('heading-sm text-primary', ak.title)}>{task}</h1>}
        <div className={ak.headerButtons}>
          <button type="button" className={cx('label-sm', ak.headBtn, ak.headBtnIcon)} onClick={makeReport} disabled={report === 'busy'}>
            <Icon name="file" size={14} />
            Report
          </button>
          <button type="button" className={cx('label-sm', ak.headBtn, ak.headBtnIcon)} onClick={p.onNewChat} disabled={p.thinking || phase === 'build'}>
            <Icon name="plus" size={14} />
            New chat
          </button>
        </div>
      </header>
      {!opening && (
        <div className={ak.context} aria-label="What KAI is using">
          <span className={cx('label-sm', ak.ctxChip)}>{t.from.label}</span>
          <p className="body-xs text-secondary">{ctxLine}</p>
        </div>
      )}

      <div className={ak.conversation}>
        {opening && (
          <KaiTaskOpening
            t={t}
            firstName={p.firstName}
            onJob={(id) => p.onTap({ kind: 'action', id, text: t.actions.find((a) => a.id === id)?.label ?? '' })}
            onQuestion={(q) => p.onTap(q)}
            onSend={(text) => send(text)}
            onReport={makeReport}
            report={report}
            reportNode={<KaiReport data={reportData} />}
            asked={p.asked}
          />
        )}
        <div className={ak.column} hidden={opening}>
          {phase === 'pick' && !opening && (
            <>
              {p.thread.map((m) =>
                m.me ? (
                  <p key={m.id} className={cx('body-sm', ak.me)}>
                    {m.node}
                  </p>
                ) : (
                  <div key={m.id} className={cx(ak.kai, ak.kaiReply)}>
                    {m.node}
                  </div>
                ),
              )}
              {p.thinking && (
                <div className={cx(ak.kai, ak.kaiReply)}>
                  <p className="body-sm text-tertiary">KAI is thinking…</p>
                </div>
              )}
              {report !== 'off' && (report === 'busy' ? <p className="body-sm text-tertiary">Writing your report…</p> : <KaiReport data={reportData} />)}
              <div className={tl.followUps} role="group" aria-label="Keep going">
                {t.actions.slice(0, 3).map((a) => (
                  <button key={a.id} type="button" className={cx('label-md', tl.followUp)} onClick={() => p.onTap({ kind: 'action', id: a.id, text: a.label })}>
                    {a.kai && <Icon name="sparkles" size={14} />}
                    {a.label}
                  </button>
                ))}
              </div>
            </>
          )}
          {phase !== 'pick' && (
            <ol ref={runRef} className={tl.run} aria-label="What KAI is doing">
              <Step
                state="done"
                icon="layers"
                title={`${n(count, 'job', 'jobs')}: ${p.chosen.map((a) => a.label).join(' · ')}`}
                action={
                  phase === 'ask' ? (
                    <button type="button" className={`label-sm ${f.link}`} onClick={p.onChange}>
                      Change
                    </button>
                  ) : undefined
                }
              />

              {p.flow.map((q, i) => {
                const st = flowState(i);
                if (st !== 'now') return <Step key={q.id} state={st} icon={iconFor(q)} title={st === 'done' ? `${q.step}: ${q.id === 'wish' ? 'Nothing else' : p.labelOf(q) || 'Skipped'}` : q.step} />;
                return (
                  <Step key={q.id} state="now" icon={iconFor(q)} title={q.ask} meta={`${i + 1} of ${p.flow.length}`}>
                    <div className={tl.card}>
                      {q.options.length > 0 ? (
                        <>
                          <div className={`${f.pills} ${tl.left}`} role="group" aria-label={q.step}>
                            {p.options.map((o) => (
                              <button key={o.id} type="button" className={f.pill} aria-pressed={p.selected.includes(o.id)} onClick={() => p.onChoose(o.id)}>
                                {o.kai && (
                                  <span className={f.spark}>
                                    <Icon name="sparkles" size={14} />
                                  </span>
                                )}
                                {o.label}
                              </button>
                            ))}
                            <button type="button" className={f.pill} aria-pressed={p.selected.includes(p.otherId)} onClick={() => p.onChoose(p.otherId)}>
                              Something else
                            </button>
                          </div>
                          {(() => {
                            const hint = p.options.find((o) => p.selected.includes(o.id))?.hint;
                            return hint ? <p className="body-xs text-tertiary">{hint}</p> : null;
                          })()}
                          {p.whenPicker}
                          {p.selected.includes(p.otherId) && (
                            <TextArea aria-label={`Your own answer: ${q.step}`} rows={2} autoFocus placeholder="Write your answer…" value={p.other} onChange={(e) => p.onOther(e.target.value)} />
                          )}
                        </>
                      ) : (
                        <TextArea aria-label="Anything else KAI should know" rows={2} autoFocus placeholder="e.g. “keep Friday free” or “copy my HoD”" value={wish} onChange={(e) => setWish(e.target.value)} />
                      )}
                      {p.reply && <div className={f.reply}>{p.reply}</div>}
                      <div className={tl.cardFoot}>
                        {i > 0 ? (
                          <button type="button" className={`label-sm ${f.link}`} onClick={p.onBack}>
                            Back
                          </button>
                        ) : (
                          <span />
                        )}
                        {q.options.length > 0 ? (
                          <Button variant="primary" icon="arrow-right" disabled={!p.answered} onClick={() => p.onNext()}>
                            Continue
                          </Button>
                        ) : (
                          <Button variant="ai" onClick={() => p.onNext(wish)}>
                            Draft {n(count, 'job', 'jobs')}
                          </Button>
                        )}
                      </div>
                    </div>
                  </Step>
                );
              })}

              {p.chosen.map((a) => (
                <Step
                  key={a.id}
                  state={draftState}
                  icon={phase === 'review' ? 'file' : 'sparkles'}
                  title={phase === 'done' ? p.doneLine(a) : phase === 'build' ? `Drafting: ${a.label}` : phase === 'review' ? a.label : `Draft: ${a.label}`}
                  meta={phase === 'review' ? a.draft.title : undefined}
                >
                  {phase === 'review' && (
                    <div className={tl.file}>
                      <button type="button" className={tl.fileRow} aria-expanded={open === a.id} onClick={() => setOpen((o) => (o === a.id ? null : a.id))}>
                        <span className={tl.fileIcon} aria-hidden="true">
                          <Icon name="file" size={14} />
                        </span>
                        <span className="body-sm text-primary">{(p.drafts[a.id] ?? '').split('\n')[0]}</span>
                        <span className={`label-sm ${tl.fileOpen}`}>{open === a.id ? 'Close' : 'Open'}</span>
                      </button>
                      {open === a.id && (
                        <TextArea
                          aria-label={`${a.draft.title} for ${a.label}`}
                          rows={Math.min(12, Math.max(4, (p.drafts[a.id] ?? '').split('\n').length + 2))}
                          value={p.drafts[a.id] ?? ''}
                          onChange={(e) => p.onDraft(a.id, e.target.value)}
                        />
                      )}
                    </div>
                  )}
                </Step>
              ))}

              {phase === 'build' && (
                <li className={tl.hidden}>
                  <AgentLoader title={`KAI is drafting ${n(count, 'job', 'jobs')}`} steps={[`Reading ${t.sources}`]} seconds={2.6} source={t.sources} onDone={p.onBuilt} />
                </li>
              )}

              {phase === 'review' && (
                <Step state="now" icon="shield" title={`Confirm ${n(count, 'job', 'jobs')}?`}>
                  <div className={tl.card}>
                    <p className="body-sm text-secondary">Open any draft to edit it. Nothing is sent until you confirm.</p>
                    {p.reply && <div className={f.reply}>{p.reply}</div>}
                    <div className={tl.cardFoot}>
                      <button type="button" className={`label-sm ${f.link}`} onClick={p.onChange}>
                        Start over
                      </button>
                      <Button variant="primary" icon="check" onClick={p.onConfirm}>
                        Confirm {n(count, 'job', 'jobs')}
                      </Button>
                    </div>
                  </div>
                </Step>
              )}

              {phase === 'done' && (
                <Step state="done" icon="check" title="Task done">
                  <div className={tl.next}>
                    {p.watching && <p className="body-xs text-secondary">KAI is watching: {[...new Set(p.chosen.map((a) => p.followFor(a.label)))].join(' ')}</p>}
                    <p className="label-sm text-tertiary">Suggested next</p>
                    <div className={tl.nextList}>
                      {report === 'off' && (
                        <button type="button" className={tl.nextRow} onClick={makeReport}>
                          <Icon name="sparkles" size={14} />
                          <span className="body-sm text-primary">Generate a report of this task</span>
                        </button>
                      )}
                      {p.chosen
                        .filter((a) => a.open)
                        .map((a) => (
                          <a key={a.id} className={tl.nextRow} href={`#${a.open!.to}`}>
                            <Icon name="arrow-right" size={14} />
                            <span className="body-sm text-primary">{a.open!.label}</span>
                          </a>
                        ))}
                      <a className={tl.nextRow} href={`#${t.from.to}`}>
                        <Icon name="arrow-right" size={14} />
                        <span className="body-sm text-primary">Back to {t.from.label}</span>
                      </a>
                    </div>
                  </div>
                </Step>
              )}
              {report !== 'off' && (
                <Step state={report === 'busy' ? 'busy' : 'done'} icon="file" title={report === 'busy' ? 'Writing your report…' : 'Report ready'} meta={report === 'ready' ? 'Copy, download or save as PDF' : undefined}>
                  <span ref={reportRef} className={tl.anchor} />
                  {report === 'ready' && <KaiReport data={reportData} />}
                </Step>
              )}
            </ol>
          )}
        </div>
      </div>

      <div className={tl.composerWrap} hidden={opening}>
        <form
          className={ak.composer}
          onSubmit={(e) => {
            e.preventDefault();
            const typed = msg.trim();
            const text = withAttachments(msg, files);
            if (!text) return;
            setMsg('');
            setFiles([]);
            send(text, typed);
          }}
        >
          <div className={ak.composerRow}>
            <span className={ak.composerIcon} aria-hidden="true">
              <Icon name="sparkles" size={16} />
            </span>
            <input
              name="msg"
              className={cx('body-md', ak.input)}
              aria-label="Message KAI"
              value={msg}
              onChange={(e) => setMsg(e.target.value)}
              placeholder={
                phase === 'build'
                  ? 'KAI is drafting…'
                  : phase === 'pick'
                    ? `Ask about ${t.from.label.toLowerCase()}, or tell KAI what to do…`
                    : phase === 'review'
                      ? 'Ask for changes, e.g. “make the messages shorter”'
                      : 'Answer in your own words, or ask KAI'
              }
              disabled={p.thinking || phase === 'build'}
              autoComplete="off"
            />
            <AttachButton files={files} onChange={setFiles} disabled={p.thinking || phase === 'build'} />
            <MicButton value={msg} onChange={setMsg} disabled={p.thinking || phase === 'build'} />
            <Button type="submit" variant="primary" className={ak.send} icon={null} aria-label="Send" disabled={p.thinking || phase === 'build' || (!msg.trim() && !files.length)}>
              <Icon name="send" size={16} />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
