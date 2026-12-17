import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Avatar, Badge, Progress, type ProgressTone } from '@/components/primitives';
import { Card, CardHeader, KaiInsight, StatStrip } from '@/components/composites';
import { Chip, EmptyState, PromptChips, SidePanel, TextArea, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKai } from '@/layout/KaiContext';
import { KaiLauncher } from '@/layout/KaiLauncher';
import {
  sampleAssessments,
  sampleCourse,
  sampleDoubts,
  sampleHealth,
  sampleNudge,
  sampleOverviewPrompts,
  sampleOverviewStats,
  sampleRoster,
  sampleWeekly,
  type RosterRow,
} from '@/data/courseOverview.sample';
import { CourseHeader, MessagePanel } from './CourseShell';
import { cx, nowHHMM, Spinner, type CourseTab } from './ui';
import s from './CourseOverview.module.css';

type ToastState = { message: string; undo?: () => void } | null;

const TABS: CourseTab[] = ['overview', 'students', 'assessments', 'doubts'];

/** 06 Course Overview (Figma 20:1157) */
export function CourseOverview() {
  usePageBreadcrumb(sampleCourse.crumb);
  const { ask } = useKai();
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab') as CourseTab | null;
  const tab: CourseTab = raw && TABS.includes(raw) ? raw : 'overview';
  const setTab = (next: CourseTab) => setParams(next === 'overview' ? {} : { tab: next });

  const [messageOpen, setMessageOpen] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  return (
    <>
      <CourseHeader
        tab={tab}
        onTab={setTab}
        actions={
          <>
            <Button icon="message" onClick={() => setMessageOpen(true)}>
              Message students
            </Button>
            <Button variant="primary" icon="attendance" to="/attendance/mark">
              Mark attendance
            </Button>
          </>
        }
        below={
          <div className={s.prompts}>
            <span className="caption-overline text-tertiary">Ask KAI</span>
            <PromptChips prompts={sampleOverviewPrompts} onPick={ask} />
          </div>
        }
      />

      {tab === 'overview' && <OverviewTab onToast={setToast} />}
      {tab === 'students' && <StudentsTab onToast={setToast} />}
      {tab === 'assessments' && <AssessmentsTab />}
      {tab === 'doubts' && <DoubtsTab />}

      <MessagePanel open={messageOpen} onClose={() => setMessageOpen(false)} onSent={(m) => setToast({ message: m })} />
      {toast && (
        <Toast
          message={toast.message}
          action={toast.undo ? { label: 'Undo', onClick: () => { toast.undo?.(); setToast(null); } } : undefined}
          onClose={() => setToast(null)}
        />
      )}
      <KaiLauncher />
    </>
  );
}

