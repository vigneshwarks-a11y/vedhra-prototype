import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Input, SelectField } from '@/components/controls';
import { Badge, type BadgeTone } from '@/components/primitives';
import { DataSource } from '@/components/dataTrust';
import { CITATION_RECORDS, CITATIONS_SOURCE, CITATIONS_UPDATED, deptLabel, disciplineOfDept, disciplines, holderOf, type CitationStatus } from '@/data/admin/citations.sample';
import { Panel, rk as s } from './rkKit';

const STONE: Record<CitationStatus, BadgeTone> = { Counted: 'success', 'Not linked to author ID': 'warning', 'Self-citations to check': 'info' };

/**
 * Discipline-wise citation breakdown with its supporting records (Garima, 21 Dec). Shared by the QS deep dive
 * (Rankings) and the Dean of Research's Research dashboard so both read one source. Click a discipline to filter
 * the records; records not yet counted route to the place that fixes them (Assign for the Dean of Research,
 * the citations indicator's verification for rankings).
 */
export function CitationBreakdown({ context }: { context: 'qs' | 'research' }) {
  const ds = disciplines();
  const [disc, setDisc] = useState('all');
  const [status, setStatus] = useState<'all' | CitationStatus>('all');
  const [q, setQ] = useState('');
  const max = Math.max(...ds.map((d) => d.share), 1);
  const totalCites = ds.reduce((n, d) => n + d.cites, 0);
  const totalPubs = ds.reduce((n, d) => n + d.pubs, 0);
  const recs = CITATION_RECORDS.filter((r) => (disc === 'all' || disciplineOfDept(r.dept) === disc) && (status === 'all' || r.status === status) && (!q.trim() || `${r.title} ${r.author} ${r.journal} ${deptLabel(r.dept)}`.toLowerCase().includes(q.trim().toLowerCase()))).sort((a, b) => b.cites - a.cites);
  const pick = (id: string) => setDisc(disc === id ? 'all' : id);
  return (
    <div className={s.page} style={{ gap: 16, marginTop: 16 }} data-citations={context}>
      <Panel title="Citations by discipline" sub={`Ken42 University · ${totalCites.toLocaleString('en-IN')} citations on ${totalPubs} papers (${(totalCites / totalPubs).toFixed(1)} per paper) · click a discipline to see its records`} action={<DataSource source={CITATIONS_SOURCE} updated={CITATIONS_UPDATED} />}>
        <div className={s.tableWrap}>
          <table className={s.table} aria-label="Citations by discipline">
            <thead>
              <tr>
                <th>Discipline</th>
                <th className={s.num}>Faculty</th>
                <th className={s.num}>Papers</th>
                <th className={s.num}>Citations</th>
                <th style={{ minWidth: 160 }}>Share of citations</th>
                <th className={s.num}>Per paper</th>
                <th className={s.num}>Per faculty</th>
                {context === 'qs' && <th className={s.num}>Intl collab</th>}
                {context === 'qs' && <th className={s.num}>YoY</th>}
                <th className={s.num}>Not linked</th>
              </tr>
            </thead>
            <tbody>
              {ds.map((d) => (
                <tr key={d.id} aria-selected={disc === d.id} style={{ cursor: 'pointer', background: disc === d.id ? 'var(--bg-brand-subtle, var(--bg-subtle))' : undefined }} onClick={() => pick(d.id)} tabIndex={0} onKeyDown={(e) => e.key === 'Enter' && pick(d.id)}>
                  <td>
                    <button type="button" className={s.link} onClick={(e) => (e.stopPropagation(), pick(d.id))}>
                      {d.label}
                    </button>
                    <span className={s.sub} title={d.depts.map(deptLabel).join(', ')}>
                      {d.depts.length === 1 ? deptLabel(d.depts[0]) : `${d.depts.length} departments`}
                    </span>
                  </td>
                  <td className={s.num}>{d.faculty}</td>
                  <td className={s.num}>{d.pubs}</td>
                  <td className={s.num}>{d.cites.toLocaleString('en-IN')}</td>
                  <td>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className={s.gainBar} style={{ flex: 1 }}>
                        <span style={{ width: `${(d.share / max) * 100}%` }} />
                      </span>
                      <span className="body-xs tabular">{d.share.toFixed(1)}%</span>
                    </span>
                  </td>
                  <td className={s.num}>{d.perPaper.toFixed(1)}</td>
                  <td className={s.num}>{d.perFaculty.toFixed(1)}</td>
                  {context === 'qs' && <td className={s.num}>{d.intl != null ? `${d.intl.toFixed(1)}%` : '—'}</td>}
                  {context === 'qs' && <td className={`${s.num} ${d.yoy != null ? s.up : ''}`}>{d.yoy != null ? `+${d.yoy.toFixed(1)}%` : '—'}</td>}
                  <td className={s.num}>{d.unlinked ? <span className={s.down}>{d.unlinked}</span> : 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Panel>
      <Panel
        title={`Supporting citation records${disc !== 'all' ? ` · ${ds.find((d) => d.id === disc)?.label}` : ''}`}
        sub="Most-cited papers and papers whose citations are not yet counted · self-citations are excluded for QS"
        action={
          <div className={s.headActions}>
            <SelectField label="Discipline" value={disc} onChange={setDisc} active={disc !== 'all'} options={[{ value: 'all', label: 'All disciplines' }, ...ds.map((d) => ({ value: d.id, label: d.label }))]} />
            <SelectField<'all' | CitationStatus> label="Status" value={status} onChange={setStatus} active={status !== 'all'} options={[{ value: 'all', label: 'All status' }, ...(['Counted', 'Not linked to author ID', 'Self-citations to check'] as CitationStatus[]).map((x) => ({ value: x, label: x }))]} />
            <Input icon="search" aria-label="Search citation records" placeholder="Search title, author, journal…" value={q} onChange={(e) => setQ(e.target.value)} width={220} />
          </div>
        }
      >
        <div className={s.tableWrap}>
          <table className={s.table} aria-label="Supporting citation records">
            <thead>
              <tr>
                <th>Paper</th>
                <th>Department</th>
                <th>Journal</th>
                <th className={s.num}>Year</th>
                <th className={s.num}>Citations</th>
                <th className={s.num}>Self</th>
                <th>Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {recs.map((r) => {
                const holder = holderOf(r.author);
                return (
                  <tr key={r.id}>
                    <td>
                      <span className="label-sm">{r.title}</span>
                      <span className={s.sub}>{r.author}</span>
                    </td>
                    <td className="body-sm">{deptLabel(r.dept)}</td>
                    <td className="body-sm">
                      {r.journal} <Badge tone="neutral">{r.quartile}</Badge>
                    </td>
                    <td className={s.num}>{r.year}</td>
                    <td className={s.num}>{r.cites}</td>
                    <td className={s.num}>{r.self}</td>
                    <td>
                      <Badge tone={STONE[r.status]}>{r.status}</Badge>
                    </td>
                    <td className={s.nowrap}>
                      {r.status !== 'Counted' &&
                        (context === 'research' ? (
                          <Link className={s.link} to={`/admin/research/assign?to=${encodeURIComponent(holder ?? `dept:${r.dept}`)}&who=${encodeURIComponent(r.author)}`}>
                            Assign fix →
                          </Link>
                        ) : (
                          <Link className={s.link} to="/admin/rankings/indicator/research-citations">
                            Verify →
                          </Link>
                        ))}
                    </td>
                  </tr>
                );
              })}
              {recs.length === 0 && (
                <tr>
                  <td colSpan={8} className="body-sm text-tertiary">
                    No citation records match.{' '}
                    <button type="button" className={s.link} onClick={() => (setDisc('all'), setStatus('all'), setQ(''))}>
                      Reset filters
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <p className="body-xs text-tertiary" style={{ marginTop: 8 }}>
          Showing {recs.length} of {CITATION_RECORDS.length} supporting records · the full paper-level Scopus export arrives with the live Scopus feed.
        </p>
      </Panel>
    </div>
  );
}
