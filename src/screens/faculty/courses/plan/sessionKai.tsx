import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Badge, IconButton } from '@/components/primitives';
import { Alert } from '@/components/composites';
import { Dialog, Input, SelectField, TextArea } from '@/components/controls';
import { BLOOM_LEVELS, type Bloom } from '@/data/courseSessions.sample';
import { ASSIST_DRAFTS, KAI_ACTIVITIES, NEW_UNIT_DEFAULT_HOURS, PLAN_SOURCE, REFINE_APPROACHES, type PlanUnit } from '@/data/coursePlanKai.sample';
import type { PlanRow, PlanState } from '../workspace/CourseSessions.store';
import { getCourseKai, type SessionDraft } from './coursePlan.store';
import { addDays, blockedOn, currentPlan, dayOf, freshDraft, hoursBetween, mins, niceDate, slotsBetween, TODAY, daysUntil, type PlanReq } from './planEngine';
import { KaiLoader } from './KaiLoader';
import { KaiBuilder, type BuilderAnswers, type BuilderStep } from '@/components/kai/KaiBuilder';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import s from './sessionKai.module.css';
import { DateField } from '@/components/DateField';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/* ── Course context shared by the dialogs ── */
export function courseReq(courseId: string): PlanReq | null {
  const kai = getCourseKai(courseId);
  return freshDraft(courseId, kai.extraUnits)?.req ?? null;
}

/** Upcoming sessions with the dates they are planned on (from the plan, or inferred from the timetable). */
export function datedRows(courseId: string, state: PlanState | undefined) {
  const req = courseReq(courseId);
  if (!req) return { req: null, rows: [] as { id: string; topic: string; unit: string; date: string; start: string; end: string; hours: number }[], delivered: [] as { unit: string; hours: number }[] };
  const { kept, delivered } = currentPlan(courseId, req, state);
  return { req, rows: kept.map((k) => ({ id: k.src ?? k.rid, topic: k.topic, unit: k.unit, date: k.date, start: k.start, end: k.end, hours: k.hours })), delivered };
}

/* ── Spotlight: exams ahead and units short of hours ── */
export function spotlightFor(courseId: string, state: PlanState | undefined, _code?: string) {
  const { req, rows, delivered } = datedRows(courseId, state);
  if (!req) return null;
  const exam = req.blocked.find((b) => /exam/i.test(b.label) && b.from > TODAY);
  if (!exam) return null;
  const days = daysUntil(exam.from);
  const inExam = rows.filter((r) => r.date && blockedOn(r.date, [exam]));
  const before = slotsBetween(req, addDays(TODAY, 1), addDays(exam.from, -1));
  // first unit that is not finished: how many hours it still needs, and how many slots it gets before the exam
  let used = 0;
  let unitMsg = '';
  for (const u of req.units) {
    const done = delivered.filter((d) => d.unit === u.no).reduce((n, d) => n + d.hours, 0);
    const need = u.hours - done;
    if (need <= 0) continue;
    const left = before.length - used;
    if (need > left) {
      unitMsg = `${u.no} needs ${need} more ${need === 1 ? 'hour' : 'hours'}, ${Math.max(0, left)} ${left === 1 ? 'slot' : 'slots'} left before exams.`;
      break;
    }
    used += need;
  }
  if (!inExam.length && !unitMsg) return null;
  return {
    title: `${exam.label} in ${days} days`,
    body: [unitMsg, inExam.length ? `${inExam.length} planned ${inExam.length === 1 ? 'session falls' : 'sessions fall'} on exam days.` : ''].filter(Boolean).join(' '),
    source: 'from your timetable, the academic calendar and the session plan',
  };
}

/* ── Row menu (Menu 100:236): ··· button with a popover list ── */
export type MenuItem = {
  label: string;
  icon?: IconName;
  onClick: () => void;
  ai?: boolean;
  danger?: boolean;
  disabled?: boolean;
  hint?: string;
  /** Second line under the label (for example in the Add menu) */ desc?: string;
};

