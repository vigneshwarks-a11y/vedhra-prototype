import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { Attachment01Icon, File02Icon, Upload04Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon } from '@/components/Icon';
import { IconButton, Progress } from '@/components/primitives';
import { ActionBar, Card, CardHeader } from '@/components/composites';
import { Chip, EmptyState, Toast } from '@/components/controls';
import { KaiLauncher } from '@/layout/KaiLauncher';
import { draftTypeOptions, sampleCourse, type DraftType, type UploadFile } from '@/data/createFlow.sample';
import { FlowHeader } from './FlowStepper';
import { formatSize, includedExisting, setFlow, uploadedFiles, useFlow } from './flowState';
import s from './flow.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

const MAX_BYTES = 50 * 1024 * 1024;
const ACCEPT = '.pdf,.doc,.docx,.ppt,.pptx,.txt,.md';
const OK_EXT = /\.(pdf|docx?|pptx?|txt|md)$/i;

let nextId = 1;

/** Validate a picked or dropped file and turn it into an upload row. */
function toUpload(f: File): UploadFile {
  const id = `u-${Date.now()}-${nextId++}`;
  const base = { id, name: f.name, size: f.size, progress: 0, pages: Math.max(4, Math.round(f.size / 60000)) };
  if (!OK_EXT.test(f.name)) return { ...base, status: 'failed', error: 'Not supported · use PDF, Word or PowerPoint' };
  if (f.size > MAX_BYTES) return { ...base, status: 'failed', error: 'Too large · over 50 MB' };
  return { ...base, status: 'uploading' };
}

