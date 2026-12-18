import { Card } from '@/components/composites';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { useAdminRole } from '@/screens/admin/adminRole';
import { holderIsMe, levelOf, useAssignments, type Assignment } from '@/screens/admin/assign/assignStore';
import { statusOf, totalCost, draftFor, usePlans } from './planStore';
import s from './retention.module.css';

/** On an objective in Tasks: the way into Plan with KAI for whoever holds it, and where the plan is for everyone else */
export const isObjective = (a: Assignment) => a.kind === 'objective';

export function ObjectivePanel({ a }: { a: Assignment }) {
  const role = useAdminRole();
  const st = useAssignments();
  const ps = usePlans();
  const status = statusOf(a, st, ps);
  const d = draftFor(a, ps);
  const mine = holderIsMe(a.holder, role.key);
  const label = { draft: ps[a.id] ? 'Draft, not yet approved' : 'No plan yet', approved: 'Approved, actions not yet assigned', sent: 'Sent to the Chairman for approval', returned: 'Sent back by the Chairman', assigned: `Assigned · ₹${totalCost(d.rows)} lakh` }[status];
  return (
    <Card>
      <div className={s.inline}>
        <h2 className="heading-sm">Plan with KAI</h2>
        <Badge tone={status === 'assigned' ? 'success' : status === 'returned' ? 'danger' : 'info'}>{label}</Badge>
        <span className={s.grow} />
        {!mine && <span className="body-xs text-secondary">With the {levelOf(a.holder)}</span>}
        <Button size="sm" variant={mine && status !== 'assigned' ? 'ai' : 'secondary'} to={`/admin/plan/${a.id}`}>
          {status === 'assigned' ? 'Open the plan' : mine ? (ps[a.id] ? 'Continue the plan with KAI' : 'Plan with KAI') : 'See the plan'}
        </Button>
      </div>
      <p className="body-xs text-tertiary">Actions, owners, cost and impact by school · above your limit it goes to the Chairman</p>
    </Card>
  );
}
