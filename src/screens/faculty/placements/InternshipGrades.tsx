import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Avatar, Badge, Progress } from '@/components/primitives';
import { Input, PageHeader, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { CYCLES, type GradeCycle, type GradeRow, type GradeState } from '@/data/internships.sample';
import s from './internships.module.css';

const STATE: Record<GradeState, { label: string; tone: 'success' | 'info' | 'warning' }> = {
  posted: { label: 'Posted', tone: 'success' },
  waiting: { label: 'With the office', tone: 'info' },
  due: { label: 'Marks due', tone: 'warning' },
};

const count = (c: GradeCycle, st: GradeState) => c.rows.filter((r) => r.state === st).length;
const entered = (c: GradeCycle) => Math.round((c.rows.filter((r) => r.state !== 'due').length / c.rows.length) * 100);

/** Faculty · Placements · Internship grades (Ken42): one card per internship cycle; open a cycle to enter marks inline. */
export function InternshipGrades() {
  usePageBreadcrumb('Placements / Internship grades');
  const [params, setParams] = useSearchParams();
  const [cycles, setCycles] = useState<GradeCycle[]>(CYCLES);
  const openId = params.get('cycle');
  const open = cycles.find((c) => c.id === openId) ?? null;
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const toggle = (id: string) => setParams(openId === id ? {} : { cycle: id }, { replace: true });
  const save = (id: string, rows: GradeRow[], sent: number) => {
    const before = cycles;
    setCycles((list) => list.map((c) => (c.id === id ? { ...c, rows } : c)));
    setToast({ message: `${sent} ${sent === 1 ? 'mark' : 'marks'} sent to the placement office`, undo: () => setCycles(before) });
  };

  return (
    <div className={s.page}>
      <PageHeader title="Internship grades" kaiLine={false} />
      <div className={s.cycles}>
        {cycles.map((c) => {
          const pct = entered(c);
          const due = count(c, 'due');
          return (
            <button key={c.id} type="button" className={`${s.cycle} ${openId === c.id ? s.cycleOn : ''}`} aria-expanded={openId === c.id} onClick={() => toggle(c.id)}>
              <span className={s.cycleHead}>
                <span className={`${s.tile} ${due ? s.tileWarn : s.tileOk}`} aria-hidden="true">
                  <Icon name={due ? 'edit' : 'check'} size={16} />
                </span>
                <span className={s.cycleName}>
                  <span className="heading-sm text-primary">{c.name}</span>
                  <span className="body-xs text-tertiary">{c.window}</span>
                </span>
                <Badge tone={c.open ? 'success' : 'neutral'}>{c.open ? 'Running' : 'Closed'}</Badge>
              </span>
              <span className={s.pct}>
                <span className="body-xs text-secondary">Marks entered</span>
                <span className={`label-md text-primary ${s.num}`}>{pct}%</span>
              </span>
              <Progress value={pct} tone={pct === 100 ? 'success' : 'warning'} label={`${c.name} marks entered`} />
              <span className={s.pills}>
                <span className={s.pill}>
                  <strong>{count(c, 'posted')}</strong> posted
                </span>
                <span className={s.pill}>
                  <strong>{count(c, 'waiting')}</strong> with the office
                </span>
                <span className={s.pill}>
                  <strong>{due}</strong> marks due
                </span>
              </span>
            </button>
          );
        })}
      </div>
      {open && <MarksTable key={open.id} cycle={open} onSave={save} />}
      {toast && <Toast message={toast.message} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}

function MarksTable({ cycle, onSave }: { cycle: GradeCycle; onSave: (id: string, rows: GradeRow[], sent: number) => void }) {
  const [draft, setDraft] = useState<Record<string, string>>(() => Object.fromEntries(cycle.rows.map((r) => [r.id, r.marks?.toString() ?? ''])));
  const valid = (v: string) => v !== '' && Number(v) >= 0 && Number(v) <= 100;
  const changed = cycle.rows.filter((r) => r.state !== 'posted' && valid(draft[r.id]) && Number(draft[r.id]) !== r.marks);
  const bad = cycle.rows.some((r) => draft[r.id] !== '' && !valid(draft[r.id]));
  const order: Record<GradeState, number> = { due: 0, waiting: 1, posted: 2 };
  const rows = [...cycle.rows].sort((a, b) => order[a.state] - order[b.state]);

  const save = () => {
    const ids = new Set(changed.map((r) => r.id));
    onSave(
      cycle.id,
      cycle.rows.map((r) => (ids.has(r.id) ? { ...r, marks: Number(draft[r.id]), state: 'waiting' } : r)),
      ids.size,
    );
  };

  return (
    <section className={s.card} aria-labelledby="marks-title">
      <div className={s.cardHead}>
        <h2 id="marks-title" className={s.cardTitle}>
          {cycle.name}
          <span className="body-xs text-tertiary">out of 100</span>
        </h2>
        <Button variant="primary" size="sm" disabled={changed.length === 0 || bad} onClick={save}>
          {changed.length ? `Send ${changed.length} to office` : 'Send to office'}
        </Button>
      </div>
      <div className={`${t.wrap} ${s.tableScroll}`}>
        <table className={t.table}>
          <thead>
            <tr>
              <th scope="col">Intern</th>
              <th scope="col">Company</th>
              <th scope="col">Mentor marks</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => {
              const v = draft[r.id];
              const invalid = v !== '' && !valid(v);
              return (
                <tr key={r.id}>
                  <td>
                    <span className={s.person}>
                      <Avatar initials={r.initials} size="sm" />
                      <span className={s.personText}>
                        <span className="label-md">{r.name}</span>
                        <span className="body-xs text-tertiary">{r.roll}</span>
                      </span>
                    </span>
                  </td>
                  <td>{r.company}</td>
                  <td>
                    {r.state === 'posted' ? (
                      <span className={`label-md ${s.num}`}>{r.marks}</span>
                    ) : (
                      <Input
                        aria-label={`Marks for ${r.name}`}
                        aria-invalid={invalid || undefined}
                        className={s.marks}
                        inputMode="numeric"
                        placeholder="—"
                        value={v}
                        onChange={(e) => setDraft((d) => ({ ...d, [r.id]: e.target.value.replace(/[^0-9]/g, '').slice(0, 3) }))}
                      />
                    )}
                    {invalid && <span className="body-xs text-danger"> 0–100</span>}
                  </td>
                  <td>
                    <Badge tone={STATE[r.state].tone}>{STATE[r.state].label}</Badge>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
