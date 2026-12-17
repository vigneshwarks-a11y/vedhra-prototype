/**
 * SAMPLE generator for the KAI guided builders (quiz questions, practice quizzes, flashcards, session plans,
 * assignment briefs). Hand-written banks for key topics, templates for the rest. Every item carries the
 * published source it came from. Not real course content.
 */
export type QType = 'mcq' | 'tf' | 'short' | 'applied' | 'case';
export type Level = 'easy' | 'medium' | 'hard';
export type GenQuestion = {
  id: string;
  topic: string;
  type: QType;
  level: Level;
  bloom: 'Remember' | 'Understand' | 'Apply' | 'Analyse';
  text: string;
  options?: string[];
  answer: string;
  explanation: string;
  source: string;
};

export const QTYPE_LABEL: Record<QType, string> = { mcq: 'Multiple choice', tf: 'True or false', short: 'Short answer', applied: 'Applied problem', case: 'Case-based' };
export const LEVEL_LABEL: Record<Level, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' };

type Bank = Omit<GenQuestion, 'id' | 'topic'>[];
const BANKS: Record<string, Bank> = {
  'Working memory': [
    { type: 'mcq', level: 'easy', bloom: 'Remember', text: 'Which component of Baddeley’s model holds visual and spatial information?', options: ['Phonological loop', 'Visuospatial sketchpad', 'Central executive', 'Episodic buffer'], answer: 'Visuospatial sketchpad', explanation: 'The sketchpad stores visual and spatial material; the loop holds speech-based information.', source: 'Lecture 14 slides · p.5' },
    { type: 'tf', level: 'easy', bloom: 'Remember', text: 'The central executive stores information for long periods.', options: ['True', 'False'], answer: 'False', explanation: 'The central executive directs attention and coordinates the slave systems; it has no storage of its own.', source: 'Lecture 14 slides · p.7' },
    { type: 'applied', level: 'medium', bloom: 'Apply', text: 'A student repeats a phone number under their breath. Which component is doing the work, and what happens if they also count aloud?', answer: 'The phonological loop. Counting aloud causes articulatory suppression, so recall drops.', explanation: 'Articulatory suppression blocks the rehearsal process of the loop.', source: 'Week 7 notes · p.2' },
    { type: 'case', level: 'hard', bloom: 'Analyse', text: 'Patient KF had poor digit span but normal long-term learning. What does this suggest about the link between short- and long-term memory?', answer: 'Short- and long-term memory are separate systems: long-term storage does not have to pass through an intact short-term store.', explanation: 'KF’s pattern challenges the modal model’s single pathway.', source: 'Reading · Shallice and Warrington, 1970' },
    { type: 'short', level: 'medium', bloom: 'Understand', text: 'Why was the episodic buffer added to the model in 2000?', answer: 'To explain how information from different systems and long-term memory is combined into single episodes.', explanation: 'The original three-part model could not account for binding across modalities.', source: 'Lecture 14 slides · p.9' },
    { type: 'mcq', level: 'hard', bloom: 'Analyse', text: 'Dual-task interference is greatest when two tasks…', options: ['Use different modalities', 'Use the same slave system', 'Are both easy', 'Are done by experts'], answer: 'Use the same slave system', explanation: 'Tasks compete when they draw on the same limited component.', source: 'Week 7 notes · p.4' },
  ],
  Encoding: [
    { type: 'mcq', level: 'easy', bloom: 'Remember', text: 'In Craik and Lockhart’s levels of processing, which is the deepest?', options: ['Structural', 'Phonemic', 'Semantic', 'Visual'], answer: 'Semantic', explanation: 'Processing meaning leads to the best later recall.', source: 'Lecture 16 slides · p.3' },
    { type: 'applied', level: 'medium', bloom: 'Apply', text: 'Design a 2-minute classroom activity that uses the self-reference effect to help students learn 5 new terms.', answer: 'Ask students to link each term to a personal experience and share one with a partner.', explanation: 'Relating material to the self produces deep, elaborate encoding.', source: 'Lecture 16 slides · p.8' },
    { type: 'tf', level: 'medium', bloom: 'Understand', text: 'Rehearsing an item more times always improves long-term recall.', options: ['True', 'False'], answer: 'False', explanation: 'Maintenance rehearsal keeps items active but adds little to long-term memory; elaborative rehearsal helps.', source: 'Lecture 16 slides · p.5' },
  ],
  'Retrieval and forgetting': [
    { type: 'mcq', level: 'easy', bloom: 'Remember', text: 'Recalling a word better in the room where you learned it is an example of…', options: ['Encoding specificity', 'Proactive interference', 'Decay', 'Chunking'], answer: 'Encoding specificity', explanation: 'Retrieval is best when cues at test match the cues present at encoding.', source: 'Lecture 17 slides · p.4' },
    { type: 'tf', level: 'medium', bloom: 'Understand', text: 'Retroactive interference means old learning disrupts recall of new learning.', options: ['True', 'False'], answer: 'False', explanation: 'That is proactive interference; retroactive is new learning disrupting old.', source: 'Lecture 17 slides · p.7' },
    { type: 'applied', level: 'medium', bloom: 'Apply', text: 'A student revises French then Spanish vocabulary and later mixes Spanish words into French answers. Name the effect and suggest one fix.', answer: 'Retroactive interference. Space the two sessions apart or study a different subject in between.', explanation: 'Similar material learned later competes at retrieval.', source: 'Week 8 notes · p.2' },
    { type: 'case', level: 'hard', bloom: 'Analyse', text: 'Godden and Baddeley’s divers recalled words best when tested where they learned them. What does this suggest for exam preparation?', answer: 'Context acts as a retrieval cue, so practising under exam-like conditions, or in varied contexts, supports recall.', explanation: 'Context-dependent memory links environment to retrieval.', source: 'Reading · Godden and Baddeley, 1975' },
  ],
  'Balanced trees: AVL and B-trees': [
    { type: 'mcq', level: 'easy', bloom: 'Remember', text: 'An AVL tree is rebalanced when a node’s balance factor becomes…', options: ['0', '±1', '±2', 'Any negative number'], answer: '±2', explanation: 'AVL trees allow −1, 0 or +1; ±2 triggers a rotation.', source: 'Lecture 14 slides · p.4' },
    { type: 'applied', level: 'medium', bloom: 'Apply', text: 'Insert 10, 20, 30 into an empty AVL tree. Which rotation fixes it, and which node becomes the root?', answer: 'A single left rotation at 10; 20 becomes the root.', explanation: 'Right-right case: rotate left at the unbalanced node.', source: 'Lecture 14 slides · p.6' },
    { type: 'tf', level: 'easy', bloom: 'Understand', text: 'A B-tree keeps many keys in each node so the tree stays shallow.', options: ['True', 'False'], answer: 'True', explanation: 'Wide nodes reduce height, which means fewer disk reads.', source: 'Week 7 notes · p.4' },
    { type: 'case', level: 'hard', bloom: 'Analyse', text: 'Insert 30, 20, 25 into an empty AVL tree. Why does a single rotation not fix it?', answer: 'It’s a left-right case: you need a left rotation at 20, then a right rotation at 30.', explanation: 'Zig-zag cases need a double rotation.', source: 'Lecture 14 slides · p.8' },
    { type: 'short', level: 'medium', bloom: 'Understand', text: 'Why do databases use B-trees rather than AVL trees for indexes?', answer: 'B-tree nodes match disk blocks and keep the tree shallow, so lookups need fewer disk reads.', explanation: 'Height, not comparisons, dominates cost on disk.', source: 'Week 7 notes · p.5' },
  ],
  'Binary search trees': [
    { type: 'mcq', level: 'easy', bloom: 'Remember', text: 'An in-order traversal of a BST visits keys in…', options: ['Insertion order', 'Ascending order', 'Level order', 'Random order'], answer: 'Ascending order', explanation: 'Left subtree, node, right subtree gives sorted order.', source: 'Lecture 13 slides · p.10' },
    { type: 'applied', level: 'medium', bloom: 'Apply', text: 'Delete 50 from a BST where 50 has two children. Which key replaces it?', answer: 'Its in-order successor: the smallest key in its right subtree.', explanation: 'The successor keeps the BST property.', source: 'Week 6 notes · p.3' },
  ],
  Deadlocks: [
    { type: 'mcq', level: 'easy', bloom: 'Remember', text: 'Which is not one of the four necessary conditions for deadlock?', options: ['Mutual exclusion', 'Hold and wait', 'Preemption', 'Circular wait'], answer: 'Preemption', explanation: 'The condition is no preemption.', source: 'Lecture 15 slides · p.3' },
    { type: 'applied', level: 'hard', bloom: 'Apply', text: 'With Available = (3,3,2), is the system in a safe state for the class example? Give a safe sequence.', answer: 'Yes: P1, P3, P4, P0, P2.', explanation: 'Each process’s need can be met in that order as resources are released.', source: 'Banker’s algorithm worked example · p.2' },
  ],
  // Student CS topics (Data Structures)
  'Stacks and queues': [
    { type: 'mcq', level: 'easy', bloom: 'Remember', text: 'Which structure removes items in first-in, first-out order?', options: ['Stack', 'Queue', 'BST', 'Heap'], answer: 'Queue', explanation: 'A queue adds at the rear and removes from the front (FIFO); a stack is LIFO.', source: 'Week 4 notes · p.2' },
    { type: 'tf', level: 'easy', bloom: 'Understand', text: 'Push and pop on an array-based stack both take O(1) time.', options: ['True', 'False'], answer: 'True', explanation: 'Both work only on the top index.', source: 'Lab 4 sheet · p.1' },
    { type: 'applied', level: 'medium', bloom: 'Apply', text: 'Evaluate the postfix expression 5 3 + 2 * using a stack. What is left on the stack?', answer: '16', explanation: 'Push 5, 3; + gives 8; push 2; * gives 16.', source: 'Week 4 notes · p.3' },
    { type: 'short', level: 'medium', bloom: 'Understand', text: 'Why does a circular queue avoid wasted space in an array?', answer: 'Front and rear wrap around to index 0, so freed slots at the start are reused.', explanation: 'A linear array queue can’t reuse slots before the front.', source: 'Lecture 11 slides · p.9' },
  ],
  Graphs: [
    { type: 'mcq', level: 'easy', bloom: 'Remember', text: 'Breadth-first search uses which structure to hold the frontier?', options: ['Stack', 'Queue', 'Heap', 'Hash table'], answer: 'Queue', explanation: 'BFS visits nodes level by level, so it needs FIFO order.', source: 'Graphs notes · p.4' },
    { type: 'short', level: 'medium', bloom: 'Understand', text: 'When is an adjacency list better than an adjacency matrix?', answer: 'For sparse graphs: it uses O(V + E) space instead of O(V²).', explanation: 'Most real graphs have far fewer edges than V².', source: 'Graphs notes · p.2' },
  ],
  Hashing: [
    { type: 'mcq', level: 'easy', bloom: 'Remember', text: 'Linear probing resolves a collision by…', options: ['Chaining a list', 'Trying the next slot', 'Rehashing the whole table', 'Dropping the key'], answer: 'Trying the next slot', explanation: 'Open addressing with step 1 checks slot h+1, h+2, … until free.', source: 'Hashing notes · p.3' },
    { type: 'tf', level: 'medium', bloom: 'Understand', text: 'A load factor close to 1 makes open addressing faster.', options: ['True', 'False'], answer: 'False', explanation: 'A fuller table means longer probe sequences.', source: 'Hashing notes · p.5' },
  ],
};

