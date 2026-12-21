import type { Slot } from "@/data/shared/publishedTimetable";

/**
 * The timetable the agent builds, shown for one section (B.Tech CS Semester 6, section A: the student portal's own
 * section) and one faculty member (Dr. Mallika K: the faculty portal's own user). Deterministic for an option and a
 * seed, so "Regenerate unlocked" (partial regeneration) moves only what is not locked and manual moves are kept.
 */
export const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri"];
export const TIMES = ["09:00", "10:00", "11:00", "12:00", "14:00", "15:00"];
export type Cell = {
  course: string;
  faculty: string;
  room: string;
  kind: Slot["kind"];
} | null;
export type TT = {
  option: "A" | "B" | "C";
  seed: number;
  locks: string[];
  grid?: Record<string, Cell>;
  /** Other sections' periods moved out of the way of a period placed by hand (faculty → times busy elsewhere) */
  busy?: Record<string, string[]>;
  /** The agent's two scheduling inputs (its questions "Most teaching hours a week" and "Hold labs in two-hour blocks?") */
  rules?: Rules;
};
/**
 * The agent's inputs, connected to the engine (Garima, final gaps): `maxLoad` is the Assistant Professor's weekly
 * teaching limit (the workload rule keeps 14 h Associate, 12 h Professor, 8 h HOD); the engine does not give a teacher
 * a period that would take them over their limit, and the workload check uses the same limit. `labBlocks` places each
 * lab as one 2-hour block (Yes) or as single periods on different days (No), and the lab check follows it.
 */
export type Rules = { maxLoad: number; labBlocks: boolean };
export const DEFAULT_RULES: Rules = { maxLoad: 16, labBlocks: true };
/** The rules from the agent's answers (task params), falling back to the question defaults */
export const rulesOf = (p: { maxLoad?: unknown; labBlocks?: unknown } | undefined): Rules => {
  const n = Number(p?.maxLoad);
  return { maxLoad: Number.isFinite(n) && n > 0 ? Math.round(n) : DEFAULT_RULES.maxLoad, labBlocks: p?.labBlocks == null ? DEFAULT_RULES.labBlocks : p.labBlocks === true || p.labBlocks === "Yes" };
};
const R = (tt?: { rules?: Rules }) => tt?.rules ?? DEFAULT_RULES;
/** A teacher's weekly limit under these rules */
export const capOf = (designation: string, rules: Rules = DEFAULT_RULES) => (designation === "Assistant Professor" ? rules.maxLoad : (LOAD_CAP[designation] ?? rules.maxLoad));
/** What this prototype actually computes (everything else on the page is sample data) */
export const COMPUTED_SCOPE = "B.Tech CS Semester 6, sections A and B (Bengaluru, School of Computing)";

/** Weekly contact hours from credits (regulations: 1 credit = 1 lecture hour; labs 2 hours) */
export const COURSES: {
  course: string;
  faculty: string;
  credits: number;
  hours: number;
  kind: Slot["kind"];
  room: string;
}[] = [
  {
    course: "Compiler Design",
    faculty: "Dr. Anand Rao",
    credits: 4,
    hours: 4,
    kind: "Lecture",
    room: "BLR-A204",
  },
  {
    course: "Machine Learning",
    faculty: "Dr. Kavya Menon",
    credits: 4,
    hours: 4,
    kind: "Lecture",
    room: "BLR-A204",
  },
  {
    course: "Computer Networks",
    faculty: "Prof. Rahul Shetty",
    credits: 3,
    hours: 3,
    kind: "Lecture",
    room: "BLR-A206",
  },
  {
    course: "Software Engineering",
    faculty: "Dr. Neha Gupta",
    credits: 3,
    hours: 3,
    kind: "Lecture",
    room: "BLR-A206",
  },
  {
    course: "Elective: Cloud Computing or NLP",
    faculty: "Dr. Vivek Iyer / Dr. Sara Thomas",
    credits: 3,
    hours: 3,
    kind: "Lecture",
    room: "BLR-B101 / B102",
  },
  {
    course: "Machine Learning Lab",
    faculty: "Dr. Kavya Menon",
    credits: 1,
    hours: 2,
    kind: "Lab",
    room: "BLR-Lab 3",
  },
  {
    course: "Networks Lab",
    faculty: "Prof. Rahul Shetty",
    credits: 1,
    hours: 2,
    kind: "Lab",
    room: "PUNE-Lab 2 (video link)",
  },
  {
    course: "Mentoring hour",
    faculty: "Dr. Mallika K",
    credits: 0,
    hours: 1,
    kind: "Tutorial",
    room: "BLR-C012",
  },
];
export const keyOf = (d: number, s: number) => `${DAYS[d]} ${TIMES[s]}`;

