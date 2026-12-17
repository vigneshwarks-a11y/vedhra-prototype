import type { IconName } from '@/components/Icon';

/** Course glyphs as registry names (icon/ai-brain, icon/idea, icon/quiz, icon/layers). Shared by Courses and My Students. */
export const COURSE_ICON = {
  brain: 'ai-brain',
  idea: 'idea',
  quiz: 'quiz',
  layers: 'layers',
} as const satisfies Record<'brain' | 'idea' | 'quiz' | 'layers', IconName>;
