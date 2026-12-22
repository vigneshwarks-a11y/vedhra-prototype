import { useLinkGuard } from '@/layout/linkGuard';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from './Button';
import { InfoTip } from './InfoTip';
import { Icon, type IconName } from './Icon';
import { Badge, type BadgeTone } from './primitives';
import s from './composites.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/* ── Card ── flat: bg/surface + 1px border/default, radius 12, padding 16. No shadow. */
type CardProps = {
  children: ReactNode;
  className?: string;
  as?: 'section' | 'div' | 'article';
  'aria-labelledby'?: string;
};

export function Card({ children, className, as: Tag = 'section', ...rest }: CardProps) {
  return (
    <Tag className={cx(s.card, className)} {...rest}>
      {children}
    </Tag>
  );
}

/* ── Card Header (8:206) ── title left, text link right */
type CardHeaderProps = { title: ReactNode; id?: string; link?: { label: string; to: string }; action?: ReactNode };

export function CardHeader({ title, id, link, action }: CardHeaderProps) {
  const canOpen = useLinkGuard();
  return (
    <div className={s.cardHeader}>
      <h2 id={id} className={cx('heading-sm', s.cardTitle)}>
        {title}
      </h2>
      {action}
      {link && (typeof link.to !== 'string' || canOpen(link.to)) && (
        <Link to={link.to} className={cx('label-sm', s.textLink)}>
          {link.label}
        </Link>
      )}
    </div>
  );
}

/* ── Stat (8:209) inside a Summary strip ──
 * default: body/xs label + numeric/lg value (Home, Course detail).
 * compact: caption/overline label + numeric/md value (the F03/F05/F07 summary strips).
 * `tone` colours the value with the matching text-* token (status in words or numbers, colour as support). */
export type StatTone = 'danger' | 'warning' | 'success';
/** `bar`: optional 0–100 shown as a bar under the value (Syllabus covered, Learning progress). */
export type StatData = { label: string; value: ReactNode; meta?: ReactNode; tone?: StatTone; bar?: number; /** Recent values, oldest first: draws a small blue trend line. */ trend?: number[] };

/**
 * SAMPLE weekly history for a KPI that has no stored history yet: 8 points that end at today's value.
 * `rise`: cumulative figures (classes held) climb to it; otherwise the line wanders near it. Same input, same line.
 */
export function sampleTrend(end: number, rise = false, points = 8): number[] {
  if (!Number.isFinite(end)) return [];
  let seed = Math.round(Math.abs(end) * 97) + points;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  return Array.from({ length: points }, (_, i) => {
    if (i === points - 1) return end;
    if (rise) return Math.max(0, Math.round((end * (i + 1)) / points - rnd() * end * 0.05));
    return Math.max(0, end * (0.85 + rnd() * 0.25));
  });
}

/** Small trend line for a KPI (blue, area under the line). Decorative: the value and meta say it in words. */
export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  if (values.length < 2) return null;
  const w = 96;
  const h = 32;
  const min = Math.min(...values);
  const span = Math.max(...values) - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * w, h - 3 - ((v - min) / span) * (h - 6)] as const);
  const line = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join(' ');
  const [lx, ly] = pts[pts.length - 1];
  return (
    <svg className={cx(s.spark, className)} width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true">
      <path d={`${line} L${w} ${h} L0 ${h} Z`} className={s.sparkArea} />
      <path d={line} className={s.sparkLine} />
      <circle cx={lx} cy={ly} r={2.5} className={s.sparkDot} />
    </svg>
  );
}

