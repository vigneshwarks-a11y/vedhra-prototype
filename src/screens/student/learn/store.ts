import { useSyncExternalStore } from 'react';
import {
  addDays,
  seedPracticeHistory,
  seedTasks,
  TODAY_ISO,
  type Goal,
  type PlanTask,
  type Post,
  type PracticeRun,
  type Thread,
} from '@/data/student/learn.sample';
import { weekSlots } from '@/data/student/timetable.sample';
import type { GoalChatDraft, StudentGoal } from '@/screens/student/goals/types';

/**
 * Student learning state shared by the course workspace, study plan and Home:
 * completed sessions, private notes, AI-policy acknowledgement, practice history, study plan, goals,
 * forum posts. Kept in this browser only (try/catch around storage; works without it).
 */
type LearnState = {
  completed: Record<string, boolean>;
  notes: Record<string, string>;
  policy: Record<string, boolean>;
  practice: PracticeRun[];
  tasks: PlanTask[];
  goals: Goal[];
  posts: Record<string, Post[]>;
  threads: Thread[];
  position: Record<string, number>;
  /** Student goals (My progress › Goals): SGPA, course grade, attendance, topic, habit, placement, custom. */
  myGoals: StudentGoal[];
  /** Goal chats saved as drafts (“Your unfinished goals”) */
  goalDrafts: GoalChatDraft[];
  /** Old single next-semester goal. Migrated into `myGoals` on load, then cleared. */
  semGoal?: SemGoal | null;
};

/** The old saved next-semester goal (before multiple goals): target SGPA and focus areas. */
export type SemGoal = { sgpa: string; focus: string[]; savedAt: string };

/** Old `semGoal` → a Semester 7 SGPA goal in `myGoals`, so nothing saved is lost. */
export function migrateSemGoal(g: SemGoal): StudentGoal {
  return {
    id: 'g-sem7',
    kind: 'sgpa',
    by: 'kai',
    title: `Semester 7 SGPA ${g.sgpa}`,
    target: Number(g.sgpa),
    term: 7,
    deadline: '2027-05-14',
    hoursWeek: 6,
    focus: g.focus,
    state: 'active',
    createdAt: g.savedAt,
    updatedAt: g.savedAt,
    actions: [],
    step: 'path',
    history: [{ at: g.savedAt, text: `Set as the Semester 7 goal: ${g.sgpa} SGPA${g.focus.length ? `, focus: ${g.focus.join(', ').toLowerCase()}` : ''}` }],
    checkins: [],
  };
}

const KEY = 'vedhra.student.learn.v1';
const initial = (): LearnState => ({
  completed: { 'cs-601:l10': true, 'cs-601:l11': true, 'cs-601:l12': true, 'cs-601:l13': true, 'cs-601:lab6': true },
  notes: {},
  policy: {},
  practice: seedPracticeHistory,
  tasks: seedTasks,
  goals: [],
  posts: {},
  threads: [],
  position: {},
  myGoals: [],
  goalDrafts: [
    {
      id: 'gd-seed',
      savedAt: '24/11/26, 21:10',
      at: 0,
      drafts: [{ kind: 'habit', target: 3, done: { type: true, target: true }, inferred: {} }],
    },
  ],
});

function load(): LearnState {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const st: LearnState = { ...initial(), ...(JSON.parse(raw) as Partial<LearnState>) };
      if (st.semGoal) {
        if (!st.myGoals.some((g) => g.id === 'g-sem7')) st.myGoals = [migrateSemGoal(st.semGoal), ...st.myGoals];
        st.semGoal = null;
        try {
          window.localStorage.setItem(KEY, JSON.stringify(st));
        } catch {
          /* storage unavailable */
        }
      }
      return st;
    }
  } catch {
    /* storage unavailable */
  }
  return initial();
}

let state: LearnState = load();
const subs = new Set<() => void>();

function set(fn: (s: LearnState) => LearnState) {
  state = fn(state);
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    /* storage unavailable */
  }
  subs.forEach((f) => f());
}

export function useLearn<T>(pick: (s: LearnState) => T): T {
  return useSyncExternalStore(
    (cb) => {
      subs.add(cb);
      return () => subs.delete(cb);
    },
    () => pick(state),
  );
}
export const learnState = () => state;

