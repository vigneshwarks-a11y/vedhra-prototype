/**
 * SAMPLE DATA. Ask KAI answers that follow the reference KAI LMS “Ask KAI” (kai.js akAnswer / akSmart / akDash and the
 * student akAnswer override), adapted to Vedhra's sample data. Not real records.
 *
 * Each answer is one short paragraph with a “Source: …” line and follow-up chips, exactly like the reference chat.
 * Order in the panel: agent.ts (guardrails, plans, previews, hand-offs) → `refAnswerFor(…, 'pre')` → the rich canned
 * answers (answers.sample / studentAnswers.sample) → `refAnswerFor(…, 'fallback')` (“I couldn’t find that… so I won’t guess.”).
 *
 * Faculty persona: Dr. Mallika K, PSY-301 Cognitive Psychology (8 students), today Tue 24 Nov 2026.
 * Student persona: Arjun R, today Wed 25 Nov 2026.
 */
import type { AskContext } from './agent';

export type RefAnswer = {
  kind: 'text';
  /** What KAI says it is reading while it thinks */
  steps: string[];
  t: string;
  src: string;
  /** Follow-up chips. Chips that match an action (agent.ts) show an action preview first. */
  fu?: string[];
};

const A = (t: string, src: string, fu: string[] = [], steps: string[] = ['Reading the data for this page']): RefAnswer => ({ kind: 'text', steps, t, src, fu });

/** First names used in the greeting (“Hi Dr. Mallika. You’re in …”). */
export const GREETING_NAME = { faculty: 'Dr. Mallika', student: 'Arjun' };

/** Starter chips in the greeting, per page (reference injectAskBoth `starters`). */
export function startersFor(ctx: AskContext): string[] {
  if (ctx.student) return ['What’s due this week?', 'Help me prepare for the next quiz', 'Explain my latest feedback'];
  if (ctx.course) return ['What needs my attention here?', 'Summarise the forum since Monday', 'Which students need support?'];
  return ['What needs my attention this week?'];
}

/**
 * Quick questions (Ken42 “Ask Academics” style): five everyday questions about your own records, shown as stacked
 * buttons whenever the chat opens. Each has a fixed answer below (QUICK), read from the sample records.
 */
export function quickQuestionsFor(ctx: AskContext): string[] {
  if (ctx.student) return ['How many classes can I miss?', 'What classes do I have today?', 'What are my upcoming deadlines?', 'What were my latest results?', 'What do I need for a CGPA of 9?'];
  return ['What classes do I have today?', 'Which students are below 75%?', 'What do I still need to mark?', 'What is waiting for my approval?', 'When are the mid-sem exams?'];
}

/** The scope line under the context chips, as in the reference. */
export function scopeLineFor(ctx: AskContext): string {
  if (ctx.student) return 'Uses your course content and your own released marks only.';
  return ctx.course ? `Uses only ${ctx.course.code}’s data. Actions need your confirmation.` : 'Uses data from your courses this term. Actions need your confirmation.';
}

/* ───────────── Faculty ───────────── */

const CAL = A(
  'The odd semester runs Mon 19 Oct 2026 to Fri 19 Feb 2027. End-semester exams are Wed 27 Jan to Fri 5 Feb 2027 (the PSY-301 paper is Fri 29 Jan); no teaching those days. Holidays with no classes: Tue 1 Dec (Foundation Day), Fri 25 Dec (Christmas), Fri 1 Jan (New Year’s Day) and Tue 26 Jan (Republic Day).',
  'Academic calendar · Odd 2026',
  ['Plan the next unit with KAI'],
  ['Reading the academic calendar'],
);
const STU_CAL = A(
  'End-semester exams are Wed 27 Jan to Fri 5 Feb 2027: 6 papers and 2 lab exams, one a day. Holidays with no classes: Tue 1 Dec (Foundation Day), Fri 25 Dec (Christmas), Fri 1 Jan (New Year’s Day) and Tue 26 Jan (Republic Day). On an exam day Ask KAI is paused and reopens after the exam.',
  'Academic calendar · Odd 2026',
  ['Add a study goal'],
  ['Reading the academic calendar'],
);

