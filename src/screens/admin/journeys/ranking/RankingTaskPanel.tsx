import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { Input, Toast } from '@/components/controls';
import { useAdminRole } from '@/screens/admin/adminRole';
import { holderIsMe, useAssignments, type Assignment } from '@/screens/admin/assign/assignStore';
import { ProgrammeCard } from './RankingProgramme';
import { isRankingItem, journeyOf, programmeOf, taskProgress } from './rankingJourney';
import s from './ranking.module.css';

export const isRankingTask = isRankingItem;

/**
 * Journey 3 on a task in Tasks: the VC sees the programme and requests evidence; an owner (Dean of Research,
 * Placement Head, IQAC through the Dean, HOD, faculty) reports progress, which rolls up to the predicted score and the
 * Chairman's cockpit.
 */
export function RankingTaskPanel({ a }: { a: Assignment }) {
  const st = useAssignments();
  const role = useAdminRole();
  const j = journeyOf(a);
  const mine = a.status === 'open' && holderIsMe(a.holder, role.key);
  const [val, setVal] = useState(String(a.metric?.current ?? ''));
  const [note, setNote] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const close = useCallback(() => setToast(null), []);
  if (j === 'ranking-programme') return <ProgrammeCard compact={false} />;
  if (!a.metric) return null;
  const prog = programmeOf(undefined, st);
  const submit = () => {
    const v = Number(val);
    if (Number.isNaN(v)) return;
    taskProgress(a, v, role.key, note || undefined);
    setNote('');
    const p = programmeOf(undefined);
    setToast(p?.metric ? `Progress saved. ${p.metric.label} now ${p.metric.current} against ${p.metric.target}.` : 'Progress saved. It rolls up to whoever assigned it.');
  };
  return (
    <section className={s.panel} aria-label="Report progress">
      <h2 className="heading-sm">Report progress</h2>
      <p className="body-sm text-secondary">{`${a.metric.label}: ${a.metric.current} of ${a.metric.target} · from ${a.metric.baseline}`}</p>
      <p className="body-xs text-tertiary">{prog?.metric ? `Rolls up to the ranking programme: ${prog.metric.current} of ${prog.metric.target}` : 'Rolls up to whoever assigned it'}</p>
      {mine ? (
        <div className={s.row}>
          <Input aria-label={a.metric.label} type="number" width={120} value={val} onChange={(e) => setVal(e.target.value)} />
          <Input aria-label="What changed" placeholder="What changed (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
          <Button variant="primary" icon="check" onClick={submit}>
            Save progress
          </Button>
          {role.key === 'research' && (
            <Button variant="secondary" to="/admin/research/assign">
              Assign to faculty
            </Button>
          )}
        </div>
      ) : (
        <p className="body-xs text-tertiary">The holder reports progress.</p>
      )}
      {toast && <Toast message={toast} tone="success" onClose={close} />}
    </section>
  );
}
