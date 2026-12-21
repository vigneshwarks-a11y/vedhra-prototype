/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Toast } from '@/components/controls';
import { CHANGES, INDICATORS, INTEL, type Category } from '@/data/admin/brief.sample';
import { DEPTS as BUDGET_DEPTS, LINES as BUDGET_LINES, type PlanStatus } from '@/data/admin/budget.sample';
import type { AdminRole } from '@/screens/admin/adminRole';
import { heldBy } from '@/screens/admin/assign/assignStore';
import { awaitingMe, briefFor, fmtN, getBriefState, impactLabel, prefsOf, SUPPORT } from '@/screens/admin/brief/briefStore';
import { ApprovalRow, SupportSummary } from '@/screens/admin/brief/briefWidgets';
import { canOpen } from '@/screens/admin/canOpen';
import { actorFor, budgetNow, canAct, proposedOf, statusOf as planStatusOf } from '@/screens/admin/intel/budget/budgetStore';
import { setAsPriority } from '@/screens/admin/priorities/priorityStore';
import { alertsFor } from '@/screens/admin/proactive/proactiveStore';
import { daysUntil } from '@/screens/admin/proactive/metrics';
import { approvesForOthers, hasModule, inFocus, type AdminModule } from '@/screens/admin/roleAccess';
import { fmtTarget, TARGETS, targetsNow, waitingFor } from '@/screens/admin/targets/targetStore';
import type { AnalysisSnapshot, BriefCard, BriefItem, KpiDef, ReportDef, TodayConfig } from '@/screens/shared/today/types';
import { follows } from '@/store/follows';
import { todayAskHandler } from '@/screens/shared/today/search';
import { savedViews, type SavedView } from '@/store/savedViews';
import { allIndicators } from '@/store/indicators';
import { history } from '@/store/history';
import { light, n, UPDATED } from '../vcData';
import tb from '@/components/table.module.css';

/**
 * Pieces every admin role's Today shares (Finance, Admissions, Exams, Dean, HOD, CIO). Each reads the same store the
 * old Overview read, so nothing the Overview showed is lost: KAI decisions ("What matters today"), "Awaiting your
 * approval" with Approve and Return, "Questions to KAI and the help desk", "My indicators" pins from Tune my brief,
 * "since last brief" changes and the role's KAI alerts. Links are filtered by what the role may open.
 */

export const firstNameOf = (role: AdminRole) => role.name.replace(/^(Dr|Prof|Mr|Ms|Mrs)\.\s*/, '').split(' ')[0];
export const dateLineOf = (role: AdminRole) => `${new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })} · ${role.title}`;
/** Only routes this persona may open (role access) */
export const opens = (role: AdminRole, to?: string) => (to && canOpen(role.key, to) ? to : undefined);

/**
 * Ask actions into the shared stores, the one source for each (Set as a priority → Priorities, Follow → Following,
 * Save view → saved views, Add to Today → a followed subject pinned to Today). The engine keeps no copy of its own.
 */
