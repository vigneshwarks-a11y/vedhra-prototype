import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Card, StatStrip } from '@/components/composites';
import { EmptyState, PageHeader, Tabs, Toast } from '@/components/controls';
import { Avatar, Badge } from '@/components/primitives';
import { freeSlots, mRequests, mSessions, myMentor, type MSession } from '@/data/student/placementsPrep.sample';
import s from '@/screens/student/prep/prep.module.css';
import { DateField } from '@/components/DateField';

type F = 'upcoming' | 'past';
const EMPTY = { topic: '', date: '', time: '', length: '30', mode: 'In person' as MSession['mode'], venue: '' };
const fmtDay = (iso: string) => new Date(`${iso}T00:00`).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).replace(',', '');
const addMin = (t: string, m: number) => {
  const [h, mm] = t.split(':').map(Number);
  const x = h * 60 + mm + m;
  return `${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}`;
};

/** Career Mentorship (Ken42 · Placements): mentor, sessions, requests. Book a session opens inline on the page (no pop-up); KAI suggests slots free for both of you. */
export function CareerMentorship() {
  const [sessions, setSessions] = useState<MSession[]>(mSessions);
  const [f, setF] = useState<F>('upcoming');
  const [booking, setBooking] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const upcoming = sessions.filter((x) => !x.past);
  const past = sessions.filter((x) => x.past);
  const waiting = sessions.filter((x) => x.requested).length;
  const rows = f === 'upcoming' ? upcoming : past;
  const ready = form.topic.trim() && form.date && form.time;

  const submit = () => {
    if (!ready) return;
    const id = `ms${Date.now()}`;
    const n: MSession = {
      id,
      topic: form.topic.trim(),
      day: fmtDay(form.date),
      time: `${form.time} – ${addMin(form.time, Number(form.length))}`,
      mode: form.mode,
      venue: form.venue.trim() || (form.mode === 'Online' ? 'Link sent on confirmation' : myMentor.room),
      requested: true,
    };
    setSessions((l) => [n, ...l]);
    setBooking(false);
    setForm(EMPTY);
    setF('upcoming');
    setToast({ msg: `Requested. The placement office confirms the time with ${myMentor.name}.`, undo: () => setSessions((l) => l.filter((x) => x.id !== id)) });
  };
  const cancel = (x: MSession) => {
    setSessions((l) => l.filter((y) => y.id !== x.id));
    setToast({ msg: `Cancelled: ${x.topic}`, undo: () => setSessions((l) => [x, ...l]) });
  };

  return (
    <div className={s.page}>
      <PageHeader
        title="Career mentorship"
        kaiLine={false}
        actions={
          <Button variant="primary" icon="calendar" aria-expanded={booking} onClick={() => setBooking((b) => !b)}>
            Book a session
          </Button>
        }
      />
      <StatStrip
        label="Mentorship"
        variant="compact"
        stats={[
          { label: 'My mentor', value: myMentor.name, meta: 'Professor' },
          { label: 'Sessions held', value: past.length },
          { label: 'Upcoming', value: upcoming.length },
          { label: 'Requests', value: waiting },
        ]}
      />

      <div className={s.columns}>
        <div className={s.stack}>
          {booking && (
            <Card aria-labelledby="cm-book">
              <div className={s.sectionHead}>
                <h2 id="cm-book">Book with {myMentor.name}</h2>
                <InfoTip label="How booking works">The placement office confirms the time with your mentor, usually the same day.</InfoTip>
              </div>
              <form
                className={s.form}
                onSubmit={(e) => {
                  e.preventDefault();
                  submit();
                }}
              >
                <div className={s.slotRow} role="group" aria-label="Free for both of you">
                  <span className={s.slotLabel}>
                    <Icon name="sparkles" size={14} /> Free for both of you
                  </span>
                  {freeSlots.map((x) => {
                    const on = form.date === x.date && form.time === x.time;
                    return (
                      <button key={x.date} type="button" title={x.why} className={`${s.chip} ${on ? s.chipOn : ''}`} aria-pressed={on} onClick={() => setForm((f) => ({ ...f, date: x.date, time: x.time }))}>
                        {x.day} · {x.time}
                      </button>
                    );
                  })}
                  <InfoTip label="Where the slots come from" size={14}>
                    KAI checked your timetable and {myMentor.name}’s calendar. Pick one, or set your own time below.
                  </InfoTip>
                </div>
                <label className={s.field}>
                  <span>Topic</span>
                  <input className={s.control} autoFocus value={form.topic} onChange={(e) => setForm((f) => ({ ...f, topic: e.target.value }))} placeholder="Resume review, mock interview, career planning…" />
                </label>
                <div className={s.formGrid}>
                  <div className={s.field}>
                    <DateField label="Date" value={form.date} onChange={(date) => setForm((f) => ({ ...f, date }))} />
                  </div>
                  <label className={s.field}>
                    <span>Time</span>
                    <input type="time" className={s.control} value={form.time} onChange={(e) => setForm((f) => ({ ...f, time: e.target.value }))} />
                  </label>
                  <label className={s.field}>
                    <span>Length</span>
                    <select className={s.control} value={form.length} onChange={(e) => setForm((f) => ({ ...f, length: e.target.value }))}>
                      <option value="15">15 minutes</option>
                      <option value="30">30 minutes</option>
                      <option value="45">45 minutes</option>
                    </select>
                  </label>
                  <label className={s.field}>
                    <span>Mode</span>
                    <select className={s.control} value={form.mode} onChange={(e) => setForm((f) => ({ ...f, mode: e.target.value as MSession['mode'] }))}>
                      <option>In person</option>
                      <option>Online</option>
                    </select>
                  </label>
                </div>
                <label className={s.field}>
                  <span>Venue (optional)</span>
                  <input className={s.control} value={form.venue} onChange={(e) => setForm((f) => ({ ...f, venue: e.target.value }))} placeholder="Leave it to your mentor, or suggest a place" />
                </label>
                <div className={s.formActions}>
                  <Button type="submit" variant="primary" icon="send" disabled={!ready}>
                    Request session
                  </Button>
                  <Button onClick={() => (setBooking(false), setForm(EMPTY))}>Cancel</Button>
                </div>
              </form>
            </Card>
          )}

          <Card aria-labelledby="cm-sessions">
            <div className={s.sectionHead}>
              <h2 id="cm-sessions">Sessions</h2>
              <Tabs<F>
                label="Sessions"
                value={f}
                onChange={setF}
                items={[
                  { id: 'upcoming', label: 'Upcoming', count: upcoming.length },
                  { id: 'past', label: 'Past', count: past.length },
                ]}
              />
            </div>
            {rows.length === 0 ? (
              <EmptyState icon="calendar" title={f === 'upcoming' ? 'Nothing booked' : 'No past sessions'} />
            ) : (
              <ul className={s.rows}>
                {rows.map((x) => (
                  <li key={x.id} className={s.row}>
                    <span className={s.tileIcon} aria-hidden="true">
                      <Icon name="calendar" size={16} />
                    </span>
                    <span className={s.rowText}>
                      <span>{x.topic}</span>
                      <span>
                        {x.day} · {x.time} · {x.mode} · {x.venue}
                      </span>
                    </span>
                    {x.notes && <InfoTip label="Session notes">{x.notes}</InfoTip>}
                    <Badge tone={x.past ? 'success' : x.requested ? 'warning' : 'info'}>{x.past ? 'Held' : x.requested ? 'Requested' : 'Scheduled'}</Badge>
                    {!x.past && (
                      <Button size="sm" icon={null} onClick={() => cancel(x)}>
                        Cancel
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className={s.stack}>
          <Card aria-labelledby="cm-mentor">
            <div className={s.sectionHead}>
              <h2 id="cm-mentor">My mentor</h2>
            </div>
            <div className={s.person}>
              <Avatar initials={myMentor.initials} />
              <span className={s.rowText}>
                <span>{myMentor.name}</span>
                <span>{myMentor.role}</span>
              </span>
            </div>
            <dl className={s.kv}>
              <dt>Since</dt>
              <dd>{myMentor.since}</dd>
              <dt>Available</dt>
              <dd>{myMentor.available}</dd>
            </dl>
            <div className={s.formActions}>
              <Button size="sm" icon="message" to="/student/support/new">
                Message
              </Button>
              <Button size="sm" icon="users" to="/student/support/new">
                Ask for another mentor
              </Button>
            </div>
          </Card>
          <Card aria-labelledby="cm-req">
            <div className={s.sectionHead}>
              <h2 id="cm-req">My requests</h2>
            </div>
            <ul className={s.rows}>
              {mRequests.map((r) => (
                <li key={r.id} className={s.row}>
                  <span className={s.rowText}>
                    <span>{r.title}</span>
                    <span>{r.meta}</span>
                  </span>
                  <Badge tone="success">{r.status}</Badge>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
      {toast && <Toast tone="success" message={toast.msg} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}
