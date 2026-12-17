/**
 * SAMPLE. Ask KAI "do things" layer, checked before the canned answers (answers.sample.ts / studentAnswers.sample.ts).
 *
 * - Action preview: one action → "Before I do this: … Confirm / Edit first / Cancel".
 * - Multi-step plan: "Here is my plan. Nothing changes until you confirm: 1… 2… I checked: …" → Confirm → "Done ✓".
 * - Draft reply: shown as an editable "Draft · not sent" text box. Nothing is ever sent from chat.
 * - Guardrails: no deletes from chat, out-of-permission refusals, and "I couldn't find that… so I won't guess".
 * Every confirmed action goes to the KAI activity log (faculty) or the student's own AI use log (type, place, time).
 */
import { courses } from '@/data/courses.sample';
import { studentCourses } from '@/data/student/courses.sample';
import { isStudentPath } from '../studentNav';
import { pageNameFor } from './pageContext';
import { kaiActionsFor } from '../kaiActions';
import { raiseTypeFor } from '../raiseBus';
import { raiseTo } from './handoff';

export type PlanStep = { text: string; tool: string; target?: string };

export type AgentReply =
  | {
      kind: 'plan';
      steps: string[];
      plan: PlanStep[];
      checked: string;
      /** Where to see the result once done */
      after: { label: string; to: string }[];
      logWhere: string;
    }
  | {
      kind: 'preview';
      steps: string[];
      what: string;
      mode: 'navigate' | 'draft';
      to?: string;
      openLabel?: string;
      draft?: { to: string; body: string; reviewTo: string; reviewLabel: string };
      logWhat: string;
      logWhere: string;
    }
  | { kind: 'refuse'; steps: string[]; text: string; source: string }
  | { kind: 'notfound'; steps: string[]; text: string; source: string };

export type AskContext = {
  page: string;
  course?: { id: string; code: string };
  student: boolean;
  /** "Uses only <scope> data." */
  scope: string;
  /** Current route, so hand-offs can come back here */
  path: string;
};

/** Course sub-pages, named as in the reference context chip (“Gradebook · CS301”). */
const COURSE_PAGES: [RegExp, string][] = [
  [/\/(lesson-planning|sessions|plan-course)/, 'Lesson Planning'],
  [/\/(resources|material|create-resource|recording)/, 'Resources'],
  [/\/quiz|\/assessments\/quiz/, 'Quizzes'],
  [/\/assignment|\/evaluate/, 'Assignments'],
  [/\/assessments/, 'Assessments'],
  [/\/(forum|discussion)/, 'Discussion'],
  [/\/participants/, 'Participants'],
  [/\/insights/, 'AI insights'],
  [/\/grades/, 'Gradebook'],
  [/\/report/, 'Course report'],
  [/\/settings/, 'Course settings'],
];

export function askContextFor(pathname: string): AskContext {
  const student = isStudentPath(pathname);
  const sub = /^\/courses\/[^/]+(\/.*)?$/.exec(pathname);
  const page = pathname.startsWith('/question-bank')
    ? 'Question Bank'
    : sub
      ? sub[1]
        ? COURSE_PAGES.find(([re]) => re.test(sub[1]))?.[1] ?? 'Course'
        : 'Course overview'
      : /^\/student\/courses\/[^/]+/.test(pathname)
        ? 'Course'
        : pageNameFor(pathname);
  let course: AskContext['course'];
  if (student) {
    const m = /^\/student\/courses\/([^/?]+)/.exec(pathname);
    const c = m ? studentCourses.find((x) => x.id === m[1]) : undefined;
    if (c) course = { id: c.id, code: c.code };
  } else {
    const m = /^\/(?:courses|students)\/([^/?]+)/.exec(pathname);
    const c = m ? courses.find((x) => x.id === m[1]) : undefined;
    if (c) course = { id: c.id, code: c.code };
    else if (pathname.startsWith('/question-bank')) course = { id: 'psy-301', code: 'PSY-301' };
  }
  const scope = course ? `${course.code}` : student ? 'your own' : 'your courses’';
  return { page, course, student, scope, path: pathname };
}

const ACTION_VERBS = 'extend|move|reschedule|notify|remind|send|post|publish|close|reopen|open|schedule|share|email|tell|message|book|add|set';
const verbStart = /^(please\s+)?(extend|move|reschedule|notify|remind|send|post|publish|close|reopen|schedule|share|email|tell|message)\b/i;
const splitter = new RegExp(`\\s*(?:,?\\s*and then\\s+|;\\s*|,\\s*then\\s+|\\s+then\\s+|,?\\s+and\\s+(?=(?:also\\s+)?(?:${ACTION_VERBS})\\b))`, 'i');

