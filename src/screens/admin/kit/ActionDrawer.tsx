import { useState, type ReactNode } from 'react';
import { SidePanel, Toast } from '@/components/controls';
import { useAdminRole } from '@/screens/admin/adminRole';
import { ActionPanel } from './ActionPanel';
import { recordSend } from './useActionHost';
import type { ActionItem } from './actionCatalogue';

/**
 * One place to do an action from any button: opens a side panel with who it goes to, KAI's draft and Send.
 * `done[key]` holds the confirmation once sent, so the button that opened it can show “Sent”.
 */
export function useActionDrawer() {
  const role = useAdminRole();
  const [item, setItem] = useState<ActionItem | null>(null);
  const [done, setDone] = useState<Record<string, string>>({});
  const [toast, setToast] = useState<string | null>(null);
  const close = () => setItem(null);
  const open = (it: ActionItem | null) => it && setItem(it);
  const node: ReactNode = (
    <>
      <SidePanel open={!!item} onClose={close} title={item?.item ?? ''}>
        {item && (
          <ActionPanel
            key={item.key}
            item={item}
            role={role}
            onSend={(r) => {
              recordSend(role, item, r);
              setDone((d) => ({ ...d, [item.key]: r.toast }));
              setToast(r.toast);
              close();
            }}
            onCancel={close}
          />
        )}
      </SidePanel>
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </>
  );
  return { open, node, done };
}
export type ActionDrawer = ReturnType<typeof useActionDrawer>;
