/* eslint-disable @typescript-eslint/no-explicit-any */
import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Dialog } from '@/components/controls';
import { chairParts } from '@/screens/admin/chair/chairApi';
import { CATEGORIES } from './priorityData';
import { INST, SCHOOLS } from '@/data/admin/group.sample';
import { scopeLabel, scopeParts as parts } from '@/store/scope';

const scopeParts = (sc: string) => {
  const x = parts(sc);
  return { scopeInst: x.institution ?? '', scopeDept: x.department ?? '', scopeProg: x.programme ?? '' };
};
import { OWNERS, STATUS, STATUS_CHOICES, canFull, type Edit, type Objective, type StatusKind } from './priorityStore';
import s from '@/screens/admin/explore/explore.module.css';

/**
 * Rubina's "Add priority" / "Update priority" dialog: Title, Category, Owner, Current status, Target ("Targets should
 * name a period and a benchmark."), Progress note, and on update a Status select. Garima (21 Dec): every field of the
 * table is editable: category, owner, baseline, current value, target, progress, deadline and status.
 * A measured objective (a Strategic Goal or a worked-out objective) edits its figures as numbers in its own unit, and
 * its progress follows from baseline, current and target (shown live as you type); a hand-added one takes text figures
 * and a typed progress.
 */
export type PriorityForm = {
  title: string;
  category: string;
  owner: string;
  currentText: string;
  targetText: string;
  baselineText: string;
  deadline: string;
  note: string;
  statusKind: StatusKind;
  progress: number;
  /** Institutional scope (Add only): institution id ('' = whole group), department id, programme */
  scopeInst: string;
  scopeDept: string;
  scopeProg: string;
  /** Measured objectives only */
  baseline?: number;
  current?: number;
  target?: number;
};

/** Update priority's form → the store's edit (only what changed, so an untouched field keeps its source) */
export function editFromForm(o: Objective, f: PriorityForm): Edit {
  const e: Edit = { note: f.note, statusKind: f.statusKind };
  if (f.title !== o.title) e.title = f.title;
  if (f.owner !== o.owner) e.owner = f.owner;
  if (f.category !== o.category) e.category = f.category;
  if ((f.deadline || '') !== (o.deadline || '')) e.deadline = f.deadline;
  if (o.goal) {
    if (f.baseline != null && f.baseline !== +o.goal.baseline) e.baseline = f.baseline;
    if (f.current != null && f.current !== +o.goal.current) e.current = f.current;
    if (f.target != null && f.target !== +o.goal.target) e.target = f.target;
  } else {
    e.currentText = f.currentText;
    e.targetText = f.targetText;
    e.baselineText = f.baselineText;
    e.progress = f.progress;
  }
  return e;
}

const numOr = (v: string) => (v.trim() === '' || !Number.isFinite(+v) ? undefined : +v);

