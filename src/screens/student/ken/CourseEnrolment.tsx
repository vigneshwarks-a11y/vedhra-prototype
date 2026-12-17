import { Button } from '@/components/Button';
import { Card, StatStrip } from '@/components/composites';
import { PageHeader } from '@/components/controls';
import { Badge } from '@/components/primitives';
import t from '@/components/table.module.css';
import { enrolledCourses, semesters } from '@/data/student/kenPages.sample';
import s from '@/screens/shared/kenPages.module.css';
import g from './enrolCharts.module.css';

const DEGREE_TOTAL = 160;

/** Course Enrolment (Ken42 · Academics): this semester's registered courses and every semester's status. Sample data. */
export function CourseEnrolment() {
  const credits = enrolledCourses.reduce((n, c) => n + c.credits, 0);
  // Earned = completed semesters; this semester's credits count once it ends
  const earned = semesters.filter((x) => x.status === 'Completed').reduce((n, x) => n + (x.credits ?? 0), 0);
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
          { label: 'Degree credits', value: earned, bar: (earned / DEGREE_TOTAL) * 100, meta: `of ${DEGREE_TOTAL} · ${DEGREE_TOTAL - earned} to go` },
          { label: 'This semester', value: credits, meta: `credits · ${enrolledCourses.length} courses` },
          { label: 'Enrolment', value: 'Submitted', meta: 'locked for changes', tone: 'success' },
          { label: 'Next window', value: '5 Jan', meta: 'Semester 7 + electives' },
        ]}
      />

      <div className={g.charts}>
        <Card aria-labelledby="en-ring">
          <h2 id="en-ring" className="heading-sm text-primary">
            Degree credits
          </h2>
          <CreditRing earned={earned} current={credits} total={DEGREE_TOTAL} />
        </Card>
        <Card aria-labelledby="en-bars">
          <h2 id="en-bars" className="heading-sm text-primary">
            Credits registered by semester
          </h2>
          <SemesterBars />
        </Card>
      </div>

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

/** Ring: earned credits (solid) and this semester's registered credits (light), out of the degree total. */
function CreditRing({ earned, current, total }: { earned: number; current: number; total: number }) {
  const r = 52;
  const len = 2 * Math.PI * r;
  const a = (earned / total) * len;
  const b = (current / total) * len;
  return (
    <div className={g.ringWrap}>
      <svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label={`${earned} of ${total} degree credits earned, ${current} in progress this semester`}>
        <circle cx="70" cy="70" r={r} fill="none" stroke="var(--neutral-100)" strokeWidth="14" />
        <circle cx="70" cy="70" r={r} fill="none" stroke="var(--brand-400)" strokeWidth="14" strokeDasharray={`${a + b} ${len}`} transform="rotate(-90 70 70)" />
        <circle cx="70" cy="70" r={r} fill="none" stroke="var(--brand-500)" strokeWidth="14" strokeDasharray={`${a} ${len}`} transform="rotate(-90 70 70)" strokeLinecap="round" />
        <text x="70" y="68" textAnchor="middle" className={g.ringValue}>
          {earned}
        </text>
        <text x="70" y="88" textAnchor="middle" className={g.ringMeta}>
          of {total}
        </text>
      </svg>
      <ul className={g.legend}>
        <li>
          <span className={g.dot} style={{ background: 'var(--brand-500)' }} /> Earned · {earned}
        </li>
        <li>
          <span className={g.dot} style={{ background: 'var(--brand-400)' }} /> This semester · {current}
        </li>
        <li>
          <span className={g.dot} style={{ background: 'var(--neutral-100)' }} /> Still to earn · {total - earned - current}
        </li>
      </ul>
    </div>
  );
}

/** Column chart of credits registered in each semester so far. */
function SemesterBars() {
  const rows = semesters.filter((x) => x.credits !== null);
  const max = Math.max(...rows.map((x) => x.credits ?? 0));
  return (
    <div className={g.bars} role="img" aria-label={rows.map((x) => `Semester ${x.sem}: ${x.credits} credits`).join(', ')}>
      {rows.map((x) => (
        <div key={x.sem} className={g.barCol}>
          <span className="label-sm text-primary tabular">{x.credits}</span>
          <span className={g.bar} data-current={x.status !== 'Completed' || undefined} style={{ height: `${((x.credits ?? 0) / max) * 100}%` }} />
          <span className="body-xs text-tertiary">Sem {x.sem}</span>
        </div>
      ))}
    </div>
  );
}
