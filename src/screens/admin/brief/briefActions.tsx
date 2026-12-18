import { Fragment, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Dialog, InfoTip, SegmentedControl, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import f from './forYou.module.css';
import type { AdminRole, AdminRoleId } from '@/screens/admin/adminRole';
import { ActionPanel, type SendResult } from '@/screens/admin/kit/ActionPanel';
import { CATALOGUE, CH_LABEL, defineAction, typeOf, type ActionItem, type Channel } from '@/screens/admin/kit/actionCatalogue';
import { approvalFor } from '@/screens/admin/kit/approval';
import { routinePrefs } from './routineStore';
import { InsightParts } from '@/screens/admin/proactive/InsightCard';
import { recordSend, recordUndo } from '@/screens/admin/kit/useActionHost';
import k from '@/screens/admin/kit/kit.module.css';
import h from '@/screens/shared/kaiHome/kaiHome.module.css';

/* Brief cards and recommendations that imply a send, request or assign: the top action, in place. */

type Spec = Omit<Parameters<typeof defineAction>[0], 'id' | 'recipients' | 'count'> & { counts: Partial<Record<AdminRoleId, number>>; fmt?: ActionItem['fmt'] };

/** Recipient counts for admin and dept head follow the headline numbers; the rest are sample figures for the prototype */
const SPECS: Record<string, Spec> = {
  'r-attn': {
    type: 'notify',
    audience: 'students',
    title: 'Notify students below 75%',
    counts: { super: 1034, admin: 675, dept: 121 },
    fmt: 'att',
    col: 'Attendance',
    template: 'Hi {name}, your attendance is {attendance}, below the 75% minimum. You can still clear it by attending the remaining classes. Please see your mentor.',
  },
  'r-faculty': {
    type: 'notify',
    audience: 'faculty',
    title: 'Nudge about unmarked sessions',
    counts: { super: 9, admin: 5, dept: 2 },
    fmt: 'num',
    col: 'Unmarked sessions',
    template: 'Hi {name}, you have {sessions} sessions with no attendance marked. Please mark them in the Faculty portal today.',
  },
  'r-papers': {
    type: 'notify',
    audience: 'faculty',
    title: 'Remind about question papers',
    counts: { super: 27, admin: 18, dept: 4 },
    fmt: 'num',
    col: 'Papers pending',
    template: 'Hi {name}, {papers} question papers are not approved and are past due. Please submit or approve them this week.',
  },
  'r-overdue90': {
    type: 'notify',
    audience: 'students',
    title: 'Send fee reminder',
    counts: { super: 1420, admin: 1180 },
    fmt: 'amt',
    col: 'Overdue',
    template: 'Hi {name}, {amount} has been overdue for more than 90 days. Please pay in the Student portal or ask the fee desk for an instalment plan.',
  },
  'r-fee-escal': {
    type: 'assign',
    audience: 'staff',
    title: 'Assign fee questions',
    counts: { super: 52, admin: 41, dept: 7 },
    fmt: 'num',
    col: 'Questions',
    ownerOptions: ['Fee desk lead', 'Accounts officer'],
    template: 'Hi {name}, {papers} escalated fee questions are assigned to you. Please clear them this week.',
  },
  'r-nirf': {
    type: 'request',
    audience: 'staff',
    title: 'Request NIRF data',
    counts: { super: 3, admin: 2, dept: 1 },
    fmt: 'num',
    col: 'Items missing',
    template: 'Dear {name}, teaching-learning data for NIRF is missing for your programme. Please upload it by {due date}.',
  },
  'r-timetable': {
    type: 'assign',
    audience: 'staff',
    title: 'Assign clash fixes',
    counts: { super: 6, admin: 4, dept: 2 },
    fmt: 'num',
    col: 'Clashes',
    ownerOptions: ['Timetable coordinator', 'Dean of academics'],
    template: 'Hi {name}, {papers} timetable clashes are assigned to you. Please resolve them before publishing.',
  },
};

/** The top action for a brief card or recommendation, aimed at the role's scale. null when it implies no send. */
export function briefActionFor(recId: string, role: AdminRole): ActionItem | null {
  const sp = SPECS[recId];
  const n = sp?.counts[role.id];
  if (!sp || !n) return null;
  const { counts: _c, fmt, ...def } = sp;
  void _c;
  const it = defineAction({ ...def, id: `brief-${recId}`, count: n, segment: `${n.toLocaleString('en-IN')} ${def.audience}, ${role.scopeShort}` });
  return { ...it, fmt: fmt ?? 'txt' };
}

/** Low-risk: a plain notice that needs no approval at this role */
export const isRoutine = (it: ActionItem, role: AdminRole) => typeOf(it) === 'notify' && !approvalFor(role, { impactLakh: it.impactLakh, recipients: it.count }).needed;

type Sent = Record<string, string>;
const sentText = (it: ActionItem, r: SendResult) => (r.approval ? `Sent for approval to ${r.approval}` : r.when ? `Scheduled for ${r.when}` : `${it.sentLabel}: ${r.sent}`);

/** Cards and recommendations share this: state of what has been done, one panel open, routine batch */
export function useBriefActions(role: AdminRole) {
  const [open, setOpen] = useState<string | null>(null);
  const [sent, setSent] = useState<Sent>({});
  const [toast, setToast] = useState<{ text: string; undo?: () => void } | null>(null);
  const done = (it: ActionItem, r: SendResult) => {
    recordSend(role, it, r);
    setSent((s) => ({ ...s, [it.key]: sentText(it, r) }));
    setOpen(null);
    setToast({
      text: r.toast,
      undo: () => {
        recordUndo(role, it, r.sent);
        setSent((s) => Object.fromEntries(Object.entries(s).filter(([x]) => x !== it.key)));
        setToast({ text: 'Undone' });
      },
    });
  };
  const doneMany = (items: ActionItem[], channel: Channel) => {
    const rs = items.map((it) => ({ it, r: { sent: it.count, excluded: 0, when: null, approval: null, channel, toast: '' } as SendResult }));
    rs.forEach(({ it, r }) => recordSend(role, it, r));
    setSent((s) => ({ ...s, ...Object.fromEntries(rs.map(({ it, r }) => [it.key, sentText(it, r)])) }));
    setOpen(null);
    setToast({
      text: `${items.length} notices sent`,
      undo: () => {
        rs.forEach(({ it, r }) => recordUndo(role, it, r.sent));
        setSent((s) => Object.fromEntries(Object.entries(s).filter(([x]) => !items.some((i) => i.key === x))));
        setToast({ text: 'Undone' });
      },
    });
  };
  const toastEl = toast ? <Toast message={toast.text} tone="success" action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} onClose={() => setToast(null)} /> : null;
  return { open, setOpen, sent, done, doneMany, toastEl };
}
export type BriefActions = ReturnType<typeof useBriefActions>;

