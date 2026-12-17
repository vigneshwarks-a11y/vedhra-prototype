import { Fragment, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Avatar, Badge, Progress } from '@/components/primitives';
import { StatStrip } from '@/components/composites';
import { Chip, EmptyState, KaiWorking, PageHeader, Tabs, TextArea, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { INTERNS, LOGS, PROOFS, type WeeklyLog } from '@/data/internships.sample';
import s from './internships.module.css';

type Tab = 'review' | 'missing' | 'all' | 'proofs' | 'interns';
const TABS: Tab[] = ['review', 'missing', 'all', 'proofs', 'interns'];
const RATINGS = ['Strong', 'On track', 'Needs work'] as const;
type Rating = (typeof RATINGS)[number];

/** KAI drafts mentor feedback from the log itself (tasks, hours, blocker). Sample heuristic. */
function draftFeedback(l: WeeklyLog, rating: Rating | null) {
  const first = l.mentee.name.split(' ')[0];
  const tasks = l.tasks?.length ? l.tasks.slice(0, 2).join(' and ') : 'this week’s work';
  const hours = l.hours ?? 0;
  const pace = hours >= 40 ? 'A full week' : hours >= 35 ? 'A steady week' : 'A light week';
  const lines = [`${pace}, ${first}. Good progress on ${tasks}.`];
  if (l.blocker) lines.push(`Noted the delay (${l.blocker.toLowerCase()}). Tell me early next time so we can ask the company.`);
  if (l.late) lines.push('Please send logs by Sunday so they reach me on time.');
  if (rating === 'Needs work') lines.push('Add what you learned and one thing you will do differently next week.');
  else lines.push('Next week, add one line on what you learned.');
  return lines.join(' ');
}

function LogReview({ log, onDecide }: { log: WeeklyLog; onDecide: (l: WeeklyLog, d: 'approved' | 'redo', note: string) => void }) {
  const [rating, setRating] = useState<Rating | null>(null);
  const [note, setNote] = useState('');
  const [step, setStep] = useState<number | null>(null);
  const [drafted, setDrafted] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const draft = () => {
    setStep(0);
    timer.current = window.setTimeout(() => {
      setStep(1);
      timer.current = window.setTimeout(() => {
        setNote(draftFeedback(log, rating));
        setDrafted(true);
        setStep(null);
      }, 600);
    }, 600);
  };
  return (
    <div className={s.review} role="region" aria-label={`Review ${log.mentee.name}, week ${log.week}`}>
      <dl className={s.facts}>
        <div>
          <dt>Week</dt>
          <dd>
            {log.week} · {log.range}
          </dd>
        </div>
        <div>
          <dt>Hours</dt>
          <dd className={s.num}>{log.hours ?? '—'}</dd>
        </div>
        <div>
          <dt>Company</dt>
          <dd>{log.company}</dd>
        </div>
        <div>
          <dt>Sent</dt>
          <dd>{log.sent}</dd>
        </div>
      </dl>
      {log.tasks && (
        <ul className={s.tasks} aria-label="Tasks">
          {log.tasks.map((x) => (
            <li key={x}>
              <Icon name="check" size={14} />
              {x}
            </li>
          ))}
        </ul>
      )}
      {log.blocker && (
        <p className="body-sm text-warning">
          <Icon name="alert" size={14} /> {log.blocker}
        </p>
      )}
      <div className={s.field}>
        <span className={s.fieldLabel}>Rating</span>
        <div className={s.chips} role="group" aria-label="Rating">
          {RATINGS.map((r) => (
            <Chip key={r} selected={rating === r} onClick={() => setRating(r)}>
              {r}
            </Chip>
          ))}
        </div>
      </div>
      <label className={s.field}>
        <span className={s.fieldLabel}>Feedback</span>
        <TextArea aria-label="Feedback for the intern" placeholder="A line for the intern" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      {step !== null && <KaiWorking steps={['Reading the log', 'Drafting feedback']} current={step} />}
      {drafted && step === null && <p className={s.aiNote}>Drafted by KAI from this log · edit before you send</p>}
      <div className={s.actions}>
        <Button variant="ai" size="sm" onClick={draft} disabled={step !== null}>
          {drafted ? 'Redraft feedback' : 'Draft feedback'}
        </Button>
        <span className={s.spacer} />
        <Button size="sm" onClick={() => onDecide(log, 'redo', note)}>
          Ask to redo
        </Button>
        <Button size="sm" variant="primary" onClick={() => onDecide(log, 'approved', note)}>
          Approve
        </Button>
      </div>
    </div>
  );
}

const STATE_BADGE = {
  waiting: { label: 'Waiting for you', tone: 'warning' },
  approved: { label: 'Approved', tone: 'success' },
  redo: { label: 'Redo asked', tone: 'info' },
  missing: { label: 'Not logged', tone: 'danger' },
} as const;

/** Faculty · Placements · Internship reviews (Ken42): weekly logs from interning mentees, reviewed inline. */
export function InternshipReviews() {
  usePageBreadcrumb('Placements / Internship reviews');
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab') as Tab | null;
  const tab: Tab = raw && TABS.includes(raw) ? raw : 'review';
  const [logs, setLogs] = useState<WeeklyLog[]>(LOGS);
  const [open, setOpen] = useState<string | null>(null);
  const [reminded, setReminded] = useState<Set<string>>(new Set());
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const toReview = logs.filter((l) => l.state === 'waiting');
  const missing = logs.filter((l) => l.state === 'missing');
  const sent = logs.filter((l) => l.state !== 'missing');
  const interning = INTERNS.filter((i) => i.state !== 'done').length;
  const proofsDue = PROOFS.filter((p) => !p.signed).length;

  const setTab = (id: Tab) => {
    setOpen(null);
    setParams(id === 'review' ? {} : { tab: id }, { replace: true });
  };
  const decide = (l: WeeklyLog, d: 'approved' | 'redo') => {
    const before = logs;
    setLogs((list) => list.map((x) => (x.id === l.id ? { ...x, state: d } : x)));
    setOpen(null);
    setToast({ message: `${d === 'approved' ? 'Approved' : 'Redo asked'} · ${l.mentee.name}, week ${l.week}`, undo: () => setLogs(before) });
  };
  const remind = (name: string, id: string) => {
    setReminded((r) => new Set(r).add(id));
    setToast({ message: `Reminder sent to ${name}` });
  };

  const rows = tab === 'review' ? toReview : tab === 'missing' ? missing : sent;

  return (
    <div className={s.page}>
      <PageHeader title="Internship reviews" kaiLine={false} />
      <StatStrip
        variant="compact"
        label="Internships at a glance"
        stats={[
          { label: 'Interning now', value: interning },
          { label: 'Logs to review', value: toReview.length, tone: toReview.length ? 'warning' : undefined },
          { label: 'Weeks not logged', value: missing.length, tone: missing.length ? 'danger' : undefined },
          { label: 'Proofs to sign off', value: proofsDue },
        ]}
      />
      <section className={s.card} aria-labelledby="logs-title">
        <div className={s.cardHead}>
          <h2 id="logs-title" className={s.cardTitle}>
            <span className={s.tile} aria-hidden="true">
              <Icon name="task" size={16} />
            </span>
            Weekly logs waiting for you
          </h2>
        </div>
        <Tabs<Tab>
          label="Weekly logs"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'review', label: 'To review', count: toReview.length },
            { id: 'missing', label: 'Not logged', count: missing.length },
            { id: 'all', label: 'All logs', count: sent.length },
            { id: 'proofs', label: 'Proofs', count: PROOFS.length },
            { id: 'interns', label: 'Interns', count: INTERNS.length },
          ]}
        />

        {tab === 'proofs' ? (
          <ProofsTable />
        ) : tab === 'interns' ? (
          <InternsTable />
        ) : rows.length === 0 ? (
          <EmptyState icon="check" title={tab === 'missing' ? 'Every week is logged' : 'All caught up'} />
        ) : (
          <ul className={s.list}>
            {rows.map((l) => {
              const isOpen = open === l.id;
              const badge = STATE_BADGE[l.state];
              return (
                <Fragment key={l.id}>
                  <li>
                    <div className={s.row}>
                      <Avatar initials={l.mentee.initials} />
                      <div className={s.rowMain}>
                        <div className={s.rowTop}>
                          <span className="label-md text-primary">{l.mentee.name}</span>
                          <span className="body-xs text-tertiary">
                            Week {l.week} · {l.range}
                          </span>
                          <Badge tone={badge.tone}>{badge.label}</Badge>
                          {l.late && <Badge tone="danger">Late</Badge>}
                        </div>
                        {l.summary && <p className={s.rowLine}>{l.summary}</p>}
                        <p className={s.rowMeta}>
                          {l.company}
                          {l.sent ? ` · sent ${l.sent}` : ` · ${l.mentee.roll}`}
                        </p>
                      </div>
                      <div className={s.rowActions}>
                        {l.state === 'waiting' && (
                          <Button size="sm" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : l.id)}>
                            {isOpen ? 'Close' : 'Review'}
                          </Button>
                        )}
                        {l.state === 'missing' && (
                          <Button size="sm" icon="bell" disabled={reminded.has(l.id)} onClick={() => remind(l.mentee.name, l.id)}>
                            {reminded.has(l.id) ? 'Reminded' : 'Remind'}
                          </Button>
                        )}
                      </div>
                    </div>
                  </li>
                  {isOpen && (
                    <li>
                      <LogReview log={l} onDecide={decide} />
                    </li>
                  )}
                </Fragment>
              );
            })}
          </ul>
        )}
      </section>
      {toast && <Toast message={toast.message} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}