export function adminHooks(role: AdminRole): Pick<TodayConfig, 'onPriority' | 'onFollow' | 'onSaveView' | 'onPin' | 'isFollowing' | 'actionsFor'> {
  const slug = (t: string) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 48);
  // One id per analysis (the engine's stable key): Follow and Add to Today on the same answer are one followed subject
  const idOf = (key: string | undefined, title: string) => `ask-${key ?? slug(title)}`;
  // The Today scope as the Following and Priorities stores key it (store/scope.ts): 'group' for group-wide scopes, the
  // institution or campus id, and the HOD's department under its institution ('ku/comp'). Same subject in another
  // scope stays a separate record.
  const storeScope = (sc?: string) => (!sc || sc === 'group' || sc === 'all' || sc === 'selected' ? 'group' : role.key === 'dept' ? `ku/${sc}` : sc);
  return {
    isFollowing: (title, key) => follows.isFollowing(role.key, idOf(key, title)),
    onPin: (p) => {
      // The analysis id already names subject + scope: Add to Today after Follow joins that record, in its scope
      follows.pin(role.key, { id: idOf(p.key, p.title), scope: follows.byId(role.key, idOf(p.key, p.title))?.scope ?? storeScope(p.scope), title: p.title, subjectType: 'Pinned report', question: p.question, targetRoute: role.key === 'super' ? '/admin/chair/cockpit' : '/admin', source: 'Ask Vedhra · Today' });
    },
    onPriority: (p) => {
      // Idempotent in the Priorities store: setting the same priority again returns the one already there
      // With the answer's context and evidence: current position, institution, period and sources
      const sn = p.snapshot;
      const r = setAsPriority({
        scope: storeScope(sn?.scope ?? p.scope),
        title: p.title,
        current: sn?.headline,
        note: sn ? `From Ask Vedhra: “${p.question}” · ${sn.scopeLabel}${sn.period ? ` · ${sn.period}` : ''}${sn.sources.length ? ` · Sources: ${sn.sources.join('; ')}` : ''}` : `From Ask Vedhra: “${p.question}”`,
        source: 'Ask Vedhra',
      });
      return { to: r.to };
    },
    onFollow: (f) => {
      follows.add(role.key, { id: idOf(f.key, f.title), scope: follows.byId(role.key, idOf(f.key, f.title))?.scope ?? storeScope(f.scope), title: f.title, subjectType: 'Saved question', question: f.question, targetRoute: f.to, source: 'Ask Vedhra' });
    },
    onSaveView: (v) => {
      // The answer as shown: summary, table, period, sources and evidence, plus the full snapshot so it reopens unchanged
      const sn = v.snapshot;
      savedViews.save(role.key, {
        title: v.title,
        question: v.question,
        scope: v.scope,
        ...(sn
          ? {
              summary: `${sn.headline}. ${sn.body}`.replace(/\.\. /, '. '),
              columns: sn.table?.columns,
              rows: sn.table?.rows.map((r) => r.map(String)),
              source: sn.sources.join(' · '),
              sources: sn.sources,
              period: sn.period,
              evidence: sn.metrics?.map((m) => ({ label: m.label, value: m.value })),
              route: sn.investigate?.to,
              asOf: new Date(sn.savedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }),
            }
          : {}),
        ...({ snapshot: sn, key: v.key } as object),
      });
    },
    actionsFor: (a) => alertActions(role, `${a.question} ${a.headline} ${a.table?.title ?? ''}`),
  };
}

/**
 * Recommended actions for an Ask answer from the role's KAI alerts on the same subject (proactive intelligence): the
 * action, who is responsible, the expected impact and when it escalates if nobody acts.
 */