/* ── Constraints the engine schedules against (SAMPLE, Bengaluru campus, School of Computing) ── */
/** Students in each section; electives are taken across both sections, labs run in two batches at the same time */
export const SECTIONS = { A: { name: "B.Tech CS Semester 6 · Section A", students: 64 }, B: { name: "B.Tech CS Semester 6 · Section B", students: 58 } };
/** Elective groups across sections A and B (students choose one; both groups meet at the same times) */
export const ELECTIVES = [
  { course: "Cloud Computing", faculty: "Dr. Vivek Iyer", students: 66 },
  { course: "NLP", faculty: "Dr. Sara Thomas", students: 56 },
];
export type Room = { id: string; cap: number; kind: "Lecture" | "Lab"; equip?: string };
export const ROOMS: Room[] = [
  { id: "BLR-A204", cap: 70, kind: "Lecture" },
  { id: "BLR-A206", cap: 60, kind: "Lecture" },
  { id: "BLR-A210", cap: 72, kind: "Lecture" },
  { id: "BLR-A212", cap: 66, kind: "Lecture" },
  { id: "BLR-B101", cap: 70, kind: "Lecture" },
  { id: "BLR-B102", cap: 60, kind: "Lecture" },
  { id: "BLR-C012", cap: 30, kind: "Lecture" },
  { id: "BLR-Lab 3", cap: 36, kind: "Lab", equip: "GPU workstations" },
  { id: "BLR-Lab 5", cap: 36, kind: "Lab", equip: "GPU workstations" },
  { id: "BLR-Lab 1", cap: 36, kind: "Lab", equip: "Network kit" },
  { id: "PUNE-Lab 2 (video link)", cap: 40, kind: "Lab", equip: "Network kit" },
];
/** What each lab needs */
const LAB_EQUIP: Record<string, string> = { "Machine Learning Lab": "GPU workstations", "Networks Lab": "Network kit" };
/** Rooms other programmes already hold (from the published Odd 2026 pattern) */
export const ROOM_BUSY: Record<string, string[]> = {
  "BLR-A204": ["Mon 11:00", "Thu 14:00"],
  "BLR-B101": ["Wed 15:00"],
  "BLR-Lab 3": ["Fri 14:00", "Fri 15:00"],
};
/** Workload rule (one rule, also used by the workload agent): teaching hours a week by designation */
export const LOAD_CAP: Record<string, number> = { "Assistant Professor": 16, "Associate Professor": 14, Professor: 12, HOD: 8 };
/** Each teacher's designation and the hours they teach outside these two sections */
export const FACULTY: Record<string, { designation: string; other: number }> = {
  "Dr. Anand Rao": { designation: "Associate Professor", other: 6 },
  "Dr. Kavya Menon": { designation: "Assistant Professor", other: 2 },
  "Prof. Rahul Shetty": { designation: "Associate Professor", other: 2 },
  "Dr. Neha Gupta": { designation: "Assistant Professor", other: 11 },
  "Dr. Vivek Iyer": { designation: "Assistant Professor", other: 10 },
  "Dr. Sara Thomas": { designation: "Associate Professor", other: 8 },
  "Dr. Mallika K": { designation: "Assistant Professor", other: 12 },
  "Dr. Priya Raman": { designation: "Associate Professor", other: 8 },
  "Dr. Arvind Nair": { designation: "Assistant Professor", other: 10 },
  "Dr. Ramesh Iyer": { designation: "Professor", other: 9 },
};
/** Section B: shares Machine Learning (Dr. Kavya Menon), Computer Networks and its lab (Prof. Rahul Shetty) and the electives */
const COURSES_B: typeof COURSES = COURSES.map((c) =>
  c.course === "Compiler Design" ? { ...c, faculty: "Dr. Priya Raman", room: "BLR-A212" }
  : c.course === "Software Engineering" ? { ...c, faculty: "Dr. Arvind Nair", room: "BLR-A210" }
  : c.course === "Mentoring hour" ? { ...c, faculty: "Dr. Ramesh Iyer" }
  : c.kind === "Lecture" && !c.course.startsWith("Elective") ? { ...c, room: "BLR-A210" }
  : c,
);

