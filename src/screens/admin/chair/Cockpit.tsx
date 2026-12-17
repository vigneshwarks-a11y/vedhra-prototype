import { useState, type ComponentType } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Card } from '@/components/composites';
import { Button } from '@/components/Button';
import { SelectField, Tabs, Toast } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { BriefHero } from '@/components/kai/BriefHero';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { Badge, Progress, type BadgeTone } from '@/components/primitives';
import tb from '@/components/table.module.css';
import s from './cockpit.module.css';

/**
 * Chairman's Cockpit, compact (Garima, 17 Dec 2026: "so much scroll, take components from other modules"). Rubina's
 * cockpit content and data, laid out with the app's own pieces: the blue KAI brief card (as on every Overview), KPI
 * cards, and tabbed cards instead of six stacked sections. Only the cockpit is kept (Garima: "stick to what she said"),
 * so every link opens one of this app's modules. Her scorecard table and evidence drawer are reused. Trimmed again
 * (Garima: "too much content"): no side tiles, three decisions; her other sections (indicators, changes since
 * the board review, delegated to KAI, past decisions) sit in the bottom tabs so nothing of hers is lost.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
type Parts = Record<string, any>;

type Low = 'scorecard' | 'insights' | 'indicators' | 'changes' | 'delegated' | 'motion' | 'past';
const FOCUS_ICON = ['wallet', 'trophy', 'student'] as const;
/** Where each decision is handled in this app */
const DEC_LINK: Record<string, string> = {
  'd-realloc': '/admin/budget',
  'd-research': '/admin/rankings',
  'd-onl': '/admin/intel/fees',
  'd-intake': '/admin/intel/admissions',
  'd-overdue': '/admin/intel/fees',
  'd-centre': '/admin/rankings',
};