const STOP = new Set(['the', 'and', 'for', 'with', 'are', 'from', 'this', 'that', 'which', 'what', 'have', 'has', 'how', 'by', 'of', 'in', 'on', 'to', 'at', 'is', 'a', 'an', 'my', 'our', 'all', 'show', 'students', 'student']);
const wordsOf = (t: string) => new Set(t.toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').split(/\s+/).filter((w) => w.length > 2 && !STOP.has(w)).map((w) => w.replace(/s$/, '')));
export function alertActions(role: AdminRole, text: string) {
  const want = wordsOf(text);
  if (!want.size) return [];
  return alertsFor(role.key)
    .map((v) => {
      const al = v.alert;
      const have = wordsOf(`${al.title} ${al.area} ${al.kindLabel}`);
      const score = [...want].filter((w) => have.has(w)).length;
      return { v, score };
    })
    .filter((x) => x.score >= 1)
    .sort((x, y) => y.score - x.score)
    .slice(0, 2)
    .map(({ v }) => {
      const al = v.alert;
      const next = al.ladder[Math.min(v.level + 1, al.ladder.length - 1)];
      return {
        label: al.action,
        to: opens(role, al.link),
        owner: al.ladder[v.level]?.name ?? al.ladder[0]?.name,
        impact: al.impact,
        escalation: next && next !== al.ladder[v.level] ? `Escalates to ${next.name} if not acted on in ${next.after} days` : undefined,
      };
    });
}

/** Followed subjects (shared follows store), pinned first, as brief items. Links only where the role may open them. */
export function followedItems(role: AdminRole): BriefItem[] {
  return follows
    .active(role.key)
    .sort((a, b) => Number(b.pinnedToToday) - Number(a.pinnedToToday))
    .map((f) => ({ id: `f-${f.id}`, title: f.title, tag: f.pinnedToToday ? 'Pinned' : f.subjectType, sub: f.latestSignal ?? f.why, to: f.targetRoute ? opens(role, f.targetRoute) : undefined, action: f.question ? { label: 'Open analysis', onClick: () => todayAskHandler()?.(f.question!) } : undefined }));
}
/** Saved views (shared savedViews store) as a brief tab: reopen the analysis here, manage them on Following */
export function savedViewsTab(role: AdminRole): BriefCard['tabs'][number] {
  return {
    id: 'saved',
    label: 'Saved views',
    items: savedViews.list(role.key).map((v) => ({
      id: `sv-${v.id}`,
      title: v.title,
      tag: new Date(v.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }),
      sub: [v.period, v.question].filter(Boolean).join(' · '),
      to: opens(role, `/admin/following?tab=saved&view=${encodeURIComponent(v.id)}`) ?? opens(role, '/admin/following'),
      // Reopens with its original scope, period, evidence, sources, table and investigation
      action: { label: 'Reopen analysis', onClick: () => todayAskHandler()?.(v.question, snapshotOfView(v)) },
    })),
    empty: 'Save a view from Ask Vedhra to reopen it here.',
  };
}

/** A saved view as the Ask snapshot it was taken from (older views without one are rebuilt from their stored fields) */
export function snapshotOfView(v: SavedView): AnalysisSnapshot {
  const own = (v as SavedView & { snapshot?: AnalysisSnapshot }).snapshot;
  if (own) return own;
  const [headline, ...rest] = (v.summary ?? v.title).split('. ');
  return {
    question: v.question,
    headline,
    body: rest.join('. '),
    scope: v.scope ?? 'group',
    scopeLabel: v.scope === 'group' || !v.scope ? 'Entire group' : v.scope,
    period: v.period ?? v.asOf ?? '',
    sources: v.sources ?? (v.source ? [v.source] : []),
    table: v.columns && v.rows ? { title: v.title, columns: v.columns, rows: v.rows } : undefined,
    metrics: v.evidence?.map((e) => ({ label: e.label, value: e.value })),
    context: { scope: v.scope ?? 'group' },
    investigate: v.route ? { label: 'Investigate', to: v.route } : undefined,
    savedAt: v.createdAt,
  };
}

/* ── What matters today: KAI decisions in this role's focus (Tune my brief), else the role's own work items ── */
export type RoleTask = { title: string; sub?: string; to: string; label: string };
export const decisionsOf = (role: AdminRole) => briefFor(getBriefState(), role.id).filter((r) => inFocus(role.key, r.rec.category as Category));

function DecisionsWidget({ role, tasks }: { role: AdminRole; tasks: RoleTask[] }) {
  const list = decisionsOf(role).slice(0, 4);
  const rows = list.length
    ? list.map((r) => ({ key: r.rec.id, title: r.view.title, sub: undefined as string | undefined, to: `/admin/decisions/${r.rec.id}`, label: `Review · ${impactLabel(r.rec, r.value)}` }))
    : tasks.slice(0, 4).map((t) => ({ key: t.title, title: t.title, sub: t.sub, to: t.to, label: t.label }));
  if (!rows.length) return <p className="body-sm text-secondary">Nothing needs you right now.</p>;
  return (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
      {rows.map((r) => (
        <li key={r.key} style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <span className="label-md">{r.title}</span>
          {r.sub && <span className="body-xs text-secondary">{r.sub}</span>}
          {opens(role, r.to) && (
            <Link to={r.to} className="label-sm" style={{ color: 'var(--text-link, var(--brand-600))', textDecoration: 'none' }}>
              {r.label} →
            </Link>
          )}
        </li>
      ))}
    </ul>
  );
}

