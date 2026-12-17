import { useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import { Alert, KaiNote } from '@/components/composites';
import { Dialog, EmptyState, Input, SelectField, Tabs } from '@/components/controls';
import t from '@/components/table.module.css';
import { useKaiParam } from '@/layout/kaiActions';
import { TIER_RANK, declineReasons, drives, profile, type Offer, type OfferState, type Tier } from '@/data/student/placements.sample';
import { acceptedTier, driveById, driveStatus, lpa, placementStore, usePlacements } from './store';
import { CheckRow, Logo, SuccessBlock, TierBadge, cx } from './parts';
import type { Notify } from './StudentPlacements';
import s from './placements.module.css';

const STATE_BADGE: Record<OfferState, { label: string; tone: BadgeTone }> = {
  pending: { label: 'Awaiting your response', tone: 'warning' },
  accepted: { label: 'Accepted', tone: 'success' },
  declined: { label: 'Declined', tone: 'neutral' },
  released: { label: 'Released · one-offer rule', tone: 'neutral' },
  verifying: { label: 'Verifying · off-campus', tone: 'info' },
};

const freezeText = (tier: Tier) =>
  tier === 'Super-Dream' ? 'Accepting freezes you for the rest of the cycle.' : tier === 'Dream' ? 'Accepting closes Regular and Dream drives; you can still apply to Super-Dream.' : 'Accepting closes Regular drives; you can still apply to Dream and Super-Dream.';

/** Offers: Active / Past, view letter, accept (policy + 3 confirmations), decline (reason), compare, upload off-campus. */
export function Offers({ notify }: { notify: Notify }) {
  const st = usePlacements();
  const [view, setView] = useState<'active' | 'past'>('active');
  const [letter, setLetter] = useState<Offer | null>(null);
  const [accepting, setAccepting] = useState<Offer | null>(null);
  const [declining, setDeclining] = useState<Offer | null>(null);
  const [compare, setCompare] = useState(false);
  const [upload, setUpload] = useState(false);
  useKaiParam('compare', () => setCompare(true));

  const active = st.offers.filter((o) => ['pending', 'accepted', 'verifying'].includes(o.state));
  const past = st.offers.filter((o) => ['declined', 'released'].includes(o.state));
  const pending = st.offers.filter((o) => o.state === 'pending');
  const rows = view === 'active' ? active : past;

  return (
    <section aria-labelledby="pl-offers" className={s.stack}>
      <div className={s.toolbar}>
        <div className={s.stack4}>
          <h2 id="pl-offers" className="heading-sm text-primary">
            Offers
          </h2>
          <p className="body-xs text-tertiary">{pending.length ? `${pending.length} waiting for your response · KAI never accepts or declines for you` : 'Nothing waiting for your response'}</p>
        </div>
        <div className={s.row}>
          <Tabs
            label="Offers"
            value={view}
            onChange={setView}
            items={[
              { id: 'active', label: `Active · ${active.length}` },
              { id: 'past', label: `Past · ${past.length}` },
            ]}
          />
          <Button icon="layers" disabled={pending.length + st.offers.filter((o) => o.state === 'accepted').length < 2} onClick={() => setCompare(true)}>
            Compare offers
          </Button>
          <Button icon="upload" onClick={() => setUpload(true)}>
            Upload off-campus offer
          </Button>
        </div>
      </div>

      {view === 'active' && pending.length >= 2 && <CompareNote offers={pending} />}

      {rows.length === 0 ? (
        <EmptyState icon="trophy" title={view === 'active' ? 'No active offers' : 'No past offers yet'} body={view === 'active' ? 'Offers appear here when a recruiter extends one.' : 'Declined and released offers move here.'} />
      ) : (
        rows.map((o) => (
          <article key={o.id} className={s.offer} aria-labelledby={`of-${o.id}`}>
            <div className={s.offerTop}>
              <Logo text={o.logo} />
              <div className={cx(s.grow, s.stack4)}>
                <div className={s.row}>
                  <h3 id={`of-${o.id}`} className="heading-sm text-primary">
                    {o.role}
                  </h3>
                  <TierBadge tier={o.tier} />
                  <Badge tone={STATE_BADGE[o.state].tone}>{STATE_BADGE[o.state].label}</Badge>
                </div>
                <p className="body-sm text-secondary">
                  {o.company} · {o.location} · {o.workMode}
                </p>
                <div className={cx('body-xs text-tertiary', s.offerFacts)}>
                  <span className="label-md text-primary tabular">{lpa(o.ctc)}</span>
                  <span>
                    <Icon name="file" size={12} /> {o.file}
                  </span>
                  <span>Received {o.received}</span>
                  {o.state === 'pending' && (
                    <span className="text-warning">
                      <Icon name="clock" size={12} /> Respond by {o.respondBy}
                    </span>
                  )}
                </div>
              </div>
              <div className={s.offerActions}>
                <Button size="sm" icon="eye" onClick={() => setLetter(o)}>
                  View
                </Button>
                {o.state === 'pending' && (
                  <>
                    <Button size="sm" onClick={() => setDeclining(o)}>
                      Decline
                    </Button>
                    <Button size="sm" icon="check" onClick={() => setAccepting(o)}>
                      Accept
                    </Button>
                  </>
                )}
              </div>
            </div>
            {o.note && <p className="body-xs text-secondary">{o.note}</p>}
            {o.state === 'pending' && (
              <div className={s.policyNote}>
                <Icon name="info" size={14} />
                <p className="body-xs text-secondary">Policy note: {freezeText(o.tier)}</p>
              </div>
            )}
          </article>
        ))
      )}

      <LetterDialog offer={letter} onClose={() => setLetter(null)} notify={notify} />
      {accepting && <AcceptDialog key={accepting.id} offer={accepting} onClose={() => setAccepting(null)} notify={notify} />}
      {declining && <DeclineDialog key={declining.id} offer={declining} onClose={() => setDeclining(null)} notify={notify} />}
      <CompareDialog open={compare} onClose={() => setCompare(false)} />
      <UploadDialog open={upload} onClose={() => setUpload(false)} notify={notify} />
    </section>
  );
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dayNum = (d: string) => {
  const m = d.match(/(\d+) (\w{3})/);
  return m ? MONTHS.indexOf(m[2]) * 31 + Number(m[1]) : 999;
};

/** Neutral KAI comparison (no recommendation; the student decides). */
function CompareNote({ offers }: { offers: Offer[] }) {
  const [a, b] = [...offers].sort((x, y) => y.ctc - x.ctc);
  const inProc = usePlacements().apps.filter((x) => x.state === 'process').length;
  return (
    <KaiNote
      source={
        <>
          {a.company} pays {lpa(+(a.ctc - b.ctc).toFixed(1))} more ({lpa(a.ctc)} vs {lpa(b.ctc)}) and is {a.tier}; {b.company} is {b.tier}. Accepting {a.company} keeps {a.tier === 'Super-Dream' ? 'nothing else' : TIER_RANK[a.tier] === 2 ? 'Super-Dream drives' : 'Dream and Super-Dream drives'} open, including your {inProc} in-process applications. The {b.company} deadline ({b.respondBy}) is {dayNum(b.respondBy) < dayNum(a.respondBy) ? 'earlier' : 'later'} than the {a.company} one ({a.respondBy}). KAI won’t recommend one: location, role and growth matter differently to everyone, and the choice is yours.
        </>
      }
    >
      {a.company} pays {lpa(+(a.ctc - b.ctc).toFixed(1))} more · {a.tier}
    </KaiNote>
  );
}

function LetterDialog({ offer, onClose, notify }: { offer: Offer | null; onClose: () => void; notify: Notify }) {
  if (!offer) return null;
  return (
    <Dialog
      open
      onClose={onClose}
      width={640}
      title={`Offer letter · ${offer.company}`}
      description={`${offer.file} · received ${offer.received}`}
      footer={
        <>
          <Button onClick={onClose}>Close</Button>
          <Button
            variant="primary"
            icon="download"
            onClick={() => {
              const blob = new Blob([`Offer letter (sample)\n\n${offer.company}\n${offer.role}\nCTC ${lpa(offer.ctc)} per annum\nLocation ${offer.location}\nJoining ${offer.joining}\nRespond by ${offer.respondBy}\n`], { type: 'text/plain' });
              const url = URL.createObjectURL(blob);
              const el = document.createElement('a');
              el.href = url;
              el.download = offer.file.replace(/\.pdf$/, '.txt');
              el.click();
              URL.revokeObjectURL(url);
              notify(`Downloaded a sample copy of ${offer.file}`);
            }}
          >
            Download
          </Button>
        </>
      }
    >
      <div className={s.letter}>
        <p className="caption-overline text-tertiary">Sample preview · the signed PDF is in the placement office record</p>
        <p className="heading-md text-primary">{offer.company}</p>
        <p className="body-sm text-primary">Dear {profile.name},</p>
        <p className="body-sm text-primary">
          We’re pleased to offer you the position of <strong>{offer.role}</strong> at {offer.company}, {offer.location} ({offer.workMode}), joining in {offer.joining} after you complete your B.Tech.
        </p>
        <dl className={s.kvList}>
          <div className={s.kv}>
            <dt className="body-sm text-secondary">Annual CTC</dt>
            <dd className="label-md text-primary">{lpa(offer.ctc)}</dd>
          </div>
          <div className={s.kv}>
            <dt className="body-sm text-secondary">Role type</dt>
            <dd className="body-sm text-primary">{offer.roleType}</dd>
          </div>
          <div className={s.kv}>
            <dt className="body-sm text-secondary">Conditions</dt>
            <dd className="body-sm text-primary">Completing your degree with no active backlogs</dd>
          </div>
          <div className={s.kv}>
            <dt className="body-sm text-secondary">Respond by</dt>
            <dd className="body-sm text-primary">{offer.respondBy}</dd>
          </div>
        </dl>
      </div>
    </Dialog>
  );
}

const ACCEPT_CHECKS = [
  'I’ve read the placement policy (Regular, Dream and Super-Dream rules).',
  'I understand this acceptance changes which drives and offers stay open to me.',
  'I commit to joining this employer if onboarding goes ahead as planned.',
];

function AcceptDialog({ offer, onClose, notify }: { offer: Offer | null; onClose: () => void; notify: Notify }) {
  const st = usePlacements();
  const [checks, setChecks] = useState([false, false, false]);
  const [done, setDone] = useState<null | { released: string[]; closed: string[]; frozen: number }>(null);
  if (!offer) return null;
  const rank = TIER_RANK[offer.tier];
  const willRelease = st.offers.filter((o) => o.id !== offer.id && o.state === 'pending' && TIER_RANK[o.tier] <= rank);
  const willClose = st.apps.filter((a) => a.state === 'process' && TIER_RANK[driveById(a.driveId)!.tier] <= rank);
  return (
    <Dialog
      open
      onClose={onClose}
      width={600}
      title={done ? `Offer accepted · ${offer.company}` : 'Review your offer'}
      description={done ? undefined : `${offer.role} · ${offer.company} · respond by ${offer.respondBy}`}
      footer={
        done ? (
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        ) : (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button
              variant="primary"
              icon="check"
              disabled={!checks.every(Boolean)}
              onClick={() => {
                const before = drives.filter((d) => d.cycle === 'main' && driveStatus(st, d).kind === 'eligible').length;
                placementStore.accept(offer.id);
                const after = drives.filter((d) => d.cycle === 'main' && driveStatus(placementStore.get(), d).kind === 'eligible').length;
                setDone({ released: willRelease.map((o) => o.company), closed: willClose.map((a) => driveById(a.driveId)!.company), frozen: before - after });
                notify(`Offer accepted · ${offer.company}. The placement office was notified.`);
              }}
            >
              Accept offer
            </Button>
          </>
        )
      }
    >
      {done ? (
        <SuccessBlock title={`${offer.role} · ${lpa(offer.ctc)}`}>
          <p className="label-md text-primary">What happened</p>
          <ul className={cx('body-sm text-secondary', s.bullets)}>
            <li>Your acceptance is recorded and the placement office and {offer.company} were notified.</li>
            {done.released.length > 0 && <li>Released under the one-offer rule: {done.released.join(', ')} (moved to Past).</li>}
            {done.closed.length > 0 && <li>Closed under the tier freeze: {done.closed.join(', ')}.</li>}
            <li>{done.frozen} open {done.frozen === 1 ? 'drive is' : 'drives are'} now frozen for you. {offer.tier === 'Super-Dream' ? 'You’re frozen for this cycle.' : `You can still apply to ${offer.tier === 'Regular' ? 'Dream and Super-Dream' : 'Super-Dream'} drives.`}</li>
          </ul>
        </SuccessBlock>
      ) : (
        <>
          <div className={s.offerTop}>
            <Logo text={offer.logo} />
            <div className={cx(s.grow, s.stack4)}>
              <p className="label-md text-primary">{offer.role}</p>
              <p className="body-xs text-tertiary">
                {offer.company} · {offer.location} · valid till {offer.respondBy}
              </p>
            </div>
            <span className={s.stack4} style={{ alignItems: 'flex-end' }}>
              <span className="heading-md text-primary">{lpa(offer.ctc)}</span>
              <TierBadge tier={offer.tier} />
            </span>
          </div>
          <Alert tone="warning" title="Policy reminder">
            {freezeText(offer.tier)} This is final unless the placement cell reverses it.
            {willRelease.length > 0 && ` Your pending ${willRelease.map((o) => o.company).join(', ')} offer will be released.`}
            {willClose.length > 0 && ` In-process applications that close: ${willClose.length}.`}
          </Alert>
          <p className="label-md text-primary">Before you accept, confirm:</p>
          {ACCEPT_CHECKS.map((c, i) => (
            <CheckRow key={c} label={c} checked={checks[i]} onChange={(v) => setChecks((x) => x.map((y, j) => (j === i ? v : y)))}>
              {c}
            </CheckRow>
          ))}
        </>
      )}
    </Dialog>
  );
}

function DeclineDialog({ offer, onClose, notify }: { offer: Offer | null; onClose: () => void; notify: Notify }) {
  const [reason, setReason] = useState('');
  const [sure, setSure] = useState(false);
  const [done, setDone] = useState(false);
  if (!offer) return null;
  return (
    <Dialog
      open
      onClose={onClose}
      width={520}
      title={done ? `Offer declined · ${offer.company}` : `Decline the ${offer.company} offer?`}
      description={done ? undefined : `${offer.role} · ${lpa(offer.ctc)}. Declining can’t be undone from here.`}
      footer={
        done ? (
          <Button variant="primary" onClick={onClose}>
            Done
          </Button>
        ) : (
          <>
            <Button onClick={onClose}>Cancel</Button>
            <Button
              variant="danger"
              disabled={!reason || !sure}
              onClick={() => {
                placementStore.decline(offer.id, reason);
                setDone(true);
                notify(`You declined the ${offer.company} offer`);
              }}
            >
              Decline offer
            </Button>
          </>
        )
      }
    >
      {done ? (
        <SuccessBlock title="Your response is recorded">
          <ul className={cx('body-sm text-secondary', s.bullets)}>
            <li>{offer.company} and the placement office were notified.</li>
            <li>The offer moved to Past, and the application is closed.</li>
            <li>Your other offers and applications are unchanged.</li>
          </ul>
        </SuccessBlock>
      ) : (
        <>
          <label className={s.field}>
            <span className="label-md text-primary">Reason (shared with the placement office)</span>
            <SelectField label="Reason for declining" value={reason} onChange={setReason}>
              <option value="" disabled>
                Choose a reason
              </option>
              {declineReasons.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </SelectField>
          </label>
          <CheckRow label="I understand declining is final." checked={sure} onChange={setSure}>
            I understand declining is final and {offer.company} may not consider me again this cycle.
          </CheckRow>
        </>
      )}
    </Dialog>
  );
}

function CompareDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  const st = usePlacements();
  if (!open) return null;
  const list = st.offers.filter((o) => o.state === 'pending' || o.state === 'accepted');
  const bestTier = Math.max(...list.map((o) => TIER_RANK[o.tier]));
  const bestCtc = Math.max(...list.map((o) => o.ctc));
  const bestAlumni = Math.max(...list.map((o) => o.alumni));
  const Best = () => (
    <Badge tone="success" className={s.best}>
      Best
    </Badge>
  );
  const rows: { label: string; cell: (o: Offer) => ReactNode; best?: (o: Offer) => boolean }[] = [
    { label: 'Tier', cell: (o) => <TierBadge tier={o.tier} />, best: (o) => TIER_RANK[o.tier] === bestTier },
    { label: 'Compensation', cell: (o) => <span className="label-md tabular">{lpa(o.ctc)}</span>, best: (o) => o.ctc === bestCtc },
    { label: 'Role type', cell: (o) => o.roleType },
    { label: 'Location', cell: (o) => `${o.location} · ${o.workMode}` },
    { label: 'Valid till', cell: (o) => (o.state === 'accepted' ? 'Accepted' : o.respondBy) },
    { label: 'Industry', cell: (o) => o.industry },
    { label: 'Alumni working here', cell: (o) => o.alumni, best: (o) => o.alumni === bestAlumni },
    { label: 'Joining', cell: (o) => o.joining },
    { label: 'Eligibility', cell: (o) => o.eligibility },
  ];
  return (
    <Dialog open onClose={onClose} width={760} title="Compare your offers" description={`Side by side · ${list.length} offers. “Best” marks the strongest value in a row; it isn’t a recommendation.`} footer={<Button onClick={onClose}>Close</Button>}>
      <div className={`${t.wrap} ${s.tableScroll}`}>
        <table className={t.table}>
          <thead>
            <tr>
              <th scope="col">Attribute</th>
              {list.map((o) => (
                <th key={o.id} scope="col">
                  {o.company}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <th scope="row" className="label-md text-secondary">
                  {r.label}
                </th>
                {list.map((o) => {
                  const best = r.best?.(o) && list.length > 1 && !list.every((x) => r.best!(x));
                  return (
                    <td key={o.id} className={best ? s.bestCell : undefined}>
                      {r.cell(o)}
                      {best && <Best />}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {list.filter((o) => o.state === 'pending').length >= 2 && <CompareNote offers={list.filter((o) => o.state === 'pending')} />}
      <p className="body-xs text-tertiary">Accepted tier: {acceptedTier(st) ?? 'none'}</p>
    </Dialog>
  );
}

function UploadDialog({ open, onClose, notify }: { open: boolean; onClose: () => void; notify: Notify }) {
  const [company, setCompany] = useState('');
  const [role, setRole] = useState('');
  const [ctc, setCtc] = useState('');
  const [file, setFile] = useState('');
  const [done, setDone] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const reset = () => {
    setCompany('');
    setRole('');
    setCtc('');
    setFile('');
    setDone(false);
  };
  const close = () => {
    reset();
    onClose();
  };
  const valid = company.trim() && role.trim() && Number(ctc) > 0 && file;
  return (
    <Dialog
      open={open}
      onClose={close}
      width={560}
      title={done ? 'Offer submitted for verification' : 'Upload an off-campus offer'}
      description={done ? undefined : 'The placement office verifies it within 2 working days. Verified offers count toward the tier policy.'}
      footer={
        done ? (
          <Button variant="primary" onClick={close}>
            Done
          </Button>
        ) : (
          <>
            <Button onClick={close}>Cancel</Button>
            <Button
              variant="primary"
              icon="upload"
              disabled={!valid}
              onClick={() => {
                placementStore.uploadOffer({ company: company.trim(), role: role.trim(), ctc: Number(ctc), file });
                setDone(true);
                notify(`${company.trim()} offer submitted for verification`);
              }}
            >
              Submit for verification
            </Button>
          </>
        )
      }
    >
      {done ? (
        <SuccessBlock title={`${company} · ${role}`}>
          <ul className={cx('body-sm text-secondary', s.bullets)}>
            <li>Your offer letter ({file}) is with the placement office.</li>
            <li>Verification takes up to 2 working days, so by Fri 4 Dec.</li>
            <li>It shows under Active offers as “Verifying” until then.</li>
          </ul>
        </SuccessBlock>
      ) : (
        <div className={s.fields}>
          <label className={s.field}>
            <span className="label-md text-primary">Company</span>
            <Input aria-label="Company" value={company} onChange={(e) => setCompany(e.target.value)} placeholder="e.g. Atlassian" />
          </label>
          <label className={s.field}>
            <span className="label-md text-primary">Role</span>
            <Input aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)} placeholder="e.g. Software Engineer" />
          </label>
          <label className={s.field}>
            <span className="label-md text-primary">Annual CTC (₹ LPA)</span>
            <Input aria-label="Annual CTC in lakh per annum" inputMode="decimal" value={ctc} onChange={(e) => setCtc(e.target.value.replace(/[^0-9.]/g, ''))} placeholder="e.g. 18" />
          </label>
          <div className={cx(s.field, s.fieldWide)}>
            <span className="label-md text-primary">Offer letter (PDF)</span>
            {file ? (
              <div className={s.fileRow}>
                <Icon name="file" size={16} />
                <span className="body-sm">{file}</span>
                <button type="button" className={cx('label-sm', s.textBtn)} onClick={() => setFile('')}>
                  Remove
                </button>
              </div>
            ) : (
              <div className={s.drop}>
                <Icon name="upload" size={24} />
                <p className="body-sm text-secondary">PDF up to 5 MB</p>
                <input ref={fileRef} type="file" accept="application/pdf" className="visually-hidden" aria-label="Choose offer letter PDF" onChange={(e) => setFile(e.target.files?.[0]?.name ?? '')} />
                <div className={s.row}>
                  <Button size="sm" onClick={() => fileRef.current?.click()}>
                    Choose file
                  </Button>
                  <Button size="sm" onClick={() => setFile(`${(company.trim() || 'Offer').replace(/\s+/g, '_')}_offer_letter.pdf`)}>
                    Use a sample file
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </Dialog>
  );
}
