import { useState } from 'react';
import { Button } from '@/components/Button';
import { Card, CardHeader } from '@/components/composites';
import { BackLink, DotStatus, InfoTip } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { KpiCards } from '@/components/KpiCards';
import { OWNERS, metricById, type NaacMetric as Metric, type StepStatus } from '@/data/admin/naacPlan.sample';
import { NAAC_CRITERIA } from '@/data/admin/rankings.sample';
import { goalCgpaOf, goalLabelOf } from './naacCalc';
import { naacActions, useNaac } from './naacStore';
import { f2 } from './parts';
import n from './naac.module.css';

const STATUS: Record<StepStatus, { tone: 'danger' | 'warning' | 'success' | 'info' | 'neutral'; label: string }> = {
  notstarted: { tone: 'neutral', label: 'Not started' },
  progress: { tone: 'info', label: 'In progress' },
  review: { tone: 'warning', label: 'Update to review' },
  overdue: { tone: 'danger', label: 'Overdue' },
  accepted: { tone: 'success', label: 'Accepted' },
  asked: { tone: 'warning', label: 'More asked for' },
};

/** Full page: the action plan for one NAAC metric (?tab=naac&metric=3.3.1). */
export function NaacMetricPage({ id, notify }: { id: string; notify: (m: string) => void }) {
  const st = useNaac();
  const m = metricById(id);
  const [open, setOpen] = useState<string | null>(null);
  if (!m)
    return (
      <div className={n.mPage}>
        <BackLink to="?tab=naac">NAAC accreditation</BackLink>
        <p className="body-md">No plan for metric {id} yet.</p>
      </div>
    );
  const crit = NAAC_CRITERIA.find((c) => c.n === m.criterion)!;
  const inPlanSteps = m.steps.filter((s) => st.steps[`${m.id}|${s.id}`]?.inPlan);
  const review = inPlanSteps.filter((s) => st.steps[`${m.id}|${s.id}`].status === 'review').length;
  const late = inPlanSteps.filter((s) => st.steps[`${m.id}|${s.id}`].status === 'overdue').length;
  const goalName = st.goalSet ? `${goalLabelOf(st.grade)} · ${f2(goalCgpaOf(st.grade)!)}` : null;

  return (
    <div className={n.mPage}>
      <BackLink to="?tab=naac">NAAC accreditation</BackLink>
      <div className={n.mHead}>
        <h2 className="heading-lg" style={{ margin: 0 }}>
          {m.id} · {m.name}
        </h2>
        <span className={`${n.tag} ${m.kind === 'quantitative' ? n.tagEv : n.tagJudge}`}>{m.kind === 'quantitative' ? 'Quantitative' : 'Qualitative'}</span>
        <span className="body-sm text-secondary">
          Criterion {crit.n} · {crit.name}
        </span>
      </div>

      <KpiCards
        className={n.kpi4}
        label="Metric figures"
        items={[
          { label: 'Last cycle', icon: 'clock', value: m.prev },
          { label: 'Current answer', icon: 'chart', value: m.current },
          { label: 'Target', icon: 'target', value: m.target },
          { label: 'Responsible', icon: 'user', value: OWNERS[m.owner] },
        ]}
      />

      <div className={n.goalStrip}>
        <span className={`${n.tile} ${n.tileAi}`}>
          <Icon name="target" size={16} />
        </span>
        <span className="label-md">{goalName ? `Goal ${goalName}` : 'No goal set'}</span>
        <span className="body-sm text-secondary">
          If every step lands, about +{m.gain} marks
          <InfoTip label="About the marks">A KAI estimate of the marks this metric adds to the 1,000. Only approved answers with accepted evidence count.</InfoTip>
        </span>
        <span className="grow" />
        {review > 0 && <DotStatus tone="warning">{review} to review</DotStatus>}
        {late > 0 && <DotStatus tone="danger">{late} overdue</DotStatus>}
        <DotStatus tone="neutral">
          {inPlanSteps.length} of {m.steps.length} in plan
        </DotStatus>
      </div>

      <Card aria-label="What KAI sees">
        <CardHeader title="What KAI sees" />
        <ul className={n.sees}>
          {m.why.map((w, i) => (
            <li key={i} className="body-md">
              <span className={n.dot} />
              <span>
                <b>{w.lead}</b>
                {w.rest}
              </span>
            </li>
          ))}
        </ul>
      </Card>

      <Card aria-label="Steps">
        <CardHeader
          title={
            <>
              Steps <InfoTip label="About steps">Evidence steps make the answer countable. Improve steps change the number. Owners report progress here; you accept it or ask for more.</InfoTip>
            </>
          }
        />
        <div style={{ margin: '0 calc(var(--layout-card-padding) * -1) calc(var(--layout-card-padding) * -1)', overflowX: 'auto' }}>
          <table className={n.t}>
            <thead>
              <tr>
                <th>Step</th>
                <th>Expected change</th>
                <th>Cost</th>
                <th>Timeline</th>
                <th>Owner</th>
                <th>Progress</th>
                <th aria-label="Row actions" />
              </tr>
            </thead>
            <tbody>
              {m.steps.map((s) => {
                const key = `${m.id}|${s.id}`;
                const ss = st.steps[key];
                const isOpen = open === key;
                return <StepRows key={key} s={s} k={key} ss={ss} isOpen={isOpen} toggle={() => setOpen(isOpen ? null : key)} notify={notify} />;
              })}
            </tbody>
          </table>
        </div>
      </Card>

      <Card aria-label="The numbers behind it">
        <CardHeader title="The numbers behind it" />
        <div className={n.dataChips} style={{ margin: '0 calc(var(--layout-card-padding) * -1) calc(var(--layout-card-padding) * -1)' }}>
          {m.data.map(([k, v]) => (
            <span key={k} className={n.dataChip}>
              <span className="body-sm text-secondary">{k}</span>
              <span className="numeric-sm label-md">{v}</span>
            </span>
          ))}
        </div>
      </Card>
    </div>
  );
}

