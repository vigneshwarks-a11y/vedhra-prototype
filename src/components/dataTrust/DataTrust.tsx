import { useMemo } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { logAudit } from '@/store/audit';
import { adminRoleNow } from '@/screens/admin/adminRole';
import s from './dataTrust.module.css';

/**
 * Data trust kit (Rubina R-4.8 / R-4.9): every data view says where its numbers come from and when they were
 * last updated, and has loading, error and empty states. Shared by Today, Priorities, Explore, Rankings,
 * Following and History.
 */

/** "Source · Updated 08:02", with a stale or missing flag. */
export function DataSource({ source, updated, stale, missing }: { source: string; updated: string; stale?: boolean; missing?: boolean }) {
  return (
    <span className={s.source} data-trust={missing ? 'missing' : stale ? 'stale' : 'fresh'}>
      <span className={`${s.dot} ${missing ? s.dotMissing : stale ? s.dotStale : ''}`} aria-hidden />
      <span>Source: {source}</span>
      <span aria-hidden>·</span>
      <span>Updated {updated}</span>
      {missing ? (
        <span className={`${s.flag} ${s.flagMissing}`}>· Data missing</span>
      ) : stale ? (
        <span className={`${s.flag} ${s.flagStale}`}>· Stale</span>
      ) : null}
    </span>
  );
}

/** A widget that could not load: the reason and a retry. */
export function WidgetError({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className={s.error} role="alert">
      <span className={s.errorIcon}>
        <Icon name="alert" size={20} />
      </span>
      <span className={s.errorText}>{message}</span>
      <Button variant="secondary" size="sm" icon="refresh" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}

/** Loading placeholder lines. */
export function Skeleton({ lines = 3 }: { lines?: number }) {
  return (
    <div className={s.skeleton} aria-busy="true" aria-label="Loading">
      {Array.from({ length: Math.max(1, lines) }, (_, i) => (
        <span key={i} className={s.line} />
      ))}
    </div>
  );
}

/** Nothing to show yet: a short title and an optional hint on what to do. */
export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className={s.empty}>
      <p className={s.emptyTitle}>{title}</p>
      {hint && <p className={s.emptyHint}>{hint}</p>}
    </div>
  );
}

/** Audit trail for Today / Explore / Following actions. Writes to the admin Audit log (src/store/audit.ts). */
export function useAudit(area = 'Today'): { log: (action: string, detail?: string) => void } {
  return useMemo(
    () => ({
      log: (action: string, detail?: string) => {
        const who = adminRoleNow();
        logAudit({ by: who.name, area, action, record: action, detail });
      },
    }),
    [area],
  );
}
