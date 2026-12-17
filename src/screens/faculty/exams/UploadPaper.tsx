import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Badge, IconButton } from '@/components/primitives';
import { Alert, Card } from '@/components/composites';
import { BackLink } from '@/components/controls';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { Icon } from '@/components/Icon';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { sampleQuestionPapers, type QuestionPaper } from '@/data/exams.sample';
import { setPaper, useExamsStore } from './examsStore';
import { IconTile, cx } from './parts';
import type { PapersNavState } from './QuestionPapers';
import s from './UploadPaper.module.css';

const MAX_BYTES = 10 * 1024 * 1024;
const ACCEPT = '.pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg';
const OK_TYPES = ['application/pdf', 'image/png', 'image/jpeg'];
const TODAY = 'Tue, 24 Nov';

type SlotKey = 'paper' | 'answers';
type Slot =
  | { kind: 'empty'; error?: string }
  | { kind: 'file'; name: string; size: number }
  | { kind: 'drafting' }
  | { kind: 'draft'; name: string; size: number; confirmed: boolean };
type PaperSet = { id: number; slots: Record<SlotKey, Slot>; extras: { name: string; size: number }[] };

const SLOT_LABEL: Record<SlotKey, string> = { paper: 'Question paper set', answers: 'Model answer set' };
const emptySet = (id: number): PaperSet => ({ id, slots: { paper: { kind: 'empty' }, answers: { kind: 'empty' } }, extras: [] });
const counts = (sl: Slot) => sl.kind === 'file' || (sl.kind === 'draft' && sl.confirmed);

export const fileSize = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

/** F06.2 Upload question paper (Figma 77:4509). `?paper=<id>` picks the paper; the same layout serves every paper. */
export function UploadPaper() {
  const [params] = useSearchParams();
  const paper: QuestionPaper = sampleQuestionPapers.find((p) => p.id === params.get('paper')) ?? sampleQuestionPapers[0];
  usePageBreadcrumb(`Exams / Question papers / ${paper.examType}`);
  useKaiLauncher({
    context: 'About this question paper',
    suggestions: [`Check the ${paper.courseCode} draft against course outcomes`, 'What should the model answer set include?'],
  });
  const navigate = useNavigate();
  const store = useExamsStore();
  const paperState = store.papers[paper.id];
  const [sets, setSets] = useState<PaperSet[]>([emptySet(1)]);
  const nextId = useRef(2);
  /** Submit was pressed with files missing: show the Alert and outline the missing slots (Figma F06.2a 93:11253). */
  const [attempted, setAttempted] = useState(false);

  const update = (id: number, fn: (p: PaperSet) => PaperSet) => setSets((all) => all.map((p) => (p.id === id ? fn(p) : p)));
  const setSlot = (id: number, key: SlotKey, slot: Slot) => update(id, (p) => ({ ...p, slots: { ...p.slots, [key]: slot } }));

  const required = sets.length * 2;
  const filled = sets.reduce((n, p) => n + (counts(p.slots.paper) ? 1 : 0) + (counts(p.slots.answers) ? 1 : 0), 0);
  const ready = filled === required;
  const showMissing = attempted && !ready;

  const submit = () => {
    if (!ready) {
      setAttempted(true);
      return;
    }
    const files = sets.flatMap((p) => [
      ...(['paper', 'answers'] as const).map((k) => {
        const sl = p.slots[k] as Extract<Slot, { name: string }>;
        return { name: sl.name, size: fileSize(sl.size) };
      }),
      ...p.extras.map((e) => ({ name: e.name, size: fileSize(e.size) })),
    ]);
    const prev = paperState;
    setPaper(paper.id, { status: 'submitted', submittedOn: TODAY, files });
    const state: PapersNavState = {
      toast: { message: `${paper.examType} paper for ${paper.courseCode} saved locally. Not sent to the exam cell.`, paperId: paper.id, prev },
    };
    navigate('/exams/papers', { state });
  };

  const status = paperState.status === 'submitted' ? { label: 'Submitted (local)', tone: 'success' as const } : paperState.status === 'alteration' ? { label: 'Alteration requested', tone: 'danger' as const } : { label: 'Pending', tone: 'warning' as const };

  return (
    <>
      <BackLink to="/exams/papers">Back to Question Papers</BackLink>

      <Card className={s.paperHead} aria-labelledby="up-title">
        <div className={s.titleRow}>
          <div>
            <h1 id="up-title" className="heading-lg text-primary">
              {paper.examType} question paper
            </h1>
            <p className="body-sm text-secondary">
              {paper.courseCode} · {paper.courseName}
            </p>
          </div>
          <Badge tone={status.tone}>{status.label}</Badge>
        </div>
        <dl className={s.meta}>
          {[
            ['Term', paper.term],
            ['Course', `${paper.courseCode} ${paper.courseName}`],
            ['Exam', paper.examType],
            ['Format', paper.format],
            ['Due date', paper.due],
          ].map(([k, v]) => (
            <div key={k}>
              <dt className="caption-overline text-tertiary">{k}</dt>
              <dd className="label-md text-primary">{v}</dd>
            </div>
          ))}
        </dl>
      </Card>

      {showMissing && (
        <Alert title="Missing documents">Each set needs a question paper and a model answer before submitting.</Alert>
      )}

      {sets.map((set, i) => (
        <PaperCard
          key={set.id}
          index={i}
          paper={paper}
          set={set}
          showMissing={showMissing}
          onSlot={(k, sl) => setSlot(set.id, k, sl)}
          onExtras={(extras) => update(set.id, (p) => ({ ...p, extras }))}
        />
      ))}

      <Button
        icon="plus"
        className={s.addPaper}
        onClick={() => {
          setSets((all) => [...all, emptySet(nextId.current++)]);
        }}
      >
        Add question paper
      </Button>


      <div className={s.actionBar} role="region" aria-label="Submit question paper">
        <p className="body-sm text-secondary" aria-live="polite">
          {filled} of {required} required files
        </p>
        <Button to="/exams/papers">Back</Button>
        <Button variant="primary" onClick={submit}>
          Submit (local)
        </Button>
      </div>
    </>
  );
}

