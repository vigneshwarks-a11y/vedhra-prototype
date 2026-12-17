import { useCallback, useEffect, useState } from 'react';
import { COURSE_AREAS, DEFAULT_COURSE_SETTINGS, STUDENT_RULES, type CourseSettingId, type CourseSettings } from '@/data/courseSettings.sample';

/**
 * Per-course KAI settings (F02.13), kept in this browser (localStorage). Read by the Overview
 * ("AI in this course"), Discussion (summary on/off) and Settings tabs. Locked rows always keep
 * their default (DESIGN §2: nothing reaches students without approval).
 */
const KEY = (courseId: string) => `vedhra.course-ai-settings.${courseId}`;
const EVENT = 'vedhra:course-ai-settings';

const LOCKED = new Set<CourseSettingId>(
  [...COURSE_AREAS, ...STUDENT_RULES].filter((r) => r.locked).map((r) => r.id),
);

export function readCourseSettings(courseId: string): CourseSettings {
  try {
    const raw = localStorage.getItem(KEY(courseId));
    if (!raw) return { ...DEFAULT_COURSE_SETTINGS };
    const saved = JSON.parse(raw) as Partial<CourseSettings>;
    const merged = { ...DEFAULT_COURSE_SETTINGS, ...saved };
    LOCKED.forEach((id) => (merged[id] = DEFAULT_COURSE_SETTINGS[id]));
    return merged;
  } catch {
    return { ...DEFAULT_COURSE_SETTINGS };
  }
}

export function useCourseSettings(courseId: string) {
  const [settings, setSettings] = useState<CourseSettings>(() => readCourseSettings(courseId));

  useEffect(() => {
    setSettings(readCourseSettings(courseId));
    const sync = () => setSettings(readCourseSettings(courseId));
    window.addEventListener(EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, [courseId]);

  const set = useCallback(
    (id: CourseSettingId, value: boolean) => {
      if (LOCKED.has(id)) return;
      const next = { ...readCourseSettings(courseId), [id]: value };
      try {
        localStorage.setItem(KEY(courseId), JSON.stringify(next));
      } catch {
        /* storage unavailable: keep the change for this view only */
      }
      setSettings(next);
      window.dispatchEvent(new Event(EVENT));
    },
    [courseId],
  );

  return { settings, set };
}