export function PriorityDialog({ open, editing, role, defaultOwner, onClose, onSubmit, onKai }: { open: boolean; editing: Objective | null; role: string; defaultOwner: string; onClose: () => void; onSubmit: (f: PriorityForm) => void; onKai?: () => void }) {
  const blank: PriorityForm = { title: '', category: CATEGORIES[0].name, owner: defaultOwner, currentText: '', targetText: '', baselineText: '', deadline: '', note: '', statusKind: 'pending_verification', progress: 0, scopeInst: '', scopeDept: '', scopeProg: '' };
  const [f, setF] = useState<PriorityForm>(blank);
  // Numeric inputs as typed (so "8" → "85" does not fight the number)
  const [nums, setNums] = useState({ baseline: '', current: '', target: '' });
  const g = editing?.goal;
  useEffect(() => {
    if (!open) return;
    setF(
      editing
        ? {
            title: editing.title,
            category: editing.category,
            owner: editing.owner,
            currentText: editing.currentValue ?? editing.currentText,
            targetText: editing.targetValue ?? editing.targetText,
            baselineText: editing.baselineValue ?? '',
            deadline: editing.deadline ?? '',
            note: editing.note,
            statusKind: editing.statusKind,
            progress: editing.progress,
            ...scopeParts(editing.scope),
          }
        : { ...blank, owner: defaultOwner },
    );
    setNums(g ? { baseline: String(g.baseline), current: String(g.current), target: String(g.target) } : { baseline: '', current: '', target: '' });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, editing?.id]);
  const set = <K extends keyof PriorityForm>(k: K, v: PriorityForm[K]) => setF((x) => ({ ...x, [k]: v }));
  const owners = OWNERS.includes(f.owner) ? OWNERS : [f.owner, ...OWNERS];
  const unit = g ? String(g.unit ?? '') : '';
  // Live progress for a measured objective, from the figures in the form
  const preview = useMemo(() => {
    if (!g) return null;
    const b = numOr(nums.baseline) ?? g.baseline;
    const c = numOr(nums.current) ?? g.current;
    const t = numOr(nums.target) ?? g.target;
    try {
      const x = chairParts().goalStatus({ ...g, baseline: b, current: c, target: t });
      return { pct: Math.max(0, Math.min(100, Math.round(x.pct))), label: x.label as string };
    } catch {
      return null;
    }
  }, [g, nums]);
  const badNum = !!g && (['baseline', 'current', 'target'] as const).some((k) => numOr(nums[k]) === undefined);

  return (
    <Dialog open={open} onClose={onClose} width={600} title={editing ? 'Update priority' : 'Add priority'} description="Targets should name a period and a benchmark.">
      <form
        className={s.form}
        onSubmit={(e) => {
          e.preventDefault();
          if (!f.title.trim() || badNum) return;
          onSubmit({ ...f, title: f.title.trim(), ...(g ? { baseline: numOr(nums.baseline), current: numOr(nums.current), target: numOr(nums.target) } : {}) });
        }}
      >
        <label className={s.field}>
          <span>Title</span>
          <input autoFocus required value={f.title} onChange={(e) => set('title', e.target.value)} data-testid="input-priority-title" />
        </label>
        <div className={s.formRow}>
          <label className={s.field}>
            <span>Category</span>
            <select value={f.category} onChange={(e) => set('category', e.target.value)} data-testid="input-priority-category">
              {(CATEGORIES.some((c) => c.name === f.category) ? CATEGORIES : [{ name: f.category }, ...CATEGORIES]).map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className={s.field}>
            <span>Owner</span>
            <select value={f.owner} onChange={(e) => set('owner', e.target.value)} data-testid="input-priority-owner">
              {owners.map((o) => (
                <option key={o} value={o}>
                  {o}
                </option>
              ))}
            </select>
          </label>
        </div>

        {g ? (
          <div className={s.formRow3}>
            {(
              [
                ['baseline', 'Baseline'],
                ['current', 'Current value'],
                ['target', 'Target'],
              ] as const
            ).map(([k, l]) => (
              <label key={k} className={s.field}>
                <span>
                  {l}
                  {unit ? ` (${unit})` : ''}
                </span>
                <input type="number" step="any" inputMode="decimal" value={nums[k]} onChange={(e) => setNums((x) => ({ ...x, [k]: e.target.value }))} data-testid={`input-priority-${k}`} aria-invalid={numOr(nums[k]) === undefined} />
              </label>
            ))}
          </div>
        ) : (
          <div className={s.formRow3}>
            <label className={s.field}>
              <span>Baseline</span>
              <input value={f.baselineText} onChange={(e) => set('baselineText', e.target.value)} placeholder="e.g. 76% in 2025-26" data-testid="input-priority-baseline" />
            </label>
            <label className={s.field}>
              <span>Current status</span>
              <input value={f.currentText} onChange={(e) => set('currentText', e.target.value)} placeholder="e.g. 81% seats filled" data-testid="input-priority-current" />
            </label>
            <label className={s.field}>
              <span>Target</span>
              <input value={f.targetText} onChange={(e) => set('targetText', e.target.value)} placeholder="Top 50 by 2028" data-testid="input-priority-target" />
            </label>
          </div>
        )}

        <div className={s.formRow3}>
          <label className={s.field}>
            <span>Deadline</span>
            <input value={f.deadline} onChange={(e) => set('deadline', e.target.value)} placeholder="e.g. 31 Mar 2027" data-testid="input-priority-deadline" />
          </label>
          {g ? (
            <div className={s.field}>
              <span>Progress</span>
              <output className={s.readout} data-testid="output-priority-progress">
                {preview ? `${preview.pct}% · ${preview.label}` : '—'}
              </output>
              <small>From baseline, current and target</small>
            </div>
          ) : (
            <label className={s.field}>
              <span>Progress (%)</span>
              <input type="number" min={0} max={100} value={f.progress} onChange={(e) => set('progress', Math.max(0, Math.min(100, +e.target.value || 0)))} data-testid="input-priority-progress-pct" />
            </label>
          )}
          <label className={s.field}>
            <span>Status</span>
            <select value={f.statusKind} onChange={(e) => set('statusKind', e.target.value as StatusKind)} data-testid="select-priority-status">
              {(STATUS_CHOICES.includes(f.statusKind) ? STATUS_CHOICES : [f.statusKind, ...STATUS_CHOICES]).map((k) => (
                <option key={k} value={k}>
                  {STATUS[k].label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {editing ? (
          <p className="body-xs text-tertiary" data-testid="priority-scope-readonly">
            Scope: {scopeLabel(editing.scope)}
          </p>
        ) : (
          <div className={s.formRow3}>
            <label className={s.field}>
              <span>Institution</span>
              <select value={f.scopeInst} onChange={(e) => setF((x) => ({ ...x, scopeInst: e.target.value, scopeDept: '', scopeProg: '' }))} data-testid="input-priority-institution">
                <option value="">Whole group</option>
                {(INST as { id: string; name: string }[]).map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.name}
                  </option>
                ))}
              </select>
            </label>
            <label className={s.field}>
              <span>Department</span>
              <select value={f.scopeDept} disabled={!f.scopeInst} onChange={(e) => set('scopeDept', e.target.value)} data-testid="input-priority-department">
                <option value="">All departments</option>
                {(SCHOOLS as { id: string; inst: string; name: string }[])
                  .filter((d) => d.inst === f.scopeInst)
                  .map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
              </select>
            </label>
            <label className={s.field}>
              <span>Programme</span>
              <input value={f.scopeProg} disabled={!f.scopeDept} onChange={(e) => set('scopeProg', e.target.value)} placeholder="All programmes" data-testid="input-priority-programme" />
            </label>
          </div>
        )}
        <label className={s.field}>
          <span>Progress note</span>
          <textarea rows={3} value={f.note} onChange={(e) => set('note', e.target.value)} data-testid="input-priority-progress" />
        </label>
        {g && editing?.origin === 'goal' && <p className="body-xs text-tertiary">This is a Strategic Goal: new figures update the goal itself, so the cockpit and Strategic Goals show the same. A revised target or deadline is recorded in History.</p>}
        {!editing && !canFull(role) && <p className="body-xs text-tertiary">Your priority goes to the Vice-Chancellor for review, then to the Chairman.</p>}
        <div className={s.formFoot}>
          {!editing && onKai && (
            <Button variant="ai" onClick={onKai} className="mr-auto">
              Prepare with KAI instead
            </Button>
          )}
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" data-testid="button-save-priority" disabled={!f.title.trim() || badNum}>
            {editing ? 'Save changes' : 'Add priority'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
