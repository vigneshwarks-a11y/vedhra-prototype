import { useSyncExternalStore } from 'react';
import { FACULTY, OFFERINGS, STUDENTS, TERMS, type Faculty, type ImportRow, type Offering, type Student, type Term } from '@/data/admin/campus.sample';
import { logAudit } from './audit';

/**
 * Campus store: terms, people and teaching assignments. The admin portal writes here; the other portals read:
 * the faculty Courses page shows next term's courses once the term is published and the course is assigned to her.
 * Signed in as the Psychology HOD: they assign teachers and ask the Principal to publish the term.
 * In memory for the prototype (a reload resets it). Every write logs an audit entry.
 */
type State = { terms: Term[]; offerings: Offering[]; students: Student[]; faculty: Faculty[] };
let state: State = { terms: TERMS, offerings: OFFERINGS, students: STUDENTS, faculty: FACULTY };
const subs = new Set<() => void>();
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  subs.forEach((f) => f());
};
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
export const useCampus = () => useSyncExternalStore(subscribe, () => state);
export const campusSnapshot = () => state;

/* ── Reads ── */
export const facultyById = (id: string | null | undefined, s = state) => s.faculty.find((f) => f.id === id);
export const termById = (id: string, s = state) => s.terms.find((t) => t.id === id)!;
/** Teaching hours a week in a term (Odd 2026 comes from the timetable; later terms from assignments) */
export function loadOf(facId: string, termId: string, s = state) {
  if (termId === 'odd26') return facultyById(facId, s)?.nowHours ?? 0;
  return s.offerings.filter((o) => o.term === termId && o.teacher === facId).reduce((n, o) => n + o.hours, 0);
}
export const coursesOf = (facId: string, termId: string, s = state) => s.offerings.filter((o) => o.term === termId && o.teacher === facId);
/** Next-term courses a faculty member can see: assigned to them in a published term */
export function upcomingFor(facId: string, s = state) {
  const live = s.terms.filter((t) => t.state === 'published').map((t) => t.id);
  return s.offerings.filter((o) => live.includes(o.term) && o.teacher === facId).map((o) => ({ o, term: termById(o.term, s) }));
}
export const studentsIn = (programme: string, semester: number, s = state) => s.students.filter((x) => x.programme === programme && x.semester === semester && x.status === 'active');

/* ── Writes ── */
export function assignTeacher(offId: string, facId: string | null, via?: string) {
  const o = state.offerings.find((x) => x.id === offId);
  if (!o || o.teacher === facId) return;
  const before = facultyById(o.teacher)?.name;
  set({ offerings: state.offerings.map((x) => (x.id === offId ? { ...x, teacher: facId } : x)) });
  const after = facultyById(facId)?.name;
  logAudit({
    area: 'Teaching assignments',
    action: facId ? (before ? 'Reassigned' : 'Assigned') : 'Unassigned',
    record: `${o.code} ${o.title} · ${termById(o.term).name}`,
    detail: [before && `was ${before}`, after && `now ${after}`, via].filter(Boolean).join(' · '),
  });
}

/**
 * The HOD can't publish a term: they send it to the Principal, who publishes it. There is no Principal portal in
 * the prototype, so the Principal's decision arrives on its own a few seconds later (withdrawing cancels it).
 */
export const PRINCIPAL_REPLY_MS = 8000;
const pending = new Map<string, ReturnType<typeof setTimeout>>();
export function requestPublish(termId: string, note: string) {
  const t = termById(termId);
  if (t.state !== 'draft') return;
  set({ terms: state.terms.map((x) => (x.id === termId ? { ...x, state: 'requested' } : x)) });
  logAudit({ area: 'Term', action: 'Asked the Principal to publish', record: t.name, detail: note || 'No note' });
  pending.set(termId, setTimeout(() => publishTerm(termId), PRINCIPAL_REPLY_MS));
}
/** Take the request back before the Principal decides */
export function withdrawRequest(termId: string) {
  const t = termById(termId);
  if (t.state !== 'requested') return;
  clearTimeout(pending.get(termId));
  pending.delete(termId);
  set({ terms: state.terms.map((x) => (x.id === termId ? { ...x, state: 'draft' } : x)) });
  logAudit({ area: 'Term', action: 'Withdrew the publish request', record: t.name });
}

