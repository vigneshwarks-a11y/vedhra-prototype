import { useCallback, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { awaitingMe, briefFor, useBrief } from '@/screens/admin/brief/briefStore';
import { DecisionsInTasks } from '@/screens/admin/brief/Decisions';
import { Button } from '@/components/Button';
import { BackLink, Dialog, EmptyState, PageHeader, Tabs, TextArea, Toast } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { useAdminRole } from '@/screens/admin/adminRole';
import {
  assignerOf,
  childrenOf,
  complete,
  delegate,
  DEPARTMENTS,
  dueLabel,
  holderIsMe,
  OFFICES,
  personName,
  shortName,
  suggestedUnits,
  timeAgoShort,
  useAssignments,
  chainOf,
  decide,
  levelOf,
  metricProgress,
  taskCompletion,
  originChip,
  whereLabel,
  type Assignment,
} from './assignStore';
import { ProactiveAlerts } from '@/screens/admin/proactive/ProactiveAlerts';
import { openCount, useProactive } from '@/screens/admin/proactive/proactiveStore';
import { TASK_PANELS, panelReplaces } from './taskPanels';
import { sendLines, type ScenarioKey } from '@/screens/admin/journeys/budget/fy28';
import { WorkCard } from './ForYouWork';
import { ChainOverview } from '@/screens/admin/journeys/retention/ChainOverview';
import { OverdueChip } from '@/screens/admin/proactive/RoleInsights';
import s from './assign.module.css';

/** Tasks: the list (with me, assigned by me, done), or one task when the route has an id. */
export function Assigned() {
  const { id } = useParams();
  return id ? <Task id={id} /> : <TaskList />;
}

type Group = 'decisions' | 'alerts' | 'mine' | 'sent' | 'done';

function TaskList() {
  const st = useAssignments();
  const role = useAdminRole();
  const all = Object.values(st).sort((a, b) => b.steps[b.steps.length - 1].at - a.steps[a.steps.length - 1].at);
  const mine = all.filter((a) => a.status === 'open' && holderIsMe(a.holder, role.key));
  const sent = all.filter((a) => a.status === 'open' && assignerOf(a) === role.key);
  const done = all.filter((a) => a.status === 'done' && (holderIsMe(a.holder, role.key) || assignerOf(a) === role.key));
  const bst = useBrief();
  const approvals = mine.filter((a) => a.kind === 'approval');
  const decCount = role.lite ? approvals.length : briefFor(bst, role.id).length + awaitingMe(bst, role.id).length + approvals.length;
  const alertCount = openCount(role.key, useProactive(), st);
  const [params, setParams] = useSearchParams();
  const asked = params.get('tab') as Group | null;
  const tab: Group = asked ?? (approvals.length ? 'decisions' : mine.length ? 'mine' : decCount ? 'decisions' : sent.length ? 'sent' : 'mine');
  const setTab = (g: Group) => setParams({ tab: g }, { replace: true });
  const rows = tab === 'mine' ? mine : tab === 'sent' ? sent : done;


  return (
    <div className={s.listPage}>
      <PageHeader title="Tasks" subtitle="Decisions waiting for you, work assigned to you, and what you handed out" kaiLine={false} />
      <Tabs
        label="Tasks"
        value={tab}
        onChange={setTab}
        items={[
          ...(role.lite && !decCount ? [] : [{ id: 'decisions' as const, label: `Decisions (${decCount})` }]),
          ...(role.lite && !alertCount ? [] : [{ id: 'alerts' as const, label: `KAI alerts (${alertCount})` }]),
          { id: 'mine', label: `With me (${mine.length})` },
          { id: 'sent', label: `Assigned by me (${sent.length})` },
          { id: 'done', label: `Done (${done.length})` },
        ]}
      />
      {/* Chairman's Tasks (overall flow): where each item sits in the chain; KAI flags anything overdue */}
      {tab === 'sent' && <ChainOverview me={role.key} />}
      {tab === 'decisions' ? (
        <>
          {approvals.length > 0 && (
            <section aria-label="Sent to you for approval" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-8)' }}>
              <h2 className="label-md">Sent to you for approval</h2>
              <div className={s.fyGrid}>
                {approvals.map((a) => (
                  <WorkCard key={a.id} a={a} me={role.key} />
                ))}
              </div>
            </section>
          )}
          {role.key === 'super' && (
            <p className="body-sm">
              <Link to="/admin/chair/decisions" className="label-md" style={{ color: 'var(--text-link)' }}>
                Decisions & Approvals: alternatives, KAI recommendation, workflow →
              </Link>
            </p>
          )}
          {!role.lite && <DecisionsInTasks />}
        </>
      ) : tab === 'alerts' ? (
        <ProactiveAlerts />
      ) : rows.length === 0 ? (
        <EmptyState
          icon="check"
          title={tab === 'mine' ? 'Nothing assigned to you' : tab === 'sent' ? 'Nothing you assigned is open' : 'Nothing done yet'}
          body={role.key === 'super' ? 'Assign items from “What requires your attention” in the cockpit.' : undefined}
        />
      ) : (
        <ul className={s.list}>
          {rows.map((a) => (
            <li key={a.id}>
              <Link to={`/admin/assigned/${a.id}`} className={s.listRow}>
                <span className={s.listMain}>
                  <span className="label-md">{a.title}</span>
                  <span className="body-xs text-tertiary">
                    {tab === 'mine'
                      ? `${originChip(a, st)} · ${a.area} · reply by ${dueLabel(a.due)}`
                      : tab === 'sent'
                        ? `To ${personName(a.holder)} · ${a.area} · reply by ${dueLabel(a.due)}`
                        : `${a.area} · ${a.steps[a.steps.length - 1].note ?? ''}`}
                  </span>
                </span>
                <OverdueChip a={a} />
                <Badge tone={a.status === 'done' ? 'success' : 'info'}>{whereLabel(a, st)}</Badge>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Task({ id }: { id: string }) {
  const st = useAssignments();
  const role = useAdminRole();
  const a = st[id];
  const [mode, setMode] = useState<'assign' | 'done' | null>(null);
  const [picked, setPicked] = useState<string[]>([]);
  const [note, setNote] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const close = useCallback(() => {
    setMode(null);
    setPicked([]);
    setNote('');
  }, []);

  const involvedIn = (x: Assignment | undefined): boolean =>
    !!x && (role.key === 'super' || holderIsMe(x.holder, role.key) || x.steps.some((y) => y.by === role.key) || involvedIn(x.parentId ? st[x.parentId] : undefined));
  if (!a || !involvedIn(a))
    return (
      <div className={s.page}>
        <BackLink to="/admin/assigned">Tasks</BackLink>
        <EmptyState icon="user" title="Not assigned to you" body="This piece of work is with someone else." />
      </div>
    );

  const mine = a.status === 'open' && holderIsMe(a.holder, role.key);
  const kids = childrenOf(a.id, st);
  const from = assignerOf(a);
  const fromLabel = from === 'super' ? 'the Chairman' : shortName(from);
  // A department head replies; everyone above can also assign it to the departments and offices it concerns
  // FY 2027-28 budget: the Finance Head sends each department its own lines from the draft (not a plain copy), so the
  // HOD proposes line by line and the tracker moves (Rubina 6.1)
  const fy = (a.data as { fy28?: string; chosen?: ScenarioKey; sent?: boolean } | undefined) ?? {};
  const fyDraft = mine && fy.fy28 === 'draft';
  const canAssign = mine && role.key !== 'dept' && !fyDraft;
  const already = new Set(kids.map((k) => k.holder));
  const suggested = suggestedUnits(a.itemId, a.area).filter((u) => u !== role.key && !already.has(u));
  const openAssign = () => {
    setPicked(suggested);
    setMode('assign');
  };
  const toggle = (k: string) => setPicked((p) => (p.includes(k) ? p.filter((x) => x !== k) : [...p, k]));
  const groups = [...new Set(DEPARTMENTS.map((d) => d.group))];

  return (
    <div className={s.page}>
      <BackLink to="/admin/assigned">Tasks</BackLink>
      <PageHeader overline={`${[...chainOf(a, st), levelOf(a.holder)].join(' → ')} · ${a.kind === 'approval' ? 'Sent up' : a.approved ? 'Approved' : 'Assigned'} by ${shortName(from)} · ${a.area}`} title={a.title} kaiLine={false} actions={<Badge tone={a.status === 'done' ? 'success' : 'info'}>{whereLabel(a, st)}</Badge>} />

      <section className={s.card} aria-label="The task">
        <dl className={s.facts}>
          {a.happened && (
            <div>
              <dt className="body-xs">What happened</dt>
              <dd className="body-sm">{a.happened}</dd>
            </div>
          )}
          {a.recommend && (
            <div>
              <dt className="body-xs">KAI recommends</dt>
              <dd className="body-sm">{a.recommend}</dd>
            </div>
          )}
          {a.impact && (
            <div>
              <dt className="body-xs">Impact</dt>
              <dd className="body-sm">{a.impact}</dd>
            </div>
          )}
          <div>
            <dt className="body-xs">Reply to {fromLabel} by</dt>
            <dd className="body-sm">{dueLabel(a.due)}</dd>
          </div>
        </dl>
        <span className={s.acts}>
          <Link to={a.link} className="label-sm">
            See the evidence →
          </Link>
        </span>
        {a.metric && (
          <p className="body-sm">
            <strong>{a.metric.label}:</strong> {a.metric.baseline}
            {a.metric.unit ?? ''} at the start · now {a.metric.current}
            {a.metric.unit ?? ''} · target {a.metric.target}
            {a.metric.unit ?? ''} ({Math.round((metricProgress(a) ?? 0) * 100)}% of the way)
            {(() => {
              // Task completion is shown apart from the outcome: work done under it never moves the measure (Gap 1)
              const tc = taskCompletion(a.id, st);
              return tc.total ? ` · tasks under it: ${tc.done} of ${tc.total} done (does not move ${a.metric.label.toLowerCase()})` : '';
            })()}
          </p>
        )}
        {mine && a.kind === 'approval' && (
          <label className={s.field}>
            <span className="label-sm">Note (optional; sent back with your decision)</span>
            <TextArea aria-label="Decision note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
        )}
        {mine && a.kind === 'approval' && (
          <span className={s.acts}>
            <Button variant="primary" icon="check" onClick={() => decide(a.id, role.key, 'approved', note)}>
              Approve
            </Button>
            <Button variant="secondary" icon="close" onClick={() => decide(a.id, role.key, 'returned', note || 'Please revise and resend.')}>
              Send back
            </Button>
          </span>
        )}
        {a.kind === 'approval' && a.decision && (
          <p className="body-sm">
            <Badge tone={a.decision === 'approved' ? 'success' : 'warning'}>{whereLabel(a, st)}</Badge>
          </p>
        )}
        {mine && a.kind !== 'approval' && (
          <span className={s.acts}>
            {fyDraft && !fy.sent && (
              <Button
                variant="primary"
                icon="send"
                onClick={() => {
                  sendLines(a.id, fy.chosen ?? 'base', role.key);
                  setToast('Sent each department its lines from the draft. Dr. Suresh Rao has the School of Computing’s lines in his Tasks.');
                }}
              >
                Send each department its lines
              </Button>
            )}
            {canAssign && (
              <Button variant={kids.length ? 'secondary' : 'primary'} icon="users" onClick={openAssign}>
                {kids.length ? 'Assign to more departments' : 'Assign to departments'}
              </Button>
            )}
            {!panelReplaces(a) && (
              <Button variant={canAssign && !kids.length ? 'secondary' : 'primary'} icon="check" onClick={() => setMode('done')}>
                Mark done and reply to {fromLabel}
              </Button>
            )}
          </span>
        )}
      </section>

      {/* Retention journey (review 18 Dec, section 7): the VC asks KAI for the plan; the HOD hands the cohort to a mentor */}
      {TASK_PANELS.filter((x) => x.match(a)).map(({ id: k, Panel }) => (
        <Panel key={k} a={a} />
      ))}

      {kids.length > 0 && (
        <section className={s.card} aria-label="Departments working on it">
          <h2 className="label-md">{`Departments and offices working on it · ${kids.filter((k) => k.status === 'done').length} of ${kids.length} replied`}</h2>
          <ul className={s.list}>
            {kids.map((k) => {
              const last = k.steps[k.steps.length - 1];
              return (
                <li key={k.id}>
                  <Link to={`/admin/assigned/${k.id}`} className={s.listRow}>
                    <span className={s.listMain}>
                      <span className="label-md">{personName(k.holder)}</span>
                      <span className="body-xs text-secondary">{k.status === 'done' ? `“${last.note}” · ${timeAgoShort(last.at)}` : `Reply by ${dueLabel(k.due)}`}</span>
                    </span>
                    <Badge tone={k.status === 'done' ? 'success' : 'neutral'}>{k.status === 'done' ? 'Replied' : 'Working on it'}</Badge>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      <section className={s.card} aria-label="Where it has been">
        <h2 className="label-md">Where it has been</h2>
        <ol className={s.steps}>
          {a.steps.map((x, i) => (
            <li key={i} className={s.step}>
              <span className={s.stepIcon} aria-hidden="true">
                <Icon name={x.what === 'Done' ? 'check' : 'user'} size={14} />
              </span>
              <span>
                <p className="body-sm">
                  {x.what === 'Done' ? `${personName(x.by)} marked it done` : x.what === 'Progress' ? `${personName(x.by)} updated progress` : x.what === 'Sent up' ? `${personName(x.by)} sent it to ${personName(x.to!)} for approval` : x.what === 'Approved' ? `${personName(x.by)} approved it` : x.what === 'Returned' ? `${personName(x.by)} sent it back` : i === 0 && a.approved ? `${personName(x.by)} approved it and handed it to ${personName(x.to!)}` : `${personName(x.by)} assigned it to ${personName(x.to!)}`}
                  <span className="text-tertiary"> · {timeAgoShort(x.at)}</span>
                </p>
                {x.note && <p className="body-sm text-secondary">“{x.note}”</p>}
              </span>
            </li>
          ))}
        </ol>
      </section>

      <Dialog
        open={!!mode}
        onClose={close}
        title={mode === 'assign' ? 'Assign to departments' : `Mark done and reply to ${fromLabel}`}
        description={
          mode === 'assign'
            ? 'Each gets its own copy on KAI home and replies to you. KAI ticked the ones this item names; change it as you need.'
            : kids.some((k) => k.status !== 'done')
              ? `${kids.filter((k) => k.status !== 'done').length} still working on it. You can reply now or wait for them.`
              : `Your reply goes to ${fromLabel}.`
        }
        width={560}
        footer={
          <>
            <Button onClick={close}>Cancel</Button>
            {mode === 'assign' ? (
              <Button
                variant="primary"
                disabled={!picked.length}
                onClick={() => {
                  delegate(a.id, role.key, picked, note);
                  setToast(`Assigned to ${picked.length} ${picked.length === 1 ? 'department or office' : 'departments and offices'}.`);
                  close();
                }}
              >
                {`Assign${picked.length ? ` (${picked.length})` : ''}`}
              </Button>
            ) : (
              <Button
                variant="primary"
                disabled={!note.trim()}
                onClick={() => {
                  complete(a.id, role.key, note);
                  setToast(`Marked done. ${fromLabel === 'the Chairman' ? 'The Chairman' : fromLabel} can see your reply.`);
                  close();
                }}
              >
                Send reply
              </Button>
            )}
          </>
        }
      >
        <div className={s.form}>
          {mode === 'assign' && (
            <div className={s.picker}>
              {suggested.length > 0 && (
                <fieldset className={s.pickGroup}>
                  <legend className="label-sm">Suggested by KAI</legend>
                  {suggested.map((k) => (
                    <Check key={k} k={k} label={personName(k)} picked={picked} toggle={toggle} />
                  ))}
                </fieldset>
              )}
              <fieldset className={s.pickGroup}>
                <legend className="label-sm">Offices</legend>
                {OFFICES.filter((k) => k !== role.key && !already.has(k) && !suggested.includes(k)).map((k) => (
                  <Check key={k} k={k} label={personName(k)} picked={picked} toggle={toggle} />
                ))}
              </fieldset>
              {groups.map((g) => (
                <fieldset key={g} className={s.pickGroup}>
                  <legend className="label-sm">{g}</legend>
                  {DEPARTMENTS.filter((d) => d.group === g && !already.has(d.key) && !suggested.includes(d.key)).map((d) => (
                    <Check key={d.key} k={d.key} label={personName(d.key)} picked={picked} toggle={toggle} />
                  ))}
                </fieldset>
              ))}
            </div>
          )}
          <label className={s.field}>
            <span className="label-sm">{mode === 'assign' ? 'Note (optional)' : 'What was done'}</span>
            <TextArea aria-label={mode === 'assign' ? 'Note' : 'Reply'} rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
          </label>
        </div>
      </Dialog>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}

function Check({ k, label, picked, toggle }: { k: string; label: string; picked: string[]; toggle: (k: string) => void }) {
  return (
    <label className={`body-sm ${s.check}`}>
      <input type="checkbox" checked={picked.includes(k)} onChange={() => toggle(k)} />
      {label}
    </label>
  );
}
