import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { KpiCards } from '@/components/KpiCards';
import { Chip, Input, PageHeader, SidePanel } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { DataSource, EmptyState, useAudit } from '@/components/dataTrust';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKai } from '@/layout/KaiContext';
import { useAdminRole } from '@/screens/admin/adminRole';
import { DATA_AS_OF } from '@/data/admin/institutionOps.sample';
import { HISTORY_CATEGORIES, MEMORY_PROMPTS } from '@/data/admin/history.sample';
import { canSeeCategory, indexHistory, memoryAnswer, monthLabel, seesAllHistory, useHistory, type HistoryCategory, type HistoryEvent } from '@/store/history';
import { blockedReason } from '@/screens/admin/roleAccess';
import { adminNavPath } from '@/layout/adminNav';
import s from './history.module.css';

const ORIGIN_LABEL: Record<HistoryEvent['origin'], string> = {
  record: 'Institutional record',
  'decision-log': 'Chairman’s decision log',
  cockpit: 'Approved in Decisions & Approvals',
  target: 'Approved target',
  brief: 'Approved from the brief',
  recorded: 'Recorded in the app',
};

/** Only link where this persona may go (roleAccess); otherwise the text stays plain */
const opens = (roleKey: string, to?: string) => !!to && !blockedReason(roleKey, to.split('?')[0], adminNavPath(to.split('?')[0]));

/**
 * Admin · History (#/admin/history), Rubina's "Institutional history", R-4.9. Decisions, the assumptions stated at the
 * time, minutes and documents, and the outcome since, grouped by year. Chairman and Vice-Chancellor see everything;
 * other admin roles see their own area, read-only. UI pass (21 Dec): a compact chronological table grouped by year (when,
 * decision, key assumption, outcome, records); a row expands to the summary, decision makers, every assumption and links.
 */
