import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { share, useChartTip } from '@/components/ChartTip';
import { SelectField } from '@/components/controls';
import type { AdminRole, AdminRoleId } from '@/screens/admin/adminRole';
import { Icon } from '@/components/Icon';
import { approveRec, catLabel, fmtN, prefsOf, undoLowered, useBrief, impactLabel, QUESTION_TYPES, recById, returnRec, roleById, SUPPORT, viewFor, type Decision } from './briefStore';
import { cx } from './parts';
import s from './brief.module.css';

/** Pieces of the Overview that the Today command centre reuses (approvals with actions, help-desk summary). */
export function ApprovalRow({ d, role, onNotice }: { d: Decision; role: AdminRole; onNotice: (m: string) => void }) {
  const rec = recById(d.recId)!;
  const view = viewFor(rec, d.owner)!;
  const [returning, setReturning] = useState(false);
  const [why, setWhy] = useState('Needs a smaller scope');
  const sender = roleById(d.owner);
  return (
    <tr>
      <td>
        <Link to={`/admin/decisions/${rec.id}`} className={s.titleCell}>
          {view.title}
        </Link>
        <p className="body-xs text-secondary">
          From {sender.name}, {sender.level}
        </p>
      </td>
      <td className={s.nowrap}>{impactLabel(rec, view.impactBase)}</td>
      <td>
        {returning ? (
          <div className={s.row}>
            <SelectField
              size="sm"
              label="Reason"
              value={why}
              onChange={setWhy}
              options={['Needs a smaller scope', 'Numbers need checking', 'Budget not available', 'Discuss first'].map((r) => ({ value: r, label: r }))}
            />
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                returnRec(role, d, why);
                onNotice('Returned for revision');
              }}
            >
              Return
            </Button>
          </div>
        ) : (
          <div className={s.row}>
            <Button
              size="sm"
              variant="secondary"
              icon="check"
              onClick={() => {
                approveRec(role, d);
                onNotice('Approved');
              }}
            >
              Approve
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setReturning(true)}>
              Return for revision
            </Button>
          </div>
        )}
      </td>
    </tr>
  );
}

/** Questions to KAI and the help desk: the five figures and the question types */
export function SupportSummary({ roleId }: { roleId: AdminRoleId }) {
  const { bind, tipEl } = useChartTip();
  const sup = SUPPORT(roleId);
  const types = QUESTION_TYPES(roleId);
  const max = Math.max(...types.map((t) => t.n));
  return (
    <>
        <div className={s.metrics}>
          <Metric label="Questions raised" value={fmtN(sup.raised)} />
          <Metric label="Answered by KAI" value={fmtN(sup.answered)} meta={`${Math.round((sup.answered / sup.raised) * 100)}%`} />
          <Metric label="Waiting for staff" value={fmtN(sup.pending)} />
          <Metric label="Late replies" value={fmtN(sup.pastSla)} hot />
          <Metric label="Sent up to admin today" value={fmtN(sup.escalated)} />
        </div>
        <div>
          <p className={cx('label-sm', s.sectionLabel)} style={{ marginBottom: 8 }}>
            Question types
          </p>
          <div className={s.bars}>
            {tipEl}
            {types.map((t) => (
              <div
                key={t.label}
                className={s.barRow}
                {...bind(t.label, {
                  title: t.label,
                  rows: [
                    { label: 'Questions', value: fmtN(t.n), color: 'var(--brand-600, #173b9b)' },
                    {
                      label: 'Share',
                      value: share(
                        t.n,
                        types.reduce((a, x) => a + x.n, 0),
                      ),
                    },
                  ],
                })}
              >
                <span className="body-sm">{t.label}</span>
                <span className={s.barTrack}>
                  <span className={s.barFill} style={{ width: `${(t.n / max) * 100}%`, display: 'block' }} />
                </span>
                <span className={cx('body-sm tabular', s.right)}>{fmtN(t.n)}</span>
              </div>
            ))}
          </div>
        </div>
    </>
  );
}

export function Metric({ label, value, meta, hot }: { label: string; value: string; meta?: string; hot?: boolean }) {
  return (
    <div className={cx(s.metric, hot && s.metricHot)}>
      <span className="body-xs text-secondary">{label}</span>
      <span className="numeric-lg tabular">
        {value}
        {meta && <span className="label-md text-secondary"> {meta}</span>}
      </span>
    </div>
  );
}

/** "KAI lowered … for you after two dismissals" with Undo */
export function LoweredBanner({ roleId }: { roleId: AdminRoleId }) {
  const st = useBrief();
  return (
    <>
      {prefsOf(st, roleId).lowered.map((c) => (
        <div key={c} className={s.banner}>
          <span className={s.bannerText}>
            <span className={cx(s.tile, s.tileAi)}>
              <Icon name="sparkles" size={16} />
            </span>
            <span className="body-md">KAI lowered {catLabel(c)} for you after two dismissals.</span>
          </span>
          <Button size="sm" variant="secondary" onClick={() => undoLowered(roleId, c)}>
            Undo
          </Button>
        </div>
      ))}
    </>
  );
}
