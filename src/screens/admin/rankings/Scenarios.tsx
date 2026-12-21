import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { BackLink, Dialog, Input, PageHeader, SegmentedControl, Toast } from '@/components/controls';
import { DataSource, EmptyState } from '@/components/dataTrust';
import type { SchoolId } from '@/data/admin/facultyCapacity.sample';
import { useAdminRole } from '@/screens/admin/adminRole';
import { CAP_SCHOOLS, FACULTY_COST_CR, NORMS, NO_LEVERS, fmtLakh, fmtRatio, presets, project, schoolCapacity, type Levers } from '@/store/capacityModel';
import { useIndicators, verifiedIds } from '@/store/indicators';
import { deleteScenario, saveScenario, useScenarios, type SavedScenario } from '@/store/scenarios';
import { useIntakeProposal } from './Capacity';
import { AnalysisCard, ContextLine, DetailTabs, Kpis, Panel, rk as s, timeNow } from './rkKit';

const SHORT: Record<SchoolId, string> = { comp: 'Computing', eng: 'Engineering', mgmt: 'Management', law: 'Law' };
/** Requirements §C: SU, VC, DN, HD full; FI and AD read and use (no rankings module today); EX, PL, RS, CI N/A */
const NA_ROLES = ['research', 'exams', 'placement', 'cio'];

/**
 * Scenario analysis (/admin/rankings/scenarios, Rubina R-4.7): what would it take to reach the NBA full-marks ratio?
 * Pending records confirmed, vacancies filled, new appointments and next year's intake; the resulting ratio, faculty
 * still needed, annual cost; a preset comparison; and named scenarios saved per user. Nothing here changes
 * operational data.
 */
