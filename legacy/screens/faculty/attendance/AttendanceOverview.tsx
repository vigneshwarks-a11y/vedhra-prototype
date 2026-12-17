import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Avatar, Badge } from '@/components/primitives';
import { Card, CardHeader, KaiInsight, StatStrip } from '@/components/composites';
import { EmptyState, PageHeader, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import { useKai } from '@/layout/KaiContext';
import { KaiLauncher } from '@/layout/KaiLauncher';
import type { AtRiskStudent, CourseOverview, LeaveRequest } from '@/data/attendance.sample';
import { AttendanceTabs, CourseMenu, DraftPanel, KaiNoteAction, useCourse } from './shared';
import s from './AttendanceOverview.module.css';

type Decision = 'approved' | 'declined';
type ToastState = { message: string; undo?: () => void } | null;

const pctText = (n: number) => `${n.toFixed(1)}%`;
const pctTone = (n: number) => (n < 70 ? s.danger : n < 75 ? s.warning : '');
const BAR_MAX = 120;

/** 05 Attendance (Figma 13:1152) */
export function AttendanceOverview() {
  const { course, setCourse, query } = useCourse();
  // Remount per course so decisions and drafts belong to the course they were made in.
  return <Overview key={course.id} course={course} setCourse={setCourse} query={query} />;
}

function Overview({ course, setCourse, query }: { course: CourseOverview; setCourse: (id: CourseOverview['id']) => void; query: string }) {
  const { ask } = useKai();
  const [params] = useSearchParams();
  const tab = params.get('tab') === 'leave' ? 'leave' : 'overview';

  const [decisions, setDecisions] = useState<Record<string, Decision>>({});
  const [toast, setToast] = useState<ToastState>(null);

  const pendingLeaves = course.leaves.filter((l) => !decisions[l.id]);

  const decide = (leave: LeaveRequest, d: Decision) => {
    setDecisions((prev) => ({ ...prev, [leave.id]: d }));
    setToast({
      message: `${d === 'approved' ? 'Approved' : 'Declined'} leave for ${leave.name}. ${leave.name.split(' ')[0]} will be notified.`,
      undo: () => {
        setDecisions((prev) => {
          const next = { ...prev };
          delete next[leave.id];
          return next;
        });
        setToast(null);
      },
    });
  };

  const below75 = course.atRisk.filter((a) => a.attendance < 75).length;

  return (
    <>
      <PageHeader
        title="Attendance"
        subtitle={`${course.name} · ${course.code} · ${course.students} students`}
        actions={<CourseMenu value={course.id} onChange={setCourse} />}
      />

      <div className={s.prompts} role="group" aria-label="Ask KAI">
        <span className="caption-overline text-tertiary">Ask KAI</span>
        {course.prompts.map((p) => (
          <button key={p} type="button" className={`label-sm ${s.promptChip}`} onClick={() => ask(`${p} (${course.name})`)}>
            <Icon name="sparkles" size={12} />
            {p}
          </button>
        ))}
      </div>

      <AttendanceTabs value={tab} leaveCount={pendingLeaves.length} query={query} />

      {tab === 'leave' ? (
        <LeaveTab course={course} decisions={decisions} onDecide={decide} onUndo={(id) => setDecisions(({ [id]: _, ...rest }) => rest)} />
      ) : (
        <>
          <StatStrip
            label="Attendance at a glance"
            stats={[
              { label: 'Class average', value: `${course.classAverage}%`, meta: `across ${course.sessions} sessions` },
              { label: 'Below 75%', value: String(below75), meta: below75 === 1 ? 'student' : 'students' },
              { label: 'Pending sessions', value: course.pending ? '1' : '0', meta: course.pending ? course.pending.date : 'all marked' },
              { label: 'Leave requests', value: String(pendingLeaves.length), meta: pendingLeaves.length ? 'pre-checked by KAI' : 'none waiting' },
            ]}
          />

          <div className={s.columns}>
            <div className={s.left}>
              <PendingCard course={course} />
              <AtRiskCard course={course} onToast={setToast} />
              <DaysCard course={course} />
            </div>
            <div className={s.right}>
              <Card aria-labelledby="leave-title">
                <CardHeader id="leave-title" title="Leave requests" link={{ label: 'History', to: `/attendance/history${query ? `?${query}` : ''}` }} />
                {pendingLeaves.length ? (
                  <ul className={s.leaveList}>
                    {pendingLeaves.map((l) => (
                      <LeaveItem key={l.id} leave={l} onDecide={decide} />
                    ))}
                  </ul>
                ) : (
                  <EmptyState title="No leave requests waiting" body="New requests appear here with KAI’s policy check." />
                )}
              </Card>
              {course.insight && <SlotInsight insight={course.insight} />}
            </div>
          </div>
        </>
      )}

      {toast && (
        <Toast
          message={toast.message}
          action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined}
          onClose={() => setToast(null)}
        />
      )}
      <KaiLauncher />
    </>
  );
}

