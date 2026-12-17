/**
 * SAMPLE DATA for 04 Generate Quiz (Figma 13:780). Not real records.
 * A small pool of KAI-drafted questions; the screen picks from it to simulate (re)generation.
 */
export type Bloom = 'Remember' | 'Understand' | 'Apply' | 'Analyse';
export type CO = 'CO1' | 'CO2' | 'CO3';
export type SourceId = 'l12' | 'w6' | 'bad' | 'l9';

export type QuizQuestion = {
  id: string;
  bloom: Bloom;
  co: CO;
  source: SourceId;
  /** Where in the source, e.g. "slide 8" */
  location: string;
  stem: string;
  options: [string, string, string, string];
  answer: 0 | 1 | 2 | 3;
  marks: number;
};

export const sampleQuizMeta = {
  title: 'New quiz · Memory systems',
  crumb: 'Courses / Cognitive Psychology / New quiz',
  minutesPerQuestion: 1.5,
};

export const sampleSources: { id: SourceId; label: string; cite: string }[] = [
  { id: 'l12', label: 'Lecture 12 slides', cite: 'Lecture 12' },
  { id: 'w6', label: 'Week 6 notes', cite: 'Week 6 notes' },
  { id: 'bad', label: 'Baddeley (2000)', cite: 'Baddeley (2000)' },
  { id: 'l9', label: 'Lecture 9 slides', cite: 'Lecture 9' },
];

export const sampleBlooms: Bloom[] = ['Remember', 'Understand', 'Apply', 'Analyse'];

export const sampleOutcomes: { id: CO; label: string }[] = [
  { id: 'CO1', label: 'CO1 · Describe cognitive processes' },
  { id: 'CO2', label: 'CO2 · Explain memory models' },
  { id: 'CO3', label: 'CO3 · Apply to cases' },
];

export const sampleDefaults = {
  sources: ['l12', 'w6', 'bad'] as SourceId[],
  count: 10,
  blooms: ['Understand', 'Apply', 'Analyse'] as Bloom[],
  outcomes: ['CO2', 'CO3'] as CO[],
};

export const sampleCoverageNote = 'Matches your Quiz 2 mix. Average difficulty is 0.62, similar to last term.';

