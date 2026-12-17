/**
 * SAMPLE DATA · Timetable (F04 Week, F04.1 Day, F04.2 Month).
 * Content follows the faculty HTML prototype as mirrored in Figma (03 Faculty Screens).
 * A recurring weekly template plus a fortnightly department meeting; nothing here is real.
 */

export type EventTone = 'info' | 'success' | 'warning' | 'danger' | 'neutral';
/** teaching = classes and labs, meeting = mentorship and department, office = office hours, personal = blocks the faculty adds */
export type EventCategory = 'teaching' | 'meeting' | 'office' | 'personal';

export type KaiEventNote = { text: string; source: string };

export type TimetableEvent = {
  id: string;
  /** ISO date, yyyy-mm-dd */
  date: string;
  /** 24-hour HH:MM */
  start: string;
  end: string;
  title: string;
  /** "Lecture · Room 201" */
  place: string;
  tone: EventTone;
  category: EventCategory;
  courseId?: string;
  students?: number;
  /** A KAI prep brief exists for this session */
  prepReady?: boolean;
  kaiNote?: KaiEventNote;
  /** Added or moved by the faculty in this browser (demo) */
  local?: boolean;
  /** Moved by the HOD (published from the HOD portal): where it was and why */
  changed?: string;
};

/** "Now" for the sample: Tuesday 24 Nov 2026, 10:15 (Up next reads "in 45 min"). */
export const SAMPLE_NOW = new Date(2026, 10, 24, 10, 15);

type Template = Omit<TimetableEvent, 'id' | 'date'> & { key: string };

/** Weekly template, keyed by JS weekday (1 = Monday … 5 = Friday). */
export const WEEKLY_TEMPLATE: Record<number, Template[]> = {
  1: [
    { key: 'cog-mon', start: '09:00', end: '10:00', title: 'Cognitive Psychology', place: 'Lecture · Room 201', tone: 'info', category: 'teaching', courseId: 'psy-301', students: 8 },
    { key: 'rm-mon', start: '14:00', end: '15:00', title: 'Research Methods', place: 'Lecture · Room 114', tone: 'warning', category: 'teaching', courseId: 'psy-503', students: 5 },
  ],
  2: [
    { key: 'env-tue', start: '11:00', end: '12:00', title: 'Environmental Psychology', place: 'Lecture · Lab 3B', tone: 'success', category: 'teaching', courseId: 'psy-512', students: 5 },
    { key: 'mentor-tue', start: '15:00', end: '16:00', title: 'Mentorship · Advisee group', place: 'Cabin 12', tone: 'neutral', category: 'meeting', students: 18 },
  ],
  3: [
    { key: 'cog-wed', start: '09:00', end: '10:00', title: 'Cognitive Psychology', place: 'Lecture · Room 201', tone: 'info', category: 'teaching', courseId: 'psy-301', students: 8 },
  ],
  4: [
    { key: 'office-thu', start: '10:00', end: '11:00', title: 'Office hours', place: 'Cabin 12', tone: 'neutral', category: 'office' },
    { key: 'env-thu', start: '11:00', end: '12:00', title: 'Environmental Psychology', place: 'Lecture · Lab 3B', tone: 'success', category: 'teaching', courseId: 'psy-512', students: 5 },
    { key: 'rm-thu', start: '14:00', end: '16:00', title: 'Research Methods', place: 'Lab · Methods Lab', tone: 'warning', category: 'teaching', courseId: 'psy-503', students: 5 },
  ],
  5: [
    { key: 'cog-fri', start: '11:00', end: '12:00', title: 'Cognitive Psychology', place: 'Tutorial · Room 201', tone: 'info', category: 'teaching', courseId: 'psy-301', students: 8 },
    { key: 'psy-fri', start: '15:00', end: '17:00', title: 'Psychometrics Practicum', place: 'Lab · Psych Lab 2', tone: 'danger', category: 'teaching', courseId: 'psy-305l', students: 0 },
  ],
};

/** Fortnightly department meeting on Wednesdays, anchored on Wed 11 Nov 2026. */
export const DEPARTMENT_MEETING: Template = {
  key: 'dept-wed',
  start: '16:00',
  end: '17:00',
  title: 'Department meeting',
  place: 'Conf Room A',
  tone: 'neutral',
  category: 'meeting',
};
export const DEPARTMENT_ANCHOR = new Date(2026, 10, 11);

/** KAI notes attached to specific sessions (Day view, F04.1). */
export const EVENT_NOTES: Record<string, Partial<TimetableEvent>> = {
  '2026-11-24:env-tue': {
    prepReady: true,
    kaiNote: { text: '3 doubts on noise and stress', source: 'from Ask-this-course questions' },
  },
  '2026-11-24:mentor-tue': {
    kaiNote: { text: '2 advisees below 75% elsewhere', source: 'from advisee attendance' },
  },
};

/** Up next prep brief for Environmental Psychology (F04 right column). */
export const PREP_BRIEF = {
  eventKey: '2026-11-24:env-tue',
  note: '3 doubts on noise and stress',
  source: 'From Ask-this-course questions · updated 08:02',
  doubts: [
    'Why does a little noise help some students focus but distract others?',
    'Is stress always bad for performance?',
    'How do open-plan classrooms change attention?',
  ],
  plan: [
    '5 min warm-up: the Yerkes-Dodson curve with one everyday example',
    '10 min: link arousal to noise levels in the Lab 3B study',
    '5 min: quick check question before the main topic',
  ],
};

export const COURSE_ROUTES: Record<string, string> = {
  'psy-301': '/courses/psy-301',
  'psy-512': '/courses/psy-512',
  'psy-503': '/courses/psy-503',
  'psy-305l': '/courses/psy-305l',
};
