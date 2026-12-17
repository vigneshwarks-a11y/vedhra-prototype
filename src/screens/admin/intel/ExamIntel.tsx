import { PageHeader } from '@/components/controls';
import { Card, CardHeader } from '@/components/composites';
import { Button } from '@/components/Button';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { EVAL, EXAM_NOT_FIT } from '@/data/admin/intel.sample';
import { useActionDrawer } from '@/screens/admin/kit/ActionDrawer';
import { HBar, KaiBrief, SectionTabs, useScale, nf, type BriefItem } from './IntelKit';
import { makeAction, type ActionKey } from './actions';
import s from './intel.module.css';

/**
 * Admin · Examination intelligence · Overview. Four numbers that link to their pages, the KAI brief (each finding
 * one button that acts), what will not fit in the exam timetable, and results against 20 Dec.
 * Exam timetable, Internal marks, Eligibility and Results are the section's working pages (SectionTabs).
 */
export function ExamIntel() {
  const { role, k, S } = useScale();
  const dept = role.id === 'dept';
  const drawer = useActionDrawer();
  const A = (key: ActionKey) => makeAction(key, { S, k, role });
  const conflicts = Math.max(dept ? 1 : 0, S(12));
  const evalRows = dept ? EVAL.filter((e) => ['B.Tech CSE', 'B.Tech CSE (AI&ML)', 'BCA'].includes(e.name)) : EVAL;

  const kpis: Kpi[] = [
    { label: 'Exam timetable', icon: 'calendar', value: `${nf(S(248))}/${nf(S(275))}`, meta: `exams placed · ${conflicts} clashes`, metaTone: 'danger', ring: 90, to: '/admin/exams/cycles' },
    { label: 'Question papers approved', icon: 'file', value: `${nf(S(199))}/${nf(S(275))}`, meta: `${nf(S(76))} late by 9 days`, metaTone: 'danger', ring: 72, tone: 'warning' },
    { label: 'Eligible so far', icon: 'check', value: '77%', meta: `${nf(S(1668))} to decide by 15 Jan`, ring: 77, to: '/admin/exams/eligibility' },
    { label: 'Results ready by 20 Dec', icon: 'exam', value: dept ? '3/3' : '13/16', meta: dept ? 'all on track' : '3 programmes will miss', metaTone: dept ? 'success' : 'danger', to: '/admin/exams/results' },
  ];
  const brief: BriefItem[] = [
    {
      title: `${nf(Math.max(1, S(27)))} exams are not placed and ${conflicts} clash`,
      line: 'END-ODD-26 starts 27 Jan. KAI places the rest, checks every student for clashes and assigns rooms and invigilators.',
      tone: 'danger',
      cta: { label: 'Create exam timetable with KAI', to: '/admin/kai/exam-schedule', kai: true },
      more: { label: 'Open draft', to: '/admin/exams/cycles' },
    },
    {
      title: `${nf(S(76))} question papers are not approved, 9 days late`,
      line: 'Law 17, ECE 10, Mechanical 10. Printing needs them 14 days before the first exam.',
      tone: 'danger',
      cta: { label: 'Remind paper setters', action: A('exPapers') },
    },
    {
      title: `${nf(S(1455))} students are in the condonation band`,
      line: 'They can sit the exam with a valid reason. Ask each for documents before hall tickets on 15 Jan.',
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
      <PageHeader title="Examination overview" subtitle={`${role.scopeShort} · END-ODD-26 exams 27 Jan to 12 Feb · SUP-EVEN-26 evaluation`} kaiLine={false} />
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
      {drawer.node}
    </div>
  );
}
