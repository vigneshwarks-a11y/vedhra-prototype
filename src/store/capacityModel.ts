/* eslint-disable @typescript-eslint/no-explicit-any */
/**
 * Shared capacity model (Rubina R-4.6 / R-4.7). One place for:
 *  - `capacityPlan` — the Chairman's campus capacity what-if (rooms, labs and faculty at a 1:20 norm), lifted unchanged
 *    from chairFactory.js so the Chairman's Institutional Performance, his Capacity deliverable and the connected
 *    analysis read the same arithmetic;
 *  - the connected faculty-capacity view (eligible faculty after verification, per school) and the scenario maths.
 * Pure functions: nothing here changes operational data.
 */
import { CAMPUS, SCHOOLS } from '@/data/admin/group.sample';
import { CAP_RECORDS, CURRENT_AY, SCHOOL_CAP, schoolOf, type SchoolId } from '@/data/admin/facultyCapacity.sample';

const sum = (arr: any[], f: string | ((x: any) => number)) => arr.reduce((a, x) => a + (typeof f === 'function' ? f(x) : x[f]), 0);

/** Norms: AICTE / NBA ceiling 20:1 (the Chairman's planning norm), NBA full marks and NIRF ideal 15:1. */
export const NORMS = { ceiling: 20, target: 15 } as const;
/** Annual cost of one faculty appointment, ₹ Cr (the Chairman's capacity plan uses the same figure). */
export const FACULTY_COST_CR = 0.16;

export type CapacityOpts = { growth?: number; extraHours?: number };
/** The Chairman's campus capacity what-if: unchanged from chairFactory.js (`capacityPlan`). */
export function capacityPlan(opts: CapacityOpts = {}) {
  const growth = opts.growth ?? 20,
    extraHours = opts.extraHours ?? 0;
  const campuses = (CAMPUS as any[])
    .filter((c) => c.rooms)
    .map((c) => {
      const slotsBase = 48,
        slots = slotsBase + extraHours;
      const demand = c.rooms.util * (1 + (growth / 100) * (c.intake / c.students) * 1.6);
      const util = (demand * slotsBase) / slots,
        lab = (c.rooms.labUtil * (1 + (growth / 100) * (c.intake / c.students) * 1.6) * slotsBase) / slots;
      return { id: c.id, name: c.full, util: c.rooms.util, labUtil: c.rooms.labUtil, newUtil: util, newLab: lab, ok: util <= 90 && lab <= 92, headroomSeats: Math.max(0, Math.round(((90 / ((c.rooms.util * slotsBase) / slots) - 1) * c.students) / 1.6 * 1)) };
    });
  const schools = (SCHOOLS as any[]).map((s) => {
    const added = ((s.students * growth) / 100) * 0.33;
    const ratio = (s.students + added) / s.faculty;
    const need = Math.max(0, Math.ceil((s.students + added) / NORMS.ceiling - s.faculty));
    return { ...s, ratio, need, cost: need * FACULTY_COST_CR };
  });
  const verdict = campuses.every((c) => c.ok)
    ? 'Existing campuses can absorb the increase'
    : `Space is enough overall, but ${campuses
        .filter((c) => !c.ok)
        .map((c) => c.name)
        .join(' and ')} would exceed 90% use`;
  return { growth, extraHours, campuses, schools, facultyNeed: sum(schools, 'need') as number, facultyCost: sum(schools, 'cost') as number, verdict };
}

/* ── Connected faculty capacity ── */
export type SchoolCapacity = {
  id: SchoolId;
  name: string;
  students: number;
  onRoll: number;
  nonCadre: number;
  pending: number;
  verifiedNow: number;
  vacant: number;
  /** Eligible faculty counted today (verified records only) */
  eligible: number;
  ratio: number;
  /** Three academic years, oldest first; the last is this year */
  years: { ay: string; students: number; eligible: number; ratio: number }[];
  avg3: number;
  /** Faculty still needed to reach the target ratio */
  needForTarget: number;
  needForCeiling: number;
};