const TEMPLATES: Record<QType, (t: string) => Omit<GenQuestion, 'id' | 'topic' | 'level' | 'bloom' | 'source'>> = {
  mcq: (t) => ({ type: 'mcq', text: `Which statement about ${t.toLowerCase()} is correct, according to the lecture notes?`, options: ['The key definition from the notes', 'A common misconception', 'A related but different idea', 'An unrelated idea'], answer: 'The key definition from the notes', explanation: `Taken from how the notes define ${t.toLowerCase()}.` }),
  tf: (t) => ({ type: 'tf', text: `True or false: the main idea of ${t.toLowerCase()} applies only in special cases.`, options: ['True', 'False'], answer: 'False', explanation: 'The notes present it as a general principle.' }),
  short: (t) => ({ type: 'short', text: `In two sentences, explain ${t.toLowerCase()} and give one example from class.`, answer: 'A definition in the notes’ words plus the class example.', explanation: 'Marked on accuracy of the definition and relevance of the example.' }),
  applied: (t) => ({ type: 'applied', text: `Apply ${t.toLowerCase()} to the worked example from the lecture with one value changed. What changes in the result?`, answer: 'The step-by-step result with the changed value.', explanation: 'Tests transfer from the worked example.' }),
  case: (t) => ({ type: 'case', text: `Read the short scenario from the reading. Which idea from ${t.toLowerCase()} best explains it, and why?`, answer: 'Names the idea and links it to the scenario.', explanation: 'Tests analysis rather than recall.' }),
};

