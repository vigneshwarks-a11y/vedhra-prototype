import { DashCard, DashCounts, DashDate, DashGrid, DashList, DashMeter, DashRow, WeekStrip } from '@/components/dash/Dash';

/**
 * Faculty Home · Ken42 containers in one compact grid (16 Dec 2026): Time Table, Next actions, Approvals, Attendance by
 * course, Students needing attention, Marks pipeline, Class pulse, Exams & dates. SAMPLE DATA, same term as the KPIs.
 */
export function FacultyHomeDash() {
  return (
    <DashGrid label="Your teaching at a glance">
      <DashCard icon="calendar" title="Time Table" meta="Tue 24 Nov" link={{ label: 'All', to: '/timetable' }}>
        <WeekStrip
          days={[
            { d: 'Mon', n: 1 },
            { d: 'Tue', n: 2, today: true },
            { d: 'Wed', n: 1 },
            { d: 'Thu', n: 1 },
            { d: 'Fri', n: 0 },
            { d: 'Sat', n: 0 },
            { d: 'Sun', n: 0 },
          ]}
        />
        <DashList>
          <DashRow title="Cognitive Psychology" sub="PSY-301 · Room 204" value="11:00" to="/courses/psy-301" />
          <DashRow title="Environmental Psychology" sub="PSY-512 · Room 210" value="14:00" to="/courses/psy-512" />
        </DashList>
      </DashCard>

      <DashCard icon="task" title="Next actions" meta="3 open">
        <DashList>
          <DashRow title="Mark PSY-512 session" sub="Due today" badge={{ label: 'Urgent', tone: 'danger' }} to="/attendance/mark?course=psy512" />
          <DashRow title="Review 12 rubric scores" sub="Fri 27 Nov" badge={{ label: 'High', tone: 'warning' }} to="/courses/psy-301/assessments/a1/evaluate" />
          <DashRow title="Check in with 6 students" sub="Below 75%" badge={{ label: 'High', tone: 'warning' }} to="/students" />
        </DashList>
      </DashCard>

      <DashCard icon="check" title="Approvals">
        <DashCounts
          items={[
            { label: 'Leave', value: 1, to: '/attendance/leave', tone: 'warning' },
            { label: 'Class swaps', value: 2, to: '/class-swaps', tone: 'warning' },
          ]}
        />
        <DashCounts
          items={[
            { label: 'Signatures', value: 0, to: '/thesis' },
            { label: 'Supervision', value: 1, to: '/thesis' },
          ]}
        />
      </DashCard>

      <DashCard icon="attendance" title="Attendance" meta="min 75%" link={{ label: 'All', to: '/attendance' }}>
        <DashList>
          <DashMeter label="PSY-503 · Research Methods" sub="3 below 75%" pct={80.0} tone="warning" />
          <DashMeter label="PSY-301 · Cognitive Psych." sub="2 below 75%" pct={82.1} />
          <DashMeter label="PSY-512 · Environmental" sub="1 below 75%" pct={86.0} />
        </DashList>
      </DashCard>

      <DashCard icon="alert" title="Needs attention" meta="6 of 18" link={{ label: 'All', to: '/students' }}>
        <DashList>
          <DashRow title="Aarav Mehta" sub="PSY-301" value={<span style={{ color: 'var(--status-danger)' }}>64.3%</span>} to="/students/psy-301/psy23-014" />
          <DashRow title="Sana Fernandes" sub="PSY-503" value={<span style={{ color: 'var(--status-danger)' }}>66.7%</span>} to="/students/psy-503/psy22-008" />
          <DashRow title="Vikram Joshi" sub="PSY-503" value={<span style={{ color: 'var(--status-danger)' }}>66.7%</span>} to="/students/psy-503/psy22-015" />
        </DashList>
      </DashCard>

      <DashCard icon="edit" title="Marks pipeline" link={{ label: 'All', to: '/internal-exam' }}>
        <DashCounts
          items={[
            { label: 'Done', value: 14, tone: 'success' },
            { label: 'Draft', value: 12, tone: 'warning' },
            { label: 'Missing', value: 3, tone: 'danger' },
          ]}
        />
        <DashList>
          <DashRow title="PSY-301 · Assignment 2" value="4 / 8" to="/internal-exam" />
          <DashRow title="PSY-503 · Quiz 2" value="0 / 5" to="/internal-exam" />
        </DashList>
      </DashCard>

      <DashCard icon="chart" title="Class pulse" link={{ label: 'All', to: '/courses' }}>
        <DashList>
          <DashRow title="PSY-301 · Quiz 2" sub="7 of 8 passed" value="71%" to="/courses/psy-301" />
          <DashRow title="PSY-512 · Assignment 1" sub="All passed" value="78%" to="/courses/psy-512" />
          <DashRow title="PSY-503 · Quiz 1" sub="3 of 5 passed" value={<span style={{ color: 'var(--status-warning)' }}>64%</span>} to="/courses/psy-503" />
        </DashList>
      </DashCard>

      <DashCard icon="exam" title="Exams & dates" link={{ label: 'All', to: '/exams' }}>
        <DashList>
          <DashRow lead={<DashDate day="9" mon="Dec" />} title="Mid-semester exams" sub="9 – 18 Dec" to="/exams" />
          <DashRow lead={<DashDate day="25" mon="Dec" />} title="Christmas holiday" sub="Campus closed" />
        </DashList>
        <DashCounts
          items={[
            { label: 'Duties', value: 1, to: '/exams/invigilation', tone: 'warning' },
            { label: 'Papers', value: 1, to: '/exams/papers', tone: 'warning' },
            { label: 'Scripts', value: 0, to: '/exams/evaluation' },
          ]}
        />
      </DashCard>
    </DashGrid>
  );
}
