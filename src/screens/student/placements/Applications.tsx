import { useState } from 'react';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { EmptyState, Tabs } from '@/components/controls';
import t from '@/components/table.module.css';
import { appDrive, counts, stageShort, usePlacements } from './store';
import { Logo, TierBadge } from './parts';
import s from './placements.module.css';

type F = 'all' | 'process' | 'offers' | 'closed';

/** My applications: All / In process / Offers / Closed, one row per application, View opens the detail page. */
export function Applications() {
  const st = usePlacements();
  const c = counts(st);
  const [f, setF] = useState<F>('all');
  const rows = st.apps.filter((a) => f === 'all' || (f === 'process' && a.state === 'process') || (f === 'offers' && (a.state === 'offer' || a.state === 'accepted')) || (f === 'closed' && a.state === 'closed'));

  return (
    <section aria-labelledby="pl-apps" className={s.stack}>
      <div className={s.toolbar}>
        <div className={s.stack4}>
          <h2 id="pl-apps" className="heading-sm text-primary">
            My applications
          </h2>
          <p className="body-xs text-tertiary">
            {c.active} active · {c.inProcess} in process and {c.offersPending} {c.offersPending === 1 ? 'offer' : 'offers'} to answer · each application keeps a frozen copy of what you submitted
          </p>
        </div>
        <Tabs<F>
          label="Filter applications"
          value={f}
          onChange={setF}
          items={[
            { id: 'all', label: `All · ${c.all}` },
            { id: 'process', label: `In process · ${c.inProcess}` },
            { id: 'offers', label: `Offers · ${c.offerApps}` },
            { id: 'closed', label: `Closed · ${c.closed}` },
          ]}
        />
      </div>
      {rows.length === 0 ? (
        <EmptyState icon="briefcase" title="Nothing here yet" body="Applications move here as their status changes." />
      ) : (
        <div className={`${t.wrap} ${s.tableScroll}`}>
          <table className={t.table}>
            <thead>
              <tr>
                <th scope="col">Company and role</th>
                <th scope="col">Stage</th>
                <th scope="col">Status</th>
                <th scope="col">Submitted</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((a) => {
                const d = appDrive(a);
                return (
                  <tr key={a.id}>
                    <th scope="row" style={{ fontWeight: 'inherit' }}>
                      <span className={s.cellCo}>
                        <Logo text={d.logo} size="sm" />
                        <span className={s.stack4}>
                          <span className="label-md text-primary">{d.company}</span>
                          <span className="body-xs text-tertiary">
                            {d.role} · <TierBadge tier={d.tier} />
                          </span>
                        </span>
                      </span>
                    </th>
                    <td className="tabular">
                      {`${stageShort(d.process[a.at])} · ${a.at + 1} of ${d.process.length}`}
                    </td>
                    <td>
                      <Badge tone={a.withdraw ? 'warning' : a.tone}>{a.withdraw ? 'Withdrawal pending' : a.status}</Badge>
                    </td>
                    <td className="tabular">{a.submittedOn.replace(' 2026', '')}</td>
                    <td style={{ textAlign: 'right' }}>
                      <Button size="sm" to={`/student/placements/applications/${a.id}`} aria-label={`View application: ${d.company}`}>
                        View
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
