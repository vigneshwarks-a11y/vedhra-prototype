import { useEffect, useState, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Badge, IconButton } from '@/components/primitives';
import { Card, CardHeader } from '@/components/composites';
import { Chip, Input, KaiWorking, SelectField, Switch } from '@/components/controls';
import { KpiCards } from '@/components/KpiCards';
import { ACTIONS, BY_OPTIONS, GOAL_OPTIONS, LIMIT_OPTIONS, PARAM_ORDER, PEER_OPTIONS, PEOPLE, priorityWord, rankBand, scoreForRank, type Goal, type LimitId } from '@/data/admin/rankingsPlan.sample';
import { NIRF_PARAMS } from '@/data/admin/rankings.sample';
import type { NirfPlan } from './nirfPlanState';
import { f1 } from './parts';
import s from './nirf.module.css';
import { DateField } from '@/components/DateField';

export const FLOW_STEPS = ['Set goal', 'Recommended path', 'Confirm and assign'];
export const fmtMoney = (lakh: number) => (lakh >= 100 ? `₹${(lakh / 100).toFixed(lakh % 100 === 0 ? 0 : 2)} crore` : lakh === 0 ? '₹0' : `₹${Number.isInteger(lakh) ? lakh : lakh.toFixed(1)} lakh`);
export const fmtDate = (iso: string) => new Date(`${iso}T00:00`).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

function Turn({ q, children }: { q: string; children?: ReactNode }) {
  return (
    <div className={s.turn}>
      <span className={`${s.tile} ${s.tileAi}`}>
        <Icon name="sparkles" size={16} />
      </span>
      <div className={s.turnBody}>
        <p className={s.q}>{q}</p>
        {children}
      </div>
    </div>
  );
}
const Ans = ({ children }: { children: ReactNode }) => <p className={s.ans}>{children}</p>;

