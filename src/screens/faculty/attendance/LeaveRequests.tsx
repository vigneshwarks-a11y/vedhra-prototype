import { InfoTip } from '@/components/InfoTip';
import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { Avatar, Badge } from '@/components/primitives';
import { EmptyState, Tabs, Toast } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { ReplyAssist, type AssistAction } from '@/components/kai/ReplyAssist';
import { ApprovalsHeader } from '@/screens/faculty/approvals/ApprovalsChrome';
import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';
import { CourseSwitcher } from './CourseSwitcher';
import { attendanceActions, effectiveSessions, pct, studentRate, useAttendanceState, useCourseParam, type LeaveDecision } from './attendanceStore';
import { activityLog } from '../students/activityLog';
import s from './LeaveRequests.module.css';

const LAUNCHER = {
  context: 'About leave requests',
  suggestions: ['How does approving leave change attendance?', 'Who is close to the 75% line?'] as [string, string],
};

/** SAMPLE: what KAI finds when asked "Check what's missing" for each request. */
const MISSING: Record<string, string> = {
  'leave-niharika': 'Nothing is missing. Family leave of 2 days or less doesn’t need a document.',
  'leave-tanvi': 'No letter from the debate organisers is attached. The department asks for one before duty leave counts as present.',
  'leave-isha': 'Nothing is missing. The medical note is attached.',
};

type Compose = { id: string; decision: LeaveDecision; text: string; proof?: boolean };

