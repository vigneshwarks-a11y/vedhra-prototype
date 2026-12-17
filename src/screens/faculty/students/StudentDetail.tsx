import { useCallback, useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Avatar, Badge, Progress } from '@/components/primitives';
import { StatStrip } from '@/components/composites';
import { BackLink, Dialog, EmptyState, RadioGroup, TextArea, Toast } from '@/components/controls';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { AT_RISK_LINE, formatPct, kaiCheckInDraft, meetingSlots, type LeaveSample } from '@/data/students.sample';
import { FLAG_LABEL, FLAG_TONE, findPerson, kaiPersonSummary, missedSubmissions, type Person } from '@/data/myStudents.sample';
import { savedStore, useSavedItems, type SavedItem } from './draftStore';
import { toneFor } from './RosterView';
import { cx } from './parts';
import s from './students.module.css';

type DraftPhase = 'idle' | 'ready';
const LEAVE_TONE: Record<LeaveSample['status'], 'success' | 'warning' | 'danger'> = { Approved: 'success', Pending: 'warning', Declined: 'danger' };
const KIND_LABEL: Record<SavedItem['kind'], string> = { message: 'Course message', 'check-in': 'Check-in draft', meeting: 'Meeting request' };

/** Check-in draft for anyone: about their weakest course when you teach them, otherwise a mentoring or supervision note. */
function checkInFor(p: Person) {
  const worst = [...p.courses].sort((a, b) => a.pct - b.pct)[0];
  if (worst) return kaiCheckInDraft(worst.st, worst.course);
  const first = p.name.split(' ')[0];
  if (p.scholar) return `Hi ${first}, checking in ahead of your ${p.scholar.nextMilestone.split(' · ')[0].toLowerCase()}. Could you send me a short update on where ${p.scholar.stage.toLowerCase()} stands and anything you’re stuck on? Happy to meet this week.`;
  return `Hi ${first}, it’s been a while since we caught up. How is the term going? Let me know a time this week that suits you for a short mentoring chat.`;
}

/**
 * F05.3 Student detail (77:3716), reworked around the person: everything you know about the student across your
 * courses, mentoring and supervision on one page. Route stays `/students/:courseId/:studentId` so older links work;
 * the student is found by id wherever they are.
 */
