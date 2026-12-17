import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  File02Icon,
  Link01Icon,
  PresentationBarChart01Icon,
  QuestionIcon,
  RefreshIcon,
  SentIcon,
  TaskAdd01Icon,
  Upload04Icon,
} from '@hugeicons/core-free-icons';
import type { IconSvgElement } from '@hugeicons/react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, Progress } from '@/components/primitives';
import { ActionBar, Card, CardHeader } from '@/components/composites';
import { Chip, EmptyState, Input, SidePanel, Toast } from '@/components/controls';
import { KaiLauncher } from '@/layout/KaiLauncher';
import { draftTypeOptions, sampleCourse, sampleReadSummaries, type Draft, type DraftKind, type DraftType, type PreviewCard } from '@/data/createFlow.sample';
import { FlowHeader } from './FlowStepper';
import { getFlow, isReviewed, publishable, setFlow, updateDraft, uploadedFiles, useFlow } from './flowState';
import s from './flow.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

const KIND_ICON: Record<DraftKind, IconSvgElement> = {
  slides: PresentationBarChart01Icon,
  notes: File02Icon,
  guide: File02Icon,
  quiz: QuestionIcon,
  plan: TaskAdd01Icon,
};

const FOCUS_MODULE = 'm3';

/** "Lecture 13 · Long-term memory" → "Lecture 13, Long-term memory" for headings */
const asHeading = (t: string) => t.replace(' · ', ', ');

