import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { useLocation, useNavigate } from 'react-router-dom';
import { Icon, type IconName } from '@/components/Icon';
import { Kbd } from '@/components/primitives';
import { allCommands, suggestedCommandIds, type CommandItem, type CommandKind } from '@/data/commands.sample';
import { useKai } from '../KaiContext';
import { isStudentPath } from '../studentNav';
import { adminNavFor, isAdminPath } from '../adminNav';
import { useAdminRole } from '@/screens/admin/adminRole';
import { studentCommands, studentRecentSeed, studentSuggestedIds } from './studentCommands';
import { launcherDefaultFor } from '../launcherPrompts';
import s from './topbar.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

type Option = { key: string; type: 'ask'; text: string; icon: IconName; title: string; meta?: string } | { key: string; type: 'item'; item: CommandItem; icon: IconName; title: string; meta?: string };

type Section = { id: string; label: string; options: Option[] };

const STOPWORDS = new Set(['the', 'a', 'an', 'to', 'for', 'of', 'in', 'on', 'with', 'about', 'my', 'me', 'open', 'go', 'find', 'show', 'please']);
const LIMIT: Record<CommandKind, number> = { page: 4, student: 5, course: 4, action: 5 };
const SECTION_LABEL: Record<CommandKind, string> = { page: 'Pages', student: 'Students', course: 'Courses', action: 'Actions' };
const ORDER: CommandKind[] = ['page', 'student', 'course', 'action'];

/** The palette's sources for this portal: students search their own pages, courses and actions, never faculty data. */
const facultySet = { all: allCommands, byId: new Map(allCommands.map((c) => [c.id, c])), suggested: suggestedCommandIds, recentSeed: [] as string[] };
/** Admin: only the pages in this role's own sidebar (same names and grouping), so search never shows faculty or student data. */
function adminSetFor(roleKey: string) {
  const all: CommandItem[] = adminNavFor(roleKey).flatMap((g) =>
    g.items.map((n) => ({ id: `ap-${n.to}`, kind: 'page' as const, icon: n.icon, title: n.label, meta: g.label && g.label !== n.label ? g.label : undefined, to: n.to, keywords: `${g.label ?? ''} ${n.to.replace(/[/_-]/g, ' ')}`.toLowerCase() })),
  );
  return { all, byId: new Map(all.map((c) => [c.id, c])), suggested: [] as string[], recentSeed: all.slice(0, 3).map((c) => c.id) };
}
const studentSet = { all: studentCommands, byId: new Map(studentCommands.map((c) => [c.id, c])), suggested: studentSuggestedIds, recentSeed: studentRecentSeed };
const itemOption = (item: CommandItem): Option => ({ key: item.id, type: 'item', item, icon: item.icon, title: item.title, meta: item.meta });

/** Every meaningful word must prefix-match a word of the item (or appear in it, for 3+ letters). */
function score(item: CommandItem, tokens: string[], q: string) {
  const hay = `${item.title} ${item.meta ?? ''} ${item.keywords ?? ''}`.toLowerCase();
  const words = hay.split(/[^a-z0-9-]+/);
  const ok = tokens.every((t) => words.some((w) => w.startsWith(t)) || (t.length >= 3 && hay.includes(t)));
  if (!ok) return 0;
  const title = item.title.toLowerCase();
  if (title.startsWith(q)) return 3;
  if (tokens.every((t) => title.split(/\s+/).some((w) => w.startsWith(t)))) return 2;
  return 1;
}

function search(query: string, all: CommandItem[]): CommandItem[] {
  const q = query.trim().toLowerCase();
  const tokens = q.split(/\s+/).filter((t) => t && !STOPWORDS.has(t));
  if (!tokens.length) return [];
  return (
    all
      .map((item, i) => ({ item, i, sc: score(item, tokens, q) }))
      .filter((r) => r.sc > 0)
      // Actions keep their listed order (most relevant first, as in Figma F01c); the rest rank by match
      .sort((a, b) => (a.item.kind === 'action' && b.item.kind === 'action' ? 0 : b.sc - a.sc) || a.i - b.i)
      .map((r) => r.item)
  );
}

