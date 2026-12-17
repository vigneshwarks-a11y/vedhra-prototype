/**
 * SAMPLE DATA · Question Bank for PSY-301 Cognitive Psychology (Dr. Mallika K). Not real records.
 * Used by /question-bank: the bank itself, KAI generation pools per unit (with the session each draft is
 * drawn from), a past paper to import, variant templates and weak-item statistics from Quiz 1 and Quiz 2.
 */

export type Bloom = 'Remember' | 'Understand' | 'Apply' | 'Analyse' | 'Evaluate' | 'Create';
export type Difficulty = 'Easy' | 'Medium' | 'Hard';
export type QType = 'MCQ' | 'Short answer' | 'Descriptive' | 'Numerical';
export type QStatus = 'Approved' | 'Awaiting approval' | 'Draft · verified' | 'Draft · check answer';
export type CO = 'CO1' | 'CO2' | 'CO3' | 'CO4' | 'CO5';

export const BLOOMS: Bloom[] = ['Remember', 'Understand', 'Apply', 'Analyse', 'Evaluate', 'Create'];
export const DIFFICULTIES: Difficulty[] = ['Easy', 'Medium', 'Hard'];
export const TYPES: QType[] = ['MCQ', 'Short answer', 'Descriptive', 'Numerical'];
export const STATUSES: QStatus[] = ['Approved', 'Awaiting approval', 'Draft · verified', 'Draft · check answer'];

export const COURSE = { id: 'psy-301', code: 'PSY-301', title: 'Cognitive Psychology', faculty: 'Dr. Mallika K' };

export const OUTCOMES: { id: CO; label: string; target: number }[] = [
  { id: 'CO1', label: 'Explain how sensory memory and attention select information', target: 8 },
  { id: 'CO2', label: 'Apply the working memory model to everyday tasks', target: 8 },
  { id: 'CO3', label: 'Analyse encoding, storage and retrieval in long-term memory', target: 8 },
  { id: 'CO4', label: 'Evaluate memory errors in everyday and legal settings', target: 6 },
  { id: 'CO5', label: 'Design simple studies on memory and attention', target: 6 },
];

export type Unit = { no: number; name: string; co: CO; sessions: { n: number; title: string }[] };

export const UNITS: Unit[] = [
  { no: 1, name: 'Foundations and sensory memory', co: 'CO1', sessions: [{ n: 2, title: 'Sensory memory: iconic and echoic' }, { n: 3, title: 'Sperling’s partial report' }, { n: 4, title: 'Pattern recognition' }] },
  { no: 2, name: 'Attention', co: 'CO1', sessions: [{ n: 5, title: 'Filter models of selective attention' }, { n: 6, title: 'Divided attention and multitasking' }, { n: 7, title: 'Inattentional and change blindness' }] },
  { no: 3, name: 'Working memory', co: 'CO2', sessions: [{ n: 12, title: 'Baddeley and Hitch model' }, { n: 13, title: 'Phonological loop and sketchpad' }, { n: 14, title: 'Central executive' }, { n: 15, title: 'Episodic buffer and capacity limits' }] },
  { no: 4, name: 'Long-term memory', co: 'CO3', sessions: [{ n: 16, title: 'Encoding and levels of processing' }, { n: 17, title: 'Episodic and semantic memory' }, { n: 18, title: 'Retrieval and forgetting' }] },
  { no: 5, name: 'Memory in everyday life', co: 'CO4', sessions: [{ n: 20, title: 'False memories' }, { n: 21, title: 'Eyewitness testimony' }, { n: 22, title: 'Designing a memory study' }] },
];

export const unitLabel = (n: number) => `Unit ${n} · ${UNITS.find((u) => u.no === n)?.name ?? ''}`;