function PaperCard({
  index,
  paper,
  set,
  showMissing,
  onSlot,
  onExtras,
}: {
  index: number;
  paper: QuestionPaper;
  set: PaperSet;
  showMissing: boolean;
  onSlot: (k: SlotKey, sl: Slot) => void;
  onExtras: (e: PaperSet['extras']) => void;
}) {
  const extraRef = useRef<HTMLInputElement>(null);
  const files = Object.values(set.slots).filter((sl) => sl.kind === 'file' || sl.kind === 'draft').length + set.extras.length;
  const title = `Question Paper ${index + 1}`;

  return (
    <Card className={s.paper} aria-label={title}>
      <div className={s.paperTitle}>
        <h2 className="heading-md text-primary">{title}</h2>
        {/* Added papers are local drafts (Figma F06.2b 95:11528) */}
        {index > 0 && <Badge>Draft (local)</Badge>}
        <span className="body-xs text-secondary">
          {files} file{files === 1 ? '' : 's'}
        </span>
      </div>

      {(['paper', 'answers'] as const).map((k) => (
        <UploadSlot
          key={k}
          slotKey={k}
          paper={paper}
          slot={set.slots[k]}
          missing={showMissing && !counts(set.slots[k])}
          onChange={(sl) => onSlot(k, sl)}
          context={title}
        />
      ))}

      <div className={s.extras}>
        <div className={s.extrasHead}>
          <div>
            <p className="label-md text-primary">Additional documents (optional)</p>
            {!set.extras.length && <p className="body-xs text-secondary">None added.</p>}
          </div>
          <Button size="sm" icon="plus" onClick={() => extraRef.current?.click()}>
            Add additional document
          </Button>
          <input
            ref={extraRef}
            type="file"
            multiple
            hidden
            accept={ACCEPT}
            onChange={(e) => {
              const picked = [...(e.target.files ?? [])].filter((f) => f.size <= MAX_BYTES).map((f) => ({ name: f.name, size: f.size }));
              if (picked.length) onExtras([...set.extras, ...picked]);
              e.target.value = '';
            }}
          />
        </div>
        {set.extras.length > 0 && (
          <ul className={s.extraList}>
            {set.extras.map((f, i) => (
              <li key={`${f.name}-${i}`} className={s.extraRow}>
                <Icon name="file" size={16} />
                <span className="label-md text-primary">{f.name}</span>
                <span className="body-xs text-secondary tabular">{fileSize(f.size)}</span>
                <IconButton icon="close" iconSize={16} aria-label={`Remove ${f.name}`} onClick={() => onExtras(set.extras.filter((_, j) => j !== i))} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </Card>
  );
}

function UploadSlot({
  slotKey,
  paper,
  slot,
  missing,
  onChange,
  context,
}: {
  slotKey: SlotKey;
  paper: QuestionPaper;
  slot: Slot;
  missing: boolean;
  onChange: (sl: Slot) => void;
  context: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const label = SLOT_LABEL[slotKey];

  const pick = (f: File | undefined) => {
    if (!f) return;
    if (f.type && !OK_TYPES.includes(f.type)) return onChange({ kind: 'empty', error: `${f.name} is not a PDF, PNG or JPEG.` });
    if (f.size > MAX_BYTES) return onChange({ kind: 'empty', error: `${f.name} is ${fileSize(f.size)}. The limit is 10 MB.` });
    onChange({ kind: 'file', name: f.name, size: f.size });
  };

  // Use KAI draft opens a KAI chat: KAI says what it used, drafts the file, and attaches it only when you confirm
  const [chat, setChat] = useState(false);
  const draftName = `${paper.courseCode}_${paper.examType.replace(/\s+/g, '')}_${slotKey === 'paper' ? 'question-paper' : 'model-answers'}_KAI-draft.pdf`;
  const draftSize = slotKey === 'paper' ? 248_000 : 316_000;
  const useDraft = () => setChat(true);
  const attachDraft = () => {
    setChat(false);
    onChange({ kind: 'draft', name: draftName, size: draftSize, confirmed: true });
  };

  const pickButton = (text: string) => (
    <>
      <Button size="sm" icon="upload" onClick={() => inputRef.current?.click()} aria-label={`${text} ${label.toLowerCase()}, ${context}`}>
        {text}
      </Button>
      <input ref={inputRef} type="file" hidden accept={ACCEPT} onChange={(e) => (pick(e.target.files?.[0]), (e.target.value = ''))} />
    </>
  );
  const removeButton = (
    <Button size="sm" icon="delete" onClick={() => onChange({ kind: 'empty' })} aria-label={`Remove ${label.toLowerCase()}, ${context}`}>
      Remove
    </Button>
  );

  const source = `from the ${paper.courseCode} syllabus and your published materials`;
  const modules = paper.kaiDraft?.modules ?? 'the syllabus';
  const qn = paper.kaiDraft?.questions;
  return (
    <>
    <KaiTaskPanel
      open={chat}
      onClose={() => setChat(false)}
      title={`${label} · ${paper.courseCode} ${paper.examType}`}
      context={`Question papers · uses the ${paper.courseCode} syllabus and your published materials`}
      command={`Draft the ${label.toLowerCase()} for ${paper.courseName}.`}
      steps={[
        { text: `Read ${modules} of the ${paper.courseCode} syllabus` },
        { text: slotKey === 'paper' ? `Drafted ${qn ?? 'the'} questions across the modules, in the exam cell format` : 'Wrote a model answer and marking points for each question' },
        { text: 'You check every question before it goes to the exam cell', warn: true },
      ]}
      resultTitle={draftName}
      rows={[
        { label: 'File', value: `${draftName} · ${fileSize(draftSize)}` },
        { label: 'Covers', value: modules },
        ...(qn && slotKey === 'paper' ? [{ label: 'Questions', value: String(qn) }] : []),
        { label: 'Source', value: source },
      ]}
      confirmLabel="Attach this draft"
      onConfirm={attachDraft}
      editLabel="Upload my own instead"
      onEdit={() => {
        setChat(false);
        inputRef.current?.click();
      }}
      footnote="Attached as a KAI draft you confirmed. Nothing is sent to the exam cell until you submit the set."
    />
    <div className={cx(s.slot, slot.kind === 'file' && s.slotFilled, (slot.kind === 'draft' || slot.kind === 'drafting') && s.slotDraft, ((slot.kind === 'empty' && slot.error) || missing) && s.slotError)}>
      <IconTile icon={slot.kind === 'empty' ? 'upload' : slot.kind === 'drafting' ? 'sparkles' : 'file'} size={36} tone={slot.kind === 'empty' ? 'subtle' : 'info'} />
      <div className={s.slotText}>
        <p className="label-md text-primary">{label} *</p>
        {slot.kind === 'empty' && (
          <p className={cx('body-xs', slot.error || missing ? s.error : 'text-secondary')} role={slot.error ? 'alert' : undefined}>
            {slot.error ?? (missing ? 'Required: upload this file.' : 'No file yet. PDF, PNG or JPEG up to 10 MB.')}
          </p>
        )}
        {slot.kind === 'file' && (
          <p className={cx('body-xs text-secondary', s.fileName)}>
            {slot.name} · {fileSize(slot.size)}
          </p>
        )}
        {slot.kind === 'drafting' && (
          <p className="body-xs text-ai" aria-live="polite">
            KAI is preparing the draft from {paper.kaiDraft?.modules ?? 'the syllabus'}…
          </p>
        )}
        {slot.kind === 'draft' && (
          <>
            <p className={cx('body-xs text-secondary', s.fileName)}>
              {slot.name} · {fileSize(slot.size)} · {source}
            </p>
            <Badge tone={missing ? 'danger' : 'ai'}>
              {slot.confirmed ? 'KAI draft · confirmed by you' : missing ? 'Required: confirm the KAI draft' : 'KAI draft · needs your confirmation'}
            </Badge>
          </>
        )}
      </div>
      <div className={s.slotActions}>
        {slot.kind === 'empty' && (
          <>
            <Button size="sm" variant="ai" onClick={useDraft} aria-label={`Use KAI draft for ${label.toLowerCase()}, ${context}`}>
              Use KAI draft
            </Button>
            {pickButton('Upload')}
          </>
        )}
        {slot.kind === 'drafting' && (
          <Button size="sm" variant="ai" disabled>
            Drafting…
          </Button>
        )}
        {slot.kind === 'draft' && !slot.confirmed && (
          <>
            <Button size="sm" icon="check" onClick={() => onChange({ ...slot, confirmed: true })} aria-label={`Confirm KAI draft for ${label.toLowerCase()}, ${context}`}>
              Confirm draft
            </Button>
            {removeButton}
          </>
        )}
        {(slot.kind === 'file' || (slot.kind === 'draft' && slot.confirmed)) && (
          <>
            {pickButton('Replace')}
            {removeButton}
          </>
        )}
      </div>
    </div>
    </>
  );
}
