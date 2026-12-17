import { coursePlans } from '@/data/courseSessions.sample';

export type CourseTopic = { value: string; label: string; co: string };

/** Syllabus topics in the course plan (delivered first), each with the outcome its sessions map to. */
export function courseTopics(courseId: string, fallback: string): CourseTopic[] {
  const plan = coursePlans[courseId];
  const out: CourseTopic[] = [];
  [...(plan?.delivered ?? []), ...(plan?.proposal ?? [])].forEach((r) => {
    if (r.syllabus && !out.some((t) => t.value === r.syllabus)) out.push({ value: r.syllabus, label: r.syllabus, co: r.co });
  });
  if (fallback && !out.some((t) => t.value === fallback)) out.unshift({ value: fallback, label: fallback, co: 'CO2' });
  return out;
}

export function courseOutcomes(courseId: string): string[] {
  return coursePlans[courseId]?.outcomes ?? ['CO1', 'CO2', 'CO3', 'CO4'];
}

/** Stable key for drafts that depend on the builder answers. */
export const answersKey = (a: Record<string, string[]>) => JSON.stringify(a);
