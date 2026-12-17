import { useMemo, useState } from 'react';
import { InfoTip } from '@/components/InfoTip';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Card, StatStrip } from '@/components/composites';
import { EmptyState, PageHeader, SelectField, Tabs, Toast } from '@/components/controls';
import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';
import { IconButton, Badge } from '@/components/primitives';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { GROUPS, MISSING, TODAY, TEAMS, TYPES, URGENT, type SupportCase, type TypeId } from '@/data/supportRequests.sample';
import { cap, counts, supportStore, teamOf, nowTime, useCases, when } from './support/store';
import { AttachIcon, ChannelTag, MailIcon, ResTag, StatusBadge, Thread, cx } from './support/parts';
import { ReplyAssist, type AssistAction } from '@/components/kai/ReplyAssist';
import { CallbackCard, OverdueCard } from '@/screens/shared/handover/HandoverParts';
import { CLOCK, daysLate } from '@/data/supportHandover.sample';
import s from './Support.module.css';


type Tab = 'all' | 'open' | 'you' | 'resolved';

/**
 * F12 Service & Support · request flow. History of requests (tabs + filters), a detail page per
 * request with the conversation and KAI reply help, and the KAI "Raise a request" panel.
 * Routes: /support, /support/:requestId.
 */
export function Support() {
  const { requestId } = useParams();
  const cases = useCases();
  const [toast, setToast] = useState<string | null>(null);
  const goRaise = useNavigate();
  // Raise a request is its own screen (not the chat panel)
  const openRaise = (type?: TypeId) => goRaise(`/support/new${type ? `?type=${type}` : ''}`);
  const launcher = useMemo(
    () => ({
      context: 'About Service & Support',
      suggestions: ['What is the status of my open tickets?', 'Help me raise a request'] as [string, string],
    }),
    [],
  );
  useKaiLauncher(launcher);
  const c = requestId ? cases.find((x) => x.id === requestId) : undefined;
  usePageBreadcrumb(c ? `Service & Support / ${c.id}` : 'Service & Support');

  return (
    <div className={s.page}>
      {requestId && c ? (
        <CaseDetail key={c.id} c={c} onRaise={openRaise} toast={setToast} />
      ) : requestId ? (
        <EmptyState
          icon="search"
          title={`${requestId} isn’t in your request history`}
          action={
            <Button size="sm" to="/support">
              Back to request history
            </Button>
          }
        />
      ) : (
        <History cases={cases} onRaise={() => openRaise()} />
      )}
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

/** Days an open request waiting on a team is past that team’s reply time (0 = on time) */
const lateOf = (c: SupportCase) => (c.status !== 'resolved' && (c.res.state === 'raised' || c.res.state === 'waiting') && !c.escalated ? daysLate(c.day, TODAY, teamOf(c).sla) : 0);

/* ── Request history ── */
function lastLine(c: SupportCase) {
  for (let i = c.thread.length - 1; i >= 0; i--) {
    const x = c.thread[i];
    if (x.k === 'staff') return `${TEAMS[x.team].person}: ${x.text}`;
    if (x.k === 'me') return `You: ${x.text}`;
  }
  return '';
}

function History({ cases, onRaise }: { cases: SupportCase[]; onRaise: () => void }) {
  const [tab, setTab] = useState<Tab>('all');
  const [ftype, setFtype] = useState<'all' | TypeId>('all');
  const [fchan, setFchan] = useState<'all' | SupportCase['channel']>('all');
  const n = counts(cases);
  const rows = cases.filter(
    (c) =>
      (tab === 'all' || (tab === 'open' && c.status !== 'resolved') || (tab === 'you' && c.status === 'you') || (tab === 'resolved' && c.status === 'resolved')) &&
      (ftype === 'all' || c.type === ftype) &&
      (fchan === 'all' || c.channel === fchan),
  );
  const clear = () => {
    setTab('all');
    setFtype('all');
    setFchan('all');
  };

  return (
    <>
      <PageHeader
        title="Service & Support"
        subtitle="Raise a request with KAI"
        actions={
          <>
            <Button variant="primary" icon="plus" onClick={onRaise}>
              Raise a request
            </Button>
            <KaiTaskButton task="support" />
          </>
        }
      />
      <StatStrip
        label="Summary"
        variant="compact"
        metaInline
        stats={[
          { label: 'Open', value: n.open, meta: 'requests' },
          { label: 'Waiting on you', value: n.you, meta: 'need your reply', tone: n.you ? 'warning' : undefined },
          { label: 'Resolved', value: n.resolved, meta: 'requests' },
          { label: 'Closed by KAI', value: n.kai, meta: 'no ticket needed' },
        ]}
      />
      <Card className={s.historyCard} aria-labelledby="srHistTitle">
        <div className={s.histHead}>
          <h2 id="srHistTitle" className="heading-sm text-primary">
            Your requests
          </h2>
          <InfoTip>Only requests you raised. Students raise theirs in the student portal, and you never see them here.</InfoTip>
        </div>
        <Tabs<Tab>
          label="Filter by status"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'all', label: 'All', count: n.all },
            { id: 'open', label: 'Open', count: n.open },
            { id: 'you', label: 'Waiting on you', count: n.you },
            { id: 'resolved', label: 'Resolved', count: n.resolved },
          ]}
        />
        <div className={s.filters}>
          <SelectField<'all' | TypeId> label="Case type" size="sm" value={ftype} onChange={setFtype} active={ftype !== 'all'}>
            <option value="all">All case types</option>
            {GROUPS.map((g) => (
              <optgroup key={g.label} label={g.label}>
                {g.types.map((t) => (
                  <option key={t} value={t}>
                    {TYPES[t].label}
                  </option>
                ))}
              </optgroup>
            ))}
          </SelectField>
          <SelectField<'all' | SupportCase['channel']>
            label="Channel"
            size="sm"
            value={fchan}
            onChange={setFchan}
            active={fchan !== 'all'}
            options={[
              { value: 'all', label: 'All channels' },
              { value: 'kai', label: 'KAI chat' },
              { value: 'email', label: 'Email' },
              { value: 'chat', label: 'Live chat' },
              { value: 'callback', label: 'Callback' },
            ]}
          />
          <span className={s.spacer} />
          <span className="body-xs text-tertiary">
            {rows.length} of {n.all} requests
          </span>
        </div>
        {rows.length ? (
          <div className={s.rows}>
            {rows.map((c) => {
              const T = TYPES[c.type];
              return (
                <Link key={c.id} to={`/support/${c.id}`} className={s.row}>
                  <div className={s.rowMain}>
                    <p className={cx('label-sm', s.rowMeta)}>
                      <span className="tabular">{c.id}</span>
                      <span aria-hidden="true">·</span>
                      <Icon name={T.icon} size={14} />
                      <span>{T.label}</span>
                    </p>
                    <p className="label-md text-primary">{c.title}</p>
                    <p className={cx('body-sm text-secondary', s.rowPreview)}>{lastLine(c)}</p>
                    <div className={s.rowTags}>
                      <ChannelTag c={c} />
                      <ResTag c={c} />
                      {lateOf(c) > 0 && (
                        <span className={cx('label-sm', s.tag, s.tagWarn)}>
                          <Icon name="clock" size={12} />
                          Past reply time · talk to a person
                        </span>
                      )}
                    </div>
                  </div>
                  <div className={s.rowSide}>
                    <span className="body-xs text-tertiary">{when(c.day, c.time)}</span>
                    <StatusBadge c={c} />
                  </div>
                </Link>
              );
            })}
          </div>
        ) : (
          <EmptyState
            icon="search"
            title="No requests match"
            body="Try another tab or case type."
            action={
              <Button size="sm" onClick={clear}>
                Clear filters
              </Button>
            }
          />
        )}
      </Card>
    </>
  );
}

