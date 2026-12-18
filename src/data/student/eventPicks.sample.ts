/**
 * SAMPLE DATA · “Picked for you” on Events. KAI picks this week's events from Arjun's clubs, friends and free time,
 * and says why in one line. Today: Wed 2 Dec 2026. Matches weekEvents in campus.sample.ts.
 */
export type PickKind = 'club' | 'popular' | 'friends';
export type EventPick = { id: string; kind: PickKind; title: string; when: string; why: string; going: number };

export const PICK_LABEL: Record<PickKind, string> = { club: 'Your club', popular: 'Popular', friends: 'Friends going' };

export const eventPicks: EventPick[] = [
  { id: 'ai', kind: 'club', title: 'Build with AI: from prompt to prototype', when: 'Today · 18:00 · Tech Lab 3', why: 'From your Coding & Robotics Club, and you’re free after 17:00', going: 64 },
  { id: 'kz', kind: 'popular', title: 'Kenzaa 2026: Tech Fest', when: 'Sat 5 Dec · 10:00 · Central Lawn', why: '480 going, including 9 of your classmates', going: 480 },
  { id: 'sj', kind: 'friends', title: 'Late-night study jam', when: 'Fri 4 Dec · 20:00 · Library level 2', why: 'Meera S is hosting and Rohan M is going; end-sems start Wed 27 Jan', going: 14 },
];
