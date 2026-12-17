import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import { Card } from '@/components/composites';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { EmptyState, TextArea } from '@/components/controls';
import { useKai } from '@/layout/KaiContext';
import type { Phase } from '@/layout/PortalContext';
import { campusLink, campusUpdates, meetKaiPrompts, movableTasks, pulse, quickActions, todayItems, todayLink, workingMemoryInsight } from '@/data/home.sample';
import { iso, relativeStart, shortDay, useLocalSchedule } from '../timetable/schedule';
import { SAMPLE_NOW } from '@/data/timetable.sample';
import { HOME_TODAY } from '@/data/homeDate.sample';
import { ScopeLabel, type Scope } from './HomeDate';
import { classesOn, holidayOn, relation, relativeName, to12h } from './dateScope';
import s from './Home.module.css';

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

export type HomeToast = { message: string; undo?: () => void; tone?: 'success' | 'neutral' } | null;

/* ── Timed KAI steps: advances one step every `ms` while `active` ── */
export function useKaiSteps(active: boolean, count: number, ms = 650) {
  const [step, setStep] = useState(0);
  useEffect(() => {
    if (!active) return;
    setStep(0);
    const timers = Array.from({ length: count }, (_, i) => window.setTimeout(() => setStep(i + 1), (i + 1) * ms));
    return () => timers.forEach(clearTimeout);
  }, [active, count, ms]);
  return step;
}

/* ── Card header with an optional second line (Setup / Closure cards) ── */
export function HeadWithMeta({
  id,
  title,
  meta,
  link,
  scope,
  date,
  flush,
}: {
  id: string;
  title: React.ReactNode;
  meta?: React.ReactNode;
  link?: { label: string; to: string };
  /** Time frame of the card's content (Selected day, Term to date, Live) */
  scope?: Scope;
  date?: Date;
  /** No bottom padding (cards whose rows carry their own padding, like the shared CardHeader) */
  flush?: boolean;
}) {
  return (
    <div className={cx(s.cardHead, flush && s.cardHeadFlush)}>
      <div className={s.cardHeadText}>
        <h2 id={id} className="heading-sm text-primary">
          {title}
        </h2>
        {meta && <p className="body-xs text-secondary">{meta}</p>}
      </div>
      {scope && <ScopeLabel scope={scope} date={date} />}
      {link && (
        <Link to={link.to} className={cx('label-sm', s.textLink)}>
          {link.label}
        </Link>
      )}
    </div>
  );
}

/* ── Today: up to 4 columns. Items come from the Timetable source for the selected day; a KAI prep tag asks KAI. ── */
type DayItem = {
  id: string;
  time: string;
  title: string;
  place: string;
  bar: string;
  to: string;
  tag?: { label: string; tone: BadgeTone };
  prep?: { label: string; prompt: string };
};

const dayQuery = (d: Date) => (iso(d) === HOME_TODAY ? '' : `?date=${iso(d)}`);

/** Setup and Closure show their phase duties on today (a different point in the semester); every other day reads the timetable. */
function useDayItems(phase: Phase, d: Date): DayItem[] {
  const local = useLocalSchedule();
  if (phase !== 'teaching' && relation(d) === 'today') return todayItems[phase].map((t) => ({ ...t, to: todayLink[t.id] ?? '/timetable/day' }));
  const isToday = relation(d) === 'today';
  const past = relation(d) === 'past';
  let nextMarked = false;
  return classesOn(d, local).map((e) => {
    let tag: DayItem['tag'];
    if (isToday) {
      const rel = relativeStart(e, SAMPLE_NOW);
      if (rel === 'now') tag = { label: 'NOW', tone: 'danger' };
      else if (!nextMarked && new Date(`${e.date}T${e.start}:00`) > SAMPLE_NOW) {
        nextMarked = true;
        tag = { label: rel.replace(/^in /, 'In '), tone: 'info' };
      }
    }
    const time = to12h(e.start);
    const prep = past ? undefined : e.prepReady ? { label: 'Prep brief ready', prompt: `Show my prep brief for ${e.title} at ${time}` } : e.kaiNote ? { label: 'KAI note', prompt: e.kaiNote.text } : undefined;
    return {
      id: e.id,
      time,
      title: e.title,
      place: `@ ${e.place.split(' · ').pop()}`,
      bar: e.tone,
      to: `/timetable/day${dayQuery(d)}`,
      tag,
      prep,
    };
  });
}