export function Cockpit({ parts: P }: { parts: Parts }) {
  const st = P.useST();
  const navigate = useNavigate();
  const [ev, setEv] = useState<string | null>(null);
  const [cat, setCat] = useState('all');
  const [allAtt, setAllAtt] = useState(false);
  const [allDec, setAllDec] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [low, setLow] = useState<Low>('scorecard');

  const k = P.kpis();
  const b = P.brief(st);
  const att: any[] = P.attention();
  const pend: any[] = st.decisions.filter((d: any) => d.status === 'pending').sort((a: any, c: any) => a.urgency - c.urgency);
  const isDecision = (a: any) => a.decision && st.decisions.find((d: any) => d.id === a.decision)?.status === 'pending';
  const cats: [string, string][] = P.ATT_CATS;
  const count = (id: string) => (id === 'all' ? att.length : id === 'decisions' ? att.filter(isDecision).length : att.filter((a) => a.cat === id).length);
  const items = (cat === 'all' ? att : cat === 'decisions' ? att.filter(isDecision) : att.filter((a) => a.cat === cat)).slice().sort((a, c) => a.urgency - c.urgency);
  const shown = allAtt ? items : items.slice(0, 3);
  const hr = new Date().getHours();
  const greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';

  const SHORT: Record<string, string> = { enrolment: 'Enrolment vs target', financial: 'Operating surplus', collections: 'Fee collections', reputation: 'NIRF score · KU' };
  const kpis: Kpi[] = k.strategic.map((x: any) => ({
    label: SHORT[x.id] ?? x.label,
    icon: ({ enrolment: 'student', financial: 'wallet', collections: 'bank', reputation: 'trophy' } as const)[x.id as 'enrolment'] ?? 'chart',
    value: String(x.value),
    meta: x.change,
    metaTone: x.tone === 'success' ? 'success' : x.tone === 'danger' ? 'danger' : 'warning',
    onClick: () => setEv(x.metric),
  }));

  // Supporting indicators, and each strategic KPI by institution (her "Group performance" section)
  const support: Kpi[] = k.supporting.map((x: any) => ({ label: x.label, icon: 'chart', value: x.value, meta: `${x.change} · ${x.target}`, metaTone: x.good ? 'success' : 'danger', onClick: () => setEv(x.metric) }));
  const tasksLive: any[] = st.tasks.filter((x: any) => ['running', 'clarify', 'review', 'intervention'].includes(x.status));
  const ch: any[] = P.changes();

  const Scorecard = P.Scorecard as ComponentType<any>;
  const EvidenceDrawer = P.EvidenceDrawer as ComponentType<any>;

  return (
    <div className={`chx ${s.inner}`}>
      <div className={s.page}>
        <BriefHero
          label="KAI executive brief"
          text={`${greet}, Dr. Raghav. ${b.pending} decisions wait for you, ${b.urgent} this week.`}
          points={b.lines.slice(0, 2)}
          actions={[{ label: 'Delegate to KAI', to: '/admin/chair/tasks' }]}
          source={`${P.REPORT_DATE.label} · ${P.REPORT_DATE.term} · ${P.REPORT_DATE.asOf}. From the institution scorecard, finance ledger, fee module and decision log (demonstration data).`}
          tasks={b.focus.map((f: any, i: number) => ({ title: f.title, icon: FOCUS_ICON[i] ?? 'idea', action: { label: f.cta, to: f.to } }))}
        />

        <KpiCards items={kpis} label="Group performance" className={s.kpis} />

        <div className={s.cols}>
          <Card className={s.flush}>
            <div className={s.head}>
              <div>
                <h2 className="heading-sm">What requires your attention</h2>
                <p className="body-sm text-secondary">Prioritised by KAI · department-level exceptions stay with operational teams</p>
              </div>
            </div>
            <div className={s.chips}>
              <SelectField
                size="sm"
                label="Show"
                value={cat}
                onChange={(v) => (setCat(v), setAllAtt(false))}
                active={cat !== 'all'}
                options={[['all', 'All'] as [string, string], ...cats].map(([id, l]) => ({ value: id, label: `${l} (${count(id)})` }))}
              />
            </div>
            <ul className={s.attList}>
              {shown.map((a) => {
                const isOpen = open === a.id;
                return (
                  <li key={a.id} className={`${s.attItem} ${a.urgency <= 1 ? s.attU1 : a.urgency <= 2 ? s.attU2 : s.attU3}`}>
                    <button type="button" className={s.attHead} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : a.id)}>
                      <span className={s.rowMain}>
                        <span className="body-xs text-tertiary">{`${(Object.fromEntries(cats) as Record<string, string>)[a.cat] ?? 'Decision'} · ${a.inst === 'group' ? 'Group' : P.INSTM[a.inst]?.short ?? ''} · ${a.urgencyLabel}`}</span>
                        <span className="label-md">{a.title}</span>
                      </span>
                      <Icon name={isOpen ? 'chevron-up' : 'chevron-down'} size={16} />
                    </button>
                    {isOpen && (
                      <div className={s.attBody}>
                        <dl className={s.facts}>
                          {[
                            ['What happened', a.happened],
                            ['Why it matters', a.why],
                            ['Impact', a.impact],
                            ['KAI recommends', a.recommend],
                          ].map(([l, v]) => (
                            <div key={l}>
                              <dt className="body-xs text-tertiary">{l}</dt>
                              <dd className="body-sm">{v}</dd>
                            </div>
                          ))}
                        </dl>
                        <p className="body-xs text-secondary">Suggested owner: {a.owner}</p>
                        <span className={s.attActs}>
                          <Button size="sm" variant="primary" icon="arrow-right" onClick={() => navigate(a.decision && DEC_LINK[a.decision] ? DEC_LINK[a.decision] : a.link)}>
                            Open the evidence
                          </Button>
                          <Button size="sm" variant="secondary" icon="user" onClick={() => setToast(`Assigned to the Vice-Chancellor: ${a.title}`)}>
                            Assign to the Vice-Chancellor
                          </Button>
                        </span>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
            {items.length > 3 && (
              <button type="button" className={`label-sm ${s.more}`} onClick={() => setAllAtt((v) => !v)}>
                {allAtt ? 'Show fewer' : `Show all ${items.length}`}
                <Icon name={allAtt ? 'chevron-up' : 'chevron-down'} size={14} />
              </button>
            )}
          </Card>

          <Card className={s.flush}>
            <div className={s.head}>
              <div>
                <h2 className="heading-sm">Decisions waiting for you</h2>
                <p className="body-sm text-secondary">{`${pend.length} pending · ${pend.filter((d) => d.urgency <= 2).length} due this week · each opens where it is handled`}</p>
              </div>
            </div>
            <ul className={s.rows}>
              {(allDec ? pend : pend.slice(0, 3)).map((d) => (
                <li key={d.id}>
                  <Link to={DEC_LINK[d.id] ?? '/admin'} className={s.row}>
                    <span className={`${s.urg} ${d.urgency <= 1 ? s.u1 : d.urgency <= 2 ? s.u2 : s.u3}`} aria-hidden />
                    <span className={s.rowMain}>
                      <span className="label-md">{d.title}</span>
                      <span className="body-xs text-tertiary">{`${d.kind} · ${P.fmt.cr(d.amount)} · from ${String(d.from).split(',')[0]}`}</span>
                    </span>
                    <Badge tone={d.urgency <= 2 ? 'warning' : 'neutral'}>{d.deadline}</Badge>
                  </Link>
                </li>
              ))}
            </ul>
            {pend.length > 3 && (
              <button type="button" className={`label-sm ${s.more}`} onClick={() => setAllDec((v) => !v)}>
                {allDec ? 'Show fewer' : `Show all ${pend.length}`}
                <Icon name={allDec ? 'chevron-up' : 'chevron-down'} size={14} />
              </button>
            )}
          </Card>
        </div>

        <Card className={s.flush}>
          <div className={s.tabsHead}>
            <Tabs
              label="Institutions and outcomes"
              value={low}
              onChange={setLow}
              items={[
                { id: 'scorecard', label: 'Institution scorecard' },
                { id: 'insights', label: `KAI insights (${P.scoreInsights().length})` },
                { id: 'indicators', label: 'Group indicators' },
                { id: 'changes', label: 'Since 20 Nov' },
                { id: 'delegated', label: `Delegated to KAI (${tasksLive.length})` },
                { id: 'motion', label: `Decisions in motion (${st.initiatives.length})` },
                { id: 'past', label: 'Past decisions' },
              ]}
            />
          </div>
          <div className={s.panel}>
            {low === 'scorecard' && (
              <>
                <div className={`chx ${s.inner}`}>
                  <Scorecard level="inst" compact />
                </div>
                <p className={`body-xs text-tertiary ${s.foot}`}>
                  Against target · arrows show change on the same point last year · no composite score ·{' '}
                  <Link to="/admin/intel/academic" className={s.link}>
                    Compare institutions
                  </Link>
                </p>
              </>
            )}
            {low === 'insights' && (
              <>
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
              </>
            )}
            {low === 'indicators' && (
              <>
                <table className={`${tb.table} ${tb.dense}`} aria-label="Strategic indicators by institution">
                  <thead>
                    <tr>
                      <th>Indicator</th>
                      {k.strategic[0].contrib.map((c: any) => (
                        <th key={c.id}>{c.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {k.strategic.map((x: any) => (
                      <tr key={x.id}>
                        <td className="label-md">{x.id === 'reputation' ? 'NIRF score · NAAC grade' : (SHORT[x.id] ?? x.label)}</td>
                        {x.contrib.map((c: any) => (
                          <td key={c.id} className={c.good === null ? undefined : c.good ? 'text-success' : 'text-danger'}>
                            {c.label}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                <KpiCards items={support} label="Supporting indicators" className={s.kpis3} />
              </>
            )}
            {low === 'changes' && (
              <ul className={s.grid2}>
                {ch.map((c: any) => (
                  <li key={c.text} className={s.init}>
                    <span className={s.initTop}>
                      <span className="body-sm">{c.text}</span>
                      <Badge tone={c.bad ? 'danger' : 'success'}>{c.bad ? 'Worse' : 'Better'}</Badge>
                    </span>
                  </li>
                ))}
              </ul>
            )}
            {low === 'delegated' && (
              <>
                <ul className={s.rows}>
                  {tasksLive.slice(0, 5).map((x) => (
                    <li key={x.id}>
                      <Link to={`/admin/chair/tasks/${x.id}`} className={s.row}>
                        <span className={s.taskIcon}>
                          <Icon name={x.status === 'running' ? 'sparkles' : x.status === 'review' ? 'file' : x.status === 'clarify' ? 'message' : 'alert'} size={14} />
                        </span>
                        <span className={s.rowMain}>
                          <span className="label-md">{x.text}</span>
                          <span className="body-xs text-tertiary">{`${P.STATUS[x.status]} · ${x.agent}`}</span>
                        </span>
                        <Icon name="chevron-right" size={16} />
                      </Link>
                    </li>
                  ))}
                  {tasksLive.length === 0 && <li className="body-sm text-secondary">Nothing is running or waiting for you.</li>}
                </ul>
                <span className={s.attActs}>
                  <Button size="sm" variant="ai" onClick={() => navigate('/admin/chair/tasks')}>
                    Delegate to KAI
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => navigate('/admin/chair/tasks')}>
                    All agentic tasks
                  </Button>
                </span>
              </>
            )}
            {low === 'motion' && (
              <ul className={s.grid2}>
                {st.initiatives.slice(0, 6).map((i: any) => (
                  <li key={i.id} className={s.init}>
                    <span className={s.initTop}>
                      <span className="label-md">{i.title}</span>
                      <Badge tone={(i.tone as BadgeTone) ?? 'neutral'}>{i.status}</Badge>
                    </span>
                    <span className="body-xs text-tertiary">{`${i.owner} · ${i.from} · due ${i.due}`}</span>
                    <Progress value={i.progress} tone={i.tone === 'danger' ? 'danger' : i.tone === 'success' ? 'success' : 'neutral'} label={`${i.title} progress`} />
                    <span className="body-xs">{i.metric}</span>
                  </li>
                ))}
              </ul>
            )}
            {low === 'past' && (
              <ul className={s.grid2}>
                {P.PAST_DECISIONS.map((d: any) => (
                  <li key={d.title} className={s.init}>
                    <span className={s.initTop}>
                      <span className="label-md">{d.title}</span>
                      <Badge tone={d.tone as BadgeTone}>{d.status}</Badge>
                    </span>
                    <span className="body-xs text-secondary">{`Expected: ${d.expected}`}</span>
                    <span className="body-xs text-secondary">{`Observed: ${d.outcome}`}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>

        <p className={`body-xs text-tertiary ${s.foot}`}>
          Ken42 Group · 3 institutions · 4 campuses · {P.REPORT_DATE.term} · {P.REPORT_DATE.asOf} · Demonstration data
        </p>
      </div>
      <EvidenceDrawer metric={ev} onClose={() => setEv(null)} />
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}
