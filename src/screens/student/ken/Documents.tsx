import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { EmptyState, PageHeader, Tabs, Toast } from '@/components/controls';
import { Badge, IconButton } from '@/components/primitives';
import t from '@/components/table.module.css';
import { DOC_STATUS, studentDocs, type DocStatus, type StudentDoc } from '@/data/student/kenPages.sample';
import s from '@/screens/shared/kenPages.module.css';

type F = 'all' | DocStatus;

/** Certificates a student can ask for, and the office that issues each (sample). */
const CERTS: { name: string; office: string; days: string }[] = [
  { name: 'Bonafide certificate', office: 'Academic office', days: '2 working days' },
  { name: 'Transcript', office: 'Exam cell', days: '5 working days' },
  { name: 'Conduct certificate', office: 'Academic office', days: '2 working days' },
  { name: 'Fee structure letter', office: 'Finance office', days: '1 working day' },
  { name: 'Migration certificate', office: 'Exam cell', days: '7 working days' },
];
const PURPOSES = ['Education loan', 'Internship', 'Scholarship', 'Visa', 'Other'];

/** Documents (Ken42 Document Centre): what the offices asked for, what's with them, what's verified, and what was issued to you. Sample data. */
export function Documents() {
  const [docs, setDocs] = useState<StudentDoc[]>(studentDocs);
  const [f, setF] = useState<F>('all');
  const [toast, setToast] = useState<{ message: string; undo?: StudentDoc[] } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const [asking, setAsking] = useState(false);
  const [cert, setCert] = useState<string | null>(null);
  const [purpose, setPurpose] = useState<string | null>(null);
  const [copies, setCopies] = useState(1);
  const n = (st: DocStatus) => docs.filter((d) => d.status === st).length;
  const rows = docs.filter((d) => f === 'all' || d.status === f);

  const upload = (d: StudentDoc) => {
    const before = docs;
    setDocs((list) => list.map((x) => (x.id === d.id ? { ...x, status: 'office', date: 'Sent today' } : x)));
    setToast({ message: `${d.title} sent to the ${d.by}`, undo: before });
  };

  const request = () => {
    const c = CERTS.find((x) => x.name === cert);
    if (!c || !purpose) return;
    const before = docs;
    setDocs((list) => [{ id: `req-${list.length + 1}`, title: copies > 1 ? `${c.name} × ${copies}` : c.name, purpose, by: c.office, date: 'Asked today', status: 'office' }, ...list]);
    setAsking(false);
    setCert(null);
    setPurpose(null);
    setCopies(1);
    setF('all');
    setToast({ message: `${c.name} requested · ${c.office}, about ${c.days}`, undo: before });
  };

  return (
    <div className={s.page}>
      <PageHeader
        title="Documents"
        actions={
          <Button icon="plus" onClick={() => setAsking((a) => !a)} aria-expanded={asking}>
            Request a certificate
          </Button>
        }
      />
      {asking && (
        <section className={s.book} aria-labelledby="doc-ask">
          <h2 id="doc-ask" className={s.sectionTitle}>
            Request a certificate
          </h2>
          <div className={s.bookRow}>
            <p className={s.bookLabel}>Certificate</p>
            <div className={s.chips} role="group" aria-label="Certificate">
              {CERTS.map((c) => (
                <button key={c.name} type="button" className={`${s.chip} ${cert === c.name ? s.chipOn : ''}`} aria-pressed={cert === c.name} onClick={() => setCert(c.name)}>
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          <div className={s.bookRow}>
            <p className={s.bookLabel}>Purpose</p>
            <div className={s.chips} role="group" aria-label="Purpose">
              {PURPOSES.map((x) => (
                <button key={x} type="button" className={`${s.chip} ${purpose === x ? s.chipOn : ''}`} aria-pressed={purpose === x} onClick={() => setPurpose(x)}>
                  {x}
                </button>
              ))}
            </div>
          </div>
          <div className={s.bookRow}>
            <p className={s.bookLabel}>Copies</p>
            <div className={s.chips} role="group" aria-label="Copies">
              {[1, 2, 3].map((x) => (
                <button key={x} type="button" className={`${s.chip} ${copies === x ? s.chipOn : ''}`} aria-pressed={copies === x} onClick={() => setCopies(x)}>
                  {x}
                </button>
              ))}
            </div>
          </div>
          <div className={s.cardActions}>
            <Button variant="primary" icon="check" onClick={request} disabled={!cert || !purpose}>
              Send request
            </Button>
            <Button onClick={() => setAsking(false)}>Cancel</Button>
          </div>
        </section>
      )}
      <Tabs<F>
        label="Filter documents"
        value={f}
        onChange={setF}
        items={[
          { id: 'all', label: 'All', count: docs.length },
          { id: 'action', label: 'Needs action', count: n('action') },
          { id: 'office', label: 'With the office', count: n('office') },
          { id: 'verified', label: 'Verified', count: n('verified') },
          { id: 'issued', label: 'Issued', count: n('issued') },
        ]}
      />
      {rows.length === 0 ? (
        <EmptyState icon="check" title="Nothing here" />
      ) : (
        <div className={`${t.wrap} ${s.tableScroll}`}>
          <table className={t.table}>
            <thead>
              <tr>
                <th scope="col">Document</th>
                <th scope="col">Office</th>
                <th scope="col">Date</th>
                <th scope="col">Status</th>
                <th scope="col">
                  <span className="visually-hidden">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((d) => (
                <tr key={d.id}>
                  <th scope="row" style={{ fontWeight: 'inherit' }}>
                    <span className={s.cellIcon}>
                      <span className={s.tile} aria-hidden="true">
                        <Icon name={d.status === 'issued' ? 'download' : d.status === 'verified' ? 'check' : 'file'} size={16} />
                      </span>
                      <span className={s.cell}>
                        <span className="label-md text-primary">{d.title}</span>
                        <span className="body-xs text-tertiary">{d.purpose}</span>
                      </span>
                    </span>
                  </th>
                  <td>{d.by}</td>
                  <td className="tabular">{d.date}</td>
                  <td>
                    <Badge tone={DOC_STATUS[d.status].tone}>{DOC_STATUS[d.status].label}</Badge>
                  </td>
                  <td>
                    <div className={s.rowActions}>
                      {d.status === 'action' && (
                        <Button size="sm" variant="primary" icon="upload" onClick={() => upload(d)}>
                          Upload
                        </Button>
                      )}
                      {d.status === 'issued' && <IconButton icon="download" iconSize={16} aria-label={`Download ${d.title}`} onClick={() => setToast({ message: `${d.title} downloaded` })} />}
                      {(d.status === 'verified' || d.status === 'office') && (
                        <IconButton icon="eye" iconSize={16} aria-label={`View ${d.title}`} onClick={() => setToast({ message: 'Preview is not in the prototype yet' })} />
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {toast && <Toast tone="success" message={toast.message} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (setDocs(toast.undo!), setToast(null)) } : undefined} />}
    </div>
  );
}