/** "Do all routine ones": lists the low-risk notices, confirm, send */
export function RoutinePanel({ items, role, ba, onClose }: { items: ActionItem[]; role: AdminRole; ba: BriefActions; onClose: () => void }) {
  const [off, setOff] = useState<Set<string>>(new Set());
  const [channel, setChannel] = useState<Channel>(routinePrefs(role.id).channel);
  const chosen = items.filter((i) => !off.has(i.key));
  const total = chosen.reduce((a, i) => a + i.count, 0);
  const flip = (key: string) =>
    setOff((c) => {
      const n = new Set(c);
      if (n.has(key)) n.delete(key);
      else n.add(key);
      return n;
    });
  return (
    <div
      className={`${k.panelWrap}`}
      role="region"
      aria-label="Routine notices"
      style={{ borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-default)', padding: 'var(--space-16)', display: 'flex', flexDirection: 'column', gap: 'var(--space-12)' }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-8)' }}>
        <span className="label-md text-primary">Routine notices for {role.scopeShort}</span>
        <InfoTip label="What counts as routine">Plain notices to fewer than 500 people that need no approval. Untick any to leave it out.</InfoTip>
      </div>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--space-8)' }}>
        {items.map((i) => (
          <li key={i.key} style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-12)' }}>
            <Checkbox aria-label={`Include ${i.item}`} checked={!off.has(i.key)} onChange={() => flip(i.key)} />
            <span className="label-md text-primary" style={{ flex: 1 }}>
              {i.item}
            </span>
            <span className="body-sm text-secondary tabular">{i.affected}</span>
          </li>
        ))}
      </ul>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-8)', flexWrap: 'wrap' }}>
        <SegmentedControl<Channel> label="Channel" items={(['email', 'inapp', 'both', 'whatsapp'] as Channel[]).map((id) => ({ id, label: CH_LABEL[id] }))} value={channel} onChange={setChannel} />
        <span style={{ flex: 1 }} />
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" icon="send" disabled={!chosen.length} onClick={() => ba.doneMany(chosen, channel)}>
          Send {chosen.length} {chosen.length === 1 ? 'notice' : 'notices'} to {total.toLocaleString('en-IN')}
        </Button>
      </div>
    </div>
  );
}

