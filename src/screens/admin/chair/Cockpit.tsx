import { useCallback, useMemo, useState, type ComponentType } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/composites';
import { Button } from '@/components/Button';
import { Dialog, SelectField, Tabs, TextArea, Toast } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { BriefHero } from '@/components/kai/BriefHero';
import { Badge, Progress } from '@/components/primitives';
import tb from '@/components/table.module.css';
import { useBrief } from '@/screens/admin/brief/briefStore';
import { useBudget } from '@/screens/admin/intel/budget/budgetStore';
import { useTargets, type TargetId } from '@/screens/admin/targets/targetStore';
import { attentionFeed, decisionsFeed, motionFeed, outcomesFeed, type AttItem, type DecItem } from './cockpitFeed';
import { assign, forItem, useAssignments, whereLabel } from '@/screens/admin/assign/assignStore';
import { ObjectiveTrackers } from '@/screens/admin/journeys/ObjectiveJourney';
import { ProgrammeOutcome } from '@/screens/admin/journeys/retention/Progress';
import { useJourney } from '@/data/shared/retentionJourney';
import { useAdminRole } from '@/screens/admin/adminRole';
import { useLinkGuard } from '@/layout/linkGuard';
import { superToday } from '@/screens/admin/today/roles/super';
import { useFollows } from '@/store/follows';
import { useSavedViews } from '@/store/savedViews';
import { adminHooks } from '@/screens/admin/today/roles/common';
import { Today } from '@/screens/shared/today/Today';
import s from './cockpit.module.css';

/**
 * Chairman's Cockpit, compact (Garima, 17 Dec 2026: "so much scroll, take components from other modules"). Rubina's
 * cockpit content and data, laid out with the app's own pieces: the blue KAI brief card (as on every Overview), KPI
 * cards, and tabbed cards instead of six stacked sections. Only the cockpit is kept (Garima: "stick to what she said"),
 * so every link opens one of this app's modules. Her scorecard table and evidence drawer are reused. Trimmed again
 * (Garima: "too much content"): no side tiles, three decisions; her other sections (indicators, changes since
 * the board review, decisions in motion, past decisions) sit in the bottom tabs. Only the cockpit is taken from her file
 * (Rubina: "pick the vice chairperson's cockpit"), so her links to her other pages open this app's modules.
 */
/*
 * Enhanced with Rubina's VC Today capabilities (21 Dec 2026: "enhance the Cockpit, do not create a separate Today"):
 * the Today engine runs inside the cockpit (roles/super.tsx) with an institution selector that rescopes the measures,
 * attention, brief and reports; her four measures keep their wording and evidence drawer and gain target, progress,
 * traffic light and source; a leadership brief; the reports catalog with Edit (add, search, AI custom reports, drag,
 * resize, display mode, rename, remove, reset), saved per user and institution; and Ask Vedhra with Save view, Follow,
 * Add to Today, Set as a priority and Investigate. Everything the cockpit had stays where it was.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
type Parts = Record<string, any>;

/** Which attention items belong to the selected institution: those naming it, and group-wide ones naming none */
const INST_RE: Record<string, RegExp> = { ku: /Ken42 University|Bengaluru|Pune|\bKU\b/, sod: /School of Design|\bDesign\b/, onl: /Ken42 Online|\bOnline\b/ };
const CAMPUS_RE: Record<string, RegExp> = { 'ku-blr': /Bengaluru/, 'ku-pune': /Pune/ };
function inScope(a: AttItem, scope: string) {
  if (scope === 'group') return true;
  const text = `${a.title} ${a.happened} ${a.area}`;
  const named = Object.keys(INST_RE).filter((i) => INST_RE[i].test(text));
  if (!named.length) return true;
  const inst = CAMPUS_RE[scope] ? 'ku' : scope;
  if (!named.includes(inst)) return false;
  if (!CAMPUS_RE[scope]) return true;
  const campuses = Object.keys(CAMPUS_RE).filter((c) => CAMPUS_RE[c].test(text));
  return !campuses.length || campuses.includes(scope);
}

type Low = 'scorecard' | 'insights' | 'motion' | 'outcomes';

/** Her section titles, shown above each tab's content (tab labels are short so the row fits) */
const LOW_TITLE: Record<Low, [string, string]> = {
  scorecard: ['Institution scorecard', 'Against approved targets · red behind, amber within 5% · ▲▼ change on the same point last year'],
  insights: ['KAI insights', 'Where to intervene and what to replicate'],
  motion: ['Decisions in motion', 'Approved initiatives delegated to leaders · progress against the outcome metric'],
  outcomes: ['Decision outcomes', 'Did what you approved deliver? Expected against what is observed today · targets measured live'],
};

