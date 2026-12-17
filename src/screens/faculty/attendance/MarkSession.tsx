import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, Progress } from '@/components/primitives';
import { InfoTip } from '@/components/InfoTip';
import { BackLink, EmptyState, SegmentedControl, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { todaySessions, type AttendanceStatus, type CourseId, type CourseSummary, type RecordedSession } from '@/data/attendance.sample';
import { KaiNote } from '@/components/composites';
import { AttendanceHeader } from './AttendanceChrome';
import {
  attendanceActions,
  countStatuses,
  effectiveSessions,
  findSession,
  statusesOf,
  studentRate,
  useAttendanceState,
  useCourseParam,
  type StatusMap,
} from './attendanceStore';
import { activityLog } from '../students/activityLog';
import a from './attendance.module.css';
import s from './MarkSession.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

const LAUNCHER = {
  context: 'About this session',
  suggestions: ['Who is close to the 75% line?', 'If a student misses Friday, where do they land?'] as [string, string],
};

const STATUS_LABEL: Record<AttendanceStatus, string> = { present: 'Present', absent: 'Absent', late: 'Late', leave: 'Leave' };
const STATUSES: AttendanceStatus[] = ['present', 'absent', 'late', 'leave'];
/** Row hotkeys: P present, A absent, L late, E excused (leave) */
const HOTKEY: Record<string, AttendanceStatus> = { p: 'present', a: 'absent', l: 'late', e: 'leave' };

/** F03.1 Mark session (75:2054, mode "mark") · F03.2 View / edit session (75:2376, mode "edit") */
export function MarkSession({ mode = 'mark' }: { mode?: 'mark' | 'edit' }) {
  usePageBreadcrumb('Attendance / Mark');
  useKaiLauncher(LAUNCHER);
  const navigate = useNavigate();
  const { sessionId } = useParams();
  const { course: paramCourse, setCourse, query } = useCourseParam();
  const st = useAttendanceState();

  // Resolve which session this view is about.
  const target = useMemo(() => {
    if (mode === 'edit') {
      const found = sessionId ? findSession(sessionId) : null;
      return found ? { course: found.course, session: found.session } : null;
    }
    const c = paramCourse;
    const next = c.pending.find((p) => !st.saved[p.id]) ?? c.pending[0];
    return next ? { course: c, session: { ...next, exceptions: {} } as RecordedSession } : null;
    // st.saved only matters for choosing the session on first render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, sessionId, paramCourse]);

  const courseId = target?.course.id ?? paramCourse.id;
  const headerQuery = courseId === 'psy301' ? '' : `?course=${courseId}`;
  const onCourseChange = (id: CourseId) => {
    if (mode === 'edit') navigate(`/attendance${id === 'psy301' ? '' : `?course=${id}`}`);
    else setCourse(id);
  };

  return (
    <>
      <AttendanceHeader view="today" courseId={courseId} onCourseChange={onCourseChange} query={mode === 'edit' ? headerQuery : query} withTitle={false} />
      <BackLink to={mode === 'edit' && !todaySessions.some((x) => x.id === sessionId) ? `/attendance/history${headerQuery}` : `/attendance${mode === 'edit' ? headerQuery : query}`}>Back to attendance</BackLink>
      {target ? (
        <SessionEditor key={`${target.course.id}:${target.session.id}`} mode={mode} course={target.course} session={target.session} />
      ) : (
        <div className={s.card}>
          <h1 className="visually-hidden">{mode === 'edit' ? 'Edit attendance' : 'Mark attendance'}</h1>
          <EmptyState
            icon="calendar"
            title={mode === 'edit' ? 'Session not found' : 'No sessions waiting to be marked'}
            body={
              mode === 'edit'
                ? 'This session is not in the recorded history for your courses.'
                : `Every ${paramCourse.name} session so far has been marked.`
            }
            action={
              <Button size="sm" to={`/attendance/history${mode === 'edit' ? '' : query}`}>
                Open history
              </Button>
            }
          />
        </div>
      )}
    </>
  );
}

type VoiceState =
  | { phase: 'idle' }
  | { phase: 'listening'; heard: number }
  | { phase: 'draft'; statuses: StatusMap; missed: string[]; at: string };

function SessionEditor({ mode, course, session }: { mode: 'mark' | 'edit'; course: CourseSummary; session: RecordedSession }) {
  const navigate = useNavigate();
  const st = useAttendanceState();
  const query = course.id === 'psy301' ? '' : `?course=${course.id}`;
  const historyLink = `/attendance/history${query}`;

  const initial = useMemo<StatusMap>(() => {
    const saved = st.saved[session.id];
    if (saved) return saved.statuses;
    return statusesOf(session, course.roster);
    // initial snapshot only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const [baseline, setBaseline] = useState<StatusMap>(initial);
  const [statuses, setStatuses] = useState<StatusMap>(initial);
  const [savedAt, setSavedAt] = useState<string | null>(st.saved[session.id]?.savedAt ?? null);
  const [voice, setVoice] = useState<VoiceState>({ phase: 'idle' });
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const [method, setMethod] = useState<'manual' | 'qr'>('manual');
  const [toast, setToast] = useState<{
    message: string;
    tone?: 'success';
    action?: { label: string; onClick: () => void };
  } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const counts = countStatuses(statuses);
  const total = course.roster.length;
  const dirty = course.roster.some((r) => statuses[r.id] !== baseline[r.id]);
  const everSaved = savedAt !== null;
  // Not yet submitted: a pending session, or one of today's classes that has not been marked.
  const fresh = !everSaved && (mode === 'mark' || !!findSession(session.id)?.pending);

  /* ── Voice roll call (simulated) ── */
  const timer = useRef<number | null>(null);
  useEffect(() => () => {
    if (timer.current) window.clearInterval(timer.current);
  }, []);

  const startVoice = () => {
    // The student with the lowest attendance "does not reply" in this demo.
    const sessions = effectiveSessions(course, st);
    const lowest = [...course.roster].sort((x, y) => (studentRate(sessions, x.id) ?? 1) - (studentRate(sessions, y.id) ?? 1))[0];
    setVoice({ phase: 'listening', heard: 0 });
    let heard = 0;
    timer.current = window.setInterval(() => {
      heard += 1;
      if (heard >= total) {
        if (timer.current) window.clearInterval(timer.current);
        timer.current = null;
        const draft: StatusMap = {};
        course.roster.forEach((r) => (draft[r.id] = r.id === lowest.id ? 'absent' : statuses[r.id] === 'leave' ? 'leave' : 'present'));
        const now = new Date();
        setVoice({
          phase: 'draft',
          statuses: draft,
          missed: [lowest.id],
          at: `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`,
        });
      } else {
        setVoice({ phase: 'listening', heard });
      }
    }, 350);
  };
  const stopVoice = () => {
    if (timer.current) window.clearInterval(timer.current);
    timer.current = null;
    setVoice({ phase: 'idle' });
  };
  const applyVoice = () => {
    if (voice.phase !== 'draft') return;
    const prev = statuses;
    setStatuses(voice.statuses);
    setVoice({ phase: 'idle' });
    setToast({ message: 'Voice roll call applied to the roster', action: { label: 'Undo', onClick: () => (setStatuses(prev), setToast(null)) } });
  };

  const markAll = () => {
    const prev = statuses;
    const next: StatusMap = {};
    course.roster.forEach((r) => (next[r.id] = 'present'));
    setStatuses(next);
    setToast({ message: `Marked all ${total} present`, action: { label: 'Undo', onClick: () => (setStatuses(prev), setToast(null)) } });
  };

  const save = () => {
    attendanceActions.saveSession(session.id, statuses);
    activityLog.add({
      tag: 'Attendance',
      tone: 'info',
      title: `Attendance submitted for ${session.date} ${session.start} - ${counts.present}/${total} present`,
      courseName: course.name,
    });
    const at = clockNow();
    setSavedAt(at);
    setBaseline(statuses);
    setToast({
      message: `Attendance ${everSaved ? 'updated' : 'submitted'} · ${counts.present + counts.late}/${total} present`,
      tone: 'success',
      action: { label: 'Back to attendance', onClick: () => navigate(`/attendance${query}`) },
    });
  };

  const cancel = () => {
    if (dirty) setConfirmDiscard(true);
    else navigate(mode === 'edit' && !todaySessions.some((x) => x.id === session.id) ? historyLink : `/attendance${query}`);
  };

  const leaveNote = useMemo(() => {
    const pendingMeta = course.pending.find((p) => p.id === session.id);
    const req = pendingMeta?.leaveNote ? course.leave.find((l) => l.id === pendingMeta.leaveNote) : null;
    if (!req) return null;
    const name = course.roster.find((r) => r.id === req.studentId)?.name ?? '';
    const decision = st.leave[req.id];
    if (decision === 'approved') return `${name}: leave approved`;
    if (decision === 'declined') return `${name}: leave declined`;
    return `${name}: leave request waiting`;
  }, [course, session.id, st.leave]);

  return (
    <section className={s.card} aria-labelledby="session-title">
      <div className={s.head}>
        <div className={s.headText}>
          <h1 id="session-title" className="heading-md text-primary">
            <span className="visually-hidden">{mode === 'edit' ? 'Edit attendance' : 'Mark attendance'} · </span>
            {course.name}
          </h1>
          <p className="body-xs text-secondary">
            {session.longDate} · {session.start}-{session.end} · {session.room}
            {everSaved && ` · submitted ${savedAt}`}
          </p>
        </div>
        <span className={s.count}>
          {dirty && !fresh && <Badge tone="warning">Unsaved changes</Badge>}
          <span className="label-md text-primary tabular" aria-live="polite">
            {counts.present + counts.late}/{total} present
          </span>
          {counts.late > 0 && <Badge tone="info">{counts.late} late</Badge>}
          {counts.absent > 0 && <Badge tone="danger">{counts.absent} absent</Badge>}
        </span>
        <Button
          size="sm"
          variant="ai"
          icon="mic"
          onClick={voice.phase === 'listening' ? stopVoice : startVoice}
          aria-pressed={voice.phase === 'listening'}
        >
          {voice.phase === 'listening' ? 'Stop listening' : 'Voice roll call'}
        </Button>
        <SegmentedControl
          label="Marking method"
          value={method}
          onChange={setMethod}
          items={[
            { id: 'manual', label: 'Roll call' },
            { id: 'qr', label: 'QR code' },
          ]}
        />
        <Button size="sm" variant="secondary" onClick={markAll}>
          Mark all present
        </Button>
      </div>

      {voice.phase !== 'idle' && (
        <div className={s.voice} role="region" aria-label="Voice roll call" aria-live="polite">
          <div className={s.voiceHead}>
            <span className={cx(s.voiceIcon, voice.phase === 'listening' && s.pulse)}>
              <Icon name={voice.phase === 'listening' ? 'mic' : 'sparkles'} size={16} />
            </span>
            {voice.phase === 'listening' ? (
              <p className="body-sm text-primary">
                Listening · heard{' '}
                <span className="tabular">
                  {voice.heard} of {total}
                </span>
              </p>
            ) : (
              <p className="body-sm text-primary">
                {total - voice.missed.length} of {total} replied
              </p>
            )}
          </div>
          {voice.phase === 'draft' && (
            <>
              <ul className={s.voiceList}>
                {course.roster
                  .filter((r) => voice.statuses[r.id] !== statuses[r.id])
                  .map((r) => (
                    <li key={r.id} className="body-xs text-primary">
                      {voice.missed.includes(r.id) ? `No reply from ${r.name}.` : `${r.name} replied.`} Suggested:{' '}
                      {STATUS_LABEL[voice.statuses[r.id]]} (now {STATUS_LABEL[statuses[r.id]].toLowerCase()})
                    </li>
                  ))}
              </ul>
              <div className={s.voiceActions}>
                <Button size="sm" variant="ai" icon="check" onClick={applyVoice}>
                  Apply draft
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setVoice({ phase: 'idle' })}>
                  Discard
                </Button>
              </div>
            </>
          )}
        </div>
      )}

      {method === 'qr' && (
        <QrPanel
          key="qr"
          course={course}
          onCancel={() => setMethod('manual')}
          onEnd={(scanned) => {
            const prev = statuses;
            const next: StatusMap = { ...statuses };
            course.roster.forEach((r) => {
              if (scanned.has(r.id)) next[r.id] = 'present';
              else if (next[r.id] === 'present') next[r.id] = 'absent';
            });
            setStatuses(next);
            setMethod('manual');
            setToast({ message: `QR closed: ${scanned.size} of ${total} scanned. Mark the rest below`, action: { label: 'Undo', onClick: () => (setStatuses(prev), setToast(null)) } });
          }}
        />
      )}

      {mode === 'mark' && leaveNote && (
        <div className={s.noteWrap}>
          <KaiNote source="from leave requests and the class roster">{leaveNote}</KaiNote>
        </div>
      )}

      <p className={cx('body-xs text-secondary', s.hotkeys)}>
        <kbd>P</kbd> <kbd>A</kbd> <kbd>L</kbd> <kbd>E</kbd>
        <InfoTip size={14}>P present, A absent, L late, E excused leave. Arrow keys move between students. Late counts as attended.</InfoTip>
      </p>
      <ul className={s.roster} aria-label="Roster">
        {course.roster.map((stu) => {
          const value = statuses[stu.id];
          const changed = value !== baseline[stu.id];
          return (
            <li
              key={stu.id}
              className={s.row}
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.target !== e.currentTarget || e.metaKey || e.ctrlKey || e.altKey) return;
                const k = e.key.toLowerCase();
                if (HOTKEY[k]) {
                  e.preventDefault();
                  setStatuses((prev) => ({ ...prev, [stu.id]: HOTKEY[k] }));
                  (e.currentTarget.nextElementSibling as HTMLElement | null)?.focus();
                } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                  e.preventDefault();
                  ((e.key === 'ArrowDown' ? e.currentTarget.nextElementSibling : e.currentTarget.previousElementSibling) as HTMLElement | null)?.focus();
                }
              }}
            >
              <div className={a.twoLine}>
                <p className="label-md text-primary">{stu.name}</p>
                <p className="body-xs text-secondary">
                  {stu.roll}
                  {changed && everSavedOrEdit(mode, everSaved) && (
                    <span className="text-tertiary"> · changed from {STATUS_LABEL[baseline[stu.id]].toLowerCase()}</span>
                  )}
                </p>
              </div>
              <div className={s.segmented} role="radiogroup" aria-label={`Attendance for ${stu.name}`}>
                {STATUSES.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    role="radio"
                    aria-checked={value === opt}
                    className={cx('label-sm', s.seg, s[`seg_${opt}`])}
                    onClick={() => setStatuses((prev) => ({ ...prev, [stu.id]: opt }))}
                  >
                    {STATUS_LABEL[opt]}
                  </button>
                ))}
              </div>
            </li>
          );
        })}
      </ul>

      <div className={s.foot}>
        <div className={s.actions}>
          <Button variant="primary" icon="check" onClick={save} disabled={!fresh && !dirty}>
            {fresh ? 'Submit attendance' : 'Save changes'}
          </Button>
          <Button variant="secondary" onClick={cancel}>
            Cancel
          </Button>
          <InfoTip>Students see their attendance once you submit. You can still correct it later from History.</InfoTip>
        </div>
      </div>

      {confirmDiscard && (
        <div className={s.confirm} role="alert">
          <span className="label-md text-primary">Discard unsaved changes to {session.dateLabel}?</span>
          <span className={s.spacer} />
          <Button size="sm" variant="secondary" onClick={() => setConfirmDiscard(false)}>
            Keep editing
          </Button>
          <Button
            size="sm"
            variant="danger"
            onClick={() => {
              setConfirmDiscard(false);
              setStatuses(baseline);
              navigate(mode === 'edit' ? historyLink : `/attendance${query}`);
            }}
          >
            Discard
          </Button>
        </div>
      )}

      {toast && <Toast message={toast.message} tone={toast.tone} action={toast.action} onClose={closeToast} />}
    </section>
  );
}

