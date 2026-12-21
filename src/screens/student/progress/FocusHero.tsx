import { Icon } from '@/components/Icon';
import type { studentCourses } from '@/data/student/courses.sample';
import type { courseSummary } from '@/screens/student/courses/summary';
import { Link } from 'react-router-dom';
import { useRiskRows } from '@/store/atRisk';
import { STUDENT_ID } from '@/data/shared/retentionJourney';
import h from './focusHero.module.css';

type Row = { c: (typeof studentCourses)[number]; sum: ReturnType<typeof courseSummary> };
type Kind = 'marks' | 'attendance' | 'lectures' | 'topic';
type Focus = { id: string; code: string; title: string; kind: Kind; value: number; reason: string; also?: string; next: string; onOpen: () => void };

const TARGET = 75;
const METRIC: Record<Kind, string> = { marks: 'Marks so far', attendance: 'Attendance', lectures: 'Lectures done', topic: 'Topic strength' };
const r1 = (n: number) => Math.round(n * 10) / 10;

/**
 * My progress › Overview banner: "Where to focus this week". KAI picks the 2 courses where effort moves marks most
 * (low running total, attendance under 75%, behind on lectures); subjects only, always 3. Each card names what
 * its number measures, shows it against the 75% line, says why in plain words and gives one next step.
 * Suggestions from the student's own data only.
 */
export function FocusHero({ rows, onCourse, onAll }: { rows: Row[]; onCourse: (id: string) => void; onPractise?: (topic: string) => void; onAll: () => void }) {
  // Own support status from Students at risk (advisor and where the support is); hidden once resolved
  const support = useRiskRows().find((r) => r.id === STUDENT_ID);
  const all = rows.map(({ c, sum }) => {
    const att = c.held ? (c.attended / c.held) * 100 : 100;
    const marks = sum.assessed ? sum.runningPct : undefined;
    const learn = sum.learningPct;
    const left = sum.sessions.length - sum.done;
    const catchUp = `Catch up ${left} ${left === 1 ? 'lecture' : 'lectures'} before 27 Jan`;
    const sig: { kind: Kind; w: number; value: number; reason: string; next: string }[] = [];
    if (marks !== undefined && marks < TARGET) sig.push({ kind: 'marks', w: (TARGET - marks) * 2, value: marks, reason: 'Lowest marks of your courses', next: 'Review where you lost marks' });
    if (att < TARGET) sig.push({ kind: 'attendance', w: (TARGET - att) * 3, value: att, reason: 'Under the 75% rule', next: 'Attend the next 4 classes' });
    if (learn < 50) sig.push({ kind: 'lectures', w: 50 - learn, value: learn, reason: 'Behind on lectures', next: catchUp });
    const sorted = [...sig].sort((x, y) => y.w - x.w);
    // Not flagged: still rank it by how much is left, so the banner always shows 3 subjects
    const fallback = { kind: 'lectures' as Kind, w: 0, value: learn, reason: 'Most lectures left before end-sems', next: catchUp };
    return { c, w: sig.reduce((n, s) => n + s.w, 0), lead: sorted[0] ?? fallback, rest: sorted.slice(1), gap: 100 - learn + (marks !== undefined ? 100 - marks : 0) };
  });
  const flagged = all.filter((x) => x.w > 0).sort((x, y) => y.w - x.w);
  const others = all.filter((x) => x.w === 0).sort((x, y) => y.gap - x.gap);
  const focus: Focus[] = [...flagged, ...others].slice(0, 3).map<Focus>((x) => ({
    id: x.c.id,
    code: x.c.code,
    title: x.c.title,
    kind: x.lead.kind,
    value: x.lead.value,
    reason: x.lead.reason,
    also: x.rest.map((s) => `${METRIC[s.kind].toLowerCase()} ${Math.round(s.value)}%`).join(' · ') || undefined,
    next: x.lead.next,
    onOpen: () => onCourse(x.c.id),
  }));

  return (
    <section className={h.hero} aria-labelledby="mp-focus">
      <div className={h.text}>
        <div className={h.head}>
          <div>
            <p className={`caption-overline ${h.over}`}>End-sems start Wed 27 Jan · 6 days</p>
            <h2 id="mp-focus" className="heading-xl">
              Where to focus this week
            </h2>
            {support && support.status !== 'Resolved' && (
              <Link to="/student/support-plan" className={`body-xs ${h.seeAll}`} style={{ marginTop: 4 }}>
                Support: {support.status === 'Unassigned' ? 'advisor being assigned' : `${support.status.toLowerCase()} with ${support.owner || support.advisor}`} →
              </Link>
            )}
          </div>
          <button type="button" className={`label-sm ${h.seeAll}`} onClick={onAll}>
            All courses <Icon name="arrow-right" size={14} />
          </button>
        </div>

        <ul className={h.grid}>
          {focus.map((f) => (
            <li key={f.id}>
              <button type="button" className={h.card} onClick={f.onOpen}>
                <span className={h.cardTop}>
                  <span className={`caption-overline ${h.metric}`}>{METRIC[f.kind]}</span>
                </span>
                <span className={h.valueRow}>
                  <span className={`heading-lg tabular ${h.value}`}>{r1(f.value)}%</span>
                  <span className="body-xs">target {TARGET}%</span>
                </span>
                <span className={h.bar} aria-hidden="true">
                  <span className={h.barFill} style={{ width: `${Math.min(100, f.value)}%` }} />
                  <span className={h.barMark} style={{ left: `${TARGET}%` }} />
                </span>
                <span className={h.name}>
                  <span className="label-md">{f.title}</span>
                  <span className="body-xs">
                    {f.code} · {f.reason}
                  </span>
                </span>
                <span className={`label-sm ${h.next}`}>
                  {f.next} <Icon name="arrow-right" size={14} />
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
