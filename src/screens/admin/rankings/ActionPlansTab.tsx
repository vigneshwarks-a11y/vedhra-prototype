import { useState } from 'react';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Card, CardHeader } from '@/components/composites';
import { Dialog, Input, SegmentedControl, SelectField } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { Badge, Progress } from '@/components/primitives';
import type { AdminRole } from '@/screens/admin/adminRole';
import { addAction, addUpdate, progressOf, statusOf, toggleStep, useAccreditation } from './accreditationStore';
import { useAssignments, whereLabel } from '@/screens/admin/assign/assignStore';
import { ownerRole, requestEvidence } from '@/screens/admin/journeys/ranking/rankingJourney';
import r from './reportsTab.module.css';

/**
 * Ranking and Accreditation · Action plans: every action that moves NAAC or NIRF, with owner, due date, status,
 * progress, steps and updates (KenAccredit "Action plans tracks every one"). An HOD sees their department's actions.
 */
type Filter = 'all' | 'NAAC' | 'NIRF' | 'behind';

export function ActionPlansTab({ role, notify }: { role: AdminRole; notify: (m: string) => void }) {
  const { actions } = useAccreditation();
  const ast = useAssignments();
  // Ranking programme (journey 3): the VC, Chairman and Dean send an action to its owner as a task
  const canSend = ['vc', 'super', 'dean'].includes(role.key);
  const [filter, setFilter] = useState<Filter>('all');
  const [open, setOpen] = useState<string | null>(actions[0]?.id ?? null);
  const [note, setNote] = useState('');
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState({ title: '', fw: 'NAAC' as 'NAAC' | 'NIRF', area: '', owner: '', due: '', steps: '' });

  const mine = actions.filter((a) => role.key !== 'dept' || a.dept);
  const list = mine.filter((a) => (filter === 'all' ? true : filter === 'behind' ? statusOf(a) === 'Behind' : a.fw === filter));
  const behind = mine.filter((a) => statusOf(a) === 'Behind').length;

  return (
    <Card>
      <CardHeader
        title={`Action plans · ${mine.length}`}
        action={
          <span className={r.filters}>
            <Button size="sm" variant="ai" to="/admin/kai/accreditation">
              Ask KAI
            </Button>
            <Button size="sm" variant="primary" icon="plus" onClick={() => setAdding(true)}>
              New action
            </Button>
          </span>
        }
      />
      <div className={r.filters} style={{ marginBottom: 8 }}>
        <SegmentedControl<Filter>
          label="Show"
          value={filter}
          onChange={setFilter}
          items={[
            { id: 'all', label: 'All' },
            { id: 'NAAC', label: 'NAAC' },
            { id: 'NIRF', label: 'NIRF' },
            { id: 'behind', label: `Behind · ${behind}` },
          ]}
        />
      </div>
      <div className={r.plan}>
        <div className={`${r.planHead} caption-overline text-tertiary`} style={{ cursor: 'default', paddingBottom: 6 }}>
          <span>Action</span>
          <span>Owner</span>
          <span>Due</span>
          <span>Progress</span>
          <span>Status</span>
        </div>
        {list.map((a) => {
          const st = statusOf(a);
          const p = progressOf(a);
          const isOpen = open === a.id;
          return (
            <div key={a.id} className={r.planRow}>
              <button type="button" className={r.planHead} aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : a.id)}>
                <span>
                  <span className={`label-md ${r.clip}`}>{a.title}</span>
                  <span className={`body-xs text-tertiary ${r.clip}`}>
                    {a.fw} · {a.area}
                    {a.taskId && ast[a.taskId] ? ` · In Tasks: ${whereLabel(ast[a.taskId], ast)}` : ''}
                  </span>
                </span>
                <span className={`body-sm ${r.clip}`}>{a.owner}</span>
                <span className="body-sm">{a.due}</span>
                <Progress value={p * 100} tone={st === 'Done' ? 'success' : st === 'Behind' ? 'danger' : 'neutral'} label={`${a.title} progress`} />
                <Badge tone={st === 'Done' ? 'success' : st === 'Behind' ? 'danger' : 'info'}>{st}</Badge>
              </button>
              {isOpen && (
                <div className={r.planBody}>
                  <div>
                    <p className="label-sm text-secondary" style={{ marginBottom: 8 }}>
                      Steps · {a.steps.filter((s) => s.done).length} of {a.steps.length} done
                    </p>
                    <ul className={r.steps}>
                      {a.steps.map((s, i) => (
                        <li key={i} className={r.step}>
                          <Checkbox aria-label={s.text} checked={s.done} onChange={() => toggleStep(a.id, i)} />
                          <span className={`body-sm ${s.done ? r.done : ''}`}>{s.text}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className={r.updates}>
                    <p className="label-sm text-secondary">Updates</p>
                    <div className={r.addRow}>
                      <Input aria-label="Add an update" placeholder="Add an update for this action" value={note} onChange={(e) => setNote(e.target.value)} />
                      <Button
                        size="sm"
                        disabled={!note.trim()}
                        onClick={() => {
                          addUpdate(a.id, role.name, note.trim());
                          setNote('');
                          notify('Update added. The owner and IQAC see it.');
                        }}
                      >
                        Add
                      </Button>
                    </div>
                    {a.updates.length === 0 && <p className="body-sm text-tertiary">No updates yet.</p>}
                    {a.updates.slice(0, 3).map((u, i) => (
                      <div key={i} className={r.upd}>
                        <span className="body-sm">{u.text}</span>
                        <span className="body-xs text-tertiary">
                          {u.who} · {new Date(u.at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                        </span>
                      </div>
                    ))}
                    <span className={r.filters}>
                      <Button size="sm" icon="send" onClick={() => notify(`Reminder sent to ${a.owner.split(' · ')[0]} with the open steps.`)}>
                        Remind the owner
                      </Button>
                      {canSend && ownerRole(a.owner) && !(a.taskId && ast[a.taskId]?.status === 'open') && st !== 'Done' && (
                        <Button
                          size="sm"
                          variant="primary"
                          onClick={() => {
                            const sent = requestEvidence([a], role.key);
                            notify(sent.length ? `Evidence requested from ${sent[0]}. It is in their Tasks and on their Home.` : 'Already with the owner.');
                          }}
                        >
                          Request evidence
                        </Button>
                      )}
                    </span>
                  </div>
                </div>
              )}
            </div>
          );
        })}
        {list.length === 0 && (
          <p className="body-sm text-tertiary" style={{ padding: 12 }}>
            <Icon name="check" size={16} /> Nothing here.
          </p>
        )}
      </div>

      <Dialog
        open={adding}
        onClose={() => setAdding(false)}
        width={560}
        title="New action"
        description="One line per step. KAI reminds the owner before the due date."
        footer={
          <>
            <Button onClick={() => setAdding(false)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!draft.title.trim() || !draft.owner.trim()}
              onClick={() => {
                addAction({
                  fw: draft.fw,
                  area: draft.area || (draft.fw === 'NAAC' ? 'NAAC' : 'NIRF'),
                  title: draft.title.trim(),
                  owner: draft.owner.trim(),
                  due: draft.due || 'No date',
                  dept: role.key === 'dept',
                  steps: draft.steps
                    .split('\n')
                    .map((t) => t.trim())
                    .filter(Boolean)
                    .map((text) => ({ text, done: false })),
                });
                setAdding(false);
                setDraft({ title: '', fw: 'NAAC', area: '', owner: '', due: '', steps: '' });
                notify('Action added to the plan.');
              }}
            >
              Add action
            </Button>
          </>
        }
      >
        <div className={r.form}>
          <label className={r.field}>
            <span className="label-sm">What needs to happen</span>
            <Input aria-label="Action" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          </label>
          <SelectField<'NAAC' | 'NIRF'> label="Framework" value={draft.fw} onChange={(fw) => setDraft({ ...draft, fw })} options={[{ value: 'NAAC', label: 'NAAC' }, { value: 'NIRF', label: 'NIRF' }]} />
          <label className={r.field}>
            <span className="label-sm">Criterion or parameter</span>
            <Input aria-label="Criterion or parameter" placeholder="e.g. Criterion 3 · Research" value={draft.area} onChange={(e) => setDraft({ ...draft, area: e.target.value })} />
          </label>
          <label className={r.field}>
            <span className="label-sm">Owner</span>
            <Input aria-label="Owner" value={draft.owner} onChange={(e) => setDraft({ ...draft, owner: e.target.value })} />
          </label>
          <label className={r.field}>
            <span className="label-sm">Due</span>
            <Input aria-label="Due" placeholder="e.g. 31 Jan 2027" value={draft.due} onChange={(e) => setDraft({ ...draft, due: e.target.value })} />
          </label>
          <label className={r.field}>
            <span className="label-sm">Steps</span>
            <textarea aria-label="Steps" rows={3} value={draft.steps} onChange={(e) => setDraft({ ...draft, steps: e.target.value })} style={{ font: 'inherit', padding: 8, borderRadius: 8, border: '1px solid var(--border-default)' }} />
          </label>
        </div>
      </Dialog>
    </Card>
  );
}