/** 16.3 Review drafts (Figma 33:3129). Step 3: each draft needs a human Approve. */
export function ReviewDrafts() {
  const flow = useFlow();
  const navigate = useNavigate();
  const fileRef = useRef<HTMLInputElement>(null);
  const [allModules, setAllModules] = useState(false);
  const [editing, setEditing] = useState<Draft | null>(null);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  // KAI keeps writing drafts that are still in progress (simulated).
  const writing = flow.drafts.some((d) => d.status === 'writing');
  useEffect(() => {
    if (!writing) return;
    const t = setInterval(() => {
      setFlow((st) => ({
        drafts: st.drafts.map((d) => {
          if (d.status !== 'writing') return d;
          const progress = Math.min(100, d.progress + 2);
          return progress >= 100 ? { ...d, progress: 100, status: 'ready' } : { ...d, progress };
        }),
      }));
    }, 400);
    return () => clearInterval(t);
  }, [writing]);

  const modules = flow.modules.filter((m) => m.hasNotes);
  const shown = flow.drafts.filter((d) => allModules || d.moduleId === FOCUS_MODULE);
  const selected = flow.drafts.find((d) => d.id === flow.selectedDraftId) ?? shown[0];
  const reviewed = flow.drafts.filter(isReviewed).length;
  const total = flow.drafts.length;
  const toPublish = publishable(flow).length;
  const focus = flow.modules.find((m) => m.id === FOCUS_MODULE)!;

  const select = (id: string) => setFlow({ selectedDraftId: id });

  const approve = (d: Draft) => {
    updateDraft(d.id, { status: 'approved' });
    // Move to the next draft that still needs review.
    const next = getFlow().drafts.find((x) => x.status === 'ready' && (allModules || x.moduleId === FOCUS_MODULE));
    if (next) select(next.id);
    setToast({
      message: `${d.title} approved. Students see it only after you publish.`,
      undo: () => {
        updateDraft(d.id, { status: 'ready' });
        select(d.id);
      },
    });
  };

  const unapprove = (d: Draft) => {
    updateDraft(d.id, { status: 'ready' });
    setToast({ message: `${d.title} moved back to review`, undo: () => updateDraft(d.id, { status: 'approved' }) });
  };

  const regenerate = (d: Draft) => {
    const before = { status: d.status, progress: d.progress };
    updateDraft(d.id, { status: 'writing', progress: 0 });
    setToast({ message: `KAI is redrafting ${d.title} from the same sources`, undo: () => updateDraft(d.id, before) });
  };

  const toggleType = (t: DraftType) =>
    setFlow((st) => ({
      draftTypes: st.draftTypes.includes(t) ? st.draftTypes.filter((x) => x !== t) : draftTypeOptions.filter((x) => x === t || st.draftTypes.includes(x)),
    }));

  const addSources = (list: FileList | null) => {
    if (!list?.length) return;
    const rows = [...list].map((f, i) => ({
      id: `r-${Date.now()}-${i}`,
      name: f.name,
      size: f.size,
      status: 'uploaded' as const,
      progress: 100,
      pages: 10,
    }));
    setFlow((st) => ({ uploads: [...st.uploads, ...rows] }));
    setToast({ message: `${rows.length} ${rows.length === 1 ? 'file' : 'files'} added. KAI uses ${rows.length === 1 ? 'it' : 'them'} for the next drafts.` });
  };

  const sources = uploadedFiles(flow);

  const row = (d: Draft) => {
    const isSel = selected?.id === d.id;
    const action =
      d.status === 'writing' ? (
        <Button size="sm" width={88} disabled>
          Wait
        </Button>
      ) : d.status === 'ready' ? (
        <Button size="sm" width={88} onClick={() => select(d.id)}>
          Review
        </Button>
      ) : (
        <Button
          size="sm"
          width={88}
          onClick={() => {
            select(d.id);
            setEditing(d);
          }}
        >
          Edit
        </Button>
      );
    return (
      <li
        key={d.id}
        className={cx(s.draft, isSel && s.draftSelected, d.status === 'setAside' && s.draftMuted)}
        onClick={() => select(d.id)}
        aria-current={isSel || undefined}
      >
        <span className={cx(s.tile, s.tileNeutral)}>
          <Icon name={KIND_ICON[d.kind]} size={16} />
        </span>
        <span className={s.fileText}>
          <span className="label-md text-primary">{d.title}</span>
          <span className="body-xs text-tertiary">
            {d.meta}
            {d.edited && ' · edited by you'}
            {d.privateOnly && ' · only for you'}
          </span>
        </span>
        {d.status === 'approved' && <Badge tone="success">Approved</Badge>}
        {d.status === 'ready' && <Badge tone="ai">Ready to review</Badge>}
        {d.status === 'setAside' && <Badge tone="neutral">Set aside</Badge>}
        {d.status === 'writing' && (
          <span className={s.writing}>
            <span className="body-xs text-secondary tabular">Writing · {Math.round(d.progress)}%</span>
            <Progress value={d.progress} label={`${d.title} drafting progress`} />
          </span>
        )}
        <span onClick={(e) => e.stopPropagation()}>{action}</span>
      </li>
    );
  };

  return (
    <>
      <FlowHeader current={2} />

      <div className={s.columns}>
        <div className={s.leftNarrow}>
          <Card className={s.card} aria-labelledby="sources">
            <CardHeader id="sources" title="Your sources" link={{ label: 'Add more', to: `${sampleCourse.path}/create/upload` }} />
            <button
              type="button"
              className={cx(s.dropZone, s.dropZoneSmall)}
              onClick={() => fileRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                addSources(e.dataTransfer.files);
              }}
            >
              <Icon name={Upload04Icon} size={16} />
              <span className="body-xs text-secondary">Drop PDF, Word, slides or a link</span>
            </button>
            <input
              ref={fileRef}
              type="file"
              multiple
              className={s.hiddenInput}
              aria-label="Add source files"
              onChange={(e) => {
                addSources(e.target.files);
                e.target.value = '';
              }}
            />
            <ul className={s.fileList}>
              {sources.map((f) => (
                <li key={f.id} className={s.fileRow}>
                  <span className={s.tile}>
                    <Icon name={File02Icon} size={16} />
                  </span>
                  <span className={s.fileText}>
                    <span className="label-md text-primary">{f.name}</span>
                    <span className="body-xs text-tertiary">{sampleReadSummaries[f.id] ?? 'Added · used for the next drafts'}</span>
                  </span>
                  <span className={s.ok}>
                    <Icon name="check" size={16} label="Read" />
                  </span>
                </li>
              ))}
            </ul>
          </Card>

          <Card className={s.card} aria-labelledby="types">
            <CardHeader id="types" title="What KAI drafts per module" />
            <div className={s.chips} role="group" aria-label="Draft types">
              {draftTypeOptions.map((t) => {
                const on = flow.draftTypes.includes(t);
                return (
                  <Chip key={t} selected={on} onClick={() => toggleType(t)}>
                    <span className={s.chipInner}>
                      {on && <Icon name="check" size={12} />}
                      {t}
                    </span>
                  </Chip>
                );
              })}
            </div>
            <p className="body-xs text-tertiary">
              Matches your notes’ tone and the 4 course outcomes. Every slide and question links back to the page it came from.
            </p>
          </Card>
        </div>

        <div className={s.fill}>
          <Card className={s.card} aria-labelledby="drafts">
            <div className={s.cardHead}>
              <h2 id="drafts" className="heading-sm text-primary">
                {allModules ? `Drafts · Modules ${modules[0].number} to ${modules[modules.length - 1].number}` : `Drafts · Module ${focus.number}, ${focus.title}`}
              </h2>
              <button type="button" className={s.textButton} onClick={() => setAllModules((v) => !v)} aria-pressed={allModules}>
                {allModules ? `Module ${focus.number} only` : 'All modules'}
              </button>
            </div>
            {shown.length === 0 ? (
              <EmptyState title="No drafts yet" body="KAI drafts appear here as they are written." />
            ) : allModules ? (
              modules.map((m) => (
                <div key={m.id}>
                  <p className={cx('caption-overline', s.groupLabel)}>
                    Module {m.number} · {m.title}
                  </p>
                  <ul className={s.draftList}>{shown.filter((d) => d.moduleId === m.id).map(row)}</ul>
                </div>
              ))
            ) : (
              <ul className={s.draftList}>{shown.map(row)}</ul>
            )}
          </Card>

          {selected && (
            <Card className={s.card} aria-labelledby="preview">
              <div className={s.cardHead}>
                <h2 id="preview" className="heading-sm text-primary">
                  Preview · {asHeading(selected.title)}
                </h2>
                <button type="button" className={s.textButton} disabled={selected.status === 'writing'} onClick={() => setEditing(selected)}>
                  Open editor
                </button>
              </div>

              {selected.status === 'writing' ? (
                <div className={s.placeholderBlock}>
                  <p className="body-sm text-secondary tabular">KAI is still writing this draft · {Math.round(selected.progress)}%</p>
                </div>
              ) : (
                <div className={s.slides}>
                  {selected.preview.map((c) => (
                    <div key={c.label} className={s.slide}>
                      <span className="caption-overline text-tertiary">{c.label}</span>
                      <span className="label-md text-primary">{c.title}</span>
                      <span className={cx('body-xs', s.source, c.isNew && s.sourceNew)}>
                        <Icon name={Link01Icon} size={12} />
                        {c.source}
                      </span>
                    </div>
                  ))}
                </div>
              )}

              {selected.kaiNote && selected.status !== 'writing' && (
                <div className={s.kaiNoteInline}>
                  <Icon name="sparkles" size={16} />
                  <p className="body-sm">{selected.kaiNote}</p>
                </div>
              )}

              <div className={s.previewActions}>
                <Button icon={null} disabled={selected.status === 'writing'} onClick={() => regenerate(selected)}>
                  <span className={s.iconLabel}>
                    <Icon name={RefreshIcon} size={16} />
                    Regenerate
                  </span>
                </Button>
                <Button icon="edit" disabled={selected.status === 'writing'} onClick={() => setEditing(selected)}>
                  Edit
                </Button>
                {selected.status === 'approved' ? (
                  <Button onClick={() => unapprove(selected)}>Unapprove</Button>
                ) : (
                  <Button variant="primary" icon="check" disabled={selected.status === 'writing'} onClick={() => approve(selected)}>
                    Approve
                  </Button>
                )}
              </div>
              {selected.status === 'writing' && <p className={cx('body-xs', s.helper)}>You can approve once KAI finishes writing.</p>}
            </Card>
          )}
        </div>
      </div>

      <ActionBar
        label="Review progress"
        summary={
          <span className={s.barSummary}>
            <span className="label-md text-primary tabular">
              {reviewed} of {total} drafts reviewed across Modules {modules[0].number} to {modules[modules.length - 1].number}
            </span>
            <Progress value={(reviewed / total) * 100} width={260} label="Drafts reviewed" />
          </span>
        }
      >
        {toPublish === 0 && (
          <span className={cx('body-xs', s.barReason)} id="publish-reason">
            Approve a draft to publish it
          </span>
        )}
        <Button width={182} onClick={() => setToast({ message: 'Saved for later. Nothing was published.' })}>
          Save for later
        </Button>
        <Button
          width={182}
          icon={null}
          disabled={toPublish === 0}
          aria-describedby={toPublish === 0 ? 'publish-reason' : undefined}
          onClick={() => navigate(`${sampleCourse.path}/create/publish`)}
        >
          <span className={s.iconLabel}>
            <Icon name={SentIcon} size={16} />
            Publish approved ({toPublish})
          </span>
        </Button>
      </ActionBar>

      <EditPanel
        draft={editing}
        onClose={() => setEditing(null)}
        onSave={(patch) => {
          if (!editing) return;
          const before = flow.drafts.find((d) => d.id === editing.id)!;
          updateDraft(editing.id, { ...patch, edited: true });
          setEditing(null);
          setToast({ message: `Changes to ${patch.title} saved`, undo: () => updateDraft(before.id, before) });
        }}
      />

      {toast && (
        <Toast
          message={toast.message}
          action={toast.undo ? { label: 'Undo', onClick: () => { toast.undo?.(); setToast(null); } } : undefined}
          onClose={closeToast}
        />
      )}
      <KaiLauncher />
    </>
  );
}