export type BankQuestion = {
  id: string;
  text: string;
  unit: number;
  co: CO;
  bloom: Bloom;
  difficulty: Difficulty;
  type: QType;
  marks: number;
  topic: string;
  status: QStatus;
  options?: string[];
  /** Index into options for MCQ, model answer otherwise */
  answer: number | string;
  why: string;
  usedIn: string;
  origin: 'faculty' | 'kai' | 'imported' | 'variant' | 'revision';
  /** "Drawn from Session N · title" for KAI drafts */
  drawnFrom?: string;
  variantOf?: string;
};

const q = (b: Omit<BankQuestion, 'marks' | 'origin'> & Partial<Pick<BankQuestion, 'marks' | 'origin'>>): BankQuestion => ({
  marks: b.type === 'MCQ' ? 1 : b.type === 'Descriptive' ? 5 : b.type === 'Numerical' ? 2 : 3,
  origin: 'faculty',
  ...b,
});

export const seedBank: BankQuestion[] = [
  q({ id: 'B101', unit: 1, co: 'CO1', bloom: 'Remember', difficulty: 'Easy', type: 'MCQ', topic: 'Sensory memory', status: 'Approved', usedIn: 'Quiz 1', text: 'What is the approximate duration of iconic memory?', options: ['About 25 ms', 'About 250 to 500 ms', 'About 2 seconds', 'About 20 seconds'], answer: 1, why: 'Sperling’s partial report studies show iconic traces fade within about half a second.' }),
  q({ id: 'B102', unit: 1, co: 'CO1', bloom: 'Apply', difficulty: 'Medium', type: 'Numerical', topic: 'Sensory memory', status: 'Approved', usedIn: 'Quiz 1, Mid-sem 2025', text: 'In a partial report trial with a 3 × 4 letter grid, a participant recalls 3 of the 4 letters in the cued row. Estimate how many letters were available in iconic memory.', answer: '9 letters (3 of 4 = 75% of 12)', why: 'Partial report estimates availability as the proportion recalled from the cued row times the whole array.' }),
  q({ id: 'B103', unit: 1, co: 'CO1', bloom: 'Understand', difficulty: 'Easy', type: 'Short answer', topic: 'Sensory memory', status: 'Approved', usedIn: 'Not used yet', text: 'Explain why echoic memory lasts longer than iconic memory.', answer: 'Speech unfolds over time, so the auditory store must hold sound for a few seconds to integrate it.', why: 'Echoic memory holds about 2 to 4 seconds of sound.' }),
  q({ id: 'B104', unit: 2, co: 'CO1', bloom: 'Understand', difficulty: 'Medium', type: 'Short answer', topic: 'Selective attention', status: 'Approved', usedIn: 'Quiz 1', text: 'Explain the difference between early and late selection theories of attention.', answer: 'Early selection filters before meaning is processed; late selection after meaning is processed.', why: 'Broadbent versus Deutsch and Deutsch.' }),
  q({ id: 'B105', unit: 2, co: 'CO1', bloom: 'Analyse', difficulty: 'Hard', type: 'Descriptive', topic: 'Selective attention', status: 'Approved', usedIn: 'Quiz 1, Mid-sem 2025', text: 'Why does the cocktail party effect challenge Broadbent’s filter model? Use one study as evidence.', answer: 'Meaningful unattended input (your own name) still breaks through, so some semantic processing happens before the filter. Moray (1959).', why: 'Shows the unattended channel is not fully blocked.' }),
  q({ id: 'B106', unit: 2, co: 'CO1', bloom: 'Apply', difficulty: 'Easy', type: 'MCQ', topic: 'Divided attention', status: 'Approved', usedIn: 'Quiz 1 · Q4', text: 'A driver misses a cyclist while talking on the phone. Which concept best explains this?', options: ['Change blindness', 'Inattentional blindness', 'Iconic decay', 'Proactive interference'], answer: 1, why: 'Attention is taken by the call, so an unexpected object in plain view is not noticed.' }),
  q({ id: 'B107', unit: 2, co: 'CO1', bloom: 'Remember', difficulty: 'Easy', type: 'MCQ', topic: 'Selective attention', status: 'Approved', usedIn: 'Quiz 1 · Q7', text: 'In Broadbent’s model, where does the filter act?', options: ['After meaning is analysed', 'Before meaning is analysed', 'Only on visual input', 'In long-term memory'], answer: 1, why: 'Broadbent proposed an early filter based on physical features.' }),
  q({ id: 'B201', unit: 3, co: 'CO2', bloom: 'Remember', difficulty: 'Easy', type: 'MCQ', topic: 'Phonological loop', status: 'Approved', usedIn: 'Quiz 2 · Q1', text: 'Which component of Baddeley’s model stores verbal information for a short time?', options: ['Visuospatial sketchpad', 'Central executive', 'Phonological store', 'Episodic buffer'], answer: 2, why: 'The phonological store holds speech-based information for about two seconds unless rehearsed.' }),
  q({ id: 'B202', unit: 3, co: 'CO2', bloom: 'Apply', difficulty: 'Medium', type: 'MCQ', topic: 'Phonological loop', status: 'Approved', usedIn: 'Quiz 2 · Q2', text: 'A student repeats a phone number under her breath to remember it. Which process is this?', options: ['Chunking', 'Articulatory rehearsal', 'Elaborative encoding', 'Retrieval practice'], answer: 1, why: 'Repeating refreshes the number in the phonological store through the articulatory control process.' }),
  q({ id: 'B203', unit: 3, co: 'CO2', bloom: 'Analyse', difficulty: 'Hard', type: 'Short answer', topic: 'Dual-task studies', status: 'Approved', usedIn: 'Quiz 2 · Q3', text: 'Why does articulatory suppression reduce recall of word lists but not of shapes?', answer: 'Suppression occupies rehearsal, so words cannot be refreshed; shapes are held in the sketchpad, which suppression does not load.', why: 'Dual-task evidence for separate verbal and visuospatial subsystems.' }),
  q({ id: 'B204', unit: 3, co: 'CO2', bloom: 'Understand', difficulty: 'Medium', type: 'MCQ', topic: 'Episodic buffer', status: 'Approved', usedIn: 'Quiz 2 · Q5', text: 'What does the episodic buffer do in Baddeley’s model?', options: ['Replaces the central executive', 'Binds information from the subsystems and long-term memory into episodes', 'Stores sounds for about two seconds', 'Holds images for spatial tasks'], answer: 1, why: 'Added in 2000 to explain how information from different sources is integrated.' }),
  q({ id: 'B205', unit: 3, co: 'CO2', bloom: 'Remember', difficulty: 'Easy', type: 'MCQ', topic: 'Capacity limits', status: 'Approved', usedIn: 'Practice quiz', text: 'According to Cowan, about how many chunks can working memory hold?', options: ['About 2', 'About 4', 'About 7', 'About 12'], answer: 1, why: 'Cowan (2001) revised Miller’s 7 ± 2 to about 4 chunks.' }),
  q({ id: 'B206', unit: 3, co: 'CO2', bloom: 'Create', difficulty: 'Hard', type: 'Descriptive', topic: 'Dual-task studies', status: 'Draft · check answer', origin: 'kai', usedIn: 'Not used yet', drawnFrom: 'Session 14 · Central executive', text: 'Design a dual-task study that separates the visuospatial sketchpad from the central executive.', answer: 'Spatial tapping with and without random number generation, comparing spatial span across conditions.', why: 'A good design isolates one subsystem per secondary task and names the measure and predicted pattern.' }),
  q({ id: 'B207', unit: 3, co: 'CO2', bloom: 'Apply', difficulty: 'Medium', type: 'MCQ', topic: 'Visuospatial sketchpad', status: 'Draft · verified', origin: 'kai', usedIn: 'Not used yet', drawnFrom: 'Session 13 · Phonological loop and sketchpad', text: 'Which working memory component holds the layout of a room you have just left?', options: ['Phonological loop', 'Visuospatial sketchpad', 'Episodic buffer', 'Long-term memory only'], answer: 1, why: 'Spatial layout is visuospatial information.' }),
  q({ id: 'B301', unit: 4, co: 'CO3', bloom: 'Understand', difficulty: 'Easy', type: 'MCQ', topic: 'Levels of processing', status: 'Approved', usedIn: 'Not used yet', text: 'According to levels of processing, which task leads to the best recall of a word?', options: ['Counting its letters', 'Judging if it rhymes with “cat”', 'Deciding if it fits a sentence', 'Saying whether it is in capitals'], answer: 2, why: 'Semantic (deep) processing gives stronger traces than structural or phonemic processing.' }),
  q({ id: 'B302', unit: 4, co: 'CO3', bloom: 'Analyse', difficulty: 'Medium', type: 'Short answer', topic: 'Episodic and semantic memory', status: 'Awaiting approval', origin: 'kai', usedIn: 'Not used yet', drawnFrom: 'Session 17 · Episodic and semantic memory', text: 'A patient cannot remember yesterday’s visit but knows that Delhi is India’s capital. Which memory systems are affected and spared?', answer: 'Episodic memory is impaired; semantic memory is spared.', why: 'Dissociation between personal events and general knowledge.' }),
  q({ id: 'B303', unit: 4, co: 'CO3', bloom: 'Apply', difficulty: 'Medium', type: 'MCQ', topic: 'Retrieval and forgetting', status: 'Approved', usedIn: 'Not used yet', text: 'You learn Spanish then Italian, and later mix Italian words into your Spanish. Which effect is this?', options: ['Proactive interference', 'Retroactive interference', 'Encoding specificity', 'Decay'], answer: 1, why: 'Newer learning (Italian) disrupts recall of older learning (Spanish).' }),
  q({ id: 'B304', unit: 4, co: 'CO3', bloom: 'Evaluate', difficulty: 'Hard', type: 'Descriptive', topic: 'Retrieval and forgetting', status: 'Approved', usedIn: 'Mid-sem 2025', text: 'Evaluate the claim that forgetting is mainly caused by decay. Use two lines of evidence.', answer: 'Interference and cue-dependent forgetting explain most findings; decay is hard to test because time and interference are confounded.', why: 'Jenkins and Dallenbach; Tulving’s cue-dependent forgetting.' }),
  q({ id: 'B305', unit: 4, co: 'CO3', bloom: 'Remember', difficulty: 'Easy', type: 'MCQ', topic: 'Encoding', status: 'Draft · verified', origin: 'kai', usedIn: 'Not used yet', drawnFrom: 'Session 16 · Encoding and levels of processing', text: 'Which of these is an example of elaborative rehearsal?', options: ['Repeating a word aloud', 'Linking a new word to a personal memory', 'Copying a word five times', 'Reading a word in capitals'], answer: 1, why: 'Elaboration connects new information to existing knowledge.' }),
  q({ id: 'B401', unit: 5, co: 'CO4', bloom: 'Analyse', difficulty: 'Medium', type: 'Short answer', topic: 'Eyewitness testimony', status: 'Approved', usedIn: 'Not used yet', text: 'Why did “smashed” lead to higher speed estimates than “hit” in Loftus and Palmer (1974)?', answer: 'The verb changed how the event was reconstructed at retrieval (leading question).', why: 'Post-event information alters the memory trace or the response.' }),
  q({ id: 'B402', unit: 5, co: 'CO4', bloom: 'Evaluate', difficulty: 'Hard', type: 'Descriptive', topic: 'False memories', status: 'Draft · check answer', origin: 'kai', usedIn: 'Not used yet', drawnFrom: 'Session 20 · False memories', text: 'Evaluate the ecological validity of the “lost in the mall” study for courtroom memory.', answer: 'High realism of the implanted event but ethical limits on trauma; generalising to court testimony needs care.', why: 'Weigh realism against what could not be tested.' }),
  q({ id: 'B501', unit: 5, co: 'CO5', bloom: 'Create', difficulty: 'Hard', type: 'Descriptive', topic: 'Designing a memory study', status: 'Approved', usedIn: 'Not used yet', text: 'Design a simple experiment testing whether background music affects recall of a word list. Name the IV, DV and one control.', answer: 'IV: music vs silence; DV: words recalled; control: same list length and study time.', why: 'Checks the basics of experimental design.' }),
];

