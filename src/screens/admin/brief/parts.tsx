import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { SelectField } from '@/components/controls';
import { Badge, type BadgeTone } from '@/components/primitives';
import type { Rec, RoleView } from '@/data/admin/brief.sample';
import type { AdminRole, AdminRoleId } from '@/screens/admin/adminRole';
import {
  acceptRec,
  approveRec,
  approverOf,
  defaultParams,
  deferRec,
  dismissRec,
  impactLabel,
  impactLakh,
  impactValue,
  paramLabel,
  paramsChanged,
  reopenRec,
  returnRec,
  roleById,
  saveModify,
  sendForApproval,
  STATUS_LABEL,
  STATUS_TONE,
  type Decision,
} from './briefStore';
import s from './brief.module.css';

export const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

export function Panel({ title, icon, link, children, flush }: { title: ReactNode; icon?: IconName; link?: { label: string; to: string }; children: ReactNode; flush?: boolean }) {
  return (
    <section className={s.card}>
      <div className={s.cardHead}>
        <h2 className={cx('heading-sm', s.cardTitle)}>
          {icon && (
            <span className={s.tile} aria-hidden="true">
              <Icon name={icon} size={16} />
            </span>
          )}
          {title}
        </h2>
        {link && (
          <Link to={link.to} className={cx('label-sm', s.link)}>
            {link.label}
            <Icon name="arrow-right" size={14} />
          </Link>
        )}
      </div>
      <div className={flush ? undefined : s.cardBody}>{children}</div>
    </section>
  );
}

export const urgencyTone = (u: number): BadgeTone => (u >= 3 ? 'danger' : u === 2 ? 'warning' : 'neutral');

export function RecTags({ rec }: { rec: Rec }) {
  return (
    // A span: PageHeader puts its subtitle in a <p>
    <span className={s.tags}>
      <Badge>{rec.area}</Badge>
      <Badge tone={urgencyTone(rec.urgency)}>{rec.urgencyLabel}</Badge>
      <Badge tone="ai">
        <Icon name="sparkles" size={12} />
        Raised by {rec.raisedBy}
      </Badge>
    </span>
  );
}

/** What happened · Why it matters · Evidence · KAI recommends · Decision required */
export function RecSections({ view }: { rec?: Rec; view: RoleView }) {
  return (
    <div className={s.sections}>
      <div className={s.twoCol}>
        <div>
          <p className={cx('label-sm', s.secLabel)}>What happened</p>
          <p className="body-md">{view.happened}</p>
        </div>
        <div>
          <p className={cx('label-sm', s.secLabel)}>Why it matters</p>
          <p className="body-md">{view.why}</p>
        </div>
      </div>
      <div>
        <p className={cx('label-sm', s.secLabel)}>Evidence</p>
        <div className={s.evidence}>
          {view.evidence.map((e) => (
            <div key={e.label} className={s.evTile}>
              <span className="numeric-md tabular">{e.value}</span>
              <span className="body-xs text-secondary">{e.label}</span>
            </div>
          ))}
        </div>
      </div>
      <div className={s.kaiBox}>
        <span className={cx(s.tile, s.tileAi)} aria-hidden="true">
          <Icon name="sparkles" size={16} />
        </span>
        <div>
          <p className="label-md">KAI recommends</p>
          <p className="body-md">{view.recommends}</p>
        </div>
      </div>
      <div className={s.decisionReq}>
        <p className={cx('label-sm', s.secLabel)}>Decision required</p>
        <div className={s.reqRow}>
          <span className="body-sm">
            <Icon name="user" size={14} /> {view.owner}
          </span>
          <span className="body-sm">
            <Icon name="calendar" size={14} /> Due {view.due}
          </span>
          <Link to={view.link.to} className={cx('label-sm', s.link)}>
            {view.link.label}
            <Icon name="arrow-right" size={14} />
          </Link>
        </div>
      </div>
    </div>
  );
}

/** Original vs Your version, with live impact */
export function Compare({ rec, view, params }: { rec: Rec; view: RoleView; params: Record<string, string> }) {
  const def = defaultParams(rec);
  return (
    <div className={s.compare}>
      <div className={s.cmpHead}>
        <span />
        <span className="label-sm text-secondary">Original</span>
        <span className="label-sm text-secondary">Your version</span>
      </div>
      {rec.params.map((p) => {
        const ch = (params[p.id] ?? p.def) !== p.def;
        return (
          <div key={p.id} className={s.cmpRow}>
            <span className="body-sm text-secondary">{p.label}</span>
            <span className="body-sm">{paramLabel(p, def[p.id])}</span>
            <span className={cx('body-sm', ch && s.changedText)}>{paramLabel(p, params[p.id] ?? p.def)}</span>
          </div>
        );
      })}
      <div className={cx(s.cmpRow, s.cmpTotal)}>
        <span className="label-md">Modelled impact</span>
        <span className="label-md tabular">{impactLabel(rec, impactValue(rec, view, def))}</span>
        <span className="label-md tabular">{impactLabel(rec, impactValue(rec, view, params))}</span>
      </div>
    </div>
  );
}

