import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { PageHeader, Tabs, Toast } from '@/components/controls';
import { KaiNote } from '@/components/composites';
import { GAPS, PLANS, type Gap, type NaacGoalId } from '@/data/admin/rankings.sample';
import { useAdminRole } from '@/screens/admin/adminRole';
import { GapsTab, evidenceItem } from './GapsTab';
import { ActionQueueCard, makeAction, useActionQueue, type ActionItem, type ActionKey } from '@/screens/admin/intel/actions';
import { NaacTab } from './NaacTab';
import { NirfTab, type Ticks } from './NirfTab';
import { NirfDataTab } from './NirfDataTab';
import { useNirfPlan } from './nirfPlanState';
import { DecisionsPanel } from '@/screens/admin/brief/Decisions';
import s from './rankings.module.css';

type Tab = 'nirf' | 'data' | 'naac' | 'gaps' | 'actions' | 'decisions';

/**
 * Admin · Rankings and accreditation (/admin/rankings?tab=nirf|naac|gaps). NIRF journey and plans, NAAC criteria and milestones,
 * and the evidence still missing. Super admin sees every institution first; a department head sees only what their school feeds.
 */
export function Rankings() {
  const role = useAdminRole();
  const [params, setParams] = useSearchParams();
  const tab = (['nirf', 'data', 'naac', 'gaps', 'actions', 'decisions'].includes(params.get('tab') ?? '') ? params.get('tab') : 'nirf') as Tab;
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
  const subtitle = role.id === 'super' ? `${role.scopeShort} · ${role.institutions.length} institutions` : role.scopeShort;

  return (
    <div className={s.page}>
      <PageHeader title="Rankings and accreditation" subtitle={subtitle} kaiLine={false} />
      <KaiNote source={<>Built from faculty, research, placement and evidence records in the portal. Rank bands come from last year's published NIRF and the 2021 NAAC result.</>}>
        KAI estimate, not an official score
      </KaiNote>
      <Tabs<Tab>
        label="Rankings views"
        value={tab}
        onChange={go}
        items={[
          { id: 'nirf', label: 'NIRF ranking' },
          { id: 'data', label: 'NIRF data and actions', count: pendingUpdates || undefined },
          { id: 'naac', label: 'NAAC accreditation' },
          { id: 'gaps', label: 'Evidence gaps' },
          { id: 'actions', label: 'Action queue', count: queue.todo },
          { id: 'decisions', label: 'Decisions' },
        ]}
      />
      {tab === 'nirf' && <NirfTab role={role} plan={plan} ticks={ticks} setTicks={setTicks} openPlan={openPlan} setOpenPlan={setOpenPlan} notify={(message, action) => setToast({ message, action })} />}
      {tab === 'data' && <NirfDataTab role={role} plan={plan} notify={(message) => setToast({ message })} />}
      {tab === 'naac' && <NaacTab role={role} goal={naacGoal} setGoal={setNaacGoal} gaps={gaps} />}
      {tab === 'gaps' && <GapsTab role={role} gaps={gaps} setGaps={setGaps} notify={(message, action) => setToast({ message, action })} />}
      {tab === 'actions' && <ActionQueueCard queue={queue} subject="IQAC and the rankings office" />}
      {tab === 'decisions' && <DecisionsPanel areas={['Rankings']} from={{ to: '/admin/rankings?tab=decisions', label: 'Rankings and accreditation' }} />}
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