/* ─────────────── KAI generation pools, per unit ─────────────── */
export type GenDraft = Omit<BankQuestion, 'id' | 'status' | 'usedIn' | 'origin'> & { alt?: Omit<GenDraft, 'alt'> };

const g = (d: Omit<GenDraft, 'marks'> & { marks?: number }): GenDraft => ({ marks: d.type === 'MCQ' ? 1 : d.type === 'Descriptive' ? 5 : d.type === 'Numerical' ? 2 : 3, ...d });

export const genPools: Record<number, GenDraft[]> = {
  3: [
    g({ unit: 3, co: 'CO2', bloom: 'Apply', difficulty: 'Medium', type: 'MCQ', topic: 'Phonological loop', drawnFrom: 'Session 13 · Phonological loop and sketchpad', text: 'Words like “man, cap, mad, map” are recalled worse than “pit, day, cow, sup”. Which effect is this?', options: ['Word length effect', 'Phonological similarity effect', 'Serial position effect', 'Primacy effect'], answer: 1, why: 'Similar-sounding words are confused in the phonological store.', alt: { unit: 3, co: 'CO2', bloom: 'Apply', difficulty: 'Medium', type: 'MCQ', marks: 1, topic: 'Phonological loop', drawnFrom: 'Session 13 · Phonological loop and sketchpad', text: 'A list of rhyming words is harder to recall in order than a list of unrelated words. What explains this?', options: ['Decay in the sketchpad', 'Phonological similarity in the store', 'Limited central executive capacity', 'Interference from long-term memory'], answer: 1, why: 'Items that sound alike are confused in the phonological store.' } }),
    g({ unit: 3, co: 'CO2', bloom: 'Understand', difficulty: 'Easy', type: 'MCQ', topic: 'Episodic buffer', drawnFrom: 'Session 15 · Episodic buffer and capacity limits', text: 'Why did Baddeley add the episodic buffer to the model in 2000?', options: ['To replace the central executive', 'To explain how information from different stores is combined', 'To store sounds longer', 'To explain sensory memory'], answer: 1, why: 'The buffer binds information from the subsystems and long-term memory.' }),
    g({ unit: 3, co: 'CO2', bloom: 'Remember', difficulty: 'Easy', type: 'MCQ', topic: 'Phonological loop', drawnFrom: 'Session 12 · Baddeley and Hitch model', text: 'Which component of Baddeley’s model holds verbal information for a short time?', options: ['Visuospatial sketchpad', 'Central executive', 'Phonological store', 'Episodic buffer'], answer: 2, why: 'The phonological store holds speech-based material for about two seconds.' }),
    g({ unit: 3, co: 'CO2', bloom: 'Apply', difficulty: 'Hard', type: 'MCQ', topic: 'Dual-task studies', drawnFrom: 'Session 14 · Central executive', text: 'Participants generate random numbers while sorting cards by colour. Sorting slows down most. Which component is overloaded?', options: ['Phonological store', 'Visuospatial sketchpad', 'Central executive', 'Episodic buffer'], answer: 2, why: 'Random generation and rule-based sorting both need executive control.' }),
    g({ unit: 3, co: 'CO2', bloom: 'Analyse', difficulty: 'Medium', type: 'Short answer', topic: 'Capacity limits', drawnFrom: 'Session 15 · Episodic buffer and capacity limits', text: 'Why do people with a larger working memory span tend to read faster?', answer: 'They can hold more of the sentence while integrating meaning.', why: 'Daneman and Carpenter (1980).' }),
    g({ unit: 3, co: 'CO2', bloom: 'Evaluate', difficulty: 'Hard', type: 'Descriptive', topic: 'Baddeley and Hitch model', drawnFrom: 'Session 12 · Baddeley and Hitch model', text: 'Evaluate one strength and one weakness of the central executive as an explanation.', answer: 'Strength: explains dual-task coordination. Weakness: vague, risks being a homunculus.', why: 'Balance evidence with conceptual limits.' }),
  ],
  4: [
    g({ unit: 4, co: 'CO3', bloom: 'Apply', difficulty: 'Medium', type: 'MCQ', topic: 'Encoding specificity', drawnFrom: 'Session 18 · Retrieval and forgetting', text: 'Divers who learn words underwater recall them best underwater. Which principle explains this?', options: ['Levels of processing', 'Encoding specificity (context-dependent memory)', 'Retroactive interference', 'Decay'], answer: 1, why: 'Godden and Baddeley (1975): matching context at encoding and retrieval helps recall.' }),
    g({ unit: 4, co: 'CO3', bloom: 'Understand', difficulty: 'Easy', type: 'MCQ', topic: 'Episodic and semantic memory', drawnFrom: 'Session 17 · Episodic and semantic memory', text: 'Remembering your first day at college is an example of which memory?', options: ['Semantic', 'Procedural', 'Episodic', 'Iconic'], answer: 2, why: 'Personal events tied to a time and place are episodic.' }),
    g({ unit: 4, co: 'CO3', bloom: 'Analyse', difficulty: 'Hard', type: 'Short answer', topic: 'Levels of processing', drawnFrom: 'Session 16 · Encoding and levels of processing', text: 'Why is “depth” hard to measure independently in the levels of processing account?', answer: 'Depth is often defined by recall, so the argument becomes circular.', why: 'A known criticism of Craik and Lockhart (1972).' }),
    g({ unit: 4, co: 'CO3', bloom: 'Apply', difficulty: 'Medium', type: 'MCQ', topic: 'Retrieval and forgetting', drawnFrom: 'Session 18 · Retrieval and forgetting', text: 'You learn Spanish then Italian, and later mix Italian words into your Spanish. Which effect is this?', options: ['Proactive interference', 'Retroactive interference', 'Encoding specificity', 'Decay'], answer: 1, why: 'Newer learning disrupts recall of older learning.' }),
    g({ unit: 4, co: 'CO3', bloom: 'Remember', difficulty: 'Easy', type: 'MCQ', topic: 'Encoding', drawnFrom: 'Session 16 · Encoding and levels of processing', text: 'Which process moves information into long-term memory most reliably?', options: ['Maintenance rehearsal only', 'Elaborative rehearsal', 'Iconic storage', 'Articulatory suppression'], answer: 1, why: 'Linking to existing knowledge gives durable traces.' }),
  ],
  1: [
    g({ unit: 1, co: 'CO1', bloom: 'Apply', difficulty: 'Medium', type: 'Numerical', topic: 'Sensory memory', drawnFrom: 'Session 3 · Sperling’s partial report', text: 'With a 4 × 4 letter grid, a participant recalls 2 of 4 letters in the cued row. Estimate the letters available.', answer: '8 letters (50% of 16)', why: 'Proportion recalled from the cued row × array size.' }),
    g({ unit: 1, co: 'CO1', bloom: 'Remember', difficulty: 'Easy', type: 'MCQ', topic: 'Sensory memory', drawnFrom: 'Session 2 · Sensory memory: iconic and echoic', text: 'Echoic memory stores which kind of information?', options: ['Visual', 'Auditory', 'Tactile', 'Semantic'], answer: 1, why: 'Echoic memory is the auditory sensory store.' }),
    g({ unit: 1, co: 'CO1', bloom: 'Understand', difficulty: 'Medium', type: 'Short answer', topic: 'Pattern recognition', drawnFrom: 'Session 4 · Pattern recognition', text: 'Explain the word superiority effect in one or two sentences.', answer: 'Letters are recognised faster within real words than alone, showing top-down processing.', why: 'Reicher (1969).' }),
  ],
  2: [
    g({ unit: 2, co: 'CO1', bloom: 'Apply', difficulty: 'Medium', type: 'MCQ', topic: 'Divided attention', drawnFrom: 'Session 6 · Divided attention and multitasking', text: 'Texting while walking slows walking more than listening to music does. Why?', options: ['Both tasks use visual and manual resources', 'Music is ignored completely', 'Walking is automatic', 'Texting uses only memory'], answer: 0, why: 'Tasks that share modalities interfere more (multiple resource theory).' }),
    g({ unit: 2, co: 'CO1', bloom: 'Understand', difficulty: 'Easy', type: 'MCQ', topic: 'Change blindness', drawnFrom: 'Session 7 · Inattentional and change blindness', text: 'Failing to notice that a conversation partner was swapped mid-conversation is called…', options: ['Inattentional blindness', 'Change blindness', 'Attentional blink', 'Iconic decay'], answer: 1, why: 'Simons and Levin (1998): changes across a disruption go unnoticed.' }),
    g({ unit: 2, co: 'CO1', bloom: 'Analyse', difficulty: 'Hard', type: 'Short answer', topic: 'Selective attention', drawnFrom: 'Session 5 · Filter models of selective attention', text: 'How does Treisman’s attenuation model explain why your name breaks through an unattended channel?', answer: 'The unattended channel is turned down, not blocked; words with low thresholds such as your name still reach awareness.', why: 'Attenuation plus a dictionary of thresholds.' }),
  ],
  5: [
    g({ unit: 5, co: 'CO4', bloom: 'Evaluate', difficulty: 'Medium', type: 'Short answer', topic: 'Eyewitness testimony', drawnFrom: 'Session 21 · Eyewitness testimony', text: 'Give one reason a confident eyewitness can still be wrong.', answer: 'Confidence can grow from feedback after the identification, without accuracy changing.', why: 'Post-identification feedback effect.' }),
    g({ unit: 5, co: 'CO5', bloom: 'Create', difficulty: 'Hard', type: 'Descriptive', topic: 'Designing a memory study', drawnFrom: 'Session 22 · Designing a memory study', text: 'Design a study testing whether retrieval practice beats rereading for a week-later test. Name IV, DV, design and one control.', answer: 'IV: retrieval practice vs rereading; DV: recall after 7 days; between-subjects; control: equal study time.', why: 'The testing effect (Roediger and Karpicke, 2006).' }),
    g({ unit: 5, co: 'CO4', bloom: 'Analyse', difficulty: 'Medium', type: 'MCQ', topic: 'False memories', drawnFrom: 'Session 20 · False memories', text: 'After studying “bed, rest, tired, dream”, people often “remember” the word “sleep”. Which paradigm shows this?', options: ['Partial report', 'DRM paradigm', 'Dual-task paradigm', 'Levels of processing'], answer: 1, why: 'Deese–Roediger–McDermott lists produce false recall of the lure.' }),
  ],
};

