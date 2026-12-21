/* eslint-disable @typescript-eslint/no-explicit-any */
import { registerSearch, unregisterSearch } from '@/components/dataTrust';
import { chairState } from '@/screens/admin/chair/chairApi';
import { domainCards } from '@/screens/admin/explore/domains';
import { categoryOfGoal, seedGoals } from '@/screens/admin/priorities/priorityData';
import { priorityStateNow } from '@/screens/admin/priorities/priorityStore';
// Importing the ranking model registers every framework and indicator (rankingModel.ts registerAll)
import '@/screens/admin/rankings/rankingModel';

/**
 * Global search at startup (R-3.15–19): priorities, domains, frameworks and indicators are findable from the first ⌘K,
 * not only after their page has been opened. Same ids and kinds the pages register, so a page that opens later
 * replaces these entries with its own (Priorities: useObjectives; Explore: ExploreHub; Rankings: rankingModel).
 */
export function bootSearch() {
  try {
    const st = priorityStateNow();
    const edit = (id: string) => st.edits[id] ?? {};
    const goals = ((chairState().goals ?? []) as any[]).filter((g) => g.status !== 'proposed').map((g) => ({ id: g.id, title: g.title, category: categoryOfGoal(g), owner: g.owner as string }));
    const seeds = seedGoals().map((g: any) => ({ id: g.id, title: g.title, category: g.category, owner: g.owner as string }));
    const manual = st.manual.map((m) => ({ id: m.id, title: m.title, category: m.category, owner: m.owner }));
    unregisterSearch('Priority');
    registerSearch(
      [...goals, ...seeds, ...manual].map((o) => {
        const e = edit(o.id);
        const owner = (e.owner ?? o.owner ?? '').split(',')[0];
        return { id: o.id, kind: 'Priority', title: e.title ?? o.title, sub: `${o.category} · ${owner}`, to: `/admin/priorities/${o.id}` };
      }),
    );
  } catch {
    /* the cockpit state is not ready: the Priorities page registers them when it opens */
  }
  try {
    registerSearch(domainCards().map((d) => ({ id: d.slug, kind: 'Domain', title: d.title, sub: d.metric, to: d.to, roles: d.roles })));
  } catch {
    /* Explore registers them when it opens */
  }
}
