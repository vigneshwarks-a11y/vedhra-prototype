import { useState } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { BackLink, Input, PageHeader, SelectField } from '@/components/controls';
import { Badge, IconButton } from '@/components/primitives';
import { CYCLES } from '@/data/admin/examSchedule.sample';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { saveTemplate, useExamRules, type TemplateSlot } from '@/store/examRules';
import { plural } from './seating';
import tb from '@/components/table.module.css';
import s from './examScheduler.module.css';

const TIMES = Array.from({ length: 27 }, (_, i) => {
  const m = 7 * 60 + i * 30;
  const t = `${String(Math.floor(m / 60)).padStart(2, '0')}:${m % 60 ? '30' : '00'}`;
  return { value: t, label: t };
});
const slotText = (x: TemplateSlot) => `${x.label} ${x.start}–${x.end}`;

/** Admin · Exam scheduling · Slot templates (/admin/exams/templates). A table of templates; view and edit open full pages. */
export function SlotTemplates() {
  usePageBreadcrumb('Exam scheduling / Slot templates');
  const { templates } = useExamRules();
  return (
    <div className={s.page}>
      <PageHeader
        title="Slot templates"
        kaiLine={false}
        actions={
          <Button variant="primary" icon="plus" to="/admin/exams/templates/new">
            Create template
          </Button>
        }
      />
      <section className={s.card}>
        <table className={tb.table} aria-label="Slot templates">
          <thead>
            <tr>
              <th scope="col">Template</th>
              <th scope="col">Slots per day</th>
              <th scope="col" className={tb.num}>
                Days
              </th>
              <th scope="col">Used by</th>
              <th scope="col" aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {templates.map((t) => (
              <tr key={t.id}>
                <td>
                  <span className={s.rowTitle}>{t.name}</span>
                </td>
                <td>
                  <span className={s.rowMain}>
                    {t.slots.map((x) => (
                      <span key={x.id} className={s.nowrap}>
                        {slotText(x)}
                      </span>
                    ))}
                  </span>
                </td>
                <td className={tb.num}>{t.days}</td>
                <td>
                  {t.usedBy.length ? (
                    <span className={s.rowMain}>
                      {t.usedBy.map((c) => (
                        <span key={c}>{CYCLES.find((x) => x.id === c)?.name ?? c}</span>
                      ))}
                    </span>
                  ) : (
                    <Badge tone="neutral">Not used</Badge>
                  )}
                </td>
                <td>
                  <span className={s.actions}>
                    <Link to={`/admin/exams/templates/${t.id}?view=1`} aria-label={`View ${t.name}`}>
                      <Icon name="eye" size={16} />
                    </Link>
                    <Link to={`/admin/exams/templates/${t.id}`} aria-label={`Edit ${t.name}`}>
                      <Icon name="edit" size={16} />
                    </Link>
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}

/** Admin · Exam scheduling · Template form (/admin/exams/templates/new or /:id), a full page. `?view=1` is read-only. */
export function TemplateForm() {
  const { id } = useParams();
  const [qs] = useSearchParams();
  const { templates } = useExamRules();
  const nav = useNavigate();
  const cur = templates.find((t) => t.id === id);
  usePageBreadcrumb(`Exam scheduling / Slot templates / ${cur ? cur.name : 'New template'}`);
  const [name, setName] = useState(cur?.name ?? '');
  const [days, setDays] = useState(String(cur?.days ?? 10));
  const [slots, setSlots] = useState<TemplateSlot[]>(cur?.slots ?? [{ id: 'a', label: 'Morning', start: '09:30', end: '12:30' }]);
  if (id && !cur) return <Navigate to="/admin/exams/templates" replace />;
  const view = !!cur && qs.get('view') === '1';

  const upd = (sid: string, p: Partial<TemplateSlot>) => setSlots(slots.map((x) => (x.id === sid ? { ...x, ...p } : x)));
  const valid = name.trim() && Number(days) > 0 && slots.length > 0 && slots.every((x) => x.label.trim() && x.start < x.end);
  const save = () => {
    if (!valid) return;
    saveTemplate({ id: cur?.id, name: name.trim(), days: Number(days), slots });
    nav('/admin/exams/templates');
  };

  return (
    <div className={s.page}>
      <BackLink to="/admin/exams/templates">Slot templates</BackLink>
      <PageHeader
        title={cur ? cur.name : 'Create template'}
        kaiLine={false}
        actions={
          view ? (
            <Button icon="edit" to={`/admin/exams/templates/${cur!.id}`}>
              Edit
            </Button>
          ) : undefined
        }
      />
      <section className={`${s.card} ${s.pad}`}>
        {view ? (
          <dl className={s.facts}>
            <div>
              <dt>Days</dt>
              <dd>{cur!.days}</dd>
            </div>
            <div>
              <dt>Slots per day</dt>
              <dd>{cur!.slots.map(slotText).join(' · ')}</dd>
            </div>
            <div>
              <dt>Used by</dt>
              <dd>{cur!.usedBy.length ? plural(cur!.usedBy.length, 'cycle') : 'Not used'}</dd>
            </div>
          </dl>
        ) : (
          <>
            <div className={s.fields}>
              <label className={s.field}>
                <span className="label-md text-primary">Name</span>
                <Input aria-label="Template name" value={name} onChange={(e) => setName(e.target.value)} width={320} />
              </label>
              <label className={s.field}>
                <span className="label-md text-primary">Exam days</span>
                <Input aria-label="Exam days" inputMode="numeric" value={days} onChange={(e) => setDays(e.target.value.replace(/\D/g, ''))} width={96} />
              </label>
            </div>
            <h2 className={s.h} style={{ marginTop: 'var(--space-20)' }}>
              Slots per day
            </h2>
            <ul className={s.list}>
              {slots.map((x) => (
                <li key={x.id}>
                  <Input aria-label="Slot name" value={x.label} onChange={(e) => upd(x.id, { label: e.target.value })} width={180} />
                  <SelectField label="Start" value={x.start} onChange={(v) => upd(x.id, { start: v })} options={TIMES} />
                  <span className="text-tertiary">to</span>
                  <SelectField label="End" value={x.end} onChange={(v) => upd(x.id, { end: v })} options={TIMES} />
                  {x.start >= x.end && <span className="body-sm text-danger">End must be after start</span>}
                  <IconButton icon="delete" iconSize={16} aria-label={`Remove ${x.label || 'slot'}`} disabled={slots.length === 1} onClick={() => setSlots(slots.filter((y) => y.id !== x.id))} />
                </li>
              ))}
            </ul>
            <div className={s.btnRow}>
              <Button size="sm" icon="plus" onClick={() => setSlots([...slots, { id: `s${Date.now()}`, label: '', start: '14:00', end: '17:00' }])}>
                Add slot
              </Button>
            </div>
            <div className={s.btnRow}>
              <Button variant="primary" disabled={!valid} onClick={save}>
                Save template
              </Button>
              <Button to="/admin/exams/templates">Cancel</Button>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