/** 16.1 Upload files (Figma 39:4250). Step 1 of the draft review flow. */
export function UploadFiles() {
  const flow = useFlow();
  const navigate = useNavigate();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  // Simulated upload progress: every uploading row moves forward until it is done.
  const uploading = flow.uploads.some((f) => f.status === 'uploading');
  useEffect(() => {
    if (!uploading) return;
    const t = setInterval(() => {
      setFlow((st) => ({
        uploads: st.uploads.map((f) => {
          if (f.status !== 'uploading') return f;
          const progress = Math.min(100, f.progress + 4 + Math.random() * 8);
          return progress >= 100 ? { ...f, progress: 100, status: 'uploaded' } : { ...f, progress };
        }),
      }));
    }, 300);
    return () => clearInterval(t);
  }, [uploading]);

  const addFiles = (list: FileList | null) => {
    if (!list?.length) return;
    const rows = [...list].map(toUpload);
    setFlow((st) => ({ uploads: [...st.uploads, ...rows], readDone: false, readProgress: 0 }));
  };

  const remove = (f: UploadFile) => {
    const before = flow.uploads;
    setFlow({ uploads: before.filter((x) => x.id !== f.id), readDone: false, readProgress: 0 });
    setToast({
      message: f.status === 'uploading' ? `Upload of ${f.name} cancelled` : `${f.name} removed`,
      undo: f.status === 'uploading' ? undefined : () => setFlow({ uploads: before }),
    });
  };

  const toggleExisting = (id: string) =>
    setFlow((st) => ({ existing: st.existing.map((e) => (e.id === id ? { ...e, included: !e.included } : e)) }));

  const toggleType = (t: DraftType) =>
    setFlow((st) => ({
      draftTypes: st.draftTypes.includes(t) ? st.draftTypes.filter((x) => x !== t) : draftTypeOptions.filter((x) => x === t || st.draftTypes.includes(x)),
    }));

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setDragging(false);
    addFiles(e.dataTransfer.files);
  };

  const newCount = uploadedFiles(flow).length;
  const courseCount = includedExisting(flow).length;
  const reason = uploading
    ? 'Wait for uploads to finish'
    : newCount + courseCount === 0
      ? 'Add or select at least one file'
      : flow.draftTypes.length === 0
        ? 'Pick at least one thing for KAI to draft'
        : null;

  return (
    <>
      <FlowHeader current={0} />

      <div className={s.columns}>
        <div className={s.left}>
          <Card className={s.card} aria-labelledby="add-files">
            <CardHeader id="add-files" title="Add your course files" />
            <div
              className={cx(s.dropZone, dragging && s.dropActive)}
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
            >
              <span className={s.dropIcon}>
                <Icon name={Upload04Icon} size={24} />
              </span>
              <p className="heading-sm text-primary">{dragging ? 'Drop to upload' : 'Drop your syllabus, notes or slides here'}</p>
              <p className="body-sm text-tertiary">PDF, Word, PowerPoint or a Google Drive link · up to 50 MB each</p>
              <Button icon={null} onClick={() => inputRef.current?.click()}>
                <span className={s.iconLabel}>
                  <Icon name={Attachment01Icon} size={16} />
                  Browse files
                </span>
              </Button>
              <input
                ref={inputRef}
                type="file"
                multiple
                accept={ACCEPT}
                className={s.hiddenInput}
                aria-label="Choose files to upload"
                onChange={(e) => {
                  addFiles(e.target.files);
                  e.target.value = '';
                }}
              />
            </div>

            {flow.uploads.length === 0 ? (
              <EmptyState icon="plus" title="No new files yet" body="Drop files above, or keep only the course files on the right." />
            ) : (
              <ul className={s.fileList} aria-label="New files">
                {flow.uploads.map((f) => (
                  <li key={f.id} className={s.fileRow}>
                    <span className={s.tile}>
                      <Icon name={File02Icon} size={16} />
                    </span>
                    <div className={s.fileText}>
                      <div className={s.fileTop}>
                        <span className="label-md text-primary">{f.name}</span>
                        <span className="body-xs text-tertiary tabular">{formatSize(f.size)}</span>
                      </div>
                      {f.status === 'uploading' && <Progress value={f.progress} label={`${f.name} upload`} />}
                      {f.status === 'uploading' && (
                        <span className="body-xs text-secondary tabular">Uploading · {Math.round(f.progress)}%</span>
                      )}
                      {f.status === 'uploaded' && <span className={cx('body-xs', s.textSuccess)}>Uploaded</span>}
                      {f.status === 'failed' && <span className={cx('body-xs', s.textDanger)}>{f.error}</span>}
                    </div>
                    {f.status === 'uploaded' && (
                      <span className={s.ok}>
                        <Icon name="check" size={16} label="Uploaded" />
                      </span>
                    )}
                    <IconButton
                      icon="close"
                      iconSize={16}
                      aria-label={f.status === 'uploading' ? `Cancel upload of ${f.name}` : `Remove ${f.name}`}
                      onClick={() => remove(f)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        <div className={s.right}>
          <Card className={s.card} aria-labelledby="existing">
            <CardHeader id="existing" title="Already in this course" />
            <p className="body-xs text-tertiary">
              KAI found these in your course space. Include them so drafts match what students have already seen.
            </p>
            {flow.existing.map((e) => (
              <label key={e.id} className={s.checkRow}>
                <Checkbox aria-label={`Include ${e.name}`} checked={e.included} onChange={() => toggleExisting(e.id)} />
                <span className={s.checkText}>
                  <span className="label-md text-primary">{e.name}</span>
                  <span className="body-xs text-tertiary">{e.meta}</span>
                </span>
              </label>
            ))}
          </Card>

          <Card className={s.card} aria-labelledby="draft-types">
            <CardHeader id="draft-types" title="What KAI drafts per module" />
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
          </Card>
        </div>
      </div>

      <ActionBar
        label="Continue to reading"
        summary={
          <span className={s.barSummary}>
            <span className="label-md text-primary">
              {newCount} new {newCount === 1 ? 'file' : 'files'} and {courseCount} course {courseCount === 1 ? 'file' : 'files'} selected
            </span>
            {reason && (
              <span className={cx('body-xs', s.barReason)} id="read-reason">
                {reason}
              </span>
            )}
          </span>
        }
      >
        <Button width={164} to={sampleCourse.path}>
          Cancel
        </Button>
        <Button
          variant="primary"
          icon="sparkles"
          disabled={!!reason}
          aria-describedby={reason ? 'read-reason' : undefined}
          onClick={() => {
            setFlow({ readDone: false, readProgress: 0 });
            navigate(`${sampleCourse.path}/create/reading`);
          }}
        >
          Let KAI read them
        </Button>
      </ActionBar>

      {toast && <Toast message={toast.message} action={toast.undo ? { label: 'Undo', onClick: () => { toast.undo?.(); setToast(null); } } : undefined} onClose={closeToast} />}
      <KaiLauncher />
    </>
  );
}