/** Step 1: an inline KAI conversation. Asks one question at a time, then builds the path. */
export function GoalChat({ today, onGenerate }: { today: number; onGenerate: (g: Goal) => void }) {
  const [step, setStep] = useState(0);
  const [target, setTarget] = useState<{ label: string; score: number } | null>(null);
  const [by, setBy] = useState('');
  const [limits, setLimits] = useState<LimitId[]>([]);
  const [limitsNote, setLimitsNote] = useState('');
  const [peer, setPeer] = useState<{ gain: number; label: string } | null>(null);
  const [typed, setTyped] = useState('');
  const [working, setWorking] = useState<number | null>(null);
  const WORK = ['Reading your answers', 'Checking each parameter against peers', 'Choosing actions within your limits', 'Building the path'];

  useEffect(() => {
    if (working === null) return;
    const t = setTimeout(() => {
      if (working < WORK.length) setWorking(working + 1);
      else onGenerate({ label: target!.label, score: target!.score, by, limits, limitsNote: limitsNote || undefined, peerGain: peer!.gain });
    }, 450);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [working]);

  const next = () => {
    setTyped('');
    setStep((x) => x + 1);
  };
  const limitLabel = limits.length || limitsNote ? [...LIMIT_OPTIONS.filter((l) => limits.includes(l.id)).map((l) => l.label), ...(limitsNote ? [limitsNote] : [])].join(', ') : 'No limits';
  const submitTyped = (kind: 'target' | 'by' | 'limits' | 'peer') => {
    const v = typed.trim();
    if (!v) return;
    if (kind === 'target') {
      const rank = parseInt(v.replace(/\D/g, ''), 10);
      if (!rank || rank < 10 || rank > 200) return;
      setTarget({ label: `Top ${rank}`, score: Math.round(scoreForRank(rank) * 10) / 10 });
    } else if (kind === 'by') setBy(v);
    else if (kind === 'limits') {
      setLimitsNote(v);
      setTyped('');
      return;
    } else {
      const g = parseFloat(v.replace(/[^0-9.]/g, ''));
      if (Number.isNaN(g) || g > 3) return;
      setPeer({ gain: g, label: `Peers gain +${g.toFixed(1)}` });
    }
    next();
  };
  const typeIn = (kind: 'target' | 'by' | 'limits' | 'peer', hint: string) => (
    <div className={s.typeRow}>
      <Input aria-label={hint} placeholder={hint} value={typed} onChange={(e) => setTyped(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && submitTyped(kind)} />
      <IconButton icon="send" appearance="secondary" aria-label="Send" iconSize={16} onClick={() => submitTyped(kind)} />
    </div>
  );

  return (
    <Card className={s.chat}>
      <Turn q="Which rank do you want to reach?">
        {step === 0 ? (
          <>
            <div className={s.opts}>
              {GOAL_OPTIONS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  className={s.opt}
                  onClick={() => {
                    setTarget({ label: g.label, score: g.score });
                    next();
                  }}
                >
                  <span className={s.optTop}>
                    <span className="label-md">{g.label}</span>
                    {g.tag && <Badge tone={g.tag === 'KAI pick' ? 'ai' : 'warning'}>{g.tag}</Badge>}
                  </span>
                  <span className="body-sm text-secondary">
                    Needs {f1(g.score)} · +{f1(g.score - today)}
                  </span>
                </button>
              ))}
            </div>
            {typeIn('target', 'Or type a rank, for example 85')}
          </>
        ) : (
          <Ans>
            {target!.label} · score needed {f1(target!.score)} (+{f1(target!.score - today)})
          </Ans>
        )}
      </Turn>

      {step >= 1 && (
        <Turn q="By when?">
          {step === 1 ? (
            <>
              <div className={s.opts}>
                {BY_OPTIONS.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    className={s.opt}
                    onClick={() => {
                      setBy(b.label);
                      next();
                    }}
                  >
                    <span className="label-md">{b.label}</span>
                    <span className="body-sm text-secondary">{b.meta}</span>
                  </button>
                ))}
              </div>
              {typeIn('by', 'Or type a date, for example Dec 2027')}
            </>
          ) : (
            <Ans>{by}</Ans>
          )}
        </Turn>
      )}

      {step >= 2 && (
        <Turn q="Anything KAI must keep within?">
          {step === 2 ? (
            <>
              <div className={s.chips} role="group" aria-label="Limits">
                {LIMIT_OPTIONS.map((l) => (
                  <Chip key={l.id} selected={limits.includes(l.id)} onClick={() => setLimits((x) => (x.includes(l.id) ? x.filter((y) => y !== l.id) : [...x, l.id]))}>
                    {l.label}
                  </Chip>
                ))}
              </div>
              {typeIn('limits', 'Or type your own limit and press Enter')}
              {limitsNote && <p className="body-sm text-secondary">Added: {limitsNote}</p>}
              <div className={s.actions}>
                <Button size="sm" onClick={next}>
                  {limits.length || limitsNote ? 'Done' : 'No limits'}
                </Button>
              </div>
            </>
          ) : (
            <Ans>{limitLabel}</Ans>
          )}
        </Turn>
      )}

      {step >= 3 && (
        <Turn q="How much will peer institutions improve by then?">
          {step === 3 ? (
            <>
              <div className={s.opts}>
                {PEER_OPTIONS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className={s.opt}
                    onClick={() => {
                      setPeer({ gain: p.gain, label: p.label });
                      next();
                    }}
                  >
                    <span className={s.optTop}>
                      <span className="label-md">{p.label}</span>
                      {'tag' in p && p.tag && <Badge tone="ai">{p.tag}</Badge>}
                    </span>
                    <span className="body-sm text-secondary">{p.meta}</span>
                  </button>
                ))}
              </div>
              {typeIn('peer', 'Or type a number, for example 0.8')}
            </>
          ) : (
            <Ans>{peer!.label}</Ans>
          )}
        </Turn>
      )}

      {step >= 4 && (
        <Turn q="Here is what I will plan for. Generate the path?">
          <dl className={`body-sm ${s.sumList}`}>
            <dt>Goal</dt>
            <dd>
              {target!.label} · score {f1(target!.score)} (+{f1(target!.score - today)} from today)
            </dd>
            <dt>By</dt>
            <dd>{by}</dd>
            <dt>Limits</dt>
            <dd>{limitLabel}</dd>
            <dt>Peers</dt>
            <dd>{peer!.label}</dd>
          </dl>
          {working === null ? (
            <div className={s.actions}>
              <Button variant="ai" onClick={() => setWorking(0)}>
                Generate recommended path
              </Button>
              <button
                type="button"
                className={`label-md ${s.link}`}
                onClick={() => {
                  setStep(0);
                  setTarget(null);
                  setBy('');
                  setLimits([]);
                  setLimitsNote('');
                  setPeer(null);
                }}
              >
                Start again
              </button>
            </div>
          ) : (
            <KaiWorking steps={WORK} current={working} />
          )}
        </Turn>
      )}
    </Card>
  );
}

