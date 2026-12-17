import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type FocusEvent, type MouseEvent, type PointerEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import s from './chartTip.module.css';

/** One value line in the tooltip: colour swatch + name + value. */
export type TipRow = { label: string; value: string; color?: string };
/** What a hovered mark shows: a title (category / period), one row per value, and an optional total line. */
export type TipData = { title?: string; rows: TipRow[]; total?: { label: string; value: string } };

type Active = { id: string; data: TipData; x: number; y: number; anchored: boolean };

const plain = (d: TipData) => [d.title, ...d.rows.map((r) => `${r.label} ${r.value}`), d.total && `${d.total.label} ${d.total.value}`].filter(Boolean).join(', ');

/** Share of a whole as a whole-number percent string, e.g. share(3, 12) -> '25%'. */
export const share = (n: number, total: number) => `${Math.round((n / Math.max(1, total)) * 100)}%`;

/**
 * Shared chart tooltip. Spread `bind(id, data)` on every hoverable mark (svg shape, bar, row) and render `tipEl` once in the chart.
 * Hover follows the pointer, focus anchors to the mark, tap shows it on touch. The hovered mark gets data-tip="on", the rest data-tip="dim".
 */
export function useChartTip() {
  const [active, setActive] = useState<Active | null>(null);
  const hide = useCallback(() => setActive(null), []);

  const showAt = useCallback((id: string, data: TipData, x: number, y: number, anchored = false) => setActive({ id, data, x, y, anchored }), []);

  useEffect(() => {
    if (!active) return;
    const off = (e: Event) => {
      if (!(e.target as Element | null)?.closest?.('[data-chart-mark]')) hide();
    };
    const esc = (e: globalThis.KeyboardEvent) => e.key === 'Escape' && hide();
    window.addEventListener('pointerdown', off);
    window.addEventListener('keydown', esc);
    window.addEventListener('scroll', hide, true);
    return () => {
      window.removeEventListener('pointerdown', off);
      window.removeEventListener('keydown', esc);
      window.removeEventListener('scroll', hide, true);
    };
  }, [active, hide]);

  const bind = (id: string, data: TipData) => ({
    'data-chart-mark': '',
    'data-tip': active ? (active.id === id ? 'on' : 'dim') : undefined,
    tabIndex: 0,
    role: 'img' as const,
    'aria-label': plain(data),
    onPointerEnter: (e: PointerEvent<Element>) => e.pointerType !== 'touch' && showAt(id, data, e.clientX, e.clientY),
    onPointerMove: (e: PointerEvent<Element>) => e.pointerType !== 'touch' && showAt(id, data, e.clientX, e.clientY),
    onPointerLeave: (e: PointerEvent<Element>) => e.pointerType !== 'touch' && hide(),
    onClick: (e: MouseEvent<Element>) => showAt(id, data, e.clientX, e.clientY),
    onFocus: (e: FocusEvent<Element>) => {
      const r = e.currentTarget.getBoundingClientRect();
      showAt(id, data, r.left + r.width / 2, r.top, true);
    },
    onBlur: hide,
  });

  const tipEl: ReactNode = active ? <TipCard active={active} /> : null;
  return { bind, tipEl, activeId: active?.id ?? null };
}

function TipCard({ active }: { active: Active }) {
  const ref = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<CSSProperties>({ left: active.x, top: active.y, visibility: 'hidden' });
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const gap = 12;
    let left = active.anchored ? active.x - width / 2 : active.x + gap;
    let top = active.anchored ? active.y - height - 8 : active.y + gap;
    if (!active.anchored && left + width > window.innerWidth - 8) left = active.x - width - gap;
    if (top + height > window.innerHeight - 8) top = active.anchored ? active.y + 24 : active.y - height - gap;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
    top = Math.max(8, top);
    setPos({ left, top });
  }, [active]);
  const d = active.data;
  return createPortal(
    <div ref={ref} className={s.tip} style={pos} role="status">
      {d.title && <p className={`label-sm ${s.title}`}>{d.title}</p>}
      {d.rows.map((r, i) => (
        <p key={i} className={s.row}>
          {r.color && <span className={s.swatch} style={{ background: r.color }} />}
          <span className={s.name}>{r.label}</span>
          <span className={s.value}>{r.value}</span>
        </p>
      ))}
      {d.total && (
        <p className={`${s.row} ${s.totalRow}`}>
          <span className={s.name}>{d.total.label}</span>
          <span className={s.value}>{d.total.value}</span>
        </p>
      )}
    </div>,
    document.body,
  );
}