/** Times other sections already hold each faculty member: a move into one of these is a clash */
export const BUSY: Record<string, string[]> = {
  "Dr. Anand Rao": ["Mon 14:00", "Wed 09:00"],
  "Dr. Kavya Menon": ["Tue 11:00", "Thu 15:00"],
  "Prof. Rahul Shetty": ["Mon 10:00", "Fri 12:00"],
  "Dr. Neha Gupta": ["Wed 14:00"],
  "Dr. Mallika K": ["Mon 09:00", "Tue 09:00", "Wed 10:00", "Thu 10:00"],
};

let rngState = 1;
const rnd = () => (rngState = (rngState * 9301 + 49297) % 233280) / 233280;
const allSlots = (): [number, number][] => {
  const out: [number, number][] = [];
  for (let d = 0; d < 5; d++) for (let s = 0; s < TIMES.length; s++) out.push([d, s]);
  return out;
};
const roomsOf = (c: Cell) => (c ? c.room.split(/ \+ | \/ /) : []);
const facultyOf = (c: Cell) => (c ? c.faculty.split(" / ") : []);
const needOf = (c: { course: string; kind: Slot["kind"] }, students: number) =>
  c.course.startsWith("Elective") ? 0 : c.kind === "Lab" ? Math.ceil(students / 2) : c.kind === "Tutorial" ? 12 : students;

type Ctx = {
  students: number;
  fBusy: (f: string) => string[];
  rBusy: (r: string) => string[];
  elective?: string[];
  rules: Rules;
  /** Hours a teacher already teaches outside this grid (other teaching, and the other section) */
  base: (f: string) => number;
  /** Section B: elective teachers' hours are counted once, in section A */
  electivesFree?: boolean;
};

/** A room (or, for a lab, two rooms of the right equipment for the two batches) free at every key and big enough */
function pickRooms(c: { course: string; kind: Slot["kind"]; room: string }, keys: string[], ctx: Ctx, grid: Record<string, Cell>): string | null {
  const used = (r: string, k: string) => ctx.rBusy(r).includes(k) || roomsOf(grid[k] ?? null).includes(r);
  const free = (r: Room) => keys.every((k) => !used(r.id, k));
  if (c.course.startsWith("Elective")) {
    const picks = ELECTIVES.map((e) => ROOMS.filter((r) => r.kind === "Lecture" && r.cap >= e.students && free(r)).sort((a, b) => a.cap - b.cap));
    const a = picks[0].find((r) => r.id === "BLR-B101") ?? picks[0][0];
    const b = picks[1].find((r) => r.id !== a?.id && r.id === "BLR-B102") ?? picks[1].find((r) => r.id !== a?.id);
    return a && b ? `${a.id} / ${b.id}` : null;
  }
  const need = needOf(c, ctx.students);
  const usual = c.room.split(/ \+ | \/ /);
  const fits = ROOMS.filter((r) => r.kind === (c.kind === "Lab" ? "Lab" : "Lecture") && r.cap >= need && (c.kind !== "Lab" || r.equip === LAB_EQUIP[c.course]) && free(r))
    // the course's usual room first, then the smallest that fits
    .sort((a, b) => (usual.includes(a.id) ? 0 : 1) - (usual.includes(b.id) ? 0 : 1) || a.cap - b.cap);
  if (c.kind !== "Lab") return fits[0]?.id ?? null;
  const pref = fits[0];
  const second = fits.find((r) => r.id !== pref?.id);
  return pref && second ? `${pref.id} + ${second.id}` : null;
}

/** The engine: locked cells stay (a room that no longer fits is re-assigned, the time is kept); then electives at the
 * joint elective times, labs in 2-hour blocks with lab rooms for both batches, lectures with no faculty clash, at most
 * one hour of a course a day, in a free room that seats the section */