/** `button` renders a labelled Secondary button (for example “Add”) instead of the ··· icon. */
export function RowMenu({ label, items, button }: { label: string; items: MenuItem[]; button?: { text: string; icon: IconName } }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const id = useId();
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        (ref.current?.querySelector('button') as HTMLButtonElement | null)?.focus();
      }
    };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    (listRef.current?.querySelector('button:not(:disabled)') as HTMLButtonElement | null)?.focus();
    return () => {
      document.removeEventListener('mousedown', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);
  const onListKey = (e: React.KeyboardEvent) => {
    const dir = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (!dir) return;
    e.preventDefault();
    const btns = [...(listRef.current?.querySelectorAll('button:not(:disabled)') ?? [])] as HTMLButtonElement[];
    const i = btns.indexOf(document.activeElement as HTMLButtonElement);
    btns[(i + dir + btns.length) % btns.length]?.focus();
  };
  return (
    <div className={s.menuWrap} ref={ref}>
      {button ? (
        <Button size="sm" icon={button.icon} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen((v) => !v)}>
          {button.text} <Icon name="chevron-down" size={14} />
        </Button>
      ) : (
        <IconButton icon="more" iconSize={16} aria-label={label} aria-haspopup="menu" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen((v) => !v)} />
      )}
      {open && (
        <ul className={s.menu} role="menu" id={id} aria-label={label} ref={listRef} onKeyDown={onListKey}>
          {items.map((it) => (
            <li key={it.label} role="none">
              <button
                type="button"
                role="menuitem"
                className={cx('label-md', s.menuItem, it.ai && s.menuAi, it.danger && s.menuDanger)}
                disabled={it.disabled}
                title={it.hint}
                onClick={() => {
                  setOpen(false);
                  it.onClick();
                }}
              >
                {it.icon && <Icon name={it.icon} size={16} />}
                {it.desc ? (
                  <span className={s.menuText}>
                    {it.label}
                    <span className="body-xs text-secondary">{it.desc}</span>
                  </span>
                ) : (
                  it.label
                )}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ── Small stepper used inside the dialogs ── */
const VERB: Record<Bloom, string> = { Remember: 'recall', Understand: 'explain', Apply: 'apply', Analyse: 'analyse', Evaluate: 'evaluate', Create: 'design' };
const lowerFirst = (t: string) => t.replace(/^([A-Z])([a-z])/, (_, a: string, b: string) => a.toLowerCase() + b);

/* ── Refine with KAI: Requirements → Generate & review (accept / reject) → Save ── */
export type RefineProposal = { topic: string; obj: string; act: string; hours: number; bloom: Bloom; co: string };

export function RefineDialog({
  label,
  row,
  unit,
  onClose,
  onDraft,
  onSubmit,
}: {
  label: string;
  row: PlanRow;
  unit: string;
  onClose: () => void;
  onDraft: (p: RefineProposal) => void;
  onSubmit: (p: RefineProposal) => void;
}) {
  // Refine with KAI, as a chat: hours → approach → KAI drafts → edit the proposal → save as draft or apply to the plan
  const [round, setRound] = useState(0);
  const [edit, setEdit] = useState<Partial<RefineProposal>>({});
  const [instr, setInstr] = useState('');
  const hoursOf = (a: BuilderAnswers) => Math.max(1, Number(a.hours?.[0]) || row.hours || 1);
  const approachOf = (a: BuilderAnswers) => a.approach?.[0] ?? REFINE_APPROACHES[0];
  const make = (a: BuilderAnswers, r: number): RefineProposal => {
    const approach = approachOf(a);
    const blooms: Bloom[] = ['Apply', 'Analyse', 'Evaluate', 'Understand'];
    const bloom = blooms[(r + REFINE_APPROACHES.indexOf(approach)) % blooms.length];
    const act = approach === 'Lecture with examples' ? KAI_ACTIVITIES[r % KAI_ACTIVITIES.length][0] : `${approach}${r % 2 ? ' with a two-question exit ticket' : ', then a short whole-class debrief'}`;
    return { topic: row.topic, obj: `Students can ${VERB[bloom]} ${lowerFirst(row.topic)}${instr ? ` (${instr})` : ''}.`, act, hours: hoursOf(a), bloom, co: row.co };
  };
  const proposal = (a: BuilderAnswers): RefineProposal => ({ ...make(a, round), ...edit });
  const cur = row.hours ?? 1;
  const hourOpts = Array.from(new Set([cur, 1, 2, 3])).sort((x, y) => x - y);
  const steps: BuilderStep[] = [
    {
      id: 'hours',
      label: 'Teaching hours',
      ask: `How many teaching hours do you have for ${row.topic}?`,
      options: hourOpts.map((h) => ({ value: String(h), label: `${h} ${h === 1 ? 'hour' : 'hours'}`, hint: h === cur ? 'As planned now' : undefined })),
      suggest: [String(cur)],
      why: 'Same hours as the current plan, so no other session moves.',
    },
    {
      id: 'approach',
      label: 'Approach',
      ask: 'Which teaching approach should the refined session use?',
      options: REFINE_APPROACHES.map((x) => ({ value: x, label: x })),
      suggest: ['Active learning'],
      why: 'Last quiz results suggest students need more practice than explanation here.',
    },
  ];
  return (
    <KaiBuilder
      open
      onClose={onClose}
      title="Refine session with KAI"
      context={`${label} · ${row.topic} · ${unit}`}
      intro={`Let’s refine ${label}, “${row.topic}” (${unit}). I propose a new version; the current session stays as it is until you apply the change.`}
      pulled={{ lead: 'What I’m using:', bullets: [`${unit} topics from the approved syllabus`, `The session as planned: ${cur} ${cur === 1 ? 'hour' : 'hours'}, ${row.co}`, 'Your timetable and the academic calendar'] }}
      steps={steps}
      skipSummary
      persist={false}
      working={(a) => [
        `Reading the ${unit} syllabus topics`,
        `Fitting ${hoursOf(a)} teaching ${hoursOf(a) === 1 ? 'hour' : 'hours'}`,
        `Writing the objective and a ${approachOf(a).toLowerCase()} activity`,
        `Mapping to ${row.co} and a Bloom level`,
        'Leaving the current session unchanged',
      ]}
      resultTitle={`Refined ${label}`}
      draftLead="Here’s the refined session. Edit anything, or tell me what to change below."
      renderResult={(a) => {
        const p = proposal(a);
        return (
          <div className={s.reviewCard}>
            <div className={s.bar}>
              <Badge tone="ai">✦ Sample output</Badge>
              <span className="body-xs text-secondary">{unit}</span>
              <span className={s.grow} />
              <Button size="sm" variant="ai" onClick={() => (setRound((r) => r + 1), setEdit((e) => ({ topic: e.topic, obj: e.obj })))}>
                Regenerate activity
              </Button>
            </div>
            <label className={s.field}>
              <span className="label-sm text-secondary">Topic</span>
              <Input aria-label="Topic" value={p.topic} onChange={(e) => setEdit((x) => ({ ...x, topic: e.target.value }))} />
            </label>
            <label className={s.field}>
              <span className="label-sm text-secondary">Objective</span>
              <TextArea aria-label="Objective" rows={2} value={p.obj} onChange={(e) => setEdit((x) => ({ ...x, obj: e.target.value }))} />
            </label>
            <div className={s.grid3}>
              <label className={s.field}>
                <span className="label-sm text-secondary">Activity</span>
                <Input aria-label="Activity" value={p.act} onChange={(e) => setEdit((x) => ({ ...x, act: e.target.value }))} />
              </label>
              <label className={s.field}>
                <span className="label-sm text-secondary">Hours</span>
                <Input aria-label="Hours" type="number" min={1} value={String(p.hours)} onChange={(e) => setEdit((x) => ({ ...x, hours: Math.max(1, Number(e.target.value) || 1) }))} />
              </label>
              <div className={s.field}>
                <span className="label-sm text-secondary">Bloom level</span>
                <SelectField label="Bloom level" value={p.bloom} onChange={(bloom) => setEdit((x) => ({ ...x, bloom }))} options={BLOOM_LEVELS.map((b) => ({ value: b, label: b }))} />
              </div>
            </div>
            <p className="body-xs text-tertiary">{PLAN_SOURCE}</p>
          </div>
        );
      }}
      followUps={[
        {
          label: 'Why this activity?',
          reply: (a) => `I matched “${approachOf(a)}” to ${row.topic}: it gives students practice inside the ${hoursOf(a)}-hour slot and maps to ${row.co}. Regenerate the activity for another option.`,
        },
        { label: 'What happens when I apply?', reply: `${label} is updated in the plan straight away. You can also save it as a draft and decide later.` },
      ]}
      onRevise={(t) => {
        setInstr(t.slice(0, 120));
        setEdit((x) => ({ topic: x.topic, act: x.act, hours: x.hours, bloom: x.bloom }));
        return `Done. I added “${t.slice(0, 120)}” to the objective. Check it in the draft above.`;
      }}
      secondary={{ label: 'Save as draft', icon: 'file', onClick: (a) => onDraft(proposal(a)) }}
      confirmLabel={() => 'Apply change to the plan'}
      confirmIcon="send"
      onConfirm={(a) => onSubmit(proposal(a))}
      footnote={`${label} stays as it is until you apply the change.`}
    />
  );
}

/* ── Add to plan: unit, valid date and time, conflict check, then added to the plan ── */
export type AddToPlanValues = { unit: string; date: string; start: string; end: string; hours: number };

export function AddToPlanDialog({
  courseId,
  state,
  draft,
  refLabel,
  approved,
  onClose,
  onAdd,
}: {
  courseId: string;
  state: PlanState | undefined;
  draft: SessionDraft;
  refLabel?: string;
  approved: boolean;
  onClose: () => void;
  onAdd: (v: AddToPlanValues) => void;
}) {
  const { req, rows } = datedRows(courseId, state);
  const others = rows.filter((r) => r.id !== draft.refOf);
  const ref = rows.find((r) => r.id === draft.refOf);
  const [v, setV] = useState<AddToPlanValues>(() => {
    if (ref && ref.date > TODAY) return { unit: draft.unit, date: ref.date, start: ref.start, end: ref.end, hours: ref.hours };
    const used = new Set(others.map((r) => `${r.date} ${r.start}`));
    const f = req ? slotsBetween(req, addDays(TODAY, 1), req.term.end).find((x) => !used.has(`${x.date} ${x.start}`)) : undefined;
    return { unit: draft.unit, date: f?.date ?? '', start: f?.start ?? '09:00', end: f?.end ?? '10:00', hours: f?.h ?? draft.hours };
  });
  const set = (patch: Partial<AddToPlanValues>) =>
    setV((x) => {
      const n = { ...x, ...patch };
      if (patch.start !== undefined || patch.end !== undefined) n.hours = hoursBetween(n.start, n.end) || n.hours;
      return n;
    });
  const issues: { sev: 'r' | 'w'; msg: string }[] = [];
  if (!v.unit) issues.push({ sev: 'r', msg: 'Choose a unit' });
  if (!v.date) issues.push({ sev: 'r', msg: 'Choose a date' });
  else {
    if (v.date <= TODAY) issues.push({ sev: 'r', msg: `${niceDate(v.date)} has already passed` });
    if (req && (v.date < req.term.start || v.date > req.term.end)) issues.push({ sev: 'r', msg: 'Outside the term' });
    const bl = req && blockedOn(v.date, req.blocked);
    if (bl) issues.push({ sev: 'r', msg: `${niceDate(v.date)} falls in ${bl.label}` });
    const clash = others.find((o) => o.date === v.date && mins(o.start) < mins(v.end) && mins(v.start) < mins(o.end));
    if (clash) issues.push({ sev: 'r', msg: `Same time as “${clash.topic}”` });
    if (req && !req.slots.some((sl) => sl.day === dayOf(v.date) && sl.start === v.start)) issues.push({ sev: 'w', msg: `${niceDate(v.date)} ${v.start} is not one of your weekly slots. Book a room if you keep it.` });
  }
  if (mins(v.end) <= mins(v.start)) issues.push({ sev: 'r', msg: 'The session must end after it starts' });
  if (!(v.hours > 0)) issues.push({ sev: 'r', msg: 'Hours must be more than 0' });
  const red = issues.filter((i) => i.sev === 'r');
  const units = req?.units ?? [];
  return (
    <Dialog
      open
      onClose={onClose}
      width={560}
      title="Add to plan"
      description={draft.topic}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon="plus" disabled={red.length > 0} title={red.length ? 'Resolve the conflicts first' : undefined} onClick={() => onAdd(v)}>
            Add to plan
          </Button>
        </>
      }
    >
      <div className={s.body}>
        {draft.refOf && (
          <p className={cx('body-sm', s.note)}>
            <Icon name="info" size={14} />
            <span>
              This draft refines <strong>{refLabel ?? 'a session'}</strong>. Adding it replaces that session in the plan.
            </span>
          </p>
        )}
        <div className={s.grid2}>
          <div className={s.field}>
            <span className="label-sm text-secondary">Unit</span>
            <SelectField label="Unit" value={v.unit} onChange={(unit) => set({ unit })} options={units.map((u) => ({ value: u.no, label: `${u.no} · ${u.name}` }))} />
          </div>
          <div className={s.field}>
            <DateField label="Date" value={v.date} onChange={(date) => set({ date })} />
          </div>
          <label className={s.field}>
            <span className="label-sm text-secondary">Starts</span>
            <Input aria-label="Starts" type="time" value={v.start} onChange={(e) => set({ start: e.target.value })} />
          </label>
          <label className={s.field}>
            <span className="label-sm text-secondary">Ends</span>
            <Input aria-label="Ends" type="time" value={v.end} onChange={(e) => set({ end: e.target.value })} />
          </label>
          <label className={s.field}>
            <span className="label-sm text-secondary">Hours</span>
            <Input aria-label="Hours" type="number" min={0.5} step={0.5} value={String(v.hours)} onChange={(e) => set({ hours: Number(e.target.value) })} />
          </label>
        </div>
        <ul className={s.checks} aria-live="polite">
          {issues.length ? (
            issues.map((i) => (
              <li key={i.msg} className={cx('body-sm', i.sev === 'r' ? s.checkRed : s.checkWarn)}>
                <Icon name={i.sev === 'r' ? 'alert' : 'info'} size={14} label={i.sev === 'r' ? 'Conflict:' : 'Note:'} />
                {i.msg}
              </li>
            ))
          ) : (
            <li className={cx('body-sm', s.checkOk)}>
              <Icon name="check" size={14} label="OK:" />
              No conflicts with the timetable, exams, holidays or other sessions.
            </li>
          )}
        </ul>
        <p className="body-xs text-secondary">{approved ? 'It joins the published plan straight away.' : 'It joins the plan straight away.'}</p>
      </div>
    </Dialog>
  );
}

/* ── Add unit: details → Suggest sessions with KAI → review → save unit and drafts ── */
export type UnitSession = { topic: string; obj: string; hours: number; bloom: Bloom; act: string };

export function AddUnitDialog({ courseId, onClose, onSave }: { courseId: string; onClose: () => void; onSave: (u: PlanUnit, rows: UnitSession[]) => void }) {
  const req = courseReq(courseId);
  const n = (req?.units.length ?? 0) + 1;
  const nextCo = req ? `CO${Math.min(req.outcomes.length, n)}` : 'CO1';
  const [u, setU] = useState({ name: '', hours: NEW_UNIT_DEFAULT_HOURS, topics: '', instr: '' });
  const [step, setStep] = useState<'input' | 'gen' | 'review'>('input');
  const [rows, setRows] = useState<UnitSession[]>([]);
  const [tried, setTried] = useState(false);
  /** “Suggest sessions with KAI” opens a KAI chat: KAI says what it read, drafts the sessions, the faculty edits and saves there */
  const [chat, setChat] = useState(false);
  const unit = (): PlanUnit => ({ no: `Unit ${n}`, name: u.name.trim(), hours: u.hours, co: nextCo, topics: u.topics.trim() });
  const noName = !u.name.trim();
  const gen = () => {
    setTried(true);
    if (noName) return;
    build();
    setStep('input');
    setChat(true);
  };
  const build = () => {
    const tops = u.topics
      .split(/\n|;/)
      .map((t) => t.trim())
      .filter(Boolean);
    const list = tops.length ? tops : [`${u.name}: core ideas`, `${u.name}: key studies`, `${u.name}: applications`, `${u.name}: review`];
    const per = Math.max(1, Math.round(u.hours / list.length));
    const blooms: Bloom[] = ['Understand', 'Apply', 'Analyse', 'Evaluate'];
    setRows(
      list.map((t, i) => ({
        topic: t,
        obj: `Students can ${VERB[blooms[i % 4]]} ${lowerFirst(t)}.`,
        hours: per,
        bloom: blooms[i % 4],
        act: KAI_ACTIVITIES[i % KAI_ACTIVITIES.length][0],
      })),
    );
  };
  if (chat)
    return (
      <KaiBuilder
        open
        onClose={() => setChat(false)}
        title={`Suggest sessions for Unit ${n}`}
        context={`${u.name.trim()} · ${u.hours} h · ${nextCo}`}
        intro={`I’ll draft the sessions for Unit ${n}, “${u.name.trim()}”. Nothing changes in the plan until you save the unit.`}
        pulled={{
          lead: 'What I’m using:',
          bullets: [
            u.topics.trim() ? `Your ${u.topics.split(/\n|;/).filter((x) => x.trim()).length} teaching topics` : 'No topics typed, so I start from the unit title',
            `${u.hours} teaching hours`,
            u.instr.trim() ? `Your instruction: “${u.instr.trim()}”` : 'The approved syllabus and your timetable',
          ],
        }}
        steps={[]}
        persist={false}
        exitLabel="Back to the form"
        working={() => [`Reading your topics${u.instr.trim() ? ' and instructions' : ''}`, `Distributing ${u.hours} teaching hours`, 'Writing objectives and activities', `Suggesting ${nextCo} and Bloom levels`]}
        resultTitle={`Unit ${n} · ${rows.length} ${rows.length === 1 ? 'session' : 'sessions'}`}
        draftLead="Here are the sessions. Edit any row, then save the unit and drafts."
        renderResult={() => (
          <>
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th scope="col">Topic</th>
                    <th scope="col">Objective</th>
                    <th scope="col" style={{ width: 72 }}>
                      Hours
                    </th>
                    <th scope="col" style={{ width: 132 }}>
                      Bloom
                    </th>
                    <th scope="col" style={{ width: 40 }}>
                      <span className="visually-hidden">Remove</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td>
                        <input className={s.fi} aria-label={`Topic ${i + 1}`} value={r.topic} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, topic: e.target.value } : x)))} />
                      </td>
                      <td>
                        <input className={s.fi} aria-label={`Objective ${i + 1}`} value={r.obj} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, obj: e.target.value } : x)))} />
                      </td>
                      <td>
                        <input
                          className={s.fi}
                          type="number"
                          min={1}
                          aria-label={`Hours ${i + 1}`}
                          value={r.hours}
                          onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, hours: Math.max(1, Number(e.target.value) || 1) } : x)))}
                        />
                      </td>
                      <td>
                        <select className={s.fi} aria-label={`Bloom level ${i + 1}`} value={r.bloom} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, bloom: e.target.value as Bloom } : x)))}>
                          {BLOOM_LEVELS.map((b) => (
                            <option key={b}>{b}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <IconButton icon="close" iconSize={16} aria-label={`Remove ${r.topic}`} onClick={() => setRows(rows.filter((_, j) => j !== i))} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="body-xs text-tertiary">
              {rows.reduce((a, r) => a + r.hours, 0)} of {u.hours} h · {PLAN_SOURCE}
            </p>
          </>
        )}
        followUps={[
          {
            label: 'How did you spread the hours?',
            reply: `I split ${u.hours} hours evenly across ${rows.length} sessions and moved Bloom levels up from Understand to Evaluate, so the unit builds from ideas to judgement.`,
          },
          { label: 'Why these activities?', reply: 'Each activity matches the Bloom level of its session: examples and checks for Understand, demonstrations for Apply, group work for Analyse.' },
        ]}
        secondary={{ label: 'Add unit only', icon: 'plus', onClick: () => onSave(unit(), []) }}
        confirmLabel={() => 'Save unit and drafts'}
        confirmDisabled={!rows.length}
        onConfirm={() => onSave(unit(), rows)}
        footnote="Sessions are saved as drafts in this course. Nothing changes in the plan until you add them."
      />
    );
  const footer =
    step === 'input' ? (
      <>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          onClick={() => {
            setTried(true);
            if (!noName) onSave(unit(), []);
          }}
        >
          Add unit only
        </Button>
        <Button variant="ai" onClick={gen}>
          Suggest sessions with KAI
        </Button>
      </>
    ) : step === 'gen' ? (
      <>
        <Button onClick={() => setStep('input')}>Back</Button>
        <Button variant="primary" disabled>
          Drafting…
        </Button>
      </>
    ) : (
      <>
        <Button onClick={() => setStep('input')}>Back</Button>
        <Button variant="primary" icon="check" disabled={!rows.length} onClick={() => onSave(unit(), rows)}>
          Save unit and drafts
        </Button>
      </>
    );
  return (
    <Dialog
      open
      onClose={onClose}
      width={step === 'review' ? 760 : 560}
      title={step === 'review' ? `Add Unit ${n}: review KAI’s sessions` : 'Add a unit'}
      description={step === 'review' ? `${u.name} · ${u.hours} h · edit anything before saving` : 'Add a unit to the course. KAI can suggest its sessions.'}
      footer={footer}
    >
      <div className={s.body}>
        {step === 'input' && (
          <>
            <div className={s.grid2}>
              <label className={s.field}>
                <span className="label-sm text-secondary">Unit number</span>
                <Input aria-label="Unit number" value={`Unit ${n}`} readOnly />
              </label>
              <label className={s.field}>
                <span className="label-sm text-secondary">Teaching hours</span>
                <Input aria-label="Teaching hours" type="number" min={1} value={String(u.hours)} onChange={(e) => setU({ ...u, hours: Math.max(1, Number(e.target.value) || 1) })} />
              </label>
            </div>
            <label className={s.field}>
              <span className="label-sm text-secondary">Unit title</span>
              <Input
                aria-label="Unit title"
                aria-invalid={tried && noName}
                className={cx(tried && noName && s.invalid)}
                value={u.name}
                placeholder="For example: Emotion and cognition"
                onChange={(e) => setU({ ...u, name: e.target.value })}
                autoFocus
              />
              {tried && noName && <span className="body-xs text-danger">Give the unit a title first.</span>}
            </label>
            <label className={s.field}>
              <span className="label-sm text-secondary">Teaching topics (one per line)</span>
              <TextArea aria-label="Teaching topics (one per line)" rows={4} value={u.topics} placeholder={'Emotion and memory\nMood and decision making'} onChange={(e) => setU({ ...u, topics: e.target.value })} />
            </label>
            <label className={s.field}>
              <span className="label-sm text-secondary">Instructions for KAI (optional)</span>
              <Input aria-label="Instructions for KAI (optional)" value={u.instr} placeholder="For example: one demonstration per topic" onChange={(e) => setU({ ...u, instr: e.target.value })} />
            </label>
          </>
        )}
        {step === 'gen' && (
          <KaiLoader
            compact
            title={`KAI is drafting sessions for Unit ${n}`}
            steps={[`Reading your topics${u.instr.trim() ? ' and instructions' : ''}`, `Distributing ${u.hours} teaching hours`, 'Writing objectives and activities', `Suggesting ${nextCo} and Bloom levels`]}
            seconds={2.5}
            onDone={build}
          />
        )}
        {step === 'review' && (
          <>
            <div className={s.bar}>
              <Badge tone="ai">✦ Sample output</Badge>
              <span className="body-xs text-secondary">Sessions are saved as drafts in this course. Nothing changes in the plan until you add them.</span>
            </div>
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    <th scope="col">Topic</th>
                    <th scope="col">Objective</th>
                    <th scope="col" style={{ width: 72 }}>
                      Hours
                    </th>
                    <th scope="col" style={{ width: 132 }}>
                      Bloom
                    </th>
                    <th scope="col" style={{ width: 40 }}>
                      <span className="visually-hidden">Remove</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      <td>
                        <input className={s.fi} aria-label={`Topic ${i + 1}`} value={r.topic} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, topic: e.target.value } : x)))} />
                      </td>
                      <td>
                        <input className={s.fi} aria-label={`Objective ${i + 1}`} value={r.obj} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, obj: e.target.value } : x)))} />
                      </td>
                      <td>
                        <input
                          className={s.fi}
                          type="number"
                          min={1}
                          aria-label={`Hours ${i + 1}`}
                          value={r.hours}
                          onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, hours: Math.max(1, Number(e.target.value) || 1) } : x)))}
                        />
                      </td>
                      <td>
                        <select className={s.fi} aria-label={`Bloom level ${i + 1}`} value={r.bloom} onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, bloom: e.target.value as Bloom } : x)))}>
                          {BLOOM_LEVELS.map((b) => (
                            <option key={b}>{b}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <IconButton icon="close" iconSize={16} aria-label={`Remove ${r.topic}`} onClick={() => setRows(rows.filter((_, j) => j !== i))} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="body-xs text-tertiary">
              {rows.reduce((a, r) => a + r.hours, 0)} of {u.hours} h · {PLAN_SOURCE}
            </p>
          </>
        )}
      </div>
    </Dialog>
  );
}

