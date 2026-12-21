import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Dialog, Toast } from '@/components/controls';
import { DataTable, LIGHT_COLOR, TONE_CLASS, VisualView } from './charts';
import { askEngine, interpret, runQuery } from './interpret';
import { setTodayAskHandler } from './search';
import { addCustom, addPriority, canon, clearLayout, customOf, sameQuery, todayNow, defaultLayout, deleteCustom, follow, hasSavedLayout, isFollowing, layoutOf, markCustomRun, saveView, selectedScopeOf, setLayout, setPriorityLink, setSelectedScope, subjectKey, useTodayStore, userOf, type Layout } from './store';
import type { AnalysisSnapshot, AskAction, AskAnswer, AskContext, BriefCard, CustomQuery, DisplayMode, Height, KpiDef, ReportData, Span, TodayConfig, Visual } from './types';
import s from './today.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
};
const move = <T,>(xs: T[], from: number, to: number) => {
  const a = [...xs];
  const [x] = a.splice(from, 1);
  a.splice(Math.max(0, Math.min(a.length, to)), 0, x);
  return a;
};
const isCustom = (id: string) => id.startsWith('c-');
/**
 * KPI strip columns: balanced rows that use the full width (10 cards → 2 rows of 5, 6 → one row of 6, 8 → 2 × 4).
 * Desktop up to 6 a row, tablet 3, phone 2; the last row's cards stretch so the strip always spans the width.
 */
const balanced = (n: number, max: number) => Math.max(1, Math.ceil(n / Math.ceil(n / max)));
const kpiCols = (n: number) => ({ '--kc-d': balanced(n, 6), '--kc-t': balanced(n, 3), '--kc-m': balanced(n, 2) }) as React.CSSProperties;
const WIDTHS: [Span, string][] = [
  [1, 'Single (1 of 4)'],
  [2, 'Medium (2 of 4)'],
  [3, 'Wide (3 of 4)'],
  [4, 'Full width (4 of 4)'],
];
const MODES: [DisplayMode, string][] = [
  ['visual', 'Visual chart'],
  ['summary', 'Compact summary'],
  ['table', 'Data table'],
];

function Eyebrow({ children, extra }: { children: ReactNode; extra?: ReactNode }) {
  return (
    <div className={s.sectionHead}>
      <h2 className={s.eyebrow}>{children}</h2>
      {extra}
    </div>
  );
}

/** Source and last-updated line on every KPI and report; a Stale pill when the feed is late, Missing when it sent nothing */
function Fresh({ source, updated, stale, missing, note }: { source: string; updated: string; stale?: boolean; missing?: boolean; note?: string }) {
  return (
    <p className={cx('body-xs text-tertiary', s.fresh)} title={`Source: ${source} · Last updated ${updated}${stale ? ' · may be out of date: the feed is late' : ''}${missing ? ' · no data received from this source' : ''}${note ? ` · ${note}` : ''}`} data-fresh={stale ? 'stale' : missing ? 'missing' : 'ok'}>
      {stale && <span className={cx(s.pill, s.tWarning)}>Stale</span>}
      {missing && <span className={cx(s.pill, s.tDanger)}>Missing</span>}
      <span className={s.ellipsis}>
        <span className={s.srcLabel}>Source:</span> {source} · Updated {updated.replace(/^Updated\s+/i, '')}
        {note ? ` · ${note}` : ''}
      </span>
    </p>
  );
}

/* ── KPI card: the app's blue KPI tile with status dot, change pill, progress, target and source ── */
function KpiCard({ def, scope, editing, onRemove, onMove, dragProps, canOpen }: { def: KpiDef; scope: string; editing: boolean; onRemove: () => void; onMove: (d: -1 | 1) => void; dragProps: object; canOpen: (to: string) => boolean }) {
  const [attempt, setAttempt] = useState(0);
  let v: ReturnType<KpiDef['get']> = null;
  let failed = false;
  try {
    v = attempt >= 0 ? def.get(scope) : null;
  } catch {
    failed = true;
  }
  const body = (
    <>
      <span className={s.kpiHead}>
        <span className={s.dotLight} style={{ background: v ? LIGHT_COLOR[v.light] : 'var(--border-default)' }} aria-hidden />
        <span className={cx('body-sm text-secondary', s.ellipsis)}>{def.label}</span>
        <span className={s.kpiIcon} aria-hidden>
          <Icon name={def.icon} size={14} />
        </span>
      </span>
      {v ? (
        <>
          <span className={s.kpiValueRow}>
            <span className={cx('numeric-lg tabular', s.kpiValue)}>{v.value}</span>
            {v.change && <span className={cx(s.pill, TONE_CLASS[v.changeTone ?? 'neutral'])} title={v.change}>{v.change}</span>}
          </span>
          <span className={s.track} role="progressbar" aria-valuenow={Math.round(v.progress)} aria-valuemin={0} aria-valuemax={100} aria-label={`${def.label} progress`}>
            <span className={s.fill} style={{ width: `${Math.max(2, Math.min(100, v.progress))}%`, background: LIGHT_COLOR[v.light] }} />
          </span>
          <span className={cx('body-xs text-secondary', s.ellipsis)} title={v.target}>
            {v.target}
          </span>
          <Fresh source={v.source} updated={v.updated} stale={v.stale} note={v.scopeNote} />
        </>
      ) : failed ? (
        <span className={s.kpiErr} role="alert">
          <span className="body-xs text-secondary">Couldn’t load this figure.</span>
          <button type="button" className={cx('label-sm', s.linkBtn)} onClick={(e) => (e.preventDefault(), e.stopPropagation(), setAttempt((n) => n + 1))}>
            Retry
          </button>
        </span>
      ) : (
        <span className={cx('body-xs text-tertiary', s.kpiEmpty)}>
          <Icon name="info" size={12} /> No data for this institution
        </span>
      )}
    </>
  );
  return (
    <li className={cx(s.kpi, editing && s.editing)} data-kpi={def.id} {...(editing ? dragProps : {})}>
      {editing && (
        <span className={s.kpiEdit}>
          <span className={s.handle} title="Drag to reorder" aria-hidden>
            <Icon name="drag" size={14} />
          </span>
          <button type="button" className={s.miniBtn} aria-label={`Move ${def.label} left`} onClick={() => onMove(-1)}>
            <Icon name="chevron-left" size={12} />
          </button>
          <button type="button" className={s.miniBtn} aria-label={`Move ${def.label} right`} onClick={() => onMove(1)}>
            <Icon name="chevron-right" size={12} />
          </button>
          <button type="button" className={cx(s.miniBtn, s.danger)} title="Remove KPI card" aria-label={`Remove ${def.label}`} onClick={onRemove}>
            <Icon name="delete" size={12} />
          </button>
        </span>
      )}
      {!editing && v && def.open ? (
        <button type="button" className={cx(s.kpiLink, s.kpiBtn)} onClick={() => def.open!(scope)} aria-haspopup="dialog">
          {body}
        </button>
      ) : !editing && v?.to && canOpen(v.to) ? (
        <Link to={v.to} className={s.kpiLink}>
          {body}
        </Link>
      ) : (
        <div className={s.kpiLink}>{body}</div>
      )}
    </li>
  );
}

/* ── Report tile body for a mode ── */
function Body({ data, mode }: { data: ReportData; mode: DisplayMode }) {
  if (mode === 'table') return <DataTable table={data.table} />;
  if (mode === 'summary')
    return (
      <div className={s.summary}>
        <p className="body-sm">{data.summary}</p>
        {data.table.rows.length > 0 && <DataTable table={data.table} compact />}
      </div>
    );
  return <VisualView v={data.visual} />;
}

