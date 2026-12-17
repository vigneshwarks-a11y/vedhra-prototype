import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { BackLink, EmptyState, Input, PageHeader, SelectField, Toast } from '@/components/controls';
import { Pager, usePaged } from '@/components/Pager';
import tb from '@/components/table.module.css';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKaiLauncher } from '@/layout/KaiContext';
import { eventFilters, laterEvents, weekEvents } from '@/data/student/campus.sample';
import { campus as c } from '../campus/parts';
import { setRsvps, toggleRsvp, useRsvps } from './rsvpStore';
import s from './events.module.css';

type Filter = (typeof eventFilters)[number];
type When = 'All dates' | 'This week' | 'Later this month';
const WHEN: When[] = ['All dates', 'This week', 'Later this month'];
const LAUNCHER = { context: 'All events on campus', suggestions: ['Which of these fit my free evenings?', 'What is my club running this month?'] as [string, string] };

const ALL = [...weekEvents.map((e) => ({ ...e, week: true })), ...laterEvents.map((e) => ({ ...e, week: false }))].map((e) => {
  const [day, time, going] = e.details.split(' · ');
  const [host, place] = e.org.split(' · ');
  return { ...e, day, time, going: parseInt(going, 10) || 0, host, place: place ?? '' };
});

/** S15.2 All events: every event this month as a table, with type, date and search filters. Opened from Events › View all. */
export function AllEvents() {
  usePageBreadcrumb('Events / All events');
  useKaiLauncher(LAUNCHER);
  const rsvps = useRsvps();
  const [filter, setFilter] = useState<Filter>('Everything');
  const [when, setWhen] = useState<When>('All dates');
  const [q, setQ] = useState('');
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const needle = q.trim().toLowerCase();
  const shown = ALL.filter(
    (e) =>
      (filter === 'Everything' || e.tags.includes(filter)) &&
      (when === 'All dates' || (when === 'This week') === e.week) &&
      (!needle || `${e.title} ${e.org}`.toLowerCase().includes(needle)),
  );
  const paged = usePaged(shown, [filter, when, needle]);
  const status = (id: string) => rsvps.find((r) => r.id === id)?.status;

  return (
    <div className={c.page}>
      <BackLink to="/student/events">Events</BackLink>
      <PageHeader title="All events" subtitle={`${ALL.length} events this month`} />

      <div className={s.tools}>
        <div className={s.filters}>
          <SelectField<Filter> label="Type" value={filter} onChange={setFilter} active={filter !== 'Everything'} options={eventFilters.map((f) => ({ value: f, label: f === 'Everything' ? 'All types' : f }))} />
          <SelectField<When> label="Date" value={when} onChange={setWhen} active={when !== 'All dates'} options={WHEN.map((w) => ({ value: w, label: w }))} />
          {(filter !== 'Everything' || when !== 'All dates' || q) && (
            <button type="button" className={`label-sm ${s.clear}`} onClick={() => (setFilter('Everything'), setWhen('All dates'), setQ(''))}>
              Clear filters
            </button>
          )}
        </div>
        <div className={s.search}>
          <Input aria-label="Search events" placeholder="Search events or hosts" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {shown.length === 0 ? (
        <EmptyState icon="event" title="No events match" body="Try another type or date, or clear the search." />
      ) : (
        <div className={tb.wrap}>
          <table className={tb.table} aria-label="All events">
            <thead>
              <tr>
                <th scope="col">Event</th>
                <th scope="col">When</th>
                <th scope="col">Where</th>
                <th scope="col">Type</th>
                <th scope="col" className={s.right}>
                  Going
                </th>
                <th scope="col">
                  <span className="visually-hidden">RSVP</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {paged.rows.map((e) => {
                const st = status(e.id);
                return (
                  <tr key={e.id}>
                    <td>
                      <span className={s.evCell}>
                        <span className={`label-sm ${s.evInit}`} aria-hidden="true">
                          {e.initials}
                        </span>
                        <span className={s.evText}>
                          <span className="label-md text-primary">{e.title}</span>
                          <span className="body-xs text-secondary">{e.host}</span>
                          {e.reason && (
                            <span className={`body-xs ${s.evReason}`}>
                              <Icon name="sparkles" size={12} />
                              {e.reason}
                            </span>
                          )}
                        </span>
                      </span>
                    </td>
                    <td>
                      <span className={`${s.nowrap} label-sm`}>{e.day}</span>
                      <br />
                      <span className={`${s.nowrap} body-xs text-tertiary`}>{e.time}</span>
                    </td>
                    <td className="body-sm">{e.place}</td>
                    <td>
                      <span className={s.tags}>
                        {e.tags.map((t) => (
                          <Badge key={t} tone="neutral">
                            {t}
                          </Badge>
                        ))}
                      </span>
                    </td>
                    <td className={`${s.right} tabular`}>{e.going + (st ? 1 : 0)}</td>
                    <td className={s.right}>
                      <Button
                        size="sm"
                        variant={st ? 'primary' : 'secondary'}
                        icon={st ? 'check' : 'plus'}
                        className={s.rsvpBtn}
                        aria-pressed={!!st}
                        onClick={() => {
                          const prev = toggleRsvp(e.id, e.title, `${e.day} · ${e.place}`);
                          setToast({ msg: st ? `Removed ${e.title} from your RSVPs` : `Marked interested in ${e.title}`, undo: () => setRsvps(prev) });
                        }}
                      >
                        {st === 'Going' ? 'Going' : st ? 'Interested' : 'I’m interested'}
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pager paged={paged} noun="events" />
      {toast && <Toast tone="success" message={toast.msg} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}
