import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { usePlacements } from './store';
import s from './placements.module.css';

const STATUS = { none: { label: 'No proof yet', tone: 'warning' }, review: { label: 'Under review', tone: 'info' }, approved: { label: 'Approved', tone: 'success' } } as const;

/** Requirements & proofs: mandatory internship requirements with their proof status. */
export function Requirements() {
  const st = usePlacements();
  return (
    <section aria-labelledby="pl-req" className={s.stack}>
      <div className={s.toolbar}>
        <div className={s.stack4}>
          <h2 id="pl-req" className="heading-sm text-primary">
            Requirements and proofs
          </h2>
        </div>
        <Button icon="upload" to="/student/placements/proofs/new">
          Submit internship proof
        </Button>
      </div>
      <div className={s.reqs}>
        {st.requirements.map((r) => (
          <article key={r.id} className={s.req} aria-labelledby={`rq-${r.id}`}>
            <div className={s.rowBetween}>
              <span className="caption-overline text-tertiary">Mandatory requirement</span>
              <Badge tone={STATUS[r.status].tone}>{STATUS[r.status].label}</Badge>
            </div>
            <h3 id={`rq-${r.id}`} className="heading-sm text-primary">
              {r.title}
            </h3>
            <dl className={s.kvList}>
              <div className={s.kv}>
                <dt className="body-sm text-secondary">Duration</dt>
                <dd className="body-sm text-primary">{r.duration}</dd>
              </div>
              <div className={s.kv}>
                <dt className="body-sm text-secondary">Deadline</dt>
                <dd className="body-sm text-primary">{r.deadline}</dd>
              </div>
              <div className={s.kv}>
                <dt className="body-sm text-secondary">Allowed organisations</dt>
                <dd className="body-sm text-primary">{r.allowed}</dd>
              </div>
            </dl>
            <div className={s.reqFoot}>
              {r.proof ? (
                <div className={s.proofBox}>
                  <p className="label-md text-primary">
                    <Icon name="file" size={14} /> {r.proof.org} · {r.proof.role}
                  </p>
                  <p className="body-xs text-secondary">
                    {r.proof.dates} · {r.proof.file}
                  </p>
                  <p className="body-xs text-tertiary">{r.proof.on}</p>
                </div>
              ) : (
                <>
                  <p className="body-sm text-secondary">No proof submitted yet.</p>
                  <Button size="sm" icon="upload" to={`/student/placements/proofs/new?req=${r.id}`} aria-label={`Submit proof: ${r.title}`}>
                    Submit proof
                  </Button>
                </>
              )}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