export function StudentDetail() {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const p = findPerson(studentId);
  const saved = useSavedItems().filter((i) => p && i.recipients.includes(p.id));

  const [phase, setPhase] = useState<DraftPhase>('idle');
  const [draft, setDraft] = useState('');
  const [meetingOpen, setMeetingOpen] = useState(false);
  const [slot, setSlot] = useState(meetingSlots[0]);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const draftRef = useRef<HTMLDivElement>(null);

  usePageBreadcrumb(`My Students / ${p?.name ?? 'Student'}`);
  useKaiLauncher({ context: `About ${p?.name ?? 'this student'}`, suggestions: ['What changed for this student this month?', 'Suggest a time to meet this week'] });

  // “Message” from the list for students without a course opens the check-in draft straight away
  const wantsDraft = !!(location.state as { draft?: boolean } | null)?.draft;
  useEffect(() => {
    if (p && wantsDraft) {
      setDraft(checkInFor(p));
      setPhase('ready');
    }
  }, [p, wantsDraft]);

  if (!p) {
    return (
      <>
        <BackLink to="/students">My Students</BackLink>
        <h1 className="visually-hidden">Student profile</h1>
        <div className={s.emptyCard}>
          <EmptyState icon="users" title="Student not found" body="This student isn’t in your courses, mentees or PhD scholars." />
        </div>
      </>
    );
  }

  const homeCourse = p.courses[0]?.course.id ?? 'mentoring';
  const worst = [...p.courses].sort((a, b) => a.pct - b.pct)[0];
  const startDraft = () => {
    setDraft(checkInFor(p));
    setPhase('ready');
    window.setTimeout(() => draftRef.current?.scrollIntoView({ block: 'nearest' }), 50);
  };
  const saveDraft = () => {
    const item = savedStore.add({ kind: 'check-in', courseId: homeCourse, recipients: [p.id], body: draft.trim() });
    setPhase('idle');
    setToast({ message: 'Check-in saved as a draft in your browser. Nothing was sent.', undo: () => savedStore.remove(item.id) });
  };
  const discardDraft = () => {
    const before = draft;
    setPhase('idle');
    setToast({ message: 'Check-in draft discarded', undo: () => (setDraft(before), setPhase('ready')) });
  };
  const bookMeeting = () => {
    const item = savedStore.add({ kind: 'meeting', courseId: homeCourse, recipients: [p.id], body: `Meeting with ${p.name} · ${slot}` });
    setMeetingOpen(false);
    setToast({ message: 'Meeting request saved (local). No invite was sent.', undo: () => savedStore.remove(item.id) });
  };
  const removeSaved = (item: SavedItem) => {
    savedStore.remove(item.id);
    setToast({ message: `${KIND_LABEL[item.kind]} deleted`, undo: () => savedStore.restore(item) });
  };
  const roleText = [p.courses.length ? `In ${p.courses.length} of your courses` : null, p.roles.includes('mentee') ? 'Your mentee' : null, p.roles.includes('scholar') ? 'Your PhD scholar' : null].filter(Boolean).join(' · ');
  const pendingLeave = p.leave.filter((l) => l.status === 'Pending').length;

  return (
    <>
      <BackLink to="/students">My Students</BackLink>

      <section className={s.profile} aria-label="Student profile">
        <Avatar initials={p.initials} size="lg" />
        <div className={s.grow}>
          <h1 className="heading-lg text-primary">{p.name}</h1>
          <p className="body-sm text-secondary">
            {p.roll} · {p.email}
          </p>
          <p className="body-xs text-secondary">
            {p.programme} · {roleText}
          </p>
          {p.flags.length > 0 && (
            <span className={s.chips}>
              {p.flags.map((f) => (
                <Badge key={f} tone={FLAG_TONE[f]}>
                  {FLAG_LABEL[f]}
                </Badge>
              ))}
            </span>
          )}
        </div>
        <Button icon="message" onClick={() => (p.courses[0] ? navigate(`/students/${p.courses[0].course.id}/message`, { state: { recipients: [p.id] } }) : startDraft())}>
          Message
        </Button>
        <Button variant="ai" onClick={startDraft} disabled={phase !== 'idle'}>
          Draft check-in
        </Button>
        <Button icon="calendar" onClick={() => setMeetingOpen(true)}>
          Book meeting
        </Button>
      </section>

      <StatStrip
        variant="compact"
        label={`${p.name} summary`}
        stats={[
          { label: 'Lowest attendance', value: p.lowest === null ? '—' : formatPct(p.lowest), tone: p.lowest !== null && p.lowest < AT_RISK_LINE ? 'danger' : undefined, meta: worst ? worst.course.code : 'Not in your courses' },
          { label: 'Courses with you', value: String(p.courses.length), meta: p.courses.map((c) => c.course.code).join(', ') || '—' },
          { label: 'Missed submissions', value: String(missedSubmissions(p.id)), tone: missedSubmissions(p.id) ? 'warning' : undefined, meta: 'last 3, all your courses' },
          { label: 'Last contact', value: p.lastContact, tone: p.lastContact === 'Never' ? 'warning' : undefined },
        ]}
      />

      <div className={s.columns}>
        <div className={s.leftCol}>
          {p.courses.length > 0 && (
            <section className={s.card} aria-labelledby="att-title">
              <h3 id="att-title" className="heading-sm text-primary">
                In your courses
              </h3>
              <ul className={s.plainList}>
                {p.courses.map(({ course: c, st, pct, risk }) => (
                  <li key={c.id} className={s.courseRow}>
                    <div className={s.grow}>
                      <p className="label-md text-primary">{c.name}</p>
                      <p className="body-xs text-secondary">
                        {c.code} · {st.attended} of {c.sessionsMarked} sessions attended
                      </p>
                    </div>
                    <Progress value={pct} tone={toneFor(pct)} width={240} label={`${c.name} attendance`} />
                    <span className={cx('label-md tabular', s.pctWide, risk ? 'text-danger' : 'text-primary')}>{formatPct(pct)}</span>
                    <Button size="sm" to={`/courses/${c.id}/participants`}>
                      Open in course
                    </Button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {p.scholar && (
            <section className={cx(s.card, s.cardGap)} aria-labelledby="phd-title">
              <h3 id="phd-title" className="heading-sm text-primary">
                PhD supervision
              </h3>
              <p className="label-md text-primary">{p.scholar.topic}</p>
              <p className="body-sm text-secondary">
                Stage: {p.scholar.stage} · Next: {p.scholar.nextMilestone}
              </p>
              <div>
                <Button size="sm" to="/thesis">
                  Open in Thesis Management
                </Button>
              </div>
            </section>
          )}

          {p.mentor && (
            <section className={cx(s.card, s.cardGap)} aria-labelledby="mentor-title">
              <h3 id="mentor-title" className="heading-sm text-primary">
                Mentoring <span className="body-xs text-tertiary">since {p.mentor.since}</span>
              </h3>
              {p.mentor.next && (
                <div>
                  <Badge tone="info">{p.mentor.next}</Badge>
                </div>
              )}
              {p.mentor.notes.length === 0 ? (
                <p className="body-sm text-secondary">No mentoring notes yet.</p>
              ) : (
                <ul className={s.plainList}>
                  {p.mentor.notes.map((n) => (
                    <li key={n.when} className={s.savedRow}>
                      <div className={s.grow}>
                        <p className="label-md text-primary">{n.when}</p>
                        <p className="body-sm text-secondary">{n.text}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          <section className={cx(s.card, s.cardGap)} aria-labelledby="leave-title">
            <h3 id="leave-title" className="heading-sm text-primary">
              Leave requests &amp; saved messages {pendingLeave > 0 && <Badge tone="warning">{pendingLeave} pending</Badge>}
            </h3>
            {p.leave.length === 0 && saved.length === 0 ? (
              <p className="body-sm text-secondary">No leave requests or saved messages.</p>
            ) : (
              <ul className={s.plainList}>
                {p.leave.map((lv) => (
                  <li key={lv.id} className={s.savedRow}>
                    <div className={s.grow}>
                      <p className="label-md text-primary">Leave · {lv.dates}</p>
                      <p className="body-xs text-secondary">{lv.reason}</p>
                    </div>
                    <Badge tone={LEAVE_TONE[lv.status]}>{lv.status}</Badge>
                    {lv.status === 'Pending' && (
                      <Button size="sm" to="/attendance/leave">
                        Review
                      </Button>
                    )}
                  </li>
                ))}
                {saved.map((item) => (
                  <li key={item.id} className={s.savedRow}>
                    <div className={s.grow}>
                      <p className="label-md text-primary">
                        {KIND_LABEL[item.kind]} · saved {item.savedAt}
                      </p>
                      <p className={cx('body-xs text-secondary', s.clamp)}>{item.body}</p>
                    </div>
                    <Badge>Saved (local)</Badge>
                    <Button size="sm" onClick={() => removeSaved(item)} aria-label={`Delete ${KIND_LABEL[item.kind].toLowerCase()} saved ${item.savedAt}`}>
                      Delete
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className={s.rightCol}>
          <section className={s.kaiCard} aria-labelledby="kai-summary-title">
            <p id="kai-summary-title" className={s.kaiLabel}>
              <Icon name="sparkles" size={14} />
              <span className="label-sm">KAI summary across everything</span>
            </p>
            <ul className={s.plainList}>
              {kaiPersonSummary(p).map((line) => (
                <li key={line} className="body-sm text-primary">
                  · {line}
                </li>
              ))}
            </ul>
            <p className="body-xs text-tertiary">from attendance, submissions, leave{p.mentor ? ', mentoring notes' : ''}{p.scholar ? ', thesis milestones' : ''}</p>
            <div>
              <Button size="sm" variant="ai" onClick={startDraft} disabled={phase !== 'idle'}>
                Draft check-in
              </Button>
            </div>
          </section>

          <div ref={draftRef}>
            <KaiTaskPanel
              open={phase === 'ready'}
              onClose={() => setPhase('idle')}
              title={`Check-in for ${p.name}`}
              context={`My Students · uses ${worst ? `attendance in ${worst.course.code}` : p.scholar ? 'thesis milestones' : 'mentoring notes'}`}
              command={`Draft a check-in message to ${p.name}.`}
              steps={[
                { text: worst ? `Read attendance in ${p.courses.length} course${p.courses.length > 1 ? 's' : ''}` : 'Read your notes' },
                { text: 'Checked leave and messages' },
                ...(worst?.risk ? [{ text: `${worst.course.code} attendance is ${formatPct(worst.pct)}, below the line`, warn: true }] : []),
                { text: 'Wrote a check-in you can edit' },
              ]}
              resultTitle="Check-in draft"
              preview={
                <>
                  <p className="body-xs text-secondary">
                    To {p.name} · {p.email}
                  </p>
                  <TextArea aria-label={`Check-in message to ${p.name}`} rows={6} value={draft} onChange={(e) => setDraft(e.target.value)} />
                  {!draft.trim() && <span className="body-xs text-tertiary">Write a message to save.</span>}
                </>
              }
              confirmLabel="Save draft"
              onConfirm={saveDraft}
              blocked={!draft.trim()}
              editLabel="Discard"
              onEdit={discardDraft}
              footnote="Nothing is sent automatically. Saving keeps a draft in your browser."
            />
          </div>
        </div>
      </div>

      <Dialog
        open={meetingOpen}
        onClose={() => setMeetingOpen(false)}
        title={`Book a meeting with ${p.name}`}
        description="Pick a free slot from your timetable. This saves a request locally; no invite is sent."
        footer={
          <>
            <Button onClick={() => setMeetingOpen(false)}>Cancel</Button>
            <Button variant="primary" onClick={bookMeeting}>
              Save meeting request
            </Button>
          </>
        }
      >
        <RadioGroup label="Meeting slot" options={meetingSlots.map((m) => ({ value: m, label: m }))} value={slot} onChange={setSlot} />
      </Dialog>

      {toast && <Toast message={toast.message} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} onClose={closeToast} />}
    </>
  );
}