function ProofsTable() {
  return (
    <div className={`${t.wrap} ${s.tableScroll}`}>
      <table className={t.table}>
        <thead>
          <tr>
            <th scope="col">Intern</th>
            <th scope="col">Proof</th>
            <th scope="col">Company</th>
            <th scope="col">Uploaded</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {PROOFS.map((p) => (
            <tr key={p.id}>
              <td>
                <span className={s.person}>
                  <Avatar initials={p.mentee.initials} size="sm" />
                  <span className="label-md">{p.mentee.name}</span>
                </span>
              </td>
              <td>{p.kind}</td>
              <td>{p.company}</td>
              <td>{p.uploaded}</td>
              <td>
                <Badge tone={p.signed ? 'success' : 'warning'}>{p.signed ? 'Signed off' : 'To sign off'}</Badge>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function InternsTable() {
  return (
    <div className={`${t.wrap} ${s.tableScroll}`}>
      <table className={t.table}>
        <thead>
          <tr>
            <th scope="col">Intern</th>
            <th scope="col">Company</th>
            <th scope="col">Cycle</th>
            <th scope="col">Weeks logged</th>
            <th scope="col">Status</th>
          </tr>
        </thead>
        <tbody>
          {INTERNS.map((i) => {
            const pct = Math.round((i.logged / i.weeks) * 100);
            return (
              <tr key={i.mentee.id + i.cycle}>
                <td>
                  <span className={s.person}>
                    <Avatar initials={i.mentee.initials} size="sm" />
                    <span className={s.personText}>
                      <span className="label-md">{i.mentee.name}</span>
                      <span className="body-xs text-tertiary">{i.mentee.roll}</span>
                    </span>
                  </span>
                </td>
                <td>{i.company}</td>
                <td>{i.cycle}</td>
                <td>
                  <span className={s.bar}>
                    <Progress value={pct} tone={i.state === 'behind' ? 'warning' : 'success'} width={80} label={`${i.mentee.name} weeks logged`} />
                    <span className={`body-xs ${s.num}`}>
                      {i.logged}/{i.weeks}
                    </span>
                  </span>
                </td>
                <td>
                  {i.state === 'behind' ? (
                    <span className={s.person}>
                      <Badge tone="warning">Behind</Badge>
                      <InfoTip label="Why behind" size={14}>
                        {i.weeks - i.logged} weeks not logged
                      </InfoTip>
                    </span>
                  ) : (
                    <Badge tone={i.state === 'done' ? 'neutral' : 'success'}>{i.state === 'done' ? 'Finished' : 'On track'}</Badge>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