/** "What matters today": the old Overview's hero (top KAI decisions, or the role's own work items) */
export function decisionsReport(role: AdminRole, pillar: string, tasks: () => RoleTask[] = () => []): ReportDef {
  return {
    id: 'decisions',
    title: 'What matters today',
    pillar,
    subtitle: 'KAI recommendations ranked by impact, urgency and confidence (Tune my brief), or your own work items',
    defaultSpan: 1,
    get: () => {
      const list = decisionsOf(role);
      const t = list.length ? [] : tasks();
      const count = list.length || t.length;
      return {
        sub: count ? `${count === 1 ? 'One thing needs' : `${Math.min(count, list.length ? 3 : count)} things need`} you today` : 'Nothing needs you right now',
        pill: count ? { text: String(count), tone: 'danger' } : undefined,
        summary: list.length ? `${list.length} KAI recommendations wait for your decision; the first is “${list[0].view.title}”.` : t.length ? `${t.length} work items need you today.` : 'Nothing needs you right now.',
        table: list.length
          ? { columns: ['Decision', 'Impact'], rows: list.map((r) => [r.view.title, impactLabel(r.rec, r.value)]), rowTo: list.map((r) => `/admin/decisions/${r.rec.id}`) }
          : { columns: ['Work item', 'Next step'], rows: t.map((x) => [x.title, x.label]), rowTo: t.map((x) => opens(role, x.to)) },
        visual: { kind: 'custom', render: () => <DecisionsWidget role={role} tasks={t} /> },
        more: list.length ? { label: `See all decisions (${list.length})`, to: '/admin/decisions' } : undefined,
        to: list.length ? '/admin/decisions' : undefined,
        source: 'KAI recommendations · Tune my brief',
        updated: 'Ranked 08:00',
      };
    },
  };
}

/* ── Awaiting your approval (Approve / Return), for roles that approve what others send up ── */
function ApprovalsWidget({ role }: { role: AdminRole }) {
  const [toast, setToast] = useState<string | null>(null);
  const list = awaitingMe(getBriefState(), role.id);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {list.length ? (
        <table className={tb.table}>
          <tbody>
            {list.map((d) => (
              <ApprovalRow key={`${d.owner}:${d.recId}`} d={d} role={role} onNotice={setToast} />
            ))}
          </tbody>
        </table>
      ) : (
        <p className="body-sm text-secondary">Nothing waiting for your approval.</p>
      )}
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}
export function approvalsReport(role: AdminRole, pillar: string): ReportDef | null {
  if (!approvesForOthers(role.key)) return null;
  return {
    id: 'approvals',
    title: 'Awaiting your approval',
    pillar,
    subtitle: 'Decisions the HODs sent up to you: Approve or Return for revision',
    defaultSpan: 2,
    get: () => {
      const list = awaitingMe(getBriefState(), role.id);
      return {
        pill: list.length ? { text: `${list.length} pending`, tone: 'warning' } : undefined,
        summary: list.length ? `${list.length} decisions wait for your approval.` : 'Nothing is waiting for your approval.',
        table: { columns: ['Decision', 'From'], rows: list.map((d) => [d.recId.replace(/^r-/, '').replace(/-/g, ' '), d.owner]), rowTo: list.map((d) => `/admin/decisions/${d.recId}`) },
        visual: { kind: 'custom', render: () => <ApprovalsWidget role={role} /> },
        to: '/admin/decisions',
        source: 'Decisions sent up for approval',
        updated: UPDATED,
      };
    },
  };
}

