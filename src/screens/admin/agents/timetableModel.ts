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
};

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

/** Lay out the week: locked cells stay; the rest is placed by the option's rules and the seed */
export function buildGrid(tt: TT): Record<string, Cell> {
  const prev = tt.grid ?? {};
  const grid: Record<string, Cell> = {};
  const kept = new Set(tt.locks);
  for (const k of kept) grid[k] = prev[k] ?? null;
  const left: Record<string, number> = {};
  for (const c of COURSES)
    left[c.course] =
      c.hours -
      Object.values(grid).filter((x) => x?.course === c.course).length;
  rngState = tt.seed * 7 + tt.option.charCodeAt(0);
  // Slot order by option: A even spread, B labs in Tue/Thu blocks, C mornings first
  const slots: [number, number][] = [];
  for (let d = 0; d < 5; d++)
    for (let s = 0; s < TIMES.length; s++) slots.push([d, s]);
  const order =
    tt.option === "C"
      ? [...slots].sort((a, b) => a[1] - b[1] || a[0] - b[0])
      : [...slots].sort(() => rnd() - 0.5);
  const free = (k: string) => !(k in grid);
  // Labs: 2-hour blocks
  for (const c of COURSES.filter((x) => x.kind === "Lab")) {
    while (left[c.course] >= 2) {
      const days =
        tt.option === "B" ? [1, 3] : [0, 1, 2, 3, 4].sort(() => rnd() - 0.5);
      let placed = false;
      for (const d of days) {
        for (const s of [4, 2, 0]) {
          const a = keyOf(d, s),
            b = keyOf(d, s + 1);
          if (
            free(a) &&
            free(b) &&
            !(BUSY[c.faculty] ?? []).some((x) => x === a || x === b)
          ) {
            grid[a] = grid[b] = {
              course: c.course,
              faculty: c.faculty,
              room: c.room,
              kind: "Lab",
            };
            left[c.course] -= 2;
            placed = true;
            break;
          }
        }
        if (placed) break;
      }
      if (!placed) break;
    }
  }
  // Lectures: no faculty clash, at most one hour of a course a day
  for (const c of COURSES.filter((x) => x.kind !== "Lab")) {
    for (const [d, s] of order) {
      if (left[c.course] <= 0) break;
      const k = keyOf(d, s);
      if (!free(k) || (BUSY[c.faculty] ?? []).includes(k)) continue;
      if (
        Object.entries(grid).some(
          ([kk, v]) => v?.course === c.course && kk.startsWith(DAYS[d]),
        )
      )
        continue;
      if (tt.option === "C" && s >= 4 && c.kind === "Lecture") continue;
      grid[k] = {
        course: c.course,
        faculty: c.faculty,
        room: c.room,
        kind: c.kind,
      };
      left[c.course]--;
    }
  }
  for (const [d, s] of slots)
    if (!(keyOf(d, s) in grid)) grid[keyOf(d, s)] = null;
  return grid;
}

/** Faculty, room and student checks on a week */
export function checkGrid(grid: Record<string, Cell>) {
  const clashes: string[] = [];
  for (const [k, c] of Object.entries(grid))
    if (c && (BUSY[c.faculty] ?? []).includes(k))
      clashes.push(`${c.faculty} also teaches another section on ${k}`);
  const hours = Object.fromEntries(
    COURSES.map((c) => [
      c.course,
      Object.values(grid).filter((x) => x?.course === c.course).length,
    ]),
  );
  const short = COURSES.filter((c) => hours[c.course] < c.hours).map(
    (c) => `${c.course}: ${hours[c.course]} of ${c.hours} hours placed`,
  );
  return { clashes, short, ok: clashes.length === 0 && short.length === 0 };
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
): string[] {
  const out = new Set<string>();
  void from;
  const clashAt = (k: string) => {
    const c = grid[k];
    return !!c && (BUSY[c.faculty] ?? []).includes(k);
  };
  for (const k of ALL_KEYS)
    if (clashAt(k) && (!pinned.includes(k) || k === to)) out.add(k);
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
