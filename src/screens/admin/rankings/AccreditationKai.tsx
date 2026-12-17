import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { BackLink, PageHeader, Toast } from '@/components/controls';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, IconButton, Progress } from '@/components/primitives';
import { useAdminRole } from '@/screens/admin/adminRole';
import {
  ACC_CHAT_BY_ID,
  ACC_CHATS,
  ACC_COMPARE,
  ACC_COMPARE_SERIES,
  ACC_FEATURED,
  ACC_GROUPS,
  matchAccChat,
  type AccAction,
  type AccBlock,
  type AccCell,
  type AccChat,
} from '@/data/admin/accreditationChats.sample';
import s from './accreditationKai.module.css';

/* Ask KAI · Ranking and accreditation. Click a suggested question (or type one) and KAI plays the sample answer. */

type Entry =
  | { key: number; type: 'greet' }
  | { key: number; type: 'user'; text: string }
  | { key: number; type: 'kai'; chatId: string; turn: number }
  | { key: number; type: 'fallback' }
  | { key: number; type: 'followups'; chatId: string };

type ScrollMode = 'start' | 'bottom' | 'none';
type DistOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/** **bold** → <strong> */
function Rich({ text }: { text: string }) {
  const parts = text.split(/\*\*(.+?)\*\*/g);
  return (
    <>
      {parts.map((p, i) => (i % 2 ? <strong key={i}>{p}</strong> : <Fragment key={i}>{p}</Fragment>))}
    </>
  );
}

function firstName(name: string) {
  const words = name.replace(/^(Dr\.|Prof\.|Mr\.|Ms\.|Mrs\.)\s+/i, '').split(/\s+/);
  return words[0] ?? name;
}

