import { PageHeader } from '@/components/controls';
import { Card, CardHeader, StatStrip } from '@/components/composites';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { MECH_YEARS, RISK_BANDS, RISK_DRIVERS, RISK_MATRIX, UNMARKED, rowScale } from '@/data/admin/intel.sample';
import type { Kpi } from '@/components/KpiCards';
import { CommandCentre, HBar, N, Pct, ScopeChips, IntelTabs, TCard, Table, useActionQueue, useScale, useTab, nf, pc, type Change, type Finding } from './IntelKit';
import { DecisionsPanel } from '@/screens/admin/brief/Decisions';
import { makeAction, type ActionItem, type ActionKey } from './actions';
import s from './intel.module.css';

const TABS = ['command', 'attendance', 'risk', 'delivery', 'outcomes', 'timetable', 'decisions'] as const;
type Tab = (typeof TABS)[number];
const TAB_ITEMS = [
  { id: 'command' as Tab, label: 'Command centre' },
  { id: 'attendance' as Tab, label: 'Attendance' },
  { id: 'risk' as Tab, label: 'Student risk' },
  { id: 'delivery' as Tab, label: 'Delivery and faculty' },
  { id: 'outcomes' as Tab, label: 'Learning outcomes' },
  { id: 'timetable' as Tab, label: 'Timetable' },
  { id: 'decisions' as Tab, label: 'Decisions' },
];