/** The Principal publishes (in the prototype, a few seconds after the HOD's request) */
export function publishTerm(termId: string, by = 'Principal') {
  const t = termById(termId);
  if (t.state !== 'draft' && t.state !== 'requested') return;
  clearTimeout(pending.get(termId));
  pending.delete(termId);
  set({ terms: state.terms.map((x) => (x.id === termId ? { ...x, state: 'published' } : x)) });
  const offs = state.offerings.filter((o) => o.term === termId);
  const teachers = new Set(offs.map((o) => o.teacher).filter(Boolean));
  logAudit({ area: 'Term', action: 'Published', by, record: t.name, detail: `${offs.length} courses · ${teachers.size} faculty notified` });
}

/** Import checked rows as students joining in a term; offerings for that programme and semester grow by the same number */
export function importStudents(rows: ImportRow[], termId: string, semester: number) {
  const added: Student[] = rows.map((r) => ({
    id: r.roll.toLowerCase(),
    name: r.name,
    initials: r.name.split(' ').map((w) => w[0]).slice(0, 2).join('').toUpperCase(),
    roll: r.roll,
    programme: r.programme,
    dept: 'Psychology',
    semester,
    section: 'Section A',
    email: r.email,
    status: 'active',
    apaar: /^\d{12}$/.test(r.apaar) ? r.apaar : undefined,
    joins: termById(termId).name,
  }));
  const prog = rows[0]?.programme;
  set({
    students: [...state.students, ...added],
    offerings: state.offerings.map((o) => (o.term === termId && o.programme === prog && o.semester === semester && o.kind !== 'Lab' ? { ...o, students: o.students + added.length } : o)),
  });
  logAudit({ area: 'Students', action: 'Imported', record: `${added.length} students · ${prog} Semester ${semester}`, detail: `Join in ${termById(termId).name} · ${added.filter((a) => !a.apaar).length} without an APAAR ID` });
  return added;
}

const FIELD_LABEL: Partial<Record<keyof Student, string>> = { name: 'name', email: 'email', semester: 'semester', section: 'section', status: 'status', hold: 'hold reason', apaar: 'APAAR ID' };
/** Edit a student's record (HOD · Students). Logs which fields changed; returns the record as it was, for undo. */
export function updateStudent(id: string, patch: Partial<Student>, action = 'Edited') {
  const prev = state.students.find((x) => x.id === id);
  if (!prev) return undefined;
  const next = { ...prev, ...patch };
  const changed = (Object.keys(patch) as (keyof Student)[]).filter((k) => prev[k] !== next[k]);
  if (!changed.length) return prev;
  set({ students: state.students.map((x) => (x.id === id ? next : x)) });
  logAudit({ area: 'Students', action, record: `${next.name} · ${next.roll}`, detail: changed.map((k) => FIELD_LABEL[k] ?? k).join(', ') });
  return prev;
}

const FAC_LABEL: Partial<Record<keyof Faculty, string>> = { name: 'name', designation: 'designation', email: 'email', cap: 'teaching hours', expertise: 'subjects' };
/** Edit a faculty record (HOD · Faculty). Logs which fields changed; returns the record as it was, for undo. */
export function updateFaculty(id: string, patch: Partial<Faculty>, action = 'Edited') {
  const prev = state.faculty.find((x) => x.id === id);
  if (!prev) return undefined;
  const next = { ...prev, ...patch };
  const changed = (Object.keys(patch) as (keyof Faculty)[]).filter((k) => JSON.stringify(prev[k]) !== JSON.stringify(next[k]));
  if (!changed.length) return prev;
  set({ faculty: state.faculty.map((x) => (x.id === id ? next : x)) });
  logAudit({ area: 'Faculty', action, record: next.name, detail: changed.map((k) => FAC_LABEL[k] ?? k).join(', ') });
  return prev;
}
