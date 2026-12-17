import type { ReactNode } from 'react';
import { useChartTip } from '@/components/ChartTip';
import { DEPTS, HEADS, INSTITUTIONS, LINES, SCHOOLS, SPEND_ALERTS, type Dept, type Line } from '@/data/admin/budget.sample';
import s from './budget.module.css';

/** ₹ Cr above 1 Cr, ₹ lakh below. */
export const amt = (v: number) => {
  const a = Math.abs(v);
  return `${v < 0 ? '−' : ''}${a >= 1 ? `₹${a.toFixed(2)} Cr` : `₹${(a * 100).toFixed(1)} L`}`;
};
export const rupees = (v: number) => `₹${Math.round(v * 1e7).toLocaleString('en-IN')}`;
export const pct = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(1)}%`;

/** Which departments a role sees: Chairman the group, HOD the School of Computing, Dean the academic schools, the rest Ken42 University. */
export function scopeDepts(roleKey: string): Dept[] {
  if (roleKey === 'super') return DEPTS;
  if (roleKey === 'dept') return DEPTS.filter((d) => d.schoolId === 'computing');
  if (roleKey === 'dean') return DEPTS.filter((d) => d.instId === 'ku' && d.academic);
  return DEPTS.filter((d) => d.instId === 'ku');
}
export const scopeLines = (roleKey: string) => {
  const ids = new Set(scopeDepts(roleKey).map((d) => d.id));
  return LINES.filter((l) => ids.has(l.deptId));
};
/** 2026-27 budget heads for one role's departments. Spend comes from its lines; committed and the year-end forecast keep
 *  each head's group pace, so the Chairman's figures equal the group's and every scope adds up. */
export function scopedHeads(roleKey: string) {
  const lines = scopeLines(roleKey);
  return HEADS.map((h) => {
    const ls = lines.filter((l) => l.head === h.head);
    const budget = ls.reduce((n, l) => n + l.approved26, 0);
    const sp = ls.reduce((n, l) => n + l.actual26, 0);
    return { ...h, budget, spent: sp, committed: (sp * h.committed) / h.spent, forecast: (sp * h.forecast) / h.spent };
  });
}
export type ScopedHead = ReturnType<typeof scopedHeads>[number];
export const scopeLabel = (roleKey: string) =>
  roleKey === 'super' ? 'All 3 institutions' : roleKey === 'dept' ? 'School of Computing' : roleKey === 'dean' ? 'Academic schools · Ken42 University' : 'Ken42 University';

export type Level = 'inst' | 'school' | 'dept' | 'line';
export function levelsFor(roleKey: string): { id: Level; label: string }[] {
  // Figma labels. In Vedhra an "institute" is a school (School of Computing); the Chairman's University level lists all 3 institutions.
  const all: { id: Level; label: string }[] = [
    { id: 'inst', label: 'University' },
    { id: 'school', label: 'Institute' },
    { id: 'dept', label: 'Department' },
    { id: 'line', label: 'Line item' },
  ];
  return roleKey === 'dept' ? all.slice(1) : all;
}

/** A row of the budget tree. Aggregates read from its lines. */
export type Node = { id: string; label: string; sub?: string; kind: 'inst' | 'school' | 'dept' | 'lineAgg' | 'line'; deptId?: string; line?: Line; lines: Line[]; children: Node[] };
const deptById = (id: string) => DEPTS.find((d) => d.id === id)!;

function lineNodes(lines: Line[], parent: string): Node[] {
  return lines.map((l) => ({ id: `${parent}/${l.key}`, label: l.name, sub: l.kind, kind: 'line', deptId: l.deptId, line: l, lines: [l], children: [] }));
}
function deptNodes(lines: Line[], parent: string): Node[] {
  const ids = [...new Set(lines.map((l) => l.deptId))];
  return ids.map((id) => {
    const ls = lines.filter((l) => l.deptId === id);
    const d = deptById(id);
    return { id: `${parent}/${id}`, label: d.name, kind: 'dept', deptId: id, lines: ls, children: lineNodes(ls, `${parent}/${id}`) };
  });
}
function schoolNodes(lines: Line[], parent: string): Node[] {
  return SCHOOLS.map((sc) => {
    const ls = lines.filter((l) => deptById(l.deptId).schoolId === sc.id);
    return { id: `${parent}/${sc.id}`, label: sc.name, sub: sc.instId === 'ku' ? undefined : sc.inst, kind: 'school' as const, lines: ls, children: deptNodes(ls, `${parent}/${sc.id}`) };
  }).filter((n) => n.lines.length);
}
export function buildTree(lines: Line[], level: Level): Node[] {
  if (level === 'inst')
    return INSTITUTIONS.map((i) => {
      const ls = lines.filter((l) => deptById(l.deptId).instId === i.id);
      return { id: i.id, label: i.name, kind: 'inst' as const, lines: ls, children: schoolNodes(ls, i.id) };
    }).filter((n) => n.lines.length);
  if (level === 'school') return schoolNodes(lines, 'r');
  if (level === 'dept') return deptNodes(lines, 'r');
  const names = [...new Set(lines.map((l) => l.name))];
  return names.map((name) => {
    const ls = lines.filter((l) => l.name === name);
    return {
      id: `L/${name}`,
      label: name,
      sub: `${ls[0].head} · ${ls[0].kind}`,
      kind: 'lineAgg' as const,
      lines: ls,
      children: ls.map((l) => ({ id: `L/${name}/${l.key}`, label: deptById(l.deptId).name, kind: 'line' as const, deptId: l.deptId, line: l, lines: [l], children: [] })),
    };
  });
}
export const sum = <T,>(xs: T[], f: (x: T) => number) => xs.reduce((n, x) => n + f(x), 0);

/** Grouped horizontal bar chart (Figma "Proposed vs Approved Comparison" / "Budget vs Actual Spend by Entity"):
 *  entity on the left, two bars each, ₹ Cr axis with gridlines below, legend on top, values on hover. */
const nice = (max: number) => {
  const raw = max / 4;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * pow).find((x) => x >= raw) ?? raw;
  return { step, top: Math.ceil(max / step) * step };
};
const tick = (v: number) => (v === 0 ? '0' : v >= 1 ? `${+v.toFixed(1)}Cr` : `${+(v * 100).toFixed(0)}L`);
export function PairBars({ rows, a, b }: { rows: { label: string; a: number; b?: number; over?: boolean }[]; a: string; b: string }) {
  const { bind, tipEl } = useChartTip();
  const { step, top } = nice(Math.max(...rows.map((r) => Math.max(r.a, r.b ?? 0)), 0.01));
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const w = (v: number) => `${(v / top) * 100}%`;
  return (
    <div className={s.chart}>
      {tipEl}
      <div className={s.pairLegend}>
        <span className={s.legendItem}>
          <span className={`${s.sw} ${s.swA}`} />
          <span className="body-sm text-secondary">{a}</span>
        </span>
        <span className={s.legendItem}>
          <span className={`${s.sw} ${s.swB}`} />
          <span className="body-sm text-secondary">{b}</span>
        </span>
      </div>
      <div className={s.plot}>
        {rows.map((r) => (
          <div key={r.label} className={s.cRow} {...bind(r.label, { title: r.label, rows: [{ label: a, value: amt(r.a), color: '#9db8ee' }, { label: b, value: r.b === undefined ? 'Not set yet' : amt(r.b), color: r.over ? 'var(--red-500)' : 'var(--brand-600)' }] })}>
            <span className={`body-sm ${s.cLabel}`}>{r.label}</span>
            <span className={s.cArea}>
              {ticks.map((x) => (
                <span key={x} className={s.grid} style={{ left: w(x) }} />
              ))}
              <span className={`${s.cBar} ${s.fillA}`} style={{ width: w(r.a) }} />
              <span className={`${s.cBar} ${r.over ? s.fillOver : s.fillB}`} style={{ width: w(r.b ?? 0) }} />
            </span>
          </div>
        ))}
        <div className={s.cRow}>
          <span />
          <span className={s.axis}>
            {ticks.map((x) => (
              <span key={x} className="body-xs text-tertiary" style={{ left: w(x) }}>
                {tick(x)}
              </span>
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}

/** Filter bar shell (Figma: hierarchy level, entity, status, category, search). */
export function FilterBar({ children }: { children: ReactNode }) {
  return <div className={s.filters}>{children}</div>;
}
export function Field({ label, children, grow }: { label: string; children: ReactNode; grow?: boolean }) {
  return (
    <div className={`${s.field} ${grow ? s.fieldGrow : ''}`}>
      <span className="caption-overline text-tertiary">{label}</span>
      {children}
    </div>
  );
}

/** What KAI expects a line to cost in 2027-28: this year's spend at year-end pace, plus 7% on salaries and 4% elsewhere. */
export function expected27(l: Line) {
  const h = HEADS.find((x) => x.head === l.head)!;
  const fc = (l.actual26 * h.forecast) / h.spent;
  return { fc, expect: fc * (l.head === 'Salaries and benefits' ? 1.07 : 1.04) };
}
export type ReviewFlag = { line: Line; proposed: number; expect: number; fc: number; high: boolean; text: string };
/** KAI's review of one department's proposal: at most 2 lines worth a question. */
export function reviewFlags(lines: Line[], proposedOf: (key: string) => number): ReviewFlag[] {
  return lines
    .map((line) => {
      const { fc, expect } = expected27(line);
      const proposed = proposedOf(line.key);
      const high = proposed > expect * 1.2 && proposed - expect > 0.03;
      const low = line.head === 'Salaries and benefits' && proposed < expect * 0.92 && expect - proposed > 0.06;
      if (!high && !low) return null;
      const text = high
        ? `${line.name} asks ${amt(proposed)}, ${Math.round((proposed / expect - 1) * 100)}% more than KAI expects to be spent (${amt(expect)}). This year it is heading for ${amt(fc)}.`
        : `${line.name} asks ${amt(proposed)}, which may be too little: this year is already heading for ${amt(fc)}, and with about 7% in rises KAI expects ${amt(expect)}.`;
      return { line, proposed, expect, fc, high, text };
    })
    .filter((x): x is ReviewFlag => !!x)
    .sort((a, b) => Number(b.high) - Number(a.high) || Math.abs(b.proposed - b.expect) - Math.abs(a.proposed - a.expect))
    .slice(0, 2);
}

/** KAI's spend alerts on this role's departments. */
export function scopedAlerts(roleKey: string) {
  const ids = new Set(scopeDepts(roleKey).map((d) => d.id));
  return SPEND_ALERTS.filter((a) => ids.has(a.deptId));
}
