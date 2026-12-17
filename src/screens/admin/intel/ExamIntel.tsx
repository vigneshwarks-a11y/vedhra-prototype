import { PageHeader } from '@/components/controls';
import { Card, CardHeader, StatStrip } from '@/components/composites';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { EVAL, EXAM_NOT_FIT, PAPERS, SEATING } from '@/data/admin/intel.sample';
import { CommandCentre, HBar, N, ScopeChips, IntelTabs, TCard, Table, useActionQueue, useScale, useTab, nf, type Change, type Finding } from './IntelKit';
import { DecisionsPanel } from '@/screens/admin/brief/Decisions';
import { makeAction, type ActionItem, type ActionKey } from './actions';
import s from './intel.module.css';

const TABS = ['command', 'readiness', 'eligibility', 'timetable', 'results', 'decisions'] as const;
type Tab = (typeof TABS)[number];
const TAB_ITEMS = [
  { id: 'command' as Tab, label: 'Command centre' },
  { id: 'readiness' as Tab, label: 'Readiness' },
  { id: 'eligibility' as Tab, label: 'Eligibility' },
  { id: 'timetable' as Tab, label: 'Exam timetable' },
  { id: 'results' as Tab, label: 'Evaluation and results' },
  { id: 'decisions' as Tab, label: 'Decisions' },
];

