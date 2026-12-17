/**
 * SAMPLE DATA · Course workspace → Resources tab (faculty). Mirrors the KAI LMS reference: Course resources,
 * Interactive content (H5P) and SCORM packages. Files come from the “Prepare session with KAI” sample
 * (kaiResource.sample.ts); KAI drafts are seeded for the next planned session and stay hidden until the faculty
 * reviews and publishes them. Nothing here is real and nothing reaches students without a confirm.
 */
import { nextSession, prepCourse, unitName, type PrepCourse, type ResFile } from './kaiResource.sample';

export type ResourceKind = 'PDF' | 'Slides' | 'Document' | 'Recording' | 'Link' | 'Notes';
export type CourseResource = {
  id: string;
  name: string;
  unit: string;
  kind: ResourceKind;
  /** "2.4 MB", "External", "32 slides" */
  meta: string;
  downloads?: number;
  added: string;
  /** Hidden from students (uploaded but not shown, or a KAI draft) */
  hidden: boolean;
  /** Made with Prepare session with KAI */
  kai?: boolean;
  /** Session the material belongs to (“S15”) */
  session?: number;
  /** Note for students, from Upload a resource */
  note?: string;
  /** Notes / Slides / Short video … : shown as a chip on the Lesson Planning row */
  material?: string;
};

export type H5PItem = {
  id: string;
  name: string;
  type: string;
  unit: string;
  attempts: number;
  avg: number | null;
  hidden: boolean;
  added: string;
  /** Set by Create H5P content (Settings step) */
  co?: string;
  minutes?: number;
  maxScore?: number;
  weight?: string;
  attemptsAllowed?: string;
  grading?: string;
  /** Editor content, kept so Edit reopens it */
  items?: { prompt: string; options: string[]; correct: number; at?: number }[];
  text?: string;
  videoSrc?: string;
};
export type ScormItem = { id: string; name: string; version: string; size: string; unit: string; attempts: string; grading: string; completed: number; avg: number | null; minutes: string; hidden: boolean };

const KIND: Record<ResFile['kind'], ResourceKind> = { pdf: 'PDF', slides: 'Slides', doc: 'Document', video: 'Recording' };
const ADDED = ['26 Oct', '28 Oct', '2 Nov', '4 Nov', '12 Nov', '16 Nov', '18 Nov', '20 Nov'];

function filesOf(c: PrepCourse): CourseResource[] {
  const out: CourseResource[] = [];
  let i = 0;
  for (const u of c.units) {
    for (const f of c.files[u.id] ?? []) {
      out.push({
        id: `r-${f.id}`,
        name: f.name.replace(/\.(pptx|pdf|docx|mp4)$/i, ''),
        unit: unitName(c, u.id).split(' · ')[0],
        kind: KIND[f.kind],
        meta: f.meta.replace(/ · used on .*/, ''),
        downloads: 4 + ((i * 3) % 5),
        added: ADDED[i % ADDED.length],
        hidden: false,
      });
      i++;
    }
  }
  return out;
}

/** KAI drafts for the next planned session (Notes, Slides, Short video storyboard): hidden until reviewed. */
function kaiDrafts(c: PrepCourse): CourseResource[] {
  const ses = nextSession(c);
  const unit = unitName(c, ses.unitId).split(' · ')[0];
  return [
    { m: 'Notes', kind: 'Notes' as ResourceKind, meta: '6 sections · 2 to verify' },
    { m: 'Slides', kind: 'Slides' as ResourceKind, meta: '12 slides · university template' },
    { m: 'Short video (storyboard)', kind: 'Recording' as ResourceKind, meta: '5 scenes · about 4 min' },
  ].map((d, i) => ({
    id: `kai-${ses.n}-${i}`,
    name: `S${ses.n} · ${ses.topic} · ${d.m}`,
    unit,
    kind: d.kind,
    meta: d.meta,
    added: '23 Nov',
    hidden: true,
    kai: true,
    session: ses.n,
    material: d.m,
  }));
}

const PSY301_EXTRA: CourseResource[] = [
  { id: 'r-rec14', name: 'S14 recording · Working memory: Baddeley’s model', unit: 'Unit 3', kind: 'Recording', meta: '52 min · captions EN', downloads: 7, added: '23 Nov', hidden: false, session: 14, material: 'Recording' },
  { id: 'r-link1', name: 'Online demo · Corsi block-tapping task', unit: 'Unit 3', kind: 'Link', meta: 'External', downloads: 6, added: '19 Nov', hidden: false },
  { id: 'r-u1', name: 'Unit 1 · Foundations: slide deck', unit: 'Unit 1', kind: 'Slides', meta: '3.1 MB', downloads: 8, added: '20 Jul', hidden: false },
  { id: 'r-u2', name: 'Unit 2 · Attention: problem set', unit: 'Unit 2', kind: 'PDF', meta: '420 KB', downloads: 8, added: '14 Aug', hidden: false },
];

export function seedResources(courseId: string, title: string, code: string): CourseResource[] {
  const c = prepCourse(courseId, title, code);
  const extra = courseId === 'psy-301' ? PSY301_EXTRA : [];
  return [...kaiDrafts(c), ...extra, ...filesOf(c)];
}

export function seedH5P(courseId: string): H5PItem[] {
  if (courseId !== 'psy-301')
    return [{ id: 'h1', name: 'Key terms · Flashcards', type: 'Flashcards', unit: 'Unit 1', attempts: 3, avg: 72, hidden: false, added: '2 Nov' }];
  return [
    { id: 'h1', name: 'Baddeley’s model · label the components', type: 'Drag and Drop', unit: 'Unit 3', attempts: 7, avg: 81, hidden: false, added: '20 Nov' },
    { id: 'h2', name: 'Serial position effect · interactive video', type: 'Interactive Video', unit: 'Unit 3', attempts: 6, avg: 74, hidden: false, added: '16 Nov' },
    { id: 'h3', name: 'Memory myths · true or false', type: 'Quiz (Question Set)', unit: 'Unit 4', attempts: 0, avg: null, hidden: true, added: '23 Nov' },
    { id: 'h4', name: 'Eyewitness testimony · branching scenario', type: 'Branching Scenario', unit: 'Unit 4', attempts: 0, avg: null, hidden: true, added: '23 Nov' },
  ];
}

export function seedScorm(courseId: string): ScormItem[] {
  if (courseId !== 'psy-301') return [];
  return [
    { id: 'sc1', name: 'Working memory span tasks · guided lab', version: 'SCORM 2004 4th Ed.', size: '18.4 MB', unit: 'Unit 3', attempts: 'Unlimited', grading: 'Highest attempt', completed: 6, avg: 78, minutes: '22 min', hidden: false },
    { id: 'sc2', name: 'Research methods in cognition · drill pack', version: 'SCORM 1.2', size: '9.1 MB', unit: 'Unit 1', attempts: '3 attempts', grading: 'Average of attempts', completed: 8, avg: 84, minutes: '15 min', hidden: false },
  ];
}

export const RESOURCE_KINDS: ResourceKind[] = ['PDF', 'Slides', 'Document', 'Recording', 'Link', 'Notes'];
