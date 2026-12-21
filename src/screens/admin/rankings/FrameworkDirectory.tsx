import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { Dialog, Input, SegmentedControl, Switch, Toast } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { DataSource, EmptyState } from '@/components/dataTrust';
import { GOAL_OPTIONS } from '@/data/admin/rankingsPlan.sample';
import type { FwEntry, FwRegion, FwType } from '@/data/admin/rankings.sample';
import { useAdminRole } from '@/screens/admin/adminRole';
import { proposeTarget, useTargets, fmtTarget } from '@/screens/admin/targets/targetStore';
import { addCustom, directory, saveConfig, setActive, useRankingState, type FwConfig } from './rankingModel';
import { rk as s, timeNow } from './rkKit';

type Region = 'all' | FwRegion;
/** Roles that configure frameworks (requirements §C: SU, VC, DN, RS full; HOD keeps its existing tabs) */
export const CAN_CONFIGURE = ['super', 'vc', 'dean', 'research'];

/**
 * Rankings · Frameworks directory (Rubina R-4.5.8–15): every framework Ken42 could track, which are active, their
 * category, current position, target and cycle. Configure proposes a target (NIRF through the target chain: VC →
 * Chairman); Add custom framework adds one of the institution's own.
 */
export function FrameworkDirectory() {
  const role = useAdminRole();
  const st = useRankingState();
  const all = useMemo(() => directory(st), [st]);
  const [q, setQ] = useState('');
  const [region, setRegion] = useState<Region>('all');
  const [editing, setEditing] = useState<FwEntry | null>(null);
  const [adding, setAdding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const can = CAN_CONFIGURE.includes(role.key);
  const rows = all.filter((f) => (region === 'all' || f.region === region) && `${f.name} ${f.methodology} ${f.category} ${f.type}`.toLowerCase().includes(q.trim().toLowerCase()));
  const active = all.filter((f) => f.active).length;
  return (
    <Card>
      <div className={s.toolbar}>
        <div>
          <p className="caption-overline text-brand">Framework directory</p>
          <h2 className="heading-md">Frameworks</h2>
          <p className="body-sm text-secondary">
            {active} active of {all.length} · Indian and international
          </p>
        </div>
        {can && (
          <Button variant="primary" icon="plus" onClick={() => setAdding(true)}>
            Add custom framework
          </Button>
        )}
      </div>
      <div className={s.toolbar} style={{ margin: '12px 0' }}>
        <SegmentedControl<Region>
          label="Region"
          value={region}
          onChange={setRegion}
          items={[
            { id: 'all', label: 'All' },
            { id: 'Indian', label: 'Indian' },
            { id: 'International', label: 'International' },
            { id: 'Custom', label: 'Custom' },
          ]}
        />
        <Input icon="search" placeholder="Search frameworks" aria-label="Search frameworks" value={q} onChange={(e) => setQ(e.target.value)} width={260} />
      </div>
      {rows.length === 0 ? (
        <EmptyState title="No frameworks match" hint={region === 'Custom' ? 'Add one with Add custom framework.' : 'Try another search or region.'} />
      ) : (
        <div className={s.tableWrap}>
          <table className={s.table}>
            <thead>
              <tr>
                <th>Framework</th>
                <th>Region</th>
                <th>Type</th>
                <th>Category</th>
                <th>Current</th>
                <th>Target</th>
                <th>Cycle</th>
                <th>Active</th>
                <th aria-label="Configure" />
              </tr>
            </thead>
            <tbody>
              {rows.map((f) => {
                const c = st.config[f.slug];
                return (
                  <tr key={f.slug}>
                    <td>
                      <Link to={`/admin/rankings/fw/${f.slug}`} className={s.link}>
                        {f.name}
                      </Link>
                      <span className={s.sub}>{f.methodology}</span>
                    </td>
                    <td>{f.region}</td>
                    <td>
                      <Badge tone="info">{f.type}</Badge>
                    </td>
                    <td>{f.category}</td>
                    <td>{f.current}</td>
                    <td>
                      {c ? c.target : f.target} · {c ? c.targetYear : f.targetYear}
                      {c && <span className={s.sub}>{c.status === 'sent' ? 'Proposed · with the Chairman' : 'Proposed · with the Vice-Chancellor'}</span>}
                    </td>
                    <td>{f.cycle}</td>
                    <td>
                      <Switch checked={f.active} label={`Track ${f.name}`} disabled={!can} onChange={(on) => { setActive(f.slug, on, role.name); setToast(on ? `${f.name} is now tracked` : `${f.name} paused`); }} />
                    </td>
                    <td>
                      {can && (
                        <Button size="sm" variant="secondary" onClick={() => setEditing(f)}>
                          Configure
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <p style={{ marginTop: 12 }}>
        <DataSource source="Published framework results · Ranking and Accreditation workspace" updated={timeNow(st.recomputedAt)} />
      </p>
      {editing && <ConfigureDialog f={editing} onClose={() => setEditing(null)} onSaved={(m) => { setEditing(null); setToast(m); }} />}
      <AddDialog open={adding} onClose={() => setAdding(false)} onAdded={() => { setAdding(false); setToast('Framework added'); }} />
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </Card>
  );
}

function ConfigureDialog({ f, onClose, onSaved }: { f: FwEntry; onClose: () => void; onSaved: (msg: string) => void }) {
  const role = useAdminRole();
  const targets = useTargets();
  const st = useRankingState();
  const prev = st.config[f.slug];
  const nirf = f.slug === 'nirf';
  const [category, setCategory] = useState(prev?.category ?? f.category);
  const [target, setTarget] = useState(prev?.target ?? (nirf ? 'Top 10' : f.target));
  const [year, setYear] = useState(prev?.targetYear ?? f.targetYear);
  const [cycle, setCycle] = useState(prev?.cycle ?? f.cycle);
  const [peers, setPeers] = useState(prev?.peers ?? f.peers);
  const chain = targets.ranking;
  const save = () => {
    const toChair = role.key === 'vc' || role.key === 'super';
    const c: FwConfig = { category, target, targetYear: year, cycle, peers, status: toChair ? 'sent' : 'proposed', by: role.name, at: Date.now() };
    if (nirf && toChair) {
      const opt = GOAL_OPTIONS.find((o) => o.label === target) ?? GOAL_OPTIONS[1];
      proposeTarget('ranking', `${role.name}, ${role.title}`, opt.score, `${opt.label} NIRF ${category} by ${year} (Frameworks directory)`);
    }
    saveConfig(f.slug, c);
    onSaved(nirf && toChair ? 'Target sent to the Chairman for approval' : toChair ? 'Configuration saved; target proposed to the Chairman' : 'Configuration saved; target sent to the Vice-Chancellor');
  };
  return (
    <Dialog
      open
      onClose={onClose}
      title={`Configure ${f.name}`}
      description={f.methodology}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={save} disabled={!target.trim()}>
            Save
          </Button>
        </>
      }
    >
      <div className={s.form}>
        <label className={s.field}>
          <span className="label-sm">Category</span>
          <input value={category} onChange={(e) => setCategory(e.target.value)} />
        </label>
        <label className={s.field}>
          <span className="label-sm">Target</span>
          {nirf ? (
            <select value={target} onChange={(e) => setTarget(e.target.value)}>
              {GOAL_OPTIONS.map((o) => (
                <option key={o.id} value={o.label}>
                  {o.label} (score {o.score.toFixed(1)})
                </option>
              ))}
            </select>
          ) : (
            <input value={target} onChange={(e) => setTarget(e.target.value)} />
          )}
        </label>
        <label className={s.field}>
          <span className="label-sm">Target year</span>
          <input type="number" min={2027} max={2035} value={year} onChange={(e) => setYear(Number(e.target.value) || year)} />
        </label>
        <label className={s.field}>
          <span className="label-sm">Cycle</span>
          <input value={cycle} onChange={(e) => setCycle(e.target.value)} />
        </label>
        <label className={s.field}>
          <span className="label-sm">Peers to benchmark against</span>
          <input value={peers} onChange={(e) => setPeers(e.target.value)} />
        </label>
        {nirf && (
          <p className="body-xs text-tertiary">
            Approved NIRF target today: score {fmtTarget('ranking', chain.value)}
            {chain.status === 'withChairman' ? ` · ${fmtTarget('ranking', chain.proposed ?? chain.value)} with the Chairman` : ''}. The Vice-Chancellor proposes, the Chairman approves.
          </p>
        )}
      </div>
    </Dialog>
  );
}

function AddDialog({ open, onClose, onAdded }: { open: boolean; onClose: () => void; onAdded: () => void }) {
  const role = useAdminRole();
  const [name, setName] = useState('');
  const [region, setRegion] = useState<FwRegion>('International');
  const [type, setType] = useState<FwType>('Ranking');
  const [target, setTarget] = useState('');
  const [inds, setInds] = useState('');
  const add = () => {
    addCustom({ name: name.trim(), region, type, target: target.trim(), indicators: inds.split(/[\n,]/) }, role.name);
    setName('');
    setTarget('');
    setInds('');
    onAdded();
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Add custom framework"
      description="Track a framework of your own: a state ranking, a sector survey or an internal standard."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" onClick={add} disabled={!name.trim()}>
            Add framework
          </Button>
        </>
      }
    >
      <div className={s.form}>
        <label className={s.field}>
          <span className="label-sm">Name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. KSURF (Karnataka State Rankings)" />
        </label>
        <label className={s.field}>
          <span className="label-sm">Region</span>
          <select value={region} onChange={(e) => setRegion(e.target.value as FwRegion)}>
            <option>Indian</option>
            <option>International</option>
            <option>Custom</option>
          </select>
        </label>
        <label className={s.field}>
          <span className="label-sm">Type</span>
          <select value={type} onChange={(e) => setType(e.target.value as FwType)}>
            <option>Ranking</option>
            <option>Accreditation</option>
          </select>
        </label>
        <label className={s.field}>
          <span className="label-sm">Target</span>
          <input value={target} onChange={(e) => setTarget(e.target.value)} placeholder="e.g. Top 20 in the state" />
        </label>
        <label className={s.field}>
          <span className="label-sm">Indicators (optional, comma-separated)</span>
          <input aria-label="Indicators" value={inds} onChange={(e) => setInds(e.target.value)} placeholder="e.g. Industry-funded projects, Start-ups incubated" />
        </label>
      </div>
    </Dialog>
  );
}
