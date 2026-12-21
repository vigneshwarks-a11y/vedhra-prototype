import type { AskAnswer, AskContext, CustomQuery, Interpretation, MetricDef, MetricResult, TodayConfig } from './types';

/**
 * Reads a natural-language request ("Add scholarship utilisation by campus as a table") into a saved query: metric,
 * dimension, period, institution and visual (requirements §2, "Create custom report with AI"). Ambiguous requests get
 * one question with choices; requests for data the institution does not hold get an error, never a made-up report.
 * Prototype: a deterministic reader over the role's metric registry stands in for the language model; a deployment
 * would call the model with the same registry as its tool list.
 */

const norm = (t: string) =>
  ` ${t
    .toLowerCase()
    .replace(/utili[sz]ation/g, 'utilisation')
    .replace(/[“”"’'?.!,:;()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()} `;
/** Word (or phrase) at a word start: "scholarship" also matches "scholarships" */
const has = (text: string, w: string) => text.includes(` ${w}`);
const LEAD = /^\s*(\+\s*)?(add report|add|create|generate|build|show me|show|pin|make|i want|give me|report on|report)\b[:\s]*/i;

export function cleanPrompt(p: string) {
  return p.replace(LEAD, '').trim();
}

function matchMetrics(text: string, metrics: MetricDef[]) {
  const scored = metrics
    .map((m) => ({ m, score: Math.max(0, ...m.words.filter((w) => has(text, w)).map((w) => w.length)) }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score);
  if (!scored.length) return [];
  return scored.filter((x) => x.score === scored[0].score).map((x) => x.m);
}

function matchScope(text: string, cfg: TodayConfig): string | undefined {
  let best: { id: string; len: number } | undefined;
  for (const s of cfg.scopes) {
    for (const w of [s.label.toLowerCase(), ...(s.words ?? [])]) if (has(text, w) && (!best || w.length > best.len)) best = { id: s.id, len: w.length };
  }
  return best?.id;
}

function matchPeriod(text: string, m: MetricDef, prev?: AskContext): { period?: string; error?: string } {
  if (/\b(last|previous|prior) (year|academic year|ay)\b/.test(text)) return m.periods[1] ? { period: m.periods[1] } : { error: `Only ${m.periods[0]} is held for ${m.label.toLowerCase()}; there is no earlier year to report.` };
  const y = text.match(/\b(19|20)\d{2}(\s*-\s*\d{2,4})?\b/);
  if (y) {
    const want = y[0].replace(/\s+/g, '');
    const found = m.periods.find((p) => p.replace(/\s+/g, '').includes(want) || want.includes(p.replace(/^AY\s*/, '').slice(0, 4)));
    return found ? { period: found } : { error: `There is no ${m.label.toLowerCase()} data for ${y[0]}. Vedhra holds ${m.periods.join(' and ')}.` };
  }
  if (/\b(this|current) (year|academic year|ay)\b/.test(text)) return { period: m.periods[0] };
  // A follow-up keeps the reporting period of the answer it follows, when this measure has it
  if (prev?.period && m.periods.includes(prev.period)) return { period: prev.period };
  return { period: m.periods[0] };
}

export function interpret(raw: string, cfg: TodayConfig, prev?: AskContext): Interpretation {
  const prompt = cleanPrompt(raw);
  const text = norm(prompt);
  if (text.trim().length < 3) return { kind: 'error', message: 'Describe the report, for example “Scholarship utilisation by campus”.' };
  let metrics = matchMetrics(text, cfg.metrics);
  const notes: string[] = [];
  if (metrics.length > 1) {
    return {
      kind: 'clarify',
      question: `“${prompt}” could mean more than one measure. Which one?`,
      choices: metrics.map((m) => ({ label: m.label, prompt: `${m.label} ${prompt.replace(new RegExp(m.words.join('|'), 'ig'), '').trim()}`.trim() })),
    };
  }
  if (!metrics.length) {
    const gone = cfg.unavailable.find((u) => u.words.some((w) => has(text, w)));
    if (gone) return { kind: 'error', message: `Vedhra has no ${gone.label} data from the institution’s systems yet, so it can’t build this report. Connect the source in Systems and Access, or ask for a measure Vedhra holds.` };
    const vague = cfg.vague.find((v) => v.words.some((w) => has(text, w)));
    if (vague)
      return {
        kind: 'clarify',
        question: vague.question,
        choices: vague.metrics.map((id) => cfg.metrics.find((m) => m.id === id)!).filter(Boolean).map((m) => ({ label: m.label, prompt: m.label })),
      };
    // A follow-up ("and for Pune?", "by scheme") keeps the measure from the previous answer
    const prevMetric = prev?.metric && cfg.metrics.find((m) => m.id === prev.metric);
    if (prevMetric && (matchScope(text, cfg) || cfg.dimensions.some((d) => d.words.some((w) => has(text, w))) || /\b(year|table|chart)\b/.test(text))) metrics = [prevMetric];
    else return { kind: 'error', message: `Vedhra couldn’t find data for “${prompt}”. Try a measure such as ${cfg.metrics.slice(0, 4).map((m) => m.label.toLowerCase()).join(', ')}.` };
  }
  const m = metrics[0];

  // Dimension: asked for, else the previous one for the same measure, else the measure's default
  const asked = cfg.dimensions.find((d) => d.words.some((w) => has(text, w)));
  if (asked && !m.dimensions.includes(asked.id)) {
    return {
      kind: 'clarify',
      question: `${m.label} isn’t recorded by ${asked.label.toLowerCase()}. Show it by:`,
      choices: m.dimensions.map((id) => cfg.dimensions.find((d) => d.id === id)!).map((d) => ({ label: d.label, prompt: `${m.label} by ${d.label.toLowerCase()}` })),
    };
  }
  const dimension = asked?.id ?? (prev?.metric === m.id && prev.dimension ? prev.dimension : m.defaultDimension);

  const p = matchPeriod(text, m, prev);
  if (p.error) return { kind: 'error', message: p.error };
  const period = p.period ?? m.periods[0];

  // Institution: named in the request, else the scope askEngine was given (a follow-up passes the earlier answer's)
  const named = matchScope(text, cfg);
  const scope = named ?? 'selected';
  if (named) notes.push(`for ${cfg.scopes.find((s) => s.id === named)!.label}`);
  else notes.push('for the institution selected on Today');

  const visual = /\btable\b/.test(text) ? 'table' : /\b(chart|bar|bars|graph)\b/.test(text) ? 'bar' : /\b(progress|target|against)\b/.test(text) ? 'progress' : m.defaultVisual;
  const dimLabel = cfg.dimensions.find((d) => d.id === dimension)!.label.toLowerCase();
  const title = `${m.label} by ${dimLabel}${named ? ` · ${cfg.scopes.find((s) => s.id === named)!.label}` : ''}`;
  return { kind: 'query', query: { prompt, title, metric: m.id, dimension, period, scope, visual }, notes };
}

/** The scope a saved query reads now */
export const queryScope = (q: Pick<CustomQuery, 'scope'>, selected: string) => (q.scope === 'selected' ? selected : q.scope);

/** Recompute a saved query from today's data */
export function runQuery(q: Pick<CustomQuery, 'metric' | 'dimension' | 'period' | 'scope'>, cfg: TodayConfig, selected: string): MetricResult | null {
  const m = cfg.metrics.find((x) => x.id === q.metric);
  if (!m) return null;
  return m.compute({ scope: queryScope(q, selected), dimension: q.dimension, period: q.period });
}

const scopeLabel = (cfg: TodayConfig, id: string) => cfg.scopes.find((s) => s.id === id)?.label ?? id;

/**
 * Ask Vedhra: an answer grounded in the role's data. Order: the role's answer rules, then any measure in the metric
 * registry, else a plain "can't answer from the data" (requirements: no fabricated answers).
 */
export function askEngine(question: string, cfg: TodayConfig, scopeIn: string, prev?: AskContext): AskAnswer {
  const a = askEngine0(question, cfg, scopeIn, prev);
  return matchScope(norm(question), cfg) ? { ...a, scopeNamed: true } : a;
}
function askEngine0(question: string, cfg: TodayConfig, scopeIn: string, prev?: AskContext): AskAnswer {
  let scope = scopeIn;
  const q = question.trim();
  // An institution named in the question wins over the selector (and over the earlier answer's scope)
  const named = matchScope(norm(q), cfg);
  if (named) scope = named;
  const sl = scopeLabel(cfg, scope);
  const askedPeriod = /\b(last|previous|prior) (year|academic year|ay|semester|term)\b|\b(19|20)\d{2}\b/i.test(q);
  const rule = cfg.askRules.find((r) => r.match.test(q));
  if (rule) {
    const a = rule.answer({ scope, scopeLabel: sl, question: q });
    // A predefined answer covers one period. If another period was asked for, answer from the metric registry when it
    // holds that period; otherwise say plainly which period is shown (never present the current period as the one asked).
    if (askedPeriod) {
      const it = interpret(q, cfg, prev);
      if (it.kind === 'query' || it.kind === 'error') return askEngine(q, { ...cfg, askRules: [] }, scope, prev);
      return { ...a, question: q, scopeLabel: sl, body: `${a.body} Note: this answer is for ${a.period || 'the current period'} only; Vedhra does not hold it for the period you asked.`, context: { scope, topic: rule.id, ...a.context } };
    }
    return { ...a, question: q, scopeLabel: sl, context: { scope, topic: rule.id, ...a.context } };
  }
  const it = interpret(q, cfg, prev);
  if (it.kind === 'clarify') {
    return { question: q, headline: 'Which do you mean?', body: it.question, sources: [], period: '', scopeLabel: sl, followUps: [], context: { scope, ...(prev ?? {}) }, clarify: { question: it.question, choices: it.choices } };
  }
  if (it.kind === 'error') {
    return {
      question: q,
      headline: 'Vedhra can’t answer that from the data it holds',
      body: it.message,
      sources: [],
      period: '',
      scopeLabel: sl,
      followUps: cfg.askSuggestions.slice(0, 3),
      context: { scope, ...(prev ?? {}) },
      unanswerable: true,
    };
  }
  const query = it.query;
  const qs = queryScope(query, scope);
  const m = cfg.metrics.find((x) => x.id === query.metric)!;
  const r = m.compute({ scope: qs, dimension: query.dimension, period: query.period });
  const qsl = scopeLabel(cfg, qs);
  if (!r || !r.rows.length) {
    return {
      question: q,
      headline: `No ${m.label.toLowerCase()} data for ${qsl}`,
      body: `Vedhra holds no ${m.label.toLowerCase()} figures for ${qsl} in ${query.period}. Choose another institution or period.`,
      sources: [],
      period: query.period,
      scopeLabel: qsl,
      followUps: cfg.askSuggestions.slice(0, 2),
      context: { scope: qs, metric: m.id, dimension: query.dimension, period: query.period },
      unanswerable: true,
    };
  }
  const dim = cfg.dimensions.find((d) => d.id === query.dimension)!;
  const sorted = [...r.rows].sort((a, b) => (a.pct ?? a.value) - (b.pct ?? b.value));
  const low = sorted[0];
  const high = sorted[sorted.length - 1];
  const otherDims = m.dimensions.filter((d) => d !== query.dimension).map((id) => cfg.dimensions.find((d) => d.id === id)!.label.toLowerCase());
  return {
    question: q,
    headline: `${m.label}: ${r.headline} (${qsl})`,
    body: `${r.headlineSub}. ${r.rows.length > 1 ? `By ${dim.label.toLowerCase()}, ${high.label} is highest at ${high.display} and ${low.label} lowest at ${low.display}.` : ''}`.trim(),
    table: { title: `${m.label} by ${dim.label.toLowerCase()} · ${qsl}`, columns: r.columns ?? [dim.label, m.label], rows: r.rows.map((x) => [x.label, x.display]), rowTo: r.rows.map((x) => x.to) },
    sources: [r.source],
    period: query.period,
    scopeLabel: qsl,
    followUps: [
      ...otherDims.slice(0, 1).map((d) => `${m.label} by ${d}`),
      ...(m.periods[1] && query.period !== m.periods[1] ? [`${m.label} last year`] : []),
      ...(cfg.scopes.some((s) => s.label === low.label) && otherDims[0] ? [`${m.label} at ${low.label} by ${otherDims[0]}`] : []),
    ].slice(0, 3),
    investigate: r.to ? { label: 'Investigate', to: r.to } : undefined,
    // Recommended actions from the figures themselves: the segment that needs attention first, then the full analysis
    actions: [
      ...(r.rows.length > 1 && (low.light === 'red' || low.light === 'amber' || low.to)
        ? [{ label: `Review ${low.label}: ${low.display}, the lowest by ${dim.label.toLowerCase()}`, to: low.to ?? r.to, impact: high.display !== low.display ? `closing the gap to ${high.label} (${high.display})` : undefined }]
        : []),
      ...(r.rows.filter((x) => x.light === 'red' && x !== low).slice(0, 1).map((x) => ({ label: `Also below target: ${x.label} at ${x.display}`, to: x.to ?? r.to }))),
    ],
    pin: { ...query, scope: query.scope },
    context: { scope: qs, metric: m.id, dimension: query.dimension, period: query.period },
  };
}
