import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, Progress } from '@/components/primitives';
import { Card, CardHeader, StatStrip } from '@/components/composites';
import { InfoTip, PageHeader } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { equipment, facilities, sportSessions, sportsClubs, sportsProgress, tournaments } from '@/data/student/campus.sample';
import { PICK_LABEL } from '@/data/student/eventPicks.sample';
import { sportPicks } from '@/data/student/sportPicks.sample';
import ev from '../events/events.module.css';
import { campus, live, timeRange, useCampus, type Rsvp } from '../campus/campusStore';
import { campus as c } from '../campus/parts';
import s from './sports.module.css';

const LAUNCHER = { context: 'Sports', suggestions: ['Want to play badminton tomorrow evening', 'Need a 4th for doubles Friday'] as [string, string] };
const SPACES = facilities.filter((f) => f.kind === 'Sports' || f.kind === 'Fitness');
const STATE: Record<Rsvp, { label: string; tone: 'success' | 'info' | 'neutral' }> = {
  going: { label: 'Going', tone: 'success' },
  registered: { label: 'Registered', tone: 'success' },
  interested: { label: 'Interested', tone: 'info' },
  no: { label: 'Not going', tone: 'neutral' },
};

/**
 * S17 Sports · a filtered view of the shared campus data (sessions, games, tournaments, bookings, people). Doing
 * things happens in Campus with KAI: find a game, fill a team, register, borrow equipment. Clubs, events and
 * bookings are not repeated here as tabs; each item links into the chat with that item in context.
 */
