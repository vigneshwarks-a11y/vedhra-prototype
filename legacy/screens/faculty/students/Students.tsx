import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import {
  Alert02Icon,
  ArrowDown01Icon,
  ArrowUpDownIcon,
  Copy01Icon,
  FilterHorizontalIcon,
  Mail01Icon,
  RefreshIcon,
  TaskAdd01Icon,
  UserIcon,
} from '@hugeicons/core-free-icons';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon, type IconName } from '@/components/Icon';
import { Avatar, Badge, IconButton } from '@/components/primitives';
import { Chip, DotStatus, EmptyState, SidePanel, Tabs, TextArea, Toast } from '@/components/controls';
import { useKai } from '@/layout/KaiContext';
import { KaiLauncher } from '@/layout/KaiLauncher';
import {
  lastActiveLabel,
  sampleStudents,
  sampleSummaryGeneratedAt,
  type CourseName,
  type Risk,
  type Student,
} from '@/data/students.sample';
import s from './Students.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type ViewId = 'all' | 'risk' | 'advisees' | 'missed';
const VIEWS: { id: ViewId; label: string; test: (st: Student) => boolean }[] = [
  { id: 'all', label: 'All', test: () => true },
  { id: 'risk', label: 'At risk', test: (st) => st.atRisk },
  { id: 'advisees', label: 'Advisees', test: (st) => st.advisee },
  { id: 'missed', label: 'Missed this week', test: (st) => st.missedThisWeek },
];

type SortKey = 'risk' | 'attendance' | 'name' | 'active';
const SORT_LABEL: Record<SortKey, string> = { risk: 'Risk', attendance: 'Attendance', name: 'Name', active: 'Last active' };
const SORT_ORDER: SortKey[] = ['risk', 'attendance', 'name', 'active'];
const RISK_RANK: Record<Risk, number> = { high: 0, watch: 1, late: 2, ontrack: 3 };
const RISK_STATUS: Record<Risk, { label: string; tone: 'danger' | 'warning' | 'success' }> = {
  high: { label: 'High', tone: 'danger' },
  watch: { label: 'Watch', tone: 'warning' },
  late: { label: 'Late work', tone: 'warning' },
  ontrack: { label: 'On track', tone: 'success' },
};
const COURSES: CourseName[] = ['Cognitive', 'Research Methods', 'Environmental'];
const LOW_ATTENDANCE = 75;
const SAMPLE_NOW = '10:20';

type ToastState = { message: string; undo?: () => void } | null;
type DraftState = { status: 'drafting' | 'ready'; text: string };
type Compose = { ids: string[]; text: string; drafting: boolean } | null;

const firstName = (st: Student) => st.name.split(' ')[0];

