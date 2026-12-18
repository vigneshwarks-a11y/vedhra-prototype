import { useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { Dialog, Input, SelectField, TextArea, Toast } from '@/components/controls';
import t from '@/components/table.module.css';
import { usePublishedTimetable } from '@/data/shared/publishedTimetable';
import { useLearning } from '@/data/shared/learning/learningStore';
import { CLASH_ITEM, confirmMySlots, flagSlotClash } from '@/data/shared/learning/actions';
import { DAYS, TIMES, buildGrid, facultyWeek } from '@/screens/admin/agents/timetableModel';
import { decisionOf, useAssignments } from '@/screens/admin/assign/assignStore';
import { fmtDate } from '@/screens/shared/journey/PublishedWeek';
import j from '@/screens/shared/journey/journey.module.css';
import w from '@/screens/shared/journey/work.module.css';

/**
 * Faculty · Timetable: next semester's slots from the Dean's timetable with KAI (overall user flow, Dean · Timetable
 * with KAI → Faculty · Timetable). Confirm my slots goes to the Dean as an update; Flag a clash goes to her as a
 * decision, and her reply shows here.
 */
export function NextSemesterSlots() {
  const tt = usePublishedTimetable();
  const learning = useLearning();
  const st = useAssignments();
  const semester = tt?.semester ?? 'Even 2027';
  // The published week once there is one, else KAI's draft (option A) the Dean is working on
  const week = useMemo(() => tt?.facultyWeek ?? facultyWeek(buildGrid({ option: 'A', seed: 1, locks: [] })), [tt]);
  const label = (x: (typeof week)[number]) => `${x.day} ${x.time} · ${x.course}`;
  const [open, setOpen] = useState(false);
  const [flagOpen, setFlagOpen] = useState(false);
  const [slot, setSlot] = useState('');
  const [reason, setReason] = useState('');
  const [proposal, setProposal] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const busy = new Set(week.map((x) => `${x.day} ${x.time}`));
  const freeSlot = DAYS.flatMap((d) => TIMES.map((x) => `${d} ${x}`)).find((k) => !busy.has(k) && !k.endsWith('09:00')) ?? '';
  const confirmed = learning.slots.confirmedAt;
  const flags = learning.slots.flags;
  const waiting = flags.filter((x) => !decisionOf(CLASH_ITEM(x.slot), st)?.decision).length;

  const openFlag = (x?: (typeof week)[number]) => {
    const target = x ?? week[week.length - 1];
    setSlot(label(target));
    setReason(/Mentoring/i.test(target.course) ? 'This clashes with the remedial session I hold for my mentees.' : 'I invigilate the end-semester practicals at this time.');
    setProposal(freeSlot);
    setFlagOpen(true);
  };

  return (
    <Card className={j.notice} aria-labelledby="next-slots">
      <div className={j.noticeHead}>
        <span className={j.noticeIcon} aria-hidden="true">
          <Icon name="calendar" size={16} />
        </span>
        <div className={j.noticeText}>
          <h2 id="next-slots" className="heading-sm text-primary">
            {semester} · your {week.length} slots
          </h2>
          <p className="body-sm text-secondary">
            {confirmed ? `Confirmed ${fmtDate(confirmed)}` : tt ? `Published by ${tt.by}` : 'Proposed by the Dean with KAI'}
            {flags.length ? ` · ${flags.length} clash${flags.length === 1 ? '' : 'es'} flagged${waiting ? `, ${waiting} with the Dean` : ''}` : ''}
          </p>
        </div>
        <Button size="sm" variant="secondary" icon={open ? 'chevron-up' : 'chevron-down'} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          {open ? 'Hide' : 'Show slots'}
        </Button>
        {confirmed ? (
          <Badge tone="success">Confirmed</Badge>
        ) : (
          <Button
            size="sm"
            variant="primary"
            icon="check"
            onClick={() => {
              confirmMySlots(semester, week.length);
              setToast('Slots confirmed. Prof. Lakshmi Rao, Dean, sees it in her Tasks.');
            }}
          >
            Confirm my slots
          </Button>
        )}
      </div>
      {open && (
        <>
          <div className={t.wrap}>
            <table className={`${t.table} ${t.dense}`}>
              <thead>
                <tr>
                  <th scope="col">Day</th>
                  <th scope="col">Time</th>
                  <th scope="col">Course</th>
                  <th scope="col">Room</th>
                  <th scope="col">Status</th>
                  <th scope="col">
                    <span className="visually-hidden">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {week.map((x, i) => {
                  const flag = flags.find((f) => f.slot === label(x));
                  const d = flag ? decisionOf(CLASH_ITEM(flag.slot), st) : undefined;
                  const reply = d?.decision ? d.steps[d.steps.length - 1] : undefined;
                  return (
                    <tr key={i}>
                      <td>{x.day}</td>
                      <td className="tabular">{x.time}</td>
                      <td>{x.course}</td>
                      <td>{x.room}</td>
                      <td>
                        {flag ? (
                          <span title={reply?.note}>
                            <Badge tone={d?.decision === 'approved' ? 'success' : d?.decision === 'returned' ? 'danger' : 'warning'}>
                              {d?.decision === 'approved' ? 'Move approved' : d?.decision === 'returned' ? 'Kept by the Dean' : 'With the Dean'}
                            </Badge>
                          </span>
                        ) : confirmed ? (
                          <Badge tone="success">Confirmed</Badge>
                        ) : (
                          <Badge tone="neutral">To confirm</Badge>
                        )}
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        {!flag && (
                          <Button size="sm" variant="secondary" onClick={() => openFlag(x)}>
                            Flag a clash
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {flags
            .map((x) => ({ x, d: decisionOf(CLASH_ITEM(x.slot), st) }))
            .filter(({ d }) => d?.decision)
            .map(({ x, d }) => {
              const r = d!.steps[d!.steps.length - 1];
              return (
                <p key={x.approvalId} className={`body-sm text-primary ${w.reply}`}>
                  Prof. Lakshmi Rao, Dean, {d!.decision === 'approved' ? 'approved moving' : 'kept'} {x.slot}
                  {r.note ? `: “${r.note}”` : ''} · {fmtDate(r.at)}
                </p>
              );
            })}
        </>
      )}

      <Dialog
        open={flagOpen}
        onClose={() => setFlagOpen(false)}
        title="Flag a clash"
        description="Goes to Prof. Lakshmi Rao, Dean of Academics, for a decision"
        footer={
          <>
            <Button onClick={() => setFlagOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              icon="send"
              disabled={!slot || !reason.trim()}
              onClick={() => {
                flagSlotClash(semester, slot, reason.trim(), proposal.trim());
                setFlagOpen(false);
                setOpen(true);
                setToast('Clash sent to the Dean. Her reply shows here.');
              }}
            >
              Send to Dean
            </Button>
          </>
        }
      >
        <div className={w.dialogBody}>
          <SelectField label="Slot" value={slot} onChange={setSlot} options={week.filter((x) => !flags.some((f) => f.slot === label(x))).map((x) => ({ value: label(x), label: label(x) }))} />
          <label className={w.field}>
            <span className="label-sm text-secondary">What clashes</span>
            <TextArea aria-label="What clashes" className={w.textarea} value={reason} onChange={(e) => setReason(e.target.value)} />
          </label>
          <label className={w.field}>
            <span className="label-sm text-secondary">Move it to (KAI found this free for you, the room and the section)</span>
            <Input aria-label="Move it to" value={proposal} onChange={(e) => setProposal(e.target.value)} />
          </label>
        </div>
      </Dialog>
      {toast && <Toast tone="success" message={toast} onClose={() => setToast(null)} />}
    </Card>
  );
}
