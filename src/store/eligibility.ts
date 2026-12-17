import { useEffect, useSyncExternalStore } from 'react';
import { ELIG_DUE, MEDICAL_GROUNDS, OFFICE_HOLDS, TICKETS_ON, type OfficeHold } from '@/data/admin/eligibility.sample';
import { attendanceRows, band, creditable, type AttRow } from '@/screens/admin/academics/attendanceRows';
import { approvalsSnapshot, useApprovals, type Approval } from '@/screens/admin/approvals/store';
import { campusSnapshot, updateStudent, useCampus } from './campus';
import { useCredits } from './attendance';
import { logAudit } from './audit';

/**
 * Exam eligibility (HOD portal → Exams → Exam eligibility). Who can sit which end-semester paper, worked out live from
 * attendance (credits included), condonations and other offices' holds. The HOD certifies the list to the exam cell,
 * which issues hall tickets; the outcome then shows in People → Students and in Dr. Mallika K's rosters.
 * In memory for the prototype (a reload resets it). Every write logs an audit entry.
 */

/* ── Per-paper status ── */
export type PaperStatus = 'ok' | 'credit' | 'recommend' | 'principal' | 'condoned' | 'declined' | 'short' | 'detained';
export const PAPER: Record<PaperStatus, { label: string; tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'; eligible: boolean; open: boolean }> = {
  ok: { label: 'Eligible', tone: 'success', eligible: true, open: false },
  condoned: { label: 'Eligible on condonation', tone: 'info', eligible: true, open: false },
  credit: { label: 'Credit approved OD or leave', tone: 'warning', eligible: false, open: true },
  recommend: { label: 'Condonation: needs your recommendation', tone: 'warning', eligible: false, open: true },
  principal: { label: 'Condonation with the Principal', tone: 'warning', eligible: false, open: true },
  declined: { label: 'Not eligible: condonation declined', tone: 'danger', eligible: false, open: false },
  short: { label: 'Not eligible: 65 to 75%, no medical grounds', tone: 'danger', eligible: false, open: false },
  detained: { label: 'Not eligible: below 65%', tone: 'danger', eligible: false, open: false },
};

/** Short form for table rows */
export const PAPER_SHORT: Record<PaperStatus, string> = { ok: 'eligible', condoned: 'eligible on condonation', credit: 'approved OD or leave to credit', recommend: 'condonation needs your recommendation', principal: 'condonation with the Principal', declined: 'condonation declined', short: '65 to 75%, no medical grounds', detained: 'below 65%' };

export type Paper = { row: AttRow; status: PaperStatus; ground?: (typeof MEDICAL_GROUNDS)[number]; approval?: Approval };
export type Ticket = 'issued' | 'partial' | 'withheld';
export type Outcome = { ticket: Ticket; papers: string[]; notEligible: string[]; why?: string };
export type EligStudent = {
  id: string;
  name: string;
  initials: string;
  roll: string;
  semester: number;
  papers: Paper[];
  holds: (OfficeHold & { cleared?: string; reminded?: string })[];
  lowest?: AttRow;
  status: { label: string; tone: 'success' | 'info' | 'warning' | 'danger'; key: 'eligible' | 'condoned' | 'open' | 'hold' | 'partial' };
  notice?: { at: string; what: string };
};

type CertState = { step: 'draft' | 'sent' | 'issued'; sent?: { at: string; note: string }; issued?: { at: string; outcomes: Record<string, Outcome> } };
type State = {
  cert: CertState;
  /** Condonations the HOD recommended here (key studentId:course), and the Principal's decisions */
  recommended: Record<string, string>;
  principal: Record<string, { decision: 'condoned' | 'declined'; at: string }>;
  cleared: Record<string, string>;
  reminded: Record<string, string>;
  notices: Record<string, { at: string; what: string }>;
};
let state: State = { cert: { step: 'draft' }, recommended: {}, principal: {}, cleared: {}, reminded: {}, notices: {} };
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
export const eligibilitySnapshot = () => state;

