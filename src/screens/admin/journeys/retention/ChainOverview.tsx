import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/primitives';
import { assignerOf, childrenOf, dueLabel, levelOf, metricProgress, shortName, useAssignments, type Assignment } from '@/screens/admin/assign/assignStore';
import { flagsOf } from './Progress';
import s from './retention.module.css';

const KIND: Record<string, string> = { objective: 'Objective', plan: 'Plan', action: 'Action', task: 'Task', approval: 'Approval' };

function Node({ a, st, depth }: { a: Assignment; st: ReturnType<typeof useAssignments>; depth: number }) {
  const kids = childrenOf(a.id, st).filter((k) => k.kind !== 'approval');
  // Below the actions (one task per student) the rows stay folded, unless KAI flags one of them
  const [open, setOpen] = useState(depth < 2 || kids.some((k) => flagsOf([k]).length > 0));
  const f = flagsOf([a])[0];
  const p = metricProgress(a);
  return (
    <li>
      <div className={s.node}>
        <Badge tone="neutral">{KIND[a.kind ?? 'task']}</Badge>
        <Link to={`/admin/assigned/${a.id}`} className={`label-sm ${s.clamp}`} title={a.title}>
          {a.title}
        </Link>
        <span className="body-xs text-secondary">
          {levelOf(a.holder) === shortName(a.holder) ? shortName(a.holder) : `${levelOf(a.holder)} · ${shortName(a.holder)}`}
          {a.metric ? ` · ${a.metric.current}${a.metric.unit ?? ''} of ${a.metric.target}${a.metric.unit ?? ''}` : ''}
          {p !== undefined ? ` (${Math.round(p * 100)}%)` : ''} · due {dueLabel(a.due)}
        </span>
        {a.status === 'done' ? <Badge tone="success">Done</Badge> : f ? <Badge tone={f.tone}>{`KAI: ${f.label}`}</Badge> : null}
      </div>
      {kids.length > 0 && !open && (
        <button type="button" className={`body-xs ${s.more}`} onClick={() => setOpen(true)}>
          Show {kids.length} {kids.length === 1 ? 'item' : 'items'} under it
        </button>
      )}
      {kids.length > 0 && open && (
        <ul className={s.tree}>
          {kids.map((k) => (
            <Node key={k.id} a={k} st={st} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  );
}

/**
 * Tasks → Assigned by me: where each piece of work sits in the chain (objective → plan → action → task), with KAI's
 * flag on anything overdue or slipping. Shown when something you assigned has been passed on.
 */
export function ChainOverview({ me }: { me: string }) {
  const st = useAssignments();
  const tops = Object.values(st).filter((a) => !a.parentId && a.kind !== 'approval' && assignerOf(a) === me && childrenOf(a.id, st).length > 0);
  if (!tops.length) return null;
  const all = (a: Assignment): Assignment[] => [a, ...childrenOf(a.id, st).flatMap(all)];
  const flagged = tops.flatMap(all).filter((x) => flagsOf([x]).length);
  return (
    <section className={s.card} aria-label="Where each item sits in the chain">
      <div className={s.head}>
        <h2 className="heading-sm">Where it sits</h2>
        <Badge tone={flagged.length ? 'warning' : 'success'}>{flagged.length ? `${flagged.length} overdue or slipping` : 'Nothing overdue'}</Badge>
      </div>
      <ul className={s.tree}>
        {tops.map((a) => (
          <Node key={a.id} a={a} st={st} depth={0} />
        ))}
      </ul>
    </section>
  );
}