export default function History() {
  usePageBreadcrumb('History');
  const role = useAdminRole();
  const events = useHistory(role.key);
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') ?? '');
  const [cat, setCat] = useState<'All' | HistoryCategory>('All');
  const [docs, setDocs] = useState<HistoryEvent | null>(null);
  const [asked, setAsked] = useState<string | null>(null);
  const { openPanel } = useKai();
  const audit = useAudit('History');

  useEffect(() => {
    indexHistory();
  }, [events]);
  useEffect(() => {
    const p = params.get('q');
    if (p !== null) setQ(p);
  }, [params]);

  const cats = HISTORY_CATEGORIES.filter((c) => canSeeCategory(role.key, c));
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return events.filter((e) => {
      if (cat !== 'All' && e.category !== cat) return false;
      if (!words.length) return true;
      const hay =
        `${e.title} ${e.summary} ${e.decisionMakers} ${e.category} ${e.assumptions.join(' ')} ${e.outcome ?? ''} ${e.documents.map((d) => `${d.title} ${d.docType} ${d.excerpt}`).join(' ')}`.toLowerCase();
      return words.every((w) => hay.includes(w));
    });
  }, [events, q, cat]);
  const byYear = useMemo(() => {
    const m = new Map<string, HistoryEvent[]>();
    shown.forEach((e) => {
      const y = e.eventDate.slice(0, 4);
      m.set(y, [...(m.get(y) ?? []), e]);
    });
    return [...m.entries()];
  }, [shown]);

  const span = events.length ? `${monthLabel(events[events.length - 1].eventDate)} – ${monthLabel(events[0].eventDate)}` : '';
  const assumptions = events.reduce((n, e) => n + e.assumptions.length, 0);
  const outcomes = events.filter((e) => e.outcome).length;
  const catCount = new Set(events.map((e) => e.category)).size;
  const answer = asked ? memoryAnswer(asked, events) : [];

  return (
    <div className={s.page}>
      <PageHeader
        overline={span.toUpperCase()}
        title="Institutional history"
        subtitle={<DataSource source="Decision records, cockpit decisions, targets and the brief" updated={DATA_AS_OF.label} />}
      />

      <KpiCards
        wrap
        className={s.kpiCompact}
        label="History summary"
        items={[
          { label: 'Decisions recorded', icon: 'check', value: String(events.length), meta: `${catCount} ${catCount === 1 ? 'category' : 'categories'}` },
          { label: 'Key assumptions tracked', icon: 'idea', value: String(assumptions), meta: 'Stated at the time of decision' },
          { label: 'Connected outcomes', icon: 'link', value: String(outcomes), meta: 'Decisions with a recorded result' },
        ]}
      />

      {!seesAllHistory(role.key) && <p className={s.scopeNote}>Showing decisions in your area ({cats.join(', ')}). Read-only.</p>}

      <div className={s.memory}>
        <span className={s.eyebrow}>Ask institutional memory</span>
        {MEMORY_PROMPTS.map((p) => (
          <Chip
            key={p}
            selected={asked === p}
            onClick={() => {
              setAsked(asked === p ? null : p);
              audit.log('Asked institutional memory', p);
            }}
          >
            <Icon name="sparkles" size={12} /> {p}
          </Chip>
        ))}
      </div>

      {asked && (
        <div className={s.answer} role="region" aria-label="Answer from institutional memory">
          <div className={s.answerHead}>
            <h2 className={s.answerTitle}>
              <span className={s.ai}>
                <Icon name="sparkles" size={16} />
              </span>
              {asked}
            </h2>
            <Button variant="secondary" size="sm" icon={null} onClick={() => setAsked(null)}>
              Close
            </Button>
          </div>
          {answer.length === 0 ? (
            <EmptyState title="Nothing on record answers this" hint="No recorded decision matches the question, so KAI does not guess. Try the search, or ask KAI to look wider." />
          ) : (
            <ul className={s.answerList}>
              {answer.map((e) => (
                <li key={e.id}>
                  <b>{e.title}</b> ({monthLabel(e.eventDate)}). Assumed: {e.assumptions.join('; ') || 'none recorded'}. Since: {e.outcome ?? 'outcome not recorded yet'}.
                </li>
              ))}
            </ul>
          )}
          <DataSource source={`${answer.length} recorded ${answer.length === 1 ? 'decision' : 'decisions'} in your history`} updated={DATA_AS_OF.label} />
          <div>
            <Button variant="ai" size="sm" onClick={() => openPanel(asked)}>
              Ask KAI
            </Button>
          </div>
        </div>
      )}

      <div className={s.filters}>
        <div className={s.search}>
          <Input
            icon="search"
            placeholder="Search decisions, people, documents"
            aria-label="Search decisions, people, documents"
            value={q}
            onChange={(e) => {
              setQ(e.target.value);
              if (params.get('q') !== null) setParams({}, { replace: true });
            }}
          />
        </div>
        <div className={s.pills} role="group" aria-label="Category">
          {(['All', ...cats] as const).map((c) => (
            <Chip key={c} solid selected={cat === c} onClick={() => setCat(c)}>
              {c}
            </Chip>
          ))}
        </div>
      </div>

      {byYear.length > 0 && (
        <div className={s.legend} aria-label="Outcome key">
          <span>Timeline, newest first · outcome:</span>
          <span><i style={{ background: 'var(--status-success)' }} /> Delivered</span>
          <span><i style={{ background: 'var(--status-warning)' }} /> Partly delivered</span>
          <span><i style={{ background: 'var(--status-danger)' }} /> Not delivered</span>
          <span><i style={{ background: 'var(--status-info)' }} /> In progress</span>
          <span><i style={{ border: '2px solid var(--border-strong, #cbd5e1)' }} /> Not recorded yet</span>
        </div>
      )}
      {byYear.length === 0 ? (
        <div className={s.answer}>
          <EmptyState title="No events match" hint="Try another search or category." />
        </div>
      ) : (
        <div className={s.table} role="table" aria-label="Decisions by date">
          <div className={`${s.tr} ${s.thead}`} role="row">
            <span role="columnheader">When</span>
            <span role="columnheader">Decision</span>
            <span role="columnheader">Key assumption · expected</span>
            <span role="columnheader">Subsequent outcome</span>
            <span role="columnheader" className={s.right}>
              Records
            </span>
          </div>
          {byYear.map(([year, list]) => (
            <section key={year} aria-label={year} role="rowgroup">
              <div className={s.yearRow} role="row">
                <span role="rowheader">{year}</span>
                <span className={s.yearCount}>{`${list.length} decision${list.length === 1 ? '' : 's'}`}</span>
              </div>
              {list.map((e) => (
                <EventRow key={e.id} e={e} canOpen={opens(role.key, e.relatedRoute)} onDocs={() => setDocs(e)} />
              ))}
            </section>
          ))}
        </div>
      )}

      <SidePanel open={!!docs} onClose={() => setDocs(null)} title={docs ? 'Minutes & documents' : ''}>
        {docs && (
          <div>
            <p className={s.docTitle}>{docs.title}</p>
            <p className={s.meta}>
              {monthLabel(docs.eventDate)} · {docs.decisionMakers}
            </p>
            {docs.documents.map((d) => (
              <div key={d.title} className={s.doc}>
                <p className={s.docTitle}>{d.title}</p>
                <p className={s.meta}>
                  {d.docType} · {d.dateLabel}
                </p>
                <p className={s.muted}>{d.excerpt}</p>
              </div>
            ))}
            <DataSource source={ORIGIN_LABEL[docs.origin]} updated={DATA_AS_OF.label} />
            {opens(role.key, docs.relatedRoute) && (
              <p style={{ marginTop: 12 }}>
                <Link className={s.link} to={docs.relatedRoute!}>
                  Open the related analysis <Icon name="arrow-right" size={14} />
                </Link>
              </p>
            )}
          </div>
        )}
      </SidePanel>
    </div>
  );
}

