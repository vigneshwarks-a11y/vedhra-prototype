import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { useKaiLauncher } from '@/layout/KaiContext';
import { allotment, fee, hostelDocs, room } from '@/data/student/hostel.ken.sample';
import { HostelTabs } from './HostelTabs';
import s from './hostel.module.css';

const LAUNCHER = { context: 'About your hostel', suggestions: ['When is the water supply back on Saturday?', 'What are the guest rules?'] as [string, string] };

/** Ken42 Hostel › My hostel: allotment status with its 4 steps, room, hostel fee and verified documents. Sample data. */
export function StudentHostel() {
  useKaiLauncher(LAUNCHER);
  return (
    <div className={s.page}>
      <HostelTabs tab="home" />

      <section className={s.card} aria-labelledby="hs-status">
        <div className={s.cardHead}>
          <div className={s.statusText}>
            <p className="body-xs text-tertiary">
              {allotment.ref} · {allotment.route}
            </p>
            <h2 id="hs-status" className="heading-sm text-primary">
              You are checked in
            </h2>
            <p className="body-sm text-secondary">Since {allotment.since}</p>
          </div>
          <Badge tone="success">Checked in</Badge>
        </div>
        <ol className={s.steps} aria-label="Hostel allotment steps">
          {allotment.steps.map((st) => (
            <li key={st.label} className={s.step}>
              <span className={s.dot} aria-hidden="true">
                <Icon name="check" size={14} />
              </span>
              <span className="label-md text-primary">{st.label}</span>
              <span className="body-xs text-tertiary">{st.meta}</span>
            </li>
          ))}
        </ol>
      </section>

      <div className={s.two}>
        <section className={s.card} aria-labelledby="hs-room">
          <h2 id="hs-room" className={`heading-sm text-primary ${s.cardTitle}`}>
            <Icon name="building" size={20} />
            Your room
          </h2>
          <dl className={s.kv}>
            {room.map((r) => (
              <div key={r.label}>
                <dt className="body-sm text-secondary">{r.label}</dt>
                <dd className="label-md text-primary">{r.value}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className={s.card} aria-labelledby="hs-fee">
          <h2 id="hs-fee" className={`heading-sm text-primary ${s.cardTitle}`}>
            <Icon name="wallet" size={20} />
            Fee
          </h2>
          <dl className={s.kv}>
            {fee.map((r) => (
              <div key={r.label}>
                <dt className="body-sm text-secondary">{r.label}</dt>
                <dd className="label-md text-primary tabular">{r.value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>

      <section className={s.card} aria-labelledby="hs-docs">
        <div className={s.cardHead}>
          <h2 id="hs-docs" className={`heading-sm text-primary ${s.cardTitle}`}>
            <Icon name="file" size={20} />
            Documents
          </h2>
          <span className="body-xs text-tertiary">
            {hostelDocs.length} of {hostelDocs.length} verified
          </span>
        </div>
        <ul className={s.docs}>
          {hostelDocs.map((d) => (
            <li key={d}>
              <span className="body-sm text-primary">{d}</span>
              <Badge tone="success">Verified</Badge>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
