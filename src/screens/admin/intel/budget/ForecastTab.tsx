import { useMemo, useState } from 'react';
import { Card } from '@/components/composites';
import { Chip, InfoTip } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { Badge, type BadgeTone } from '@/components/primitives';
import { DEPTS, type HeadName } from '@/data/admin/budget.sample';
import { useAdminRole } from '@/screens/admin/adminRole';
import { KaiBrief, type BriefItem } from '../IntelKit';
import { proposedOf, useBudget } from './budgetStore';
import { amt, PairBars, scopedHeads, scopeLines, sum, type ScopedHead } from './budgetKit';
import { GroupedBars } from '@/screens/admin/intel/risk/riskCharts';
import t from '@/components/table.module.css';
import s from './budget.module.css';

/**
 * KAI Forecast: where 2026-27 spend will land by 31 March, how sure KAI is, what changes it, and what 2027-28 is likely
 * to cost against what departments ask for. SAMPLE model: each head's monthly pattern from last year, this year's pace,
 * committed orders and its volatility (capital and IT swing more than salaries). Scoped to the role like every tab.
 */
const MONTHS = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
const NOW = 7; // Apr–Nov are booked; December is running
/** Last year's month-by-month shape per head (relative weights). Capital and events bunch up in Q4. */
const SHAPE: Record<HeadName, number[]> = {
  'Salaries and benefits': [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1.1],
  'Labs and equipment': [0.4, 0.6, 0.8, 1, 1, 1.1, 1.2, 1.4, 1, 1.2, 1.4, 1.9],
  'Buildings and maintenance': [0.8, 1.4, 1.2, 0.6, 0.6, 0.8, 1, 1, 0.8, 0.9, 1, 1.6],
  'IT and software': [1.6, 0.8, 0.8, 0.9, 0.9, 0.9, 1, 1, 0.9, 1, 1.4, 1.2],
  Scholarships: [0.3, 0.3, 0.3, 2.4, 0.6, 0.4, 0.3, 0.3, 0.3, 2.2, 0.6, 0.4],
  'Research grants (matching)': [0.6, 0.6, 0.8, 0.8, 1, 1, 1, 1, 1, 1.2, 1.3, 1.6],
  'Events, admissions and outreach': [0.6, 0.6, 0.6, 1.2, 1, 0.8, 0.8, 1, 1.2, 1.6, 1.4, 0.8],
};
/** How much the rest of the year can swing, as a share of what is still to spend. */
const VOL: Record<HeadName, number> = {
  'Salaries and benefits': 0.03,
  'Labs and equipment': 0.22,
  'Buildings and maintenance': 0.14,
  'IT and software': 0.16,
  Scholarships: 0.08,
  'Research grants (matching)': 0.3,
  'Events, admissions and outreach': 0.18,
};
export const DRIVER: Record<HeadName, string> = {
  'Salaries and benefits': 'Flat monthly payroll; 4 posts vacant',
  'Labs and equipment': 'Q4 orders bunch up in Feb and March',
  'Buildings and maintenance': 'Repairs before the March inspection',
  'IT and software': 'LMS licence renewal due in February',
  Scholarships: 'Even-semester credits in January',
  'Research grants (matching)': '3 grant decisions moved to next year',
  'Events, admissions and outreach': 'Admissions fairs in Jan and Feb',
};

/** What-ifs: a change to one head's remaining spend (group ₹ Cr, scaled to the role) and to how sure KAI can be. */
type WhatIf = {
  id: string;
  label: string;
  head: HeadName;
  delta: number;
  vol?: number;
  note: string;
};
const WHAT_IFS: WhatIf[] = [
  {
    id: 'hold',
    label: 'Hold lab orders above ₹5 lakh until April',
    head: 'Labs and equipment',
    delta: -0.7,
    vol: 0.12,
    note: 'about ₹0.70 Cr of orders move to 2027-28',
  },
  {
    id: 'hire',
    label: 'Fill the 4 vacant posts from January',
    head: 'Salaries and benefits',
    delta: 0.25,
    note: '3 months of 4 salaries',
  },
  {
    id: 'lms',
    label: 'Renew the LMS licence in March, not April',
    head: 'IT and software',
    delta: 0.35,
    note: 'the renewal lands in this year',
  },
  {
    id: 'grants',
    label: 'Restart the 3 delayed research grants in February',
    head: 'Research grants (matching)',
    delta: 0.5,
    note: 'matching share paid before 31 March',
  },
];

