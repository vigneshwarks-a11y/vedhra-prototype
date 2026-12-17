import { useEffect, useState } from 'react';
import { TextArea } from '@/components/controls';
import { KaiBuilder, type BuilderAnswers } from '@/components/kai/KaiBuilder';
import { rescheduleSlots, type Applicant } from '@/data/interview.sample';

/**
 * Reschedule an interview with KAI, as a chat in the agent workspace: KAI says what it checked (your timetable,
 * the panel's calendars, rooms), asks which slot, then drafts the email to the applicant for review.
 * Saved as a local draft; nothing is sent.
 */
export function RescheduleSheet({
  applicant,
  missed,
  formatDate,
  onClose,
  onSave,
}: {
  applicant: Applicant | null;
  /** true = the applicant was absent; false = you are moving a scheduled interview */
  missed: boolean;
  formatDate: (d: string) => string;
  onClose: () => void;
  onSave: (a: Applicant, slot: string, email: string) => void;
}) {
  /** Edited email per slot label */
  const [edited, setEdited] = useState<Record<string, string>>({});
  useEffect(() => setEdited({}), [applicant?.id]);
  if (!applicant) return null;
  const firstName = applicant.name.split(' ')[0];
  const slotOf = (a: BuilderAnswers) => rescheduleSlots.find((x) => x.label === a.slot?.[0]) ?? rescheduleSlots[0];
  const draft = (a: BuilderAnswers) => {
    const sl = slotOf(a);
    const when = `${sl.value.day} at ${sl.value.time} in ${sl.value.room}`;
    return missed
      ? `Dear ${firstName},\n\nWe missed you at your interview for ${applicant.program} on ${formatDate(applicant.date)} at ${applicant.time}. We can offer a new slot on ${when}.\n\nPlease reply to confirm, or suggest another time this week.\n\nRegards,\nMallika K\nDepartment of Psychology`
      : `Dear ${firstName},\n\nWe need to move your interview for ${applicant.program}, planned for ${formatDate(applicant.date)} at ${applicant.time}. The new slot is ${when}. Sorry for the change.\n\nPlease reply to confirm, or suggest another time this week.\n\nRegards,\nMallika K\nDepartment of Psychology`;
  };
  const emailOf = (a: BuilderAnswers) => edited[slotOf(a).label] ?? draft(a);

  return (
    <KaiBuilder
      key={applicant.id}
      open
      onClose={onClose}
      title={`Reschedule ${applicant.name}`}
      context="Interviews · uses your timetable, the panel’s calendars and room bookings"
      command={missed ? `${applicant.name} missed the interview. Offer a new slot and draft the email.` : `Move ${applicant.name}’s interview and draft the email.`}
      intro={`${missed ? 'Missed' : 'Booked for'} ${formatDate(applicant.date)}, ${applicant.time} · ${applicant.program}. I looked for times when you, the panel and an interview room are all free.`}
      pulled={{ bullets: [`${rescheduleSlots.length} slots that work for you, the panel and a room`, `Interview mode: ${applicant.mode}`] }}
      steps={[
        {
          id: 'slot',
          label: 'New slot',
          ask: 'Which slot should I offer?',
          options: rescheduleSlots.map((x) => ({ value: x.label, label: x.label, hint: x.why })),
          suggest: [rescheduleSlots[0].label],
          why: rescheduleSlots[0].why,
        },
      ]}
      skipSummary
      loader="ticks"
      persist={false}
      stages={['Pick a slot', 'KAI drafts', 'Save the draft']}
      working={(a) => {
        const sl = slotOf(a);
        return [
          `Held ${sl.value.room} for ${sl.value.day}, ${sl.value.time}`,
          'Drafted the email from the booking and the new slot',
          applicant.mode === 'Virtual' ? { text: 'This applicant interviews online: add the meeting link before sending', warn: true } : 'The email names the date, time and room',
        ];
      }}
      resultTitle={`Email to ${firstName}`}
      renderResult={(a) => (
        <TextArea
          aria-label={`Email to ${firstName}`}
          rows={10}
          value={emailOf(a)}
          onChange={(e) => {
            const v = e.target.value;
            setEdited((m) => ({ ...m, [slotOf(a).label]: v }));
          }}
        />
      )}
      followUps={[
        { label: 'Why this slot?', reply: (a) => `${slotOf(a).why}. It is the earliest time that works for everyone.` },
        { label: 'Check before saving', reply: (a) => (slotOf(a).value.room ? `The email names the date, time and room. ${applicant.mode === 'Virtual' ? 'This applicant interviews online, so add the meeting link.' : 'Nothing is missing.'}` : 'The room isn’t confirmed yet. Book one before sending.') },
      ]}
      confirmLabel={() => 'Save draft (local)'}
      confirmDisabled={false}
      onConfirm={(a) => onSave(applicant, slotOf(a).label, emailOf(a))}
      footnote="Saved as a draft. KAI never sends it for you."
    />
  );
}
