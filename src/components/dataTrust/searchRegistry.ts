/**
 * Global search registry (Rubina R-1.x "search everything"). Each module registers the things a person can
 * jump to (priorities, domains, frameworks, indicators, saved views, decisions…); the search box calls searchAll.
 * `roles` lists the persona keys allowed to see an item; omit it for everyone who can open `to`.
 */
export type SearchItem = { id: string; kind: string; title: string; sub?: string; to: string; roles?: string[] };

const registry = new Map<string, SearchItem>();
const listeners = new Set<() => void>();

export function registerSearch(items: SearchItem[]): void {
  for (const it of items) registry.set(`${it.kind}:${it.id}`, it);
  listeners.forEach((l) => l());
}

/** Remove a kind's items, or only those whose id starts with `idPrefix`. */
export function unregisterSearch(kind: string, idPrefix = ''): void {
  for (const k of [...registry.keys()]) if (k.startsWith(`${kind}:${idPrefix}`)) registry.delete(k);
  listeners.forEach((l) => l());
}

export function subscribeSearch(l: () => void): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** Every registered item `roleKey` may see (a portal's ⌘K merges these with its own and filters by route access) */
export function registeredItems(roleKey: string): SearchItem[] {
  return [...registry.values()].filter((it) => !it.roles || it.roles.includes(roleKey));
}

/** Items matching every word of `q` (title, sub or kind), visible to `roleKey`; title matches first. */
export function searchAll(q: string, roleKey: string): SearchItem[] {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const out: { it: SearchItem; score: number }[] = [];
  for (const it of registry.values()) {
    if (it.roles && !it.roles.includes(roleKey)) continue;
    const title = it.title.toLowerCase();
    const hay = `${title} ${(it.sub ?? '').toLowerCase()} ${it.kind.toLowerCase()}`;
    if (!words.every((w) => hay.includes(w))) continue;
    out.push({ it, score: (title.startsWith(words[0]) ? 0 : title.includes(words[0]) ? 1 : 2) });
  }
  return out.sort((a, b) => a.score - b.score || a.it.title.localeCompare(b.it.title)).map((x) => x.it);
}
