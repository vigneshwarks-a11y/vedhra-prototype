import { INST, SCHOOLS } from '@/data/admin/group.sample';

/**
 * Institutional scope of a subject or an objective, one string: 'group' (the whole group), an institution id
 * ('ku', 'sod', 'onl' from group.sample), a department 'ku/comp' or a programme 'ku/comp/<programme>'.
 * Used in the idempotency keys of Following and Priorities, so the same title in two scopes stays two records.
 */
export type ScopeParts = { institution?: string; department?: string; programme?: string };
const norm = (x?: string) => (x ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export function scopeString(p?: ScopeParts | string): string {
  if (typeof p === 'string') return p.trim() ? p.trim().toLowerCase() : 'group';
  const parts = [norm(p?.institution), norm(p?.department), norm(p?.programme)];
  if (!parts[0] || parts[0] === 'group') return 'group';
  return parts.filter(Boolean).join('/');
}
export function scopeParts(s?: string): ScopeParts {
  if (!s || s === 'group') return {};
  const [institution, department, programme] = s.split('/');
  return { institution, department, programme };
}
/** "Ken42 University · School of Computing · btech-cse", or "Whole group" */
export function scopeLabel(s?: string): string {
  const p = scopeParts(s);
  if (!p.institution) return 'Whole group';
  const inst = (INST as { id: string; name: string }[]).find((i) => i.id === p.institution)?.name ?? p.institution;
  const dept = p.department ? ((SCHOOLS as { id: string; name: string }[]).find((d) => d.id === p.department)?.name ?? p.department) : '';
  return [inst, dept, p.programme ? p.programme.replace(/-/g, ' ').toUpperCase() : ''].filter(Boolean).join(' · ');
}