/** Lightweight editor: the draft title and each slide or section title. */
function EditPanel({
  draft,
  onClose,
  onSave,
}: {
  draft: Draft | null;
  onClose: () => void;
  onSave: (patch: { title: string; preview: PreviewCard[] }) => void;
}) {
  const [title, setTitle] = useState('');
  const [cards, setCards] = useState<PreviewCard[]>([]);
  useEffect(() => {
    if (draft) {
      setTitle(draft.title);
      setCards(draft.preview.map((c) => ({ ...c })));
    }
  }, [draft]);

  const valid = title.trim().length > 0 && cards.every((c) => c.title.trim());

  return (
    <SidePanel
      open={!!draft}
      onClose={onClose}
      title={<span className="heading-md text-primary">Edit draft</span>}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon="check" disabled={!valid} onClick={() => onSave({ title: title.trim(), preview: cards })}>
            Save changes
          </Button>
        </>
      }
    >
      <div className={s.panelBody}>
        <label className={s.field}>
          <span className="label-md text-primary">Title</span>
          <Input aria-label="Draft title" value={title} onChange={(e) => setTitle(e.target.value)} />
        </label>
        {cards.map((c, i) => (
          <label key={c.label} className={s.field}>
            <span className="label-md text-primary">{c.label}</span>
            <Input
              aria-label={`${c.label} title`}
              value={c.title}
              onChange={(e) => setCards((prev) => prev.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)))}
            />
            <span className={cx('body-xs', s.source, c.isNew && s.sourceNew)}>
              <Icon name={Link01Icon} size={12} />
              {c.source}
            </span>
          </label>
        ))}
        <p className="body-xs text-tertiary">Edits keep the citations. Approved drafts stay approved after you save.</p>
      </div>
    </SidePanel>
  );
}