/* ─────────────── Import paper: PSY-301 mid-sem 2025 (sample) ─────────────── */
export const samplePaper = `Q1. Define iconic memory and state its approximate duration. [2 marks]
Q2. Explain the difference between early and late selection theories of attention. [3 marks]
Q3. A participant recalls 3 of 4 letters in the cued row of a 3 × 4 grid. Estimate the letters available in iconic memory. [2 marks]
Q4. Why does articulatory suppression reduce recall of word lists but not of shapes? [3 marks]
Q5. Evaluate the claim that forgetting is mainly caused by decay, with evidence. [5 marks]
Q6. Describe the Loftus and Palmer (1974) study and what it shows about leading questions. [5 marks]
Q7. Which component of working memory coordinates attention between tasks? (a) phonological loop (b) central executive (c) sketchpad (d) episodic buffer [1 mark]`;

/* ─────────────── Weak items: facility = share correct, discrimination = top vs bottom groups ─────────────── */
export type WeakItem = {
  id: string;
  short: string;
  usedIn: string;
  facility: number;
  discrimination: number;
  suggestion: 'Reword' | 'Replace' | 'Keep';
  note: string;
  revised?: string;
  /** % of students who chose each option (same order as the question's options), from the quiz it was used in */
  picks?: number[];
};