const NUM: Record<string, number> = { a: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 };
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/* PSY-301 sample facts used by the faculty plans */
const QUIZ = { 1: { close: 'Mon 9 Nov', attempts: 8 }, 2: { close: 'Mon 30 Nov', attempts: 0 } } as Record<number, { close: string; attempts: number }>;
const DAY_AFTER: Record<string, string[]> = { 'Mon 30 Nov': ['Tue 1 Dec', 'Wed 2 Dec', 'Thu 3 Dec', 'Fri 4 Dec', 'Sat 5 Dec', 'Sun 6 Dec', 'Mon 7 Dec'] };

function facultyStep(part: string, prev: PlanStep[]): PlanStep | { notFound: string } {
  const p = part.toLowerCase();
  const quiz = /quiz\s*(\d+)/.exec(p);
  if (quiz && !QUIZ[+quiz[1]]) return { notFound: `Quiz ${quiz[1]}` };
  const asg = /assignment\s*(\d+)/.exec(p);
  if (asg && +asg[1] > 2) return { notFound: `Assignment ${asg[1]}` };
  if (/\b(extend|push)\b/.test(p) && quiz) {
    const q = QUIZ[+quiz[1]];
    const n = /(\d+|a|one|two|three|four|five|six|seven)\s+(day|days|week)/.exec(p);
    const days = n ? (n[2] === 'week' ? 7 : /\d/.test(n[1]) ? +n[1] : NUM[n[1]] ?? 2) : 2;
    const to = DAY_AFTER[q.close]?.[Math.min(days, 7) - 1] ?? `${days} days later`;
    return { text: `Move Quiz ${quiz[1]}’s closing time from ${q.close}, 23:59 to ${to}, 23:59`, tool: 'Assessments', target: `Quiz ${quiz[1]} · PSY-301` };
  }
  if (/\b(notify|remind|tell|message|email|send)\b/.test(p)) {
    const div = /division\s*([ab])/.exec(p);
    const who = div ? `Division ${div[1].toUpperCase()} (4 students)` : /below|at.?risk/.test(p) ? 'the 3 students below 75%' : 'all 8 PSY-301 students';
    const ext = prev.find((s) => s.tool === 'Assessments' && /closing time/.test(s.text));
    const msg = ext ? `“${ext.target?.split(' · ')[0]} now closes ${ext.text.split(' to ')[1]}.”` : '“A reminder from Dr. Mallika K about this week in PSY-301.”';
    return { text: `Send a notification to ${who}: ${msg}`, tool: 'Notifications', target: who };
  }
  if (/\b(post|share)\b/.test(p) && /(announce|discussion|forum|thread)/.test(p))
    return { text: cap(part.replace(/^please\s+/i, '')), tool: 'Discussion', target: 'PSY-301 discussion' };
  if (/\bpublish\b/.test(p) && quiz) return { text: `Publish Quiz ${quiz[1]} to students (opens Mon 30 Nov, 09:00)`, tool: 'Assessments', target: `Quiz ${quiz[1]}` };
  if (/\b(move|reschedule)\b/.test(p) && /(session|class|lecture|tutorial)/.test(p))
    return { text: cap(part.replace(/^please\s+/i, '')), tool: 'Timetable', target: 'PSY-301 timetable' };
  if (/\b(close|reopen|open)\b/.test(p) && quiz) return { text: cap(part.replace(/^please\s+/i, '')), tool: 'Assessments', target: `Quiz ${quiz[1]}` };
  return { text: cap(part.replace(/^please\s+/i, '')), tool: 'Course', target: 'PSY-301' };
}

