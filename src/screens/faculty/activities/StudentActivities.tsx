import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Avatar } from '@/components/primitives';
import { Icon, type IconName } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { PageHeader, Tabs } from '@/components/controls';
import { StatStrip } from '@/components/composites';
import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';
import { AT_RISK_LINE } from '@/data/students.sample';
import { KIND_LABEL, NOW, activities, useActivities, awayBySession, impact, sessionsBetween, type ActivityKind, type Away, type Session } from '@/data/studentActivities.sample';
import s from './StudentActivities.module.css';

type Week = 'this' | 'next';
type Kind = 'all' | ActivityKind;
type Slot = Session & { away: Away[] };

const KIND_ICON: Record<ActivityKind, IconName> = { event: 'event', club: 'users', sport: 'sports' };
const pct = (v: number) => `${v.toFixed(1)}%`;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const TODAY = iso(NOW);
const NOW_HM = `${String(NOW.getHours()).padStart(2, '0')}:${String(NOW.getMinutes()).padStart(2, '0')}`;
const WEEK_START: Record<Week, Date> = { this: new Date(2026, 10, 23), next: new Date(2026, 10, 30) };
const isPast = (se: { date: string; end: string }) => se.date < TODAY || (se.date === TODAY && se.end <= NOW_HM);
const dayName = (se: Session) => (se.date === TODAY ? 'Today' : se.date === iso(new Date(NOW.getFullYear(), NOW.getMonth(), NOW.getDate() + 1)) ? 'Tomorrow' : se.dayLabel);

function weekSlots(w: Week): Slot[] {
  const sessions = sessionsBetween(WEEK_START[w], 5).filter((se) => !isPast(se));
  const away = awayBySession(sessions);
  return sessions.map((se) => ({ ...se, away: away.find((x) => x.key === se.key)?.away ?? [] }));
}

/**
 * Faculty · Student activities. Left: your upcoming classes as an agenda, each with who'll be away.
 * Right: the selected class: who's away (event, club or sport), whether it counts as present, and who's in class.
 * One “… with KAI” button in the header; questions go to Ask KAI.
 */
export function StudentActivities() {
  useActivities(); // re-render when the Admin portal decides an OD
  const [week, setWeek] = useState<Week>('this');
  const [kind, setKind] = useState<Kind>('all');
  const slots = weekSlots(week).map((se) => ({ ...se, away: se.away.filter((x) => kind === 'all' || x.a.kind === kind) }));
  const firstAway = slots.find((se) => se.away.length) ?? slots[0];
  const [selKey, setSelKey] = useState<string | undefined>(firstAway?.key);
  const sel = slots.find((se) => se.key === selKey) ?? firstAway;

  // Summary for this week (unfiltered)
  const thisWeek = weekSlots('this');
  const awayNow = activities.filter((a) => a.dates.includes(TODAY) && a.start <= NOW_HM && NOW_HM < a.end && thisWeek.some((se) => se.away.some((x) => x.a.id === a.id))).length;
  const allAway = thisWeek.flatMap((se) => se.away);
  const notApproved = allAway.filter((x) => x.a.od !== 'approved').length;

  const days = [...new Set(slots.map((se) => se.date))];
  const changeWeek = (w: Week) => {
    setWeek(w);
    setSelKey(undefined);
  };

  return (
    <div className={s.page}>
      <PageHeader title="Student activities" subtitle="Students away at events, clubs or sports" kaiLine={false} actions={<KaiTaskButton task="activities" />} />

      <StatStrip
        variant="compact"
        label="This week's summary"
        stats={[
          { label: 'Out right now', value: String(awayNow) },
          { label: 'Away from a class this week', value: String(allAway.length) },
          { label: 'Without approved OD', value: String(notApproved), tone: notApproved ? 'warning' : undefined },
        ]}
      />

      <div className={s.layout}>
        {/* Agenda */}
        <section className={s.agenda} aria-label="Your classes">
          <div className={s.agendaHead}>
            <Tabs<Week>
              className={s.tabs}
              label="Week"
              value={week}
              onChange={changeWeek}
              items={[
                { id: 'this', label: 'This week' },
                { id: 'next', label: 'Next week' },
              ]}
            />
            <InfoTip label="What's shown">Only activities during your classes are shown. What students do outside your class hours stays private.</InfoTip>
          </div>
          <div className={s.kinds} role="group" aria-label="Show">
            {(['all', 'event', 'club', 'sport'] as Kind[]).map((k) => (
              <button key={k} type="button" aria-pressed={kind === k} className={`${s.kindBtn} ${kind === k ? s.kindOn : ''}`} onClick={() => setKind(k)}>
                {k === 'all' ? 'All' : `${KIND_LABEL[k]}s`}
              </button>
            ))}
          </div>
          {days.map((day) => (
            <div key={day} className={s.dayGroup}>
              <p className={s.dayName}>{dayName(slots.find((se) => se.date === day)!)}</p>
              {slots
                .filter((se) => se.date === day)
                .map((se) => {
                  const open = se.away.filter((x) => x.a.od !== 'approved').length;
                  return (
                    <button key={se.key} type="button" aria-current={sel?.key === se.key || undefined} className={`${s.cls} ${sel?.key === se.key ? s.clsOn : ''}`} onClick={() => setSelKey(se.key)}>
                      <span className={s.clsTime}>{se.start}</span>
                      <span className={s.clsMain}>
                        <span className={s.clsName}>{se.title}</span>
                        <span className={s.clsMeta}>
                          {se.away.length ? `${se.away.length} of ${se.course.students.length} away` : 'Everyone in'}
                          {open > 0 && <span className={s.clsWarn}> · {open} without OD</span>}
                        </span>
                      </span>
                      {se.away.length > 0 && (
                        <span className={s.stack} aria-hidden="true">
                          {se.away.slice(0, 3).map((x) => (
                            <span key={x.a.id} className={`${s.ring} ${s[`ring_${x.a.kind}`]}`}>
                              <Avatar initials={x.st.initials} size="sm" />
                            </span>
                          ))}
                        </span>
                      )}
                    </button>
                  );
                })}
            </div>
          ))}
          {!slots.length && <p className={s.empty}>No classes left {week === 'this' ? 'this week' : 'next week'}.</p>}
        </section>

        {/* Selected class */}
        {sel ? <ClassPanel se={sel} /> : <section className={s.panel} />}
      </div>
    </div>
  );
}

