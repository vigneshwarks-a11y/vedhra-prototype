# Admin action kit

One place for "do something about it" on admin screens: notify, request, assign, approve, escalate, schedule, update, follow up.

## Pieces

| File | What it is |
| --- | --- |
| `actionCatalogue.ts` | The eight action types (verbs, icon, outcome, KAI draft, audit text), channels (Email, In-app or both), `defineAction()`, `forRecipients()` |
| `approval.ts` | `approvalFor(role, { impactLakh, recipients })`: needs approval above the role limit or over 500 recipients. Admin goes to the Chairman, dept head to the Registrar, super admin never |
| `ActionPanel.tsx` | The inline panel: who, channel, KAI draft, when. Owner and due date for assign and request, Approve or Reject for approve, field and new value for update |
| `ActionBar.tsx` | Bulk bar for a table: "N selected", primary verb, More menu, Clear. Panel opens under the bar |
| `RowActions.tsx` | Eye, pencil and kebab per row; `RowActionPanel` renders the panel as a row below it |
| `useActionHost.tsx` | Toast with Undo plus audit writing, for screens without a queue |
| `auditStore.ts` | Session store of Send, Approve, Reject, Undo, Mark done and Auto-closed entries. The Audit log page shows them at the top |
| `../intel/actions.tsx` | `useActionQueue` and `ActionQueueCard`: the To do / Sent / Done queue used by the intelligence pages |

## Add actions to a table

```tsx
import { defineAction, forRecipients } from '@/screens/admin/kit/actionCatalogue';
import { ActionBar } from '@/screens/admin/kit/ActionBar';
import { RowActions, RowActionPanel, useRowActions } from '@/screens/admin/kit/RowActions';
import { useActionHost } from '@/screens/admin/kit/useActionHost';

// 1. Define once, outside the component. The title is the button label.
const NOTIFY = defineAction({ id: 'stu-notify', type: 'notify', title: 'Notify students', audience: 'students', col: 'Roll no.' });
const actionsFor = (rows: Student[]) => [forRecipients(NOTIFY, rows.map((r, i) => ({ id: i, name: r.name, prog: r.programme, val: r.roll, last: '' })))];

// 2. In the screen
const host = useActionHost(); // toast with Undo + audit
const ctl = useRowActions(host);
<ActionBar count={picked.length} actions={actionsFor(picked)} onClear={clear} host={host} />
// in each row's last cell, then right after the <tr>:
<RowActions rowId={r.id} label={r.name} ctl={ctl} onView={...} onEdit={...} actions={actionsFor([r])} />
<RowActionPanel rowId={r.id} colSpan={9} ctl={ctl} />
// once at the end of the screen
{host.toast}
```

Approval is automatic: the panel checks `approvalFor` and switches the button to "Send for approval to ...". Pass `impactCr` in `defineAction` when money is involved.

For a queue (To do / Sent / Done), build `ActionItem`s with `defineAction` and give them to `useActionQueue`, then render `ActionQueueCard`.
