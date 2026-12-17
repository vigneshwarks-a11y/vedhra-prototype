import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { EmptyState, Input, SelectField, Switch } from '@/components/controls';
import { drives, type Drive } from '@/data/student/placements.sample';
import { driveMatch } from '@/data/student/roleSuggestions.sample';
import { driveStatus, lpa, usePlacements } from './store';
import { EligLine, Logo, TierBadge } from './parts';
import s from './placements.module.css';

type Where = 'all' | 'On-campus' | 'Off-campus' | 'Pre-placement';
const WHERE: { id: Where; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'On-campus', label: 'On-campus' },
  { id: 'Off-campus', label: 'Off-campus' },
  { id: 'Pre-placement', label: 'Pre-placement' },
];
type Filter = 'all' | 'match' | 'Super-Dream' | 'Dream' | 'Regular' | 'closing' | 'applied';
const FILTERS: { id: Filter; label: string }[] = [
  { id: 'all', label: 'All drives' },
  { id: 'match', label: 'Best match' },
  { id: 'Super-Dream', label: 'Super-Dream' },
  { id: 'Dream', label: 'Dream' },
  { id: 'Regular', label: 'Regular' },
  { id: 'closing', label: 'Closing soon' },
  { id: 'applied', label: 'Applied' },
];

/** Opportunities: tier/closing filters, "Eligible only" (on by default) with an honest count of what it hides. */
export function Opportunities({ onApply }: { onApply: (driveId: string) => void }) {
  const st = usePlacements();
  const [params] = useSearchParams();
  const [filter, setFilter] = useState<Filter>(params.get('filter') === 'match' ? 'match' : 'all');
  const [eligibleOnly, setEligibleOnly] = useState(true);
  const [where, setWhere] = useState<Where>('all');
  const [q, setQ] = useState('');

  const visibleDrive = (d: Drive) => d.cycle === 'main' || st.apps.some((a) => a.driveId === d.id);
  const pool = drives.filter(visibleDrive).filter((d) => {
    if (q.trim() && !`${d.company} ${d.role} ${d.location}`.toLowerCase().includes(q.trim().toLowerCase())) return false;
    if (where !== 'all' && d.type !== where) return false;
    const k = driveStatus(st, d).kind;
    if (filter === 'closing') return d.daysLeft >= 0 && d.daysLeft <= 5;
    if (filter === 'applied') return k === 'applied';
    if (filter === 'match') return driveMatch(d).pct >= 70;
    if (filter !== 'all') return d.tier === filter;
    return true;
  });
  const blocked = (d: Drive) => ['ineligible', 'frozen', 'notRegistered'].includes(driveStatus(st, d).kind);
  const hidden = eligibleOnly ? pool.filter(blocked) : [];
  const shown = pool.filter((d) => !hidden.includes(d)).sort((a, b) => (filter === 'match' ? driveMatch(b).pct - driveMatch(a).pct : 0) || order(st, a) - order(st, b) || a.daysLeft - b.daysLeft);
  const frozenCount = hidden.filter((d) => driveStatus(st, d).kind === 'frozen').length;
  const notEligible = eligibleOnly ? 0 : pool.filter(blocked).length;
  const whereCount = (w: Where) => drives.filter(visibleDrive).filter((d) => w === 'all' || d.type === w).length;

  return (
    <section aria-labelledby="pl-opps" className={s.stack}>
      <div className={s.toolbar}>
        <div className={s.stack4}>
          <h2 id="pl-opps" className="heading-sm text-primary">
            Placement drives
          </h2>
          <p className="body-xs text-tertiary">
            Showing {shown.length} of {pool.length} · scoped to B.Tech Computer Science, batch 2028
          </p>
        </div>
        <div className={s.row}>
          <SelectField<Where>
            label="Where the drive is"
            value={where}
            onChange={setWhere}
            active={where !== 'all'}
            options={WHERE.map((w) => ({ value: w.id, label: `${w.id === 'all' ? 'All locations' : w.label} · ${whereCount(w.id)}` }))}
          />
          <SelectField<Filter> label="Filter drives" value={filter} onChange={setFilter} active={filter !== 'all'} options={FILTERS.map((f) => ({ value: f.id, label: f.label }))} />
          <Input icon="search" aria-label="Search drives" placeholder="Search company or role" value={q} onChange={(e) => setQ(e.target.value)} width={240} />
          <span className={s.toggle}>
            <Switch checked={eligibleOnly} onChange={setEligibleOnly} label="Eligible only" />
            {/* The words toggle it too (the switch keeps the accessible name) */}
            <span className={`label-md text-primary ${s.toggleText}`} aria-hidden="true" onClick={() => setEligibleOnly((v) => !v)}>
              Eligible only
            </span>
          </span>
        </div>
      </div>
      {hidden.length > 0 && (
        <div className={s.banner} role="status">
          <Icon name="lock" size={16} />
          <p className="body-sm">
            {hidden.length} {hidden.length === 1 ? 'drive is' : 'drives are'} hidden because of eligibility{frozenCount ? ' or tier-freeze' : ''} rules.
          </p>
          <button type="button" className={`label-sm ${s.textBtn}`} onClick={() => setEligibleOnly(false)}>
            Show all
          </button>
        </div>
      )}
      {notEligible > 0 && (
        <div className={`${s.banner} ${s.bannerInfo}`} role="status">
          <Icon name="info" size={16} />
          <p className="body-sm">
            Showing all drives, including {notEligible} you can’t apply to. They’re marked with the rule you don’t meet.
          </p>
          <button type="button" className={`label-sm ${s.textBtn}`} onClick={() => setEligibleOnly(true)}>
            Eligible only
          </button>
        </div>
      )}
      {shown.length === 0 ? (
        <EmptyState icon="search" title="No drives match" body="Try another filter or turn off Eligible only." action={<Button onClick={() => { setFilter('all'); setWhere('all'); setQ(''); setEligibleOnly(false); }}>Clear filters</Button>} />
      ) : (
        <div className={s.grid}>
          {shown.map((d) => (
            <DriveCard key={d.id} d={d} onApply={onApply} />
          ))}
        </div>
      )}
    </section>
  );
}

