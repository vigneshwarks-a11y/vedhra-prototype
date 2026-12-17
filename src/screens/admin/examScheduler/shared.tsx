import { Badge } from '@/components/primitives';
import type { Level, PartState } from '@/data/admin/examSchedule.sample';
import { DAYS, slotLabel, type SlotId } from '@/data/admin/examSchedule.sample';
import s from './examScheduler.module.css';

/** Small PG / UG tile (tells the two apart without a side stripe) */
export function LevelTile({ level }: { level: Level }) {
  return <span className={`${s.tile} ${level === 'PG' ? s.tilePG : s.tileUG}`}>{level}</span>;
}

export function PartBadge({ state, version }: { state: PartState; version: number }) {
  if (state === 'published') return <Badge tone="success">{`Published · v${version}`}</Badge>;
  if (state === 'draft') return <Badge tone="warning">{`Draft · v${version}`}</Badge>;
  return <Badge tone="neutral">Not scheduled</Badge>;
}

export const whenText = (day: number, slot: SlotId) => `${DAYS[day]} · ${slotLabel(slot)}`;
export const examsRoute = (cycle: string) => `/admin/exams/cycles/${cycle}`;
