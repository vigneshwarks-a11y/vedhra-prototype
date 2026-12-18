import { useCallback, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Card } from '@/components/composites';
import { Dialog, InfoTip, Input, Tabs, Toast } from '@/components/controls';
import { Badge, Progress } from '@/components/primitives';
import { useAdminRole } from '@/screens/admin/adminRole';
import { dueLabel, metricProgress, originChip, shortName, useAssignments, whereLabel, type Assignment } from '@/screens/admin/assign/assignStore';
import { FRAMEWORKS, type Framework } from '@/screens/admin/agents/rankingFw';
import { useAccreditation } from '@/screens/admin/rankings/accreditationStore';
import { NIRF_NOW } from '@/screens/admin/rankings/nirfNow';
import { evidenceMeta, evidenceOf, gainSoFar, ownerOf, ownerRole, programmeOf, requestEvidence, requestable } from './rankingJourney';
import s from './ranking.module.css';

type FwId = 'NIRF' | 'NAAC' | 'NBA' | 'QS' | 'THE';
const FW_IDS: FwId[] = ['NIRF', 'NAAC', 'NBA', 'QS', 'THE'];

/**
 * Ranking and Accreditation · complete (VC row of the overall flow): the approved programme the VC is accountable for
 * (predicted score against target, evidence owners and where each stands), and every framework — NIRF, NAAC, NBA, QS
 * and THE — with its methodology, gaps, initiatives and owners. "Request evidence" sends the Rankings action plan rows
 * to their owners as actions in the shared work model.
 */
export function RankingFrameworksTab() {
  const [fw, setFw] = useState<FwId>('NIRF');
  return (
    <div className={s.page}>
      <ProgrammeCard />
      <Tabs<FwId> label="Framework" value={fw} onChange={setFw} items={FW_IDS.map((id) => ({ id, label: id }))} />
      <FrameworkView f={FRAMEWORKS[fw]} />
    </div>
  );
}

/** The approved programme: predicted score, owners, and the one action (Request evidence) */
export function ProgrammeCard({ compact }: { compact?: boolean }) {
  const st = useAssignments();
  const role = useAdminRole();
  const prog = programmeOf(undefined, st);
  const ev = evidenceOf(prog?.id, st).filter((e) => !prog || e.parentId === prog.id);
  const [asking, setAsking] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const close = useCallback(() => setToast(null), []);
  const canAsk = ['vc', 'super', 'dean'].includes(role.key);
  const p = prog ? metricProgress(prog) ?? 0 : 0;
  return (
    <Card>
      <div className={s.spread}>
        <div className={s.stack} style={{ gap: 2 }}>
          <h2 className="heading-sm">Ranking programme</h2>
          <span className="body-sm text-secondary">Predicted score and evidence owners</span>
        </div>
        {canAsk && (
          <Button size="sm" variant="primary" icon="send" onClick={() => setAsking(true)}>
            Request evidence
          </Button>
        )}
      </div>
      {prog?.metric ? (
        <div className={s.stack}>
          <div className={s.spread}>
            <div className={s.stack} style={{ gap: 4 }}>
              <span className="body-xs text-tertiary">{originChip(prog, st)} · accountable: {shortName(prog.holder)}</span>
              <span className={s.big}>
                <span className="numeric-xl tabular text-primary">{prog.metric.current}</span>
                <span className="body-sm text-secondary">
                  {prog.metric.label} · target {prog.metric.target} · from {prog.metric.baseline} today ({NIRF_NOW.rank})
                </span>
              </span>
            </div>
            <Badge tone={p >= 1 ? 'success' : p >= 0.5 ? 'info' : 'warning'}>{p >= 1 ? 'Delivered' : p > 0 ? `${Math.round(p * 100)}% of the way` : 'Started'}</Badge>
          </div>
          <Progress value={p * 100} tone={p >= 0.5 ? 'success' : 'warning'} label="Programme progress" />
          <p className={`body-sm text-secondary ${s.row}`}>
            Evidence so far: about +{gainSoFar(ev)} on the NIRF score
            <InfoTip label="About this estimate">KAI estimate. The Chairman sees this programme in his cockpit under Decisions in motion.</InfoTip>
          </p>
        </div>
      ) : (
        <p className={`body-sm text-secondary ${s.row}`}>
          No ranking strategy approved yet.
          <InfoTip label="How it starts">The Chairman approves it in Agentic Tasks; it then comes to the Vice-Chancellor as an objective with the predicted score. You can still request evidence now.</InfoTip>
        </p>
      )}
      {!compact && <EvidenceList items={ev} />}
      {compact && ev.length > 0 && <p className="body-sm">{ev.filter((e) => e.status === 'done').length} of {ev.length} evidence owners have delivered.</p>}
      <RequestDialog
        open={asking}
        onClose={() => setAsking(false)}
        onSent={(names) => {
          setAsking(false);
          setToast(`Sent to ${names.join(', ')}. It is in their Tasks and on their Home.`);
        }}
      />
      {toast && <Toast message={toast} tone="success" onClose={close} />}
    </Card>
  );
}