/** Inline parameter editor with live impact and "changed" markers */
export function ModifyEditor({ rec, view, role, decision, onSaved, onCancel }: { rec: Rec; view: RoleView; role: AdminRoleId; decision?: Decision; onSaved?: () => void; onCancel?: () => void }) {
  const [draft, setDraft] = useState<Record<string, string>>(decision?.params ?? defaultParams(rec));
  const [saved, setSaved] = useState(false);
  const orig = impactValue(rec, view, defaultParams(rec));
  const now = impactValue(rec, view, draft);
  const changed = paramsChanged(rec, draft);
  return (
    <div className={s.panel}>
      <div className={s.panelHead}>
        <p className="heading-sm">Modify</p>
        <span className="body-sm">
          <span className="text-secondary">{impactLabel(rec, orig)}</span> <Icon name="arrow-right" size={12} /> <strong className={cx(changed && s.changedText)}>{impactLabel(rec, now)}</strong>
        </span>
      </div>
      <div className={s.params}>
        {rec.params.map((p) => {
          const ch = (draft[p.id] ?? p.def) !== p.def;
          return (
            <label key={p.id} className={s.param}>
              <span className="label-md">
                {p.label}
                {ch && <Badge tone="info">Changed</Badge>}
              </span>
              <SelectField
                label={p.label}
                value={draft[p.id] ?? p.def}
                onChange={(v) => {
                  setDraft({ ...draft, [p.id]: v });
                  setSaved(false);
                }}
                options={p.options.map((o) => ({ value: o.value, label: o.label }))}
                active={ch}
              />
            </label>
          );
        })}
      </div>
      {saved && <Compare rec={rec} view={view} params={draft} />}
      <div className={s.row}>
        <Button
          size="sm"
          variant="secondary"
          onClick={() => {
            saveModify(role, rec, draft);
            setSaved(true);
            onSaved?.();
          }}
        >
          Save my version
        </Button>
        {onCancel && (
          <Button size="sm" variant="secondary" onClick={onCancel}>
            Close
          </Button>
        )}
      </div>
    </div>
  );
}

const DEFER_DATES = ['Fri 18 Dec', 'Mon 21 Dec', 'Thu 24 Dec', 'Mon 4 Jan'];
const DEFER_REASONS = ['Waiting for data', 'Needs a meeting first', 'Budget not yet approved', 'Other'];
const DISMISS_REASONS = ['Not relevant to my role', 'Already handled', 'Numbers look wrong', 'Not a priority this term'];
const RETURN_REASONS = ['Needs a smaller scope', 'Numbers need checking', 'Budget not available', 'Discuss first'];

