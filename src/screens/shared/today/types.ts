import type { ReactNode } from 'react';
import type { IconName } from '@/components/Icon';

/**
 * Today command centre engine (Rubina's VC prototype + the client's functional requirements, Dec 2026).
 * Portal-agnostic: a role config (admin VC, Dean, … or the faculty and student portals later) supplies the people,
 * scopes, KPIs, reports, brief, metrics for AI reports, Ask answers and search. The engine owns the layout, editing,
 * persistence, custom-report generation, Ask panel and global search UI. No portal-specific imports here.
 */

export type Light = 'green' | 'amber' | 'red';
export type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';
export type Span = 1 | 2 | 3 | 4;
export type Height = 'std' | 'tall';
export type DisplayMode = 'visual' | 'summary' | 'table';

/** Source and freshness, shown on every KPI and report */
export type Freshness = { source: string; updated: string; stale?: boolean };

export type KpiValue = Freshness & {
  value: string;
  /** Change pill, e.g. "+4.8% YoY" */
  change?: string;
  changeTone?: Tone;
  /** Target line, e.g. "Target 96% · 1,390 of 1,476 retained" */
  target: string;
  /** 0–100 */
  progress: number;
  light: Light;
  /** Drill-down: the report or investigation */
  to?: string;
  /** The figure does not split by the selected institution: says which scope it is */
  scopeNote?: string;
};
export type KpiDef = {
  id: string;
  label: string;
  icon: IconName;
  pillar: string;
  /** Catalog line */
  subtitle: string;
  /** null = no data for this scope (shown as an empty state) */
  get: (scope: string) => KpiValue | null;
  /** Optional: clicking the card opens this (e.g. an evidence drawer) instead of following `to` */
  open?: (scope: string) => void;
};

/* ── Report visuals (hand-rolled, no chart library) ── */
export type Series = { label: string; values: number[]; color?: string; axis?: 'left' | 'right' };
export type Visual =
  | { kind: 'bars'; categories: string[]; series: Series[]; stacked?: boolean; unit?: string; rightUnit?: string; max?: number; rightMax?: number; categoryTo?: (string | undefined)[] }
  | { kind: 'hbars'; items: { label: string; value: number; display: string; tone?: Tone; to?: string }[]; unit?: string }
  | { kind: 'progress'; items: { label: string; display: string; pct: number; light: Light; note?: string; to?: string; pill?: string }[] }
  | { kind: 'list'; items: { title: string; sub?: string; metric?: string; tone: Tone; to?: string; action?: { label: string; to: string } }[] }
  | { kind: 'line'; categories: string[]; series: Series[]; threshold?: { value: number; label: string }; unit?: string; min?: number; max?: number }
  | { kind: 'funnel'; items: { label: string; value: number; display: string; conv?: string }[] }
  /** Role-specific widget (e.g. an approvals table with actions): keeps an existing feature on Today */
  | { kind: 'custom'; render: () => ReactNode };

export type Table = { columns: string[]; rows: (string | number)[][]; rowTo?: (string | undefined)[] };

export type ReportData = Freshness & {
  /** Sub-line under the title */
  sub?: string;
  /** Header pill, e.g. "84.0% used" */
  pill?: { text: string; tone: Tone };
  /** Big headline figure (custom reports) */
  headline?: string;
  headlineSub?: string;
  /** Compact summary: one sentence (+ the table's first two columns) */
  summary: string;
  table: Table;
  visual: Visual;
  /** Drill-down to the detailed analysis */
  to?: string;
  /** Footer link, e.g. "View all 6" */
  more?: { label: string; to: string };
};
export type ReportDef = {
  id: string;
  title: string;
  pillar: string;
  subtitle: string;
  defaultSpan: Span;
  defaultHeight?: Height;
  /** Segmented views inside the tile, e.g. By institution / Hotspots / By year */
  views?: { id: string; label: string }[];
  /** null = no data for this scope */
  get: (scope: string, view?: string) => ReportData | null;
};

