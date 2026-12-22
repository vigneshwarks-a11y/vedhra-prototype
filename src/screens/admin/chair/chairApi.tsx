/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Tabs } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { KpiCards } from '@/components/KpiCards';
import { useAdminRole } from '@/screens/admin/adminRole';
import * as group from '@/data/admin/group.sample';
import { HEADS } from '@/data/admin/budget.sample';
import { incomeOf } from '@/data/admin/groupFinance';
import { targetsNow, type TargetId } from '@/screens/admin/targets/targetStore';
import { assign, assignmentsNow, forItem, useAssignments, whereLabel } from '@/screens/admin/assign/assignStore';
import { adminRoleNow } from '@/screens/admin/adminRole';
import { setEnvelope } from '@/screens/admin/intel/budget/budgetStore';
import { attachDraft, draftTask, fy28Decision } from '@/screens/admin/journeys/budget/fy28';
import { Fy28Tracker } from '@/screens/admin/journeys/budget/Fy28Views';
import { EXTRA, canUseAgents, classify, examplesFor, parseExtra } from '@/screens/admin/agents/agentDefs';
import { AgentCatalogue, ExtraDeliverable, RankingFrameworks } from '@/screens/admin/agents/AgentViews';
import { rankingFw } from '@/screens/admin/agents/rankingFw';
import { resetDemonstration } from '@/screens/admin/demoReset';
import { PLACEMENT_GOAL, totals as placementTotals } from '@/data/shared/placement';
import { retainedExtra } from '@/data/shared/retentionJourney';
import { nirfScoreNow } from '@/screens/admin/rankings/rankingModel';
import { researchMeasures } from '@/screens/admin/journeys/ranking/rankingJourney';
import { OVER90_CR } from '@/data/admin/intel.sample';
// History reads the cockpit (chairParts), so it is loaded on demand here: no import cycle (it is already loaded by then)
const recordHistory = (f: (h: typeof import('@/store/history')) => void) => void import('@/store/history').then(f);
import { chairFactory, type ChairApi } from './chairFactory';
import './chair.css';

/**
 * The Chairman cockpit's engine (chairFactory) and its data API, without the pages. Modules that read the cockpit's
 * figures or state (Today, Priorities, History, Explore, agents) import this file, not Chair.tsx, so that the pages
 * (Cockpit → Today configs → back here) never form an import cycle.
 *
 * Rubina's Chairman cockpit (17 Dec 2026: "pick the vice chairperson's cockpit"), wired into this app. Only the
 * cockpit is taken (Garima, 18 Dec: "stick with whatever Rubina said"); her other pages are not. The Chairman opens on
 * KAI home; the cockpit is its own menu item. Only the Chairman sees it (roleAccess module "chair").
 */