/** Questions for the chosen topics, types and difficulty mix, in a stable order. */
export function generateQuestions({ topics, types, difficulty, count, sourceFallback }: { topics: string[]; types: QType[]; difficulty: string; count: number; sourceFallback: string }): GenQuestion[] {
  const wantLevel = (i: number): Level =>
    difficulty === 'mixed' ? (['easy', 'medium', 'medium', 'hard', 'easy'] as Level[])[i % 5] : difficulty === 'adaptive' ? (['easy', 'medium', 'hard'] as Level[])[Math.min(2, Math.floor(i / 3))] : (difficulty as Level);
  const out: GenQuestion[] = [];
  let i = 0;
  let guard = 0;
  while (out.length < count && guard < 200) {
    guard += 1;
    const topic = topics[i % topics.length];
    const type = types[Math.floor(i / topics.length) % types.length];
    const level = wantLevel(out.length);
    const bank = (BANKS[topic] ?? []).filter((q) => q.type === type && !out.some((o) => o.text === q.text));
    const pick = bank.find((q) => q.level === level) ?? bank[0];
    const q = pick ?? { ...TEMPLATES[type](topic), level, bloom: (level === 'easy' ? 'Remember' : level === 'medium' ? 'Understand' : 'Analyse') as GenQuestion['bloom'], source: `${sourceFallback} · ${topic}` };
    out.push({ ...q, level: pick ? pick.level : level, id: `g${out.length + 1}`, topic, text: pick ? q.text : out.some((o) => o.text === q.text) ? `${q.text} (part ${out.length + 1})` : q.text });
    i += 1;
  }
  return out;
}

/** Flashcards from the same banks: front = question or term, back = answer. */
export function generateFlashcards(topics: string[], count: number, style: string, sourceFallback: string) {
  const qs = generateQuestions({ topics, types: ['mcq', 'short', 'tf', 'applied'], difficulty: 'mixed', count, sourceFallback });
  return qs.map((q) => ({ id: q.id, front: style === 'term' ? (q.answer.length < 40 ? q.answer : q.topic) : q.text.replace(/^True or false: /, ''), back: style === 'term' ? q.explanation : q.answer, source: q.source }));
}