/** Step 2: per-parameter cards with the actions KAI proposes. */
export function PathStep({ plan, today, paramToday, next }: { plan: NirfPlan; today: number; paramToday: (key: string) => number; next: () => void }) {
  const goal = plan.goal!;
  const inc = ACTIONS.filter((a) => plan.included[a.id]);
  const gainBy = (p: string) => inc.filter((a) => a.param === p).reduce((t, a) => t + a.gain, 0);
  const total = plan.gainIncluded;
  const score = today + total;
  const band = rankBand(score, goal.peerGain);
  const cost = inc.reduce((t, a) => t + a.cost, 0);
  const fee = inc.reduce((t, a) => t + a.fee, 0);
  const short = goal.score - score;
  const [open, setOpen] = useState<Record<string, boolean>>(() => Object.fromEntries(PARAM_ORDER.map((p) => [p, true])));

  return (
    <div className={s.stack}>
      <KpiCards
        className={s.kpi4}
        label="What the path gives"
        items={[
          {
            label: 'Score if every action lands',
            icon: 'target',
            value: f1(score),
            meta: short > 0.05 ? `${f1(short)} short of ${f1(goal.score)}` : `Goal ${f1(goal.score)} reached`,
            metaTone: short > 0.05 ? 'warning' : 'success',
          },
          { label: 'Rank that score would give', icon: 'trophy', value: band.label, meta: `Goal ${goal.label}` },
          { label: 'Investment needed', icon: 'wallet', value: fmtMoney(cost), meta: `${inc.length} actions` },
          { label: 'Extra fee income', icon: 'trend-up', value: fee ? fmtMoney(fee) : '₹0', meta: fee ? 'A year, from more students' : 'No new seats in this path' },
        ]}
      />
      {PARAM_ORDER.map((pk) => {
        const p = NIRF_PARAMS.find((x) => x.key === pk)!;
        const g = gainBy(pk);
        const cur = paramToday(pk);
        const isOpen = open[pk];
        return (
          <div key={pk} className={s.pCard}>
            <button type="button" className={s.pHead} aria-expanded={isOpen} onClick={() => setOpen((x) => ({ ...x, [pk]: !x[pk] }))}>
              <span className={s.pName}>
                <span className="label-md">{p.name}</span>
                <span className="body-xs text-tertiary">Weight {p.weight}</span>
              </span>
              <span className={s.pMeta}>
                <span className={`body-sm ${s.arrowTxt}`}>
                  {f1(cur)} <Icon name="arrow-right" size={14} /> <b>{f1(cur + g)}</b>
                </span>
                <Badge tone={g > 0 ? 'ai' : 'neutral'}>+{f1(g)}</Badge>
                <span className="body-sm" style={{ minWidth: 168 }}>
                  {priorityWord(total ? g / total : 0)}
                </span>
                <span className={`${s.chev} ${isOpen ? s.chevOpen : ''}`}>
                  <Icon name="chevron-down" size={16} />
                </span>
              </span>
            </button>
            {isOpen && (
              <div className={s.tableWrap}>
                <table className={s.table}>
                  <thead>
                    <tr>
                      <th>Include</th>
                      <th>Action</th>
                      <th className={s.num}>Gain</th>
                      <th className={s.num}>Cost</th>
                      <th>Timeline</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ACTIONS.filter((a) => a.param === pk).map((a) => (
                      <tr key={a.id} className={plan.included[a.id] ? '' : s.off}>
                        <td style={{ width: 80 }}>
                          <Switch checked={!!plan.included[a.id]} onChange={() => plan.toggle(a.id)} label={`Include: ${a.title}`} />
                        </td>
                        <td>
                          <span className={s.nameCell}>
                            <span className="label-md">{a.title}</span>
                            <span className="body-sm text-secondary">{a.change}</span>
                          </span>
                        </td>
                        <td className={s.num}>+{f1(a.gain)}</td>
                        <td className={s.num}>{a.cost ? fmtMoney(a.cost) : 'No cost'}</td>
                        <td>{a.timeline}</td>
                      </tr>
                    ))}
                    {ACTIONS.every((a) => a.param !== pk) && (
                      <tr>
                        <td colSpan={5} className="text-tertiary">
                          No action needed
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}
      <div className={s.actions}>
        <Button variant="primary" disabled={!inc.length} onClick={next}>
          Continue to assign
        </Button>
        <InfoTip label="About the path">KAI picks the actions that add the most score for the least money, within your limits, and adds a 0.3 margin. Switch any action off and the figures above update.</InfoTip>
      </div>
    </div>
  );
}

/** Step 3: owner and due date per action, then approve. */
export function AssignStep({ plan, approve }: { plan: NirfPlan; approve: () => void }) {
  const rows = ACTIONS.filter((a) => plan.included[a.id]).sort((a, b) => PARAM_ORDER.indexOf(a.param) - PARAM_ORDER.indexOf(b.param));
  return (
    <div className={s.stack}>
      <Card>
        <CardHeader
          title={
            <>
              Confirm and assign <InfoTip label="About owners">KAI suggests the person who already owns the records behind each field. Change anyone you like. They get the action once you approve.</InfoTip>
            </>
          }
        />
        <div className={s.cardBody}>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th>Parameter</th>
                  <th>Action</th>
                  <th>Target</th>
                  <th>Owner</th>
                  <th>Due date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((a, i) => {
                  const a2 = plan.assign[a.id] ?? { owner: a.owner, due: a.due };
                  const under = !!plan.acts[a.id];
                  return (
                    <tr key={a.id}>
                      <td>{i === 0 || rows[i - 1].param !== a.param ? <Badge>{a.param}</Badge> : ''}</td>
                      <td>
                        <span className="label-md">{a.title}</span>
                      </td>
                      <td>{a.change}</td>
                      <td>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <SelectField
                            className={s.sel}
                            size="sm"
                            label={`Owner for ${a.title}`}
                            value={a2.owner}
                            onChange={(v) => plan.setOwner(a.id, v)}
                            options={PEOPLE.map((p) => ({ value: p.id, label: `${p.name}${p.id === a.owner ? ' · KAI suggests' : ''}` }))}
                          />
                          {a2.owner === a.owner && (
                            <InfoTip label="Why this owner" size={14}>
                              {a.ownerWhy}
                            </InfoTip>
                          )}
                        </span>
                      </td>
                      <td>
                        <DateField label={`Due date for ${a.title}`} value={a2.due} onChange={(due) => plan.setDue(a.id, due)} />
                      </td>
                      <td>{under ? <Badge tone="info">Already under way</Badge> : <Badge>Not started</Badge>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </Card>
      <div className={s.actions}>
        <Button variant="primary" onClick={approve} disabled={!rows.length}>
          Approve and start
        </Button>
        <span className="body-sm text-secondary">{rows.length} actions</span>
      </div>
    </div>
  );
}
