import { useSyncExternalStore } from 'react';
import { campusSnapshot, loadOf } from '@/store/campus';
import { assign, assignmentsNow, setProgress, type Assignment } from '@/screens/admin/assign/assignStore';
import { MENTOR, mentorTasks, RETENTION_TOPIC, type MenteeData } from '@/data/shared/retentionJourney';

/**
 * Faculty workload optimisation agent (section G): teaching hours (Teaching assignments, current term), mentoring and
 * remedial hours (the retention journey's mentee tasks) and invigilation hours, per teacher, against a weekly limit of
 * the teaching cap plus 4 hours. Flags overloads, proposes moves; nothing changes until the HOD approves.
 */
export const OTHER_HOURS = 4;
/**
 * The one workload rule, used by the timetable agent and the workload agent: teaching hours a week by designation
 * (faculty records), plus up to OTHER_HOURS of mentoring, remedial and invigilation.
 */
export const TEACHING_CAP: Record<string, number> = { 'Asst. Professor': 16, 'Assoc. Professor': 14, Professor: 12, 'Professor and HOD': 8 };
export const WORKLOAD_RULE = `Teaching up to 16 h a week (Assistant Professor), 14 h (Associate Professor), 12 h (Professor) or 8 h (HOD), plus up to ${OTHER_HOURS} h of mentoring, remedial and invigilation`;
/** Invigilation duties this fortnight, hours a week (Exam Controller's duty roster) */
const INVIGILATION: Record<string, number> = { mallika: 2, rao: 1, meenakshi: 3, arvind: 5, fathima: 2, ravi: 3, rahul: 2 };
/** Mentoring already held before Journey 1 (hours a week) */
const MENTORING_BEFORE: Record<string, number> = { meenakshi: 1, arvind: 1, fathima: 0.5, ravi: 1, rahul: 0.5 };
/** The HOD's department faculty (Psychology and Computing in this demo) */
const SCOPE = ['Psychology', 'Computer Science'];

export type Move = { id: string; from: string; to: string; kind: 'Invigilation' | 'Remedial'; hours: number; why: string };
type WState = { approved: Move[]; lastCheck?: { at: number; trigger: string; passed: boolean; note: string } };
const KEY = 'vedhra.journey.workload.v1';
let state: WState = (() => {
  try {
    return { approved: [], ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return { approved: [] };
  }
})();
const subs = new Set<() => void>();
function save(next: WState) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* memory only */
  }
  subs.forEach((f) => f());
}
if (typeof window !== 'undefined')
  window.addEventListener('storage', (e) => {
    if (e.key === KEY) {
      state = { approved: [], ...JSON.parse(e.newValue ?? '{}') };
      subs.forEach((f) => f());
    }
  });
export const useWorkload = () => useSyncExternalStore((f) => (subs.add(f), () => subs.delete(f)), () => state);
export const workloadNow = () => state;

export type Load = { id: string; name: string; dept: string; teaching: number; mentoring: number; remedial: number; invigilation: number; total: number; limit: number; over: number };
const nameToId = (name: string) => campusSnapshot().faculty.find((f) => f.name === name)?.id;

export function loads(st = assignmentsNow(), w = state, extra = OTHER_HOURS): Load[] {
  const tasks = mentorTasks(st).filter((t) => t.status === 'open');
  return campusSnapshot()
    .faculty.filter((f) => SCOPE.includes(f.dept))
    .map((f) => {
      const teaching = loadOf(f.id, 'odd26');
      // Journey 1: half an hour a week per mentee for the mentor; one hour per distinct remedial slot for its teacher
      const mentoring = (MENTORING_BEFORE[f.id] ?? 0) + (f.name === MENTOR ? tasks.length * 0.5 : 0);
      const slots = new Set(tasks.map((t) => (t.data as MenteeData).slot).filter((s) => nameToId(s.teacher) === f.id).map((s) => `${s.day} ${s.time}`));
      let remedial = slots.size;
      let invigilation = INVIGILATION[f.id] ?? 0;
      for (const m of w.approved) {
        const d = m.kind === 'Invigilation' ? 'i' : 'r';
        const sign = m.from === f.id ? -1 : m.to === f.id ? 1 : 0;
        if (d === 'i') invigilation += sign * m.hours;
        else remedial += sign * m.hours;
      }
      const total = teaching + mentoring + remedial + invigilation;
      const limit = (TEACHING_CAP[f.designation] ?? f.cap) + extra;
      return { id: f.id, name: f.name, dept: f.dept, teaching, mentoring, remedial, invigilation, total, limit, over: Math.max(0, total - limit) };
    });
}

