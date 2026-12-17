import type { BadgeTone } from '@/components/primitives';
import type { InternalCourse } from '@/data/internal.sample';
import { hodViewOf } from '@/store/internalMarks';

/** Marks as typed: roll → component key → raw text. Blank = unmarked. */
export type MarkValues = Record<string, Record<string, string>>;

export type SavedMarks = { values: MarkValues; savedAt: string; submitted?: boolean };

const key = (courseId: string) => `vedhra.internal-marks.${courseId}`;

/** "Drafts stay in this browser": localStorage, guarded because it can be unavailable. */
export function loadSaved(courseId: string): SavedMarks | null {
  try {
    const raw = window.localStorage.getItem(key(courseId));
    return raw ? (JSON.parse(raw) as SavedMarks) : null;
  } catch {
    return null;
  }
}

export function writeSaved(courseId: string, data: SavedMarks | null) {
  try {
    if (data) window.localStorage.setItem(key(courseId), JSON.stringify(data));
    else window.localStorage.removeItem(key(courseId));
    return true;
  } catch {
    return false;
  }
}

export function courseStatus(course: InternalCourse): { label: string; tone: BadgeTone; rank: number } {
  if (course.students.length === 0) return { label: 'No students', tone: 'warning', rank: 4 };
  const hod = hodViewOf(course.id);
  if (hod?.kind === 'approved') return { label: 'Approved by your HOD', tone: 'success', rank: 3 };
  if (hod?.kind === 'returned') return { label: 'Returned by your HOD', tone: 'warning', rank: -1 };
  const saved = loadSaved(course.id);
  if (saved?.submitted) return { label: 'Submitted (local)', tone: 'success', rank: 3 };
  if (saved) return { label: 'Draft saved', tone: 'info', rank: 1 };
  if (course.status === 'drafted') return { label: 'Scores drafted', tone: 'ai', rank: 0 };
  return { label: 'Not started', tone: 'neutral', rank: 2 };
}

/** Validates one cell. Returns an error in words, or null. */
export function cellError(raw: string, max: number): string | null {
  const v = raw.trim();
  if (v === '') return null;
  if (!/^\d+(\.\d)?$/.test(v)) return `Enter a number from 0 to ${max}`;
  const n = Number(v);
  if (n > max) return `Too high. Maximum is ${max}`;
  if ((n * 2) % 1 !== 0) return 'Use whole or half marks';
  return null;
}
