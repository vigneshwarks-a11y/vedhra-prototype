/**
 * SAMPLE DATA · “Prepare session with KAI” (faculty, route /courses/:courseId/create-resource).
 * PSY-301 Cognitive Psychology is written out in full (units, sessions with their plan, files and an approved
 * question bank). Other courses get a generic plan built from their session plan (courseSessions.sample).
 * KAI drafts only from the approved syllabus, the session plan, the unit files and the question bank; anything
 * beyond those is flagged “Please verify”. Nothing here is real and nothing reaches students without a confirm.
 */
import type { IconName } from '@/components/Icon';
import { coursePlans } from '@/data/courseSessions.sample';

export type ResFile = { id: string; name: string; kind: 'pdf' | 'slides' | 'doc' | 'video'; meta: string };
export type SessionStatus = 'delivered' | 'today' | 'planned';
export type PrepUnit = { id: string; name: string };
export type PrepSession = {
  id: string;
  /** Session number shown as “S15” (matches the Sessions tab) */
  n: number;
  topic: string;
  date: string;
  unitId: string;
  status: SessionStatus;
  /** Learning objectives from the session plan, “CO2 · …” */
  outcomes: string[];
  desc: string;
  method: string;
  prep: string;
  /** One everyday example KAI uses in hooks and worked examples */
  example: string;
};
export type BankQ = { id: string; t: string; o: string[]; a: number; co: string; bloom: string; diff: 'Easy' | 'Medium' | 'Hard'; sessions: number[] };
export type PrepCourse = { id: string; code: string; title: string; units: PrepUnit[]; sessions: PrepSession[]; files: Record<string, ResFile[]>; bank: BankQ[] };

const wmFiles: ResFile[] = [
  { id: 'f1', name: 'Lecture 14 · Working memory model.pptx', kind: 'slides', meta: '32 slides · used on 23 Nov' },
  { id: 'f2', name: 'Baddeley 2000 · The episodic buffer.pdf', kind: 'pdf', meta: 'Reading · 12 pages' },
  { id: 'f3', name: 'Unit 3 notes · Short-term and working memory.docx', kind: 'doc', meta: 'Your notes · 9 pages' },
  { id: 'f5', name: 'Cowan 2001 · Capacity limits.pdf', kind: 'pdf', meta: 'Reading · 18 pages' },
];
const ltmFiles: ResFile[] = [
  { id: 'g1', name: 'Lecture 16 · Encoding and levels of processing.pptx', kind: 'slides', meta: '28 slides' },
  { id: 'g2', name: 'Craik and Lockhart 1972.pdf', kind: 'pdf', meta: 'Reading · 14 pages' },
  { id: 'g3', name: 'Unit 4 notes · Long-term memory.docx', kind: 'doc', meta: 'Your notes · 11 pages' },
  { id: 'g4', name: 'Tulving 1985 · Episodic and semantic memory.pdf', kind: 'pdf', meta: 'Reading · 10 pages' },
];

