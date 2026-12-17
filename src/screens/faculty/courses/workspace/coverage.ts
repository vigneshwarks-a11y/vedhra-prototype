import { datedRows } from '../plan/sessionKai';
import { usePlan } from './CourseSessions.store';

export type UnitCoverage = { no: string; name: string; hours: number; delivered: number; planned: number };

/**
 * Syllabus coverage by unit: required contact hours from the approved syllabus, hours delivered so far and hours
 * planned in the session plan (Course home table, Lesson Planning unit chips).
 */
export function useUnitCoverage(courseId: string) {
  const state = usePlan(courseId);
  const { req, rows, delivered } = datedRows(courseId, state);
  const units: UnitCoverage[] = (req?.units ?? []).map((u) => ({
    no: u.no,
    name: u.name,
    hours: Number(u.hours) || 0,
    delivered: delivered.filter((d) => d.unit === u.no).reduce((n, d) => n + d.hours, 0),
    planned: rows.filter((r) => r.unit === u.no).reduce((n, r) => n + r.hours, 0),
  }));
  const total = units.reduce((n, u) => n + u.hours, 0);
  const done = units.reduce((n, u) => n + Math.min(u.hours, u.delivered), 0);
  return { units, total, done, pct: total ? Math.round((done / total) * 100) : 0, rows, deliveredRows: delivered };
}
