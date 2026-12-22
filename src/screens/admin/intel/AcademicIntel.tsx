import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TargetStrip } from '@/screens/admin/targets/TargetStrip';
import { Dialog, InfoTip, PageHeader, Toast } from '@/components/controls';
import { Card, CardHeader } from '@/components/composites';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { rowScale } from '@/data/admin/intel.sample';
import { INTEL } from '@/data/admin/brief.sample';
import { outcomeOf, useJourney } from '@/data/shared/retentionJourney';
import { targetDef } from '@/screens/admin/targets/targetStore';
import { useActionDrawer } from '@/screens/admin/kit/ActionDrawer';
import { HBar, KaiBrief, SectionTabs, useScale, useTab, nf, pc, type BriefItem } from './IntelKit';
import { makeAction, type ActionKey } from './actions';
import { Risk } from './risk/Risk';
import { AttendancePass } from '@/screens/admin/explore/AttendancePass';
import s from './intel.module.css';

const TABS = ['overview', 'risk'] as const;
type Tab = (typeof TABS)[number];

/**
 * Admin · Academic intelligence. Overview (four numbers, the KAI brief, two short lists) and Students at risk.
 * Attendance, Timetable and Term calendar are the section's working pages (SectionTabs).
 * Every button does something: opens the send panel, a KAI chat, or the page with the rows.
 */
export function AcademicIntel() {
  const [tab] = useTab<Tab>([...TABS], 'overview');
  return (
    <div className={s.page}>
      <SectionTabs section="academic" />
      {tab === 'risk' ? <Risk /> : <Overview />}
    </div>
  );
}

function Overview() {
  const { role, k, S, scope } = useScale();
  const journey = useJourney();
  const { rows } = rowScale(role.id);
  const drawer = useActionDrawer();
  const A = (key: ActionKey) => makeAction(key, { S, k, role });
  const low = [...rows].sort((a, b) => a.attendance - b.attendance).slice(0, 5);
  const weak = rows
    .map((p) => ({ ...p, att: p.co * 0.8 + p.coIndirect * 0.2 }))
    .sort((a, b) => a.att - b.att)
    .slice(0, 5);

  // The department head's school figures: the same tile his Today and KAI brief read (brief.sample INTEL.dept)
  const deptTile = role.id === 'dept' ? INTEL.dept[0] : null;
  const retOut = outcomeOf(journey);
  const retNow = Math.round(targetDef('retention').now() * 10) / 10;
  const kpis: Kpi[] = [
    { label: 'Active learners', icon: 'users', value: nf(S(3905)), meta: `${rows.length} programmes` },
    // One retention figure with the targets, Strategic Goals and the cockpit (measured; KAI's prediction is not added)
    { label: 'Retention', icon: 'refresh', value: `${retNow.toFixed(1)}%`, meta: retOut.retentionDelta > 0 ? `first year to second · +${retOut.retentionDelta} pts from the recovery plan (measured)` : 'first year to second · ▲ 0.8 pts', metaTone: 'success', ring: retNow },
    { label: 'Average attendance', icon: 'attendance', value: deptTile ? deptTile.a.value : '82.2%', meta: deptTile ? 'School of Computing · 75% minimum' : '▼ 0.7 pts in 4 weeks', metaTone: deptTile ? undefined : 'danger', ring: deptTile ? parseFloat(deptTile.a.value) : 82.2, to: '/admin/academics/attendance' },
    // Attendance attention (the KAI brief's 'Students needing attention'), not the early-warning cohort on the Students at risk tab
    { label: 'Students needing attention', icon: 'alert', value: deptTile ? deptTile.b.value : nf(S(699)), meta: deptTile ? 'attendance · your school' : `up from ${nf(S(519))} · attendance`, metaTone: 'danger', tone: 'warning', to: '/admin/academics/attendance' },
  ];
  const brief: BriefItem[] = [
    {
      title: `${nf(S(675))} students below 75% can still make it`,
      line: '4 weeks of classes left. Send each their own target, with the mentor copied.',
      tone: 'danger',
      cta: { label: 'Send recovery targets', action: A('acAtt') },
      more: { label: 'See the list', to: '/admin/academics/attendance' },
    },
    {
      title: 'ME302 Thermodynamics is at 64% attendance',
      line: 'Lowest course in the university; Year 2 Mechanical is at 70.7%. KAI drafts the HoD note and the mentor calls.',
      tone: 'warning',
      cta: { label: 'Act on it with KAI', to: '/admin/kai/shortage', kai: true },
    },
    {
      title: `5 faculty have ${nf(S(362))} unmarked sessions`,
      line: 'Unmarked sessions count as absent, so some students look worse than they are.',
      tone: 'warning',
      cta: { label: 'Remind faculty', action: A('acUnmarked') },
    },
    {
      title: `${Math.max(2, weak.filter((w) => w.att < 70).length)} programmes are below the 70% CO–PO target`,
      line: 'Learning outcomes feed NAAC Criterion 2. Ask course owners for missing results and a remedial plan.',
      cta: { label: 'Request from course owners', action: A('acCopo') },
    },
    {
      title: 'Even 2027 timetable is not built yet; classes start 6 Jan',
      line: 'KAI drafts it from teaching assignments, rooms and faculty load, and shows every clash before you publish.',
      cta: { label: 'Build the timetable with KAI', to: '/admin/kai/timetable', kai: true },
      more: { label: 'Current timetable', to: '/admin/academics/timetable' },
    },
  ];

  return (
    <>
      <PageHeader title="Academic overview" subtitle={`${scope} · week 21 of 26`} kaiLine={false} />
      <KpiCards items={kpis} label="Academic key figures" className={`${s.kpis} ${s.kpiHi}`} />
      <TargetStrip ids={['retention', 'pass']} />
      <KaiBrief items={brief} drawer={drawer} note="What needs you this week, from attendance, marks and timetable records" />
      <div className={s.mini}>
        <Card>
          <CardHeader title="Lowest attendance" link={{ label: 'Attendance', to: '/admin/academics/attendance' }} />
          <HBar max={100} unit="%" mark={75} rows={low.map((p) => ({ label: p.name, value: p.attendance, text: pc(p.attendance), tone: p.attendance < 78 ? 'danger' : p.attendance < 82 ? 'warning' : 'brand' }))} />
        </Card>
        <Card>
          <CardHeader
            title={
              <span className={s.row}>
                Learning outcomes (CO–PO)
                <InfoTip label="About attainment">80% from assessments, 20% from student surveys. The marker is the 70% target.</InfoTip>
              </span>
            }
          />
          <HBar max={100} unit="%" mark={70} rows={weak.map((p) => ({ label: p.name, value: p.att, text: pc(p.att), tone: p.att < 70 ? 'danger' : 'brand' }))} />
        </Card>
      </div>
      {/* Attendance vs pass rate (requirements R-1.17; the same analysis as Explore · Academic performance) */}
      <AttendancePass only={role.id === 'dept' ? (school) => school === 'Computing' : undefined} compact />
      <p className="body-xs text-secondary">
        Compare campuses and programmes in <Link to="/admin/explore/domain/academic-performance">Explore · Academic performance</Link>.
      </p>
      <FacultyFeedback />
      {drawer.node}
    </>
  );
}