/**
 * KAI command palette (F01c Home · Search and command bar, 101:17117).
 * Before typing: recents, suggested actions and two KAI prompts for this page.
 * While typing: Ask KAI first, then pages, students, courses and actions.
 * Enter on free text asks KAI; actions only navigate or open a draft. Nothing is sent from here.
 */
export function CommandPalette({ onClose, recents, onOpened }: { onClose: () => void; recents: string[]; onOpened: (id: string) => void }) {
  const { query, setQuery, inputRef, openPanel, launcher } = useKai();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [active, setActive] = useState(0);
  const listId = useId();
  const bodyRef = useRef<HTMLDivElement>(null);
  const trimmed = query.trim();

  const role = useAdminRole();
  const adminSet = useMemo(() => adminSetFor(role.key), [role.key]);
  const admin = isAdminPath(pathname);
  const set = admin ? adminSet : isStudentPath(pathname) ? studentSet : facultySet;
  const sections = useMemo<Section[]>(() => {
    const { all, byId } = set;
    if (!trimmed) {
      const known = recents.filter((id) => byId.has(id));
      const prompts = (launcher ?? launcherDefaultFor(pathname)).suggestions;
      return [
        {
          id: 'recent',
          label: 'Recent',
          options: (known.length ? known : set.recentSeed)
            .map((id) => byId.get(id))
            .filter((c): c is CommandItem => !!c)
            .map(itemOption),
        },
        {
          id: 'suggested',
          label: 'Suggested actions',
          options: set.suggested
            .map((id) => byId.get(id)!)
            .filter(Boolean)
            .map(itemOption),
        },
        {
          id: 'ask',
          label: 'Ask KAI',
          options: prompts.map((p, i) => ({ key: `ask-${i}`, type: 'ask' as const, text: p, icon: 'sparkles' as const, title: p })),
        },
      ].filter((sec) => sec.options.length);
    }
    const results = search(trimmed, all);
    // "message aarav" still names Aarav: look for a student or course named by any word
    const words = trimmed
      .toLowerCase()
      .split(/\s+/)
      .filter((t) => t.length >= 3 && !STOPWORDS.has(t));
    const named = (c: CommandItem) =>
      words.some((t) =>
        c.title
          .toLowerCase()
          .split(/\s+/)
          .some((w) => w.startsWith(t)),
      );
    const student = results.find((r) => r.kind === 'student') ?? all.find((c) => c.kind === 'student' && named(c));
    const course = results.find((r) => r.kind === 'course') ?? all.find((c) => c.kind === 'course' && named(c));
    const askMeta = student ? `Attendance, submissions and notes about ${student.title}` : course ? `Sessions, material and students in ${course.title}` : admin ? 'Answers from your institution’s data' : 'Answers from your courses, attendance and timetable';
    const out: Section[] = [{ id: 'ask', label: 'Ask KAI', options: [{ key: 'ask-free', type: 'ask', text: trimmed, icon: 'sparkles', title: `Ask KAI: “${trimmed}”`, meta: askMeta }] }];
    for (const kind of ORDER) {
      const opts = results
        .filter((r) => r.kind === kind)
        .slice(0, LIMIT[kind])
        .map(itemOption);
      if (opts.length) out.push({ id: kind, label: SECTION_LABEL[kind], options: opts });
    }
    return out;
  }, [trimmed, recents, launcher, pathname, set]);

  const flat = useMemo(() => sections.flatMap((sec) => sec.options), [sections]);
  const noMatches = !!trimmed && flat.length === 1;

  // First option is active whenever the results change
  useEffect(() => setActive(0), [trimmed]);

  // Keep the active option in view
  useEffect(() => {
    bodyRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  useEffect(() => {
    inputRef.current?.focus();
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [inputRef]);

  const choose = (opt: Option | undefined) => {
    if (!opt) return;
    if (opt.type === 'ask') {
      onClose();
      openPanel(opt.text);
      return;
    }
    onOpened(opt.item.id);
    onClose();
    navigate(opt.item.to, opt.item.state ? { state: opt.item.state } : undefined);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => (i + 1) % flat.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => (i - 1 + flat.length) % flat.length);
    } else if (e.key === 'Home' && !query) {
      e.preventDefault();
      setActive(0);
    } else if (e.key === 'End' && !query) {
      e.preventDefault();
      setActive(flat.length - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      choose(flat[active]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
    } else if (e.key === 'Tab') {
      // Focus stays in the palette: the input is its only tab stop
      e.preventDefault();
    }
  };

  let index = -1;
  const optionId = (i: number) => `${listId}-opt-${i}`;

  return createPortal(
    <>
      <div className={s.scrim} onMouseDown={onClose} aria-hidden="true" />
      <div className={s.palette} role="dialog" aria-modal="true" aria-label="Search and commands">
        <div className={s.paletteInputRow}>
          <span className={s.paletteSearchIcon}>
            <Icon name="search" size={16} />
          </span>
          <input
            ref={inputRef}
            className={`body-md ${s.paletteInput}`}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={flat.length ? optionId(active) : undefined}
            aria-label="Search pages, students, courses and actions, or ask KAI"
            placeholder={admin ? 'Search pages or ask KAI' : set === studentSet ? 'Search or ask KAI. Try “pay fees” or “gate pass”' : 'Search or ask KAI. Try “message Aarav” or “mark attendance”'}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKeyDown}
            autoComplete="off"
            spellCheck={false}
          />
          <button type="button" className={cx('label-sm', s.escHint)} tabIndex={-1} onClick={onClose} aria-label="Close">
            Esc
          </button>
        </div>
        <div ref={bodyRef} className={s.paletteBody} role="listbox" id={listId} aria-label="Results">
          {sections.map((sec) => (
            <div key={sec.id} className={s.section} role="group" aria-labelledby={`${listId}-${sec.id}`}>
              <p id={`${listId}-${sec.id}`} className={s.sectionLabel}>
                {sec.label}
              </p>
              {sec.options.map((opt) => {
                index += 1;
                const i = index;
                const kai = opt.type === 'ask' || opt.icon === 'sparkles';
                return (
                  <div
                    key={opt.key}
                    id={optionId(i)}
                    data-index={i}
                    role="option"
                    aria-selected={i === active}
                    className={s.option}
                    onMouseMove={() => i !== active && setActive(i)}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => choose(opt)}
                  >
                    <span className={cx(s.optionIcon, kai && s.optionIconKai)}>
                      <Icon name={opt.icon} size={16} />
                    </span>
                    <span className={s.optionLine}>
                      <span className={s.optionTitle}>{opt.title}</span>
                      {opt.meta && (
                        <>
                          <span className={s.optionDash} aria-hidden="true">
                            —
                          </span>
                          <span className={s.optionMeta}>{opt.meta}</span>
                        </>
                      )}
                    </span>
                    <span className={s.optionArrow} aria-hidden="true">
                      <Icon name="arrow-right" size={16} />
                    </span>
                  </div>
                );
              })}
              {sec.id === 'ask' && noMatches && <p className={cx('body-sm', s.noResults)}>No pages, students, courses or actions match “{trimmed}”. Press Enter to ask KAI.</p>}
            </div>
          ))}
        </div>
        <div className={s.paletteFoot} aria-hidden="true">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd>
          <span>to navigate</span>
          <Kbd>↵</Kbd>
          <span>to select</span>
          <Kbd>Esc</Kbd>
          <span>to close</span>
        </div>
      </div>
    </>,
    document.body,
  );
}
