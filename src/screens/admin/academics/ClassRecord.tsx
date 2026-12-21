import { useState } from 'react';
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { BackLink, Input, SelectField, Toast } from '@/components/controls';
import { CS_ROOMS, ROOMS, TERM_LAST_DAY, TT_TODAY, isCsClass } from '@/data/admin/academics.sample';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { facultyById } from '@/store/campus';
import { addDaysIso, checkMove, classesOn, dateOf, dayLabel, publishMove, slotLabel, undoMove, useTimetable } from '@/store/timetable';
import { Field } from '../people/recordParts';
import p from '../people/people.module.css';
import a from './academics.module.css';

const mins = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3);
const hhmm = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
const teacherName = (id: string | null) => (id ? facultyById(id)?.name ?? id : 'No teacher yet');

/** Teaching days a class can move to: today to the last teaching day, plus the week after (make-up classes) */
function moveDays() {
  const out: string[] = [];
  for (let d = TT_TODAY; d <= addDaysIso(TERM_LAST_DAY, 7); d = addDaysIso(d, 1)) {
    const wd = dateOf(d).getDay();
    if (wd !== 0 && wd !== 6) out.push(d);
  }
  return out;
}

/**
 * HOD · Timetable · one class on one date (/admin/academics/timetable/:date/:classId, ?moved=1 for a class moved
 * into that date), a full page. Move it (checks teacher, room and students, then publishes: the teacher sees it as
 * Changed), or see and undo a move already made.
 */
