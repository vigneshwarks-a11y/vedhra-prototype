import { PageHeader } from '@/components/controls';
import { Card, CardHeader } from '@/components/composites';
import { Button } from '@/components/Button';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { EVAL, EXAM_NOT_FIT, PAPERS, ROLE_K } from '@/data/admin/intel.sample';
import { EXAM_FACTS as F } from '@/data/admin/examFacts';
import { FULL_CYCLE } from '@/data/admin/examSchedule.sample';
import { allPlacements, useExamSchedule } from '@/store/examSchedule';
import { useActionDrawer } from '@/screens/admin/kit/ActionDrawer';
import { HBar, KaiBrief, SectionTabs, useScale, nf, type BriefItem } from './IntelKit';
import { makeAction, type ActionKey } from './actions';
import { ExamRiskSlice } from './riskSlices';
import s from './intel.module.css';

/**
 * Admin · Examination intelligence · Overview. Four numbers that link to their pages, the KAI brief (each finding
 * one button that acts), what will not fit in the exam timetable, and results against 20 Dec.
 * Exam timetable, Internal marks, Eligibility and Results are the section's working pages (SectionTabs).
 */
export function ExamIntel() {
  const { role, k: kGroup } = useScale();
  const dept = role.id === 'dept';
  // Exam facts are Ken42 University's own schedule (examFacts.ts derives the group figure from it), so institution roles
  // read the University's figures, as the Controller's Today does (ctl); the Chairman reads the group's
  const k = role.id === 'admin' ? ROLE_K.admin : kGroup;
  const S = (v: number) => Math.round(v * k);
  // The department's own papers (B.Tech CSE, CSE AI&ML, BCA): the same rows the HOD's Today reads
  const csPapers = PAPERS.filter((p) => ['B.Tech CSE', 'B.Tech CSE (AI&ML)', 'BCA'].includes(p.name));
  const papers = dept ? { approved: csPapers.reduce((a, p) => a + p.approved, 0), total: csPapers.reduce((a, p) => a + p.total, 0), late: csPapers.reduce((a, p) => a + p.late, 0) } : { approved: S(F.papersApproved), total: S(F.exams), late: S(F.papersLate) };
  const drawer = useActionDrawer();
  const A = (key: ActionKey) => makeAction(key, { S, k, role });
  // Placed exams come from the scheduler itself (END-ODD-26): none until the Controller builds the timetable with KAI
  const sched = useExamSchedule();
  const placed = Math.min(S(F.exams), Object.keys(allPlacements(FULL_CYCLE, sched)).length);
  const notPlaced = S(F.exams) - placed;
  const evalRows = dept ? EVAL.filter((e) => ['B.Tech CSE', 'B.Tech CSE (AI&ML)', 'BCA'].includes(e.name)) : EVAL;

  const kpis: Kpi[] = [
    { label: 'Exam timetable', icon: 'calendar', value: `${nf(placed)}/${nf(S(F.exams))}`, meta: placed ? 'exams placed' : 'exams placed · not scheduled yet', metaTone: placed ? undefined : 'danger', ring: Math.round((placed / Math.max(1, S(F.exams))) * 100), to: '/admin/exams/cycles' },
    { label: 'Question papers approved', icon: 'file', value: `${nf(papers.approved)}/${nf(papers.total)}`, meta: `${nf(papers.late)} late by ${F.daysLate} days`, metaTone: 'danger', ring: Math.round((papers.approved / papers.total) * 100), tone: 'warning' },
    { label: 'Eligible so far', icon: 'check', value: `${F.eligiblePct}%`, meta: `${nf(S(F.toDecide))} to decide by ${F.hallTickets}`, ring: F.eligiblePct, to: '/admin/exams/eligibility' },
    { label: 'Results ready by 20 Dec', icon: 'exam', value: dept ? '3/3' : '13/16', meta: dept ? 'all on track' : '3 programmes will miss', metaTone: dept ? 'success' : 'danger', to: '/admin/exams/results' },
  ];
  const brief: BriefItem[] = [
    {
      title: notPlaced ? `${nf(notPlaced)} exams are not placed yet` : `All ${nf(placed)} exams are placed`,
      line: `${F.cycle} starts ${F.start}. KAI places the rest, checks every student for clashes and assigns rooms and invigilators.`,
      tone: 'danger',
      cta: { label: 'Create exam timetable with KAI', to: '/admin/kai/exam-schedule', kai: true },
      more: { label: 'Open draft', to: '/admin/exams/cycles' },
    },
    {
      title: `${nf(papers.total - papers.approved)} question papers are not approved, ${F.daysLate} days late`,
      line: 'Law 17, ECE 10, Mechanical 10. Printing needs them 14 days before the first exam.',
      tone: 'danger',
      cta: { label: 'Remind paper setters', action: A('exPapers') },
    },
    {
      title: `${nf(S(F.condonationBand))} students are in the condonation band`,
      line: `They can sit the exam with a valid reason. Ask each for documents before hall tickets on ${F.hallTickets}.`,
      tone: 'warning',
      cta: { label: 'Notify students', action: A('exCond') },
      more: { label: 'Eligibility', to: '/admin/exams/eligibility' },
    },
    ...(dept
      ? []
      : [
          {
            title: '3 programmes will miss the 20 Dec results date',
            line: 'BA LL.B. is slowest with 74 scripts left; Mechanical and Civil follow.',
            tone: 'warning' as const,
            cta: { label: 'Remind evaluators', action: A('exLate') },
          },
        ]),
  ];

  return (
    <div className={s.page}>
      <SectionTabs section="exams" />
      <PageHeader
        title="Examination overview"
        subtitle={`${role.scopeShort} · END-ODD-26 exams 27 Jan to 12 Feb · SUP-EVEN-26 evaluation`}
        kaiLine={false}
        actions={
          // Overall user flow: Examination intelligence opens the scheduling agent
          <>
            <Button to="/admin/explore/domain/academic-performance">Compare institutions</Button>
            <Button variant="ai" to="/admin/kai/exam-schedule">
              Open the scheduling agent
            </Button>
          </>
        }
      />
      <KpiCards items={kpis} label="Examination key figures" className={`${s.kpis} ${s.kpiHi}`} />
      <KaiBrief items={brief} drawer={drawer} note="From exam cycles, question papers, registrations and evaluation" />
      <div className={s.mini}>
        <Card className={s.tableCard}>
          <CardHeader title="Exams that won’t fit yet" link={{ label: 'Exam timetable', to: '/admin/exams/cycles' }} />
          <ul className={s.riskList}>
            {EXAM_NOT_FIT.map((e) => (
              <li key={e.exam} className={s.riskRow} style={{ gridTemplateColumns: 'minmax(0,1fr) auto' }}>
                <div className={s.fBody}>
                  <p className="label-md text-primary">{e.exam}</p>
                  <p className="body-xs text-secondary">
                    {e.why} · <span className="text-primary">KAI: {e.fix}</span>
                  </p>
                </div>
                <Button size="sm" to="/admin/kai/exam-schedule">
                  Fix
                </Button>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <CardHeader title="Scripts left to evaluate" link={{ label: 'Results', to: '/admin/exams/results' }} />
          <HBar
            max={Math.max(...evalRows.map((e) => e.scripts || 0), 1)}
            rows={evalRows
              .filter((e) => e.scripts)
              .sort((a, b) => b.scripts - a.scripts)
              .slice(0, 6)
              .map((e) => ({ label: e.name, value: e.scripts, text: `${e.scripts}${e.ready ? '' : ' · late'}`, tone: e.ready ? 'brand' : 'danger' }))}
          />
        </Card>
      </div>
      {/* Exam-eligibility slice of KAI's early warning: the Controller's own view (no Students at risk access) */}
      {role.key === 'exams' && <ExamRiskSlice scope="ku" />}
      {drawer.node}
    </div>
  );
}
