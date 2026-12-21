import { ADMIN_ROLES, type AdminRole } from '@/screens/admin/adminRole';
import { alertsFor } from '@/screens/admin/proactive/proactiveStore';
import { accessChanged, hasModule, ROLE_ACCESS } from '@/screens/admin/roleAccess';
import { CHECKS, REQUESTS, SYSTEMS } from '@/screens/admin/systems/SystemsAccess';
import { SUPPORT } from '@/screens/admin/brief/briefStore';
import type { AskRule, Dimension, KpiDef, MetricDef, ReportDef, Scope, TodayConfig } from '@/screens/shared/today/types';
import { auditEntries } from '@/store/audit';
import { allowedFor, connectorsNow, CONNECTED_COUNTS, type PortalKey } from '@/store/connectors';
import { light, n, UPDATED } from '../vcData';
import { adminHooks, briefOf, commonReports, dateLineOf, firstNameOf, helpdeskKpi, type RoleTask } from './common';

/**
 * CIO / CDO's Today (Mr. Arjun Bhat). Systems, data quality, integrations and access (his access: Systems and Access,
 * Support, Priorities, Following, History; no Explore, §C). Figures read the Systems and Access page's own lists
 * (connected systems, access requests, data checks), the role-access map, KAI's alerts (gateway sync, NIRF data checks),
 * the audit log and mailbox connections. Old Overview kept: "What matters today" (gateway sync, data checks blocking
 * NIRF, access requests), the Systems and Access tile (Systems connected · failing, Data checks failing), My indicators,
 * since-last-brief and the help desk.
 */

const R = { systems: '/admin/systems', access: '/admin/systems?tab=access', connected: '/admin/systems?tab=systems', data: '/admin/systems?tab=data', connectors: '/admin/settings/connectors', audit: '/admin/audit', requests: '/admin/requests' };
const P = { systems: 'Systems & Integrations', data: 'Data Quality', access: 'Access & Security', service: 'Service & Alerts' };
const SCOPES: Scope[] = [{ id: 'all', label: 'All systems', words: ['all systems', 'everything', 'ken42 university'] }];
const failing = () => SYSTEMS.filter((s) => s.status === 'fail');
const warn = () => SYSTEMS.filter((s) => s.status === 'warn');
const STATUS_LABEL: Record<string, string> = { ok: 'Syncing', warn: 'Late', fail: 'Failing' };
const RANK: Record<string, number> = { fail: 0, warn: 1, ok: 2 };
const PERSONAS = ADMIN_ROLES.filter((r) => ROLE_ACCESS[r.key]);
const modulesOf = (key: string) => ROLE_ACCESS[key].modules.filter((m) => hasModule(key, m)).length;
const DAY = 86400000;

