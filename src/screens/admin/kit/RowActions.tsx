import { useState } from 'react';
import { Icon } from '@/components/Icon';
import { useAdminRole } from '@/screens/admin/adminRole';
import { CATALOGUE, typeOf, type ActionItem } from './actionCatalogue';
import { ActionPanel } from './ActionPanel';
import type { ActionHost } from './useActionHost';
import k from './kit.module.css';

/** One open panel per table: which row, which action */
export function useRowActions(host: ActionHost) {
  const [open, setOpen] = useState<{ rowId: string | number; item: ActionItem } | null>(null);
  return { open, setOpen, close: () => setOpen(null), host };
}
export type RowActionsCtl = ReturnType<typeof useRowActions>;

/**
 * Per-row eye, pencil and kebab of verbs. Put it in the last cell; pass actions already aimed at this row.
 * Render <RowActionPanel> right after the row's <tr>.
 */
export function RowActions({
  rowId,
  label,
  actions,
  ctl,
  onView,
  onEdit,
  up,
}: {
  rowId: string | number;
  label: string;
  actions: ActionItem[];
  ctl: RowActionsCtl;
  onView?: () => void;
  onEdit?: () => void;
  up?: boolean;
}) {
  const [menu, setMenu] = useState(false);
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();
  return (
    <span className={k.rowActs} onClick={stop} onKeyDown={stop}>
      {onView && (
        <button type="button" className={k.iconBtn} aria-label={`View ${label}`} title="View" onClick={onView}>
          <Icon name="eye" size={16} />
        </button>
      )}
      {onEdit && (
        <button type="button" className={k.iconBtn} aria-label={`Edit ${label}`} title="Edit" onClick={onEdit}>
          <Icon name="edit" size={16} />
        </button>
      )}
      {actions.length > 0 && (
        <>
          <button type="button" className={k.iconBtn} aria-label={`More actions for ${label}`} aria-expanded={menu} title="More" onClick={() => setMenu(!menu)} onBlur={() => setTimeout(() => setMenu(false), 150)}>
            <Icon name="more" size={16} />
          </button>
          {menu && (
            <span className={`${k.menu} ${up ? k.menuUp : ''}`} role="menu">
              {actions.map((x) => (
                <button
                  key={x.key}
                  type="button"
                  role="menuitem"
                  className={k.menuItem}
                  onMouseDown={() => {
                    ctl.setOpen({ rowId, item: x });
                    setMenu(false);
                  }}
                >
                  <Icon name={CATALOGUE[typeOf(x) ?? 'notify'].icon} size={16} /> {x.item}
                </button>
              ))}
            </span>
          )}
        </>
      )}
      {actions.length === 0 && <span className={k.iconBtn} aria-hidden="true" style={{ visibility: 'hidden' }} />}
    </span>
  );
}

/** The inline panel under a row, as a table row */
export function RowActionPanel({ rowId, colSpan, ctl, onSent }: { rowId: string | number; colSpan: number; ctl: RowActionsCtl; onSent?: (it: ActionItem) => void }) {
  const role = useAdminRole();
  const o = ctl.open;
  if (!o || o.rowId !== rowId) return null;
  return (
    <tr className={k.panelRow}>
      <td colSpan={colSpan}>
        <ActionPanel
          key={o.item.key}
          item={o.item}
          role={role}
          onCancel={ctl.close}
          onSend={(r) => {
            ctl.host.report(o.item, r);
            ctl.close();
            onSent?.(o.item);
          }}
        />
      </td>
    </tr>
  );
}