export function RecActions({ rec, role, decision, view, onNotice, compact }: { rec: Rec; role: AdminRole; decision?: Decision; view: RoleView; onNotice: (msg: string, undo?: () => void) => void; compact?: boolean }) {
  const [mode, setMode] = useState<null | 'modify' | 'defer' | 'dismiss' | 'return'>(null);
  const [date, setDate] = useState(DEFER_DATES[1]);
  const [why, setWhy] = useState('');
  const own = decision && decision.owner === role.id ? decision : undefined;
  const status = decision?.status ?? 'open';
  const params = own?.params ?? defaultParams(rec);
  const lakh = impactLakh(rec, impactValue(rec, view, params));
  // A timetable is published by whoever builds it; it never goes up for approval
  const canAccept = rec.noApproval || lakh <= role.approveLimitLakh;
  const toApproval = decision && decision.status === 'pending' && decision.sentTo === role.id;
  const open = status === 'open' || status === 'returned';
  const reopen = () => reopenRec(role.id, rec);

  if (toApproval) {
    return (
      <div className={s.actions}>
        <div className={s.row}>
          <Button
            onClick={() => {
              approveRec(role, decision!);
              onNotice('Approved');
            }}
            variant="primary"
            icon="check"
          >
            Approve
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              setMode(mode === 'return' ? null : 'return');
              setWhy(RETURN_REASONS[0]);
            }}
          >
            Return for revision
          </Button>
          <span className="body-sm text-secondary">Sent by {roleById(decision!.owner).name}</span>
        </div>
        {mode === 'return' && (
          <div className={s.panel}>
            <div className={s.param}>
              <span className="label-md">Reason</span>
              <SelectField label="Reason" value={why || RETURN_REASONS[0]} onChange={setWhy} options={RETURN_REASONS.map((r) => ({ value: r, label: r }))} />
            </div>
            <div className={s.row}>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => {
                  returnRec(role, decision!, why || RETURN_REASONS[0]);
                  setMode(null);
                  onNotice('Returned for revision');
                }}
              >
                Return
              </Button>
            </div>
          </div>
        )}
      </div>
    );
  }

  if (!open) {
    return (
      <div className={s.actions}>
        <div className={s.row}>
          <Badge tone={STATUS_TONE[status]}>{STATUS_LABEL[status]}</Badge>
          {status === 'pending' && <span className="body-sm text-secondary">Waiting for {role.approvesFor}</span>}
          {status === 'deferred' && own && (
            <span className="body-sm text-secondary">
              Review {own.reviewDate} · {own.reason}
            </span>
          )}
          {status === 'dismissed' && own && <span className="body-sm text-secondary">{own.reason}</span>}
          {status === 'approved' && own?.approvedBy && <span className="body-sm text-secondary">Approved by {own.approvedBy}</span>}
          {(status === 'deferred' || status === 'dismissed' || status === 'accepted') && (
            <Button size="sm" variant="secondary" onClick={reopen}>
              Reopen
            </Button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={s.actions}>
      {status === 'returned' && own?.reason && (
        <p className="body-sm text-danger">
          <Icon name="alert" size={14} /> Returned: {own.reason}
        </p>
      )}
      <div className={s.row}>
        {canAccept ? (
          <Button
            variant="primary"
            icon="check"
            onClick={() => {
              acceptRec(role.id, rec);
              onNotice('Accepted', reopen);
            }}
          >
            Accept
          </Button>
        ) : (
          <Button
            variant="primary"
            icon="send"
            onClick={() => {
              sendForApproval(role, rec);
              onNotice(`Sent to ${role.approvesFor}`, reopen);
            }}
          >
            Send for approval
          </Button>
        )}
        <Button variant="secondary" onClick={() => setMode(mode === 'modify' ? null : 'modify')}>
          Modify
        </Button>
        <Button variant="secondary" onClick={() => setMode(mode === 'defer' ? null : 'defer')}>
          Defer
        </Button>
        <Button
          variant="secondary"
          onClick={() => {
            setMode(mode === 'dismiss' ? null : 'dismiss');
            setWhy(DISMISS_REASONS[0]);
          }}
        >
          Dismiss
        </Button>
        {!compact && (
          <Button variant="secondary" to={view.link.to}>
            Investigate
          </Button>
        )}
        {compact && (
          <Link to={view.link.to} className={cx('label-md', s.link)}>
            Investigate
          </Link>
        )}
        {!canAccept && approverOf(role) && <span className="body-xs text-tertiary">Over your ₹{role.approveLimitLakh} lakh limit</span>}
      </div>
      {mode === 'modify' && <ModifyEditor rec={rec} view={view} role={role.id} decision={own} onCancel={() => setMode(null)} />}
      {mode === 'defer' && (
        <div className={s.panel}>
          <div className={s.params}>
            <label className={s.param}>
              <span className="label-md">Review date</span>
              <SelectField label="Review date" value={date} onChange={setDate} options={DEFER_DATES.map((d) => ({ value: d, label: d }))} />
            </label>
            <label className={s.param}>
              <span className="label-md">Reason</span>
              <SelectField label="Reason" value={why || DEFER_REASONS[0]} onChange={setWhy} options={DEFER_REASONS.map((d) => ({ value: d, label: d }))} />
            </label>
          </div>
          <div className={s.row}>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                deferRec(role.id, rec, date, why || DEFER_REASONS[0]);
                setMode(null);
                onNotice(`Deferred to ${date}`, reopen);
              }}
            >
              Defer
            </Button>
          </div>
        </div>
      )}
      {mode === 'dismiss' && (
        <div className={s.panel}>
          <label className={s.param}>
            <span className="label-md">Reason</span>
            <SelectField label="Reason" value={why || DISMISS_REASONS[0]} onChange={setWhy} options={DISMISS_REASONS.map((d) => ({ value: d, label: d }))} />
          </label>
          <div className={s.row}>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                dismissRec(role.id, rec, why || DISMISS_REASONS[0]);
                setMode(null);
                onNotice('Dismissed', reopen);
              }}
            >
              Dismiss
            </Button>
          </div>
        </div>
      )}
      {own?.params && paramsChanged(rec, own.params) && mode !== 'modify' && <Compare rec={rec} view={view} params={own.params} />}
    </div>
  );
}