export function StatStrip({
  stats,
  label,
  variant = 'default',
  metaInline = false,
  className,
}: {
  stats: StatData[];
  label: string;
  variant?: 'default' | 'compact';
  /** Meta on the same line as the value, 12/16 cell padding (Home 85:6036, Payroll, Thesis strips). */
  metaInline?: boolean;
  className?: string;
}) {
  const compact = variant === 'compact';
  return (
    <dl className={cx(s.statStrip, metaInline && s.statStripInline, className)} aria-label={label}>
      {stats.map((st) => (
        <div key={st.label} className={s.statCell} data-tone={st.tone}>
          <dt className={cx('body-sm text-secondary', s.statLabel)}>
            <span className={s.statDot} aria-hidden="true" />
            <span className={s.statLabelText}>{st.label}</span>
          </dt>
          <dd className={s.statValueWrap}>
            <span className={cx(compact ? 'numeric-md' : 'numeric-lg', 'text-primary')}>{st.value}</span>
            {st.bar !== undefined && (
              <span className={s.statBar} aria-hidden="true">
                <span className={s.statBarFill} style={{ width: `${Math.max(0, Math.min(100, st.bar))}%` }} />
              </span>
            )}
            {st.meta && <span className={cx('body-xs', st.tone ? `text-${st.tone}` : 'text-secondary')}>{st.meta}</span>}
            {st.trend && <Sparkline values={st.trend} />}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/* ── KAI note (e.g. 62:226) ── inline bg/ai-subtle strip with sparkles, body/xs, top-aligned.
 * Optional `source` renders as a tertiary line under the text (every KAI output shows its source). */
export function KaiNote({
  children,
  action,
  source,
  actions,
  footer,
  role,
}: {
  children: ReactNode;
  action?: { label: string; to: string };
  source?: ReactNode;
  /** Buttons on the right (e.g. Accept / Discard drafts), vertically centred. */
  actions?: ReactNode;
  /** Extra content under the text and source, in the text column (e.g. one AI button). */
  footer?: ReactNode;
  role?: 'status' | 'note';
}) {
  return (
    <div className={s.kaiNote} role={role}>
      <span className={s.kaiNoteIcon}>
        <Icon name="sparkles" size={14} />
      </span>
      <div className={s.kaiNoteText}>
        <p className="body-xs text-primary">
          {children}
          {source && (
            <InfoTip label="Where KAI got this" size={14} className={s.inlineTip}>
              {source}
            </InfoTip>
          )}
        </p>
        {footer}
      </div>
      {action && (
        <Link to={action.to} className={cx('label-sm', s.textLink)}>
          {action.label}
        </Link>
      )}
      {actions && <div className={s.kaiNoteActions}>{actions}</div>}
    </div>
  );
}

/* ── KAI Insight (8:213) ──
 * What KAI noticed (title), why (body), "KAI · source", one AI drafting action, and a Secondary
 * (dismiss by default, or `secondaryAction`). KAI never acts without a human confirm.
 * - `children` renders between the body and the actions (lists, drafts, a KaiWorking step list).
 * - `working` swaps the action row for a spinner status line while KAI works.
 * - `actions` replaces the whole action row for follow-up states (e.g. accept / discard a suggestion). */
type InsightAction = {
  label: string;
  onClick?: () => void;
  to?: string;
  pressed?: boolean;
  /** 'ai' (default) = KAI does work (draft, suggest, explain, open a KAI chat): AI button + sparkles.
   *  'plain' = navigation, show/hide, select, upload: Secondary button, no sparkles. */
  kind?: 'ai' | 'plain';
};

type KaiInsightProps = {
  title: ReactNode;
  body?: ReactNode;
  /** Shown after "KAI ·". A leading "· " is tolerated. */
  source: string;
  action?: InsightAction;
  /** Replaces the dismiss button with another Secondary action. */
  secondaryAction?: { label: string; onClick?: () => void; to?: string };
  dismissLabel?: string;
  onDismiss?: () => void;
  children?: ReactNode;
  working?: ReactNode;
  actions?: ReactNode;
  /** Heading level of the title (visual style is always heading/sm). */
  headingLevel?: 2 | 3;
  className?: string;
  'aria-label'?: string;
};

function InsightButton({ a, variant, className }: { a: { label: string; onClick?: () => void; to?: string; pressed?: boolean }; variant: 'ai' | 'secondary'; className?: string }) {
  const icon = variant === 'ai' ? 'sparkles' : undefined;
  if (a.to !== undefined)
    return (
      <Button size="sm" variant={variant} icon={icon} to={a.to} onClick={a.onClick} className={className}>
        {a.label}
      </Button>
    );
  return (
    <Button size="sm" variant={variant} icon={icon} onClick={a.onClick} aria-expanded={a.pressed} className={className}>
      {a.label}
    </Button>
  );
}

export function KaiInsight({ title, body, source, action, secondaryAction, dismissLabel = 'Not now', onDismiss, children, working, actions, headingLevel = 3, className, 'aria-label': ariaLabel }: KaiInsightProps) {
  const Heading = headingLevel === 2 ? 'h2' : 'h3';
  const src = source.replace(/^\s*·\s*/, '');
  const secondary = secondaryAction ?? (onDismiss ? { label: dismissLabel, onClick: onDismiss } : undefined);
  let row: ReactNode = null;
  if (working) {
    row = <KaiBusy>{working}</KaiBusy>;
  } else if (actions !== undefined) {
    row = actions;
  } else if (action || secondary) {
    row = (
      <>
        {action && (action.kind === 'plain' ? <InsightButton a={action} variant="secondary" className={s.kaiInsightPlain} /> : <InsightButton a={action} variant="ai" />)}
        {secondary && <InsightButton a={secondary} variant="secondary" />}
      </>
    );
  }
  return (
    <section className={cx(s.kaiInsight, className)} aria-label={ariaLabel ?? (typeof title === 'string' ? `KAI insight: ${title}` : 'KAI insight')} aria-live={working ? 'polite' : undefined}>
      <div className={s.kaiInsightMeta}>
        <span className={s.aiIcon}>
          <Icon name="sparkles" size={14} />
        </span>
        <span className="label-sm text-ai">KAI</span>
        <InfoTip label="Where KAI got this" size={14}>
          {src}
        </InfoTip>
      </div>
      <Heading className="heading-sm text-primary">{title}</Heading>
      {body && (
        <p className={cx('body-sm text-secondary', s.clamp2)} title={typeof body === 'string' ? body : undefined}>
          {body}
        </p>
      )}
      {children}
      {row && <div className={s.kaiInsightActions}>{row}</div>}
    </section>
  );
}

/* ── KAI busy line ── spinner + text/ai status, e.g. "Transcribing your notes…" while KAI works. */
export function KaiBusy({ children }: { children: ReactNode }) {
  return (
    <p className={cx('body-sm', s.kaiWorkingLine)} role="status">
      <span className={s.spinner} aria-hidden="true" />
      {children}
    </p>
  );
}

/* ── Attention Row (9:165) ──
 * A ranked item that needs the faculty, always with the prepared next action. */
type AttentionRowProps = {
  icon: IconName;
  title: string;
  meta: string;
  status: { label: string; tone: BadgeTone };
  action: ReactNode;
};

export function AttentionRow({ icon, title, meta, status, action }: AttentionRowProps) {
  return (
    <li className={s.attentionRow}>
      <span className={s.tile}>
        <Icon name={icon} size={16} />
      </span>
      <div className={s.rowText}>
        <p className={cx('label-md text-primary', s.truncate)}>{title}</p>
        <p className={cx('body-xs text-tertiary', s.truncate)}>{meta}</p>
      </div>
      <Badge tone={status.tone}>{status.label}</Badge>
      {action}
    </li>
  );
}

/* ── Schedule Item (9:183) ── Today list */
type ScheduleItemProps = {
  time: string;
  title: string;
  meta: string;
  now?: boolean;
  kaiPrep?: string;
};

export function ScheduleItem({ time, title, meta, now, kaiPrep }: ScheduleItemProps) {
  return (
    <li className={s.scheduleItem}>
      <time className={cx('label-sm text-secondary tabular', s.scheduleTime)}>{time}</time>
      <div className={cx(s.scheduleBody, now && s.scheduleBodyNow)}>
        <div className={s.scheduleTitleRow}>
          <p className={cx('label-md text-primary', s.truncate)}>{title}</p>
          {now && <Badge tone="info">Now</Badge>}
        </div>
        <p className="body-xs text-tertiary">{meta}</p>
        {kaiPrep && (
          <span className={s.kaiPrep}>
            <Icon name="sparkles" size={12} />
            <span className="label-sm">{kaiPrep}</span>
          </span>
        )}
      </div>
    </li>
  );
}

/* ── Action bar ── bordered card: summary left, actions right, one Primary. */
export function ActionBar({ summary, children, label }: { summary: ReactNode; children: ReactNode; label: string }) {
  return (
    <div className={s.actionBar} role="region" aria-label={label}>
      <div className={s.actionBarSummary}>{summary}</div>
      {children}
    </div>
  );
}

/* ── Alert ── inline message under a page's header card (Figma Error alert 93:11446).
 * danger for validation errors; outline the missing fields with status/danger separately. */
export type AlertTone = 'danger' | 'warning' | 'success' | 'info';
const alertIcon: Record<AlertTone, IconName> = { danger: 'alert', warning: 'alert', success: 'check', info: 'info' };

export function Alert({ tone = 'danger', title, children, className }: { tone?: AlertTone; title: ReactNode; children?: ReactNode; className?: string }) {
  return (
    <div className={cx(s.alert, s[`alert_${tone}`], className)} role={tone === 'danger' ? 'alert' : 'status'}>
      <span className={s.alertIcon}>
        <Icon name={alertIcon[tone]} size={16} />
      </span>
      <div className={s.alertText}>
        <p className={cx('label-md', s.alertTitle)}>{title}</p>
        {children && <div className="body-sm text-primary">{children}</div>}
      </div>
    </div>
  );
}

/** “KAI noticed” banner: one finding from the page’s own records and the one action that fixes it. Used on admin list pages. */
export function KaiNudge({ title, line, action }: { title: ReactNode; line?: ReactNode; action?: ReactNode }) {
  return (
    <section className={s.nudge} aria-label="KAI noticed">
      <span className={s.nudgeIcon} aria-hidden="true">
        <Icon name="sparkles" size={16} />
      </span>
      <div className={s.nudgeText}>
        <p className="label-md text-primary">{title}</p>
        {line && <p className="body-sm text-secondary">{line}</p>}
      </div>
      {action}
    </section>
  );
}
