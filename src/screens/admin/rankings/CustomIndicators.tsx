import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { Toast } from '@/components/controls';
import { EmptyState } from '@/components/dataTrust';
import { Badge } from '@/components/primitives';
import { useAdminRole } from '@/screens/admin/adminRole';
import { addIndicator, customIndicators, removeIndicator, updateIndicator, useRankingState } from './rankingModel';
import { CAN_CONFIGURE } from './FrameworkDirectory';
import { rk as s, timeNow } from './rkKit';

type Draft = { name: string; weight: string; current: string; target: string; owner: string };
const EMPTY: Draft = { name: '', weight: '', current: '', target: '', owner: '' };

/**
 * Indicators of a custom framework: the institution defines them (name, weight, current, target, owner). Each one is
 * in global search the moment it is saved and opens here with its row highlighted (`?ind=`). Stored in this browser
 * with the framework (cross-device: backend dependency).
 */
export function CustomIndicators({ slug, name }: { slug: string; name: string }) {
  const st = useRankingState();
  const role = useAdminRole();
  const can = CAN_CONFIGURE.includes(role.key);
  const list = customIndicators(slug, st);
  const [params] = useSearchParams();
  const focus = params.get('ind');
  const [d, setD] = useState<Draft>({ ...EMPTY, owner: role.name });
  const [editing, setEditing] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (focus) setTimeout(() => document.getElementById(`ind-${focus}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 80);
  }, [focus]);
  const total = list.reduce((n, i) => n + (i.weight || 0), 0);
  const save = () => {
    const x = { name: d.name.trim(), weight: Math.max(0, Number(d.weight) || 0), current: d.current.trim() || 'Not measured', target: d.target.trim() || 'Not set', owner: d.owner.trim() || role.name };
    if (editing) {
      updateIndicator(slug, editing, x, role.name);
      setToast(`Indicator “${x.name}” updated`);
    } else {
      addIndicator(slug, x, role.name);
      setToast(`Indicator “${x.name}” added · it is now in search`);
    }
    setD({ ...EMPTY, owner: role.name });
    setEditing(null);
  };
  const edit = (id: string) => {
    const i = list.find((x) => x.id === id)!;
    setEditing(id);
    setD({ name: i.name, weight: String(i.weight), current: i.current, target: i.target, owner: i.owner });
  };
  return (
    <Card>
      <div className={s.toolbar}>
        <div>
          <h2 className="heading-sm">{name} indicators</h2>
          <p className="body-sm text-secondary">
            {list.length} {list.length === 1 ? 'indicator' : 'indicators'} · weights total {total}%{total !== 100 && list.length ? ' (should total 100%)' : ''}
          </p>
        </div>
      </div>
      {list.length === 0 ? (
        <EmptyState title="No indicators yet" hint={can ? 'Add the indicators this framework measures. Each one is searchable as soon as it is saved.' : 'The Vice-Chancellor, a Dean or the Dean of Research adds the indicators.'} />
      ) : (
        <div className={s.tableWrap} style={{ margin: '12px 0 0' }}>
          <table className={s.table} aria-label={`${name} indicators`}>
            <thead>
              <tr>
                <th>Indicator</th>
                <th className={s.num}>Weight</th>
                <th>Current</th>
                <th>Target</th>
                <th>Owner</th>
                <th>Last change</th>
                {can && <th />}
              </tr>
            </thead>
            <tbody>
              {list.map((i) => (
                <tr key={i.id} id={`ind-${i.id}`} aria-current={focus === i.id || undefined} style={focus === i.id ? { background: 'var(--bg-brand-subtle, var(--bg-subtle))', outline: '2px solid var(--brand-600)' } : undefined}>
                  <td className="label-sm">
                    {i.name} {focus === i.id && <Badge tone="info">From search</Badge>}
                  </td>
                  <td className={s.num}>{i.weight}%</td>
                  <td>{i.current}</td>
                  <td>{i.target}</td>
                  <td className="body-sm">{i.owner}</td>
                  <td className="body-xs text-tertiary">
                    {i.by} · {timeNow(i.at)}
                  </td>
                  {can && (
                    <td className={s.nowrap}>
                      <button type="button" className={s.link} onClick={() => edit(i.id)}>
                        Edit
                      </button>{' '}
                      ·{' '}
                      <button type="button" className={s.link} onClick={() => (removeIndicator(slug, i.id, role.name), setToast(`Indicator “${i.name}” removed`))}>
                        Remove
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {can && (
        <div className={s.form} style={{ marginTop: 16 }} aria-label={editing ? 'Edit indicator' : 'Add indicator'} role="group">
          <p className="label-md">{editing ? 'Edit indicator' : 'Add indicator'}</p>
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 0.7fr 1fr 1fr 1.4fr', gap: 12 }}>
            <label className={s.field}>
              <span className="label-sm">Name</span>
              <input aria-label="Indicator name" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} placeholder="e.g. Industry-funded projects" />
            </label>
            <label className={s.field}>
              <span className="label-sm">Weight %</span>
              <input aria-label="Weight" type="number" min={0} max={100} value={d.weight} onChange={(e) => setD({ ...d, weight: e.target.value })} />
            </label>
            <label className={s.field}>
              <span className="label-sm">Current</span>
              <input aria-label="Current value" value={d.current} onChange={(e) => setD({ ...d, current: e.target.value })} placeholder="e.g. 12" />
            </label>
            <label className={s.field}>
              <span className="label-sm">Target</span>
              <input aria-label="Target value" value={d.target} onChange={(e) => setD({ ...d, target: e.target.value })} placeholder="e.g. 20 by 2028" />
            </label>
            <label className={s.field}>
              <span className="label-sm">Owner</span>
              <input aria-label="Owner" value={d.owner} onChange={(e) => setD({ ...d, owner: e.target.value })} />
            </label>
          </div>
          <div style={{ display: 'flex', gap: 8, alignSelf: 'flex-start' }}>
            <Button variant="primary" onClick={save} disabled={!d.name.trim()}>
              {editing ? 'Save indicator' : 'Add indicator'}
            </Button>
            {editing && <Button onClick={() => (setEditing(null), setD({ ...EMPTY, owner: role.name }))}>Cancel</Button>}
          </div>
        </div>
      )}
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </Card>
  );
}
