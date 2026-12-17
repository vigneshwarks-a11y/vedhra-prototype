/** Student cards: actions (L0–L3), menu, what-if, watch, ticket, money, labelled answer. */
import { useEffect, useState } from 'react';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { TextArea } from '@/components/controls';
import { meals, weekMenu } from '@/data/student/campus.sample';
import { FEES, feeItems, inr } from '@/data/student/fees.sample';
import { campus, useCampus, type Card } from '@/screens/student/campus/campusStore';
import { handle } from '@/screens/student/campus/chat/campusKai';
import { actionById, confirmAction, undoAction, whatIfFriday } from '@/layout/askKai/student/actions';
import s from './cards.module.css';
import { cx, Shell } from './Shell';

const LEVEL_NOTE: Record<string, string> = { L1: 'One tap', L2: 'Not sent', L3: 'Review before you confirm' };

/** A registered action: L0 done with Undo for 10 s · L1 Confirm · L2 editable draft, Send · L3 summary, Confirm. */
export function ActionCard({ id, c }: { id: string; c: Extract<Card, { type: 'action' }> }) {
  const a = actionById(c.actionId);
  const [text, setText] = useState(c.body ?? '');
  const [undoable, setUndoable] = useState(c.state === 'done' && a?.level === 'L0' && !!a?.undo);
  useEffect(() => {
    if (!undoable) return;
    const t = window.setTimeout(() => setUndoable(false), 10000);
    return () => window.clearTimeout(t);
  }, [undoable]);
  if (!a) return null;
  const p = a.preview(c.slots);
  const done = c.state === 'done';
  const sent = a.level === 'L2';
  const badge = done ? <Badge tone="success">{sent ? 'Sent ✓' : 'Done ✓'}</Badge> : c.state === 'cancelled' ? <Badge tone="neutral">Cancelled</Badge> : c.state === 'undone' ? <Badge tone="neutral">Undone</Badge> : a.level !== 'L0' ? <Badge tone={a.level === 'L3' ? 'warning' : a.level === 'L2' ? 'neutral' : 'info'}>{LEVEL_NOTE[a.level]}</Badge> : undefined;
  return (
    <Shell title={p.title} meta={p.to ? `To ${p.to}` : p.meta} badge={badge}>
      {p.rows && (
        <dl className={s.kv}>
          {p.rows.map(([k, v]) => (
            <div key={k}>
              <dt className="body-xs text-secondary">{k}</dt>
              <dd className="body-sm text-primary">{v}</dd>
            </div>
          ))}
        </dl>
      )}
      {a.level === 'L2' && (c.state === 'editing' ? <TextArea aria-label="Draft" rows={6} value={text} onChange={(e) => setText(e.target.value)} /> : <p className={cx('body-sm text-primary', s.pre, s.draftBox)}>{c.body ?? p.body}</p>)}
      {a.level === 'L3' && p.happens && !done && (
        <>
          <p className="label-sm text-secondary">What will happen</p>
          <ul className={s.happens}>
            {p.happens.map((h) => (
              <li key={h} className="body-sm text-primary">
                {h}
              </li>
            ))}
          </ul>
        </>
      )}
      {p.rule && !done && <p className="body-xs text-secondary">Rule: {p.rule}</p>}
      {done && c.note && <p className="body-sm text-primary">{c.note}</p>}
      {c.state === 'cancelled' && <p className="body-xs text-tertiary">Cancelled. Nothing was {sent ? 'sent' : 'changed'}.</p>}
      {(c.state === 'open' || c.state === 'editing') && (
        <div className={s.cardActions}>
          <Button variant="primary" onClick={() => confirmAction(id, a.id, c.slots, a.level === 'L2' ? (c.state === 'editing' ? text : c.body ?? p.body) : undefined)}>
            {p.confirm ?? (a.level === 'L2' ? 'Send' : 'Confirm')}
          </Button>
          {a.level === 'L2' && (
            <Button onClick={() => campus.updateCard(id, c.state === 'editing' ? { state: 'open', body: text } : { state: 'editing' })}>{c.state === 'editing' ? 'Done editing' : 'Edit'}</Button>
          )}
          <Button onClick={() => campus.updateCard(id, { state: 'cancelled' })}>Cancel</Button>
        </div>
      )}
      {done && undoable && (
        <div className={s.cardActions}>
          <Button size="sm" onClick={() => (undoAction(id, a.id, c.slots), setUndoable(false))}>
            Undo
          </Button>
        </div>
      )}
      {done && a.watch && <p className="body-xs text-secondary">Want me to keep an eye on it? Say “{a.watch.toLowerCase()}”.</p>}
    </Shell>
  );
}