function facultyDashboard(l: string): RefAnswer | null {
  if (/what needs my attention|needs my attention this week|what should i (do|focus on)|priorit/.test(l))
    return A(
      'This week: 8 Assignment 1 scripts to evaluate; 1 KAI draft awaiting your review (Session 15 notes and slides); 3 discussion threads without a reply; Quiz 2 · Working memory is open with 0 of 8 attempted. You teach 3 classes in the next 7 days, and 2 deadlines fall due (Assignment 1 marks, Fri 27 Nov; Quiz 2 · Working memory, Mon 30 Nov).',
      'Home · Needs your attention · Timetable (all your courses)',
      ['Open grading for Assignment 1', 'Prepare the next session'],
      ['Reading your review queue and timetable', 'Checking deadlines in the next 7 days'],
    );
  if (/schedule|next class|classes|teach|next session/.test(l))
    return A(
      'Next classes: 25 Nov 09:00 Working memory recap and practice (PSY-301); 26 Nov 10:00 Sampling methods (PSY-503); 27 Nov 11:00 Long-term memory: encoding (PSY-301).',
      'Timetable',
      ['Prepare the next session'],
      ['Reading your timetable'],
    );
  if (/recommend|suggest/.test(l))
    return A(
      'KAI recommends: warm up Session 15 with a short practice quiz on the phonological loop vs the sketchpad; evaluate the waiting Assignment 1 scripts before Assignment 2 opens; and plan catch-up hours for Unit 4 before the mid-semester exams.',
      'KAI teaching recommendations',
      ['Plan the course with KAI'],
    );
  return null;
}

const PSY_THREADS_WAITING = ['“Baddeley’s model: is the episodic buffer part of WM?”', '“Diary assignment: how many entries?”', '“Field study: do we need consent forms?”'];

