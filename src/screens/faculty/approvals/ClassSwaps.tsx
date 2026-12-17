import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { EmptyState, InfoTip, Tabs, Toast } from '@/components/controls';
import { ApprovalsHeader } from './ApprovalsChrome';
import { Badge } from '@/components/primitives';
import t from '@/components/table.module.css';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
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
  const [kaiOpen, setKaiOpen] = useState(false);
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
          <Button variant="ai" onClick={() => setKaiOpen(true)}>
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
      {/* Find a swap with KAI: a pop-up over this page. KAI checks free colleagues, drafts the request, you confirm. */}
      <KaiTaskPanel
        open={kaiOpen}
        onClose={() => setKaiOpen(false)}
        context="Class swaps · uses the department timetable and colleagues' free slots"
        command="Find a colleague who can swap my PSY-301 class on Fri 4 Dec"
        steps={[
          { text: 'Your class: PSY-301 · Fri 4 Dec, 11:00 · Room 204' },
          { text: '4 colleagues who teach this cohort are free at 11:00 on Friday' },
          { text: 'Dr. Arvind Rao owes you a swap (you took his PSY-210 on 24 Nov)' },
          { text: 'Prof. Neha Kulkarni is travelling that week', warn: true },
        ]}
        resultTitle="Swap request to Dr. Arvind Rao"
        rows={[
          { label: 'You give', value: 'PSY-301 · Fri 4 Dec, 11:00' },
          { label: 'You take', value: 'PSY-210 · Thu 3 Dec, 11:00' },
          { label: 'Message', value: 'Could we swap my Friday 11:00 PSY-301 with your Thursday 11:00 PSY-210? I have external exam duty on Friday.' },
        ]}
        confirmLabel="Send swap request"
        confirmIcon="send"
        onConfirm={() => {
          const before = swaps;
          setSwaps((list) => [{ id: `sw${list.length + 1}`, who: 'Dr. Arvind Rao', theirs: 'PSY-210 · Thu 3 Dec, 11:00', yours: 'PSY-301 · Fri 4 Dec, 11:00', reason: 'Your request: external exam duty', state: 'sent' }, ...list]);
          setKaiOpen(false);
          setF('sent');
          setToast({ message: 'Swap request sent to Dr. Arvind Rao', undo: before });
        }}
        footnote="KAI sends the request only after you confirm. Your HOD sees the swap once it's accepted."
      />
      {toast && <Toast tone="success" message={toast.message} onClose={closeToast} action={{ label: 'Undo', onClick: () => (setSwaps(toast.undo), setToast(null)) }} />}
    </div>
  );
}