export function AcademicIntel() {
  const { role, k, S } = useScale();
  const [tab, setTab] = useTab<Tab>([...TABS], 'command');
  const { rows, f } = rowScale(role.id);
  const R = (v: number) => Math.round(v * f);
  const dept = role.id === 'dept';

  const ctx = { S, k, role };
  const A = (key: ActionKey) => makeAction(key, ctx);
  const queue = useActionQueue((['acAtt', 'acUnmarked', 'acClash'] as ActionKey[]).map(A).filter((x): x is ActionItem => !!x));

  const kpis: Kpi[] = [
    { label: 'Active learners', icon: 'users', value: nf(S(3905)), meta: `${rows.length} programmes` },
    { label: 'Average attendance', icon: 'attendance', value: '82.2%', meta: '▼ 0.7 pts in 4 weeks', metaTone: 'danger', ring: 82.2 },
    { label: 'Need attention', icon: 'alert', value: nf(S(699)), meta: `was ${nf(S(519))}`, metaTone: 'danger', tone: 'warning' },
    { label: 'Recoverable risk', icon: 'clock', value: nf(S(675)), meta: 'students · 4 weeks left' },
    { label: 'Open backlogs', icon: 'book', value: nf(S(743)), meta: '19.0% of learners' },
    { label: 'Graduation readiness', icon: 'thesis', value: '51%', meta: `${nf(S(553))} of ${nf(S(1088))}`, ring: 51 },
    { label: 'Delivery completion', icon: 'check', value: '97.6%', meta: 'sessions delivered', ring: 97.6 },
    { label: 'Faculty feedback', icon: 'star', value: '4.1 / 5', meta: 'across programmes' },
  ];
  const findings: Finding<Tab>[] = [
    {
      title: 'B.Tech Mechanical has the lowest attendance',
      observed: `76.1% overall; Year 2 at 70.7%; ME302 at 64.1%.`,
      why: 'The gap is concentrated in one year and one course, so it can be fixed with a targeted push.',
      rec: 'Ask the HoD to review ME302 delivery and call Year 2 mentees this week.',
      tab: 'attendance',
      action: A('acAtt'),
    },
    {
      title: `${nf(S(675))} students can still meet the minimum`,
      observed: `${nf(S(675))} below 75% but recoverable in the 4 weeks left.`,
      why: 'After that, the shortfall cannot be closed by attending.',
      rec: 'Send each a personal recovery target and copy their mentor.',
      tab: 'risk',
      action: A('acRisk'),
    },
    {
      title: '5 faculty hold 29% of unmarked sessions',
      observed: `${nf(S(362))} of ${nf(S(1229))} sessions unmarked.`,
      why: 'Unmarked sessions count as absent and distort risk bands.',
      rec: 'Nudge the five faculty and mark in bulk before month end.',
      tab: 'delivery',
      action: A('acUnmarked'),
    },
    {
      title: `${nf(S(535))} final-year learners are not on track`,
      observed: `${nf(S(324))} carry backlogs; ${nf(S(220))} projected ineligible.`,
      why: 'Graduation readiness is 51%, with placements starting in January.',
      rec: 'Open backlog clearance classes and confirm eligibility early.',
      tab: 'risk',
      action: A('acCopo'),
    },
  ];
  const changes: Change[] = [
    { metric: 'Average attendance', prev: 82.0, now: 81.4, kind: 'pct', goodWhen: 'up' },
    { metric: 'Records below minimum', prev: 3231, now: 3679, kind: 'num', goodWhen: 'down' },
    { metric: 'Records beyond recovery', prev: 489, now: 1668, kind: 'num', goodWhen: 'down' },
    { metric: 'Students High or Critical', prev: 519, now: 699, kind: 'num', goodWhen: 'down' },
    { metric: 'Academic questions to KAI', prev: 697, now: 745, kind: 'num', goodWhen: 'up' },
  ];

  return (
    <div className={s.page}>
      <PageHeader title="Academic intelligence" subtitle="Attendance, risk, delivery and outcomes" kaiLine={false} />
      <ScopeChips />
      <IntelTabs items={TAB_ITEMS} value={tab} onChange={setTab} todo={queue.todo} label="Academic intelligence sections" />
      {tab === 'decisions' && <DecisionsPanel areas={['Academic']} from={{ to: '/admin/intel/academic?tab=decisions', label: 'Academic' }} />}

      {tab === 'command' && (
        <CommandCentre
          kpis={kpis}
          kpiLabel="Academic key figures"
          findings={findings}
          changes={changes}
          queue={queue}
          onInvestigate={setTab}
          scaleCount={S}
          changesNote="Last 4 weeks against the 4 weeks before. Green means better, red means worse."
          queueSubject="academic office"
        />
      )}

      {tab === 'attendance' && (
        <>
          <StatStrip
            label="Attendance summary"
            stats={[
              { label: 'Average', value: '82.2%', meta: '▼ 0.7 pts' },
              { label: 'Minimum required', value: '75%' },
              { label: 'Below minimum', value: nf(S(3679)), meta: 'records', tone: 'danger' },
              { label: 'Recoverable', value: nf(S(675)), meta: 'students' },
            ]}
          />
          <div className={s.cols}>
            <TCard title="By programme" info="Marker on each bar is the 75% minimum. Lowest first.">
              <Table head={['Programme', 'Attendance', 'Below minimum']} numFrom={2} label="Attendance by programme">
                {[...rows]
                  .sort((a, b) => a.attendance - b.attendance)
                  .map((p) => (
                    <tr key={p.id}>
                      <td>{p.name}</td>
                      <td>
                        <Pct v={p.attendance} tone={p.attendance < 78 ? 'danger' : p.attendance < 82 ? 'warning' : 'neutral'} label={`${p.name} attendance`} />
                      </td>
                      <N>{nf(R(p.belowMin))}</N>
                    </tr>
                  ))}
              </Table>
            </TCard>
            <div className={s.stack}>
              <Card>
                <CardHeader title="B.Tech Mechanical by year" />
                <HBar max={100} unit="%" mark={75} rows={MECH_YEARS.map((y) => ({ label: y.label, value: y.value, text: pc(y.value), tone: y.value < 75 ? 'danger' : 'brand' }))} />
              </Card>
              <TCard title="Lowest courses">
                <Table head={['Course', 'Programme', 'Attendance']} numFrom={2} label="Lowest attendance courses">
                  {[
                    ['ME302 Thermodynamics', 'B.Tech Mechanical', 64.1],
                    ['CE204 Fluid Mechanics', 'B.Tech Civil', 69.3],
                    ['EC305 Signals and Systems', 'B.Tech ECE', 71.8],
                    ['BC210 Programming in C', 'BCA', 72.6],
                  ].map((c) => (
                    <tr key={c[0] as string}>
                      <td>{c[0]}</td>
                      <td>{c[1]}</td>
                      <N>{pc(c[2] as number)}</N>
                    </tr>
                  ))}
                </Table>
              </TCard>
            </div>
          </div>
        </>
      )}

      {tab === 'risk' && (
        <>
          <StatStrip
            label="Risk summary"
            stats={[
              { label: 'Critical now', value: nf(S(140)), tone: 'danger' },
              { label: 'High now', value: nf(S(559)), tone: 'warning' },
              { label: 'High or Critical', value: nf(S(699)), meta: `was ${nf(S(519))}` },
              { label: 'Moved up a band', value: nf(S(484)), meta: 'in 4 weeks' },
            ]}
          />
          <div className={s.cols}>
            <TCard title="Risk band movement" info="Rows: band 4 weeks ago. Columns: band now. The shaded diagonal is students who stayed in the same band.">
              <Table head={['4 weeks ago', ...RISK_BANDS.map((b) => `Now ${b}`)]} numFrom={1} label="Risk band movement matrix">
                {RISK_MATRIX.map((row, i) => (
                  <tr key={RISK_BANDS[i]} className={s.matrix}>
                    <td className="label-md">{RISK_BANDS[i]}</td>
                    {row.map((v, j) => (
                      <td key={j} className={i === j ? s.mDiag : undefined}>
                        {nf(S(v))}
                      </td>
                    ))}
                  </tr>
                ))}
              </Table>
            </TCard>
            <Card>
              <CardHeader title="What drives High and Critical" />
              <HBar max={450} rows={RISK_DRIVERS.map((d) => ({ label: d.label, value: d.count, text: nf(S(d.count)) }))} />
            </Card>
          </div>
        </>
      )}

      {tab === 'delivery' && (
        <>
          <StatStrip
            label="Delivery summary"
            stats={[
              { label: 'Sessions delivered', value: nf(S(24180)) },
              { label: 'Delivery completion', value: '97.6%' },
              { label: 'Cancelled', value: nf(S(600)) },
              { label: 'Unmarked attendance', value: nf(S(1229)), tone: 'warning' },
            ]}
          />
          <div className={s.cols}>
            <TCard title="Unmarked attendance by faculty" info="Five faculty hold 362 of 1,229 unmarked sessions (29%).">
              <Table head={['Faculty', 'Department', 'Unmarked', 'Share']} numFrom={2} label="Unmarked attendance by faculty">
                {UNMARKED.map((u) => (
                  <tr key={u.name}>
                    <td>{u.name}</td>
                    <td>{u.dept}</td>
                    <N>{nf(S(u.unmarked))}</N>
                    <N>{pc((u.unmarked / u.of) * 100)}</N>
                  </tr>
                ))}
              </Table>
            </TCard>
            <TCard title="Faculty feedback by programme">
              <Table head={['Programme', 'Score out of 5', 'Learners']} numFrom={1} label="Faculty feedback scores">
                {[...rows]
                  .sort((a, b) => a.fb - b.fb)
                  .map((p) => (
                    <tr key={p.id}>
                      <td>{p.name}</td>
                      <N>{p.fb.toFixed(1)}</N>
                      <N>{nf(R(p.learners))}</N>
                    </tr>
                  ))}
              </Table>
            </TCard>
          </div>
        </>
      )}

      {tab === 'outcomes' && (
        <>
          <StatStrip
            label="Outcomes summary"
            stats={[
              { label: 'Weighting', value: '80 / 20', meta: 'direct / indirect' },
              { label: 'Average CO', value: pc(rows.reduce((a, p) => a + p.co, 0) / rows.length) },
              { label: 'Average PO', value: pc(rows.reduce((a, p) => a + p.po, 0) / rows.length) },
              { label: 'Courses without results', value: nf(Math.max(1, Math.round(rows.reduce((a, p) => a + p.resultsMissing, 0) * (dept ? 1 : k)))), tone: 'warning' },
            ]}
          />
          <TCard title="CO and PO attainment by programme" info="Attainment = 80% direct (assessments) + 20% indirect (surveys). Target is 70%.">
            <Table head={['Programme', 'CO direct', 'CO indirect', 'CO attainment', 'PO attainment', 'Results missing']} numFrom={1} label="CO and PO attainment by programme">
              {rows.map((p) => {
                const co = p.co * 0.8 + p.coIndirect * 0.2;
                return (
                  <tr key={p.id}>
                    <td>{p.name}</td>
                    <N>{p.co}%</N>
                    <N>{p.coIndirect}%</N>
                    <N>
                      {pc(co)} {co < 70 && <Badge tone="warning">Below target</Badge>}
                    </N>
                    <N>{p.po}%</N>
                    <N>{p.resultsMissing ? `${p.resultsMissing} ${p.resultsMissing === 1 ? 'course' : 'courses'}` : 'None'}</N>
                  </tr>
                );
              })}
            </Table>
          </TCard>
        </>
      )}

      {tab === 'timetable' && (
        <>
          <StatStrip
            label="Timetable summary"
            stats={[
              { label: 'Even 2027 timetable', value: 'Draft v3', meta: 'not published' },
              { label: 'Clashes left', value: Math.max(1, S(14)), tone: 'warning' },
              { label: 'Room utilisation', value: '71%' },
              { label: 'Faculty load', value: '16.4 h / week', meta: 'average' },
            ]}
          />
          <Card>
            <CardHeader title="Even 2027 generation status" />
            <HBar
              max={100}
              unit="%"
              rows={[
                { label: 'Courses placed', value: 96, text: '96%' },
                { label: 'Rooms assigned', value: 91, text: '91%' },
                { label: 'Faculty confirmed', value: 84, text: '84%' },
                { label: 'Clash free', value: 88, text: '88%' },
              ]}
            />
            <div className={s.spread}>
              <span className="body-sm text-secondary">Generated by the AI scheduler</span>
              <Button variant="primary" to="/admin/academics/timetable">
                Open timetable
              </Button>
            </div>
          </Card>
        </>
      )}
    </div>
  );
}
