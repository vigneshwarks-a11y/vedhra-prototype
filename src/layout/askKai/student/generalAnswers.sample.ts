/**
 * SAMPLE DATA · Student KAI answer layer (spec §5): course material first, then campus FAQ and general knowledge,
 * each labelled. “From your DBMS notes (Unit 3, p. 14)” is kept apart from “General answer, not from your records”.
 */
import type { Topic } from '@/screens/student/campus/campusStore';

export type GeneralAnswer = {
  id: string;
  topic: Topic;
  examples: string[];
  /** Labelled parts: a course-material part (if any) and a general part */
  parts: { label: string; text: string }[];
  /** Source line under the answer */
  source: string;
  chips?: string[];
};

const GENERAL = 'General answer, not from your records';

export const GENERAL_ANSWERS: GeneralAnswer[] = [
  /* Concepts, from the student’s own course material first */
  {
    id: 'normalization',
    topic: 'academics',
    examples: ['explain normalization', 'what is normalisation', 'what is 3nf', 'normal forms dbms', 'bcnf vs 3nf'],
    parts: [
      { label: 'From your DBMS notes (Unit 3, p. 14)', text: 'Normalization splits a table so each fact is stored once. 1NF: atomic values. 2NF: no partial dependency on part of a key. 3NF: no transitive dependency, so non-key columns depend only on the key. BCNF: every determinant is a candidate key.' },
      { label: GENERAL, text: 'A quick check for 3NF: for every rule A → B, either A is a key or B is part of a key. If “Pincode → City” holds in a Students table, move City to a Pincodes table.' },
    ],
    source: 'CS-603 lecture notes · Unit 3 · and a general explanation',
    chips: ['Give me 5 practice questions on normalization', 'Is BCNF on the end-sem?'],
  },
  {
    id: 'process-thread',
    topic: 'academics',
    examples: ['difference between process and thread', 'process vs thread', 'what is a thread', 'what is a process'],
    parts: [
      { label: 'From your OS notes (Unit 2, p. 8)', text: 'A process has its own address space, files and resources. Threads are units of execution inside a process: they share its memory and files but each has its own stack, registers and program counter.' },
      { label: GENERAL, text: 'Switching between threads is cheaper than between processes, but a bug in one thread can corrupt memory the others use. Browsers often run each tab as a process for that reason.' },
    ],
    source: 'CS-602 lecture notes · Unit 2 · and a general explanation',
    chips: ['Give me 5 practice questions on processes and threads', 'Explain context switching'],
  },
  {
    id: 'recursion',
    topic: 'academics',
    examples: ['explain recursion with an example', 'what is recursion', 'recursion example'],
    parts: [
      { label: 'From your Data Structures notes (Unit 1, p. 22)', text: 'A recursive function solves a problem by calling itself on a smaller input, with a base case that stops it. Tree traversals in Lab 5 are recursive.' },
      { label: GENERAL, text: 'factorial(n) = n × factorial(n − 1), with factorial(0) = 1. Each call waits on the stack until the base case returns, then the answers multiply back up.' },
    ],
    source: 'CS-601 lecture notes · Unit 1 · and a general explanation',
    chips: ['Quiz me on recursion'],
  },
  {
    id: 'tcp-udp',
    topic: 'academics',
    examples: ['difference between tcp and udp', 'tcp vs udp', 'what is udp'],
    parts: [
      { label: 'From your Computer Networks notes (Unit 4, p. 5)', text: 'TCP is connection-oriented and reliable: it numbers bytes, acknowledges them and retransmits losses. UDP sends independent datagrams with no handshake, ordering or retransmission.' },
      { label: GENERAL, text: 'Use TCP when every byte matters (web pages, files), UDP when speed matters more than the odd lost packet (video calls, games, DNS).' },
    ],
    source: 'CS-604 lecture notes · Unit 4 · and a general explanation',
    chips: ['Quiz me on TCP and UDP'],
  },
  /* How-to and writing */
  {
    id: 'ieee',
    topic: 'academics',
    examples: ['how do i cite an ieee paper', 'ieee citation format', 'reference style ieee'],
    parts: [{ label: GENERAL, text: 'IEEE uses numbered references in the order you cite them: [1] A. Author, “Title of paper,” Journal, vol. 3, no. 2, pp. 10–20, 2024. In the text write [1]. Your Software Engineering report template uses IEEE.' }],
    source: GENERAL,
  },
  /* Career */
  {
    id: 'sde-interview',
    topic: 'career',
    examples: ['what does an sde-1 interview look like', 'sde interview rounds', 'software engineer interview process'],
    parts: [{ label: GENERAL, text: 'Usually an online test (2–3 coding problems), 2 technical rounds (data structures, then a project or low-level design), and a hiring-manager or HR round. Seniors say Flipkart and Amazon both follow this pattern.' }],
    source: `${GENERAL} · senior notes from the placement office`,
    chips: ['Give me a mock interview', 'Make a prep plan for SDE roles'],
  },
  {
    id: 'dsa-projects',
    topic: 'career',
    examples: ['is dsa or projects more important', 'should i focus on dsa or projects'],
    parts: [{ label: GENERAL, text: 'For campus SDE roles, the online test filters on DSA first, so you need both. A good split for you: daily DSA practice, and one project you can explain deeply (your payments app already is that).' }],
    source: GENERAL,
  },
  /* Campus FAQ */
  {
    id: 'medical',
    topic: 'campus',
    examples: ['where is the medical room', 'campus doctor', 'medical centre timing', 'i feel sick where do i go'],
    parts: [{ label: 'From the campus help pages', text: 'The medical room is in the Admin block, ground floor, open 24 hours. A doctor is in 09:00–13:00 and 16:00–19:00. Emergency: security ext 100.' }],
    source: 'Campus help pages · updated Aug 2026',
  },
  {
    id: 'bus',
    topic: 'campus',
    examples: ['last bus to majestic', 'bus timings to the city', 'when is the last bus'],
    parts: [{ label: 'From the transport timetable', text: 'The last college bus to Majestic leaves the main gate at 21:15 on weekdays and 20:00 on weekends. BMTC route 500-K stops outside until 23:00.' }],
    source: 'Transport office timetable · Autumn 2026',
  },
  {
    id: 'bonafide',
    topic: 'requests',
    examples: ['how do i get a bonafide certificate', 'bonafide certificate', 'study certificate'],
    parts: [{ label: 'From the admin office FAQ', text: 'Request it from Campus Services → certificates (or ask me to). It’s ready in 2 working days at the admin office, 10:00–16:00, or as a signed PDF.' }],
    source: 'Admin office FAQ',
    chips: ['Request a bonafide certificate'],
  },
  {
    id: 'library',
    topic: 'campus',
    examples: ['is the library open on sunday', 'library hours', 'library timing'],
    parts: [{ label: 'From the library notice', text: 'The library is open 08:00–24:00 on weekdays and 10:00–18:00 on Sundays. During end-sems (27 Jan to 5 Feb) level 2 stays open until 02:00.' }],
    source: 'Library notice · Dec 2026',
  },
  /* About KAI */
  {
    id: 'about',
    topic: 'general',
    examples: ['what can you do', 'what can kai do', 'help', 'how can you help me'],
    parts: [{ label: 'About KAI', text: 'I answer from your records and campus information, do things for you in chat (late plate, mess-off, hostel requests, bookings, leave, fees, applications), and keep watch (a ticket getting fixed, biryani on the menu, a deadline coming up). Anything that messages people or spends money waits for your Send or Confirm.' }],
    source: 'About KAI',
    chips: ['What’s my week?', 'What’s for dinner?', 'What can you see about me?'],
  },
  {
    id: 'see',
    topic: 'general',
    examples: ['what can you see about me', 'what data do you use', 'is my data private'],
    parts: [{ label: 'About KAI', text: 'Only your own records (courses, released marks, attendance, timetable, fees, requests, bookings, hostel and mess account) and published campus information. Never other students’ data, unreleased marks or question papers. Clubs and events never see your grades. You can switch sources off in Settings → KAI.' }],
    source: 'AI policy · Vedhra',
  },
];
