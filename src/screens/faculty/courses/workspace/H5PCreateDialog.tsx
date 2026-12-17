import { useState } from 'react';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Badge, IconButton } from '@/components/primitives';
import { Alert } from '@/components/composites';
import { Dialog, Input, SelectField, TextArea } from '@/components/controls';
import type { H5PItem } from '@/data/courseResources.sample';
import s from './H5PCreateDialog.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

type Mode = 'video' | 'questions' | 'blanks' | 'cards' | 'sections';
type ContentType = { name: string; tag: 'Most used' | 'Popular' | 'Question' | 'Practice' | 'Presentation'; desc: string; mode: Mode };

/** Content types from the H5P hub, as in the KAI LMS reference (Create H5P content › Content type). */
export const H5P_TYPES: ContentType[] = [
  { name: 'Interactive Video', tag: 'Most used', desc: 'Video with questions, bookmarks and summaries at set timestamps', mode: 'video' },
  { name: 'Course Presentation', tag: 'Most used', desc: 'Slide deck with embedded questions and interactive hotspots', mode: 'sections' },
  { name: 'Quiz (Question Set)', tag: 'Most used', desc: 'Mixed question set with scoring and retry behaviour', mode: 'questions' },
  { name: 'Fill in the Blanks', tag: 'Most used', desc: 'Cloze text where students type the missing terms', mode: 'blanks' },
  { name: 'Drag and Drop', tag: 'Popular', desc: 'Match, order or place items on an image or diagram', mode: 'cards' },
  { name: 'Branching Scenario', tag: 'Popular', desc: 'Decision-based path with different outcomes per choice', mode: 'questions' },
  { name: 'Multiple Choice', tag: 'Question', desc: 'A single question with one correct answer and feedback', mode: 'questions' },
  { name: 'True/False Question', tag: 'Question', desc: 'One statement to judge · quickest possible check', mode: 'questions' },
  { name: 'Single Choice Set', tag: 'Question', desc: 'A run of quick one-answer questions, scored together', mode: 'questions' },
  { name: 'Drag the Words', tag: 'Question', desc: 'Students drag words into the gaps in a sentence', mode: 'blanks' },
  { name: 'Mark the Words', tag: 'Question', desc: 'Students click the words that satisfy the prompt', mode: 'blanks' },
  { name: 'Summary', tag: 'Question', desc: 'Pick the correct statement from each group to build a summary', mode: 'questions' },
  { name: 'Dialog Cards', tag: 'Practice', desc: 'Two-sided cards for drilling terms and definitions', mode: 'cards' },
  { name: 'Flashcards', tag: 'Practice', desc: 'Typed-answer cards with instant right/wrong feedback', mode: 'cards' },
  { name: 'Accordion', tag: 'Presentation', desc: 'Collapsible sections for dense reference material', mode: 'sections' },
  { name: 'Timeline', tag: 'Presentation', desc: 'Events on a scrollable timeline with media per entry', mode: 'sections' },
  { name: 'Documentation Tool', tag: 'Presentation', desc: 'Guided multi-step worksheet students export when done', mode: 'sections' },
  { name: 'Sort the Paragraphs', tag: 'Popular', desc: 'Reorder paragraphs into the correct sequence', mode: 'sections' },
];

type Item = { prompt: string; options: string[]; correct: number; at?: number };
const STEPS = ['Content type', 'Editor', 'Settings'];
const ATTEMPTS = ['Unlimited', '3 attempts', '2 attempts', '1 attempt'];
const GRADING = ['Highest attempt', 'Average of attempts', 'First attempt', 'Last attempt'];
const LICENCES = ['CC BY 4.0', 'CC BY-SA 4.0', 'CC BY-NC 4.0', 'CC0 1.0 (public domain)', 'All rights reserved'];

const starter = (mode: Mode): Item[] =>
  mode === 'video'
    ? [{ prompt: 'Which store holds the sound of the words you are rehearsing?', options: ['Phonological loop', 'Visuospatial sketchpad', 'Central executive'], correct: 0, at: 30 }]
    : mode === 'cards'
      ? [
          { prompt: 'Phonological loop', options: ['Holds speech-based information for a few seconds'], correct: 0 },
          { prompt: 'Central executive', options: ['Directs attention between the stores'], correct: 0 },
        ]
      : mode === 'sections'
        ? [{ prompt: 'Baddeley and Hitch (1974)', options: ['The original three-part model of working memory.'], correct: 0 }]
        : [{ prompt: 'Which component was added to the model in 2000?', options: ['Episodic buffer', 'Phonological loop', 'Visuospatial sketchpad'], correct: 0 }];

