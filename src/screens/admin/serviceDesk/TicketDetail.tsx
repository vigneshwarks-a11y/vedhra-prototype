import { Fragment, useEffect, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Avatar, IconButton } from '@/components/primitives';
import { Input, SelectField, Tabs, TextArea, Toast } from '@/components/controls';
import { PRIORITIES, type Origin } from '@/data/admin/serviceDesk.sample';
import {
  ME,
  STAFF,
  absAt,
  assign,
  decide,
  diffPct,
  draftFromPrompt,
  firstOf,
  moveTeam,
  originText,
  portalTeamName,
  reject,
  reopen,
  sendReply,
  setPriority,
  ownerName,
  similarTo,
  simulateRequesterReply,
  sla,
  suggestion,
  teamsFor,
  whenOf,
  whyYou,
  type After,
  type AnyCase,
  type Ticket,
} from './store';
import { NextSteps, withEffects } from '@/screens/admin/academics/nextSteps';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { applyDesk, deskActions } from './deskActions';
import { CHANNEL, OriginTag, Prio, Sla, StatusBadge, cx } from './parts';
import s from './serviceDesk.module.css';

type DTab = 'conversation' | 'details';
let lastTab: DTab = 'conversation';

type Draft = {
  body: string;
  ai?: { kind: 'suggested' | 'prompt'; text: string; prompt?: string; label?: string };
  mode?: 'locked' | 'edit';
  saved?: string;
  savedChange?: number;
  dismissed?: boolean;
  prompt: string;
  after: After;
};
/** Unsent drafts per request (kept while you move around the queue) */
const drafts: Record<string, Draft> = {};
const blank = (): Draft => ({ body: '', prompt: '', after: 'open' });

const REJECT_REASONS = ['Outside policy', 'Not eligible', 'Duplicate request', 'Missing information', 'Wrong office, redirected', 'Other'];
const DONE_RE = /fixed|issued|reissued|booked|matched|added|accepted|done|sorted|corrected/i;

export function TicketDetail({ t, list, index, total, onStep, onClose }: { t: Ticket; list: Ticket[]; index: number; total: number; onStep: (d: number) => void; onClose: () => void }) {
  const [tab, setTabState] = useState<DTab>(lastTab);
  const setTab = (v: DTab) => setTabState((lastTab = v));
  const [panel, setPanel] = useState<null | 'reject'>(null);
  const [menu, setMenu] = useState(false);
  const [more, setMore] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const host = withEffects(useActionHost(), applyDesk);
  const restricted = !!t.meta.restricted && t.meta.owner !== ME && !t.team.members.includes(ME);
  const msgCount = t.c.thread.filter((i) => i.k !== 'ev').length;
  const urgent = t.meta.priority === 'Urgent' || t.meta.priority === 'High';
  const approval = t.open && t.stage === 'approval' && t.c.approval;

  return (
    <section className={s.detail} aria-label={`Request ${t.id}`}>
      <div className={s.dHead}>
        <div className={s.dTop}>
          <StatusBadge stage={t.stage} />
          {urgent && <Prio p={t.meta.priority} />}
          {t.open && <Sla t={t} />}
          <div className={s.dNav}>
            <span className="body-xs">
              {index + 1} of {total}
            </span>
            <IconButton icon="chevron-up" iconSize={16} aria-label="Previous request" disabled={index <= 0} onClick={() => onStep(-1)} />
            <IconButton icon="chevron-down" iconSize={16} aria-label="Next request" disabled={index < 0 || index >= total - 1} onClick={() => onStep(1)} />
            <IconButton icon="close" iconSize={16} aria-label="Close request" onClick={onClose} />
          </div>
        </div>
        <h2 className={s.dTitle}>{t.c.title}</h2>
        <p className={s.who}>
          <b>{t.req.name}</b>
          <span>{t.portal === 'faculty' ? 'Faculty' : 'Student'}</span>
          <span>{t.typeLabel}</span>
          <span>{t.meta.owner ? `Owner ${STAFF[t.meta.owner]?.name}${t.meta.owner === ME ? ' (you)' : ''}` : `Unassigned · ${t.team.name}`}</span>
          <span className={s.idText}>{t.id}</span>
        </p>
        {approval && (
          <div className={s.approvalBar}>
            <span className="body-sm">
              Waiting for <b>{asAdmin(t, t.c.approval!.approver)}</b>. Record their decision once they’ve given it.
            </span>
            <Button size="sm" icon="check" onClick={() => (decide(t, true), setToast(`Approved. ${firstOf(t.req)} sees it now.`))}>
              Approved
            </Button>
            <Button size="sm" icon="close" onClick={() => (decide(t, false), setToast(`Declined. ${firstOf(t.req)} sees it now.`))}>
              Declined
            </Button>
          </div>
        )}
        {panel === 'reject' && <RejectPanel t={t} onCancel={() => setPanel(null)} onDone={(m) => (setPanel(null), setToast(m))} />}
        <div className={s.tabRow}>
          <Tabs<DTab>
            className={s.dTabs}
            label="Request sections"
            value={tab}
            onChange={setTab}
            items={[
              { id: 'conversation', label: 'Conversation', count: msgCount },
              { id: 'details', label: 'Details' },
            ]}
          />
          <div className={s.acts}>
            {t.open ? (
              <AssignMenu t={t} open={menu} setOpen={setMenu} onDone={setToast} />
            ) : (
              <Button size="sm" icon="refresh" onClick={() => (reopen(t), setToast(`${t.id} reopened`))}>
                Reopen
              </Button>
            )}
            <MoreMenu
              open={more}
              setOpen={setMore}
              items={[
                ...(t.open && !restricted && !approval ? [{ label: 'Decline request…', run: () => (setPanel('reject'), setTab('conversation')) }] : []),
                { label: 'Copy request number', run: () => (navigator.clipboard?.writeText(t.id).catch(() => undefined), setToast(`Copied ${t.id}`)) },
              ]}
            />
          </div>
        </div>
      </div>
      <div className={s.dBody}>
        {tab === 'conversation' ? (
          <>
            {!restricted && <Brief t={t} list={list} onToast={setToast} />}
            {!restricted && <NextSteps actions={deskActions([t])} host={host} hint="Each step changes this request and tells the requester where it applies. Undo is on the toast." />}
            <Conversation t={t} restricted={restricted} focus={0} onToast={setToast} />
          </>
        ) : (
          <Details t={t} restricted={restricted} />
        )}
      </div>
      {host.toast}
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </section>
  );
}

