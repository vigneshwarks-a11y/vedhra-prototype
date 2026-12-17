import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { Card, CardHeader } from '@/components/composites';
import { Chip, Dialog, EmptyState, PageHeader, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { facilities, type Facility } from '@/data/student/campus.sample';
import { campus as c, OppCard } from '../campus/parts';
import { BookDialog } from '../campus/BookDialog';
import { campus, live, NOW_LABEL, timeRange, uid, useCampus, type Booking } from '../campus/campusStore';
import mb from './myBookings.module.css';

/** "Today · Wed 2 Dec" or "Mon 30 Nov" → date tile parts */
const dateParts = (day: string) => {
  const today = /today/i.test(day);
  const m = day.match(/(\w{3})\s+(\d{1,2})\s+(\w{3})/);
  return { today, wd: m?.[1] ?? '', day: m?.[2] ?? '', mon: m?.[3] ?? '' };
};

const FILTERS = ['All facilities', 'Sports', 'Fitness', 'Rooms'] as const;
type Filter = (typeof FILTERS)[number];
const LAUNCHER = { context: 'Facility booking', suggestions: ['Which room is free for 4 people today?', 'Can I book seminar room B-301?'] as [string, string] };

/** “Fri 4 Dec · 07:00 to 08:00” → day, start, end */
const parse = (label: string) => {
  const [d, t] = label.split(' · ');
  const [start, end] = (t ?? '').split(' to ');
  return { day: d === 'Today' ? NOW_LABEL : d, start, end };
};

/**
 * S18 Facility Booking · a view of the shared campus bookings (the same ones Campus with KAI shows). Booking,
 * changing and cancelling also happen in the chat; every facility has “Ask KAI” to open the chat about it.
 */
export function FacilityBooking() {
  useKaiLauncher(LAUNCHER);
  const bookings = useCampus((st) => st.bookings);
  const [filter, setFilter] = useState<Filter>('All facilities');
  const [book, setBook] = useState<Facility | null>(null);
  const [cancel, setCancel] = useState<Booking | null>(null);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const list = facilities.filter((f) => filter === 'All facilities' || f.kind === filter);
  const mine = bookings.filter(live);

  return (
    <div className={c.page}>
      <PageHeader title="Book a space" />
      <div className={c.chips} role="group" aria-label="Filter facilities">
        {FILTERS.map((f) => (
          <Chip solid key={f} selected={filter === f} onClick={() => setFilter(f)}>
            {f}
          </Chip>
        ))}
      </div>
      <div className={c.columns}>
        <Card aria-labelledby="fb-list">
          <CardHeader id="fb-list" title={`${list.length} facilities you can book · one booking per student per slot`} />
          <div className={c.stack}>
            {list.length === 0 && <EmptyState icon="location" title="No facilities here" />}
            {list.map((f) => {
              const b = mine.find((x) => x.facilityId === f.id);
              return (
                <OppCard
                  key={f.id}
                  o={f}
                  status={
                    b
                      ? { label: b.status === 'Confirmed' ? `You’re booked · ${b.start}–${b.end}${b.day.startsWith('Today') ? ' today' : ` ${b.day}`}` : b.status, tone: b.status === 'Confirmed' ? 'success' : 'warning' }
                      : undefined
                  }
                  action={b ? 'Booked' : 'Book'}
                  pressed={!!b}
                  onAction={() => !b && setBook(f)}
                />
              );
            })}
          </div>
        </Card>
        <div className={c.right}>
          <Card aria-labelledby="fb-mine">
            <CardHeader id="fb-mine" title="My bookings" />
            {mine.length === 0 ? (
              <p className="body-sm text-secondary">No bookings yet.</p>
            ) : (
              <ul className={mb.list}>
                {mine.map((b) => {
                  const d = dateParts(b.day);
                  return (
                    <li key={b.id} className={mb.row}>
                      <span className={`${mb.tile} ${d.today ? mb.tileToday : ''}`} aria-hidden="true">
                        <span className="caption-overline">{d.today ? 'Today' : d.wd}</span>
                        <span className="heading-md tabular">{d.day}</span>
                        <span className="caption-overline">{d.mon}</span>
                      </span>
                      <span className={mb.text}>
                        <span className={mb.titleRow}>
                          <span className="label-md text-primary">{b.name}</span>
                          <Badge tone={b.status === 'Confirmed' ? 'success' : 'warning'}>{b.status}</Badge>
                        </span>
                        <span className="body-sm text-secondary tabular">
                          {b.start}–{b.end} · {b.people.length > 1 ? `${b.people.length} people` : 'Just you'}
                        </span>
                        <span className="body-xs text-tertiary">{b.place}</span>
                      </span>
                      <button type="button" className={`label-sm ${mb.cancel}`} onClick={() => setCancel(b)} aria-label={`Cancel ${b.name}, ${b.day}`}>
                        Cancel
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>

      <BookDialog
        facility={book}
        onClose={() => setBook(null)}
        onBook={(f, slot) => {
          const p = parse(slot);
          const id = uid('b');
          campus.addBooking({
            id,
            facilityId: f.id,
            name: f.title,
            place: f.org.split(' · ')[0],
            day: p.day,
            start: p.start,
            end: p.end,
            people: [{ name: 'You', status: 'me' }],
            status: f.approval ? 'Awaiting approval' : 'Confirmed',
          });
          setBook(null);
          setToast({ msg: f.approval ? `Request for ${f.title} sent for approval` : `${f.title} booked · ${timeRange(p)}`, undo: () => campus.updateBooking(id, { status: 'Cancelled' }) });
        }}
      />
      <Dialog
        open={!!cancel}
        onClose={() => setCancel(null)}
        title="Cancel this booking?"
        description={cancel ? `${cancel.name} · ${timeRange(cancel)}. The slot goes back to other students${cancel.people.length > 1 ? ', and the others are told' : ''}.` : undefined}
        footer={
          <>
            <Button onClick={() => setCancel(null)}>Keep booking</Button>
            <Button
              variant="danger"
              onClick={() => {
                const b = cancel!;
                campus.updateBooking(b.id, { status: 'Cancelled' });
                setCancel(null);
                setToast({ msg: 'Booking cancelled', undo: () => campus.updateBooking(b.id, { status: b.status }) });
              }}
            >
              Cancel booking
            </Button>
          </>
        }
      />
      {toast && <Toast tone="success" message={toast.msg} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}