export const learn = {
  get: () => state,
  setCompleted: (key: string, v: boolean) => set((s) => ({ ...s, completed: { ...s.completed, [key]: v } })),
  setNote: (key: string, v: string) => set((s) => ({ ...s, notes: { ...s.notes, [key]: v } })),
  acceptPolicy: (courseId: string) => set((s) => ({ ...s, policy: { ...s.policy, [courseId]: true } })),
  setPosition: (key: string, sec: number) => set((s) => ({ ...s, position: { ...s.position, [key]: sec } })),
  addPractice: (r: PracticeRun) => set((s) => ({ ...s, practice: [r, ...s.practice] })),
  addTasks: (t: PlanTask[]) => set((s) => ({ ...s, tasks: [...s.tasks, ...t] })),
  removeTasks: (ids: string[]) => set((s) => ({ ...s, tasks: s.tasks.filter((t) => !ids.includes(t.id)) })),
  updateTask: (id: string, patch: Partial<PlanTask>) => set((s) => ({ ...s, tasks: s.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)) })),
  addGoal: (g: Goal) => set((s) => ({ ...s, goals: [...s.goals, g] })),
  removeGoal: (id: string) => set((s) => ({ ...s, goals: s.goals.filter((g) => g.id !== id), tasks: s.tasks.filter((t) => t.goalId !== id) })),
  addMyGoals: (gs: StudentGoal[]) => set((s) => ({ ...s, myGoals: [...s.myGoals, ...gs] })),
  updateMyGoal: (id: string, fn: (g: StudentGoal) => StudentGoal) => set((s) => ({ ...s, myGoals: s.myGoals.map((g) => (g.id === id ? fn(g) : g)) })),
  /** Removes the goal and the study-plan tasks made for it. Returns what Undo needs. */
  removeMyGoal: (id: string) => {
    const goal = state.myGoals.find((g) => g.id === id);
    const index = state.myGoals.findIndex((g) => g.id === id);
    const tasks = state.tasks.filter((t) => t.goalId === id);
    set((s) => ({ ...s, myGoals: s.myGoals.filter((g) => g.id !== id), tasks: s.tasks.filter((t) => t.goalId !== id) }));
    return goal ? { goal, index, tasks } : null;
  },
  restoreMyGoal: (r: { goal: StudentGoal; index: number; tasks: PlanTask[] }) =>
    set((s) => {
      const gs = s.myGoals.filter((g) => g.id !== r.goal.id);
      gs.splice(Math.max(0, Math.min(r.index, gs.length)), 0, r.goal);
      return { ...s, myGoals: gs, tasks: [...s.tasks.filter((t) => !r.tasks.some((x) => x.id === t.id)), ...r.tasks] };
    }),
  saveGoalDraft: (d: GoalChatDraft) => set((s) => ({ ...s, goalDrafts: [d, ...s.goalDrafts.filter((x) => x.id !== d.id)] })),
  removeGoalDraft: (id: string) => set((s) => ({ ...s, goalDrafts: s.goalDrafts.filter((x) => x.id !== id) })),
  addPost: (threadId: string, p: Post) => set((s) => ({ ...s, posts: { ...s.posts, [threadId]: [...(s.posts[threadId] ?? []), p] } })),
  addThread: (t: Thread) => set((s) => ({ ...s, threads: [t, ...s.threads] })),
};

let seq = 0;
export const uid = (p: string) => `${p}${Date.now().toString(36)}${(seq++).toString(36)}`;

/* ── Plan helpers ── */
export const isMissed = (t: PlanTask) => !t.done && t.iso < TODAY_ISO;

const hm = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
const fmt = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;

/** Classes on a date, from the weekly timetable (Mon–Fri pattern). */
export function classesOn(iso: string) {
  const wd = (new Date(`${iso}T00:00:00`).getDay() + 6) % 7; // Mon = 0
  return weekSlots.filter((s) => s.day === wd);
}

/** First free evening slot (17:00–21:30) on a day that doesn't overlap a class or another task. */
export function freeEveningSlot(iso: string, mins: number, tasks: PlanTask[], skipId?: string): string | null {
  const busy = classesOn(iso)
    .map((c) => [c.start * 60, c.end * 60])
    .concat(tasks.filter((t) => t.iso === iso && t.id !== skipId).map((t) => [hm(t.time), hm(t.time) + t.mins]));
  for (let s = 17 * 60; s + mins <= 21 * 60 + 30; s += 15) {
    if (!busy.some(([a, b]) => s < b && s + mins > a)) return fmt(s);
  }
  return null;
}

/** Next free evening slot from tomorrow (or today evening), used by "Add to my study plan". */
export function nextFreeSlot(mins: number, tasks: PlanTask[], from = TODAY_ISO): { iso: string; time: string } {
  for (let i = 0; i < 14; i++) {
    const iso = addDays(from, i);
    const t = freeEveningSlot(iso, mins, tasks);
    if (t) return { iso, time: t };
  }
  return { iso: addDays(from, 1), time: '18:00' };
}