function place(courses: typeof COURSES, tt: TT, ctx: Ctx): Record<string, Cell> {
  const prev = tt.grid ?? {};
  const grid: Record<string, Cell> = {};
  for (const k of tt.locks) {
    const c = prev[k] ?? null;
    grid[k] = c;
  }
  for (const k of tt.locks) {
    const c = grid[k];
    if (!c) continue;
    const clash = roomsOf(c).some((r) => ctx.rBusy(r).includes(k)) || !roomFits(c, ctx.students);
    if (clash) {
      const keys = c.kind === "Lab" ? Object.keys(grid).filter((kk) => kk.startsWith(k.split(" ")[0]) && grid[kk]?.course === c.course) : [k];
      const others = { ...grid };
      for (const kk of keys) delete others[kk];
      const r = pickRooms(c, keys, ctx, others);
      if (r) for (const kk of keys) grid[kk] = { ...grid[kk]!, room: r };
    }
  }
  const left: Record<string, number> = {};
  for (const c of courses) left[c.course] = c.hours - Object.values(grid).filter((x) => x?.course === c.course).length;
  rngState = tt.seed * 7 + tt.option.charCodeAt(0);
  const slots = allSlots();
  const order = tt.option === "C" ? [...slots].sort((a, b) => a[1] - b[1] || a[0] - b[0]) : [...slots].sort(() => rnd() - 0.5);
  const free = (k: string) => !(k in grid);
  // Workload: a period is not given to a teacher it would take over their limit (rules.maxLoad for an Assistant Professor)
  const used: Record<string, number> = {};
  for (const c of Object.values(grid)) for (const f of facultyOf(c)) used[f] = (used[f] ?? 0) + 1;
  const loadOk = (c: { faculty: string; course: string }, n: number) =>
    (ctx.electivesFree && c.course.startsWith("Elective")) ||
    c.faculty.split(" / ").every((f) => ctx.base(f) + (used[f] ?? 0) + n <= capOf(FACULTY[f]?.designation ?? "Assistant Professor", ctx.rules));
  const take = (c: { faculty: string }, n: number) => c.faculty.split(" / ").forEach((f) => (used[f] = (used[f] ?? 0) + n));
  const fFree = (c: { faculty: string }, k: string) => c.faculty.split(" / ").every((f) => !ctx.fBusy(f).includes(k));
  const sameDay = (course: string, d: number) => Object.entries(grid).some(([kk, v]) => v?.course === course && kk.startsWith(DAYS[d]));
  // Electives: both groups meet together, so section A uses the joint times section B already holds
  for (const c of courses.filter((x) => x.course.startsWith("Elective"))) {
    const joint = (ctx.elective ?? []).map((k) => [DAYS.indexOf(k.split(" ")[0]), TIMES.indexOf(k.split(" ")[1])] as [number, number]);
    for (const [d, s] of [...joint, ...order]) {
      if (left[c.course] <= 0) break;
      const k = keyOf(d, s);
      if (!free(k) || !fFree(c, k) || sameDay(c.course, d)) continue;
      if (!joint.length && tt.option === "C" && s >= 4) continue;
      if (!loadOk(c, 1)) continue;
      const room = pickRooms(c, [k], ctx, grid);
      if (!room) continue;
      grid[k] = { course: c.course, faculty: c.faculty, room, kind: c.kind };
      take(c, 1);
      left[c.course]--;
    }
  }
  // Labs as single periods (rules.labBlocks = No): one lab hour a day, in lab rooms for both batches
  if (!ctx.rules.labBlocks)
    for (const c of courses.filter((x) => x.kind === "Lab")) {
      for (const [d, s] of order) {
        if (left[c.course] <= 0) break;
        const k = keyOf(d, s);
        if (!free(k) || !fFree(c, k) || sameDay(c.course, d) || !loadOk(c, 1)) continue;
        const room = pickRooms(c, [k], ctx, grid);
        if (!room) continue;
        grid[k] = { course: c.course, faculty: c.faculty, room, kind: "Lab" };
        take(c, 1);
        left[c.course]--;
      }
    }
  // Labs: 2-hour blocks (rules.labBlocks = Yes)
  if (ctx.rules.labBlocks)
  for (const c of courses.filter((x) => x.kind === "Lab")) {
    while (left[c.course] >= 2 && loadOk(c, 2)) {
      const days = tt.option === "B" ? [1, 3] : [0, 1, 2, 3, 4].sort(() => rnd() - 0.5);
      let placed = false;
      for (const d of days) {
        for (const s of [4, 2, 0]) {
          const a = keyOf(d, s), b = keyOf(d, s + 1);
          if (!free(a) || !free(b) || !fFree(c, a) || !fFree(c, b)) continue;
          const room = pickRooms(c, [a, b], ctx, grid);
          if (!room) continue;
          grid[a] = grid[b] = { course: c.course, faculty: c.faculty, room, kind: "Lab" };
          take(c, 2);
          left[c.course] -= 2;
          placed = true;
          break;
        }
        if (placed) break;
      }
      if (!placed) break;
    }
  }
  // Schedule C keeps lectures in the morning; a second pass uses an afternoon only when no morning is left
  for (const pass of tt.option === "C" ? [0, 1] : [1])
  for (const c of courses.filter((x) => x.kind !== "Lab" && !x.course.startsWith("Elective"))) {
    for (const [d, s] of order) {
      if (left[c.course] <= 0) break;
      const k = keyOf(d, s);
      if (!free(k) || !fFree(c, k) || sameDay(c.course, d)) continue;
      if (pass === 0 && s >= 4 && c.kind === "Lecture") continue;
      if (!loadOk(c, 1)) continue;
      const room = pickRooms(c, [k], ctx, grid);
      if (!room) continue;
      grid[k] = { course: c.course, faculty: c.faculty, room, kind: c.kind };
      take(c, 1);
      left[c.course]--;
    }
  }
  for (const [d, s] of slots) if (!(keyOf(d, s) in grid)) grid[keyOf(d, s)] = null;
  return grid;
}
function roomFits(c: Cell, students: number) {
  if (!c) return true;
  if (c.course.startsWith("Elective")) {
    const rs = roomsOf(c);
    return ELECTIVES.every((e, i) => (ROOMS.find((r) => r.id === rs[i])?.cap ?? 0) >= e.students);
  }
  const need = needOf(c, students);
  return roomsOf(c).every((id) => {
    const r = ROOMS.find((x) => x.id === id);
    return !r || (r.cap >= need && r.kind === (c.kind === "Lab" ? "Lab" : "Lecture"));
  });
}

