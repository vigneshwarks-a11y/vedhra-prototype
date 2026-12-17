import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Badge } from '@/components/primitives';
import { AgentThread, AgentWorkspace, KaiMsg, MeMsg } from '@/components/kai/AgentWorkspace';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKaiLauncher } from '@/layout/KaiContext';
import { sportSessions } from '@/data/student/campus.sample';
import { clubEvents } from '@/data/student/clubs.sample';
import { campus, live, timeRange, useCampus, type Topic } from '../campusStore';
import { about, greet, greetSports, handle } from './campusKai';
import { CardView } from '@/components/kai/cards';
import '@/layout/askKai/student/router';
import s from './chat.module.css';

const TOPICS: { id: 'all' | Topic; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'clubs', label: 'Clubs' },
  { id: 'rooms', label: 'Rooms' },
  { id: 'events', label: 'Events' },
  { id: 'sports', label: 'Sports' },
];
const START: Record<string, { topic: Topic; text?: string; sports?: boolean }> = {
  room: { topic: 'rooms', text: 'Need a room for my team today' },
  'club-week': { topic: 'clubs', text: 'What’s happening in my clubs this week?' },
  clubs: { topic: 'clubs', text: 'What clubs fit me?' },
  weekend: { topic: 'events', text: 'What’s on this weekend?' },
  sports: { topic: 'sports', sports: true },
  week: { topic: 'general', text: 'What’s my week?' },
};
/** Location keys already handled (React StrictMode runs effects twice in development). */
const handled = new Set<string>();

/**
 * Campus with KAI (/student/kai/campus): one thread for clubs, rooms, events and sports. The student says what
 * they want; KAI replies with cards (slot picker, people, booking, approval, application, event, game, team…)
 * that stay live and update in place. KAI also posts first when something happens. Topic chips filter the thread;
 * the pinned strip shows what’s next; the right panel lists everything that’s yours. Pages are optional views.
 */