function studentStep(part: string, prev: PlanStep[]): PlanStep {
  const p = part.toLowerCase();
  if (/\bremind\b/.test(p)) {
    const what = cap(part.replace(/^(please\s+)?remind me (to\s+)?/i, '').replace(/\s+(tomorrow|today|tonight)\b.*$/i, ''));
    const when = /today|tonight/.test(p) ? 'today, 19:00' : 'tomorrow, 18:00';
    return { text: `Set a reminder: ${what} · ${when}`, tool: 'Reminders', target: what };
  }
  if (/\bbook\b/.test(p)) return { text: `Hold ${/library|room|discussion/.test(p) ? 'Library discussion room 2' : 'the slot'} · Fri 27 Nov, 16:00–17:00 (you confirm the booking)`, tool: 'Facility booking' };
  if (/(study plan|plan)/.test(p)) {
    const subject = prev.find((x) => x.target)?.target;
    return { text: subject ? `Add “${subject}” to your study plan for tomorrow (30 min)` : cap(part.replace(/^please\s+/i, '')), tool: 'Study plan' };
  }
  return { text: cap(part.replace(/^please\s+/i, '')), tool: 'Your plan' };
}

const DELETE = /\b(delete|remove|erase|drop|wipe|clear out)\b/;
const DELETE_OBJ = /(quiz|assignment|resource|thread|post|session|grade|mark|question|student|course|request|booking|submission|record)/;

/* Hand-offs: work that has its own KAI agent flow opens that flow (pre-filled) instead of being answered in chat */
const handoff = (what: string, to: string, openLabel: string, where: string, steps = ['Finding the right KAI flow for this']): AgentReply => ({
  kind: 'preview',
  steps,
  what,
  mode: 'navigate',
  to,
  openLabel,
  logWhat: `Ask KAI · opened ${openLabel}`,
  logWhere: where,
});
const IN_FLOW = 'It shows what it pulled, then asks you one thing at a time. Nothing is created or sent until you confirm there.';

/** The words after “raise a request…” are worth passing on only when they say what it is about. */
const RAISE = /^(please\s+)?(help me\s+)?(raise|file|log|open|report|submit|apply for|request)\b\s*(a |an |the )?(new )?(request|ticket|complaint|issue|problem)?\s*(about|for|on|that)?\s*/i;
function raiseHandoff(q: string, ctx: AskContext): AgentReply {
  const rest = q.replace(RAISE, '').replace(/[.?!]+$/, '').trim();
  const specific = rest.split(/\s+/).filter((w) => w.length > 1).length >= 2 || /night.?out|fan|wi-?fi|leave|recheck|transcript|noc/i.test(q);
  const type = specific ? undefined : raiseTypeFor(ctx.path) ?? undefined;
  const to = raiseTo(ctx.student, { q: specific ? q : undefined, type, from: ctx.path });
  return handoff(
    `I’ll open Raise a request${specific ? ' with what you wrote' : ''}. I check ${ctx.student ? 'student policies and your records' : 'university policies and your records'} first, and if that doesn’t solve it I ask for the missing details, then show you the request. Nothing is sent until you choose Send.`,
    to,
    'Raise a request',
    ctx.page,
    ['Reading the request types', 'Checking policies I can answer from'],
  );
}

const STUDENT_COURSE: [RegExp, string][] = [
  [/\b(os|operating|deadlock|scheduling|paging)\b/, 'cs-602'],
  [/\b(cn|network|tcp|routing|subnet)/, 'cs-604'],
  [/\b(dbms|database|sql|normal)/, 'cs-603'],
  [/\b(software|se\b|agile|uml)/, 'cs-605'],
  [/\b(discrete|math|graph theory|logic)/, 'ma-601'],
  [/\b(ds|data struct|tree|b-tree|avl|heap|linked list)/, 'cs-601'],
];

/**
 * Faculty follow-up actions from the reference (kai.js ACTS). Each one previews first; the ones that belong to a KAI
 * agent flow hand off to it, pre-filled. Drafts are only drafts.
 */