export function ExamIntel() {
  const { role, k, S } = useScale();
  const [tab, setTab] = useTab<Tab>([...TABS], 'command');
  const dept = role.id === 'dept';
  const pune = role.id !== 'dept';
  const conflicts = Math.max(dept ? 1 : 0, S(12));
  const ctx = { S, k, role };
  const A = (key: ActionKey) => makeAction(key, ctx);
  const queue = useActionQueue((['exPapers', 'exInvig', 'exCond'] as ActionKey[]).map(A).filter((x): x is ActionItem => !!x));

  const pre: Kpi[] = [
    { label: 'Papers approved', icon: 'file', value: `${nf(S(199))}/${nf(S(275))}`, meta: `▼ ${nf(S(76))} pending`, metaTone: 'danger', ring: 72 },
    { label: 'Forms received', icon: 'task', value: '81%', ring: 81 },
    { label: 'Eligible so far', icon: 'check', value: '77%', ring: 77 },
    { label: 'Slot conflicts', icon: 'alert', value: nf(conflicts), tone: 'warning' },
    { label: 'Seat shortfalls', icon: 'building', value: pune ? nf(Math.max(1, S(3))) : '0', meta: pune ? 'Pune sessions' : 'none in scope', tone: pune ? 'danger' : undefined },
    { label: 'Open invigilation', icon: 'users', value: nf(S(79)) },
  ];
  const post: Kpi[] = [
    { label: 'Evaluated', icon: 'check', value: '85%', ring: 85 },
    { label: 'Scripts left', icon: 'file', value: nf(S(235)) },
    { label: 'Marks missing', icon: 'alert', value: nf(Math.max(1, S(21))), tone: 'warning' },
    { label: 'Moderation due', icon: 'layers', value: nf(S(69)) },
    { label: 'Ready by 20 Dec', icon: 'exam', value: dept ? '3/3' : '13/16', meta: dept ? 'all on track' : '3 will miss', metaTone: dept ? undefined : 'danger' },
    { label: 'Full publication', icon: 'calendar', value: '7 Jan', meta: '2027' },
  ];
  const top = (
    <>
      <div>
        <div className={s.cycle}>
          <Badge tone="info">END-ODD-26</Badge>
          <span className="body-sm text-secondary">Pre-exam readiness · exams 27 Jan to 12 Feb 2027 · results target 10 Mar</span>
        </div>
        <KpiCards items={pre} label="End odd semester readiness" className={s.kpis6} />
      </div>
      <div>
        <div className={s.cycle}>
          <Badge tone="warning">SUP-EVEN-26</Badge>
          <span className="body-sm text-secondary">Supplementary evaluation in progress</span>
        </div>
        <KpiCards items={post} label="Supplementary evaluation" className={s.kpis6} />
      </div>
    </>
  );
  const findings: Finding<Tab>[] = [
    {
      title: `${nf(S(76))} question papers are not approved, 9 days late`,
      observed: dept ? 'BCA 2 late, B.Tech CSE 2 late; 2 not yet submitted.' : 'Law 17, ECE 10, Mechanical 10; 28 not yet submitted.',
      why: 'Printing and moderation need approved papers 14 days before the first exam.',
      rec: dept ? 'Chase the two course owners and set a 23 Dec cut-off.' : 'Escalate to the three HoDs and set a 23 Dec cut-off.',
      tab: 'readiness',
      action: A('exPapers'),
    },
    {
      title: dept ? 'All Computing programmes are on track for 20 Dec' : '3 programmes miss 20 Dec at the current evaluation rate',
      observed: dept ? `${nf(S(235))} scripts left across three programmes.` : 'BA LL.B. is slowest with 74 scripts left.',
      why: dept ? 'Keeps SUP-EVEN-26 publication on 7 Jan.' : 'Results for SUP-EVEN-26 slip past 7 Jan.',
      rec: dept ? 'No action needed; keep the current pace.' : 'Add two evaluators for BA LL.B., Mechanical and Civil.',
      tab: 'results',
      action: A('exLate'),
    },
    {
      title: `${nf(S(1668))} registrations head to eligibility decisions before 15 Jan`,
      observed: `${nf(S(213))} projected ineligible; ${nf(S(1455))} in the condonation band.`,
      why: 'Condonation requests need a decision window before hall tickets.',
      rec: 'Open the condonation window now and notify the band.',
      tab: 'eligibility',
      action: A('exCond'),
    },
    {
      title: pune ? '3 Pune sessions are over seating capacity' : 'No seating shortfalls in your scope',
      observed: pune ? '28 Jan FN 567/504, 4 Feb FN 567/504, 6 Feb FN 511/504.' : 'All sessions fit their rooms.',
      why: 'Candidates without a seat cannot sit the paper.',
      rec: 'Add Block C hall on those mornings or move one paper to evening.',
      tab: 'timetable',
      action: A('exSeat'),
    },
  ];
  const changes: Change[] = [
    { metric: 'Question papers approved', prev: 142, now: 199, kind: 'num', goodWhen: 'up' },
    { metric: 'Registration forms received', prev: 62, now: 81, kind: 'pct', goodWhen: 'up' },
    { metric: 'Student slot conflicts', prev: 31, now: 12, kind: 'num', goodWhen: 'down' },
    { metric: 'Scripts remaining', prev: 640, now: 235, kind: 'num', goodWhen: 'down' },
    { metric: 'Open invigilator slots', prev: 118, now: 79, kind: 'num', goodWhen: 'down' },
  ];

  return (
    <div className={s.page}>
      <PageHeader title="Examination intelligence" subtitle="Two live cycles, kept separate" kaiLine={false} />
      <ScopeChips />
      <IntelTabs items={TAB_ITEMS} value={tab} onChange={setTab} todo={queue.todo} label="Examination intelligence sections" />
      {tab === 'decisions' && <DecisionsPanel areas={['Examination']} from={{ to: '/admin/intel/exams?tab=decisions', label: 'Examination' }} />}

      {tab === 'command' && (
        <CommandCentre
          top={top}
          kpiLabel=""
          findings={findings}
          changes={changes}
          queue={queue}
          onInvestigate={setTab}
          scaleCount={S}
          changesNote="Last 4 weeks against the 4 weeks before. Counts follow the role in view."
          queueSubject="examination office"
        />
      )}

      {tab === 'readiness' && (
        <>
          <div className={s.cycle}>
            <Badge tone="info">END-ODD-26</Badge>
          </div>
          <StatStrip
            label="Readiness summary"
            stats={[
              { label: 'Papers approved', value: `${nf(S(199))}/${nf(S(275))}` },
              { label: 'Not submitted', value: nf(S(28)), tone: 'danger' },
              { label: 'Seating shortfalls', value: pune ? '3' : '0', tone: pune ? 'danger' : undefined },
              { label: 'Invigilator slots open', value: nf(S(79)) },
            ]}
          />
          <div className={s.cols}>
            <TCard title="Question papers by programme" info="Late means days past the 14 Dec submission date. Approved plus awaiting equals total.">
              <Table head={['Programme', 'Approved', 'Awaiting', 'Late', 'Not submitted']} numFrom={1} label="Question papers by programme">
                {(dept ? PAPERS.filter((p) => ['B.Tech CSE', 'B.Tech CSE (AI&ML)', 'BCA'].includes(p.name)) : PAPERS).map((p) => (
                  <tr key={p.name}>
                    <td>{p.name}</td>
                    <N>{nf(dept ? p.approved : S(p.approved))}</N>
                    <N>{nf(dept ? p.total - p.approved : S(p.total - p.approved))}</N>
                    <N>{p.late ? nf(dept ? p.late : S(p.late)) : '-'}</N>
                    <N>{p.notSubmitted ? nf(dept ? p.notSubmitted : S(p.notSubmitted)) : '-'}</N>
                  </tr>
                ))}
              </Table>
            </TCard>
            <div className={s.stack}>
              <TCard title="Sessions over seating capacity">
                {pune ? (
                  <Table head={['Session', 'Campus', 'Seated', 'Capacity', 'Over by']} numFrom={2} label="Sessions over seating capacity">
                    {SEATING.map((x) => (
                      <tr key={x.session}>
                        <td>{x.session}</td>
                        <td>{x.campus}</td>
                        <N>{x.seated}</N>
                        <N>{x.cap}</N>
                        <N>
                          <span className="text-danger">{x.seated - x.cap}</span>
                        </N>
                      </tr>
                    ))}
                  </Table>
                ) : (
                  <p className="body-sm text-secondary" style={{ padding: 16 }}>
                    None in your scope.
                  </p>
                )}
              </TCard>
              <Card>
                <CardHeader title="Registration and eligibility" />
                <HBar
                  max={100}
                  unit="%"
                  rows={[
                    { label: 'Registration forms', value: 81, text: '81%' },
                    { label: 'Provisionally eligible', value: 77, text: '77%' },
                    { label: 'Invigilator slots filled', value: 72, text: '72%' },
                  ]}
                />
              </Card>
            </div>
          </div>
        </>
      )}

      {tab === 'eligibility' && (
        <>
          <StatStrip
            label="Eligibility summary"
            stats={[
              { label: 'Registrations to decide', value: nf(S(1668)), meta: 'before 15 Jan' },
              { label: 'Provisionally eligible', value: '77%' },
              { label: 'Condonation band', value: nf(S(1455)) },
              { label: 'Projected ineligible', value: nf(S(213)), tone: 'danger' },
            ]}
          />
          <Card>
            <CardHeader title="Where the 1,668 stand" />
            <HBar
              max={1668 * k}
              rows={[
                { label: 'Condonation band', value: 1455 * k, text: nf(S(1455)), tone: 'light' },
                { label: 'Projected ineligible', value: 213 * k, text: nf(S(213)), tone: 'danger' },
              ]}
            />
            <div className={s.spread}>
              <span className="body-sm text-secondary">Decisions open on the eligibility page</span>
              <Button to="/admin/exams/eligibility">Open eligibility</Button>
            </div>
          </Card>
        </>
      )}

      {tab === 'timetable' && (
        <>
          <div className={s.cycle}>
            <Badge tone="info">END-ODD-26</Badge>
            <Badge tone="warning">Draft</Badge>
          </div>
          <StatStrip
            label="Exam scheduler summary"
            stats={[
              { label: 'Exams placed', value: `${nf(S(248))}/${nf(S(275))}` },
              { label: 'In backlog', value: nf(Math.max(1, S(27))) },
              { label: 'Days', value: '13', meta: '27 Jan to 12 Feb' },
              { label: 'Conflicts', value: nf(conflicts), tone: conflicts ? 'danger' : 'success' },
            ]}
          />
          <div className={s.cols}>
            <Card>
              <CardHeader title="Slots and rules" />
              <HBar
                max={100}
                unit="%"
                rows={[
                  { label: 'Morning 10:00 to 13:00', value: 78, text: '78% used' },
                  { label: 'Evening 15:00 to 17:00', value: 54, text: '54% used' },
                ]}
              />
              <ul className="body-sm" style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
                {['No student clash', 'Room capacity respected', 'Invigilator not on own course', '1 hour gap between sessions'].map((r) => (
                  <li key={r} className={s.row}>
                    <Badge tone="success">Rule</Badge>
                    {r}
                  </li>
                ))}
              </ul>
              <div className={s.spread}>
                <span className="body-sm text-secondary">{conflicts} conflicts to clear</span>
                <Button variant="primary" disabled={conflicts > 0}>
                  Publish timetable
                </Button>
              </div>
            </Card>
            <TCard title="Rooms and invigilator duties">
              <Table head={['Block', 'Rooms in use', 'Invigilator duties']} numFrom={1} label="Rooms and invigilator duties">
                {[
                  ['Block A', 18, 142],
                  ['Block B', 14, 118],
                  ['Block C', 12, 96],
                  ['Pune campus', 9, 74],
                ].map((r) => (
                  <tr key={r[0]}>
                    <td>{r[0]}</td>
                    <N>{r[1]}</N>
                    <N>{nf(S(r[2] as number))}</N>
                  </tr>
                ))}
              </Table>
            </TCard>
          </div>
          <TCard title="Exams that will not fit" info="KAI suggests a fix for each. Apply fixes in the timetable draft.">
            <Table head={['Exam', 'Why it does not fit', 'KAI suggested fix']} label="Exams that will not fit">
              {EXAM_NOT_FIT.map((e) => (
                <tr key={e.exam}>
                  <td>{e.exam}</td>
                  <td>{e.why}</td>
                  <td>{e.fix}</td>
                </tr>
              ))}
            </Table>
          </TCard>
        </>
      )}

      {tab === 'results' && (
        <>
          <div className={s.cycle}>
            <Badge tone="warning">SUP-EVEN-26</Badge>
            <span className="body-sm text-secondary">Evaluation</span>
          </div>
          <StatStrip
            label="Evaluation summary"
            stats={[
              { label: 'Evaluation complete', value: '85%' },
              { label: 'Scripts remaining', value: nf(S(235)) },
              { label: 'Marks missing', value: nf(Math.max(1, S(21))) },
              { label: 'Moderation pending', value: nf(S(69)) },
            ]}
          />
          <TCard title="Programmes against 20 Dec" info="Ready means scripts remaining can be cleared before 20 Dec at the current rate.">
            <Table head={['Programme', 'Scripts remaining', 'By 20 Dec']} numFrom={1} label="Programmes against 20 Dec">
              {(dept ? EVAL.filter((e) => ['B.Tech CSE', 'B.Tech CSE (AI&ML)', 'BCA'].includes(e.name)) : EVAL).map((e) => (
                <tr key={e.name}>
                  <td>{e.name}</td>
                  <N>{e.scripts ? nf(dept ? e.scripts : S(e.scripts)) : '-'}</N>
                  <N>
                    <Badge tone={e.ready ? 'success' : 'danger'}>{e.ready ? 'Ready' : 'Will miss'}</Badge>
                  </N>
                </tr>
              ))}
            </Table>
          </TCard>
          <div className={s.cycle}>
            <Badge tone="success">END-EVEN-26</Badge>
            <span className="body-sm text-secondary">Published results</span>
          </div>
          <StatStrip
            label="Published results"
            stats={[
              { label: 'Pass rate', value: '95.6%', meta: '▲ 0.3 pts' },
              { label: 'Failing one or more courses', value: nf(S(603)), meta: `of ${nf(S(3800))}`, tone: 'warning' },
            ]}
          />
        </>
      )}
    </div>
  );
}
