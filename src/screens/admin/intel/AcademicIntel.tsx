import { useState } from 'react';
import { TargetStrip } from '@/screens/admin/targets/TargetStrip';
import { Dialog, InfoTip, PageHeader, Toast } from '@/components/controls';
import { Card, CardHeader } from '@/components/composites';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { RISK_DRIVERS, rowScale } from '@/data/admin/intel.sample';
import { useActionDrawer } from '@/screens/admin/kit/ActionDrawer';
import { HBar, KaiBrief, SectionTabs, useScale, useTab, nf, pc, type BriefItem } from './IntelKit';
import { makeAction, type ActionKey } from './actions';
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
  const { role, k, S } = useScale();
  const { rows } = rowScale(role.id);
  const drawer = useActionDrawer();
  const A = (key: ActionKey) => makeAction(key, { S, k, role });
  const low = [...rows].sort((a, b) => a.attendance - b.attendance).slice(0, 5);
  const weak = rows
    .map((p) => ({ ...p, att: p.co * 0.8 + p.coIndirect * 0.2 }))
    .sort((a, b) => a.att - b.att)
    .slice(0, 5);

  const kpis: Kpi[] = [
    { label: 'Active learners', icon: 'users', value: nf(S(3905)), meta: `${rows.length} programmes` },
    { label: 'Retention', icon: 'refresh', value: '94.2%', meta: 'first year to second · ▲ 0.8 pts', metaTone: 'success', ring: 94.2 },
    { label: 'Average attendance', icon: 'attendance', value: '82.2%', meta: '▼ 0.7 pts in 4 weeks', metaTone: 'danger', ring: 82.2, to: '/admin/academics/attendance' },
    { label: 'Students at risk', icon: 'alert', value: nf(S(699)), meta: `up from ${nf(S(519))}`, metaTone: 'danger', tone: 'warning', to: '/admin/intel/academic?tab=risk' },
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
      <PageHeader title="Academic overview" subtitle={`${role.scopeShort} · week 21 of 26`} kaiLine={false} />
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

/* ── Students at risk ── */
type RiskStudent = { id: string; name: string; prog: string; score: number; band: 'Critical' | 'High'; drivers: string[]; mentor: string; att: number };
const RISK_STUDENTS: RiskStudent[] = [
  { id: 'r1', name: 'Aarav Mehta', prog: 'B.Tech Mechanical · Y2', score: 84, band: 'Critical', drivers: ['Attendance 61%', '2 backlogs', 'Fees 45 days overdue'], mentor: 'Dr. R. Iyer', att: 61 },
  { id: 'r2', name: 'Sana Fernandes', prog: 'B.Tech Civil · Y3', score: 78, band: 'Critical', drivers: ['Attendance 64%', 'Internal 1: 9/30'], mentor: 'Dr. P. Shah', att: 64 },
  { id: 'r3', name: 'Vikram Joshi', prog: 'BCA · Y2', score: 72, band: 'Critical', drivers: ['3 backlogs', 'No LMS login in 3 weeks'], mentor: 'Ms. K. Rao', att: 74 },
  { id: 'r4', name: 'Divya Menon', prog: 'BA Psychology · Y2', score: 66, band: 'High', drivers: ['Attendance 71%', 'Internal 1: 12/30'], mentor: 'Dr. M. Iyer', att: 71 },
  { id: 'r5', name: 'Rohan Iyer', prog: 'B.Tech ECE · Y1', score: 61, band: 'High', drivers: ['Attendance 70%', 'Fees 20 days overdue'], mentor: 'Dr. A. Kumar', att: 70 },
];
const planFor = (st: RiskStudent) => [
  `${st.mentor} meets ${st.name.split(' ')[0]} this week. KAI books a 20-minute slot in both calendars.`,
  st.att < 75 ? 'Attendance target: every class until 15 Jan to get back to 75%.' : 'Weekly check on LMS activity, with a nudge if there is no login for 5 days.',
  st.drivers.some((d) => /backlog|Internal/.test(d)) ? 'Remedial class on Saturdays at 10:00 with the course teacher.' : 'Peer study group with two classmates from the same section.',
  st.drivers.some((d) => /Fees/.test(d)) ? 'Finance office offers a 3-part instalment plan, so the hall ticket is not held.' : 'Update to the parent after the mentor meeting.',
];

function Risk() {
  const { role, k, S } = useScale();
  const drawer = useActionDrawer();
  const A = (key: ActionKey) => makeAction(key, { S, k, role });
  const [plan, setPlan] = useState<RiskStudent | null>(null);
  const [planned, setPlanned] = useState<string[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  const kpis: Kpi[] = [
    { label: 'Critical', icon: 'alert', value: nf(S(140)), meta: 'act this week', tone: 'danger' },
    { label: 'High', icon: 'flash', value: nf(S(559)), meta: 'act this month', tone: 'warning' },
    { label: 'Moved up a band', icon: 'trend-up', value: nf(S(484)), meta: 'in the last 4 weeks', metaTone: 'danger' },
    { label: 'Recovered', icon: 'check', value: nf(S(132)), meta: 'moved down a band', metaTone: 'success' },
  ];
  return (
    <>
      <PageHeader
        title="Students at risk"
        subtitle="KAI scores every student each week out of 100: attendance below 75% (35%), open backlogs (25%), low internal marks (20%), fees overdue (10%), low KAI and LMS use (10%). Critical is 70 or more, High is 50 to 69."
        kaiLine={false}
      />
      <KpiCards items={kpis} label="Risk bands" className={`${s.kpis} ${s.kpiHi}`} />
      <KaiBrief
        title="KAI action plan"
        drawer={drawer}
        note="Three things that move the most students out of High and Critical"
        items={[
          { title: 'Give every Critical student a mentor and a plan', line: `${nf(S(140))} students. KAI assigns each to their mentor with a plan built from their own signals.`, tone: 'danger', cta: { label: 'Assign mentors', action: A('acRisk') } },
          { title: 'Send attendance recovery targets', line: `Attendance drives ${nf(S(330))} of the High and Critical. Each student gets the classes they must attend.`, tone: 'warning', cta: { label: 'Send targets', action: A('acAtt') } },
          { title: 'Chase the missing marks', line: 'Students without Internal 1 marks are scored on attendance alone.', cta: { label: 'Request from teachers', action: A('acCopo') } },
        ]}
      />
      <div className={s.mini}>
        <Card className={s.tableCard}>
          <CardHeader title="Who needs you first" />
          <ul className={s.riskList}>
            {RISK_STUDENTS.map((st) => (
              <li key={st.id} className={s.riskRow}>
                <span className={`${s.riskScore} ${st.band === 'Critical' ? s.kb_danger : s.kb_warning}`}>{st.score}</span>
                <div className={s.fBody}>
                  <p className="label-md text-primary">
                    {st.name} <span className="body-xs text-tertiary">· {st.prog}</span>
                  </p>
                  <p className="body-xs text-secondary">{st.drivers.join(' · ')}</p>
                </div>
                {planned.includes(st.id) ? (
                  <Badge tone="success">Plan sent</Badge>
                ) : (
                  <Button size="sm" variant="ai" onClick={() => setPlan(st)}>
                    Plan with KAI
                  </Button>
                )}
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Why students are High or Critical" />
          <HBar max={450} rows={RISK_DRIVERS.map((d) => ({ label: d.label, value: d.count, text: nf(S(d.count)) }))} />
        </Card>
      </div>
      <Dialog
        open={!!plan}
        onClose={() => setPlan(null)}
        title={plan ? `Recovery plan for ${plan.name}` : ''}
        description={plan ? `Risk ${plan.score} of 100 · ${plan.drivers.join(' · ')}` : undefined}
        footer={
          <>
            <Button onClick={() => setPlan(null)}>Cancel</Button>
            <Button
              variant="primary"
              icon="send"
              onClick={() => {
                if (!plan) return;
                setPlanned((p) => [...p, plan.id]);
                setToast(`Plan sent to ${plan.mentor}. KAI checks attendance after the next class and tells you if it doesn’t improve.`);
                setPlan(null);
              }}
            >
              Send plan to {plan?.mentor}
            </Button>
          </>
        }
      >
        {plan && (
          <ol className={s.planSteps}>
            {planFor(plan).map((x) => (
              <li key={x} className="body-md">
                {x}
              </li>
            ))}
          </ol>
        )}
      </Dialog>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
      {drawer.node}
    </>
  );
}
