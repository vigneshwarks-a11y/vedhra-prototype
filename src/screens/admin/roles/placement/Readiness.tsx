import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Badge } from '@/components/primitives';
import { KaiNote } from '@/components/composites';
import { KpiCards } from '@/components/KpiCards';
import { CAMPUS } from '@/data/admin/group.sample';
import { InfoTip } from '@/components/InfoTip';
import { Dialog, EmptyState, Input, PageHeader, SelectField, SidePanel, Tabs, TextArea } from '@/components/controls';
import t from '@/components/table.module.css';
import { useAdminRole } from '@/screens/admin/adminRole';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import {
  COACH_BELOW,
  FINAL_YEAR,
  PROGRAMMES,
  READY,
  WEIGHTS,
  appsOf,
  coach,
  driveById,
  gapOf,
  kaiPicks,
  programmeById,
  programmeRows,
  readinessOf,
  studentsNow,
  totals,
  usePlacement,
  type FYStudent,
} from '@/data/shared/placement';
import { AppChip, ReadinessChip, nf, useToast } from './parts';
import s from './placement.module.css';

const PAGE = 25;
const WHERE: Record<string, string> = { faculty: 'Dr. Mallika K (faculty mentor)', dept: 'Dr. Suresh Rao, HOD, to pass to the mentor', dean: 'Prof. Lakshmi Rao, Dean, to pass to the school’s mentors' };