/** Per-row "changed from" hints only make sense once there is something saved to compare against. */
function everSavedOrEdit(mode: 'mark' | 'edit', everSaved: boolean) {
  return mode === 'edit' || everSaved;
}

function clockNow() {
  const now = new Date();
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
}


/* ── QR check-in (simulated): code refreshes every 60 s, scans tick up on their own ── */
const QR_SECONDS = 60;
const QR_N = 25;

function qrCells(seed: number) {
  let x = seed || 1;
  const rnd = () => ((x = (x * 1664525 + 1013904223) >>> 0) / 4294967296);
  const inFinder = (r: number, c: number) => (r < 8 && c < 8) || (r < 8 && c >= QR_N - 8) || (r >= QR_N - 8 && c < 8);
  const cells: [number, number][] = [];
  for (let r = 0; r < QR_N; r++) for (let c = 0; c < QR_N; c++) if (!inFinder(r, c) && rnd() > 0.52) cells.push([r, c]);
  return cells;
}

function QrCode({ seed }: { seed: number }) {
  const cells = useMemo(() => qrCells(seed), [seed]);
  const finder = (x: number, y: number) => (
    <g transform={`translate(${x} ${y})`}>
      <rect width={7} height={7} fill="#0f172a" />
      <rect x={1} y={1} width={5} height={5} fill="#fff" />
      <rect x={2} y={2} width={3} height={3} fill="#0f172a" />
    </g>
  );
  return (
    <svg viewBox={`-2 -2 ${QR_N + 4} ${QR_N + 4}`} className={s.qr} role="img" aria-label="QR code for this session">
      <rect x={-2} y={-2} width={QR_N + 4} height={QR_N + 4} fill="#fff" />
      {finder(0, 0)}
      {finder(QR_N - 7, 0)}
      {finder(0, QR_N - 7)}
      {cells.map(([r, c]) => (
        <rect key={`${r}-${c}`} x={c} y={r} width={1} height={1} fill="#0f172a" />
      ))}
    </svg>
  );
}