function kpis(role: AdminRole): KpiDef[] {
  return [
    {
      id: 'systems',
      label: 'Systems Connected',
      icon: 'refresh',
      pillar: P.systems,
      subtitle: 'Integrations feeding Vedhra, and any that fail or run late',
      get: () => ({ value: `${SYSTEMS.length} · ${failing().length} failing`, change: warn().length ? `${warn().length} late` : 'None late', changeTone: failing().length ? 'danger' : 'success', target: failing().map((s) => `${s.name}: ${s.last}`).join(' · ') || 'Every system synced on time', progress: ((SYSTEMS.length - failing().length - warn().length) / SYSTEMS.length) * 100, light: failing().length ? 'red' : warn().length ? 'amber' : 'green', source: 'System logs', updated: UPDATED, to: R.connected }),
    },
    {
      id: 'data-checks',
      label: 'Data Checks Failing',
      icon: 'alert',
      pillar: P.data,
      subtitle: 'Mismatches that block statutory uploads (NIRF, AISHE)',
      get: () => ({ value: String(CHECKS.length), change: 'Blocks the NIRF upload', changeTone: CHECKS.length ? 'danger' : 'success', target: `Owners: ${CHECKS.map((c) => c.owner).join(', ')}`, progress: CHECKS.length ? 40 : 100, light: CHECKS.length ? 'red' : 'green', source: 'Data checks', updated: UPDATED, to: R.data }),
    },
    {
      id: 'access-requests',
      label: 'Access Requests',
      icon: 'shield',
      pillar: P.access,
      subtitle: 'People asking for more access, checked against their role',
      get: () => ({ value: String(REQUESTS.length), change: 'Waiting for you', changeTone: REQUESTS.length ? 'warning' : 'success', target: REQUESTS.map((r) => `${r.who}: ${r.wants}`).join(' · '), progress: REQUESTS.length ? 50 : 100, light: REQUESTS.length ? 'amber' : 'green', source: 'Systems and Access', updated: UPDATED, to: R.access }),
    },
    {
      id: 'roles',
      label: 'Roles Set Up',
      icon: 'users',
      pillar: P.access,
      subtitle: 'Admin roles and any access changed from the defaults',
      get: () => {
        const changed = PERSONAS.filter((r) => accessChanged(r.key)).length;
        return { value: String(PERSONAS.length), change: changed ? `${changed} changed from default` : 'All on defaults', changeTone: changed ? 'warning' : 'success', target: 'From Chairman to CIO · every change is in the audit log', progress: 100, light: 'green', source: 'Role access map', updated: UPDATED, to: R.access };
      },
    },
    {
      id: 'mailboxes',
      label: 'Mailboxes Connected',
      icon: 'mail',
      pillar: P.systems,
      subtitle: 'Faculty, students and admin staff who connected their mailbox to KAI',
      get: () => {
        // Only once Google email is set up, and only for the audiences allowed to connect: the Connectors page's own counts
        const st = connectorsNow();
        if (st.workspace.status !== 'on') return { value: 'Not set up', change: 'Google email is off', changeTone: 'warning', target: 'Set up Google email in Connectors so people can connect their mailbox', progress: 0, light: 'amber', source: 'Connectors', updated: UPDATED, to: R.connectors };
        const c = (Object.keys(CONNECTED_COUNTS) as PortalKey[]).filter((p) => allowedFor(st, p)).map((p) => CONNECTED_COUNTS[p]);
        if (!c.length) return { value: 'None allowed', change: 'No audience can connect', changeTone: 'warning', target: 'Allow faculty, students or admin staff in Connectors', progress: 0, light: 'amber', source: 'Connectors', updated: UPDATED, to: R.connectors };
        const done = c.reduce((x, k) => x + k.done, 0);
        const total = c.reduce((x, k) => x + k.total, 0);
        return { value: `${((done / total) * 100).toFixed(0)}%`, change: `${n(done)} of ${n(total)}`, changeTone: 'info', target: c.map((k) => `${k.label} ${k.done}/${k.total}`).join(' · '), progress: (done / total) * 100, light: light((done / total) * 100, 60, 30), source: 'Connectors', updated: UPDATED, to: R.connectors };
      },
    },
    {
      id: 'open-alerts',
      label: 'KAI Alerts',
      icon: 'flash',
      pillar: P.service,
      subtitle: 'Open proactive alerts for systems and data',
      get: () => {
        const list = alertsFor(role.key);
        const open = list.filter((v) => v.status === 'open');
        return { value: String(open.length), change: `${list.length} in all`, changeTone: open.length ? 'danger' : 'success', target: open[0] ? `${open[0].alert.title} · ${open[0].label}` : 'Nothing open', progress: list.length ? ((list.length - open.length) / list.length) * 100 : 100, light: open.length ? 'red' : 'green', source: 'KAI proactive alerts', updated: UPDATED, to: '/admin' };
      },
    },
    {
      id: 'audit',
      label: 'Changes Logged (7 days)',
      icon: 'file',
      pillar: P.access,
      subtitle: 'Actions recorded in the audit log this week',
      get: () => {
        const xs = auditEntries().filter((e) => e.at > Date.now() - 7 * DAY);
        return { value: n(xs.length), change: `${xs.filter((e) => /access|following/i.test(e.area)).length} access or follow changes`, changeTone: 'info', target: xs[0] ? `Latest: ${xs[0].action} · ${xs[0].by}` : 'No changes this week', progress: 100, light: 'green', source: 'Audit log', updated: 'Live', to: R.audit };
      },
    },
    ...[helpdeskKpi(role, P.service)].filter((k): k is KpiDef => !!k),
  ];
}

