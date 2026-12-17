import { campus, type Topic } from '@/screens/student/campus/campusStore';

/**
 * Clarify first. Before KAI acts on a request (book a room, find a game, mess-off, going home, a repair, leave…) it
 * asks for what it needs to do it well: what it's for, how many, when, which one. One question at a time, each with
 * answer chips (the student can also type). Questions the message already answers are skipped. When it has enough,
 * KAI plays back what it understood and runs the request with those details.
 */
type Opt = { label: string; add: string };
type Q = { key: string; ask: string; skip?: RegExp; options: Opt[] };
type Flow = {
  id: string;
  topic: Topic;
  match: RegExp;
  not?: RegExp;
  questions: Q[];
  /** The request to run once answered, built from the original text and the answers */
  compose: (orig: string, a: Record<string, Opt | undefined>) => string;
  /** One-line playback before running */
  playback: (a: Record<string, Opt | undefined>, orig: string) => string;
};

const TIME = /\b\d{1,2}(:\d\d)?\s*(am|pm)\b|\b\d{1,2}:\d\d\b|\btoday\b|\btomorrow\b|\btonight\b|\bnow\b|\b(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b|\bweekend\b|\bevening\b|\bmorning\b/;
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

const FLOWS: Flow[] = [
  {
    id: 'room',
    topic: 'rooms',
    match: /\b(book|need|reserve|get|find)\b.*\b(room|space|hall)\b|\broom for\b|study room/,
    not: /court|hostel|my room|change (my )?room|room ?mate|inspection|c-?214|room problem|broken|not working/,
    questions: [
      {
        key: 'purpose',
        ask: 'What do you need the room for? That decides which kind of space fits.',
        skip: /study|project|meeting|present|practi[cs]e|viva|club|event|workshop|quiet/,
        options: [
          { label: 'Group study or project work', add: 'group study' },
          { label: 'Team or club meeting', add: 'team meeting' },
          { label: 'Presentation or viva practice', add: 'presentation practice' },
          { label: 'Quiet study on my own', add: 'quiet study' },
          { label: 'An event or workshop', add: 'event' },
        ],
      },
      {
        key: 'people',
        ask: 'How many of you?',
        skip: /\bfor \d+\b|\b\d+ (people|of us)\b|\balone\b|just me|on my own|quiet study|\bteam\b/,
        options: [
          { label: 'Just me', add: 'for 1' },
          { label: '2 to 4', add: 'for 4' },
          { label: '5 to 8', add: 'for 8' },
          { label: 'More than 8', add: 'for 30' },
        ],
      },
      {
        key: 'when',
        ask: 'When do you need it? I’ll check your timetable and who else is coming.',
        skip: TIME,
        options: [
          { label: 'Today, as soon as possible', add: 'today' },
          { label: 'Today after classes', add: 'today at 4pm' },
          { label: 'Tomorrow evening', add: 'tomorrow at 6pm' },
          { label: 'This weekend', add: 'on saturday' },
        ],
      },
    ],
    compose: (o, a) => {
      const what = `${o} ${a.purpose?.add ?? ''}`;
      if (/quiet study|for 1\b|just me|alone/.test(`${what} ${a.people?.add ?? ''}`)) return 'quiet study carrel in the library';
      if (/presentation|viva|event|workshop/.test(what) || a.people?.add === 'for 30') return `book seminar room B-301 ${a.when?.add ?? ''}`;
      return `book a room ${a.people?.add ?? (/\bteam\b/.test(o) ? 'for my team' : 'for 4')} ${a.when?.add ?? ''} ${/\d/.test(o) ? o.replace(/.*?(for \d+|at \d.*)/, '$1') : ''}`.replace(/\s+/g, ' ').trim();
    },
    playback: (a, o) => {
      const n = o.match(/\bfor (\d+)\b|\b(\d+) (?:people|of us)\b/);
      const at = o.match(/\b\d{1,2}(:\d\d)?\s*(am|pm)\b|\b\d{1,2}:\d\d\b|\btoday\b|\btomorrow\b|\btonight\b/)?.[0];
      const people = a.people ? (a.people.add === 'for 1' ? 'just you' : `${lower(a.people.label)} people`) : n ? `${n[1] ?? n[2]} people` : /\bteam\b/.test(o) ? 'your team' : '';
      return `Got it: ${[a.purpose && lower(a.purpose.label), people, a.when ? lower(a.when.label) : at].filter(Boolean).join(', ') || 'a room'}. Checking who’s free and which rooms fit.`;
    },
  },
  {
    id: 'game',
    topic: 'sports',
    match: /\b(book|reserve)\b.*\b(court|ground|gym|track)\b|\bwant to play\b|\bplay (a )?(game|match)\b|find (me )?a game|\bplay sports?\b/,
    questions: [
      {
        key: 'sport',
        ask: 'Which sport?',
        skip: /badminton|tennis|basketball|football|cricket|gym|run|track/,
        options: [
          { label: 'Badminton', add: 'badminton' },
          { label: 'Tennis', add: 'tennis' },
          { label: 'Basketball', add: 'basketball' },
          { label: 'Football', add: 'football' },
          { label: 'Gym', add: 'gym' },
        ],
      },
      {
        key: 'who',
        ask: 'Who are you playing with?',
        skip: /alone|friends|team|doubles|4th|with \w+|club/,
        options: [
          { label: 'Find me people to play with', add: 'find players' },
          { label: 'Me and my friends', add: 'with friends' },
          { label: 'Join a club session', add: 'club session' },
        ],
      },
      {
        key: 'when',
        ask: 'When would you like to play?',
        skip: TIME,
        options: [
          { label: 'This evening', add: 'today evening' },
          { label: 'Tomorrow evening', add: 'tomorrow evening' },
          { label: 'Friday evening', add: 'friday evening' },
          { label: 'Weekend morning', add: 'saturday morning' },
        ],
      },
    ],
    compose: (o, a) => {
      const sport = a.sport?.add ?? (o.match(/badminton|tennis|basketball|football|gym/)?.[0] ?? 'badminton');
      const when = a.when?.add ?? (o.match(TIME)?.[0] ?? '');
      if (sport === 'gym') return `book the gym ${when}`;
      if (a.who?.add === 'with friends' || /\bbook\b/.test(o)) return `book the ${sport} court ${when}`;
      return `want to play ${sport} ${when}`;
    },
    playback: (a) => `Got it: ${[a.sport?.label, a.who && lower(a.who.label), a.when && lower(a.when.label)].filter(Boolean).join(', ')}.`,
  },
  {
    id: 'messoff',
    topic: 'campus',
    match: /mess.?off|skip (my )?(meals?|dinner|lunch|breakfast)|won'?t (be )?eat/,
    questions: [
      {
        key: 'meals',
        ask: 'Which meals will you miss?',
        skip: /dinner|lunch|breakfast|all meals|weekend|fri.*sun|home/,
        options: [
          { label: 'Saturday dinner', add: 'saturday dinner' },
          { label: 'All of Saturday', add: 'weekend all meals' },
          { label: 'Friday dinner to Sunday lunch', add: 'home fri to sun' },
        ],
      },
      {
        key: 'why',
        ask: 'What’s the reason? The mess office asks for one.',
        options: [
          { label: 'Going home', add: '' },
          { label: 'Eating out with friends', add: '' },
          { label: 'An event or trip', add: '' },
        ],
      },
    ],
    compose: (o, a) => `mess off ${a.meals?.add ?? o}`,
    playback: (a) => `Got it: ${[a.meals && lower(a.meals.label), a.why && lower(a.why.label)].filter(Boolean).join(', ')}.`,
  },
  {
    id: 'going',
    topic: 'campus',
    match: /\bnight.?out\b|leave the hostel|going out (tonight|on)|go(ing)? home\b/,
    not: /status|approved|pending|where is|is my/,
    questions: [
      {
        key: 'where',
        ask: 'Where are you going?',
        skip: /home|indiranagar|friend|relative/,
        options: [
          { label: 'Home', add: 'home' },
          { label: 'A friend’s or relative’s place', add: 'friend' },
          { label: 'An event in the city', add: 'event' },
        ],
      },
      {
        key: 'back',
        ask: 'When will you be back?',
        skip: /friday to sunday|fri.*sun|back (by|before)/,
        options: [
          { label: 'Before curfew, same day', add: 'same day' },
          { label: 'The next morning', add: 'next morning' },
          { label: 'After the weekend', add: 'friday to sunday' },
        ],
      },
    ],
    compose: (o, a) => (a.where?.add === 'home' || /home/.test(o) || a.back?.add === 'friday to sunday' ? 'i am going home friday to sunday' : 'night out request saturday'),
    playback: (a) => `Got it: ${[a.where && lower(a.where.label), a.back && `back ${lower(a.back.label)}`].filter(Boolean).join(', ')}.`,
  },
  {
    id: 'repair',
    topic: 'requests',
    match: /^raise a request$|report (a|an)? ?(issue|problem)$|something'?s? (is )?broken|^i need a repair$/,
    questions: [
      {
        key: 'what',
        ask: 'What kind of request is it?',
        options: [
          { label: 'Electrical: fan, light or socket', add: 'my fan is broken' },
          { label: 'Plumbing: tap or flush', add: 'tap leaking in my room' },
          { label: 'Wi-Fi or network', add: 'wi-fi isn\'t working in my room' },
          { label: 'Cleaning', add: 'my room needs cleaning' },
          { label: 'A certificate or document', add: 'how do i get a bonafide certificate' },
        ],
      },
      {
        key: 'urgent',
        ask: 'How soon do you need it?',
        options: [
          { label: 'Today, it’s blocking me', add: '' },
          { label: 'This week is fine', add: '' },
        ],
      },
    ],
    compose: (_o, a) => a.what?.add ?? 'raise a request',
    playback: (a) => `Got it: ${[a.what && lower(a.what.label), a.urgent && lower(a.urgent.label)].filter(Boolean).join(', ')}.`,
  },
  {
    id: 'leave',
    topic: 'academics',
    match: /apply (for )?(a )?leave|leave (letter|application)|^duty leave$/,
    not: /debate|hostel|hod/,
    questions: [
      {
        key: 'kind',
        ask: 'What kind of leave is it?',
        skip: /medical|sick|duty|personal|debate/,
        options: [
          { label: 'Medical', add: 'medical' },
          { label: 'Duty leave: event or competition', add: 'duty' },
          { label: 'Personal', add: 'personal' },
        ],
      },
      {
        key: 'days',
        ask: 'Which days?',
        skip: /(mon|tue|wed|thu|fri|sat|sun)[a-z]*\b|\d{1,2} dec/,
        options: [
          { label: 'Friday 4 Dec', add: 'on friday' },
          { label: 'Monday 7 Dec', add: 'on monday' },
          { label: 'Friday 4 to Monday 7 Dec', add: 'friday to monday' },
        ],
      },
    ],
    compose: (o, a) => (a.kind?.add === 'duty' ? 'duty leave for the debate' : `apply for leave ${a.days?.add ?? (o.match(/on \w+day/)?.[0] ?? 'on friday')}`),
    playback: (a) => `Got it: ${[a.kind && `${lower(a.kind.label)} leave`, a.days && lower(a.days.label)].filter(Boolean).join(', ')}.`,
  },
  {
    id: 'food',
    topic: 'campus',
    match: /report (a )?problem with the food|complain about (the )?food|food (was|is) (bad|cold|stale)/,
    questions: [
      {
        key: 'meal',
        ask: 'Which meal?',
        skip: /breakfast|lunch|dinner/,
        options: [
          { label: 'Today’s breakfast', add: 'at breakfast' },
          { label: 'Today’s lunch', add: 'at lunch' },
          { label: 'Last night’s dinner', add: 'at dinner' },
        ],
      },
      {
        key: 'what',
        ask: 'What was wrong?',
        skip: /salty|spicy|cold|undercooked|hair|insect|stale|portion/,
        options: [
          { label: 'Too salty or too spicy', add: 'too salty' },
          { label: 'Cold or undercooked', add: 'cold' },
          { label: 'Hygiene: hair, insect, dirty plate', add: 'hygiene' },
          { label: 'Portion too small', add: 'small portion' },
        ],
      },
    ],
    compose: (_o, a) => `report a problem with the food ${a.meal?.add ?? ''} ${a.what?.add ?? ''}`.trim(),
    playback: (a) => `Got it: ${[a.meal && lower(a.meal.label), a.what && lower(a.what.label)].filter(Boolean).join(', ')}.`,
  },
  {
    id: 'study',
    topic: 'academics',
    match: /add (a )?study block|block time to study|plan (my )?study (time|tonight)/,
    not: /“|"/,
    questions: [
      {
        key: 'subject',
        ask: 'Which subject should the block be for?',
        skip: /data structures|operating systems|dbms|networks|discrete|cs-?\d/,
        options: [
          { label: 'Data Structures', add: 'data structures' },
          { label: 'Operating Systems', add: 'operating systems' },
          { label: 'DBMS', add: 'dbms' },
          { label: 'Discrete Mathematics', add: 'discrete mathematics' },
        ],
      },
      {
        key: 'length',
        ask: 'How long can you study?',
        options: [
          { label: '45 minutes', add: '45 min' },
          { label: '1 hour', add: '1 hour' },
          { label: '90 minutes', add: '90 min' },
        ],
      },
    ],
    compose: (o, a) => `${o} for ${a.subject?.add ?? ''} ${a.length?.add ?? ''}`.replace(/\s+/g, ' ').trim(),
    playback: (a) => `Got it: ${[a.subject?.label, a.length && lower(a.length.label)].filter(Boolean).join(', ')}.`,
  },
  {
    id: 'alumni',
    topic: 'career',
    match: /find (me )?(an? )?(alumn|senior)|connect (me )?with (an? )?(alumn|senior)|talk to (an? )?(alumn|senior)|^alumni help$/,
    questions: [
      {
        key: 'help',
        ask: 'What would you like help with? I’ll look for alumni who offered exactly that.',
        skip: /mock|referr|higher stud|\bms\b|phd|startup|mentor|career advice/,
        options: [
          { label: 'Career advice', add: 'career advice' },
          { label: 'A referral for a job or internship', add: 'referral' },
          { label: 'A mock interview', add: 'mock interview' },
          { label: 'Higher studies (MS, PhD)', add: 'higher studies' },
          { label: 'Starting a company', add: 'startup founder' },
        ],
      },
      {
        key: 'dept',
        ask: 'From which department?',
        skip: /\b(cse|it|ece|eee|mba)\b|computer science|electronics|electrical|mech|civil/,
        options: [
          { label: 'My department (CSE)', add: 'cse' },
          { label: 'Any department', add: '' },
          { label: 'IT', add: 'it' },
          { label: 'ECE', add: 'ece' },
        ],
      },
      {
        key: 'where',
        ask: 'Any company or role in mind?',
        skip: /razorpay|phonepe|flipkart|google|zoho|zerodha|amazon|microsoft|backend|frontend|data|product/,
        options: [
          { label: 'Backend or SDE roles', add: 'backend' },
          { label: 'Product companies like Razorpay or Flipkart', add: 'razorpay flipkart phonepe' },
          { label: 'Data roles', add: 'data' },
          { label: 'No preference', add: '' },
        ],
      },
    ],
    compose: (o, a) => {
      const help = a.help?.add ?? '';
      const open = /mock/.test(help) ? 'mock interviews' : /referr/.test(help) ? 'referrals' : /higher/.test(help) ? 'higher studies' : /startup/.test(help) ? 'startup founder' : /mentor/.test(help) ? 'mentoring' : '';
      return `which alumni ${a.dept?.add ?? ''} ${open} ${a.where?.add ?? ''} ${o.replace(/find (me )?(an? )?|connect (me )?with (an? )?/, '')}`.replace(/\s+/g, ' ').trim();
    },
    playback: (a) => `Got it: ${[a.help && lower(a.help.label), a.dept && lower(a.dept.label), a.where && lower(a.where.label)].filter(Boolean).join(', ')}. Looking through alumni who opted in.`,
  },
  {
    id: 'fees',
    topic: 'money',
    match: /^split my fee$|pay (my )?fees? in (parts|instalments)/,
    questions: [
      {
        key: 'how',
        ask: 'How would you like to pay the ₹34,200?',
        options: [
          { label: 'Two parts: ₹17,100 now and by 15 Jan', add: 'split my fee' },
          { label: 'All of it by 15 Dec', add: 'why ₹34,200?' },
        ],
      },
    ],
    compose: (_o, a) => a.how?.add ?? 'split my fee',
    playback: (a) => `Got it: ${a.how ? lower(a.how.label) : 'split the fee'}.`,
  },
];

let pending: { flow: Flow; orig: string; i: number; ans: Record<string, Opt | undefined>; todo: Q[] } | null = null;

const ask = (flow: Flow, q: Q) =>
  campus.post({ who: 'kai', topic: flow.topic, text: q.ask, chips: [...q.options.map((o) => o.label), 'Skip this'], menu: true });

/**
 * Returns true when the message was taken by the clarify step (a question was asked, or an answer recorded).
 * `run` is called with the composed request once every needed question is answered.
 */
export function clarify(raw: string, l: string, run: (text: string) => void): boolean {
  if (pending) {
    const p = pending;
    const q = p.todo[p.i];
    if (/^(cancel|stop|never ?mind|forget it)$/.test(l)) {
      pending = null;
      campus.post({ who: 'kai', topic: p.flow.topic, text: 'Okay, I’ve dropped that. Ask me anything else.' });
      return true;
    }
    const opt = q.options.find((o) => o.label.toLowerCase() === l.trim()) ?? q.options.find((o) => l.includes(o.label.toLowerCase().split(/[:,(]/)[0].trim()));
    const isAnswer = !!opt || l === 'skip this' || (l.length <= 40 && !/\?$/.test(l) && !FLOWS.some((f) => f !== p.flow && f.match.test(l)));
    if (!isAnswer) {
      pending = null; // a new request: let it through
      return clarify(raw, l, run);
    }
    p.ans[q.key] = l === 'skip this' ? undefined : (opt ?? { label: raw, add: l });
    p.i += 1;
    const seen = `${p.orig} ${Object.values(p.ans).map((x) => x?.add ?? '').join(' ')}`;
    while (p.i < p.todo.length && p.todo[p.i].skip?.test(seen)) p.i += 1;
    if (p.i < p.todo.length) {
      window.setTimeout(() => ask(p.flow, p.todo[p.i]), 300);
      return true;
    }
    pending = null;
    const text = p.flow.compose(p.orig, p.ans);
    campus.post({ who: 'kai', topic: p.flow.topic, text: p.flow.playback(p.ans, p.orig) });
    window.setTimeout(() => run(text), 350);
    return true;
  }
  const flow = FLOWS.find((f) => f.match.test(l) && !f.not?.test(l));
  if (!flow) return false;
  const todo = flow.questions.filter((q) => !q.skip?.test(l));
  if (!todo.length) return false; // the message already says everything
  pending = { flow, orig: l, i: 0, ans: {}, todo };
  ask(flow, todo[0]);
  return true;
}

/** True while KAI is waiting for an answer (so the router doesn't treat the answer as a new request). */
export const clarifying = () => !!pending;
