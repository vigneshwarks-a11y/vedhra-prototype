import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { BackLink, Toast } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { deadlines, eventTypeLabel, events, type FacultyEvent } from '@/data/events.sample';
import { EventRegisterDialog } from './EventRegisterDialog';
import { useActed } from './eventActed';
import s from './EventDetail.module.css';

/** "Fri 4 Dec · Seminar Hall" → { when: "Fri 4 Dec", where: "Seminar Hall" } (last part is the place) */
const split = (e: FacultyEvent) => {
  const parts = e.when.split(' · ');
  return parts.length > 1 ? { when: parts.slice(0, -1).join(' · '), where: parts[parts.length - 1] } : { when: e.when, where: '' };
};
/** Deadline rows that belong to this event */
const deadlineFor = (e: FacultyEvent) => deadlines.find((d) => (e.type === 'research' && /grant/i.test(d.label)) || (e.type === 'workshop' && /workshop/i.test(d.label)) || (e.type === 'conference' && /abstract/i.test(d.label)));

/**
 * Faculty event detail (/events/:eventId): what it is, when and where, why KAI picked it, the deadline, and the one
 * action (Register, Join, Mentor…) with the same Register dialog as the list. State is shared with the Events list.
 */
export function EventDetail() {
  const { eventId } = useParams();
  const navigate = useNavigate();
  const e = events.find((x) => x.id === eventId);
  usePageBreadcrumb(`Events / ${e?.title ?? 'Event'}`);
  const [acted, setActed] = useActed();
  const [registering, setRegistering] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  if (!e) return <Navigate to="/events" replace />;

  const done = acted.includes(e.id);
  const { when, where } = split(e);
  const dl = deadlineFor(e);
  const act = () => {
    setActed((a) => (a.includes(e.id) ? a : [...a, e.id]));
    setToast(`${e.action.done} · ${e.title} (local)`);
  };
  const undo = () => {
    setActed((a) => a.filter((x) => x !== e.id));
    setToast(`${e.action.undo} · ${e.title}`);
  };
  const others = events.filter((x) => x.id !== e.id && (x.type === e.type || x.forYou)).slice(0, 3);

  return (
    <div className={s.page}>
      <BackLink to="/events">Events</BackLink>

      <div className={s.layout}>
        <div className={s.main}>
          <Card className={s.hero}>
            <div className={s.badges}>
              <Badge>{eventTypeLabel[e.type].toUpperCase()}</Badge>
              {done && <Badge tone="success">{e.action.done}</Badge>}
            </div>
            <h1 className="heading-xl text-primary">{e.title}</h1>
            <p className={`body-md text-secondary ${s.lead}`}>{e.meta}</p>
            {e.why && (
              <p className={`body-sm ${s.why}`}>
                <Icon name="sparkles" size={14} />
                <span>{e.why.replace(/^Why it’s for you:\s*/i, '')}</span>
              </p>
            )}
            <div className={s.actions}>
              {done ? (
                <Button onClick={undo}>{e.action.undo}</Button>
              ) : (
                <Button variant="primary" onClick={() => (e.register ? setRegistering(true) : act())}>
                  {e.action.label}
                </Button>
              )}
              {e.action.label !== 'Add to calendar' && <Button icon="calendar" onClick={() => setToast(`Added to your calendar · ${e.title}`)}>Add to calendar</Button>}
            </div>
          </Card>

          {e.register && (
            <Card aria-labelledby="ev-about">
              <h2 id="ev-about" className="heading-sm text-primary">
                About
              </h2>
              <p className="body-sm text-secondary">{e.register.description}</p>
              <p className="label-md text-primary">You can take part as</p>
              <ul className={s.roles}>
                {e.register.roles.map((r) => (
                  <li key={r} className="body-sm text-secondary">
                    {r}
                    {e.register?.abstractFor?.includes(r) ? ' · needs an abstract' : ''}
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </div>

        <aside className={s.side}>
          <Card aria-labelledby="ev-details">
            <h2 id="ev-details" className="heading-sm text-primary">
              Details
            </h2>
            <dl className={s.facts}>
              <div>
                <dt className="body-xs text-tertiary">When</dt>
                <dd className="label-md text-primary">{when}</dd>
              </div>
              {where && (
                <div>
                  <dt className="body-xs text-tertiary">Where</dt>
                  <dd className="label-md text-primary">{where}</dd>
                </div>
              )}
              <div>
                <dt className="body-xs text-tertiary">Type</dt>
                <dd className="label-md text-primary">{eventTypeLabel[e.type]}</dd>
              </div>
              {dl && (
                <div>
                  <dt className="body-xs text-tertiary">Deadline</dt>
                  <dd className="label-md text-warning">
                    {dl.label} · {dl.date}
                  </dd>
                </div>
              )}
              <div>
                <dt className="body-xs text-tertiary">Your status</dt>
                <dd className="label-md text-primary">{done ? e.action.done : 'Not yet'}</dd>
              </div>
            </dl>
          </Card>

          {others.length > 0 && (
            <Card aria-labelledby="ev-more">
              <h2 id="ev-more" className="heading-sm text-primary">
                More events
              </h2>
              <ul className={s.more}>
                {others.map((o) => (
                  <li key={o.id}>
                    <button type="button" className={s.moreRow} onClick={() => navigate(`/events/${o.id}`)}>
                      <span className="label-md text-primary">{o.title}</span>
                      <span className="body-xs text-tertiary">{o.when}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </Card>
          )}
        </aside>
      </div>

      {registering && e.register && (
        <EventRegisterDialog
          event={{ ...e, register: e.register }}
          savedAbstractWords={null}
          onClose={() => setRegistering(false)}
          onRegister={() => {
            setRegistering(false);
            act();
          }}
        />
      )}
      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