/* ── Questions to KAI and the help desk (last 30 days) ── */
export function helpdeskReport(role: AdminRole, pillar: string): ReportDef | null {
  if (!hasModule(role.key, 'support')) return null;
  return {
    id: 'helpdesk',
    title: 'Questions to KAI and the help desk',
    pillar,
    subtitle: 'Last 30 days: raised, answered by KAI, waiting, late and question types',
    defaultSpan: 4,
    defaultHeight: 'tall',
    get: () => {
      const sup = SUPPORT(role.id);
      return {
        sub: 'Last 30 days',
        summary: `${fmtN(sup.raised)} questions raised; KAI answered ${fmtN(sup.answered)} (${Math.round((sup.answered / sup.raised) * 100)}%); ${sup.pastSla} replies are late.`,
        table: { columns: ['Measure', 'Count'], rows: [['Questions raised', sup.raised], ['Answered by KAI', sup.answered], ['Waiting for staff', sup.pending], ['Late replies', sup.pastSla], ['Sent up to admin today', sup.escalated]] },
        visual: { kind: 'custom', render: () => <SupportSummary roleId={role.id} /> },
        to: '/admin/requests',
        source: 'Support & Request desk',
        updated: UPDATED,
      };
    },
  };
}
export function helpdeskKpi(role: AdminRole, pillar: string): KpiDef | null {
  if (!hasModule(role.key, 'support')) return null;
  return {
    id: 'grievances-sla',
    label: 'Open Grievances',
    icon: 'support',
    pillar,
    subtitle: 'Requests waiting for staff, late replies and SLA',
    get: () => {
      const sup = SUPPORT(role.id);
      const ok = 100 - (sup.pastSla / sup.raised) * 100;
      return { value: n(sup.pending), change: `${sup.escalated} sent up today`, changeTone: 'warning', target: `${ok.toFixed(0)}% within SLA · ${sup.pastSla} late replies`, progress: ok, light: light(ok, 97, 90), source: 'Support & Request desk', updated: UPDATED, to: '/admin/requests' };
    },
  };
}

/* ── My indicators (pinned in Tune my brief) ── */
const IND_MODULE: Record<string, AdminModule> = { raised: 'support', answered: 'support', pending: 'support', pastSla: 'support', escalated: 'support', attendance: 'academic', attention: 'academic', papers: 'exams', overdue: 'fees', collection: 'fees' };
function indicatorValue(id: string, role: AdminRole): string {
  const sup = SUPPORT(role.id);
  const [ac, ex, fe] = INTEL[role.id];
  const v: Record<string, string> = { raised: fmtN(sup.raised), answered: fmtN(sup.answered), pending: fmtN(sup.pending), pastSla: fmtN(sup.pastSla), escalated: fmtN(sup.escalated), attendance: ac.a.value, attention: ac.b.value, papers: ex.a.value, overdue: fe.a.value, collection: fe.b.value };
  return v[id] ?? '—';
}
export const pinnedIndicators = (role: AdminRole) => prefsOf(getBriefState(), role.id).indicators.filter((id) => hasModule(role.key, IND_MODULE[id] ?? 'brief'));
export function indicatorsReport(role: AdminRole, pillar: string): ReportDef {
  return {
    id: 'my-indicators',
    title: 'My indicators',
    pillar,
    subtitle: 'The figures you pinned in Tune my brief',
    defaultSpan: 1,
    get: () => {
      const ids = pinnedIndicators(role);
      if (!ids.length) return null;
      const label = (id: string) => INDICATORS.find((i) => i.id === id)?.label ?? id;
      return {
        summary: ids.map((id) => `${label(id)} ${indicatorValue(id, role)}`).join(' · '),
        table: { columns: ['Indicator', 'Now'], rows: ids.map((id) => [label(id), indicatorValue(id, role)]) },
        visual: { kind: 'list', items: ids.map((id) => ({ title: label(id), metric: indicatorValue(id, role), tone: id === 'pastSla' || id === 'overdue' ? 'danger' : 'info', to: opens(role, `/admin/${IND_MODULE[id] === 'support' ? 'requests' : `intel/${IND_MODULE[id] === 'exams' ? 'exams' : IND_MODULE[id] === 'fees' ? 'fees' : 'academic'}`}`) })) },
        more: { label: 'Change in Tune my brief', to: '/admin/settings/brief' },
        source: 'Tune my brief · pinned indicators',
        updated: UPDATED,
      };
    },
  };
}