export const weakItems: WeakItem[] = [
  { id: 'B106', short: 'Driver misses a cyclist while on the phone', usedIn: 'Quiz 1 · Q4', facility: 0.94, discrimination: 0.08, suggestion: 'Replace', picks: [3, 94, 1, 2], note: 'Too easy to separate stronger and weaker students. Replace with a scenario that contrasts change and inattentional blindness.', revised: 'A spectator watching a basketball pass count does not notice a person in a gorilla suit walk through. A week later, she does not notice that the referee was swapped at half-time. Which concept explains each?' },
  { id: 'B204', short: 'What the episodic buffer does', usedIn: 'Quiz 2 · Q5', facility: 0.38, discrimination: 0.12, suggestion: 'Reword', picks: [41, 38, 12, 9], note: 'Strong students also chose “Replaces the central executive”. The option reads as plausible. Reword the stem and that option.', revised: 'In Baddeley’s 2000 update, what does the episodic buffer add to working memory? (It does not replace any existing component.)' },
  { id: 'B107', short: 'Where Broadbent’s filter acts', usedIn: 'Quiz 1 · Q7', facility: 0.62, discrimination: 0.36, suggestion: 'Keep', picks: [38, 62, 0, 0], note: 'Works well. 38% chose “after meaning”: teach the contrast with Deutsch and Deutsch, don’t reword.' },
  { id: 'B201', short: 'Component that stores verbal information', usedIn: 'Quiz 2 · Q1', facility: 0.71, discrimination: 0.41, suggestion: 'Keep', picks: [9, 12, 71, 8], note: 'Good item. Keep.' },
];

