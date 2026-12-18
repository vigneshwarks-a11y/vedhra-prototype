import { Badge } from '@/components/primitives';
import { BigFigure, DashCard, DashCounts, DashDate, DashGrid, DashList, DashMeter, DashRow, MiniBars, QuickLinks } from '@/components/dash/Dash';

/**
 * Student Home · Ken42 containers in one compact grid (16 Dec 2026): Today's classes, To do, Attendance room,
 * Looking ahead, Exams, SGPA by term, Dates and notices, Quick actions. SAMPLE DATA (139 of 170 classes, OS 20 of 28).
 */
export function StudentHomeDash() {
  return (
    <DashGrid label="Your semester at a glance">
      <DashCard icon="calendar" title="Today" meta="Wed 2 Dec" link={{ label: 'All', to: '/student/timetable' }}>
        <DashList>
          <DashRow title="Operating Systems" sub="Room 302" value="09:00" badge={{ label: 'Now', tone: 'info' }} to="/student/courses" />
          <DashRow title="Software Engineering" sub="Room 304" value="11:00" to="/student/courses" />
          <DashRow title="DBMS Lab" sub="Lab 3" value="14:00" to="/student/courses" />
        </DashList>
      </DashCard>

      <DashCard icon="task" title="To do" meta="3 open">
        <DashList>
          <DashRow title="Data Structures assignment" sub="Today, 23:59" badge={{ label: 'Urgent', tone: 'danger' }} to="/student/courses" />
          <DashRow title="Pay ₹34,200" sub="By 15 Dec" badge={{ label: 'Due', tone: 'warning' }} to="/student/fees" />
          <DashRow title="Upload income certificate" sub="By 15 Dec" badge={{ label: 'Due', tone: 'warning' }} to="/student/documents" />
        </DashList>
      </DashCard>

      <DashCard icon="attendance" title="Attendance room" link={{ label: 'All', to: '/student/attendance' }}>
        <DashCounts
          items={[
            { label: 'Safe', value: 4, tone: 'success' },
            { label: 'Tight', value: 1, tone: 'warning' },
            { label: 'Below', value: 1, tone: 'danger' },
          ]}
        />
        <DashList>
          <DashMeter label="Operating Systems" sub="Attend the next 4" pct={71.4} tone="danger" />
          <DashMeter label="Discrete Mathematics" sub="Can't miss any" pct={76.0} tone="warning" />
        </DashList>
      </DashCard>

      <DashCard icon="star" title="Looking ahead" meta={<Badge tone="neutral">Estimate</Badge>} link={{ label: 'All', to: '/student/results' }}>
        <BigFigure value="8.6 – 9.3" label="Semester 6 SGPA" />
        <DashList>
          <DashRow title="Data Structures" sub="78 – 90%" badge={{ label: 'On track', tone: 'success' }} />
          <DashRow title="Operating Systems" sub="58 – 72%" badge={{ label: 'At risk', tone: 'warning' }} />
          <DashRow title="Computer Networks" sub="74 – 88%" badge={{ label: 'On track', tone: 'success' }} />
        </DashList>
      </DashCard>

      <DashCard icon="exam" title="Exams" link={{ label: 'All', to: '/student/exams' }}>
        <DashList>
          <DashRow lead={<DashDate day="9" mon="Dec" />} title="End-semester exams" sub="27 Jan to 5 Feb · 6 of 6 registered" to="/student/exams" />
          <DashRow title="Hall ticket" sub="Download from 7 Dec" badge={{ label: 'Soon', tone: 'info' }} to="/student/exams?tab=ticket" />
          <DashRow title="First paper" sub="Data Structures · Wed 27 Jan, 10:00" to="/student/exams" />
        </DashList>
      </DashCard>

      <DashCard icon="chart" title="SGPA by term" meta="CGPA 8.80" link={{ label: 'All', to: '/student/results' }}>
        <MiniBars
          min={7.5}
          max={10}
          items={[
            { label: 'S1', value: 8.2 },
            { label: 'S2', value: 8.5 },
            { label: 'S3', value: 8.7 },
            { label: 'S4', value: 8.9 },
            { label: 'S5', value: 9.25 },
          ]}
        />
      </DashCard>

      <DashCard icon="bell" title="Dates and notices" link={{ label: 'All', to: '/student/events' }}>
        <DashList>
          <DashRow lead={<DashDate day="5" mon="Dec" />} title="Water off, Block C" sub="10:00 – 13:00" to="/student/hostel/notices" />
          <DashRow lead={<DashDate day="25" mon="Dec" />} title="Christmas holiday" sub="Campus closed" />
          <DashRow lead={<DashDate day="8" mon="Jan" />} title="Annual tech fest" sub="8 – 10 Jan" to="/student/events" />
        </DashList>
      </DashCard>

      <DashCard icon="flash" title="Quick actions">
        <QuickLinks
          items={[
            { label: 'Apply leave', icon: 'calendar', to: '/student/attendance' },
            { label: 'Dispute', icon: 'alert', to: '/student/support/new' },
            { label: 'Counsellor', icon: 'message', to: '/student/support/new' },
            { label: 'Report issue', icon: 'support', to: '/student/support/new' },
            { label: 'Receipts', icon: 'wallet', to: '/student/fees?tab=history' },
            { label: 'Documents', icon: 'file', to: '/student/documents' },
            { label: 'Hostel', icon: 'building', to: '/student/hostel' },
            { label: 'Time Table', icon: 'clock', to: '/student/timetable' },
          ]}
        />
      </DashCard>
    </DashGrid>
  );
}
