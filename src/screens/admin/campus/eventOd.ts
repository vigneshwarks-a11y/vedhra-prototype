import { DEPT_CLASSES, TT_TODAY } from '@/data/admin/academics.sample';
import { STUDENTS } from '@/data/admin/campus.sample';
import { activities, PROOF_REPLY, setOd, type Activity } from '@/data/studentActivities.sample';
import { logAudit } from '@/store/audit';
import { facultyById } from '@/store/campus';
import { odRules } from '@/store/odRules';

/**
 * HOD · Campus life: events built from the students' activities (one row per event), with what each student
 * will miss and where they stand on the OD cap. The decisions write to the same activity records the faculty
 * Student activities page reads, so teachers see “Approved OD” or “Declined” straight away.
 */
export type EventRow = {
  key: string;
  title: string;
  org: string;
  kind: Activity['kind'];
  dates: string[];
  start: string;
  end: string;
  place: string;
  acts: Activity[];
};
export const HOD_APPROVER = 'Dr. Rao (HOD)';
const WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const dOf = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const dayLabel = (iso: string) => {
  const d = dOf(iso);
  return `${WD[d.getDay()]} ${d.getDate()} ${MO[d.getMonth()]}`;
};
export const whenLabel = (e: Pick<EventRow, 'dates' | 'start' | 'end'>) => `${e.dates.map(dayLabel).join(' and ')} · ${e.start} to ${e.end}`;
export const addDays = (iso: string, n: number) => {
  const d = dOf(iso);
  d.setDate(d.getDate() + n);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Psychology students only (the HOD's department) */
const PSY = new Set(STUDENTS.filter((s) => s.dept === 'Psychology').map((s) => s.id));
export const studentOf = (id: string) => STUDENTS.find((s) => s.id === id);

export function eventsFrom(acts: Activity[] = activities): EventRow[] {
  const map = new Map<string, EventRow>();
  acts
    .filter((a) => PSY.has(a.studentId) && a.kind !== 'club')
    .forEach((a) => {
      const key = `${a.title}|${a.dates.join(',')}`;
      const e = map.get(key) ?? {
        key,
        title: a.title,
        org: a.org,
        kind: a.kind,
        dates: a.dates,
        start: a.start,
        end: a.end,
        place: a.place,
        acts: [],
      };
      e.acts.push(a);
      map.set(key, e);
    });
  return [...map.values()].sort((x, y) => x.dates[0].localeCompare(y.dates[0]));
}

export const isPast = (e: EventRow) => e.dates[e.dates.length - 1] < TT_TODAY;
/** Waiting for the HOD (the HOD approves department events; others go to the Physical Director, NSS or the Principal) */
export const waitingForMe = (a: Activity) => a.od === 'pending' && a.approver === HOD_APPROVER;
/** A document the student still owes before OD can be approved (e.g. the organisers' letter) */
export const docMissing = (a: Activity) => !!a.missing && !/approval/i.test(a.missing);
/** The HOD can approve it now: theirs to decide, documents in, within the cap */
export const canApprove = (e: EventRow, a: Activity) => waitingForMe(a) && !docMissing(a) && !overCap(e, a);
export const proofDueDate = (e: Pick<EventRow, 'dates'>) => addDays(e.dates[e.dates.length - 1], odRules().proofDays);
export const proofOverdue = (e: EventRow, a: Activity) => a.proof === 'due' && proofDueDate(e) < TT_TODAY;
/** Uploaded by the student and waiting for the HOD to check it */
export const proofToCheck = (a: Activity) => a.proof === 'submitted' && !!a.proofFile;
/** Where the HOD checks one student's proof */
export const proofPath = (e: EventRow, a: Activity) => `/admin/campus/events/${encodeURIComponent(e.key)}/proof/${a.id}`;

/** What the HOD checks on a proof: the document against the student and the event */
export function proofChecks(e: EventRow, a: Activity): { text: string; ok: boolean }[] {
  const f = a.proofFile;
  if (!f) return [];
  const st = studentOf(a.studentId);
  const due = proofDueDate(e);
  return [
    {
      ok: !!st && f.nameOn.toLowerCase() === st.name.toLowerCase(),
      text: st && f.nameOn.toLowerCase() === st.name.toLowerCase() ? `Name matches: ${f.nameOn}` : `Name on it is “${f.nameOn}”, not ${st?.name ?? 'the student'}`,
    },
    {
      ok: e.dates.includes(f.dateOn),
      text: e.dates.includes(f.dateOn) ? `Date matches the event: ${dayLabel(f.dateOn)}` : `Dated ${dayLabel(f.dateOn)}; the event was ${e.dates.map(dayLabel).join(' and ')}`,
    },
    {
      ok: f.issuer === e.org,
      text: f.issuer === e.org ? `Issued by the organiser: ${f.issuer}` : `Issued by ${f.issuer}, not the organiser (${e.org})`,
    },
    {
      ok: !!f.signedBy,
      text: f.signedBy ? `Signed by ${f.signedBy}` : 'No signature or seal',
    },
    {
      ok: f.uploadedIso <= due,
      text: f.uploadedIso <= due ? `Sent on time (due ${dayLabel(due)})` : `Sent after the due date (${dayLabel(due)})`,
    },
  ];
}
/** OD days used after this event */
export const usedAfter = (e: EventRow, a: Activity) => a.odUsed + e.dates.length;
export const overCap = (e: EventRow, a: Activity) => usedAfter(e, a) > odRules().cap;

/** Psychology classes the student misses (their semester's classes that overlap the event) */
export function classesMissed(e: Pick<EventRow, 'dates' | 'start' | 'end'>, studentId: string) {
  const sem = studentOf(studentId)?.semester;
  return e.dates.flatMap((iso) => {
    const wd = dOf(iso).getDay();
    return DEPT_CLASSES.filter((c) => c.day === wd && c.semester === sem && c.start < e.end && e.start < c.end && c.students > 0).map((c) => ({ ...c, date: iso }));
  });
}
/** Teachers whose classes the event takes students out of */
export const teachersAffected = (e: EventRow, acts = e.acts) => [...new Set(acts.flatMap((a) => classesMissed(e, a.studentId).map((c) => c.teacher)))].map((id) => facultyById(id)?.name ?? id);

/* ── Decisions (each logs an audit entry; each returns an undo) ── */
const name = (a: Activity) => studentOf(a.studentId)?.name ?? a.studentId;
const snap = (ids: string[]) =>
  ids
    .map((id) => activities.find((a) => a.id === id)!)
    .filter(Boolean)
    .map((a) => ({ ...a }));
const restore = (prev: Activity[]) => () =>
  prev.forEach((p) =>
    setOd(p.id, p.od, {
      approver: p.approver,
      missing: p.missing,
      proof: p.proof,
      proofFile: p.proofFile,
      proofAsk: p.proofAsk,
      reminded: p.reminded,
    }),
  );

export function approveOd(e: EventRow, ids: string[], via?: string) {
  const prev = snap(ids);
  ids.forEach((id) => setOd(id, 'approved', { approver: HOD_APPROVER, missing: undefined }));
  logAudit({
    area: 'Campus life',
    action: 'Approved OD',
    record: `${e.title} · ${whenLabel(e)}`,
    detail: [prev.map(name).join(', '), via].filter(Boolean).join(' · '),
  });
  return restore(prev);
}
export function declineOd(e: EventRow, id: string, reason: string) {
  const prev = snap([id]);
  setOd(id, 'declined', { approver: HOD_APPROVER, missing: undefined });
  logAudit({
    area: 'Campus life',
    action: 'Declined OD',
    record: `${e.title} · ${name(prev[0])}`,
    detail: reason,
  });
  return restore(prev);
}
export function toPrincipal(e: EventRow, id: string, via?: string) {
  const prev = snap([id]);
  const a = prev[0];
  setOd(id, 'pending', {
    approver: 'Principal',
    missing: `Principal’s approval (over the ${odRules().cap}-day OD cap; recommended by the HOD)`,
  });
  logAudit({
    area: 'Campus life',
    action: 'Sent OD to the Principal',
    record: `${e.title} · ${name(a)}`,
    detail: [`${usedAfter(e, a)} of ${odRules().cap} OD days`, via].filter(Boolean).join(' · '),
  });
  return restore(prev);
}
export function markProof(e: EventRow, ids: string[], state: 'received' | 'lapsed') {
  const prev = snap(ids);
  ids.forEach((id) => setOd(id, state === 'lapsed' ? 'declined' : 'approved', { proof: state }));
  logAudit({
    area: 'Campus life',
    action: state === 'received' ? 'Proof received' : 'OD lapsed, no proof',
    record: `${e.title}`,
    detail: prev.map(name).join(', '),
  });
  return restore(prev);
}
export function askForDoc(e: EventRow, id: string, via?: string) {
  const prev = snap([id]);
  setOd(id, 'pending', { reminded: true });
  logAudit({
    area: 'Campus life',
    action: 'Asked for a document',
    record: `${e.title} · ${name(prev[0])}`,
    detail: [prev[0].missing, via].filter(Boolean).join(' · '),
  });
  return restore(prev);
}
export function remindProof(e: EventRow, ids: string[]) {
  const prev = snap(ids);
  ids.forEach((id) => setOd(id, 'approved', { reminded: true }));
  logAudit({
    area: 'Campus life',
    action: 'Reminded about proof',
    record: `${e.title}`,
    detail: prev.map(name).join(', '),
  });
  prev.forEach(uploadLater);
  return () => (prev.forEach((a) => cancelUpload(a.id)), restore(prev)());
}

/* ── Checking a proof the student uploaded ── */
export function acceptProof(e: EventRow, id: string) {
  const prev = snap([id]);
  setOd(id, 'approved', { proof: 'received', proofAsk: undefined });
  logAudit({
    area: 'Campus life',
    action: 'Proof accepted',
    record: `${e.title} · ${name(prev[0])}`,
    detail: prev[0].proofFile?.file ?? '',
  });
  return restore(prev);
}
/** Not good enough: back to the student with what's wrong; their new copy comes back as “Proof to check” */
export function askNewProof(e: EventRow, id: string, note: string) {
  const prev = snap([id]);
  setOd(id, 'approved', { proof: 'due', proofAsk: note, reminded: true });
  logAudit({
    area: 'Campus life',
    action: 'Asked for a new proof',
    record: `${e.title} · ${name(prev[0])}`,
    detail: note,
  });
  uploadLater(prev[0]);
  return () => (cancelUpload(id), restore(prev)());
}

/** Simulated student: a reminded student uploads their proof a few seconds later (sample replies only) */
export const STUDENT_REPLY_MS = 8000;
const uploads = new Map<string, ReturnType<typeof setTimeout>>();
function uploadLater(a: Activity) {
  const file = PROOF_REPLY[a.studentId];
  if (!file || uploads.has(a.id)) return;
  uploads.set(
    a.id,
    setTimeout(() => {
      uploads.delete(a.id);
      const now = activities.find((x) => x.id === a.id);
      if (now?.proof !== 'due') return;
      setOd(a.id, now.od, { proof: 'submitted', proofFile: file });
      logAudit({
        area: 'Campus life',
        action: 'Proof uploaded by the student',
        record: `${a.title} · ${name(a)}`,
        detail: file.file,
      });
    }, STUDENT_REPLY_MS),
  );
}
function cancelUpload(id: string) {
  clearTimeout(uploads.get(id));
  uploads.delete(id);
}

/** OD rules → who approves department events: move the requests still waiting to the new approver */
export const COORDINATOR = 'Psychology Society coordinator';
export function reassignDeptEvents(to: 'HOD' | 'Society coordinator') {
  const from = to === 'HOD' ? COORDINATOR : HOD_APPROVER;
  const ids = activities.filter((a) => a.od === 'pending' && a.org === 'Psychology Society' && a.approver === from).map((a) => a.id);
  const prev = snap(ids);
  ids.forEach((id) =>
    setOd(id, 'pending', {
      approver: to === 'HOD' ? HOD_APPROVER : COORDINATOR,
      missing: `${to === 'HOD' ? 'HOD' : 'Society coordinator'}’s approval`,
    }),
  );
  return { count: ids.length, undo: restore(prev) };
}
