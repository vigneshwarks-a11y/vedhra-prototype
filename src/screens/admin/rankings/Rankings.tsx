import { allowedTabs, tabAllowed } from '@/screens/admin/roleAccess';
import { TargetStrip } from '@/screens/admin/targets/TargetStrip';
import { useCallback, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { PageHeader, Tabs, Toast } from '@/components/controls';
import { KaiNote } from '@/components/composites';
import { GAPS, INSTITUTIONS, NAAC_CRITERIA, PLANS, naacGrade, type Gap, type NaacGoalId } from '@/data/admin/rankings.sample';
import { NAAC_PREV } from '@/data/admin/naacPlan.sample';
import { ActionPlan } from '@/screens/admin/intel/IntelKit';
import { useActionDrawer } from '@/screens/admin/kit/ActionDrawer';
import { useAdminRole } from '@/screens/admin/adminRole';
import { GapsTab, evidenceItem } from './GapsTab';
import { ActionQueueCard, makeAction, useActionQueue, type ActionItem, type ActionKey } from '@/screens/admin/intel/actions';
import { NaacTab } from './NaacTab';
import { NirfTab, type Ticks } from './NirfTab';
import { NirfDataTab } from './NirfDataTab';
import { useNirfPlan } from './nirfPlanState';
import { ActionPlansTab } from './ActionPlansTab';
import { ReportsTab } from './ReportsTab';
import { DecisionsPanel } from '@/screens/admin/brief/Decisions';
import { RankingFrameworksTab } from '@/screens/admin/journeys/ranking/RankingProgramme';
import { NIRF_NOW } from './nirfNow';
import { OverviewPanels } from './OverviewPanels';
import { FrameworkDirectory } from './FrameworkDirectory';
import { Benchmarking } from './Benchmarking';
import { Timeline } from './Timeline';
import { PendingRecords } from './PendingRecords';
import s from './rankings.module.css';

type Tab = 'overview' | 'nirf' | 'data' | 'naac' | 'gaps' | 'actions' | 'decisions' | 'plans' | 'reports' | 'frameworks' | 'benchmarking' | 'timeline';
type Bar = 'overview' | 'nirf' | 'naac' | 'gaps' | 'plans' | 'reports' | 'frameworks' | 'benchmarking' | 'timeline';
/** Tabs on the bar. NIRF data, the action queue and decisions open from inside these, so the bar stays short. */
const BAR_OF: Record<Tab, Bar> = { overview: 'overview', nirf: 'nirf', data: 'nirf', naac: 'naac', gaps: 'gaps', actions: 'gaps', decisions: 'overview', plans: 'plans', reports: 'reports', frameworks: 'frameworks', benchmarking: 'benchmarking', timeline: 'timeline' };

/**
 * Admin · Rankings and accreditation (/admin/rankings?tab=nirf|naac|gaps). NIRF journey and plans, NAAC criteria and milestones,
 * and the evidence still missing. Super admin sees every institution first; a department head sees only what their school feeds.
 */
export function Rankings() {
  const role = useAdminRole();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const raw = (['overview', 'nirf', 'data', 'naac', 'gaps', 'actions', 'decisions', 'plans', 'reports', 'frameworks', 'benchmarking', 'timeline'].includes(params.get('tab') ?? '') ? params.get('tab') : 'overview') as Tab;
  // Role-based tabs: a persona without the NIRF tab lands on the overview
  const tab = (tabAllowed(role.key, 'rankings', BAR_OF[raw]) ? raw : 'overview') as Tab;
  const planParam = params.get('plan');
  const [openPlan, setOpenPlan] = useState<string | null>(PLANS.some((p) => p.id === planParam) ? planParam : null);
  const plan = useNirfPlan();
  const pendingUpdates = Object.values(plan.acts).filter((a) => a.update?.pending).length;
  const [naacGoal, setNaacGoal] = useState<NaacGoalId>('a');
  const [ticks, setTicks] = useState<Ticks>(() => Object.fromEntries(PLANS.map((p) => [p.id, p.steps.map(() => false)])));
  const [toast, setToast] = useState<{ message: string; action?: { label: string; onClick: () => void } } | null>(null);
  const [gaps, setGaps] = useState<Gap[]>(GAPS);
  const ctx = { S: (v: number) => v, k: 1, role };
  const queue = useActionQueue(
    [evidenceItem(GAPS.filter((g) => g.status !== 'done' && (role.id !== 'dept' || g.dept))), ...(['rkScopus', 'rkSurvey', 'rkNaac'] as ActionKey[]).map((x) => makeAction(x, ctx))].filter((x): x is ActionItem => !!x),
  );

  const closeToast = useCallback(() => setToast(null), []);
  const go = (t: Tab) => setParams({ tab: t }, { replace: true });
  const nirfTabs = (
    <Tabs<'nirf' | 'data'>
          label="Ranking views"
          value={tab as 'nirf' | 'data'}
          onChange={go}
          items={[
            { id: 'nirf', label: 'Score and goal' },
            { id: 'data', label: 'Data and actions', count: pendingUpdates || undefined },
          ]}
        />
  );
  const subtitle = role.id === 'super' ? `${role.scopeShort} · ${role.institutions.length} institutions` : role.scopeShort;

  return (
    <div className={s.page}>
      <PageHeader title="Ranking and Accreditation" subtitle={`${subtitle} · NIRF, NAAC, NBA, QS and THE, and what to do to improve each`} kaiLine={false}
        actions={
          <Button variant="ai" onClick={() => navigate('/admin/kai/accreditation')}>
            Ask KAI about ranking and accreditation
          </Button>
        }
      />
      <KaiNote source={<>Built from faculty, research, placement and evidence records in the portal. Rank bands come from last year's published NIRF and the 2021 NAAC result.</>}>
        KAI estimate, not an official score
      </KaiNote>
      <Tabs<Bar>
        label="Ranking and Accreditation views"
        value={BAR_OF[tab]}
        onChange={go}
        items={allowedTabs(role.key, 'rankings', [
          { id: 'overview' as const, label: 'Overview' },
          { id: 'frameworks' as const, label: 'Frameworks' },
          { id: 'nirf' as const, label: 'Ranking (NIRF)', count: pendingUpdates || undefined },
          { id: 'naac' as const, label: 'Accreditation (NAAC)' },
          { id: 'benchmarking' as const, label: 'Benchmarking' },
          { id: 'gaps' as const, label: 'Evidence', count: queue.todo || undefined },
          { id: 'timeline' as const, label: 'Timeline' },
          { id: 'plans' as const, label: 'Action plans' },
          { id: 'reports' as const, label: 'Reports' },
        ])}
      />
      {tab === 'overview' && (
        <>
          <Overview go={go} />
          <TargetStrip ids={['ranking']} />
          <OverviewPanels />
        </>
      )}
      {tab === 'data' && (
        <Tabs<'nirf' | 'data'>
          label="Ranking views"
          value={tab}
          onChange={go}
          items={[
            { id: 'nirf', label: 'Score and goal' },
            { id: 'data', label: 'Data and actions', count: pendingUpdates || undefined },
          ]}
        />
      )}
      {tab === 'nirf' && <NirfTab subTabs={nirfTabs} role={role} plan={plan} ticks={ticks} setTicks={setTicks} openPlan={openPlan} setOpenPlan={setOpenPlan} notify={(message, action) => setToast({ message, action })} />}
      {tab === 'data' && <NirfDataTab role={role} plan={plan} notify={(message) => setToast({ message })} />}
      {tab === 'naac' && <NaacTab role={role} goal={naacGoal} setGoal={setNaacGoal} gaps={gaps} />}
      {tab === 'gaps' && <GapsTab role={role} gaps={gaps} setGaps={setGaps} notify={(message, action) => setToast({ message, action })} />}
      {tab === 'gaps' && <PendingRecords />}
      {(tab === 'gaps' || tab === 'actions') && <ActionQueueCard queue={queue} subject="IQAC and the rankings office" />}
      {tab === 'frameworks' && (
        <>
          <FrameworkDirectory />
          <RankingFrameworksTab />
        </>
      )}
      {tab === 'benchmarking' && <Benchmarking />}
      {tab === 'timeline' && <Timeline />}
      {tab === 'plans' && <ActionPlansTab role={role} notify={(message) => setToast({ message })} />}
      {tab === 'reports' && <ReportsTab role={role} notify={(message) => setToast({ message })} />}
      {tab === 'decisions' && <DecisionsPanel areas={['Rankings']} from={{ to: '/admin/rankings?tab=decisions', label: 'Ranking and Accreditation' }} />}
      {toast && (
        <Toast
          message={toast.message}
          action={
            toast.action && {
              label: toast.action.label,
              onClick: () => {
                toast.action!.onClick();
                closeToast();
              },
            }
          }
          tone="success"
          onClose={closeToast}
        />
      )}
    </div>
  );
}

/** One look at both: where the ranking and the accreditation grade stand, where KAI expects them, and the next three things to do. */
function Overview({ go }: { go: (t: Tab) => void }) {
  const drawer = useActionDrawer();
  const role = useAdminRole();
  const inst = INSTITUTIONS[0];
  const marks = NAAC_CRITERIA.reduce((a, c) => a + c.today, 0);
  const cg = (marks / 1000) * 4;
  const openGaps = GAPS.filter((g) => g.status !== 'done' && (role.id !== 'dept' || g.dept));
  const A = (k: ActionKey) => makeAction(k, { S: (v: number) => v, k: 1, role });
  return (
    <>
      <div className={s.ovPair}>
        <button type="button" className={s.ovCard} onClick={() => go('nirf')}>
          <span className="caption-overline text-tertiary">Ranking · NIRF {inst.category}</span>
          <span className={s.ovBig}>
            <span className="numeric-xl tabular text-primary">{NIRF_NOW.rank}</span>
            <span className="body-sm text-secondary">predicted · was #{NIRF_NOW.prevRank}</span>
          </span>
          <span className={s.ovBar} aria-hidden>
            <span style={{ width: `${(inst.today / (inst.goal ?? 50)) * 100}%` }} />
          </span>
          <span className="body-sm text-secondary">
            Score <b className="text-primary tabular">{inst.today}</b> today · {inst.goalLabel} needs <b className="text-primary tabular">{inst.goal}</b>
          </span>
          <span className={`label-md ${s.ovLink}`}>Open ranking →</span>
        </button>
        <button type="button" className={s.ovCard} onClick={() => go('naac')}>
          <span className="caption-overline text-tertiary">Accreditation · NAAC</span>
          <span className={s.ovBig}>
            <span className="numeric-xl tabular text-primary">{naacGrade(cg)}</span>
            <span className="body-sm text-secondary">
              predicted · CGPA {cg.toFixed(2)} · was {NAAC_PREV.grade} in {NAAC_PREV.year}
            </span>
          </span>
          <span className={s.ovBar} aria-hidden>
            <span style={{ width: `${(cg / 3.26) * 100}%` }} />
          </span>
          <span className="body-sm text-secondary">
            A+ needs CGPA <b className="text-primary tabular">3.26</b> · next step: SSR due 30 Jan 2027
          </span>
          <span className={`label-md ${s.ovLink}`}>Open accreditation →</span>
        </button>
      </div>
      <ActionPlan
        drawer={drawer}
        basis={`${openGaps.length} pieces of evidence are still missing. These three move both scores the most.`}
        steps={[
          { title: 'Link 38 Scopus papers to author IDs', detail: 'Lifts NIRF Research (+0.9) and NAAC Criterion 3. KAI emails each author with their unlinked papers.', owner: 'Prof. Farhan Qureshi', due: '15 Jan', impact: '+0.9 NIRF score', cta: 'Request evidence', action: A('rkScopus') },
          { title: 'Run the alumni and employer survey', detail: 'Perception is the weakest NIRF area (68% of peers). KAI sends the survey and chases replies.', owner: 'Placement cell', due: '20 Jan', impact: '+0.3 NIRF score', cta: 'Send survey', action: A('rkSurvey') },
          { title: 'Remind NAAC criterion owners of the SSR milestone', detail: 'Each owner gets the metrics still missing proof in their criterion.', owner: 'IQAC', due: '30 Jan', cta: 'Send reminder', action: A('rkNaac') },
        ]}
      />
      <p className="body-sm text-secondary">
        <button type="button" className={s.textLink} onClick={() => go('gaps')}>
          See all {openGaps.length} pieces of evidence to collect and upload →
        </button>
      </p>
      {drawer.node}
    </>
  );
}