export function TodayCard({ phase, date }: { phase: Phase; date: Date }) {
  const { ask } = useKai();
  const items = useDayItems(phase, date);
  const name = relativeName(date);
  const holiday = holidayOn(date);
  const title = name === 'Today' ? 'Today' : name ? `${name} · ${shortDay(date)}` : shortDay(date);
  return (
    <Card aria-labelledby="today-title" className={s.cardGap}>
      <HeadWithMeta id="today-title" title={title} scope="day" link={{ label: 'Day view →', to: `/timetable/day${dayQuery(date)}` }} flush />
      {items.length === 0 ? (
        <EmptyState
          icon="calendar"
          title={`No classes on ${shortDay(date)}`}
          body={holiday ? `${holiday} · campus holiday` : 'Nothing is scheduled on your timetable for this day.'}
          action={
            <Button size="sm" to={`/timetable${dayQuery(date)}`}>
              Open timetable
            </Button>
          }
        />
      ) : (
        <ul className={s.todayRow}>
          {items.map((t) => (
            <li key={t.id} className={cx(s.todayItem, s[`bar_${t.bar}`])}>
              <Link to={t.to} className={s.todayLink}>
                <span className={s.todayTime}>
                  <span className="label-sm text-secondary">{t.time}</span>
                  {t.tag && <Badge tone={t.tag.tone}>{t.tag.label}</Badge>}
                </span>
                <span className={cx('label-md text-primary', s.todayTitle)}>{t.title}</span>
                <span className="body-xs text-secondary">{t.place}</span>
              </Link>
              {t.prep && (
                <button type="button" className={s.prepButton} onClick={() => ask(t.prep!.prompt)} aria-label={`${t.prep.label}: ask KAI about ${t.title}`}>
                  <Badge tone="ai">{t.prep.label}</Badge>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 && (
        <Link to={`/timetable${dayQuery(date)}`} className={cx('label-sm', s.textLink, s.calendarLink)}>
          View full calendar →
        </Link>
      )}
    </Card>
  );
}

/* ── Quick actions: coloured tiles (Teaching) or a 2×2 grid (Setup, Closure) ── */
export function QuickActionsCard({ phase }: { phase: Phase }) {
  const items = quickActions[phase];
  if (phase === 'teaching')
    return (
      <Card aria-labelledby="quick-title" className={s.cardGap}>
        <HeadWithMeta id="quick-title" title="Quick actions" scope="live" flush />
        <div className={s.quickTiles}>
          {items.map((q) => (
            <Link key={q.id} to={q.to} className={cx(s.quickTile, s[`quick_${q.tone}`])}>
              {q.icon && <Icon name={q.icon} size={16} />}
              <span className="label-md text-primary">{q.label}</span>
            </Link>
          ))}
        </div>
      </Card>
    );
  return (
    <Card aria-labelledby="quick-title" className={s.cardGap}>
      <HeadWithMeta id="quick-title" title="Quick actions" scope="live" flush />
      <div className={s.quickGrid}>
        {items.map((q) => (
          <Link key={q.id} to={q.to} className={cx('label-sm', s.quickCell)}>
            {q.label}
          </Link>
        ))}
      </div>
    </Card>
  );
}

/* ── Campus updates: one row pattern everywhere. Icon tile · title (primary) · category badge, details ·
 * posted date on the right. Colour only for deadlines that need the faculty (status in words). ── */
export function CampusUpdatesCard({ compact }: { compact: boolean }) {
  const items = compact ? campusUpdates.slice(0, 4) : campusUpdates;
  return (
    <Card aria-labelledby="updates-title" className={s.card}>
      <HeadWithMeta id="updates-title" title="Campus Updates" scope="live" link={{ label: 'View all →', to: '/events' }} flush />
      <ul className={cx(s.rows, s.rowsRuled)}>
        {items.map((u) => (
          <li key={u.id}>
            <Link to={campusLink[u.id] ?? '/events'} className={s.updateRow}>
              <span className={s.updateIcon} aria-hidden="true">
                <Icon name={u.icon} size={20} />
              </span>
              <span className={s.rowText}>
                <span className="label-md text-primary">{u.title}</span>
                <span className={s.updateMeta}>
                  <Badge tone="neutral">{u.category}</Badge>
                  <span className="body-xs text-secondary">
                    {u.meta}
                    {u.deadline && ` · ${u.deadline}`}
                  </span>
                  {u.due && <Badge tone={u.due.tone}>{u.due.label}</Badge>}
                </span>
              </span>
              <span className={cx('body-xs text-tertiary tabular', s.updateDate)}>{u.date}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ── Wellbeing pulse: Good / Okay / Heavy. Heavy shows KAI's offer to move non-urgent tasks. ── */
type Pulse = 'good' | 'okay' | 'heavy';
const PULSES: { id: Pulse; label: string }[] = [
  { id: 'good', label: 'Good' },
  { id: 'okay', label: 'Okay' },
  { id: 'heavy', label: 'Heavy' },
];

export function PulseCard({ phase, onToast }: { phase: Phase; onToast: (t: HomeToast) => void }) {
  const copy = pulse[phase];
  const tasks = movableTasks[phase];
  const [value, setValue] = useState<Pulse | null>(null);
  const [offer, setOffer] = useState<'open' | 'moved' | 'kept'>('open');
  const [moveChat, setMoveChat] = useState(false);

  const pick = (p: Pulse) => {
    setValue((cur) => (cur === p ? null : p));
    setOffer('open');
  };
  const move = () => {
    setMoveChat(false);
    setOffer('moved');
    onToast({ message: `${tasks.length} tasks moved · saved locally`, tone: 'success', undo: () => setOffer('open') });
  };

  return (
    <Card aria-labelledby="pulse-title" className={s.cardGap}>
      <div className={s.cardHeadText}>
        <h2 id="pulse-title" className="heading-sm text-primary">
          {copy.title}
        </h2>
        <p className="body-xs text-secondary">{copy.subtitle}</p>
      </div>
      <div className={s.pulseButtons} role="group" aria-label={copy.title}>
        {PULSES.map((p) => (
          <button key={p.id} type="button" aria-pressed={value === p.id} className={cx('label-sm', s.pulseButton, value === p.id && s.pulseSelected)} onClick={() => pick(p.id)}>
            {p.label}
          </button>
        ))}
      </div>

      {value === 'heavy' && offer === 'open' && (
        <div className={s.offer} role="region" aria-label="KAI offer">
          <p className={cx('label-md text-ai', s.offerTitle)}>
            <Icon name="sparkles" size={14} />
            KAI can move {tasks.length} non-urgent tasks
          </p>
          <ul className={s.offerList}>
            {tasks.map((t) => (
              <li key={t.id} className="body-xs">
                <span className="text-primary">{t.title}</span>
                <span className="text-secondary tabular">
                  {t.from} → {t.to}
                </span>
              </li>
            ))}
          </ul>
          <p className="body-xs text-tertiary">from your calendar and open tasks · nothing urgent is moved</p>
          <div className={s.offerActions}>
            <Button size="sm" variant="ai" onClick={() => setMoveChat(true)}>
              Move {tasks.length} tasks
            </Button>
            <Button size="sm" onClick={() => setOffer('kept')}>
              Keep as is
            </Button>
          </div>
        </div>
      )}
      {value === 'heavy' && offer === 'moved' && (
        <p className="body-xs text-success" role="status">
          {tasks.length} tasks moved (local). Take it easy.
        </p>
      )}
      {value && value !== 'heavy' && (
        <p className="body-xs text-secondary" role="status">
          Thanks. Saved for you only.
        </p>
      )}
      {copy.footnote && (!value || (value === 'heavy' && offer === 'kept')) && <p className="body-xs text-tertiary">{copy.footnote}</p>}
      <KaiTaskPanel
        open={moveChat}
        onClose={() => setMoveChat(false)}
        title={`Move ${tasks.length} non-urgent tasks`}
        context="Home · uses your calendar and open tasks"
        command={`I’m feeling the load. Move the ${tasks.length} non-urgent tasks.`}
        steps={[{ text: 'Read your calendar and open tasks for this week' }, { text: `Picked ${tasks.length} tasks with no deadline this week` }, { text: 'Found free time later for each one; nothing urgent is moved' }]}
        resultTitle={`${tasks.length} tasks to move`}
        rows={tasks.map((t) => ({ label: t.title, value: `${t.from} → ${t.to}` }))}
        confirmLabel={`Move ${tasks.length} tasks`}
        onConfirm={move}
        editLabel="Keep as is"
        onEdit={() => {
          setMoveChat(false);
          setOffer('kept');
        }}
        footnote="Only your own tasks move, saved locally. Classes and deadlines stay as they are."
      />
    </Card>
  );
}

/* ── Meet KAI: prompts open the Ask KAI panel; "Show 3 more prompts" reveals more ── */
export function MeetKaiCard({ phase }: { phase: Phase }) {
  const { ask } = useKai();
  const { prompts, more } = meetKaiPrompts[phase];
  const [showMore, setShowMore] = useState(false);
  const list = showMore && more ? [...prompts, ...more] : prompts;
  return (
    <Card aria-labelledby="meetkai-title" className={s.cardGap}>
      <div className={s.cardHeadText}>
        <h2 id="meetkai-title" className={cx('heading-sm text-primary', s.meetTitle)}>
          <span className="text-ai">
            <Icon name="sparkles" size={16} />
          </span>
          Meet KAI - your academic assistant
        </h2>
        <p className="body-xs text-secondary">Try a prompt or type your own in the search bar above.</p>
      </div>
      <ul className={s.prompts} id="meetkai-prompts">
        {list.map((p) => (
          <li key={p}>
            <button type="button" className={cx(more ? 'label-sm' : 'body-sm', s.prompt)} onClick={() => ask(p)}>
              <span>“{p}”</span>
              <Icon name="arrow-right" size={more ? 14 : 16} />
            </button>
          </li>
        ))}
      </ul>
      {more && (
        <button type="button" className={cx('label-sm', s.moreLink)} aria-expanded={showMore} aria-controls="meetkai-prompts" onClick={() => setShowMore((v) => !v)}>
          {showMore ? 'Show fewer prompts' : `Show ${more.length} more prompts`}
        </button>
      )}
    </Card>
  );
}

/* ── Recap dialog: KAI drafts (simulated steps), the faculty member edits and saves ── */
const RECAP_STEPS = ['Reading 11 Ask-this-course questions', 'Matching them to your Module 3 slides', 'Drafting a 10-minute recap'];

export function RecapDialog({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: () => void }) {
  const [text, setText] = useState(workingMemoryInsight.draft);
  return (
    <KaiTaskPanel
      open={open}
      onClose={onClose}
      title="Recap on working memory"
      context="Home · uses Ask-this-course questions and your Module 3 slides"
      command="Draft a 10-minute recap on working memory for Wednesday’s lecture."
      steps={RECAP_STEPS.map((t) => ({ text: t }))}
      resultTitle="Recap on working memory"
      preview={
        <>
          <TextArea aria-label="Recap draft" rows={10} value={text} onChange={(e) => setText(e.target.value)} />
          <p className={cx('body-xs text-tertiary', s.source)}>
            <Icon name="sparkles" size={12} />
            {workingMemoryInsight.draftSource}
          </p>
        </>
      }
      confirmLabel="Save as draft"
      onConfirm={onSave}
      footnote="For Wednesday’s Cognitive Psychology lecture. Edit before saving. Nothing is shared with students."
    />
  );
}
