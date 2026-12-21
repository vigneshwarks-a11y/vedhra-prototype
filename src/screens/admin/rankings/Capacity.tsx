import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { BackLink, PageHeader, SegmentedControl } from '@/components/controls';
import { DataSource } from '@/components/dataTrust';
import { CS_FEEDBACK, type SchoolId } from '@/data/admin/facultyCapacity.sample';
import { useAdminRole } from '@/screens/admin/adminRole';
import { useLinkGuard } from '@/layout/linkGuard';
import { useTargets } from '@/screens/admin/targets/targetStore';
import { CAP_SCHOOLS, FACULTY_COST_CR, NORMS, capacityPlan, project, schoolCapacity, universityCapacity } from '@/store/capacityModel';
import { useIndicators, verifiedIds } from '@/store/indicators';
import { rankingNow, useRankingState } from './rankingModel';
import { AnalysisCard, ComboChart, ContextLine, DetailTabs, FollowButton, Kpis, Panel, StatusPill, rk as s, timeNow } from './rkKit';
import { FW_DIRECTORY } from '@/data/admin/rankings.sample';

const SHORT: Record<SchoolId, string> = { comp: 'Computing', eng: 'Engineering', mgmt: 'Management', law: 'Law' };
/** Seats Admissions has proposed for 2027-28 (target chain), or the 60 B.Tech CS seats in that proposal */
export const useIntakeProposal = () => {
  const t = useTargets().intake;
  return t.proposed && t.proposed > t.value ? t.proposed - t.value : 60;
};

/**
 * Connected analysis · faculty capacity (/admin/rankings/capacity, Rubina R-4.6.11–18): one faculty record, three
 * framework definitions (NBA, NIRF, QS) and seven places it shows up, with the drivers and the feedback-vs-class-size
 * evidence. "Model scenarios" opens the scenario analysis prefilled for the same school.
 */