/** Timed session plan blocks that add up to the chosen duration. */
export function generateSessionPlan({ topic, minutes, style, include, level, materials }: { topic: string; minutes: number; style: string; include: string[]; level: string; materials: string[] }) {
  const blocks: { title: string; mins: number; detail: string; material?: string }[] = [];
  const add = (title: string, mins: number, detail: string, material?: string) => blocks.push({ title, mins, detail, material });
  if (include.includes('recap')) add('Recap', 5, level === 'revision' ? 'Three quick questions on last session’s ideas' : 'Link to what students already know', materials[1]);
  if (style === 'flipped') add('Check the pre-reading', 10, 'Students answer 3 questions on the reading in pairs', materials[0]);
  const core = style === 'case' ? 'Case discussion' : style === 'active' ? 'Mini-lecture with pauses' : style === 'demo' ? 'Live demo' : 'Lecture';
  add(core, 0, `${topic}: the core idea, built up step by step`, materials[0]);
  if (include.includes('example')) add('Worked example', 10, 'Solve one example together, then a changed version on their own', materials[0]);
  if (include.includes('pair')) add('Think-pair-share', 8, `Pairs explain ${topic.toLowerCase()} to each other using one everyday example`);
  if (include.includes('check')) add('Quick check', 5, '3 questions on the board; students vote, then discuss the most-missed one');
  if (include.includes('exit')) add('Exit ticket', 3, 'One line: the most unclear point today');
  if (include.includes('homework')) add('Set homework', 2, 'Short reading and 2 practice questions', materials[2] ?? materials[0]);
  const used = blocks.reduce((n, b) => n + b.mins, 0);
  const coreIdx = blocks.findIndex((b) => b.mins === 0);
  blocks[coreIdx].mins = Math.max(10, minutes - used);
  let t = 0;
  return blocks.map((b) => {
    const start = t;
    t += b.mins;
    return { ...b, from: start, to: t };
  });
}

/* ───────────── Create Quiz / Create Assignment with KAI (faculty course workspace) ─────────────
 * Units, a per-unit question pool (approved bank items + KAI drafts), the plain-language parsers that
 * "fill the form", and the assignment draft generator. SAMPLE DATA: no AI service is connected.
 */

export type CourseUnit = { no: string; name: string; co: string; keywords: RegExp };

export const COURSE_UNITS: Record<string, CourseUnit[]> = {
  'psy-301': [
    { no: 'Unit 1', name: 'Perception', co: 'CO1', keywords: /percept|gestalt|depth|object recognition|visual/ },
    { no: 'Unit 2', name: 'Attention', co: 'CO1', keywords: /attention|stroop|filter|broadbent|treisman|load theory|inattention|dichotic/ },
    { no: 'Unit 3', name: 'Working memory', co: 'CO2', keywords: /working memory|baddeley|phonological|sketchpad|central executive|episodic buffer|span|short.?term/ },
    { no: 'Unit 4', name: 'Long-term memory: encoding and retrieval', co: 'CO3', keywords: /long.?term|encoding|retrieval|forgetting|interference|levels of processing|spacing|testing effect/ },
    { no: 'Unit 5', name: 'Memory distortions', co: 'CO4', keywords: /false memor|eyewitness|misinformation|distortion|reconstruct/ },
  ],
};

export function unitsFor(courseId: string, topics: { value: string; co: string }[]): CourseUnit[] {
  if (COURSE_UNITS[courseId]) return COURSE_UNITS[courseId];
  return topics.map((t, i) => ({ no: `Unit ${i + 1}`, name: t.value, co: t.co, keywords: new RegExp(t.value.toLowerCase().split(/\W+/).filter((w) => w.length > 4).join('|') || 'zzz') }));
}

export type PoolItem = {
  text: string;
  options?: string[];
  /** index of the correct option in `options` */
  correct?: number;
  answer: string;
  explanation: string;
  bloom: 'Remember' | 'Understand' | 'Apply' | 'Analyse' | 'Evaluate';
  difficulty: 'Easy' | 'Medium' | 'Hard';
  /** In the approved question bank */
  bank?: boolean;
  /** KAI re-solved it and the answer matched; false shows "Check answer" */
  verified: boolean;
  source: string;
  kind: 'mcq' | 'short';
};

const mcq = (text: string, options: string[], correct: number, bloom: PoolItem['bloom'], difficulty: PoolItem['difficulty'], explanation: string, source: string, extra: Partial<PoolItem> = {}): PoolItem => ({
  text,
  options,
  correct,
  answer: options[correct],
  explanation,
  bloom,
  difficulty,
  verified: true,
  source,
  kind: 'mcq',
  ...extra,
});
const short = (text: string, answer: string, bloom: PoolItem['bloom'], difficulty: PoolItem['difficulty'], source: string, extra: Partial<PoolItem> = {}): PoolItem => ({
  text,
  answer,
  explanation: 'Marked on the key idea; wording can differ.',
  bloom,
  difficulty,
  verified: true,
  source,
  kind: 'short',
  ...extra,
});