function reports(role: AdminRole): ReportDef[] {
  const tasks = (): RoleTask[] => [
    ...failing().map((s) => ({ title: `${s.name.replace(/ \(.+\)/, '')} sync failed twice this morning`, sub: s.last, to: R.connected, label: 'Fix the sync' })),
    ...(CHECKS.length ? [{ title: `${CHECKS.length} data checks are failing and block the NIRF upload`, sub: CHECKS.map((c) => c.field).join(', '), to: R.data, label: 'See data checks' }] : []),
    ...(REQUESTS.length ? [{ title: `${REQUESTS.length} access requests are waiting for you`, sub: REQUESTS.map((r) => r.who).join(', '), to: R.access, label: 'Review requests' }] : []),
  ];
  return [
    ...commonReports(role, P.service, tasks),
    {
      id: 'systems',
      title: 'Connected systems',
      pillar: P.systems,
      subtitle: 'What each system feeds and when it last synced',
      defaultSpan: 2,
      get: () => {
        const xs = [...SYSTEMS].sort((a, b) => RANK[a.status] - RANK[b.status]);
        return {
          pill: { text: `${failing().length} failing`, tone: failing().length ? 'danger' : 'success' },
          summary: `${SYSTEMS.length} systems feed Vedhra; ${failing().length} failing and ${warn().length} late.`,
          table: { columns: ['System', 'Feeds', 'Status', 'Last sync'], rows: xs.map((s) => [s.name, s.what, STATUS_LABEL[s.status], s.last]), rowTo: xs.map(() => R.connected) },
          visual: { kind: 'list', items: xs.map((s) => ({ title: s.name, sub: `${s.what} · ${s.last}`, metric: STATUS_LABEL[s.status], tone: s.status === 'fail' ? 'danger' : s.status === 'warn' ? 'warning' : 'success', to: R.connected })) },
          to: R.connected,
          source: 'System logs',
          updated: UPDATED,
        };
      },
    },
    {
      id: 'data-checks',
      title: 'Data checks',
      pillar: P.data,
      subtitle: 'Mismatches between systems and statutory returns, with their owner',
      defaultSpan: 2,
      get: () => ({
        pill: { text: `${CHECKS.length} failing`, tone: CHECKS.length ? 'danger' : 'success' },
        summary: `${CHECKS.length} data checks fail; NIRF uses these figures, so a mismatch can lower the score.`,
        table: { columns: ['Field', 'Issue', 'Owner'], rows: CHECKS.map((c) => [c.field, c.issue, c.owner]), rowTo: CHECKS.map(() => R.data) },
        visual: { kind: 'list', items: CHECKS.map((c) => ({ title: c.field, sub: c.issue, metric: c.owner, tone: 'danger' as const, to: R.data })) },
        to: R.data,
        source: 'Data checks',
        updated: UPDATED,
      }),
    },
    {
      id: 'access-requests',
      title: 'Access requests',
      pillar: P.access,
      subtitle: 'Who asked for more access and why',
      defaultSpan: 1,
      get: () => ({
        summary: `${REQUESTS.length} people asked for more access; KAI checks each against what their role needs.`,
        table: { columns: ['Who', 'Role', 'Wants', 'Why'], rows: REQUESTS.map((r) => [r.who, r.role, r.wants, r.why]), rowTo: REQUESTS.map(() => R.access) },
        visual: { kind: 'list', items: REQUESTS.map((r) => ({ title: `${r.who} · ${r.wants}`, sub: r.why, metric: r.role, tone: 'warning' as const, to: R.access, action: { label: 'Review', to: R.access } })) },
        to: R.access,
        source: 'Systems and Access',
        updated: UPDATED,
      }),
    },
    {
      id: 'who-sees-what',
      title: 'Who sees what',
      pillar: P.access,
      subtitle: 'Modules each admin role has, and changes from the defaults',
      defaultSpan: 2,
      get: () => ({
        summary: `${PERSONAS.length} admin roles; ${PERSONAS.filter((r) => accessChanged(r.key)).length} have access changed from the defaults.`,
        table: { columns: ['Role', 'Modules', 'Changed'], rows: PERSONAS.map((r) => [r.level, modulesOf(r.key), accessChanged(r.key) ? 'Yes' : 'No']), rowTo: PERSONAS.map(() => R.access) },
        visual: { kind: 'hbars', items: PERSONAS.map((r) => ({ label: r.level, value: modulesOf(r.key), display: `${modulesOf(r.key)} modules${accessChanged(r.key) ? ' · changed' : ''}`, tone: accessChanged(r.key) ? 'warning' : 'info', to: R.access })) },
        to: R.access,
        source: 'Role access map',
        updated: UPDATED,
      }),
    },
    {
      id: 'audit',
      title: 'Recent changes',
      pillar: P.access,
      subtitle: 'The latest actions in the audit log',
      defaultSpan: 2,
      get: () => {
        const xs = auditEntries().slice(0, 12);
        if (!xs.length) return null;
        return {
          summary: `${auditEntries().length} actions are in the audit log; the latest is “${xs[0].action}” by ${xs[0].by}.`,
          table: { columns: ['When', 'Who', 'Area', 'Action', 'Record'], rows: xs.map((e) => [new Date(e.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }), e.by, e.area, e.action, e.record]), rowTo: xs.map(() => R.audit) },
          visual: { kind: 'list', items: xs.slice(0, 5).map((e) => ({ title: `${e.action} · ${e.record}`, sub: `${e.by} · ${e.area}`, metric: new Date(e.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), tone: 'info' as const, to: R.audit })) },
          more: { label: 'Open audit log', to: R.audit },
          to: R.audit,
          source: 'Audit log',
          updated: 'Live',
        };
      },
    },
    {
      id: 'mailboxes',
      title: 'Mailbox connections',
      pillar: P.systems,
      subtitle: 'Who connected their mailbox so KAI can read and draft',
      defaultSpan: 1,
      get: () => {
        const c = Object.values(CONNECTED_COUNTS);
        return {
          summary: `${c.map((k) => `${k.done} of ${k.total} ${k.label}`).join(', ')} have connected their mailbox.`,
          table: { columns: ['Who', 'Connected', 'Total'], rows: c.map((k) => [k.label, k.done, k.total]), rowTo: c.map(() => R.connectors) },
          visual: { kind: 'progress', items: c.map((k) => ({ label: k.label[0].toUpperCase() + k.label.slice(1), display: `${k.done} / ${k.total}`, pct: (k.done / k.total) * 100, light: light((k.done / k.total) * 100, 60, 30), to: R.connectors })) },
          to: R.connectors,
          source: 'Connectors',
          updated: UPDATED,
        };
      },
    },
  ];
}

