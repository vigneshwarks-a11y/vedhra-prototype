import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { EmptyState, InfoTip, Tabs, Toast } from '@/components/controls';
import { ApprovalsHeader } from './ApprovalsChrome';
import { Badge } from '@/components/primitives';
import t from '@/components/table.module.css';
import { useKai } from '@/layout/KaiContext';
import s from '@/screens/shared/kenPages.module.css';

import { SWAP_SEED as SEED, type Swap, type SwapState } from '@/data/approvals.sample';
const STATE: Record<SwapState, { label: string; tone: 'warning' | 'info' | 'success' | 'neutral' }> = {
  waiting: { label: 'Waiting for you', tone: 'warning' },
  sent: { label: 'Sent by you', tone: 'info' },
  accepted: { label: 'Accepted', tone: 'success' },
  declined: { label: 'Declined', tone: 'neutral' },
};
type F = 'waiting' | 'sent' | 'done';

/** Class swaps (Ken42 faculty Approvals): swaps colleagues asked for, swaps you asked for, and past decisions. */
export function ClassSwaps() {
  const { ask } = useKai();
  const [swaps, setSwaps] = useState<Swap[]>(SEED);
  const [f, setF] = useState<F>('waiting');
  const [toast, setToast] = useState<{ message: string; undo: Swap[] } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const waiting = swaps.filter((x) => x.state === 'waiting');
  const sent = swaps.filter((x) => x.state === 'sent');
  const done = swaps.filter((x) => x.state === 'accepted' || x.state === 'declined');
  const rows = f === 'waiting' ? waiting : f === 'sent' ? sent : done;
  const decide = (x: Swap, state: 'accepted' | 'declined') => {
    const before = swaps;
    setSwaps((list) => list.map((y) => (y.id === x.id ? { ...y, state } : y)));
    setToast({ message: `${state === 'accepted' ? 'Accepted' : 'Declined'} · ${x.who} will be told`, undo: before });
  };

  return (
    <div className={s.page}>
      <ApprovalsHeader
        view="swaps"
        actions={
          <Button variant="ai" onClick={() => ask('Find a colleague who can swap my PSY-301 class on Fri 4 Dec')}>
            Find a swap with KAI
          </Button>
        }
      />
      <Tabs<F>
        label="Filter swaps"
        value={f}
        onChange={setF}
        items={[
          { id: 'waiting', label: 'Asked of me', count: waiting.length },
          { id: 'sent', label: 'My requests', count: sent.length },
          { id: 'done', label: 'Decided', count: done.length },
        ]}
      />
      {rows.length === 0 ? (
        <EmptyState icon="check" title="Nothing waiting" />
      ) : (
        <div className={`${t.wrap} ${s.tableScroll}`}>
          <table className={t.table}>
            <thead>
              <tr>
                <th scope="col">Colleague</th>
                <th scope="col">Their class</th>
                <th scope="col">Your class</th>
                <th scope="col">Status</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((x) => (
                <tr key={x.id}>
                  <th scope="row" style={{ fontWeight: 'inherit' }}>
                    <span className={s.cellIcon}>
                      <span className="label-md text-primary">{x.who}</span>
                      <InfoTip label="Reason" size={14}>
                        {x.reason}
                      </InfoTip>
                    </span>
                  </th>
                  <td className="tabular">{x.theirs}</td>
                  <td className="tabular">{x.yours}</td>
                  <td>
                    <Badge tone={STATE[x.state].tone}>{STATE[x.state].label}</Badge>
                  </td>
                  <td>
                    <div className={s.rowActions}>
                      {x.state === 'waiting' && (
                        <>
                          <Button size="sm" onClick={() => decide(x, 'declined')}>
                            Decline
                          </Button>
                          <Button size="sm" variant="primary" icon="check" onClick={() => decide(x, 'accepted')}>
                            Accept
                          </Button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {toast && <Toast tone="success" message={toast.message} onClose={closeToast} action={{ label: 'Undo', onClick: () => (setSwaps(toast.undo), setToast(null)) }} />}
    </div>
  );
}
