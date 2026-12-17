import s from './cards.module.css';
import type { Person } from '@/screens/student/campus/campusStore';

export const cx = (...v: (string | false | undefined)[]) => v.filter(Boolean).join(' ');
const MARK: Record<Person['status'], string> = { me: '', accepted: '✓', pending: '…', declined: '✕' };

/** Card frame used by every KAI card: title, meta line, optional badge, body, actions row. */
export function Shell({ title, meta, badge, children, actions }: { title: string; meta?: string; badge?: React.ReactNode; children?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className={s.card}>
      <div className={s.cardHead}>
        <span className={s.cardTitle}>
          <span className="label-md text-primary">{title}</span>
          {meta && <span className="body-xs text-secondary">{meta}</span>}
        </span>
        {badge}
      </div>
      {children}
      {actions && <div className={s.cardActions}>{actions}</div>}
    </div>
  );
}

/** A person in a booking, game or team, with their reply state. */
export function PersonChip({ p, onRemove }: { p: Person; onRemove?: () => void }) {
  return (
    <span className={cx('label-sm', s.person, s[`person_${p.status}`])} title={p.status === 'me' ? 'You' : p.status}>
      {p.name}
      {MARK[p.status] && <span aria-label={p.status}> {MARK[p.status]}</span>}
      {onRemove && (
        <button type="button" className={s.personX} aria-label={`Remove ${p.name}`} onClick={onRemove}>
          ×
        </button>
      )}
    </span>
  );
}