export function AccreditationKai() {
  const role = useAdminRole();
  const [entries, setEntries] = useState<Entry[]>([{ key: 0, type: 'greet' }]);
  const [typing, setTyping] = useState(false);
  const [busy, setBusy] = useState(false);
  const [draft, setDraft] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const keyRef = useRef(1);
  const timers = useRef<number[]>([]);
  const threadRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<{ key: number; mode: ScrollMode } | null>(null);
  const busyRef = useRef(false);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const push = useCallback((e: DistOmit<Entry, 'key'>, mode: ScrollMode) => {
    const key = keyRef.current++;
    scrollRef.current = { key, mode };
    setEntries((prev) => [...prev, { ...e, key } as Entry]);
  }, []);

  // Keep the newest message in view: KAI answers scroll to their top, everything else to the bottom.
  useLayoutEffect(() => {
    const target = scrollRef.current;
    if (!target || target.mode === 'none') return;
    scrollRef.current = null;
    const el = threadRef.current?.querySelector<HTMLElement>(`[data-key="${target.key}"]`);
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (target.mode === 'start' && el) el.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' });
    else window.scrollTo({ top: document.documentElement.scrollHeight, behavior: reduce ? 'auto' : 'smooth' });
  }, [entries]);

  useEffect(() => {
    if (typing) window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'smooth' });
  }, [typing]);

  const schedule = (steps: [number, () => void][]) => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let t = 0;
    for (const [delay, fn] of steps) {
      t += reduce ? 0 : delay;
      timers.current.push(window.setTimeout(fn, t));
    }
  };

  const start = () => {
    busyRef.current = true;
    setBusy(true);
  };
  const finish = () => {
    busyRef.current = false;
    setBusy(false);
  };

  const play = useCallback(
    (chat: AccChat) => {
      if (busyRef.current) return;
      start();
      const steps: [number, () => void][] = [];
      chat.turns.forEach((turn, i) => {
        if (turn.from === 'u') {
          steps.push([i === 0 ? 0 : 450, () => push({ type: 'user', text: turn.text }, 'bottom')]);
        } else {
          steps.push([200, () => setTyping(true)]);
          steps.push([
            750,
            () => {
              setTyping(false);
              push({ type: 'kai', chatId: chat.id, turn: i }, 'start');
            },
          ]);
        }
      });
      steps.push([
        200,
        () => {
          push({ type: 'followups', chatId: chat.id }, 'none');
          finish();
        },
      ]);
      schedule(steps);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [push],
  );

  const pick = (id: string) => {
    const chat = ACC_CHAT_BY_ID[id];
    if (chat) play(chat);
  };

  const onAction = (a: AccAction) => {
    if (a.go) pick(a.go);
    else setToast(`Done in the real product: ${a.label}`);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    const q = draft.trim();
    if (!q || busyRef.current) return;
    setDraft('');
    const hit = matchAccChat(q);
    if (hit) {
      play(hit);
      return;
    }
    start();
    push({ type: 'user', text: q }, 'bottom');
    schedule([
      [200, () => setTyping(true)],
      [
        650,
        () => {
          setTyping(false);
          push({ type: 'fallback' }, 'start');
          finish();
        },
      ],
    ]);
  };

  const restart = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
    setTyping(false);
    finish();
    keyRef.current = 1;
    setEntries([{ key: 0, type: 'greet' }]);
    window.scrollTo({ top: 0 });
  };

  const lastFollowKey = [...entries].reverse().find((e) => e.type === 'followups')?.key;
  const lastKey = entries[entries.length - 1]?.key;

  return (
    <div className={s.page}>
      <BackLink to="/admin/rankings">Ranking and accreditation</BackLink>
      <PageHeader
        title="Ask KAI about ranking and accreditation"
        kaiLine={false}
        icon={false}
        actions={
          <>
            <Badge tone="warning">Sample data · demonstration only</Badge>
            {entries.length > 1 && (
              <Button size="sm" icon="refresh" onClick={restart}>
                New chat
              </Button>
            )}
          </>
        }
      />

      <div className={s.thread} ref={threadRef} aria-live="polite">
        {entries.map((e) => {
          if (e.type === 'user')
            return (
              <div key={e.key} data-key={e.key} className={cx(s.user, s.reveal)}>
                {e.text}
              </div>
            );
          if (e.type === 'greet')
            return (
              <KaiMessage key={e.key} dataKey={e.key}>
                <p className="body-md">
                  Hi {firstName(role.name)}. Ask me where the college stands for NAAC, NBA or NIRF, what it will take to reach your goal, or what needs
                  attention. I answer from Vedhra’s data and the official rules, and nothing changes until you confirm.
                </p>
                <Suggestions onPick={pick} busy={busy} />
              </KaiMessage>
            );
          if (e.type === 'fallback')
            return (
              <KaiMessage key={e.key} dataKey={e.key}>
                <p className="body-md">I don’t have a sample answer for that one yet. In this demo I can answer questions like these:</p>
                <ChipRow ids={ACC_FEATURED} onPick={pick} busy={busy} />
              </KaiMessage>
            );
          if (e.type === 'followups') {
            if (e.key !== lastFollowKey || e.key !== lastKey) return null;
            const chat = ACC_CHAT_BY_ID[e.chatId];
            return (
              <div key={e.key} data-key={e.key} className={cx(s.followups, s.reveal)}>
                <span className="label-sm text-secondary">Ask next</span>
                <ChipRow ids={chat.followUps} onPick={pick} busy={busy} />
              </div>
            );
          }
          const chat = ACC_CHAT_BY_ID[e.chatId];
          const turn = chat.turns[e.turn];
          if (turn.from !== 'k') return null;
          return (
            <KaiMessage key={e.key} dataKey={e.key}>
              {turn.blocks.map((b, i) => (
                <Block key={i} block={b} onAction={onAction} busy={busy} />
              ))}
            </KaiMessage>
          );
        })}
        {typing && (
          <div className={s.kai} aria-label="KAI is typing">
            <span className={s.kaiMark} aria-hidden="true">
              <Icon name="sparkles" size={16} />
            </span>
            <span className={s.typing}>
              <i />
              <i />
              <i />
            </span>
          </div>
        )}
      </div>

      <div className={s.dock}>
        <form className={s.composer} onSubmit={onSubmit}>
          <span className={s.composerIcon} aria-hidden="true">
            <Icon name="sparkles" size={16} />
          </span>
          <input
            className="body-md"
            value={draft}
            onChange={(ev) => setDraft(ev.target.value)}
            placeholder="Ask about NAAC, NBA or NIRF"
            aria-label="Ask KAI"
            autoComplete="off"
          />
          <IconButton type="submit" icon="send" aria-label="Send" className={s.send} disabled={!draft.trim() || busy} iconSize={16} />
        </form>
        <p className={cx('body-xs text-tertiary', s.foot)}>KAI answers from Vedhra’s data and the official rules. Estimates are not official grades or ranks.</p>
      </div>

      {toast && <Toast message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

function KaiMessage({ dataKey, children }: { dataKey: number; children: ReactNode }) {
  return (
    <div data-key={dataKey} className={cx(s.kai, s.reveal)}>
      <span className={s.kaiMark} aria-hidden="true">
        <Icon name="sparkles" size={16} />
      </span>
      <div className={s.kaiBody}>{children}</div>
    </div>
  );
}

/* ── Suggested questions: the featured set as chips, the rest by group behind "More questions" ── */
function Suggestions({ onPick, busy }: { onPick: (id: string) => void; busy: boolean }) {
  const [more, setMore] = useState(false);
  const rest = ACC_CHATS.filter((c) => !ACC_FEATURED.includes(c.id));
  return (
    <div className={s.suggest}>
      <ChipRow ids={ACC_FEATURED} onPick={onPick} busy={busy} />
      <button type="button" className={cx('label-sm', s.moreToggle)} aria-expanded={more} onClick={() => setMore((m) => !m)}>
        {more ? 'Fewer questions' : `More questions (${rest.length})`}
        <Icon name={more ? 'chevron-up' : 'chevron-down'} size={16} />
      </button>
      {more && (
        <div className={s.groups}>
          {ACC_GROUPS.map((g) => {
            const ids = rest.filter((c) => c.group === g.id).map((c) => c.id);
            if (!ids.length) return null;
            return (
              <div key={g.id} className={s.group}>
                <span className="label-sm text-secondary">{g.label}</span>
                <ChipRow ids={ids} onPick={onPick} busy={busy} />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ChipRow({ ids, onPick, busy }: { ids: string[]; onPick: (id: string) => void; busy: boolean }) {
  return (
    <div className={s.chips}>
      {ids.map((id) => {
        const c = ACC_CHAT_BY_ID[id];
        if (!c) return null;
        return (
          <button key={id} type="button" className={cx('label-sm', s.ask)} disabled={busy} onClick={() => onPick(id)}>
            <Icon name="sparkles" size={14} />
            {c.label}
          </button>
        );
      })}
    </div>
  );
}

/* ── Answer blocks ── */
function Block({ block: b, onAction, busy }: { block: AccBlock; onAction: (a: AccAction) => void; busy: boolean }) {
  switch (b.kind) {
    case 'text':
      return (
        <p className="body-md">
          <Rich text={b.text} />
        </p>
      );
    case 'note':
      return <p className="body-sm text-tertiary">{b.text}</p>;
    case 'source':
      return <p className="body-sm text-tertiary">Sources: {b.text}</p>;
    case 'stats':
      return (
        <div className={s.stats}>
          {b.items.map((it) => (
            <div key={it.label} className={cx(s.stat, it.goal && s.statGoal)}>
              <span className={cx('label-sm text-secondary', s.statLabel)}>
                {it.label}
                {it.tag && <Badge tone={it.tag.tone}>{it.tag.label}</Badge>}
              </span>
              <span className={cx('numeric-md', it.goal ? 'text-brand' : 'text-primary')}>{it.value}</span>
              {it.sub && <span className="body-sm text-secondary">{it.sub}</span>}
            </div>
          ))}
        </div>
      );
    case 'table':
      return (
        <div className={s.card}>
          {b.title && <div className={cx('label-md', s.cardHead)}>{b.title}</div>}
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  {b.columns.map((c, i) => (
                    <th key={i} className={c.num ? s.num : undefined}>
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {b.rows.map((r, ri) => (
                  <tr key={ri} className={b.totalRow && ri === b.rows.length - 1 ? s.totalRow : undefined}>
                    {r.map((cell, ci) => (
                      <Cell key={ci} cell={cell} num={b.columns[ci]?.num} onAction={onAction} />
                    ))}
                  </tr>
                ))}
                {b.more && (
                  <tr>
                    <td colSpan={b.columns.length} className="text-tertiary">
                      {b.more}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      );
    case 'insights':
      return (
        <div className={s.insights}>
          <span className={cx('label-md text-ai', s.insightsHead)}>
            <Icon name="sparkles" size={16} />
            {b.title}
          </span>
          <ul className={cx('body-md', s.bullets)}>
            {b.items.map((t, i) => (
              <li key={i}>
                <Rich text={t} />
              </li>
            ))}
          </ul>
        </div>
      );
    case 'list':
      return (
        <div className={cx(s.card, s.pad)}>
          <span className="label-md">{b.title}</span>
          <ul className={cx('body-md', s.bullets)}>
            {b.items.map((t, i) => (
              <li key={i}>{t}</li>
            ))}
          </ul>
        </div>
      );
    case 'progress':
      return (
        <div className={cx(s.card, s.pad)}>
          {b.title && <span className="label-md">{b.title}</span>}
          <div className={s.progress}>
            {b.rows.map((r) => (
              <Fragment key={r.label}>
                <span className="body-sm text-secondary">{r.label}</span>
                <Progress value={r.pct} label={r.label} />
                <span className={cx('label-sm tabular', s.progressVal)}>{r.value}</span>
              </Fragment>
            ))}
          </div>
        </div>
      );
    case 'path':
      return (
        <div className={s.path}>
          {b.groups.map((g) => (
            <div key={g.title} className={s.card}>
              <div className={s.pathHead}>
                <span className="label-md">{g.title}</span>
                <span className="body-sm text-secondary tabular">{g.need}</span>
              </div>
              <ul className={s.pathList}>
                {g.items.map((it) => (
                  <li key={it.title}>
                    <div className={s.pathText}>
                      <span className="body-md">{it.title}</span>
                      {it.sub && <span className="body-sm text-tertiary">{it.sub}</span>}
                    </div>
                    <span className={cx('label-md tabular', it.effect === 'keep' ? 'text-secondary' : 'text-success')}>{it.effect}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      );
    case 'compare':
      return <CompareChart />;
    case 'steps':
      return (
        <ol className={s.steps}>
          {b.items.map((st, i) => (
            <li key={st.title} data-state={st.state}>
              <span className={s.stepDot}>{st.state === 'done' ? <Icon name="check" size={12} /> : i + 1}</span>
              <div className={s.pathText}>
                <span className="label-md">{st.title}</span>
                <span className="body-sm text-tertiary">{st.sub}</span>
              </div>
            </li>
          ))}
        </ol>
      );
    case 'options':
      return <Options items={b.items} initial={b.selected} />;
    case 'actions':
      return (
        <div className={s.actions}>
          {b.items.map((a) => (
            <Button key={a.label} size="sm" variant={a.primary ? 'primary' : 'secondary'} icon={null} disabled={busy && !!a.go} onClick={() => onAction(a)}>
              {a.label}
            </Button>
          ))}
        </div>
      );
    case 'links':
      return (
        <div className={s.linkBlock}>
          {b.label && <span className="body-sm text-tertiary">{b.label}</span>}
          <div className={s.chips}>
            {b.items.map((l) => (
              <button key={l.go} type="button" className={cx('label-sm', s.ask)} disabled={busy} onClick={() => onAction({ label: l.label, go: l.go })}>
                <Icon name="sparkles" size={14} />
                {l.label}
              </button>
            ))}
          </div>
        </div>
      );
    case 'card':
      return (
        <div className={cx(s.card, s.pad)}>
          <span className="label-md">{b.title}</span>
          {b.body && <p className="body-sm text-secondary">{b.body}</p>}
          {b.actions && (
            <div className={s.actions}>
              {b.actions.map((a) => (
                <Button key={a.label} size="sm" variant={a.primary ? 'primary' : 'secondary'} icon={null} onClick={() => onAction(a)}>
                  {a.label}
                </Button>
              ))}
            </div>
          )}
        </div>
      );
  }
}

function Cell({ cell, num, onAction }: { cell: AccCell; num?: boolean; onAction: (a: AccAction) => void }) {
  if (typeof cell === 'string') return <td className={num ? s.num : undefined}>{cell}</td>;
  return (
    <td className={cx(num && s.num, cell.kai && s.kaiCell)}>
      {cell.button ? (
        <Button size="sm" icon={null} onClick={() => onAction({ label: cell.button! })}>
          {cell.button}
        </Button>
      ) : (
        <span className={s.cellInner}>
          {cell.text && (cell.strong ? <strong>{cell.text}</strong> : <span>{cell.text}</span>)}
          {cell.tag && <Badge tone={cell.tag.tone}>{cell.tag.label}</Badge>}
        </span>
      )}
      {cell.sub && <span className={cx('body-sm text-tertiary', s.cellSub)}>{cell.sub}</span>}
    </td>
  );
}

function Options({ items, initial }: { items: string[]; initial: number }) {
  const [sel, setSel] = useState(initial);
  return (
    <div className={s.chips} role="group" aria-label="Choose one">
      {items.map((t, i) => (
        <button key={t} type="button" aria-pressed={sel === i} className={cx('label-sm', s.option)} onClick={() => setSel(i)}>
          {t}
        </button>
      ))}
    </div>
  );
}

function CompareChart() {
  const max = 80;
  return (
    <div className={cx(s.card, s.pad)}>
      <div className={s.legend}>
        {ACC_COMPARE_SERIES.map((name, i) => (
          <span key={name} className="body-sm text-secondary">
            <i className={s[`series${i}`]} />
            {name}
          </span>
        ))}
      </div>
      <div className={s.compare}>
        {ACC_COMPARE.map((p) => (
          <div key={p.param} className={s.compareRow}>
            <span className="label-sm">{p.param}</span>
            <div className={s.bars}>
              {p.values.map((v, i) => (
                <div key={i} className={s.barRow}>
                  <span className={s.track}>
                    <span className={cx(s.bar, s[`series${i}`])} style={{ width: `${(v / max) * 100}%` }} />
                  </span>
                  <span className="body-sm text-secondary tabular">{v.toFixed(2)}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
