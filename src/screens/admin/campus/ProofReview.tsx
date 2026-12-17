import { useState } from 'react';
import { Link, Navigate, useParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Avatar, Badge } from '@/components/primitives';
import { BackLink, TextArea, Toast } from '@/components/controls';
import { Card } from '@/components/composites';
import { useActionHost } from '@/screens/admin/kit/useActionHost';
import { NextSteps } from '@/screens/admin/academics/nextSteps';
import { odActions, useCredited, withOdEffects } from './eventOdActions';
import { useActivities } from '@/data/studentActivities.sample';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useOdRules } from '@/store/odRules';
import { TT_TODAY } from '@/data/admin/academics.sample';
import { acceptProof, addDays, askNewProof, dayLabel, eventsFrom, markProof, proofChecks, proofDueDate, proofOverdue, studentOf } from './eventOd';
import p from '../people/people.module.css';
import c from './campus.module.css';

const LONG = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
};

/**
 * HOD · Campus life · one student's proof of participation (/admin/campus/events/:eventKey/proof/:actId), a full page.
 * The document the student uploaded, checked against the student and the event, and the decision: accept it (the OD
 * stands), ask for a new copy (it comes back here as “Proof to check”), or let the OD lapse when it's overdue.
 */
export function ProofReview() {
  const { eventKey = '', actId = '' } = useParams();
  const acts = useActivities();
  const rules = useOdRules();
  const e = eventsFrom(acts).find((x) => x.key === eventKey);
  const a = e?.acts.find((x) => x.id === actId);
  const st = a ? studentOf(a.studentId) : undefined;
  usePageBreadcrumb(`Events and OD / ${e?.title ?? 'Event'} / ${st?.name ?? 'Proof'}`);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const [asking, setAsking] = useState(false);
  const host = withOdEffects(useActionHost());
  const credited = useCredited();
  const checks = e && a ? proofChecks(e, a) : [];
  const failing = checks.filter((x) => !x.ok);
  const [note, setNote] = useState(() =>
    failing.length ? `${failing.map((x) => x.text).join('. ')}. Please upload a new copy from the organiser, signed and dated for the event, by ${dayLabel(addDays(TT_TODAY, 2))}.` : '',
  );
  if (!e || !a) return <Navigate to="/admin/campus/events" replace />;
  const f = a.proofFile;
  const back = `/admin/campus/events/${encodeURIComponent(e.key)}`;
  const name = st?.name ?? a.studentId;
  const first = name.split(' ')[0];

  const badge =
    a.proof === 'received' ? (
      <Badge tone="success">Proof accepted</Badge>
    ) : a.proof === 'submitted' ? (
      <Badge tone="warning">Proof to check</Badge>
    ) : a.proof === 'lapsed' ? (
      <Badge tone="danger">Lapsed, counts as absent</Badge>
    ) : a.proofAsk ? (
      <Badge tone="info">Asked for a new copy</Badge>
    ) : (
      <Badge tone={proofOverdue(e, a) ? 'danger' : 'info'}>{proofOverdue(e, a) ? 'Proof overdue' : 'Proof due'}</Badge>
    );

  return (
    <div className={p.page}>
      <BackLink to={back}>{e.title}</BackLink>
      <Card className={p.recordHead}>
        <Avatar initials={st?.initials ?? '?'} size="lg" />
        <div className={p.recordTitle}>
          <h1 className="heading-xl text-primary">{name}’s proof of participation</h1>
          <p className="body-md text-secondary">
            {e.title} · {e.org} · {e.dates.map(dayLabel).join(' and ')} · proof due {dayLabel(proofDueDate(e))}
          </p>
          <span className={p.badges}>{badge}</span>
        </div>
      </Card>

      <div className={p.recordLayout}>
        <Card className={p.recordCard}>
          <div className={p.hRow}>
            <h2 className={p.h}>What {first} sent</h2>
            {f && <span className={p.rowMeta}>Uploaded {f.uploaded}</span>}
          </div>
          {f ? (
            <>
              <figure className={`${c.doc} ${f.file.endsWith('.jpg') ? c.docPhoto : ''}`} aria-label={`${f.kind} from ${f.issuer}`}>
                <p className={c.docIssuer}>{f.issuer} · Department of Psychology</p>
                <p className={c.docTitle}>{f.kind}</p>
                <p className={c.docBody}>
                  This is to certify that <strong>{f.nameOn}</strong> took part in the {e.title} at {e.place} on {LONG(f.dateOn)} as {f.role.charAt(0).toLowerCase() + f.role.slice(1)}.
                </p>
                <div className={c.docFoot}>
                  <span>No. {f.serial}</span>
                  <span className={c.docSign}>{f.signedBy ?? <span className={c.docUnsigned}>Signature</span>}</span>
                </div>
              </figure>
              <p className={c.docFile}>
                <Icon name="file" size={16} />
                {f.file}
              </p>
            </>
          ) : (
            <p className={p.sub}>Nothing uploaded yet. {proofOverdue(e, a) ? `It was due ${dayLabel(proofDueDate(e))}.` : ''}</p>
          )}
        </Card>

        <Card className={p.recordCard}>
          <h2 className={p.h}>Checks</h2>
          {checks.length > 0 ? (
            <ul className={c.checks} aria-label="Checks">
              {checks.map((x) => (
                <li key={x.text} className={x.ok ? p.ok : p.warn}>
                  <Icon name={x.ok ? 'check' : 'alert'} size={16} />
                  {x.text}
                </li>
              ))}
            </ul>
          ) : (
            <p className={p.sub}>Nothing to check until {first} uploads the proof.</p>
          )}

          <div className={c.foot}>
            {a.proof === 'submitted' && !asking && (
              <>
                <Button
                  variant={failing.length ? undefined : 'primary'}
                  icon="check"
                  onClick={() =>
                    setToast({
                      msg: `${name}’s proof accepted · the OD stands`,
                      undo: acceptProof(e, a.id),
                    })
                  }
                >
                  Accept proof
                </Button>
                <Button variant={failing.length ? 'primary' : undefined} icon="message" onClick={() => setAsking(true)}>
                  Ask for a new copy
                </Button>
              </>
            )}
            {a.proof === 'submitted' && asking && (
              <form
                className={p.form}
                style={{ width: '100%' }}
                onSubmit={(ev) => {
                  ev.preventDefault();
                  if (!note.trim()) return;
                  setToast({
                    msg: `Asked ${first} for a new copy`,
                    undo: askNewProof(e, a.id, note.trim()),
                  });
                  setAsking(false);
                }}
              >
                <label className={p.field}>
                  <span className={p.fieldLabel}>What to tell {first}</span>
                  <TextArea aria-label={`What to tell ${first}`} rows={4} value={note} onChange={(ev) => setNote(ev.target.value)} />
                </label>
                <div className={p.formActions}>
                  <Button type="submit" variant="primary" icon="send" disabled={!note.trim()}>
                    Send to {first}
                  </Button>
                  <Button type="button" onClick={() => setAsking(false)}>
                    Cancel
                  </Button>
                </div>
              </form>
            )}
            {a.proof === 'received' && <p className={p.sub}>Accepted. The OD stands, and the day counts as present for the teachers.</p>}
            {a.proof === 'due' && a.proofAsk && (
              <p className={p.sub}>
                You asked for a new copy: “{a.proofAsk}” It comes back here as <strong>Proof to check</strong> when {first} uploads it.
              </p>
            )}
            {a.proof === 'lapsed' && <p className={p.sub}>The OD lapsed, so the day counts as absent.</p>}
            {a.proof === 'due' && proofOverdue(e, a) && rules.lapse === 'absent' && (
              <Button
                icon="close"
                onClick={() =>
                  setToast({
                    msg: `${name}’s OD lapsed; the day counts as absent`,
                    undo: markProof(e, [a.id], 'lapsed'),
                  })
                }
              >
                Let it lapse
              </Button>
            )}
          </div>
          <p className={p.formNote}>
            The decision shows on the teachers’ Student activities page.{' '}
            <Link to="/activities" className={p.link}>
              See it as Dr. Mallika K
            </Link>
          </p>
        </Card>
      </div>
      <NextSteps actions={odActions([{ e, a }], credited).filter((x) => x.key !== 'od-approve')} host={host} hint="What else this claim needs. Open one to do it here." />
      {host.toast}
      {toast && (
        <Toast
          tone="success"
          message={toast.msg}
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => (toast.undo!(), setToast(null)),
                }
              : undefined
          }
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}