/** Specific answers first (reference akSmart + the CS301 Quiz 2 answers), PSY-301 data. */
function facultySmart(l: string, psy: boolean): RefAnswer | null {
  if (/mid.?sem|\bexams?\b.*(date|when|start)|holiday|term (start|end)|semester (start|end)|last teaching|foundation day|christmas|republic day/.test(l)) return CAL;
  if (!psy) return null;
  if (/(hasn'?t|have not|not) attempted|who hasn'?t attempted|didn'?t attempt/.test(l)) {
    if (/quiz\s*1/.test(l)) return A('All 8 PSY-301 students attempted Quiz 1 · Sensory memory and attention before it closed on Fri 13 Nov.', 'Quiz 1 · Results', ['Draft a check-in message']);
    return A(
      'None of the 8 students have attempted Quiz 2 · Working memory yet; it closes Mon 30 Nov, 23:59. Among students with KAI insights: Aarav Mehta and Rohan Iyer (both flagged at risk) usually attempt on the last day.',
      'Quizzes · Participants',
      ['Draft a check-in message'],
      ['Reading Quiz 2 attempts', 'Checking AI insights'],
    );
  }
  if (/(wrong|missed|weak|hardest|most).*(quiz|question)|quiz\s*\d.*(wrong|weak|hardest|missed)/.test(l))
    return A(
      'Quiz 2 has no attempts yet, so I’ll use Quiz 1. Q4 (inattentional blindness while driving) was the most missed: 4 of 8 chose change blindness instead. Q7 (early vs late selection) is next: 3 of 8 swapped Broadbent and Deutsch and Deutsch.',
      'Quiz 1 attempts · AI insights',
      ['Draft a practice quiz on inattentional blindness', 'Show students below 75%'],
      ['Reading Quiz 1 attempts', 'Ranking the most-missed questions'],
    );
  const asg = /assignment\s*(\d+)/.exec(l);
  if (asg && +asg[1] <= 2) {
    if (asg[1] === '1') {
      if (/not submit|hasn'?t submit|haven'?t submit|missing|who.*submit/.test(l))
        return A('Assignment 1 · Memory experiment report: 8 of 8 have submitted, so nobody is missing a submission.', 'Assignment 1 · Submissions', ['Open grading for Assignment 1']);
      return A('Assignment 1 · Memory experiment report: being evaluated. 8 of 8 submitted, 0 marks confirmed; KAI has suggested scores for all 8 against your rubric.', 'Assignment 1', ['Open grading for Assignment 1']);
    }
    return A('Assignment 2 · Memory diary: a draft, due Fri 11 Dec, 23:59. 0 of 8 submitted; students can’t see it until you publish it.', 'Assignment 2', ['Create an assignment with KAI']);
  }
  const qz = /quiz\s*(\d+)/.exec(l);
  if (qz && !/^(please )?(create|draft|make|prepare|generate)/.test(l)) {
    if (qz[1] === '1') return A('Quiz 1 · Sensory memory and attention: closed Fri 13 Nov. 8 of 8 attempted, average 7.1 of 10.', 'Quiz 1 · Results');
    if (qz[1] === '2') return A('Quiz 2 · Working memory: open until Mon 30 Nov, 23:59. 0 of 8 attempted.', 'Quiz 2 · Results', ['Who hasn’t attempted Quiz 2?']);
  }
  if (/\bco\s*([1-5])\b/.test(l) && /below|under|less|weak|struggl|attain|how many|which students|who/.test(l)) {
    const n = /\bco\s*([1-5])\b/.exec(l)![1];
    const v = ({ 1: '78%', 2: '71%', 3: '64%', 4: 'not assessed yet', 5: 'not assessed yet' } as Record<string, string>)[n];
    return A(
      `Student-level CO${n} marks need the CO mapping in Assessments, which is still to be confirmed, so I can’t list students below a CO${n} threshold without guessing. Class-level CO${n} attainment is ${v}. Below 75% attendance: 3 students (Aarav Mehta, Rohan Iyer, Tanvi Deshpande).`,
      'AI insights · Course outcomes',
      ['Show students below 75%'],
    );
  }
  return null;
}

/** Course topic routing (reference akAnswer), PSY-301 data. */
function facultyTopic(l: string, code: string, psy: boolean, path: string): RefAnswer | null {
  const tab = (re: RegExp) => re.test(path);
  if (/what needs my attention here|needs my attention|attention here/.test(l))
    return psy
      ? A(
          'In PSY-301: 8 Assignment 1 scripts are waiting for evaluation; 3 discussion threads have no reply; Quiz 2 · Working memory is open with 0 of 8 attempted; and 3 students are below 75% attendance.',
          'Course overview · Assessments · Discussion · Attendance',
          ['Open grading for Assignment 1', 'Draft a reply to the oldest unanswered thread'],
          ['Reading PSY-301 assessments, discussion and attendance'],
        )
      : A(`Nothing in ${code} is waiting on you today: no scripts to evaluate and no unanswered threads.`, `${code} · Course overview`);
  if (!psy) return null;
  if (/^summari[sz]e since monday$/.test(l.trim()))
    return A(
      'Since Mon 23 Nov: 14 new posts in 4 threads. Students asked whether the episodic buffer replaces the central executive (it doesn’t; it links the subsystems with long-term memory), how many diary entries Assignment 2 needs (the brief says 5; two replies quote last year’s 7), and whether the field study needs consent forms (nobody has checked the ethics note yet).',
      'Discussion · posts since Monday',
      ['Draft a reply to the oldest unanswered thread'],
      ['Reading posts since Monday', 'Grouping them by question'],
    );
  if (/forum|discussion|thread|unanswered|doubt/.test(l))
    return A(`7 threads; 3 waiting for a reply: ${PSY_THREADS_WAITING.join(', ')}.`, 'Discussion', ['Summarise since Monday', 'Draft a reply to the oldest unanswered thread'], ['Reading PSY-301 discussion threads']);
  if (/which students need support|students? (need|needing) (support|help)|at.?risk|struggl|below \d+%|risk|progress|participant/.test(l))
    return A(
      '3 students are below 75% attendance: Aarav Mehta (64.3%), Rohan Iyer (71.4%) and Tanvi Deshpande (71.4%, leave on file). Open AI insights for the evidence behind each one before contacting them.',
      'Participants · AI insights',
      ['Show students below 75%', 'Draft a check-in message'],
      ['Reading attendance and AI insights'],
    );
  if (/draft sessions|which sessions are drafts/.test(l))
    return A('1 draft: Session 15 · Working memory recap and practice (notes, slides and a short video drafted by KAI, not yet reviewed).', 'Lesson planning', ['Prepare the next session']);
  if (/behind|lesson plan|session|unit|syllabus/.test(l) || (tab(/lesson-planning|sessions/) && /plan|next/.test(l)))
    return A(
      'PSY-301 has 14 delivered and 10 upcoming sessions, plus 1 draft to review. Next: Working memory recap and practice (Wed 25 Nov); Long-term memory: encoding (Fri 27 Nov). Unit 4 needs 9 contact hours before the mid-semester exams.',
      'Lesson planning',
      ['Plan the next unit with KAI', 'Which sessions are drafts?'],
    );
  if (/quiz|question/.test(l) || tab(/\/quiz|\/assessments/))
    return A('3 quizzes. Quiz 2 · Working memory: 0 of 8 attempted, closes Mon 30 Nov. Quiz 1 is closed (average 7.1 of 10) and a practice quiz is in draft.', 'Quizzes', [
      'Draft a practice quiz on Quiz 1 Q4',
      'Who hasn’t attempted Quiz 2?',
    ]);
  if (/assign|grading|submission|evaluat/.test(l) || tab(/\/assignment/))
    return A('Assignment 1 · Memory experiment report: 0 of 8 marks confirmed. Assignment 2 is still a draft.', 'Assignments', ['Create an assignment with KAI']);
  if (/grade|mark|release/.test(l) || tab(/\/grades/))
    return A('Quiz 1 marks are released. Assignment 1 still has 8 scripts to evaluate before its marks can be released.', 'Gradebook', ['Open grading for Assignment 1']);
  if (/resource|notes|slide|video|material/.test(l) || tab(/\/resources|\/material/))
    return A('16 resources in PSY-301, and 1 KAI draft waiting for review (Session 15 notes, slides and video).', 'Resources', ['Create notes for the next session']);
  return null;
}

/* ───────────── Student ───────────── */

function studentPre(l: string): RefAnswer | null {
  if (/mid.?sem|exam (dates?|schedule)|when (are|is) (the |my )?exams?|holiday|term (start|end)|semester (start|end)/.test(l)) return STU_CAL;
  if (/\bdue\b|deadline/.test(l))
    return A(
      'Due this week (30 Nov to 6 Dec): Computer Networks quiz on unit 3 (CS-604), Fri 4 Dec in class; Assignment 2 · Trees & searching (CS-601), Sun 6 Dec, 23:59; Practice set · AVL rotations (CS-601, ungraded), Sun 6 Dec, 23:59.',
      'Quizzes and assignments in your enrolled courses',
      ['Add assignment to my study plan'],
      ['Reading quizzes and assignments in your courses'],
    );
  if (/prepare for (the |my )?(next )?quiz|next quiz|quizzes (are )?open|open quiz|help me (prep|prepare)|practi[cs]e (questions|set)/.test(l))
    return A(
      '2 quizzes are open: Practice set · AVL rotations (Closes Sun 6 Dec, 23:59, ungraded); Computer Networks Quiz 3 · Framing and error control (in class, Fri 4 Dec). I can set you 5 practice questions first.',
      'Quizzes',
      ['Practise 5 questions with KAI', 'Add quiz prep to my study plan'],
      ['Reading open quizzes in your courses'],
    );
  if (/feedback|how did i do|released marks|my (latest )?(marks|scores|grades)\b/.test(l))
    return A(
      'Your released marks put you above the class average in most items. Your weakest area is Data Structures Unit 3, search trees and B-tree basics (Quiz 3: 50%); one practice set should close the gap.',
      'Grades (released only)',
      ['Practise 5 questions with KAI'],
      ['Reading your released marks and feedback'],
    );
  if (/catch up|i am behind|i'm behind|\bbehind\b|study plan/.test(l))
    return A('You have 6 study activities left this week. Add a goal and I’ll draft a plan you can edit.', 'My Study Plan', ['Add a study goal'], ['Reading your study plan']);
  return null;
}

function studentFallback(l: string, page: string): RefAnswer {
  if (/explain|what is|why|how does|how do/.test(l))
    return A('Short answer: break it into the smallest example you can trace by hand, then generalise. Ask me about a specific line in your notes and I’ll explain that step.', page, ['Open Course tutor']);
  return A('I couldn’t find that in your course data, so I won’t guess. Ask about a quiz, an assignment, your notes, your study plan or your released feedback.', page, [], ['Searching your courses and records']);
}

/**
 * 'pre': answers checked before Vedhra's rich canned answers. 'fallback': used when nothing else matched (always returns).
 */
/** Fixed answer for one of the quick questions, or null. */
export function quickAnswerFor(question: string, ctx: AskContext): RefAnswer | null {
  const l = question.toLowerCase().replace(/[’']/g, "'").trim().replace(/\?$/, '');
  return (ctx.student ? STUDENT_QUICK : FACULTY_QUICK)[l] ?? null;
}

export function refAnswerFor(question: string, ctx: AskContext, phase: 'pre'): RefAnswer | null;
export function refAnswerFor(question: string, ctx: AskContext, phase: 'fallback'): RefAnswer;
export function refAnswerFor(question: string, ctx: AskContext, phase: 'pre' | 'fallback'): RefAnswer | null {
  const l = question.toLowerCase().replace(/[’']/g, "'").trim();
  const quick = (ctx.student ? STUDENT_QUICK : FACULTY_QUICK)[l.replace(/\?$/, '')];
  if (quick) return quick;
  if (ctx.student) return phase === 'pre' ? studentPre(l) : studentFallback(l, ctx.page);

  const code = ctx.course?.code ?? 'PSY-301';
  const psy = !ctx.course || ctx.course.id === 'psy-301';
  if (phase === 'pre') {
    if (!ctx.course) return facultyDashboard(l) ?? (/mid.?sem|holiday|term (start|end)|semester (start|end)/.test(l) ? CAL : null);
    return facultySmart(l, psy) ?? facultyTopic(l, code, psy, ctx.path);
  }
  if (!ctx.course)
    return A(
      'Open a course and I’ll answer about its sessions, resources, quizzes, assignments, discussion, participants, insights or grades. On Home I can summarise your recommendations and teaching schedule.',
      ctx.page,
      ['What needs my attention this week?'],
    );
  return A(`I couldn’t find that in ${code}’s data, so I won’t guess. Try asking about sessions, quizzes, assignments, the discussion, students or grades.`, ctx.page, [], [`Searching ${code}’s data`]);
}

/* ───────────── Quick questions (see quickQuestionsFor) ───────────── */

const STUDENT_QUICK: Record<string, RefAnswer> = {
  'how many classes can i miss': A(
    'Overall you’ve attended 139 of 170 classes (81.8%), so you could miss about 15 and stay at 75%. Operating Systems is the exception: 20 of 28 (71.4%), so don’t miss any. Attend the next 4 in a row to get back to 75%. Every other course is above 75%.',
    'Attendance · Semester 6',
    ['Plan my Operating Systems attendance', 'Apply for leave'],
    ['Reading your attendance'],
  ),
  'what classes do i have today': A(
    'Wednesday 2 Dec: Operating Systems at 09:00 in Room 302 with Prof. Rahul Desai (now), Software Engineering at 11:00 in Room 304 with Prof. Anil Shah, and the Database Management Systems lab at 14:00 in Lab 3 with Dr. Kavita Menon. The lab sheet summary is ready.',
    'Timetable · Wed 2 Dec',
    ['Open the lab sheet summary', 'What’s due this week?'],
    ['Reading your timetable'],
  ),
  'what were my latest results': A(
    'Your latest released mark is Operating Systems Quiz 3: 4 / 10. The recheck window closes Mon 7 Dec. Your Semester 5 SGPA was 9.25, your best so far, and your CGPA is 8.80 over 84 credits.',
    'Results · released marks',
    ['Why did my Operating Systems quiz drop?', 'How do I ask for a recheck?'],
    ['Reading your released marks'],
  ),
  'what do i need for a cgpa of 9': A(
    'Your CGPA is 8.80 over 84 credits. To reach 9.00 after this semester (21 credits) you’d need an SGPA of about 9.8. An SGPA of 9.0 would take your CGPA to 8.84. Your weakest subjects right now are Operating Systems and Discrete Mathematics.',
    'Results · CGPA what-if',
    ['Set a grade goal', 'Plan my revision for the mid-sems'],
    ['Reading your results', 'Working out the SGPA you need'],
  ),
};

const FACULTY_QUICK: Record<string, RefAnswer> = {
  'what classes do i have today': A(
    'Tuesday 24 Nov: Environmental Psychology (PSY-512, Session 14) at 11:00 in Lab 3B, then Mentorship with your advisee group at 15:00 in Cabin 12. Yesterday’s Environmental Psychology attendance isn’t marked yet.',
    'Timetable · Tue 24 Nov',
    ['Mark attendance', 'Prepare the 11:00 session'],
    ['Reading your timetable'],
  ),
  'which students are below 75%': A(
    '6 students across 3 courses: Aarav Mehta 64.3% and Rohan Iyer 71.4% (PSY-301), Sana Fernandes 66.7% and Vikram Joshi 66.7% (PSY-503), and 2 more within 5 points. 6 check-in notes are drafted and not sent.',
    'Attendance · live, updated 08:02',
    ['Draft notes for PSY-301', 'Open attendance'],
    ['Reading attendance for your courses'],
  ),
  'what do i still need to mark': A(
    'PSY-301 Assignment 1 is overdue for evaluation: KAI has drafted 12 rubric scores for you to review, and the marks are due Fri 27 Nov at 23:59. Quiz 2 · Working memory closes Saturday and is auto-marked.',
    'Assessments · PSY-301',
    ['Review the drafted scores', 'What needs my attention this week?'],
    ['Reading your assessments'],
  ),
  'what is waiting for my approval': A(
    'One leave request: Tanvi Deshpande (PSY-301) for 2 days of duty leave. She’s at 71.4%, so ask for the organisers’ letter before you decide. No class swaps or question papers are waiting on you.',
    'Approvals',
    ['Open the leave request', 'Which students are below 75%?'],
    ['Reading your approvals'],
  ),
};
