import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Dialog, Input, TextArea } from '@/components/controls';
import { BLOOM_LEVELS, type Bloom } from '@/data/courseSessions.sample';
import { PLAN_METHODS, PLAN_SESSION_REWRITES, PLAN_UNIT_REWRITES } from '@/data/coursePlanKai.sample';
import { clonePlan } from './coursePlan.store';
import { newRows, plural, rangeOf, rewriteRows, unitByNo, type CourseCtx } from './guideEngine';
import { niceDate, type KaiRow, type PlanDraft } from './planEngine';
import s from './planCourse.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

/** Colour index (0–5) of a unit: its place among the units in this plan (same order as the build card). */
const colourIn = (units: string[], no: string) => Math.max(0, units.indexOf(no)) % 6;

type Busy = { unit?: string; rid?: string; label: string } | null;

/**
 * Step 7 · Review: KAI's bar at the top of the result (its summary and the next step), summary tiles, a strip of
 * the free classes coloured by unit, notes from the check, and one panel per unit with its sessions. A session opens
 * in a dialog to read or edit (Bloom and method pills). ✦ chips rewrite a unit or a session; nothing is added to the
 * course until the person approves it.
 */
export function PlanReview({
  ctx,
  plan,
  notes,
  bar,
  readOnly,
  onChange,
}: {
  ctx: CourseCtx;
  plan: PlanDraft;
  notes: string[];
  bar: { text: ReactNode; next?: ReactNode; actions?: ReactNode };
  readOnly?: boolean;
  onChange: (next: PlanDraft, said: string) => void;
}) {
  const rows = newRows(plan);
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [own, setOwn] = useState<Record<string, string>>({});
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);
  const labRoom = ctx.req.slots.find((x) => /lab/i.test(x.room))?.room ?? 'Psych Lab 2';

  const units = [...new Set(rows.map((r) => r.unit))];
  const colourOf = (_c: CourseCtx, no: string) => colourIn(units, no);
  const byUnit = (u: string) => rows.filter((r) => r.unit === u);
  const used = new Map(rows.map((r) => [`${r.date} ${r.start}`, r]));
  const freeLeft = Math.max(0, ctx.free.length - rows.length);

  const rewrite = (label: string, target: { unit?: string; rid?: string }) => {
    if (readOnly || busy) return;
    setBusy({ ...target, label });
    timer.current = setTimeout(
      () => {
        const next = clonePlan(plan);
        const targets = (next.rows ?? []).filter((r) => r.kind === 'new' && (target.rid ? r.rid === target.rid : r.unit === target.unit));
        rewriteRows(targets, label, labRoom);
        const what = target.rid ? `“${targets[0]?.topic ?? 'the session'}”` : target.unit;
        onChange(next, `Rewrote ${what}: ${label.replace(/[.]+$/, '')}. Open a session to check it.`);
        setBusy(null);
        if (target.unit) setOwn((o) => ({ ...o, [target.unit!]: '' }));
      },
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 300 : 1600,
    );
  };

  const saveRow = (rid: string, patch: Partial<KaiRow>) => {
    const next = clonePlan(plan);
    const r = next.rows?.find((x) => x.rid === rid);
    if (!r) return;
    Object.assign(r, patch, { edited: true });
    onChange(next, `You edited “${r.topic}”.`);
  };

  const current = rows.find((r) => r.rid === open) ?? null;

  return (
    <section className={s.review} id="lp-review" aria-labelledby="lp-review-title">
      <div className={s.kaiBar} role="status">
        <span className={s.kaiBarIcon} aria-hidden="true">
          ✦
        </span>
        <div className={s.kaiBarBody}>
          <p className="body-md text-primary">{bar.text}</p>
          {bar.next && <p className="body-sm text-secondary">{bar.next}</p>}
          {bar.actions && <div className={s.actions}>{bar.actions}</div>}
        </div>
      </div>

      <h2 id="lp-review-title" className="heading-lg text-primary">
        Your plan
      </h2>
      <dl className={s.tiles}>
        {[
          { label: 'Sessions', value: rows.length },
          { label: 'Units', value: units.length },
          { label: 'Class dates', value: rangeOf(rows) || '·', small: true },
          { label: 'Free classes left', value: freeLeft },
          { label: 'Notes for you', value: notes.length },
        ].map((t) => (
          <div key={t.label} className={s.tile}>
            <dt className="body-xs text-secondary">{t.label}</dt>
            <dd className={cx('numeric-md text-primary tabular', 'small' in t && s.tileSmall)}>{t.value}</dd>
          </div>
        ))}
      </dl>

      <div className={s.stripWrap}>
        <p className="body-xs text-secondary">Your free classes this term, in order · coloured by unit, hatched ones stay free</p>
        <div className={s.strip} role="img" aria-label={`${rows.length} of ${ctx.free.length} free classes used`}>
          {ctx.free.map((f) => {
            const r = used.get(`${f.date} ${f.start}`);
            return <span key={`${f.date}${f.start}`} className={cx(s.stripSeg, r ? s[`c${colourOf(ctx, r.unit)}`] : s.stripFree)} title={`${niceDate(f.date)} ${f.start}${r ? ` · ${r.unit} · ${r.topic}` : ' · free'}`} />;
          })}
        </div>
        <ul className={s.legend}>
          {units.map((u) => (
            <li key={u} className="body-xs text-secondary">
              <span className={cx(s.legendDot, s[`c${colourOf(ctx, u)}`])} aria-hidden="true" />
              {u}
            </li>
          ))}
          <li className="body-xs text-secondary">
            <span className={cx(s.legendDot, s.stripFree)} aria-hidden="true" />
            Free class
          </li>
        </ul>
      </div>

      {notes.length > 0 && (
        <div className={s.notesBox}>
          <p className="label-md text-primary">Notes for you</p>
          <ul>
            {notes.map((n, i) => (
              <li key={i} className="body-sm text-secondary">
                {n}
              </li>
            ))}
          </ul>
        </div>
      )}

      {units.map((u) => {
        const list = byUnit(u);
        const info = unitByNo(ctx, u);
        const name = plan.req.units.find((x) => x.no === u)?.name ?? info?.name ?? '';
        const unitBusy = busy?.unit === u;
        return (
          <section key={u} id={`lp-unit-${u.replace(/\s+/g, '-')}`} className={cx(s.unitPanel, s[`c${colourOf(ctx, u)}`])} aria-label={`${u} · ${name}`}>
            <div className={s.unitPanelHead}>
              <div>
                <h3 className="heading-sm text-primary">
                  {u} · {name}
                </h3>
                <p className="body-xs text-secondary">
                  {plural(list.length, 'session')} · {[...new Set(list.map((r) => r.co))].join(', ')} · {rangeOf(list)}
                </p>
              </div>
            </div>
            {!readOnly && (
              <div className={s.rewrite}>
                <span className="label-sm text-ai">✦ Rewrite this unit</span>
                <div className={s.rewriteChips}>
                  {PLAN_UNIT_REWRITES.map((c) => (
                    <button key={c} type="button" className={cx('label-sm', s.redoChip, unitBusy && busy?.label === c && s.redoBusy)} disabled={!!busy} onClick={() => rewrite(c, { unit: u })}>
                      {c}
                    </button>
                  ))}
                </div>
                <form
                  className={s.redoOwn}
                  onSubmit={(e) => {
                    e.preventDefault();
                    const t = (own[u] ?? '').trim();
                    if (t) rewrite(t, { unit: u });
                  }}
                >
                  <Input aria-label={`Tell KAI what to change in ${u}`} placeholder="Or tell KAI what to change…" value={own[u] ?? ''} onChange={(e) => setOwn((o) => ({ ...o, [u]: e.target.value }))} disabled={!!busy} />
                  <Button size="sm" variant="ai" type="submit" disabled={!!busy || !(own[u] ?? '').trim()}>
                    Rewrite
                  </Button>
                </form>
              </div>
            )}
            {unitBusy ? (
              <div className={s.rewriting} role="status">
                <span className={s.dots} aria-hidden="true">
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <span className="body-sm text-secondary">KAI is rewriting it · {busy?.label}</span>
              </div>
            ) : (
              <div className={s.cards}>
                {list.map((r) => (
                  <button key={r.rid} type="button" id={`lp-s-${r.rid}`} className={cx(s.sCard, busy?.rid === r.rid && s.sCardBusy)} onClick={() => setOpen(r.rid)}>
                    <span className={cx('caption-overline', s.sDate)}>
                      {niceDate(r.date)} · {r.start}
                      {r.edited && <span title="You edited this session"> ✎</span>}
                      {r.rewritten && !r.edited && <span className="text-ai" title="KAI rewrote this session"> ✦</span>}
                    </span>
                    <span className="label-md text-primary">{r.topic}</span>
                    <span className={s.tags}>
                      <span className={cx('label-sm', s.tag, s.tagCo)}>{r.co}</span>
                      <span className={cx('label-sm', s.tag)}>{r.bloom}</span>
                      {r.method && <span className={cx('label-sm', s.tag)}>{r.method}</span>}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        );
      })}

      {current && (
        <SessionDialog
          key={current.rid}
          ctx={ctx}
          colour={colourOf(ctx, current.unit)}
          row={current}
          unitName={plan.req.units.find((x) => x.no === current.unit)?.name ?? ''}
          readOnly={readOnly}
          busy={busy?.rid === current.rid ? busy.label : busy ? 'other' : null}
          onClose={() => {
            setOpen(null);
            requestAnimationFrame(() => document.getElementById(`lp-s-${current.rid}`)?.focus());
          }}
          onSave={(patch) => saveRow(current.rid, patch)}
          onRewrite={(label) => rewrite(label, { rid: current.rid })}
        />
      )}
    </section>
  );
}

function SessionDialog({
  ctx,
  colour,
  row,
  unitName,
  readOnly,
  busy,
  onClose,
  onSave,
  onRewrite,
}: {
  ctx: CourseCtx;
  colour: number;
  row: KaiRow;
  unitName: string;
  readOnly?: boolean;
  busy: string | null;
  onClose: () => void;
  onSave: (patch: Partial<KaiRow>) => void;
  onRewrite: (label: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(row.topic);
  const [obj, setObj] = useState(row.obj);
  const [act, setAct] = useState(row.act);
  const [co, setCo] = useState(row.co);
  const [bloom, setBloom] = useState<Bloom>(row.bloom);
  const [method, setMethod] = useState(row.method ?? '');
  const [own, setOwn] = useState('');
  const reset = () => {
    setTitle(row.topic);
    setObj(row.obj);
    setAct(row.act);
    setCo(row.co);
    setBloom(row.bloom);
    setMethod(row.method ?? '');
  };
  const footer = editing ? (
    <>
      <Button
        onClick={() => {
          reset();
          setEditing(false);
        }}
      >
        Cancel
      </Button>
      <Button
        variant="primary"
        disabled={!title.trim()}
        onClick={() => {
          onSave({ topic: title.trim(), obj: obj.trim(), act: act.trim(), co: co.trim() || row.co, bloom, method });
          setEditing(false);
        }}
      >
        Save
      </Button>
    </>
  ) : (
    <>
      <Button onClick={onClose}>Close</Button>
      {!readOnly && (
        <Button variant="primary" icon="edit" disabled={!!busy} onClick={() => setEditing(true)}>
          Edit
        </Button>
      )}
    </>
  );
  return (
    <Dialog
      open
      onClose={onClose}
      width={560}
      title={editing ? 'Edit session' : row.topic}
      description={
        <span className={s.dlgUnit}>
          <span className={cx(s.legendDot, s[`c${colour}`])} aria-hidden="true" />
          {row.unit} · {unitName} · {niceDate(row.date)}, {row.start}–{row.end}
        </span>
      }
      footer={footer}
    >
      {editing ? (
        <div className={s.dlgForm}>
          <label className={s.field}>
            <span className="label-sm text-secondary">Title</span>
            <Input aria-label="Session title" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
          </label>
          <label className={s.field}>
            <span className="label-sm text-secondary">Objective</span>
            <TextArea aria-label="Objective" rows={2} value={obj} onChange={(e) => setObj(e.target.value)} />
          </label>
          <label className={s.field}>
            <span className="label-sm text-secondary">Activity</span>
            <TextArea aria-label="Activity" rows={2} value={act} onChange={(e) => setAct(e.target.value)} />
          </label>
          <div className={s.field}>
            <span className="label-sm text-secondary">Course outcome</span>
            <div className={s.pills} role="group" aria-label="Course outcome">
              {ctx.outcomes.map((o) => (
                <button key={o.id} type="button" title={o.text} className={cx('label-sm', s.pill, co === o.id && s.pillOn)} aria-pressed={co === o.id} onClick={() => setCo(o.id)}>
                  {o.id}
                </button>
              ))}
            </div>
          </div>
          <div className={s.field}>
            <span className="label-sm text-secondary">Bloom level</span>
            <div className={s.pills} role="group" aria-label="Bloom level">
              {BLOOM_LEVELS.map((b) => (
                <button key={b} type="button" className={cx('label-sm', s.pill, bloom === b && s.pillOn)} aria-pressed={bloom === b} onClick={() => setBloom(b)}>
                  {b}
                </button>
              ))}
            </div>
          </div>
          <div className={s.field}>
            <span className="label-sm text-secondary">Teaching method</span>
            <div className={s.pills} role="group" aria-label="Teaching method">
              {PLAN_METHODS.map((m) => (
                <button key={m} type="button" className={cx('label-sm', s.pill, method === m && s.pillOn)} aria-pressed={method === m} onClick={() => setMethod(m)}>
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className={s.dlgView}>
          <span className={s.tags}>
            <span className={cx('label-sm', s.tag, s.tagCo)}>{row.co}</span>
            <span className={cx('label-sm', s.tag)}>{row.bloom}</span>
            {row.method && <span className={cx('label-sm', s.tag)}>{row.method}</span>}
            {row.edited && <span className="body-xs text-secondary">✎ Edited by you</span>}
            {row.rewritten && <span className="body-xs text-ai">✦ Rewritten by KAI</span>}
          </span>
          <div>
            <p className="label-sm text-secondary">Objective</p>
            <p className="body-sm text-primary">{row.obj}</p>
          </div>
          {row.act && (
            <div>
              <p className="label-sm text-secondary">Activity</p>
              <p className="body-sm text-primary">{row.act}</p>
            </div>
          )}
          {row.topics && row.topics.length > 0 && (
            <div>
              <p className="label-sm text-secondary">Syllabus topics</p>
              <p className="body-sm text-primary">{row.topics.join(' · ')}</p>
            </div>
          )}
          {!readOnly && (
            <div className={s.rewrite}>
              <span className="label-sm text-ai">✦ Rewrite this session</span>
              {busy && busy !== 'other' ? (
                <div className={s.rewriting} role="status">
                  <span className={s.dots} aria-hidden="true">
                    <i />
                    <i />
                    <i />
                    <i />
                  </span>
                  <span className="body-sm text-secondary">KAI is rewriting it · {busy}</span>
                </div>
              ) : (
                <>
                  <div className={s.rewriteChips}>
                    {PLAN_SESSION_REWRITES.map((c) => (
                      <button key={c} type="button" className={cx('label-sm', s.redoChip)} disabled={!!busy} onClick={() => onRewrite(c)}>
                        {c}
                      </button>
                    ))}
                  </div>
                  <form
                    className={s.redoOwn}
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (own.trim()) {
                        onRewrite(own.trim());
                        setOwn('');
                      }
                    }}
                  >
                    <Input aria-label="Tell KAI what to change in this session" placeholder="Or tell KAI what to change…" value={own} onChange={(e) => setOwn(e.target.value)} disabled={!!busy} />
                    <Button size="sm" variant="ai" type="submit" disabled={!!busy || !own.trim()}>
                      Rewrite
                    </Button>
                  </form>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </Dialog>
  );
}
