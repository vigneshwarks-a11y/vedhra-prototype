import React from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { Placeholder } from '@/screens/Placeholder';
import { Button } from '@/components/Button';
import { Tabs } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { useAdminRole } from '@/screens/admin/adminRole';
import { chairFactory, type ChairApi } from './chairFactory';
import { Cockpit } from './Cockpit';
import { Finance } from './Finance';
import { Goals } from './Goals';
import './chair.css';

/**
 * Rubina's Chairman cockpit (17 Dec 2026), wired into this app. The Chairman still opens on KAI home; the cockpit is
 * his Home toggle ("Cockpit") and a menu group with Strategic Goals, Financial Intelligence and Agentic Tasks.
 * Only the Chairman sees them (roleAccess module "chair").
 */
let api: ChairApi | null = null;
const chair = () => (api ??= chairFactory({ React, Icon, Button, Badge, Tabs, useRole: useAdminRole, useNavigate, useLocation }));

export function ChairCockpit() {
  return <Cockpit parts={chair().parts} />;
}

const PAGES = ['goals', 'finance', 'decisions', 'tasks'];
/** /admin/chair/:page(/:id): the cockpit, or one of its three pages (Rubina's, as she built them). */
export function ChairPage() {
  const { pathname } = useLocation();
  const page = pathname.split('/')[3];
  if (page === 'cockpit') return <ChairCockpit />;
  // The budget reallocation is approved in Budgeting (KAI's reallocation plan), not here as well
  if (pathname === '/admin/chair/decisions/d-realloc') return <Navigate to="/admin/budget" replace />;
  if (!PAGES.includes(page)) return <Placeholder title="Page not found" />;
  if (page === 'goals') return <Goals parts={chair().parts} />;
  if (page === 'finance') return <Finance parts={chair().parts} />;
  const Route = chair().Route;
  return <Route />;
}