/** Section B (multi-section scheduling): built once with the same rules; its teachers, rooms and elective times bind A */
const sectionB = new Map<string, Record<string, Cell>>();
/** Section B under the same rules (one grid per rule set) */
export function sectionBGrid(rules: Rules = DEFAULT_RULES) {
  const key = `${rules.maxLoad}|${rules.labBlocks}`;
  if (!sectionB.has(key))
    sectionB.set(key, place(COURSES_B, { option: "A", seed: 5, locks: [] }, {
      students: SECTIONS.B.students,
      fBusy: (f) => BUSY[f] ?? [],
      rBusy: (r) => ROOM_BUSY[r] ?? [],
      rules,
      base: (f) => FACULTY[f]?.other ?? 0,
      electivesFree: true,
    }));
  return sectionB.get(key)!;
}
const fromB = (pick: (c: Cell) => string[], rules?: Rules) => {
  const out: Record<string, string[]> = {};
  for (const [k, c] of Object.entries(sectionBGrid(rules))) for (const x of pick(c)) (out[x] ??= []).push(k);
  return out;
};
/** The joint elective periods (set by section B) */
export const electiveTimes = (rules?: Rules) => Object.entries(sectionBGrid(rules)).filter(([, c]) => c?.course.startsWith("Elective")).map(([k]) => k);
const countB = (f: string, rules?: Rules) => (f === "Dr. Vivek Iyer" || f === "Dr. Sara Thomas" ? 0 : Object.values(sectionBGrid(rules)).filter((c) => facultyOf(c).includes(f)).length);

/** When a faculty member teaches another section: the sample commitments plus section B, or as moved for a period placed by hand */
export const busyOf = (faculty: string, over?: Record<string, string[]>, rules?: Rules) => {
  if (over?.[faculty]) return over[faculty];
  // Elective teachers meet both sections together, so section B's elective periods are not a clash for them
  const b = (fromB((c) => (c && !c.course.startsWith("Elective") ? facultyOf(c) : []), rules)[faculty] ?? []);
  return [...(BUSY[faculty] ?? []), ...b];
};
/** Rooms held at a time by other programmes and by section B */
export const roomBusyOf = (room: string, rules?: Rules) => [...(ROOM_BUSY[room] ?? []), ...((fromB((c) => (c && !c.course.startsWith("Elective") ? roomsOf(c) : []), rules)[room]) ?? [])];