export const QUIZ_POOL: Record<string, Record<string, PoolItem[]>> = {
  'psy-301': {
    'Unit 3': [
      mcq('Which component of Baddeley’s model holds speech-based information for about two seconds?', ['Phonological loop', 'Visuospatial sketchpad', 'Central executive', 'Episodic buffer'], 0, 'Remember', 'Easy', 'The phonological store holds speech-based material briefly unless it is rehearsed.', 'Question bank · approved 2025', { bank: true }),
      mcq('Cowan’s estimate of working memory capacity is about…', ['2 chunks', '4 chunks', '7 ± 2 items', '12 items'], 1, 'Remember', 'Easy', 'Cowan (2001) revised Miller’s 7 ± 2 down to about four chunks.', 'Question bank · approved 2025', { bank: true }),
      mcq('Saying “the the the” aloud while learning a list mainly disrupts…', ['Visual imagery', 'The phonological loop', 'Long-term retrieval', 'Motor skills'], 1, 'Understand', 'Medium', 'Articulatory suppression blocks rehearsal in the phonological loop.', 'Lecture 14 slides · p.6', { verified: false }),
      mcq('The word-length effect shows that immediate recall is lower for lists of…', ['Long words', 'Short words', 'Concrete words', 'Familiar words'], 0, 'Understand', 'Easy', 'Long words take longer to rehearse, so fewer fit in the loop.', 'Lecture 14 slides · p.5'),
      mcq('Which task loads the central executive the most?', ['Random number generation', 'Repeating one word', 'Tapping a fixed pattern', 'Looking at a picture'], 0, 'Apply', 'Medium', 'Random generation needs constant inhibition of habitual sequences.', 'Week 7 notes · p.3'),
      mcq('Dual-task interference is greatest when both tasks…', ['Use different modalities', 'Use the same subsystem', 'Are well practised', 'Are both easy'], 1, 'Analyse', 'Hard', 'Tasks compete when they draw on the same limited component.', 'Week 7 notes · p.4', { verified: false }),
      mcq('The episodic buffer was added to the model to explain…', ['Binding across subsystems and long-term memory', 'Visual rehearsal', 'Sensory storage', 'Motor learning'], 0, 'Understand', 'Medium', 'The 2000 revision needed a store that binds information into episodes.', 'Lecture 14 slides · p.9'),
      mcq('Patient KF had poor verbal span but normal long-term learning. This suggests…', ['Short- and long-term memory are separate stores', 'Long-term memory needs an intact short-term store', 'The sketchpad is damaged', 'Encoding was shallow'], 0, 'Analyse', 'Hard', 'KF’s pattern challenges the single pathway of the modal model.', 'Reading · Shallice and Warrington, 1970'),
      mcq('Lists of words that sound alike (cat, mat, hat) are…', ['Recalled worse', 'Recalled better', 'Recalled the same', 'Forgotten only in long-term memory'], 0, 'Understand', 'Medium', 'The phonological similarity effect: similar sounds are confused in the loop.', 'Lecture 14 slides · p.6'),
      mcq('Which pair of tasks would interfere least?', ['Verbal span with spatial tapping', 'Two verbal tasks', 'Two spatial tasks', 'Two executive tasks'], 0, 'Apply', 'Medium', 'Different subsystems can work in parallel.', 'Week 7 notes · p.4'),
      mcq('A student holds a phone number while doing mental arithmetic and both suffer. Which component is overloaded?', ['Central executive', 'Visuospatial sketchpad', 'Sensory register', 'Episodic buffer'], 0, 'Apply', 'Hard', 'Arithmetic needs executive control while the loop holds the number.', 'Week 7 notes · p.5', { verified: false }),
      mcq('Reading span tasks measure…', ['Storage plus processing', 'Storage only', 'Processing speed only', 'Long-term recall'], 0, 'Remember', 'Easy', 'Participants read sentences and hold the last word of each.', 'Lecture 14 slides · p.11'),
      short('Explain the role of the episodic buffer in one or two sentences.', 'It binds information from the subsystems and long-term memory into single episodes.', 'Understand', 'Medium', 'Question bank · approved 2025', { bank: true }),
      short('Why do people with a larger working memory span tend to read faster?', 'They can hold more of the sentence while integrating meaning.', 'Analyse', 'Hard', 'Reading · Daneman and Carpenter, 1980'),
      short('Give one everyday example of articulatory suppression and its effect.', 'Repeating a word while memorising a number stops rehearsal, so recall drops.', 'Apply', 'Medium', 'Week 7 notes · p.2', { verified: false }),
    ],
    'Unit 4': [
      mcq('In Craik and Lockhart’s levels of processing, which is the deepest?', ['Structural', 'Phonemic', 'Semantic', 'Visual'], 2, 'Remember', 'Easy', 'Processing meaning leads to the best later recall.', 'Question bank · approved 2025', { bank: true }),
      mcq('Recalling a word better in the room where you learned it is an example of…', ['Encoding specificity', 'Proactive interference', 'Decay', 'Chunking'], 0, 'Understand', 'Easy', 'Retrieval is best when cues match those at encoding.', 'Lecture 17 slides · p.4'),
      mcq('Retroactive interference happens when…', ['New learning disrupts old memories', 'Old learning disrupts new', 'Memories fade with time', 'Cues are missing'], 0, 'Understand', 'Medium', 'Retro = backwards: new material impairs old.', 'Lecture 17 slides · p.7', { verified: false }),
      mcq('The testing effect means that…', ['Retrieval practice improves later recall', 'Re-reading beats testing', 'Tests only raise anxiety', 'Testing helps only easy items'], 0, 'Understand', 'Medium', 'Retrieving strengthens the memory trace more than re-reading.', 'Week 8 notes · p.3'),
      mcq('Spacing study sessions apart…', ['Improves long-term retention', 'Has no effect', 'Helps only for the next day', 'Increases interference'], 0, 'Apply', 'Medium', 'Distributed practice beats massed practice for later tests.', 'Week 8 notes · p.4'),
      mcq('Godden and Baddeley’s divers recalled best where they learned. This shows…', ['Context-dependent memory', 'State-dependent memory', 'Flashbulb memory', 'The serial position effect'], 0, 'Analyse', 'Hard', 'The environment acts as a retrieval cue.', 'Reading · Godden and Baddeley, 1975'),
      mcq('Words judged for how well they describe you are…', ['Remembered better', 'Remembered worse', 'Remembered only briefly', 'Unaffected'], 0, 'Remember', 'Easy', 'The self-reference effect produces deep, elaborate encoding.', 'Lecture 16 slides · p.8'),
      mcq('Tip-of-the-tongue states show that…', ['Partial retrieval is possible', 'Memory is all-or-none', 'Encoding failed', 'Forgetting is decay'], 0, 'Analyse', 'Hard', 'People often recall the first letter or syllable count.', 'Lecture 17 slides · p.10', { verified: false }),
      short('Name one study habit that uses the spacing effect and say why it works.', 'Reviewing notes on three separate days; spaced retrieval strengthens the trace.', 'Apply', 'Medium', 'Week 8 notes · p.4'),
    ],
    'Unit 2': [
      mcq('Broadbent’s filter selects information on the basis of…', ['Physical characteristics', 'Meaning', 'Importance', 'Emotion'], 0, 'Remember', 'Easy', 'Early selection works on physical cues such as ear or voice.', 'Question bank · approved 2025', { bank: true }),
      mcq('Hearing your name in an unattended conversation is a problem for…', ['Early selection', 'Late selection', 'Feature integration', 'Load theory'], 0, 'Understand', 'Medium', 'Meaning broke through a filter that should block it.', 'Lecture 6 slides · p.4'),
      mcq('In Treisman’s model, unattended input is…', ['Weakened, not blocked', 'Completely blocked', 'Fully processed', 'Stored in long-term memory'], 0, 'Understand', 'Medium', 'Attenuation lets important signals through.', 'Lecture 6 slides · p.6', { verified: false }),
      mcq('Missing a gorilla while counting basketball passes is…', ['Inattentional blindness', 'Change blindness', 'Neglect', 'Habituation'], 0, 'Apply', 'Easy', 'Unexpected objects go unseen when attention is engaged elsewhere.', 'Video · Simons and Chabris, 1999'),
      mcq('Load theory predicts distractors are ignored best when perceptual load is…', ['High', 'Low', 'Zero', 'Changing'], 0, 'Analyse', 'Hard', 'High load uses up capacity, leaving none for distractors.', 'Reading · Lavie, 1995'),
      mcq('Stroop interference shows that word reading is…', ['Automatic', 'Controlled', 'Slow', 'Optional'], 0, 'Understand', 'Medium', 'Reading the word cannot be switched off, so it competes with naming the colour.', 'Lab sheet · Stroop task'),
    ],
  },
};