const DIMENSIONS: Dimension[] = [
  { id: 'system', label: 'System', words: ['by system', 'per system', 'each system'] },
  { id: 'status', label: 'Status', words: ['status', 'state'] },
  { id: 'owner', label: 'Owner', words: ['owner', 'owners', 'office'] },
  { id: 'role', label: 'Role', words: ['role', 'roles', 'persona'] },
];
const CUR = ['Today'];
const METRICS: MetricDef[] = [
  {
    id: 'sync',
    label: 'System sync health',
    pillar: P.systems,
    words: ['sync', 'syncs', 'integration', 'integrations', 'system health', 'uptime', 'connected systems'],
    dimensions: ['system', 'status'],
    defaultDimension: 'system',
    periods: CUR,
    defaultVisual: 'table',
    compute: ({ dimension }) => {
      const rows =
        dimension === 'status'
          ? (['ok', 'warn', 'fail'] as const).map((k) => ({ label: STATUS_LABEL[k], value: SYSTEMS.filter((s) => s.status === k).length, display: `${SYSTEMS.filter((s) => s.status === k).length} systems`, to: R.connected }))
          : SYSTEMS.map((s) => ({ label: s.name, value: RANK[s.status], pct: s.status === 'ok' ? 100 : s.status === 'warn' ? 50 : 5, display: `${STATUS_LABEL[s.status]} · ${s.last}`, light: s.status === 'ok' ? ('green' as const) : s.status === 'warn' ? ('amber' as const) : ('red' as const), note: s.what, to: R.connected }));
      return { headline: `${failing().length} failing`, headlineSub: `${SYSTEMS.length} systems · ${warn().length} late`, rows, columns: [dimension === 'status' ? 'Status' : 'System', 'Last sync'], to: R.connected, source: 'System logs', updated: UPDATED };
    },
  },
  {
    id: 'data-quality',
    label: 'Data checks',
    pillar: P.data,
    words: ['data check', 'data checks', 'data quality', 'mismatch', 'mismatches', 'aishe'],
    dimensions: ['owner'],
    defaultDimension: 'owner',
    periods: CUR,
    defaultVisual: 'table',
    compute: () => ({ headline: `${CHECKS.length} failing`, headlineSub: 'Block the NIRF upload', rows: CHECKS.map((c) => ({ label: c.owner, value: 1, display: `${c.field}: ${c.issue}`, to: R.data })), columns: ['Owner', 'Check'], to: R.data, source: 'Data checks', updated: UPDATED }),
  },
  {
    id: 'access',
    label: 'Access by role',
    pillar: P.access,
    words: ['access', 'permissions', 'modules', 'who sees what'],
    dimensions: ['role'],
    defaultDimension: 'role',
    periods: CUR,
    defaultVisual: 'bar',
    compute: () => ({ headline: `${PERSONAS.length} roles`, headlineSub: `${REQUESTS.length} access requests waiting`, rows: PERSONAS.map((r) => ({ label: r.level, value: modulesOf(r.key), display: `${modulesOf(r.key)} modules${accessChanged(r.key) ? ' · changed' : ''}`, to: R.access })), columns: ['Role', 'Modules'], to: R.access, source: 'Role access map', updated: UPDATED }),
  },
  {
    id: 'helpdesk',
    label: 'Help desk questions',
    pillar: P.service,
    words: ['help desk', 'helpdesk', 'tickets', 'questions', 'support'],
    dimensions: ['status'],
    defaultDimension: 'status',
    periods: ['Last 30 days'],
    defaultVisual: 'bar',
    compute: () => {
      const s = SUPPORT('admin');
      const rows: [string, number][] = [['Answered by KAI', s.answered], ['Waiting for staff', s.pending], ['Late replies', s.pastSla], ['Sent up to admin today', s.escalated]];
      return { headline: `${n(s.raised)} questions`, headlineSub: `KAI answered ${n(s.answered)} · ${s.pastSla} late replies`, rows: rows.map(([l, v]) => ({ label: l, value: v, display: n(v), to: R.requests })), columns: ['Status', 'Questions'], to: R.requests, source: 'Support & Request desk', updated: UPDATED };
    },
  },
];