/* ── KAI alerts for this role (proactive: evidence, owner and escalation) ── */
export function alertsReport(role: AdminRole, pillar: string): ReportDef {
  return {
    id: 'kai-alerts',
    title: 'KAI alerts',
    pillar,
    subtitle: 'Proactive alerts for your area, with who has them and when they escalate',
    defaultSpan: 2,
    get: () => {
      const list = alertsFor(role.key);
      if (!list.length) return null;
      const open = list.filter((v) => v.status === 'open');
      return {
        pill: { text: `${open.length} open`, tone: open.length ? 'danger' : 'success' },
        summary: `${open.length} of ${list.length} KAI alerts in your area are open; ${list[0].alert.title.toLowerCase()} is first.`,
        table: { columns: ['Alert', 'Where it is', 'Source'], rows: list.map((v) => [v.alert.title, v.label, v.alert.source]), rowTo: list.map((v) => opens(role, v.alert.link)) },
        visual: { kind: 'list', items: list.slice(0, 4).map((v) => ({ title: v.alert.title, sub: `${v.label}${v.next ? ` · ${v.next}` : ''}`, metric: v.alert.kindLabel, tone: v.status === 'open' ? (v.level > 0 ? 'danger' : 'warning') : v.status === 'done' ? 'success' : 'info', to: opens(role, v.alert.link) })) },
        more: list.length > 4 ? { label: `View all ${list.length} on KAI home`, to: '/admin' } : undefined,
        source: 'KAI proactive alerts',
        updated: UPDATED,
      };
    },
  };
}

/* ── Budget proposals 2027-28 (Budgeting: HOD → Dean → Finance → VC) for the departments in a role's area ── */
export const budgetDeptsOf = (filter: (d: (typeof BUDGET_DEPTS)[number]) => boolean) => BUDGET_DEPTS.filter(filter);
export function budgetPlan(role: AdminRole, depts: typeof BUDGET_DEPTS) {
  const st = budgetNow();
  const actor = actorFor(role.key);
  const rows = depts.map((d) => {
    const lines = BUDGET_LINES.filter((l) => l.deptId === d.id);
    const approved26 = lines.reduce((x, l) => x + l.approved26, 0);
    const actual26 = lines.reduce((x, l) => x + l.actual26, 0);
    const proposed = lines.reduce((x, l) => x + proposedOf(st, l.key), 0);
    const status: PlanStatus = planStatusOf(st, d.id);
    return { d, status, approved26, actual26, proposed, growth: approved26 ? ((proposed - approved26) / approved26) * 100 : 0, needsMe: canAct(actor, status) };
  });
  return { rows, needsMe: rows.filter((r) => r.needsMe), approved26: rows.reduce((x, r) => x + r.approved26, 0), actual26: rows.reduce((x, r) => x + r.actual26, 0), proposed: rows.reduce((x, r) => x + r.proposed, 0) };
}
export function budgetProposalsReport(role: AdminRole, pillar: string, depts: () => typeof BUDGET_DEPTS, who: string): ReportDef {
  return {
    id: 'budget-proposals',
    title: 'Budget proposals 2027-28',
    pillar,
    subtitle: `Where each ${who} proposal stands (HOD → Dean → Finance → Vice-Chancellor) and what waits for you`,
    defaultSpan: 2,
    get: () => {
      const p = budgetPlan(role, depts());
      if (!p.rows.length) return null;
      const cr = (x: number) => `₹${x.toFixed(2)} Cr`;
      return {
        pill: p.needsMe.length ? { text: `${p.needsMe.length} with you`, tone: 'warning' } : { text: 'None with you', tone: 'success' },
        sub: `${cr(p.proposed)} proposed against ${cr(p.approved26)} this year`,
        summary: `${p.rows.length} ${who} proposals: ${p.needsMe.length} wait for you; ${p.rows.filter((r) => r.status === 'Approved').length} are approved.`,
        table: { columns: ['Department', 'Status', 'Proposed', 'This year', 'Growth'], rows: p.rows.map((r) => [r.d.name, r.status, cr(r.proposed), cr(r.approved26), `${r.growth >= 0 ? '+' : ''}${r.growth.toFixed(1)}%`]), rowTo: p.rows.map(() => '/admin/budget?tab=planning') },
        visual: {
          kind: 'progress',
          items: [...p.rows].sort((a, b) => Number(b.needsMe) - Number(a.needsMe)).slice(0, 6).map((r) => ({ label: r.d.name, pill: r.needsMe ? 'With you' : r.status, display: `${cr(r.proposed)} · ${r.growth >= 0 ? '+' : ''}${r.growth.toFixed(0)}%`, pct: r.approved26 ? Math.min(100, (r.actual26 / r.approved26) * 100) : 0, light: r.needsMe ? 'amber' : r.status === 'Returned' ? 'red' : 'green', note: `${((r.actual26 / Math.max(r.approved26, 0.0001)) * 100).toFixed(0)}% of this year spent`, to: '/admin/budget?tab=planning' })),
        },
        more: p.rows.length > 6 ? { label: `View all ${p.rows.length}`, to: '/admin/budget?tab=planning' } : undefined,
        to: '/admin/budget?tab=planning',
        source: 'Budgeting · 2027-28 proposals',
        updated: UPDATED,
      };
    },
  };
}