/** One button for a recommendation row (Overview): opens the panel in place */
export function RecInlineAction({ recId, role, ba }: { recId: string; role: AdminRole; ba: BriefActions }) {
  const it = briefActionFor(recId, role);
  if (!it) return null;
  const isOpen = ba.open === it.key;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-8)' }}>
      {ba.sent[it.key] ? (
        <Badge tone="success">{ba.sent[it.key]}</Badge>
      ) : (
        <div>
          <Button size="sm" icon={CATALOGUE[typeOf(it) ?? 'notify'].icon} aria-expanded={isOpen} onClick={() => ba.setOpen(isOpen ? null : it.key)}>
            {labelOf(it)}
          </Button>
        </div>
      )}
      {isOpen && <ActionPanel item={it} role={role} onCancel={() => ba.setOpen(null)} onSend={(r) => ba.done(it, r)} />}
    </div>
  );
}

const SHORT: Record<string, string> = { 'brief-r-attn': 'Notify', 'brief-r-faculty': 'Nudge', 'brief-r-papers': 'Remind', 'brief-r-overdue90': 'Remind' };
const labelOf = (it: ActionItem) => (SHORT[it.key] ? `${SHORT[it.key]} ${it.count.toLocaleString('en-IN')} ${it.noun}` : it.item);

type CardIn = { id: string; icon: Parameters<typeof Icon>[0]['name']; tone: string; title: string; line: string; cta: string; to: string; insight?: Parameters<typeof InsightParts>[0]['p'] & { short?: string } };

/**
 * Admin "For you today": one compact row per item (Garima, 18 Dec: too many stacked cards). The title opens the item;
 * a KAI insight row shows its evidence and impact on the sub-line, its owner and escalation in their columns, and opens
 * all five parts in a pop-up. One action per row; its panel opens under the row. `bare` drops the heading (Home tabs).
 */
