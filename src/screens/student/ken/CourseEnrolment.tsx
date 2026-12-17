import { Button } from '@/components/Button';
import { StatStrip } from '@/components/composites';
import { PageHeader } from '@/components/controls';
import { Badge } from '@/components/primitives';
import t from '@/components/table.module.css';
import { enrolledCourses, semesters } from '@/data/student/kenPages.sample';
import s from '@/screens/shared/kenPages.module.css';

/** Course Enrolment (Ken42 · Academics): this semester's registered courses and every semester's status. Sample data. */
export function CourseEnrolment() {
  const credits = enrolledCourses.reduce((n, c) => n + c.credits, 0);
  return (
    <div className={s.page}>
      <PageHeader
        title="Course Enrolment"
        actions={
          <Button icon="calendar" to="/student/timetable">
            View schedule
          </Button>
        }
      />
      <StatStrip
        label="Enrolment"
        variant="compact"
        stats={[
          { label: 'Degree credits', value: 84, meta: 'of 160 · 76 to go' },
          { label: 'This semester', value: credits, meta: `credits · ${enrolledCourses.length} courses` },
          { label: 'Enrolment', value: 'Submitted', meta: 'locked for changes', tone: 'success' },
          { label: 'Next window', value: '5 Jan', meta: 'Semester 7 + electives' },
        ]}
      />

      <section className={s.section} aria-labelledby="en-now">
        <div className={s.sectionHead}>
          <h2 id="en-now" className={s.sectionTitle}>
            Semester 6 courses
          </h2>
        </div>
        <div className={`${t.wrap} ${s.tableScroll}`}>
          <table className={t.table}>
            <thead>
              <tr>
                <th scope="col">Course</th>
                <th scope="col">Type</th>
                <th scope="col">Faculty</th>
                <th scope="col" className={s.right}>
                  Credits
                </th>
              </tr>
            </thead>
            <tbody>
              {enrolledCourses.map((c) => (
                <tr key={c.code}>
                  <th scope="row" style={{ fontWeight: 'inherit' }}>
                    <span className={s.cell}>
                      <span className="label-md text-primary">{c.title}</span>
                      <span className="body-xs text-tertiary">{c.code}</span>
                    </span>
                  </th>
                  <td>{c.type}</td>
                  <td>{c.faculty}</td>
                  <td className={`tabular ${s.right}`}>{c.credits}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={s.section} aria-labelledby="en-all">
        <h2 id="en-all" className={s.sectionTitle}>
          All semesters
        </h2>
        <div className={`${t.wrap} ${s.tableScroll}`}>
          <table className={t.table}>
            <thead>
              <tr>
                <th scope="col">Semester</th>
                <th scope="col">Dates</th>
                <th scope="col" className={s.right}>
                  Credits
                </th>
                <th scope="col">Status</th>
              </tr>
            </thead>
            <tbody>
              {semesters.map((r) => (
                <tr key={r.sem}>
                  <th scope="row" className="label-md">
                    Semester {r.sem}
                  </th>
                  <td className="tabular">{r.dates}</td>
                  <td className={`tabular ${s.right}`}>{r.credits ?? '–'}</td>
                  <td>
                    <Badge tone={r.tone}>{r.status}</Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
