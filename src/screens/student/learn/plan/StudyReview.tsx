import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/Button';
import { Dialog, Input, SelectField } from '@/components/controls';
import { addDays, dayLabel, TODAY_ISO, toDate, weekdayOf, type PlanTask } from '@/data/student/learn.sample';
import { COURSE_REWRITES, PLAN_REWRITES, TASK_REWRITES, TASK_TYPES } from '@/data/student/studyGuide.sample';
import { cx, Dots, guideStyles as s, reduced } from '@/components/kai/guide/GuidePieces';
import { colourOf, endOf, examOf, plural, rewriteTasks, shortName, type Answers, type DraftTask } from './studyGuide';
import g from './studyGuide.module.css';

type Busy = { scope: string; label: string } | null;
const h = (m: number) => `${Math.round((m / 60) * 10) / 10} h`;

/**
 * Step 7 · Review: KAI's bar (summary and next step), tiles, a week strip of the planned days, notes, and one panel
 * per course with its dated tasks. A task opens in a dialog to edit; ✦ chips rewrite the plan, a course or a task.
 * Nothing goes into My Study Plan until the student adds it.
 */
export function StudyReview({
  a,
  tasks,
  notes,
  existing,
  bar,
  readOnly,
  onChange,
}: {
  a: Answers;
  tasks: DraftTask[];
  notes: string[];
  existing: PlanTask[];
  bar: { text: ReactNode; next?: ReactNode; actions?: ReactNode };
  readOnly?: boolean;
  onChange: (next: DraftTask[], said: string) => void;
}) {
  const [open, setOpen] = useState<string | null>(null);
  const [busy, setBusy] = useState<Busy>(null);
  const [own, setOwn] = useState<Record<string, string>>({});
  const timer = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => () => clearTimeout(timer.current), []);

  const courses = [...new Set(tasks.map((t) => t.courseId))];
  const first = tasks[0]?.iso ?? TODAY_ISO;
  const last = tasks[tasks.length - 1]?.iso ?? TODAY_ISO;
  const mins = tasks.reduce((n, t) => n + t.mins, 0);

  const rewrite = (label: string, scope: string, pick: (t: DraftTask) => boolean) => {
    if (readOnly || busy) return;
    setBusy({ scope, label });
    timer.current = setTimeout(
      () => {
        const r = rewriteTasks(tasks, pick, label, a, existing);
        const where = scope === 'plan' ? 'the plan' : scope.startsWith('r') ? 'this task' : shortName(scope);
        onChange(r.tasks, `Rewrote ${where} (${label.replace(/[.]+$/, '')}): ${r.said.replace(/^I /, '')}`);
        setBusy(null);
        setOwn((o) => ({ ...o, [scope]: '' }));
      },
      reduced() ? 300 : 1400,
    );
  };
  const save = (rid: string, patch: Partial<DraftTask>) => {
    const next = tasks.map((t) => (t.rid === rid ? { ...t, ...patch, edited: true } : t)).sort((x, y) => (x.iso + x.time).localeCompare(y.iso + y.time));
    onChange(next, `You edited “${patch.title ?? tasks.find((t) => t.rid === rid)?.title}”.`);
  };

  // Week strip: Monday of the first week to Sunday of the last
  const mon = addDays(first, -((toDate(first).getDay() + 6) % 7));
  const stripDays: string[] = [];
  for (let d = mon; d <= last || (toDate(d).getDay() + 6) % 7 !== 0; d = addDays(d, 1)) stripDays.push(d);
  const examDays = new Set(courses.map((c) => examOf(c)?.iso).filter(Boolean));

  const current = tasks.find((t) => t.rid === open) ?? null;

  const rewriteBox = (scope: string, chips: string[], pick: (t: DraftTask) => boolean, title: string) => (
    <div className={s.rewrite}>
      <span className="label-sm text-ai">✦ {title}</span>
      <div className={s.rewriteChips}>
        {chips.map((c) => (
          <button key={c} type="button" className={cx('label-sm', s.redoChip, busy?.scope === scope && busy.label === c && s.redoBusy)} disabled={!!busy} onClick={() => rewrite(c, scope, pick)}>
            {c}
          </button>
        ))}
      </div>
      <form
        className={s.redoOwn}
        onSubmit={(e) => {
          e.preventDefault();
          const t = (own[scope] ?? '').trim();
          if (t) rewrite(t, scope, pick);
        }}
      >
        <Input aria-label={`Tell KAI what to change: ${title}`} placeholder="Or tell KAI what to change, e.g. “no weekends”…" value={own[scope] ?? ''} onChange={(e) => setOwn((o) => ({ ...o, [scope]: e.target.value }))} disabled={!!busy} />
        <Button size="sm" variant="ai" type="submit" disabled={!!busy || !(own[scope] ?? '').trim()}>
          Rewrite
        </Button>
      </form>
    </div>
  );

  return (
    <section className={s.review} id="lp-review" aria-labelledby="sp-review-title">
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

      <h2 id="sp-review-title" className="heading-lg text-primary">
        Your study plan
      </h2>
      <dl className={s.tiles}>
        {[
          { label: 'Study tasks', value: String(tasks.length) },
          { label: 'Courses', value: String(courses.length) },
          { label: 'Study time', value: h(mins) },
          { label: 'Dates', value: tasks.length ? `${dayLabel(first)} to ${dayLabel(last)}` : '·', small: true },
          { label: 'Notes for you', value: String(notes.length) },
        ].map((t) => (
          <div key={t.label} className={s.tile}>
            <dt className="body-xs text-secondary">{t.label}</dt>
            <dd className={cx('numeric-md text-primary tabular', t.small && s.tileSmall)}>{t.value}</dd>
          </div>
        ))}
      </dl>

      <div className={s.stripWrap}>
        <div className={g.weekStrip} role="list" aria-label="Planned days">
          {stripDays.map((d) => {
            const day = tasks.filter((t) => t.iso === d);
            const off = d < TODAY_ISO;
            return (
              <div key={d} role="listitem" className={cx(g.stripDay, off && g.stripDayOff, examDays.has(d) && g.stripDayExam)} aria-label={`${dayLabel(d)}: ${day.length ? plural(day.length, 'task') : 'nothing planned'}${examDays.has(d) ? ', exam day' : ''}`}>
                <span className="label-sm text-secondary">
                  {weekdayOf(d)} {toDate(d).getDate()}
                </span>
                <span className={g.stripDots}>
                  {day.map((t) => (
                    <span key={t.rid} className={cx(g.stripDot, s[`c${colourOf(t.courseId)}`])} title={`${t.time} · ${shortName(t.courseId)} · ${t.title}`} />
                  ))}
                </span>
              </div>
            );
          })}
        </div>
        <ul className={s.legend}>
          {courses.map((c) => (
            <li key={c} className="body-xs text-secondary">
              <span className={cx(s.legendDot, s[`c${colourOf(c)}`])} aria-hidden="true" />
              {shortName(c)}
            </li>
          ))}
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

      {!readOnly && (busy?.scope === 'plan' ? <Rewriting label={busy.label} /> : rewriteBox('plan', PLAN_REWRITES, () => true, 'Rewrite the whole plan'))}

      {courses.map((c) => {
        const list = tasks.filter((t) => t.courseId === c);
        const exam = examOf(c);
        return (
          <section key={c} className={cx(s.unitPanel, s[`c${colourOf(c)}`])} aria-label={shortName(c)}>
            <div className={s.unitPanelHead}>
              <div>
                <h3 className="heading-sm text-primary">{shortName(c)}</h3>
                <p className="body-xs text-secondary">
                  {plural(list.length, 'task')} · {h(list.reduce((n, t) => n + t.mins, 0))} · until {dayLabel(endOf(c, a.goal))}
                  {exam && a.goal === 'midsem' ? ` · end-sem ${exam.date}` : ''}
                </p>
              </div>
            </div>
            {!readOnly && busy?.scope !== c && rewriteBox(c, COURSE_REWRITES, (t) => t.courseId === c, `Rewrite ${shortName(c)}`)}
            {busy?.scope === c ? (
              <Rewriting label={busy.label} />
            ) : (
              <div className={s.cards}>
                {list.map((t) => (
                  <button key={t.rid} type="button" id={`sp-t-${t.rid}`} className={cx(s.sCard, busy?.scope === t.rid && s.sCardBusy)} onClick={() => setOpen(t.rid)}>
                    <span className={cx('caption-overline', s.sDate)}>
                      {dayLabel(t.iso)} · {t.time}
                      {t.edited && <span title="You edited this task"> ✎</span>}
                      {t.rewritten && !t.edited && (
                        <span className="text-ai" title="KAI rewrote this task">
                          {' '}
                          ✦
                        </span>
                      )}
                    </span>
                    <span className="label-md text-primary">{t.title}</span>
                    <span className={s.tags}>
                      <span className={cx('label-sm', s.tag, s.tagCo)}>{t.type}</span>
                      <span className={cx('label-sm', s.tag)}>{t.mins} min</span>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </section>
        );
      })}

      {current && (
        <TaskDialog
          key={current.rid + current.iso + current.time}
          a={a}
          task={current}
          readOnly={readOnly}
          busy={busy?.scope === current.rid ? busy.label : busy ? 'other' : null}
          onClose={() => {
            setOpen(null);
            requestAnimationFrame(() => document.getElementById(`sp-t-${current.rid}`)?.focus());
          }}
          onSave={(p) => save(current.rid, p)}
          onRewrite={(label) => rewrite(label, current.rid, (t) => t.rid === current.rid)}
        />
      )}
    </section>
  );
}

function Rewriting({ label }: { label: string }) {
  return (
    <div className={s.rewriting} role="status">
      <Dots />
      <span className="body-sm text-secondary">KAI is rewriting it · {label}</span>
    </div>
  );
}

function TaskDialog({ a, task, readOnly, busy, onClose, onSave, onRewrite }: { a: Answers; task: DraftTask; readOnly?: boolean; busy: string | null; onClose: () => void; onSave: (p: Partial<DraftTask>) => void; onRewrite: (label: string) => void }) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [iso, setIso] = useState(task.iso);
  const [time, setTime] = useState(task.time);
  const [mins, setMins] = useState(task.mins);
  const [type, setType] = useState(task.type);
  const [own, setOwn] = useState('');
  const end = endOf(task.courseId, a.goal);
  const dates: string[] = [];
  for (let d = TODAY_ISO; d <= end; d = addDays(d, 1)) dates.push(d);
  const footer = editing ? (
    <>
      <Button onClick={() => setEditing(false)}>Cancel</Button>
      <Button
        variant="primary"
        disabled={!title.trim() || !/^\d{2}:\d{2}$/.test(time)}
        onClick={() => {
          onSave({ title: title.trim(), iso, time, mins, type });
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
      title={editing ? 'Edit study task' : task.title}
      description={
        <span className={s.dlgUnit}>
          <span className={cx(s.legendDot, s[`c${colourOf(task.courseId)}`])} aria-hidden="true" />
          {shortName(task.courseId)} · {dayLabel(task.iso)}, {task.time} · {task.mins} min
        </span>
      }
      footer={footer}
    >
      {editing ? (
        <div className={s.dlgForm}>
          <label className={s.field}>
            <span className="label-sm text-secondary">Task</span>
            <Input aria-label="Task" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
          </label>
          <div className={s.fieldRow}>
            <div className={s.field}>
              <span className="label-sm text-secondary">Date</span>
              <SelectField label="Date" value={iso} onChange={setIso} options={dates.map((d) => ({ value: d, label: dayLabel(d) }))} />
            </div>
            <label className={s.field}>
              <span className="label-sm text-secondary">Start time</span>
              <Input aria-label="Start time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
            </label>
          </div>
          <div className={s.field}>
            <span className="label-sm text-secondary">Length</span>
            <div className={s.pills} role="group" aria-label="Length">
              {[20, 30, 45, 60, 90].map((m) => (
                <button key={m} type="button" className={cx('label-sm', s.pill, mins === m && s.pillOn)} aria-pressed={mins === m} onClick={() => setMins(m)}>
                  {m} min
                </button>
              ))}
            </div>
          </div>
          <div className={s.field}>
            <span className="label-sm text-secondary">Type</span>
            <div className={s.pills} role="group" aria-label="Type">
              {TASK_TYPES.map((t) => (
                <button key={t} type="button" className={cx('label-sm', s.pill, type === t && s.pillOn)} aria-pressed={type === t} onClick={() => setType(t)}>
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className={s.dlgView}>
          <span className={s.tags}>
            <span className={cx('label-sm', s.tag, s.tagCo)}>{task.type}</span>
            <span className={cx('label-sm', s.tag)}>{task.topic}</span>
            {task.edited && <span className="body-xs text-secondary">✎ Edited by you</span>}
            {task.rewritten && <span className="body-xs text-ai">✦ Rewritten by KAI</span>}
          </span>
          <p className="body-sm text-secondary">Placed in your free time from the timetable, before {dayLabel(end)}. A personal study task: missing it never changes your grades.</p>
          {!readOnly && (
            <div className={s.rewrite}>
              <span className="label-sm text-ai">✦ Rewrite this task</span>
              {busy && busy !== 'other' ? (
                <Rewriting label={busy} />
              ) : (
                <>
                  <div className={s.rewriteChips}>
                    {TASK_REWRITES.map((c) => (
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
                    <Input aria-label="Tell KAI what to change in this task" placeholder="Or tell KAI what to change…" value={own} onChange={(e) => setOwn(e.target.value)} disabled={!!busy} />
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