function ClassPanel({ se }: { se: Slot }) {
  const total = se.course.students.length;
  const ok = se.away.filter((x) => x.a.od === 'approved');
  const notOk = se.away.filter((x) => x.a.od !== 'approved');
  const inClass = se.course.students.filter((st) => !se.away.some((x) => x.st.id === st.id));
  const order = [...notOk, ...ok];
  return (
    <section className={s.panel} aria-label={`${se.title}, ${se.dayLabel}`}>
      <header className={s.pHead}>
        <h2 className={s.pTitle}>{se.title}</h2>
        <p className={s.pMeta}>
          {dayName(se)}
          {dayName(se) !== se.dayLabel ? `, ${se.dayLabel}` : ''} · {se.start} to {se.end} · {se.place}
        </p>
        <div className={s.bar} role="img" aria-label={`${inClass.length} in class, ${ok.length} on approved OD, ${notOk.length} without approved OD`}>
          {inClass.length > 0 && <span className={s.barIn} style={{ flex: inClass.length }} />}
          {ok.length > 0 && <span className={s.barOk} style={{ flex: ok.length }} />}
          {notOk.length > 0 && <span className={s.barNo} style={{ flex: notOk.length }} />}
        </div>
        <p className={s.legend}>
          <span>
            <i className={s.barIn} />
            {inClass.length} of {total} in class
          </span>
          {ok.length > 0 && (
            <span>
              <i className={s.barOk} />
              {ok.length} on approved OD
            </span>
          )}
          {notOk.length > 0 && (
            <span>
              <i className={s.barNo} />
              {notOk.length} without approved OD
            </span>
          )}
        </p>
      </header>

      {order.length > 0 ? (
        <>
          <h3 className={s.h}>Away</h3>
          <ul className={s.awayList}>
            {order.map((x) => (
              <AwayCard key={x.a.id} x={x} />
            ))}
          </ul>
        </>
      ) : (
        <p className={s.allIn}>
          <Icon name="check" size={16} />
          No one from this class is away for an event, club or sport.
        </p>
      )}

      <h3 className={s.h}>In class · {inClass.length}</h3>
      <p className={s.names}>
        {inClass.map((st, i) => (
          <span key={st.id}>
            {i > 0 && ', '}
            <Link to={`/students/${se.course.id}/${st.id}`} className={s.inline}>
              {st.name}
            </Link>
          </span>
        ))}
      </p>
    </section>
  );
}

function AwayCard({ x }: { x: Away }) {
  const { a, st, course } = x;
  const im = impact(st, course);
  const below = im.absent < AT_RISK_LINE;
  const approved = a.od === 'approved';
  return (
    <li className={s.card}>
      <Avatar initials={st.initials} size="md" />
      <div className={s.cMain}>
        <div className={s.cTop}>
          <Link to={`/students/${course.id}/${st.id}`} className={s.name}>
            {st.name}
          </Link>
          <span className={`${s.pill} ${s[`pill_${a.kind}`]}`}>
            <Icon name={KIND_ICON[a.kind]} size={12} />
            {KIND_LABEL[a.kind]}
          </span>
        </div>
        <p className={s.cWhat}>
          {a.title} · {a.org}
        </p>
        <p className={s.cWhere}>
          {a.start} to {a.end}
          {a.dates.length > 1 ? ` (${a.dates.length} days)` : ''} · {a.place}
        </p>
        <p className={`${s.status} ${approved ? s.stOk : a.od === 'pending' ? s.stWait : s.stNo}`}>
          <Icon name={approved ? 'check' : a.od === 'pending' ? 'clock' : 'alert'} size={14} />
          <span>
            {approved
              ? `Approved OD by ${a.approver}, counts as present${a.proofAfter ? '; proof due after the event' : ''}`
              : a.od === 'pending'
                ? `OD pending: waiting for ${a.missing?.toLowerCase().startsWith('letter') ? `the ${a.missing.toLowerCase()}` : a.missing}`
                : a.od === 'declined'
                  ? `OD declined by ${a.approver}, so it counts as absent`
                  : 'No OD: club practice doesn’t qualify, so it counts as absent'}
          </span>
        </p>
        {!approved && (
          <p className={s.impact}>
            Attendance {pct(im.now)} → <b className={below ? s.warn : undefined}>{pct(im.absent)}</b> if absent{below ? ', below 75%' : ''}
            {a.od === 'pending' && <span className={s.muted}> · {pct(im.onDuty)} if OD is approved</span>}
          </p>
        )}
      </div>
    </li>
  );
}