/* ── Overview tab ── */
function OverviewTab({ onToast }: { onToast: (t: ToastState) => void }) {
  const [nudge, setNudge] = useState<'open' | 'dismissed' | 'sent'>('open');
  const [sentAt, setSentAt] = useState('');
  const [panelOpen, setPanelOpen] = useState(false);

  return (
    <>
      <StatStrip stats={sampleOverviewStats} label="Course at a glance" />
      <div className={s.columns}>
        <div className={s.left}>
          <Card aria-labelledby="roster-title">
            <Roster titleId="roster-title" onToast={onToast} />
          </Card>
        </div>
        <div className={s.right}>
          <Card aria-labelledby="weekly-title">
            <CardHeader id="weekly-title" title="Weekly schedule" link={{ label: 'Timetable', to: '/timetable' }} />
            <ul className={s.weekly}>
              {sampleWeekly.map((w) => (
                <li key={w.day} className={s.weeklyRow}>
                  <span className="label-md text-primary">{w.day}</span>
                  <div className={s.weeklyText}>
                    <span className="label-md text-primary tabular">{w.time}</span>
                    <span className="body-xs text-tertiary">{w.meta}</span>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          {nudge === 'open' && (
            <KaiInsight
              title={sampleNudge.title}
              body={sampleNudge.body}
              source={sampleNudge.source}
              action={{ label: 'Draft check-in', onClick: () => setPanelOpen(true) }}
              onDismiss={() => {
                setNudge('dismissed');
                onToast({ message: 'Suggestion hidden', undo: () => setNudge('open') });
              }}
            />
          )}
          {nudge === 'sent' && (
            <Card className={s.sentCard}>
              <span className={s.sentIcon}>
                <Icon name="check" size={16} />
              </span>
              <div>
                <p className="label-md text-primary">Check-in sent to Aarav</p>
                <p className="body-xs text-tertiary">Today · {sentAt} · private message</p>
              </div>
            </Card>
          )}

          <Card aria-labelledby="health-title">
            <CardHeader id="health-title" title="Course health" />
            <dl className={s.health}>
              {sampleHealth.map((h) => (
                <div key={h.label} className={s.healthRow}>
                  <dt className="body-sm text-secondary">{h.label}</dt>
                  <dd className="label-md text-primary tabular">{h.value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
      </div>

      <CheckInPanel
        open={panelOpen}
        onClose={() => setPanelOpen(false)}
        onSend={() => {
          setPanelOpen(false);
          setNudge('sent');
          setSentAt(nowHHMM());
          onToast({ message: 'Check-in sent to Aarav Mehta' });
        }}
      />
    </>
  );
}

function CheckInPanel({ open, onClose, onSend }: { open: boolean; onClose: () => void; onSend: () => void }) {
  const [text, setText] = useState('');
  const [ready, setReady] = useState(false);

  // KAI "working" step the first time the panel opens.
  useEffect(() => {
    if (!open || ready) return;
    const timer = setTimeout(() => {
      setText(sampleNudge.draft);
      setReady(true);
    }, 1100);
    return () => clearTimeout(timer);
  }, [open, ready]);

  return (
    <SidePanel
      open={open}
      onClose={onClose}
      title={
        <div className={s.panelTitle}>
          <span className="heading-md text-primary">Check-in for Aarav Mehta</span>
          <span className="body-xs text-tertiary">PSY23-014 · private message</span>
        </div>
      }
      footer={
        <div className={s.panelFooter}>
          <span className="body-xs text-tertiary">{ready && text.trim() ? 'Only Aarav sees this message.' : 'The draft needs text before it can be sent.'}</span>
          <Button variant="primary" icon="message" disabled={!ready || !text.trim()} onClick={onSend}>
            Send to Aarav
          </Button>
        </div>
      }
    >
      {!ready ? (
        <div className={s.working} role="status">
          <Spinner />
          <span className="body-sm text-secondary">KAI is drafting from attendance and quiz scores</span>
        </div>
      ) : (
        <div className={s.panelBody}>
          <TextArea aria-label="Check-in message" rows={8} value={text} onChange={(e) => setText(e.target.value)} />
          <p className={s.source}>
            <Icon name="sparkles" size={12} />
            <span className="body-xs">{sampleNudge.draftSource}. Edit anything before sending.</span>
          </p>
        </div>
      )}
    </SidePanel>
  );
}

/* ── Roster (Overview + Students tab) ── */
type SortKey = 'name' | 'attendance' | 'submitted' | 'status';

const attendanceTone = (p: number): ProgressTone => (p < 75 ? 'danger' : p < 85 ? 'warning' : 'neutral');

function Roster({ titleId, onToast, filterable }: { titleId: string; onToast: (t: ToastState) => void; filterable?: boolean }) {
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 } | null>(null);
  const [filter, setFilter] = useState<'all' | 'risk' | 'watch' | 'ok'>('all');
  const [selected, setSelected] = useState<string | null>(null);

  const match = (r: RosterRow) =>
    filter === 'all' ? true : filter === 'risk' ? r.attendance < 75 : filter === 'ok' ? r.status.tone === 'success' : r.status.tone === 'warning';

  const rows = useMemo(() => {
    const list = sampleRoster.filter(match);
    if (!sort) return list;
    const val = (r: RosterRow) => (sort.key === 'name' ? r.name : sort.key === 'status' ? r.status.rank : sort.key === 'attendance' ? r.attendance : r.submitted);
    return [...list].sort((a, b) => {
      const x = val(a);
      const y = val(b);
      return (typeof x === 'string' ? x.localeCompare(y as string) : x - (y as number)) * sort.dir;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sort, filter]);

  const toggleSort = (key: SortKey) =>
    setSort((cur) => (cur?.key === key ? (cur.dir === 1 ? { key, dir: -1 } : null) : { key, dir: 1 }));

  const exportCsv = () => {
    const lines = [
      'Name,Roll,Attendance %,Submissions,Status',
      ...rows.map((r) => `${r.name},${r.roll},${r.attendance},${r.submitted} of ${r.submissionsTotal},${r.status.label}`),
    ];
    try {
      const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'PSY-301-roster.csv';
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      /* download not available in this environment */
    }
    onToast({ message: `Roster exported · ${rows.length} students` });
  };

  const th = (key: SortKey, label: string, className?: string) => {
    const active = sort?.key === key;
    return (
      <th scope="col" className={className} aria-sort={active ? (sort!.dir === 1 ? 'ascending' : 'descending') : 'none'}>
        <button type="button" className={s.sortButton} onClick={() => toggleSort(key)}>
          {label}
          <span className={cx(s.sortMark, active && s.sortMarkOn)} aria-hidden="true">
            {active ? (sort!.dir === 1 ? '↑' : '↓') : '↕'}
          </span>
        </button>
      </th>
    );
  };

  const counts = {
    all: sampleRoster.length,
    risk: sampleRoster.filter((r) => r.attendance < 75).length,
    watch: sampleRoster.filter((r) => r.status.tone === 'warning').length,
    ok: sampleRoster.filter((r) => r.status.tone === 'success').length,
  };

  return (
    <>
      <div className={s.rosterHead}>
        <h2 id={titleId} className="heading-sm text-primary">
          Roster
        </h2>
        <button type="button" className={cx('label-sm', s.textLink)} onClick={exportCsv}>
          Export
        </button>
      </div>
      {filterable && (
        <div className={s.filters} role="group" aria-label="Filter students">
          <Chip selected={filter === 'all'} onClick={() => setFilter('all')}>{`All · ${counts.all}`}</Chip>
          <Chip selected={filter === 'risk'} onClick={() => setFilter('risk')}>{`Below 75% · ${counts.risk}`}</Chip>
          <Chip selected={filter === 'watch'} onClick={() => setFilter('watch')}>{`Watch or late · ${counts.watch}`}</Chip>
          <Chip selected={filter === 'ok'} onClick={() => setFilter('ok')}>{`On track · ${counts.ok}`}</Chip>
        </div>
      )}
      <div className={s.tableWrap}>
        <table className={t.table}>
          <thead>
            <tr>
              {th('name', 'Student')}
              {th('attendance', 'Attendance', s.colAttendance)}
              {th('submitted', 'Submissions', s.colSubs)}
              {th('status', 'Status', s.colStatus)}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr
                key={r.id}
                className={cx(t.clickable, selected === r.id && t.selected)}
                onClick={() => setSelected((cur) => (cur === r.id ? null : r.id))}
                aria-selected={selected === r.id}
              >
                <td>
                  <div className={s.student}>
                    <Avatar initials={r.initials} size="sm" />
                    <div className={s.studentText}>
                      <span className="label-md text-primary">{r.name}</span>
                      <span className="body-xs text-tertiary tabular">{r.roll}</span>
                    </div>
                  </div>
                </td>
                <td>
                  <div className={s.attendance}>
                    <Progress value={r.attendance} tone={attendanceTone(r.attendance)} width={96} label={`${r.name} attendance`} />
                    <span className={cx('body-xs tabular', r.attendance < 75 ? s.danger : 'text-secondary')}>{r.attendance}%</span>
                  </div>
                </td>
                <td className="tabular">
                  {r.submitted} / {r.submissionsTotal}
                </td>
                <td>
                  <Badge tone={r.status.tone}>{r.status.label}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {selected && (
        <div className={s.selectionBar}>
          <span className="body-sm text-secondary">{sampleRoster.find((r) => r.id === selected)?.name} selected</span>
          <Link to="/students" className={cx('label-sm', s.textLink)}>
            Open in Students
          </Link>
        </div>
      )}
    </>
  );
}

function StudentsTab({ onToast }: { onToast: (t: ToastState) => void }) {
  return (
    <Card aria-labelledby="students-title">
      <Roster titleId="students-title" onToast={onToast} filterable />
    </Card>
  );
}

function AssessmentsTab() {
  return (
    <Card aria-labelledby="assess-title">
      <div className={s.rosterHead}>
        <h2 id="assess-title" className="heading-sm text-primary">
          Assessments
        </h2>
        <Button size="sm" variant="ai" to="/courses/psy-301/quiz">
          New quiz with KAI
        </Button>
      </div>
      <ul className={s.list}>
        {sampleAssessments.map((a) => (
          <li key={a.id} className={s.listRow}>
            <div className={s.listText}>
              {a.id === 'quiz3' ? (
                <Link to="/courses/psy-301/quiz" className={cx('label-md', s.rowLink)}>
                  {a.title}
                </Link>
              ) : (
                <span className="label-md text-primary">{a.title}</span>
              )}
              <span className="body-xs text-tertiary">{a.meta}</span>
            </div>
            <Badge tone={a.status.tone}>{a.status.label}</Badge>
          </li>
        ))}
      </ul>
    </Card>
  );
}

function DoubtsTab() {
  const { ask } = useKai();
  const [resolved, setResolved] = useState<string[]>([]);
  const open = sampleDoubts.filter((d) => !resolved.includes(d.id));
  return (
    <Card aria-labelledby="doubts-title">
      <div className={s.rosterHead}>
        <h2 id="doubts-title" className="heading-sm text-primary">
          Doubts this week
        </h2>
        <span className="body-xs text-tertiary">Grouped by KAI from 'Ask this course'</span>
      </div>
      {open.length === 0 ? (
        <EmptyState title="All doubts covered" body="New questions from students will show up here." />
      ) : (
        <ul className={s.list}>
          {open.map((d) => (
            <li key={d.id} className={s.listRow}>
              <div className={s.listText}>
                <span className="label-md text-primary">{d.topic}</span>
                <span className="body-xs text-tertiary">
                  {d.students} {d.students === 1 ? 'student' : 'students'} · “{d.sample}”
                </span>
              </div>
              <Button size="sm" variant="ai" onClick={() => ask(`Draft a short explanation of ${d.topic} for Cognitive Psychology`)}>
                Draft answer
              </Button>
              <Button size="sm" icon="check" onClick={() => setResolved((r) => [...r, d.id])}>
                Mark covered
              </Button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