export function AdminForYou({ cards, role, bare = false }: { cards: CardIn[]; role: AdminRole; bare?: boolean }) {
  const ba = useBriefActions(role);
  const [pop, setPop] = useState<CardIn | null>(null);
  const items = cards.map((c) => ({ c, it: briefActionFor(c.id, role) }));
  const routine = items.filter((x) => x.it && isRoutine(x.it, role) && routinePrefs(role.id).on[x.it.key] !== false && !ba.sent[x.it.key]).map((x) => x.it as ActionItem);
  const openRoutine = ba.open === 'routine';
  const routineBtn = routine.length > 1 && (
    <Button variant="secondary" size="sm" icon="send" aria-expanded={openRoutine} onClick={() => ba.setOpen(openRoutine ? null : 'routine')}>
      Do all routine ones ({routine.length})
    </Button>
  );
  const body = (
    <>
      {bare && routineBtn && <div className={f.bareHead}>{routineBtn}</div>}
      {openRoutine && <RoutinePanel items={routine} role={role} ba={ba} onClose={() => ba.setOpen(null)} />}
      {items.length ? (
        <div className={t.wrap}>
          <table className={`${t.table} ${f.table}`} aria-label="For you today">
            <thead>
              <tr>
                <th>Item</th>
                <th className={f.who}>Responsible</th>
                <th className={f.esc}>Escalation</th>
                <th className={f.act}>
                  <span className="visually-hidden">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map(({ c, it }) => {
                const isOpen = !!it && ba.open === it.key;
                const sub = c.insight ? `${c.insight.evidence} · Impact ${c.insight.impact}` : c.line;
                return (
                  <Fragment key={c.id}>
                    <tr>
                      <td>
                        <div className={f.item}>
                          <span className={`${h.tile} ${f.tile}`} data-tone={c.tone} aria-hidden="true">
                            <Icon name={c.icon} size={16} />
                          </span>
                          <div className={f.text}>
                            {c.insight ? (
                              <button type="button" className={`label-md text-primary ${f.titleBtn}`} aria-haspopup="dialog" onClick={() => setPop(c)}>
                                {c.title}
                              </button>
                            ) : (
                              <Link to={c.to} className={`label-md text-primary ${f.one}`}>
                                {c.title}
                              </Link>
                            )}
                            <span className={`body-xs text-secondary ${f.one}`} title={sub}>
                              {c.insight && <span className="visually-hidden">Evidence: </span>}
                              {sub}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className={f.who}>
                        <span className={`body-sm ${f.one}`} title={c.insight?.responsible}>
                          {c.insight ? c.insight.responsible.split(',')[0] : '—'}
                        </span>
                      </td>
                      <td className={f.esc}>
                        <span className={`body-xs text-secondary ${f.one}`} title={c.insight?.escalation}>
                          {c.insight ? (c.insight.short ?? c.insight.escalation) : '—'}
                        </span>
                      </td>
                      <td className={f.act}>
                        {it ? (
                          ba.sent[it.key] ? (
                            <Badge tone="success">{ba.sent[it.key]}</Badge>
                          ) : (
                            <Button size="sm" variant="secondary" icon={CATALOGUE[typeOf(it) ?? 'notify'].icon} aria-expanded={isOpen} onClick={() => ba.setOpen(isOpen ? null : it.key)}>
                              {labelOf(it)}
                            </Button>
                          )
                        ) : (
                          <Button size="sm" variant="secondary" to={c.to}>
                            {c.cta}
                          </Button>
                        )}
                      </td>
                    </tr>
                    {isOpen && it && (
                      <tr>
                        <td colSpan={4}>
                          <ActionPanel item={it} role={role} onCancel={() => ba.setOpen(null)} onSend={(r) => ba.done(it, r)} />
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="body-sm text-tertiary">Nothing for today.</p>
      )}
      <Dialog
        open={!!pop}
        onClose={() => setPop(null)}
        title={pop?.title ?? ''}
        description={pop?.line}
        width={640}
        footer={
          pop && (
            <Button variant="primary" to={pop.to} onClick={() => setPop(null)}>
              {pop.cta}
            </Button>
          )
        }
      >
        {pop?.insight && (
          <dl className={f.facts}>
            <div>
              <dt>Evidence</dt>
              <dd>
                {pop.insight.evidence} <span className="text-tertiary">({pop.insight.source})</span>
              </dd>
            </div>
            <div>
              <dt>Predicted impact</dt>
              <dd>{pop.insight.impact}</dd>
            </div>
            <div>
              <dt>Responsible</dt>
              <dd>{pop.insight.responsible}</dd>
            </div>
            <div>
              <dt>Escalation</dt>
              <dd>{pop.insight.escalation}</dd>
            </div>
          </dl>
        )}
      </Dialog>
      {ba.toastEl}
    </>
  );
  if (bare) return body;
  return (
    <section className={h.section} aria-label="For you today">
      <div className={h.sectionHead}>
        <h2 className="heading-sm text-primary">For you today</h2>
        <InfoTip label="How these are ordered">Overdue, unmarked and below-75% items come first. Taken from your own records.</InfoTip>
        <span className={h.spacer} />
        {routineBtn}
      </div>
      {body}
    </section>
  );
}