function MoreMenu({ open, setOpen, items }: { open: boolean; setOpen: (v: boolean) => void; items: { label: string; run: () => void }[] }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open, setOpen]);
  return (
    <div className={s.popWrap} ref={ref}>
      <IconButton icon="more" iconSize={16} aria-label="More actions" aria-expanded={open} onClick={() => setOpen(!open)} />
      {open && (
        <div className={cx(s.menu, s.menuRight)} role="menu" data-desk-menu="">
          {items.map((i) => (
            <button key={i.label} type="button" role="menuitem" className={s.mi} onClick={() => (setOpen(false), i.run())}>
              {i.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/* ── Assign: a person, or move to another team’s queue ── */
function AssignMenu({ t, open, setOpen, onDone }: { t: Ticket; open: boolean; setOpen: (v: boolean) => void; onDone: (m: string) => void }) {
  const [q, setQ] = useState('');
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, setOpen]);
  const ql = q.trim().toLowerCase();
  const people = [ME, ...t.team.members.filter((m) => m !== ME), ...Object.keys(STAFF).filter((id) => id !== ME && !t.team.members.includes(id))];
  const shownPeople = (ql ? people.filter((id) => STAFF[id].name.toLowerCase().includes(ql)) : people.slice(0, t.team.members.length + 1)).filter((id) => STAFF[id]);
  const teams = teamsFor(t.portal).filter((x) => !ql || x.name.toLowerCase().includes(ql));
  const pick = (id: string) => {
    assign(t, id);
    setOpen(false);
    onDone(`${t.id} assigned to ${id === ME ? 'you' : STAFF[id].name}`);
  };
  return (
    <div className={s.popWrap} ref={ref}>
      <Button size="sm" icon="user" aria-expanded={open} onClick={() => setOpen(!open)}>
        {t.meta.owner ? 'Reassign' : 'Assign'}
      </Button>
      {open && (
        <div className={cx(s.menu, s.menuRight)} role="dialog" aria-label="Assign request" data-desk-menu="">
          <Input icon="search" aria-label="Search people or teams" placeholder="Search people or teams" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
          <p className={s.mh}>{ql ? 'People' : `People · ${t.team.name}`}</p>
          {shownPeople.map((id) => (
            <button key={id} type="button" className={cx(s.mi, t.meta.owner === id && s.miCur)} onClick={() => pick(id)}>
              <Avatar initials={id === ME ? 'ME' : STAFF[id].initials} size="sm" />
              {id === ME ? 'Assign to me' : STAFF[id].name}
              {t.meta.owner === id && <span className={s.miNote}>current</span>}
            </button>
          ))}
          {!shownPeople.length && (
            <p className="body-sm text-tertiary" style={{ padding: 8 }}>
              No one matches “{q}”.
            </p>
          )}
          <p className={s.mh}>Move to a team · {t.portal === 'faculty' ? 'Faculty' : 'Student'} portal</p>
          {teams.map((x) => (
            <button
              key={x.id}
              type="button"
              className={cx(s.mi, x.id === t.portalTeam && s.miCur)}
              onClick={() => {
                moveTeam(t, x.id);
                setOpen(false);
                onDone(`${t.id} moved to ${x.name}`);
              }}
            >
              <span className={s.queueAv} aria-hidden="true">
                Q
              </span>
              {x.name}
              {x.id === t.portalTeam && <span className={s.miNote}>current team</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function RejectPanel({ t, onCancel, onDone }: { t: Ticket; onCancel: () => void; onDone: (m: string) => void }) {
  const [reason, setReason] = useState('');
  const [msg, setMsg] = useState(`Hi ${firstOf(t.req)},\n\nWe can’t help with “${t.c.title}” because `);
  return (
    <div className={s.panel}>
      <p className="heading-sm text-primary" style={{ margin: 0 }}>
        Decline this request
      </p>
      <SelectField label="Reason" value={reason} onChange={setReason}>
        <option value="">Choose a reason…</option>
        {REJECT_REASONS.map((r) => (
          <option key={r}>{r}</option>
        ))}
      </SelectField>
      <TextArea aria-label={`Message to ${t.req.name}`} rows={4} value={msg} onChange={(e) => setMsg(e.target.value)} />
      <div className={s.panelFoot}>
        <span className="body-xs text-tertiary">{firstOf(t.req)} sees this message and the request closes.</span>
        <Button onClick={onCancel}>Cancel</Button>
        <Button
          variant="danger"
          disabled={!reason || !msg.trim()}
          onClick={() => {
            reject(t, reason, msg.trim());
            onDone(`${t.id} declined. ${firstOf(t.req)} has your message.`);
          }}
        >
          Decline request
        </Button>
      </div>
    </div>
  );
}

/* ── KAI brief: what it is, why it is with you, and what to do, before the conversation ── */
type Step = { text: string; cta?: string; run?: () => void; to?: string };
function Brief({ t, list, onToast }: { t: Ticket; list: Ticket[]; onToast: (m: string) => void }) {
  const [open, setOpen] = useState(false);
  const ai = t.meta.ai;
  const tried = t.c.kaiTried ?? (t.c.thread.find((i) => i.k === 'kai') as { text: string; sources?: string[] } | undefined);
  const sim = similarTo(t, list);
  const why = whyYou(t);
  const first = firstOf(t.req);
  const late = ['overdue', 'risk'].includes(sla(t).k);
  const toReply = () => document.getElementById(`reply-${t.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  const steps: Step[] = [
    t.stage === 'approval'
      ? { text: `Approve or decline: ${ai.reason.charAt(0).toLowerCase() + ai.reason.slice(1)}`, cta: 'Go to the decision', run: toReply }
      : { text: suggestion(t) ? `Send KAI’s reply to ${first}. It’s ready below; edit it if you need to.` : `Reply to ${first}. Ask KAI to write it if you like.`, cta: 'Go to the reply', run: toReply },
    !t.meta.owner
      ? { text: `No one in ${t.team.name} owns it yet.`, cta: 'Take it myself', run: () => (assign(t, ME), onToast(`${t.id} is now yours`)) }
      : late
        ? { text: `Ask ${ownerName(t)} (${t.team.name}) to close it today.`, cta: 'Send a nudge', run: () => onToast(`Nudge sent to ${ownerName(t)}`) }
        : { text: `${ownerName(t)} in ${t.team.name} owns it and is on time.` },
    sim.length > 0
      ? { text: `${sim.length} more ${sim.length === 1 ? 'person has' : 'people have'} the same issue. Answer them together.`, cta: 'Open them', to: `/admin/requests/${sim[0].id}` }
      : { text: `Mark it solved once ${first} confirms it’s sorted.` },
  ];
  return (
    <div className={s.brief2}>
      <div className={s.b2Head}>
        <Icon name="sparkles" size={16} />
        <span className="label-md">KAI summary</span>
        {ai.confidence < 0.55 && <span className="body-xs text-tertiary">· KAI isn’t sure, read the thread</span>}
      </div>
      <p className={s.summary}>{ai.summary}</p>
      <p className={cx(s.b2Why, s[`b2Why_${why.tone}`])}>
        <b>Why it’s with you:</b> {why.text}
        {/frustrat|urgent|upset|angry|worried/i.test(ai.tone) ? `. ${first} sounds ${ai.tone.toLowerCase()}.` : ''}
      </p>
      <div className={s.b2Plan}>
        <p className="label-sm text-secondary">Action plan</p>
        <ol className={s.b2Steps}>
          {steps.map((st, i) => (
            <li key={i}>
              <span className={s.b2Num}>{i + 1}</span>
              <span className={cx('body-sm', s.grow)}>{st.text}</span>
              {st.cta && st.to ? (
                <Button size="sm" to={st.to}>
                  {st.cta}
                </Button>
              ) : st.cta ? (
                <Button size="sm" onClick={st.run}>
                  {st.cta}
                </Button>
              ) : null}
            </li>
          ))}
        </ol>
      </div>
      {tried && (
        <p className="body-xs">
          <button type="button" className={s.linkBtn} aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? 'Hide what KAI already checked' : 'What KAI already checked'}
          </button>
        </p>
      )}
      {open && tried && (
        <p className={s.checked}>
          {tried.text}
          {tried.sources ? ` (${tried.sources.join(', ')})` : ''}
        </p>
      )}
    </div>
  );
}

/* ── Details: everything else, one column ── */
function Details({ t, restricted }: { t: Ticket; restricted: boolean }) {
  const mine = t.c.thread.find((i) => i.k === 'me') as { text: string } | undefined;
  return (
    <div className={s.details}>
      <section>
        <h3 className={s.dh}>Request</h3>
        {!restricted && mine && <p className={s.quote}>“{mine.text}”</p>}
        <div className={s.grid}>
          <Field k="Raised" v={`${whenOf(t, t.c.day, t.c.time)} · ${CHANNEL[t.c.channel]?.label ?? t.c.channel}`} />
          <Field k="Topic" v={t.c.topic} />
          {t.c.course && <Field k="Course" v={t.c.course} />}
          {t.c.approval && <Field k="Approver" v={`${t.c.approval.approver} · ${t.c.approval.state}`} />}
          {t.c.callback && <Field k="Callback" v={`${t.c.callback.slot} · ${t.c.callback.state}`} />}
          {t.meta.rejected && <Field k="Declined because" v={t.meta.rejected} />}
        </div>
      </section>
      <section>
        <h3 className={s.dh}>Handling</h3>
        <div className={s.grid}>
          <label>
            <span className={s.k}>Priority</span>
            <SelectField label="Priority" size="sm" value={t.meta.priority} onChange={(p) => setPriority(t, p)} options={PRIORITIES.map((p) => ({ value: p, label: p }))} />
          </label>
          <label>
            <span className={s.k}>Team</span>
            <SelectField label="Team" size="sm" value={t.portalTeam} onChange={(id) => moveTeam(t, id)} options={teamsFor(t.portal).map((x) => ({ value: x.id, label: x.name }))} />
          </label>
          <Field k="SLA" v={t.open ? <Sla t={t} /> : `First reply within ${t.team.sla}`} />
        </div>
      </section>
      <section>
        <h3 className={s.dh}>Requester</h3>
        <div className={s.grid}>
          <Field k="Name" v={t.req.name} />
          <Field k="Role" v={t.req.role} />
          <Field k="Email" v={t.req.email} />
          <Field k="Mobile" v={t.req.phone} />
          {t.req.extra
            ?.filter(([k]) => k !== 'Department')
            .map(([k, v]) => (
              <Field key={k} k={k} v={v} />
            ))}
        </div>
      </section>
      <section>
        <h3 className={s.dh}>Progress</h3>
        <Path t={t} />
      </section>
      <section>
        <h3 className={s.dh}>Rating</h3>
        <Feedback t={t} />
      </section>
      <details className={s.logWrap}>
        <summary className={s.dh}>Activity · {t.meta.log.length}</summary>
        <Log t={t} />
      </details>
    </div>
  );
}

const Field = ({ k, v }: { k: string; v: React.ReactNode }) => (
  <div>
    <span className={s.k}>{k}</span>
    <span className={s.v}>{v}</span>
  </div>
);

function Path({ t }: { t: Ticket }) {
  const kai = t.c.channel === 'kai' || t.c.thread.some((i) => i.k === 'kai');
  const closed = !t.open;
  const steps: { title: string; sub: string; st: 'done' | 'cur' | 'rej' | '' }[] = [
    { title: 'Raised', sub: `${t.req.name} · ${CHANNEL[t.c.channel]?.label ?? t.c.channel}`, st: 'done' },
    { title: 'KAI checked', sub: kai ? 'Answered from the records it can see, then handed over' : 'Skipped: came in by email', st: 'done' },
  ];
  if (t.c.approval) steps.push({ title: 'Approval', sub: `${t.c.approval.approver} · ${t.c.approval.state}`, st: t.c.approval.state === 'waiting' ? 'cur' : t.c.approval.state === 'declined' ? 'rej' : 'done' });
  steps.push({
    title: t.team.name,
    sub: t.stage === 'waiting' ? 'Waiting on the requester · SLA paused' : t.open ? `${t.meta.owner ? STAFF[t.meta.owner]?.name : 'In the queue'} · ${sla(t).text}` : 'Replied',
    st: t.open && t.stage !== 'approval' ? 'cur' : t.stage === 'approval' ? '' : 'done',
  });
  steps.push({
    title: 'Resolved',
    sub: t.stage === 'rejected' ? `Declined · ${t.meta.rejected}` : t.stage === 'resolved' ? 'Solved · waiting for the requester to confirm' : closed ? 'Closed' : 'Not yet',
    st: t.stage === 'rejected' ? 'rej' : t.stage === 'resolved' ? 'cur' : closed ? 'done' : '',
  });
  return (
    <ol className={s.steps}>
      {steps.map((x, i) => (
        <li key={x.title} className={cx(s.step, x.st === 'done' && s.stepDone, x.st === 'cur' && s.stepCur, x.st === 'rej' && s.stepRej)}>
          <span className={s.dot}>{x.st === 'done' ? <Icon name="check" size={14} /> : x.st === 'rej' ? <Icon name="close" size={14} /> : i + 1}</span>
          <span>
            <span className={s.stepT}>{x.title}</span>
            <span className={cx('', s.stepS)} style={{ display: 'block' }}>
              {x.sub}
            </span>
          </span>
        </li>
      ))}
    </ol>
  );
}

/* ── Conversation: the whole thread, oldest first, reply box at the end ── */
type Item = AnyCase['thread'][number];
function Conversation({ t, restricted, focus, onToast }: { t: Ticket; restricted: boolean; focus: number; onToast: (m: string) => void }) {
  const [all, setAll] = useState(false);
  if (restricted)
    return (
      <div className={s.lockNote}>
        <Icon name="lock" size={16} />
        <span>Only the {t.team.name} can read this conversation. Assign it to someone on that team to reply.</span>
      </div>
    );
  const items = t.c.thread;
  const msgIdx = items.map((i, k) => (i.k === 'ev' ? -1 : k)).filter((k) => k >= 0);
  const keep = new Set([msgIdx[0], ...msgIdx.slice(-3)]);
  const hidden = all ? 0 : msgIdx.filter((k) => !keep.has(k)).length;
  let staffN = -1;
  let pill = false;
  return (
    <>
      <ol className={s.thread}>
        {items.map((it, k) => {
          if (it.k === 'staff') staffN++;
          if (it.k !== 'ev' && hidden && !keep.has(k)) {
            if (pill) return null;
            pill = true;
            return (
              <li key={k} style={{ display: 'flex', justifyContent: 'center' }}>
                <button type="button" className={s.morePill} onClick={() => setAll(true)}>
                  {hidden} earlier message{hidden === 1 ? '' : 's'}
                </button>
              </li>
            );
          }
          if (it.k === 'ev' && hidden && !keep.has(k) && k > msgIdx[0] && k < msgIdx[msgIdx.length - 3]) return null;
          return <ThreadLine key={k} t={t} it={it} origin={it.k === 'staff' ? t.meta.origins[staffN] : undefined} />;
        })}
      </ol>
      <Composer t={t} focus={focus} onToast={onToast} />
    </>
  );
}

/** Event lines are written for the requester (“You raised this…”); the desk reads them about the requester */
const asAdmin = (t: Ticket, x: string) =>
  x
    .replace(/\bYou\b/g, firstOf(t.req))
    .replace(/\byou\b/g, firstOf(t.req))
    .replace(/\byour\b/gi, 'their');
function ThreadLine({ t, it, origin }: { t: Ticket; it: Item; origin?: Origin }) {
  const when = whenOf(t, it.day, it.time);
  if (it.k === 'ev') {
    const icon: IconName = it.icon === 'ok' ? 'check' : it.icon === 'wait' ? 'mail' : 'arrow-up';
    return (
      <li style={{ display: 'flex', justifyContent: 'center' }}>
        <span className={cx(s.evLine, it.icon === 'ok' && s.evOk)}>
          <Icon name={icon} size={12} />
          <span>
            {asAdmin(t, it.lead)}
            <b>{asAdmin(t, it.strong)}</b>
          </span>
          <span className="text-tertiary">· {when}</span>
        </span>
      </li>
    );
  }
  if (it.k === 'chat' || it.k === 'callback') {
    const text =
      it.k === 'chat' ? `${it.lines.map((l) => `${l.who === 'me' ? firstOf(t.req) : l.who === 'staff' ? it.staff : 'System'}: ${l.text}`).join('\n')}\n\nOutcome: ${it.outcome}` : `Callback ${it.state}: ${it.slot}`;
    return (
      <li className={s.msg}>
        <Avatar initials={it.k === 'chat' ? it.initials : 'CB'} size="sm" />
        <div className={cx(s.bubble, s.bubbleStaff)}>
          <div className={s.mHead}>
            <b>{it.k === 'chat' ? `Live chat with ${it.staff} · ${it.teamName}` : `Callback · ${it.teamName}`}</b>
            <span className="t">{when}</span>
          </div>
          <p className={s.mText}>{text}</p>
        </div>
      </li>
    );
  }
  const kind = it.k;
  const name = kind === 'kai' ? 'KAI' : kind === 'me' ? t.req.name : portalTeamName(t, it.team);
  return (
    <li className={s.msg}>
      {kind === 'kai' ? (
        <span className={s.kaiAv}>
          <Icon name="sparkles" size={16} />
        </span>
      ) : (
        <Avatar
          initials={
            kind === 'me'
              ? t.req.initials
              : name
                  .split(' ')
                  .map((w) => w[0])
                  .join('')
                  .slice(0, 2)
          }
          size="sm"
        />
      )}
      <div className={cx(s.bubble, kind === 'me' ? s.bubbleMe : kind === 'kai' ? s.bubbleKai : s.bubbleStaff)}>
        <div className={s.mHead}>
          <b>{name}</b>
          {kind === 'staff' && <OriginTag o={origin} />}
          <span className="t">{when}</span>
        </div>
        <p className={s.mText}>{it.text}</p>
        {'files' in it &&
          it.files?.map((f) => (
            <span key={f} className={s.file}>
              <Icon name="attach" size={12} />
              {f}
            </span>
          ))}
        {kind === 'kai' && it.sources && (
          <div className={s.sources} style={{ marginTop: 6 }}>
            {it.sources.map((x) => (
              <span key={x} className={s.src}>
                <Icon name="file" size={12} />
                {x}
              </span>
            ))}
          </div>
        )}
      </div>
    </li>
  );
}

function Composer({ t, focus, onToast }: { t: Ticket; focus: number; onToast: (m: string) => void }) {
  const [d, setDState] = useState<Draft>(() => drafts[t.id] ?? blank());
  const setD = (patch: Partial<Draft>) => setDState((x) => (drafts[t.id] = { ...x, ...patch }));
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const sendWrap = useRef<HTMLSpanElement>(null);
  const sendRef = {
    get current() {
      return sendWrap.current?.querySelector('button') ?? null;
    },
  };
  const sug = suggestion(t);

  // Load KAI's suggested reply (locked) when there is one and the box is empty
  useEffect(() => {
    if (sug && !d.dismissed && !d.body.trim() && !d.ai) setD({ body: sug.text, ai: { kind: 'suggested', text: sug.text, label: sug.label }, mode: 'locked', after: DONE_RE.test(sug.label) ? 'resolve' : 'open' });
  }, [sug?.text]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!focus) return;
    const el = bodyRef.current;
    el?.scrollIntoView({ block: 'center' });
    (el?.readOnly ? sendRef.current : el)?.focus();
  }, [focus]);

  if (!t.open)
    return (
      <div className={s.closedNote}>
        <Icon name="check" size={16} />
        <span>{t.stage === 'resolved' ? `Marked solved. Waiting for ${firstOf(t.req)} to confirm on their Service & Support page.` : t.stage === 'rejected' ? 'Declined and closed.' : 'Closed.'}</span>
        <button type="button" className={s.linkBtn} onClick={() => (reopen(t), onToast(`${t.id} reopened`))}>
          Reopen
        </button>
      </div>
    );

  const locked = !!d.ai && d.mode === 'locked';
  const lastStaff = t.lastFrom === 'staff';
  const send = () => {
    const body = d.body.trim();
    if (!body) return;
    let origin: Origin = { kind: 'manual' };
    if (d.ai) {
      const ch = diffPct(d.ai.text, body);
      origin = ch >= 90 ? { kind: 'manual' } : { kind: d.ai.kind, change: ch, prompt: d.ai.prompt };
    }
    sendReply(t, body, d.after, origin);
    drafts[t.id] = blank();
    setDState(drafts[t.id]);
    onToast(`Sent to ${firstOf(t.req)} (${originText(origin)})${d.after === 'wait' ? ' · SLA paused' : d.after === 'resolve' ? ' · marked solved' : ''}. It’s on their Service & Support page now.`);
  };
  const write = () => {
    const ask = d.prompt.trim();
    if (!ask) return;
    const text = draftFromPrompt(t, ask);
    setD({ body: text, ai: { kind: 'prompt', text, prompt: ask }, mode: 'locked', savedChange: undefined });
    setTimeout(() => sendRef.current?.focus(), 0);
  };

  return (
    <div id={`reply-${t.id}`} className={cx(s.reply, locked && s.replyLocked)}>
      {t.stage === 'waiting' && (
        <div className={s.wait}>
          <Icon name="pause" size={16} />
          Waiting for {firstOf(t.req)}’s reply · SLA paused
          <button type="button" className={s.linkBtn} onClick={() => (simulateRequesterReply(t), onToast(`${firstOf(t.req)} replied. It’s back with the team and the SLA is running.`))}>
            Simulate their reply
          </button>
        </div>
      )}
      <div className={cx('body-sm', s.row)}>
        <span className={s.dh}>
          {lastStaff ? 'Follow up' : 'Reply'} to {firstOf(t.req)}
        </span>
        <span className="body-sm text-tertiary">They see it on their Support page</span>
      </div>
      {d.ai && (
        <div className={cx(s.aiBar, !locked && s.aiBarEdit)}>
          <Icon name="sparkles" size={16} />
          <span>
            <b>{d.ai.kind === 'prompt' ? 'Written by KAI from your prompt' : 'Written by KAI'}</b>
            {locked ? (d.savedChange ? ` · you edited ${d.savedChange}%` : '') : ' · editing'}
          </span>
          <span className={s.aiBarBtns}>
            {locked ? (
              <button
                type="button"
                className={s.linkBtn}
                onClick={() => {
                  setD({ mode: 'edit', saved: d.body });
                  setTimeout(() => bodyRef.current?.focus(), 0);
                }}
              >
                Edit
              </button>
            ) : (
              <>
                <button type="button" className={s.linkBtn} onClick={() => (setD({ mode: 'locked', savedChange: diffPct(d.ai!.text, d.body) }), setTimeout(() => sendRef.current?.focus(), 0))}>
                  Save
                </button>
                <button type="button" className={s.linkBtn} onClick={() => setD({ mode: 'locked', body: d.saved ?? d.ai!.text })}>
                  Cancel
                </button>
              </>
            )}
            <button type="button" className={s.linkBtn} onClick={() => (setD({ body: '', ai: undefined, mode: undefined, dismissed: true, savedChange: undefined }), setTimeout(() => bodyRef.current?.focus(), 0))}>
              Discard
            </button>
          </span>
        </div>
      )}
      <textarea
        ref={bodyRef}
        aria-label={`Reply to ${t.req.name}`}
        className={cx(s.body, locked && s.bodyLocked)}
        readOnly={locked}
        aria-readonly={locked || undefined}
        placeholder="Write your reply…"
        value={d.body}
        onChange={(e) => setD({ body: e.target.value })}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) send();
        }}
        rows={7}
      />
      {!d.ai && (
        <div className={s.promptRow}>
          <Icon name="sparkles" size={16} />
          <Input
            className={s.grow}
            aria-label="Ask KAI to write the reply"
            placeholder={`Ask KAI to write it, e.g. “${t.stage === 'approval' ? 'tell her the HOD approved it' : 'ask for a screenshot of the error'}”`}
            value={d.prompt}
            onChange={(e) => setD({ prompt: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && write()}
          />
          <Button size="sm" variant="ai" disabled={!d.prompt.trim()} onClick={write}>
            Write
          </Button>
        </div>
      )}
      <div className={s.replyFoot}>
        <label className={cx('body-sm', s.row)}>
          After sending
          <SelectField
            label="After sending"
            size="sm"
            value={d.after}
            onChange={(v) => setD({ after: v })}
            options={[
              { value: 'open', label: 'Keep it with the team' },
              { value: 'wait', label: 'Wait for the requester' },
              { value: 'resolve', label: 'Mark solved' },
            ]}
          />
        </label>
        <span ref={sendWrap}>
          <Button variant="primary" icon="send" disabled={!d.body.trim()} onClick={send}>
            {locked && !d.savedChange && d.ai?.kind === 'suggested' ? 'Send suggestion' : 'Send reply'}
          </Button>
        </span>
      </div>
    </div>
  );
}

/* ── Log and feedback ── */
const LOG_ICON: Record<string, IconName> = { raised: 'sparkles', assign: 'user', status: 'refresh', email: 'mail', approve: 'check', reject: 'close', priority: 'flash', reply: 'message' };
function Log({ t }: { t: Ticket }) {
  const items = [...t.meta.log].sort((a, b) => b.at - a.at);
  return (
    <ul className={s.log}>
      {items.map((a, i) => (
        <li key={i}>
          <span className={s.logIc}>
            <Icon name={LOG_ICON[a.kind] ?? 'info'} size={14} />
          </span>
          <span>
            <span className="label-md">{a.text}</span>
            <span className="body-xs text-tertiary" style={{ display: 'block' }}>
              {a.by} · {new Date(a.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

function Feedback({ t }: { t: Ticket }) {
  const chat = t.c.thread.find((i) => i.k === 'chat' && i.rating) as { rating?: number; comment?: string } | undefined;
  const f = t.meta.feedback ?? (chat?.rating ? { rating: chat.rating, comment: chat.comment ?? '' } : undefined);
  if (!f)
    return (
      <p className="body-sm text-secondary" style={{ margin: 0 }}>
        {t.open ? `No rating yet. ${firstOf(t.req)} is asked to rate the reply once the request is solved.` : `${firstOf(t.req)} hasn’t rated this yet.`}
      </p>
    );
  return (
    <div className={s.cardBody} style={{ padding: 0 }}>
      <div className={s.row}>
        <span className={s.stars} aria-label={`${f.rating} of 5 stars`}>
          {[1, 2, 3, 4, 5].map((n) => (
            <Fragment key={n}>
              <Icon name="star" size={20} className={n <= f.rating ? '' : s.starOff} />
            </Fragment>
          ))}
        </span>
        <span className="label-md">{f.rating} of 5</span>
      </div>
      {f.comment ? <p className={s.quote}>“{f.comment}”</p> : <p className="body-sm text-tertiary">No written comment.</p>}
      <p className="body-xs text-tertiary" style={{ margin: 0 }}>
        {t.req.name} rated the team’s reply · request raised {whenOf(t, t.c.day, t.c.time)} · first reply {firstReplyText(t)}
      </p>
    </div>
  );
}
const firstReplyText = (t: Ticket) => {
  const st = t.c.thread.find((i) => i.k === 'staff');
  if (!st) return 'not sent';
  const ms = absAt(t.portal, st.day, st.time) - t.meta.createdAt;
  const h = Math.round(ms / 3_600_000);
  return h < 1 ? 'within the hour' : `after ${h}h`;
};