/** Approved + new items for a quiz request, approved bank items first when the bank is a source. */
export function buildQuizDraft(courseId: string, unit: string, unitName: string, opts: { n: number; qtype: string; diff: string; bank: boolean; syllabus: boolean }): PoolItem[] {
  const pool = (QUIZ_POOL[courseId]?.[unit] ?? []).filter((p) => (opts.qtype === 'MCQ' ? p.kind === 'mcq' : opts.qtype === 'Short answer' ? p.kind === 'short' : true));
  const fit = (p: PoolItem) => opts.diff === 'Mixed' || p.difficulty === opts.diff;
  const bank = opts.bank ? pool.filter((p) => p.bank && fit(p)) : [];
  const fresh = opts.syllabus ? [...pool.filter((p) => !p.bank && fit(p)), ...pool.filter((p) => !p.bank && !fit(p))] : [];
  const out = [...bank, ...fresh].slice(0, opts.n);
  // Top up from templates when the unit pool runs out (still New · KAI draft, still needs approval)
  let k = 1;
  while (opts.syllabus && out.length < opts.n) {
    const d = (opts.diff === 'Mixed' ? (['Easy', 'Medium', 'Hard'] as const)[k % 3] : opts.diff) as PoolItem['difficulty'];
    out.push(
      opts.qtype === 'Short answer' || (opts.qtype === 'Mixed' && k % 3 === 0)
        ? short(`In two sentences, explain one idea from ${unitName.toLowerCase()} (${k}) and give an example from class.`, 'A definition in the notes’ words plus the class example.', 'Understand', d, `Approved syllabus · ${unit}`, { verified: false })
        : mcq(`Which statement about ${unitName.toLowerCase()} (${k}) is correct, according to the lecture notes?`, ['The key definition from the notes', 'A common misconception', 'A related but different idea', 'An unrelated idea'], 0, d === 'Hard' ? 'Analyse' : d === 'Medium' ? 'Understand' : 'Remember', d, 'Matches the definition on the lecture slide.', `Approved syllabus · ${unit}`, { verified: false }),
    );
    k += 1;
  }
  return out;
}

/** Another item for "Regenerate": honours the instruction chips where it can. */
export function regenerateItem(courseId: string, unit: string, used: string[], current: PoolItem, instruction: string): PoolItem | null {
  const pool = (QUIZ_POOL[courseId]?.[unit] ?? []).filter((p) => !p.bank && !used.includes(p.text) && p.kind === current.kind);
  const l = instruction.toLowerCase();
  const order = ['Easy', 'Medium', 'Hard'];
  const want = /easier/.test(l) ? order[Math.max(0, order.indexOf(current.difficulty) - 1)] : /harder/.test(l) ? order[Math.min(2, order.indexOf(current.difficulty) + 1)] : null;
  const scenario = /scenario|everyday|applied|real/.test(l);
  const pick =
    (want && pool.find((p) => p.difficulty === want)) ||
    (scenario && pool.find((p) => p.bloom === 'Apply' || p.bloom === 'Analyse')) ||
    pool.find((p) => p.bloom !== current.bloom) ||
    pool[0];
  return pick ? { ...pick, verified: false } : null;
}