/* ── AI custom reports: the saved query (recomputed from data, never a snapshot) ── */
export type Dimension = { id: string; label: string; words: string[] };
export type MetricRow = { label: string; value: number; display: string; pct?: number; light?: Light; note?: string; to?: string };
export type MetricResult = Freshness & { rows: MetricRow[]; headline: string; headlineSub: string; unit?: string; to?: string; columns?: [string, string] };
export type MetricDef = {
  id: string;
  label: string;
  pillar: string;
  /** Words that name it ("scholarship", "financial aid", …) */
  words: string[];
  dimensions: string[];
  defaultDimension: string;
  periods: string[];
  /** progress = rows against a target; bar = magnitudes */
  defaultVisual: 'progress' | 'bar' | 'table';
  compute: (q: { scope: string; dimension: string; period: string }) => MetricResult | null;
};
export type CustomQuery = {
  id: string;
  prompt: string;
  title: string;
  metric: string;
  dimension: string;
  period: string;
  /** 'selected' follows the institution selector; otherwise a fixed scope id */
  scope: string;
  visual: 'progress' | 'bar' | 'table';
  createdAt: number;
  /** When the saved query last ran (Refresh re-runs it against today's data) */
  lastRun?: number;
};

/** Result of reading a natural-language request */
export type Interpretation =
  | { kind: 'query'; query: Omit<CustomQuery, 'id' | 'createdAt'>; notes: string[] }
  | { kind: 'clarify'; question: string; choices: { label: string; prompt: string }[] }
  | { kind: 'error'; message: string };

/* ── Leadership brief ── */
export type BriefItem = {
  id: string;
  title: string;
  sub?: string;
  /** Small right-side label (type, date) */
  tag?: string;
  pill?: string;
  isNew?: boolean;
  tone?: Tone;
  /** Evidence: where the figures behind it are */
  to?: string;
  /** Next action */
  action?: { label: string; to?: string; onClick?: () => void };
};
export type BriefCard = {
  id: string;
  title: string;
  link?: { label: string; to: string };
  /** One card can hold several lists (e.g. Updates / Since last review / Upcoming) */
  tabs: { id: string; label: string; items: BriefItem[]; empty?: string }[];
};

/* ── Ask Vedhra ── */
export type AskContext = { scope: string; metric?: string; dimension?: string; period?: string; topic?: string };
export type AskAnswer = {
  question: string;
  headline: string;
  body: string;
  table?: { title: string } & Table;
  metrics?: { label: string; value: string }[];
  sources: string[];
  period: string;
  scopeLabel: string;
  followUps: string[];
  investigate?: { label: string; to: string };
  /** Pin to Today: the custom report this answer becomes */
  pin?: Omit<CustomQuery, 'id' | 'createdAt'>;
  context: AskContext;
  /** No data: the engine says so instead of inventing an answer */
  unanswerable?: boolean;
  /** The question was ambiguous: one question with choices instead of a guess */
  clarify?: { question: string; choices: { label: string; prompt: string }[] };
  /** The question itself named the institution (so it is not "kept from the earlier answer") */
  scopeNamed?: boolean;
  /** Recommended actions: what to do next, who is responsible and the expected effect (from the data, never invented) */
  actions?: AskAction[];
};
export type AskAction = { label: string; to?: string; owner?: string; impact?: string; /** e.g. "Escalates to the Vice-Chancellor after 3 days" */ escalation?: string };
/** A saved analysis as it was when saved: reopens with its original scope, period, evidence and sources */
export type AnalysisSnapshot = {
  question: string;
  headline: string;
  body: string;
  scope: string;
  scopeLabel: string;
  period: string;
  sources: string[];
  table?: { title: string } & Table;
  metrics?: { label: string; value: string }[];
  actions?: AskAction[];
  context: AskContext;
  investigate?: { label: string; to: string };
  savedAt: number;
};
export type AskRule = { id: string; match: RegExp; answer: (ctx: { scope: string; scopeLabel: string; question: string }) => Omit<AskAnswer, 'question' | 'context' | 'scopeLabel'> & { context?: Partial<AskContext> } };

/* ── Global search ── */
export type SearchKind = 'Students' | 'Departments' | 'Projects' | 'Frameworks' | 'Indicators' | 'Priorities' | 'Reports' | 'Pages' | 'Domains' | 'Following' | 'Saved views' | 'History';
export type SearchItem = { id: string; kind: SearchKind; title: string; meta?: string; to: string; words?: string };