function QrPanel({ course, onEnd, onCancel }: { course: CourseSummary; onEnd: (scanned: Set<string>) => void; onCancel: () => void }) {
  const [left, setLeft] = useState(QR_SECONDS);
  const [seed, setSeed] = useState(() => 7 + course.roster.length);
  const [scanned, setScanned] = useState<string[]>([]);
  const total = course.roster.length;

  useEffect(() => {
    const id = window.setInterval(() => {
      setLeft((v) => {
        if (v <= 1) {
          setSeed((x) => x + 1);
          return QR_SECONDS;
        }
        return v - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  // Demo: roughly one student scans every 1.2 s, in roster order with the last two holding back.
  useEffect(() => {
    const id = window.setInterval(() => {
      setScanned((prev) => (prev.length >= Math.max(total - 2, 1) ? prev : [...prev, course.roster[prev.length].id]));
    }, 1200);
    return () => window.clearInterval(id);
  }, [course, total]);

  return (
    <div className={s.qrPanel} role="region" aria-label="QR check-in">
      <QrCode seed={seed} />
      <div className={s.qrSide}>
        <div className={s.qrStats}>
          <div>
            <p className="numeric-md text-primary tabular" aria-live="polite">
              {scanned.length} <span className="body-sm text-secondary">of {total} scanned</span>
            </p>
            <Progress value={(scanned.length / total) * 100} tone="success" label="Students scanned" />
          </div>
          <div className={s.qrTimer}>
            <Icon name="clock" size={16} />
            <span className="label-md tabular">New code in {left}s</span>
            <InfoTip size={14}>Students scan with the Vedhra app in class. The code changes every 60 seconds so it cannot be shared. Ending QR marks scanned students present; the rest stay for you to mark.</InfoTip>
          </div>
        </div>
        <ul className={s.qrChips} aria-label="Scanned students">
          {scanned.slice(-3).map((id) => (
            <li key={id} className="body-xs">
              <Icon name="check" size={12} /> {course.roster.find((r) => r.id === id)?.name}
            </li>
          ))}
        </ul>
        <div className={s.qrActions}>
          <Button size="sm" variant="secondary" icon="check" onClick={() => onEnd(new Set(scanned))}>
            End QR and apply
          </Button>
          <Button size="sm" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
}