export function CampusChat() {
  usePageBreadcrumb('Campus life / Campus with KAI');
  useKaiLauncher({ context: 'About campus life', suggestions: ['What’s my week?', 'Need a room for my team today'] });
  const navigate = useNavigate();
  const location = useLocation();
  const [params] = useSearchParams();
  const thread = useCampus((st) => st.thread);
  const bookings = useCampus((st) => st.bookings);
  const rsvp = useCampus((st) => st.rsvp);
  const play = useCampus((st) => st.play);
  const apps = useCampus((st) => st.apps);
  const approvals = useCampus((st) => st.approvals);
  const borrowed = useCampus((st) => st.borrowed);
  const [topic, setTopic] = useState<'all' | Topic>((START[params.get('start') ?? '']?.topic as Topic) ?? 'all');

  // Open with a job (“Book a room with KAI”) or an item from a page (“Ask KAI” on Room 204)
  useEffect(() => {
    if (handled.has(location.key)) return;
    handled.add(location.key);
    const start = params.get('start');
    const ab = params.get('about');
    if (!campus.get().thread.length && !(start && START[start]?.sports)) greet();
    if (ab) {
      setTopic('all');
      about(ab);
    } else if (start && START[start]) {
      setTopic(START[start].topic);
      if (START[start].sports) greetSports();
      if (START[start].text) handle(START[start].text!);
    }
    // Handled once: drop it from the address so a reload doesn't ask again
    if (ab || start) navigate(`/student/kai/campus${params.get('from') ? `?from=${encodeURIComponent(params.get('from')!)}` : ''}`, { replace: true });
  }, [location.key]); // eslint-disable-line react-hooks/exhaustive-deps

  // A new message outside the current filter switches back to All, so replies are never hidden
  const lastTopic = thread[thread.length - 1]?.topic;
  useEffect(() => {
    if (topic !== 'all' && lastTopic && lastTopic !== topic && lastTopic !== 'general') setTopic('all');
  }, [thread.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = topic === 'all' ? thread : thread.filter((m) => m.topic === topic || m.topic === 'general');
  const back = params.get('from');

  /* Pinned: the next booking and the next thing you’re going to */
  const nextBooking = bookings.filter((b) => live(b) && b.status === 'Confirmed')[0];
  const nextEvent = useMemo(() => {
    const ev = clubEvents.find((e) => rsvp[e.id] === 'going');
    const game = sportSessions.find((x) => play[x.id] === 'going' || play[x.id] === 'registered');
    return ev ? `${ev.title} · ${ev.day} ${ev.date} · ${ev.time.split(' to ')[0]}` : game ? `${game.title} · ${game.when}` : null;
  }, [rsvp, play]);

  const yours = (
    <aside className={s.yours} aria-label="Yours">
      <section>
        <p className="label-sm text-secondary">Bookings</p>
        <ul className={s.yList}>
          {bookings.filter(live).map((b) => (
            <li key={b.id}>
              <span className="label-sm text-primary">{b.name}</span>
              <span className="body-xs text-secondary">{timeRange(b)}</span>
              <Badge tone={b.status === 'Confirmed' ? 'success' : 'warning'}>{b.status}</Badge>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <p className="label-sm text-secondary">Going</p>
        <ul className={s.yList}>
          {clubEvents.filter((e) => rsvp[e.id] === 'going').map((e) => (
            <li key={e.id}>
              <span className="label-sm text-primary">{e.title}</span>
              <span className="body-xs text-secondary">
                {e.day} {e.date} · {e.time}
              </span>
            </li>
          ))}
          {sportSessions.filter((x) => play[x.id] === 'going' && !clubEvents.some((e) => e.id === x.id)).map((x) => (
            <li key={x.id}>
              <span className="label-sm text-primary">{x.title}</span>
              <span className="body-xs text-secondary">{x.when}</span>
            </li>
          ))}
        </ul>
      </section>
      <section>
        <p className="label-sm text-secondary">Waiting on someone</p>
        <ul className={s.yList}>
          {apps.filter((a) => a.stage === 'Submitted' || a.stage === 'Interview' || a.stage === 'Waitlisted').map((a) => (
            <li key={a.id}>
              <span className="label-sm text-primary">{a.club}</span>
              <span className="body-xs text-secondary">
                {a.stage}
                {a.interview ? ` · ${a.interview}` : ''}
              </span>
            </li>
          ))}
          {approvals.filter((a) => a.status === 'Sent').map((a) => (
            <li key={a.id}>
              <span className="label-sm text-primary">{a.title ?? 'Seminar room B-301'}</span>
              <span className="body-xs text-secondary">Waiting for {a.approver.split(' ·')[0]}</span>
            </li>
          ))}
        </ul>
      </section>
      {borrowed.some((b) => !b.returned) && (
        <section>
          <p className="label-sm text-secondary">Borrowed</p>
          <ul className={s.yList}>
            {borrowed.filter((b) => !b.returned).map((b) => (
              <li key={b.id}>
                <span className="label-sm text-primary">{b.item}</span>
                <span className="body-xs text-secondary">
                  {b.when} · {b.returnBy.toLowerCase()}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <p className="body-xs text-tertiary">KAI uses facility slots, your team’s timetables and your clubs. Never your grades. Low-risk things (RSVP, an open room) take one tap; anything that messages people or asks faculty waits for your Send.</p>
      <p className="body-xs">
        Views: <Link to="/student/clubs" className="text-link">Club Activity</Link> · <Link to="/student/facilities" className="text-link">Facility Booking</Link> · <Link to="/student/sports" className="text-link">Sports</Link> · <Link to="/student/events" className="text-link">Events</Link>
      </p>
    </aside>
  );

  return (
    <AgentWorkspace
      variant="page"
      title="Campus with KAI"
      context="Arjun R · clubs, rooms, events and sports in one thread · Wed 2 Dec"
      onExit={() => (back ? navigate(back) : navigate(-1))}
      exitLabel={back ? 'Back' : 'Back'}
      exitHint="Back to the page you came from"
      rail={yours}
      railLabel="Yours · updates live"
      composer={{ placeholder: 'Say what you want: “book a room for my team”, “extend to 14:00”, “add Kabir”, “what’s my week?”', onSend: (t) => handle(t) }}
      scrollKey={`${shown.length}-${topic}`}
    >
      <div className={s.top}>
        <div className={s.pinned} aria-label="Next up">
          <span className="caption-overline text-tertiary">Next up</span>
          <span className="body-sm text-primary">{nextBooking ? `${nextBooking.name} · ${nextBooking.start}–${nextBooking.end} ${nextBooking.day.startsWith('Today') ? 'today' : nextBooking.day}` : 'No bookings'}</span>
          {nextEvent && <span className="body-sm text-primary">· {nextEvent}</span>}
        </div>
        <div className={s.topics} role="tablist" aria-label="Filter the thread">
          {TOPICS.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={topic === t.id} className={`label-sm ${s.topic} ${topic === t.id ? s.topicOn : ''}`} onClick={() => setTopic(t.id)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>
      <AgentThread>
        {shown.map((m) =>
          m.who === 'me' ? (
            <MeMsg key={m.id}>{m.text}</MeMsg>
          ) : (
            <KaiMsg key={m.id}>
              {m.at !== 'Now' && m.at !== '10:41' && <p className="caption-overline text-tertiary">{m.at}</p>}
              {m.text && <p className="body-md text-primary">{m.text}</p>}
              {m.card && <CardView id={m.id} c={m.card} />}
              {m.source && <p className="body-xs text-tertiary">Source: {m.source}</p>}
              {m.chips && m.chips.length > 0 && (
                <div className={s.msgChips}>
                  {m.chips.slice(0, 3).map((c) => (
                    <button key={c} type="button" className={`label-sm ${s.suggest}`} onClick={() => handle(c)}>
                      {c}
                    </button>
                  ))}
                </div>
              )}
            </KaiMsg>
          ),
        )}
      </AgentThread>
    </AgentWorkspace>
  );
}