function StepRows({
  s,
  k,
  ss,
  isOpen,
  toggle,
  notify,
}: {
  s: Metric['steps'][number];
  k: string;
  ss?: { inPlan: boolean; status: StepStatus; update?: { by: string; when: string; note: string }; reminded?: boolean };
  isOpen: boolean;
  toggle: () => void;
  notify: (x: string) => void;
}) {
  const inPlan = !!ss?.inPlan;
  const stat = ss ? STATUS[ss.status] : null;
  return (
    <>
      <tr>
        <td>
          <span className={n.cellCol}>
            <span>
              <span className={`${n.tag} ${s.type === 'Evidence' ? n.tagEv : n.tagImp}`}>{s.type}</span>
            </span>
            <span className="label-md">{s.title}</span>
          </span>
        </td>
        <td>{s.effect}</td>
        <td className={n.n}>{s.cost}</td>
        <td>{s.when}</td>
        <td>{OWNERS[s.owner]}</td>
        <td>
          {inPlan && stat ? (
            <DotStatus tone={stat.tone}>{stat.label}</DotStatus>
          ) : (
            <Button
              size="sm"
              icon="plus"
              onClick={() => {
                naacActions.addStep(k);
                notify(`Added to the plan. ${OWNERS[s.owner]} can now report progress.`);
              }}
            >
              Add to plan
            </Button>
          )}
        </td>
        <td>
          <span className={n.acts}>
            <button type="button" className={n.iconBtn} aria-label={isOpen ? 'Hide details' : 'Show details'} aria-expanded={isOpen} onClick={toggle}>
              <Icon name="eye" size={16} />
            </button>
          </span>
        </td>
      </tr>
      {isOpen && (
        <tr className={n.expand}>
          <td colSpan={7}>
            <div className={n.exp}>
              <div className={n.expCol}>
                <span className="label-sm text-secondary">Why</span>
                <span className="body-md">{s.how}</span>
              </div>
              <div className={n.expCol}>
                <span className="label-sm text-secondary">Latest update from the owner</span>
                {ss?.update ? (
                  <>
                    <span className="body-md">{ss.update.note}</span>
                    <span className="body-xs text-tertiary">
                      {OWNERS[ss.update.by]} · {ss.update.when}
                    </span>
                  </>
                ) : (
                  <span className="body-md text-secondary">{inPlan ? 'No update yet.' : 'Not in the plan yet.'}</span>
                )}
                {inPlan && (
                  <div className={n.expActs}>
                    {ss?.status === 'review' && (
                      <>
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => {
                            naacActions.setStatus(k, 'accepted');
                            notify('Update accepted.');
                          }}
                        >
                          Accept update
                        </Button>
                        <Button
                          size="sm"
                          onClick={() => {
                            naacActions.setStatus(k, 'asked');
                            notify(`Asked ${OWNERS[s.owner]} for more.`);
                          }}
                        >
                          Ask for more
                        </Button>
                      </>
                    )}
                    {(ss?.status === 'overdue' || ss?.status === 'progress' || ss?.status === 'asked' || ss?.status === 'notstarted') && (
                      <Button
                        size="sm"
                        icon="mail"
                        disabled={ss?.reminded}
                        onClick={() => {
                          naacActions.remind(k);
                          notify(`Reminder sent to ${OWNERS[s.owner]}.`);
                        }}
                      >
                        {ss?.reminded ? 'Reminder sent' : 'Remind'}
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