export default function Scenarios() {
  const role = useAdminRole();
  const [sp, setSp] = useSearchParams();
  const ist = useIndicators();
  const raw = sp.get('school') as SchoolId | null;
  const lockDept = role.id === 'dept';
  const [school, setSchool] = useState<SchoolId>(lockDept ? 'comp' : raw && CAP_SCHOOLS.includes(raw) ? raw : 'comp');
  const base = schoolCapacity(school, verifiedIds(ist));
  const intakeProposal = useIntakeProposal();
  const [lv, setLv] = useState<Levers>(() => ({ ...NO_LEVERS, intake: Number(sp.get('intake')) || 0 }));
  const [name, setName] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [del, setDel] = useState<SavedScenario | null>(null);
  const saved = useScenarios(role.key);
  if (NA_ROLES.includes(role.key))
    return (
      <div className={s.page}>
        <BackLink to="/admin/rankings">Ranking and Accreditation</BackLink>
        <Card>
          <EmptyState title="Scenario analysis is a staffing decision" hint="The Vice-Chancellor, the Dean and the HOD model faculty and intake scenarios. You can follow faculty capacity from its connected analysis page." />
        </Card>
      </div>
    );
  const r = project(base, lv);
  const baseR = project(base, NO_LEVERS);
  const rows = presets(base, intakeProposal);
  const set = (k: keyof Levers, v: number) => setLv((x) => ({ ...x, [k]: v }));
  const who = `${role.name}, ${role.title}`;
  const pickSchool = (id: SchoolId) => {
    setSchool(id);
    setLv(NO_LEVERS);
  };
  return (
    <div className={s.page}>
      <BackLink to={`/admin/rankings/capacity?school=${school}`}>Faculty capacity</BackLink>
      <PageHeader overline={`Scenario analysis · ${base.name}`} title="What would it take?" kaiLine={false} icon={false} />
      <ContextLine period="AY 2027–28 projection" scope={base.name} benchmark={`NBA full marks ${NORMS.target}:1`} />
      {!lockDept && <SegmentedControl<SchoolId> label="School" value={school} onChange={pickSchool} items={CAP_SCHOOLS.map((id) => ({ id, label: SHORT[id] }))} />}
      <Kpis
        label="Baseline"
        items={[
          { label: 'Ratio today', icon: 'users', value: fmtRatio(baseR.ratio), meta: `NBA full marks ${NORMS.target}:1`, metaTone: baseR.above ? 'danger' : 'success' },
          { label: 'Students', icon: 'student', value: base.students.toLocaleString('en-IN'), meta: base.name },
          { label: 'Eligible faculty', icon: 'user', value: String(base.eligible), meta: `${base.onRoll} on roll` },
          { label: 'Pending verification', icon: 'clock', value: String(base.pending), meta: 'Free to confirm' },
          { label: 'Vacant posts', icon: 'briefcase', value: String(base.vacant), meta: 'Sanctioned' },
        ]}
      />
      <AnalysisCard
        lines={[
          <>
            Projected ratio <b>{fmtRatio(r.ratio)}</b> vs NBA <b>{NORMS.target}:1</b> — {r.still ? <><b>{r.still}</b> more faculty needed.</> : 'within target.'}
          </>,
          <>
            Scenario cost <b>{fmtLakh(r.costL)}</b> for {r.paid} paid appointment{r.paid === 1 ? '' : 's'}; {Math.min(lv.verified, base.pending)} verification{lv.verified === 1 ? ' is' : 's are'} free.
          </>,
          <>
            Intake change {lv.intake >= 0 ? '+' : ''}
            {lv.intake} students → <b>{r.students.toLocaleString('en-IN')}</b> total.
          </>,
        ]}
        actions={[
          { title: `Confirm the remaining ${Math.max(0, base.pending - lv.verified)} pending records first — zero cost`, owner: 'Dean of Academics, HOD', tag: 'Free ratio gain', onClick: () => set('verified', base.pending) },
          { title: r.still ? `Add ${r.still} appointments or reduce intake to reach ${NORMS.target}:1` : `Hold ${NORMS.target}:1 as intake grows`, owner: 'Dean of Academics', tag: 'NBA compliance', onClick: () => set('appointments', Math.max(0, lv.appointments + r.still)) },
          { title: 'Ask for the cheapest path to compliance', ask: `What is the cheapest path for ${base.name} to reach a ${NORMS.target}:1 student–faculty ratio by 2027–28?` },
        ]}
      />
      <div className={s.grid2}>
        <Card>
          <div className={s.sliders}>
            <Lever label="Pending records confirmed" hint={`of ${base.pending} awaiting`} value={lv.verified} max={base.pending} onChange={(v) => set('verified', v)} />
            <Lever label="Vacancies filled" hint={`of ${base.vacant} sanctioned`} value={lv.vacancies} max={base.vacant} onChange={(v) => set('vacancies', v)} />
            <Lever label="New appointments" hint="beyond sanctioned posts" value={lv.appointments} max={40} onChange={(v) => set('appointments', v)} />
            <Lever label="Next-year intake change" hint="students vs current" value={lv.intake} min={-300} max={300} step={10} onChange={(v) => set('intake', v)} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 12 }}>
            <Button size="sm" icon="refresh" onClick={() => setLv(NO_LEVERS)}>
              Reset
            </Button>
          </div>
        </Card>
        <div className={s.page} style={{ gap: 12 }}>
          <Card>
            <p className="caption-overline text-tertiary">Resulting ratio</p>
            <p className={s.big}>
              <span className={`${s.bigNum} ${r.above ? s.bigNumBad : ''}`}>{r.ratio.toFixed(1)}</span>
              <span className="heading-md text-tertiary">:1</span>
            </p>
            <p className="body-sm text-secondary">
              Baseline {fmtRatio(baseR.ratio)} · {r.above ? `above ${NORMS.target}:1` : `within ${NORMS.target}:1`}
            </p>
          </Card>
          <div className={s.grid2} style={{ gap: 12 }}>
            {[
              ['Students', r.students.toLocaleString('en-IN'), ''],
              ['Eligible faculty', String(r.faculty), ''],
              [`Still required for ${NORMS.target}:1`, String(r.still), r.still ? s.bad : s.up],
              ['Annual cost', fmtLakh(r.costL), ''],
            ].map(([k, v, c]) => (
              <Card key={k} className={s.mini}>
                <span className="caption-overline text-tertiary">{k}</span>
                <span className={`numeric-lg tabular ${c}`}>{v}</span>
              </Card>
            ))}
          </div>
          <div className={s.saveRow}>
            <Input aria-label="Name this scenario" placeholder="Name this scenario" value={name} onChange={(e) => setName(e.target.value)} />
            <Button
              variant="primary"
              icon="bookmark"
              disabled={!name.trim()}
              onClick={() => {
                saveScenario(role.key, who, name.trim(), school, lv);
                setName('');
                setToast('Scenario saved');
                setSp((x) => { const n = new URLSearchParams(x); n.set('view', 'saved'); return n; }, { replace: true });
              }}
            >
              Save
            </Button>
          </div>
        </div>
      </div>
      <DetailTabs
        label="Scenario details"
        tabs={[
          { id: 'presets', label: 'Preset comparison', content: (
            <>
          <Panel title="Preset comparison" sub={`Cost at ₹${(FACULTY_COST_CR * 100).toFixed(0)} lakh per appointment a year · Apply loads the levers`}>
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th>Scenario</th>
                    <th className={s.num}>Students</th>
                    <th className={s.num}>Faculty</th>
                    <th className={s.num}>Ratio</th>
                    <th className={s.num}>Annual cost</th>
                    <th>Impact</th>
                    <th aria-label="Apply" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => {
                    const x = project(base, p.levers);
                    return (
                      <tr key={p.name}>
                        <td>
                          <b>{p.name}</b>
                        </td>
                        <td className={s.num}>{x.students.toLocaleString('en-IN')}</td>
                        <td className={s.num}>{x.faculty}</td>
                        <td className={`${s.num} ${x.above ? s.bad : ''}`}>{fmtRatio(x.ratio)}</td>
                        <td className={s.num}>{fmtLakh(x.costL)}</td>
                        <td className="body-xs text-secondary">{p.impact}</td>
                        <td>
                          <button type="button" className={s.link} onClick={() => setLv(p.levers)}>
                            Apply
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Panel>
            </>
          ) },
          { id: 'saved', label: 'Saved scenarios', count: saved.length, content: (
            <>
          <Panel title="Saved scenarios" sub="Only you see these. Loading or deleting one does not change any faculty or admissions record.">
            {saved.length === 0 ? (
              <EmptyState title="No saved scenarios" hint="Set the levers, name the scenario and press Save." />
            ) : (
              <div className={s.tableWrap}>
                <table className={s.table}>
                  <thead>
                    <tr>
                      <th>Name</th>
                      <th className={s.num}>Verified</th>
                      <th className={s.num}>Vacancies</th>
                      <th className={s.num}>New</th>
                      <th className={s.num}>Intake</th>
                      <th className={s.num}>Ratio</th>
                      <th className={s.num}>Cost</th>
                      <th aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {saved.map((x) => (
                      <tr key={x.id}>
                        <td>
                          <b>{x.name}</b>
                          <span className={s.sub}>
                            {SHORT[x.school]} · {new Date(x.at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                        </td>
                        <td className={s.num}>+{x.levers.verified}</td>
                        <td className={s.num}>+{x.levers.vacancies}</td>
                        <td className={s.num}>+{x.levers.appointments}</td>
                        <td className={s.num}>{`${x.levers.intake >= 0 ? '+' : ''}${x.levers.intake}`}</td>
                        <td className={s.num}>{fmtRatio(x.ratio)}</td>
                        <td className={s.num}>{fmtLakh(x.costL)}</td>
                        <td className={s.nowrap}>
                          <Button
                            size="sm"
                            onClick={() => {
                              if (!lockDept || x.school === 'comp') setSchool(x.school);
                              setLv(x.levers);
                              setToast(`Loaded “${x.name}”`);
                              window.scrollTo({ top: 0, behavior: 'smooth' });
                            }}
                          >
                            Load
                          </Button>{' '}
                          <Button size="sm" icon="delete" aria-label={`Delete ${x.name}`} onClick={() => setDel(x)}>
                            Delete
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
            </>
          ) },
        ]}
      />
      <DataSource source="HR faculty records · SLcM enrolment · Admissions intake proposal (projection, not operational data)" updated={timeNow(Date.now())} />
      <Dialog
        open={!!del}
        onClose={() => setDel(null)}
        title={`Delete “${del?.name ?? ''}”?`}
        description="The saved scenario is removed for you. No operational data changes."
        footer={
          <>
            <Button onClick={() => setDel(null)}>Cancel</Button>
            <Button
              variant="danger"
              onClick={() => {
                if (del) deleteScenario(role.key, who, del.id);
                setDel(null);
                setToast('Scenario deleted');
              }}
            >
              Delete
            </Button>
          </>
        }
      />
      {toast && <Toast message={toast} tone="success" onClose={() => setToast(null)} />}
    </div>
  );
}

function Lever({ label, hint, value, min = 0, max, step = 1, onChange }: { label: string; hint: string; value: number; min?: number; max: number; step?: number; onChange: (v: number) => void }) {
  const clamp = (v: number) => Math.max(min, Math.min(max, Math.round(v)));
  /* Typed text is kept while it is incomplete ("-", "") so negative intake changes can be typed; committed when it parses */
  const [draft, setDraft] = useState<string | null>(null);
  const typed = (raw: string) => {
    setDraft(raw);
    if (raw.trim() === '' || raw === '-' || Number.isNaN(Number(raw))) return;
    onChange(clamp(Number(raw)));
  };
  return (
    <div className={s.slider}>
      <span>
        <span className="label-md">{label}</span>
        <span className={s.sub}>{hint}</span>
      </span>
      <input type="number" aria-label={`${label} (number)`} value={draft ?? value} min={min} max={max} step={step} onChange={(e) => typed(e.target.value)} onBlur={() => setDraft(null)} />
      <input type="range" aria-label={label} value={value} min={min} max={max} step={step} onChange={(e) => (setDraft(null), onChange(clamp(Number(e.target.value))))} />
    </div>
  );
}
