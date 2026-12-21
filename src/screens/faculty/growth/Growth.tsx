import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { Badge, Progress } from '@/components/primitives';
import { Card, CardHeader, StatStrip } from '@/components/composites';
import { PageHeader, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';
import { CAS, growthRows, missingItems } from '@/data/growth.sample';
import { removePriority, useTodayStore, userOf } from '@/screens/shared/today/store';
import { FAC_USER } from '@/screens/faculty/home/today/facultyToday';
import s from './growth.module.css';

const LAUNCHER = { context: 'Professional growth', suggestions: ['How many API points do I still need?', 'Which FDPs count for CAS?'] as [string, string] };

/**
 * Faculty · Professional growth: the CAS self-appraisal, filled from what Vedhra already knows (teaching hours,
 * results, mentoring, papers, talks, FDPs). The faculty member checks the numbers, adds what's missing and submits
 * to IQAC. The one KAI entry is the header chat (fill the draft, collect proof, plan the gap, write the cover note).
 */
export function Growth() {
  useKaiLauncher(LAUNCHER);
  const [done, setDone] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const total = growthRows.reduce((n, r) => n + r.points, 0);
  const left = missingItems.filter((m) => !done[m.id]);
  const goals = userOf(useTodayStore(), FAC_USER).priorities;

  return (
    <div className={s.page}>
      <PageHeader overline={`Professional growth · ${CAS.cycle} · ${CAS.stage}`} title="My priorities" subtitle="Your appraisal, filled from what Vedhra already knows. Check the numbers, add what’s missing, then submit. Goals you add from Ask Vedhra on Today are listed below." actions={<KaiTaskButton task="growth" />} />

      <StatStrip
        label="Appraisal at a glance"
        variant="compact"
        stats={[
          { label: 'API points so far', value: `${total} of ${CAS.needed}`, meta: `${CAS.needed - total} to go for stage 2` },
          { label: 'Evidence ready', value: `${growthRows.filter((r) => r.status === 'ready').length} of ${growthRows.length}`, meta: 'sections fully backed' },
          { label: 'Missing items', value: String(left.length), meta: left.length ? 'before you submit' : 'all in', tone: left.length ? 'warning' : 'success' },
          { label: 'Submit by', value: CAS.due.replace(' 2026', ''), meta: `to ${CAS.to}` },
        ]}
      />

      <div className={s.columns}>
        <Card aria-labelledby="gr-score">
          <CardHeader id="gr-score" title="Your score by area" />
          <p className="body-xs text-secondary">Each number links to the Vedhra record it came from. A guide for your appraisal, not the official calculation.</p>
          <ul className={s.rows}>
            {growthRows.map((r) => (
              <li key={r.id} className={s.row}>
                <span className={s.rowText}>
                  <span className="label-md text-primary">{r.area}</span>
                  <span className="body-xs text-secondary">{r.from}</span>
                  {r.note && <span className={`body-xs ${r.status === 'missing' ? 'text-danger' : 'text-warning'}`}>{r.note}</span>}
                </span>
                <span className={s.score}>
                  <span className="label-md text-primary tabular">
                    {r.points} / {r.max}
                  </span>
                  <Progress value={(r.points / r.max) * 100} label={`${r.area}: ${r.points} of ${r.max}`} tone={r.status === 'ready' ? 'success' : 'warning'} />
                </span>
                <Badge tone={r.status === 'ready' ? 'success' : r.status === 'check' ? 'warning' : 'danger'}>{r.status === 'ready' ? 'Ready' : r.status === 'check' ? 'Check' : 'Missing'}</Badge>
              </li>
            ))}
            <li className={`${s.row} ${s.total}`}>
              <span className="label-md text-primary">Total</span>
              <span className="label-md text-primary tabular">
                {total} of {CAS.needed} points needed
              </span>
            </li>
          </ul>
        </Card>

        <Card aria-labelledby="gr-missing">
          <CardHeader id="gr-missing" title={`Before you submit · ${left.length}`} />
          {left.length === 0 ? (
            <p className="body-sm text-secondary">Everything is in. Submit when you’re ready.</p>
          ) : (
            <ul className={s.rows}>
              {left.map((m) => (
                <li key={m.id} className={s.row}>
                  <span className={s.rowText}>
                    <span className="label-md text-primary">{m.title}</span>
                    <span className="body-xs text-secondary">{m.why}</span>
                  </span>
                  <Button
                    size="sm"
                    onClick={() => {
                      setDone((d) => ({ ...d, [m.id]: true }));
                      setToast({ msg: `${m.action}: done · ${m.title}`, undo: () => setDone((d) => ({ ...d, [m.id]: false })) });
                    }}
                  >
                    {m.action}
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <p className="body-xs text-tertiary">Submitted to {CAS.to} by {CAS.due}. Nothing is sent until you sign.</p>
        </Card>
      </div>
      <Card aria-labelledby="gr-goals">
        <CardHeader id="gr-goals" title={`My goals from Today · ${goals.length}`} link={{ label: 'Open Today', to: '/' }} />
        {goals.length === 0 ? (
          <p className="body-sm text-secondary">Ask Vedhra on the Today tab of Home, then choose “Add to my goals” to keep an analysis here.</p>
        ) : (
          <ul className={s.rows}>
            {goals.map((g) => (
              <li key={g.id} className={s.row}>
                <span className={s.rowText}>
                  <span className="label-md text-primary">{g.title}</span>
                  <span className="body-xs text-secondary">Added {new Date(g.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })} from Ask Vedhra</span>
                </span>
                <Button size="sm" onClick={() => (removePriority(FAC_USER, g.id), setToast({ msg: `Removed “${g.title}” from your goals` }))}>
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {toast && <Toast tone="success" message={toast.msg} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}
