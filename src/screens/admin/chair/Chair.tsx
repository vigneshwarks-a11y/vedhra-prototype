import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Tabs } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { useAdminRole } from '@/screens/admin/adminRole';
import * as group from '@/data/admin/group.sample';
import { HEADS } from '@/data/admin/budget.sample';
import { incomeOf } from '@/data/admin/groupFinance';
import { targetsNow, type TargetId } from '@/screens/admin/targets/targetStore';
import { chairFactory, type ChairApi } from './chairFactory';
import { Cockpit } from './Cockpit';
import './chair.css';

/**
 * Rubina's Chairman cockpit (17 Dec 2026: "pick the vice chairperson's cockpit"), wired into this app. Only the
 * cockpit is taken (Garima, 18 Dec: "stick with whatever Rubina said"); her other pages are not. The Chairman opens on
 * KAI home; the cockpit is its own menu item. Only the Chairman sees it (roleAccess module "chair").
 */
let api: ChairApi | null = null;
// Her cockpit reads the shared sources: group figures, Budgeting's heads and income, and the approved targets
const TARGET_KEY: Record<string, TargetId> = { collection: 'collection', retention: 'retention', pass: 'pass', intake: 'intake' };
const chair = () =>
  (api ??= chairFactory({
    React,
    Icon,
    Button,
    Badge,
    Tabs,
    useRole: useAdminRole,
    useNavigate,
    useLocation,
    group,
    budgetHeads: HEADS.map((h) => ({ head: h.head, kind: h.kind, budget: h.budget, spent: h.spent, forecast: h.forecast })),
    income: (instId: string) => incomeOf(instId).forecast,
    targetValue: (k: string) => (TARGET_KEY[k] ? targetsNow()[TARGET_KEY[k]].value : undefined),
  }));

export function ChairCockpit() {
  return <Cockpit parts={chair().parts} />;
}
