/**
 * SAMPLE DATA · Real interview room and KAI debrief (Placements › Interviews).
 *
 * How it maps to production (from research, Dec 2026):
 * - meet.google.com can't be shown inside another site (Google blocks framing). The supported ways in are the
 *   Google Meet Add-ons SDK (Vedhra's panel inside Meet) and the Meet REST API, which returns the meeting
 *   transcript after the call (conferenceRecords.transcripts; entries are kept for 30 days).
 * - Transcripts are only kept when the interviewer agrees. KAI never helps during the call: campus placement
 *   policies treat live AI help as an unauthorised aid (e.g. disqualification and a ban from the cycle).
 * - The debrief is private to the student. It is never sent to the recruiter or the placement office.
 *
 * Persona Arjun R · Goldman Sachs Technical interview 1 · Mon 7 Dec 2026 (prototype lets you join any time).
 */
export type TLine = { at: string; who: 'them' | 'me'; text: string };
export type RubricRow = { skill: string; score: number; evidence: string; at: string; tip: string };
export type AskedQ = { q: string; at: string; yourGist: string; strong: string; add?: string; better?: string };
export type RoomInfo = {
  ivId: string;
  company: string;
  round: string;
  interviewer: { name: string; role: string; initials: string };
  meetCode: string;
  minutes: number;
  transcript: TLine[];
  summary: string[];
  rubric: RubricRow[];
  asked: AskedQ[];
  told: string[];
  talk: { youPct: number; avgAnswer: string; fillers: number; questionsYouAsked: number };
  thankYou: string;
  nextPrep: { title: string; mins: number }[];
};

