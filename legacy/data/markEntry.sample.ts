/**
 * SAMPLE DATA for 14 Mark Entry (Figma 22:2565). Not real records.
 * Values are what KAI read from the photo of the mark register; the faculty confirms every score.
 */
export type ComponentKey = 'quiz' | 'assign' | 'mid';

export const sampleComponents: { key: ComponentKey; label: string; short: string; max: number }[] = [
  { key: 'quiz', label: 'Quiz', short: 'Quiz', max: 10 },
  { key: 'assign', label: 'Assignment', short: 'Assign.', max: 15 },
  { key: 'mid', label: 'Mid-term', short: 'Mid-term', max: 25 },
];

export const sampleEntryMeta = {
  code: 'PSY-301',
  course: 'Cognitive Psychology',
  section: 'Section A',
  program: 'BA Psychology',
  semester: '3 · Section A',
  format: 'Written + Quiz',
  components: 'Quiz 10 · Assignment 15 · Mid-term 25',
  maximum: 50,
  importFile: 'IMG_2041.jpg',
  draftSavedAt: '10:14',
};

export type EntryStudent = { id: string; name: string; roll: string; marks: Record<ComponentKey, string> };

export const sampleEntryStudents: EntryStudent[] = [
  { id: 's1', name: 'Aarav Mehta', roll: 'PSY23-014', marks: { quiz: '8', assign: '11', mid: '19' } },
  { id: 's2', name: 'Niharika S', roll: 'PSY23-031', marks: { quiz: '9', assign: '12', mid: '21' } },
  { id: 's3', name: 'Rohan Iyer', roll: 'PSY23-007', marks: { quiz: '7', assign: '13', mid: '27' } },
  { id: 's4', name: 'Kavya Raman', roll: 'PSY23-022', marks: { quiz: '10', assign: '14', mid: '23' } },
  { id: 's5', name: 'Ishaan Kapoor', roll: 'PSY23-045', marks: { quiz: '8', assign: '12', mid: '20' } },
  { id: 's6', name: 'Meera Pillai', roll: 'PSY23-052', marks: { quiz: '10', assign: '15', mid: '24' } },
  { id: 's7', name: 'Tanvi Deshpande', roll: 'PSY23-018', marks: { quiz: '7', assign: '1?', mid: '18' } },
  { id: 's8', name: 'Farhan Qureshi', roll: 'PSY23-036', marks: { quiz: '9', assign: '14', mid: '22' } },
];

/** Cells KAI flagged while reading the photo, with why and where it looked. */
export type KaiFlag = {
  studentId: string;
  component: ComponentKey;
  title: string;
  body: string;
  source: string;
  /** What the photo shows, for the photo panel */
  reading: string;
  /** Valid readings the faculty can pick from after checking the paper */
  candidates: string[];
};

export const sampleFlags: KaiFlag[] = [
  {
    studentId: 's3',
    component: 'mid',
    title: 'Rohan’s mid-term reads 27 of 25',
    body: 'The photo shows “21” with a stroke through it and “27” beside it. Check the paper before you submit.',
    source: 'from IMG_2041.jpg · row 3',
    reading: '21 struck through, 27 written beside it',
    candidates: ['21'],
  },
  {
    studentId: 's7',
    component: 'assign',
    title: 'Tanvi’s assignment mark is hard to read',
    body: 'The second digit is smudged. It could be 11 or 12. Check the paper before you submit.',
    source: 'from IMG_2041.jpg · row 7',
    reading: '“1” followed by a smudged digit',
    candidates: ['11', '12'],
  },
];