const ctxA = (over: Record<string, string[]> | undefined, rules: Rules): Ctx => ({
  students: SECTIONS.A.students,
  fBusy: (f) => busyOf(f, over, rules),
  rBusy: (r) => roomBusyOf(r, rules),
  elective: electiveTimes(rules),
  rules,
  base: (f) => (FACULTY[f]?.other ?? 0) + countB(f, rules),
});

/** Lay out the week for section A: locked cells stay; the rest is placed by the option's rules and the seed */
export function buildGrid(tt: TT): Record<string, Cell> {
  return place(COURSES, tt, ctxA(tt.busy, R(tt)));
}

/** Weekly teaching hours per teacher: other teaching + section A + section B, against the workload rule */
export function workloadOf(grid: Record<string, Cell>, rules: Rules = DEFAULT_RULES) {
  const count = (g: Record<string, Cell>, f: string) => Object.values(g).filter((c) => facultyOf(c).includes(f)).length;
  const names = [...new Set([...COURSES, ...COURSES_B].flatMap((c) => c.faculty.split(" / ")))];
  return names
    .map((f) => {
      const d = FACULTY[f] ?? { designation: "Assistant Professor", other: 0 };
      const hours = d.other + count(grid, f) + countB(f, rules);
      return { faculty: f, designation: d.designation, hours, cap: capOf(d.designation, rules) };
    })
    .sort((a, b) => b.hours / b.cap - a.hours / a.cap);
}

/** Faculty, room and student checks on a week (section A against section B and other programmes) */
export function checkGrid(
  grid: Record<string, Cell>,
  over?: Record<string, string[]>,
  rules: Rules = DEFAULT_RULES,
) {
  const clashes: string[] = [];
  for (const [k, c] of Object.entries(grid)) {
    if (!c) continue;
    for (const f of facultyOf(c)) if (busyOf(f, over, rules).includes(k)) clashes.push(`${f} also teaches another section on ${k}`);
    for (const r of roomsOf(c)) if (roomBusyOf(r, rules).includes(k)) clashes.push(`${r} is booked by another class on ${k}`);
  }
  const hours = Object.fromEntries(
    COURSES.map((c) => [
      c.course,
      Object.values(grid).filter((x) => x?.course === c.course).length,
    ]),
  );
  const load = workloadOf(grid, rules);
  const atLimit = (c: (typeof COURSES)[number]) => c.faculty.split(" / ").filter((f) => { const x = load.find((l) => l.faculty === f); return !!x && x.hours + 1 > x.cap; });
  const short = COURSES.filter((c) => hours[c.course] < c.hours).map((c) => {
    const why = atLimit(c);
    return `${c.course}: ${hours[c.course]} of ${c.hours} hours placed${why.length ? ` (${why.join(", ")} at the ${why.map((f) => load.find((l) => l.faculty === f)!.cap).join("/")} h limit)` : ""}`;
  });
  // Room capacity and type: the section (or lab batch, or elective group) must fit
  const rooms = Object.entries(grid)
    .filter(([, c]) => c && !roomFits(c, SECTIONS.A.students))
    .map(([k, c]) => `${c!.course} on ${k}: ${c!.room} does not seat ${c!.course.startsWith("Elective") ? "the elective groups" : c!.kind === "Lab" ? `a batch of ${needOf(c!, SECTIONS.A.students)}` : `${SECTIONS.A.students} students`}`);
  // Electives: the groups span both sections, so section A must meet at the joint times
  const joint = electiveTimes(rules);
  const electives = Object.entries(grid)
    .filter(([k, c]) => c?.course.startsWith("Elective") && !joint.includes(k))
    .map(([k]) => `Elective on ${k} is not at a joint time (${joint.join(", ")}); ${ELECTIVES.reduce((n, e) => n + e.students, 0) - SECTIONS.A.students} section B students would miss it`);
  // Labs: 2 consecutive periods on one day in lab rooms (when labs are held in blocks); else one lab hour a day
  const labs: string[] = [];
  if (!rules.labBlocks)
    for (const c of COURSES.filter((x) => x.kind === "Lab"))
      for (const d of DAYS) if (TIMES.filter((t) => grid[`${d} ${t}`]?.course === c.course).length > 1) labs.push(`${c.course} has more than one lab period on ${d}`);
  if (rules.labBlocks)
  for (const c of COURSES.filter((x) => x.kind === "Lab")) {
    for (const d of DAYS) {
      const ks = TIMES.map((t, i) => [i, `${d} ${t}`] as const).filter(([, k]) => grid[k]?.course === c.course);
      if (!ks.length) continue;
      const consecutive = ks.length % 2 === 0 && ks.every(([i], j) => j % 2 === 1 || (ks[j + 1] && ks[j + 1][0] === i + 1 && i !== 3));
      if (!consecutive) labs.push(`${c.course} on ${d} is not a 2-hour block`);
    }
  }
  const overloaded = load.filter((x) => x.hours > x.cap);
  // Workload is a validation rule like the others: a week that takes a teacher over their limit is not valid
  const workload = overloaded.map((x) => `${x.faculty}: ${x.hours} of ${x.cap} h a week, ${x.hours - x.cap} h over the ${x.designation} limit`);
  const failing = [
    ...(labs.length ? [`Laboratory requirements: ${labs[0]}`] : []),
    ...(short.length ? [`Credits to contact hours: ${short[0]}`] : []),
    ...(workload.length ? [`Faculty workload: ${workload.join("; ")}`] : []),
    ...(rooms.length ? [`Rooms: ${rooms[0]}`] : []),
    ...(electives.length ? [`Electives: ${electives[0]}`] : []),
    ...(clashes.length ? [`Clashes: ${clashes[0]}`] : []),
  ];
  return {
    clashes,
    short,
    rooms,
    electives,
    labs,
    load,
    overloaded,
    workload,
    /** Every failing check with its cause (empty when the week is valid) */
    failing,
    ok: failing.length === 0,
  };
}

