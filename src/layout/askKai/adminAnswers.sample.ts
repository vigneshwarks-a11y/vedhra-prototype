/**
 * SAMPLE DATA · Ask KAI answers for the admin portal. Numbers come from the same helpers as the daily brief
 * and the intel pages, for whoever the portal is viewed as (super, admin, dept).
 */
import type { Answer, KaiReply } from './answers.sample';
import { adminRoleNow } from '@/screens/admin/adminRole';
import { SUPPORT, fmtN } from '@/screens/admin/brief/briefStore';
import { CHANGES, INTEL } from '@/data/admin/brief.sample';

export const adminSuggestedPrompts = ['Which requests are past SLA?', 'What is overdue in fees?', 'Where are the timetable clashes?', 'What is missing for NIRF?'];
export const adminSlashCommands: { command: string; label: string }[] = [];

const UPDATED = '08:00';

export function adminReplyFor(question: string): KaiReply {
  const q = question.toLowerCase();
  const has = (...w: string[]) => w.some((x) => q.includes(x));
  const id = adminRoleNow().id;
  const sup = SUPPORT(id);
  const [, exams, fees] = INTEL[id];
  const scope = adminRoleNow().scopeShort;
  const base = { kind: 'answer', updated: UPDATED, note: 'from the daily brief' } as const;

  if (has('sla', 'request', 'support', 'escalat', 'pending', 'question')) {
    const r: Answer = {
      ...base,
      steps: ['Reading the help desk queue', `Checking SLA for ${scope}`],
      intro: `${fmtN(sup.pastSla)} requests are past SLA and ${fmtN(sup.escalated)} were escalated to you today.`,
      bullets: [`${fmtN(sup.raised)} questions raised in 30 days; KAI answered ${fmtN(sup.answered)}.`, `${fmtN(sup.pending)} are pending with staff.`],
      sources: ['Support & Request', 'Daily brief'],
      actions: [{ kind: 'link', label: 'Open Support & Request', to: '/admin/requests' }],
      followUps: ['What is overdue in fees?', 'Where are the timetable clashes?'],
    };
    return r;
  }
  if (has('fee', 'overdue', 'payment', 'collect', 'reconcil')) {
    const r: Answer = {
      ...base,
      steps: ['Reading fee collections', 'Matching gateway payments'],
      intro: `Overdue fees stand at ${fees.a.value}, with ${fees.b.value} collected against what is due.`,
      bullets: [CHANGES[id].find((c) => c.metric === 'Overdue fees')?.note ?? 'Unreconciled payments are the main driver.'],
      sources: ['Fees and collections', 'Payment gateway'],
      actions: [{ kind: 'link', label: 'Open fees intelligence', to: '/admin/intel/fees' }],
      followUps: ['Which requests are past SLA?', 'What is missing for NIRF?'],
    };
    return r;
  }
  if (has('timetable', 'clash')) {
    const r: Answer = {
      ...base,
      steps: ['Reading the Even 2027 timetable', 'Finding clashes'],
      intro:
        id === 'dept'
          ? '3 School of Computing clashes are left before the Even 2027 timetable can publish.'
          : id === 'super'
            ? '19 clashes are left across the group in the Even 2027 timetable.'
            : '14 clashes are left in the Even 2027 timetable before publishing.',
      bullets: [`Question papers approved: ${exams.a.value}.`],
      sources: ['Timetable', 'Daily brief'],
      actions: [{ kind: 'link', label: 'Open decisions', to: '/admin/decisions' }],
      followUps: ['Which requests are past SLA?', 'What is overdue in fees?'],
    };
    return r;
  }
  if (has('nirf', 'naac', 'ranking', 'accredit')) {
    const r: Answer = {
      ...base,
      steps: ['Reading NIRF data readiness'],
      intro:
        id === 'dept'
          ? 'Teaching-learning data for NIRF is missing for 1 School of Computing programme.'
          : id === 'super'
            ? 'Teaching-learning data for NIRF is missing for 3 programmes in the group.'
            : 'Teaching-learning data for NIRF is missing for 2 programmes.',
      sources: ['Rankings and accreditation'],
      actions: [{ kind: 'link', label: 'Open NIRF', to: '/admin/rankings?tab=nirf' }],
      followUps: ['What is overdue in fees?', 'Where are the timetable clashes?'],
    };
    return r;
  }
  const r: Answer = {
    ...base,
    steps: ['Reading today’s brief'],
    intro: `For ${scope}: ${fmtN(sup.pastSla)} requests past SLA, fees overdue ${fees.a.value}, ${exams.b.value} seating shortfalls.`,
    sources: ['Daily brief'],
    actions: [{ kind: 'link', label: 'Open the brief overview', to: '/admin' }],
    followUps: ['Which requests are past SLA?', 'What is overdue in fees?'],
  };
  return r;
}
