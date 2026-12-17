import { useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card, CardHeader, KaiNote } from '@/components/composites';
import { BackLink, InfoTip, PageHeader, SegmentedControl, SelectField, TextArea } from '@/components/controls';
import t from '@/components/table.module.css';
import { studentCourses } from '@/data/student/courses.sample';
import { DUTY_PREFILL, LEAVE_TYPES, addLeave, classesOn, countDays, getLeave, isoLabel, removeLeave, updateLeave, type LeaveLength, type LeaveType } from '@/data/student/attendanceLog.sample';
import s from './attendanceViews.module.css';
import { DateField } from '@/components/DateField';

const BACK = '/student/attendance?tab=leave';
const MAX_FILES = 5;
const pct = (a: number, h: number) => `${((a / h) * 100).toFixed(1)}%`;

/** Full-page leave form: new (`/leave/new`), view (`/leave/:id`) or edit (`/leave/:id?edit=1`). `?kai=duty` pre-fills the duty leave KAI drafted. */
export function StudentLeaveForm() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const existing = id && id !== 'new' ? getLeave(id) : undefined;
  const kai = !existing && params.get('kai') === 'duty';
  const editing = !!existing && params.get('edit') === '1' && existing.status === 'Pending';
  const readOnly = !!existing && !editing;
  const init = existing ?? (kai ? DUTY_PREFILL : undefined);

  const [type, setType] = useState<LeaveType>(init?.type ?? 'Medical');
  const [length, setLength] = useState<LeaveLength>(init?.length ?? 'full');
  const [from, setFrom] = useState(init?.from ?? '');
  const [to, setTo] = useState(init?.to ?? '');
  const [reason, setReason] = useState(init?.reason ?? '');
  const [files, setFiles] = useState<string[]>(init?.attachments ?? []);
  const fileRef = useRef<HTMLInputElement>(null);

  const half = length !== 'full';
  const end = half ? from : to;
  const days = countDays(from, end, length);
  const classes = useMemo(() => (from && end && end >= from ? classesFor(from, end, length) : []), [from, end, length]);
  const counts = countBy(classes);
  const duty = type === 'Duty / OD';
  const valid = !!from && !!end && end >= from && days > 0 && reason.trim().length > 2;

  const submit = () => {
    const data = { type, from, to: end, length, days, reason: reason.trim(), attachments: files };
    if (existing) {
      updateLeave(existing.id, data);
      navigate(BACK, { state: { toast: 'Leave request updated' } });
    } else {
      addLeave(data);
      navigate(BACK, { state: { toast: 'Leave request sent · Pending approval' } });
    }
  };
  const addFiles = (list: FileList | null) => {
    if (!list) return;
    setFiles((f) => [...f, ...Array.from(list).map((x) => x.name)].slice(0, MAX_FILES));
  };

  const title = existing ? (readOnly ? `${existing.type} leave` : 'Edit leave request') : 'Apply for leave';

  return (
    <div className="page-stack" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-12)' }}>
      <BackLink to={BACK}>Leave</BackLink>
      <PageHeader
        title={title}
        kaiLine={false}
        subtitle={existing ? undefined : 'Goes to Dr. Rao (HOD)'}
        actions={
          readOnly && existing?.status === 'Pending' ? (
            <>
              <Button icon="edit" to={`/student/attendance/leave/${existing.id}?edit=1`}>
                Edit
              </Button>
              <Button
                icon="delete"
                onClick={() => {
                  removeLeave(existing.id);
                  navigate(BACK, { state: { toast: 'Leave request withdrawn' } });
                }}
              >
                Withdraw
              </Button>
            </>
          ) : undefined
        }
      />
      {kai && <KaiNote source="Events (inter-college debate, Fri 4 Dec), attendance policy 3.6 and your timetable.">Filled for Friday’s debate. Check, then send.</KaiNote>}
      <div className={s.form}>
        <Card>
          <CardHeader title="Request" />
          {readOnly ? (
            <div className={s.view}>
              <div className={s.kv}>
                <span className="body-sm text-secondary">Status</span>
                <span>
                  <Badge tone={existing!.status === 'Approved' ? 'success' : existing!.status === 'Rejected' ? 'danger' : 'warning'}>{existing!.status}</Badge>
                </span>
              </div>
              <div className={s.kv}>
                <span className="body-sm text-secondary">Type</span>
                <span className="label-md text-primary">{existing!.type}</span>
              </div>
              <div className={s.kv}>
                <span className="body-sm text-secondary">Dates</span>
                <span className="body-sm text-primary tabular">
                  {existing!.from === existing!.to ? isoLabel(existing!.from) : `${isoLabel(existing!.from)} to ${isoLabel(existing!.to)}`} · {existing!.days} {existing!.days === 1 ? 'day' : 'days'}
                  {existing!.length !== 'full' && ` · ${existing!.length === 'first' ? 'first half' : 'second half'}`}
                </span>
              </div>
              <div className={s.kv}>
                <span className="body-sm text-secondary">Reason</span>
                <span className="body-sm text-primary">{existing!.reason}</span>
              </div>
              <div className={s.kv}>
                <span className="body-sm text-secondary">Approver</span>
                <span className="body-sm text-primary">{existing!.approver}</span>
              </div>
              <div className={s.kv}>
                <span className="body-sm text-secondary">Attachments</span>
                <span className="body-sm text-primary">{existing!.attachments.length ? existing!.attachments.join(', ') : 'None'}</span>
              </div>
            </div>
          ) : (
            <>
              <div className={s.fields}>
                <div className={s.two}>
                  <div className={s.field}>
                    <span className="label-md text-primary">Leave type</span>
                    <SelectField label="Leave type" value={type} onChange={(v) => setType(v)} options={LEAVE_TYPES.map((x) => ({ value: x, label: x }))} />
                  </div>
                  <div className={s.field}>
                    <span className="label-md text-primary">How long</span>
                    <SegmentedControl
                      label="How long"
                      value={length}
                      onChange={setLength}
                      items={[
                        { id: 'full', label: 'Full days' },
                        { id: 'first', label: 'First half' },
                        { id: 'second', label: 'Second half' },
                      ]}
                    />
                  </div>
                </div>
                <div className={s.two}>
                  <div className={s.field}>
                    <DateField label={half ? 'Date' : 'From'} value={from} onChange={setFrom} max={!half && to ? to : undefined} />
                  </div>
                  {!half && (
                    <div className={s.field}>
                      <DateField label="To" value={to} onChange={setTo} min={from || undefined} />
                    </div>
                  )}
                </div>
                <div className={s.field}>
                  <span className="label-md text-primary">Reason</span>
                  <TextArea aria-label="Reason" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />
                </div>
                <div className={s.field}>
                  <span className="label-md text-primary">
                    Attachments <InfoTip size={14}>Up to {MAX_FILES} files. Medical leave needs a doctor’s note; duty leave needs the event letter.</InfoTip>
                  </span>
                  <div className={s.files}>
                    {files.map((f) => (
                      <span key={f} className={`body-sm ${s.file}`}>
                        <Icon name="file" size={14} />
                        {f}
                        <button type="button" aria-label={`Remove ${f}`} onClick={() => setFiles(files.filter((x) => x !== f))}>
                          <Icon name="close" size={12} />
                        </button>
                      </span>
                    ))}
                    {files.length < MAX_FILES && (
                      <Button size="sm" icon="upload" onClick={() => fileRef.current?.click()}>
                        Add file
                      </Button>
                    )}
                    <input
                      ref={fileRef}
                      type="file"
                      multiple
                      className={s.hidden}
                      onChange={(e) => {
                        addFiles(e.target.files);
                        e.target.value = '';
                      }}
                      aria-label="Attachment"
                    />
                  </div>
                </div>
              </div>
              <div className={s.footer}>
                <Button onClick={() => navigate(BACK)}>Cancel</Button>
                <Button variant="primary" icon="send" disabled={!valid} onClick={submit}>
                  {existing ? 'Save changes' : 'Send request'}
                </Button>
              </div>
            </>
          )}
        </Card>
        <Card>
          <CardHeader title="Classes affected" />
          {readOnly && existing ? (
            <ClassTable list={classesFor(existing.from, existing.to, existing.length)} counts={countBy(classesFor(existing.from, existing.to, existing.length))} duty={existing.type === 'Duty / OD'} />
          ) : (
            <ClassTable list={classes} counts={counts} duty={duty} />
          )}
        </Card>
      </div>
    </div>
  );
}

