import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { StatStrip } from '@/components/composites';
import { DotStatus, InfoTip, PageHeader, Toast } from '@/components/controls';
import { Badge, IconButton } from '@/components/primitives';
import t from '@/components/table.module.css';
import { electivePicksSeed, electives } from '@/data/student/kenPages.sample';
import s from '@/screens/shared/kenPages.module.css';

const MAX_PICKS = 3;

/** Electives (Ken42 · Plan & Goals): rank up to three Semester 7 electives; seats, clashes and fit at a glance. Sample data. */
export function Electives() {
  const [picks, setPicks] = useState<string[]>(electivePicksSeed);
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const pickedCredits = picks.reduce((n, code) => n + (electives.find((e) => e.code === code)?.credits ?? 0), 0);

  const pick = (code: string, title: string) => {
    if (picks.length >= MAX_PICKS) return setToast(`You can pick ${MAX_PICKS}. Remove one first.`);
    setPicks((p) => [...p, code]);
    setToast(`${title} added as pick ${picks.length + 1}`);
  };
  const remove = (code: string) => setPicks((p) => p.filter((c) => c !== code));

  return (
    <div className={s.page}>
      <PageHeader
        title="Electives"
        actions={
          <Button icon="task" to="/student/enrolment">
            Course Enrolment
          </Button>
        }
      />
      <StatStrip
        label="Electives"
        variant="compact"
        stats={[
          { label: 'Picks', value: `${picks.length} of ${MAX_PICKS}` },
          { label: 'Elective credits', value: pickedCredits },
          { label: 'Semester 7 minimum', value: 18, meta: 'credits · limit 30' },
          { label: 'Picks lock', value: '5 Jan' },
        ]}
      />
      <div className={`${t.wrap} ${s.tableScroll}`}>
        <table className={t.table}>
          <thead>
            <tr>
              <th scope="col">Pick</th>
              <th scope="col">Elective</th>
              <th scope="col" className={s.right}>
                Credits
              </th>
              <th scope="col">Seats</th>
              <th scope="col">Timetable</th>
              <th scope="col">
                <span className="visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {electives.map((e) => {
              const rank = picks.indexOf(e.code);
              const full = e.seatsLeft === 0;
              return (
                <tr key={e.code}>
                  <td>{rank >= 0 ? <span className={s.rank}>{rank + 1}</span> : <span className={s.muted}>–</span>}</td>
                  <th scope="row" style={{ fontWeight: 'inherit' }}>
                    <span className={s.cellIcon}>
                      <span className={s.cell}>
                        <span className="label-md text-primary">{e.title}</span>
                        <span className="body-xs text-tertiary">
                          {e.code} · {e.kind}
                        </span>
                      </span>
                      <InfoTip label={`Why ${e.title} fits`} size={14}>
                        {e.fit.join(' · ')}
                      </InfoTip>
                    </span>
                  </th>
                  <td className={`tabular ${s.right}`}>{e.credits}</td>
                  <td className="tabular">{e.seats === null ? <span className={s.muted}>Not set</span> : full ? <Badge tone="warning">Full · waitlist</Badge> : `${e.seatsLeft} of ${e.seats}`}</td>
                  <td>{e.clash === 'none' ? <DotStatus tone="success">No clash</DotStatus> : <DotStatus tone="warning">Not published</DotStatus>}</td>
                  <td>
                    <div className={s.rowActions}>
                      {rank >= 0 ? (
                        <>
                          <Badge tone="info">Picked</Badge>
                          <IconButton icon="close" iconSize={16} aria-label={`Remove ${e.title}`} onClick={() => remove(e.code)} />
                        </>
                      ) : (
                        <Button size="sm" icon="plus" onClick={() => pick(e.code, e.title)}>
                          {full ? 'Waitlist' : 'Pick'}
                        </Button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </div>
  );
}