function customData(q: CustomQuery, cfg: TodayConfig, scope: string): ReportData | null {
  const r = runQuery(q, cfg, scope);
  if (!r) return null;
  const visual: Visual =
    q.visual === 'bar'
      ? { kind: 'hbars', items: r.rows.map((x) => ({ label: x.label, value: x.value, display: x.display, tone: x.light === 'red' ? 'danger' : x.light === 'amber' ? 'warning' : undefined, to: x.to })) }
      : q.visual === 'table'
        ? { kind: 'custom', render: () => <DataTable table={{ columns: r.columns ?? ['Segment', 'Value'], rows: r.rows.map((x) => [x.label, x.display]), rowTo: r.rows.map((x) => x.to) }} /> }
        : { kind: 'progress', items: r.rows.map((x) => ({ label: x.label, display: x.display, pct: x.pct ?? 0, light: x.light ?? 'green', note: x.note, to: x.to })) };
  return {
    source: r.source,
    updated: r.updated,
    stale: r.stale,
    headline: r.headline,
    headlineSub: r.headlineSub,
    summary: `${r.headline}: ${r.headlineSub}.`,
    table: { columns: r.columns ?? ['Segment', 'Value'], rows: r.rows.map((x) => [x.label, x.display]), rowTo: r.rows.map((x) => x.to) },
    visual,
    to: r.to,
  };
}