export function EvidenceList({ items, flush }: { items: Assignment[]; flush?: boolean }) {
  const st = useAssignments();
  if (!items.length) return <p className="body-sm text-tertiary">No evidence requested yet. Request evidence sends each action plan row to its owner.</p>;
  return (
    <div className={flush ? s.tableWrap0 : s.tableWrap}>
      <table className={s.table} aria-label="Evidence owners">
        <thead>
          <tr>
            <th>Evidence</th>
            <th>Owner</th>
            <th>From</th>
            <th>Due</th>
            <th>Progress</th>
            <th>Status</th>
            <th aria-label="Open" />
          </tr>
        </thead>
        <tbody>
          {items.map((e) => {
            const p = metricProgress(e) ?? 0;
            return (
              <tr key={e.id}>
                <td>
                  <span className={s.clip} title={e.title}>
                    {e.title}
                  </span>
                  <span className={`body-xs text-tertiary ${s.clip}`}>{e.metric ? `${e.metric.label}: ${e.metric.current} of ${e.metric.target}` : e.area}</span>
                </td>
                <td className={s.nowrap}>{ownerOf(e) ?? shortName(e.holder)}</td>
                <td className={`text-secondary ${s.nowrap}`}>{originChip(e, st)}</td>
                <td className={s.nowrap}>{dueLabel(e.due)}</td>
                <td className={s.prog}>
                  <Progress value={p * 100} tone={p >= 1 ? 'success' : 'neutral'} label={`${e.title} progress`} />
                </td>
                <td>
                  <Badge tone={e.status === 'done' || p >= 1 ? 'success' : 'info'}>{e.status === 'done' ? 'Done' : p >= 1 ? 'Delivered' : /^With /.test(whereLabel(e, st)) ? 'Sent' : whereLabel(e, st)}</Badge>
                </td>
                <td className={s.num}>
                  <Link className={s.link} to={`/admin/assigned/${e.id}`}>
                    Open
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function RequestDialog({ open, onClose, onSent }: { open: boolean; onClose: () => void; onSent: (names: string[]) => void }) {
  const { actions } = useAccreditation();
  const st = useAssignments();
  const role = useAdminRole();
  const rows = requestable(actions);
  const isOpen = (taskId?: string) => !!taskId && st[taskId]?.status === 'open';
  const [picked, setPicked] = useState<string[] | null>(null);
  const [note, setNote] = useState('');
  const sel = picked ?? rows.filter((a) => !isOpen(a.taskId)).map((a) => a.id);
  const toggle = (id: string) => setPicked(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  return (
    <Dialog
      open={open}
      onClose={onClose}
      width={680}
      title="Request evidence from the owners"
      description="Each owner gets an action in Tasks with a due date and a measure."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            icon="send"
            disabled={!sel.length}
            onClick={() => {
              const names = requestEvidence(rows.filter((a) => sel.includes(a.id)), role.key, note);
              setPicked(null);
              setNote('');
              onSent([...new Set(names)]);
            }}
          >
            Send {sel.length} {sel.length === 1 ? 'request' : 'requests'}
          </Button>
        </>
      }
    >
      <div className={s.stack}>
        {rows.length === 0 && <p className="body-sm text-tertiary">Every action in the plan is done.</p>}
        {rows.map((a) => {
          const o = ownerRole(a.owner)!;
          const m = evidenceMeta(a);
          const sent = isOpen(a.taskId);
          return (
            <label key={a.id} className={s.pick}>
              <Checkbox aria-label={a.title} checked={sel.includes(a.id)} disabled={sent} onChange={() => toggle(a.id)} />
              <span>
                <span className="label-md">{a.title}</span>
                <span className="body-xs text-tertiary" style={{ display: 'block' }}>
                  {a.fw} · {a.area} · {o.label} · due {a.due} · {m.metric.label} {m.metric.baseline} → {m.metric.target}
                </span>
              </span>
              {sent ? <Badge tone="info">Already sent</Badge> : m.gain ? <Badge tone="ai">+{m.gain} est.</Badge> : <span />}
            </label>
          );
        })}
        <label className={s.field}>
          <span className="label-sm">Note to the owners (optional)</span>
          <Input aria-label="Note to the owners" placeholder="e.g. The NIRF data window closes on 15 Jan" value={note} onChange={(e) => setNote(e.target.value)} />
        </label>
      </div>
    </Dialog>
  );
}

/** One framework: methodology, criteria and gaps, missing evidence, initiatives with owners, progress — one card, tabs inside */
type FwTab = 'gaps' | 'inits' | 'progress';
export function FrameworkView({ f }: { f: Framework }) {
  const st = useAssignments();
  const { actions } = useAccreditation();
  const [tab, setTab] = useState<FwTab>('gaps');
  const gaps = [...f.params].sort((a, b) => (b.target - b.today) / b.max - (a.target - a.today) / a.max);
  const evid = evidenceOf(undefined, st).filter((e) => (e.data as { framework?: string } | undefined)?.framework === f.id);
  const plan = actions.filter((a) => a.fw === f.id);
  return (
    <Card className={s.flush}>
      <div className={s.fwHead}>
        <div className={s.stack} style={{ gap: 4 }}>
          <span className={`heading-sm ${s.row}`}>
            {f.full}
            <InfoTip label="Methodology">{f.method}</InfoTip>
          </span>
          <span className="body-sm text-secondary">
            Today {f.id === 'NIRF' ? NIRF_NOW.label : f.today} · goal {f.goal} · {f.deadline}
          </span>
          <span className="body-xs text-tertiary">
            Evidence {f.readiness[0]} of {f.readiness[1]} · largest gaps: {gaps.slice(0, 2).map((g) => g.name.toLowerCase()).join(' and ')}
          </span>
        </div>
        {f.sample ? <Badge tone="warning">Sample data</Badge> : <Badge tone="ai">KAI estimate</Badge>}
      </div>
      <div className={s.tabsHead}>
        <Tabs<FwTab>
          label={`${f.id} sections`}
          value={tab}
          onChange={setTab}
          items={[
            { id: 'gaps', label: 'Criteria and gaps', count: f.params.length },
            { id: 'inits', label: 'Initiatives', count: f.inits.length },
            { id: 'progress', label: 'Progress', count: evid.length || undefined },
          ]}
        />
      </div>
      {tab === 'gaps' && (
        <div className={s.tableWrap0}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Criterion</th>
                <th className={s.num}>Weight</th>
                <th className={s.num}>Today</th>
                <th className={s.num}>Target</th>
                <th className={s.num}>Peer avg</th>
                <th className={s.num}>Gap</th>
                <th>Missing evidence</th>
              </tr>
            </thead>
            <tbody>
              {f.params.map((p) => (
                <tr key={p.id}>
                  <td>
                    <span className={s.clip} title={p.name}>
                      {p.id} · {p.name}
                    </span>
                  </td>
                  <td className={s.num}>{p.weight}</td>
                  <td className={s.num}>{p.today}</td>
                  <td className={s.num}>{p.target}</td>
                  <td className={s.num}>{p.peer}</td>
                  <td className={s.num}>{Math.max(0, Math.round((p.target - p.today) * 100) / 100)}</td>
                  <td className="text-secondary">{p.evidence || (f.id === 'NIRF' ? NIRF_EVIDENCE[p.id] ?? '' : '')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {tab === 'inits' && (
        <div className={s.tableWrap0}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Initiative</th>
                <th>Term</th>
                <th>Criterion</th>
                <th className={s.num}>Investment</th>
                <th className={s.num}>Est. gain</th>
                <th>Owner</th>
              </tr>
            </thead>
            <tbody>
              {f.inits.map((i) => (
                <tr key={i.name}>
                  <td>{i.name}</td>
                  <td>{i.term}</td>
                  <td>{i.param}</td>
                  <td className={s.num}>₹{i.cost.toFixed(2)} Cr</td>
                  <td className={s.num}>+{i.gain}</td>
                  <td>{i.owner}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {tab === 'progress' && evid.length > 0 && <EvidenceList items={evid} flush />}
      {tab === 'progress' && !evid.length && (
        <div className={s.pad}>
          {plan.length ? (
            <p className="body-sm text-secondary">{`${plan.length} actions in the ${f.id} plan, none sent yet. Use Request evidence above.`}</p>
          ) : (
            <p className="body-sm text-secondary">{`No ${f.id} actions yet. Ask KAI for a ${f.id} strategy in Agentic Tasks.`}</p>
          )}
        </div>
      )}
    </Card>
  );
}
const NIRF_EVIDENCE: Record<string, string> = {
  TLR: 'PhD faculty data for 2 programmes; student count 2,265 against 2,198 in AISHE',
  RPC: '38 Scopus papers not linked to author IDs',
  GO: 'Median salary missing on 61 offers',
  OI: 'Sustainability and accessibility proof',
  PR: 'Alumni and employer survey',
};