/** One decision as a compact timeline row (a node on the rail, coloured by its outcome); the summary, decision makers, every assumption and the records expand */
function EventRow({ e, onDocs, canOpen }: { e: HistoryEvent; onDocs: () => void; canOpen: boolean }) {
  const [open, setOpen] = useState(false);
  const extra = e.assumptions.length - 1;
  return (
    <article className={`${s.tr} ${open ? s.open : ''}`} role="row" aria-label={e.title}>
      <span role="cell" className={s.when}>
        <span className={`${s.node} ${s[`node_${e.outcome ? (e.outcomeTone ?? 'info') : 'none'}`]}`} aria-hidden />
        <button type="button" className={s.expander} aria-expanded={open} aria-label={`${open ? 'Hide' : 'Show'} details: ${e.title}`} onClick={() => setOpen(!open)}>
          <Icon name={open ? 'chevron-down' : 'chevron-right'} size={16} />
        </button>
        {monthLabel(e.eventDate)}
      </span>
      <span role="cell" className={s.decision}>
        <h3 className={s.title}>{e.title}</h3>
        <span className={s.badges}>
          <Badge tone="info" className={s.smallBadge}>
            {e.category}
          </Badge>
          {e.origin !== 'record' && <span className={s.origin}>{ORIGIN_LABEL[e.origin]}</span>}
        </span>
      </span>
      <span role="cell" className={s.cellText}>
        <span className={s.mobileLabel}>Key assumption</span>
        {e.assumptions.length === 0 ? (
          <span className={s.boxMuted}>No assumption recorded</span>
        ) : (
          <span className={open ? undefined : s.clamp2}>
            {e.assumptions[0]}
            {extra > 0 && !open && (
              <>
                {' '}
                <button type="button" className={s.more} onClick={() => setOpen(true)}>
                  +{extra} more
                </button>
              </>
            )}
          </span>
        )}
      </span>
      <span role="cell" className={s.cellText}>
        <span className={s.mobileLabel}>Subsequent outcome</span>
        {e.outcome ? (
          <span className={s.outcome}>
            <span className={`${s.dot} ${s[`dot_${e.outcomeTone ?? 'info'}`]}`} aria-hidden />
            <span className={open ? undefined : s.clamp2}>{e.outcome}</span>
          </span>
        ) : (
          <span className={s.boxMuted}>Not recorded yet</span>
        )}
      </span>
      <span role="cell" className={s.recordsCell}>
        {e.documents.length > 0 ? (
          <button type="button" className={s.docBtn} onClick={onDocs} aria-label={`View minutes & documents · ${e.documents.length}`} title="View minutes & documents">
            <Icon name="file" size={14} /> {e.documents.length}
          </button>
        ) : canOpen ? (
          <Link className={s.link} to={e.relatedRoute!}>
            Open <Icon name="arrow-right" size={14} />
          </Link>
        ) : (
          <span className={s.linkOff}>None</span>
        )}
      </span>
      {open && (
        <div className={s.detail} role="cell">
          {e.summary && <p className={s.summary}>{e.summary}</p>}
          <div className={s.boxes}>
            <div className={s.box}>
              <span className={s.boxLabel}>Decided by</span>
              <p className={s.boxText}>{e.decisionMakers || 'Not recorded'}</p>
            </div>
            <div className={s.box}>
              <span className={s.boxLabel}>Key assumptions{e.assumptions.length > 1 ? ` · ${e.assumptions.length}` : ''}</span>
              {e.assumptions.length === 0 ? (
                <p className={s.boxMuted}>No assumption recorded</p>
              ) : (
                <ul className={s.boxList}>
                  {e.assumptions.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              )}
            </div>
            <div className={s.box}>
              <span className={s.boxLabel}>Subsequent outcome</span>
              {e.outcome ? <p className={s.boxText}>{e.outcome}</p> : <p className={s.boxMuted}>Not recorded yet. It appears here once the owner or the target's figures record a result.</p>}
            </div>
          </div>
          <div className={s.detailActions}>
            {e.documents.length > 0 && (
              <button type="button" className={s.link} onClick={onDocs}>
                View minutes & documents · {e.documents.length} <Icon name="arrow-right" size={14} />
              </button>
            )}
            {canOpen && (
              <Link className={s.link} to={e.relatedRoute!}>
                Open the decision <Icon name="arrow-right" size={14} />
              </Link>
            )}
            {!e.documents.length && !canOpen && <span className={s.linkOff}>No documents linked</span>}
            <span className={s.meta}>{ORIGIN_LABEL[e.origin]}</span>
          </div>
        </div>
      )}
    </article>
  );
}