function classesFor(from: string, to: string, length: LeaveLength) {
  const out: ReturnType<typeof classesOn> = [];
  for (let d = new Date(`${from}T00:00`); ; d.setDate(d.getDate() + 1)) {
    const k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (k > to) break;
    out.push(...classesOn(k, length));
  }
  return out;
}
const countBy = (list: ReturnType<typeof classesOn>) => list.reduce<Record<string, number>>((m, c) => ({ ...m, [c.courseId]: (m[c.courseId] ?? 0) + 1 }), {});

function ClassTable({ list, counts, duty }: { list: ReturnType<typeof classesOn>; counts: Record<string, number>; duty: boolean }) {
  if (!list.length) {
    return (
      <p className="body-sm text-tertiary" style={{ padding: 'var(--space-16)' }}>
        Pick dates to see the classes you’d miss.
      </p>
    );
  }
  return (
    <>
      <table className={t.table}>
        <thead>
          <tr>
            <th>Date</th>
            <th>Course</th>
            <th>Time</th>
          </tr>
        </thead>
        <tbody>
          {list.map((c, i) => (
            <tr key={i}>
              <td className="tabular">{isoLabel(c.iso)}</td>
              <td>{c.course}</td>
              <td className="tabular">{c.time}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className={s.impact}>
        <span className="label-md text-primary">
          Attendance <InfoTip size={14}>{duty ? 'Duty leave classes do not count as absences once approved.' : 'Where each course lands if these classes count as absences.'}</InfoTip>
        </span>
      </div>
      <table className={t.table}>
        <tbody>
          {Object.entries(counts).map(([cid, n]) => {
            const c = studentCourses.find((x) => x.id === cid)!;
            const after = duty ? pct(c.attended, c.held) : pct(c.attended, c.held + n);
            const low = !duty && (c.attended / (c.held + n)) * 100 < 75;
            return (
              <tr key={cid}>
                <td>{c.title}</td>
                <td className="tabular text-secondary">{pct(c.attended, c.held)}</td>
                <td className={`tabular ${t.num}`}>
                  <span className={low ? 'text-warning' : duty ? 'text-success' : 'text-primary'}>{after}</span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
