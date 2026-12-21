/** SAMPLE DATA · class swap requests (Ken42 · Workplace › Approvals › Class swaps). */
export type SwapState = 'waiting' | 'sent' | 'accepted' | 'declined';
export type Swap = { id: string; who: string; theirs: string; yours: string; reason: string; state: SwapState };
export const SWAP_SEED: Swap[] = [
  { id: 'sw1', who: 'Dr. Arvind Rao', theirs: 'PSY-210 · Thu 3 Dec, 11:00', yours: 'PSY-301 · Fri 4 Dec, 11:00', reason: 'External exam duty on Friday', state: 'waiting' },
  { id: 'sw2', who: 'Prof. Neha Kulkarni', theirs: 'PSY-402 · Mon 7 Dec, 14:00', yours: 'PSY-512 · Tue 8 Dec, 14:00', reason: 'Conference travel, back Monday night', state: 'waiting' },
  { id: 'sw3', who: 'Dr. Sameer Joshi', theirs: 'PSY-305L · Wed 27 Jan, 10:00', yours: 'PSY-503 · Thu 28 Jan, 10:00', reason: 'Your request: end-sem invigilation', state: 'sent' },
  { id: 'sw4', who: 'Dr. Arvind Rao', theirs: 'PSY-210 · Mon 23 Nov, 11:00', yours: 'PSY-301 · Tue 24 Nov, 11:00', reason: 'Lab maintenance', state: 'accepted' },
];
