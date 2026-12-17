import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { useAdminRole } from '@/screens/admin/adminRole';
import { CATALOGUE, typeOf, type ActionItem } from './actionCatalogue';
import { ActionPanel } from './ActionPanel';
import type { ActionHost } from './useActionHost';
import k from './kit.module.css';

/**
 * Bulk bar for a table. Pass actions already aimed at the selected rows (see forRecipients).
 * The first is the primary verb; the rest sit under More. Opening one shows the panel inline under the bar.
 */
export function ActionBar({ count, actions, onClear, host, onSent }: { count: number; actions: ActionItem[]; onClear: () => void; host: ActionHost; onSent?: (it: ActionItem) => void }) {
  const role = useAdminRole();
  const [open, setOpen] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  if (count === 0 || actions.length === 0) return null;
  const [first, ...rest] = actions;
  const active = actions.find((x) => x.key === open);
  const iconOf = (it: ActionItem) => CATALOGUE[typeOf(it) ?? 'notify'].icon;
  return (
    <>
      <div className={k.bar} role="toolbar" aria-label="Bulk actions">
        <span className={`label-md ${k.sel}`}>{count} selected</span>
        <Button size="sm" icon={iconOf(first)} onClick={() => setOpen(open === first.key ? null : first.key)}>
          {first.item}
        </Button>
        {rest.length > 0 && (
          <span className={k.menuWrap}>
            <Button size="sm" aria-expanded={menu} onClick={() => setMenu(!menu)} onBlur={() => setTimeout(() => setMenu(false), 150)}>
              More <Icon name="chevron-down" size={14} />
            </Button>
            {menu && (
              <span className={k.menu} role="menu">
                {rest.map((x) => (
                  <button
                    key={x.key}
                    type="button"
                    role="menuitem"
                    className={k.menuItem}
                    onMouseDown={() => {
                      setOpen(x.key);
                      setMenu(false);
                    }}
                  >
                    <Icon name={iconOf(x)} size={16} /> {x.item}
                  </button>
                ))}
              </span>
            )}
          </span>
        )}
        <Button size="sm" onClick={() => (setOpen(null), onClear())}>
          Clear
        </Button>
      </div>
      {active && (
        <div className={k.panelWrap}>
          <ActionPanel
            key={`${active.key}-${count}`}
            item={active}
            role={role}
            onCancel={() => setOpen(null)}
            onSend={(r) => {
              host.report(active, r);
              setOpen(null);
              onSent?.(active);
              onClear();
            }}
          />
        </div>
      )}
    </>
  );
}