export default function Capacity() {
  const role = useAdminRole();
  const canOpen = useLinkGuard();
  const navigate = useNavigate();
  const [sp, setSp] = useSearchParams();
  const ist = useIndicators();
  const rk = useRankingState();
  const ver = verifiedIds(ist);
  const lockDept = role.id === 'dept';
  const raw = sp.get('school') as SchoolId | null;
  const [school, setSchool] = useState<SchoolId>(lockDept ? 'comp' : raw && CAP_SCHOOLS.includes(raw) ? raw : 'comp');
  const c = schoolCapacity(school, ver);
  const uni = universityCapacity(ver);
  const now = rankingNow();
  const intake = useIntakeProposal();
  const first = c.years[0];
  const sGrow = ((c.students - first.students) / first.students) * 100;
  const fGrow = ((c.eligible - first.eligible) / first.eligible) * 100;
  const tlr = now.nirf.rows.find((r) => r.key === 'TLR')!;
  const fs = now.qs.rows.find((r) => r.id === 'FS')!;
  const grow = project(c, { verified: c.pending, vacancies: c.vacant, appointments: 0, intake });
  const needIntake = Math.ceil(grow.students / NORMS.target);
  const costCr = c.needForTarget * FACULTY_COST_CR;
  const fb = school === 'comp' ? CS_FEEDBACK : [];
  const core = fb.filter((x) => x.avgClass >= 80);
  const avgClass = core.length ? Math.round(core.reduce((a, x) => a + x.avgClass, 0) / core.length) : 0;
  const fb24 = core.length ? core.reduce((a, x) => a + x.y2024, 0) / core.length : 0;
  const fb26 = core.length ? core.reduce((a, x) => a + x.y2026, 0) / core.length : 0;
  const over = c.ratio > NORMS.target;
  const plan = capacityPlan({ growth: 0 });
  const pick = (id: SchoolId) => {
    setSchool(id);
    setSp({ school: id }, { replace: true });
  };
  const impacts = [
    { k: 'NBA', t: `Department faculty adequacy and the 3-year average ahead of the ${FW_DIRECTORY.find((f) => f.slug === 'nba')!.nextReview} review.`, v: `${c.ratio.toFixed(1)}:1 now (${c.avg3.toFixed(1)}:1 3-year average)`, to: '/admin/rankings/fw/nba' },
    { k: 'NIRF', t: 'Faculty strength inside Teaching, learning and resources (30% weight).', v: `TLR ${tlr.now.toFixed(1)} est. vs ${tlr.target.toFixed(1)} target`, to: '/admin/rankings/fw/nirf' },
    { k: 'QS', t: 'Institution-wide faculty–student ratio (10% weight).', v: `${fs.score.toFixed(1)} vs ${fs.peer.toFixed(1)} peer median`, to: '/admin/rankings/fw/qs' },
    { k: 'Academics', t: 'Teaching allocation, lab section splits and core class sizes.', v: avgClass ? `Core courses average ${avgClass} students a section` : `Load ${c.onRoll ? Math.round((c.students / c.onRoll) * 10) / 10 : 0} students per faculty on roll`, to: '/admin/intel/academic' },
    { k: 'Student experience', t: 'Faculty access, office hours and course feedback.', v: core.length ? `Feedback fell ${fb24.toFixed(2)} → ${fb26.toFixed(2)} in large core courses` : 'No course feedback signal for this school', to: '/admin/retention' },
    { k: 'Admissions', t: `Feasibility of the proposed +${intake} seats for 2027–28.`, v: `Needs ${needIntake} eligible faculty at ${NORMS.target}:1`, to: '/admin/intel/admissions' },
    { k: 'Finance', t: 'Recruitment spend and the senior cadre payroll envelope.', v: c.needForTarget ? `₹${costCr.toFixed(2)} Cr a year for ${c.needForTarget} more faculty` : 'No extra payroll needed at today’s intake', to: '/admin/budget' },
  ];
  return (
    <div className={s.page}>
      <BackLink to="/admin/rankings">Ranking and Accreditation</BackLink>
      <PageHeader
        overline={`Connected analysis · ${c.name}`}
        title="Faculty capacity"
        kaiLine={false}
        icon={false}
        actions={
          <>
            <FollowButton subject={{ id: `capacity-${school}`, title: `Faculty capacity · ${c.name}`, subjectType: 'Cross-functional indicator', targetRoute: `/admin/rankings/capacity?school=${school}`, latestSignal: `${c.ratio.toFixed(1)}:1 vs ${NORMS.target}:1` }} />
            {role.key !== 'research' && (
              <Button variant="primary" onClick={() => navigate(`/admin/rankings/scenarios?school=${school}`)}>
                Model scenarios
              </Button>
            )}
          </>
        }
      />
      <ContextLine period={`AY ${c.years[0].ay} to ${c.years[2].ay}`} scope={c.name} benchmark={`NBA full marks ${NORMS.target}:1 · AICTE ${NORMS.ceiling}:1 · NIRF FSR · QS faculty–student`} />
      {!lockDept && (
        <SegmentedControl<SchoolId> label="School" value={school} onChange={pick} items={CAP_SCHOOLS.map((id) => ({ id, label: SHORT[id] }))} />
      )}
      <Kpis
        label="Faculty capacity"
        items={[
          { label: 'Student–faculty ratio', icon: 'users', value: `${c.ratio.toFixed(1)}:1`, meta: `NBA full marks ${NORMS.target}:1`, metaTone: over ? 'danger' : 'success' },
          { label: 'Students', icon: 'student', value: c.students.toLocaleString('en-IN'), meta: `${sGrow >= 0 ? '+' : ''}${sGrow.toFixed(1)}% in 3 years` },
          { label: 'Eligible faculty', icon: 'user', value: String(c.eligible), meta: `${fGrow >= 0 ? '+' : ''}${fGrow.toFixed(1)}% in 3 years · ${c.onRoll} on roll` },
          { label: 'Pending verification', icon: 'clock', value: String(c.pending), meta: c.verifiedNow ? `${c.verifiedNow} verified this cycle` : 'HR eligibility records', to: '/admin/rankings/indicator/cs-faculty-capacity' },
          { label: 'Vacant posts', icon: 'briefcase', value: String(c.vacant), meta: 'Sanctioned, not filled' },
        ]}
      />
      <AnalysisCard
        lines={[
          <>
            {c.name} runs at <b>{c.ratio.toFixed(1)}:1</b> against NBA’s {NORMS.target}:1 — students {sGrow >= 0 ? '+' : ''}
            {sGrow.toFixed(1)}% vs eligible faculty {fGrow >= 0 ? '+' : ''}
            {fGrow.toFixed(1)}% in 3 years.
          </>,
          <>One ratio feeds 3 frameworks and 7 functions at once.</>,
          <>
            {c.pending} pending verification{c.pending === 1 ? '' : 's'} and {c.vacant} vacant post{c.vacant === 1 ? '' : 's'} are the quickest levers{over ? '' : ' (already within target)'}.
          </>,
        ]}
        actions={[
          { title: `Step 1 — verify ${c.pending} pending faculty record${c.pending === 1 ? '' : 's'}`, owner: 'Dean of Academics, HOD', tag: 'No cost', to: '/admin/rankings/indicator/cs-faculty-capacity' },
          { title: `Step 2 — fill ${c.vacant} sanctioned vacanc${c.vacant === 1 ? 'y' : 'ies'}`, owner: 'Dean of Academics', tag: 'Ratio ↓', to: '/admin/people/faculty' },
          { title: 'Step 3 — model new appointments vs intake', owner: 'Vice-Chancellor', to: `/admin/rankings/scenarios?school=${school}` },
        ]}
      />
      <DetailTabs
        label="Capacity details"
        tabs={[
          { id: 'enrolment', label: 'Enrolment vs faculty', content: (
            <>
          <Panel title="Enrolment vs eligible faculty" sub="Three academic years · bars: students and eligible faculty · line: ratio (right axis)">
            <ComboChart
              label="Enrolment and eligible faculty by year"
              labels={c.years.map((y) => y.ay)}
              bars={[
                { label: 'Students', values: c.years.map((y) => y.students), color: 'var(--brand-600)' },
                { label: 'Eligible faculty', values: c.years.map((y) => y.eligible), color: '#94a3b8' },
              ]}
              line={{ label: 'Ratio', values: c.years.map((y) => y.ratio), color: '#0ea5e9' }}
              mark={{ value: NORMS.target, label: `NBA ${NORMS.target}:1` }}
            />
          </Panel>
            </>
          ) },
          { id: 'definitions', label: 'Same data, three definitions', content: (
            <>
          <Panel title="Same data, three definitions" sub="How each framework computes faculty capacity from the one faculty record">
            <div className={s.grid3}>
              <Def title="NBA (Tier-I engineering)" status={c.ratio > NORMS.target ? 'Poor performance' : 'Healthy'} text="Department programmes, AICTE-eligible regular faculty only, on a 3-year rolling average; visiting and adjunct faculty excluded." computed={`${c.ratio.toFixed(1)}:1 now · ${c.avg3.toFixed(1)}:1 3-year average`} threshold={`≤ ${NORMS.target}:1 full marks · ≤ ${NORMS.ceiling}:1 minimum`} to="/admin/rankings/fw/nba" />
              <Def title="NIRF (University and Engineering)" status={uni.schools.some((x) => x.pending) ? 'Pending verification' : 'Healthy'} text="Eligible full-time faculty against sanctioned intake and doctoral enrolment across the institution." computed={`${uni.eligible} eligible faculty for ${uni.students.toLocaleString('en-IN')} students (${uni.ratio.toFixed(1)}:1) · TLR ${tlr.now.toFixed(1)}`} threshold={`≤ ${NORMS.target}:1 ideal`} to="/admin/rankings/fw/nirf" />
              <Def title="QS World University Rankings" status={fs.gap >= 0 ? 'Healthy' : 'Pending verification'} text="Institution-wide full-time-equivalent academic staff divided by FTE students." computed={`${fs.score.toFixed(1)} / 100 normalised score`} threshold={`${fs.peer.toFixed(1)} peer median`} to="/admin/rankings/fw/qs" />
            </div>
          </Panel>
            </>
          ) },
          { id: 'impact', label: 'Where this shows up', content: (
            <>
          <Panel title="Where this shows up" sub="Seven areas affected by the same underlying capacity">
            <div className={s.grid3}>
              {impacts.map((x) => {
                const body = (
                  <>
                    <span className="label-md">{x.k}</span>
                    <span className="body-sm text-secondary">{x.t}</span>
                    <span className="label-sm">{x.v}</span>
                  </>
                );
                return canOpen(x.to) ? (
                  <Link key={x.k} to={x.to} className={s.mini} style={{ textDecoration: 'none', color: 'inherit' }}>
                    {body}
                  </Link>
                ) : (
                  <div key={x.k} className={s.mini}>
                    {body}
                  </div>
                );
              })}
            </div>
          </Panel>
            </>
          ) },
          { id: 'drivers', label: 'Drivers and group view', content: (
            <>
          <div className={s.grid2}>
            <Panel title="Underlying drivers">
              <ol className={s.anList} style={{ listStyle: 'decimal' }}>
                <li>
                  Intake moved from {first.students.toLocaleString('en-IN')} to {c.students.toLocaleString('en-IN')} students ({sGrow >= 0 ? '+' : ''}
                  {sGrow.toFixed(1)}%).
                </li>
                <li>
                  {c.eligible - first.eligible >= 0 ? `${c.eligible - first.eligible} more` : `${first.eligible - c.eligible} fewer`} eligible faculty than in {first.ay} ({c.eligible} verified today).
                </li>
                <li>{c.nonCadre} visiting, adjunct or non-cadre faculty teach but do not count.</li>
                <li>
                  {c.pending} faculty record{c.pending === 1 ? '' : 's'} need HR eligibility verification.
                </li>
                <li>
                  {c.vacant} sanctioned post{c.vacant === 1 ? '' : 's'} remain vacant.
                </li>
              </ol>
            </Panel>
            <Panel title="Group view (the Chairman’s capacity plan)" sub={`Faculty on roll by school at the ${NORMS.ceiling}:1 planning norm, today’s intake`}>
              <div className={s.tableWrap}>
                <table className={s.table}>
                  <thead>
                    <tr>
                      <th>School</th>
                      <th className={s.num}>On roll</th>
                      <th className={s.num}>Ratio</th>
                      <th className={s.num}>Load</th>
                    </tr>
                  </thead>
                  <tbody>
                    {plan.schools.map((x) => (
                      <tr key={x.id}>
                        <td>{x.name}</td>
                        <td className={s.num}>{x.faculty}</td>
                        <td className={s.num}>1:{x.ratio.toFixed(1)}</td>
                        <td className={s.num}>{x.loadPct}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          </div>
            </>
          ) },
          ...(fb.length > 0 ? [{ id: 'feedback', label: 'Feedback vs class size', content: (
            <>
            <Panel title="Student feedback vs class size" sub="Course feedback out of 5 · 2024 vs 2026 · scope: Computing core courses">
              <div className={s.tableWrap}>
                <table className={s.table}>
                  <thead>
                    <tr>
                      <th>Course</th>
                      <th className={s.num}>Avg class</th>
                      <th className={s.num}>Load hrs</th>
                      <th className={s.num}>2024</th>
                      <th className={s.num}>2026</th>
                      <th className={s.num}>Change</th>
                      <th className={s.num}>Response</th>
                    </tr>
                  </thead>
                  <tbody>
                    {fb.map((x) => {
                      const d = x.y2026 - x.y2024;
                      return (
                        <tr key={x.code}>
                          <td>
                            <b>{x.name}</b>
                            <span className={s.sub}>{x.code}</span>
                          </td>
                          <td className={s.num}>{x.avgClass}</td>
                          <td className={s.num}>{x.load}</td>
                          <td className={s.num}>{x.y2024.toFixed(2)}</td>
                          <td className={s.num}>{x.y2026.toFixed(2)}</td>
                          <td className={`${s.num} ${d < 0 ? s.bad : s.up}`}>{`${d >= 0 ? '+' : ''}${d.toFixed(2)}`}</td>
                          <td className={s.num}>{x.response}%</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Panel>
            </>
          ) }] : []),
        ]}
      />
      <DataSource source="HR faculty records · SLcM enrolment · course feedback" updated={timeNow(rk.recomputedAt)} />
    </div>
  );
}

function Def({ title, status, text, computed, threshold, to }: { title: string; status: 'Healthy' | 'Pending verification' | 'Poor performance'; text: string; computed: string; threshold: string; to: string }) {
  return (
    <Card className={s.mini}>
      <div className={s.miniHead}>
        <Link to={to} className={s.link}>
          {title}
        </Link>
        <StatusPill status={status} />
      </div>
      <p className="body-sm text-secondary">{text}</p>
      <dl className={s.kv}>
        <dt>Computed</dt>
        <dd>{computed}</dd>
        <dt>Threshold</dt>
        <dd>{threshold}</dd>
      </dl>
    </Card>
  );
}
