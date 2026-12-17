/**
 * SAMPLE DATA · AI mock interview (Placements). Question banks by company and round, each with the points a good
 * answer covers (from past rounds and the placement office's notes). KAI scores what the student types against
 * these points: it's practice feedback, not a prediction of the real result. Persona Arjun R; today Wed 2 Dec 2026.
 */
export type MockQ = { q: string; points: { label: string; re: RegExp }[]; behavioural?: boolean };
export type MockCompany = { id: string; label: string; hint: string; round: 'technical' | 'hr'; when?: string };

export const mockCompanies: MockCompany[] = [
  { id: 'goldman', label: 'Goldman Sachs · Technical 1', hint: 'Your slot is still to book (by Sat 5 Dec)', round: 'technical', when: 'Tech 1' },
  { id: 'razorpay', label: 'Razorpay · Technical round', hint: 'After your OA on Thu 3 Dec', round: 'technical' },
  { id: 'flipkart', label: 'Flipkart · Backend SDE', hint: 'Applied · shortlist expected next week', round: 'technical' },
  { id: 'any', label: 'Any company · HR round', hint: 'Tell me about yourself, why us, strengths', round: 'hr' },
];

const TECH: MockQ[] = [
  {
    q: 'How does a hash map handle collisions, and what happens when it gets too full?',
    points: [
      { label: 'chaining or open addressing', re: /chain|linked list|open address|probing|bucket/ },
      { label: 'load factor', re: /load factor|too full|threshold/ },
      { label: 'resizing and rehashing', re: /resiz|rehash|double|grow/ },
      { label: 'average O(1), worst O(n)', re: /o\(1\)|constant|o\(n\)|worst/ },
    ],
  },
  {
    q: 'Find the first non-repeating character in a string. Walk me through your approach and its complexity.',
    points: [
      { label: 'count with a hash map or array', re: /hash|map|count|frequency|array of 26|dictionary/ },
      { label: 'second pass in order', re: /second pass|again|loop again|two pass|first one with count 1/ },
      { label: 'O(n) time', re: /o\(n\)|linear/ },
      { label: 'space it uses', re: /space|o\(1\)|o\(k\)|memory/ },
    ],
  },
  {
    q: 'Design the tables and an API for splitting a bill among a group of students.',
    points: [
      { label: 'users, groups and expenses', re: /user|member|group|expense|bill/ },
      { label: 'who owes whom (shares)', re: /share|split|owe|balance/ },
      { label: 'settling up', re: /settle|payment|pay back|upi/ },
      { label: 'safe retries (idempotency or transactions)', re: /idempot|transaction|retry|duplicate|atomic/ },
    ],
  },
  {
    q: 'What happens when you type a URL in the browser and press Enter?',
    points: [
      { label: 'DNS lookup', re: /dns|domain|ip address/ },
      { label: 'TCP and TLS connection', re: /tcp|tls|ssl|handshake|https/ },
      { label: 'HTTP request and response', re: /http|request|response|get/ },
      { label: 'rendering the page', re: /render|html|dom|css|javascript/ },
    ],
  },
  {
    q: 'Tell me about a hard bug in your campus payments app and how you fixed it.',
    behavioural: true,
    points: [
      { label: 'the situation', re: /when|we had|there was|users|canteen|payment/ },
      { label: 'what you did', re: /i (found|added|wrote|changed|traced|debugged|fixed|checked)|i /i },
      { label: 'the result', re: /fixed|result|after that|reduced|worked|no more/ },
      { label: 'what you learned', re: /learn|now i|next time|lesson/ },
    ],
  },
];

const HR: MockQ[] = [
  {
    q: 'Tell me about yourself.',
    behavioural: true,
    points: [
      { label: 'who you are (CSE, 3rd year)', re: /cse|computer|third|3rd|student|b\.?tech/ },
      { label: 'one project with a result', re: /project|app|built|payments/ },
      { label: 'relevant experience', re: /intern|razorpay|club|robotics/ },
      { label: 'what you want next', re: /want|looking|goal|role|backend/ },
    ],
  },
  {
    q: 'Why do you want to join this company?',
    behavioural: true,
    points: [
      { label: 'something specific about them', re: /product|scale|payments|customers|team|their/ },
      { label: 'how it fits your skills', re: /my|i have|built|experience|skills/ },
      { label: 'what you want to learn', re: /learn|grow|challenge/ },
    ],
  },
  {
    q: 'Describe a time you disagreed with a teammate. What did you do?',
    behavioural: true,
    points: [
      { label: 'the situation', re: /when|project|team|we/ },
      { label: 'how you listened or discussed', re: /listen|discuss|talk|asked|understood/ },
      { label: 'the outcome', re: /decided|agreed|result|in the end|finally/ },
      { label: 'what you learned', re: /learn|now i|next time/ },
    ],
  },
  {
    q: 'What is your biggest weakness?',
    behavioural: true,
    points: [
      { label: 'a real weakness', re: /weak|struggle|not good|tend to/ },
      { label: 'what you’re doing about it', re: /working on|improv|practis|now i|started/ },
      { label: 'a concrete example', re: /for example|last|when|recently/ },
    ],
  },
  {
    q: 'Where do you see yourself in three years?',
    behavioural: true,
    points: [
      { label: 'a direction (role or skill)', re: /engineer|backend|lead|role|skill/ },
      { label: 'link to this company', re: /here|this company|team|grow with/ },
    ],
  },
];

export const questionsFor = (company: string, round: 'technical' | 'hr' | 'mixed', n: number): MockQ[] => {
  const pool = round === 'hr' ? HR : round === 'technical' ? TECH : [TECH[0], HR[0], TECH[2], HR[2], TECH[4]];
  const qs = pool.slice(0, n);
  return company === 'any' ? qs : qs.map((x) => ({ ...x, q: x.q.replace('this company', mockCompanies.find((c) => c.id === company)?.label.split(' · ')[0] ?? 'this company') }));
};
