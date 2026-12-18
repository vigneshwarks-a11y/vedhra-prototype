import { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Badge, Progress, type BadgeTone } from '@/components/primitives';
import { Dialog, EmptyState, PageHeader, Tabs, TextArea, Toast } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { assignerOf, complete, dueLabel, heldBy, metricProgress, originChip, shortName, useAssignments, type Assignment } from '@/screens/admin/assign/assignStore';
import { PlacementCoachPanel } from '@/screens/admin/roles/placement/CoachPanel';
import type { MenteeData } from '@/data/shared/retentionJourney';
import { fmtDate } from './PublishedWeek';
import w from './work.module.css';

/**
 * Work that reaches the faculty portal (Dr. Mallika K, holder 'faculty') and the student portal (Arjun R, holder
 * 'student') through the shared work model: the HOD's mentee tasks, placement coaching, research tasks, a student's
 * plan, replies to what they sent. Faculty and students are never in the admin portal's View as; their work lands
 * here and the status goes back to whoever assigned it.
 */
export type PortalKey = 'faculty' | 'student';
export const TASKS_PATH: Record<PortalKey, string> = { faculty: '/tasks', student: '/student/tasks' };

/** A link an item carries that opens in this portal; admin links never open from here */
export function portalLinkOf(a: Assignment, who: PortalKey) {
  const l = a.link;
  if (!l || l.startsWith('/admin')) return undefined;
  const studentLink = l === '/student' || l.startsWith('/student/') || l.startsWith('/student?');
  return who === 'student' ? (studentLink ? l : undefined) : studentLink ? undefined : l;
}
const isMentee = (a: Assignment) => (a.data as { journey?: string } | undefined)?.journey === 'retention-mentee';
const KIND: Record<string, string> = { plan: 'Plan', approval: 'For approval', objective: 'Objective', action: 'Action', task: 'Task' };
const openPath = (who: PortalKey, a: Assignment) => portalLinkOf(a, who) ?? `${TASKS_PATH[who]}?open=${encodeURIComponent(a.id)}`;

/** One open item as a row: status chip, title, origin chip and due date on one line, one primary action */
function WorkRow({ chip, tone, title, origin, due, cta, to }: { chip: string; tone: BadgeTone; title: string; origin: string; due: number; cta: string; to: string }) {
  const late = due < Date.now();
  return (
    <li className={w.row}>
      <Badge tone={late ? 'danger' : tone}>{late ? 'Overdue' : chip}</Badge>
      <span className={w.rowText}>
        <span className="label-md text-primary">{title}</span>
        <span className="body-xs text-tertiary">
          {origin} · due {dueLabel(due)}
        </span>
      </span>
      <Button size="sm" variant="primary" to={to}>
        {cta}
      </Button>
    </li>
  );
}

/** Home: what was sent to this person (the HOD's mentee tasks are one row), compact, one action each */
export function PortalWork({ who, title = 'Assigned to you', max = 4 }: { who: PortalKey; title?: string; max?: number }) {
  const st = useAssignments();
  const open = heldBy(who, st).sort((a, b) => a.due - b.due);
  if (!open.length) return null;
  const mentees = open.filter(isMentee);
  const rest = open.filter((a) => !isMentee(a));
  return (
    <section className={w.field} style={{ gap: 'var(--space-12)' }} aria-label={title}>
      <div className={w.sectionHead}>
        <h2 className="heading-sm text-primary">{title}</h2>
        <span className="body-sm text-tertiary">{open.length} open</span>
        <span className={w.spacer} />
        {(who === 'faculty' || open.length > max) && (
          <Link to={TASKS_PATH[who]} className="label-md" style={{ color: 'var(--text-link)' }}>
            {who === 'faculty' ? 'All tasks' : 'See all'}
          </Link>
        )}
      </div>
      <ul className={w.rows}>
        {mentees.length > 0 && (
          <WorkRow
            chip={`${mentees.length} mentees`}
            tone="warning"
            title={`Mentor ${mentees.length} at-risk ${mentees.length === 1 ? 'student' : 'students'} and run their remedial slots`}
            origin={originChip(mentees[0], st)}
            due={mentees[0].due}
            cta="Open mentoring"
            to="/students/mentoring"
          />
        )}
        {rest.slice(0, Math.max(0, max - (mentees.length ? 1 : 0))).map((a) => (
          <WorkRow key={a.id} chip={KIND[a.kind ?? 'task'] ?? 'Task'} tone={a.kind === 'plan' ? 'ai' : 'info'} title={a.title} origin={originChip(a, st)} due={a.due} cta="Open" to={openPath(who, a)} />
        ))}
      </ul>
    </section>
  );
}

