import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { IconButton } from '@/components/primitives';
import { Dialog, EmptyState, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { AT_RISK_LINE, attendancePct, findCourse, kaiCourseDraft, type RosterCourse } from '@/data/students.sample';
import { ReplyAssist, type AssistAction } from '@/components/kai/ReplyAssist';
import { savedStore } from './draftStore';
import { CourseTop, RosterTable, type MessageState } from './RosterView';
import { cx } from './parts';
import s from './students.module.css';


function draftFor(course: RosterCourse) {
  return (
    kaiCourseDraft[course.id] ??
    `Hi all, a quick update on ${course.name}. Please check this week’s reading before Wednesday’s session and bring any questions you have. See you there.`
  );
}

/** F05.2 New message (77:3292) */
export function NewMessage() {
  const { courseId } = useParams();
  const course = findCourse(courseId);
  const location = useLocation();
  const navigate = useNavigate();
  const all = course?.students.map((st) => st.id) ?? [];
  const fromState = (location.state as MessageState | null)?.recipients;

  const [recipients, setRecipients] = useState<string[]>(fromState ?? all);
  const [selected, setSelected] = useState<string[]>([]);
  const [body, setBody] = useState('');
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; action?: { label: string; onClick: () => void } } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  usePageBreadcrumb(`My Students / ${course?.name ?? 'Course'}`);
  useKaiLauncher({
    context: 'About this message',
    suggestions: ['Make this message friendlier', 'Who has not read last week’s message?'],
  });

  // "Send to selected / Send to all" on this page re-enters the route with new recipients.
  useEffect(() => {
    const next = (location.state as MessageState | null)?.recipients;
    if (next) {
      setRecipients(next);
      setSelected([]);
    }
  }, [location.key]); // eslint-disable-line react-hooks/exhaustive-deps


  if (!course) {
    return (
      <>
          <h1 className="visually-hidden">New message</h1>
          <div className={s.emptyCard}>
          <EmptyState icon="book" title="Course not found" body="This course is not in your list." action={<Button size="sm" to="/students">Back to My Students</Button>} />
        </div>
      </>
    );
  }

  const names = recipients.map((id) => course.students.find((st) => st.id === id)).filter(Boolean);
  const canSave = recipients.length > 0 && body.trim().length > 0;
  const reason = recipients.length === 0 ? 'Add at least one recipient to save.' : !body.trim() ? 'Write a message or use the KAI draft to save.' : null;

  const first = (n: string) => n.split(' ')[0];
  const atRisk = course.students.filter((st) => attendancePct(st, course) < AT_RISK_LINE);
  const below = atRisk.filter((st) => recipients.includes(st.id));
  const actions: AssistAction[] = [
    { id: 'update', kind: 'draft', label: 'Draft a course update', draft: () => draftFor(course) },
    {
      id: 'nudge',
      kind: 'draft',
      label: atRisk.length ? `Nudge the ${atRisk.length} below 75%` : 'Draft an attendance nudge',
      // Also narrows the recipients to the students below the line (shown in the chips above; Add all restores).
      draft: () => {
        if (atRisk.length) setRecipients(atRisk.map((st) => st.id));
        return atRisk.length
          ? `Hi ${atRisk.map((st) => first(st.name)).join(', ')},\n\nYour ${course.name} attendance is below the 75% needed for the end-semester exam. Attending the next sessions brings you back on track. Let me know if something is getting in the way, and we can talk after class.\n\nThanks,\nMallika`
          : `Hi all,\n\nEveryone is above 75% in ${course.name}. Thank you, and keep it up for the last few weeks.\n\nThanks,\nMallika`;
      },
    },
    {
      id: 'quiz',
      kind: 'draft',
      label: 'Remind about the next quiz',
      draft: () => `Hi all,\n\nA reminder that Quiz 3 for ${course.name} is on Mon 30 Nov in class. It covers weeks 5 and 6. Bring any questions to Wednesday’s session.\n\nThanks,\nMallika`,
    },
    {
      id: 'check',
      kind: 'check',
      label: 'Check before saving',
      check: () => {
        const notes: string[] = [];
        if (!recipients.length) notes.push('There are no recipients yet.');
        if (below.length && !below.every((st) => body.includes(first(st.name))))
          notes.push(`${below.length} recipient${below.length > 1 ? 's are' : ' is'} below 75% (${below.map((st) => first(st.name)).join(', ')}) and the message doesn’t mention attendance to them.`);
        if (body && !/\b(Mon|Tue|Wed|Thu|Fri|Sat|Sun)\b|\d{1,2} (Nov|Dec)/.test(body)) notes.push('The message has no date. Students usually ask “when?” if there isn’t one.');
        return notes.length ? notes.join(' ') : 'Looks complete: recipients are set and the message has a date.';
      },
    },
  ];

  const save = () => {
    const item = savedStore.add({ kind: 'message', courseId: course.id, recipients, body: body.trim() });
    setSavedAt(item.savedAt);
    setToast({
      message: 'Draft saved in your browser. Nothing was sent.',
      action: { label: 'Undo', onClick: () => (savedStore.remove(item.id), setSavedAt(null), setToast(null)) },
    });
  };

  const cancel = () => (body.trim() && !savedAt ? setConfirmCancel(true) : navigate(`/students/${course.id}`));

  return (
    <>
      <CourseTop course={course} />

      <section className={s.composer} aria-labelledby="composer-title">
        <h2 id="composer-title" className="heading-md text-primary">
          New message · {course.name}
        </h2>

        <div className={s.recipients}>
          <p className="body-sm text-secondary">
            {recipients.length === 0
              ? 'No recipients yet. Tick students in the roster below and choose Send to selected, or use Send to all.'
              : `To ${recipients.length} student${recipients.length > 1 ? 's' : ''}:`}
          </p>
          {recipients.length > 0 && (
            <ul className={s.chips} aria-label="Recipients">
              {names.map((st) => (
                <li key={st!.id} className={s.recipientChip}>
                  <span className="label-sm text-primary">{st!.name}</span>
                  <IconButton
                    icon="close"
                    iconSize={12}
                    className={s.chipRemove}
                    aria-label={`Remove ${st!.name}`}
                    onClick={() => setRecipients((r) => r.filter((x) => x !== st!.id))}
                  />
                </li>
              ))}
              {recipients.length < all.length && (
                <li>
                  <button type="button" className={cx('label-sm', s.textButton, s.linkButton)} onClick={() => setRecipients(all)}>
                    Add all {all.length}
                  </button>
                </li>
              )}
            </ul>
          )}
        </div>

        <ReplyAssist
          id="nm-body"
          label="Message"
          value={body}
          onChange={(text) => setBody(text)}
          actions={actions}
          placeholder="Write your message, or let KAI draft one for you to edit."
          draftSource="this week’s questions, attendance and the exam timetable"
        />

        <p className={cx('body-xs', s.notice)}>Demo only: this saves a draft in your browser. No email or notification is sent.</p>

        <div className={s.buttonRow}>
          <Button variant="primary" onClick={save} disabled={!canSave}>
            Save draft
          </Button>
          <Button onClick={cancel}>Cancel</Button>
          {reason ? (
            <span className="body-xs text-tertiary">{reason}</span>
          ) : (
            savedAt && (
              <span className="body-xs text-secondary">
                Saved at {savedAt} ·{' '}
                <Link to="/students/activity" className="text-link">
                  View in Activity
                </Link>
              </span>
            )
          )}
        </div>
      </section>

      <RosterTable course={course} selected={selected} onSelect={setSelected} />

      <Dialog
        open={confirmCancel}
        onClose={() => setConfirmCancel(false)}
        title="Discard this message?"
        description="The text you wrote has not been saved. Nothing has been sent."
        footer={
          <>
            <Button onClick={() => setConfirmCancel(false)}>Keep editing</Button>
            <Button variant="danger" onClick={() => navigate(`/students/${course.id}`)}>
              Discard message
            </Button>
          </>
        }
      />

      {toast && <Toast message={toast.message} action={toast.action} onClose={closeToast} />}
    </>
  );
}