const order = (st: ReturnType<typeof usePlacements>, d: Drive) => ({ eligible: 0, applied: 1, notRegistered: 2, frozen: 3, ineligible: 4, closed: 5 })[driveStatus(st, d).kind];

function DriveCard({ d, onApply }: { d: Drive; onApply: (id: string) => void }) {
  const st = usePlacements();
  const ds = driveStatus(st, d);
  const closing = d.daysLeft >= 0 && d.daysLeft <= 5;
  const m = driveMatch(d);
  return (
    <article className={s.drive} aria-labelledby={`dr-${d.id}`}>
      <div className={s.driveTop}>
        <Logo text={d.logo} />
        <div className={s.row}>
          {closing && ds.kind !== 'applied' && <span className="label-sm text-warning">Closing soon</span>}
          <TierBadge tier={d.tier} />
        </div>
      </div>
      <div className={s.driveTitle}>
        <p className="body-xs text-secondary">{d.company}</p>
        <h3 id={`dr-${d.id}`} className="heading-sm text-primary">
          {d.role}
        </h3>
        <p className="body-xs text-tertiary">
          {d.location} · {d.workMode}
        </p>
      </div>
      <div className={s.tags}>
        <span className={`label-sm ${s.tag}`}>{d.type}</span>
        <span className={`label-sm ${s.tag}`}>{d.domain}</span>
      </div>
      <div className={s.driveMeta}>
        <span className="heading-md text-primary tabular">{lpa(d.ctc)}</span>
        <span className={`body-xs ${closing ? 'text-warning' : 'text-tertiary'}`}>{ds.kind === 'applied' ? ds.app.status : d.deadline}</span>
      </div>
      <div className={s.driveFoot}>
        <span className={s.row}>
          <span
            className={`label-sm ${s.matchPill} ${m.pct >= 80 ? s.matchHigh : m.pct >= 60 ? s.matchMid : s.matchLow}`}
            title={`Why: ${m.have.slice(0, 3).join(', ')}${m.gap ? ` · gap: ${m.gap}` : ''}`}
          >
            {m.pct}% match
          </span>
          {ds.kind !== 'eligible' && <EligLine st={ds} />}
        </span>
        <div className={s.row}>
          <Button size="sm" to={`/student/placements/drives/${d.id}`} aria-label={`View details: ${d.role} at ${d.company}`}>
            Details
          </Button>
          {ds.kind === 'eligible' && (
            <Button size="sm" onClick={() => onApply(d.id)} aria-label={`Apply: ${d.role} at ${d.company}`}>
              Apply
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}