/* ── Pending session ── */
function PendingCard({ course }: { course: CourseOverview }) {
  return (
    <Card aria-labelledby="pending-title">
      <CardHeader id="pending-title" title="Pending session" />
      {course.pending ? (
        <div className={s.pendingRow}>
          <div className={s.stack}>
            <p className="label-md text-primary tabular">
              {course.pending.date} · {course.pending.time}
            </p>
            <p className="body-xs text-tertiary">{course.pending.meta}</p>
          </div>
          <Button variant="primary" icon={null} to="/attendance/mark">
            Mark now
          </Button>
        </div>
      ) : (
        <p className="body-sm text-secondary">All sessions are marked. Nothing is waiting on you.</p>
      )}
    </Card>
  );
}

/* ── At risk ── */
function AtRiskCard({ course, onToast }: { course: CourseOverview; onToast: (t: ToastState) => void }) {
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [sent, setSent] = useState<Set<string>>(new Set());
  const [discarded, setDiscarded] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<AtRiskStudent | null>(null);

  const rows = useMemo(
    () => [...course.atRisk].sort((a, b) => (sortDir === 'asc' ? a.attendance - b.attendance : b.attendance - a.attendance)),
    [course.atRisk, sortDir],
  );

  const status = (id: string) => (sent.has(id) ? 'sent' : discarded.has(id) ? 'discarded' : 'draft');
  const drafts = rows.filter((r) => status(r.id) === 'draft').length;

  return (
    <Card aria-labelledby="risk-title">
      <CardHeader id="risk-title" title="At risk" link={{ label: 'All students', to: '/students' }} />
      {rows.length === 0 ? (
        <EmptyState title="No one is at risk" body={`Everyone in ${course.name} is above 75%.`} />
      ) : (
        <>
          <div className={s.tableWrap}>
            <table className={t.table}>
              <caption className="visually-hidden">Students at risk of falling below 75% attendance</caption>
              <thead>
                <tr>
                  <th scope="col">Student</th>
                  <th scope="col" className={s.colPct} aria-sort={sortDir === 'asc' ? 'ascending' : 'descending'}>
                    <button
                      type="button"
                      className={s.sortButton}
                      onClick={() => setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'))}
                    >
                      Attendance
                      <span aria-hidden="true">{sortDir === 'asc' ? '↑' : '↓'}</span>
                      <span className="visually-hidden">, sorted {sortDir === 'asc' ? 'lowest first' : 'highest first'}</span>
                    </button>
                  </th>
                  <th scope="col" className={s.colPct}>
                    If absent Fri
                  </th>
                  <th scope="col" className={s.colAction}>
                    <span className="visually-hidden">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const st = status(r.id);
                  return (
                    <tr key={r.id}>
                      <th scope="row" className={s.stack}>
                        <span className="label-md text-primary">{r.name}</span>
                        <span className="body-xs text-tertiary">{r.roll}</span>
                      </th>
                      <td className={`label-md tabular ${s.colPct} ${pctTone(r.attendance)}`}>{pctText(r.attendance)}</td>
                      <td className={`label-md tabular ${s.colPct} ${pctTone(r.ifAbsent)}`}>{pctText(r.ifAbsent)}</td>
                      <td className={s.colAction}>
                        {st === 'sent' ? (
                          <Badge tone="success">Check-in sent</Badge>
                        ) : st === 'discarded' ? (
                          <Badge tone="neutral">Draft discarded</Badge>
                        ) : (
                          <Button size="sm" icon="sparkles" onClick={() => setOpen(r)}>
                            Review draft
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <KaiNoteAction>
            {drafts
              ? `KAI drafted a short, personal check-in for each student. Nothing is sent until you review it.`
              : 'All check-ins are reviewed. KAI will draft new ones if anyone drops further.'}
          </KaiNoteAction>
        </>
      )}

      <DraftPanel
        open={!!open}
        onClose={() => setOpen(null)}
        to={open?.name ?? ''}
        initial={open?.draft ?? ''}
        source={`from attendance and your past messages · ${course.code}`}
        onSend={() => {
          if (!open) return;
          const id = open.id;
          setSent((p) => new Set(p).add(id));
          setOpen(null);
          onToast({
            message: `Check-in sent to ${open.name}.`,
            undo: () => {
              setSent((p) => {
                const n = new Set(p);
                n.delete(id);
                return n;
              });
              onToast(null);
            },
          });
        }}
        onDiscard={() => {
          if (!open) return;
          const id = open.id;
          setDiscarded((p) => new Set(p).add(id));
          setOpen(null);
          onToast({
            message: `Draft for ${open.name} discarded.`,
            undo: () => {
              setDiscarded((p) => {
                const n = new Set(p);
                n.delete(id);
                return n;
              });
              onToast(null);
            },
          });
        }}
      />
    </Card>
  );
}

/* ── Last 7 class days ── */
function DaysCard({ course }: { course: CourseOverview }) {
  const [selected, setSelected] = useState<number | null>(null);
  const day = selected !== null ? course.days[selected] : null;
  return (
    <Card aria-labelledby="days-title">
      <CardHeader id="days-title" title="Last 7 class days" />
      <ul className={s.bars} aria-label="Attendance for the last 7 class days">
        {course.days.map((d, i) => {
          const due = d.pct === null;
          const tone = due ? s.barDue : d.pct! < 70 ? s.barWarning : s.barBrand;
          const label = due ? `${d.date}, due, not marked` : `${d.date}, ${d.pct}% present`;
          return (
            <li key={`${d.date}`} className={s.day}>
              <button
                type="button"
                className={`${s.dayButton} ${selected === i ? s.daySelected : ''}`}
                aria-pressed={selected === i}
                aria-label={label}
                onClick={() => setSelected(selected === i ? null : i)}
              >
                <span className={`body-xs tabular ${due ? s.dueText : 'text-secondary'}`}>{due ? 'Due' : `${d.pct}%`}</span>
                <span className={`${s.bar} ${tone}`} style={{ height: due ? 8 : (BAR_MAX * d.pct!) / 100 }} />
                <span className="body-xs text-tertiary">{d.day}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className={`body-xs text-secondary ${s.dayDetail}`} aria-live="polite">
        {day ? (
          day.pct === null ? (
            <>
              {day.date} is not marked yet. <Link to="/attendance/mark" className={s.inlineLink}>Mark it now</Link>
            </>
          ) : (
            `${day.date} · ${day.present} of ${day.total} present · ${day.pct}%`
          )
        ) : (
          'Select a day to see who was there. Amber bars are below 70%.'
        )}
      </p>
    </Card>
  );
}

/* ── Leave request row ── */
function LeaveItem({ leave, onDecide, decision, onUndo }: { leave: LeaveRequest; onDecide: (l: LeaveRequest, d: Decision) => void; decision?: Decision; onUndo?: () => void }) {
  return (
    <li className={s.leave}>
      <div className={s.leaveHead}>
        <Avatar initials={leave.initials} size="sm" />
        <p className="label-md text-primary">{leave.name}</p>
        {decision ? (
          <Badge tone={decision === 'approved' ? 'success' : 'danger'}>{decision === 'approved' ? 'Approved' : 'Declined'}</Badge>
        ) : (
          <Badge tone={leave.policy.tone}>{leave.policy.label}</Badge>
        )}
      </div>
      <p className="body-xs text-secondary">
        {leave.dates} · {leave.reason}
      </p>
      <p className={s.impact}>
        <Icon name="sparkles" size={12} />
        <span className="body-xs tabular">{leave.impact}</span>
      </p>
      <div className={s.leaveActions}>
        {decision ? (
          <Button size="sm" icon={null} width={100} onClick={onUndo}>
            Undo
          </Button>
        ) : (
          <>
            <Button size="sm" icon="check" width={100} onClick={() => onDecide(leave, 'approved')}>
              Approve
            </Button>
            <Button size="sm" icon={null} width={100} onClick={() => onDecide(leave, 'declined')}>
              Decline
            </Button>
          </>
        )}
      </div>
    </li>
  );
}

function LeaveTab({
  course,
  decisions,
  onDecide,
  onUndo,
}: {
  course: CourseOverview;
  decisions: Record<string, Decision>;
  onDecide: (l: LeaveRequest, d: Decision) => void;
  onUndo: (id: string) => void;
}) {
  const waiting = course.leaves.filter((l) => !decisions[l.id]);
  const decided = course.leaves.filter((l) => decisions[l.id]);
  return (
    <div className={s.leaveTab}>
      <Card aria-labelledby="waiting-title">
        <CardHeader id="waiting-title" title={`Waiting on you · ${waiting.length}`} />
        {waiting.length ? (
          <ul className={s.leaveList}>
            {waiting.map((l) => (
              <LeaveItem key={l.id} leave={l} onDecide={onDecide} />
            ))}
          </ul>
        ) : (
          <EmptyState title="No leave requests waiting" body="New requests appear here with KAI’s policy check." />
        )}
      </Card>
      {decided.length > 0 && (
        <Card aria-labelledby="decided-title">
          <CardHeader id="decided-title" title={`Decided this session · ${decided.length}`} />
          <ul className={s.leaveList}>
            {decided.map((l) => (
              <LeaveItem key={l.id} leave={l} onDecide={onDecide} decision={decisions[l.id]} onUndo={() => onUndo(l.id)} />
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
}

/* ── KAI insight: suggest a new slot. KAI proposes; the faculty moves the class in the timetable. ── */
function SlotInsight({ insight }: { insight: NonNullable<CourseOverview['insight']> }) {
  const [state, setState] = useState<'idle' | 'working' | 'suggested' | 'dismissed'>('idle');
  useEffect(() => {
    if (state !== 'working') return;
    const id = setTimeout(() => setState('suggested'), 1200);
    return () => clearTimeout(id);
  }, [state]);

  if (state === 'dismissed') return null;
  if (state === 'idle')
    return (
      <KaiInsight
        title={insight.title}
        body={insight.body}
        source={insight.source}
        action={{ label: 'Suggest new slot', onClick: () => setState('working') }}
        onDismiss={() => setState('dismissed')}
      />
    );

  return (
    <section className={s.slotCard} aria-label="KAI suggested slot" aria-busy={state === 'working'}>
      <p className={s.impact}>
        <Icon name="sparkles" size={14} />
        <span className="caption-overline">KAI</span>
        <span className="body-xs text-tertiary">{insight.source}</span>
      </p>
      {state === 'working' ? (
        <p className="body-sm text-secondary" role="status">
          Checking timetables and room bookings…
        </p>
      ) : (
        <>
          <div className={s.slot}>
            <Badge tone="ai">Suggested</Badge>
            <p className="label-md text-primary tabular">{insight.slot}</p>
            <p className="body-xs text-secondary">Free for you, the room and all 8 students. Nobody is told until you move it.</p>
          </div>
          <div className={s.leaveActions}>
            <Button size="sm" icon="calendar" to="/timetable">
              Open in timetable
            </Button>
            <Button size="sm" icon={null} onClick={() => setState('dismissed')}>
              Keep Friday
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
