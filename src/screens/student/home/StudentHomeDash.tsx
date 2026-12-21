import { Badge } from '@/components/primitives';
import { BigFigure, DashCard, DashCounts, DashDate, DashGrid, DashList, DashMeter, DashRow, MiniBars, QuickLinks } from '@/components/dash/Dash';
import { LOOKING_AHEAD, NOTICES, QUICK, RESULTS, STU_TODAY_LABEL, TODAY_CLASSES, TODO, attendanceBands, examCountdown, subjects } from './today/studentData';

/**
 * Student Home · Ken42 containers (16 Dec 2026): Today's classes, To do, Attendance room, Looking ahead, Exams, SGPA by
 * term, Dates and notices, Quick actions. Each card's body is exported so the student Today command centre shows the
 * same card (rows and links) as a catalog report. Figures come from today/studentData (one source).
 */

export function TodayClassesBody() {
  return (
    <DashList>
      {TODAY_CLASSES.map((c) => (
        <DashRow key={c.title} title={c.title} sub={c.room} value={c.time} badge={c.now ? { label: 'Now', tone: 'info' } : undefined} to="/student/courses" />
      ))}
    </DashList>
  );
}

export function TodoBody() {
  return (
    <DashList>
      {TODO.map((t) => (
        <DashRow key={t.id} title={t.title} sub={t.sub} badge={t.badge} to={t.to} />
      ))}
    </DashList>
  );
}

export function AttendanceRoomBody() {
  const b = attendanceBands();
  const tight = subjects()
    .filter((x) => x.band !== 'Safe')
    .sort((a, z) => a.pct - z.pct);
  return (
    <>
      <DashCounts
        items={[
          { label: 'Safe', value: b.safe, tone: 'success' },
          { label: 'Tight', value: b.tight, tone: 'warning' },
          { label: 'Below', value: b.below, tone: 'danger' },
        ]}
      />
      <DashList>
        {tight.map((x) => (
          <DashMeter key={x.c.id} label={x.c.title} sub={x.advice} pct={Math.round(x.pct * 10) / 10} tone={x.band === 'Below' ? 'danger' : 'warning'} />
        ))}
      </DashList>
    </>
  );
}

export function LookingAheadBody() {
  return (
    <>
      <BigFigure value={RESULTS.estimate} label="Semester 6 SGPA" />
      <DashList>
        {LOOKING_AHEAD.map((r) => (
          <DashRow key={r.title} title={r.title} sub={r.sub} badge={r.badge} />
        ))}
      </DashList>
    </>
  );
}

export function ExamsBody() {
  return (
    <DashList>
      <DashRow lead={<DashDate day="27" mon="Jan" />} title="End-semester exams" sub={`27 Jan to 5 Feb · 6 of 6 registered · in ${examCountdown()} days`} to="/student/exams" />
      <DashRow title="Hall ticket" sub="Download from 7 Dec" badge={{ label: 'Soon', tone: 'info' }} to="/student/exams?tab=ticket" />
      <DashRow title="First paper" sub="Data Structures · Wed 27 Jan, 10:00" to="/student/exams" />
    </DashList>
  );
}

export function SgpaBody() {
  return <MiniBars min={7.5} max={10} items={RESULTS.sgpa.map((x) => ({ label: x.sem, value: x.value }))} />;
}

export function NoticesBody() {
  return (
    <DashList>
      {NOTICES.map((n) => (
        <DashRow key={n.title} lead={<DashDate day={n.day} mon={n.mon} />} title={n.title} sub={n.sub} to={n.to} />
      ))}
    </DashList>
  );
}

export function QuickActionsBody() {
  return <QuickLinks items={QUICK} />;
}

export function StudentHomeDash() {
  return (
    <DashGrid label="Your semester at a glance">
      <DashCard icon="calendar" title="Today" meta={STU_TODAY_LABEL} link={{ label: 'All', to: '/student/timetable' }}>
        <TodayClassesBody />
      </DashCard>
      <DashCard icon="task" title="To do" meta={`${TODO.length} open`}>
        <TodoBody />
      </DashCard>
      <DashCard icon="attendance" title="Attendance room" link={{ label: 'All', to: '/student/attendance' }}>
        <AttendanceRoomBody />
      </DashCard>
      <DashCard icon="star" title="Looking ahead" meta={<Badge tone="neutral">Estimate</Badge>} link={{ label: 'All', to: '/student/results' }}>
        <LookingAheadBody />
      </DashCard>
      <DashCard icon="exam" title="Exams" link={{ label: 'All', to: '/student/exams' }}>
        <ExamsBody />
      </DashCard>
      <DashCard icon="chart" title="SGPA by term" meta={`CGPA ${RESULTS.cgpa.toFixed(2)}`} link={{ label: 'All', to: '/student/results' }}>
        <SgpaBody />
      </DashCard>
      <DashCard icon="bell" title="Dates and notices" link={{ label: 'All', to: '/student/events' }}>
        <NoticesBody />
      </DashCard>
      <DashCard icon="flash" title="Quick actions">
        <QuickActionsBody />
      </DashCard>
    </DashGrid>
  );
}
