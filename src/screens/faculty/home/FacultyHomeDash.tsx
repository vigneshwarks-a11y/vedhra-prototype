import { DashCard, DashCounts, DashDate, DashGrid, DashList, DashMeter, DashRow, WeekStrip } from '@/components/dash/Dash';
import { CLASS_PULSE, EXAM_DATES, EXAM_DUTIES, LINE, MARKS, TODAY_CLASSES, TODAY_LABEL, WEEK, approvals, attendance, needsAttention, nextActions, taught } from './today/facultyData';

/**
 * Faculty Home · Ken42 containers (16 Dec 2026): Time Table, Next actions, Approvals, Attendance by course, Students
 * needing attention, Marks pipeline, Class pulse, Exams & dates. Each card's body is exported so the faculty Today
 * command centre shows the same card (same rows, same links) as a catalog report. Figures come from today/facultyData.
 */

const danger = (v: string) => <span style={{ color: 'var(--status-danger)' }}>{v}</span>;
const fmt = (v: number) => `${v.toFixed(1)}%`;

export function TimeTableBody() {
  return (
    <>
      <WeekStrip days={WEEK} />
      <DashList>
        {TODAY_CLASSES.map((c) => (
          <DashRow key={c.code} title={c.title} sub={`${c.code} · ${c.room}`} value={c.time} to={`/courses/${c.course}`} />
        ))}
      </DashList>
    </>
  );
}

export function NextActionsBody() {
  return (
    <DashList>
      {nextActions().map((a) => (
        <DashRow key={a.id} title={a.title} sub={a.sub} badge={a.badge} to={a.to} />
      ))}
    </DashList>
  );
}

export function ApprovalsBody() {
  const c = approvals().counts;
  return (
    <>
      <DashCounts items={c.slice(0, 2)} />
      <DashCounts items={c.slice(2)} />
    </>
  );
}

export function AttendanceBody({ scope = 'all' }: { scope?: string }) {
  return (
    <DashList>
      {attendance(scope).rows.map((r) => (
        <DashMeter key={r.course.id} label={`${r.course.code} · ${r.course.name}`} sub={`${r.below.length} below ${LINE}%`} pct={Math.round(r.avg * 10) / 10} tone={r.avg < 82 ? 'warning' : undefined} />
      ))}
    </DashList>
  );
}

export function NeedsAttentionBody({ scope = 'all', limit = 3 }: { scope?: string; limit?: number }) {
  const list = needsAttention(scope);
  if (!list.length) return <p className="body-sm text-secondary">No one below {LINE}% in this course.</p>;
  return (
    <DashList>
      {list.slice(0, limit).map((x) => (
        <DashRow key={`${x.course.id}-${x.id}`} title={x.name} sub={x.course.code} value={danger(fmt(x.pct))} to={x.to} />
      ))}
    </DashList>
  );
}

export function MarksBody() {
  return (
    <>
      <DashCounts
        items={[
          { label: 'Done', value: MARKS.done, tone: 'success' },
          { label: 'Draft', value: MARKS.draft, tone: 'warning' },
          { label: 'Missing', value: MARKS.missing, tone: 'danger' },
        ]}
      />
      <DashList>
        {MARKS.rows.map((r) => (
          <DashRow key={r.title} title={r.title} value={`${r.done} / ${r.of}`} to="/internal-exam" />
        ))}
      </DashList>
    </>
  );
}

export function ClassPulseBody() {
  return (
    <DashList>
      {CLASS_PULSE.map((r) => (
        <DashRow key={r.title} title={r.title} sub={r.passed === r.of ? 'All passed' : `${r.passed} of ${r.of} passed`} value={r.avg < 65 ? <span style={{ color: 'var(--status-warning)' }}>{r.avg}%</span> : `${r.avg}%`} to={`/courses/${r.course}`} />
      ))}
    </DashList>
  );
}

export function ExamsBody() {
  return (
    <>
      <DashList>
        {EXAM_DATES.map((e) => (
          <DashRow key={e.title} lead={<DashDate day={e.day} mon={e.mon} />} title={e.title} sub={e.sub} to={e.to} />
        ))}
      </DashList>
      <DashCounts items={EXAM_DUTIES} />
    </>
  );
}

export function FacultyHomeDash() {
  const attention = needsAttention('all');
  const students = taught().reduce((n, c) => n + c.students.length, 0);
  return (
    <DashGrid label="Your teaching at a glance">
      <DashCard icon="calendar" title="Time Table" meta={TODAY_LABEL} link={{ label: 'All', to: '/timetable' }}>
        <TimeTableBody />
      </DashCard>
      <DashCard icon="task" title="Next actions" meta={`${nextActions().length} open`}>
        <NextActionsBody />
      </DashCard>
      <DashCard icon="check" title="Approvals">
        <ApprovalsBody />
      </DashCard>
      <DashCard icon="attendance" title="Attendance" meta={`min ${LINE}%`} link={{ label: 'All', to: '/attendance' }}>
        <AttendanceBody />
      </DashCard>
      <DashCard icon="alert" title="Needs attention" meta={`${attention.length} of ${students}`} link={{ label: 'All', to: '/students' }}>
        <NeedsAttentionBody />
      </DashCard>
      <DashCard icon="edit" title="Marks pipeline" link={{ label: 'All', to: '/internal-exam' }}>
        <MarksBody />
      </DashCard>
      <DashCard icon="chart" title="Class pulse" link={{ label: 'All', to: '/courses' }}>
        <ClassPulseBody />
      </DashCard>
      <DashCard icon="exam" title="Exams & dates" link={{ label: 'All', to: '/exams' }}>
        <ExamsBody />
      </DashCard>
    </DashGrid>
  );
}
