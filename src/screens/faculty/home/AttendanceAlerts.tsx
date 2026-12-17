import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Badge, Progress } from '@/components/primitives';
import { InfoTip } from '@/components/InfoTip';
import { Card } from '@/components/composites';
import { AT_RISK_LINE, attendancePct, formatPct, rosterCourses } from '@/data/students.sample';
import { HeadWithMeta } from './HomeParts';
import s from './Home.module.css';

const LINES = [75, 80, 85] as const;
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/** Sessions in a row needed to reach the line: (a + n) / (t + n) ≥ p → n ≥ (p·t − a) / (1 − p). */
const toRecover = (attended: number, held: number, line: number) => {
  const p = line / 100;
  return Math.max(0, Math.ceil((p * held - attended) / (1 - p) - 1e-9));
};

/**
 * Faculty Home · Attendance alerts. Students below the chosen line across all courses, lowest first, with the
 * intervention for each (open the student, send a check-in note) and one KAI action that drafts notes for a course.
 * Built from the same roster figures as My Students. Nothing is sent from here.
 */
export function AttendanceAlerts() {
  const navigate = useNavigate();
  const [line, setLine] = useState<number>(AT_RISK_LINE);
  const [all, setAll] = useState(false);

  const { flagged, near, courses } = useMemo(() => {
    const rows = rosterCourses.filter((c) => c.sessionsMarked > 0).flatMap((c) => c.students.map((st) => ({ c, st, pct: attendancePct(st, c) })));
    const flagged = rows.filter((r) => r.pct < line).sort((a, b) => a.pct - b.pct);
    const near = rows.filter((r) => r.pct >= line && r.pct < line + 5).length;
    return { flagged, near, courses: new Set(flagged.map((r) => r.c.id)).size };
  }, [line]);

  // KAI drafts for the course with the most students flagged
  const byCourse = flagged.reduce<Record<string, number>>((m, r) => ((m[r.c.id] = (m[r.c.id] ?? 0) + 1), m), {});
  const top = Object.entries(byCourse).sort((a, b) => b[1] - a[1])[0];
  const topCourse = top ? rosterCourses.find((c) => c.id === top[0]) : undefined;
  const shown = all ? flagged : flagged.slice(0, 4);

  return (
    <Card className={s.card} aria-labelledby="att-alerts-title">
      <HeadWithMeta id="att-alerts-title" title="Attendance alerts" scope="live" link={{ label: 'Open attendance →', to: '/attendance' }} flush />
      <div className={s.alertBar}>
        <p className="body-sm text-secondary">
          {flagged.length ? (
            <>
              <span className="label-md text-primary tabular">{flagged.length}</span> {flagged.length === 1 ? 'student is' : 'students are'} below {line}% across {courses} {courses === 1 ? 'course' : 'courses'}
              {near ? ` · ${near} more within 5 points` : ''}
            </>
          ) : (
            `No one is below ${line}%.`
          )}
        </p>
        <div className={s.lineToggle} role="group" aria-label="Alert line">
          {LINES.map((l) => (
            <button key={l} type="button" className={cx('label-sm', s.lineBtn, l === line && s.lineBtnOn)} aria-pressed={l === line} onClick={() => setLine(l)}>
              {l}%
            </button>
          ))}
        </div>
      </div>
      {flagged.length > 0 && (
        <ul className={s.rows}>
          {shown.map(({ c, st, pct }) => {
            const need = toRecover(st.attended, c.sessionsMarked, line);
            return (
              <li key={`${c.id}-${st.id}`} className={s.alertRow}>
                <Link to={`/students/${c.id}/${st.id}`} className={cx(s.rowText, s.alertText)}>
                  <span className="label-md text-primary">{st.name}</span>
                  <span className={cx('body-xs text-secondary tabular', s.alertMeta)}>
                    <span className={s.alertCode}>{c.code}</span>
                    <Progress value={pct} tone={pct < AT_RISK_LINE - 5 ? 'danger' : 'warning'} width={72} label={`${st.name}: ${st.attended} of ${c.sessionsMarked} sessions`} />
                    {st.attended}/{c.sessionsMarked}
                    {need ? (
                      <span className="text-tertiary">
                        {' '}
                        · +{need} to {line}%
                      </span>
                    ) : null}
                  </span>
                </Link>
                <Badge tone={pct < AT_RISK_LINE - 5 ? 'danger' : 'warning'}>{formatPct(pct)}</Badge>
                <Button size="sm" onClick={() => navigate(`/students/${c.id}/message`, { state: { recipients: [st.id] } })} aria-label={`Send a check-in note to ${st.name}`}>
                  Send note
                </Button>
              </li>
            );
          })}
        </ul>
      )}
      {flagged.length > 4 && (
        <button type="button" className={cx('label-sm text-link', s.alertMore)} onClick={() => setAll((v) => !v)}>
          {all ? 'Show fewer' : `Show all ${flagged.length} students`}
        </button>
      )}
      {topCourse && (
        <div className={s.alertFoot}>
          <p className="body-xs text-secondary" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            Nothing is sent until you check
            <InfoTip label="About the drafted notes" size={14}>
              KAI drafts a note for each student with their own figure. Nothing is sent until you check it.
            </InfoTip>
          </p>
          <Button size="sm" variant="ai" onClick={() => navigate(`/students/${topCourse.id}/message`, { state: { recipients: flagged.filter((r) => r.c.id === topCourse.id).map((r) => r.st.id) } })}>
            Draft notes for {topCourse.code} ({top![1]})
          </Button>
        </div>
      )}
    </Card>
  );
}
