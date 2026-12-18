import { Badge } from '@/components/primitives';
import { Button } from '@/components/Button';
import type { Assignment } from '@/screens/admin/assign/assignStore';
import { N, Table, nf } from '@/screens/admin/intel/IntelKit';
import { fmtTarget, useTargets } from '@/screens/admin/targets/targetStore';
import { INTAKE_CHAIR_ITEM, INTAKE_VC_ITEM, SEATFILL_ITEM, type TargetLine } from './intakeModel';
import j from './journey.module.css';

export const isIntakeTask = (a: Assignment) => [INTAKE_VC_ITEM, INTAKE_CHAIR_ITEM, SEATFILL_ITEM].includes(a.itemId);

/** On the intake approval (VC, Chairman) and the seat-fill objective (Admissions Head): the target by programme */
export function IntakePanel({ a }: { a: Assignment }) {
  const t = useTargets().intake;
  const lines = (a.data?.lines as TargetLine[] | undefined) ?? [];
  const seat = a.itemId === SEATFILL_ITEM;
  return (
    <section className={j.card} aria-label="Intake target by programme">
      <div className={j.spread}>
        <h2 className="heading-sm">{seat ? 'Approved target by programme' : 'Proposed target by programme'}</h2>
        <Badge tone={t.status === 'approved' && t.next != null ? 'success' : t.status === 'returned' ? 'danger' : 'warning'}>
          {t.status === 'approved' && t.next != null ? `${fmtTarget('intake', t.next)} approved` : t.status === 'returned' ? 'Sent back' : t.status === 'withChairman' ? 'With the Chairman' : 'With the Vice-Chancellor'}
        </Badge>
      </div>
      {lines.length > 0 && (
        <Table head={['Programme', 'Seats 2026', 'KAI forecast', 'Capacity', 'Target']} numFrom={1} label="Target by programme">
          {lines.map((l) => (
            <tr key={l.prog}>
              <td>{l.prog}</td>
              <N>{nf(l.seats)}</N>
              <N>{nf(l.forecast)}</N>
              <N>{nf(l.capacity)}</N>
              <N>{nf(l.proposed)}</N>
            </tr>
          ))}
        </Table>
      )}
      <div className={j.row}>
        <Button variant="secondary" to={seat ? '/admin/intel/admissions?tab=seats' : '/admin/intel/admissions?tab=target'}>
          {seat ? 'Open seat fill' : 'Open the intake target'}
        </Button>
      </div>
    </section>
  );
}
