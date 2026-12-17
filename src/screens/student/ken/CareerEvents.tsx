import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { EmptyState, Input, PageHeader, SegmentedControl, Tabs, Toast } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { cEvents, EVENT_STATUS, type CEvent } from '@/data/student/placementsPrep.sample';
import s from '@/screens/student/prep/prep.module.css';

type F = 'upcoming' | 'mine' | 'past';
type D = 'all' | 'today' | 'weekend' | 'next';

/** Career Events (Ken42 · Placements): Upcoming / My events / Past, date filter, search; a card per event; RSVP and likes in place. */
export function CareerEvents() {
  const [events, setEvents] = useState<CEvent[]>(cEvents);
  const [f, setF] = useState<F>('upcoming');
  const [d, setD] = useState<D>('all');
  const [q, setQ] = useState('');
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const upcoming = events.filter((e) => e.when !== 'past');
  const mine = events.filter((e) => e.status === 'going' || e.status === 'attended');
  const past = events.filter((e) => e.when === 'past');
  const base = f === 'upcoming' ? upcoming : f === 'mine' ? mine : past;
  const rows = base.filter((e) => (d === 'all' || f === 'past' || e.when === d) && (!q.trim() || `${e.title} ${e.org} ${e.type}`.toLowerCase().includes(q.trim().toLowerCase())));
  const patch = (id: string, p: Partial<CEvent>) => setEvents((l) => l.map((e) => (e.id === id ? { ...e, ...p } : e)));

  const rsvp = (e: CEvent, going: boolean) => {
    patch(e.id, { status: going ? 'going' : 'open', going: e.going + (going ? 1 : -1), left: e.left - (going ? 1 : -1) });
    setToast({ msg: going ? `You’re going to ${e.title}` : `Cancelled: ${e.title}`, undo: () => patch(e.id, { status: e.status, going: e.going, left: e.left }) });
  };

  return (
    <div className={s.page}>
      <PageHeader title="Career events" />
      <div className={s.toolbar}>
        <Tabs<F>
          label="Events"
          value={f}
          onChange={setF}
          items={[
            { id: 'upcoming', label: 'Upcoming', count: upcoming.length },
            { id: 'mine', label: 'My events', count: mine.length },
            { id: 'past', label: 'Past', count: past.length },
          ]}
        />
        {f !== 'past' && (
          <SegmentedControl<D>
            label="When"
            value={d}
            onChange={setD}
            items={[
              { id: 'all', label: 'All dates' },
              { id: 'today', label: 'Today' },
              { id: 'weekend', label: 'This week' },
              { id: 'next', label: 'Next week' },
            ]}
          />
        )}
        <Input icon="search" className={s.search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search events" aria-label="Search events" />
      </div>

      {rows.length === 0 ? (
        <EmptyState icon="event" title="No events here" />
      ) : (
        <div className={s.grid3}>
          {rows.map((e) => {
            const st = EVENT_STATUS[e.status];
            return (
              <article key={e.id} className={s.tile} aria-label={e.title}>
                <div className={s.tileHead}>
                  <Badge tone="neutral">{e.type}</Badge>
                  <span className={s.meta}>{e.org}</span>
                </div>
                <h3 className={s.title} title={e.about}>
                  {e.title}
                </h3>
                <ul className={s.facts}>
                  <li>
                    <Icon name="clock" size={16} />
                    {e.day} · {e.time}
                  </li>
                  <li>
                    <Icon name="location" size={16} />
                    {e.venue}
                  </li>
                  <li>
                    <Icon name="users" size={16} />
                    {e.going} going · {e.left > 0 ? `${e.left} places left` : 'full'}
                  </li>
                </ul>
                <div className={s.tileFoot}>
                  {e.when === 'past' ? (
                    <Badge tone={st.tone}>{st.label}</Badge>
                  ) : e.status === 'going' ? (
                    <>
                      <Badge tone="info">{st.label}</Badge>
                      <Button size="sm" icon={null} onClick={() => rsvp(e, false)}>
                        Cancel
                      </Button>
                    </>
                  ) : e.status === 'full' ? (
                    <Badge tone="warning">Full</Badge>
                  ) : (
                    <Button size="sm" icon="check" onClick={() => rsvp(e, true)}>
                      I’m going
                    </Button>
                  )}
                  <span className={s.push} style={{ display: 'inline-flex', gap: 4 }}>
                    <button
                      type="button"
                      className={`${s.iconCount} ${e.liked ? s.liked : ''}`}
                      aria-pressed={!!e.liked}
                      aria-label={`Like ${e.title}, ${e.likes}`}
                      onClick={() => patch(e.id, { liked: !e.liked, likes: e.likes + (e.liked ? -1 : 1) })}
                    >
                      <Icon name="heart" size={16} /> {e.likes}
                    </button>
                    <span className={s.iconCount} aria-label={`${e.comments} comments`}>
                      <Icon name="message" size={16} /> {e.comments}
                    </span>
                  </span>
                </div>
              </article>
            );
          })}
        </div>
      )}
      {toast && <Toast tone="success" message={toast.msg} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}