type Tab = 'todo' | 'sent' | 'done';

/** Where something this person sent stands: the decision, the reply, or who has it */
function sentStatus(a: Assignment): { label: string; tone: BadgeTone } {
  if (a.kind === 'approval') {
    if (a.decision === 'approved') return { label: `Approved by ${shortName(a.steps[a.steps.length - 1].by)}`, tone: 'success' };
    if (a.decision === 'returned') return { label: `Sent back by ${shortName(a.steps[a.steps.length - 1].by)}`, tone: 'danger' };
    return { label: `With ${shortName(a.holder)}`, tone: 'warning' };
  }
  return a.status === 'done' ? { label: `Done by ${shortName(a.holder)}`, tone: 'success' } : { label: `With ${shortName(a.holder)}`, tone: 'info' };
}

/** Tasks (faculty, /tasks) and My to-dos (student, /student/tasks): to do, sent by me, done; each opens in a dialog */
export function PortalTasks({ who }: { who: PortalKey }) {
  const name = who === 'faculty' ? 'Tasks' : 'My to-dos';
  usePageBreadcrumb(name);
  const st = useAssignments();
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab');
  const tab: Tab = raw === 'sent' || raw === 'done' ? raw : 'todo';
  const openId = params.get('open');
  const all = Object.values(st);
  const todo = heldBy(who, st).sort((a, b) => a.due - b.due);
  const done = all.filter((a) => a.holder === who && a.status === 'done').sort((a, b) => b.steps[b.steps.length - 1].at - a.steps[a.steps.length - 1].at);
  const sent = all.filter((a) => assignerOf(a) === who && a.holder !== who).sort((a, b) => b.steps[0].at - a.steps[0].at);
  const rows = tab === 'todo' ? todo : tab === 'sent' ? sent : done;
  const cur = openId ? st[openId] : undefined;
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const setTab = (v: Tab) => setParams(v === 'todo' ? {} : { tab: v });
  const openItem = (id: string) =>
    setParams((p) => {
      const n = new URLSearchParams(p);
      n.set('open', id);
      return n;
    });
  const close = () =>
    setParams((p) => {
      const n = new URLSearchParams(p);
      n.delete('open');
      return n;
    });

  return (
    <div className={w.page}>
      <PageHeader title={name} subtitle={who === 'faculty' ? 'From your HOD, the Dean and the offices, and what you sent them' : 'What your mentor, the placement office and Finance asked you to do, and the requests you sent'} />
      <Tabs<Tab>
        label={name}
        value={tab}
        onChange={setTab}
        items={[
          { id: 'todo', label: 'To do', count: todo.length },
          { id: 'sent', label: who === 'student' ? 'My requests' : 'Sent by me', count: sent.length },
          { id: 'done', label: 'Done', count: done.length },
        ]}
      />
      {rows.length === 0 ? (
        <EmptyState
          icon="task"
          title={tab === 'todo' ? 'Nothing to do right now' : tab === 'sent' ? (who === 'student' ? 'No requests yet' : 'Nothing sent yet') : 'Nothing done yet'}
          body={tab === 'todo' ? (who === 'faculty' ? 'When your HOD, the Dean or an office sends you work, it shows here and on your Home.' : 'When your mentor or the placement office sends you something, it shows here and on your Home.') : undefined}
        />
      ) : (
        <ul className={w.rows}>
          {rows.map((a) => {
            const s = tab === 'sent' ? sentStatus(a) : tab === 'done' ? { label: 'Done', tone: 'success' as BadgeTone } : a.due < Date.now() ? { label: 'Overdue', tone: 'danger' as BadgeTone } : { label: KIND[a.kind ?? 'task'] ?? 'Task', tone: (a.kind === 'plan' ? 'ai' : 'info') as BadgeTone };
            return (
              <li key={a.id} className={w.row}>
                <Badge tone={s.tone}>{s.label}</Badge>
                <button type="button" className={w.rowBtn} onClick={() => openItem(a.id)}>
                  <span className="label-md text-primary">{a.title}</span>
                  <span className="body-xs text-tertiary">
                    {tab === 'sent' ? `To ${shortName(a.holder)} · ${fmtDate(a.steps[0].at)}` : `${originChip(a, st)} · ${tab === 'done' ? `done ${fmtDate(a.steps[a.steps.length - 1].at)}` : `due ${dueLabel(a.due)}`}`}
                  </span>
                </button>
                <Button size="sm" variant={tab === 'todo' ? 'primary' : 'secondary'} onClick={() => openItem(a.id)}>
                  {tab === 'todo' ? 'Open' : 'View'}
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {cur && <TaskDialog a={cur} who={who} onClose={close} onDone={setToast} />}
      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </div>
  );
}

/** One item: what happened, what to do, its measure, and Mark done with a reply that goes back to the assigner */
function TaskDialog({ a, who, onClose, onDone }: { a: Assignment; who: PortalKey; onClose: () => void; onDone: (msg: string) => void }) {
  const st = useAssignments();
  const [reply, setReply] = useState('');
  useEffect(() => setReply(''), [a.id]);
  const mine = a.holder === who && a.status === 'open' && a.kind !== 'approval';
  const from = assignerOf(a);
  const fromName = shortName(from);
  const p = metricProgress(a) ?? 0;
  const link = portalLinkOf(a, who);
  const mentee = isMentee(a) ? (a.data as MenteeData).studentId : undefined;
  const last = a.steps[a.steps.length - 1];

  return (
    <Dialog
      open
      onClose={onClose}
      width={620}
      title={a.title}
      description={originChip(a, st)}
      footer={
        mine ? (
          <>
            <Button onClick={onClose}>Close</Button>
            <Button
              variant="primary"
              icon="send"
              disabled={!reply.trim()}
              onClick={() => {
                complete(a.id, who, reply);
                onDone(`Marked done. ${fromName} sees your reply.`);
                onClose();
              }}
            >
              Mark done and reply to {fromName}
            </Button>
          </>
        ) : (
          <Button onClick={onClose}>Close</Button>
        )
      }
    >
      <div className={w.dialogBody}>
        {a.happened && <p className="body-sm text-secondary">{a.happened}</p>}
        {a.recommend && (
          <div className={w.field}>
            <span className="label-sm text-secondary">{a.kind === 'plan' ? 'First step' : 'What to do'}</span>
            <p className="body-sm text-primary">{a.recommend}</p>
          </div>
        )}
        {a.metric && (
          <div className={w.field}>
            <span className="label-sm text-secondary">
              {a.metric.label}: {a.metric.current}
              {a.metric.unit ?? ''} · target {a.metric.target}
              {a.metric.unit ?? ''}
            </span>
            <Progress value={Math.round(p * 100)} tone={p >= 1 ? 'success' : 'neutral'} label={`${Math.round(p * 100)}% of the way`} />
          </div>
        )}
        {a.data?.kind === 'placement-coach' && <PlacementCoachPanel a={a} />}
        {a.steps[0].note && (
          <p className={`body-sm text-secondary ${w.reply}`}>
            {fromName}: “{a.steps[0].note}”
          </p>
        )}
        {(a.status === 'done' || a.decision) && last.by !== from && last.note && (
          <p className={`body-sm text-primary ${w.reply}`}>
            {shortName(last.by)}: “{last.note}” · {fmtDate(last.at)}
          </p>
        )}
        {(mentee || link) && (
          <div className={w.acts}>
            <Button size="sm" variant="secondary" icon="arrow-right" to={mentee ? `/students/mentoring/${mentee}` : link}>
              {mentee ? 'Open mentee' : 'Open'}
            </Button>
          </div>
        )}
        {mine && (
          <label className={w.field}>
            <span className="label-sm text-secondary">Reply to {fromName}</span>
            <TextArea aria-label={`Reply to ${fromName}`} className={w.textarea} value={reply} onChange={(e) => setReply(e.target.value)} placeholder="What you did, in a line" />
          </label>
        )}
      </div>
    </Dialog>
  );
}