export function weekOf(grid: Record<string, Cell>): Slot[] {
  return Object.entries(grid)
    .filter(([, c]) => !!c)
    .map(([k, c]) => ({
      day: k.split(" ")[0],
      time: k.split(" ")[1],
      course: c!.course,
      faculty: c!.faculty,
      room: c!.room,
      kind: c!.kind,
    }))
    .sort(
      (a, b) =>
        DAYS.indexOf(a.day) - DAYS.indexOf(b.day) ||
        a.time.localeCompare(b.time),
    );
}

/** Dr. Mallika K's week: her Psychology classes plus the mentoring hour in this timetable */
export function facultyWeek(grid: Record<string, Cell>): Slot[] {
  const own: Slot[] = [
    {
      day: "Mon",
      time: "09:00",
      course: "PSY-301 Cognitive Psychology",
      faculty: "Dr. Mallika K",
      room: "BLR-C108",
      kind: "Lecture",
    },
    {
      day: "Tue",
      time: "09:00",
      course: "PSY-503 Research Methods",
      faculty: "Dr. Mallika K",
      room: "BLR-C110",
      kind: "Lecture",
    },
    {
      day: "Wed",
      time: "10:00",
      course: "PSY-301 Cognitive Psychology",
      faculty: "Dr. Mallika K",
      room: "BLR-C108",
      kind: "Lecture",
    },
    {
      day: "Thu",
      time: "10:00",
      course: "PSY-503 Research Methods",
      faculty: "Dr. Mallika K",
      room: "BLR-C110",
      kind: "Tutorial",
    },
  ];
  return [
    ...own,
    ...weekOf(grid).filter((s) => s.faculty === "Dr. Mallika K"),
  ].sort(
    (a, b) =>
      DAYS.indexOf(a.day) - DAYS.indexOf(b.day) || a.time.localeCompare(b.time),
  );
}

export const ALL_KEYS = DAYS.flatMap((_, d) =>
  TIMES.map((__, s) => keyOf(d, s)),
);

/**
 * After a manual change: the periods it puts in conflict (a teacher who is teaching another section then, a course
 * twice in a day), plus the free periods they can move into. Only these are regenerated; every other period stays exactly where it is.
 */