export function Cockpit({ parts: P }: { parts: Parts }) {
  const st = P.useST();
  const go = P.useGo();
  // Live sources: re-render when a decision, target or budget step moves anywhere in the app (read below)
  const [ev, setEv] = useState<string | null>(null);
  const [cat, setCat] = useState('all');
  const [allAtt, setAllAtt] = useState(false);
  const [allDec, setAllDec] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  // Assign to the Vice-Chancellor: a real hand-off the VC sees on KAI home and can pass to anyone else
  const [assigning, setAssigning] = useState<AttItem | null>(null);
  const [aNote, setANote] = useState('');
  const closeAssign = useCallback(() => {
    setAssigning(null);
    setANote('');
  }, []);
  const ast = useAssignments();
  const jst = useJourney();
  const role = useAdminRole();
  const canOpen = useLinkGuard();
  const fl = useFollows(role.key);
  const sv = useSavedViews(role.key);
  const brSt = useBrief();
  const tSt = useTargets();
  const bSt = useBudget();
  const closeAllAtt = useCallback(() => setAllAtt(false), []);
  const closeItem = useCallback(() => setOpen(null), []);
  const closeAllDec = useCallback(() => setAllDec(false), []);
  const [toast, setToast] = useState<string | null>(null);
  const [low, setLow] = useState<Low>('scorecard');

  const b = P.brief(st);
  // From the app's flows (cockpitFeed), not typed for the cockpit
  const att: AttItem[] = attentionFeed();
  const pend: DecItem[] = decisionsFeed();
  const motion = motionFeed();
  // Focus today: the decisions waiting for him first, then the most urgent attention items
  const focus = [
    ...pend.slice(0, 2).map((d) => ({ title: d.title, icon: 'check' as const, action: { label: 'Review and decide', to: d.link } })),
    ...att.filter((a) => !a.decision).map((a) => ({ title: a.title, icon: 'alert' as const, action: { label: `Open ${a.area}`, to: a.link } })),
  ].slice(0, 3);
  // The Today engine, as the cockpit's command centre (his config; his layout and reports saved per user and institution).
  // Rebuilt when the live sources move so the brief and reports read the latest figures.
  const config = useMemo(
    () =>
      superToday(
        role,
        {
          canOpen,
          // Ask actions go to the shared stores: Priorities (active at once for the Chairman), Following and saved views
          // Follow, Save view, Add to Today (pinned follow) and the Following state: the same shared hooks as every admin role
          ...adminHooks(role),
        },
        { openEvidence: setEv },
      ),
    [role, canOpen, brSt, tSt, bSt, ast, jst, fl, sv], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const isDecision = (a: AttItem) => !!a.decision;
  const cats: [string, string][] = [...new Set(att.map((a) => a.cat))].map((c) => [c, c]);
  const count = (id: string) => (id === 'all' ? att.length : id === 'decisions' ? att.filter(isDecision).length : att.filter((a) => a.cat === id).length);
  const items = cat === 'all' ? att : cat === 'decisions' ? att.filter(isDecision) : att.filter((a) => a.cat === cat);
  const hr = new Date().getHours();
  const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';

  const EvidenceDrawer = P.EvidenceDrawer as ComponentType<any>;

  // Each item opens in a pop-up (Garima, 18 Dec); the list stays a list
  const attRow = (a: AttItem, i: number) => (
    <li key={a.id}>
      <button type="button" className={`${s.row} ${s.attHead}`} aria-haspopup="dialog" onClick={() => (setAllAtt(false), setOpen(a.id))}>
        <span className={s.num} aria-hidden>
          {i + 1}
        </span>
        <span className={s.rowMain}>
          <span className="label-md">{a.title}</span>
          <span className="body-xs text-tertiary">{`${a.area} · ${a.urgencyLabel}`}</span>
        </span>
        <Icon name="chevron-right" size={16} className={s.rowEnd} />
      </button>
    </li>
  );
  const openItem = att.find((a) => a.id === open) ?? null;
  const itemActions = (a: AttItem) => {
    const as = forItem(a.id, ast);
    // Not for the VC's own items, items already with an owner, or a proposal waiting for him
    const canAssign = !as && !(a.decision || a.id === 'alerts' || /Vice-Chancellor/.test(a.owner));
    return (
      <>
        <button type="button" className={`label-sm ${s.link} ${s.footLeft}`} onClick={() => go(a.link)}>
          Evidence →
        </button>
        {as && (
          <>
            <Button variant="secondary" icon="task" onClick={() => go(`/admin/assigned/${as.id}`)}>
              Open task
            </Button>
          </>
        )}
        {canAssign && (
          <Button variant="secondary" icon="user" onClick={() => (setOpen(null), setAssigning(a))}>
            Assign to Vice-Chancellor
          </Button>
        )}
        <Button variant={a.decision ? 'secondary' : 'ai'} onClick={() => (setOpen(null), P.openAsk(`Tell me more about ${String(a.title).toLowerCase()}`))}>
          Investigate with KAI
        </Button>
        {a.decision && (
          <Button variant="primary" onClick={() => go(a.decision!)}>
            Review proposal
          </Button>
        )}
      </>
    );
  };
  const decRow = (d: DecItem, i: number) => (
                <li key={d.id}>
                  <Link to={d.link} className={s.row}>
                    <span className={s.num} aria-hidden>
                      {i + 1}
                    </span>
                    <span className={s.rowMain}>
                      <span className="label-md">{d.title}</span>
                      <span className="body-xs text-tertiary">{`${d.kind} · from ${d.from}`}</span>
                    </span>
                    <span className={`body-xs text-tertiary ${s.when}`}>{d.when}</span>
                    <Icon name="chevron-right" size={16} className={s.rowEnd} />
                  </Link>
                </li>
  );

  const RD = P.REPORT_DATE;
  // Since the board review: the change in the selected institution that most needs him (her changes(), now shown)
  const sinceLine = (scope: string) => {
    const ch = (P.changes() as any[]).filter((c) => scope === 'group' || c.inst === 'group' || c.inst === scope || (scope.startsWith('ku-') && c.inst === 'ku'));
    const worst = ch.find((c) => c.bad) ?? ch[0];
    return worst ? `Since the ${RD.lastReview}: ${worst.text}${ch.length > 1 ? ` (${ch.length} changes in the brief below)` : ''}.` : null;
  };

  return (
    <div className={`chx ${s.inner}`}>
      <div className={s.page}>
        <Today
          config={config}
          embedded={{ title: 'Command centre', sub: `${RD.term} · ${RD.asOf} · choose an institution to rescope the cockpit` }}
          slots={{
            top: (scope) => (
              <BriefHero
                label="KAI executive brief"
                text={`${greet}, Dr. Raghav. ${pend.length} ${pend.length === 1 ? 'decision waits' : 'decisions wait'} for you, ${pend.filter((d) => d.urgency <= 2).length} this week.`}
                points={[...b.lines.slice(0, 2), ...(sinceLine(scope) ? [sinceLine(scope)!] : [])]}
                source={`${RD.label} · ${RD.term} · ${RD.asOf}. From the institution scorecard, finance ledger, fee module and decision log (demonstration data).`}
                tasks={focus}
                tune={{ label: 'Tune KAI brief', to: '/admin/settings/brief' }}
              />
            ),
            briefTop: (scope) => {
              const scoped = att.filter((a) => inScope(a, scope));
              return (
                <div className={s.cols}>
                  <Card className={s.flush}>
                    <div className={s.head}>
                      <div>
                        <h2 className={`heading-sm ${s.secTitle}`}>What requires your attention</h2>
                        <p className="body-sm text-secondary">
                          {scope === 'group' ? 'Prioritised by KAI · department-level exceptions stay with operational teams' : `${scoped.length} of ${att.length} concern this institution or the whole group`}
                        </p>
                      </div>
                      {att.length > 3 && (
                        <button type="button" className={`label-sm ${s.viewAll}`} onClick={() => setAllAtt(true)}>
                          {`View all ${att.length}`}
                        </button>
                      )}
                    </div>
                    <ul className={s.rows}>
                      {scoped.slice(0, 3).map(attRow)}
                      {!scoped.length && <li className={`body-sm text-secondary ${s.emptyRow}`}>Nothing needs you for this institution.</li>}
                    </ul>
                  </Card>

                  <Card className={s.flush}>
                    <div className={s.head}>
                      <div>
                        <h2 className={`heading-sm ${s.secTitle}`}>Decisions awaiting you</h2>
                        <p className="body-sm text-secondary">{`${pend.length} pending · ${pend.filter((d) => d.urgency <= 2).length} due this week${scope === 'group' ? '' : ' · group-wide'}`}</p>
                      </div>
                      {pend.length > 3 && (
                        <button type="button" className={`label-sm ${s.viewAll}`} onClick={() => setAllDec(true)}>
                          {`View all ${pend.length}`}
                        </button>
                      )}
                    </div>
                    <ul className={s.rows}>
                      {pend.slice(0, 3).map(decRow)}
                      {!pend.length && <li className={`body-sm text-secondary ${s.emptyRow}`}>No decisions waiting for you.</li>}
                    </ul>
                  </Card>
                </div>
              );
            },
            end: (scope) => (
              <>
                <Card className={s.flush}>
                  <div className={s.tabsHead}>
                    <Tabs
                      label="Institutions and outcomes"
                      value={low}
                      onChange={setLow}
                      items={[
                        { id: 'scorecard', label: 'Institutions' },
                        { id: 'insights', label: `KAI insights (${P.scoreInsights().length})` },
                        { id: 'motion', label: `Decisions in motion (${motion.length})` },
                        { id: 'outcomes', label: 'Decision outcomes' },
                      ]}
                    />
                  </div>
                  <div className={s.panel}>
                    <p className="body-xs text-tertiary">{LOW_TITLE[low][1]}</p>
                    {low === 'scorecard' && <InstitutionTable P={P} scope={scope} />}
                    {low === 'insights' && (
                      <ul className={s.insights}>
                        {P.scoreInsights().map((x: any, i: number) => (
                          <li key={i} className="body-sm">
                            <Badge tone={x.kind === 'best' || x.kind === 'replicate' ? 'success' : x.kind === 'support' || x.kind === 'deteriorating' ? 'danger' : 'warning'}>
                              {({ best: 'Best performing', deteriorating: 'Deteriorating', behind: 'Falling behind', replicate: 'Replicate', support: 'Needs support' } as Record<string, string>)[x.kind]}
                            </Badge>{' '}
                            {x.text}
                          </li>
                        ))}
                      </ul>
                    )}
                    {low === 'outcomes' && <ObjectiveTrackers />}
                    {low === 'outcomes' && (
                      <div className={s.scWrap}>
                        <table className={`${tb.table} ${s.sc}`}>
                          <thead>
                            <tr>
                              <th>Decision</th>
                              <th>Approved</th>
                              <th>Expected</th>
                              <th>Observed</th>
                              <th>Delivered?</th>
                            </tr>
                          </thead>
                          <tbody>
                            {outcomesFeed(P.PAST_DECISIONS).map((o) => (
                              <tr key={o.id}>
                                <td className="label-md">{o.link ? <Link to={o.link}>{o.title}</Link> : o.title}</td>
                                <td className="body-sm">{o.approved}</td>
                                <td className="body-sm">{o.expected}</td>
                                <td className={`body-sm ${s.wrapCell}`}>{o.observed}</td>
                                <td>
                                  <Badge tone={o.tone}>{o.status}</Badge>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    {low === 'motion' && (
                      <ul className={s.grid2}>
                        {motion.map((i) => (
                          <li key={i.id} className={s.init}>
                            <span className={s.initTop}>
                              {i.link ? (
                                <Link to={i.link} className="label-md">
                                  {i.title}
                                </Link>
                              ) : (
                                <span className="label-md">{i.title}</span>
                              )}
                              <Badge tone={i.tone}>{i.status}</Badge>
                            </span>
                            <span className="body-xs text-tertiary">{i.owner}</span>
                            {i.progress != null && <Progress value={i.progress} tone={i.tone === 'warning' ? 'danger' : i.tone === 'success' ? 'success' : 'neutral'} label={`${i.title} progress`} />}
                            <span className="body-xs">{i.detail}</span>
                          </li>
                        ))}
                        {motion.length === 0 && <li className="body-sm text-secondary">Nothing approved yet this term.</li>}
                      </ul>
                    )}
                    {/* Journey 1: the programme's real outcome and which interventions worked (not tasks ticked) */}
                    {low === 'motion' && <ProgrammeOutcome />}
                  </div>
                </Card>

                <p className={`body-xs text-tertiary ${s.foot}`}>
                  Ken42 Group · 3 institutions · 4 campuses · {RD.term} · {RD.asOf} · Demonstration data
                </p>
              </>
            ),
          }}
        />
      </div>
      <EvidenceDrawer metric={ev} onClose={() => setEv(null)} />
      {/* Her Ask KAI panel and notices, for "Investigate with KAI" (the floating button stays hidden) */}
      <Dialog
        open={!!openItem}
        onClose={closeItem}
        title={openItem?.title ?? ''}
        description={openItem ? `${openItem.cat} · ${openItem.area} · ${openItem.urgencyLabel} · ${openItem.source}` : undefined}
        width={640}
        showClose
        footer={openItem ? itemActions(openItem) : undefined}
      >
        {openItem && (
          <div className={s.attBody}>
            <dl className={s.facts}>
              {[
                ['What happened', openItem.happened],
                ['Why it matters', openItem.why],
                ['Impact', openItem.impact],
                ['KAI recommends', openItem.recommend],
              ].map(([l, v]) => (
                <div key={l}>
                  <dt className="body-xs text-tertiary">{l}</dt>
                  <dd className="body-sm">{v}</dd>
                </div>
              ))}
            </dl>
            {openItem.owner && !/Chairman/.test(openItem.owner) && <p className="body-xs text-secondary">Suggested owner: {openItem.owner}</p>}
            {(() => {
              const as = forItem(openItem.id, ast);
              return as ? (
                <p className={`body-sm ${s.assignedLine}`}>
                  <Icon name="user" size={16} />
                  {`Assigned to the Vice-Chancellor · ${whereLabel(as, ast)}`}
                </p>
              ) : null;
            })()}
          </div>
        )}
      </Dialog>
      <Dialog open={allAtt} onClose={closeAllAtt} title="What requires your attention" description="Prioritised by KAI · department-level exceptions stay with operational teams" width={760}>
        <div className={s.popBody}>
          <SelectField
            size="sm"
            label="Show"
            value={cat}
            onChange={setCat}
            active={cat !== 'all'}
            options={[['all', 'All'] as [string, string], ...cats].map(([id, l]) => ({ value: id, label: `${l} (${count(id)})` }))}
          />
          <ul className={`${s.rows} ${s.popRows}`}>{items.map(attRow)}</ul>
        </div>
      </Dialog>
      <Dialog open={allDec} onClose={closeAllDec} title="Decisions awaiting you" description={`${pend.length} pending · ${pend.filter((d) => d.urgency <= 2).length} due this week`} width={640}>
        <ul className={s.rows}>{pend.map(decRow)}</ul>
      </Dialog>
      <Dialog
        open={!!assigning}
        onClose={closeAssign}
        title="Assign to the Vice-Chancellor"
        description={assigning ? `${assigning.title}. Prof. Anil Deshpande sees it on KAI home, can pass it to anyone else, and replies to you here.` : undefined}
        width={520}
        footer={
          <>
            <Button onClick={closeAssign}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                const x = assigning!;
                assign({ itemId: x.id, title: x.title, area: x.area, happened: x.happened, recommend: x.recommend, impact: x.impact, link: x.link }, 'super', 'vc', aNote);
                setToast('Assigned to the Vice-Chancellor. You can follow it here and in Decisions in motion.');
                closeAssign();
              }}
            >
              Assign
            </Button>
          </>
        }
      >
        <label className={s.dialogBody}>
          <span className="label-sm">Note to the Vice-Chancellor (optional)</span>
          <TextArea aria-label="Note to the Vice-Chancellor" rows={3} value={aNote} onChange={(e) => setANote(e.target.value)} />
        </label>
      </Dialog>
      <P.AskDrawer />
      <P.Toaster />
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}

/** Short column names; the full name is the column's tooltip */
const SHORT: Record<string, string> = { intake: 'Intake', seat: 'Seats used', coll: 'Collections', surplus: 'Surplus', retention: 'Retention', pass: 'Pass rate', placement: 'Placed', research: 'Papers', nirf: 'NIRF' };

/** Approved targets (target flow) override the defaults in Rubina's scorecard */
const LIVE_TARGET: Record<string, TargetId> = { coll: 'collection', retention: 'retention', pass: 'pass' };

/**
 * The institution scorecard: one row per institution (more institutions are more rows), the group total last, each
 * measure against its target. Green at or above target, amber within 5%, red further behind.
 */
function InstitutionTable({ P, scope = 'group' }: { P: Parts; scope?: string }) {
  // The institution chosen in the command centre is highlighted (campuses highlight their institution)
  const sel = scope.startsWith('ku-') ? 'ku' : scope;
  const tst = useTargets();
  const ms: any[] = P.SC_METRICS.filter((m: any) => m.id !== 'students');
  const targetOf = (m: any): number | undefined => (LIVE_TARGET[m.id] ? tst[LIVE_TARGET[m.id]].value : m.target);
  const toneOf = (m: any, v: number | null) => {
    const tg = targetOf(m);
    if (v == null || tg == null) return '';
    if (m.id === 'surplus') return v >= 0 ? '' : 'text-danger';
    // Only what misses its target is coloured, so the table reads calmly
    return v >= tg ? '' : v >= tg * 0.95 ? 'text-warning' : 'text-danger';
  };
  const tLabel = (m: any) => {
    const tg = targetOf(m);
    if (tg == null) return '';
    if (m.id === 'surplus') return 'budget';
    if (m.id === 'intake') return 'plan';
    return m.f(tg).replace(/\.0%$/, '%');
  };
  const g = P.agg('group');
  const groupCells: Record<string, { v: number | null; d: number | null }> = {};
  ms.forEach((m) => {
    const v = m.id === 'surplus' ? P.finance('group').surplusVar : m.id === 'research' ? P.research('group').pubs : m.id === 'nirf' ? null : m.get(g, 'group');
    const pv = m.id === 'research' ? P.research('group').pubsPrev : m.instOnly ? null : m.prev(g, 'group');
    groupCells[m.id] = { v, d: v != null && pv != null ? v - pv : null };
  });
  const rows: { id: string; name: string; sub: string; cells: Record<string, { v: number | null; d: number | null }>; link: string }[] = [
    ...P.scoreRows('inst').map((r: any) => ({ id: r.id, name: r.name, sub: P.fmt.n(P.agg(r.id).students), cells: r.cells, link: r.inst === 'onl' ? '/admin/intel/fees' : '/admin/intel/academic' })),
    { id: 'group', name: 'Group (3 institutions)', sub: P.fmt.n(g.students), cells: groupCells, link: '/admin/intel/academic' },
  ];
  const metOf = (r: (typeof rows)[number]) => {
    const scored = ms.filter((m) => targetOf(m) != null && r.cells[m.id]?.v != null);
    return { met: scored.filter((m) => (m.id === 'surplus' ? r.cells[m.id].v! >= 0 : r.cells[m.id].v! >= targetOf(m)!)).length, of: scored.length };
  };
  return (
    <div className={s.scWrap}>
      <table className={`${tb.table} ${tb.dense} ${s.sc}`} aria-label="Institution scorecard">
        <thead>
          <tr>
            <th scope="col">Institution</th>
            <th scope="col" className={tb.num}>
              Students
              <span className={s.scTarget}>active</span>
            </th>
            {ms.map((m) => (
              <th key={m.id} scope="col" className={tb.num} title={m.label}>
                {SHORT[m.id] ?? m.label}
                <span className={s.scTarget}>{m.id === 'surplus' ? 'vs budget' : m.id === 'intake' ? 'vs plan' : tLabel(m) ? `target ${tLabel(m)}` : '\u00a0'}</span>
              </th>
            ))}
            <th scope="col" className={tb.num} title="Targets met">
              Met
              <span className={s.scTarget}>targets</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => {
            const { met, of } = metOf(r);
            return (
              <tr key={r.id} className={[r.id === 'group' ? s.scTotal : '', r.id === sel ? s.scSel : ''].join(' ') || undefined} aria-current={r.id === sel ? 'true' : undefined}>
                <th scope="row">
                  <Link to={r.link} className={`label-md ${s.scName}`}>
                    {r.name}
                  </Link>
                </th>
                <td className={tb.num}>{r.sub}</td>
                {ms.map((m) => {
                  const c = r.cells[m.id];
                  return (
                    <td key={m.id} className={tb.num}>
                      {!c || c.v == null ? (
                        <span className="text-tertiary">—</span>
                      ) : (
                        <>
                          <span className={`label-md ${toneOf(m, c.v)}`}>{m.f(c.v)}</span>
                          {c.d != null && Math.abs(c.d) > 0.05 && (
                            <span className={s.arr} aria-label={c.d >= 0 ? 'up on last year' : 'down on last year'}>
                              {c.d >= 0 ? ' ▲' : ' ▼'}
                            </span>
                          )}
                        </>
                      )}
                    </td>
                  );
                })}
                <td className={tb.num}>
                  <span className="label-md">{`${met} of ${of}`}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
