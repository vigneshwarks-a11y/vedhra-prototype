import { useSyncExternalStore } from 'react';
import { logAudit } from './audit';
import { campusSnapshot, updateStudent } from './campus';
import { GRADES, PASS_RULE, SUPP_CANDIDATES, SUPP_EXAM, type SuppPaper } from '@/data/admin/results.sample';

/**
 * HOD · Results (Exams → Results): the Psychology passing board for the Even 2026 supplementary exams.
 *   check     → the HOD reviews, applies grace marks where the regulation allows, signs and sends
 *   sent      → with the exam cell (the HOD can withdraw); the exam cell publishes after EXAM_CELL_MS
 *   published → students see their results; credits can go to ABC against each APAAR ID
 *   credits   → credits uploaded; students without an APAAR ID wait until the HOD's office records one
 */
export type ResultsStage = 'check' | 'sent' | 'published' | 'credits';
type State = {
  stage: ResultsStage;
  /** `${studentId}:${code}` → grace marks added */
  grace: Record<string, number>;
  note: string;
  sentAt?: number;
  publishedAt?: number;
  /** Students asked for their APAAR ID: id → reply-by text */
  asked: Record<string, string>;
  /** Students whose credits are in ABC */
  uploaded: string[];
};

export const EXAM_CELL_MS = 8000;
const RECORD = 'Psychology · Even 2026 supplementary';

let state: State = { stage: 'check', grace: {}, note: '', asked: {}, uploaded: [] };
const subs = new Set<() => void>();
const subscribe = (f: () => void) => {
  subs.add(f);
  return () => {
    subs.delete(f);
  };
};
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch };
  subs.forEach((f) => f());
};
export const useResults = () => useSyncExternalStore(subscribe, () => state);
export const resultsSnapshot = () => state;

/* ── Reads ── */
export type PaperResult = SuppPaper & {
  grace: number;
  /** External with grace */
  ext: number | null;
  total: number | null;
  pass: boolean;
  absent: boolean;
  grade: string;
  /** Marks short of passing (before grace); 0 if it passes */
  short: number;
  /** Within grace range (short by ≤ 5) */
  inRange: boolean;
  /** Grace can still be added: in range, results not signed yet, and no other paper of this student has grace */
  canGrace: boolean;
};
export type ResultRow = {
  studentId: string;
  name: string;
  initials: string;
  roll: string;
  semester: number;
  semesterSat: number;
  apaar?: string;
  papers: PaperResult[];
  outcome: 'pass' | 'fail' | 'absent' | 'grace';
};

export const gradeOf = (total: number) => GRADES.find(([, , min]) => total >= min)![0];
const shortOf = (internal: number, external: number) => Math.max(0, PASS_RULE.externalMin - external, PASS_RULE.totalMin - internal - external);
/** Why a paper fails, before grace: “27 of 70 in the exam (28 needed)” and/or “37 of 100 overall (40 needed)” */
export function failText(p: SuppPaper) {
  if (p.external === null) return 'absent from the exam';
  const parts: string[] = [];
  if (p.external < PASS_RULE.externalMin) parts.push(`${p.external} of 70 in the exam (${PASS_RULE.externalMin} needed)`);
  if (p.internal + p.external < PASS_RULE.totalMin) parts.push(`${p.internal + p.external} of 100 overall (${PASS_RULE.totalMin} needed)`);
  return parts.join(' and ');
}
export const keyOf = (studentId: string, code: string) => `${studentId}:${code}`;

export function resultRows(s = state): ResultRow[] {
  const students = campusSnapshot().students;
  return SUPP_CANDIDATES.map((c) => {
    const st = students.find((x) => x.id === c.studentId)!;
    const graced = c.papers.some((p) => s.grace[keyOf(c.studentId, p.code)]);
    const papers = c.papers.map((p): PaperResult => {
      const grace = s.grace[keyOf(c.studentId, p.code)] ?? 0;
      if (p.external === null) return { ...p, grace: 0, ext: null, total: null, pass: false, absent: true, grade: 'AB', short: 0, inRange: false, canGrace: false };
      const ext = p.external + grace;
      const total = p.internal + ext;
      const short = shortOf(p.internal, p.external);
      const pass = ext >= PASS_RULE.externalMin && total >= PASS_RULE.totalMin;
      return { ...p, grace, ext, total, pass, absent: false, grade: pass ? gradeOf(total) : 'F', short, inRange: short > 0 && short <= PASS_RULE.graceMax, canGrace: s.stage === 'check' && short > 0 && short <= PASS_RULE.graceMax && (!graced || grace > 0) };
    });
    const outcome = papers.some((p) => p.absent) ? 'absent' : papers.some((p) => !p.pass) ? 'fail' : papers.some((p) => p.grace) ? 'grace' : 'pass';
    return { studentId: st.id, name: st.name, initials: st.initials, roll: st.roll, semester: st.semester, semesterSat: c.semesterSat, apaar: st.apaar, papers, outcome };
  });
}

/** Papers that fail now but could pass with grace */
export const graceCandidates = (rows = resultRows()) => rows.flatMap((r) => r.papers.filter((p) => p.canGrace && !p.grace).map((p) => ({ r, p })));
/** Papers with grace applied */
export const graced = (rows = resultRows()) => rows.flatMap((r) => r.papers.filter((p) => p.grace).map((p) => ({ r, p })));
/** Credits a student earns from this exam (passed papers only) */
export const creditsOf = (r: ResultRow) => r.papers.filter((p) => p.pass).reduce((n, p) => n + p.credits, 0);
/** Students due credits in ABC: passed at least one paper */
export const creditable = (rows = resultRows()) => rows.filter((r) => creditsOf(r) > 0);
export const waitingApaar = (rows = resultRows(), s = state) => creditable(rows).filter((r) => !r.apaar && !s.uploaded.includes(r.studentId));
export const readyToUpload = (rows = resultRows(), s = state) => creditable(rows).filter((r) => r.apaar && !s.uploaded.includes(r.studentId));