export function ClassRecord() {
  const { date = '', classId = '' } = useParams();
  const [params] = useSearchParams();
  const tt = useTimetable();
  const all = classesOn(date, tt).filter((o) => o.id === classId);
  const o = params.get('moved') === '1' ? all.find((x) => x.change) : all.find((x) => !x.change) ?? all[0];
  usePageBreadcrumb(`Timetable / ${o ? `${o.code} · ${dayLabel(date)}` : 'Class'}`);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const days = moveDays();
  const len = o ? mins(o.end) - mins(o.start) : 60;
  const [to, setTo] = useState({ date: days.find((d) => d > date) ?? days[0], start: o?.start ?? '09:00', room: o?.room ?? (isCsClass(classId ?? '') ? CS_ROOMS : ROOMS)[0] });
  const [reason, setReason] = useState('');
  if (!o) return <Navigate to="/admin/academics/timetable" replace />;

  const ch = o.change ?? o.movedAway;
  const past = o.date < TT_TODAY;
  const slot = { ...to, end: hhmm(mins(to.start) + len) };
  const checks = checkMove(o, o.date, slot, tt);
  const ok = checks.every((c) => c.ok) && reason.trim().length > 2;
  const starts = [9, 10, 11, 12, 14, 15, 16].map((h) => hhmm(h * 60)).filter((s) => mins(s) + len <= 17 * 60);

  return (
    <div className={p.page}>
      <BackLink to="/admin/academics/timetable">Timetable</BackLink>
      <Card className={p.recordHead}>
        <div className={p.recordTitle}>
          <h1 className="heading-xl text-primary">
            {o.code} {o.title}
          </h1>
          <p className="body-md text-secondary">
            {o.kind} · {dayLabel(o.date)}, {o.start} to {o.end} · {o.room} · {teacherName(o.teacher)}
          </p>
          <span className={p.badges}>
            {o.change ? <Badge tone="warning">Changed</Badge> : o.movedAway ? <Badge>Moved to {slotLabel(o.movedAway.to)}</Badge> : past ? <Badge>Happened</Badge> : <Badge tone="success">As timetabled</Badge>}
          </span>
        </div>
      </Card>

      <div className={p.recordLayout}>
        {ch ? (
          <Card className={p.recordCard}>
            <h2 className={p.h}>{o.change ? 'Changed' : 'Moved'}</h2>
            <dl className={p.facts}>
              {(
                [
                  ['From', `${slotLabel(ch.from)}, ${ch.from.room}`],
                  ['To', `${slotLabel(ch.to)}, ${ch.to.room}`],
                  ['Reason', ch.reason],
                  ['Published', `${ch.at}${ch.via !== 'Timetable' ? ` · ${ch.via}` : ''}`],
                ] as [string, string][]
              ).map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <div className={p.formActions}>
              <Button
                variant="danger"
                onClick={() => {
                  undoMove(ch.id);
                  setToast({ msg: 'Move undone. The class is back in its usual slot.' });
                }}
              >
                Undo move
              </Button>
              {o.movedAway && (
                <Link to={`/admin/academics/timetable/${ch.to.date}/${o.id}?moved=1`} className={p.link}>
                  Open the new slot
                </Link>
              )}
            </div>
          </Card>
        ) : past ? (
          <Card className={p.recordCard}>
            <h2 className={p.h}>Move this class</h2>
            <p className={p.sub}>This class has already happened, so it can’t be moved.</p>
          </Card>
        ) : (
          <Card className={p.recordCard}>
            <form
              className={p.form}
              onSubmit={(e) => {
                e.preventDefault();
                if (!ok) return;
                const done = publishMove(o, o.date, slot, reason.trim());
                setReason('');
                setToast({ msg: `${o.code} moved to ${slotLabel(done.to)}`, undo: () => undoMove(done.id) });
              }}
            >
              <div>
                <h2 className={p.h}>Move this class</h2>
                <p className={p.formNote}>Only this date moves. The usual weekly slot stays.</p>
              </div>
              <div className={p.formRow}>
                <Field label="Day">
                  <SelectField<string> label="Day" value={to.date} onChange={(v) => setTo((x) => ({ ...x, date: v }))} options={days.map((d) => ({ value: d, label: `${dayLabel(d)}${d > TERM_LAST_DAY ? ' (make-up week)' : ''}` }))} />
                </Field>
                <Field label="Starts at">
                  <SelectField<string> label="Starts at" value={to.start} onChange={(v) => setTo((x) => ({ ...x, start: v }))} options={starts.map((s) => ({ value: s, label: `${s} to ${hhmm(mins(s) + len)}` }))} />
                </Field>
              </div>
              <Field label="Room">
                <SelectField<string> label="Room" value={to.room} onChange={(v) => setTo((x) => ({ ...x, room: v }))} options={(isCsClass(o.id) ? CS_ROOMS : ROOMS).map((r) => ({ value: r, label: r }))} />
              </Field>
              <Field label="Reason" hint="The teacher and students see this">
                <Input aria-label="Reason" placeholder="e.g. Teacher on exam duty" value={reason} onChange={(e) => setReason(e.target.value)} />
              </Field>
              <ul className={a.checks} aria-label="Checks">
                {checks.map((c) => (
                  <li key={c.text} className={c.ok ? p.ok : p.warn}>
                    <Icon name={c.ok ? 'check' : 'alert'} size={16} />
                    {c.text}
                  </li>
                ))}
              </ul>
              <div className={p.formActions}>
                <Button type="submit" variant="primary" disabled={!ok}>
                  Publish change
                </Button>
              </div>
            </form>
          </Card>
        )}

        <Card className={p.recordCard}>
          <h2 className={p.h}>Who sees it</h2>
          <dl className={p.facts}>
            <div>
              <dt>Teacher</dt>
              <dd>{teacherName(o.teacher)}: Faculty portal → Timetable{ch ? ', marked Changed' : ''}</dd>
            </div>
            <div>
              <dt>Students</dt>
              <dd>{o.students ? `${o.students} · ${isCsClass(o.id) ? 'B.Tech CS' : 'BA Psychology'} Semester ${o.semester}, told when a move is published` : 'Enrolment still open'}</dd>
            </div>
          </dl>
          {o.teacher === 'mallika' && (
            <Link to="/timetable" className={p.link}>
              See it as Dr. Mallika K
            </Link>
          )}
        </Card>
      </div>
      {toast && <Toast tone="success" message={toast.msg} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo!(), setToast(null)) } : undefined} onClose={() => setToast(null)} />}
    </div>
  );
}