function facultyAction(q: string, ctx: AskContext): AgentReply | null {
  const cid = ctx.course?.id ?? 'psy-301';
  const code = ctx.course?.code ?? 'PSY-301';
  const nav = (what: string, to: string, openLabel: string): AgentReply => ({ kind: 'preview', steps: ['Checking you can open this for ' + code], what, mode: 'navigate', to, openLabel, logWhat: `Ask KAI · opened ${openLabel}`, logWhere: code });
  if (/^plan (the next unit|the course) with kai$/i.test(q)) return nav(`Open Plan Course with KAI for ${code}. Nothing changes until you save or apply.`, `/courses/${cid}/plan-course`, 'Plan Course with KAI');
  if (/^create an assignment with kai$/i.test(q)) return nav(`Open Create Assignment with KAI for ${code}.`, `/courses/${cid}/assignment?kai=assignment`, 'Create assignment with KAI');
  if (/^(create notes for the next session|prepare the next session)$/i.test(q))
    return nav(`Open Prepare Session with KAI for the next session in ${code}.`, `/courses/${cid}/create-resource${cid === 'psy-301' ? '?session=15' : ''}`, 'Prepare Session with KAI');
  if (/^open (assignment 1 )?grading( for assignment 1)?$/i.test(q)) return nav(`Open the Assignment 1 submissions in ${code}.`, '/courses/psy-301/assessments/a1/evaluate', 'Assignment 1 · Evaluate');
  if (/^(draft|create|make) (a )?(practice (quiz|set)|catch-?up quiz|revision set)/i.test(q) || /^draft a practice quiz on /i.test(q)) {
    const topic = /\bon (.+)$/i.exec(q)?.[1];
    return nav(
      `Open Create Quiz with KAI for ${code}, prefilled for this topic. Questions come from the approved question bank first; nothing is published until you approve and publish.`,
      `/courses/${cid}/quiz?kai=quiz${topic ? `&topic=${encodeURIComponent(topic)}` : ''}`,
      'Create quiz with KAI',
    );
  }
  if (/^(show students below \d+%|open ai insights)$/i.test(q)) return nav(`Open AI insights for ${code} with the students who need attention.`, `/courses/${cid}/insights`, 'AI insights');
  if (/^draft a check-in message$/i.test(q))
    return {
      kind: 'preview',
      steps: ['Reading attendance and AI insights', 'Drafting in your voice'],
      what: 'Draft the message for you to edit. Nothing is sent.',
      mode: 'draft',
      draft: {
        to: 'Aarav Mehta · PSY-301',
        body: 'Hi Aarav, I noticed your attendance in Cognitive Psychology is at 64.3% and you haven’t attempted Quiz 2 yet. Could we meet for 10 minutes after Wednesday’s class? Session 14 is recorded if you need to catch up.',
        reviewTo: '/students/psy-301/message',
        reviewLabel: 'Open messages',
      },
      logWhat: 'Ask KAI · drafted a check-in message (not sent)',
      logWhere: code,
    };
  return null;
}

