import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Icon, type IconName } from '@/components/Icon';
import s from './requestSearch.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

type Topic = { label: string; kw?: RegExp; hint?: string; answer?: string; raise?: string };
type CaseType = { label: string; icon: IconName; topics: Topic[]; checked?: string; course?: boolean };
type Hit = { type: string; topic?: string; label: string; sub: string; icon: IconName; score: number };

/**
 * Search-as-you-type for requests (Support and Raise a request). Typing shows matching case types and topics
 * as cards in a panel under the box; picking one starts the request there. Enter hands the text to KAI.
 */
export function RequestSearch({
  types,
  onPick,
  onSubmit,
  chips = [],
  placeholder = 'What do you need help with? e.g. “course”, “hostel fan”, “fee instalment”',
  autoFocus,
  initial = '',
}: {
  types: Record<string, CaseType>;
  onPick: (type: string, topic?: string) => void;
  onSubmit: (text: string) => void;
  chips?: { label: string; type: string; topic?: string }[];
  placeholder?: string;
  autoFocus?: boolean;
  initial?: string;
}) {
  const [q, setQ] = useState(initial);
  const [open, setOpen] = useState(false);
  const [all, setAll] = useState(false);
  const [active, setActive] = useState(-1);
  const wrap = useRef<HTMLDivElement>(null);
  const listId = useId();

  const hits = useMemo<Hit[]>(() => {
    const words = q
      .toLowerCase()
      .split(/\s+/)
      .filter((w) => w.length > 1);
    if (!words.length) return [];
    const out: Hit[] = [];
    const has = (hay: string, w: string) => hay.includes(w) || hay.split(/[^a-z0-9]+/).some((x) => x.startsWith(w));
    Object.entries(types).forEach(([id, t]) => {
      // Type match: its name, what KAI checks for it, and course-related types for “course/subject/class”
      const typeHay = `${t.label} ${id} ${t.checked ?? ''} ${t.course ? 'course courses subject class lecture faculty' : ''}`.toLowerCase();
      const typeScore = words.reduce((n, w) => n + (t.label.toLowerCase().includes(w) ? 3 : has(typeHay, w) ? 1.5 : 0), 0);
      const topicHits: Hit[] = [];
      t.topics.forEach((tp) => {
        const pl = tp.label.toLowerCase();
        const more = `${tp.hint ?? ''} ${tp.answer ?? ''} ${tp.raise ?? ''}`.toLowerCase();
        const sc = words.reduce((n, w) => n + (pl.includes(w) ? 2.5 : has(pl, w) ? 2 : 0) + (tp.kw?.test(w) ? 1 : 0) + (has(more, w) ? 0.6 : 0), 0);
        if (sc) topicHits.push({ type: id, topic: tp.label, label: tp.label, sub: t.label, icon: t.icon, score: sc + typeScore / 3 });
      });
      if (typeScore || topicHits.length) out.push({ type: id, label: t.label, sub: `${t.topics.length} topics`, icon: t.icon, score: typeScore + (topicHits.length ? 1 : 0) + 0.5 });
      out.push(...topicHits);
    });
    return out.sort((a, b) => b.score - a.score);
  }, [q, types]);
  const shown = all ? hits : hits.slice(0, 8);

  useEffect(() => {
    const onDown = (e: MouseEvent) => !wrap.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);
  useEffect(() => {
    setActive(-1);
    setAll(false);
  }, [q]);

  const pick = (h: Hit) => {
    setOpen(false);
    onPick(h.type, h.topic);
  };

  return (
    <div ref={wrap} className={s.wrap}>
      <form
        className={s.box}
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (active >= 0 && shown[active]) return pick(shown[active]);
          if (q.trim()) {
            setOpen(false);
            onSubmit(q.trim());
          }
        }}
      >
        <Icon name="sparkles" size={16} />
        <input
          className="body-md"
          value={q}
          autoFocus={autoFocus}
          placeholder={placeholder}
          aria-label="Search request types or describe what you need"
          role="combobox"
          aria-expanded={open && !!q.trim()}
          aria-controls={listId}
          aria-autocomplete="list"
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape') setOpen(false);
            if (e.key === 'ArrowDown') {
              e.preventDefault();
              setOpen(true);
              setActive((a) => Math.min(shown.length - 1, a + 1));
            }
            if (e.key === 'ArrowUp') {
              e.preventDefault();
              setActive((a) => Math.max(-1, a - 1));
            }
          }}
        />
        {q && (
          <button type="button" className={s.clear} aria-label="Clear" onClick={() => setQ('')}>
            <Icon name="close" size={14} />
          </button>
        )}
        <button type="submit" className={cx('label-md', s.ask)} disabled={!q.trim()}>
          <Icon name="send" size={14} />
          Ask KAI
        </button>
      </form>

      {open && q.trim() && (
        <div className={s.panel} id={listId} role="listbox" aria-label="Matching request types">
          <p className="body-sm text-secondary">
            {hits.length ? `${hits.length} ${hits.length === 1 ? 'match' : 'matches'}` : 'No request type matches yet.'}{' '}
            <span className="text-tertiary">{hits.length ? 'Pick one, or press Enter to describe it to KAI.' : 'Press Enter and KAI will work out where it goes.'}</span>
          </p>
          {hits.length > 0 && (
            <div className={s.grid}>
              {shown.map((h, i) => (
                <button key={`${h.type}-${h.topic ?? ''}`} type="button" role="option" aria-selected={i === active} className={cx(s.card, i === active && s.cardActive)} onClick={() => pick(h)}>
                  <span className={cx(s.tile, !h.topic && s.tileType)} aria-hidden="true">
                    <Icon name={h.icon} size={24} />
                  </span>
                  <span className={cx('label-md text-primary', s.cardLabel)}>{h.label}</span>
                  <span className="body-xs text-tertiary">{h.topic ? h.sub : 'Case type'}</span>
                </button>
              ))}
            </div>
          )}
          {hits.length > 8 && (
            <button type="button" className={cx('label-md', s.more)} onClick={() => setAll((a) => !a)}>
              <Icon name={all ? 'chevron-up' : 'chevron-down'} size={16} />
              {all ? 'Show fewer' : `Show all ${hits.length}`}
            </button>
          )}
        </div>
      )}

      {chips.length > 0 && (
        <div className={s.chips}>
          {chips.map((c) => (
            <button key={c.label} type="button" className={cx('label-md', s.chip)} onClick={() => onPick(c.type, c.topic)}>
              <Icon name={types[c.type]?.icon ?? 'support'} size={14} />
              {c.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
