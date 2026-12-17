import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { EmptyState } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { courses } from '@/data/courses.sample';
import { CALENDAR_KINDS, EXTRA_DEADLINES, TEACHING_TASKS, type CalendarKind, type TaskStatus, type TeachingTask } from '@/data/teachingTasks.sample';
import { RowMenu } from '../courses/plan/sessionKai';
import { useCourseAssessments } from '../courses/workspace/assessmentStore';
import { addDays, eventsOn, iso, MONTHS_LONG, MONTHS_SHORT, parseIso, WEEKDAYS_SHORT, type LocalState } from './schedule';
import { cx } from './parts';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import s from './CalendarPanels.module.css';

/*
 * Calendar features from the KAI LMS reference "Calendar", mapped into Timetable (no separate Calendar page):
 * Calendars filter with counts, Agenda ("Everything in <month>"), the next-seven-days summary and My Teaching Tasks
 * with Reschedule with KAI. Nothing is sent: task changes stay in this browser session.
 */

export type CalendarItem = {
  id: string;
  kind: CalendarKind;
  date: string;
  time: string;
  title: string;
  meta: string;
  to?: string;
};

const ACTIVE = courses.slice(0, 4);
const codeOf = (id?: string) => courses.find((c) => c.id === id)?.code ?? '';
const fmt = (d: string) => {
  const x = parseIso(d)!;
  return `${x.getDate()} ${MONTHS_SHORT[x.getMonth()]}`;
};
const dayDiff = (a: string, b: string) => Math.round((parseIso(a)!.getTime() - parseIso(b)!.getTime()) / 86400000);
export const relDay = (d: string, today: string) => {
  const n = dayDiff(d, today);
  if (n === 0) return 'today';
  if (n === 1) return 'tomorrow';
  if (n === -1) return 'yesterday';
  return n > 0 ? `in ${n} days` : `${-n} days ago`;
};

/** Sessions, meetings, quiz and assignment deadlines, forum closes and exams for a date range. */
export function useCalendarItems(from: Date, to: Date, state: LocalState): CalendarItem[] {
  const stores = [useCourseAssessments(ACTIVE[0].id), useCourseAssessments(ACTIVE[1].id), useCourseAssessments(ACTIVE[2].id), useCourseAssessments(ACTIVE[3].id)];
  const a = iso(from);
  const b = iso(to);
  const out: CalendarItem[] = [];
  for (let d = from; iso(d) <= b; d = addDays(d, 1)) {
    for (const e of eventsOn(d, state)) {
      if (e.category === 'teaching')
        out.push({ id: e.id, kind: 'session', date: e.date, time: e.start, title: e.title, meta: `${codeOf(e.courseId)} · In-campus · ${e.place}`, to: e.courseId ? `/courses/${e.courseId}/lesson-planning` : undefined });
      else if (e.category === 'meeting') out.push({ id: e.id, kind: 'meeting', date: e.date, time: e.start, title: e.title, meta: e.place });
    }
  }
  stores.forEach((st, i) => {
    const c = ACTIVE[i];
    for (const it of st.items) {
      if (it.kind === 'quiz' && it.closes && it.closes >= a && it.closes <= b)
        out.push({ id: it.id, kind: 'quiz', date: it.closes, time: '23:59', title: `${it.label} · ${it.topic}${it.practice ? ' (ungraded)' : ''}`, meta: c.code, to: `/courses/${c.id}/quiz` });
      if (it.kind === 'assignment' && it.due.date >= a && it.due.date <= b)
        out.push({ id: it.id, kind: 'assignment', date: it.due.date, time: it.due.time, title: `${it.label} · ${it.topic}`, meta: c.code, to: `/courses/${c.id}/assignment` });
    }
  });
  for (const x of EXTRA_DEADLINES) if (x.date >= a && x.date <= b) out.push({ id: x.id, kind: x.kind, date: x.date, time: x.time, title: x.title, meta: [x.courseCode, x.place].filter(Boolean).join(' · '), to: x.to });
  return out.sort((p, q) => (p.date + p.time).localeCompare(q.date + q.time));
}

