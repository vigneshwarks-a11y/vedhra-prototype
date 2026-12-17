import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDown01Icon,
  ArrowRight01Icon,
  File02Icon,
  Layers01Icon,
  MoreHorizontalIcon,
  PresentationBarChart01Icon,
  QuestionIcon,
  RefreshIcon,
  TaskAdd01Icon,
  Upload04Icon,
} from '@hugeicons/core-free-icons';
import type { IconSvgElement } from '@hugeicons/react';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Badge, IconButton, Progress, type BadgeTone } from '@/components/primitives';
import { Card } from '@/components/composites';
import { EmptyState, Toast } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKai } from '@/layout/KaiContext';
import { KaiLauncher } from '@/layout/KaiLauncher';
import { sampleCourse, sampleDoubts } from '@/data/courseOverview.sample';
import {
  sampleDefaultQuery,
  sampleDigest,
  sampleLecture13Draft,
  sampleModules,
  sampleSearchAnswers,
  type FileKind,
  type FileStatus,
  type MaterialFile,
  type Module,
  type SearchAnswer,
} from '@/data/courseMaterials.sample';
import { CourseHeader, MessagePanel } from './CourseShell';
import { cx, GlyphButton, GlyphIconButton, Menu, Spinner, type MenuItem } from './ui';
import s from './CourseMaterials.module.css';

type ToastState = { message: string; undo?: () => void } | null;

const KIND_GLYPH: Record<FileKind, IconSvgElement> = {
  slides: PresentationBarChart01Icon,
  notes: File02Icon,
  quiz: QuestionIcon,
  reading: File02Icon,
};

const STATUS_BADGE: Record<FileStatus, { label: string; tone: BadgeTone }> = {
  shared: { label: 'Shared', tone: 'success' },
  draft: { label: 'Draft', tone: 'ai' },
  missing: { label: 'Missing', tone: 'warning' },
};

type CreateOption = { id: string; title: string; meta: string; glyph: IconSvgElement | IconName; to?: string; prompt?: string; featured?: boolean };

const CREATE_OPTIONS: CreateOption[] = [
  { id: 'upload', title: 'Upload files and draft everything', meta: 'Syllabus or notes in, module materials out', glyph: Upload04Icon, to: '/courses/psy-301/create/upload', featured: true },
  { id: 'plan', title: 'Teaching plan from syllabus', meta: 'Week-by-week sessions, applied to timetable', glyph: 'calendar', to: '/courses/teaching-plan', featured: true },
  { id: 'lesson', title: 'Lesson plan + slides', meta: 'From a module and teaching hours', glyph: PresentationBarChart01Icon, prompt: 'Draft a lesson plan and slides for Lecture 13 · Long-term memory' },
  { id: 'quiz', title: 'Quiz', meta: 'Bloom levels, CO-mapped, answer key', glyph: QuestionIcon, to: '/courses/psy-301/quiz' },
  { id: 'assignment', title: 'Assignment + rubric', meta: 'With marking guide', glyph: TaskAdd01Icon, prompt: 'Draft an assignment and rubric for Module 3 · Memory systems' },
  { id: 'recap', title: 'Class recap', meta: 'From your notes after class', glyph: RefreshIcon, prompt: "Draft a class recap from today's Cognitive Psychology notes" },
  { id: 'kit', title: 'Study kit for students', meta: 'Summary, flashcards, practice set', glyph: Layers01Icon, prompt: 'Draft a study kit for Module 3 · Memory systems' },
];

type SearchState =
  | { phase: 'idle' }
  | { phase: 'searching'; query: string }
  | { phase: 'done'; query: string; answer: SearchAnswer | null };