const ASK_RULES: AskRule[] = [
  {
    id: 'blocking',
    match: /(what|which).*(fail|broken|block)|nirf upload/i,
    answer: () => ({
      headline: `${failing().length} system is failing and ${CHECKS.length} data checks block the NIRF upload`,
      body: `${failing().map((s) => `${s.name} (${s.what.toLowerCase()}) last tried ${s.last}`).join('; ')}. Payments since then are not matched to students, so Finance sees them as overdue. The data checks: ${CHECKS.map((c) => `${c.field.toLowerCase()} (${c.owner})`).join(', ')}.`,
      table: { title: 'Failing systems and data checks', columns: ['Item', 'Detail', 'Owner'], rows: [...failing().map((s) => [s.name, s.last, 'You']), ...CHECKS.map((c) => [c.field, c.issue, c.owner])], rowTo: [...failing().map(() => R.connected), ...CHECKS.map(() => R.data)] },
      sources: ['System logs', 'Data checks'],
      period: 'Today',
      followUps: ['System sync health by status', 'Data checks by owner', 'Access by role'],
      investigate: { label: 'Open Systems and Access', to: R.connected },
      pin: { prompt: 'System sync health by system', title: 'System sync health by system', metric: 'sync', dimension: 'system', period: 'Today', scope: 'selected', visual: 'table' },
      context: { metric: 'sync', dimension: 'system' },
    }),
  },
];

