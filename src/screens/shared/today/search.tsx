import { useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { Icon } from '@/components/Icon';
import type { AnalysisSnapshot, SearchItem, SearchKind } from './types';
import s from './today.module.css';

/**
 * Global search (⌘K / Ctrl K): students, departments, projects, frameworks, indicators and priorities, each opening
 * the record or analysis the person may see; Enter on free text asks Vedhra. Portal-agnostic: the portal passes the
 * items it permits and what "ask" does.
 */

/** Today registers its Ask panel here while it is open, so Enter in search answers on Today */
/** Ask on Today; a saved analysis passes its snapshot so it reopens with its original scope, period, evidence and sources */
type AskHandler = (q: string, saved?: AnalysisSnapshot) => void;
let askHandler: AskHandler | null = null;
export const setTodayAskHandler = (f: AskHandler | null) => {
  askHandler = f;
};
export const todayAskHandler = () => askHandler;

const ORDER: SearchKind[] = ['Priorities', 'Indicators', 'Reports', 'Domains', 'Students', 'Departments', 'Projects', 'Frameworks', 'Following', 'Saved views', 'History', 'Pages'];
const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

export function searchItems(items: SearchItem[], query: string): SearchItem[] {
  const tokens = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!tokens.length) return [];
  return items
    .map((it) => {
      const hay = `${it.title} ${it.meta ?? ''} ${it.words ?? ''} ${it.kind}`.toLowerCase();
      const ok = tokens.every((t) => hay.includes(t));
      return { it, sc: ok ? (it.title.toLowerCase().startsWith(tokens[0]) ? 2 : 1) : 0 };
    })
    .filter((x) => x.sc > 0)
    .sort((a, b) => b.sc - a.sc)
    .map((x) => x.it)
    // One row per record: the same title under the same kind (a module and a store both registering it) shows once
    .filter((it, i, all) => all.findIndex((o) => o.kind === it.kind && o.title.trim().toLowerCase() === it.title.trim().toLowerCase()) === i);
}

export function GlobalSearch({ items, suggestions, onAsk, open, onClose }: { items: () => SearchItem[]; suggestions: string[]; onAsk: (q: string) => void; open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [active, setActive] = useState(0);
  const ref = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const all = useMemo(() => (open ? items() : []), [open, items]);
  const results = useMemo(() => (q.trim().length >= 2 ? searchItems(all, q.trim()) : []), [all, q]);
  const groups = ORDER.map((k) => ({ k, rows: results.filter((r) => r.kind === k).slice(0, 5) })).filter((g) => g.rows.length);
  const flat = groups.flatMap((g) => g.rows);
  useEffect(() => {
    if (open) {
      setQ('');
      setActive(0);
      setTimeout(() => ref.current?.focus(), 0);
    }
  }, [open]);
  useEffect(() => setActive(0), [q]);
  if (!open) return null;
  const go = (it: SearchItem) => {
    onClose();
    navigate(it.to);
  };
  const ask = (text: string) => {
    onClose();
    onAsk(text);
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown') (e.preventDefault(), setActive((i) => Math.min(flat.length, i + 1)));
    else if (e.key === 'ArrowUp') (e.preventDefault(), setActive((i) => Math.max(0, i - 1)));
    else if (e.key === 'Enter') {
      e.preventDefault();
      // Row 0 is "Ask Vedhra"; results follow
      if (active > 0 && flat[active - 1]) go(flat[active - 1]);
      else if (q.trim()) ask(q.trim());
    }
  };
  let idx = 0;
  return createPortal(
    <div className={s.searchScrim} onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className={s.search} role="dialog" aria-modal="true" aria-label="Search">
        <div className={s.searchInputRow}>
          <Icon name="search" size={16} />
          <input ref={ref} className="body-md" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={onKey} placeholder="Ask Vedhra or search students, departments, projects…" aria-label="Ask Vedhra or search" />
          <kbd className={s.kbd}>ESC</kbd>
        </div>
        <div className={s.searchBody}>
          {q.trim().length < 2 ? (
            <>
              <p className={cx('label-sm', s.eyebrowPlain)}>SUGGESTED INSIGHTS</p>
              {suggestions.map((t) => (
                <button key={t} type="button" className={s.searchRow} onClick={() => ask(t)}>
                  <Icon name="sparkles" size={16} />
                  <span className="body-sm">{t}</span>
                  <Icon name="arrow-right" size={14} />
                </button>
              ))}
            </>
          ) : (
            <>
              <button type="button" className={cx(s.searchRow, active === 0 && s.searchActive)} onClick={() => ask(q.trim())} onMouseMove={() => setActive(0)}>
                <Icon name="sparkles" size={16} />
                <span className="body-sm">
                  Ask Vedhra: “{q.trim()}”
                </span>
                <Icon name="arrow-right" size={14} />
              </button>
              {groups.map((g) => (
                <div key={g.k} role="group" aria-label={g.k}>
                  <p className={cx('label-sm', s.eyebrowPlain)}>{g.k.toUpperCase()}</p>
                  {g.rows.map((r) => {
                    idx += 1;
                    const i = idx;
                    return (
                      <button key={r.id} type="button" className={cx(s.searchRow, active === i && s.searchActive)} onClick={() => go(r)} onMouseMove={() => setActive(i)} data-kind={r.kind}>
                        <Icon name={r.kind === 'Students' ? 'student' : r.kind === 'Projects' ? 'building' : r.kind === 'Frameworks' ? 'trophy' : r.kind === 'Priorities' ? 'target' : r.kind === 'Departments' ? 'users' : 'chart'} size={16} />
                        <span className={s.grow}>
                          <span className="label-md">{r.title}</span>
                          {r.meta && <span className="body-xs text-tertiary"> · {r.meta}</span>}
                        </span>
                        <Icon name="arrow-right" size={14} />
                      </button>
                    );
                  })}
                </div>
              ))}
              {!groups.length && <p className="body-sm text-secondary" style={{ padding: '8px 12px' }}>No records match “{q.trim()}”. Press Enter to ask Vedhra.</p>}
            </>
          )}
        </div>
        <div className={cx('body-xs text-tertiary', s.searchFoot)}>Type 2+ characters to search · Enter to ask Vedhra</div>
      </div>
    </div>,
    document.body,
  );
}

/** ⌘K / Ctrl K anywhere opens search (the sidebar's Quick search sends the same key) */
export function useSearchHotkey(setOpen: (o: boolean) => void) {
  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setOpen]);
}