/* ── Records waiting for this role to verify (connected indicators) ── */
export function recordsToVerify(role: AdminRole) {
  return allIndicators()
    .filter((x) => x.def.verifiers.includes(role.key) && x.pending > 0)
    .map((x) => ({ slug: x.def.slug, title: x.def.title, pending: x.pending, usedBy: x.def.usedBy.join(', ') }));
}

/* ── Leadership brief: priorities, following, updates (since last review, upcoming, waiting for you) ── */
export type Upcoming = { id: string; title: string; sub: string; due: string; to?: string };
const CHANGE_MODULE: Record<string, AdminModule> = { 'Average attendance': 'academic', 'Question papers approved': 'exams', 'Overdue fees': 'fees', 'Escalated to admin': 'support' };
const CHANGE_TO: Record<string, string> = { 'Average attendance': '/admin/intel/academic', 'Question papers approved': '/admin/intel/exams', 'Overdue fees': '/admin/intel/fees', 'Escalated to admin': '/admin/requests' };
export const changesOf = (role: AdminRole) => CHANGES[role.id].filter((c) => hasModule(role.key, CHANGE_MODULE[c.metric] ?? 'brief'));

export function briefOf(role: AdminRole, o: { priorities?: () => BriefItem[]; upcoming?: () => Upcoming[]; waiting?: () => BriefItem[]; since?: () => BriefItem[] } = {}): () => BriefCard[] {
  return () => {
    const tst = targetsNow();
    const own = TARGETS.filter((t) => t.owner === role.key).map((t) => {
      const now = t.now();
      const target = tst[t.id].value;
      const st = tst[t.id].status;
      return {
        id: `t-${t.id}`,
        title: t.label,
        pill: `Target ${fmtTarget(t.id, target)}`,
        sub: `Now ${fmtTarget(t.id, now)}${st === 'proposed' ? ' · your change is with the Vice-Chancellor' : st === 'withChairman' ? ' · with the Chairman' : st === 'returned' ? ' · returned to you' : ' · approved'}`,
        tone: now >= target ? ('success' as const) : ('warning' as const),
        to: opens(role, t.module),
        action: opens(role, t.module) ? { label: st === 'returned' ? 'Revise target' : 'Open', to: t.module } : undefined,
      };
    });
    const priorities = [...own, ...(o.priorities?.() ?? [])];
    const since = [
      ...changesOf(role).map((c, i) => ({ id: `c-${i}`, title: `${c.metric === 'Escalated to admin' ? 'Sent up to admin' : c.metric}: ${c.value}`, isNew: i === 0, tag: `${c.dir === 'up' ? '▲' : '▼'} ${c.delta}`, sub: `${c.note} · since last brief`, tone: c.good ? ('success' as const) : ('danger' as const), to: opens(role, CHANGE_TO[c.metric]) })),
      ...(o.since?.() ?? []),
    ];
    const up = (o.upcoming?.() ?? []).sort((a, b) => a.due.localeCompare(b.due));
    const waiting: BriefItem[] = [
      ...(approvesForOthers(role.key) ? awaitingMe(getBriefState(), role.id).map((d) => ({ id: `a-${d.recId}`, title: `Approval: ${d.recId.replace(/^r-/, '').replace(/-/g, ' ')}`, sub: 'Sent up for your approval', to: `/admin/decisions/${d.recId}`, action: { label: 'Review', to: `/admin/decisions/${d.recId}` } })) : []),
      ...waitingFor(role.key).map((t) => ({ id: `w-${t.id}`, title: `Target: ${t.label}`, sub: 'Returned to you for a new proposal', to: opens(role, t.module), action: opens(role, t.module) ? { label: 'Revise', to: t.module } : undefined })),
      ...heldBy(role.key).map((a) => ({ id: `h-${a.id}`, title: a.title, sub: `Task with you · due ${new Date(a.due).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`, tag: a.area, to: '/admin/assigned', action: { label: 'Open task', to: '/admin/assigned' } })),
      ...(o.waiting?.() ?? []),
    ];
    return [
      { id: 'priorities', title: 'Your priorities', link: { label: 'View all', to: '/admin/priorities' }, tabs: [{ id: 'p', label: 'Targets and focus', items: priorities, empty: 'No targets or focus items are owned by you.' }] },
      {
        id: 'following',
        title: 'Following',
        link: { label: 'View all', to: '/admin/following' },
        tabs: [{ id: 'f', label: 'Following', items: followedItems(role), empty: 'You follow nothing yet. Use Follow on an answer or a report.' }, savedViewsTab(role)],
      },
      {
        id: 'updates',
        title: 'Recently viewed & updates',
        link: { label: 'History', to: '/admin/history' },
        tabs: [
          { id: 'since', label: 'Since last review', items: since, empty: 'Nothing has changed since your last brief.' },
          { id: 'recent', label: 'Recent updates', items: history.recent(role.key, 5).map((e) => ({ id: `hi-${e.id}`, title: e.title, sub: e.outcome ? `${e.category} · ${e.outcome}` : `${e.category} · ${e.decisionMakers}`, tag: new Date(`${e.eventDate}T00:00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), tone: e.outcomeTone, to: opens(role, e.relatedRoute) ?? `/admin/history?q=${encodeURIComponent(e.title)}` })), empty: 'No recorded decisions in your area yet.' },
          { id: 'upcoming', label: 'Upcoming', items: up.map((u) => ({ id: u.id, title: u.title, sub: u.sub, tag: daysUntil(u.due) ? `In ${daysUntil(u.due)} days` : 'Today or past', to: opens(role, u.to) })), empty: 'No dates coming up.' },
          { id: 'waiting', label: 'Waiting for you', items: waiting, empty: 'Nothing waiting for you.' },
        ],
      },
    ];
  };
}

/** Common catalog items every admin role gets (decisions, approvals, help desk, indicators, alerts) */
export function commonReports(role: AdminRole, pillar: string, tasks?: () => RoleTask[]): ReportDef[] {
  return [decisionsReport(role, pillar, tasks), approvalsReport(role, pillar), helpdeskReport(role, pillar), indicatorsReport(role, pillar), alertsReport(role, pillar)].filter((r): r is ReportDef => !!r);
}