/* ── Assist with KAI (session editor): drafts that the faculty replaces, appends or discards ── */
export type AssistKind = 'desc' | 'outs' | 'co' | 'sum';
export type AssistTarget = { description: string; outcomes: string; co: string; summary: string };
const ASSIST: { kind: AssistKind; label: string; busy: string; title: string }[] = [
  { kind: 'desc', label: 'Draft description', busy: 'Drafting a description from the topic and your materials…', title: 'Drafted description' },
  { kind: 'outs', label: 'Suggest outcomes', busy: 'Drafting learning outcomes…', title: 'Suggested learning outcomes' },
  { kind: 'co', label: 'Suggest CO', busy: 'Matching the outcomes to your course outcomes…', title: 'Suggested course outcome' },
  { kind: 'sum', label: 'Write student summary', busy: 'Writing a student-facing summary…', title: 'Student summary (draft)' },
];

export function AssistWithKai({
  topic,
  activity,
  unit,
  unitCo,
  bloom,
  onApply,
}: {
  topic: string;
  activity: string;
  unit?: string;
  unitCo?: string;
  bloom: Bloom;
  onApply: (kind: AssistKind, mode: 'replace' | 'append', value: string) => void;
}) {
  // Each assist opens a KAI chat: KAI reads the topic, drafts, and the faculty replaces, appends or closes (discard)
  const [open, setOpen] = useState<AssistKind | null>(null);
  const t = topic.trim();
  const draftFor = (kind: AssistKind) => {
    const pre = ASSIST_DRAFTS[t];
    const low = lowerFirst(t);
    if (kind === 'desc')
      return (
        pre?.desc ??
        `This session looks at ${low}: what the research shows, how it is tested, and where it shows up in everyday life.\n\nIn class: ${activity.trim() || 'a short lecture with examples'}.\n\nAfter the session: read the ${unit ?? 'unit'} section on ${low} and bring one question to the discussion.`
      );
    if (kind === 'outs') return (pre?.outcomes ?? [`Explain the main ideas behind ${low}`, `Apply ${low} to an everyday example`, `Evaluate one study on ${low}`]).join('\n');
    if (kind === 'co') return unitCo ?? 'CO1';
    return pre?.summary ?? `In this session we look at ${low}. You will ${VERB[bloom]} the key ideas through ${(activity.trim() || 'a short activity').toLowerCase()}. Bring your notes from the last session.`;
  };
  const meta = open ? ASSIST.find((a) => a.kind === open)! : null;
  const text = open ? draftFor(open) : '';
  return (
    <section className={s.assist} aria-label="Assist with KAI">
      <p className="label-md text-ai">
        <Icon name="sparkles" size={14} /> Assist with KAI
      </p>
      <p className="body-xs text-secondary">Drafts from this session’s topic, the approved syllabus and your materials. You decide what goes in.</p>
      <div className={s.assistChips}>
        {ASSIST.map((a) => (
          <Button key={a.kind} size="sm" variant="ai" disabled={!t} title={!t ? 'Type a topic first' : undefined} onClick={() => setOpen(a.kind)}>
            {a.label}
          </Button>
        ))}
      </div>
      {open && meta && (
        <KaiTaskPanel
          open
          onClose={() => setOpen(null)}
          title={meta.label}
          context={`${unit ?? 'Session'} · uses this session’s topic, the approved syllabus and your materials`}
          command={`${meta.label} for “${t}”.`}
          steps={[
            { text: `Read the topic “${t}”${activity.trim() ? ' and the planned activity' : ''}` },
            { text: meta.busy.replace(/…$/, '') },
            { text: 'Kept it as a draft: nothing changes in the session until you choose' },
          ]}
          resultTitle={meta.title}
          preview={
            open === 'outs' ? (
              <ul className={s.assistList}>
                {text.split('\n').map((l) => (
                  <li key={l} className="body-sm text-primary">
                    {l}
                  </li>
                ))}
              </ul>
            ) : open === 'co' ? (
              <p className="body-sm text-primary">
                Suggested: <strong>{text}</strong>. The verbs in this session’s outcomes and the {unit ?? 'unit'} goals both point to it.
              </p>
            ) : (
              <p className={cx('body-sm text-primary', s.pre)}>{text}</p>
            )
          }
          confirmLabel={open === 'co' ? `Replace with ${text}` : 'Replace'}
          onConfirm={() => {
            onApply(open, 'replace', text);
            setOpen(null);
          }}
          editLabel={open === 'co' ? 'Append to outcomes' : 'Append'}
          onEdit={() => {
            onApply(open, 'append', text);
            setOpen(null);
          }}
          footnote={`${PLAN_SOURCE}. Close to discard the draft.`}
        />
      )}
    </section>
  );
}