const psy301: PrepCourse = {
  id: 'psy-301',
  code: 'PSY-301',
  title: 'Cognitive Psychology',
  units: [
    { id: 'u3', name: 'Unit 3 · Working memory' },
    { id: 'u4', name: 'Unit 4 · Long-term memory' },
  ],
  files: { u3: wmFiles, u4: ltmFiles },
  sessions: [
    {
      id: 's12', n: 12, topic: 'Short-term memory: capacity and duration', date: 'Wed 18 Nov', unitId: 'u3', status: 'delivered',
      outcomes: ['CO2 · Describe the capacity and duration limits of short-term memory', 'CO2 · Explain how chunking extends what we can hold'],
      desc: 'Digit-span demo in class, then Miller’s “seven plus or minus two” and the Peterson and Peterson duration study.',
      method: 'Lecture with a live digit-span demo', prep: 'Read Unit 3 notes, pages 1 to 3.', example: 'remembering an OTP while you switch apps',
    },
    {
      id: 's13', n: 13, topic: 'The multi-store model and its critics', date: 'Fri 20 Nov', unitId: 'u3', status: 'delivered',
      outcomes: ['CO1 · Compare the multi-store model with later accounts of memory', 'CO2 · Evaluate evidence from patient studies (HM and KF)'],
      desc: 'Atkinson and Shiffrin’s model, then the patient evidence that made it look too simple.',
      method: 'Lecture and case discussion', prep: 'Read the HM case summary in Unit 3 notes.', example: 'cramming the night before an exam',
    },
    {
      id: 's14', n: 14, topic: 'Working memory: Baddeley’s model', date: 'Mon 23 Nov', unitId: 'u3', status: 'delivered',
      outcomes: ['CO2 · Describe the components of Baddeley and Hitch’s working memory model', 'CO2 · Explain dual-task evidence for separate stores', 'CO2 · Explain the role of the episodic buffer'],
      desc: 'The phonological loop, visuospatial sketchpad and central executive, then the episodic buffer added in 2000.',
      method: 'Lecture with a dual-task demo', prep: 'Read Baddeley 2000, sections 1 and 2.', example: 'following Google Maps while chatting with a friend',
    },
    {
      id: 's15', n: 15, topic: 'Working memory recap and practice', date: 'Wed 25 Nov', unitId: 'u3', status: 'today',
      outcomes: ['CO2 · Apply the working memory model to everyday tasks', 'CO2 · Distinguish Miller’s and Cowan’s capacity limits'],
      desc: 'A short quiz on Session 14, then a discussion of the most-missed item (Q4, the episodic buffer) and applied problems.',
      method: 'Short quiz, then discuss the most-missed item', prep: 'Re-read the Session 14 slides 10 to 18.', example: 'doing mental maths at a busy canteen counter',
    },
    {
      id: 's16', n: 16, topic: 'Long-term memory: encoding', date: 'Fri 27 Nov', unitId: 'u4', status: 'planned',
      outcomes: ['CO3 · Explain levels of processing and why deep encoding lasts', 'CO3 · Use elaboration and self-reference to improve recall'],
      desc: 'Craik and Lockhart’s levels of processing, with a shallow-versus-deep word task run in class.',
      method: 'Lecture with examples', prep: 'Read Craik and Lockhart 1972, pages 1 to 6.', example: 'learning a new classmate’s name at orientation',
    },
    {
      id: 's17', n: 17, topic: 'Retrieval and forgetting', date: 'Wed 2 Dec', unitId: 'u4', status: 'planned',
      outcomes: ['CO3 · Explain encoding specificity and context-dependent recall', 'CO3 · Compare decay and interference accounts of forgetting', 'CO3 · Describe the testing effect'],
      desc: 'Why cues matter at retrieval, the divers study, and what forgetting research says about how to revise.',
      method: 'Case discussion', prep: 'Read Unit 4 notes, pages 4 to 7.', example: 'forgetting your old phone number after you change SIMs',
    },
    {
      id: 's18', n: 18, topic: 'Memory lab: levels of processing', date: 'Fri 4 Dec', unitId: 'u4', status: 'planned',
      outcomes: ['CO3 · Run a levels-of-processing experiment in pairs', 'CO3 · Analyse recall data by condition'],
      desc: 'Students run the shallow, phonemic and semantic conditions in pairs in Psych Lab 2 and compare recall.',
      method: 'Lab activity · Psych Lab 2', prep: 'Bring a laptop; read the lab sheet.', example: 'remembering a shopping list for the hostel mess',
    },
    {
      id: 's19', n: 19, topic: 'Tutorial: memory in everyday life', date: 'Mon 7 Dec', unitId: 'u4', status: 'planned',
      outcomes: ['CO4 · Evaluate everyday memory claims using research evidence'],
      desc: 'Students bring one memory claim from social media and test it against what they have learned.',
      method: 'Friday tutorial', prep: 'Find one memory claim online.', example: 'the “we only use 10% of our brain” myth',
    },
    {
      id: 's20', n: 20, topic: 'Semantic and episodic memory', date: 'Wed 9 Dec', unitId: 'u4', status: 'planned',
      outcomes: ['CO3 · Distinguish episodic and semantic memory', 'CO3 · Describe evidence from amnesia cases'],
      desc: 'Tulving’s distinction, with a short recall exercise and the case of KC.',
      method: 'Lecture with a short recall exercise', prep: 'Read Tulving 1985.', example: 'knowing Delhi is the capital versus remembering your first visit',
    },
  ],
  bank: [
    { id: 'qb1', t: 'In Baddeley and Hitch’s model, which component holds speech-based information?', o: ['Central executive', 'Phonological loop', 'Visuospatial sketchpad', 'Episodic buffer'], a: 1, co: 'CO2', bloom: 'Remember', diff: 'Easy', sessions: [14, 15] },
    { id: 'qb2', t: 'Why does saying “the the the” aloud reduce recall of a word list?', o: ['It overloads the central executive', 'It blocks articulatory rehearsal', 'It fills the visuospatial sketchpad', 'It speeds up decay'], a: 1, co: 'CO2', bloom: 'Understand', diff: 'Medium', sessions: [14, 15] },
    { id: 'qb3', t: 'The episodic buffer was added to the model mainly to explain…', o: ['Why digit span is about 7', 'How information from different stores is bound together', 'Why we forget over time', 'Visual imagery'], a: 1, co: 'CO2', bloom: 'Understand', diff: 'Medium', sessions: [14, 15] },
    { id: 'qb4', t: 'Cowan argues that the true capacity of working memory is about…', o: ['2 items', '4 chunks', '7 ± 2 items', '12 items'], a: 1, co: 'CO2', bloom: 'Remember', diff: 'Easy', sessions: [12, 15] },
    { id: 'qb5', t: 'A student drives and talks on a hands-free phone. Which result best supports separate stores?', o: ['Both tasks get worse equally', 'A visual task suffers more than a verbal one', 'Neither task is affected', 'Only talking gets worse'], a: 1, co: 'CO2', bloom: 'Apply', diff: 'Hard', sessions: [14, 15] },
    { id: 'qb6', t: 'Grouping 9 8 4 5 7 2 1 0 3 6 into 98457 21036 is an example of…', o: ['Rehearsal', 'Chunking', 'Encoding specificity', 'Interference'], a: 1, co: 'CO2', bloom: 'Apply', diff: 'Easy', sessions: [12, 15] },
    { id: 'qb7', t: 'In Craik and Lockhart’s study, which question leads to the best recall of a word?', o: ['Is it in capital letters?', 'Does it rhyme with “train”?', 'Does it fit the sentence “He met a ___ in the street”?', 'How many letters does it have?'], a: 2, co: 'CO3', bloom: 'Apply', diff: 'Medium', sessions: [16, 18] },
    { id: 'qb8', t: 'Relating a new word to your own life improves recall. This is the…', o: ['Testing effect', 'Self-reference effect', 'Primacy effect', 'Spacing effect'], a: 1, co: 'CO3', bloom: 'Remember', diff: 'Easy', sessions: [16] },
    { id: 'qb9', t: 'Divers recalled words best when tested in the same place they learned them. This supports…', o: ['Decay theory', 'Encoding specificity', 'Levels of processing', 'Chunking'], a: 1, co: 'CO3', bloom: 'Understand', diff: 'Medium', sessions: [17] },
    { id: 'qb10', t: 'Learning a new phone number makes you forget the old one. This is…', o: ['Proactive interference', 'Retroactive interference', 'Decay', 'Repression'], a: 1, co: 'CO3', bloom: 'Apply', diff: 'Medium', sessions: [17] },
    { id: 'qb11', t: 'Which study habit does the testing effect support most?', o: ['Re-reading notes', 'Highlighting', 'Practice recall without notes', 'Copying slides'], a: 2, co: 'CO3', bloom: 'Apply', diff: 'Easy', sessions: [17, 19] },
    { id: 'qb12', t: 'Knowing that Delhi is India’s capital is an example of…', o: ['Episodic memory', 'Semantic memory', 'Procedural memory', 'Working memory'], a: 1, co: 'CO3', bloom: 'Understand', diff: 'Easy', sessions: [20] },
  ],
};

