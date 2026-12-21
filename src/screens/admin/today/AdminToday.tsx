import { useCallback, useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { useKai } from '@/layout/KaiContext';
import { useLinkGuard } from '@/layout/linkGuard';
import { useAdminRole, type AdminRole } from '@/screens/admin/adminRole';
import { useAssignments } from '@/screens/admin/assign/assignStore';
import { LoweredBanner } from '@/screens/admin/brief/briefWidgets';
import { useBrief } from '@/screens/admin/brief/briefStore';
import { useBudget } from '@/screens/admin/intel/budget/budgetStore';
import { useTargets } from '@/screens/admin/targets/targetStore';
import { usePlacement } from '@/data/shared/placement';
import { useJourney } from '@/data/shared/retentionJourney';
import { GlobalSearch, todayAskHandler, useSearchHotkey } from '@/screens/shared/today/search';
import { Today } from '@/screens/shared/today/Today';
import type { SearchItem } from '@/screens/shared/today/types';
import { adminSearchItems } from './adminSearch';
import { bootSearch } from './searchBoot';
import { registeredItems } from '@/components/dataTrust';
import { indexPriorities } from '@/screens/admin/priorities/priorityStore';
import { customOf, todayNow, userOf } from '@/screens/shared/today/store';
import { TODAY_ROLES } from './roles';
import { useFollows } from '@/store/follows';
import { useSavedViews } from '@/store/savedViews';
import { useRiskRows } from '@/store/atRisk';

/** Admin wrapper for the Today engine: the persona's config, role access for links, live stores, "Tune my brief". */
export function AdminToday() {
  const role = useAdminRole();
  const canOpen = useLinkGuard();
  // Re-render when decisions, targets, budget, tasks, placements or the retention journey move anywhere in the app
  useBrief();
  useTargets();
  useBudget();
  useAssignments();
  usePlacement();
  useJourney();
  // …and when this person follows, pins or saves a view (the brief lists them), or an at-risk student moves
  const fl = useFollows(role.key);
  const sv = useSavedViews(role.key);
  const risk = useRiskRows();
  const make = TODAY_ROLES[role.key];
  const config = useMemo(
    () =>
      make?.(role, {
        canOpen,
        headerExtra: (
          <Button variant="secondary" to="/admin/settings/brief" icon="settings">
            Tune my brief
          </Button>
        ),
        notices: <LoweredBanner roleId={role.id} />,
      }),
    [make, role, canOpen, fl, sv, risk], // eslint-disable-line react-hooks/exhaustive-deps
  );
  if (!config) return null;
  return <Today key={role.key} config={config} />;
}

/** Indicators and reports from the persona's Today config, for search */
function todayItems(role: AdminRole): SearchItem[] {
  const make = TODAY_ROLES[role.key];
  if (!make) return [];
  const cfg = make(role);
  const out: SearchItem[] = [];
  cfg.kpis.forEach((k) => {
    try {
      const v = k.get(cfg.defaultScope);
      if (v?.to) out.push({ id: `kpi-${k.id}`, kind: 'Indicators', title: k.label, meta: `${v.value} · ${k.pillar}`, to: v.to, words: k.subtitle });
    } catch {
      /* skip */
    }
  });
  return out;
}

/** The person's own Today items: custom reports (open Today) and priorities set from Ask (open the priority) */
function myTodayItems(roleKey: string): SearchItem[] {
  const st = todayNow();
  const home = roleKey === 'super' ? '/admin/chair/cockpit' : '/admin';
  return [
    ...customOf(st, roleKey).map((c) => ({ id: `my-c-${c.id}`, kind: 'Reports' as const, title: c.title, meta: `Your custom report · ${c.period}`, to: home, words: `custom report ${c.prompt}` })),
    ...userOf(st, roleKey).priorities.filter((p) => p.to).map((p) => ({ id: `my-p-${p.id}`, kind: 'Priorities' as const, title: p.title, meta: 'Set from Ask Vedhra', to: p.to!, words: 'priority' })),
  ];
}

// Priorities, domains, frameworks and indicators are searchable from the first ⌘K (after the modules have loaded)
if (typeof window !== 'undefined') window.setTimeout(bootSearch, 0);

/** The shared search registry (dataTrust: priorities, domains, frameworks, indicators, follows, saved views, history, students at risk) */
const REG_KIND: Record<string, SearchItem['kind']> = { Priority: 'Priorities', Framework: 'Frameworks', Indicator: 'Indicators', Domain: 'Domains', 'Student at risk': 'Students', Following: 'Following', 'Saved view': 'Saved views', History: 'History' };
function registryItems(roleKey: string): SearchItem[] {
  return registeredItems(roleKey).map((it) => ({ id: `reg-${it.kind}-${it.id}`, kind: REG_KIND[it.kind] ?? 'Pages', title: it.title, meta: it.sub, to: it.to, words: it.kind }));
}

/** Global search for the admin portal (⌘K and the sidebar's Quick search) */
export function AdminSearch() {
  const role = useAdminRole();
  const canOpen = useLinkGuard();
  const { openPanel } = useKai();
  const [open, setOpen] = useState(false);
  useSearchHotkey(setOpen);
  // Read when the box opens: priorities, frameworks and indicators created since start-up are found at once
  const items = useCallback(() => {
    indexPriorities();
    return adminSearchItems([...todayItems(role), ...myTodayItems(role.key), ...registryItems(role.key)], role.key).filter((i) => canOpen(i.to));
  }, [role, canOpen]);
  const make = TODAY_ROLES[role.key];
  const suggestions = make ? make(role).askSuggestions : ['Which institutions have the highest student risk?', 'Where are fee dues and capital project risks?'];
  return <GlobalSearch open={open} onClose={() => setOpen(false)} items={items} suggestions={suggestions} onAsk={(q) => (todayAskHandler() ?? openPanel)(q)} />;
}