const goldman: RoomInfo = {
  ivId: 'iv-gs',
  company: 'Goldman Sachs',
  round: 'Technical interview 1',
  interviewer: { name: 'Neha Kapoor', role: 'Vice President, Engineering', initials: 'NK' },
  meetCode: 'gsx-tchq-one',
  minutes: 42,
  transcript: [
    { at: '00:00', who: 'them', text: 'Hi Arjun, I’m Neha. Thanks for making time. Let’s start with a quick intro: tell me about yourself and one thing you’ve built.' },
    { at: '00:21', who: 'me', text: 'Hi, I’m Arjun, a third-year CSE student. I built a campus payments app with three friends. Students use it to split mess and canteen bills over UPI, and about 320 students use it now.' },
    { at: '01:40', who: 'them', text: 'Nice. Let’s do a problem. Given an array of stock prices by day, find the maximum profit from one buy and one sell.' },
    { at: '02:05', who: 'me', text: 'Um, so I could try every pair, that’s O(n squared). Better is one pass: keep the lowest price so far and the best profit so far, update both as I go. That’s O(n) time and O(1) space.' },
    { at: '06:30', who: 'them', text: 'Good. What if you could make up to two transactions?' },
    { at: '06:52', who: 'me', text: 'Hmm, I’d split the array at every day and take the best on the left plus the best on the right. I think that’s O(n squared)… maybe there’s a DP but I’m not sure.' },
    { at: '11:10', who: 'them', text: 'You can do it in one pass with four running values, but fine. Let’s talk about your payments app. How do you make sure a payment isn’t recorded twice?' },
    { at: '11:31', who: 'me', text: 'We had that bug, actually. When the network dropped, the app retried and created duplicate entries. I added an idempotency key per payment request and a unique constraint in PostgreSQL, so a retry just returns the first result.' },
    { at: '15:02', who: 'them', text: 'That’s the right instinct. How would you scale it if every hostel in the city used it?' },
    { at: '15:20', who: 'me', text: 'Basically I’d add more servers behind a load balancer and maybe cache balances… like in Redis. I haven’t worked with queues yet.' },
    { at: '21:45', who: 'them', text: 'Okay. Last one: explain how a HashMap works in Java.' },
    { at: '22:00', who: 'me', text: 'It hashes the key to a bucket. Collisions go into a linked list, and since Java 8 a tree when a bucket gets big. When the load factor passes 0.75 it doubles and rehashes.' },
    { at: '38:10', who: 'them', text: 'Great. Do you have any questions for me?' },
    { at: '38:15', who: 'me', text: 'What does a new analyst work on in the first three months on your team?' },
    { at: '40:30', who: 'them', text: 'Mostly internal trading tools. You’ll hear from the placement office within 5 working days. If you move ahead, Tech 2 is mostly system design.' },
  ],
  summary: [
    'A 42-minute technical round: one coding problem with a follow-up, a deep-dive on your payments app, and one Java question.',
    'Strong on the single-transaction problem, the duplicate-payment fix and HashMap internals.',
    'The two-transaction follow-up and the scaling question were the weak spots; Neha gave you the hint for the first.',
    'You asked one good question at the end.',
  ],
  rubric: [
    { skill: 'Problem solving', score: 4, evidence: '“keep the lowest price so far and the best profit so far… O(n) time and O(1) space”', at: '02:05', tip: 'Say the brute force in one line, then go straight to the better idea, as you did here.' },
    { skill: 'Technical depth', score: 4, evidence: '“an idempotency key per payment request and a unique constraint in PostgreSQL”', at: '11:31', tip: 'Name the trade-off too: what happens if the key store is down?' },
    { skill: 'Design and scale', score: 2, evidence: '“more servers behind a load balancer and maybe cache balances… I haven’t worked with queues yet”', at: '15:20', tip: 'Learn a 4-part answer: stateless app servers, a primary database with read replicas, a queue for settlements, caching with care for balances.' },
    { skill: 'Communication', score: 3, evidence: '7 filler words, mostly “um”, “basically” and “like”; you went quiet for about 2 minutes at 06:52', at: '06:52', tip: 'When stuck, think out loud: “I know the one-trade answer; for two trades I’d track…”.' },
    { skill: 'Curiosity', score: 4, evidence: '“What does a new analyst work on in the first three months?”', at: '38:15', tip: 'Have two questions ready, one about the team and one about how they measure success.' },
  ],
  asked: [
    { q: 'Tell me about yourself and one thing you’ve built.', at: '00:00', yourGist: 'CSE third year; campus payments app with 320 users.', strong: 'Short, with a real number.', add: 'One line on your role in the team.' },
    { q: 'Best time to buy and sell a stock (one transaction).', at: '01:40', yourGist: 'Brute force, then one pass with running minimum and best profit.', strong: 'Optimal answer with the right complexity.' },
    { q: 'Follow-up: at most two transactions.', at: '06:30', yourGist: 'Split at every day, O(n²); unsure about DP.', strong: 'A correct, if slow, idea.', add: 'The one-pass version with four values: first buy, first sell, second buy, second sell.', better: 'Track buy1 = max(buy1, −p), sell1 = max(sell1, buy1 + p), buy2 = max(buy2, sell1 − p), sell2 = max(sell2, buy2 + p). O(n) time, O(1) space.' },
    { q: 'How do you stop a payment being recorded twice?', at: '11:10', yourGist: 'Idempotency key plus a unique constraint; came from a real bug.', strong: 'Best answer of the round: a real story with a real fix.' },
    { q: 'How would you scale the app city-wide?', at: '15:02', yourGist: 'More servers, a load balancer, maybe Redis.', strong: 'Started in the right place.', add: 'Database scaling, a queue for settlements, and why caching balances is risky.', better: 'Stateless app servers behind a load balancer → primary PostgreSQL with read replicas → a queue (e.g. Kafka) for settlement jobs → cache only read-heavy data, never the source of truth for balances.' },
    { q: 'How does a HashMap work in Java?', at: '21:45', yourGist: 'Hashing, buckets, list then tree, resize at 0.75.', strong: 'Complete, including the Java 8 detail.' },
  ],
  told: ['Results within 5 working days, through the placement office.', 'If you move ahead, Tech 2 is mostly system design.', 'New analysts mostly work on internal trading tools.'],
  talk: { youPct: 46, avgAnswer: '1 min 40 s', fillers: 7, questionsYouAsked: 1 },
  thankYou:
    'Dear Ms. Kapoor,\nThank you for the technical interview today. I enjoyed the stock-trading problem and our discussion about duplicate payments in my campus app. I’d be glad to continue in the process.\nRegards,\nArjun R · B.Tech CSE, Semester 6',
  nextPrep: [
    { title: 'System design basics: scale a payments app (read replicas, queues, caching)', mins: 60 },
    { title: 'DP practice: stock problems II, III and IV', mins: 45 },
    { title: 'Think-aloud drill: 3 problems, talking through every step', mins: 30 },
  ],
};

export const roomFor = (ivId: string): RoomInfo | undefined => (ivId === 'iv-gs' ? goldman : undefined);
