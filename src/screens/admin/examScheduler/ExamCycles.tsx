import { Fragment, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { InfoTip } from '@/components/InfoTip';
import { KpiCards, type Kpi } from '@/components/KpiCards';
import { Icon } from '@/components/Icon';
import { Input, PageHeader, SegmentedControl, Toast } from '@/components/controls';
import { Badge, IconButton } from '@/components/primitives';
import { CYCLES, type Level } from '@/data/admin/examSchedule.sample';
import { partOf, useExamSchedule } from '@/store/examSchedule';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { LevelTile, PartBadge } from './shared';
import tb from '@/components/table.module.css';
import s from './examScheduler.module.css';
import { SectionTabs } from '@/screens/admin/intel/IntelKit';

type View = 'all' | 'drafts' | 'published';
const PARTS: Level[] = ['PG', 'UG'];

/**
 * Admin · Exam scheduling · Exam cycles (/admin/exams/cycles). Cycles come from Salesforce; each has a PG and a UG part
 * that is not scheduled, a draft, or published. Scheduling starts in the KAI chat; drafts open on their own page.
 */
export function ExamCycles() {
  usePageBreadcrumb('Exam timetable');
  const st = useExamSchedule();
  const nav = useNavigate();
  const loc = useLocation();
  const [view, setView] = useState<View>('all');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState<string[]>(['c1']);
  const [toast, setToast] = useState<string | null>((loc.state as { toast?: string } | null)?.toast ?? null);

  const rows = useMemo(
    () =>
      CYCLES.map((c) => {
        const parts = PARTS.map((p) => ({ p, n: c.counts[p], ...partOf(c.id, p, st) }));
        const states = parts.map((x) => x.state);
        const status = states.every((x) => x === 'published') ? 'published' : states.some((x) => x !== 'none') ? 'draft' : 'none';
        return { c, parts, status, total: c.counts.PG + c.counts.UG };
      }),
    [st],
  );
  const shown = rows.filter(
    (r) => r.c.name.toLowerCase().includes(q.trim().toLowerCase()) && (view === 'all' || (view === 'drafts' ? r.parts.some((x) => x.state === 'draft') : r.parts.some((x) => x.state === 'published'))),
  );

  const kpis: Kpi[] = [
    { label: 'Exam cycles', icon: 'calendar', value: String(rows.length), meta: 'from Salesforce' },
    { label: 'In progress', icon: 'clock', value: String(rows.filter((r) => r.status === 'draft').length), meta: 'draft open' },
    { label: 'Fully published', icon: 'check', value: String(rows.filter((r) => r.status === 'published').length), metaTone: 'success', meta: 'PG and UG' },
    { label: 'To schedule', icon: 'exam', value: String(rows.reduce((n, r) => n + r.parts.filter((x) => x.state === 'none').reduce((m, x) => m + x.n, 0), 0)), tone: 'warning', meta: 'exams' },
  ];

  const toggle = (id: string) => setOpen((v) => (v.includes(id) ? v.filter((x) => x !== id) : [...v, id]));
  const draftTo = (id: string, p: Level) => `/admin/exams/cycles/${id}/draft?part=${p}`;

  return (
    <div className={s.page}>
      <SectionTabs section="exams" />
      <PageHeader
        title="Exam timetable"
        subtitle="Pick an exam cycle and let KAI draft the timetable. You review the draft, then publish it to students and invigilators."
        kaiLine={false}
        actions={
          <Button variant="ai" to="/admin/kai/exam-schedule">
            Create exam timetable with KAI
          </Button>
        }
      />
      <KpiCards label="Exam cycles" items={kpis} />
      <section className={s.card} aria-label="Exam cycles">
        <div className={s.toolbar}>
          <SegmentedControl<View>
            label="Show"
            value={view}
            onChange={setView}
            items={[
              { id: 'all', label: 'All' },
              { id: 'drafts', label: 'Drafts' },
              { id: 'published', label: 'Published' },
            ]}
          />
          <Input className={s.search} icon="search" aria-label="Search exam cycles" placeholder="Search cycles" value={q} onChange={(e) => setQ(e.target.value)} />
          <span className={`${s.grow} body-sm text-tertiary`}>
            <InfoTip label="About exam cycles">Cycles come from Salesforce. Their dates and exam counts can’t be changed here; the timetable for each part is built and published in Vedhra.</InfoTip>
          </span>
        </div>
        <table className={tb.table} aria-label="Exam cycles">
          <thead>
            <tr>
              <th scope="col">Exam cycle</th>
              <th scope="col">Dates</th>
              <th scope="col" className={tb.num}>
                Exams
              </th>
              <th scope="col">Status</th>
              <th scope="col" aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {shown.map(({ c, parts, status, total }) => {
              const isOpen = open.includes(c.id);
              return (
                <Fragment key={c.id}>
                  <tr>
                    <td>
                      <button type="button" className={`${s.titleRow} ${s.rowTitle} ${s.toggleBtn}`} onClick={() => toggle(c.id)} aria-expanded={isOpen}>
                        <Icon name={isOpen ? 'chevron-down' : 'chevron-right'} size={16} />
                        {c.name}
                      </button>
                    </td>
                    <td className={s.nowrap}>{c.dates}</td>
                    <td className={tb.num}>{total}</td>
                    <td>{status === 'published' ? <Badge tone="success">Published</Badge> : status === 'draft' ? <Badge tone="warning">In progress</Badge> : <Badge tone="neutral">Not scheduled</Badge>}</td>
                    <td></td>
                  </tr>
                  {isOpen &&
                    parts.map((x) => (
                      <tr key={`${c.id}-${x.p}`} className={s.partRow}>
                        <td>
                          <span className={s.partName}>
                            <LevelTile level={x.p} />
                            <span className="body-sm">{x.p === 'PG' ? 'Postgraduate' : 'Undergraduate'}</span>
                          </span>
                        </td>
                        <td />
                        <td className={tb.num}>{x.n}</td>
                        <td>
                          <PartBadge state={x.state} version={x.version} />
                        </td>
                        <td>
                          <span className={s.actions}>
                            {x.state === 'none' && (
                              <Button size="sm" to={`/admin/kai/exam-schedule?cycle=${c.id}&part=${x.p}`}>
                                Schedule
                              </Button>
                            )}
                            {x.state === 'draft' && (
                              <Button size="sm" to={draftTo(c.id, x.p)}>
                                Open draft
                              </Button>
                            )}
                            {x.state === 'published' && <IconButton icon="eye" iconSize={16} aria-label={`View ${x.p} timetable, ${c.name}`} onClick={() => nav(draftTo(c.id, x.p))} />}
                          </span>
                        </td>
                      </tr>
                    ))}
                </Fragment>
              );
            })}
            {!shown.length && (
              <tr>
                <td colSpan={5} className={s.empty}>
                  No cycles match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </div>
  );
}