/** "2 deadlines and 4 sessions in the next seven days" */
export function useNextSevenSummary(today: Date, state: LocalState) {
  const items = useCalendarItems(addDays(today, 1), addDays(today, 7), state);
  const deadlines = items.filter((i) => i.kind === 'quiz' || i.kind === 'assignment' || i.kind === 'forum' || i.kind === 'exam').length;
  const sessions = items.filter((i) => i.kind === 'session').length;
  return `${deadlines} ${deadlines === 1 ? 'deadline' : 'deadlines'} and ${sessions} ${sessions === 1 ? 'session' : 'sessions'} in the next seven days`;
}

/* ── Calendars filter (Show all + one checkbox per kind with counts) ── */
export function CalendarsFilter({ items, shown, onChange }: { items: CalendarItem[]; shown: CalendarKind[]; onChange: (k: CalendarKind[]) => void }) {
  return (
    <Card className={s.card} aria-labelledby="cal-filter">
      <div className={s.head}>
        <h2 id="cal-filter" className="heading-sm text-primary">
          Calendars
        </h2>
        <button type="button" className={cx('label-sm', s.link)} onClick={() => onChange(CALENDAR_KINDS.map((k) => k.id))}>
          Show all
        </button>
      </div>
      <ul className={s.filters}>
        {CALENDAR_KINDS.map((k) => (
          <li key={k.id}>
            <label className={s.filterRow}>
              <input type="checkbox" checked={shown.includes(k.id)} onChange={(e) => onChange(e.target.checked ? [...shown, k.id] : shown.filter((x) => x !== k.id))} />
              <span className={cx('body-sm text-primary', s.grow)}>{k.label}</span>
              <span className="body-xs text-tertiary tabular">{items.filter((i) => i.kind === k.id).length}</span>
            </label>
          </li>
        ))}
      </ul>
    </Card>
  );
}

/* ── Agenda: Everything in <month>, upcoming first then what has passed ── */
export function AgendaList({ month, items, today }: { month: Date; items: CalendarItem[]; today: string }) {
  const upcoming = items.filter((i) => i.date >= today);
  const past = items.filter((i) => i.date < today).reverse();
  const kind = (k: CalendarKind) => CALENDAR_KINDS.find((x) => x.id === k)!;
  const row = (i: CalendarItem) => {
    const x = parseIso(i.date)!;
    const body = (
      <>
        <span className={s.rowTop}>
          <Badge tone={kind(i.kind).tone}>{kind(i.kind).label}</Badge>
          <span className="body-xs text-tertiary">{relDay(i.date, today)}</span>
        </span>
        <span className="label-md text-primary">{i.title}</span>
        <span className="body-xs text-secondary">
          {WEEKDAYS_SHORT[x.getDay()]} {fmt(i.date)} · {i.time} · {i.meta}
        </span>
      </>
    );
    return (
      <li key={i.kind + i.id + i.date} className={cx(s.agendaRow, i.date < today && s.past)}>
        {i.to ? (
          <Link to={i.to} className={s.agendaLink}>
            {body}
          </Link>
        ) : (
          <div className={s.agendaLink}>{body}</div>
        )}
      </li>
    );
  };
  return (
    <section className={s.agenda} aria-labelledby="agenda-title">
      <div className={s.agendaHead}>
        <h2 id="agenda-title" className="heading-sm text-primary">
          Everything in {MONTHS_LONG[month.getMonth()]}
        </h2>
        <p className="body-xs text-secondary">Upcoming first, then what has passed</p>
      </div>
      {items.length ? (
        <ul className={s.agendaList}>
          {upcoming.map(row)}
          {past.map(row)}
        </ul>
      ) : (
        <EmptyState icon="calendar" title="Nothing in this month" body="Turn on more calendars, or move to another month." />
      )}
    </section>
  );
}