/** Normal CDF (Abramowitz–Stegun), for the chance of going over. */
const phi = (z: number) => {
  const tt = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p = d * tt * (0.3193815 + tt * (-0.3565638 + tt * (1.781478 + tt * (-1.821256 + tt * 1.330274))));
  return z > 0 ? 1 - p : p;
};
const chance = (forecast: number, budget: number, sigma: number) =>
  Math.round(100 * (sigma > 0 ? 1 - phi((budget - forecast) / sigma) : forecast > budget ? 1 : 0));
const riskTone = (p: number): BadgeTone => (p >= 60 ? 'danger' : p >= 30 ? 'warning' : 'success');
const riskWord = (p: number) => (p >= 60 ? 'Likely over' : p >= 30 ? 'Could go over' : 'Unlikely');

function model(heads: ScopedHead[], on: Set<string>, f: number) {
  return heads.map((h) => {
    const ifs = WHAT_IFS.filter((w) => on.has(w.id) && w.head === h.head);
    const forecast = h.forecast + sum(ifs, (w) => w.delta * f);
    const rest = Math.max(0, forecast - h.spent);
    const sigma = rest * (ifs.find((w) => w.vol)?.vol ?? VOL[h.head]);
    const w = SHAPE[h.head];
    const booked = w.slice(0, NOW + 1);
    const ahead = w.slice(NOW + 1);
    const monthly = w.map((x, m) => (m <= NOW ? (h.spent * x) / sum(booked, (v) => v) : (rest * x) / sum(ahead, (v) => v)));
    return {
      ...h,
      forecast,
      rest,
      sigma,
      monthly,
      p: chance(forecast, h.budget, sigma),
    };
  });
}