/** Generic plan for courses without written-out sample data, built from their session plan. */
function genericCourse(id: string, title: string, code: string): PrepCourse {
  const plan = coursePlans[id];
  const unitNames = plan ? plan.scope.split(' and ').map((x) => x.trim()) : ['Current unit'];
  const units = unitNames.map((name, i) => ({ id: `u${i + 1}`, name }));
  const rows = plan ? [...plan.delivered, ...plan.proposal] : [];
  const sessions: PrepSession[] = (rows.length ? rows : [{ id: 'n1', topic: 'Next session in your plan', co: 'CO1' }]).map((r, i, all) => {
    const n = (plan?.firstNumber ?? 1) + i;
    const delivered = plan ? i < plan.delivered.length : false;
    const unitId = units[Math.min(units.length - 1, Math.floor((i / all.length) * units.length))].id;
    return {
      id: `s${n}`, n, topic: r.topic, date: delivered ? 'Delivered' : i === (plan?.delivered.length ?? 0) ? 'Next class' : 'Planned', unitId,
      status: delivered ? 'delivered' : i === (plan?.delivered.length ?? 0) ? 'today' : 'planned',
      outcomes: [`${r.co} · Explain the key ideas of ${r.topic.toLowerCase()}`, `${r.co} · Apply them to one worked example`],
      desc: `From your session plan: ${r.topic}.`, method: 'activity' in r ? String((r as { activity: string }).activity) : 'Lecture', prep: 'Read the unit notes.', example: 'an everyday example from campus life',
    };
  });
  return {
    id, code, title, units, sessions,
    files: Object.fromEntries(units.map((u) => [u.id, [{ id: `${u.id}f`, name: `${u.name} notes.docx`, kind: 'doc' as const, meta: 'From your course material' }]])),
    bank: [],
  };
}