/** KAI's moves for everyone over the limit: invigilation first, then remedial slots, to the colleague with most room */
export function proposals(ls = loads()): Move[] {
  const room = new Map(ls.map((l) => [l.id, l.limit - l.total]));
  const out: Move[] = [];
  // Gap 3: a colleague only receives hours they have free (never taken over their own limit); hours are split across
  // colleagues when one has too little room, and the room left is recounted after every move
  for (const l of ls.filter((x) => x.over > 0)) {
    let need = Math.ceil(l.over);
    for (const [kind, has] of [['Invigilation', l.invigilation], ['Remedial', l.remedial]] as const) {
      let left = Math.min(need, has);
      while (left > 0) {
        const to = ls.filter((x) => x.dept === l.dept && x.id !== l.id && Math.floor(room.get(x.id)!) > 0).sort((a, b) => room.get(b.id)! - room.get(a.id)!)[0];
        if (!to) break;
        const free = Math.floor(room.get(to.id)!);
        const hours = Math.min(left, free);
        out.push({ id: `${l.id}-${kind === 'Invigilation' ? 'inv' : 'rem'}-${to.id}`, from: l.id, to: to.id, kind, hours, why: `${l.name} is ${l.over} h over the ${l.limit} h limit; ${to.name} has ${free} h free (${to.limit - room.get(to.id)! + hours} of ${to.limit} h after the move)` });
        room.set(to.id, room.get(to.id)! - hours);
        room.set(l.id, room.get(l.id)! + hours);
        left -= hours;
        need -= hours;
      }
    }
  }
  return out;
}

/** Outcome metric of the workload work: teachers over the weekly limit (baseline now, target 0) */
export const WORKLOAD_METRIC = 'Teachers over the weekly limit';
export const overNow = (ls = loads()) => ls.filter((l) => l.over > 0);
export const workloadMetric = (n = overNow().length) => ({ label: WORKLOAD_METRIC, baseline: n, target: 0, current: n });
const isWorkload = (a: Assignment) => (a.data as { journey?: string } | undefined)?.journey === 'workload';
/** Move every open workload item's metric to the teachers still over the limit */
export function trackWorkload(by = 'dept') {
  const n = overNow().length;
  for (const a of Object.values(assignmentsNow()).filter((x) => isWorkload(x) && x.metric && x.metric.current !== n))
    setProgress(a.id, n, by, `${WORKLOAD_METRIC}: ${n} after the HOD approved KAI’s moves`);
}

/** HOD approves KAI's moves: they apply to the loads, and the Exam Controller gets the invigilation swaps as a task */
export function approveMoves(moves: Move[], by: string) {
  if (!moves.length) return;
  const before = overNow().length;
  save({ ...state, approved: [...state.approved, ...moves] });
  const nm = (id: string) => campusSnapshot().faculty.find((f) => f.id === id)?.name ?? id;
  const inv = moves.filter((m) => m.kind === 'Invigilation');
  if (inv.length)
    assign(
      {
        itemId: `workload-${Date.now().toString(36)}`,
        kind: 'task',
        topic: 'Faculty workload',
        title: `Swap invigilation duties: ${inv.map((m) => `${m.hours} h from ${nm(m.from)} to ${nm(m.to)}`).join('; ')}`,
        area: 'Examination',
        happened: 'The HOD approved KAI’s workload rebalance so no teacher is over the weekly limit.',
        recommend: 'Update the invigilation roster and tell both teachers.',
        link: '/admin/exams/cycles',
        metric: { ...workloadMetric(before), current: overNow().length },
        data: { journey: 'workload' },
      },
      by,
      'exams',
    );
  trackWorkload(by);
}

/** Runs on its own whenever Journey 1 adds mentoring load: is the mentor still within the limit? */
export function runCheck(trigger: string) {
  const ls = loads();
  const mentor = ls.find((l) => l.name === MENTOR);
  const passed = !!mentor && mentor.over === 0;
  const note = mentor
    ? `${MENTOR}: ${mentor.total} of ${mentor.limit} h a week (teaching ${mentor.teaching}, mentoring ${mentor.mentoring}, remedial ${mentor.remedial}, invigilation ${mentor.invigilation}). ${passed ? 'Within the limit.' : `${mentor.over} h over: KAI proposes moves for the HOD to approve.`}`
    : 'Mentor not found in the department.';
  const others = ls.filter((l) => l.over > 0 && l.name !== MENTOR);
  const rest = others.length ? ` Still over the limit: ${others.map((l) => `${l.name} by ${l.over} h`).join(', ')}.` : '';
  save({ ...state, lastCheck: { at: Date.now(), trigger, passed, note: note + rest } });
  return { passed, note: note + rest, others };
}

/** Dean (Faculty feedback and load): ask the HOD to rebalance; it lands in the HOD's Tasks and opens the workload agent */
export function askHodToRebalance(by: string, note?: string) {
  return assign(
    {
      itemId: `rebalance-${Date.now().toString(36)}`,
      kind: 'task',
      topic: RETENTION_TOPIC,
      title: 'Rebalance faculty load in your department',
      area: 'Academic',
      happened: `${loads().filter((l) => l.over > 0).length} teachers are over the weekly limit (teaching, mentoring and invigilation).`,
      recommend: 'Run the workload agent, review KAI’s moves and approve them.',
      link: '/admin/retention?tab=workload',
      metric: workloadMetric(),
      data: { journey: 'workload' },
    },
    by,
    'dept',
    note,
  );
}
