import { useEffect, useMemo, useState } from 'react';
import { Alert02Icon, ArrowRight01Icon, Download01Icon, File02Icon } from '@hugeicons/core-free-icons';
import type { IconSvgElement } from '@hugeicons/react';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon } from '@/components/Icon';
import { Avatar, Badge, type BadgeTone } from '@/components/primitives';
import { Card, KaiInsight, StatStrip } from '@/components/composites';
import { EmptyState, PageHeader, SidePanel, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import { useKai } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { KaiLauncher } from '@/layout/KaiLauncher';
import { sampleRoster } from '@/data/markAttendance.sample';
import {
  sampleHistory as data,
  sampleNoticeStudents,
  sampleSessions,
  type CourseOverview,
  type ReportId,
  type Session,
  type SessionStatus,
} from '@/data/attendance.sample';
import { AttendanceTabs, CourseMenu, GlyphButton, KaiNoteAction, useCourse } from './shared';
import s from './AttendanceHistory.module.css';

type ToastState = { message: string; undo?: () => void } | null;

const STATUS: Record<SessionStatus, { label: string; tone: BadgeTone }> = {
  pending: { label: 'Pending', tone: 'warning' },
  marked: { label: 'Marked', tone: 'success' },
  edited: { label: 'Edited', tone: 'info' },
};
const RECENT = 6;
const BUTTON_W = 189;

/** 09 Attendance History (Figma 21:1753) */
export function AttendanceHistory() {
  usePageBreadcrumb('Attendance / History');
  const { course, setCourse, query } = useCourse();
  return <History key={course.id} course={course} setCourse={setCourse} query={query} />;
}

function History({ course, setCourse, query }: { course: CourseOverview; setCourse: (id: CourseOverview['id']) => void; query: string }) {
  const { ask } = useKai();
  // Session history is only sampled for Cognitive Psychology.
  const hasData = course.id === 'psy301';

  const [sessions, setSessions] = useState<Session[]>(hasData ? sampleSessions : []);
  const [sortDesc, setSortDesc] = useState(true);
  const [showAll, setShowAll] = useState(false);
  const [editing, setEditing] = useState<Session | null>(null);
  const [report, setReport] = useState<ReportId | null>(null);
  const [notices, setNotices] = useState(sampleNoticeStudents);
  const [noticesSent, setNoticesSent] = useState<string[]>([]);
  const [insightOpen, setInsightOpen] = useState(hasData);
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  useEffect(() => {
    if (!exporting) return;
    const id = setTimeout(() => {
      setExporting(false);
      setToast({ message: `Exported ${sessions.length} sessions to Excel.` });
    }, 1200);
    return () => clearTimeout(id);
  }, [exporting, sessions.length]);

  const sorted = useMemo(
    () => [...sessions].sort((a, b) => (sortDesc ? b.sortKey.localeCompare(a.sortKey) : a.sortKey.localeCompare(b.sortKey))),
    [sessions, sortDesc],
  );
  const visible = showAll ? sorted : sorted.slice(0, RECENT);
  const pendingNotices = notices.filter((n) => !noticesSent.includes(n.id));

  const saveEdit = (next: Session) => {
    const prev = sessions;
    setSessions((list) => list.map((x) => (x.id === next.id ? next : x)));
    setEditing(null);
    setToast({
      message: `Saved changes to ${next.date}. Students see the update on their portal.`,
      undo: () => {
        setSessions(prev);
        setToast(null);
      },
    });
  };

  const updateNotices = () => {
    const prev = notices;
    setNotices((n) => n.filter((x) => x.id !== data.insight.studentId));
    setInsightOpen(false);
    setToast({
      message: 'Removed Ishaan from the below-75% notice.',
      undo: () => {
        setNotices(prev);
        setInsightOpen(true);
        setToast(null);
      },
    });
  };

  const reports: { id: ReportId; icon: IconSvgElement; title: string; meta: string }[] = [
    { id: 'monthly', icon: File02Icon, title: 'Monthly summary for HoD', meta: `${data.monthly.month} · ready to share` },
    { id: 'export', icon: Download01Icon, title: 'Student-wise export', meta: `Excel · all ${sessions.length} sessions` },
    {
      id: 'notice',
      icon: Alert02Icon,
      title: 'Below 75% notice',
      meta: pendingNotices.length
        ? `${pendingNotices.length} ${pendingNotices.length === 1 ? 'student' : 'students'} · draft letters ready`
        : `All notices sent`,
    },
  ];

  return (
    <>
      <PageHeader
        title="Attendance"
        subtitle={`${course.name} · ${course.code} · ${course.students} students`}
        actions={
          <>
            <GlyphButton icon={Download01Icon} width={BUTTON_W} disabled={exporting || !sessions.length} onClick={() => setExporting(true)}>
              {exporting ? 'Preparing export…' : 'Export'}
            </GlyphButton>
            <CourseMenu value={course.id} onChange={setCourse} width={BUTTON_W} />
          </>
        }
      />

      <AttendanceTabs value="history" leaveCount={course.leaves.length} query={query} />

      <div className={s.columns}>
        <div className={s.left}>
          <Card aria-labelledby="sessions-title">
            <div className={s.cardHeader}>
              <h2 id="sessions-title" className="heading-sm text-primary">
                Sessions
              </h2>
              {sessions.length > RECENT && (
                <button type="button" className={`label-sm ${s.textButton}`} aria-expanded={showAll} onClick={() => setShowAll((v) => !v)}>
                  {showAll ? `Show recent ${RECENT}` : `${sessions.length} total`}
                </button>
              )}
            </div>

            {sessions.length === 0 ? (
              <EmptyState icon="attendance" title="No sessions recorded yet" body={`Sessions for ${course.name} appear here once you mark them.`} />
            ) : (
              <div className={s.tableWrap}>
                <table className={t.table}>
                  <caption className="visually-hidden">{course.name} attendance sessions</caption>
                  <thead>
                    <tr>
                      <th scope="col" className={s.colDate} aria-sort={sortDesc ? 'descending' : 'ascending'}>
                        <button type="button" className={s.sortButton} onClick={() => setSortDesc((v) => !v)}>
                          Date <span aria-hidden="true">{sortDesc ? '↓' : '↑'}</span>
                          <span className="visually-hidden">, {sortDesc ? 'newest first' : 'oldest first'}</span>
                        </button>
                      </th>
                      <th scope="col">Session</th>
                      <th scope="col" className={s.colNum}>
                        Present
                      </th>
                      <th scope="col" className={s.colNum}>
                        Absent
                      </th>
                      <th scope="col" className={s.colLeave}>
                        Leave
                      </th>
                      <th scope="col" className={s.colStatus}>
                        Status
                      </th>
                      <th scope="col" className={s.colAction}>
                        <span className="visually-hidden">Action</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((x) => {
                      const pending = x.status === 'pending';
                      const present = sampleRoster.length - x.absent.length - x.leave.length;
                      const na = <span className="text-tertiary">N/A</span>;
                      return (
                        <tr key={x.id}>
                          <td className={`label-md tabular ${s.colDate}`}>{x.date}</td>
                          <th scope="row" className={s.stack}>
                            <span className="label-md text-primary">{x.title}</span>
                            <span className="body-xs text-tertiary tabular">
                              {x.time} · {x.type}
                            </span>
                          </th>
                          <td className={`tabular ${s.colNum}`}>{pending ? na : present}</td>
                          <td className={`tabular ${s.colNum}`}>{pending ? na : x.absent.length}</td>
                          <td className={`tabular ${s.colLeave}`}>{pending ? na : x.leave.length}</td>
                          <td className={s.colStatus}>
                            <Badge tone={STATUS[x.status].tone}>{STATUS[x.status].label}</Badge>
                          </td>
                          <td className={s.colAction}>
                            {pending ? (
                              <Button size="sm" variant="primary" icon={null} to="/attendance/mark">
                                Mark now
                              </Button>
                            ) : (
                              <Button size="sm" icon={null} width={80} onClick={() => setEditing(x)} aria-label={`Edit ${x.date}`}>
                                Edit
                              </Button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {hasData && (
              <KaiNoteAction action={{ label: 'See options', onClick: () => ask(data.kaiNotePrompt) }}>{data.kaiNote}</KaiNoteAction>
            )}
          </Card>
        </div>

        <div className={s.right}>
          <Card aria-labelledby="reports-title">
            <h2 id="reports-title" className="heading-sm text-primary">
              Reports
            </h2>
            <ul className={s.reports}>
              {reports.map((r) => (
                <li key={r.id}>
                  <button type="button" className={s.report} onClick={() => setReport(r.id)} disabled={!hasData}>
                    <span className={s.reportIcon}>
                      <Icon name={r.icon} size={16} />
                    </span>
                    <span className={s.stack}>
                      <span className="label-md text-primary">{r.title}</span>
                      <span className="body-xs text-tertiary">{r.meta}</span>
                    </span>
                    <span className={s.chevron}>
                      <Icon name={ArrowRight01Icon} size={16} />
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            {!hasData && <p className="body-xs text-tertiary">Reports are available once sessions are marked.</p>}
          </Card>

          {insightOpen && (
            <KaiInsight
              title={data.insight.title}
              body={data.insight.body}
              source={data.insight.source}
              action={{ label: 'Update notices', onClick: updateNotices }}
              onDismiss={() => setInsightOpen(false)}
            />
          )}
        </div>
      </div>

      <EditPanel session={editing} onClose={() => setEditing(null)} onSave={saveEdit} />
      <ReportPanel
        report={report}
        onClose={() => setReport(null)}
        sessionsCount={sessions.length}
        notices={pendingNotices}
        onDone={(message, sentIds) => {
          setReport(null);
          if (sentIds) setNoticesSent((p) => [...p, ...sentIds]);
          setToast({
            message,
            undo: sentIds
              ? () => {
                  setNoticesSent((p) => p.filter((id) => !sentIds.includes(id)));
                  setToast(null);
                }
              : undefined,
          });
        }}
      />

      {toast && (
        <Toast message={toast.message} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} onClose={() => setToast(null)} />
      )}
      <KaiLauncher />
    </>
  );
}

/* ── Edit a marked session ── */
function EditPanel({ session, onClose, onSave }: { session: Session | null; onClose: () => void; onSave: (s: Session) => void }) {
  const [absent, setAbsent] = useState<string[]>([]);
  useEffect(() => {
    if (session) setAbsent(session.absent);
  }, [session]);
  if (!session) return null;

  const changed = absent.length !== session.absent.length || absent.some((id) => !session.absent.includes(id));
  const present = sampleRoster.length - absent.length - session.leave.length;
  const toggle = (id: string) => setAbsent((a) => (a.includes(id) ? a.filter((x) => x !== id) : [...a, id]));

  return (
    <SidePanel
      open
      onClose={onClose}
      title={
        <div className={s.stack}>
          <span className="heading-md text-primary">Edit {session.date}</span>
          <span className="body-xs text-tertiary">
            {session.title} · {session.time} · {session.type}
          </span>
        </div>
      }
      footer={
        <div className={s.panelFooter}>
          <p className="body-xs text-tertiary">{changed ? `${present} present · ${absent.length} absent` : 'No changes yet'}</p>
          <Button width={132} onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" icon="check" width={132} disabled={!changed} onClick={() => onSave({ ...session, absent, status: 'edited' })}>
            Save changes
          </Button>
        </div>
      }
    >
      <p className="body-sm text-secondary">Ticked means present. Approved leave is locked.</p>
      <ul className={s.roster}>
        {sampleRoster.map((st) => {
          const onLeave = session.leave.includes(st.id);
          const isPresent = !onLeave && !absent.includes(st.id);
          return (
            <li key={st.id}>
              <label className={`${s.rosterRow} ${onLeave ? s.locked : ''}`}>
                <Checkbox aria-label={`${st.name} present`} checked={isPresent} disabled={onLeave} onChange={() => toggle(st.id)} />
                <Avatar initials={st.initials} size="sm" />
                <span className={s.stack}>
                  <span className="label-md text-primary">{st.name}</span>
                  <span className="body-xs text-tertiary">{st.roll}</span>
                </span>
                <Badge tone={onLeave ? 'warning' : isPresent ? 'neutral' : 'danger'}>{onLeave ? 'On leave' : isPresent ? 'Present' : 'Absent'}</Badge>
              </label>
            </li>
          );
        })}
      </ul>
    </SidePanel>
  );
}

/* ── Report panels ── KAI prepares, the faculty downloads or sends. */
function ReportPanel({
  report,
  onClose,
  sessionsCount,
  notices,
  onDone,
}: {
  report: ReportId | null;
  onClose: () => void;
  sessionsCount: number;
  notices: { id: string; name: string; pct: string }[];
  onDone: (message: string, sentIds?: string[]) => void;
}) {
  const [reviewed, setReviewed] = useState<string[]>([]);
  useEffect(() => setReviewed([]), [report]);
  if (!report) return null;

  if (report === 'monthly')
    return (
      <SidePanel
        open
        onClose={onClose}
        title={<span className="heading-md text-primary">Monthly summary for HoD</span>}
        footer={
          <div className={s.panelFooter}>
            <p className="body-xs text-tertiary">Share it yourself. KAI does not send reports.</p>
            <Button variant="primary" icon="check" onClick={() => onDone('Monthly summary downloaded as PDF.')}>
              Download PDF
            </Button>
          </div>
        }
      >
        <StatStrip label={`${data.monthly.month} summary`} stats={data.monthly.stats} />
        <p className="body-md text-primary">{data.monthly.summary}</p>
        <p className={s.source}>
          <Icon name="sparkles" size={12} />
          <span className="body-xs">{data.monthly.source}</span>
        </p>
      </SidePanel>
    );

  if (report === 'export')
    return (
      <SidePanel
        open
        onClose={onClose}
        title={<span className="heading-md text-primary">Student-wise export</span>}
        footer={
          <div className={s.panelFooter}>
            <Button variant="primary" icon="check" onClick={() => onDone(`Exported ${sessionsCount} sessions to Excel.`)}>
              Download Excel
            </Button>
          </div>
        }
      >
        <p className="body-sm text-secondary">
          One row per student, one column per session ({sessionsCount} sessions), with term percentage and leave days. Pending
          sessions are left blank.
        </p>
      </SidePanel>
    );

  const toggle = (id: string) => setReviewed((r) => (r.includes(id) ? r.filter((x) => x !== id) : [...r, id]));
  const n = reviewed.length;
  return (
    <SidePanel
      open
      onClose={onClose}
      title={
        <div className={s.stack}>
          <span className="heading-md text-primary">Below 75% notice</span>
          <span className="body-xs text-tertiary">Draft letters by KAI · nothing is sent until you send it</span>
        </div>
      }
      footer={
        <div className={s.panelFooter}>
          <p className="body-xs text-tertiary">{n ? `${n} of ${notices.length} reviewed` : 'Tick each letter you have reviewed to send it.'}</p>
          <Button variant="primary" icon={null} disabled={!n} onClick={() => onDone(`Sent ${n} ${n === 1 ? 'notice' : 'notices'}.`, reviewed)}>
            {n ? `Send ${n} ${n === 1 ? 'notice' : 'notices'}` : 'Send notices'}
          </Button>
        </div>
      }
    >
      {notices.length === 0 ? (
        <EmptyState title="All notices sent" body="No student currently needs a below-75% notice." />
      ) : (
        <ul className={s.letters}>
          {notices.map((st) => (
            <li key={st.id} className={`${s.letter} ${reviewed.includes(st.id) ? s.letterSelected : ''}`}>
              <label className={s.letterHead}>
                <Checkbox aria-label={`Reviewed letter for ${st.name}`} checked={reviewed.includes(st.id)} onChange={() => toggle(st.id)} />
                <span className="label-md text-primary">{st.name}</span>
                <Badge tone="danger">{st.pct}</Badge>
              </label>
              <p className="body-sm text-secondary">
                Dear {st.name.split(' ')[0]}, your attendance in Cognitive Psychology is {st.pct}, below the 75% needed to sit the
                end-semester exam. Please meet me this week so we can plan how to make up the sessions.
              </p>
              <p className={s.source}>
                <Icon name="sparkles" size={12} />
                <span className="body-xs">from attendance and the eligibility policy</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </SidePanel>
  );
}