export function counts(rows = resultRows()) {
  return {
    students: rows.length,
    passed: rows.filter((r) => r.outcome === 'pass' || r.outcome === 'grace').length,
    failed: rows.filter((r) => r.outcome === 'fail').length,
    absent: rows.filter((r) => r.outcome === 'absent').length,
    candidates: graceCandidates(rows).length,
    graced: graced(rows).length,
    noApaar: rows.filter((r) => !r.apaar).length,
  };
}

/* ── Writes (each returns an undo where it makes sense) ── */
export function applyGrace(studentId: string, code: string, via?: string) {
  if (state.stage !== 'check') return () => {};
  const r = resultRows().find((x) => x.studentId === studentId);
  const p = r?.papers.find((x) => x.code === code);
  if (!r || !p || !p.canGrace || p.grace) return () => {};
  set({ grace: { ...state.grace, [keyOf(studentId, code)]: p.short } });
  logAudit({ area: 'Results', action: `Added ${p.short} grace ${p.short === 1 ? 'mark' : 'marks'}${via ? ` ${via}` : ''}`, record: `${r.name} · ${code}`, detail: `${p.internal} + ${p.external} → ${p.internal} + ${(p.external ?? 0) + p.short} · Regulation 14.3` });
  return () => removeGrace(studentId, code);
}
export function removeGrace(studentId: string, code: string) {
  if (state.stage !== 'check') return;
  const k = keyOf(studentId, code);
  if (!state.grace[k]) return;
  const r = resultRows().find((x) => x.studentId === studentId);
  const rest = { ...state.grace };
  delete rest[k];
  set({ grace: rest });
  logAudit({ area: 'Results', action: 'Removed grace marks', record: `${r?.name ?? studentId} · ${code}`, detail: 'Back to the exam cell’s marks' });
}

let timer: ReturnType<typeof setTimeout> | undefined;
export function signAndSend(note: string) {
  if (state.stage !== 'check') return;
  const c = counts();
  set({ stage: 'sent', note, sentAt: Date.now() });
  logAudit({ area: 'Results', action: 'Signed and sent to the exam cell', record: RECORD, detail: `${c.passed} pass · ${c.failed} fail · ${c.absent} absent · ${c.graced} with grace${note ? ` · “${note}”` : ''}` });
  timer = setTimeout(publish, EXAM_CELL_MS);
}
export function withdraw() {
  if (state.stage !== 'sent') return;
  clearTimeout(timer);
  set({ stage: 'check', sentAt: undefined });
  logAudit({ area: 'Results', action: 'Withdrew from the exam cell', record: RECORD, detail: 'Back with the HOD' });
}
function publish() {
  if (state.stage !== 'sent') return;
  set({ stage: 'published', publishedAt: Date.now() });
  logAudit({ area: 'Results', action: 'Published', record: RECORD, detail: 'Published by the exam cell', by: 'Exam cell' });
}

export function askForApaar(ids: string[], by: string, via?: string) {
  const fresh = ids.filter((id) => !state.asked[id]);
  if (!fresh.length) return;
  set({ asked: { ...state.asked, ...Object.fromEntries(fresh.map((id) => [id, by])) } });
  const names = fresh.map((id) => campusSnapshot().students.find((x) => x.id === id)?.name ?? id);
  logAudit({ area: 'Results', action: `Asked for APAAR IDs${via ? ` ${via}` : ''}`, record: names.join(', '), detail: `Reply by ${by}` });
}

/** The HOD's office records an APAAR ID the student sent in */
export function recordApaar(studentId: string, id: string) {
  updateStudent(studentId, { apaar: id }, 'Recorded the APAAR ID');
  set({});
}

/** Upload credits for everyone ready (or the given students) */
export function uploadCredits(ids?: string[]) {
  if (state.stage !== 'published' && state.stage !== 'credits') return 0;
  const ready = readyToUpload().filter((r) => !ids || ids.includes(r.studentId));
  if (!ready.length) return 0;
  set({ stage: 'credits', uploaded: [...state.uploaded, ...ready.map((r) => r.studentId)] });
  logAudit({ area: 'Results', action: 'Uploaded credits to ABC', record: RECORD, detail: ready.map((r) => `${r.name} (${creditsOf(r)} credits)`).join(', ') });
  return ready.length;
}

export const isApaar = (v: string) => /^\d{12}$/.test(v.replace(/\s/g, ''));

/** For the HOD Home “Needs you today” list */
export function resultsNeedsYou(): { id: string; title: string; meta: string; to: string }[] {
  const rows = resultRows();
  const c = counts(rows);
  if (state.stage === 'check')
    return [{ id: 'results-sign', title: 'Sign the supplementary results', meta: `${c.students} students${c.candidates ? ` · ${c.candidates} grace ${c.candidates === 1 ? 'candidate' : 'candidates'}` : ''} · due ${SUPP_EXAM.due}`, to: '/admin/exams/results' }];
  if (state.stage === 'published') return [{ id: 'results-credits', title: 'Upload supplementary credits to ABC', meta: `${readyToUpload(rows).length} ready · ${waitingApaar(rows).length} need an APAAR ID`, to: '/admin/exams/results' }];
  if (state.stage === 'credits' && waitingApaar(rows).length)
    return [{ id: 'results-apaar', title: `${waitingApaar(rows).length} students need an APAAR ID for their credits`, meta: 'Supplementary results · credits waiting', to: '/admin/exams/results' }];
  return [];
}