const fmt = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}`;

/**
 * Create H5P content (Resources › Interactive content), KAI LMS reference: 1 Content type (H5P hub grid, search),
 * 2 Editor (changes with the type), 3 Settings (unit, CO, grade, attempts, behaviour, display, metadata).
 * New content is hidden from students until the faculty shows it. `edit` reopens an item at the Editor step.
 */
export function H5PCreateDialog({
  units,
  outcomes,
  author,
  recording,
  edit,
  onClose,
  onSave,
}: {
  units: string[];
  outcomes: string[];
  author: string;
  /** Latest session recording, offered as the video source */
  recording?: string;
  edit?: H5PItem;
  onClose: () => void;
  onSave: (h: H5PItem) => void;
}) {
  const t0 = H5P_TYPES.find((t) => t.name === edit?.type) ?? H5P_TYPES[0];
  const [step, setStep] = useState(edit ? 1 : 0);
  const [type, setType] = useState<ContentType>(t0);
  const [q, setQ] = useState('');
  const [title, setTitle] = useState(edit?.name ?? '');
  const [items, setItems] = useState<Item[]>(edit?.items ?? starter(t0.mode));
  const [text, setText] = useState(edit?.text ?? 'The *central executive* directs attention, while the *phonological loop* holds speech-based information.');
  const [video, setVideo] = useState(edit?.videoSrc ?? '');
  const [dur, setDur] = useState(600);
  const [unit, setUnit] = useState(edit?.unit ?? units[Math.min(2, units.length - 1)] ?? 'Unit 1');
  const [co, setCo] = useState(edit?.co ?? outcomes[Math.min(1, outcomes.length - 1)] ?? 'CO1');
  const [graded, setGraded] = useState(true);
  const [track, setTrack] = useState(true);
  const [max, setMax] = useState(edit?.maxScore ?? 10);
  const [weight, setWeight] = useState(edit?.weight ?? '2%');
  const [attempts, setAttempts] = useState(edit?.attemptsAllowed ?? 'Unlimited');
  const [grading, setGrading] = useState(edit?.grading ?? 'Highest attempt');
  const [beh, setBeh] = useState({ retry: true, solution: true, random: false, progress: true });
  const [pass, setPass] = useState(60);
  const [disp, setDisp] = useState({ bar: true, download: false, embed: false, copyright: true });
  const [lic, setLic] = useState('CC BY 4.0');
  const [auth, setAuth] = useState(author);
  const [tags, setTags] = useState('');
  const [err, setErr] = useState<string | null>(null);

  const mode = type.mode;
  const types = H5P_TYPES.filter((t) => !q.trim() || `${t.name} ${t.desc}`.toLowerCase().includes(q.trim().toLowerCase()));
  const blanks = (text.match(/\*[^*]+\*/g) ?? []).length;
  const count = mode === 'blanks' ? blanks : items.length;
  const noun = mode === 'video' ? 'interaction' : mode === 'cards' ? 'card' : mode === 'sections' ? 'section' : mode === 'blanks' ? 'blank' : 'question';
  const minutes = Math.max(3, Math.round(mode === 'video' ? dur / 60 : count * 2));
  const summary = `Students get ${count} ${noun}${count === 1 ? '' : 's'} · ${graded ? `scored out of ${max}` : 'not graded'}, ${attempts.toLowerCase()} · ${minutes} min estimated${mode === 'video' && !video.trim() ? ' · add a video source before publishing' : ''}`;

  const setItem = (i: number, patch: Partial<Item>) => setItems(items.map((x, j) => (j === i ? { ...x, ...patch } : x)));
  const next = () => {
    if (step === 0) {
      if (!edit) setItems(starter(type.mode));
      setStep(1);
      return;
    }
    if (step === 1) {
      if (!title.trim()) return setErr('Give the content a title first');
      if (count === 0) return setErr(mode === 'blanks' ? 'Mark at least one blank with *asterisks*' : `Add at least one ${noun}`);
      setErr(null);
      setStep(2);
      return;
    }
    onSave({
      id: edit?.id ?? `h5p-${Date.now()}`,
      name: title.trim(),
      type: type.name,
      unit,
      attempts: edit?.attempts ?? 0,
      avg: edit?.avg ?? null,
      hidden: edit?.hidden ?? true,
      added: edit?.added ?? 'Today',
      co,
      minutes,
      maxScore: graded ? max : undefined,
      weight: graded ? weight : undefined,
      attemptsAllowed: attempts,
      grading,
      items: mode === 'blanks' ? undefined : items,
      text: mode === 'blanks' ? text : undefined,
      videoSrc: mode === 'video' ? video : undefined,
    });
  };

  const tick = (on: boolean, set: (v: boolean) => void, label: string, hint?: string) => (
    <label className={s.tick}>
      <Checkbox aria-label={label} checked={on} onChange={(e) => set(e.target.checked)} />
      <span>
        <span className="label-md text-primary">{label}</span>
        {hint && <span className="body-xs text-secondary">{hint}</span>}
      </span>
    </label>
  );

  return (
    <Dialog
      open
      onClose={onClose}
      width={920}
      title={edit ? 'Edit H5P content' : 'Create H5P content'}
      description={step === 0 ? 'Choose a content type · the editor changes to match it' : step === 1 ? 'Author the content students will work through' : 'Grading, behaviour, display options and copyright'}
      footer={
        <>
          <span className={cx('body-xs text-secondary', s.footNote)}>Scores land in the gradebook under {co}</span>
          <Button onClick={onClose}>Cancel</Button>
          {step > 0 && (
            <Button icon="chevron-left" onClick={() => (setErr(null), setStep(step - 1))}>
              Back
            </Button>
          )}
          <Button variant="primary" icon={step === 2 ? 'check' : 'arrow-right'} onClick={next}>
            {step === 0 ? 'Use this type' : step === 1 ? 'Settings' : edit ? 'Save changes' : 'Create content'}
          </Button>
        </>
      }
    >
      <ol className={s.steps} aria-label="Steps">
        {STEPS.map((label, i) => (
          <li key={label}>
            <button type="button" className={cx('label-md', s.step, i === step && s.stepOn)} aria-current={i === step ? 'step' : undefined} disabled={i > step} onClick={() => setStep(i)}>
              <span className={s.stepNo}>{i + 1}</span>
              {label}
            </button>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div className={s.body}>
          <div className={s.hubHead}>
            <span className="caption-overline text-secondary">Content types from the H5P hub</span>
            <Input aria-label="Search content types" placeholder="Search content types" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
          <div className={s.grid} role="radiogroup" aria-label="Content type">
            {types.map((t) => (
              <button key={t.name} type="button" role="radio" aria-checked={t.name === type.name} className={cx(s.type, t.name === type.name && s.typeOn)} onClick={() => setType(t)}>
                <span className={s.typeHead}>
                  <span className="label-md text-primary">{t.name}</span>
                  <Badge tone={t.tag === 'Most used' || t.tag === 'Popular' ? 'info' : 'neutral'}>{t.tag}</Badge>
                </span>
                <span className="body-xs text-secondary">{t.desc}</span>
              </button>
            ))}
            {types.length === 0 && <p className="body-sm text-tertiary">No content type matches “{q}”.</p>}
          </div>
        </div>
      )}

      {step === 1 && (
        <div className={s.body}>
          {err && <Alert title={err} />}
          <label className={s.field}>
            <span className="caption-overline text-secondary">Title</span>
            <Input aria-label="Title" value={title} placeholder="e.g. Working memory drill · interactive video" onChange={(e) => setTitle(e.target.value)} autoFocus />
            <span className="body-xs text-secondary">
              {type.name} · {type.desc}
            </span>
          </label>

          {mode === 'video' && (
            <div className={s.panel}>
              <span className="caption-overline text-secondary">Video source</span>
              <div className={s.row2}>
                <Input aria-label="Video source" placeholder="Paste a video URL or pick the session recording" value={video} onChange={(e) => setVideo(e.target.value)} />
                <Input aria-label="Length in seconds" type="number" min={30} width={110} value={String(dur)} onChange={(e) => setDur(Math.max(30, Number(e.target.value) || 30))} />
              </div>
              {recording && (
                <span>
                  <Button size="sm" onClick={() => setVideo(recording)}>
                    Use this session’s recording · {recording}
                  </Button>
                </span>
              )}
            </div>
          )}

          {mode === 'blanks' ? (
            <label className={s.field}>
              <span className="caption-overline text-secondary">Text</span>
              <TextArea aria-label="Text" rows={5} value={text} onChange={(e) => setText(e.target.value)} />
              <span className="body-xs text-secondary">Put each answer between asterisks: *answer*. Students {type.name === 'Mark the Words' ? 'click' : type.name === 'Drag the Words' ? 'drag' : 'type'} the marked words.</span>
            </label>
          ) : (
            <div className={s.items}>
              <div className={s.itemsHead}>
                <span className="caption-overline text-secondary">
                  {mode === 'video' ? 'Interactions on the timeline' : mode === 'cards' ? 'Cards' : mode === 'sections' ? (type.name === 'Course Presentation' ? 'Slides' : 'Sections') : 'Questions'}
                </span>
                <Button size="sm" icon="plus" onClick={() => setItems([...items, { prompt: '', options: mode === 'cards' || mode === 'sections' ? [''] : ['', ''], correct: 0, at: mode === 'video' ? 50 : undefined }])}>
                  {mode === 'video' ? 'Add interaction' : `Add ${noun}`}
                </Button>
              </div>
              {items.map((it, i) => (
                <div key={i} className={s.item}>
                  <div className={s.itemTop}>
                    <span className={cx('label-sm', s.num)}>{i + 1}</span>
                    {mode === 'video' && (
                      <span className={s.at}>
                        <span className="body-xs text-secondary">At</span>
                        <Input aria-label={`Interaction ${i + 1} position (%)`} type="number" min={0} max={100} width={64} value={String(it.at ?? 0)} onChange={(e) => setItem(i, { at: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })} />
                        <span className="body-xs text-secondary tabular">% · {fmt(((it.at ?? 0) / 100) * dur)}</span>
                      </span>
                    )}
                    <Input
                      aria-label={`${noun} ${i + 1}`}
                      className={s.grow}
                      placeholder={mode === 'cards' ? 'Front (term)' : mode === 'sections' ? 'Heading' : 'Question'}
                      value={it.prompt}
                      onChange={(e) => setItem(i, { prompt: e.target.value })}
                    />
                    <IconButton icon="close" iconSize={16} aria-label={`Remove ${noun} ${i + 1}`} onClick={() => setItems(items.filter((_, j) => j !== i))} />
                  </div>
                  {mode === 'cards' || mode === 'sections' ? (
                    <TextArea aria-label={`${noun} ${i + 1} ${mode === 'cards' ? 'back' : 'text'}`} rows={2} placeholder={mode === 'cards' ? 'Back (definition)' : 'Text'} value={it.options[0] ?? ''} onChange={(e) => setItem(i, { options: [e.target.value] })} />
                  ) : (
                    <div className={s.opts}>
                      {it.options.map((o, k) => (
                        <div key={k} className={s.opt}>
                          <input type="radio" name={`h5p-correct-${i}`} aria-label={`Option ${k + 1} is correct`} checked={it.correct === k} onChange={() => setItem(i, { correct: k })} />
                          <Input aria-label={`Option ${k + 1}`} className={s.grow} value={o} onChange={(e) => setItem(i, { options: it.options.map((x, m) => (m === k ? e.target.value : x)) })} />
                          <IconButton icon="close" iconSize={16} aria-label={`Remove option ${k + 1}`} disabled={it.options.length <= 2} onClick={() => setItem(i, { options: it.options.filter((_, m) => m !== k), correct: it.correct >= k && it.correct > 0 ? it.correct - 1 : it.correct })} />
                        </div>
                      ))}
                      <Button size="sm" icon="plus" onClick={() => setItem(i, { options: [...it.options, ''] })}>
                        Add option
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
          <p className={cx('body-sm', s.summary)}>{summary}</p>
        </div>
      )}

      {step === 2 && (
        <div className={s.body}>
          <div className={s.row2}>
            <label className={s.field}>
              <span className="caption-overline text-secondary">Unit</span>
              <SelectField label="Unit" value={unit} onChange={setUnit} options={[...units, 'Reference'].map((u) => ({ value: u, label: u }))} />
            </label>
            <label className={s.field}>
              <span className="caption-overline text-secondary">Course outcome</span>
              <SelectField label="Course outcome" value={co} onChange={setCo} options={outcomes.map((o) => ({ value: o, label: o }))} />
            </label>
          </div>
          <div className={s.panel}>
            <span className="caption-overline text-secondary">Grade</span>
            {tick(graded, setGraded, 'Send scores to the gradebook')}
            {tick(track, setTrack, 'Mark complete when finished')}
            {graded && (
              <div className={s.row4}>
                <label className={s.field}>
                  <span className="label-sm text-secondary">Maximum score</span>
                  <Input aria-label="Maximum score" type="number" min={1} value={String(max)} onChange={(e) => setMax(Math.max(1, Number(e.target.value) || 1))} />
                </label>
                <label className={s.field}>
                  <span className="label-sm text-secondary">Weight</span>
                  <Input aria-label="Weight" value={weight} onChange={(e) => setWeight(e.target.value)} />
                </label>
                <label className={s.field}>
                  <span className="label-sm text-secondary">Attempts allowed</span>
                  <SelectField label="Attempts allowed" value={attempts} onChange={setAttempts} options={ATTEMPTS.map((a) => ({ value: a, label: a }))} />
                </label>
                <label className={s.field}>
                  <span className="label-sm text-secondary">Grading method</span>
                  <SelectField label="Grading method" value={grading} onChange={setGrading} options={GRADING.map((a) => ({ value: a, label: a }))} />
                </label>
              </div>
            )}
          </div>
          <div className={s.panel}>
            <span className="caption-overline text-secondary">Behavioural settings</span>
            {tick(beh.retry, (v) => setBeh({ ...beh, retry: v }), 'Enable “Retry”', 'Students can restart the activity from the beginning')}
            {tick(beh.solution, (v) => setBeh({ ...beh, solution: v }), 'Enable “Show solution”', 'Reveals the correct answers after an attempt')}
            {tick(beh.random, (v) => setBeh({ ...beh, random: v }), 'Randomise questions', 'Shuffles the order on every attempt')}
            {tick(beh.progress, (v) => setBeh({ ...beh, progress: v }), 'Show progress', 'Displays how far through the activity they are')}
            <label className={s.passRow}>
              <span>
                <span className="label-md text-primary">Pass percentage</span>
                <span className="body-xs text-secondary">Below this the attempt counts as not passed</span>
              </span>
              <Input aria-label="Pass percentage" type="number" min={0} max={100} width={80} value={String(pass)} onChange={(e) => setPass(Math.min(100, Math.max(0, Number(e.target.value) || 0)))} />
            </label>
          </div>
          <div className={s.panel}>
            <span className="caption-overline text-secondary">Display options</span>
            {tick(disp.bar, (v) => setDisp({ ...disp, bar: v }), 'Show the H5P action bar', 'The frame around the activity with the title and buttons')}
            {tick(disp.download, (v) => setDisp({ ...disp, download: v }), 'Allow download', 'Students can download the .h5p file')}
            {tick(disp.embed, (v) => setDisp({ ...disp, embed: v }), 'Allow embed', 'Gives students an embed code for the activity')}
            {tick(disp.copyright, (v) => setDisp({ ...disp, copyright: v }), 'Show copyright button', 'Displays licence and author information')}
          </div>
          <div className={s.panel}>
            <span className="caption-overline text-secondary">Metadata &amp; copyright</span>
            <div className={s.row3}>
              <label className={s.field}>
                <span className="label-sm text-secondary">Author</span>
                <Input aria-label="Author" value={auth} onChange={(e) => setAuth(e.target.value)} />
              </label>
              <label className={s.field}>
                <span className="label-sm text-secondary">Licence</span>
                <SelectField label="Licence" value={lic} onChange={setLic} options={LICENCES.map((a) => ({ value: a, label: a }))} />
              </label>
              <label className={s.field}>
                <span className="label-sm text-secondary">Keywords</span>
                <Input aria-label="Keywords" placeholder="working memory, Baddeley" value={tags} onChange={(e) => setTags(e.target.value)} />
              </label>
            </div>
          </div>
          {!edit && <p className="body-xs text-secondary">New content stays hidden from students until you show it.</p>}
        </div>
      )}
    </Dialog>
  );
}
