/* eslint-disable @typescript-eslint/no-explicit-any */
import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Placeholder } from '@/screens/Placeholder';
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
import { assign, assignmentsNow, forItem, whereLabel } from '@/screens/admin/assign/assignStore';
import { adminRoleNow } from '@/screens/admin/adminRole';
import { setEnvelope } from '@/screens/admin/intel/budget/budgetStore';
import { attachDraft, draftTask, fy28Decision } from '@/screens/admin/journeys/budget/fy28';
import { Fy28Tracker } from '@/screens/admin/journeys/budget/Fy28Views';
import { EXTRA, canUseAgents, classify, examplesFor, parseExtra } from '@/screens/admin/agents/agentDefs';
import { AgentCatalogue, ExtraDeliverable, RankingFrameworks } from '@/screens/admin/agents/AgentViews';
import { rankingFw } from '@/screens/admin/agents/rankingFw';
import { resetDemonstration } from '@/screens/admin/demoReset';
import { totals as placementTotals } from '@/data/shared/placement';
import { OVER90_CR } from '@/data/admin/intel.sample';
import { chairFactory, type ChairApi } from './chairFactory';
import { Cockpit } from './Cockpit';
import { Goals } from './Goals';
import './chair.css';

/**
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
const chair = () =>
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
    // The Finance Head's consolidated FY 2027-28 budget, as a decision in Decisions & Approvals
    extraDecisions: () => {
      const x = fy28Decision();
      return x ? [x] : [];
    },
    // One placement figure everywhere: Ken42 University final-year placed, from the shared placement data (59.4%)
    placementPct: () => placementTotals().pct,
    // Fees overdue beyond 90 days, part of the ₹8.21 Cr overdue (one source: the fee module's ageing)
    over90Cr: () => OVER90_CR,
    workState: (itemId: string) => {
      const a = forItem(itemId);
      return a ? whereLabel(a, assignmentsNow()) : 'Assigned';
    },
  }));

/** The latest agent task of a kind started by this person, if any */
export function agentTaskOf(kind: string, owner: string): { id: string; status: string } | undefined {
  return (chair() as any)._state?.().tasks.find((x: any) => x.kind === kind && (x.owner ?? 'super') === owner);
}
/** Start an agent task from elsewhere (the Vice-Chancellor's task asks KAI for a recovery plan) */
export function startAgentTask(text: string, extra: Record<string, unknown>, go: (to: string) => void) {
  return chair().parts.createTask(text, go, extra);
}

export function ChairCockpit() {
  return <Cockpit parts={chair().parts} />;
}

/**
 * /admin/chair/:page(/:id). Rubina, 18 Dec: the earlier cockpit's agentic task management (budget with scenarios,
 * ranking strategy, new programme feasibility, resource optimisation, board report) and strategic objective tracking
 * come back as Agentic Tasks and Strategic Goals. Decisions stay in Tasks.
 */
export function ChairPage() {
  const { pathname } = useLocation();
  const page = pathname.split('/')[3];
  if (page === 'cockpit') return <ChairCockpit />;
  if (page === 'goals') return <Goals parts={chair().parts} />;
  if (page === 'tasks' || page === 'performance' || page === 'finance' || page === 'decisions') {
    const Route = chair().Route;
    return <Route />;
  }
  return <Placeholder title="Page not found" />;
}
