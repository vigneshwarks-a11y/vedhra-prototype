import { findStudentCourse } from '@/data/student/courses.sample';
import type { PlanTask } from '@/data/student/learn.sample';
import { learn, learnState, nextFreeSlot, uid } from './store';

/** Adds one task to My Study Plan in the next free evening slot. Returns it (for Undo). */
export function addPlanTask(t: Omit<PlanTask, 'id' | 'iso' | 'time'>): PlanTask {
  const slot = nextFreeSlot(t.mins, learnState().tasks);
  const task: PlanTask = { ...t, id: uid('t'), iso: slot.iso, time: slot.time };
  learn.addTasks([task]);
  return task;
}

export const addResourceToPlan = (courseId: string, resId: string, title: string) =>
  addPlanTask({ title: `Read ${title}`, mins: 30, kind: 'other', course: findStudentCourse(courseId)?.code, to: `/student/courses/${courseId}/resources/${resId}` });

export const addConceptToPlan = (courseId: string, concept: string, topic: string) =>
  addPlanTask({ title: `Revise: ${concept}`, mins: 20, kind: 'other', course: findStudentCourse(courseId)?.code, to: `/student/courses/${courseId}/practice?topic=${topic}` });