let api: ChairApi | null = null;
// Her cockpit reads the shared sources: group figures, Budgeting's heads and income, and the approved targets
const TARGET_KEY: Record<string, TargetId> = { collection: 'collection', retention: 'retention', pass: 'pass', intake: 'intake' };
/** Her stakeholder names to the people who can log in here */
const PERSONA: [RegExp, string][] = [
  [/Vice-Chancellor/, 'vc'],
  [/Finance Head/, 'finance'],
  [/Dean of Academics/, 'dean'],
  [/Head of Admissions/, 'admissions'],
  [/Controller of Exam/, 'exams'],
  [/Chief Information|CIO/, 'cio'],
  [/Suresh Rao|Head of Computing/, 'dept'],
  // Roles added with the overall user flow (18 Dec)
  [/Dean of Research|Farhan Qureshi/, 'research'],
  [/Placement Head|Head of Placements|Nandini Shetty/, 'placement'],
];
const personaOf = (who: string) => PERSONA.find(([re]) => re.test(who))?.[1];
export const chair = () =>
  (api ??= chairFactory({
    React,
    Icon,
    Button,
    Badge,
    Tabs,
    KpiCards,
    useRole: useAdminRole,
    useNavigate,
    useLocation,
    group,
    budgetHeads: HEADS.map((h) => ({ head: h.head, kind: h.kind, budget: h.budget, spent: h.spent, forecast: h.forecast })),
    income: (instId: string) => incomeOf(instId).forecast,
    targetValue: (k: string) => (TARGET_KEY[k] ? targetsNow()[TARGET_KEY[k]].value : undefined),
    // Approved agentic work and objectives go to people as tasks (Tasks, notifications)
    personaOf,
    assignWork: (item: Parameters<typeof assign>[0], to: string) => (forItem(item.itemId) ? undefined : assign(item, adminRoleNow().key, to)),
    // Agents for every stakeholder (review 18 Dec: three flagship agents and ten more)
    extraAgents: EXTRA,
    classify,
    parseExtra,
    whoNow: () => adminRoleNow().name,
    roleKey: () => adminRoleNow().key,
    canUseAgents,
    examplesFor,
    AgentCatalogue,
    ExtraDeliverable,
    RankingFrameworks,
    rankingFw,
    // The approved institutional budget becomes the envelope departments plan their 2027-28 proposals within
    onBudgetApproved: (m: any, p: any) => {
      const growth = m.group.opex / m.base.opex - 1;
      // History and the audit log, with the real date
      recordHistory(({ history }) => history.record({ id: `fy28-envelope-${Date.now()}`, eventDate: new Date().toISOString().slice(0, 10), title: 'FY 2027-28 institutional budget envelope approved', category: 'Faculty & Finance', summary: `${adminRoleNow().name} approved the FY 2027-28 institutional budget (${(growth * 100).toFixed(1)}% on this year); departments plan their proposals within it.`, decisionMakers: `Finance Head · Vice-Chancellor · ${adminRoleNow().name}`, assumptions: [`${p.growth}% intake`, `${p.salary}% salaries`, `${p.programmes} new programmes`], relatedRoute: '/admin/budget?tab=planning' }));
      setEnvelope({ growth, at: Date.now(), by: adminRoleNow().name, note: `${p.growth}% intake, ${p.salary}% salaries, ${p.programmes} new programmes` });
      // Every HOD plans within it: the HOD with a login gets it as a task
      if (!forItem('budget-envelope-dept'))
        assign({ itemId: 'budget-envelope-dept', title: 'Plan your 2027-28 proposal within the approved budget envelope', area: 'Budget', recommend: `The Chairman approved the FY 2027-28 institutional budget (${(growth * 100).toFixed(1)}% on this year). Keep your proposal within the envelope shown in Budget Planning.`, link: '/admin/budget?tab=planning', approved: true }, adminRoleNow().key, 'dept');
    },
    // FY 2027-28 budget journey: the Finance Head's task carries the draft; Financial Intelligence tracks the approved budget
    onBudgetDraft: (taskId: string, how: 'approved' | 'delegated', m: any, scen: Record<string, any>) => attachDraft(taskId, how, m, scen),
    FinanceExtra: Fy28Tracker,
    // Financial Intelligence shows the FY 2027-28 tab once a draft budget exists
    hasFy28: () => !!draftTask(),
    resetAll: resetDemonstration,
    // A decision taken in Decisions & Approvals goes to History (real date) and the audit log
    recordDecision: (d: any, status: string, statusLabel: string, note: string) =>
      recordHistory(({ categoryOf, history }) => history.record({ id: `rec-ck-${d.id}`, eventDate: new Date().toISOString().slice(0, 10), title: d.title, category: categoryOf(`${d.kind} ${d.title}`), summary: `${statusLabel} by ${adminRoleNow().name}${note ? `: “${note}”` : ''}. ${d.summary ?? ''}`.trim(), decisionMakers: [...new Set([d.from, ...(d.workflow ?? []), adminRoleNow().name].filter(Boolean))].join(' · '), assumptions: d.assumptions ?? [], outcome: status === 'approved' ? undefined : statusLabel, relatedRoute: `/admin/chair/decisions/${d.id}` })),
    // The Finance Head's consolidated FY 2027-28 budget, as a decision in Decisions & Approvals
    // Decisions & Approvals re-renders when assigned work changes (the consolidated budget arrives while it is open)
    useWork: useAssignments,
    extraDecisions: () => {
      const x = fy28Decision();
      return x ? [x] : [];
    },
    // One placement figure everywhere: Ken42 University final-year placed, from the shared placement data (59.4%)
    placementPct: () => placementTotals().pct,
    // First-year retention: students the retention journey kept (measured weeks only), added to their campus
    retainedExtra: (campusId: string) => retainedExtra(campusId),
    // Ken42 University research: publication output (tasks never add papers) and evidence readiness, as the Dean of Research sees them
    researchKu: () => {
      const m = researchMeasures();
      return { pubs: m.pubs, linked: m.linked };
    },
    // The placement goal's one config (90%, Strategic Goal g-place); Rubina's reference shows 92%, kept at 90% pending her confirmation
    placementGoal: PLACEMENT_GOAL,
    // Ken42 University's NIRF score as Rankings recomputes it (verified faculty records add their TLR gain)
    nirfNow: () => nirfScoreNow(),
    // Fees overdue beyond 90 days, part of the ₹8.21 Cr overdue (one source: the fee module's ageing)
    over90Cr: () => OVER90_CR,
    workState: (itemId: string) => {
      const a = forItem(itemId);
      return a ? whereLabel(a, assignmentsNow()) : 'Assigned';
    },
  }));

/** The cockpit's group aggregates (agg, finance, research by scope): the Today command centre reads the same figures */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const chairParts = (): Record<string, any> => chair().parts;
/** The cockpit's saved state (goals, decisions, tasks), read-only */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const chairState = (): Record<string, any> => (chair() as any)._state?.() ?? {};
/** The latest agent task of a kind started by this person, if any */
export function agentTaskOf(kind: string, owner: string): { id: string; status: string } | undefined {
  return (chair() as any)._state?.().tasks.find((x: any) => x.kind === kind && (x.owner ?? 'super') === owner);
}
/** Start an agent task from elsewhere (the Vice-Chancellor's task asks KAI for a recovery plan) */
export function startAgentTask(text: string, extra: Record<string, unknown>, go: (to: string) => void) {
  return chair().parts.createTask(text, go, extra);
}

