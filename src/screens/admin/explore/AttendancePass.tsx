import { Card } from '@/components/composites';
import { DataSource } from '@/components/dataTrust';
import { PROGRAMMES, PERIOD } from '@/data/admin/intel.sample';
import { PASS_BY_PROGRAMME, PASS_SOURCE } from '@/data/admin/domains.sample';
import { DATA_AS_OF } from '@/data/admin/institutionOps.sample';
import { Eyebrow } from './exploreKit';
import s from './explore.module.css';

/**
 * Attendance vs pass rate (requirements R-1.17, a gap until now): each programme's average attendance against its
 * end-semester pass rate, the fitted line, the correlation and what one point of attendance is worth. Read from
 * intel.sample PROGRAMMES (attendance) and domains.sample PASS_BY_PROGRAMME (results). `only` scopes it (HOD: own school).
 */
export function attendancePass(only?: (school: string) => boolean) {
  const rows = PROGRAMMES.filter((p) => PASS_BY_PROGRAMME[p.id] != null && (!only || only(p.school))).map((p) => ({ id: p.id, name: p.name, school: p.school, attendance: p.attendance, pass: PASS_BY_PROGRAMME[p.id], below: p.belowMin, learners: p.learners }));
  const n = rows.length;
  const mx = rows.reduce((a, r) => a + r.attendance, 0) / n;
  const my = rows.reduce((a, r) => a + r.pass, 0) / n;
  const sxy = rows.reduce((a, r) => a + (r.attendance - mx) * (r.pass - my), 0);
  const sxx = rows.reduce((a, r) => a + (r.attendance - mx) ** 2, 0);
  const syy = rows.reduce((a, r) => a + (r.pass - my) ** 2, 0);
  const slope = sxx ? sxy / sxx : 0;
  const r = sxx && syy ? sxy / Math.sqrt(sxx * syy) : 0;
  const low = rows.filter((x) => x.attendance < 80).sort((a, b) => a.attendance - b.attendance);
  return { rows, slope, intercept: my - slope * mx, r, low };
}

export function AttendancePass({ only, compact }: { only?: (school: string) => boolean; compact?: boolean }) {
  const a = attendancePass(only);
  if (a.rows.length < 2)
    return (
      <Card>
        <Eyebrow>Attendance vs pass rate</Eyebrow>
        <p className="body-sm text-secondary">Not enough programmes in your scope to compare.</p>
      </Card>
    );
  const W = 1200;
  const H = 300;
  const L = 44;
  const B = 30;
  const T = 12;
  const xs = a.rows.map((r) => r.attendance);
  const ys = a.rows.map((r) => r.pass);
  const x0 = Math.floor(Math.min(...xs) - 1);
  const x1 = Math.ceil(Math.max(...xs) + 1);
  const y0 = Math.floor(Math.min(...ys) - 2);
  const y1 = Math.ceil(Math.max(...ys) + 2);
  const X = (v: number) => L + ((v - x0) / (x1 - x0)) * (W - L - 16);
  const Y = (v: number) => T + (H - T - B) - ((v - y0) / (y1 - y0)) * (H - T - B);
  const line = (v: number) => a.intercept + a.slope * v;
  const strength = Math.abs(a.r) >= 0.7 ? 'strong' : Math.abs(a.r) >= 0.4 ? 'moderate' : 'weak';
  return (
    <Card className={s.stack} aria-labelledby="att-pass">
      <Eyebrow id="att-pass" hint={PERIOD}>
        Attendance vs pass rate
      </Eyebrow>
      <p className="body-sm" style={{ margin: 0 }}>
        A <b>{strength}</b> link (r = {a.r.toFixed(2)}): each point of attendance goes with about <b>{a.slope.toFixed(1)} points</b> of pass rate across {a.rows.length} programmes.
        {a.low.length > 0 && (
          <>
            {' '}
            Below 80% attendance: {a.low.map((r) => `${r.name} (${r.attendance}% · ${r.pass}% pass)`).join(', ')}.
          </>
        )}
      </p>
      <svg className={s.scatter} viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Attendance against pass rate by programme">
        {[y0, (y0 + y1) / 2, y1].map((v) => (
          <g key={v}>
            <line className={s.grid} x1={L} x2={W} y1={Y(v)} y2={Y(v)} />
            <text className={s.axis} x={L - 6} y={Y(v) + 4} textAnchor="end">
              {Math.round(v)}%
            </text>
          </g>
        ))}
        {[x0, (x0 + x1) / 2, x1].map((v) => (
          <text key={v} className={s.axis} x={X(v)} y={H - 8} textAnchor="middle">
            {Math.round(v)}%
          </text>
        ))}
        <line className={s.targetLine} x1={X(x0)} x2={X(x1)} y1={Y(line(x0))} y2={Y(line(x1))} />
        {a.rows.map((r) => (
          <g key={r.id}>
            <circle className={`${s.scatterDot} ${r.attendance < 80 ? s.scatterDotLow : ''}`} cx={X(r.attendance)} cy={Y(r.pass)} r={6}>
              <title>{`${r.name}: attendance ${r.attendance}%, pass ${r.pass}%`}</title>
            </circle>
            {!compact && (
              <text className={s.scatterLabel} x={X(r.attendance) + 8} y={Y(r.pass) + 4}>
                {r.name.replace('B.Tech ', '')}
              </text>
            )}
          </g>
        ))}
        <text className={s.axis} x={W - 4} y={H - 20} textAnchor="end">
          Attendance →
        </text>
        <text className={s.axis} x={L + 4} y={T + 10}>
          Pass rate ↑
        </text>
      </svg>
      <DataSource source={`Attendance register · ${PASS_SOURCE} (sample)`} updated={DATA_AS_OF.label} />
    </Card>
  );
}
