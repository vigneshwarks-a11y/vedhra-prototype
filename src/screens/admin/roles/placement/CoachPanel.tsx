import { Button } from '@/components/Button';
import { Card, CardHeader } from '@/components/composites';
import t from '@/components/table.module.css';
import type { Assignment } from '@/screens/admin/assign/assignStore';
import { PLAN_STEPS, gapOf, logCoaching, programmeById, readinessOf, studentById, usePlacement } from '@/data/shared/placement';
import { ReadinessChip, useToast } from './parts';
import s from './placement.module.css';

export const isPlacementTask = (a: Assignment) => a.data?.kind === 'placement-coach' || a.data?.kind === 'placement-plan';

/**
 * On a placement coaching task (Tasks): the mentor sees each student's readiness and logs a coaching session, which
 * lifts that part of the student's readiness for the Placement Head. On the student's plan it shows the steps.
 */
export function PlacementCoachPanel({ a }: { a: Assignment }) {
  const st = usePlacement();
  const [toast, show] = useToast();
  if (a.data?.kind === 'placement-plan')
    return (
      <Card aria-labelledby="pc-plan" className={s.section}>
        <CardHeader id="pc-plan" title="Placement prep plan" />
        <p className="body-sm text-secondary">{`${st.planDone.length} of ${PLAN_STEPS.length} steps done. The student ticks them in the student portal, under Placements → Readiness.`}</p>
      </Card>
    );
  const ids = (a.data?.students as string[]) ?? [];
  const xs = ids.map((id) => studentById(id, st)!).filter(Boolean);
  const log = (id: string, what: 'mock' | 'resume' | 'aptitude', name: string) => {
    logCoaching(id, what);
    show(`Session logged for ${name}. Readiness now ${readinessOf(studentById(id)!)}; the Placement Head sees it.`);
  };
  return (
    <Card aria-labelledby="pc-coach" className={s.section}>
      <CardHeader id="pc-coach" title="Students to coach" action={<span className="body-sm text-secondary">{`${xs.filter((x) => (st.coached[x.id]?.sessions ?? 0) > 0).length} of ${xs.length} coached`}</span>} />
      <div className={t.wrap} style={{ overflowX: 'auto' }}>
        <table className={`${t.table} ${t.dense}`}>
          <thead>
            <tr>
              <th>Student</th>
              <th>Readiness</th>
              <th>KAI suggests</th>
              <th>Sessions</th>
              <th aria-label="Log a session" />
            </tr>
          </thead>
          <tbody>
            {xs.map((x) => {
              const g = gapOf(x);
              const what = /résumé/.test(g) ? 'resume' : /aptitude/.test(g) ? 'aptitude' : 'mock';
              return (
                <tr key={x.id}>
                  <td>
                    <span className="label-md">{x.name}</span>
                    <span className="body-xs text-tertiary">{` · ${programmeById(x.programme).short} · mentor ${x.mentor}`}</span>
                  </td>
                  <td>
                    <ReadinessChip r={readinessOf(x)} />
                  </td>
                  <td>{g}</td>
                  <td>{st.coached[x.id]?.sessions ?? 0}</td>
                  <td>
                    <Button size="sm" onClick={() => log(x.id, what, x.name)} disabled={a.status === 'done'}>
                      {what === 'resume' ? 'Log résumé session' : what === 'aptitude' ? 'Log aptitude session' : 'Log mock interview'}
                    </Button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {toast}
    </Card>
  );
}