export function StudentSports() {
  useKaiLauncher(LAUNCHER);
  const play = useCampus((st) => st.play);
  const fills = useCampus((st) => st.fills);
  const bookings = useCampus((st) => st.bookings);
  const borrowed = useCampus((st) => st.borrowed);
  const committed = sportSessions.filter((x) => play[x.id] === 'going' || play[x.id] === 'registered');
  const next = committed[0];

  return (
    <div className={c.page}>
      <PageHeader title="Sports" />
      <section className={ev.picks} aria-labelledby="sp-picks">
        <div className={ev.picksHead}>
          <h2 id="sp-picks" className="heading-lg">
            Picked for you <InfoTip>From your sports clubs, your friends and your free time.</InfoTip>
          </h2>
        </div>
        <ul className={ev.pickGrid}>
          {sportPicks.map((p) => {
            const st = play[p.id];
            const on = !!st && st !== 'no';
            return (
              <li key={p.id} className={ev.pick}>
                <span className={`label-sm ${ev.pickTag} ${ev[`tag_${p.kind}`]}`}>
                  <Icon name={p.kind === 'club' ? 'users' : p.kind === 'popular' ? 'trend-up' : 'message'} size={14} />
                  {PICK_LABEL[p.kind]}
                </span>
                <span className={`heading-sm ${ev.pickTitle}`}>
                  {p.title} <InfoTip label="Why this pick">{p.why}</InfoTip>
                </span>
                <span className="body-xs">{p.when.split(' · ').slice(0, 2).join(' · ')}</span>
                <span className={ev.pickFoot}>
                  <span className="body-xs">{p.going} going</span>
                  <button type="button" className={`label-sm ${ev.pickBtn} ${on ? ev.pickBtnOn : ''}`} aria-pressed={on} onClick={() => campus.setPlay(p.id, on ? undefined : 'interested')}>
                    {st === 'going' || st === 'registered' ? '✓ Going' : on ? '✓ Interested' : 'I’m interested'}
                  </button>
                </span>
              </li>
            );
          })}
        </ul>
      </section>
      <StatStrip
        label="Your sports"
        stats={[
          { label: 'Your sports clubs', value: '2' },
          { label: 'You’re going to', value: String(committed.length), meta: 'this week' },
          { label: 'Spaces to play', value: String(SPACES.length) },
          { label: 'Your next game', value: next ? next.when.split(' · ')[0] : 'None yet', meta: next ? next.title : undefined },
        ]}
      />
      <div className={c.columns}>
        <div className={c.left}>
          <Card aria-labelledby="sp-games">
            <div className={c.stack}>
              <CardHeader id="sp-games" title="Games and sessions this week" />
              <ul className={s.list}>
                {sportSessions.map((x) => {
                  const mine = play[x.id];
                  const filled = fills[x.id]?.length ?? x.filled ?? 0;
                  return (
                    <li key={x.id} className={s.item}>
                      <span className={s.grow}>
                        <span className="label-md text-primary">{x.title}</span>
                        <span className="body-xs text-secondary">
                          {x.when} · {x.spots ? `${filled}/${x.spots} filled` : `${x.going} going`}
                        </span>
                      </span>
                      {mine && <Badge tone={STATE[mine].tone}>{STATE[mine].label}</Badge>}
                      {!mine && !x.spots && (
                        <Button size="sm" onClick={() => campus.setPlay(x.id, 'going')}>
                          {x.member ? 'Going' : 'Join'}
                        </Button>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </Card>
          <Card aria-labelledby="sp-tour">
            <div className={c.stack}>
              <CardHeader id="sp-tour" title="Tournaments and trials" />
              <ul className={s.list}>
                {tournaments.map((t) => {
                  const mine = play[t.id];
                  return (
                    <li key={t.id} className={s.item}>
                      <span className={s.grow}>
                        <span className="label-md text-primary">{t.title}</span>
                        <span className="body-xs text-secondary">
                          {t.when} · {t.place}
                        </span>
                        <span className={`body-xs ${t.closed && mine !== 'registered' ? 'text-warning' : 'text-tertiary'}`}>
                          {t.closed ? (mine === 'registered' ? 'Late entry accepted' : `Sign-ups closed yesterday (${t.closes})`) : `Sign-ups close ${t.closes}`}
                        </span>
                      </span>
                      {mine === 'registered' && <Badge tone="success">Registered</Badge>}
                    </li>
                  );
                })}
              </ul>
            </div>
          </Card>
        </div>
        <div className={c.right}>
          <Card aria-labelledby="sp-progress">
            <div className={c.stack}>
              <CardHeader id="sp-progress" title="Your progress" />
              <p className="label-md text-primary">
                {sportsProgress.runsThisMonth} of {sportsProgress.runsForCertificate} runs this month
              </p>
              <Progress value={(sportsProgress.runsThisMonth / sportsProgress.runsForCertificate) * 100} label="Runs toward the 5K certificate" />
              <p className="body-xs text-secondary">
                {sportsProgress.streakWeeks}-week streak · {sportsProgress.sessionsTerm} sessions · {sportsProgress.matches} matches this term
              </p>
            </div>
          </Card>
          <Card aria-labelledby="sp-spaces">
            <div className={c.stack}>
              <CardHeader id="sp-spaces" title={`Spaces to play · ${SPACES.length}`} link={{ label: 'Facility Booking', to: '/student/facilities' }} />
              <ul className={s.list}>
                {SPACES.map((f) => {
                  const b = bookings.find((x) => x.facilityId === f.id && live(x));
                  return (
                    <li key={f.id} className={s.item}>
                      <span className={s.grow}>
                        <span className="label-sm text-primary">{f.title}</span>
                        <span className="body-xs text-secondary">{b ? `You’re booked · ${timeRange(b)}` : f.status?.label}</span>
                      </span>
                      {b && <Badge tone="success">Booked</Badge>}
                    </li>
                  );
                })}
              </ul>
            </div>
          </Card>
          <Card aria-labelledby="sp-eq">
            <div className={c.stack}>
              <CardHeader id="sp-eq" title="Equipment" />
              <ul className={s.list}>
                {equipment.map((e) => {
                  const b = borrowed.find((x) => x.item === e.item && !x.returned);
                  return (
                    <li key={e.id} className={s.item}>
                      <span className={s.grow}>
                        <span className="label-sm text-primary">{e.item}</span>
                        <span className="body-xs text-secondary">{b ? `Reserved · ${b.when}` : `${e.from} · ${e.hours}`}</span>
                      </span>
                      {b && <Badge tone="success">Reserved</Badge>}
                    </li>
                  );
                })}
              </ul>
            </div>
          </Card>
          <Card aria-labelledby="sp-clubs">
            <div className={c.stack}>
              <CardHeader id="sp-clubs" title="Sports clubs" link={{ label: 'Club Activity', to: '/student/clubs' }} />
              <ul className={s.list}>
                {sportsClubs.map((o) => (
                  <li key={o.id} className={s.item}>
                    <span className={s.grow}>
                      <span className="label-sm text-primary">{o.title}</span>
                      <span className="body-xs text-secondary">{o.details}</span>
                    </span>
                    {o.status && <Badge tone={o.status.tone}>{o.status.label}</Badge>}
                  </li>
                ))}
              </ul>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
