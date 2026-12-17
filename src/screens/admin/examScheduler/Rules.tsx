import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { BackLink, Input, PageHeader, SegmentedControl, SelectField, Switch, Toast } from '@/components/controls';
import { Badge, IconButton } from '@/components/primitives';
import { LAST_RULES, LOCKED_RULES, POLICY_RULES, PRESET_RULES } from '@/data/admin/examSchedule.sample';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { addRule, removeRule, setPolicyOff, setPolicyOn, useExamRules } from '@/store/examRules';
import s from './examScheduler.module.css';

const POLICY = [...POLICY_RULES, ...LAST_RULES];

/**
 * Admin · Exam scheduling · Scheduling rules (/admin/exams/rules). Always-on rules are locked, policy rules switch off with a reason
 * (asked inline), and added rules are Must or Prefer. Any change marks draft timetables as edited.
 */
export function SchedulingRules() {
  usePageBreadcrumb('Exam scheduling / Scheduling rules');
  const rules = useExamRules();
  const [asking, setAsking] = useState<string | null>(null);
  const [reason, setReason] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const toggle = (id: string, on: boolean) => {
    if (on) {
      setAsking(null);
      setPolicyOn(id);
    } else {
      setAsking(id);
      setReason('');
    }
  };
  const confirmOff = (id: string) => {
    if (!reason.trim()) return;
    setPolicyOff(id, reason.trim());
    setAsking(null);
    setToast('Rule turned off. Draft timetables are marked as changed');
  };

  return (
    <div className={s.page}>
      <PageHeader
        title="Scheduling rules"
        kaiLine={false}
        actions={
          <Button variant="primary" icon="plus" to="/admin/exams/rules/new">
            Add rule
          </Button>
        }
      />

      <section className={`${s.card} ${s.pad}`} aria-labelledby="locked">
        <h2 id="locked" className={s.h}>
          Always on <InfoTip label="About locked rules">These protect students and rooms. They can’t be switched off.</InfoTip>
        </h2>
        <ul className={s.list}>
          {LOCKED_RULES.map((r) => (
            <li key={r.id}>
              <span className={`${s.iconTile} ${s.tone_info}`}>
                <Icon name="lock" size={16} />
              </span>
              <span className={`${s.grow1} body-md`}>{r.label}</span>
              <Badge tone="neutral">Locked</Badge>
            </li>
          ))}
        </ul>
      </section>

      <section className={`${s.card} ${s.pad}`} aria-labelledby="policy">
        <h2 id="policy" className={s.h}>
          Policy rules <InfoTip label="About policy rules">On by default. Turning one off needs a reason, which is logged against the timetable.</InfoTip>
        </h2>
        <ul className={s.list}>
          {POLICY.map((r) => {
            const off = r.id in rules.off;
            return (
              <li key={r.id} className={s.ruleItem}>
                <span className={s.ruleRow}>
                  <span className={`${s.iconTile} ${off ? s.tone_warning : s.tone_success}`}>
                    <Icon name={off ? 'alert' : 'shield'} size={16} />
                  </span>
                  <span className={s.grow1}>
                    <span className={`${s.rowTitle} ${s.block}`}>{r.label}</span>
                    {off && <span className={s.rowMeta}>Off: {rules.off[r.id]}</span>}
                  </span>
                  <Switch label={r.label} checked={!off && asking !== r.id} onChange={(v) => toggle(r.id, v)} />
                </span>
                {asking === r.id && (
                  <span className={s.form}>
                    <Input aria-label="Reason for turning the rule off" placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} width={360} autoFocus />
                    <Button variant="primary" size="sm" disabled={!reason.trim()} onClick={() => confirmOff(r.id)}>
                      Turn off
                    </Button>
                    <Button size="sm" onClick={() => setAsking(null)}>
                      Cancel
                    </Button>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      <section className={`${s.card} ${s.pad}`} aria-labelledby="added">
        <h2 id="added" className={s.h}>
          Added rules <InfoTip label="About added rules">Must is never broken. Prefer is followed when it can be.</InfoTip>
        </h2>
        {rules.added.length ? (
          <ul className={s.list}>
            {rules.added.map((r) => (
              <li key={r.id}>
                <span className={`${s.iconTile} ${r.mode === 'Must' ? s.tone_danger : s.tone_info}`}>
                  <Icon name="target" size={16} />
                </span>
                <span className={`${s.grow1} body-md`}>{r.label}</span>
                <Badge tone={r.mode === 'Must' ? 'danger' : 'info'}>{r.mode}</Badge>
                <IconButton
                  icon="delete"
                  iconSize={16}
                  aria-label={`Remove rule ${r.label}`}
                  onClick={() => {
                    removeRule(r.id);
                    setToast('Rule removed. Draft timetables are marked as changed');
                  }}
                />
              </li>
            ))}
          </ul>
        ) : (
          <p className={s.empty}>No added rules.</p>
        )}
      </section>
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}

const CUSTOM = 'custom';
/** Admin · Exam scheduling · Add rule (/admin/exams/rules/new), a full page form. */
export function AddRulePage() {
  usePageBreadcrumb('Exam scheduling / Scheduling rules / Add rule');
  const nav = useNavigate();
  const rules = useExamRules();
  const open = PRESET_RULES.filter((p) => !rules.added.some((a) => a.id === p.id));
  const [pick, setPick] = useState(open[0]?.id ?? CUSTOM);
  const preset = PRESET_RULES.find((p) => p.id === pick);
  const [text, setText] = useState('');
  const [mode, setMode] = useState<'Must' | 'Prefer'>('Prefer');
  const label = preset ? preset.label : text.trim();
  const how = preset?.mode ?? mode;

  const save = () => {
    if (!label) return;
    addRule(label, how);
    nav('/admin/exams/rules');
  };

  return (
    <div className={s.page}>
      <BackLink to="/admin/exams/rules">Scheduling rules</BackLink>
      <PageHeader title="Add rule" kaiLine={false} />
      <section className={`${s.card} ${s.pad}`}>
        <div className={s.fields}>
          <label className={s.field}>
            <span className="label-md text-primary">Rule</span>
            <SelectField label="Rule" value={pick} onChange={setPick} options={[...open.map((p) => ({ value: p.id, label: p.label })), { value: CUSTOM, label: 'Write my own' }]} />
          </label>
          {preset ? (
            <p className="body-sm text-secondary">
              <Badge tone={preset.mode === 'Must' ? 'danger' : 'info'}>{preset.mode}</Badge> <InfoTip label="Why this rule">{preset.why}</InfoTip>
            </p>
          ) : (
            <>
              <label className={s.field}>
                <span className="label-md text-primary">Rule text</span>
                <Input aria-label="Rule text" placeholder="e.g. No exam on the day after a holiday" value={text} onChange={(e) => setText(e.target.value)} width={420} />
              </label>
              <div className={s.field}>
                <span className="label-md text-primary">
                  Strength <InfoTip label="Must or Prefer">Must is never broken. Prefer is followed when it can be.</InfoTip>
                </span>
                <SegmentedControl<'Must' | 'Prefer'>
                  label="Rule strength"
                  value={mode}
                  onChange={setMode}
                  items={[
                    { id: 'Prefer', label: 'Prefer' },
                    { id: 'Must', label: 'Must' },
                  ]}
                />
              </div>
            </>
          )}
        </div>
        <div className={s.btnRow}>
          <Button variant="primary" disabled={!label} onClick={save}>
            Save rule
          </Button>
          <Button to="/admin/exams/rules">Cancel</Button>
        </div>
      </section>
    </div>
  );
}