export function Labelled({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={s.field}>
      <span className="label-sm text-secondary">{label}</span>
      {children}
    </div>
  );
}

/* ── Bulk upload from spreadsheet (Add ▾ menu, KAI LMS reference "Bulk upload sessions") ── */
export type BulkRow = { no: number; dates: string; unit: string; topic: string; outcomes: string[]; method: string; hours: number; mode: string };

const BULK_MODES: Record<string, string> = { online: 'Online', hybrid: 'Hybrid', self: 'Self-paced', campus: 'In-campus' };

/** One session per line: Session no, Dates, Unit, Topic, Outcomes (separate with |), Method, Planned hours[, Session type]. A header row is ignored. */
export function parseBulk(txt: string, defaultHours = 1): BulkRow[] {
  return txt
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l && !/^(session no|week)\s*,/i.test(l))
    .map((l) => {
      const c = l.split(/\t|,/).map((x) => x.trim());
      if (c.length < 4) return null;
      const modeWord = /^(online|in-?campus|campus|hybrid|self-?paced|self)$/i.exec(c[c.length - 1] || '');
      const mode = modeWord ? (/online/i.test(modeWord[1]) ? 'online' : /hybrid/i.test(modeWord[1]) ? 'hybrid' : /self/i.test(modeWord[1]) ? 'self' : 'campus') : 'campus';
      const hoursCell = modeWord ? c[c.length - 2] : c[c.length - 1];
      const h = Number(hoursCell);
      const hasHours = !Number.isNaN(h) && h > 0 && c.length >= 7;
      return {
        no: Number(c[0]) || 0,
        dates: c[1] || 'To be scheduled',
        unit: /^unit\s*\d+/i.test(c[2] || '') ? c[2].replace(/^unit/i, 'Unit') : 'Unit 1',
        topic: c[3] || 'Untitled session',
        outcomes: (c[4] || '')
          .split('|')
          .map((o) => o.trim())
          .filter(Boolean),
        method: c[5] || 'Lecture',
        hours: hasHours ? h : defaultHours,
        mode: BULK_MODES[mode],
      };
    })
    .filter((r): r is BulkRow => !!r);
}