/** 11 Students (Figma 32:3118) */
export function Students() {
  const { ask } = useKai();
  const [students, setStudents] = useState<Student[]>(sampleStudents);
  const [view, setView] = useState<ViewId>('all');
  const [query, setQuery] = useState('');
  const [courses, setCourses] = useState<CourseName[]>([]);
  const [filterOpen, setFilterOpen] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: 'risk', dir: 1 });
  const [checked, setChecked] = useState<Set<string>>(() => new Set(['s1']));
  const [activeId, setActiveId] = useState<string | null>('s1');
  const [toast, setToast] = useState<ToastState>(null);
  const [compose, setCompose] = useState<Compose>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const rowRefs = useRef(new Map<string, HTMLTableRowElement>());

  /* ── Filtering and sorting ── */
  const viewCounts = useMemo(() => Object.fromEntries(VIEWS.map((v) => [v.id, students.filter(v.test).length])) as Record<ViewId, number>, [students]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    const test = VIEWS.find((v) => v.id === view)!.test;
    const list = students.filter(
      (st) => test(st) && (!courses.length || courses.includes(st.course)) && (!q || st.name.toLowerCase().includes(q) || st.roll.toLowerCase().includes(q)),
    );
    const cmp: Record<SortKey, (a: Student, b: Student) => number> = {
      risk: (a, b) => RISK_RANK[a.risk] - RISK_RANK[b.risk] || a.attendance - b.attendance,
      attendance: (a, b) => a.attendance - b.attendance,
      name: (a, b) => a.name.localeCompare(b.name),
      active: (a, b) => a.lastActiveDays - b.lastActiveDays,
    };
    return [...list].sort((a, b) => cmp[sort.key](a, b) * sort.dir);
  }, [students, view, query, courses, sort]);

  const active = students.find((st) => st.id === activeId) ?? null;

  const footer = useMemo(() => {
    const avg = rows.length ? Math.round(rows.reduce((n, st) => n + st.attendance, 0) / rows.length) : 0;
    return { avg, atRisk: rows.filter((st) => st.atRisk).length };
  }, [rows]);

  /* ── Selection ── */
  const visibleChecked = rows.filter((st) => checked.has(st.id)).length;
  const allChecked = rows.length > 0 && visibleChecked === rows.length;
  const toggleAll = () =>
    setChecked((prev) => {
      const next = new Set(prev);
      rows.forEach((st) => (allChecked ? next.delete(st.id) : next.add(st.id)));
      return next;
    });
  const toggle = (id: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const openRow = (id: string, focus = false) => {
    setActiveId(id);
    if (focus) requestAnimationFrame(() => rowRefs.current.get(id)?.focus());
  };

  const onTableKey = (e: ReactKeyboardEvent) => {
    if (e.key === 'Escape' && activeId) {
      setActiveId(null);
      return;
    }
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    if ((e.target as HTMLElement).tagName === 'INPUT') return;
    e.preventDefault();
    const i = rows.findIndex((st) => st.id === activeId);
    const next = rows[Math.max(0, Math.min(rows.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)))];
    if (next) openRow(next.id, true);
  };

  /* ── Updates to one student ── */
  const patch = (id: string, p: Partial<Student> | ((st: Student) => Partial<Student>)) =>
    setStudents((list) => list.map((st) => (st.id === id ? { ...st, ...(typeof p === 'function' ? p(st) : p) } : st)));

  /* ── Export (real CSV download of the rows shown) ── */
  const exportCsv = () => {
    const head = ['Name', 'Roll', 'Course', 'Attendance %', 'Work', 'Risk', 'Last active'];
    const lines = rows.map((st) => [st.name, st.roll, st.course, st.attendance, `${st.work.done}/${st.work.total}`, RISK_STATUS[st.risk].label, lastActiveLabel(st.lastActiveDays)].join(','));
    try {
      const url = URL.createObjectURL(new Blob([[head.join(','), ...lines].join('\n')], { type: 'text/csv' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `students-${view}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch {
      /* download unavailable */
    }
    setToast({ message: `Exported ${rows.length} ${rows.length === 1 ? 'student' : 'students'} as CSV` });
  };

  const clearAll = () => {
    setQuery('');
    setCourses([]);
    setView('all');
  };

  const sortBy = (key: SortKey) => setSort((cur) => (cur.key === key ? { key, dir: cur.dir === 1 ? -1 : 1 } : { key, dir: 1 }));
  const cycleSort = () => setSort((cur) => ({ key: SORT_ORDER[(SORT_ORDER.indexOf(cur.key) + 1) % SORT_ORDER.length], dir: 1 }));
  const ariaSort = (key: SortKey) => (sort.key === key ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined);

  const checkedIds = students.filter((st) => checked.has(st.id)).map((st) => st.id);

  return (
    <div className={s.workspace}>
      <div className={s.listArea}>
        <header className={s.header}>
          <h1 className={cx('heading-xl', s.title)}>
            <span className="text-primary">Students</span> <span className="text-tertiary tabular">{students.length}</span>
          </h1>
          <Button icon="arrow-right" onClick={exportCsv} disabled={!rows.length}>
            Export
          </Button>
          <Button
            variant="primary"
            icon="message"
            disabled={!checkedIds.length}
            title={checkedIds.length ? undefined : 'Select students to message them'}
            onClick={() => setCompose({ ids: checkedIds, text: '', drafting: false })}
          >
            Message selected
          </Button>
        </header>

        <div className={s.toolbar}>
          <div className={s.views} role="tablist" aria-label="Saved views">
            {VIEWS.map((v) => (
              <button
                key={v.id}
                type="button"
                role="tab"
                aria-selected={view === v.id}
                className={cx('label-md', s.view, view === v.id && s.viewActive)}
                onClick={() => setView(v.id)}
              >
                {v.label} <span className="text-tertiary tabular">{viewCounts[v.id]}</span>
              </button>
            ))}
          </div>
          <div className={s.tools}>
            <div className={s.filterWrap}>
              <button type="button" className={cx('label-sm', s.toolButton, courses.length > 0 && s.toolButtonOn)} aria-expanded={filterOpen} onClick={() => setFilterOpen((o) => !o)}>
                <Icon name={FilterHorizontalIcon} size={16} />
                Filter{courses.length > 0 && <span className="tabular"> · {courses.length}</span>}
              </button>
              {filterOpen && (
                <FilterPopover
                  value={courses}
                  onChange={setCourses}
                  onClose={() => setFilterOpen(false)}
                />
              )}
            </div>
            <button type="button" className={cx('label-sm', s.toolButton)} onClick={cycleSort} aria-label={`Sort: ${SORT_LABEL[sort.key]}. Change sort`}>
              <Icon name={ArrowUpDownIcon} size={16} />
              Sort: {SORT_LABEL[sort.key]}
            </button>
            <label className={s.search}>
              <Icon name="search" size={14} />
              <input
                type="search"
                className="body-sm"
                placeholder="Search students"
                aria-label="Search students"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </label>
          </div>
        </div>

        <div className={s.tableCard}>
          <div className={s.tableScroll} onKeyDown={onTableKey}>
            <table className={s.table}>
              <caption className="visually-hidden">Students. Select a row to see details. Use up and down arrows to move between students.</caption>
              <thead>
                <tr>
                  <th scope="col" className={s.colSelect}>
                    <Checkbox
                      aria-label={allChecked ? 'Clear selection' : 'Select all shown students'}
                      checked={allChecked}
                      indeterminate={visibleChecked > 0 && !allChecked}
                      disabled={!rows.length}
                      onChange={toggleAll}
                    />
                  </th>
                  <SortHeader label="Student" k="name" sort={ariaSort('name')} onSort={sortBy} />
                  <th scope="col" className={s.colCourse}>
                    Course
                  </th>
                  <SortHeader label="Attendance" k="attendance" sort={ariaSort('attendance')} onSort={sortBy} className={s.colAttendance} />
                  <th scope="col" className={s.colWork}>
                    Work
                  </th>
                  <SortHeader label="Risk" k="risk" sort={ariaSort('risk')} onSort={sortBy} className={s.colRisk} />
                  <SortHeader label="Last active" k="active" sort={ariaSort('active')} onSort={sortBy} className={s.colActive} />
                </tr>
              </thead>
              <tbody>
                {rows.map((st, i) => {
                  const isActive = st.id === activeId;
                  const focusable = isActive || (!rows.some((r) => r.id === activeId) && i === 0);
                  const risk = RISK_STATUS[st.risk];
                  return (
                    <tr
                      key={st.id}
                      ref={(el) => {
                        if (el) rowRefs.current.set(st.id, el);
                        else rowRefs.current.delete(st.id);
                      }}
                      className={cx(s.row, isActive && s.rowActive)}
                      tabIndex={focusable ? 0 : -1}
                      aria-selected={isActive}
                      onClick={() => openRow(st.id)}
                      onKeyDown={(e) => {
                        if ((e.key === 'Enter' || e.key === ' ') && e.target === e.currentTarget) {
                          e.preventDefault();
                          openRow(st.id);
                        }
                      }}
                    >
                      <td className={s.colSelect} onClick={(e) => e.stopPropagation()}>
                        <Checkbox aria-label={`Select ${st.name}`} checked={checked.has(st.id)} onChange={() => toggle(st.id)} />
                      </td>
                      <th scope="row">
                        <span className={s.who}>
                          <Avatar initials={st.initials} size="sm" />
                          <span className="label-md text-primary">{st.name}</span>
                          {st.atRisk && st.risk !== 'high' && <span className="visually-hidden">, at risk</span>}
                        </span>
                      </th>
                      <td className={s.colCourse}>{st.course}</td>
                      <td className={cx(s.colAttendance, 'tabular', st.attendance < LOW_ATTENDANCE && s.low)}>
                        {st.attendance}%{st.attendance < LOW_ATTENDANCE && <span className="visually-hidden"> (below {LOW_ATTENDANCE}%)</span>}
                      </td>
                      <td className={cx(s.colWork, 'tabular')}>
                        {st.work.done}/{st.work.total}
                      </td>
                      <td className={s.colRisk}>
                        <DotStatus tone={risk.tone}>{risk.label}</DotStatus>
                      </td>
                      <td className={s.colActive}>{lastActiveLabel(st.lastActiveDays)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!rows.length && (
              <EmptyState
                icon="search"
                title="No students match"
                body={query ? `Nothing matches “${query}” in this view.` : 'No students in this view with these filters.'}
                action={
                  <Button size="sm" icon={null} onClick={clearAll}>
                    Clear search and filters
                  </Button>
                }
              />
            )}
          </div>
          <div className={s.tableFooter}>
            <span className="body-xs text-secondary tabular">
              {rows.length} of {students.length} students · {checked.size} selected
              {!checked.size && ' · select students to message them'}
            </span>
            {rows.length > 0 && (
              <span className="body-xs text-tertiary tabular">
                Avg attendance {footer.avg}% · {footer.atRisk} at risk
              </span>
            )}
          </div>
        </div>
      </div>

      {active && (
        <DetailPanel
          key={active.id}
          st={active}
          onClose={() => {
            setActiveId(null);
          }}
          onAsk={() => ask(`Why is ${active.name}’s attendance where it is, and what should I do next?`)}
          onMessage={() => setCompose({ ids: [active.id], text: '', drafting: false })}
          patch={(p) => patch(active.id, p)}
          toast={setToast}
        />
      )}

      {compose && (
        <ComposePanel
          compose={compose}
          students={students}
          onChange={setCompose}
          onClose={() => setCompose(null)}
          onSend={() => {
            const n = compose.ids.length;
            const who = n === 1 ? firstName(students.find((st) => st.id === compose.ids[0])!) : `${n} students`;
            setCompose(null);
            setToast({ message: `Message sent to ${who}`, undo: () => setToast({ message: 'Message recalled before delivery' }) });
          }}
        />
      )}

      <KaiLauncher />
      {toast && (
        <Toast
          message={toast.message}
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => {
                    const u = toast.undo;
                    setToast(null);
                    u?.();
                  },
                }
              : undefined
          }
          onClose={closeToast}
        />
      )}
    </div>
  );
}

function SortHeader({
  label,
  k,
  sort,
  onSort,
  className,
}: {
  label: string;
  k: SortKey;
  sort: 'ascending' | 'descending' | undefined;
  onSort: (k: SortKey) => void;
  className?: string;
}) {
  return (
    <th scope="col" className={className} aria-sort={sort}>
      <button type="button" className={s.sortButton} onClick={() => onSort(k)}>
        {label}
        {sort && (
          <span className={cx(s.sortIcon, sort === 'descending' && s.sortIconUp)}>
            <Icon name={ArrowDown01Icon} size={12} />
          </span>
        )}
      </button>
    </th>
  );
}

function FilterPopover({ value, onChange, onClose }: { value: CourseName[]; onChange: (v: CourseName[]) => void; onClose: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.parentElement?.contains(e.target as Node)) onClose();
    };
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    ref.current?.querySelector('button')?.focus();
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [onClose]);
  return (
    <div ref={ref} className={s.popover} role="dialog" aria-label="Filter students">
      <p className="caption-overline text-tertiary">Course</p>
      <div className={s.chips}>
        {COURSES.map((c) => (
          <Chip key={c} selected={value.includes(c)} onClick={() => onChange(value.includes(c) ? value.filter((x) => x !== c) : [...value, c])}>
            {c}
          </Chip>
        ))}
      </div>
      <div className={s.popoverActions}>
        <Button size="sm" icon={null} onClick={() => onChange([])} disabled={!value.length}>
          Clear filter
        </Button>
        <Button size="sm" icon={null} onClick={onClose}>
          Done
        </Button>
      </div>
    </div>
  );
}

/* ── Docked detail panel: full height, left border, 400 wide ── */
type PanelTab = 'overview' | 'timeline' | 'notes';

function DetailPanel({
  st,
  onClose,
  onAsk,
  onMessage,
  patch,
  toast,
}: {
  st: Student;
  onClose: () => void;
  onAsk: () => void;
  onMessage: () => void;
  patch: (p: Partial<Student> | ((st: Student) => Partial<Student>)) => void;
  toast: (t: ToastState) => void;
}) {
  const [tab, setTab] = useState<PanelTab>('overview');
  const [generatedAt, setGeneratedAt] = useState(sampleSummaryGeneratedAt);
  const [regenerating, setRegenerating] = useState(false);
  const [copied, setCopied] = useState(false);
  const [openSections, setOpenSections] = useState({ academics: true, activity: true });
  const [flagged, setFlagged] = useState(false);
  const [meeting, setMeeting] = useState<string | null>(null);
  const [draft, setDraft] = useState<DraftState | null>(null);
  const [noteText, setNoteText] = useState('');
  const timers = useRef<number[]>([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => timers.current.push(window.setTimeout(fn, ms));

  const name = firstName(st);
  const attendanceTone = st.attendance < LOW_ATTENDANCE ? s.valueDanger : st.attendance < 85 ? s.valueWarning : s.valueSuccess;
  const onTimeTone = st.onTime === st.work.total ? s.valueSuccess : st.onTime / st.work.total >= 0.6 ? s.valueWarning : s.valueDanger;
  const quizTone = st.quizAvg >= 8 ? s.valueSuccess : st.quizAvg >= 7 ? s.valuePrimary : s.valueWarning;

  const regenerate = () => {
    setRegenerating(true);
    later(() => {
      setRegenerating(false);
      setGeneratedAt(SAMPLE_NOW);
    }, 1200);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(st.summary);
    } catch {
      /* clipboard unavailable */
    }
    setCopied(true);
    later(() => setCopied(false), 1600);
  };

  const draftCheckIn = () => {
    setTab('overview');
    setDraft({ status: 'drafting', text: '' });
    later(
      () =>
        setDraft({
          status: 'ready',
          text: `Hi ${name}, I noticed you have missed a few ${st.course === 'Cognitive' ? 'Cognitive Psychology' : st.course} sessions recently. Your quiz work is strong, so I want to make sure nothing is getting in the way. Could we talk for 10 minutes this week?`,
        }),
      1400,
    );
  };

  const sendCheckIn = () => {
    setDraft(null);
    patch((cur) => ({ activity: [{ id: `sent-${Date.now()}`, text: 'You sent a check-in message', date: 'Tue 24 Nov', tone: 'neutral' }, ...cur.activity] }));
    toast({
      message: `Check-in sent to ${name}`,
      undo: () => patch((cur) => ({ activity: cur.activity.filter((a) => !a.id.startsWith('sent-')) })),
    });
  };

  const bookMeeting = () => {
    setMeeting('Thu 26 Nov, 15:00');
    toast({ message: `Meeting with ${name} booked for Thu 26 Nov at 15:00`, undo: () => setMeeting(null) });
  };

  const toggleFlag = () => {
    const next = !flagged;
    setFlagged(next);
    toast({ message: next ? `${name} flagged for follow-up` : `Flag removed from ${name}`, undo: () => setFlagged(!next) });
  };

  const addNote = () => {
    const text = noteText.trim();
    if (!text) return;
    patch((cur) => ({ notes: [{ id: `n-${Date.now()}`, text, date: '24 Nov' }, ...cur.notes] }));
    setNoteText('');
  };

  const quick: { label: string; icon: IconName | typeof Mail01Icon; onClick?: () => void; href?: string; pressed?: boolean }[] = [
    { label: 'Message', icon: 'message', onClick: onMessage },
    { label: 'Email', icon: Mail01Icon, href: `mailto:${st.email}` },
    { label: meeting ? 'Booked' : 'Meeting', icon: 'calendar', onClick: meeting ? undefined : bookMeeting },
    {
      label: 'Note',
      icon: 'edit',
      onClick: () => {
        setTab('notes');
        requestAnimationFrame(() => document.getElementById('student-note')?.focus());
      },
    },
    { label: flagged ? 'Flagged' : 'Flag', icon: Alert02Icon, onClick: toggleFlag, pressed: flagged },
  ];

  return (
    <aside className={s.panel} aria-label={`Student details: ${st.name}`}>
      <div className={s.panelHeader}>
        <IconButton icon="close" aria-label="Close student details" onClick={onClose} />
        <span className="label-md text-secondary">Student</span>
        <span className={s.flex1} />
        <Button size="sm" icon="arrow-right" disabled title="Full profiles are not built yet">
          Open profile
        </Button>
      </div>

      <div className={s.panelBody}>
        <div className={s.identity}>
          <Avatar initials={st.initials} size="lg" />
          <div className={s.identityText}>
            <p className="heading-md text-primary">
              {st.name} {flagged && <Badge tone="warning">Flagged</Badge>}
            </p>
            <p className="body-xs text-tertiary">
              {st.roll} · {st.programme} · Sem {st.sem}
            </p>
          </div>
        </div>

        <div className={s.quick}>
          {quick.map((q) => {
            const inner = (
              <>
                <span className={cx(s.quickCircle, q.pressed && s.quickCirclePressed)}>
                  <Icon name={q.icon} size={16} />
                </span>
                <span className="label-sm">{q.label}</span>
              </>
            );
            return q.href ? (
              <a key={q.label} href={q.href} className={s.quickAction}>
                {inner}
              </a>
            ) : (
              <button
                key={q.label}
                type="button"
                className={s.quickAction}
                onClick={q.onClick}
                disabled={!q.onClick}
                aria-pressed={q.pressed}
              >
                {inner}
              </button>
            );
          })}
        </div>

        <Tabs<PanelTab>
          label="Student sections"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'overview', label: 'Overview' },
            { id: 'timeline', label: 'Timeline' },
            { id: 'notes', label: 'Notes', count: st.notes.length },
          ]}
        />

        {tab === 'overview' && (
          <>
            {draft && (
              <section className={s.kaiBox} aria-label="Check-in draft" aria-busy={draft.status === 'drafting'}>
                <div className={s.kaiHead}>
                  <Icon name="sparkles" size={14} />
                  <span className="label-md">Check-in draft</span>
                  <span className="body-xs text-tertiary">{draft.status === 'drafting' ? 'Drafting…' : 'from attendance and submissions'}</span>
                </div>
                {draft.status === 'drafting' ? (
                  <div className={s.skeleton} aria-hidden="true">
                    <span />
                    <span />
                    <span />
                  </div>
                ) : (
                  <>
                    <TextArea aria-label={`Check-in message to ${name}`} rows={5} value={draft.text} onChange={(e) => setDraft({ status: 'ready', text: e.target.value })} />
                    <p className="body-xs text-tertiary">Nothing is sent until you choose Send.</p>
                    <div className={s.rowActions}>
                      <Button size="sm" icon="message" onClick={sendCheckIn} disabled={!draft.text.trim()}>
                        Send to {name}
                      </Button>
                      <Button size="sm" icon={null} onClick={() => setDraft(null)}>
                        Discard
                      </Button>
                    </div>
                  </>
                )}
              </section>
            )}

            <section className={s.kaiBox} aria-label="KAI summary" aria-busy={regenerating}>
              <div className={s.kaiHead}>
                <Icon name="sparkles" size={14} />
                <span className="label-md">KAI summary</span>
                <span className={s.flex1} />
                <span className="body-xs text-tertiary" aria-live="polite">
                  {regenerating ? 'Generating…' : copied ? 'Copied' : `Generated ${generatedAt}`}
                </span>
                <button type="button" className={s.miniIcon} aria-label="Regenerate summary" onClick={regenerate} disabled={regenerating}>
                  <Icon name={RefreshIcon} size={14} />
                </button>
                <button type="button" className={s.miniIcon} aria-label="Copy summary" onClick={copy}>
                  <Icon name={Copy01Icon} size={14} />
                </button>
              </div>
              <p className={cx('body-sm text-primary', regenerating && s.fading)}>{st.summary}</p>
              <p className="body-xs text-tertiary">Source: {st.summarySource}</p>
              <button type="button" className={cx('label-sm', s.askChip)} onClick={onAsk}>
                <Icon name="sparkles" size={12} />
                Ask about {name}
              </button>
            </section>

            <Section title="Academics" open={openSections.academics} onToggle={() => setOpenSections((o) => ({ ...o, academics: !o.academics }))}>
              <Field icon="check" label="Attendance" valueClass={attendanceTone}>
                {st.attendance}%{st.attendance < st.attendanceStart ? `, down from ${st.attendanceStart}%` : ''}
              </Field>
              <Field icon={TaskAdd01Icon} label="Submissions" valueClass={onTimeTone}>
                {st.onTime} of {st.work.total} on time
              </Field>
              <Field icon="book" label="Quiz average" valueClass={quizTone}>
                {st.quizAvg.toFixed(1)} of 10
              </Field>
              <Field icon={UserIcon} label="Advisor" valueClass={s.valuePrimary}>
                {st.advisee ? `You · ${meeting ? `meeting ${meeting}` : 'no meeting set'}` : 'Dr Rahul Menon'}
              </Field>
            </Section>

            <Section title="Recent activity" open={openSections.activity} onToggle={() => setOpenSections((o) => ({ ...o, activity: !o.activity }))}>
              <ActivityList items={st.activity.slice(0, 2)} />
            </Section>
          </>
        )}

        {tab === 'timeline' && <ActivityList items={st.activity} />}

        {tab === 'notes' && (
          <div className={s.notes}>
            <TextArea id="student-note" aria-label={`Add a private note about ${name}`} placeholder={`Add a private note about ${name}`} rows={3} value={noteText} onChange={(e) => setNoteText(e.target.value)} />
            <div className={s.rowActions}>
              <Button size="sm" icon="plus" onClick={addNote} disabled={!noteText.trim()}>
                Add note
              </Button>
              <span className="body-xs text-tertiary">Only you and the department see notes.</span>
            </div>
            {st.notes.length ? (
              <ul className={s.noteList}>
                {st.notes.map((n) => (
                  <li key={n.id} className={s.note}>
                    <p className="body-sm text-primary">{n.text}</p>
                    <p className="body-xs text-tertiary">{n.date}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon="edit" title="No notes yet" body={`Notes you add about ${name} appear here.`} />
            )}
          </div>
        )}
      </div>

      <div className={s.panelFooter}>
        <Button variant="ai" onClick={draftCheckIn} disabled={draft?.status === 'drafting'} className={s.grow}>
          {draft?.status === 'drafting' ? 'Drafting…' : 'Draft check-in'}
        </Button>
        <Button icon={meeting ? 'check' : 'calendar'} onClick={bookMeeting} disabled={!!meeting} className={s.grow} title={meeting ? `Booked for ${meeting}` : undefined}>
          {meeting ? 'Meeting booked' : 'Book meeting'}
        </Button>
      </div>
    </aside>
  );
}

function Section({ title, open, onToggle, children }: { title: string; open: boolean; onToggle: () => void; children: React.ReactNode }) {
  return (
    <section className={s.section}>
      <button type="button" className={s.sectionHead} aria-expanded={open} onClick={onToggle}>
        <span className="label-md text-primary">{title}</span>
        <span className={cx(s.chevron, !open && s.chevronClosed)}>
          <Icon name={ArrowDown01Icon} size={14} />
        </span>
      </button>
      {open && <div className={s.sectionBody}>{children}</div>}
    </section>
  );
}

function Field({ icon, label, valueClass, children }: { icon: IconName | typeof Mail01Icon; label: string; valueClass: string; children: React.ReactNode }) {
  return (
    <div className={s.field}>
      <span className={s.fieldIcon}>
        <Icon name={icon} size={14} />
      </span>
      <span className={cx('body-sm text-secondary', s.fieldLabel)}>{label}</span>
      <span className={cx('label-md tabular', valueClass)}>{children}</span>
    </div>
  );
}

function ActivityList({ items }: { items: Student['activity'] }) {
  if (!items.length) return <EmptyState icon="calendar" title="No activity yet" />;
  return (
    <ul className={s.activity}>
      {items.map((a) => (
        <li key={a.id} className={s.activityItem}>
          <span className={cx(s.activityDot, s[`dot_${a.tone}`])} aria-hidden="true" />
          <span className={s.activityText}>
            <span className="body-sm text-primary">{a.text}</span>
            <span className="body-xs text-tertiary">{a.date}</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/* ── Compose message (human writes or edits; KAI can draft; nothing sends without Send) ── */
function ComposePanel({
  compose,
  students,
  onChange,
  onClose,
  onSend,
}: {
  compose: NonNullable<Compose>;
  students: Student[];
  onChange: (c: Compose) => void;
  onClose: () => void;
  onSend: () => void;
}) {
  const recipients = students.filter((st) => compose.ids.includes(st.id));
  const n = recipients.length;
  const timer = useRef<number>();
  useEffect(() => () => clearTimeout(timer.current), []);
  const draftWithKai = () => {
    onChange({ ...compose, drafting: true });
    timer.current = window.setTimeout(
      () =>
        onChange({
          ...compose,
          drafting: false,
          text:
            n === 1
              ? `Hi ${firstName(recipients[0])}, checking in after this week’s sessions. Is there anything I can help with before the next quiz?`
              : 'Hi all, a quick check-in after this week’s sessions. If anything is getting in the way of attending or submitting on time, reply here and we can talk.',
        }),
      1200,
    );
  };
  return (
    <SidePanel
      open
      onClose={onClose}
      title={<span className="heading-md text-primary">{n === 1 ? `Message ${firstName(recipients[0])}` : `Message ${n} students`}</span>}
      footer={
        <div className={s.rowActions}>
          <Button variant="primary" icon="message" onClick={onSend} disabled={!compose.text.trim() || compose.drafting}>
            {n === 1 ? `Send to ${firstName(recipients[0])}` : `Send to ${n} students`}
          </Button>
          <Button icon={null} onClick={onClose}>
            Cancel
          </Button>
        </div>
      }
    >
      <div className={s.compose}>
        <p className="caption-overline text-tertiary">To</p>
        <div className={s.chips}>
          {recipients.map((st) => (
            <span key={st.id} className={cx('label-sm', s.recipient)}>
              <Avatar initials={st.initials} size="sm" />
              {st.name}
            </span>
          ))}
        </div>
        <TextArea aria-label="Message" rows={8} placeholder="Write a message" value={compose.text} onChange={(e) => onChange({ ...compose, text: e.target.value })} />
        <div className={s.rowActions}>
          <Button variant="ai" size="sm" onClick={draftWithKai} disabled={compose.drafting}>
            {compose.drafting ? 'Drafting…' : 'Draft with KAI'}
          </Button>
          <span className="body-xs text-tertiary">
            {compose.text && !compose.drafting ? 'Review before sending. KAI never sends on its own.' : 'KAI drafts from attendance and submissions.'}
          </span>
        </div>
        {!compose.text.trim() && <p className="body-xs text-tertiary">Write or draft a message to enable Send.</p>}
      </div>
    </SidePanel>
  );
}