/** 03 Course Materials (Figma 11:689) */
export function CourseMaterials() {
  usePageBreadcrumb(sampleCourse.crumb);
  const { ask } = useKai();
  const [messageOpen, setMessageOpen] = useState(false);
  const [toast, setToast] = useState<ToastState>(null);

  const [modules, setModules] = useState<Module[]>(sampleModules);
  const [openIds, setOpenIds] = useState<string[]>(['m3']);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [l13, setL13] = useState<'missing' | 'drafting' | 'drafted'>('missing');

  const [query, setQuery] = useState(sampleDefaultQuery);
  const [search, setSearch] = useState<SearchState>(() => ({
    phase: 'done',
    query: sampleDefaultQuery,
    answer: sampleSearchAnswers[0].answer,
  }));

  const allFiles = useMemo(() => modules.flatMap((m) => m.files), [modules]);
  const fileCount = allFiles.length;

  const createItems: MenuItem[] = CREATE_OPTIONS.map((o) => ({
    id: o.id,
    label: o.title,
    meta: o.meta,
    glyph: o.glyph,
    to: o.to,
    onSelect: o.prompt ? () => ask(o.prompt!) : undefined,
  }));

  /* ── KAI search ── */
  const runSearch = (e?: FormEvent) => {
    e?.preventDefault();
    const q = query.trim();
    if (!q) return;
    setSearch({ phase: 'searching', query: q });
    setTimeout(() => {
      const canned = sampleSearchAnswers.find((a) => a.match.test(q))?.answer;
      if (canned) return setSearch({ phase: 'done', query: q, answer: canned });
      const words = q.toLowerCase().split(/\W+/).filter((w) => w.length > 3 && !['where', 'what', 'explain', 'about', 'which', 'there'].includes(w));
      const hits = allFiles.filter((f) => f.status !== 'missing' && words.some((w) => f.keywords.includes(w) || f.title.toLowerCase().includes(w))).slice(0, 3);
      setSearch({
        phase: 'done',
        query: q,
        answer: hits.length
          ? {
              heading: `Found in ${hits.length} of your files`,
              text: `“${q}” comes up in ${hits.map((h) => h.title).join(', ')}.`,
              citations: hits.map((h) => ({ fileId: h.id, label: h.title })),
            }
          : null,
      });
    }, 900);
  };

  const showFile = (fileId: string) => {
    const mod = modules.find((m) => m.files.some((f) => f.id === fileId));
    if (mod && !openIds.includes(mod.id)) setOpenIds((ids) => [...ids, mod.id]);
    setHighlight(fileId);
    setTimeout(() => document.getElementById(`file-${fileId}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 50);
  };

  /* ── File actions ── */
  const updateFile = (fileId: string, patch: Partial<MaterialFile>) =>
    setModules((ms) => ms.map((m) => ({ ...m, files: m.files.map((f) => (f.id === fileId ? { ...f, ...patch } : f)) })));

  const removeFile = (mod: Module, file: MaterialFile) => {
    const before = modules;
    setModules((ms) => ms.map((m) => (m.id === mod.id ? { ...m, files: m.files.filter((f) => f.id !== file.id) } : m)));
    setToast({ message: `Removed ${file.title}`, undo: () => setModules(before) });
  };

  const draftLecture13 = () => {
    setL13('drafting');
    setTimeout(() => {
      setL13('drafted');
      updateFile('l13', { status: 'draft', meta: sampleLecture13Draft.meta });
      setHighlight('l13');
    }, 1600);
  };

  const fileMenu = (mod: Module, f: MaterialFile): MenuItem[] => {
    const items: MenuItem[] = [];
    if (f.status === 'shared') {
      items.push({ id: 'ask', label: 'Ask KAI about this file', onSelect: () => ask(`Summarise ${f.title} in 5 points`) });
      items.push({
        id: 'unshare',
        label: 'Stop sharing with students',
        onSelect: () => {
          updateFile(f.id, { status: 'draft' });
          setToast({ message: `${f.title} is no longer shared`, undo: () => updateFile(f.id, { status: 'shared' }) });
        },
      });
    }
    if (f.status === 'draft') {
      if (f.kind === 'quiz') items.push({ id: 'edit', label: 'Open in quiz editor', to: '/courses/psy-301/quiz' });
      else items.push({ id: 'review', label: 'Review draft', to: '/courses/psy-301/create/review' });
    }
    if (f.status === 'missing') {
      items.push({ id: 'upload', label: 'Upload slides', glyph: Upload04Icon, to: '/courses/psy-301/create/upload' });
    }
    items.push({ id: 'remove', label: 'Remove from module', onSelect: () => removeFile(mod, f) });
    return items;
  };

  const toggle = (id: string) => setOpenIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));

  return (
    <>
      <CourseHeader
        tab="materials"
        actions={
          <>
            <Button icon="message" onClick={() => setMessageOpen(true)}>
              Message students
            </Button>
            <Menu
              label="Create with KAI"
              width={320}
              items={createItems}
              trigger={(p) => (
                <Button variant="ai" {...p}>
                  Create with KAI
                </Button>
              )}
            />
          </>
        }
      />

      <div className={s.columns}>
        <div className={s.left}>
          {/* KAI search */}
          <form className={s.search} role="search" onSubmit={runSearch}>
            <span className={s.searchIcon}>
              <Icon name="sparkles" size={16} />
            </span>
            <input
              className={cx('body-sm', s.searchInput)}
              aria-label="Search your course files with KAI"
              placeholder="Ask KAI where something is in your files"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            {query && (
              <IconButton
                icon="close"
                iconSize={16}
                aria-label="Clear search"
                onClick={() => {
                  setQuery('');
                  setSearch({ phase: 'idle' });
                  setHighlight(null);
                }}
              />
            )}
          </form>

          {search.phase === 'searching' && (
            <div className={s.answer} role="status">
              <div className={s.answerHead}>
                <Spinner />
                <span className="caption-overline text-ai">Searching {fileCount} files</span>
              </div>
            </div>
          )}
          {search.phase === 'done' &&
            (search.answer ? (
              <section className={s.answer} aria-label="KAI search result">
                <div className={s.answerHead}>
                  <Icon name="sparkles" size={14} />
                  <span className="caption-overline text-ai">{search.answer.heading}</span>
                </div>
                <p className="body-sm text-primary">{search.answer.text}</p>
                <div className={s.citations}>
                  {search.answer.citations.filter((c) => allFiles.some((f) => f.id === c.fileId)).map((c) => (
                    <button key={c.fileId} type="button" className={cx('label-sm', s.citation)} onClick={() => showFile(c.fileId)}>
                      <Icon name={File02Icon} size={12} />
                      {c.label}
                    </button>
                  ))}
                </div>
              </section>
            ) : (
              <section className={s.answer} aria-label="KAI search result">
                <div className={s.answerHead}>
                  <Icon name="sparkles" size={14} />
                  <span className="caption-overline text-ai">Not found in your files</span>
                </div>
                <p className="body-sm text-primary">
                  KAI searched {fileCount} files for “{search.query}” and found nothing. KAI only answers from your course files.
                </p>
              </section>
            ))}

          {/* Modules */}
          {modules.map((m) => {
            const open = openIds.includes(m.id);
            const panelId = `module-${m.id}`;
            return (
              <Card key={m.id} className={s.module}>
                <div className={s.moduleHead}>
                  <button type="button" className={s.moduleToggle} aria-expanded={open} aria-controls={panelId} onClick={() => toggle(m.id)}>
                    <span className={s.chevron}>
                      <Icon name={open ? ArrowDown01Icon : ArrowRight01Icon} size={16} />
                    </span>
                    <span className={s.moduleText}>
                      <span className="heading-sm text-primary">{m.title}</span>
                      <span className="body-xs text-tertiary">
                        {m.meta} · {m.files.length} {m.files.length === 1 ? 'file' : 'files'}
                      </span>
                    </span>
                  </button>
                  {open && (
                    <GlyphButton size="sm" glyph={Upload04Icon} to="/courses/psy-301/create/upload">
                      Upload
                    </GlyphButton>
                  )}
                </div>
                {open && (
                  <div id={panelId}>
                    {m.files.length === 0 ? (
                      <EmptyState icon="book" title="No files in this module" body="Upload slides or notes, or ask KAI to draft them." />
                    ) : (
                      <ul className={s.files}>
                        {m.files.map((f) => {
                          const badge = STATUS_BADGE[f.status];
                          const isKai = f.kind === 'quiz' && f.status === 'draft';
                          const l13Drafted = f.id === 'l13' && l13 === 'drafted';
                          return (
                            <li key={f.id} id={`file-${f.id}`} className={cx(s.file, highlight === f.id && s.fileSelected)}>
                              <span className={cx(s.fileTile, (isKai || l13Drafted) && s.fileTileAi)}>
                                <Icon name={KIND_GLYPH[f.kind]} size={16} />
                              </span>
                              <div className={s.fileText}>
                                <span className="label-md text-primary">{f.title}</span>
                                <span className="body-xs text-tertiary">{f.meta}</span>
                              </div>
                              <Badge tone={l13Drafted ? 'ai' : badge.tone}>{l13Drafted ? 'Draft ready' : badge.label}</Badge>
                              <Menu
                                label={`Actions for ${f.title}`}
                                width={240}
                                items={fileMenu(m, f)}
                                trigger={(p) => <GlyphIconButton glyph={MoreHorizontalIcon} iconSize={16} aria-label={`More actions for ${f.title}`} {...p} />}
                              />
                            </li>
                          );
                        })}
                      </ul>
                    )}
                    {m.id === 'm3' && l13 !== 'drafted' && m.files.some((f) => f.id === 'l13') && (
                      <div className={s.kaiNote}>
                        <span className="text-ai">{l13 === 'drafting' ? <Spinner /> : <Icon name="sparkles" size={14} />}</span>
                        <p className="body-sm text-primary">
                          {l13 === 'drafting'
                            ? 'Drafting Lecture 13 slides from your outline and the Baddeley reading'
                            : 'Lecture 13 is missing. KAI can draft slides from your outline and the Baddeley reading.'}
                        </p>
                        {l13 === 'missing' && (
                          <button type="button" className={cx('label-sm', s.textLink)} onClick={draftLecture13}>
                            Draft slides
                          </button>
                        )}
                      </div>
                    )}
                    {m.id === 'm3' && l13 === 'drafted' && (
                      <div className={s.kaiNote}>
                        <span className="text-ai">
                          <Icon name="sparkles" size={14} />
                        </span>
                        <p className="body-sm text-primary">Lecture 13 slides drafted. Students see nothing until you review and publish.</p>
                        <Link to="/courses/psy-301/create/review" className={cx('label-sm', s.textLink)}>
                          Review draft
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </Card>
            );
          })}
        </div>

        <div className={s.right}>
          <Card aria-labelledby="create-title">
            <div className={s.cardIntro}>
              <h2 id="create-title" className="heading-sm text-primary">
                Create with KAI
              </h2>
              <p className="body-xs text-tertiary">Grounded in your {fileCount} files for this course. Nothing reaches students until you publish it.</p>
            </div>
            <ul className={s.options}>
              {CREATE_OPTIONS.map((o) => {
                const inner = (
                  <>
                    <span className={s.optionIcon}>
                      <Icon name={o.glyph} size={20} />
                    </span>
                    <span className={s.optionText}>
                      <span className="label-md text-primary">{o.title}</span>
                      <span className="body-xs text-tertiary">{o.meta}</span>
                    </span>
                    <span className={s.optionChevron}>
                      <Icon name={ArrowRight01Icon} size={16} />
                    </span>
                  </>
                );
                return (
                  <li key={o.id}>
                    {o.to ? (
                      <Link to={o.to} className={cx(s.option, o.featured && s.optionFeatured)}>
                        {inner}
                      </Link>
                    ) : (
                      <button type="button" className={s.option} onClick={() => ask(o.prompt!)}>
                        {inner}
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          </Card>
          <DoubtDigest />
        </div>
      </div>

      <MessagePanel open={messageOpen} onClose={() => setMessageOpen(false)} onSent={(m) => setToast({ message: m })} />
      {toast && (
        <Toast
          message={toast.message}
          action={toast.undo ? { label: 'Undo', onClick: () => { toast.undo?.(); setToast(null); } } : undefined}
          onClose={() => setToast(null)}
        />
      )}
      <KaiLauncher />
    </>
  );
}

function DoubtDigest() {
  const [expanded, setExpanded] = useState(false);
  const [recap, setRecap] = useState<'idle' | 'drafting' | 'ready'>('idle');
  const groups = expanded ? sampleDoubts : sampleDoubts.slice(0, 3);
  const max = Math.max(...sampleDoubts.map((d) => d.students));

  const draft = () => {
    setRecap('drafting');
    setTimeout(() => setRecap('ready'), 1500);
  };

  return (
    <Card aria-labelledby="digest-title">
      <div className={s.digestHead}>
        <h2 id="digest-title" className="heading-sm text-primary">
          Doubt digest
        </h2>
        <button type="button" className={cx('label-sm', s.textLink)} aria-expanded={expanded} onClick={() => setExpanded((e) => !e)}>
          {expanded ? 'Show top 3' : `All ${sampleDigest.total}`}
        </button>
      </div>
      <p className="body-xs text-tertiary">{sampleDigest.intro}</p>
      <ul className={s.digest}>
        {groups.map((d) => (
          <li key={d.id} className={s.digestRow}>
            <div className={s.digestLabel}>
              <span className="label-md text-primary">{d.topic}</span>
              <span className="body-xs text-secondary tabular">
                {d.students} {d.students === 1 ? 'student' : 'students'}
              </span>
            </div>
            <Progress value={(d.students / max) * 100} label={`${d.topic}: ${d.students} students asked`} />
          </li>
        ))}
      </ul>
      {recap === 'idle' && (
        <div>
          <Button size="sm" icon="sparkles" onClick={draft}>
            Draft a 10-min recap
          </Button>
        </div>
      )}
      {recap === 'drafting' && (
        <div className={s.kaiNote} role="status">
          <Spinner />
          <p className="body-sm text-primary">Drafting a recap from the top 3 doubt groups</p>
        </div>
      )}
      {recap === 'ready' && (
        <div className={s.kaiNote}>
          <span className="text-ai">
            <Icon name="sparkles" size={14} />
          </span>
          <p className="body-sm text-primary">Recap drafted from 11 student questions and Lecture 12. Not shared yet.</p>
          <Link to="/courses/psy-301/create/review" className={cx('label-sm', s.textLink)}>
            Review
          </Link>
        </div>
      )}
    </Card>
  );
}
