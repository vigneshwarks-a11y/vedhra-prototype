import { useId, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useChartTip } from '@/components/ChartTip';
import { Icon, type IconName } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import s from './dash.module.css';

/**
 * Compact Home dashboard (Ken42 containers, Vedhra style): a 4-column grid of small cards, each with an icon tile,
 * a title, one quiet meta and an "All" link; a few rows inside, the rest one click away. Keeps Home to about one screen.
 */
export function DashGrid({ children, label }: { children: ReactNode; label: string }) {
  return (
    <div className={s.grid} role="region" aria-label={label}>
      {children}
    </div>
  );
}

export function DashCard({ icon, title, meta, link, children }: { icon: IconName; title: string; meta?: ReactNode; link?: { label: string; to: string }; children: ReactNode }) {
  const id = useId();
  return (
    <section className={s.card} aria-labelledby={id}>
      <header className={s.head}>
        <span className={s.icon} aria-hidden="true">
          <Icon name={icon} size={16} />
        </span>
        <h2 id={id} className={s.title}>
          {title}
        </h2>
        {meta && <span className={s.meta}>{meta}</span>}
        {link && (
          <Link to={link.to} className={s.link} aria-label={`${link.label}: ${title}`}>
            {link.label}
            <Icon name="arrow-right" size={12} />
          </Link>
        )}
      </header>
      <div className={s.body}>{children}</div>
    </section>
  );
}

/** One line: title + detail on the left, value or badge on the right; optional link on the whole row. */
export function DashRow({ title, sub, value, badge, to, lead }: { title: string; sub?: string; value?: ReactNode; badge?: { label: string; tone: BadgeTone }; to?: string; lead?: ReactNode }) {
  const inner = (
    <>
      {lead}
      <span className={s.rowText}>
        <span className={s.rowTitle}>{title}</span>
        {sub && <span className={s.rowSub}>{sub}</span>}
      </span>
      {value !== undefined && <span className={s.rowValue}>{value}</span>}
      {badge && <Badge tone={badge.tone}>{badge.label}</Badge>}
    </>
  );
  return (
    <li>
      {to ? (
        <Link to={to} className={`${s.row} ${s.rowLink}`}>
          {inner}
        </Link>
      ) : (
        <div className={s.row}>{inner}</div>
      )}
    </li>
  );
}

export function DashList({ children }: { children: ReactNode }) {
  return <ul className={s.list}>{children}</ul>;
}

/** Percentage bar with the 75% line; tone colours the bar. */
export function DashMeter({ label, sub, pct, tone = 'brand' }: { label: string; sub: string; pct: number; tone?: 'brand' | 'warning' | 'danger' }) {
  return (
    <li className={s.meter}>
      <span className={s.meterTop}>
        <span className={s.rowTitle}>{label}</span>
        <span className={`${s.rowValue} ${tone === 'danger' ? s.danger : tone === 'warning' ? s.warning : ''}`}>{pct.toFixed(1)}%</span>
      </span>
      <span className={s.track} aria-hidden="true">
        <span className={`${s.fill} ${s[`fill_${tone}`]}`} style={{ width: `${Math.min(100, pct)}%` }} />
        <span className={s.minLine} />
      </span>
      <span className={s.rowSub}>{sub}</span>
    </li>
  );
}

/** Count tiles: number on top, label under; each may open its page. */
export function DashCounts({ items }: { items: { label: string; value: number | string; to?: string; tone?: 'warning' | 'danger' | 'success' }[] }) {
  return (
    <div className={s.counts} style={{ gridTemplateColumns: `repeat(${Math.min(items.length, 4)}, minmax(0, 1fr))` }}>
      {items.map((c) => {
        const inner = (
          <>
            <span className={`${s.countValue} ${c.tone ? s[c.tone] : ''}`}>{c.value}</span>
            <span className={s.countLabel}>{c.label}</span>
          </>
        );
        return c.to ? (
          <Link key={c.label} to={c.to} className={`${s.count} ${s.countLink}`}>
            {inner}
          </Link>
        ) : (
          <span key={c.label} className={s.count}>
            {inner}
          </span>
        );
      })}
    </div>
  );
}

/** Date block for dated rows (9 Dec). */
export function DashDate({ day, mon }: { day: string; mon: string }) {
  return (
    <span className={s.date} aria-hidden="true">
      <span className={s.dateDay}>{day}</span>
      <span className={s.dateMon}>{mon}</span>
    </span>
  );
}

/** Mon–Sun class counts, today highlighted. */
export function WeekStrip({ days }: { days: { d: string; n: number; today?: boolean }[] }) {
  return (
    <ol className={s.week} aria-label="Classes this week">
      {days.map((x) => (
        <li key={x.d} className={`${s.weekDay} ${x.today ? s.weekToday : ''}`} aria-current={x.today ? 'date' : undefined}>
          <span className={s.weekName}>{x.d}</span>
          <span className={s.weekN}>{x.n}</span>
        </li>
      ))}
    </ol>
  );
}

/** Small vertical bars (SGPA by term), last bar emphasised. */
export function MiniBars({ items, min, max }: { items: { label: string; value: number }[]; min: number; max: number }) {
  const { bind, tipEl } = useChartTip();
  return (
    <ol className={s.bars} aria-label="Values by term">
      {tipEl}
      {items.map((b, i) => {
        const pct = ((b.value - min) / (max - min)) * 100;
        const prev = items[i - 1]?.value;
        const delta = prev === undefined ? null : Math.round((b.value - prev) * 100) / 100;
        return (
          <li
            key={b.label}
            className={`${s.bar} ${i === items.length - 1 ? s.barLast : ''}`}
            {...bind(b.label, {
              title: b.label,
              rows: [{ label: 'Value', value: String(b.value), color: 'var(--brand-600, #173b9b)' }, ...(delta === null ? [] : [{ label: 'Change', value: `${delta >= 0 ? '+' : '-'}${Math.abs(delta)}` }])],
            })}
            role="listitem"
          >
            <span className={s.barCol}>
              <span className={s.barFill} style={{ height: `${pct}%` }} />
              <span className={s.barValue} style={{ bottom: `${pct}%` }}>
                {b.value}
              </span>
            </span>
            <span className={s.barLabel}>{b.label}</span>
          </li>
        );
      })}
    </ol>
  );
}

/** Icon links in a 2-column grid (Quick actions). */
export function QuickLinks({ items }: { items: { label: string; icon: IconName; to: string }[] }) {
  return (
    <ul className={s.quick}>
      {items.map((q) => (
        <li key={q.label}>
          <Link to={q.to} className={s.quickLink}>
            <Icon name={q.icon} size={16} />
            {q.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** One large figure with a quiet label (SGPA range). */
export function BigFigure({ value, label }: { value: string; label: string }) {
  return (
    <p className={s.big}>
      <span className={s.bigValue}>{value}</span>
      <span className={s.bigLabel}>{label}</span>
    </p>
  );
}
