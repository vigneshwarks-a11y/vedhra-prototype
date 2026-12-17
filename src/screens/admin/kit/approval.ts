import type { AdminRole } from '@/screens/admin/adminRole';

export const RECIPIENT_LIMIT = 500;
export type Approval = { needed: boolean; approver: string | null; reason: 'impact' | 'recipients' | null };

/**
 * Needs approval when impact is above the role's limit (Registrar ₹25 lakh = 0.25 Cr; dept head ₹2 lakh) or more than 500 recipients.
 * Admin goes to the Chairman, dept head to the Registrar. Super admin never needs approval.
 */
export function approvalFor(role: AdminRole, o: { impactLakh?: number; recipients?: number }): Approval {
  if (role.id === 'super') return { needed: false, approver: null, reason: null };
  const approver = role.id === 'admin' ? 'Chairman' : 'Registrar';
  if (o.impactLakh !== undefined && o.impactLakh > role.approveLimitLakh) return { needed: true, approver, reason: 'impact' };
  if ((o.recipients ?? 0) > RECIPIENT_LIMIT) return { needed: true, approver, reason: 'recipients' };
  return { needed: false, approver: null, reason: null };
}
export const approvalWhy = (a: Approval, role: AdminRole) =>
  a.reason === 'impact' ? `Above your ₹${role.approveLimitLakh} lakh limit, so it goes to ${a.approver}.` : a.reason === 'recipients' ? `More than ${RECIPIENT_LIMIT} recipients, so it goes to ${a.approver}.` : '';
