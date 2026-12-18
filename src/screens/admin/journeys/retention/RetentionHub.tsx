import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { PageHeader, Tabs } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { useAdminRole } from '@/screens/admin/adminRole';
import { chainOf, levelOf, useAssignments } from '@/screens/admin/assign/assignStore';
import { RETENTION_TARGET, retentionObjective, useJourney } from '@/data/shared/retentionJourney';
import { CohortAssign } from './CohortAssign';
import { EarlyWarning } from './EarlyWarning';
import { FeedbackLoad } from './FeedbackLoad';
import { GoalProgress, ProgressReport, RecoveryProgress } from './Progress';
import { WorkloadAgent } from './WorkloadAgent';
import s from './retention.module.css';

type Tab = 'goal' | 'report' | 'attention' | 'recovery' | 'early' | 'workload' | 'feedback';
/** Each role's screens from its row of the overall flow, named as there */
const TABS: Record<string, [Tab, string][]> = {
  super: [['goal', 'Goal progress'], ['early', 'Early warning agent']],
  vc: [['goal', 'Goal progress'], ['early', 'Early warning agent']],
  dean: [['report', 'Progress report'], ['early', 'Early warning agent'], ['feedback', 'Faculty feedback and load']],
  dept: [['attention', 'Students needing attention'], ['workload', 'Workload agent'], ['recovery', 'Recovery progress'], ['early', 'Early warning agent']],
};

/**
 * Retention to 96% (Journey 1): the VC's Goal progress, the Dean's Progress report and Faculty feedback and load, the
 * HOD's Students needing attention, Workload agent and Recovery progress, and the early warning agent for all three.
 */
export function RetentionHub() {
  const role = useAdminRole();
  const st = useAssignments();
  useJourney();
  const tabs = TABS[role.key] ?? TABS.vc;
  const [params, setParams] = useSearchParams();
  const asked = params.get('tab') as Tab | null;
  const tab: Tab = asked && tabs.some(([t]) => t === asked) ? asked : tabs[0][0];
  const obj = retentionObjective(st);
  return (
    <div className={s.page}>
      <PageHeader
        overline={obj ? `${[...chainOf(obj, st), levelOf(obj.holder)].join(' → ')} · Objective` : 'Journey 1'}
        title={`Retention to ${RETENTION_TARGET}%`}
        subtitle="First-year retention · VC owns · Dean executes · HODs and mentors act"
        kaiLine={false}
        actions={
          <>
            {role.key === 'dean' && (
              <Button variant="secondary" to="/admin/intel/academic?tab=risk" icon="arrow-right">
                Students at risk
              </Button>
            )}
            {obj?.metric && <Badge tone="info">{`Now ${obj.metric.current}% · target ${obj.metric.target}%`}</Badge>}
          </>
        }
      />
      <Tabs label="Retention" value={tab} onChange={(t) => setParams({ tab: t }, { replace: true })} items={tabs.map(([id, label]) => ({ id, label }))} />
      {tab === 'goal' && <GoalProgress />}
      {tab === 'report' && <ProgressReport />}
      {tab === 'attention' && <CohortAssign />}
      {tab === 'recovery' && <RecoveryProgress />}
      {tab === 'early' && <EarlyWarning />}
      {tab === 'workload' && <WorkloadAgent />}
      {tab === 'feedback' && <FeedbackLoad />}
    </div>
  );
}
