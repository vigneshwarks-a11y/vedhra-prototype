import type { Facility } from '@/data/student/campus.sample';
import { KaiChat } from '@/screens/student/kai/KaiChat';
import s from './campus.module.css';

/**
 * Book a facility slot (S17.3 / S18), as a chat with KAI: KAI says what it checked, suggests slots that fit the
 * timetable (one at a time, as answer chips), shows the booking as a draft and waits. Nothing is booked until
 * “Book slot” (DESIGN §2). Name kept for the callers.
 */
export function BookDialog({ facility, onClose, onBook }: { facility: Facility | null; onClose: () => void; onBook: (f: Facility, slot: string) => void }) {
  if (!facility) return null;
  const f = facility;
  return (
    <KaiChat
      key={f.id}
      open
      onClose={onClose}
      title={`Book ${f.title.toLowerCase()}`}
      context={`${f.org} · uses your timetable and study plan`}
      intro={`Let’s book the ${f.title.toLowerCase()}. It’s open ${f.details}${f.approval ? ' and needs faculty approval' : ''}. I picked slots when you have no class, so you only need to choose one.`}
      steps={[
        {
          id: 'slot',
          ask: 'Which slot works for you?',
          label: 'Slot',
          options: [...f.slots.map((sl) => ({ value: sl.label, label: sl.label, hint: sl.why })), { value: 'other', label: 'Another day · 18:00 to 19:00', hint: 'Sat 28 Nov, a free evening' }],
          suggest: [f.slots[0].label],
          why: f.slots[0].why ?? 'The first free slot that fits your timetable.',
        },
      ]}
      working={(a) => ['Checked your timetable for clashes', `Checked ${f.title.toLowerCase()} is free at ${slotOf(a)}`, 'One booking per student per slot: you have none at this time']}
      resultTitle={f.approval ? 'Booking request' : 'Booking'}
      renderResult={(a) => (
        <dl className={s.chatRows}>
          <div>
            <dt className="body-sm text-secondary">Where</dt>
            <dd className="body-sm text-primary">{f.title} · {f.org}</dd>
          </div>
          <div>
            <dt className="body-sm text-secondary">When</dt>
            <dd className="body-sm text-primary">{slotOf(a)}</dd>
          </div>
          <div>
            <dt className="body-sm text-secondary">Approval</dt>
            <dd className="body-sm text-primary">{f.approval ? 'Needs faculty approval before it’s confirmed' : 'Not needed · booked straight away'}</dd>
          </div>
        </dl>
      )}
      followUps={[
        { label: 'Why this slot?', reply: (a) => f.slots.find((x) => x.label === slotOf(a))?.why ?? 'It’s a free evening in your timetable.' },
        { label: 'Can I cancel later?', reply: 'Yes. Cancel from your bookings any time before the slot. Cancel early so other students can use it.' },
      ]}
      confirmLabel={f.approval ? 'Request booking' : 'Book slot'}
      onConfirm={(a) => onBook(f, slotOf(a))}
      footnote="Nothing is booked until you confirm. Please arrive on time and cancel early if your plans change."
    />
  );
}

const slotOf = (a: Record<string, string[]>) => (a.slot?.[0] === 'other' ? 'Sat 28 Nov · 18:00 to 19:00' : a.slot?.[0] ?? '');