export function BulkUploadDialog({ sample, onClose, onCreate }: { sample: string; onClose: () => void; onCreate: (rows: BulkRow[]) => void }) {
  const [text, setText] = useState('');
  const [tried, setTried] = useState(false);
  const parsed = parseBulk(text);
  const count = parsed.length ? `${parsed.length} ${parsed.length === 1 ? 'session' : 'sessions'} ready to create` : 'Paste rows above to see a preview';
  return (
    <Dialog
      open
      onClose={onClose}
      width={680}
      title="Bulk upload sessions"
      description="Create a whole term of sessions from one spreadsheet paste"
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button
            variant="primary"
            icon="upload"
            onClick={() => {
              setTried(true);
              if (parsed.length) onCreate(parsed);
            }}
          >
            Create sessions
          </Button>
        </>
      }
    >
      <div className={s.bulk}>
        <div className={s.bulkHint}>
          <Icon name="upload" size={16} />
          <span>
            <span className="label-md text-primary">Paste rows from Excel or Google Sheets</span>
            <span className="body-xs text-secondary">Copy the rows in your spreadsheet and paste them below, one session per line</span>
          </span>
        </div>
        <div className={s.bulkHead}>
          <span className="label-sm text-secondary">Rows</span>
          <Button size="sm" onClick={() => setText(sample)}>
            Load example rows
          </Button>
        </div>
        <TextArea aria-label="Rows" rows={8} value={text} placeholder="Session no, Dates, Unit, Topic, Outcomes (separate with |), Method, Planned hours" onChange={(e) => setText(e.target.value)} />
        <span className="body-xs text-tertiary">Column order: Session no, Dates, Unit, Topic, Outcomes, Method, Planned hours. Separate multiple outcomes with a pipe. A header row is ignored.</span>
        {tried && !parsed.length && <Alert title="No valid rows found · check the column order" />}
        <div className={s.bulkHead}>
          <span className="label-sm text-secondary">Preview</span>
          <span className="body-xs text-secondary">{count}</span>
        </div>
        {parsed.length > 0 && (
          <ul className={s.bulkList}>
            {parsed.slice(0, 4).map((p, i) => (
              <li key={i} className={s.bulkRow}>
                <span className="label-md text-brand tabular">S{p.no || '?'}</span>
                <span className={s.bulkText}>
                  <span className="label-md text-primary">{p.topic}</span>
                  <span className="body-xs text-secondary">
                    {p.unit} · {p.dates} · {p.hours} h · {p.outcomes.length} outcome(s)
                  </span>
                </span>
                <Badge tone="neutral">{p.mode}</Badge>
              </li>
            ))}
            {parsed.length > 4 && <li className="body-xs text-tertiary">+{parsed.length - 4} more</li>}
          </ul>
        )}
      </div>
    </Dialog>
  );
}
