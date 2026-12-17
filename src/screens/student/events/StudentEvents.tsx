import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card, CardHeader } from '@/components/composites';
import { Chip, Dialog, EmptyState, InfoTip, Input, KaiPromptBar, PageHeader, TextArea, Toast } from '@/components/controls';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { eventFilters, laterEvents, weekEvents } from '@/data/student/campus.sample';
import { eventPicks, PICK_LABEL } from '@/data/student/eventPicks.sample';
import { campus as c, OppCard } from '../campus/parts';
import { Link } from 'react-router-dom';
import { setRsvps, useRsvps } from './rsvpStore';
import { EventsClubsSwitch } from './EventsClubsSwitch';
import s from './events.module.css';

type Filter = (typeof eventFilters)[number];
const LAUNCHER = { context: 'Events on campus', suggestions: ['What’s on this weekend that fits my plan?', 'Which events is my club running?'] as [string, string] };

/** S15 Events (Figma 180:5716) + S15.1 KAI task · RSVP (191:13378). */
export function StudentEvents() {
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();
  const [filter, setFilter] = useState<Filter>('Everything');
  const rsvps = useRsvps();
  const [task, setTask] = useState(false);
  const [host, setHost] = useState(false);
  const [idea, setIdea] = useState({ title: '', desc: '' });
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const status = (id: string) => rsvps.find((r) => r.id === id)?.status;
  const toggle = (id: string, title: string, meta: string) => {
    const prev = rsvps;
    if (status(id)) {
      setRsvps(rsvps.filter((r) => r.id !== id));
      setToast({ msg: `Removed ${title} from your RSVPs`, undo: () => setRsvps(prev) });
    } else {
      setRsvps([...rsvps, { id, title, meta, status: 'Interested' }]);
      setToast({ msg: `Marked interested in ${title}`, undo: () => setRsvps(prev) });
    }
  };
  const list = weekEvents.filter((e) => filter === 'Everything' || e.tags.includes(filter));

  return (
    <div className={c.page}>
      <PageHeader
        title="Events & Clubs"
        subtitle="Make plans worth remembering."
        actions={<>
<Button icon="plus" onClick={() => setHost(true)}>
            Host an event
          </Button>
</>}
      />
      <EventsClubsSwitch value="events" />
      <KaiPromptBar
        topic="events"
        onAsk={(q) => (/build with ai|sign me up/i.test(q) ? setTask(true) : ask(q))}
        prompts={['What’s on this weekend that fits my plan?', 'Which events is my club running?', { label: 'Sign me up for Build with AI and remind me', kind: 'draft' }]}
      />
      <section className={s.picks} aria-labelledby="ev-picks">
        <div className={s.picksHead}>
          <h2 id="ev-picks" className="heading-lg">
            Picked for you <InfoTip>From your clubs, your friends and your free time.</InfoTip>
          </h2>
        </div>
        <ul className={s.pickGrid}>
          {eventPicks.map((p) => {
            const st = status(p.id);
            return (
              <li key={p.id} className={s.pick}>
                <span className={`label-sm ${s.pickTag} ${s[`tag_${p.kind}`]}`}>
                  <Icon name={p.kind === 'club' ? 'users' : p.kind === 'popular' ? 'trend-up' : 'message'} size={14} />
                  {PICK_LABEL[p.kind]}
                </span>
                <span className={`heading-sm ${s.pickTitle}`}>
                  {p.title} <InfoTip label="Why this pick">{p.why}</InfoTip>
                </span>
                <span className="body-xs">{p.when}</span>
                <span className={s.pickFoot}>
                  <span className="body-xs">{p.going} going</span>
                  <button
                    type="button"
                    className={`label-sm ${s.pickBtn} ${st ? s.pickBtnOn : ''}`}
                    aria-pressed={!!st}
                    onClick={() => (p.id === 'ai' && !st ? setTask(true) : toggle(p.id, p.title, p.when))}
                  >
                    {st === 'Going' ? '✓ Going' : st ? '✓ Interested' : 'I’m interested'}
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      </section>
      <div className={c.chips} role="group" aria-label="Filter events">
        {eventFilters.map((f) => (
          <Chip solid key={f} selected={filter === f} onClick={() => setFilter(f)}>
            {f}
          </Chip>
        ))}
      </div>
      <div className={c.columns}>
        <div className={c.left}>
          <Card aria-labelledby="ev-week">
            <CardHeader id="ev-week" title="This week" link={{ label: 'Calendar', to: '/student/timetable' }} />
            <div className={c.stack}>
              {list.length === 0 && <EmptyState icon="event" title="Nothing in this filter this week" body="Try Everything to see all events." />}
              {list.map((e) => {
                const st = status(e.id);
                return (
                  <OppCard
                    key={e.id}
                    o={e}
                    action={st === 'Going' ? 'Going' : st ? 'Interested' : e.action}
                    pressed={!!st}
                    onAction={() => (e.id === 'ai' && !st ? setTask(true) : toggle(e.id, e.title, e.details))}
                  />
                );
              })}
              <Link to="/student/events/all" className={`label-md ${s.viewAll}`}>
                View all events ({weekEvents.length + laterEvents.length})
                <Icon name="arrow-right" size={16} />
              </Link>
            </div>
          </Card>
        </div>
        <div className={c.right}>
          <Card aria-labelledby="ev-rsvp">
            <CardHeader id="ev-rsvp" title="Your RSVPs" />
            <ul className={c.list}>
              {rsvps.map((r) => (
                <li key={r.id} className={c.row}>
                  <span className={c.tile}>
                    <Icon name="calendar" size={16} />
                  </span>
                  <span className={c.rowText}>
                    <span className="label-md text-primary">{r.title}</span>
                    <span className="body-xs text-tertiary">{r.meta}</span>
                  </span>
                  <Badge tone={r.status === 'Going' ? 'success' : 'info'}>{r.status}</Badge>
                </li>
              ))}
            </ul>
          </Card>
          <Card aria-labelledby="ev-idea">
            <CardHeader id="ev-idea" title="Got an idea?" />
            <div className={c.stack}>
              <p className="body-sm text-secondary">Host a study jam, game or showcase.</p>
              <div>
                <Button size="sm" icon="plus" onClick={() => setHost(true)}>
                  Host an event
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>

      <KaiTaskPanel
        open={task}
        onClose={() => setTask(false)}
        context="Events · uses your timetable and study plan"
        command="Sign me up for Build with AI and remind me."
        steps={[{ text: 'Today 18:00 to 20:00 · Tech Lab 3' }, { text: 'No clash with classes or your study plan' }, { text: 'You’re a member of the host club' }]}
        resultIcon="calendar"
        resultTitle="Build with AI: from prompt to prototype"
        rows={[
          { label: 'RSVP', value: 'Going' },
          { label: 'Timetable', value: 'Added · today 18:00 to 20:00' },
          { label: 'Reminder', value: '17:30 · bring your laptop' },
        ]}
        confirmLabel="Confirm RSVP"
        onEdit={() => {
          setTask(false);
          ask('Change my RSVP reminder for Build with AI');
        }}
        onConfirm={() => {
          const prev = rsvps;
          setTask(false);
          setRsvps([{ id: 'ai', title: 'Build with AI: from prompt to prototype', meta: 'Today 18:00 · Tech Lab 3 · reminder 17:30', status: 'Going' }, ...rsvps]);
          setToast({ msg: 'You’re going. Added to your timetable, reminder at 17:30', undo: () => setRsvps(prev) });
        }}
        footnote="Nothing is sent or changed until you confirm."
      />
      <Dialog
        open={host}
        onClose={() => setHost(false)}
        title="Host an event"
        description="Student Affairs reviews new events before they’re listed."
        footer={
          <>
            <Button onClick={() => setHost(false)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!idea.title.trim()}
              onClick={() => {
                setHost(false);
                setIdea({ title: '', desc: '' });
                setToast({ msg: 'Event proposal sent to Student Affairs' });
              }}
            >
              Send for review
            </Button>
          </>
        }
      >
        <div className={c.stack}>
          <label className={c.field}>
            <span className="label-md text-primary">Event name</span>
            <Input aria-label="Event name" value={idea.title} onChange={(e) => setIdea({ ...idea, title: e.target.value })} placeholder="e.g. Saturday study jam" />
          </label>
          <label className={c.field}>
            <span className="label-md text-primary">What’s it about?</span>
            <TextArea aria-label="What’s it about?" rows={3} value={idea.desc} onChange={(e) => setIdea({ ...idea, desc: e.target.value })} />
          </label>
        </div>
      </Dialog>
      {toast && <Toast tone="success" message={toast.msg} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}