export const sampleQuestionPool: QuizQuestion[] = [
  { id: 'q1', bloom: 'Apply', co: 'CO3', source: 'l12', location: 'slide 8', marks: 2,
    stem: 'A student repeats a 7-digit code until dialling it. Which working-memory component is mainly doing the work?',
    options: ['Visuospatial sketchpad', 'Phonological loop', 'Central executive', 'Episodic buffer'], answer: 1 },
  { id: 'q2', bloom: 'Understand', co: 'CO2', source: 'bad', location: 'p.421', marks: 2,
    stem: 'Why did Baddeley add the episodic buffer to the original model?',
    options: ['To explain binding across modalities and with long-term memory', 'To replace the central executive', 'To account for iconic memory', 'To model procedural learning'], answer: 0 },
  { id: 'q3', bloom: 'Analyse', co: 'CO3', source: 'w6', location: 'p.2', marks: 2,
    stem: 'Dual-task results show verbal and spatial tasks interfere less than two verbal tasks. What does this suggest?',
    options: ['A single shared store', 'Separate, limited-capacity subsystems', 'Unlimited working memory', 'Rehearsal is unnecessary'], answer: 1 },
  { id: 'q4', bloom: 'Apply', co: 'CO3', source: 'l12', location: 'slide 14', marks: 2,
    stem: 'A driver mentally rotates a map to match the road ahead. Which component is most involved?',
    options: ['Phonological loop', 'Visuospatial sketchpad', 'Episodic buffer', 'Long-term store'], answer: 1 },
  { id: 'q5', bloom: 'Understand', co: 'CO2', source: 'l12', location: 'slide 5', marks: 2,
    stem: 'What is the main role of the central executive?',
    options: ['Storing sounds briefly', 'Holding images', 'Directing attention and coordinating subsystems', 'Consolidating long-term memories'], answer: 2 },
  { id: 'q6', bloom: 'Apply', co: 'CO3', source: 'w6', location: 'p.4', marks: 2,
    stem: 'Saying "the the the" aloud while reading a word list lowers recall. Which effect is this?',
    options: ['Articulatory suppression', 'Primacy effect', 'Proactive interference', 'Word-length effect'], answer: 0 },
  { id: 'q7', bloom: 'Apply', co: 'CO3', source: 'bad', location: 'p.418', marks: 2,
    stem: 'A patient with amnesia can still hold a short story in mind for a minute. Which component best explains this?',
    options: ['Visuospatial sketchpad', 'Episodic buffer', 'Phonological loop alone', 'Iconic memory'], answer: 1 },
  { id: 'q8', bloom: 'Understand', co: 'CO2', source: 'w6', location: 'p.1', marks: 2,
    stem: 'Why are lists of short words recalled better than lists of long words?',
    options: ['Short words are more meaningful', 'More short words fit in the rehearsal loop', 'Long words use the sketchpad', 'Short words skip encoding'], answer: 1 },
  { id: 'q9', bloom: 'Apply', co: 'CO3', source: 'l12', location: 'slide 19', marks: 2,
    stem: 'A chess player recalls board positions while counting aloud with no loss. What does this show?',
    options: ['Spatial and verbal tasks use separate subsystems', 'Counting improves memory', 'Chess uses the phonological loop', 'Working memory is unlimited'], answer: 0 },
  { id: 'q10', bloom: 'Analyse', co: 'CO2', source: 'bad', location: 'p.423', marks: 2,
    stem: 'Which finding would most challenge the need for an episodic buffer?',
    options: ['Prose recall far exceeding loop capacity', 'Binding of colour and shape failing under load', 'No recall benefit for meaningful sentences over word lists', 'Amnesic patients recalling stories'], answer: 2 },
  { id: 'q11', bloom: 'Remember', co: 'CO1', source: 'l12', location: 'slide 3', marks: 1,
    stem: 'Who proposed the multi-component model of working memory in 1974?',
    options: ['Atkinson and Shiffrin', 'Baddeley and Hitch', 'Craik and Lockhart', 'Miller'], answer: 1 },
  { id: 'q12', bloom: 'Remember', co: 'CO2', source: 'w6', location: 'p.1', marks: 1,
    stem: 'Which component was added to the working-memory model in 2000?',
    options: ['Central executive', 'Phonological loop', 'Episodic buffer', 'Sensory register'], answer: 2 },
  { id: 'q13', bloom: 'Understand', co: 'CO2', source: 'l9', location: 'slide 13', marks: 2,
    stem: 'Why does grouping a phone number as 98-450-12345 make it easier to hold?',
    options: ['It increases sensory memory', 'It reduces the number of chunks', 'It moves it to long-term memory', 'It uses the sketchpad'], answer: 1 },
  { id: 'q14', bloom: 'Apply', co: 'CO3', source: 'l9', location: 'slide 15', marks: 2,
    stem: 'A student remembers "FBICIAUSA" as three acronyms. Which process is this?',
    options: ['Rehearsal', 'Chunking', 'Decay', 'Interference'], answer: 1 },
  { id: 'q15', bloom: 'Analyse', co: 'CO3', source: 'l12', location: 'slide 21', marks: 2,
    stem: 'A task needs holding digits while judging sentence truth. Errors rise mainly on digits. What is the best explanation?',
    options: ['The sketchpad is overloaded', 'The central executive is shared by both tasks', 'Long-term memory is full', 'Chunking failed'], answer: 1 },
  { id: 'q16', bloom: 'Understand', co: 'CO3', source: 'w6', location: 'p.5', marks: 2,
    stem: 'Why might a teacher pause after giving three instructions in a row?',
    options: ['To let students rehearse within limited capacity', 'To reset iconic memory', 'To trigger the primacy effect', 'To strengthen procedural memory'], answer: 0 },
];

/** Initial draft order, matching the Figma screen. */
export const sampleInitialQuestionIds = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10'];