export function agentReplyFor(question: string, ctx: AskContext): AgentReply | null {
  const q = question.trim();
  const l = q.toLowerCase().replace(/[’']/g, "'");
  const where = ctx.course?.code ?? (ctx.student ? 'your courses' : 'PSY-301');

  /* Guardrail 1: KAI never deletes from chat */
  if (DELETE.test(l) && DELETE_OBJ.test(l))
    return {
      kind: 'refuse',
      steps: ['Checking what KAI may do from chat'],
      text: ctx.student
        ? 'I won’t delete anything from chat. Deleting can remove your work, so it stays a manual step: open the item, choose ⋯ → Delete, and Vedhra asks you to confirm. Nothing was changed.'
        : 'I won’t delete anything from chat. Deleting can remove student work and released marks, so it stays a manual step: open the item, choose ⋯ → Delete, and Vedhra asks you to confirm. Nothing was changed.',
      source: `Your role: ${ctx.student ? 'Student' : 'Faculty'} · destructive actions are not run by KAI`,
    };

  /* Guardrail 2: outside what this person may see or change */
  if (ctx.student) {
    if (/answer key|other students?'?s? (marks|grades|scores)|marks of|grade of .* (student|classmate)|unreleased|change my (marks?|grades?)/.test(l))
      return { kind: 'refuse', steps: ['Checking your permissions'], text: 'I can’t share that. You can only see your own released marks and feedback.', source: 'Your role: Student' };
    if (/(change|increase|raise|edit|fix|update) (my )?(marks?|grades?|score|attendance|cgpa)|mark me (as )?present|submit (my|the) (assignment|quiz|report)( for me)?/.test(l))
      return {
        kind: 'refuse',
        steps: ['Checking your permissions'],
        text: 'I can’t do that. Marks and attendance change only through your lecturer or a recheck request, and you submit your own work. Nothing was run.',
        source: 'Your role: Student',
      };
  } else if (
    /(change|edit|increase|raise|lower|update|override) .*(marks?|grades?|scores?)\b/.test(l) ||
    /release all marks|password|delete all/.test(l) ||
    (/\b(psy-410|other faculty|another faculty|another teacher|dr\.? (?!mallika)\w+'s)\b/.test(l) && new RegExp(`\\b(${ACTION_VERBS}|change|edit)\\b`).test(l))
  )
    return {
      kind: 'refuse',
      steps: ['Checking your permissions'],
      text: 'I can’t do that. It’s outside what you’re permitted to see or change, so nothing was run.',
      source: 'Your role: Faculty',
    };

  /* Not found: never guess */
  if (!ctx.student) {
    const qz = /quiz\s*(\d+)/.exec(l);
    if (qz && !QUIZ[+qz[1]])
      return {
        kind: 'notfound',
        steps: ['Looking for that quiz in PSY-301'],
        text: `I couldn’t find Quiz ${qz[1]} in PSY-301, so I won’t guess. PSY-301 has Quiz 1, Quiz 2 and a practice quiz.`,
        source: 'PSY-301 · Assessments',
      };
    const as = /assignment\s*(\d+)/.exec(l);
    if (as && +as[1] > 2)
      return {
        kind: 'notfound',
        steps: ['Looking for that assignment in PSY-301'],
        text: `I couldn’t find Assignment ${as[1]} in PSY-301, so I won’t guess. PSY-301 has Assignment 1 and Assignment 2.`,
        source: 'PSY-301 · Assessments',
      };
  } else {
    const qz = /quiz\s*(\d+)/.exec(l);
    if (qz && +qz[1] > 4)
      return {
        kind: 'notfound',
        steps: ['Looking through your courses'],
        text: `I couldn’t find Quiz ${qz[1]} in ${where}, so I won’t guess. Ask your lecturer if it has been announced somewhere else.`,
        source: `${ctx.course ? ctx.course.code : 'Your courses'} · published material`,
      };
  }

  /* Draft a reply: preview, then an editable draft that is never sent from chat */
  if (/^(please\s+)?draft (a |an )?(reply|response)/.test(l) || (!ctx.student && /^(please\s+)?draft (a |an )?announcement/.test(l)))
    return ctx.student
      ? null
      : {
          kind: 'preview',
          steps: ['Finding the oldest unanswered thread in PSY-301', 'Reading the 9 replies'],
          what: /announcement/.test(l)
            ? 'Draft the announcement for you to edit. Nothing is posted.'
            : 'Draft the message for you to edit. Nothing is sent. It replies to the oldest unanswered thread, “Baddeley’s model: is the episodic buffer part of WM?” (Kavya Raman, 9 replies).',
          mode: 'draft',
          draft: {
            to: /announcement/.test(l) ? 'PSY-301 · all 8 students' : 'Discussion · Baddeley’s model thread',
            body: /announcement/.test(l)
              ? 'Hello everyone, a quick note for this week: Wednesday is the working memory recap, and Quiz 2 opens Monday at 09:00. Bring one question about the episodic buffer to class. Dr. Mallika K'
              : 'Thanks, everyone. Summary of where we are: the episodic buffer was added to the model in 2000 and links the subsystems with long-term memory. It does not replace the central executive. On capacity: yes, it is limited to about four chunks. We will look at this in Wednesday’s recap.',
            reviewTo: '/courses/psy-301/forum',
            reviewLabel: 'Open discussion',
          },
          logWhat: /announcement/.test(l) ? 'Ask KAI · drafted an announcement (not posted)' : 'Ask KAI · drafted a discussion reply (not posted)',
          logWhere: 'PSY-301',
        };
  if (ctx.student && /^(please\s+)?draft (a |an )?(message|email|note|reply)/.test(l))
    return {
      kind: 'preview',
      steps: ['Checking who teaches the course', 'Drafting in your voice'],
      what: 'I’ll draft a short, polite message for you to edit. Nothing is sent: you send it yourself from Faculty or Support.',
      mode: 'draft',
      draft: {
        to: /os|operating/.test(l) ? 'Dr. Kavitha S · Operating Systems' : 'Your lecturer',
        body: 'Hello Ma’am, I missed Monday’s class because of the debate final. Could you tell me where I can find the notes for that session? I will catch up before Friday. Thank you, Arjun',
        reviewTo: '/student/faculty',
        reviewLabel: 'Open Faculty',
      },
      logWhat: 'Draft',
      logWhere: 'Message draft',
    };

  /* Reference follow-up actions (ACTS): “Before I do this: …” then Confirm / Edit first / Cancel */
  if (!ctx.student) {
    const act = facultyAction(q, ctx);
    if (act) return act;
  }

  /* Open a KAI workflow: preview, then go there */
  if (!ctx.student) {
    const nav: [RegExp, string, string, string][] = [
      [/open (the )?grading|grade assignment\s*1|evaluate assignment\s*1/, 'I’ll open Evaluate for Assignment 1 in PSY-301 (8 submissions). Nothing is released until you confirm marks there.', '/courses/psy-301/assessments/a1/evaluate', 'Assignment 1 · Evaluate'],
      [/plan (the )?(course|next unit|remaining units)/, 'I’ll open Plan Course with KAI for PSY-301. Nothing changes in the plan until you save or apply it.', '/courses/psy-301/plan-course', 'Plan Course with KAI'],
      [/(create|make|draft) (a )?(practice )?quiz on/, 'I’ll open the PSY-301 practice quiz, prefilled for that topic. Approved bank questions first; nothing is published until you approve and publish.', '/courses/psy-301/assessments/quiz/q3', 'Practice quiz'],
      [/(generate|write|make) .*questions|add .*to the question bank/, 'I’ll open Generate with KAI in the Question bank for PSY-301. Drafts are checked for near-duplicates and nothing enters the bank until you add it.', '/question-bank?kai=generate', 'Question bank'],
    ];
    const hit = nav.find(([re]) => re.test(l));
    if (hit)
      return { kind: 'preview', steps: ['Checking you can open this for PSY-301'], what: hit[1], mode: 'navigate', to: hit[2], openLabel: hit[3], logWhat: `Ask KAI · opened ${hit[3]}`, logWhere: 'PSY-301' };

    const cid = ctx.course?.id ?? 'psy-301';
    const code = ctx.course?.code ?? 'PSY-301';
    if (/prepare (the |my |a |next |this |tomorrow'?s |wednesday'?s )*(session|class|lecture)\b|(create|make|build|generate) (the |some |a |my )?(slides|lecture notes|notes|narrated video|video|handout|resource)s?\b/.test(l))
      return handoff(
        `I’ll open Prepare Session with KAI for ${code}${cid === 'psy-301' ? ', session 15 (Wed 25 Nov, working memory recap)' : ''}. ${IN_FLOW}`,
        `/courses/${cid}/create-resource${cid === 'psy-301' ? '?session=15' : ''}`,
        'Prepare Session with KAI',
        code,
        ['Reading the session plan and your files'],
      );
    if (/(create|generate|build|set|make|draft) (a |an |the )?(new )?(graded )?quiz\b/.test(l))
      return handoff(`I’ll open Create quiz with KAI for ${code}. You pick lessons, question types and difficulty; approved bank questions come first. ${IN_FLOW}`, `/courses/${cid}/quiz?kai=quiz`, 'Create quiz with KAI', code);
    if (/(create|draft|make|set|write|build) (a |an |the )?(new )?assignment\b/.test(l))
      return handoff(`I’ll open Create assignment with KAI for ${code}: brief, outcomes and marking rubric. ${IN_FLOW}`, `/courses/${cid}/assignment?kai=assignment`, 'Create assignment with KAI', code);
    if (/(create|make|build|generate|draft|plan) (the |an |a )?(end.?sem(ester)? )?exam (timetable|schedule)|schedule (the )?(end.?sem(ester)? )?exams/.test(l))
      return handoff(`I’ll open Create timetable with KAI for the end-semester exams. It asks what to schedule and which rules to follow, and checks every rule for conflicts before any draft. Nothing is published until you confirm.`, '/exams/timetable/new', 'Create timetable with KAI', 'Exams');
    if (/(build|create|draft|make|set) (a |an |the )?(end.?sem(ester)? |internal )?(exam )?(question )?paper\b/.test(l)) {
      const internal = /internal/.test(l);
      return handoff(`I’ll open the ${internal ? 'internal exam' : 'end-semester'} paper builder. KAI drafts sections and marks against your blueprint; nothing is submitted until you confirm.`, '/exams/papers?kai=paper', internal ? 'Draft an internal paper with KAI' : 'Build a question paper with KAI', 'Question papers');
    }
    if (RAISE.test(l) && /^(please\s+)?(help me\s+)?(raise|file|log|report|apply for|open (a |an )?(new )?(request|ticket))/.test(l)) return raiseHandoff(q, ctx);
  } else {
    const course = STUDENT_COURSE.find(([re]) => re.test(l))?.[1] ?? ctx.course?.id ?? 'cs-601';
    const name = studentCourses.find((c) => c.id === course);
    const label = name ? name.title : course.toUpperCase();
    if (/^(please\s+)?(quiz me|(make|create|give me|generate|build) (me )?(a |some )?(practice )?(quiz|questions))\b.*\b(on|about|for|in)\b/.test(l))
      return handoff(`I’ll open Practice quiz with KAI for ${label}. It asks which units, how hard and how you want feedback, using only your lecturer’s material. Practice only: it never counts towards marks.`, `/student/courses/${course}?kai=quiz`, 'Practice quiz with KAI', label);
    if (/flash ?cards/.test(l) && /\b(on|about|for|in)\b/.test(l))
      return handoff(`I’ll open Flashcards with KAI for ${label}, built from your lecturer’s published material. ${IN_FLOW}`, `/student/courses/${course}?kai=cards`, 'Flashcards with KAI', label);
    if (/^(summari[sz]e|make (me )?a (one.?page )?summary of) (unit|chapter|module|lecture)/.test(l))
      return handoff(`I’ll open One-page summary with KAI for ${label}, with page sources from your material. ${IN_FLOW}`, `/student/courses/${course}?kai=summary`, 'One-page summary with KAI', label);
    if (/(make|create|give me|generate|build) (me )?(a )?practice (paper|exam|test)/.test(l)) {
      const to = kaiActionsFor(`/student/courses/${course}`).find((a) => a.id === 'paper')?.to ?? '/student/exams?view=prepare&kai=paper';
      return handoff(`I’ll open Practice paper with KAI for ${label}: same format and timing as the real paper. I can’t see the question paper, and I won’t guess what’s on it.`, to, 'Practice paper with KAI', label);
    }
    if (/tailor (my )?(r[ée]sum[ée]|cv)|(r[ée]sum[ée]|cv) (for|to) (a|the|this) (job|role|internship|company)/.test(l))
      return handoff('I’ll open Tailor my résumé. Paste the job description there; KAI shows what to add or change, only from your verified record. It never invents facts or numbers.', '/student/career?kai=tailor', 'Tailor my résumé', 'Career Prep');
    if (/^(please\s+)?(help me\s+)?(raise|file|log|report|apply for|request a (recheck|transcript|noc))\b|night.?out|\b(fan|light|tap|wi-?fi|ac)\b.*\b(broken|not working|noisy|leak|leaking|down|slow)\b|\breport it\b/.test(l)) return raiseHandoff(q, ctx);
  }

  /* Plans: one or more actions that change something */
  if (ctx.student ? /^(please\s+)?(remind|book|schedule|add)\b/.test(l) : verbStart.test(l)) {
    const parts = q.split(splitter).map((x) => x.trim()).filter(Boolean);
    if (ctx.student) {
      const plan: PlanStep[] = [];
      parts.forEach((x) => plan.push(studentStep(x, plan)));
      return {
        kind: 'plan',
        steps: ['Reading your timetable and study plan', 'Checking what you can change'],
        plan,
        checked: 'I checked: these only change your own reminders, plan and bookings. Nothing is shared with anyone, and a booking holds until you confirm it.',
        after: [{ label: 'See my AI use log', to: '/student/settings/kai' }],
        logWhere: ctx.page,
      };
    }
    const plan: PlanStep[] = [];
    for (const part of parts) {
      const s = facultyStep(part, plan);
      if ('notFound' in s)
        return { kind: 'notfound', steps: ['Looking for that in PSY-301'], text: `I couldn’t find ${s.notFound} in PSY-301, so I won’t guess. Nothing was changed.`, source: 'PSY-301 · Assessments' };
      plan.push(s);
    }
    const touchesQuiz = plan.some((s) => s.tool === 'Assessments');
    const notifies = plan.some((s) => s.tool === 'Notifications' || s.tool === 'Discussion');
    return {
      kind: 'plan',
      steps: ['Reading PSY-301 assessments and divisions', 'Checking your permissions for each step'],
      plan,
      checked: `I checked: you have permission for each step in PSY-301 (you teach it).${touchesQuiz ? ' Quiz 2 has no attempts yet, so no student’s work is affected.' : ''}${notifies ? ' Students hear about it only after you confirm.' : ''}`,
      after: [
        ...(touchesQuiz ? [{ label: 'Open Quiz 2', to: '/courses/psy-301/assessments/quiz/q2' }] : []),
        { label: 'Open KAI activity log', to: '/settings/kai?tab=log' },
      ],
      logWhere: 'PSY-301',
    };
  }
  return null;
}