/* ── Per-user state (saved views, follows, priorities) ── */
export type SavedView = { id: string; title: string; question: string; scope: string; at: number; key?: string; snapshot?: AnalysisSnapshot };
export type Follow = { id: string; title: string; question?: string; to?: string; at: number; key?: string };
export type UserPriority = { id: string; title: string; question: string; scope: string; at: number; key?: string; /** The priority's own page, when a portal store holds it */ to?: string };

export type Scope = { id: string; label: string; /** Words that name it in a request ("pune", "design") */ words?: string[] };

export type TodayConfig = {
  /** Who: layouts and saved items are kept per user and institution */
  userId: string;
  firstName: string;
  /** e.g. "Mon 21 Dec · Ken42 University" */
  dateLine: string;
  scopes: Scope[];
  defaultScope: string;
  kpis: KpiDef[];
  defaultKpis: string[];
  reports: ReportDef[];
  defaultReports: string[];
  /** Catalog pillars in display order */
  pillars: string[];
  metrics: MetricDef[];
  dimensions: Dimension[];
  /** Words that are too vague on their own: ask which measure is meant */
  vague: { words: string[]; question: string; metrics: string[] }[];
  /** Topics with no data in the institution's systems: say so (no fabricated report) */
  unavailable: { words: string[]; label: string }[];
  /** Prompt chips under the Ask bar */
  chips: { kind: 'add' | 'ask'; label: string; prompt: string }[];
  brief: (scope: string, user: UserState) => BriefCard[];
  askRules: AskRule[];
  askSuggestions: string[];
  search: () => SearchItem[];
  /** Can this person open the route? (role access) */
  canOpen?: (to: string) => boolean;
  /** Extra header action (e.g. "Tune my brief") */
  headerExtra?: ReactNode;
  /** Shown above the KPIs (e.g. a KAI notice with Undo) */
  notices?: ReactNode;
  /**
   * The user's own priorities sink (e.g. the Priorities store). The engine keeps a link to it (question, scope, key) so
   * the brief can reopen the analysis; return the priority's page to link to it. Must be idempotent on `p.key`.
   */
  onPriority?: (p: UserPriority & { snapshot?: AnalysisSnapshot }) => void | { to?: string };
  /**
   * Shared follows / saved-views stores (e.g. admin Following). When a hook is given, the shared store is the one source:
   * the engine does not keep its own copy and the portal's brief shows the followed subjects and saved views from that
   * store. Without a hook the engine keeps them itself (backward compatible).
   */
  onFollow?: (f: { title: string; question?: string; to?: string; scope: string; key?: string }) => void;
  /** Save view: `snapshot` is the answer as shown (scope, period, evidence, sources) so it reopens unchanged */
  onSaveView?: (v: { title: string; question: string; scope: string; key?: string; snapshot?: AnalysisSnapshot }) => void;
  /**
   * "Add to Today" / "Generate & pin": the pinned report as a followed subject pinned to Today (e.g. follows.pin).
   * Optional; the engine always pins the report card on the board itself.
   */
  onPin?: (p: { id: string; title: string; question: string; scope: string; key?: string }) => void;
  /** Is this Ask question already followed in the shared follows store? (used with onFollow; `key` is the stable subject key) */
  isFollowing?: (title: string, key?: string) => boolean;
  /** Recommended actions for an answer from the portal's own sources (e.g. KAI alerts with owner, impact and escalation) */
  actionsFor?: (a: AskAnswer) => AskAction[];
  /** Portal wording (faculty, student). Defaults are the leadership wording of Rubina's VC prototype. */
  labels?: TodayLabels;
};

export type TodayLabels = {
  /** KPI strip heading (default "University Pulse") */
  pulse?: string;
  /** Brief heading (default "Your leadership brief") */
  brief?: string;
  /** Reports heading (default "Institutional reports") */
  reports?: string;
  /** Scope selector's accessible name (default "Institution"); hidden when there is only one scope */
  scope?: string;
  /** Ask bar placeholder */
  askPlaceholder?: string;
  /** Ask action that keeps the analysis as a priority (default "Set as a priority"; faculty and students: "Add to my goals") */
  priority?: string;
  /** Name of the board in edit mode and toasts (default "Command Center") */
  board?: string;
};

export type UserState = { saved: SavedView[]; following: Follow[]; priorities: UserPriority[]; lastReview?: number };