const MONTHS3 = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const iso = (d: number, m: number) => `2026-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
const addDays = (isoDate: string, n: number) => {
  const [y, m, d] = isoDate.split('-').map(Number);
  const t = new Date(y, m - 1, d + n);
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;
};

/** Plain-language quiz request → fields. Returns only what it found, plus the words for each. */
export function parseQuizRequest(text: string, units: CourseUnit[]) {
  const l = text.toLowerCase();
  const found: Record<string, string | number> = {};
  const said: string[] = [];
  const n = /(\d+)\s*(?:[a-z-]+\s+){0,2}(questions|qs|mcqs?|items|short|true)/.exec(l);
  if (n) {
    const v = [3, 5, 8, 10, 15, 20].reduce((b, x) => (Math.abs(x - Number(n[1])) < Math.abs(b - Number(n[1])) ? x : b), 5);
    found.n = v;
    said.push(`${v} questions`);
  }
  const um = /unit\s*(\d)/.exec(l);
  const unit = um ? units.find((u) => u.no === `Unit ${um[1]}`) : units.find((u) => u.keywords.test(l));
  if (unit) {
    found.unit = unit.no;
    said.push(unit.no);
  }
  const t = /(?:on|about|covering)\s+([a-z0-9 ’'&-]+?)(?:\s+for\b|\s+opening\b|\s+open\b|\s+due\b|,|\.|$)/.exec(l);
  if (t && !/^unit\s*\d$/.test(t[1].trim())) {
    found.topic = t[1].trim().replace(/^(the|a|an)\s+/, '');
    said.push(`topic “${found.topic}”`);
  }
  const d = /\b(easy|medium|hard|mixed difficulty)\b/.exec(l);
  if (d) {
    found.diff = d[1] === 'mixed difficulty' ? 'Mixed' : d[1][0].toUpperCase() + d[1].slice(1);
    said.push(String(found.diff));
  }
  const ty = /\b(mcqs?|multiple choice|short answer|short|mixed)\b/.exec(l);
  if (ty) {
    found.qtype = /mcq|multiple/.test(ty[1]) ? 'MCQ' : /short/.test(ty[1]) ? 'Short answer' : 'Mixed';
    said.push(String(found.qtype));
  }
  const dv = /(section|division)\s*([ab])\b/.exec(l);
  if (dv) {
    found.div = dv[2].toUpperCase();
    said.push(`Section ${found.div}`);
  }
  const dt = /(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/.exec(l);
  if (dt) {
    found.open = iso(Number(dt[1]), MONTHS3.indexOf(dt[2]) + 1);
    said.push(`opens ${dt[1]} ${dt[2][0].toUpperCase()}${dt[2].slice(1)}`);
  }
  const days = /for\s+(\d+)\s+days?/.exec(l);
  if (days && found.open) {
    found.close = addDays(String(found.open), Number(days[1]));
    said.push(`${days[1]}-day window`);
  }
  const mins = /(\d+)\s*(?:min|minutes)/.exec(l);
  if (mins) {
    found.dur = Number(mins[1]);
    said.push(`${mins[1]} minutes`);
  }
  return { found, said };
}

export type AssignType = 'Assignment' | 'Lab' | 'Mini-project' | 'Report';

/** Plain-language assignment request → fields. */
export function parseAssignmentRequest(text: string, units: CourseUnit[]) {
  const l = text.toLowerCase();
  const found: Record<string, string | number> = {};
  const said: string[] = [];
  const m = /(\d+)\s*-?\s*marks?/.exec(l);
  if (m) {
    found.marks = Number(m[1]);
    said.push(`${m[1]} marks`);
  }
  const ty = /\b(lab|mini.?project|report|assignment)\b/.exec(l);
  if (ty) {
    found.type = /lab/.test(ty[1]) ? 'Lab' : /mini/.test(ty[1]) ? 'Mini-project' : /report/.test(ty[1]) ? 'Report' : 'Assignment';
    said.push(String(found.type));
  }
  const um = /unit\s*(\d)/.exec(l);
  const unit = um ? units.find((u) => u.no === `Unit ${um[1]}`) : units.find((u) => u.keywords.test(l));
  if (unit) {
    found.unit = unit.no;
    said.push(unit.no);
  }
  const t = /(?:on|about|covering)\s+([a-z0-9 ’'&-]+?)(?:\s+due\b|\s+for\b|,|\.|$)/.exec(l);
  if (t) {
    found.topic = t[1].trim().replace(/^(the|a|an)\s+/, '');
    said.push(`topic “${found.topic}”`);
  }
  const dt = /due\s+(?:on\s+)?(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*/.exec(l);
  if (dt) {
    found.due = iso(Number(dt[1]), MONTHS3.indexOf(dt[2]) + 1);
    said.push(`due ${dt[1]} ${dt[2][0].toUpperCase()}${dt[2].slice(1)}`);
  }
  const pair = /\b(pairs?|pair work|groups? of \d)\b/.exec(l);
  if (pair) {
    found.instr = pair[0].startsWith('group') ? `Work in ${pair[0]}` : 'Pair work allowed';
    said.push(String(found.instr).toLowerCase());
  }
  const dv = /(section|division)\s*([ab])\b/.exec(l);
  if (dv) {
    found.div = dv[2].toUpperCase();
    said.push(`Section ${found.div}`);
  }
  return { found, said };
}

export type RubricDraft = { criterion: string; marks: number };

/** The first draft of an assignment for the chosen type, unit and marks. Rubric always adds up to `marks`. */
export function draftAssignment(o: { type: AssignType; unitName: string; topic: string; marks: number; due: string; instr: string; criteria: string; co: string }) {
  const raw = (o.topic || o.unitName).replace(/^(the|a|an)\s+/i, '');
  // Proper names the parser lower-cased
  const focus = raw.replace(/\b(stroop|baddeley|broadbent|treisman|lavie|cowan)\b/gi, (w) => w[0].toUpperCase() + w.slice(1));
  const title = `${o.type} · ${focus[0].toUpperCase()}${focus.slice(1)}`;
  const base: Record<AssignType, { tasks: string[]; deliverables: string; rubric: [string, number][] }> = {
    Assignment: {
      tasks: [`Explain the key model in ${focus} in your own words.`, 'Apply it to one example from your own week, with the date and context.', 'Evaluate one limitation of the model using a study from class.'],
      deliverables: '800 to 1,000 words as one PDF, with references in APA style.',
      rubric: [['Understanding of the model', 0.3], ['Application to the example', 0.3], ['Evaluation with evidence', 0.25], ['Clarity and referencing', 0.15]],
    },
    Lab: {
      tasks: [`Run the ${focus} lab task in pairs: 20 trials per condition.`, 'Record the raw data in the sheet provided and compute each condition mean.', 'Plot the means and explain the difference using the model from class.'],
      deliverables: 'Lab record (method, results table, plot, discussion) plus the data sheet.',
      rubric: [['Method followed', 0.2], ['Data and calculations', 0.35], ['Plot and results', 0.2], ['Discussion', 0.25]],
    },
    'Mini-project': {
      tasks: [`Design a small study on ${focus} with one clear prediction.`, 'Collect data from at least 6 classmates with consent.', 'Present the findings in a 5-minute talk and a short report.'],
      deliverables: 'Project plan, short report (1,500 words) and slides.',
      rubric: [['Research question and prediction', 0.2], ['Design and ethics', 0.25], ['Analysis', 0.3], ['Presentation', 0.25]],
    },
    Report: {
      tasks: [`Read the two assigned papers on ${focus}.`, 'Summarise each paper’s method and main finding.', 'Compare them and say which evidence is stronger, and why.'],
      deliverables: '1,200-word report as one PDF, with references.',
      rubric: [['Summary accuracy', 0.3], ['Comparison', 0.3], ['Critical judgement', 0.25], ['Writing and referencing', 0.15]],
    },
  };
  const b = base[o.type];
  const extraCriteria = o.criteria
    .split(/[,;]/)
    .map((x) => x.trim())
    .filter(Boolean)
    .slice(0, 2);
  const rows: [string, number][] = extraCriteria.length ? [...b.rubric.slice(0, 4 - extraCriteria.length), ...extraCriteria.map((c) => [c[0].toUpperCase() + c.slice(1), 0.2] as [string, number])] : b.rubric;
  const rubric = fitRubric(rows.map(([criterion, w]) => ({ criterion, marks: w })), o.marks);
  const instructions = `${o.marks}-mark ${o.type.toLowerCase()} on ${focus} (${o.unitName}). ${o.instr ? `${o.instr}. ` : ''}Learning outcome: ${o.co}. Work on your own unless stated, and cite every source you use.`;
  return { title, instructions, tasks: b.tasks, deliverables: b.deliverables, rubric };
}

/** Scale weights (or marks) so whole numbers add up exactly to `total`. */
export function fitRubric(rows: RubricDraft[], total: number): RubricDraft[] {
  const sum = rows.reduce((a, r) => a + r.marks, 0) || 1;
  const raw = rows.map((r) => (r.marks / sum) * total);
  const out = raw.map((x) => Math.max(1, Math.floor(x)));
  let left = total - out.reduce((a, b) => a + b, 0);
  const order = raw.map((x, i) => ({ i, f: x - Math.floor(x) })).sort((a, b) => b.f - a.f);
  for (let k = 0; left > 0; k = (k + 1) % out.length, left -= 1) out[order[k].i] += 1;
  for (let k = out.length - 1; left < 0 && k >= 0; k -= 1) {
    while (left < 0 && out[k] > 1) {
      out[k] -= 1;
      left += 1;
    }
  }
  return rows.map((r, i) => ({ ...r, marks: out[i] }));
}

/** "Refine rubric with KAI" chips */
export const RUBRIC_REFINES: { label: string; apply: (rows: RubricDraft[], total: number) => RubricDraft[] }[] = [
  { label: 'Weight application more', apply: (rows, total) => fitRubric(rows.map((r) => ({ ...r, marks: /applic|analysis|data|discussion|comparison/i.test(r.criterion) ? r.marks * 1.6 : r.marks })), total) },
  { label: 'Add a reflection criterion', apply: (rows, total) => (rows.some((r) => /reflection/i.test(r.criterion)) ? rows : fitRubric([...rows, { criterion: 'Reflection on own learning', marks: total * 0.1 }], total)) },
  { label: 'Split marks evenly', apply: (rows, total) => fitRubric(rows.map((r) => ({ ...r, marks: 1 })), total) },
  { label: 'Fewer, broader criteria', apply: (rows, total) => fitRubric(rows.length > 3 ? [...rows.slice(0, 2), { criterion: 'Communication and referencing', marks: rows.slice(2).reduce((a, r) => a + r.marks, 0) }] : rows, total) },
];