/* ─────────────── Make variants: per-division versions ─────────────── */
export type Variant = { division: string; text: string; options?: string[]; answer: number | string; change: string };

export const variantTemplates: Record<string, Variant[]> = {
  B102: [
    { division: 'Division A', text: 'In a partial report trial with a 3 × 4 letter grid, a participant recalls 2 of the 4 letters in the cued row. Estimate how many letters were available in iconic memory.', answer: '6 letters (2 of 4 = 50% of 12)', change: 'Numbers changed · answer re-computed ✓' },
    { division: 'Division B', text: 'In a partial report trial with a 4 × 4 letter grid, a participant recalls 3 of the 4 letters in the cued row. Estimate how many letters were available in iconic memory.', answer: '12 letters (3 of 4 = 75% of 16)', change: 'Numbers changed · answer re-computed ✓' },
  ],
  B202: [
    { division: 'Division A', text: 'Before writing it down, Kavya keeps saying a bus route number to herself. Which process is this?', options: ['Chunking', 'Articulatory rehearsal', 'Elaborative encoding', 'Retrieval practice'], answer: 1, change: 'Scenario reworded · same options and answer' },
    { division: 'Division B', text: 'A waiter repeats an order silently until he reaches the kitchen. Which process keeps the order available?', options: ['Elaborative encoding', 'Chunking', 'Articulatory rehearsal', 'Retrieval practice'], answer: 2, change: 'Scenario reworded · options shuffled · answer re-checked ✓' },
  ],
  B303: [
    { division: 'Division A', text: 'You learn a new phone PIN, and later type parts of it when entering your old bank PIN. Which effect is this?', options: ['Proactive interference', 'Retroactive interference', 'Encoding specificity', 'Decay'], answer: 1, change: 'Scenario reworded · same answer' },
    { division: 'Division B', text: 'After moving flats, you write your new address when asked for your old one. Which effect is this?', options: ['Retroactive interference', 'Proactive interference', 'Decay', 'Encoding specificity'], answer: 0, change: 'Scenario reworded · options shuffled · answer re-checked ✓' },
  ],
};