export function ForecastTab() {
  const role = useAdminRole();
  const st = useBudget();
  const base = scopedHeads(role.key);
  const groupBudget = 75.8;
  const f = sum(base, (h) => h.budget) / groupBudget;
  const [on, setOn] = useState<Set<string>>(new Set());
  const heads = useMemo(() => model(base, on, f), [base, on, f]);
  const baseHeads = useMemo(() => model(base, new Set(), f), [base, f]);

  const budget = sum(heads, (h) => h.budget);
  const spent = sum(heads, (h) => h.spent);
  const forecast = sum(heads, (h) => h.forecast);
  const sigma = Math.sqrt(sum(heads, (h) => h.sigma ** 2));
  const p10 = forecast - 1.28 * sigma;
  const p90 = forecast + 1.28 * sigma;
  const pOver = chance(forecast, budget, sigma);
  const baseForecast = sum(baseHeads, (h) => h.forecast);
  // cumulative by month: booked to November, then KAI's path with its range
  const cum = MONTHS.map((_, m) => sum(heads, (h) => sum(h.monthly.slice(0, m + 1), (v) => v)));
  const band = MONTHS.map((_, m) => {
    if (m <= NOW) return 0;
    const sig = Math.sqrt(sum(heads, (h) => (h.sigma * (sum(h.monthly.slice(NOW + 1, m + 1), (v) => v) / Math.max(h.rest, 1e-9))) ** 2));
    return 1.28 * sig;
  });
  const cross = cum.findIndex((v) => v > budget);
  const committed = sum(base, (h) => h.committed);
  const salary = base.find((h) => h.head === 'Salaries and benefits')!;

  const kpis: Kpi[] = [
    {
      label: 'KAI forecast at 31 Mar',
      icon: 'sparkles',
      value: amt(forecast),
      meta: `range ${amt(p10).replace(' Cr', '')}–${amt(p90)}`,
    },
    {
      label: 'Against budget',
      icon: 'wallet',
      value: `${forecast > budget ? '+' : ''}${amt(Math.abs(forecast - budget))}`,
      meta: forecast > budget ? `over ${amt(budget)}` : `under ${amt(budget)}`,
      metaTone: forecast > budget ? 'danger' : 'success',
    },
    {
      label: 'Chance of going over',
      icon: 'alert',
      value: `${pOver}%`,
      meta: riskWord(pOver),
      metaTone: pOver >= 60 ? 'danger' : pOver >= 30 ? 'warning' : 'success',
    },
    {
      label: 'Still to spend',
      icon: 'trend-up',
      value: amt(forecast - spent),
      meta: 'December to March',
    },
    {
      label: 'KAI’s accuracy',
      icon: 'check',
      value: '±1.9%',
      meta: 'Dec forecast, last year',
    },
  ];

  // What KAI wants you to know, from this role's numbers
  const risky = [...heads].sort((a, b) => b.p - a.p).filter((h) => h.p >= 30);
  const likely = risky.filter((h) => h.p >= 60);
  const maybe = risky.filter((h) => h.p < 60);
  const proposals = scopeLines(role.key).map((l) => {
    const h = base.find((x) => x.head === l.head)!;
    const fc26 = (l.actual26 * h.forecast) / h.spent;
    const expect = fc26 * (l.head === 'Salaries and benefits' ? 1.07 : 1.04);
    return { l, proposed: proposedOf(st, l.key), expect };
  });
  const askedOver = sum(proposals, (x) => x.proposed) - sum(proposals, (x) => x.expect);
  const dept = (x: (typeof proposals)[number]) => DEPTS.find((d) => d.id === x.l.deptId)!;
  const oneSchool = new Set(proposals.map((x) => dept(x).school)).size === 1;
  const groupOf = (x: (typeof proposals)[number]) => (oneSchool ? dept(x).name : dept(x).school);
  const bySchool = [...new Set(proposals.map(groupOf))].map((g) => {
    const xs = proposals.filter((x) => groupOf(x) === g);
    return { label: g, a: sum(xs, (x) => x.proposed), b: sum(xs, (x) => x.expect) };
  });
  const gapLines = [...new Set(proposals.map((x) => x.l.name))]
    .map((nm) => {
      const xs = proposals.filter((x) => x.l.name === nm);
      return { nm, gap: sum(xs, (x) => x.proposed - x.expect) };
    })
    .sort((a, b) => b.gap - a.gap);

  const brief: BriefItem[] = [
    risky.length
      ? {
          title: likely.length
            ? `${likely.length} ${likely.length === 1 ? 'head is' : 'heads are'} likely to go over: ${likely.map((h) => `${h.head} (${h.p}%)`).join(', ')}${maybe.length ? ` · ${maybe.length} more could` : ''}`
            : `${maybe.length} ${maybe.length === 1 ? 'head' : 'heads'} could go over: ${maybe.map((h) => `${h.head} (${h.p}%)`).join(', ')}`,
          line: risky.some((h) => h.head === 'Labs and equipment')
            ? `Main reasons: ${risky
                .slice(0, 2)
                .map((h) => DRIVER[h.head])
                .join('; ')}. Holding lab orders until April takes about ${amt(0.7 * f)} off the forecast.`
            : `Main reason: ${DRIVER[risky[0].head]}.`,
          tone: 'danger',
          cta: risky.some((h) => h.head === 'Labs and equipment')
            ? {
                label: on.has('hold') ? 'Hold is on' : 'Try the hold',
                onClick: () => setOn((o) => new Set(o).add('hold')),
              }
            : { label: 'See by head', to: '/admin/budget?tab=bva&level=line' },
        }
      : {
          title: 'No head is likely to go over',
          line: 'Every head is under its budget at today’s pace, with room to spare.',
          cta: { label: 'See by head', to: '/admin/budget?tab=bva&level=line' },
        },
    {
      title: cross >= 0 ? `At this pace spend crosses the budget in ${MONTHS[cross]}` : `Spend stays under budget through March, ending near ${amt(forecast)}`,
      line:
        cross >= 0
          ? `The last weeks carry the risk: last year, January to March was 36% of the year’s spend. Hover the chart to see each month.`
          : `Room left at 31 March: ${amt(budget - forecast)}. Hover the chart to see each month.`,
      tone: cross >= 0 ? 'warning' : 'info',
      cta: {
        label: 'See the months',
        onClick: () => document.getElementById('kai-forecast-chart')?.scrollIntoView({ behavior: 'smooth', block: 'center' }),
      },
    },
    {
      title:
        askedOver > 0
          ? `2027-28 proposals ask ${amt(askedOver)} more than KAI expects you to spend`
          : `2027-28 proposals are ${amt(-askedOver)} below what KAI expects you to spend`,
      line:
        askedOver > 0
          ? `Biggest gaps: ${gapLines
              .slice(0, 2)
              .map((g) => `${g.nm} (+${amt(g.gap)})`)
              .join(', ')}. Expected spend is this year’s forecast plus 7% on salaries and 4% elsewhere.`
          : 'Check that no department has under-asked for salaries or committed orders.',
      tone: askedOver > 0 ? 'warning' : 'info',
      cta: { label: 'Open Budget Planning', to: '/admin/budget?tab=planning' },
    },
  ];

  return (
    <>
      <KpiCards items={kpis} label="KAI forecast key figures" className={s.kpis5} />
      <KaiBrief items={brief} title="KAI forecast" note="From the ledger, purchase orders, payroll and last year’s month-by-month pattern" />

      <Card>
        <div className={s.fcHead}>
          <div>
            <h2 className="heading-sm">Spend to 31 March: actual and KAI’s forecast</h2>
            <p className="body-sm text-secondary">Cumulative spend, 2026-27. The shaded band is the likely range (8 in 10 outcomes).</p>
          </div>
        </div>
        <div className={s.whatIf}>
          <span className="label-sm text-secondary">
            <Icon name="sparkles" size={14} /> What if
          </span>
          {WHAT_IFS.map((w) => (
            <Chip key={w.id} selected={on.has(w.id)} onClick={() => setOn((o) => (o.has(w.id) ? (o.delete(w.id), new Set(o)) : new Set(o).add(w.id)))}>
              {w.label}
            </Chip>
          ))}
          {on.size > 0 && (
            <span className="body-sm text-secondary">
              Forecast {forecast < baseForecast ? 'drops' : 'rises'} by <strong className="text-primary">{amt(Math.abs(forecast - baseForecast))}</strong> ·
              chance of going over {pOver}%
            </span>
          )}
        </div>
        <SpendChart cum={cum} band={band} budget={budget} />
      </Card>

      <Card>
        <div className={s.utilHead}>
          <h2 className="heading-sm">Quarterly burn vs plan (₹ Cr)</h2>
          <span className="body-xs text-tertiary">FY 2026-27 · plan is each head’s budget spread by last year’s monthly pattern{on.size ? ' · with your what-ifs' : ''}</span>
        </div>
        <GroupedBars
          label="Quarterly burn vs plan"
          fmt={(v) => v.toFixed(2)}
          series={[
            { key: 'plan', label: 'Planned', cls: s.c_plan, color: 'var(--neutral-300)' },
            { key: 'actual', label: 'Actual spend (Q3 part and Q4 KAI estimate)', cls: s.c_act, color: 'var(--green-500)' },
          ]}
          groups={['Q1 (Apr–Jun)', 'Q2 (Jul–Sep)', 'Q3 (Oct–Dec, est.)', 'Q4 (Jan–Mar, est.)'].map((label, q) => ({
            label,
            values: {
              plan: sum(heads, (h) => (h.budget * sum(SHAPE[h.head].slice(q * 3, q * 3 + 3), (v) => v)) / sum(SHAPE[h.head], (v) => v)),
              actual: sum(heads, (h) => sum(h.monthly.slice(q * 3, q * 3 + 3), (v) => v)),
            },
          }))}
        />
      </Card>

      <Card className={s.tableCard}>
        <div className={s.tableHead}>
          <h2 className="heading-sm">Forecast by head</h2>
          <span className="body-sm text-secondary">{on.size ? 'With your what-ifs' : 'At today’s pace'}</span>
        </div>
        <div className={t.wrap}>
          <table className={t.table} aria-label="Forecast by head">
            <thead>
              <tr>
                <th>Head</th>
                <th className={s.num}>Budget</th>
                <th className={s.num}>Forecast</th>
                <th className={s.num}>Likely range</th>
                <th>Chance over</th>
                <th>Why</th>
              </tr>
            </thead>
            <tbody>
              {[...heads]
                .sort((a, b) => b.p - a.p)
                .map((h) => (
                  <tr key={h.head}>
                    <td className={`${s.nowrap} label-md`}>{h.head}</td>
                    <td className={s.num}>{amt(h.budget)}</td>
                    <td className={s.num}>
                      <span className={h.forecast > h.budget ? 'text-danger' : undefined}>{amt(h.forecast)}</span>
                    </td>
                    <td className={`${s.num} body-sm text-secondary`}>
                      {amt(h.forecast - 1.28 * h.sigma)} – {amt(h.forecast + 1.28 * h.sigma)}
                    </td>
                    <td>
                      <Badge tone={riskTone(h.p)}>{`${h.p}% · ${riskWord(h.p)}`}</Badge>
                    </td>
                    <td className={`${s.why} body-sm text-secondary`}>{DRIVER[h.head]}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card>
        <h2 className="heading-sm">
          What the forecast is based on{' '}
          <InfoTip label="How KAI forecasts">
            Spend to date from the ledger, plus orders already placed, plus each head’s month-by-month pattern from last year applied to what is left. The range
            widens for heads that swing more (capital, IT, research).
          </InfoTip>
        </h2>
        <ul className={s.drivers}>
          <li>
            <span className="label-md">{amt(spent)}</span> spent April to November, from Tally, Oracle and Business Central
          </li>
          <li>
            <span className="label-md">{amt(committed)}</span> in purchase orders placed and not yet paid
          </li>
          <li>
            <span className="label-md">{amt(salary.spent / 8)}</span> a month in salaries, flat until March
          </li>
          <li>
            <span className="label-md">36%</span> of last year’s spend fell in January to March
          </li>
          <li>
            <span className="label-md">3</span> research grant decisions moved to 2027-28
          </li>
        </ul>
      </Card>

      <Card>
        <div>
          <h2 className="heading-sm">2027-28: proposed vs what KAI expects you to spend</h2>
          <p className="body-sm text-secondary">
            Expected spend is this year’s forecast for each line, plus 7% on salaries and 4% elsewhere. A big gap is worth a question before approval.
          </p>
        </div>
        <PairBars rows={bySchool} a="Proposed" b="KAI expects to spend" />
      </Card>
    </>
  );
}

/** Cumulative spend line: actual (solid), KAI forecast (dashed) with its likely range, and the budget as a reference line. */
function SpendChart({ cum, band, budget }: { cum: number[]; band: number[]; budget: number }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 900;
  const Hh = 280;
  const m = { l: 64, r: 150, t: 16, b: 32 };
  const top = Math.max(budget, cum[11] + band[11]) * 1.08;
  const step = top > 20 ? 10 : top > 8 ? 2 : 1;
  const x = (i: number) => m.l + (i * (W - m.l - m.r)) / 11;
  const y = (v: number) => Hh - m.b - (v / top) * (Hh - m.t - m.b);
  const ticks = Array.from({ length: Math.floor(top / step) + 1 }, (_, i) => i * step);
  const line = (from: number, to: number) =>
    cum
      .slice(from, to + 1)
      .map((v, i) => `${i ? 'L' : 'M'}${x(from + i)},${y(v)}`)
      .join(' ');
  const area = [
    ...cum.slice(NOW).map((v, i) => `${i ? 'L' : 'M'}${x(NOW + i)},${y(v + band[NOW + i])}`),
    ...cum
      .slice(NOW)
      .map((v, i) => [NOW + i, v] as const)
      .reverse()
      .map(([i, v]) => `L${x(i)},${y(v - band[i])}`),
    'Z',
  ].join(' ');
  const over = cum[11] > budget;
  return (
    <div id="kai-forecast-chart" className={s.lineWrap}>
      <div className={s.pairLegend}>
        <span className={s.legendItem}>
          <span className={s.lgSolid} />
          <span className="body-sm text-secondary">Actual</span>
        </span>
        <span className={s.legendItem}>
          <span className={s.lgDash} />
          <span className="body-sm text-secondary">KAI forecast</span>
        </span>
        <span className={s.legendItem}>
          <span className={s.lgBand} />
          <span className="body-sm text-secondary">Likely range</span>
        </span>
        <span className={s.legendItem}>
          <span className={s.lgBudget} />
          <span className="body-sm text-secondary">Budget</span>
        </span>
      </div>
      <svg
        viewBox={`0 0 ${W} ${Hh}`}
        className={s.lineSvg}
        role="img"
        aria-label={`Cumulative spend: ${amt(cum[NOW])} by November, KAI forecasts ${amt(cum[11])} by March against a budget of ${amt(budget)}`}
        onMouseLeave={() => setHover(null)}
      >
        {ticks.map((v) => (
          <g key={v}>
            <line x1={m.l} x2={W - m.r} y1={y(v)} y2={y(v)} className={s.gridLine} />
            <text x={m.l - 8} y={y(v) + 4} textAnchor="end" className={s.axisText}>
              {v ? `₹${v} Cr` : '0'}
            </text>
          </g>
        ))}
        {MONTHS.map((mo, i) => (
          <text key={mo} x={x(i)} y={Hh - 10} textAnchor="middle" className={s.axisText}>
            {mo}
          </text>
        ))}
        <line x1={x(NOW)} x2={x(NOW)} y1={m.t} y2={Hh - m.b} className={s.nowLine} />
        <text x={x(NOW) + 6} y={m.t + 10} className={s.axisText}>
          Today
        </text>
        <path d={area} className={s.bandArea} />
        <line x1={m.l} x2={W - m.r} y1={y(budget)} y2={y(budget)} className={s.budgetLine} />
        <path d={line(0, NOW)} className={s.actualLine} />
        <path d={line(NOW, 11)} className={s.forecastLine} />
        <circle cx={x(NOW)} cy={y(cum[NOW])} r={4} className={s.dotNow} />
        <circle cx={x(11)} cy={y(cum[11])} r={4} className={over ? s.dotOver : s.dotEnd} />
        <text x={W - m.r + 10} y={y(budget) + (Math.abs(y(budget) - y(cum[11])) < 18 ? (budget > cum[11] ? -6 : 14) : 4)} className={s.endLabel}>
          Budget {amt(budget)}
        </text>
        <text x={W - m.r + 10} y={y(cum[11]) + (Math.abs(y(budget) - y(cum[11])) < 18 ? (budget > cum[11] ? 14 : -6) : 4)} className={s.endLabelStrong}>
          Forecast {amt(cum[11])}
        </text>
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={m.t} y2={Hh - m.b} className={s.crosshair} />}
        {MONTHS.map((mo, i) => (
          <rect
            key={mo}
            x={x(i) - (W - m.l - m.r) / 22}
            y={m.t}
            width={(W - m.l - m.r) / 11}
            height={Hh - m.t - m.b}
            fill="transparent"
            onMouseEnter={() => setHover(i)}
          />
        ))}
      </svg>
      {hover !== null && (
        <div className={s.lineTip} style={{ left: `${(x(hover) / W) * 100}%` }}>
          <p className="label-sm">
            {MONTHS[hover]} {hover < 9 ? 2026 : 2027}
          </p>
          <p className="body-sm">
            {hover <= NOW ? 'Spent to date' : 'Forecast to date'} <strong>{amt(cum[hover])}</strong>
          </p>
          {hover > NOW && (
            <p className="body-xs text-secondary">
              Likely {amt(cum[hover] - band[hover])} – {amt(cum[hover] + band[hover])}
            </p>
          )}
          <p className="body-xs text-secondary">{`${((cum[hover] / budget) * 100).toFixed(0)}% of budget`}</p>
        </div>
      )}
    </div>
  );
}
