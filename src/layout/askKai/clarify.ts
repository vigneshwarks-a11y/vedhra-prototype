/**
 * When KAI asks before answering. Clear questions are answered straight away; only vague ones get ONE quick
 * question with tap-to-answer options, KAI’s pick first. An option either asks a sharper question or opens the
 * matching guided builder. Anything typed instead is answered as asked.
 */
export type ClarifyOption = { label: string; hint?: string; q?: string; to?: string; pick?: boolean };
export type Clarify = { ask: string; why: string; options: ClarifyOption[] };

type Rule = { re: RegExp; c: Clarify };

const STUDENT: Rule[] = [
  {
    re: /^(make|create|give me|generate)?\s*(a\s+)?(practice\s+)?quiz( me)?\.?$|^quiz me\.?$/i,
    c: {
      ask: 'Which course should the quiz be on?',
      why: 'You have 6 courses this term.',
      options: [
        { label: 'Computer Networks', hint: 'Quiz on Friday · unit 3', to: '/student/courses/cs-604?kai=quiz', pick: true },
        { label: 'Operating Systems', hint: 'Your lowest attendance', to: '/student/courses/cs-602?kai=quiz' },
        { label: 'Data Structures', hint: 'End-sem on 27 Jan', to: '/student/courses/cs-601?kai=quiz' },
      ],
    },
  },
  {
    re: /^(make|create|give me)?\s*(some\s+)?flash ?cards\.?$/i,
    c: {
      ask: 'Flashcards for which course?',
      why: 'I’ll build them from that course’s published material.',
      options: [
        { label: 'Computer Networks', hint: 'Unit 3 · quiz on Friday', to: '/student/courses/cs-604?kai=cards', pick: true },
        { label: 'Discrete Mathematics', hint: 'Most unread material', to: '/student/courses/ma-601?kai=cards' },
        { label: 'Data Structures', hint: 'B-trees and AVL', to: '/student/courses/cs-601?kai=cards' },
      ],
    },
  },
  {
    re: /^summari[sz]e( this| it| my notes)?\.?$/i,
    c: {
      ask: 'What should I summarise?',
      why: 'I only use material your faculty have published.',
      options: [
        { label: 'Computer Networks · unit 3', to: '/student/courses/cs-604?kai=summary', pick: true },
        { label: 'Operating Systems · deadlocks', to: '/student/courses/cs-602?kai=summary' },
        { label: 'This week across all courses', q: 'Summarise what’s new across my courses' },
      ],
    },
  },
  {
    re: /^how am i doing\??$|^how('?s| is) my (progress|semester)\??$/i,
    c: {
      ask: 'About which part?',
      why: 'I can look at attendance, marks or both.',
      options: [
        { label: 'Everything, briefly', q: 'Which course needs my attention this week?', pick: true },
        { label: 'Attendance', q: 'If I miss Friday, where does Operating Systems land?' },
        { label: 'Marks and CGPA', q: 'How am I doing on marks this semester?' },
      ],
    },
  },
  {
    re: /^(help me )?(plan|study plan|make a plan)\.?$/i,
    c: {
      ask: 'Plan for what?',
      why: 'End-sems start in 14 days.',
      options: [
        { label: 'My week', q: 'Plan my week around the end-sems', pick: true },
        { label: 'End-sem revision', to: '/student/exams?view=planner' },
        { label: 'One subject', q: 'Make a revision plan for Operating Systems' },
      ],
    },
  },
];

const FACULTY: Rule[] = [
  {
    re: /^(make|create|generate)?\s*(a\s+)?quiz\.?$/i,
    c: {
      ask: 'Which course is the quiz for?',
      why: 'You teach 3 courses this term.',
      options: [
        { label: 'Cognitive Psychology · PSY-301', hint: 'Long-term memory is next', to: '/courses/psy-301/quiz?kai=quiz', pick: true },
        { label: 'Environmental Psychology · PSY-512', to: '/courses/psy-512/quiz?kai=quiz' },
        { label: 'Research Methods · PSY-503', to: '/courses/psy-503/quiz?kai=quiz' },
      ],
    },
  },
  {
    re: /^(make|create|generate)\s+(slides|notes|a video|video|a resource)\.?$/i,
    c: {
      ask: 'For which course?',
      why: 'I’ll suggest the next session and its files.',
      options: [
        { label: 'Cognitive Psychology · PSY-301', hint: 'Next: Wed 25 Nov', to: '/courses/psy-301/create-resource', pick: true },
        { label: 'Environmental Psychology · PSY-512', to: '/courses/psy-512/create-resource' },
        { label: 'Research Methods · PSY-503', to: '/courses/psy-503/create-resource' },
      ],
    },
  },
  {
    re: /^how('?s| is) my class( doing)?\??$|^how are my students( doing)?\??$/i,
    c: {
      ask: 'Which class?',
      why: 'Each course has its own roster and data.',
      options: [
        { label: 'Cognitive Psychology', hint: '3 at risk', q: 'Summarize at-risk students in Cognitive Psychology', pick: true },
        { label: 'All my courses', q: 'Which students need attention this week?' },
      ],
    },
  },
  {
    re: /^(draft|send|write) (a )?(note|message|reminder|announcement)\.?$/i,
    c: {
      ask: 'Who is it for?',
      why: 'I’ll draft it for you to check; nothing is sent from here.',
      options: [
        { label: 'Students below 75%', q: 'Draft a note to students below 75%', pick: true },
        { label: 'A whole class', q: 'Draft an announcement for Cognitive Psychology' },
        { label: 'One student', q: 'Draft a check-in note for Aarav Mehta' },
      ],
    },
  },
];

export function clarifyFor(question: string, student: boolean): Clarify | null {
  const q = question.trim();
  return (student ? STUDENT : FACULTY).find((r) => r.re.test(q))?.c ?? null;
}
