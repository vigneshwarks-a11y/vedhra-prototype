import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Avatar, Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { KaiPromptBar, PageHeader, TextArea, Toast } from '@/components/controls';
import { InlinePanel } from '@/components/InlinePanel';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { findLecturer, lecturers, type Lecturer } from '@/data/student/faculty.sample';
import { AcademicsTabs } from '../shared/AcademicsTabs';
import { KaiChat } from '@/screens/student/kai/KaiChat';
import s from './faculty.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');
const LAUNCHER = { context: 'About your lecturers', suggestions: ['When is Prof. Desai free this week?', 'Who should I ask about B-trees?'] as [string, string] };
const PREP_DRAFT = 'Prepare questions for Prof. Desai';
const EXT_DRAFT = 'Ask Dr. Iyer for a 1-day extension';
const REASON_ID = 'extension-reason';
type ToastState = { message: string; undo?: () => void } | null;

/** S05 My Faculty (176:3212) · S05.1 Book office hours (`?book=<id>`) · S05.2 KAI task · Extension request. */
export function StudentFaculty() {
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();
  const [params, setParams] = useSearchParams();
  const booking = findLecturer(params.get('book'));
  const [booked, setBooked] = useState<Record<string, string>>({});
  const [extOpen, setExtOpen] = useState(false);
  const [extSent, setExtSent] = useState(false);
  const [reason, setReason] = useState('');
  const [toast, setToast] = useState<ToastState>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const openBook = (id: string) => setParams({ book: id });
  const closeBook = () => setParams({}, { replace: true });
  const [prep, setPrep] = useState<Lecturer | null>(null);
  const [prepQs, setPrepQs] = useState('');
  const openPrep = (id: string) => {
    const l = findLecturer(id);
    if (!l) return;
    setPrepQs(l.questions.map((q, i) => `${i + 1}. ${q}`).join('\n'));
    setPrep(l);
  };
  const bookSlot = (l: Lecturer, slot: string) => {
    const id = l.id;
    const prev = booked[id];
    setBooked((b) => ({ ...b, [id]: slot }));
    setToast({
      message: `Booked ${slot} with ${l.short}`,
      undo: () =>
        setBooked((b) => {
          const n = { ...b };
          if (prev) n[id] = prev;
          else delete n[id];
          return n;
        }),
    });
  };

  const onAsk = (q: string) => (q === PREP_DRAFT ? openPrep('desai') : q === EXT_DRAFT ? setExtOpen(true) : ask(q));
  const body = `Dear Dr. Iyer, could I please submit the Trees & searching assignment by Mon 7 Dec, 23:59 instead of Sun 6 Dec? ${reason.trim() || '[Your reason]'}. Thank you, Arjun R (CS-601)`;

  return (
    <div className={s.page}>
      <PageHeader
        title="My Faculty"
        subtitle="This term"
        actions={
          <>
            <Button icon="mail" onClick={() => setExtOpen(true)} disabled={extSent}>
              {extSent ? 'Extension requested' : 'Ask for an extension'}
            </Button>
          </>
        }
      />
      <KaiPromptBar topic="your lecturers" onAsk={onAsk} prompts={['When is Prof. Desai free this week?', 'Who should I ask about B-trees?', { label: PREP_DRAFT, kind: 'draft' }]} />
      <AcademicsTabs current="faculty" />
      <div className={s.note}>
        <Icon name="sparkles" size={14} />
        <p className="body-sm text-primary">Prepare questions privately before you go.</p>
      </div>
      <div className={s.grid}>
        {lecturers.map((l) => (
          <Card key={l.id} as="article">
            <div className={s.card}>
              <div className={s.who}>
                <Avatar initials={l.initials} size="lg" />
                <span>
                  <span className="label-md text-primary">{l.name}</span>
                  <span className="body-xs text-secondary">{l.role}</span>
                </span>
              </div>
              <div className={s.chips}>
                {l.courses.map((c) => (
                  <span key={c} className={cx('label-sm', s.code)}>
                    <Icon name="book" size={12} /> {c}
                  </span>
                ))}
              </div>
              <ul className={s.facts}>
                <li className="body-sm text-primary">
                  <Icon name="clock" size={16} />
                  {l.hours}
                </li>
                <li className="body-sm text-primary">
                  <Icon name="location" size={16} />
                  {l.cabin}
                </li>
              </ul>
              {booked[l.id] && (
                <div className={s.booked}>
                  <Icon name="check" size={14} />
                  <span className="body-sm text-primary">Booked · {booked[l.id]}</span>
                </div>
              )}
              {l.id === 'iyer' && extSent && (
                <div className={cx(s.booked, s.pendingBox)}>
                  <Icon name="mail" size={14} />
                  <span className="body-sm text-primary">Extension request sent · awaiting reply</span>
                </div>
              )}
              <div className={s.actions}>
                <Button size="sm" icon="calendar" width={148} onClick={() => openBook(l.id)}>
                  {booked[l.id] ? 'Change slot' : 'Book a slot'}
                </Button>
                <Button size="sm" variant="ai" onClick={() => openPrep(l.id)}>
                  Prepare questions
                </Button>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {booking && (
        <BookPanel
          key={booking.id}
          l={booking}
          onClose={closeBook}
          onBook={(slot) => {
            const id = booking.id;
            const prev = booked[id];
            setBooked((b) => ({ ...b, [id]: slot }));
            closeBook();
            setToast({
              message: `Booked ${slot} with ${booking.short}`,
              undo: () =>
                setBooked((b) => {
                  const n = { ...b };
                  if (prev) n[id] = prev;
                  else delete n[id];
                  return n;
                }),
            });
          }}
        />
      )}

      {prep && (
        <KaiChat
          key={prep.id}
          open
          onClose={() => setPrep(null)}
          title={`Prepare questions for ${prep.short}`}
          context={`My Faculty · uses your doubts from Ask this course and both timetables`}
          intro={`Let’s get you ready for office hours with ${prep.name}. I’ll turn your doubts from Ask this course into a short list ${prep.short} can answer in 10 minutes, and find a time you’re both free. Your chat with KAI stays private.`}
          pulled={{ lead: 'Your doubts this week:', bullets: prep.questions }}
          steps={[
            {
              id: 'slot',
              ask: 'Which office-hour slot works? These are times you’re both free.',
              label: 'Slot',
              options: prep.slots.map((sl) => ({ value: sl.label, label: sl.label, hint: sl.why })),
              suggest: [prep.slots[0].label],
              why: 'Best fit: the earliest slot before your next deadline.',
            },
          ]}
          working={(a) => ['Read 3 questions you asked KAI this week', 'Merged the overlapping ones into a short list', `Checked ${prep.short} is free ${a.slot?.[0] ?? prep.slots[0].label}`]}
          resultTitle={`Office hours with ${prep.name}`}
          renderResult={(a) => (
            <div className={s.body}>
              <p className="body-sm text-primary">
                <strong>When:</strong> {a.slot?.[0] ?? prep.slots[0].label} · {prep.cabin}
              </p>
              <p className="label-md text-primary">Your questions · edit freely</p>
              <TextArea aria-label="Your questions" value={prepQs} onChange={(e) => setPrepQs(e.target.value)} />
            </div>
          )}
          followUps={[
            { label: 'Who sees these questions?', reply: `${prep.short} sees only the questions you keep. Your chat with KAI stays private.` },
            { label: 'Why only a few questions?', reply: 'Office hours are about 10 minutes. A short list means each question gets a proper answer.' },
          ]}
          confirmLabel="Book slot and keep questions"
          confirmIcon="calendar"
          confirmDisabled={!prepQs.trim()}
          onConfirm={(a) => {
            const l = prep;
            setPrep(null);
            bookSlot(l, a.slot?.[0] ?? l.slots[0].label);
          }}
          footnote="Nothing is booked until you confirm. You can undo from the message that follows."
        />
      )}
      <KaiTaskPanel
        open={extOpen}
        onClose={() => setExtOpen(false)}
        context="My Faculty · uses course deadlines and extension policy"
        command="Ask Dr. Iyer for a 1-day extension on the assignment."
        steps={[
          { text: 'Checked the policy: extensions must be asked before the deadline' },
          { text: 'Deadline is Sun 6 Dec, 23:59, so you’re in time' },
          { text: 'You haven’t given a reason yet. KAI won’t make one up', warn: true },
        ]}
        resultTitle="Email to Dr. Meera Iyer"
        resultIcon="message"
        rows={[{ label: 'Subject', value: 'Request for a 1-day extension · Trees & searching' }]}
        preview={<p className={cx('body-sm text-secondary', s.email)}>{body}</p>}
        needs={
          <div className={s.reason}>
            <p className="body-sm text-primary">Add your reason in the email before sending.</p>
            <TextArea id={REASON_ID} aria-label="Your reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: I was unwell on Thursday and Friday" />
          </div>
        }
        blocked={!reason.trim()}
        confirmLabel="Send email"
        onConfirm={() => {
          setExtOpen(false);
          setExtSent(true);
          setToast({ message: 'Email sent to Dr. Meera Iyer', undo: () => setExtSent(false) });
        }}
        onEdit={() => document.getElementById(REASON_ID)?.focus()}
        footnote="Sent from your university email. KAI never sends on your behalf without your OK."
      />
      {toast && <Toast tone="success" message={toast.message} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} />}
    </div>
  );
}

/** S05.1 Book office hours (176:3610) */
function BookPanel({ l, onClose, onBook }: { l: Lecturer; onClose: () => void; onBook: (slot: string) => void }) {
  const [slot, setSlot] = useState(l.slots[0].label);
  const [qs, setQs] = useState(l.questions.map((q, i) => `${i + 1}. ${q}`).join('\n'));
  useEffect(() => setSlot(l.slots[0].label), [l]);
  return (
    <InlinePanel
      open
      onClose={onClose}
      width={480}
      title={
        <span className={s.panelHead}>
          <Avatar initials={l.initials} />
          <span>
            <span className="heading-md text-primary">Book time with {l.name}</span>
            <span className="body-sm text-secondary">Office hours · {l.cabin}</span>
          </span>
        </span>
      }
      footer={
        <div className={s.foot}>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon="check" onClick={() => onBook(slot)}>
            Book slot
          </Button>
        </div>
      }
    >
      <div className={s.body}>
        <p className="label-md text-primary">Pick a slot · times you’re both free</p>
        <div className={s.slots} role="radiogroup" aria-label="Office hour slots">
          {l.slots.map((sl, i) => (
            <label key={sl.label} className={s.slot}>
              <input type="radio" name="slot" checked={slot === sl.label} onChange={() => setSlot(sl.label)} />
              <span className={s.slotText}>
                <span className="label-md text-primary">{sl.label}</span>
                {sl.why && <span className="body-xs text-secondary">{sl.why}</span>}
              </span>
              {i === 0 && <Badge tone="info">Best fit</Badge>}
            </label>
          ))}
        </div>
        <p className="label-md text-primary">Your questions · drafted from your doubts</p>
        <div className={s.questions}>
          <TextArea aria-label="Your questions" value={qs} onChange={(e) => setQs(e.target.value)} />
          <span className={cx('body-xs text-ai', s.source)}>
            <Icon name="sparkles" size={12} /> From 3 questions you asked KAI
          </span>
        </div>
        <p className="body-xs text-tertiary">{l.short} sees only the questions you keep. Your chat with KAI stays private.</p>
      </div>
    </InlinePanel>
  );
}
