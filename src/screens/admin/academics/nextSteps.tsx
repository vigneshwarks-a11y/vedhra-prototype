import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/controls';
import { Card } from '@/components/composites';
import { useAdminRole } from '@/screens/admin/adminRole';
import { CATALOGUE, typeOf, type ActionItem } from '@/screens/admin/kit/actionCatalogue';
import { ActionPanel, type SendResult } from '@/screens/admin/kit/ActionPanel';
import type { ActionHost } from '@/screens/admin/kit/useActionHost';
import n from './nextSteps.module.css';

/**
 * Local wrapper around the kit: wraps a host so a screen can change its own state when an action is sent.
 * Skipped when the send went for approval or was rejected. Return an undo to have the toast's Undo reverse it.
 */
export function withEffects(host: ActionHost, apply: (it: ActionItem, r: SendResult) => (() => void) | void): ActionHost {
  return { toast: host.toast, report: (it, r, onUndo) => host.report(it, r, r.approval || r.decision === 'reject' ? onUndo : (apply(it, r) ?? onUndo)) };
}

/** "Next steps" for one record: each action is a row; Open shows the kit panel inline under it */
export function NextSteps({ actions, host, hint }: { actions: ActionItem[]; host: ActionHost; hint?: string }) {
  const role = useAdminRole();
  const [open, setOpen] = useState<string | null>(null);
  const [done, setDone] = useState<Set<string>>(new Set());
  if (!actions.length) return null;
  return (
    <Card className={n.card}>
      <div className={n.head}>
        <h2 className="heading-md text-primary">Next steps</h2>
        {hint && <InfoTip label="About next steps">{hint}</InfoTip>}
      </div>
      <div>
        {actions.map((x) => {
          const isOpen = open === x.key;
          return (
            <div key={x.key}>
              <div className={n.row}>
                <span className={n.tile}>
                  <Icon name={CATALOGUE[typeOf(x) ?? 'notify'].icon} size={16} />
                </span>
                <span className={n.main}>
                  <span className={n.title}>{x.item}</span>
                  <span className={n.meta}>{x.people?.length === 1 ? x.people[0].name : x.segment}</span>
                </span>
                {done.has(x.key) ? (
                  <span className={n.done}>
                    <Icon name="check" size={16} /> Done
                  </span>
                ) : (
                  <Button size="sm" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : x.key)}>
                    {isOpen ? 'Close' : 'Open'}
                  </Button>
                )}
              </div>
              {isOpen && (
                <div className={n.panel}>
                  <ActionPanel
                    key={x.key}
                    item={x}
                    role={role}
                    onCancel={() => setOpen(null)}
                    onSend={(r) => {
                      host.report(x, r);
                      setOpen(null);
                      setDone((c) => new Set(c).add(x.key));
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </Card>
  );
}
