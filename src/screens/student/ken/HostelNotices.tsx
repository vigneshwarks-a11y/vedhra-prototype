import { Fragment, useState } from 'react';
import { EmptyState } from '@/components/controls';
import { HostelTabs } from '@/screens/student/hostel/HostelTabs';
import { Badge, IconButton } from '@/components/primitives';
import t from '@/components/table.module.css';
import { hostelMessages } from '@/data/student/kenPages.sample';
import s from '@/screens/shared/kenPages.module.css';

/** Hostel notices (Ken42 · Hostel module, "Fines and notices"): incidents and fines, then every message from the hostel. Sample data. */
export function HostelNotices() {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <div className={s.page}>
      <HostelTabs tab="notices" />

      <section className={s.section} aria-labelledby="hn-fines">
        <h2 id="hn-fines" className={s.sectionTitle}>
          Incidents and fines <Badge tone="success">0</Badge>
        </h2>
        <EmptyState icon="check" title="Nothing is recorded against you" />
      </section>

      <section className={s.section} aria-labelledby="hn-msgs">
        <h2 id="hn-msgs" className={s.sectionTitle}>
          Messages from the hostel <Badge tone="neutral">{hostelMessages.length}</Badge>
        </h2>
        <div className={`${t.wrap} ${s.tableScroll}`}>
          <table className={t.table}>
            <thead>
              <tr>
                <th scope="col">Message</th>
                <th scope="col">From</th>
                <th scope="col">Type</th>
                <th scope="col">Date</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {hostelMessages.map((m) => {
                const isOpen = open === m.title;
                return (
                  <Fragment key={m.title}>
                    <tr>
                      <th scope="row" className="label-md">
                        {m.title}
                      </th>
                      <td>{m.from}</td>
                      <td>
                        <Badge tone={m.channel === 'Notice' ? 'info' : 'neutral'}>{m.channel}</Badge>
                      </td>
                      <td className="tabular">{m.date}</td>
                      <td>
                        <div className={s.rowActions}>
                          <IconButton icon={isOpen ? 'chevron-up' : 'eye'} iconSize={16} aria-expanded={isOpen} aria-label={`${isOpen ? 'Hide' : 'Read'} ${m.title}`} onClick={() => setOpen(isOpen ? null : m.title)} />
                        </div>
                      </td>
                    </tr>
                    {isOpen && (
                      <tr className={s.expand}>
                        <td colSpan={5}>{m.body}</td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
