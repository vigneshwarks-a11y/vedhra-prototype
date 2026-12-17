import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { BackLink, EmptyState, Input, PageHeader, SelectField, Toast } from '@/components/controls';
import { Pager, usePaged } from '@/components/Pager';
import tb from '@/components/table.module.css';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKaiLauncher } from '@/layout/KaiContext';
import { clubFilters, discoverClubs, moreClubs } from '@/data/student/campus.sample';
import { campus as c } from '../campus/parts';
import s from '../events/events.module.css';

type Cat = (typeof clubFilters)[number];
type Join = 'All' | 'Open to join' | 'Needs an application' | 'Joined';
const JOIN: Join[] = ['All', 'Open to join', 'Needs an application', 'Joined'];
const LAUNCHER = { context: 'All clubs on campus', suggestions: ['Which clubs meet when I’m free?', 'Which clubs count for activity points?'] as [string, string] };

const ALL = [...discoverClubs, ...moreClubs.filter((m) => !discoverClubs.some((d) => d.id === m.id))].map((o) => {
  const [, members] = o.org.split(' · ');
  return { ...o, members: parseInt(members, 10) || 0 };
});
const joinKind = (label?: string): Join => (label === 'Joined' ? 'Joined' : label === 'Open' ? 'Open to join' : 'Needs an application');

/** S16.2 All clubs: every club on campus as a table, with category, joining and search filters. Opened from Club Activity › Discover › View all. */
export function AllClubs() {
  usePageBreadcrumb('Club Activity / All clubs');
  useKaiLauncher(LAUNCHER);
  const [cat, setCat] = useState<Cat>('All');
  const [join, setJoin] = useState<Join>('All');
  const [q, setQ] = useState('');
  const [asked, setAsked] = useState<Record<string, 'Joined' | 'Applied'>>({});
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const needle = q.trim().toLowerCase();
  const shown = ALL.filter(
    (o) => (cat === 'All' || o.category === cat) && (join === 'All' || joinKind(o.status?.label) === join) && (!needle || `${o.title} ${o.details}`.toLowerCase().includes(needle)),
  );
  const paged = usePaged(shown, [cat, join, needle]);

  const act = (o: (typeof ALL)[number]) => {
    const prev = asked;
    const next = o.action === 'Apply' ? 'Applied' : 'Joined';
    setAsked({ ...asked, [o.id]: next });
    setToast({ msg: next === 'Applied' ? `Application started for ${o.title}` : `You joined ${o.title}`, undo: () => setAsked(prev) });
  };

  return (
    <div className={c.page}>
      <BackLink to="/student/clubs">Club Activity</BackLink>
      <PageHeader title="All clubs" subtitle={`${ALL.length} clubs on campus`} />

      <div className={s.tools}>
        <div className={s.filters}>
          <SelectField<Cat> label="Category" value={cat} onChange={setCat} active={cat !== 'All'} options={clubFilters.map((f) => ({ value: f, label: f === 'All' ? 'All categories' : f }))} />
          <SelectField<Join> label="Joining" value={join} onChange={setJoin} active={join !== 'All'} options={JOIN.map((j) => ({ value: j, label: j === 'All' ? 'Any way to join' : j }))} />
          {(cat !== 'All' || join !== 'All' || q) && (
            <button type="button" className={`label-sm ${s.clear}`} onClick={() => (setCat('All'), setJoin('All'), setQ(''))}>
              Clear filters
            </button>
          )}
        </div>
        <div className={s.search}>
          <Input aria-label="Search clubs" placeholder="Search clubs" value={q} onChange={(e) => setQ(e.target.value)} />
        </div>
      </div>

      {shown.length === 0 ? (
        <EmptyState icon="users" title="No clubs match" body="Try another category, or clear the search." />
      ) : (
        <div className={tb.wrap}>
          <table className={tb.table} aria-label="All clubs">
            <thead>
              <tr>
                <th scope="col">Club</th>
                <th scope="col">Category</th>
                <th scope="col">Meets</th>
                <th scope="col" className={s.right}>
                  Members
                </th>
                <th scope="col">Status</th>
                <th scope="col">
                  <span className="visually-hidden">Action</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {paged.rows.map((o) => {
                const done = asked[o.id];
                const joined = o.status?.label === 'Joined' || done === 'Joined';
                const status = done ? { label: done, tone: 'success' as const } : o.status;
                return (
                  <tr key={o.id}>
                    <td>
                      <span className={s.evCell}>
                        <span className={`label-sm ${s.evInit}`} aria-hidden="true">
                          {o.initials}
                        </span>
                        <span className={s.evText}>
                          <span className="label-md text-primary">{o.title}</span>
                          {o.reason && <span className={`body-xs ${s.evReason}`}>{o.reason}</span>}
                        </span>
                      </span>
                    </td>
                    <td className="body-sm">{o.category}</td>
                    <td className="body-sm">{o.details}</td>
                    <td className={`${s.right} tabular`}>{o.members + (done === 'Joined' ? 1 : 0)}</td>
                    <td>{status && <Badge tone={status.tone}>{status.label}</Badge>}</td>
                    <td className={s.right}>
                      {joined || done ? (
                        <Button size="sm" variant="secondary" icon="check" disabled>
                          {done ?? 'Joined'}
                        </Button>
                      ) : o.action === 'Details' ? (
                        <Button size="sm" variant="secondary" to="/student/clubs?tab=discover">
                          Details
                        </Button>
                      ) : (
                        <Button size="sm" variant="secondary" icon="plus" className={s.rsvpBtn} onClick={() => act(o)}>
                          {o.action}
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <Pager paged={paged} noun="clubs" />
      {toast && <Toast tone="success" message={toast.msg} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}