export function affectedBy(
  grid: Record<string, Cell>,
  from: string,
  to: string,
  pinned: string[],
  over?: Record<string, string[]>,
  rules: Rules = DEFAULT_RULES,
): string[] {
  const out = new Set<string>();
  void from;
  void to;
  const clashAt = (k: string) => {
    const c = grid[k];
    return !!c && busyOf(c.faculty, over, rules).includes(k);
  };
  // A period placed by hand is never moved: its own clash is resolved the other way (pinnedClashes / resolvePinned)
  for (const k of ALL_KEYS) if (clashAt(k) && !pinned.includes(k)) out.add(k);
  // A room now double-booked or too small, or an elective off the joint times: that period is regenerated
  const joint = electiveTimes(rules);
  for (const k of ALL_KEYS) {
    const c = grid[k];
    if (!c || pinned.includes(k)) continue;
    if (roomsOf(c).some((r) => roomBusyOf(r, rules).includes(k)) || !roomFits(c, SECTIONS.A.students)) out.add(k);
    if (c.course.startsWith("Elective") && !joint.includes(k)) out.add(k);
    // a lab split from its block: both halves move
    if (c.kind === "Lab" && rules.labBlocks) {
      const d = k.split(" ")[0];
      const i = TIMES.indexOf(k.split(" ")[1]);
      const nb = [TIMES[i - 1], TIMES[i + 1]].filter(Boolean).map((t) => `${d} ${t}`);
      if (!nb.some((x) => grid[x]?.course === c.course)) out.add(k);
    }
  }
  // A course now twice on one day: the copy that was not placed by hand moves
  for (const d of DAYS) {
    const seen = new Map<string, string>();
    for (const k of ALL_KEYS.filter((x) => x.startsWith(d))) {
      const c = grid[k];
      if (!c || c.kind === "Lab") continue;
      const prev = seen.get(c.course);
      if (prev) out.add(pinned.includes(k) ? prev : k);
      else seen.set(c.course, k);
    }
  }
  return [...out];
}

/** Periods placed by hand whose teacher is teaching another section then */
export const pinnedClashes = (
  grid: Record<string, Cell>,
  pinned: string[],
  over?: Record<string, string[]>,
  rules: Rules = DEFAULT_RULES,
) =>
  pinned.filter((k) => {
    const c = grid[k];
    return !!c && busyOf(c.faculty, over, rules).includes(k);
  });

/**
 * The period placed by hand wins: the other section's class at that time moves to a period when the teacher is free
 * in both sections. `unresolved` lists the hand-placed periods for which no such time exists (they stay, with a clash).
 */
export function resolvePinned(
  grid: Record<string, Cell>,
  pinned: string[],
  over?: Record<string, string[]>,
  rules: Rules = DEFAULT_RULES,
) {
  const busy: Record<string, string[]> = { ...(over ?? {}) };
  const moves: { faculty: string; from: string; to: string }[] = [];
  const unresolved: string[] = [];
  for (const k of pinnedClashes(grid, pinned, over, rules)) {
    const f = grid[k]!.faculty;
    const now = busyOf(f, busy, rules);
    const to = ALL_KEYS.find(
      (j) => j !== k && !now.includes(j) && grid[j]?.faculty !== f,
    );
    if (!to) {
      unresolved.push(k);
      continue;
    }
    busy[f] = [...now.filter((x) => x !== k), to];
    moves.push({ faculty: f, from: k, to });
  }
  return { busy, moves, unresolved };
}

/** Regenerate only `affected`: everything else is held (free periods may be filled) */
export function regenerateAffected(
  tt: TT & { grid: Record<string, Cell> },
  affected: string[],
) {
  const hold = ALL_KEYS.filter((k) => !affected.includes(k) && tt.grid[k]);
  const before = tt.grid;
  const grid = buildGrid({
    ...tt,
    seed: tt.seed + 1,
    locks: hold,
    grid: before,
  });
  const changed = ALL_KEYS.filter(
    (k) => (before[k]?.course ?? null) !== (grid[k]?.course ?? null),
  );
  return { grid, changed };
}

/**
 * The open items on Academic → Timetable → "Clashes and gaps" (timetableActions ISSUES, by id) and how each schedule
 * resolves them. Schedule C keeps lectures in the morning, so the Semester 5 elective overlap stays.
 */
export const ISSUE_FIX: Record<
  number,
  { fix: string; leftIn?: ("A" | "B" | "C")[] }
> = {
  0: { fix: "Moved to BLR-A204 (70 seats); B.Tech IT keeps BLR-A206" },
  1: {
    fix: "Moved to Tue 14:00, clear of the Machine Learning lecture",
    leftIn: ["C"],
  },
  2: { fix: "Dr. Neha Gupta assigned (14 h a week, within the workload rule)" },
  3: { fix: "Moved to Tue 14:00 to 16:00 in BLR-Lab 3 (2-hour block)" },
};
export const issuesLeft = (option: string) =>
  Object.entries(ISSUE_FIX)
    .filter(([, v]) => v.leftIn?.includes(option as "A"))
    .map(([k]) => +k);