function noteDraft(first: string, dates: string, reason: string, decision: LeaveDecision, course: string, extra?: 'proof') {
  if (extra === 'proof') return `Hi ${first},\n\nI’ve got your leave request for ${dates} (${reason.toLowerCase()}). Could you share the letter from the organisers so I can approve it as duty leave?\n\nThanks,\nMallika`;
  return decision === 'approved'
    ? `Hi ${first},\n\nYour leave for ${dates} is approved, so the ${course} session counts as leave, not an absence. The notes for that session will be on the course page.\n\nThanks,\nMallika`
    : `Hi ${first},\n\nI can’t approve your leave for ${dates} this time, because it falls on a session we need for the next assessment. Let’s talk after class if you need another option.\n\nThanks,\nMallika`;
}

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const DECISION_LABEL: Record<LeaveDecision, string> = { approved: 'Approved', declined: 'Declined' };
const DOC = {
  attached: { icon: 'check' as const, cls: 'docOk' },
  missing: { icon: 'alert' as const, cls: 'docMissing' },
  'not-needed': { icon: 'info' as const, cls: 'docNa' },
};
const initials = (n: string) =>
  n
    .split(' ')
    .map((x) => x[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

/** F03.4 Leave requests (Figma 75:3297) · F03.5 Leave declined state (75:3536) */
export function LeaveRequests() {
  usePageBreadcrumb('Approvals / Leave approvals');
  useKaiLauncher(LAUNCHER);
  const { course, setCourse } = useCourseParam();
  const st = useAttendanceState();
  const [toast, setToast] = useState<{ message: string; undo: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const [compose, setCompose] = useState<Compose | null>(null);
  const [view, setView] = useState<'pending' | 'decided'>('pending');
  const [proofAsked, setProofAsked] = useState<Record<string, boolean>>({});
  const [open, setOpen] = useState<Record<string, boolean>>({});
  const sessions = effectiveSessions(course, st);
  const pending = course.leave.filter((r) => !st.leave[r.id]);
  const decided = course.leave.filter((r) => st.leave[r.id]);
  // Requests that need attention (missing document, or attendance under 75%) come first
  const needsLook = (r: (typeof course.leave)[number]) => (r.doc?.state === 'missing' ? 2 : 0) + ((studentRate(sessions, r.studentId) ?? 1) < 0.75 ? 1 : 0);
  const shown = [...(view === 'pending' ? pending : decided)].sort((a, b) => needsLook(b) - needsLook(a));
  const askProof = (id: string, name: string) => {
    setCompose(null);
    setProofAsked((p) => ({ ...p, [id]: true }));
    setToast({ message: `Asked ${name} for the supporting document · the request stays pending`, undo: () => (setProofAsked((p) => ({ ...p, [id]: false })), setToast(null)) });
  };
  const decide = (id: string, name: string, decision: LeaveDecision, withNote = false) => {
    setCompose(null);
    const prev = st.leave[id] ?? null;
    attendanceActions.setLeave(id, decision);
    const logId = activityLog.add({
      tag: 'Leave',
      tone: decision === 'approved' ? 'success' : 'danger',
      title: `Leave ${decision} locally - ${name}`,
      courseName: course.name,
    });
    setToast({
      message: `Leave for ${name} ${decision}${withNote ? ', note sent' : ''} (local only)`,
      undo: () => {
        activityLog.remove(logId);
        attendanceActions.setLeave(id, prev);
        setToast(null);
      },
    });
  };

  return (
    <>
      <ApprovalsHeader view="leave" actions={<KaiTaskButton task="leave" />} />

      <div className={s.top}>
        <Tabs
          label="Leave requests"
          value={view}
          onChange={setView}
          items={[
            { id: 'pending', label: 'Awaiting', count: pending.length },
            { id: 'decided', label: 'Decided', count: decided.length },
          ]}
        />
        <span className={s.course}>
          <span className="body-sm text-secondary" aria-hidden="true">
            Course
          </span>
          <CourseSwitcher value={course.id} onChange={setCourse} />
        </span>
      </div>

      <section className={s.list} aria-label={`${course.name} leave requests`}>
        {shown.length === 0 ? (
          <div className={s.empty}>
            <EmptyState
              icon="calendar"
              title={view === 'pending' ? 'No pending leave requests' : 'No decisions yet'}
              body={view === 'pending' ? `Nothing in ${course.name} is waiting for you.` : 'Requests you approve or decline show up here.'}
            />
          </div>
        ) : (
          shown.map((req) => {
            const stu = course.roster.find((r) => r.id === req.studentId)!;
            const first = stu.name.split(' ')[0];
            const decision = st.leave[req.id];
            const now = studentRate(sessions, stu.id);
            const missed = req.sessions?.length ?? 1;
            const ifDeclined = now === null ? null : (now * sessions.length) / (sessions.length + missed);
            const below = (v: number | null) => v !== null && v < 0.75;
            const doc = req.doc && DOC[req.doc.state];
            const composing = compose?.id === req.id && !decision;
            return (
              <article key={req.id} className={s.req} aria-label={`Leave request from ${stu.name}`}>
                <header className={s.reqHead}>
                  <Avatar initials={initials(stu.name)} size="md" />
                  <div className={s.who}>
                    <span className="label-md text-primary">
                      {stu.name}{' '}
                      <span className="body-sm text-secondary">
                        · {req.kind ? `${req.kind} leave` : 'Leave'} · {req.dates.replace(' - ', ' – ')} ({req.days ?? 1} {req.days === 1 || !req.days ? 'day' : 'days'})
                      </span>
                    </span>
                  </div>
                  {req.doc?.state === 'missing' && !proofAsked[req.id] && !decision && (
                    <Badge tone="danger">
                      <Icon name="alert" size={12} /> Document missing
                    </Badge>
                  )}
                  {decision ? (
                    <Badge tone={decision === 'declined' ? 'danger' : 'success'}>{DECISION_LABEL[decision]}</Badge>
                  ) : proofAsked[req.id] ? (
                    <Badge tone="warning">Waiting for document</Badge>
                  ) : (
                    <Badge>Pending</Badge>
                  )}
                </header>

                {req.recommend && !decision && (
                  <p className={cx('body-sm text-primary', s.suggest)}>
                    <Icon name="sparkles" size={14} />
                    <span>
                      <strong>{req.recommend.action === 'approve' ? 'Approve' : `Ask for the ${req.doc?.label?.toLowerCase().includes('letter') ? 'letter' : 'document'} first`}</strong>
                    </span>
                    <InfoTip size={14}>
                      {req.recommend.action === 'approve'
                        ? `Nothing missing, ${first} stays ${below(ifDeclined) ? 'near' : 'above'} 75% either way (${pct(now, 1)} now, ${pct(ifDeclined, 1)} if declined)`
                        : `${first} is at ${pct(now, 1)}${below(now) ? ', below 75%' : ''}, and duty leave counts only with it`}
                    </InfoTip>
                  </p>
                )}
                {open[req.id] && (
                  <div className={s.details}>
                    <p className={cx('body-md text-primary', s.reason)}>“{req.reason}”</p>

                    <dl className={s.facts}>
                      <div>
                        <dt className="caption-overline text-tertiary">Dates</dt>
                        <dd className={s.fact}>
                          <Icon name="calendar" size={16} />
                          <span>
                            <span className="label-md text-primary">{req.dates.replace(' - ', ' – ')}</span>
                            <span className="body-xs text-secondary">
                              {req.days ?? 1} {req.days === 1 || !req.days ? 'day' : 'days'}
                            </span>
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt className="caption-overline text-tertiary">Sessions missed</dt>
                        <dd className={s.fact}>
                          <Icon name="clock" size={16} />
                          <span>
                            {(req.sessions ?? [req.impact.split('.')[0]]).map((x) => (
                              <span key={x} className="label-md text-primary">
                                {x}
                              </span>
                            ))}
                            <span className="body-xs text-secondary">
                              {course.code} · {course.name}
                            </span>
                          </span>
                        </dd>
                      </div>
                      <div>
                        <dt className="caption-overline text-tertiary">Document</dt>
                        <dd className={cx(s.fact, doc && s[doc.cls])}>
                          <Icon name={doc?.icon ?? 'file'} size={16} />
                          <span className="body-sm">{req.doc?.label ?? 'Not recorded'}</span>
                        </dd>
                      </div>
                    </dl>

                    <div className={s.impact} aria-label="Attendance impact">
                      <p className="label-sm text-secondary">Attendance in {course.code}</p>
                      <div className={s.meter} aria-hidden="true">
                        <span className={cx(s.meterFill, below(now) && s.meterLow)} style={{ width: `${(now ?? 0) * 100}%` }} />
                        {ifDeclined !== null && <span className={s.meterDeclined} style={{ left: `${ifDeclined * 100}%` }} />}
                        <span className={s.meterLine} style={{ left: '75%' }} />
                      </div>
                      <div className={s.impactRow}>
                        <span className="body-xs text-secondary">
                          Now <strong className={below(now) ? 'text-danger' : 'text-primary'}>{pct(now, 1)}</strong>
                        </span>
                        <span className="body-xs text-secondary">
                          If approved <strong className={below(now) ? 'text-danger' : 'text-success'}>{pct(now, 1)}</strong>
                        </span>
                        <span className="body-xs text-secondary">
                          <i className={s.declinedKey} aria-hidden="true" /> If declined <strong className={below(ifDeclined) ? 'text-danger' : 'text-primary'}>{pct(ifDeclined, 1)}</strong>
                        </span>
                      </div>
                    </div>
                  </div>
                )}
                {!composing && (
                  <div className={s.actions}>
                    {!decision && req.doc?.state === 'missing' && (
                      <Button
                        size="sm"
                        variant={req.recommend?.action === 'proof' ? 'primary' : 'secondary'}
                        icon="file"
                        disabled={proofAsked[req.id]}
                        onClick={() => setCompose({ id: req.id, decision: 'approved', text: '', proof: true })}
                      >
                        {proofAsked[req.id] ? 'Document requested' : `Ask for the ${req.doc?.label?.toLowerCase().includes('letter') ? 'letter' : 'document'}`}
                      </Button>
                    )}
                    {!decision && (
                      <>
                        <Button size="sm" variant={req.recommend?.action === 'approve' ? 'primary' : 'secondary'} icon="check" onClick={() => setCompose({ id: req.id, decision: 'approved', text: '' })}>
                          Approve
                        </Button>
                        <Button size="sm" variant="secondary" icon="close" onClick={() => setCompose({ id: req.id, decision: 'declined', text: '' })}>
                          Decline
                        </Button>
                      </>
                    )}
                    <button type="button" className={cx('label-sm', s.detailsBtn)} aria-expanded={!!open[req.id]} onClick={() => setOpen((o) => ({ ...o, [req.id]: !o[req.id] }))}>
                      {open[req.id] ? 'Hide details' : 'Details'} <Icon name={open[req.id] ? 'chevron-up' : 'chevron-down'} size={14} />
                    </button>
                  </div>
                )}

                {composing && compose && (
                  <div className={s.compose}>
                    <ReplyAssist
                      key={`${compose.decision}-${compose.proof ? 'p' : 'd'}`}
                      id={`note-${req.id}`}
                      label={compose.proof ? `Message to ${first} asking for the document` : `Note to ${first} with your ${compose.decision === 'approved' ? 'approval' : 'decision'}`}
                      value={compose.text}
                      onChange={(text) => setCompose({ ...compose, text })}
                      autoDraft={compose.proof ? 'proof' : 'decision'}
                      extraRefine={[{ id: 'proof', kind: 'draft', label: 'Ask for proof instead', draft: () => noteDraft(first, req.dates, req.reason, compose.decision, course.name, 'proof') }]}
                      draftSource="the request and attendance records"
                      actions={
                        [
                          {
                            id: 'decision',
                            kind: 'draft',
                            label: compose.decision === 'approved' ? 'Draft approval note' : 'Draft decline note',
                            draft: () => noteDraft(first, req.dates, req.reason, compose.decision, course.name),
                          },
                          { id: 'proof', kind: 'draft', label: 'Ask for proof instead', draft: () => noteDraft(first, req.dates, req.reason, compose.decision, course.name, 'proof') },
                          { id: 'missing', kind: 'check', label: 'Check what’s missing', check: () => MISSING[req.id] ?? 'Nothing obvious is missing from this request.' },
                        ] satisfies AssistAction[]
                      }
                      note={compose.proof ? 'The request stays pending until you decide. KAI never sends it for you.' : 'The note goes to the student with your decision. KAI never sends it for you.'}
                      footer={
                        compose.proof ? (
                          <>
                            <span className="body-xs text-tertiary" style={{ flex: 1 }}>
                              Request stays pending
                            </span>
                            <Button size="sm" onClick={() => setCompose(null)}>
                              Cancel
                            </Button>
                            <Button size="sm" variant="primary" icon="send" disabled={!compose.text.trim()} onClick={() => askProof(req.id, stu.name)}>
                              Send request
                            </Button>
                          </>
                        ) : (
                          <>
                            <span className="body-xs text-tertiary" style={{ flex: 1 }}>
                              {compose.decision === 'approved' ? 'Approving' : 'Declining'} leave for {req.dates}
                            </span>
                            <Button size="sm" onClick={() => setCompose(null)}>
                              Cancel
                            </Button>
                            <Button size="sm" onClick={() => decide(req.id, stu.name, compose.decision)}>
                              {compose.decision === 'approved' ? 'Approve' : 'Decline'} without note
                            </Button>
                            <Button size="sm" variant="primary" icon="send" disabled={!compose.text.trim()} onClick={() => decide(req.id, stu.name, compose.decision, true)}>
                              {compose.decision === 'approved' ? 'Approve' : 'Decline'} and send
                            </Button>
                          </>
                        )
                      }
                    />
                  </div>
                )}
              </article>
            );
          })
        )}
      </section>

      {toast && <Toast message={toast.message} action={{ label: 'Undo', onClick: toast.undo }} onClose={closeToast} />}
    </>
  );
}