export function MenuCard({ c }: { c: Extract<Card, { type: 'menu' }> }) {
  if (c.day === 'week')
    return (
      <Shell title="Mess 2 · this week" meta="Veg plan · 30 Nov to 6 Dec">
        <ul className={s.rows}>
          {weekMenu.map((d) => (
            <li key={d.day} className={s.row}>
              <span className="label-sm text-primary" style={{ minWidth: 56 }}>{d.day}</span>
              <span className={s.grow}>
                <span className="body-xs text-secondary">{d.b} · {d.l} · {d.d}</span>
              </span>
            </li>
          ))}
        </ul>
      </Shell>
    );
  const tomorrow = weekMenu.find((d) => d.day.startsWith('Thu'))!;
  const list = c.day === 'tomorrow' ? [{ name: 'Breakfast', time: '07:30 to 09:30', menu: tomorrow.b }, { name: 'Lunch', time: '12:30 to 14:30', menu: tomorrow.l }, { name: 'Dinner', time: '19:30 to 21:30', menu: tomorrow.d }] : meals;
  return (
    <Shell title={`Mess 2 · ${c.day === 'tomorrow' ? 'Thu 3 Dec' : 'today, Wed 2 Dec'}`} meta="Veg plan · Jain option on request at the counter">
      <ul className={s.rows}>
        {list.map((m) => (
          <li key={m.name} className={cx(s.row, c.meal === m.name && s.rowOn)}>
            <span className={s.grow}>
              <span className="label-sm text-primary">
                {m.name} · {m.time.replace(' to ', '–')}
              </span>
              <span className="body-xs text-secondary">{m.menu}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className={s.cardActions}>
        <Button size="sm" onClick={() => handle('Rate today’s lunch')}>Rate</Button>
        <Button size="sm" onClick={() => handle('Keep my plate, I’ll be late for dinner')}>Late plate</Button>
        <Button size="sm" onClick={() => handle('Mess off Saturday dinner')}>Mess-off</Button>
      </div>
    </Shell>
  );
}

export function WhatIfCard({ c }: { c: Extract<Card, { type: 'whatif' }> }) {
  const rows = whatIfFriday();
  return (
    <Shell title={`If you miss ${c.day}`} meta="75% to sit the end-sem">
      <ul className={s.rows}>
        {rows.map((r) => (
          <li key={r.code} className={s.row}>
            <span className={s.grow}>
              <span className="label-sm text-primary">{r.name}</span>
              <span className="body-xs text-secondary">{r.time}</span>
            </span>
            <span className={cx('label-sm tabular', r.after < 75 ? 'text-danger' : 'text-primary')}>
              {r.now.toFixed(1)}% → {r.after.toFixed(1)}%
            </span>
          </li>
        ))}
      </ul>
      <p className="body-xs text-secondary">{rows.some((r) => r.after < 75) ? 'Operating Systems is already below 75%; missing the lab takes it further down. Skip DBMS or SE if you must, not the OS lab.' : 'All subjects stay above 75%.'}</p>
    </Shell>
  );
}

export function WatchCard({ c }: { c: Extract<Card, { type: 'watch' }> }) {
  const w = useCampus((st) => st.watches.find((x) => x.id === c.watchId));
  if (!w) return null;
  return (
    <Shell title={`Watching: ${w.label}`} meta={`${w.kind === 'match' ? 'Menu match' : w.kind === 'status' ? 'Status changes' : w.kind === 'time' ? 'Reminder' : 'Threshold'}${w.until ? ` · ${w.until}` : ''} · quiet 23:00–07:00`} badge={w.stopped ? <Badge tone="neutral">Stopped</Badge> : <Badge tone="info">Watching</Badge>}>
      {!w.stopped && (
        <div className={s.cardActions}>
          <Button size="sm" onClick={() => campus.stopWatch(w.id)}>
            Stop watching this
          </Button>
        </div>
      )}
    </Shell>
  );
}

const STEPS = ['Raised', 'Visit booked', 'Fixed'] as const;
export function TicketCard({ c }: { c: Extract<Card, { type: 'ticket' }> }) {
  const t = useCampus((st) => st.tickets.find((x) => x.id === c.ticketId));
  if (!t) return null;
  const idx = STEPS.indexOf(t.status);
  return (
    <Shell title={`${t.id} · ${t.title}`} meta={`${t.team} · Room ${t.room} · visit ${t.visit}`} badge={<Badge tone={t.status === 'Fixed' ? 'success' : 'info'}>{t.status}</Badge>}>
      <ol className={s.timeline} aria-label="Request status">
        {STEPS.map((st, i) => (
          <li key={st} className={cx('body-xs', s.step, i <= idx && s.stepDone, i === idx && s.stepNow)}>
            {st}
          </li>
        ))}
      </ol>
    </Shell>
  );
}

export function MoneyCard() {
  return (
    <Shell title={`${inr(FEES.due)} due 15 Dec`} meta={`Autumn 2026 · ${inr(FEES.paid)} paid · ${inr(FEES.aid)} aid`}>
      <ul className={s.rows}>
        {feeItems.map((f) => (
          <li key={f.name} className={s.row}>
            <span className={s.grow}>
              <span className="label-sm text-primary">{f.name}</span>
              <span className="body-xs text-secondary">{f.meta}</span>
            </span>
            <span className="label-sm tabular text-primary">
              {inr(f.amount - f.paid)}
              {f.paid ? <span className="body-xs text-tertiary"> of {inr(f.amount)}</span> : null}
            </span>
          </li>
        ))}
        <li className={s.row}>
          <span className={cx('label-sm text-primary', s.grow)}>Aid</span>
          <span className="label-sm tabular text-success">− {inr(FEES.aid)}</span>
        </li>
      </ul>
      <div className={s.cardActions}>
        <Button size="sm" variant="primary" onClick={() => handle('Pay my fee')}>Pay</Button>
        <Button size="sm" onClick={() => handle('Split my fee')}>Instalments</Button>
        <Button size="sm" onClick={() => handle('Remind me before the fee is due')}>Remind me</Button>
      </div>
    </Shell>
  );
}

export function AnswerCard({ c }: { c: Extract<Card, { type: 'answer' }> }) {
  return (
    <div className={s.answerParts}>
      {c.parts.map((p) => (
        <div key={p.label}>
          <p className={cx('label-sm', p.label.startsWith('General') ? 'text-secondary' : 'text-ai')}>{p.label}</p>
          <p className="body-md text-primary">{p.text}</p>
        </div>
      ))}
    </div>
  );
}
