import { DotStatus } from '@/components/controls';
import { Progress } from '@/components/primitives';
import type { Evidence } from '@/data/admin/rankings.sample';

export const f1 = (n: number) => n.toFixed(1);
export const f2 = (n: number) => n.toFixed(2);

export function EvidenceDot({ e }: { e: Evidence }) {
  return e === 'complete' ? <DotStatus tone="success">Complete</DotStatus> : e === 'partial' ? <DotStatus tone="warning">Partly there</DotStatus> : <DotStatus tone="danger">Missing</DotStatus>;
}

/** Small bar: how much of the goal is already reached, with the gap number beside it. */
export function GapBar({ today, goal, label, digits = 1, className, numClass }: { today: number; goal: number | null; label: string; digits?: number; className: string; numClass: string }) {
  if (goal === null) return <span className="body-sm text-tertiary">—</span>;
  const gap = Math.max(0, goal - today);
  const pct = (today / goal) * 100;
  return (
    <span className={className}>
      <Progress value={pct} tone={gap === 0 ? 'success' : pct >= 95 ? 'warning' : 'danger'} label={label} />
      <span className={`body-sm ${numClass}`}>{gap === 0 ? '0' : `−${gap.toFixed(digits)}`}</span>
    </span>
  );
}