/** Readiness (Placement Head): a score per final-year student; picks students to coach */
export function Readiness() {
  usePageBreadcrumb('Placements / Readiness');
  const st = usePlacement();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<'students' | 'programmes'>('students');
  const [prog, setProg] = useState('all');
  const [band, setBand] = useState(params.get('band') ?? 'unplaced');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(0);
  const [picked, setPicked] = useState<string[]>([]);
  const [open, setOpen] = useState<FYStudent | null>(null);
  const [toast, setToast] = useToast();
  const coachOpen = params.get('coach') === '1';
  const students = studentsNow(st);
  const tot = totals(st);

  const rows = useMemo(() => {
    const ql = q.trim().toLowerCase();
    return students
      .filter((x) => prog === 'all' || x.programme === prog)
      .filter((x) => {
        const r = readinessOf(x);
        if (band === 'unplaced') return !x.placed;
        if (band === 'coach') return !x.placed && r < COACH_BELOW;
        if (band === 'nearly') return !x.placed && r >= COACH_BELOW && r < READY;
        if (band === 'ready') return !x.placed && r >= READY;
        if (band === 'placed') return x.placed;
        if (band === 'coached') return !!st.coached[x.id];
        return true;
      })
      .filter((x) => !ql || x.name.toLowerCase().includes(ql) || x.id.toLowerCase().includes(ql))
      .sort((a, b) => readinessOf(a) - readinessOf(b));
  }, [students, prog, band, q, st.coached]);
  const pageRows = rows.slice(page * PAGE, page * PAGE + PAGE);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const openCoach = () => setParams((p) => (p.set('coach', '1'), p));
  const closeCoach = () => setParams((p) => (p.delete('coach'), p));

  return (
    <div className={s.stack}>
      <PageHeader
        title="Readiness"
        subtitle={`${nf(FINAL_YEAR)} final-year students · Ken42 University`}
        actions={
          <Button variant="primary" icon="users" onClick={openCoach}>
            {picked.length ? `Coach ${picked.length} picked` : 'Pick students to coach'}
          </Button>
        }
      />
      <KaiNote>
        {`Average readiness ${students.length ? Math.round(students.map(readinessOf).reduce((a, b) => a + b, 0) / students.length) : 0} of 100. Of ${nf(tot.unplaced)} not yet placed: ${tot.ready} ready · ${tot.nearly} nearly ready · ${tot.coach} need coaching (below ${COACH_BELOW})`}
        <InfoTip label="How readiness is scored" size={14}>{`Out of 100: aptitude ${WEIGHTS.aptitude * 100}%, CGPA ${WEIGHTS.cgpa * 100}%, résumé ${WEIGHTS.resume * 100}%, mock interviews ${WEIGHTS.mock * 100}%, internships ${WEIGHTS.internship * 100}%.`}</InfoTip>
      </KaiNote>
      {/* Outcomes (Explore · Graduate outcomes, R-4.2.11): placed, offers and median CTC, not only readiness */}
      <ReadinessOutcomes placed={tot.placed} pct={tot.pct} offers={tot.offers} need={tot.need} />
      <Tabs
        label="Readiness views"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'students', label: 'By student', count: rows.length },
          { id: 'programmes', label: 'By programme', count: PROGRAMMES.length },
        ]}
      />
      {tab === 'programmes' ? (
        <ByProgramme
          onPick={(id) => {
            setProg(id);
            setBand('coach');
            setTab('students');
            setPage(0);
          }}
        />
      ) : (
        <>
          <div className={s.toolbar}>
            <Input icon="search" aria-label="Search students" placeholder="Name or roll number" value={q} onChange={(e) => (setQ(e.target.value), setPage(0))} width={240} />
            <SelectField label="Programme" value={prog} onChange={(v) => (setProg(v), setPage(0))} active={prog !== 'all'} options={[{ value: 'all', label: 'All programmes' }, ...PROGRAMMES.map((p) => ({ value: p.id, label: p.short }))]} />
            <SelectField
              label="Band"
              value={band}
              onChange={(v) => (setBand(v), setPage(0))}
              active={band !== 'unplaced'}
              options={[
                { value: 'unplaced', label: 'Not yet placed' },
                { value: 'coach', label: `Needs coaching (below ${COACH_BELOW})` },
                { value: 'nearly', label: 'Nearly ready' },
                { value: 'ready', label: 'Ready' },
                { value: 'coached', label: 'Being coached' },
                { value: 'placed', label: 'Placed' },
                { value: 'all', label: 'Everyone' },
              ]}
            />
            <span className={s.spacer} />
            {picked.length > 0 && (
              <Button size="sm" onClick={() => setPicked([])}>
                Clear {picked.length} picked
              </Button>
            )}
          </div>
          {rows.length === 0 ? (
            <EmptyState icon="users" title="No students match" body="Change the programme or band to see more students." />
          ) : (
            <div className={t.wrap} style={{ overflowX: 'auto' }}>
              <table className={`${t.table} ${t.dense}`}>
                <thead>
                  <tr>
                    <th aria-label="Pick" />
                    <th>Student</th>
                    <th>Programme</th>
                    <th className={t.num}>CGPA</th>
                    <th>Readiness</th>
                    <th>Weakest part</th>
                    <th>Mentor</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {pageRows.map((x) => {
                    const c = st.coached[x.id];
                    return (
                      <tr key={x.id} className={`${t.clickable} ${picked.includes(x.id) ? t.selected : ''}`} onClick={() => setOpen(x)}>
                        <td onClick={(e) => e.stopPropagation()}>
                          <Checkbox aria-label={`Pick ${x.name}`} checked={picked.includes(x.id)} disabled={x.placed} onChange={() => toggle(x.id)} />
                        </td>
                        <td>
                          <span className="label-md">{x.name}</span>
                          <span className="body-xs text-tertiary"> · {x.id}</span>
                        </td>
                        <td>
                          {programmeById(x.programme).short} · {x.campus}
                        </td>
                        <td className={t.num}>{x.cgpa.toFixed(1)}</td>
                        <td>
                          <ReadinessChip r={readinessOf(x)} />
                        </td>
                        <td>{x.placed ? '—' : gapOf(x)}</td>
                        <td>{x.mentor}</td>
                        <td>{x.placed ? <Badge tone="success">Placed</Badge> : c ? <Badge tone="info">{`Coaching · ${c.sessions} session${c.sessions === 1 ? '' : 's'}`}</Badge> : x.note ? <Badge tone="warning">{x.note}</Badge> : <span className="text-tertiary">Not placed</span>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {rows.length > PAGE && (
            <div className={s.row}>
              <span className="body-sm text-secondary">
                {page * PAGE + 1} to {Math.min(rows.length, (page + 1) * PAGE)} of {rows.length}
              </span>
              <span className={s.spacer} />
              <Button size="sm" disabled={page === 0} onClick={() => setPage(page - 1)}>
                Previous
              </Button>
              <Button size="sm" disabled={(page + 1) * PAGE >= rows.length} onClick={() => setPage(page + 1)}>
                Next
              </Button>
            </div>
          )}
        </>
      )}
      <StudentPanel s={open} onClose={() => setOpen(null)} />
      <CoachDialog
        open={coachOpen}
        picked={picked}
        onClose={closeCoach}
        onSent={(msg) => {
          setPicked([]);
          closeCoach();
          setToast(msg);
        }}
      />
      {toast}
    </div>
  );
}

function ByProgramme({ onPick }: { onPick: (id: string) => void }) {
  const st = usePlacement();
  const rows = programmeRows(st);
  return (
    <div className={t.wrap} style={{ overflowX: 'auto' }}>
      <table className={t.table}>
        <thead>
          <tr>
            <th>Programme</th>
            <th className={t.num}>Final year</th>
            <th className={t.num}>Placed</th>
            <th className={t.num}>Average readiness</th>
            <th className={t.num}>Not placed, ready</th>
            <th className={t.num}>Need coaching</th>
            <th aria-label="Action" />
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.p.id}>
              <td>
                <span className="label-md">{r.p.short}</span>
                <span className="body-xs text-tertiary"> · {r.p.school}</span>
              </td>
              <td className={t.num}>{r.p.finalYear}</td>
              <td className={t.num}>
                {r.placed} ({r.pct}%)
              </td>
              <td className={t.num}>{r.avg}</td>
              <td className={t.num}>{r.ready}</td>
              <td className={t.num}>{r.coach}</td>
              <td>
                <Button size="sm" onClick={() => onPick(r.p.id)} disabled={!r.coach}>
                  See students
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function StudentPanel({ s: x, onClose }: { s: FYStudent | null; onClose: () => void }) {
  const st = usePlacement();
  if (!x) return null;
  const apps = appsOf(x.id, st);
  const parts: [string, string][] = [
    ['Aptitude', `${x.aptitude}`],
    ['CGPA', x.cgpa.toFixed(2)],
    ['Résumé', `${x.resume}`],
    ['Mock interview', `${x.mock}`],
    ['Internship', x.internship ?? 'None yet'],
  ];
  return (
    <SidePanel open onClose={onClose} title={x.name}>
      <div className={s.stack}>
        <p className="body-sm text-secondary">
          {x.id} · {programmeById(x.programme).name} · {x.campus} · mentor {x.mentor}
        </p>
        <div className={s.row}>
          <span className="body-sm">Readiness</span>
          <ReadinessChip r={readinessOf(x)} />
          {x.placed && <Badge tone="success">Placed</Badge>}
        </div>
        <div className={s.parts}>
          {parts.map(([k, v]) => (
            <div key={k} className={s.part}>
              <span className="body-xs text-tertiary">{k}</span>
              <span className="label-md">{v}</span>
            </div>
          ))}
        </div>
        {!x.placed && <p className="body-sm">KAI suggests: {gapOf(x)}.</p>}
        <h3 className="label-lg">Applications</h3>
        {apps.length === 0 ? (
          <p className="body-sm text-secondary">No applications yet.</p>
        ) : (
          <ul className={s.list}>
            {apps.map((a) => (
              <li key={a.id} className={s.listItem}>
                <span className="body-sm" style={{ flex: 1 }}>
                  {driveById(a.driveId, st)?.company} · {driveById(a.driveId, st)?.role}
                </span>
                <AppChip st={a.status} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </SidePanel>
  );
}

/** Pick students to coach → a task to each mentor (through the HOD or Dean where the mentor has no login) and a plan to the student */
export function CoachDialog({ open, picked, onClose, onSent }: { open: boolean; picked: string[]; onClose: () => void; onSent: (msg: string) => void }) {
  const st = usePlacement();
  const role = useAdminRole();
  const suggestions = kaiPicks(st);
  const initial = picked.length ? picked : suggestions.slice(0, 12).map((x) => x.id);
  const [sel, setSel] = useState<string[] | null>(null);
  const [note, setNote] = useState('');
  const ids = sel ?? initial;
  const list = [...new Set([...initial, ...suggestions.slice(0, 20).map((x) => x.id)])].map((id) => studentsNow(st).find((x) => x.id === id)!).filter(Boolean);
  const chosen = list.filter((x) => ids.includes(x.id));
  const groups = ['faculty', 'dept', 'dean'].map((h) => [h, chosen.filter((x) => x.mentorHolder === h)] as const).filter(([, xs]) => xs.length);
  const send = () => {
    const sent = coach(ids, role.key, note);
    const names = sent.map((h) => (h === 'faculty' ? 'Dr. Mallika K' : h === 'dept' ? 'the HOD' : h === 'dean' ? 'the Dean' : 'Arjun R'));
    setSel(null);
    setNote('');
    onSent(`Sent to ${names.join(', ')}. It is in their Tasks and on their Home.`);
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      width={640}
      title="Pick students to coach"
      description={picked.length ? `${picked.length} students you picked.` : `KAI suggests students below readiness ${COACH_BELOW}, and those with an interview soon and a weak mock score.`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon="send" disabled={!ids.length} onClick={send}>
            {`Send ${ids.length} to their mentors`}
          </Button>
        </>
      }
    >
      <div className={s.stack}>
        {list.length === 0 ? (
          <EmptyState icon="check" title="Everyone below 55 is being coached" body="KAI will suggest more students as readiness changes." />
        ) : (
          <div className={`${t.wrap} ${s.scroll}`}>
            <table className={`${t.table} ${t.dense}`}>
              <tbody>
                {list.map((x) => (
                  <tr key={x.id}>
                    <td>
                      <Checkbox aria-label={`Coach ${x.name}`} checked={ids.includes(x.id)} onChange={() => setSel(ids.includes(x.id) ? ids.filter((i) => i !== x.id) : [...ids, x.id])} />
                    </td>
                    <td>
                      <span className="label-md">{x.name}</span>
                      <span className="body-xs text-tertiary"> · {programmeById(x.programme).short}</span>
                    </td>
                    <td>
                      <ReadinessChip r={readinessOf(x)} />
                    </td>
                    <td>{gapOf(x)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {groups.length > 0 && (
          <ul className={s.list} aria-label="Where the work goes">
            {groups.map(([h, xs]) => (
              <li key={h} className="body-sm">
                {`${xs.length} → ${WHERE[h]}`}
              </li>
            ))}
            {ids.includes('CS23-018') && <li className="body-sm">Arjun R also gets a personal prep plan in his Placements.</li>}
          </ul>
        )}
        <TextArea aria-label="Note to mentors" placeholder="Note to mentors (optional)" value={note} onChange={(e) => setNote(e.target.value)} />
      </div>
    </Dialog>
  );
}

/** Outcomes so far: the same totals as the Placement Head's home, plus median CTC from the campus figures */
function ReadinessOutcomes({ placed, pct, offers, need }: { placed: number; pct: number; offers: number; need: number }) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const ku = (CAMPUS as any[]).filter((c) => c.inst === 'ku');
  const w = ku.reduce((a, c) => a + c.placed, 0);
  const ctc = ku.reduce((a, c) => a + c.placed * c.ctc, 0) / w;
  const ctcPrev = ku.reduce((a, c) => a + c.placed * c.ctcPrev, 0) / w;
  return (
    <KpiCards
      label="Placement outcomes"
      items={[
        { label: 'Placed so far', icon: 'briefcase', value: `${pct}%`, meta: `${nf(placed)} of ${nf(FINAL_YEAR)} · goal 90%`, ring: pct },
        { label: 'Offers made', icon: 'check', value: nf(offers), meta: 'Including multiple offers' },
        { label: 'Median CTC', icon: 'wallet', value: `₹${ctc.toFixed(1)} LPA`, meta: `₹${ctcPrev.toFixed(1)} LPA last year`, metaTone: ctc >= ctcPrev ? 'success' : 'danger' },
        { label: 'Still to place for 90%', icon: 'target', value: nf(Math.max(0, need)), meta: 'Compare campuses in Explore', to: '/admin/explore/domain/graduate-outcomes' },
      ]}
    />
  );
}