/** Eligible faculty for a school: on roll − non-cadre − records still awaiting verification. */
export function schoolCapacity(id: SchoolId, verified: Set<string> | string[] = []): SchoolCapacity {
  const v = new Set(verified);
  const s = schoolOf(id);
  const cap = SCHOOL_CAP.find((c) => c.id === id)!;
  const recs = CAP_RECORDS.filter((r) => r.school === id);
  const pendingAll = recs.filter((r) => r.kind === 'pending');
  const verifiedNow = pendingAll.filter((r) => v.has(r.id)).length;
  const pending = pendingAll.length - verifiedNow;
  const vacant = recs.filter((r) => r.kind === 'vacant').length;
  const eligible = s.faculty - cap.nonCadre - pending;
  const ratio = s.students / eligible;
  const years = [...cap.history.map((h) => ({ ...h, ratio: h.students / h.eligible })), { ay: CURRENT_AY, students: s.students, eligible, ratio }];
  const avg3 = years.reduce((a, y) => a + y.ratio, 0) / years.length;
  return {
    id,
    name: s.name,
    students: s.students,
    onRoll: s.faculty,
    nonCadre: cap.nonCadre,
    pending,
    verifiedNow,
    vacant,
    eligible,
    ratio,
    years,
    avg3,
    needForTarget: Math.max(0, Math.ceil(s.students / NORMS.target) - eligible),
    needForCeiling: Math.max(0, Math.ceil(s.students / NORMS.ceiling) - eligible),
  };
}
export const CAP_SCHOOLS: SchoolId[] = ['comp', 'eng', 'mgmt', 'law'];
/** Ken42 University as a whole: students and eligible faculty across its schools (NIRF / QS are institution-wide). */
export function universityCapacity(verified: Set<string> | string[] = []) {
  const xs = CAP_SCHOOLS.map((id) => schoolCapacity(id, verified));
  const students = xs.reduce((a, x) => a + x.students, 0);
  const eligible = xs.reduce((a, x) => a + x.eligible, 0);
  return { students, eligible, ratio: students / eligible, schools: xs };
}

/* ── Scenario analysis (R-4.7) ── */
export type Levers = { verified: number; vacancies: number; appointments: number; intake: number };
export const NO_LEVERS: Levers = { verified: 0, vacancies: 0, appointments: 0, intake: 0 };
export type ScenarioResult = { students: number; faculty: number; ratio: number; still: number; paid: number; costL: number; above: boolean };
/** Projects a school's ratio for next year. Verifications are free; vacancies and new posts cost FACULTY_COST_CR a year. */
export function project(base: SchoolCapacity, l: Levers): ScenarioResult {
  const verified = Math.min(l.verified, base.pending);
  const vacancies = Math.min(l.vacancies, base.vacant);
  const students = Math.max(0, base.students + l.intake);
  const faculty = base.eligible + verified + vacancies + Math.max(0, l.appointments);
  const ratio = faculty ? students / faculty : 0;
  const paid = vacancies + Math.max(0, l.appointments);
  return { students, faculty, ratio, still: Math.max(0, Math.ceil(students / NORMS.target) - faculty), paid, costL: paid * FACULTY_COST_CR * 100, above: ratio > NORMS.target };
}
/** Preset comparison rows: what each step does on its own and together. `intakeProposal`: seats Admissions has proposed. */
export function presets(base: SchoolCapacity, intakeProposal: number): { name: string; levers: Levers; impact: string }[] {
  const all = { verified: base.pending, vacancies: 0, appointments: 0, intake: 0 };
  const withVac = { ...all, vacancies: base.vacant };
  const need = (l: Levers) => project(base, l).still;
  const toTarget = { ...withVac, appointments: need(withVac) };
  const grow = { ...withVac, intake: intakeProposal };
  const growFull = { ...grow, appointments: need(grow) };
  return [
    { name: 'Current', levers: NO_LEVERS, impact: base.ratio > NORMS.target ? `Above the ${NORMS.target}:1 NBA full-marks ratio; NBA, NIRF TLR and QS FSR all carry it.` : `Within ${NORMS.target}:1.` },
    { name: `${base.pending} pending records confirmed eligible`, levers: all, impact: 'No payroll cost; closes part of the gap through HR verification alone.' },
    { name: `${base.vacant} sanctioned vacancies also filled`, levers: withVac, impact: 'Uses posts already sanctioned and budgeted.' },
    ...(toTarget.appointments > 0 ? [{ name: `${toTarget.appointments} further appointments`, levers: toTarget, impact: `Reaches ${NORMS.target}:1 across NBA, NIRF TLR and QS FSR.` }] : []),
    { name: `+${intakeProposal} intake next year (Admissions proposal) at ${NORMS.target}:1`, levers: growFull, impact: `Needs ${project(base, growFull).faculty} eligible faculty before the 2027–28 intake.` },
  ];
}
export const fmtRatio = (r: number) => `${r.toFixed(1)}:1`;
export const fmtLakh = (l: number) => `₹${l.toFixed(1)} L`;