export function cioToday(role: AdminRole, extra: Partial<TodayConfig> = {}): TodayConfig {
  return {
    userId: role.key,
    firstName: firstNameOf(role),
    dateLine: dateLineOf(role),
    scopes: SCOPES,
    defaultScope: 'all',
    kpis: kpis(role),
    defaultKpis: ['systems', 'data-checks', 'access-requests', 'open-alerts', 'roles', 'mailboxes'],
    reports: reports(role),
    defaultReports: ['decisions', 'systems', 'data-checks', 'access-requests', 'kai-alerts', 'who-sees-what', 'audit', 'my-indicators', 'helpdesk'],
    pillars: [P.systems, P.data, P.access, P.service],
    metrics: METRICS,
    dimensions: DIMENSIONS,
    vague: [{ words: ['performance', 'how are we doing', 'kpi', 'overview', 'health', 'status'], question: 'Which measure should the report show?', metrics: ['sync', 'data-quality', 'access', 'helpdesk'] }],
    unavailable: [
      { words: ['server cpu', 'cpu', 'latency', 'bandwidth', 'network traffic'], label: 'infrastructure monitoring' },
      { words: ['cyber', 'phishing', 'intrusion', 'firewall'], label: 'security monitoring' },
      { words: ['licence cost', 'license cost', 'software spend'], label: 'software spend (Finance’s Budgeting)' },
      { words: ['fees', 'attendance', 'placement', 'admissions', 'students at risk'], label: 'institutional outcomes (not part of your access)' },
    ],
    chips: [
      { kind: 'add', label: 'System sync health', prompt: 'System sync health by system' },
      { kind: 'add', label: 'Data checks by owner', prompt: 'Data checks by owner' },
      { kind: 'add', label: 'Access by role', prompt: 'Access by role' },
      { kind: 'ask', label: 'What is blocking the NIRF upload?', prompt: 'What is blocking the NIRF upload?' },
    ],
    brief: briefOf(role, {
      priorities: () => [
        { id: 'cp-sync', title: 'Restore the payment gateway sync', pill: failing().length ? 'Failing' : 'Syncing', sub: failing()[0]?.last ?? 'Synced on time', tone: failing().length ? 'danger' : 'success', to: R.connected, action: { label: 'Open systems', to: R.connected } },
        { id: 'cp-data', title: 'Clear the data checks before the NIRF upload', pill: `${CHECKS.length} failing`, sub: CHECKS.map((c) => c.owner).join(', '), tone: CHECKS.length ? 'warning' : 'success', to: R.data, action: { label: 'See data checks', to: R.data } },
      ],
      upcoming: () => [{ id: 'u-nirf', title: 'NIRF data file due', sub: 'Needs the data checks cleared', due: '2027-01-15', to: R.data }],
      waiting: () => REQUESTS.map((r) => ({ id: `ar-${r.rk}`, title: `${r.who}: ${r.wants}`, sub: r.why, to: R.access, action: { label: 'Review', to: R.access } })),
    }),
    askRules: ASK_RULES,
    askSuggestions: ['What is blocking the NIRF upload?', 'System sync health by status', 'Access by role'],
    // The role's own wording (not the Vice-Chancellor's "University Pulse" / "leadership brief")
    labels: { pulse: 'Systems and data pulse', brief: 'Your brief', reports: 'Systems reports', board: 'Today' },
    search: () => [],
    ...adminHooks(role),
    ...extra,
  };
}