export function prepCourse(id: string, title: string, code: string): PrepCourse {
  return id === 'psy-301' ? psy301 : genericCourse(id, title, code);
}

/** Accepts “s15”, “15”, “S15”, “p301-15”, “p301-15b”: the last number is the session number. */
export function findPrepSession(course: PrepCourse, raw: string | null | undefined): PrepSession | undefined {
  if (!raw) return undefined;
  const direct = course.sessions.find((x) => x.id === raw);
  if (direct) return direct;
  const nums = raw.match(/\d+/g);
  const n = nums ? Number(nums[nums.length - 1]) : NaN;
  return course.sessions.find((x) => x.n === n);
}

export const nextSession = (c: PrepCourse) => c.sessions.find((x) => x.status === 'today') ?? c.sessions.find((x) => x.status === 'planned') ?? c.sessions[0];
export const lastDelivered = (c: PrepCourse) => [...c.sessions].reverse().find((x) => x.status === 'delivered') ?? c.sessions[0];
export const unitName = (c: PrepCourse, unitId: string) => c.units.find((u) => u.id === unitId)?.name ?? unitId;
export const stripCo = (o: string) => o.replace(/^CO\d+\s*·\s*/, '');

/* ── What KAI can prepare ── */
export type MakeId = 'notes' | 'slides' | 'video' | 'examples' | 'practice' | 'pdf' | 'summary';
export const MAKE_OPTIONS: { id: MakeId; label: string; hint: string; icon: IconName; add: string }[] = [
  { id: 'notes', label: 'Session notes', hint: 'Readable notes from the session plan', icon: 'file', add: 'section' },
  { id: 'slides', label: 'Slides', hint: 'A teaching deck for this session', icon: 'layers', add: 'slide' },
  { id: 'video', label: 'Short teaching video', hint: 'Storyboard with narration; rendered with captions after approval', icon: 'video', add: 'scene' },
  { id: 'examples', label: 'Worked examples', hint: 'Example outlines for each outcome', icon: 'idea', add: 'example' },
  { id: 'practice', label: 'Practice questions', hint: 'From the approved question bank', icon: 'quiz', add: '' },
  { id: 'pdf', label: 'PDF handout', hint: 'Printable, 2 to 3 pages', icon: 'download', add: 'page' },
  { id: 'summary', label: 'One-page summary', hint: 'Revision sheet for students', icon: 'task', add: 'block' },
];
export const makeLabel = (m: MakeId) => MAKE_OPTIONS.find((o) => o.id === m)!.label;

