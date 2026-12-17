import type { ReactNode } from 'react';
import { PageHeader } from '@/components/controls';

export type HostelTab = 'home' | 'gate' | 'requests' | 'notices';

const TITLES: Record<HostelTab, { title: string; info: string }> = {
  home: { title: 'My Hostel', info: 'Your allotment, room, hostel fee and the documents the hostel office holds for you.' },
  gate: { title: 'Gate Pass', info: 'Passes to leave campus. Night outs and home leave need your guardian’s OK before the warden approves.' },
  requests: { title: 'Your Requests', info: 'Room changes, maintenance and mess requests you raised with the hostel office.' },
  notices: { title: 'Fines and notices', info: 'Incidents and fines recorded against you, and every message from the hostel.' },
};

/** Ken42 Hostel module header: one title per tab, no tab strip (the sidebar lists each page). */
export function HostelTabs({ tab, actions }: { tab: HostelTab; actions?: ReactNode }) {
  const t = TITLES[tab];
  return (
    <>
      <PageHeader title={t.title} subtitle={t.info} icon={tab === 'notices' ? 'bell' : 'building'} actions={actions} />
    </>
  );
}