/* ── My Teaching Tasks ── */
type TaskState = Record<string, { status: TaskStatus; due: string }>;
const STATUS: Record<TaskStatus, { label: string; tone: 'danger' | 'neutral' | 'info' | 'warning' | 'success' }> = {
  todo: { label: 'To do', tone: 'neutral' },
  progress: { label: 'In progress', tone: 'info' },
  blocked: { label: 'Blocked', tone: 'warning' },
  done: { label: 'Done', tone: 'success' },
};

/** Kept for the session so Week and Agenda show the same task state. */
let savedTasks: TaskState | null = null;

/** `wide`: full-width strip at the top of the Timetable: tasks in a grid, first row only until “Show all”. */
export function TeachingTasks({ today, onToast, wide = false, courseCode }: { today: string; onToast: (t: { message: string; undo?: () => void }) => void; wide?: boolean; courseCode?: string }) {
  const [all, setAll] = useState(false);
  const navigate = useNavigate();
  const [st, setStLocal] = useState<TaskState>(() => savedTasks ?? Object.fromEntries(TEACHING_TASKS.map((t) => [t.id, { status: 'todo' as TaskStatus, due: t.due }])));
  const setSt = (next: TaskState) => {
    savedTasks = next;
    setStLocal(next);
  };
  const [proposal, setProposal] = useState<{ id: string; from: string; to: string }[] | null>(null);
  const horizon = iso(addDays(parseIso(today)!, 21));
  const tasks = TEACHING_TASKS.filter((t) => (!courseCode || t.courseCode === courseCode) && st[t.id].due <= horizon).sort((a, b) => st[a.id].due.localeCompare(st[b.id].due));
  const isOverdue = (t: TeachingTask) => st[t.id].status !== 'done' && st[t.id].due < today;
  const overdue = tasks.filter(isOverdue);
  // Today = due today, plus anything overdue that isn't done. Everything else is “Coming up”.
  const todayList = tasks.filter((t) => st[t.id].due === today || isOverdue(t));
  const later = tasks.filter((t) => !todayList.includes(t));
  const ordered = [...todayList, ...later];

  const set = (id: string, patch: Partial<TaskState[string]>, message: string) => {
    const prev = st;
    setSt({ ...st, [id]: { ...st[id], ...patch } });
    onToast({ message, undo: () => setSt(prev) });
  };

  const propose = () => {
    // Preparation only: classes don't move. Each overdue task gets the next free day before its latest date.
    let day = today;
    setProposal(
      overdue.map((t) => {
        const to = day <= t.latest ? day : t.latest;
        day = iso(addDays(parseIso(day)!, 1));
        return { id: t.id, from: st[t.id].due, to };
      }),
    );
  };

  const renderTask = (t: TeachingTask) => {
    const cur = st[t.id];
    const badge = isOverdue(t) && cur.status !== 'blocked' ? { label: 'Overdue', tone: 'danger' as const } : STATUS[cur.status];
    return (
      <li key={t.id} className={cx(s.task, cur.status === 'done' && s.taskDone)} onClick={() => navigate(t.to)} style={{ cursor: 'pointer' }}>
        <div className={s.taskRow}>
          <div className={s.taskMain}>
            <p className="label-md text-primary">{t.title}</p>
            <p className="body-xs text-secondary">
              {courseCode ? '' : `${t.courseCode} · `}due {fmt(cur.due)}
            </p>
          </div>
          <Badge tone={badge.tone}>{badge.label}</Badge>
          <div style={{ display: 'flex', alignItems: 'center', gap: 4 }} onClick={(e) => e.stopPropagation()}>
            <RowMenu
              label={`More actions for ${t.title}`}
              items={[
                { label: 'Mark as done', icon: 'check', onClick: () => set(t.id, { status: 'done' }, `Marked as done · ${t.title}`), disabled: cur.status === 'done' },
                { label: 'Set in progress', icon: 'clock', onClick: () => set(t.id, { status: 'progress' }, `In progress · ${t.title}`), disabled: cur.status === 'progress' },
                { label: 'Mark as blocked', icon: 'alert', onClick: () => set(t.id, { status: 'blocked' }, `Blocked · ${t.title}`), disabled: cur.status === 'blocked' },
                {
                  label: 'Reschedule',
                  icon: 'calendar',
                  hint: `Latest ${fmt(t.latest)}`,
                  onClick: () => {
                    const to = iso(addDays(parseIso(cur.due < today ? today : cur.due)!, 1));
                    const capped = to <= t.latest ? to : t.latest;
                    set(t.id, { due: capped }, `Moved to ${fmt(capped)} · ${t.title}`);
                  },
                },
                { label: t.linkLabel === 'Open linked session' ? 'Open linked session' : t.linkLabel, icon: 'arrow-right', onClick: () => navigate(t.to) },
              ]}
            />
          </div>
        </div>
      </li>
    );
  };

  return (
    <Card className={cx(s.card, wide && s.cardWide)} aria-labelledby={courseCode ? `tasks-title-${courseCode}` : 'tasks-title'}>
      <div className={s.head}>
        <div>
          <h2 id={courseCode ? `tasks-title-${courseCode}` : 'tasks-title'} className="heading-sm text-primary">
            {courseCode ? `My tasks for ${courseCode}` : 'My tasks'}
          </h2>
          {overdue.length > 0 && <p className="body-xs text-danger">{overdue.length} overdue</p>}
        </div>
        <div className={s.headActions}>
          <Button size="sm" variant="ai" icon="sparkles" onClick={propose} disabled={!overdue.length}>
            Reschedule with KAI
          </Button>
        </div>
      </div>

      <KaiTaskPanel
        open={!!proposal}
        onClose={() => setProposal(null)}
        title="Reschedule overdue tasks"
        context="Timetable · uses your timetable and session plan"
        command="Reschedule my overdue teaching tasks."
        steps={[
          { text: `Found ${overdue.length} overdue ${overdue.length === 1 ? 'task' : 'tasks'}` },
          { text: 'Gave each one the next free day before its latest date' },
          { text: 'Preparation only: your classes don’t move' },
        ]}
        resultTitle={`${proposal?.length ?? 0} ${proposal?.length === 1 ? 'task' : 'tasks'} to move`}
        rows={(proposal ?? []).map((p) => ({ label: TEACHING_TASKS.find((t) => t.id === p.id)!.title, value: `${fmt(p.from)} → ${fmt(p.to)}` }))}
        preview={proposal && !proposal.length ? <p className="body-xs text-secondary">Nothing is overdue, so there is nothing to move.</p> : undefined}
        confirmLabel="Confirm and save"
        blocked={!proposal?.length}
        onConfirm={() => {
          if (!proposal) return;
          const prev = st;
          const next = { ...st };
          for (const p of proposal) next[p.id] = { ...next[p.id], due: p.to };
          setSt(next);
          setProposal(null);
          onToast({ message: `${proposal.length} ${proposal.length === 1 ? 'task' : 'tasks'} rescheduled · classes unchanged`, undo: () => setSt(prev) });
        }}
        footnote="Suggestions only, from your timetable and session plan. You can undo."
      />

      {tasks.length ? (
        <>
          <ul className={s.tasks}>{(all ? ordered : ordered.slice(0, 3)).map(renderTask)}</ul>
          {ordered.length > 3 && (
            <button type="button" className={cx('label-sm', s.moreBtn)} aria-expanded={all} onClick={() => setAll((v) => !v)}>
              {all ? 'Show fewer' : 'All →'}
            </button>
          )}
        </>
      ) : (
        <p className={cx('body-sm text-secondary', s.empty)}>No tasks</p>
      )}
    </Card>
  );
}
