import type { AdminRole } from '@/screens/admin/adminRole';
import type { TodayConfig } from '@/screens/shared/today/types';
import { vcToday } from './vc';
import { superToday } from './super';
import { placementToday } from './placement';
import { researchToday } from './research';
import { financeToday } from './finance';
import { admissionsToday } from './admissions';
import { examsToday } from './exams';
import { deanToday } from './dean';
import { deptToday } from './dept';
import { cioToday } from './cio';

/**
 * Today configs by admin persona (role key). Add a role: write `roles/<key>.tsx` exporting `<key>Today(role, extra)`
 * that returns a TodayConfig, and register it here. Roles without one keep their current Overview.
 */
export const TODAY_ROLES: Record<string, (role: AdminRole, extra?: Partial<TodayConfig>) => TodayConfig> = {
  vc: vcToday,
  // Chairman: rendered inside his Cockpit, not on Home (his Home stays KAI home only: AdminBrief checks 'chair' first)
  super: (role, extra) => superToday(role, extra),
  // Placement Head and Dean of Research: KAI home + Today (their former Home pages are folded into these)
  placement: placementToday,
  research: researchToday,
  finance: financeToday,
  admissions: admissionsToday,
  exams: examsToday,
  dean: deanToday,
  dept: deptToday,
  cio: cioToday,
};
export const hasToday = (roleKey: string) => !!TODAY_ROLES[roleKey];