type TileProps = {
  id: string;
  title: string;
  pillar: string;
  custom?: CustomQuery;
  data: ReportData | null;
  error?: boolean;
  span: Span;
  height: Height;
  mode: DisplayMode;
  views?: { id: string; label: string }[];
  view?: string;
  onView: (v: string) => void;
  editing: boolean;
  onEdit: () => void;
  onSpan: (s: Span) => void;
  onMove: (d: -1 | 1) => void;
  onResize: (s: Span, h: Height) => void;
  onDelete: () => void;
  dragProps: object;
  canOpen: (to: string) => boolean;
  scopeLabel: string;
  gridRef: React.RefObject<HTMLDivElement>;
  /** Custom report: the saved query in words and when it last ran */
  query?: string;
  onRefresh?: () => void;
  refreshing?: boolean;
  /** The report could not be computed: why, and a retry */
  errorText?: string;
  onRetry: () => void;
};
function Tile(p: TileProps) {
  const { data } = p;
  const start = useRef<{ x: number; y: number; span: Span; h: Height; col: number } | null>(null);
  const [resizing, setResizing] = useState(false);
  const latest = useRef(p);
  latest.current = p;
  // Drag the corner: width snaps to 1–4 columns, a long drag down or up switches tall or standard
  const onDown = (e: RPointerEvent<HTMLButtonElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const grid = p.gridRef.current;
    const cols = grid ? getComputedStyle(grid).gridTemplateColumns.split(' ').length : 4;
    const col = grid ? (grid.clientWidth + 14) / cols : 300;
    start.current = { x: e.clientX, y: e.clientY, span: p.span, h: p.height, col };
    setResizing(true);
    const move = (ev: PointerEvent) => {
      const st = start.current;
      if (!st) return;
      const cur = latest.current;
      const span = Math.max(1, Math.min(cols, Math.round(st.span + (ev.clientX - st.x) / st.col))) as Span;
      const dy = ev.clientY - st.y;
      const h: Height = dy > 140 ? 'tall' : dy < -140 ? 'std' : st.h;
      if (span !== cur.span || h !== cur.height) cur.onResize(span, h);
    };
    const up = () => {
      start.current = null;
      setResizing(false);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
  };
  const drill = data?.to && p.canOpen(data.to) ? data.to : undefined;
  return (
    <section
      className={cx(s.tile, s[`span${p.span}`], p.height === 'tall' && s.tall, p.editing && s.editing)}
      data-report={p.id}
      aria-label={p.title}
      {...(p.editing && !resizing ? p.dragProps : {})}
    >
      {p.editing && (
        <>
          <span className={cx(s.handle, s.tileHandle)} title="Drag to reorder" aria-hidden>
            <Icon name="drag" size={14} />
          </span>
          <div className={s.widthPill} role="group" aria-label="Width">
            <button type="button" aria-label="Move left" onClick={() => p.onMove(-1)}>
              ‹
            </button>
            {([1, 2, 3, 4] as Span[]).map((w) => (
              <button key={w} type="button" aria-label={`Width ${w === 4 ? 'Full' : w}`} aria-pressed={p.span === w} className={cx(p.span === w && s.widthOn)} onClick={() => p.onSpan(w)}>
                {w === 4 ? 'Full' : w}
              </button>
            ))}
            <button type="button" aria-label="Move right" onClick={() => p.onMove(1)}>
              ›
            </button>
          </div>
          <button type="button" className={s.editPencil} title="Edit component" aria-label={`Edit component ${p.title}`} onClick={p.onEdit}>
            <Icon name="edit" size={14} />
          </button>
          <button type="button" className={s.grip} aria-label={`Resize ${p.title}`} title="Drag to resize" onPointerDown={onDown} />
        </>
      )}
      <header className={s.tileHead}>
        <div className={s.grow}>
          {p.custom && (
            <span className={s.customTag}>
              <span className={cx(s.pill, s.tInfo)}>
                <Icon name="sparkles" size={12} /> Custom
              </span>
              <span className="label-sm text-tertiary">{p.pillar.toUpperCase()}</span>
            </span>
          )}
          <h3 className={cx('heading-sm', s.tileTitle)}>{p.title}</h3>
          {data?.sub && <p className="body-xs text-tertiary">{data.sub}</p>}
        </div>
        {p.custom && data?.headline ? (
          <div className={s.headline}>
            <span className="numeric-md tabular">{data.headline}</span>
            <span className="body-xs text-tertiary">{data.headlineSub}</span>
          </div>
        ) : (
          data?.pill && <span className={cx(s.pill, TONE_CLASS[data.pill.tone])}>{data.pill.text}</span>
        )}
        {drill && (
          <Link to={drill} className={cx('label-sm', s.details)} aria-label={`Drill down: ${p.title}`} title="Drill down">
            {p.custom ? '↗' : 'Details ↗'}
          </Link>
        )}
        {p.custom && !p.editing && (
          <button type="button" className={s.iconX} aria-label={`Delete ${p.title}`} title="Remove report" onClick={p.onDelete}>
            <Icon name="close" size={14} />
          </button>
        )}
      </header>
      {p.views && p.mode === 'visual' && (
        <div className={s.views} role="tablist" aria-label={`${p.title} views`}>
          {p.views.map((v) => (
            <button key={v.id} type="button" role="tab" aria-selected={(p.view ?? p.views![0].id) === v.id} onClick={() => p.onView(v.id)}>
              {v.label}
            </button>
          ))}
        </div>
      )}
      {p.custom && p.query && (
        <p className={cx('body-xs text-tertiary', s.queryLine)} title={`Saved query from “${p.custom.prompt}”`}>
          <Icon name="sparkles" size={12} />
          <span className={s.ellipsis}>{p.query}</span>
          {p.onRefresh && (
            <button type="button" className={cx(s.linkBtn, s.noShrink)} onClick={p.onRefresh} disabled={p.refreshing} aria-label={`Refresh ${p.title} from its saved query`}>
              {p.refreshing ? 'Refreshing…' : `↻ Refresh${p.custom.lastRun ? ` · ran ${new Date(p.custom.lastRun).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}` : ''}`}
            </button>
          )}
        </p>
      )}
      <div className={s.tileBody}>
        {p.refreshing ? (
          <div className={s.skeleton} aria-busy="true" aria-label="Loading">
            <span />
            <span />
            <span />
          </div>
        ) : p.error ? (
          <div className={s.errBox} role="alert">
            <Icon name="alert" size={16} />
            <span className="body-sm text-secondary">{p.errorText ?? 'Couldn’t load this report. The source did not respond.'}</span>
            <Button size="sm" icon="refresh" onClick={p.onRetry}>
              Retry
            </Button>
          </div>
        ) : data ? (
          <Body data={data} mode={p.mode} />
        ) : (
          <div className={s.empty}>
            <Icon name="info" size={16} />
            <span className="body-sm text-secondary">No data for {p.scopeLabel} in this report.</span>
          </div>
        )}
      </div>
      {data && (
        <footer className={s.tileFoot}>
          <Fresh source={data.source} updated={data.updated} stale={data.stale} />
          {data.more && p.canOpen(data.more.to) && (
            <Link to={data.more.to} className={cx('label-sm', s.details)}>
              {data.more.label} →
            </Link>
          )}
        </footer>
      )}
    </section>
  );
}

/* ── Ask Vedhra sheet ── */
/** The actions an answer recommends: its own, the portal's (e.g. KAI alerts with owner and escalation), else open the analysis */
function actionsOf(a: AskAnswer, cfg: TodayConfig): AskAction[] {
  const own = a.actions ?? [];
  let extra: AskAction[] = [];
  try {
    extra = cfg.actionsFor?.(a) ?? [];
  } catch {
    extra = [];
  }
  const seen = new Set<string>();
  const all = [...own, ...extra].filter((x) => (seen.has(canon(x.label)) ? false : (seen.add(canon(x.label)), true)));
  if (!all.length && a.investigate) all.push({ label: 'Open the full analysis to act on it', to: a.investigate.to });
  return all.slice(0, 4);
}
export const snapshotOf = (a: AskAnswer): AnalysisSnapshot => ({
  question: a.question,
  headline: a.headline,
  body: a.body,
  scope: a.context.scope,
  scopeLabel: a.scopeLabel,
  period: a.period,
  sources: a.sources,
  table: a.table,
  metrics: a.metrics,
  actions: a.actions,
  context: a.context,
  investigate: a.investigate,
  savedAt: Date.now(),
});
const fromSnapshot = (v: AnalysisSnapshot): AskAnswer => ({ question: v.question, headline: v.headline, body: v.body, table: v.table, metrics: v.metrics, sources: v.sources, period: v.period, scopeLabel: v.scopeLabel, followUps: [], investigate: v.investigate, actions: v.actions, context: v.context });
const keyOf = (a: AskAnswer) => subjectKey({ question: a.question, ...a.context });

function AskSheet({ cfg, scope, question, saved, onClose, onPin, onToast, onScope }: { cfg: TodayConfig; scope: string; question: string; saved?: AnalysisSnapshot; onClose: () => void; onPin: (q: Omit<CustomQuery, 'id' | 'createdAt'>, key: string) => boolean; onToast: (m: string) => void; onScope?: (s: string) => void }) {
  const navigate = useNavigate();
  const [q, setQ] = useState(question);
  const [loading, setLoading] = useState(!saved);
  const [failed, setFailed] = useState<string | null>(null);
  const [answer, setAnswer] = useState<AskAnswer | null>(saved ? fromSnapshot(saved) : null);
  // A saved analysis shows its snapshot until the person re-runs it
  const [snap, setSnap] = useState<AnalysisSnapshot | undefined>(saved);
  const ctx = useRef<AskContext | undefined>(saved?.context);
  // The latest config, read when the answer is computed: a portal that rebuilds its config on every render (a store
  // changed after Follow or Save view) must not re-run the question and hide the answer's actions
  const cfgRef = useRef(cfg);
  cfgRef.current = cfg;
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const run = useCallback(
    (text: string, keep?: AskContext) => {
      setLoading(true);
      setFailed(null);
      setSnap(undefined);
      setQ(text);
      // Follow-ups keep the scope (and measure) of the answer they follow
      const prev = keep ?? ctx.current;
      clearTimeout(timer.current);
      timer.current = setTimeout(() => {
        try {
          const a = askEngine(text, cfgRef.current, prev?.scope ?? scope, prev);
          ctx.current = a.context;
          setAnswer(a);
        } catch {
          setFailed(text);
        }
        setLoading(false);
      }, 450);
    },
    [scope],
  );
  useEffect(() => {
    if (!saved) run(question);
    return () => clearTimeout(timer.current);
  }, [question, run, saved]);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  const a = answer;
  const user = cfg.userId;
  const st = useTodayStore();
  const key = a ? keyOf(a) : '';
  const [done, setDone] = useState<Record<string, boolean>>({});
  const mark = (what: string) => setDone((d) => ({ ...d, [`${key}:${what}`]: true }));
  const did = (what: string) => !!done[`${key}:${what}`];
  const following = a ? did('follow') || (cfg.onFollow ? !!cfg.isFollowing?.(a.question, key) : isFollowing(st, user, a.question)) : false;
  const savedAlready = a ? did('save') || userOf(st, user).saved.some((v) => v.key === key) : false;
  const prioritised = a ? userOf(st, user).priorities.find((p) => p.key === key || canon(p.title) === canon(a.question)) : undefined;
  const actions = a && !a.unanswerable && !a.clarify ? actionsOf(a, cfg) : [];
  const scopeKept = !!a && !snap && !a.scopeNamed && a.context.scope !== scope;
  return (
    <div className={s.sheetScrim} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className={s.sheet} role="dialog" aria-modal="true" aria-label="Ask Vedhra">
        <header className={s.sheetHead}>
          <span className="heading-md">
            <Icon name="sparkles" size={16} /> Ask Vedhra
          </span>
          <span className="body-xs text-tertiary">Context: Today · {a?.scopeLabel ?? cfg.scopes.find((x) => x.id === scope)?.label}</span>
          <button type="button" className={s.iconX} aria-label="Close" onClick={onClose}>
            <Icon name="close" size={16} />
          </button>
        </header>
        <form
          className={s.sheetAsk}
          onSubmit={(e) => {
            e.preventDefault();
            if (q.trim()) run(q.trim());
          }}
        >
          <input className="body-md" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Your question" />
          <button type="submit" className={s.enterBtn} aria-label="Ask">
            ↵
          </button>
        </form>
        <div className={s.sheetBody} aria-live="polite">
          {loading ? (
            <div className={s.loading} aria-busy="true">
              <span className={s.spinner} aria-hidden />
              <span className="body-sm text-secondary">Vedhra is reading the sources…</span>
            </div>
          ) : failed || !a ? (
            <div className={s.errBox} role="alert">
              <Icon name="alert" size={16} />
              <span className="body-sm text-secondary">Vedhra couldn’t reach the sources for this answer. Nothing was guessed.</span>
              <Button size="sm" icon="refresh" onClick={() => run(failed ?? q)}>
                Retry
              </Button>
            </div>
          ) : (
            <>
              {snap && (
                <div className={cx(s.note, s.noteAsk)} role="status" data-saved-analysis>
                  <Icon name="bookmark" size={16} />
                  <div className={s.grow}>
                    <p className="body-sm">
                      Saved analysis · {new Date(snap.savedAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })} · <strong>{snap.scopeLabel}</strong>
                      {snap.period ? ` · ${snap.period}` : ''}. Shown as saved, with its original evidence and sources.
                    </p>
                  </div>
                  <Button size="sm" icon="refresh" onClick={() => run(snap.question, snap.context)}>
                    Re-run with latest data
                  </Button>
                </div>
              )}
              <p className={s.eyebrow}>ANALYSIS</p>
              <h3 className={cx('heading-lg', a.unanswerable && 'text-secondary')}>{a.headline}</h3>
              <p className="body-md text-secondary">{a.body}</p>
              {a.clarify && (
                <div className={s.chips}>
                  {a.clarify.choices.map((c) => (
                    <button key={c.label} type="button" className={s.chip} onClick={() => run(c.prompt)}>
                      {c.label}
                    </button>
                  ))}
                </div>
              )}
              {a.metrics && (
                <div className={s.metrics}>
                  {a.metrics.map((m) => (
                    <div key={m.label}>
                      <span className="body-xs text-tertiary">{m.label}</span>
                      <span className="numeric-md tabular">{m.value}</span>
                    </div>
                  ))}
                </div>
              )}
              {(a.table || a.period || a.sources.length > 0) && (
                <details className={s.evidence} open>
                  <summary className={s.eyebrow}>
                    EVIDENCE{a.table ? ` · ${a.table.rows.length} rows` : ''}
                    {a.sources.length ? ` · ${a.sources.length} source${a.sources.length > 1 ? 's' : ''}` : ''}
                  </summary>
                  {a.table && (
                    <div className={s.answerTable}>
                      <p className="label-md">{a.table.title}</p>
                      <DataTable table={a.table} />
                    </div>
                  )}
                  <div className={s.sources} data-evidence>
                    {a.period && (
                      <p className="body-xs text-secondary" data-period>
                        <strong>Period:</strong> {a.period} · <strong>Scope:</strong> {a.scopeLabel}
                        {scopeKept ? ' (kept from the earlier answer)' : ''}
                      </p>
                    )}
                    {a.sources.map((src, i) => (
                      <p key={src} className="body-xs text-secondary" data-source>
                        [{i + 1}] {src}
                      </p>
                    ))}
                  </div>
                </details>
              )}
              {actions.length > 0 && (
                <section className={s.actions} aria-label="Recommended actions">
                  <p className={s.eyebrow}>RECOMMENDED ACTIONS</p>
                  <ol>
                    {actions.map((x) => (
                      <li key={x.label}>
                        <span className={s.grow}>
                          {x.to && (cfg.canOpen ? cfg.canOpen(x.to) : true) ? (
                            <Link to={x.to} className={cx('label-md', s.details)} onClick={onClose}>
                              {x.label} →
                            </Link>
                          ) : (
                            <span className="label-md">{x.label}</span>
                          )}
                          {(x.owner || x.impact || x.escalation) && (
                            <span className="body-xs text-secondary">
                              {[x.owner && `Responsible: ${x.owner}`, x.impact && `Expected impact: ${x.impact}`, x.escalation].filter(Boolean).join(' · ')}
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}
              {a.followUps.length > 0 && (
                <>
                  <p className={s.eyebrow}>FOLLOW-UP{a.context.scope ? ` · keeps ${a.scopeLabel}` : ''}</p>
                  <div className={s.chips}>
                    {a.followUps.map((f) => (
                      <button key={f} type="button" className={s.chip} onClick={() => run(f)}>
                        {f}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </>
          )}
        </div>
        {a && !loading && !failed && !a.unanswerable && !a.clarify && (
          <footer className={s.sheetFoot}>
            <Button
              size="sm"
              icon={savedAlready ? 'bookmark-check' : 'bookmark'}
              onClick={() => {
                // One source: the portal's saved-views store when it has one, else the engine's own. Same key = same record.
                const v = { title: a.table?.title ?? a.headline, question: a.question, scope: a.context.scope, key, snapshot: snapshotOf(a) };
                if (cfg.onSaveView) cfg.onSaveView(v);
                else saveView(user, v);
                mark('save');
                onToast(savedAlready ? 'Saved view updated' : 'View saved');
              }}
            >
              {savedAlready ? 'Saved' : 'Save view'}
            </Button>
            <Button
              size="sm"
              icon="eye"
              disabled={following}
              onClick={() => {
                // One source: the portal's follows store when it has one, else the engine's own
                if (cfg.onFollow) cfg.onFollow({ title: a.question, question: a.question, to: a.investigate?.to, scope: a.context.scope, key });
                else follow(user, { title: a.question, question: a.question, to: a.investigate?.to, key });
                mark('follow');
                onToast('Following');
              }}
            >
              {following ? 'Following' : 'Follow'}
            </Button>
            {a.pin && (
              <Button
                size="sm"
                icon="plus"
                onClick={() => {
                  const added = onPin(a.pin!, key);
                  onToast(added ? `Pinned to ${cfg.labels?.board ?? 'Today'}` : `Already on ${cfg.labels?.board ?? 'Today'}`);
                }}
              >
                Add to Today
              </Button>
            )}
            <Button
              size="sm"
              icon="target"
              disabled={!!prioritised}
              onClick={() => {
                const p = addPriority(user, { title: a.question, question: a.question, scope: a.context.scope, key });
                const r = cfg.onPriority?.({ ...p, snapshot: snapshotOf(a) });
                if (r && r.to) setPriorityLink(user, p.id, r.to);
                onToast(p.existed ? 'Already a priority' : cfg.labels?.priority ? 'Added to your goals' : 'Priority added');
              }}
            >
              {prioritised ? (cfg.labels?.priority ? 'In your goals' : 'Priority set') : cfg.labels?.priority ?? 'Set as a priority'}
            </Button>
            {a.investigate && (
              <Button
                size="sm"
                variant="primary"
                icon="arrow-right"
                onClick={() => {
                  onClose();
                  if (a.context.scope !== scope) onScope?.(a.context.scope);
                  navigate(a.investigate!.to);
                }}
              >
                {a.investigate.label}
              </Button>
            )}
          </footer>
        )}
      </aside>
    </div>
  );
}

/* ── Leadership brief card ── */
function BriefCardView({ card, canOpen }: { card: BriefCard; canOpen: (to: string) => boolean }) {
  const [tab, setTab] = useState(card.tabs[0]?.id);
  const cur = card.tabs.find((t) => t.id === tab) ?? card.tabs[0];
  return (
    <section className={s.briefCard} aria-label={card.title}>
      <header className={s.briefHead}>
        <h3 className="heading-sm">{card.title}</h3>
        {card.link && canOpen(card.link.to) && (
          <Link to={card.link.to} className={cx('label-sm', s.details)}>
            {card.link.label} ↗
          </Link>
        )}
      </header>
      {card.tabs.length > 1 && (
        <div className={s.views} role="tablist" aria-label={`${card.title} lists`}>
          {card.tabs.map((t) => (
            <button key={t.id} type="button" role="tab" aria-selected={t.id === cur.id} onClick={() => setTab(t.id)}>
              {t.label}
              {t.items.length ? ` · ${t.items.length}` : ''}
            </button>
          ))}
        </div>
      )}
      <ul className={s.briefList}>
        {cur.items.slice(0, 4).map((i) => (
          <li key={i.id}>
            <div className={s.briefRow}>
              {i.to && canOpen(i.to) ? (
                <Link to={i.to} className={cx('label-md', s.briefTitle, i.isNew && s.newTitle)} title="Open the evidence">
                  {i.title}
                </Link>
              ) : (
                <span className={cx('label-md', s.briefTitle)}>{i.title}</span>
              )}
              {i.isNew && <span className={cx(s.pill, s.tSuccess)}>New</span>}
              {i.pill && <span className={cx(s.pill, s.tInfo, s.ellipsis)}>{i.pill}</span>}
              {i.tag && <span className={cx('body-xs text-tertiary', s.right, s.noShrink)}>{i.tag}</span>}
            </div>
            {i.sub && <p className={cx('body-xs text-secondary', s.clamp)}>{i.sub}</p>}
            {i.action &&
              (i.action.onClick ? (
                <button type="button" className={cx('label-sm', s.linkBtn)} onClick={i.action.onClick}>
                  {i.action.label} →
                </button>
              ) : i.action.to && canOpen(i.action.to) ? (
                <Link to={i.action.to} className={cx('label-sm', s.details)}>
                  {i.action.label} →
                </Link>
              ) : null)}
          </li>
        ))}
        {!cur.items.length && <li className="body-sm text-tertiary">{cur.empty ?? 'Nothing here yet.'}</li>}
      </ul>
    </section>
  );
}

/**
 * Host slots (optional): a page that embeds Today (the Chairman's Cockpit) adds its own sections around the engine's.
 * Each is given the selected institution so the host's sections rescope with it.
 */
export type TodaySlots = {
  /** Above the hero (e.g. the KAI executive brief) */
  top?: (scope: string) => ReactNode;
  /** First thing in the leadership brief (e.g. the attention and decisions lists) */
  briefTop?: (scope: string) => ReactNode;
  /** After the reports (e.g. the scorecard tabs) */
  end?: (scope: string) => ReactNode;
};

/* ── The command centre ── */
export function Today({ config: cfg, embedded, slots }: { config: TodayConfig; /** Inside another page: a section title instead of the greeting */ embedded?: { title: string; sub?: string }; slots?: TodaySlots }) {
  const st = useTodayStore();
  const user = cfg.userId;
  const canOpen = useCallback((to: string) => (cfg.canOpen ? cfg.canOpen(to) : true), [cfg]);
  // The institution selected last time (kept per person), else the role's default
  const remembered = selectedScopeOf(st, user);
  const [scope, setScopeState] = useState(remembered && cfg.scopes.some((x) => x.id === remembered) ? remembered : cfg.defaultScope);
  const scopeLabel = cfg.scopes.find((x) => x.id === scope)?.label ?? scope;
  const defaults = useMemo(() => defaultLayout(cfg.defaultKpis, cfg.defaultReports), [cfg.defaultKpis, cfg.defaultReports]);
  // One layout per person and institution: switching the institution switches the layout, switching back restores it
  const layout = layoutOf(st, user, scope, defaults);
  const personalised = hasSavedLayout(st, user, scope);
  const customs = customOf(st, user);
  const update = (f: (l: Layout) => Layout) => setLayout(user, scope, f(layoutOf(todayNow(), user, scope, defaults)));

  const [editing, setEditing] = useState(false);
  /** Each institution's layout as it was when editing started (null: it had none, so Cancel returns it to the defaults) */
  const snapshot = useRef<Record<string, Layout | null>>({});
  const setScope = (next: string) => {
    if (editing && !(next in snapshot.current)) snapshot.current[next] = hasSavedLayout(todayNow(), user, next) ? layoutOf(todayNow(), user, next, defaults) : null;
    setScopeState(next);
    setSelectedScope(user, next);
  };
  const [refreshing, setRefreshing] = useState<string | null>(null);
  const [, setRetry] = useState(0);
  const [toast, setToast] = useState<string | null>(null);
  const [prompt, setPrompt] = useState('');
  const [building, setBuilding] = useState(false);
  const [note, setNote] = useState<{ kind: 'clarify' | 'error'; text: string; choices?: { label: string; prompt: string }[] } | null>(null);
  const [asking, setAsking] = useState<{ q: string; n: number; saved?: AnalysisSnapshot } | null>(null);
  const [catalog, setCatalog] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [confirmDel, setConfirmDel] = useState<CustomQuery | null>(null);
  const gridRef = useRef<HTMLDivElement>(null);

  // Enter in global search asks here while Today is open
  useEffect(() => {
    setTodayAskHandler((q, saved) => setAsking({ q, n: Date.now(), saved }));
    return () => setTodayAskHandler(null);
  }, []);

  const kpiDefs = layout.kpis.map((id) => cfg.kpis.find((k) => k.id === id)).filter((k): k is KpiDef => !!k);
  const reportIds = layout.reports.filter((id) => (isCustom(id) ? customs.some((c) => c.id === id) : cfg.reports.some((r) => r.id === id)));

  /*
   * AI: pin a custom report. Only a query that ran with data is pinned (an unavailable or empty result is never added).
   * Idempotent: the same saved query is one card. Returns false when it was not added (already there, or no data).
   */
  const pin = (q: Omit<CustomQuery, 'id' | 'createdAt'>, key?: string): boolean => {
    let r = null;
    try {
      r = runQuery(q, cfg, scope);
    } catch {
      r = null;
    }
    if (!r || !r.rows.length) return false;
    const c = addCustom(user, q);
    const onBoard = layoutOf(todayNow(), user, scope, defaults).reports.includes(c.id);
    if (!onBoard) update((l) => ({ ...l, reports: [...l.reports, c.id] }));
    cfg.onPin?.({ id: c.id, title: q.title, question: q.prompt, scope: q.scope === 'selected' ? scope : q.scope, key: key ?? subjectKey({ question: q.prompt, metric: q.metric, dimension: q.dimension, period: q.period, scope: q.scope === 'selected' ? scope : q.scope }) });
    return !onBoard;
  };
  const generate = (text: string) => {
    const t = text.trim();
    if (!t) return;
    setBuilding(true);
    setNote(null);
    setTimeout(() => {
      const it = interpret(t, cfg);
      setBuilding(false);
      if (it.kind === 'query') {
        const before = customOf(todayNow(), user).find((c) => sameQuery(c, it.query));
        const added = pin(it.query);
        if (!added && !before) {
          // The query ran but returned nothing for this institution: say so, add nothing
          setNote({ kind: 'error', text: `Vedhra has no ${it.query.title.toLowerCase()} figures for ${scopeLabel}${it.query.period ? ` in ${it.query.period}` : ''}. Choose another institution or period.` });
          setToast('Couldn’t build that report');
          return;
        }
        setPrompt('');
        setToast(added ? `Report pinned to ${cfg.labels?.board ?? 'Command Center'}` : `That report is already on ${cfg.labels?.board ?? 'Command Center'}`);
        setTimeout(() => document.querySelector('[data-report^="c-"]:last-of-type')?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 50);
      } else if (it.kind === 'clarify') setNote({ kind: 'clarify', text: it.question, choices: it.choices });
      else {
        setNote({ kind: 'error', text: it.message });
        setToast('Couldn’t build that report');
      }
    }, 500);
  };

  const startEdit = () => {
    snapshot.current = { [scope]: personalised ? layout : null };
    setEditing(true);
  };
  /** Cancel: every institution touched while editing goes back to how it was (or to the defaults if it had no layout) */
  const cancelEdit = () => {
    Object.entries(snapshot.current).forEach(([sc, l]) => (l ? setLayout(user, sc, l) : clearLayout(user, sc)));
    snapshot.current = {};
    setEditing(false);
    setToast('Changes discarded');
  };
  /** Done / Save: the edits are already saved per change; this ends editing and keeps them */
  const doneEdit = () => {
    snapshot.current = {};
    setEditing(false);
    setToast(`Layout saved for ${scopeLabel}`);
  };
  /** Reset layout: positions, sizes, titles and display modes back to standard; the selection of cards is kept */
  const resetLayout = () =>
    update((l) => ({
      ...l,
      kpis: cfg.defaultKpis.filter((k) => l.kpis.includes(k)).concat(l.kpis.filter((k) => !cfg.defaultKpis.includes(k))),
      reports: cfg.defaultReports.filter((r) => l.reports.includes(r)).concat(l.reports.filter((r) => !cfg.defaultReports.includes(r))),
      spans: {},
      heights: {},
      titles: {},
      modes: {},
      views: {},
    }));
  /** Reset defaults: the standard selection of KPI cards and reports comes back; positions, sizes and your custom reports stay */
  const resetDefaults = () =>
    update((l) => ({
      ...l,
      kpis: l.kpis.filter((k) => cfg.defaultKpis.includes(k)).concat(cfg.defaultKpis.filter((k) => !l.kpis.includes(k))),
      reports: l.reports.filter((r) => cfg.defaultReports.includes(r) || isCustom(r)).concat(cfg.defaultReports.filter((r) => !l.reports.includes(r))),
    }));
  const refresh = (c: CustomQuery) => {
    setRefreshing(c.id);
    setTimeout(() => {
      markCustomRun(user, c.id);
      setRefreshing(null);
      setToast(`“${layout.titles[c.id] ?? c.title}” re-run from its saved query`);
    }, 600);
  };

  /* drag and drop (native HTML5) for KPI cards and report tiles */
  const drag = useRef<{ list: 'kpis' | 'reports'; id: string } | null>(null);
  const dragProps = (list: 'kpis' | 'reports', id: string) => ({
    draggable: true,
    onDragStart: (e: DragEvent) => {
      drag.current = { list, id };
      e.dataTransfer.effectAllowed = 'move';
      e.dataTransfer.setData('text/plain', id);
    },
    onDragOver: (e: DragEvent) => {
      if (drag.current?.list === list) e.preventDefault();
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      const d = drag.current;
      drag.current = null;
      if (!d || d.list !== list || d.id === id) return;
      update((l) => {
        const xs = l[list];
        return { ...l, [list]: move(xs, xs.indexOf(d.id), xs.indexOf(id)) };
      });
    },
  });
  const moveIn = (list: 'kpis' | 'reports', id: string, dir: -1 | 1) =>
    update((l) => {
      const xs = l[list];
      const i = xs.indexOf(id);
      return { ...l, [list]: move(xs, i, i + dir) };
    });

  const editing_ = editId ? { id: editId, custom: customs.find((c) => c.id === editId), def: cfg.reports.find((r) => r.id === editId) } : null;

  const brief = useMemo(() => {
    const u = userOf(st, user);
    const cards = cfg.brief(scope, u);
    const reopen = (question: string, saved?: AnalysisSnapshot) => () => setAsking({ q: question, n: Date.now(), saved });
    // No duplicate rows: an item the portal already lists (same title) is not added again
    const fresh = <T extends { title: string }>(xs: T[], have: { title: string }[]) => xs.filter((x) => !have.some((h) => canon(h.title) === canon(x.title)));
    return cards.map((c) => {
      if (c.id === 'priorities' && u.priorities.length)
        return { ...c, tabs: c.tabs.map((t, i) => (i === 0 ? { ...t, items: [...fresh(u.priorities, t.items).map((p) => ({ id: p.id, title: p.title, sub: 'Set from Ask Vedhra', pill: 'Your priority', to: p.to, action: { label: 'Open analysis', onClick: reopen(p.question) } })), ...t.items] } : t)) };
      // A portal with its own follows / saved-views stores (onFollow / onSaveView) lists them in its brief already
      if (c.id === 'following' && !(cfg.onFollow && cfg.onSaveView))
        return {
          ...c,
          tabs: [
            { ...c.tabs[0], items: [...fresh(cfg.onFollow ? [] : u.following, c.tabs[0].items).map((f) => ({ id: f.id, title: f.title, tag: 'Followed', sub: 'From Ask Vedhra', action: f.question ? { label: 'Open analysis', onClick: reopen(f.question) } : undefined })), ...c.tabs[0].items] },
            ...c.tabs.slice(1),
            ...(cfg.onSaveView ? [] : [{ id: 'saved', label: 'Saved views', items: u.saved.map((v) => ({ id: v.id, title: v.title, tag: new Date(v.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), sub: `${v.snapshot ? `${v.snapshot.scopeLabel}${v.snapshot.period ? ` · ${v.snapshot.period}` : ''} · ` : ''}${v.question}`, action: { label: 'Reopen analysis', onClick: reopen(v.question, v.snapshot) } })), empty: 'Save a view from Ask Vedhra to reopen it here.' }]),
          ],
        };
      return c;
    });
  }, [cfg, scope, st, user]);

  return (
    <div className={s.page}>
      {slots?.top?.(scope)}
      {/* Hero: greeting, institution, Edit, the Ask bar and prompt chips */}
      <section className={s.hero} aria-label={embedded?.title ?? 'Today'}>
        <div className={s.heroTop}>
          {embedded ? (
            <div>
              <h2 className="heading-md">{embedded.title}</h2>
              <p className="body-sm text-secondary">{embedded.sub ?? cfg.dateLine}</p>
            </div>
          ) : (
            <div>
              <h1 className={s.hello}>
                {greeting()}, {cfg.firstName}.
              </h1>
              <p className="body-sm text-secondary">{cfg.dateLine}</p>
            </div>
          )}
          <div className={s.heroActions}>
            {cfg.scopes.length > 1 && (
            <label className={s.scopeSel}>
              <Icon name="building" size={16} />
              <select value={scope} onChange={(e) => setScope(e.target.value)} aria-label={cfg.labels?.scope ?? 'Institution'}>
                {cfg.scopes.map((x) => (
                  <option key={x.id} value={x.id}>
                    {x.label}
                  </option>
                ))}
              </select>
              <Icon name="chevron-down" size={14} />
            </label>
            )}
            {cfg.headerExtra}
            {editing ? (
              <Button variant="primary" icon="check" onClick={doneEdit}>
                Done
              </Button>
            ) : (
              <Button icon="edit" onClick={startEdit}>
                Edit
              </Button>
            )}
          </div>
        </div>
        <form
          className={s.askBar}
          onSubmit={(e) => {
            e.preventDefault();
            if (prompt.trim()) setAsking({ q: prompt.trim(), n: Date.now() });
          }}
        >
          <Icon name="sparkles" size={20} />
          <input
            className="body-md"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={cfg.labels?.askPlaceholder ?? 'Ask Vedhra anything, or describe a report to add (e.g. "Add faculty attrition by school", "Show hostel occupancy")…'}
            aria-label="Ask Vedhra or describe a report"
          />
          <Button size="sm" icon="plus" disabled={!prompt.trim() || building} onClick={() => generate(prompt)}>
            {building ? 'Building…' : 'Add report'}
          </Button>
          <Button size="sm" variant="primary" type="submit" icon="arrow-right" disabled={!prompt.trim()}>
            Ask
          </Button>
        </form>
        <div className={s.chips}>
          {cfg.chips.map((c) => (
            <button key={c.label} type="button" className={s.chip} onClick={() => (c.kind === 'add' ? generate(c.prompt) : setAsking({ q: c.prompt, n: Date.now() }))}>
              {c.kind === 'add' ? '+' : '✦'} <strong>{c.kind === 'add' ? 'Add report:' : 'Ask:'}</strong> {c.label}
            </button>
          ))}
        </div>
        {note && (
          <div className={cx(s.note, note.kind === 'error' ? s.noteError : s.noteAsk)} role={note.kind === 'error' ? 'alert' : 'status'}>
            <Icon name={note.kind === 'error' ? 'alert' : 'sparkles'} size={16} />
            <div className={s.grow}>
              <p className="body-sm">{note.kind === 'error' ? `Couldn’t build that report. ${note.text}` : note.text}</p>
              {note.choices && (
                <div className={s.chips}>
                  {note.choices.map((c) => (
                    <button key={c.label} type="button" className={s.chip} onClick={() => generate(c.prompt)}>
                      {c.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button type="button" className={s.iconX} aria-label="Dismiss" onClick={() => setNote(null)}>
              <Icon name="close" size={14} />
            </button>
          </div>
        )}
      </section>

      {editing && (
        <div className={s.editBar} role="region" aria-label="Editing">
          <span className="body-sm">
            <Icon name="edit" size={14} /> <strong>Editing {cfg.labels?.board ?? 'Command Center'} for {scopeLabel}</strong> — Drag cards to reorder, drag corners to resize, or click ✎ to edit. Each institution keeps its own layout.
          </span>
          <span className={s.editActions}>
            <Button size="sm" icon="plus" onClick={() => setCatalog(true)}>
              Component
            </Button>
            <Button size="sm" icon="refresh" onClick={resetLayout} title="Positions, sizes, titles and display modes back to standard; your cards stay">
              Reset layout
            </Button>
            <Button size="sm" onClick={cancelEdit}>
              Cancel
            </Button>
            <Button size="sm" variant="primary" icon="check" onClick={doneEdit}>
              Save
            </Button>
          </span>
        </div>
      )}

      {cfg.notices}

      <Eyebrow
        extra={
          <span className="body-xs text-tertiary" data-layout={personalised ? 'personal' : 'default'}>
            {scopeLabel} · {personalised ? 'your layout' : 'standard layout'}
          </span>
        }
      >
        {cfg.labels?.pulse ?? 'University Pulse'}
      </Eyebrow>
      {kpiDefs.length ? (
        <ul className={s.kpis} aria-label={cfg.labels?.pulse ?? 'University Pulse'} style={kpiCols(kpiDefs.length)}>
          {kpiDefs.map((k) => (
            <KpiCard key={k.id} def={k} scope={scope} editing={editing} canOpen={canOpen} dragProps={dragProps('kpis', k.id)} onMove={(d) => moveIn('kpis', k.id, d)} onRemove={() => update((l) => ({ ...l, kpis: l.kpis.filter((x) => x !== k.id) }))} />
          ))}
        </ul>
      ) : (
        <div className={s.emptyBlock}>
          <span className="body-sm text-secondary">No KPI cards. </span>
          <button type="button" className={s.linkBtn} onClick={() => (startEdit(), setCatalog(true))}>
            Add widgets
          </button>
        </div>
      )}

      <Eyebrow>{cfg.labels?.brief ?? 'Your leadership brief'}</Eyebrow>
      {slots?.briefTop?.(scope)}
      <div className={s.brief}>
        {brief.map((c) => (
          <BriefCardView key={c.id} card={c} canOpen={canOpen} />
        ))}
      </div>

      <Eyebrow>{cfg.labels?.reports ?? 'Institutional reports'}</Eyebrow>
      {reportIds.length ? (
        <div className={s.reports} ref={gridRef}>
          {building && (
            <section className={cx(s.tile, s.span2)} aria-busy="true" aria-label="Building report">
              <p className="label-md text-secondary">Building your report…</p>
              <div className={s.skeleton}>
                <span />
                <span />
                <span />
              </div>
            </section>
          )}
          {reportIds.map((id) => {
            const custom = isCustom(id) ? customs.find((c) => c.id === id) : undefined;
            const def = custom ? undefined : cfg.reports.find((r) => r.id === id);
            let data: ReportData | null = null;
            let error = false;
            let errorText: string | undefined;
            try {
              if (custom && !cfg.metrics.some((m) => m.id === custom.metric)) {
                error = true;
                errorText = 'The measure this report was built on is no longer available to you. Delete it or ask for another.';
              } else data = custom ? customData(custom, cfg, scope) : def!.get(scope, layout.views[id] ?? def!.views?.[0]?.id);
            } catch {
              error = true;
            }
            const m = custom && cfg.metrics.find((x) => x.id === custom.metric);
            const query = custom && m ? `${m.label} by ${cfg.dimensions.find((d) => d.id === custom.dimension)?.label.toLowerCase() ?? custom.dimension} · ${custom.period} · ${custom.scope === 'selected' ? `${scopeLabel} (follows the selector)` : cfg.scopes.find((x) => x.id === custom.scope)?.label ?? custom.scope}` : undefined;
            const title = layout.titles[id] ?? custom?.title ?? def!.title;
            const span = layout.spans[id] ?? (custom ? 2 : def!.defaultSpan);
            return (
              <Tile
                key={id}
                id={id}
                title={title}
                pillar={custom ? cfg.metrics.find((m) => m.id === custom.metric)?.pillar ?? 'Custom' : def!.pillar}
                custom={custom}
                data={data}
                error={error}
                span={span}
                height={layout.heights[id] ?? def?.defaultHeight ?? 'std'}
                mode={layout.modes[id] ?? 'visual'}
                views={def?.views}
                view={layout.views[id]}
                onView={(v) => update((l) => ({ ...l, views: { ...l.views, [id]: v } }))}
                editing={editing}
                onEdit={() => setEditId(id)}
                onSpan={(w) => update((l) => ({ ...l, spans: { ...l.spans, [id]: w } }))}
                onResize={(w, h) => update((l) => ({ ...l, spans: { ...l.spans, [id]: w }, heights: { ...l.heights, [id]: h } }))}
                onMove={(d) => moveIn('reports', id, d)}
                onDelete={() => custom && setConfirmDel(custom)}
                dragProps={dragProps('reports', id)}
                canOpen={canOpen}
                scopeLabel={scopeLabel}
                gridRef={gridRef}
                query={query}
                onRefresh={custom ? () => refresh(custom) : undefined}
                refreshing={refreshing === id}
                errorText={errorText}
                onRetry={() => setRetry((n) => n + 1)}
              />
            );
          })}
        </div>
      ) : (
        <div className={s.emptyBlock}>
          <span className="body-sm text-secondary">No reports on Today. </span>
          <button type="button" className={s.linkBtn} onClick={() => (startEdit(), setCatalog(true))}>
            Add widgets
          </button>
        </div>
      )}

      {slots?.end?.(scope)}

      {/* + Component catalog */}
      <Catalog
        open={catalog}
        onClose={() => setCatalog(false)}
        cfg={cfg}
        layout={layout}
        customs={customs}
        onToggleKpi={(id, on) => update((l) => ({ ...l, kpis: on ? [...l.kpis, id] : l.kpis.filter((x) => x !== id) }))}
        onToggleReport={(id, on) => update((l) => ({ ...l, reports: on ? [...l.reports, id] : l.reports.filter((x) => x !== id) }))}
        onDeleteCustom={(c) => setConfirmDel(c)}
        onGenerate={(t) => {
          setCatalog(false);
          generate(t);
        }}
        onResetDefaults={resetDefaults}
      />

      {/* Edit component */}
      {editing_ && (
        <EditDialog
          key={editing_.id}
          title={layout.titles[editing_.id] ?? editing_.custom?.title ?? editing_.def?.title ?? ''}
          span={layout.spans[editing_.id] ?? (editing_.custom ? 2 : editing_.def?.defaultSpan ?? 2)}
          height={layout.heights[editing_.id] ?? editing_.def?.defaultHeight ?? 'std'}
          mode={layout.modes[editing_.id] ?? 'visual'}
          onClose={() => setEditId(null)}
          onSave={(v) => {
            const id = editing_.id;
            update((l) => ({ ...l, titles: { ...l.titles, [id]: v.title }, spans: { ...l.spans, [id]: v.span }, heights: { ...l.heights, [id]: v.height }, modes: { ...l.modes, [id]: v.mode } }));
            setEditId(null);
          }}
          onRemove={() => {
            const id = editing_.id;
            setEditId(null);
            if (editing_.custom) setConfirmDel(editing_.custom);
            else update((l) => ({ ...l, reports: l.reports.filter((x) => x !== id) }));
          }}
        />
      )}

      <Dialog
        open={!!confirmDel}
        onClose={() => setConfirmDel(null)}
        title="Delete this custom report?"
        description={confirmDel ? `“${confirmDel.title}” and its saved query are deleted from your Today in every institution. Standard reports and other people’s dashboards are not affected.` : undefined}
        width={460}
        footer={
          <>
            <Button onClick={() => setConfirmDel(null)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                deleteCustom(user, confirmDel!.id);
                setConfirmDel(null);
                setToast('Custom report deleted');
              }}
            >
              Delete report
            </Button>
          </>
        }
      />

      {asking && <AskSheet key={asking.n} cfg={cfg} scope={scope} question={asking.q} saved={asking.saved} onClose={() => setAsking(null)} onPin={pin} onToast={setToast} onScope={setScope} />}
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}

function Catalog({
  open,
  onClose,
  cfg,
  layout,
  customs,
  onToggleKpi,
  onToggleReport,
  onDeleteCustom,
  onGenerate,
  onResetDefaults,
}: {
  open: boolean;
  onClose: () => void;
  cfg: TodayConfig;
  layout: Layout;
  customs: CustomQuery[];
  onToggleKpi: (id: string, on: boolean) => void;
  onToggleReport: (id: string, on: boolean) => void;
  onDeleteCustom: (c: CustomQuery) => void;
  onGenerate: (t: string) => void;
  onResetDefaults: () => void;
}) {
  const [q, setQ] = useState('');
  useEffect(() => {
    if (open) setQ('');
  }, [open]);
  if (!open) return null;
  const rows = [
    ...cfg.kpis.map((k) => ({ kind: 'KPI' as const, id: k.id, title: k.label, pillar: k.pillar, sub: k.subtitle, on: layout.kpis.includes(k.id) })),
    ...cfg.reports.map((r) => ({ kind: 'REPORT' as const, id: r.id, title: r.title, pillar: r.pillar, sub: r.subtitle, on: layout.reports.includes(r.id) })),
    ...customs.map((c) => ({ kind: 'CUSTOM' as const, id: c.id, title: c.title, pillar: cfg.metrics.find((m) => m.id === c.metric)?.pillar ?? 'Custom', sub: `From “${c.prompt}”`, on: layout.reports.includes(c.id) })),
  ];
  const t = q.trim().toLowerCase();
  const shown = t ? rows.filter((r) => `${r.title} ${r.pillar} ${r.sub} ${r.kind}`.toLowerCase().includes(t)) : rows;
  return (
    <Dialog open onClose={onClose} title="Add widgets" width={600} showClose>
      <div className={s.catalog}>
        <input
          autoFocus
          className={cx('body-md', s.catalogSearch)}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && q.trim() && onGenerate(q.trim())}
          placeholder="Search any KPI or report, or describe a new one to generate…"
          aria-label="Search the catalog"
        />
        {t && (
          <button type="button" className={s.generateRow} onClick={() => onGenerate(q.trim())}>
            <Icon name="sparkles" size={16} />
            <span className={s.grow}>
              <span className="label-md">Generate & pin “{q.trim()}”</span>
              <span className="body-xs text-secondary">Create a live report card directly on Today</span>
            </span>
            <Icon name="plus" size={16} />
          </button>
        )}
        <ul className={s.catalogList}>
          {shown.map((r) => (
            <li key={r.kind + r.id} className={s.catalogRow} data-catalog={`${r.kind.toLowerCase()}:${r.id}`}>
              <span className={cx('label-sm', s.kindTag)}>{r.kind}</span>
              <span className={s.grow}>
                <span className="label-md">{r.title}</span>
                <span className="body-xs text-secondary">
                  {r.pillar} · {r.sub}
                </span>
              </span>
              {r.on ? (
                <Button size="sm" onClick={() => (r.kind === 'KPI' ? onToggleKpi(r.id, false) : onToggleReport(r.id, false))} aria-label={`Remove ${r.title}`}>
                  Remove
                </Button>
              ) : (
                <Button size="sm" icon="plus" onClick={() => (r.kind === 'KPI' ? onToggleKpi(r.id, true) : onToggleReport(r.id, true))} aria-label={`Add ${r.title}`}>
                  Add
                </Button>
              )}
              {r.kind === 'CUSTOM' && (
                <button type="button" className={s.iconX} aria-label={`Delete ${r.title}`} onClick={() => onDeleteCustom(customs.find((c) => c.id === r.id)!)}>
                  <Icon name="delete" size={14} />
                </button>
              )}
            </li>
          ))}
          {!shown.length && <li className="body-sm text-secondary">Nothing in the catalog matches. Press Enter to generate it with AI.</li>}
        </ul>
        <div className={s.catalogFoot}>
          <span className="body-xs text-tertiary">Search scales across any report — or type a custom request and press Enter</span>
          <Button size="sm" onClick={onResetDefaults}>
            Reset defaults
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

function EditDialog({ title, span, height, mode, onClose, onSave, onRemove }: { title: string; span: Span; height: Height; mode: DisplayMode; onClose: () => void; onSave: (v: { title: string; span: Span; height: Height; mode: DisplayMode }) => void; onRemove: () => void }) {
  const [t, setT] = useState(title);
  const [w, setW] = useState<Span>(span);
  const [h, setH] = useState<Height>(height);
  const [m, setM] = useState<DisplayMode>(mode);
  const opt = (on: boolean) => cx(s.opt, on && s.optOn);
  return (
    <Dialog
      open
      onClose={onClose}
      title="Edit component"
      description={title}
      width={480}
      footer={
        <>
          <Button variant="secondary" icon="delete" onClick={onRemove} className={s.removeBtn}>
            Remove
          </Button>
          <span className={s.grow} />
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={() => onSave({ title: t.trim() || title, span: w, height: h, mode: m })}>
            Save
          </Button>
        </>
      }
    >
      <div className={s.editForm}>
        <label className={s.field}>
          <span className={s.eyebrow}>TITLE</span>
          <input className="body-md" value={t} onChange={(e) => setT(e.target.value)} aria-label="Title" />
        </label>
        <div className={s.field}>
          <span className={s.eyebrow}>WIDTH</span>
          <div className={s.optGrid}>
            {WIDTHS.map(([v, l]) => (
              <button key={v} type="button" className={opt(w === v)} aria-pressed={w === v} onClick={() => setW(v)}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className={s.field}>
          <span className={s.eyebrow}>HEIGHT</span>
          <div className={s.optGrid}>
            {(
              [
                ['std', 'Standard (1 row)'],
                ['tall', 'Tall (2 rows)'],
              ] as [Height, string][]
            ).map(([v, l]) => (
              <button key={v} type="button" className={opt(h === v)} aria-pressed={h === v} onClick={() => setH(v)}>
                {l}
              </button>
            ))}
          </div>
        </div>
        <div className={s.field}>
          <span className={s.eyebrow}>DISPLAY MODE</span>
          <div className={cx(s.optGrid, s.opt3)}>
            {MODES.map(([v, l]) => (
              <button key={v} type="button" className={opt(m === v)} aria-pressed={m === v} onClick={() => setM(v)}>
                {l}
              </button>
            ))}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