/* ── Slide templates (colours are the template’s own, shown only inside the mini slide previews) ── */
export type SlideStyle = { bg: string; fg: string; ac: string; font: string };
export type PrepTemplate = { id: string; label: string; hint: string; style: SlideStyle };
export const TEMPLATES: PrepTemplate[] = [
  { id: 'uni', label: 'Ken University template', hint: 'Default, managed by the university', style: { bg: '#173B9B', fg: '#FFFFFF', ac: '#F2B33D', font: 'Georgia, serif' } },
  { id: 'plain', label: 'Plain (no branding)', hint: 'Simple neutral styling', style: { bg: '#FFFFFF', fg: '#1E293B', ac: '#3F64C7', font: 'Inter, Arial, sans-serif' } },
];
export const UPLOADED_STYLE: SlideStyle = { bg: '#0F766E', fg: '#FFFFFF', ac: '#FDE68A', font: 'Inter, Arial, sans-serif' };

export const VOICES = ['KAI voice · Female', 'KAI voice · Male', 'My own voice'] as const;
export const LANGUAGES = ['English', 'Hindi', 'Marathi'] as const;
export const SPEEDS = ['0.9×', '1.0×', '1.1×'] as const;
export type Voice = { v: (typeof VOICES)[number]; lang: (typeof LANGUAGES)[number]; spd: (typeof SPEEDS)[number] };

export const REGEN_CHIPS = ['Make it simpler for first-years', 'Add more worked examples', 'Make it shorter', 'Use an Indian real-world example', 'Match the depth of last year’s material', 'More exam-style practice'];
export const SCENE_CHIPS = ['Shorter narration', 'Add an on-screen example', 'Slower pace', 'Use simpler words'];

/* ── What KAI is preparing for ── */
export type Scope = 'session' | 'unit' | 'course';
export type PrepTarget = { key: string; n?: number; topic: string; unit: string; outcomes: string[]; desc: string; method: string; prep: string; example: string; label: string };

export function prepTarget(c: PrepCourse, scope: Scope, unitId: string, sessionId: string | null): PrepTarget | null {
  if (scope === 'session') {
    const w = c.sessions.find((x) => x.id === sessionId);
    if (!w) return null;
    return { key: w.id, n: w.n, topic: w.topic, unit: unitName(c, w.unitId), outcomes: w.outcomes, desc: w.desc, method: w.method, prep: w.prep, example: w.example, label: `S${w.n} · ${w.topic}` };
  }
  const ws = c.sessions.filter((x) => scope === 'course' || x.unitId === unitId);
  const outs = [...new Set(ws.flatMap((x) => x.outcomes))].slice(0, 5);
  const topic = scope === 'unit' ? unitName(c, unitId).replace(/^Unit \d+ · /, '') : `${c.title} (course-wide)`;
  return {
    key: `${scope}-${scope === 'unit' ? unitId : 'all'}`,
    topic,
    unit: scope === 'unit' ? unitName(c, unitId) : 'Whole course',
    outcomes: outs,
    desc: `A course-wide resource covering ${ws.length} sessions: ${ws.map((x) => x.topic.toLowerCase()).slice(0, 3).join('; ')}${ws.length > 3 ? ' and more' : ''}.`,
    method: 'Self-study resource',
    prep: 'Use alongside the unit notes.',
    example: ws[0]?.example ?? 'an everyday example',
    label: scope === 'unit' ? unitName(c, unitId) : `Whole course · ${c.code}`,
  };
}

