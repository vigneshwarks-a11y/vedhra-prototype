import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowDown01Icon, ArrowRight01Icon, Clock01Icon, File02Icon, Upload04Icon } from '@hugeicons/core-free-icons';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon } from '@/components/Icon';
import { Badge, Progress } from '@/components/primitives';
import { ActionBar, Card, CardHeader } from '@/components/composites';
import { Input, Toast } from '@/components/controls';
import { KaiLauncher } from '@/layout/KaiLauncher';
import { sampleCourse, sampleOutcomes, sampleReadSummaries } from '@/data/createFlow.sample';
import { FlowHeader } from './FlowStepper';
import { getFlow, includedExisting, setFlow, uploadedFiles, useFlow } from './flowState';
import s from './flow.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/** One simulated reading tick. About 12 seconds end to end. */
const TICK_MS = 250;
const STEP_PCT = 2;
const SECONDS_PER_PCT = 0.6; // "about 1 minute" in real use; shown as time left

type ReadItem = { id: string; name: string; summary: string; pages: number };

/** 16.2 KAI reading (Figma 40:4420). Step 2: reading progress, structure, gaps, outcomes. */
export function KaiReading() {
  const flow = useFlow();
  const navigate = useNavigate();
  const [open, setOpen] = useState<Set<string>>(() => new Set(['m3']));
  const [editing, setEditing] = useState(false);
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  // What KAI reads, in order: each new upload, then the included course files as one bundle.
  const items: ReadItem[] = useMemo(() => {
    const files = uploadedFiles(flow).map((f) => ({
      id: f.id,
      name: f.name,
      summary: sampleReadSummaries[f.id] ?? `${f.pages} pages matched to the course modules`,
      pages: f.pages,
    }));
    const course = includedExisting(flow);
    const bundle = course.length
      ? [{ id: 'course', name: `${course.length} course ${course.length === 1 ? 'file' : 'files'}`, summary: course.map((c) => c.name.replace(' slides', '')).join(', '), pages: 12 }]
      : [];
    // The long reading goes last, as in Figma.
    const long = files.filter((f) => f.id === 'f-baddeley');
    return [...files.filter((f) => f.id !== 'f-baddeley'), ...bundle, ...long];
  }, [flow]);

  // Uploads still in flight finish in the background before KAI reads them.
  useEffect(() => {
    if (getFlow().uploads.some((u) => u.status === 'uploading')) {
      setFlow((st) => ({ uploads: st.uploads.map((u) => (u.status === 'uploading' ? { ...u, status: 'uploaded', progress: 100 } : u)) }));
    }
  }, []);

  // Simulated reading progress.
  useEffect(() => {
    if (flow.readDone) return;
    const t = setInterval(() => {
      setFlow((st) => {
        const p = Math.min(100, st.readProgress + STEP_PCT);
        return { readProgress: p, readDone: p >= 100 };
      });
    }, TICK_MS);
    return () => clearInterval(t);
  }, [flow.readDone]);

  const p = flow.readProgress;
  const share = 100 / Math.max(1, items.length);
  const fileState = (i: number) => {
    const start = i * share;
    const end = (i + 1) * share;
    if (p >= end || flow.readDone) return { state: 'done' as const, page: 0 };
    if (p >= start) return { state: 'reading' as const, page: Math.max(1, Math.ceil(((p - start) / share) * items[i].pages)) };
    return { state: 'waiting' as const, page: 0 };
  };
  // The syllabus gives the structure and outcomes; show them once it is read.
  const syllabusRead = flow.readDone || p >= share;
  const secondsLeft = Math.max(1, Math.round((100 - p) * SECONDS_PER_PCT));

  const gaps = flow.modules.filter((m) => !m.hasNotes);
  const noteModules = flow.modules.filter((m) => m.hasNotes);
  const draftCount = noteModules.length * flow.draftTypes.length;
  const firstNote = noteModules[0]?.number;
  const lastNote = noteModules[noteModules.length - 1]?.number;

  const toggleOpen = (id: string) =>
    setOpen((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const toggleTopic = (mid: string, tid: string) =>
    setFlow((st) => ({
      modules: st.modules.map((m) =>
        m.id === mid ? { ...m, topics: m.topics.map((t) => (t.id === tid ? { ...t, included: !t.included } : t)) } : m,
      ),
    }));

  const rename = (mid: string, title: string) =>
    setFlow((st) => ({ modules: st.modules.map((m) => (m.id === mid ? { ...m, title } : m)) }));

  const skipGaps = () => {
    setFlow({ gapDecision: 'skipped' });
    setToast({ message: 'Modules 4 and 5 will be drafted from the syllabus only', undo: () => setFlow({ gapDecision: 'open' }) });
  };

  const gapTitle = gaps.length === 1 ? `Module ${gaps[0].number} has no notes yet` : `Modules ${gaps.map((g) => g.number).join(' and ')} have no notes yet`;

  return (
    <>
      <FlowHeader current={1} />

      <div className={s.columns}>
        <div className={s.left}>
          <Card className={s.card} aria-labelledby="reading">
            <CardHeader id="reading" title={flow.readDone ? 'Finished reading your files' : 'Reading your files'} />
            <div className={s.outcome}>
              <Progress value={p} label="Reading progress" />
              <span className={cx('body-xs text-secondary tabular', s.nowrap)} aria-live="polite">
                {flow.readDone ? '100% · done' : `${Math.round(p)}% · about ${secondsLeft} seconds left`}
              </span>
            </div>
            <ul className={s.fileList} aria-label="Files">
              {items.map((it, i) => {
                const st = fileState(i);
                return (
                  <li key={it.id} className={s.fileRow}>
                    <span className={s.tile}>
                      <Icon name={File02Icon} size={16} />
                    </span>
                    <div className={s.fileText}>
                      <span className="label-md text-primary">{it.name}</span>
                      {st.state === 'done' && <span className="body-xs text-tertiary">{it.summary}</span>}
                      {st.state === 'reading' && (
                        <span className={cx('body-xs tabular', s.textBrand)}>
                          Reading page {Math.min(st.page, it.pages)} of {it.pages}
                        </span>
                      )}
                      {st.state === 'waiting' && <span className="body-xs text-tertiary">Waiting</span>}
                    </div>
                    {st.state === 'done' && (
                      <span className={s.ok}>
                        <Icon name="check" size={16} label="Read" />
                      </span>
                    )}
                    {st.state === 'reading' && (
                      <span className={s.busy}>
                        <Icon name={Clock01Icon} size={16} label="Reading" />
                      </span>
                    )}
                    {st.state === 'waiting' && (
                      <span className={s.wait}>
                        <Icon name={Clock01Icon} size={16} label="Waiting" />
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card className={s.card} aria-labelledby="structure">
            <div className={s.cardHead}>
              <h2 id="structure" className="heading-sm text-primary">
                Course structure KAI found
              </h2>
              <button type="button" className={s.textButton} disabled={!syllabusRead} onClick={() => setEditing((v) => !v)}>
                {editing ? 'Done' : 'Edit structure'}
              </button>
            </div>
            {!syllabusRead ? (
              <div className={s.placeholderBlock}>
                <p className="body-sm text-secondary">Modules appear here once KAI has read the syllabus.</p>
              </div>
            ) : (
              <ul className={s.moduleList}>
                {flow.modules.map((m) => {
                  const isOpen = open.has(m.id);
                  const included = m.topics.filter((t) => t.included).length;
                  const topicsLine = included === m.topics.length ? `${m.topics.length} topics` : `${included} of ${m.topics.length} topics`;
                  return (
                    <li key={m.id} className={s.module}>
                      {editing ? (
                        <div className={s.moduleEdit}>
                          <span className="label-md text-secondary tabular">Module {m.number}</span>
                          <Input aria-label={`Module ${m.number} title`} value={m.title} onChange={(e) => rename(m.id, e.target.value)} />
                        </div>
                      ) : (
                        <button type="button" className={s.moduleHead} aria-expanded={isOpen} onClick={() => toggleOpen(m.id)}>
                          <span className={s.chev}>
                            <Icon name={isOpen ? ArrowDown01Icon : ArrowRight01Icon} size={16} />
                          </span>
                          <span className={s.fileText}>
                            <span className="label-md text-primary">
                              Module {m.number} · {m.title}
                            </span>
                            <span className="body-xs text-tertiary">{topicsLine}</span>
                          </span>
                          <Badge tone={m.coverage.tone}>{m.coverage.label}</Badge>
                        </button>
                      )}
                      {isOpen && !editing && (
                        <div className={s.topics}>
                          {m.topics.map((t) => (
                            <label key={t.id} className={s.checkRow}>
                              <Checkbox aria-label={`Include ${t.title}`} checked={t.included} onChange={() => toggleTopic(m.id, t.id)} />
                              <span className="body-sm text-primary">{t.title}</span>
                            </label>
                          ))}
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className={s.right}>
          {syllabusRead && gaps.length > 0 && (
            <section className={s.kaiBox} aria-label={`KAI: ${gapTitle}`}>
              <div className={s.kaiMeta}>
                <Icon name="sparkles" size={14} />
                <span className="caption-overline">KAI</span>
                <span className="body-xs text-tertiary">from the structure check</span>
              </div>
              <h3 className="heading-sm text-primary">{gapTitle}</h3>
              {flow.gapDecision === 'open' ? (
                <>
                  <p className="body-sm text-secondary">
                    KAI will draft them from the syllabus and reading list only, and mark each draft “Needs your input” so you can add
                    examples.
                  </p>
                  <div className={s.kaiActions}>
                    <Button size="sm" icon={null} width={132} to={`${sampleCourse.path}/create/upload`}>
                      <span className={s.iconLabel}>
                        <Icon name={Upload04Icon} size={16} />
                        Add notes
                      </span>
                    </Button>
                    <Button size="sm" onClick={skipGaps}>
                      Skip for now
                    </Button>
                  </div>
                </>
              ) : (
                <>
                  <p className="body-sm text-secondary">
                    Skipped. Drafts for these modules will be marked “Needs your input” and come after Modules {firstNote} to {lastNote}.
                  </p>
                  <div className={s.kaiActions}>
                    <Button size="sm" onClick={() => setFlow({ gapDecision: 'open' })}>
                      Change this
                    </Button>
                  </div>
                </>
              )}
            </section>
          )}

          <Card className={s.card} aria-labelledby="outcomes">
            <CardHeader id="outcomes" title="Outcomes found" />
            {syllabusRead ? (
              <ul className={s.outcomes}>
                {sampleOutcomes.map((o) => (
                  <li key={o.code} className={s.outcome}>
                    <Badge tone="info">{o.code}</Badge>
                    <span className="body-sm text-primary">{o.text}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="body-sm text-tertiary">Outcomes come from the syllabus. Still reading.</p>
            )}
          </Card>
        </div>
      </div>

      <ActionBar
        label="Start drafting"
        summary={
          <span className={s.barSummary}>
            <span className="label-md text-primary">
              KAI will draft {draftCount} items for Modules {firstNote} to {lastNote} first
            </span>
            {!flow.readDone && (
              <span className={cx('body-xs', s.barReason)} id="draft-reason">
                Available when KAI finishes reading
              </span>
            )}
          </span>
        }
      >
        <Button width={140} to={`${sampleCourse.path}/create/upload`}>
          Back
        </Button>
        <Button
          variant="primary"
          icon="sparkles"
          disabled={!flow.readDone || draftCount === 0}
          aria-describedby={!flow.readDone ? 'draft-reason' : undefined}
          onClick={() => navigate(`${sampleCourse.path}/create/review`)}
        >
          Start drafting
        </Button>
      </ActionBar>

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
