/* eslint-disable @typescript-eslint/no-explicit-any */
import { INST, INSTX, SCHOOLS } from '@/data/admin/group.sample';
import { STUDENTS } from '@/data/admin/campus.sample';
import { CAPITAL_PROJECTS } from '@/data/admin/institutionOps.sample';
import { TARGETS } from '@/screens/admin/targets/targetStore';
import { CAP_SCHOOLS } from '@/store/capacityModel';
import { DOMAIN_ROLES } from '@/screens/admin/explore/domains';
import type { SearchItem } from '@/screens/shared/today/types';

/**
 * Admin global search (⌘K): students, departments (schools), capital projects, ranking frameworks, indicators and
 * priorities. Each item opens the record or analysis; the caller filters by what the role may open. When the shared
 * search registry (@/components/dataTrust) lands, its items are merged in by AdminSearch.
 */
/** Group school id → Budgeting's school id (budget.sample STRUCTURE) and ERP institution id */
const BUDGET_SCHOOL: Record<string, string> = { comp: 'computing', eng: 'engineering', mgmt: 'business', law: 'law', des: 'design', onl: 'online' };
const BUDGET_INST: Record<string, string> = { ku: 'ku', sod: 'ksd', onl: 'kol' };

export function adminSearchItems(extra: SearchItem[] = [], roleKey?: string): SearchItem[] {
  const out: SearchItem[] = [];
  STUDENTS.forEach((s) => out.push({ id: `st-${s.id}`, kind: 'Students', title: s.name, meta: `${s.roll} · ${s.programme}`, to: `/admin/people/students/${s.id}`, words: `${s.id} ${s.dept}` }));
  // Each result opens the specific record or investigation with the department or project selected (Garima, 21 Dec),
  // never a module landing page. One hit per view; the caller drops those the role may not open.
  (SCHOOLS as any[]).forEach((s) => {
    const inst = (INST as any[]).find((i) => i.id === s.inst)?.short;
    const meta = `${inst} · ${s.faculty} faculty · ${s.students} students`;
    if (CAP_SCHOOLS.includes(s.id)) out.push({ id: `sc-${s.id}`, kind: 'Departments', title: s.name, meta: `${meta} · faculty capacity`, to: `/admin/rankings/capacity?school=${s.id}`, words: 'school department faculty capacity ratio' });
    // Only schools inside the role's own scope: the HOD his school, institution roles Ken42 University; the Chairman
    // sees every school, the VC every school's risk register (it covers the group) but only the University's budget
    const own = roleKey === 'dept' ? s.id === 'comp' : !roleKey || roleKey === 'super' || s.inst === 'ku';
    const ownRisk = own || roleKey === 'vc';
    if (ownRisk) out.push({ id: `sc-risk-${s.id}`, kind: 'Departments', title: `${s.name} · students at risk`, meta: `${inst} · early-warning register for this school`, to: `/admin/intel/academic?tab=risk&dept=${s.id}`, words: `${s.name} school department at risk early warning` });
    if (own && roleKey !== 'super' && BUDGET_SCHOOL[s.id]) out.push({ id: `sc-budget-${s.id}`, kind: 'Departments', title: `${s.name} · budget lines`, meta: `${inst} · approved against spent, by line`, to: `/admin/budget?tab=actuals&inst=${BUDGET_INST[s.inst] ?? s.inst}&school=r/${BUDGET_SCHOOL[s.id]}`, words: `${s.name} school department budget spend` });
  });
  // A capital project opens its own row in Explore · Campus facilities (roles with that domain), else its campus's
  // capital lines in Budgeting
  const infra = !roleKey || DOMAIN_ROLES.infrastructure.includes(roleKey);
  CAPITAL_PROJECTS.forEach((p) =>
    out.push({
      id: `cp-${p.id}`,
      kind: 'Projects',
      title: p.name,
      meta: `${p.status} · ${p.pct}% · due ${p.due}`,
      to: infra ? `/admin/explore/domain/infrastructure?record=${encodeURIComponent(p.name)}` : `/admin/budget?tab=actuals&inst=${BUDGET_INST[String(p.campus).split('-')[0]] ?? String(p.campus).split('-')[0]}&type=capex`,
      words: 'capital project estates',
    }),
  );
  (INST as any[]).forEach((i) => {
    const n = (INSTX as any)[i.id].nirf;
    const a = (INSTX as any)[i.id].naac;
    if (n.goal) out.push({ id: `fw-nirf-${i.id}`, kind: 'Frameworks', title: `${n.framework} · ${i.short}`, meta: `Estimated ${n.predicted} · score ${n.today}`, to: '/admin/rankings/fw/nirf', words: 'nirf ranking' });
    out.push({ id: `fw-naac-${i.id}`, kind: 'Frameworks', title: `NAAC · ${i.short}`, meta: `${a.grade} · ${a.cycle}`, to: '/admin/rankings/fw/naac', words: 'naac accreditation' });
  });
  TARGETS.forEach((t) => out.push({ id: `pr-${t.id}`, kind: 'Priorities', title: t.label, meta: `${t.moduleLabel} · owner ${t.ownerName.split(',')[0]}`, to: t.module, words: 'target priority objective' }));
  return [...out, ...extra];
}