/* ── Drafts ── */
export type DraftItem = { id: string; h: string; p: string; verify?: boolean; verified?: boolean; edited?: boolean; own?: boolean; clip?: boolean; q?: BankQ };
let seq = 0;
export const itemId = () => `it${++seq}`;
const mm = (t: number) => `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
const firstWords = (o: string, n = 6) => stripCo(o).split(' ').slice(0, n).join(' ');

export function buildDraft(k: MakeId, w: PrepTarget, c: PrepCourse, v = 0): DraftItem[] {
  const outs = w.outcomes.map(stripCo);
  const alt = v % 2 === 1;
  const it = (h: string, p: string, extra: Partial<DraftItem> = {}): DraftItem => ({ id: itemId(), h, p, ...extra });
  switch (k) {
    case 'notes':
      return [
        it('Learning objectives', outs.map((o) => `• ${o}`).join('\n')),
        it('Overview', w.desc),
        ...outs.map((o, i) => it(`${alt ? 'Part' : 'Key idea'} ${i + 1}: ${firstWords(o)}`, `What students should be able to do: ${o.toLowerCase()}. ${alt ? `Start from ${w.example}, then state the general idea.` : `State the idea, then link it to ${w.example}.`} Source: ${w.unit} notes.`)),
        it('Before class', w.prep),
        it('Check yourself', 'Two or three questions from the practice set for this session.'),
      ];
    case 'slides':
      return [
        it(w.topic, `${c.code} · ${w.unit}${w.n ? ` · Session ${w.n}` : ''}`),
        it('Today you will', outs.map((o) => `• ${o}`).join('\n')),
        ...outs.map((o) => it(firstWords(o, 5), alt ? '• Everyday example first\n• Key study second\n• One check question' : '• Definition\n• Classic study\n• Common mistake')),
        it('In class', w.method),
        it('Recap', outs.map((o) => `• ${o}`).join('\n')),
      ];
    case 'video': {
      const end = 20 + outs.length * 60;
      return [
        it('Scene 1 · Hook (0:00–0:20)', `Narration: Think about ${w.example}. That is ${w.topic.toLowerCase()} at work. On screen: a short campus clip. Captions on.`),
        ...outs.map((o, i) => it(`Scene ${i + 2} · ${firstWords(o, 5)} (${mm(20 + i * 60)}–${mm(80 + i * 60)})`, `Narration: ${o}. On screen: a simple animated diagram, built step by step. Captions on.`)),
        it(`Scene ${outs.length + 2} · Recap (${mm(end)}–${mm(end + 30)})`, 'Narration: the three things to remember, then one question to try before the next class. Captions on.'),
      ];
    }
    case 'examples':
      return outs.map((o, i) =>
        it(`Example ${i + 1}: ${firstWords(o, 7)}`, alt ? `Give students a half-worked case about ${w.example} and ask them to finish the last two steps.` : `Scenario: ${w.example}. Walk through what happens step by step, ask students to predict the next step before you reveal it, then name the idea.`),
      );
    case 'practice': {
      const pool = c.bank.filter((q) => (w.n ? q.sessions.includes(w.n) || q.sessions.includes(w.n - 1) : true));
      const pick = (pool.length ? pool : c.bank).slice(alt ? 2 : 0, (alt ? 2 : 0) + 5);
      return pick.map((q) => it(q.t, q.o.map((o, j) => `${j === q.a ? '✓' : '·'} ${o}`).join('\n'), { q }));
    }
    case 'pdf':
      return [
        it('Page 1 · Key ideas', outs.map((o) => `• ${o}`).join('\n')),
        it('Page 2 · Worked example', `Scenario: ${w.example}. Steps, then the idea it shows.`),
        it('Page 3 · Check yourself', 'Five short questions with answers on the back.'),
      ];
    case 'summary':
      return [
        it('Key terms', outs.map((o) => `• ${firstWords(o, 4)}`).join('\n')),
        it('One diagram', `A labelled diagram of ${w.topic.toLowerCase()}, with alt text.`),
        it('Three things to remember', outs.slice(0, 3).map((o, i) => `${i + 1}. ${o}`).join('\n')),
      ];
  }
}

/** First draft for every chosen material; one slide is flagged because it goes beyond the sources. */
export function draftAll(want: MakeId[], w: PrepTarget, c: PrepCourse) {
  const d: Partial<Record<MakeId, { v: number; items: DraftItem[] }>> = {};
  want.forEach((k) => (d[k] = { v: 0, items: buildDraft(k, w, c, 0) }));
  const sl = d.slides?.items;
  if (sl?.length) {
    const x = sl[Math.min(4, sl.length - 1)];
    x.verify = true;
    x.p += '\n[Please verify] Added beyond your sources: typical exam weighting for this topic (about 10 marks in Internal 2).';
  }
  return d;
}

/* ── Video: captions and checkpoints ── */
export type Cue = { a: string; b: string; text: string };
const HI: Record<string, string> = {
  first: 'कक्षा के बाहर भी यह होता है। एक रोज़मर्रा का उदाहरण पाठ की शुरुआत करता है।',
  last: 'याद रखने की तीन बातें, फिर अगली कक्षा से पहले हल करने के लिए एक प्रश्न।',
  mid: '— एक सरल चित्र के साथ, चरण-दर-चरण।',
};
const MR: Record<string, string> = {
  first: 'वर्गाबाहेरही हे घडते. एक रोजचे उदाहरण धड्याची सुरुवात करते.',
  last: 'लक्षात ठेवण्याच्या तीन गोष्टी, आणि पुढील तासापूर्वी सोडवण्यासाठी एक प्रश्न.',
  mid: '— एका सोप्या आकृतीसह, टप्प्याटप्प्याने.',
};
export function buildCues(scenes: DraftItem[], lang: Voice['lang']): Cue[] {
  let t = 0;
  const ts = (x: number) => `00:${String(Math.floor(x / 60)).padStart(2, '0')}:${String(x % 60).padStart(2, '0')}.000`;
  return scenes.map((s, i) => {
    const d = i === 0 ? 20 : i === scenes.length - 1 ? 30 : 60;
    const a = t;
    t += d;
    const core = s.p.replace(/^Narration:\s*/, '').split(' On screen:')[0].replace(/ Captions on\.$/, '');
    const map = lang === 'Hindi' ? HI : lang === 'Marathi' ? MR : null;
    const text = !map ? core : i === 0 ? map.first : i === scenes.length - 1 ? map.last : `${core.replace(/\.$/, '')} ${map.mid}`;
    return { a: ts(a), b: ts(t), text };
  });
}

export function checkpoints(w: PrepTarget, c: PrepCourse) {
  const qs = c.bank.filter((q) => (w.n ? q.sessions.includes(w.n) : true)).slice(0, 3);
  const base = qs.length ? qs : c.bank.slice(0, 3);
  if (!base.length) return w.outcomes.slice(0, 3).map((o, i) => ({ at: mm(55 + i * 55), q: `In one line: ${stripCo(o).toLowerCase()}?`, a: 'Open answer' }));
  return base.map((q, i) => ({ at: mm(55 + i * 55), q: q.t, a: q.o[q.a] }));
}

export const ACCESS_CHECKS: { check: string; result: string; tone: 'success' | 'warning' | 'ai' }[] = [
  { check: 'Headings in order (H1 → H2)', result: 'Pass', tone: 'success' },
  { check: 'Alt text for 2 diagrams', result: 'Added by KAI · review', tone: 'ai' },
  { check: 'Reading order and lists', result: 'Pass', tone: 'success' },
  { check: 'Colour contrast (4.5:1)', result: 'Pass', tone: 'success' },
  { check: 'Maths written as text for screen readers', result: '1 to check: “7 ± 2” reads as “seven plus or minus two”', tone: 'warning' },
];

/* Where each saved material lands (success screen) */
export function landing(k: MakeId, dest: 'draft' | 'pub', code: string, label: string) {
  if (k === 'practice') return `${code} › Assessments › Draft quizzes · “Practice · ${label}”`;
  const where = `${code} › Sessions › ${label} › Materials`;
  return dest === 'pub' ? `${where} · published to students` : `${where} · draft, hidden from students`;
}
