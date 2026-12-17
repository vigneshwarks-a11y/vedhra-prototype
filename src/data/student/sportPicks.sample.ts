/**
 * SAMPLE DATA · “Picked for you” on Sports. KAI picks this week's games from Arjun's sports clubs, friends and free
 * time, and says why in one line. Today: Wed 2 Dec 2026. Ids match sportSessions in campus.sample.ts.
 */
import type { EventPick } from './eventPicks.sample';

export const sportPicks: EventPick[] = [
  { id: 'bb-scrim', kind: 'club', title: 'Basketball scrimmage', when: 'Thu 3 Dec · 18:00 · Court 2, sports complex', why: 'From your Sports & Wellness Club, and you’re free after 17:00', going: 9 },
  { id: '5k', kind: 'popular', title: 'Sunset 5K and smoothie social', when: 'Sat 5 Dec · 17:00 · Main gate', why: '52 going, and one more run earns your 5K certificate', going: 52 },
  { id: 'football', kind: 'friends', title: 'Five-a-side pickup', when: 'Sat 5 Dec · 07:00 · Sports ground', why: 'Aditya P started it and 2 spots are still open', going: 8 },
];