/* ── Request detail ── */
type Reply = { text: string; files: string[]; kai: boolean };
const EMPTY_REPLY: Reply = { text: '', files: [], kai: false };
type RKind = 'answer' | 'when' | 'update' | 'urgent';

const staffFirst = (c: SupportCase) => {
  const m = [...c.thread].reverse().find((x) => x.k === 'staff');
  return m && m.k === 'staff' ? TEAMS[m.team].person.split(' ')[0] : null;
};

function replyDraft(c: SupportCase, kind: RKind) {
  const first = staffFirst(c);
  const hi = first ? `Hi ${first},` : 'Hi,';
  const sign = '\n\nThanks,\nMallika';
  if (kind === 'answer') {
    if (c.id === 'SR-2043') return `${hi}\n\nThanks for this. I’ve attached the signed roll call sheet for PSY-301 on Thu 20 Nov. I’ll ask Dr. Rao to approve the reopening today so the session can open for 24 hours.${sign}`;
    return `${hi}\n\nThanks for getting back to me. Here’s what you asked for:${sign}`;
  }
  if (kind === 'when') return `${hi}\n\nThanks for looking into this. Could you let me know roughly when it will be done?${sign}`;
  if (kind === 'update')
    return `${hi}\n\n${first ? `Thanks for your last update. Could you tell me where ${c.id} stands now?` : `Could you share an update on ${c.id} (${c.title})? I haven’t heard back yet.`}${sign}`;
  return `${hi}\n\n${URGENT[c.type] ?? 'This is holding up my teaching work this week.'} Could this be prioritised?${sign}`;
}
function CaseDetail({ c, onRaise, toast }: { c: SupportCase; onRaise: (t: TypeId) => void; toast: (m: string) => void }) {
  const navigate = useNavigate();
  const T = TYPES[c.type];
  const team = teamOf(c);
  const closed = c.status === 'resolved';
  const [r, setR] = useState<Reply>(EMPTY_REPLY);
  const first = staffFirst(c);
  const draft = (kind: RKind): AssistAction => ({
    id: kind,
    kind: 'draft',
    label: { answer: `Draft a reply to ${first}`, when: 'Ask when it will be done', update: 'Ask for an update', urgent: 'Explain why it’s urgent' }[kind as 'answer'],
    draft: () => replyDraft(c, kind),
  });
  const actions: AssistAction[] = [
    ...(c.res.state === 'replied' ? [draft('answer'), draft('when')] : [draft('update'), draft('urgent')]),
    { id: 'missing', kind: 'check', label: 'Check what’s missing', check: () => MISSING[c.type] ?? `Nothing obvious is missing. A screenshot or file usually helps the ${team.name}.` },
  ];

  const sendReply = () => {
    if (!r.text.trim() && !r.files.length) return;
    supportStore.update(c.id, (x) => ({
      ...x,
      thread: [...x.thread, { k: 'me', day: TODAY, time: nowTime(), text: r.text.trim(), files: r.files, kaiDraft: r.kai }],
      ...(x.res.state === 'replied' ? { res: { state: 'waiting' as const, team: x.res.team }, status: 'progress' as const } : {}),
    }));
    setR(EMPTY_REPLY);
    toast(`Reply sent to the ${team.name}`);
  };
  const closeReq = () => {
    supportStore.update(c.id, (x) => ({
      ...x,
      status: 'resolved',
      res: { state: 'user', team: 'team' in x.res ? x.res.team : undefined, at: TODAY },
      thread: [...x.thread, { k: 'ev', day: TODAY, time: nowTime(), icon: 'ok', lead: '', strong: 'Closed by you' }],
    }));
    setR(EMPTY_REPLY);
    toast(`${c.id} closed`);
  };
  const fileToast = () => toast('File preview isn’t part of this prototype');
  /* Talk to a person: overdue requests, callbacks */
  const late = c.status !== 'resolved' && (c.res.state === 'raised' || c.res.state === 'waiting') ? daysLate(c.day, TODAY, team.sla) : 0;
  const teamKey = 'team' in c.res && c.res.team ? c.res.team : T.team;
  const handover = (mode: 'chat' | 'callback') => navigate(`/support/new?escalate=${c.id}&mode=${mode}&from=${encodeURIComponent(`/support/${c.id}`)}`);
  const escalate = (to: string, reason: string, note: string) => {
    supportStore.update(c.id, (x) => ({
      ...x,
      escalated: { to, reason, day: TODAY, time: CLOCK },
      thread: [
        ...x.thread,
        ...(note ? [{ k: 'me' as const, day: TODAY, time: CLOCK, text: note }] : []),
        { k: 'ev' as const, day: TODAY, time: CLOCK, icon: 'up' as const, lead: `You escalated this (${reason.charAt(0).toLowerCase()}${reason.slice(1)}) to `, strong: to },
      ],
    }));
    toast(`Escalated to ${to}. The ${team.name} has been told.`);
  };
  const moveCallback = (slot: string) => {
    supportStore.update(c.id, (x) =>
      x.callback ? { ...x, callback: { ...x.callback, slot }, thread: [...x.thread, { k: 'callback', day: TODAY, time: CLOCK, slot, phone: x.callback.phone, state: 'rescheduled', teamName: x.callback.teamName }] } : x,
    );
    toast(`Callback moved to ${slot}`);
  };
  const cancelCallback = () => {
    supportStore.update(c.id, (x) =>
      x.callback ? { ...x, callback: { ...x.callback, state: 'cancelled' }, thread: [...x.thread, { k: 'callback', day: TODAY, time: CLOCK, slot: x.callback.slot, phone: x.callback.phone, state: 'cancelled', teamName: x.callback.teamName }] } : x,
    );
    toast('Callback cancelled. The request stays open.');
  };
  const confirmFixed = (fixed: boolean) => {
    if (c.res.state !== 'solved') return;
    const tm = c.res.team;
    supportStore.update(c.id, (x) =>
      fixed
        ? { ...x, status: 'resolved', res: { state: 'staff', team: tm, at: TODAY }, thread: [...x.thread, { k: 'ev', day: TODAY, time: nowTime(), icon: 'ok', lead: 'You confirmed it’s fixed. ', strong: `Closed by ${TEAMS[tm].name}` }] }
        : { ...x, status: 'progress', res: { state: 'waiting', team: tm }, thread: [...x.thread, { k: 'ev', day: TODAY, time: nowTime(), icon: 'up', lead: 'You said it isn’t fixed. Reopened for ', strong: TEAMS[tm].name }] },
    );
    toast(fixed ? `${c.id} closed. Thanks for confirming.` : `${c.id} reopened. ${TEAMS[tm].name} has been told.`);
    if (!fixed) setTimeout(() => document.querySelector<HTMLTextAreaElement>('textarea')?.focus(), 50);
  };

  let next: { title: string; body: string };
  if (c.res.state === 'replied') {
    const last = [...c.thread].reverse().find((x) => x.k === 'staff');
    const who = last && last.k === 'staff' ? TEAMS[last.team].person : team.person;
    const asked = last ? (when(last.day, last.time).startsWith('Today') ? 'today' : when(last.day, last.time).startsWith('Yesterday') ? 'yesterday' : `on ${last.day}`) : '';
    next = { title: `${who} is waiting on your reply`, body: `They asked ${asked}${last ? ` at ${last.time}` : ''}. Reply below to keep this moving.` };
  } else if (c.res.state === 'solved') {
    next = { title: 'Check it and confirm', body: `The ${TEAMS[c.res.team].name} marked this solved. Tell them if it’s fixed, or reopen it with what’s still wrong.` };
  } else if (closed) {
    next = {
      title: `Closed${'at' in c.res ? ` on ${c.res.at}` : ''}`,
      body: c.res.state === 'kai' ? 'KAI answered this from university policies, so no team needed to step in.' : 'If the problem comes back, raise a new request and KAI will link it to this one.',
    };
  } else next = { title: `Expect a reply ${team.sla}`, body: `You’ll get a notification when the ${team.name} replies. KAI will remind you if nothing comes by then.` };

  return (
    <>
      <header className={s.caseHead}>
        <IconButton icon="chevron-left" appearance="secondary" iconSize={16} aria-label="Back to request history" onClick={() => navigate('/support')} />
        <div className={s.caseTitle}>
          <h1 className="heading-xl text-primary">{c.title}</h1>
          <StatusBadge c={c} />
        </div>
        <Button icon="check" disabled={closed} onClick={closeReq}>
          Close request
        </Button>
      </header>
      <p className="body-sm text-secondary">
        {c.id} · {T.label} · Raised {when(c.day, c.time).replace('Today, ', 'today at ').replace('Yesterday, ', 'yesterday at ')}
      </p>
      {c.res.state === 'solved' && (
        <div className={s.solvedBanner} role="status">
          <span className={s.solvedIcon} aria-hidden="true">
            <Icon name="check" size={16} />
          </span>
          <span className={s.solvedText}>
            <span className="label-md text-primary">{TEAMS[c.res.team].name} says this is fixed. Did this fix it?</span>
            <span className="body-xs text-secondary">Marked solved {c.res.at.replace('Today, ', 'today at ')}. If you don’t answer, it closes on its own in 3 days.</span>
          </span>
          <Button variant="primary" icon="check" onClick={() => confirmFixed(true)}>
            Yes, it’s fixed
          </Button>
          <Button onClick={() => confirmFixed(false)}>No, reopen</Button>
        </div>
      )}
      {late > 0 && c.callback?.state !== 'booked' && (
        <OverdueCard
          late={late}
          sla={team.sla}
          teamId={teamKey}
          teamName={team.name}
          today={TODAY}
          escalated={c.escalated}
          onChat={() => handover('chat')}
          onCallback={() => handover('callback')}
          onEscalate={escalate}
        />
      )}
      <div className={s.layout}>
        <Card className={s.threadCard} aria-labelledby="srConvTitle">
          <div className={s.threadHead}>
            <Icon name={c.channel === 'email' ? MailIcon : c.channel === 'callback' ? 'phone' : 'message'} size={16} />
            <h2 id="srConvTitle" className="heading-sm text-primary">
              Conversation
            </h2>
            <ChannelTag c={c} />
          </div>
          <Thread c={c} onFile={fileToast} />
          {closed ? (
            <div className={cx('body-sm text-secondary', s.closedLine)}>
              <Icon name="check" size={16} />
              <span className={s.grow}>This request is closed. If it comes back, raise a new one and KAI will link the two.</span>
              <Button size="sm" onClick={() => onRaise(c.type)}>
                Raise a new request
              </Button>
            </div>
          ) : (
            <div className={s.reply}>
              <ReplyAssist
                id="srReply"
                label={`Reply to ${team.name}`}
                value={r.text}
                onChange={(text, m) => setR({ ...r, text, kai: m.kai })}
                actions={actions}
                placeholder="Write your reply, or pick a KAI suggestion above…"
                draftSource="this conversation"
                note={`Your reply is added to this request and goes to the ${team.name}. KAI never sends it for you.`}
                footer={
                  <>
                    <label className={cx('label-sm', s.smallBtn)}>
                      <Icon name={AttachIcon} size={14} />
                      Attach file
                      <input
                        className="visually-hidden"
                        type="file"
                        multiple
                        onChange={(e) => setR({ ...r, files: [...r.files, ...Array.from(e.target.files ?? []).map((f) => f.name)] })}
                      />
                    </label>
                    <span className={cx(s.files, s.grow)}>
                      {r.files.map((f, i) => (
                        <span key={f + i} className={cx('label-sm', s.file)}>
                          <Icon name="file" size={14} />
                          {f}
                          <button type="button" className={s.fileX} aria-label={`Remove ${f}`} onClick={() => setR({ ...r, files: r.files.filter((_, j) => j !== i) })}>
                            <Icon name="close" size={12} />
                          </button>
                        </span>
                      ))}
                    </span>
                    <Button size="sm" variant="primary" icon="send" disabled={!r.text.trim() && !r.files.length} onClick={sendReply}>
                      Send reply
                    </Button>
                  </>
                }
              />
            </div>
          )}
        </Card>
        <aside className={s.side}>
          {c.callback && (
            <Card aria-label="Callback">
              <CallbackCard cb={c.callback} teamId={teamKey} today={TODAY} onMove={moveCallback} onCancel={cancelCallback} />
            </Card>
          )}
          {c.approval && (
            <Card aria-labelledby="srApTitle">
              <h2 id="srApTitle" className="heading-sm text-primary">
                Approval
              </h2>
              <ol className={s.approvalSteps}>
                <li className={s.apDone}>
                  <span className={s.apDot} aria-hidden="true">
                    <Icon name="check" size={12} />
                  </span>
                  <span className={s.apText}>
                    <span className="label-md text-primary">Requested</span>
                    <span className="body-xs text-tertiary">
                      {c.day}, {c.time}
                    </span>
                  </span>
                </li>
                <li className={c.approval.state === 'waiting' ? s.apNow : s.apDone}>
                  <span className={s.apDot} aria-hidden="true">
                    {c.approval.state === 'waiting' ? <Icon name="clock" size={12} /> : <Icon name="check" size={12} />}
                  </span>
                  <span className={s.apText}>
                    <span className="label-md text-primary">{c.approval.state === 'waiting' ? `Waiting for ${c.approval.approver}` : c.approval.approver}</span>
                    {c.approval.impact && <span className="body-xs text-secondary">{c.approval.impact}</span>}
                  </span>
                </li>
                <li className={c.approval.state === 'waiting' ? '' : s.apDone}>
                  <span className={s.apDot} aria-hidden="true">
                    {c.approval.state !== 'waiting' && <Icon name={c.approval.state === 'approved' ? 'check' : 'close'} size={12} />}
                  </span>
                  <span className={s.apText}>
                    <span className="label-md text-primary">{c.approval.state === 'waiting' ? 'Decision' : c.approval.state === 'approved' ? 'Approved' : 'Declined'}</span>
                    <span className="body-xs text-tertiary">{c.approval.state === 'waiting' ? 'You’ll get a notification' : c.approval.at ?? ''}</span>
                  </span>
                </li>
              </ol>
              {c.approval.sync && (
                <p className="body-xs text-secondary">
                  <Badge tone={c.approval.state === 'approved' ? 'warning' : 'neutral'}>{c.approval.state === 'approved' ? 'Pending sync' : 'After approval'}</Badge> {c.approval.sync}
                </p>
              )}
            </Card>
          )}
          {(() => {
            const tried = c.kaiTried ?? (c.thread.find((x) => x.k === 'kai') as { text: string; sources?: string[] } | undefined);
            return tried && c.res.state !== 'kai' ? (
              <Card aria-labelledby="srTriedTitle">
                <h2 id="srTriedTitle" className="heading-sm text-primary">
                  KAI tried first
                </h2>
                <p className="body-sm text-primary">{tried.text}</p>
                {tried.sources && <p className="body-xs text-tertiary">From {tried.sources.join(' · ')}</p>}
                <p className="body-xs text-tertiary">Shared with the team along with the chat, so they don’t repeat it.</p>
              </Card>
            ) : null;
          })()}
          <Card aria-labelledby="srDetTitle">
            <h2 id="srDetTitle" className="heading-sm text-primary">
              Details
            </h2>
            <dl className={cx('body-sm', s.details)}>
              <div>
                <dt>Request ID</dt>
                <dd className="tabular">{c.id}</dd>
              </div>
              <div>
                <dt>Case type</dt>
                <dd>
                  <Icon name={T.icon} size={14} />
                  {T.label}
                </dd>
              </div>
              <div>
                <dt>Topic</dt>
                <dd>{c.topic || 'Not set'}</dd>
              </div>
              {c.course && (
                <div>
                  <dt>Course</dt>
                  <dd>{c.course}</dd>
                </div>
              )}
              <div>
                <dt>Raised</dt>
                <dd>
                  {c.day}, {c.time}
                </dd>
              </div>
              <div>
                <dt>Channel</dt>
                <dd>
                  <ChannelTag c={c} />
                </dd>
              </div>
              <div>
                <dt>{closed ? 'Resolved by' : 'Handled by'}</dt>
                <dd>{c.res.state === 'kai' ? 'KAI' : team.name}</dd>
              </div>
              {!closed && (
                <div>
                  <dt>Replies</dt>
                  <dd>{cap(team.sla)}</dd>
                </div>
              )}
            </dl>
          </Card>
          <div className={s.kaiInfo}>
            <Icon name="sparkles" size={16} />
            <div className={s.grow}>
              <p className="label-md text-primary">{next.title}</p>
              <p className="body-sm text-secondary">{next.body}</p>
              <p className="body-xs text-tertiary">from this request and the {team.name}’s service times · updated 08:02</p>
            </div>
          </div>
        </aside>
      </div>
    </>
  );
}
