import type { ActionType, Grade } from '@/data/student/goals.sample';

/** Every goal a student can hold. `exam` goals come from Study planning with KAI (learn store `goals`). */
export type GoalKind = 'sgpa' | 'grade' | 'attendance' | 'topic' | 'habit' | 'placement' | 'custom';
export type Feel = 'confident' | 'okay' | 'struggling';
export type SubjectPlan = { grade: Grade; feel: Feel; keep?: boolean };
export type LifeStep = 'set' | 'path' | 'simulate' | 'plan' | 'track';

/** One thing to do for a goal. `catId` is the catalogue id: the same action in two goals is stored once (in the goal that owns it). */
export type GoalAction = {
  id: string;
  catId: string;
  unitId: string;
  title: string;
  why: string;
  type: ActionType;
  mins: number;
  counts: string;
  /** Date the action counts for (assessment or event) */
  iso: string;
  to: string;
  label: string;
  included: boolean;
  lift: number;
  /** Planned slot (Add to my plan) */
  slotIso?: string;
  slotTime?: string;
  /** Task in My Study Plan once saved */
  taskId?: string;
};

export type CheckIn = { at: string; progress: string; change: string; risks: string };

export type StudentGoal = {
  id: string;
  kind: GoalKind;
  /** ‘kai’: drafted by KAI in the chat (shows ✦ KAI) */
  by: 'kai' | 'you';
  title: string;
  /** Number on the goal’s own scale: SGPA (0–10), percent, score out of 10, sessions a week, areas ready */
  target: number;
  term?: 6 | 7;
  courseId?: string;
  topic?: string;
  company?: string;
  text?: string;
  check?: string;
  deadline: string;
  hoursWeek: number;
  days?: string[];
  subjects?: Record<string, SubjectPlan>;
  blockers?: string[];
  /** Kept from the old single semester goal */
  focus?: string[];
  state: 'active' | 'paused' | 'achieved';
  createdAt: string;
  updatedAt: string;
  actions: GoalAction[];
  /** Furthest lifecycle step reached */
  step: LifeStep;
  sim?: Record<string, number>;
  parentId?: string;
  revised?: { at: string; from: string; to: string; reviewed?: boolean };
  history: { at: string; text: string }[];
  checkins: CheckIn[];
};

/** A goal being set up in the KAI chat (one chat can hold several). */
export type ChatStep = 'type' | 'target' | 'subjects' | 'blockers' | 'time';
export type ChatDraft = {
  kind?: GoalKind;
  target?: number;
  term?: 6 | 7;
  courseId?: string;
  topic?: string;
  company?: string;
  text?: string;
  check?: string;
  subjects?: Record<string, SubjectPlan>;
  blockers?: string[];
  hoursWeek?: number;
  days?: string[];
  deadline?: string;
  done: Partial<Record<ChatStep, boolean>>;
  inferred: Partial<Record<ChatStep, boolean>>;
  /** Track these subjects as their own linked grade goals */
  split?: string[];
};
export type GoalChatDraft = { id: string; savedAt: string; at: number; drafts: ChatDraft[]; editId?: string; ready?: boolean };