/* ── Faculty feedback (Rubina, 17 Dec: a faculty member whose feedback is very poor is a pain point to act on) ── */
export type FeedbackRow = { id: string; name: string; course: string; score: number; prev: number; responses: number; themes: string[]; hod: string };
export const LOW_FEEDBACK: FeedbackRow[] = [
  { id: 'f1', name: 'Dr. N. Kulkarni', course: 'ME302 Thermodynamics', score: 2.6, prev: 3.4, responses: 118, themes: ['Pace too fast', 'Few worked examples', 'Slides read aloud'], hod: 'Dr. S. Patil (HoD, Mechanical)' },
  { id: 'f2', name: 'Mr. R. Shetty', course: 'CS204 Data Structures', score: 2.9, prev: 3.1, responses: 142, themes: ['Lab help hard to get', 'Late marks'], hod: 'Dr. Suresh Rao (Head, Computing)' },
  { id: 'f3', name: 'Ms. A. Verma', course: 'BA201 Microeconomics', score: 3.0, prev: 3.6, responses: 76, themes: ['Unclear assignments', 'No doubt sessions'], hod: 'Dr. L. Menon (HoD, Economics)' },
];
const checkInFor = (f: FeedbackRow) => [
  `${f.hod} meets ${f.name.split(' ').slice(0, 2).join(' ')} this week. KAI books 30 minutes and shares the feedback summary with both beforehand.`,
  `Agree one change for the next 4 weeks on the top theme: “${f.themes[0]}”.`,
  'A senior colleague observes one class and shares notes (peer review, not an inspection).',
  'KAI runs a 3-question pulse check with students after 4 weeks and shows you whether the score moved.',
];

function FacultyFeedback() {
  const [plan, setPlan] = useState<FeedbackRow | null>(null);
  const [planned, setPlanned] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);
  return (
    <>
      <Card className={s.tableCard}>
        <CardHeader
          title={
            <span className={s.row}>
              Faculty with low student feedback
              <InfoTip label="About faculty feedback">Mid-semester student feedback, out of 5. Listed when below 3.2 or down by 0.5 or more since last term. Only you and the HoD see this.</InfoTip>
            </span>
          }
        />
        <ul className={s.riskList}>
          {LOW_FEEDBACK.map((f) => (
            <li key={f.id} className={s.riskRow}>
              <span className={`${s.riskScore} ${f.score < 2.8 ? s.kb_danger : s.kb_warning}`}>{f.score.toFixed(1)}</span>
              <div className={s.fBody}>
                <p className="label-md text-primary">
                  {f.name} <span className="body-xs text-tertiary">· {f.course} · {f.responses} responses · was {f.prev.toFixed(1)}</span>
                </p>
                <p className="body-xs text-secondary">{f.themes.join(' · ')}</p>
              </div>
              {planned.includes(f.id) ? (
                <Badge tone="success">Check-in booked</Badge>
              ) : (
                <Button size="sm" variant="ai" onClick={() => setPlan(f)}>
                  Plan a check-in with KAI
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Card>
      <Dialog
        open={!!plan}
        onClose={() => setPlan(null)}
        title={plan ? `Check-in for ${plan.name}` : ''}
        description={plan ? `${plan.course} · feedback ${plan.score.toFixed(1)} of 5 (was ${plan.prev.toFixed(1)}) · ${plan.themes.join(' · ')}` : undefined}
        footer={
          <>
            <Button onClick={() => setPlan(null)}>Cancel</Button>
            <Button
              variant="primary"
              icon="send"
              onClick={() => {
                if (!plan) return;
                setPlanned((p) => [...p, plan.id]);
                setToast(`Check-in sent to ${plan.hod}. KAI runs the pulse check in 4 weeks and tells you if the score moved.`);
                setPlan(null);
              }}
            >
              Send to {plan?.hod.split(' (')[0]}
            </Button>
          </>
        }
      >
        {plan && (
          <ol className={s.planSteps}>
            {checkInFor(plan).map((x) => (
              <li key={x} className="body-md">
                {x}
              </li>
            ))}
          </ol>
        )}
      </Dialog>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </>
  );
}