/** The exam cell issues hall tickets, and the Principal decides condonations, this long after a request (prototype) */
export const REPLY_MS = 8000;
const now = () => `Today, ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
const keyOf = (studentId: string, course: string) => `${studentId}:${course}`;

/* ── Reads ── */
function paperOf(row: AttRow, apps: Approval[]): Paper {
  const k = keyOf(row.studentId, row.course);
  const ground = MEDICAL_GROUNDS.find((g) => g.studentId === row.studentId && g.course === row.course);
  const approval = ground?.approval ? apps.find((a) => a.id === ground.approval) : undefined;
  const b = band(row);
  const p: Paper = { row, status: 'ok', ground, approval };
  if (b === 'ok') return p;
  // Approved OD or leave the register still shows as absent: crediting it may be enough
  const credit = creditable(row).reduce((n, c) => n + c.sessions, 0);
  if (credit && ((row.attended + row.credited + credit) / row.marked) * 100 >= 75) return { ...p, status: 'credit' };
  if (b === 'low') return { ...p, status: 'detained' };
  const decided = state.principal[k];
  if (decided) return { ...p, status: decided.decision === 'condoned' ? 'condoned' : 'declined' };
  if (!ground) return { ...p, status: 'short' };
  if (approval) {
    if (approval.state === 'declined') return { ...p, status: 'declined' };
    return { ...p, status: approval.state === 'approved' ? 'principal' : 'recommend' };
  }
  return { ...p, status: state.recommended[k] ? 'principal' : 'recommend' };
}

/** Every Psychology student (not alumni) with their papers, holds and overall status */
export function eligibilityRows(apps: Approval[] = approvalsSnapshot()): EligStudent[] {
  const rows = attendanceRows();
  return campusSnapshot()
    .students.filter((x) => x.dept === 'Psychology' && x.status !== 'alumni' && !x.joins)
    .map((st) => {
      const papers = rows.filter((r) => r.studentId === st.id).map((r) => paperOf(r, apps));
      const holds = OFFICE_HOLDS.filter((h) => h.studentId === st.id).map((h) => ({ ...h, cleared: state.cleared[h.id], reminded: state.reminded[h.id] }));
      const live = holds.filter((h) => !h.cleared);
      const lowest = [...papers].sort((a, b) => a.row.pct - b.row.pct)[0]?.row;
      const bad = papers.filter((p) => !PAPER[p.status].eligible && !PAPER[p.status].open);
      const status: EligStudent['status'] = live.length
        ? { label: `On hold: ${live.map((h) => h.office).join(', ')}`, tone: 'warning', key: 'hold' }
        : papers.some((p) => PAPER[p.status].open)
          ? { label: 'Needs a decision', tone: 'warning', key: 'open' }
          : bad.length
            ? { label: `Not eligible for ${bad.length} ${bad.length === 1 ? 'paper' : 'papers'}`, tone: 'danger', key: 'partial' }
            : papers.some((p) => p.status === 'condoned')
              ? { label: 'Eligible on condonation', tone: 'info', key: 'condoned' }
              : { label: 'Eligible', tone: 'success', key: 'eligible' };
      return { id: st.id, name: st.name, initials: st.initials, roll: st.roll, semester: st.semester, papers, holds, lowest, status, notice: state.notices[st.id] };
    });
}

/** Re-renders on attendance credits, approvals, campus edits and this store */
export function useEligibility() {
  useCredits();
  useCampus();
  const apps = useApprovals();
  const s = useSyncExternalStore(subscribe, () => state);
  // A condonation the HOD recommended on the Approvals page goes to the Principal; their decision arrives here
  useEffect(() => {
    MEDICAL_GROUNDS.forEach((g) => {
      const a = g.approval && apps.find((x) => x.id === g.approval);
      if (!a) return;
      const k = keyOf(g.studentId, g.course);
      if (a.state === 'approved') schedulePrincipal(k, g.studentId, g.course);
      else cancelPrincipal(k);
    });
  }, [apps]);
  return { rows: eligibilityRows(apps), state: s };
}

/** What a student's hall ticket would say if the exam cell issued it now */
export function outcomeOf(st: EligStudent): Outcome {
  const papers = st.papers.filter((p) => PAPER[p.status].eligible).map((p) => p.row.course);
  const notEligible = st.papers.filter((p) => !PAPER[p.status].eligible).map((p) => p.row.course);
  const live = st.holds.filter((h) => !h.cleared);
  if (live.length) return { ticket: 'withheld', papers, notEligible, why: live.map((h) => `${h.office}, ${h.what}`).join(' · ') };
  // Anything still open when tickets are issued counts as not eligible for that paper
  return { ticket: notEligible.length ? 'partial' : 'issued', papers, notEligible };
}

/** The issued hall ticket for one paper (Faculty portal rosters read this once tickets are issued) */
export function paperTicket(studentId: string, course: string): null | { label: string; tone: 'danger' | 'warning' } {
  const o = state.cert.issued?.outcomes[studentId];
  if (!o) return null;
  if (o.ticket === 'withheld') return { label: 'Hall ticket withheld', tone: 'warning' };
  if (o.notEligible.includes(course)) return { label: 'Not eligible for the end-sem', tone: 'danger' };
  return null;
}
export const useEligibilityState = () => useSyncExternalStore(subscribe, () => state);

/** For the HOD Home list */
export function eligibilityNeedsYou(): { id: string; title: string; meta: string; to: string }[] {
  const rows = eligibilityRows();
  const open = rows.filter((r) => r.status.key === 'open');
  if (state.cert.step === 'issued') return [];
  if (state.cert.step === 'sent') return [];
  return [
    {
      id: 'elig-certify',
      title: 'Certify the exam eligibility list',
      meta: `Due ${ELIG_DUE} · ${open.length ? `${open.length} ${open.length === 1 ? 'student needs' : 'students need'} a decision first` : `${rows.length} students ready`} · hall tickets ${TICKETS_ON}`,
      to: '/admin/exams/eligibility',
    },
  ];
}

/* ── Writes ── */
const timers = new Map<string, ReturnType<typeof setTimeout>>();

function schedulePrincipal(k: string, studentId: string, course: string) {
  if (state.principal[k] || timers.has(`p:${k}`)) return;
  timers.set(
    `p:${k}`,
    setTimeout(() => {
      timers.delete(`p:${k}`);
      set({ principal: { ...state.principal, [k]: { decision: 'condoned', at: now() } } });
      const st = campusSnapshot().students.find((x) => x.id === studentId);
      logAudit({ area: 'Exam eligibility', action: 'Condoned', by: 'Principal', record: `${st?.name ?? studentId} · ${course}`, detail: 'Medical grounds, on the HOD’s recommendation' });
    }, REPLY_MS),
  );
}
function cancelPrincipal(k: string) {
  const t = timers.get(`p:${k}`);
  if (t) {
    clearTimeout(t);
    timers.delete(`p:${k}`);
  }
}

/** Recommend a condonation to the Principal (students whose request isn't already in Approvals) */
export function recommendCondonation(studentId: string, name: string, course: string, via?: string) {
  const k = keyOf(studentId, course);
  set({ recommended: { ...state.recommended, [k]: now() } });
  logAudit({ area: 'Exam eligibility', action: 'Recommended condonation', record: `${name} · ${course}`, detail: `Sent to the Principal${via ? ` · ${via}` : ''}` });
  schedulePrincipal(k, studentId, course);
  return () => {
    cancelPrincipal(k);
    const { [k]: _r, ...recommended } = state.recommended;
    const { [k]: _p, ...principal } = state.principal;
    set({ recommended, principal });
    logAudit({ area: 'Exam eligibility', action: 'Withdrew recommendation', record: `${name} · ${course}` });
  };
}

/** Remind a student about another office's hold. The Library hold clears once the books come back (simulated). */
export function remindHold(h: OfficeHold, name: string, via?: string) {
  set({ reminded: { ...state.reminded, [h.id]: now() } });
  logAudit({ area: 'Exam eligibility', action: 'Reminded about a hold', record: name, detail: `${h.office}: ${h.what}${via ? ` · ${via}` : ''}` });
  if (h.office === 'Library' && !timers.has(`h:${h.id}`)) {
    timers.set(
      `h:${h.id}`,
      setTimeout(() => {
        timers.delete(`h:${h.id}`);
        set({ cleared: { ...state.cleared, [h.id]: `${now()} · books returned` } });
        logAudit({ area: 'Exam eligibility', action: 'Cleared a hold', by: 'Library', record: name, detail: 'Books returned' });
      }, REPLY_MS),
    );
  }
}

/** Detention or condonation notices sent (KAI chat or record page) */
export function markNotices(list: { studentId: string; name: string }[], what: string, via?: string) {
  const at = now();
  set({ notices: { ...state.notices, ...Object.fromEntries(list.map((x) => [x.studentId, { at, what }])) } });
  logAudit({ area: 'Exam eligibility', action: 'Sent notices', record: `${list.length} ${list.length === 1 ? 'student' : 'students'}`, detail: `${what}${via ? ` · ${via}` : ''}` });
}

/** Certify the list to the exam cell; it issues hall tickets after a short wait */
export function certify(note: string) {
  set({ cert: { step: 'sent', sent: { at: now(), note } } });
  logAudit({ area: 'Exam eligibility', action: 'Certified the list', record: 'Psychology · Odd 2026 end-semester exams', detail: `Sent to the exam cell${note ? ` · “${note}”` : ''}` });
  timers.set(
    'cert',
    setTimeout(() => {
      timers.delete('cert');
      issueTickets();
    }, REPLY_MS),
  );
}

export function withdrawCertification() {
  const t = timers.get('cert');
  if (t) clearTimeout(t);
  timers.delete('cert');
  set({ cert: { step: 'draft' } });
  logAudit({ area: 'Exam eligibility', action: 'Withdrew the list', record: 'Psychology · Odd 2026 end-semester exams' });
}

/** The exam cell issues hall tickets from the list as it stands; People → Students shows the result */
function issueTickets() {
  const rows = eligibilityRows();
  const outcomes = Object.fromEntries(rows.map((r) => [r.id, outcomeOf(r)]));
  set({ cert: { ...state.cert, step: 'issued', issued: { at: now(), outcomes } } });
  rows.forEach((r) => {
    const o = outcomes[r.id];
    const st = campusSnapshot().students.find((x) => x.id === r.id);
    if (!st) return;
    if (o.ticket === 'withheld') updateStudent(r.id, { status: 'hold', hold: `Hall ticket withheld: ${o.why}` }, 'Hall ticket withheld');
    else if (st.status === 'hold' && st.hold?.startsWith('Hall ticket')) updateStudent(r.id, { status: 'active', hold: undefined }, 'Hall ticket issued');
  });
  const n = (t: Ticket) => rows.filter((r) => outcomes[r.id].ticket === t).length;
  logAudit({ area: 'Exam eligibility', action: 'Issued hall tickets', by: 'Exam cell', record: 'Psychology · Odd 2026 end-semester exams', detail: `${n('issued')} issued · ${n('partial')} for some papers · ${n('withheld')} withheld` });
}
