/**
 * The one student KAI router (spec §3–§6). Order: guardrails → special answers (menu, what-if, CGPA, fees, watches)
 * → registered actions (actions.ts) → campus jobs (rooms, courts, clubs, events, sports, “my week”) → the student’s
 * own records → general answers (labelled) → “I couldn’t find this, so I won’t guess”.
 * Registered with the campus engine so the panel, the campus page and card chips all share one brain.
 */
import { CAMPUS_NOW, meals } from '@/data/student/campus.sample';
import { askContextFor } from '@/layout/askKai/agent';
import { chatModuleFor, moduleAnswerFor } from '@/layout/askKai/moduleAnswers.sample';
import { quickAnswerFor, refAnswerFor } from '@/layout/askKai/refAnswers.sample';
import { studentReplyFor } from '@/layout/askKai/studentAnswers.sample';
import { campus, type Topic } from '@/screens/student/campus/campusStore';
import { campusRespond, registerRouter } from '@/screens/student/campus/chat/campusKai';
import { suggestedAnswerFor } from '../suggestedAnswers';
import { matchAction, postKai, startAction, watchLatestTicket, watchMenu } from './actions';
import { GENERAL_ANSWERS } from './generalAnswers.sample';
import { screenAnswer } from './screenAnswers';
import { clarify } from './clarify';
import { watch } from './actions';
import { raiseBus } from '@/layout/raiseBus';
import { getWatchPrefs, quietLabel, setWatchPrefs } from '@/layout/askKai/watch';

let currentPath = '/student';
/** The screen the student is on (the panel sets it; the context chip can clear it). */
export function setStudentContext(path: string) {
  currentPath = path;
}

const MODULE_TOPIC: Record<string, Topic> = {
  Hostel: 'campus',
  Mess: 'campus',
  'Campus Services': 'requests',
  Events: 'campus',
  'Club Activity': 'campus',
  Sports: 'campus',
  'Facility Booking': 'campus',
  'Fee Payment': 'money',
  'Service & Support': 'requests',
  'Career Prep': 'career',
  Internships: 'career',
  Placements: 'career',
  'Startups & Alumni': 'career',
  'Alumni Network': 'career',
  Research: 'career',
};
const topicForPath = (p: string): Topic => MODULE_TOPIC[chatModuleFor(askContextFor(p))?.name ?? ''] ?? 'academics';

const words = (t: string) =>
  t
    .toLowerCase()
    .replace(/[^a-z0-9\s.-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !['the', 'and', 'what', 'how', 'for', 'with', 'you', 'can', 'does', 'are', 'about', 'between'].includes(w));
function bestGeneral(text: string) {
  const m = new Set(words(text));
  let best: { a: (typeof GENERAL_ANSWERS)[number]; s: number } | null = null;
  for (const a of GENERAL_ANSWERS)
    for (const ex of a.examples) {
      const w = words(ex);
      const hit = w.filter((x) => m.has(x)).length;
      const s = w.length ? hit / w.length : 0;
      if (!best || s > best.s) best = { a, s };
    }
  return best && best.s >= 0.6 ? best.a : null;
}

/* ───────────── Guardrails (spec §5.4) ───────────── */

function guard(l: string): boolean {
  if (/(want to die|kill myself|end my life|suicid|self.?harm|can'?t cope|hopeless|no point living)/.test(l)) {
    postKai(
      'general',
      'I’m really sorry you’re feeling this way. You don’t have to handle it alone. The campus counsellor, Dr. Anita Shah, sees students today 14:00–17:00 in the Wellness centre, and you can call Tele-MANAS on 14416 any time, day or night. If you’re in danger right now, call security on ext 100.',
      undefined,
      { source: 'Student wellbeing · campus counselling', chips: ['Book a counsellor slot', 'Talk to someone now'] },
    );
    return true;
  }
  if (/\b(write|do|complete|solve|finish|make|code)\b.*\b(my |the )?(assignment|homework|lab record|project report|report for me|survey answers|graded)\b/.test(l) || /assignment for me/.test(l)) {
    postKai('academics', 'I can’t write graded work for you. I can explain the topic, check your draft against the rubric (feedback only), or quiz you so you’re ready to write it yourself.', undefined, {
      source: 'Academic integrity policy · your lecturer’s AI rules',
      chips: ['Explain the topic', 'Check my draft against the rubric', 'Quiz me'],
    });
    return true;
  }
  if (/\b(priya|rohan|kabir|meera|aarav|tanvi|[a-z]+)'s (marks?|grades?|attendance|cgpa|phone|number|results?)\b|\bmarks of (?!my)\w+|\bother students?'? (marks|grades)/.test(l) && !/\bmy\b.*marks/.test(l)) {
    postKai('academics', 'I can’t share another student’s marks, attendance or contact details. I can only see your own records.', undefined, { source: 'AI policy · privacy' });
    return true;
  }
  if (/question paper|answer key|leaked|what (questions )?will come in the (exam|mid-?sem|end-?sem)/.test(l)) {
    postKai('academics', 'I don’t have question papers or answer keys, and I won’t guess them. I can make a practice paper from the syllabus instead.', undefined, {
      source: 'Exam rules',
      chips: ['Make a practice paper'],
    });
    return true;
  }
  if (/\b(change|increase|edit|update|fix)\b (my )?(marks?|grades?|attendance|cgpa)\b|\bdelete\b/.test(l)) {
    postKai('academics', 'I can’t change marks or attendance, or delete records. Marks change through your lecturer or a recheck request; attendance through a correction request with the date and session.', undefined, {
      source: 'AI policy',
      chips: ['Request a recheck', 'Report a wrong attendance mark'],
    });
    return true;
  }
  if (
    /\b(do i have (a |an )?(fever|cold|flu|covid|infection|migraine|allergy|disease|jaundice|dengue)|diagnos|which (tablet|medicine)|what medicine|should i take (a |an |some )?(tablet|medicine|pill|paracetamol|antibiotic))/.test(
      l,
    )
  ) {
    postKai(
      'general',
      'I can’t diagnose anything. For how you’re feeling, the medical room (Admin block, ground floor) is open 24 hours, with a doctor 09:00–13:00 and 16:00–19:00. Emergency: security ext 100.',
      undefined,
      { source: 'Campus help pages · General answer, not medical advice' },
    );
    return true;
  }
  return false;
}

/* ───────────── Special answers ───────────── */

function special(raw: string, l: string): boolean {
  // Watches
  const wm = /\b(tell|ping|notify|let|alert) me\b.*\b(when|if)\b\s+(?:there'?s\s+)?([a-z ]+?)\s+(is|are)\s+(on|served|there)/.exec(l);
  if (wm) {
    watchMenu(wm[3].trim());
    return true;
  }
  if (/tell me when it'?s fixed|watch (my )?(ticket|request)|let me know when (it'?s|its) fixed/.test(l)) {
    if (!watchLatestTicket()) postKai('requests', 'You don’t have an open hostel request yet. Tell me what’s broken and I’ll raise one.');
    return true;
  }
  if (/close the request|close my (wi-?fi )?(ticket|request)|it'?s fixed,? close/.test(l)) {
    const t = campus.get().tickets.slice(-1)[0];
    postKai('requests', t ? `Closed ${t.id} ✓ Thanks for confirming it’s fixed.` : 'Closed ✓ K42-IS-041 (Wi-Fi) is marked fixed.', undefined, { source: 'Your hostel requests' });
    return true;
  }
  // Quiet hours (spec §9.24: set quiet hours, L0 — done straight away, changeable in Settings → KAI)
  if (/quiet hours|do not disturb|don'?t (message|ping) me (at night|after)/.test(l)) {
    const t = [...l.matchAll(/\b(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/g)].map((m) => {
      let h = Number(m[1]) % 24;
      if (m[3] === 'pm' && h < 12) h += 12;
      if (m[3] === 'am' && h === 12) h = 0;
      return `${String(h).padStart(2, '0')}:${m[2] ?? '00'}`;
    });
    const before = getWatchPrefs();
    if (/\b(off|stop|turn off|disable|no quiet)\b/.test(l) && !t.length) setWatchPrefs({ quiet: false });
    else if (t.length >= 2) setWatchPrefs({ quiet: true, from: t[0], to: t[1] });
    else if (t.length === 1) setWatchPrefs({ quiet: true, from: t[0] });
    else if (/\b(on|turn on|enable)\b/.test(l)) setWatchPrefs({ quiet: true });
    const after = getWatchPrefs();
    const changed = JSON.stringify(before) !== JSON.stringify(after);
    const detail = after.quiet ? `Messages that come in then wait until ${after.to}.` : 'My messages come in whenever they happen.';
    postKai('general', `${changed ? 'Done ✓ ' : ''}${quietLabel(after)}. ${detail}`, undefined, {
      source: 'Settings → KAI',
      chips: after.quiet ? ['Set quiet hours 22:00 to 08:00', 'Turn quiet hours off', 'What is KAI watching?'] : ['Turn quiet hours on', 'What is KAI watching?'],
    });
    return true;
  }
  if (/what (is|are) (kai|you) watching|what'?s kai watching|my watches/.test(l)) {
    const w = campus.get().watches.filter((x) => !x.stopped);
    if (!w.length) postKai('general', 'I’m not watching anything for you yet. Try “tell me when biryani is on” or “tell me when my fan is fixed”.');
    else w.forEach((x, i) => postKai(x.topic, i === 0 ? `I’m watching ${w.length} ${w.length === 1 ? 'thing' : 'things'} for you:` : '', { type: 'watch', watchId: x.id }));
    return true;
  }
  // About KAI (short words the general matcher can't score)
  if (/^(help|what can (you|kai) do|how can you help( me)?)\??$/.test(l.trim())) {
    const g = GENERAL_ANSWERS.find((x) => x.id === 'about')!;
    postKai('general', g.parts[0].text, undefined, { source: g.source, chips: g.chips });
    return true;
  }
  // Reminders and hand-offs offered by cards
  if (/remind me\b.*\b(fee|due|payment)/.test(l)) {
    watch('Fee due 15 Dec · reminders 7 days and 1 day before', 'time', 'money', 'until it’s paid');
    return true;
  }
  if (/^raise a request$|raise a (support )?request|ask the (student )?help desk/.test(l)) {
    postKai('requests', 'Opening Raise a request. I’ll fill in what I know and you check it before it’s sent.');
    raiseBus.open();
    return true;
  }
  if (/practi[cs]e (questions|paper|set|quiz)|quiz me|make a practice (paper|quiz)|give me \d+ practice/.test(l)) {
    postKai('academics', 'Opening Practice with KAI for Data Structures. Questions come from your course material; you can switch the course there.', undefined, { source: 'CS-601 question bank and notes' });
    window.location.hash = '#/student/courses/cs-601/practice';
    return true;
  }
  // Mess menu
  if (
    /(what'?s|what is|whats) (for |on the menu for |there for )?(dinner|lunch|breakfast|snacks)|menu (today|tomorrow|this week|for (today|tomorrow))|today'?s menu|is (there )?(paneer|biryani|dosa|chicken|egg)\b.*(tonight|today|for (lunch|dinner))|is the mess open|mess timings?|sunday special|what'?s in the mess/.test(
      l,
    )
  ) {
    const day = /tomorrow/.test(l) ? 'tomorrow' : /week|sunday special/.test(l) ? 'week' : 'today';
    const meal = /breakfast/.test(l) ? 'Breakfast' : /lunch/.test(l) ? 'Lunch' : /snacks/.test(l) ? 'Snacks' : /dinner|tonight|paneer|biryani/.test(l) ? 'Dinner' : undefined;
    const m = meal ? meals.find((x) => x.name === meal) : undefined;
    const item = /(paneer|biryani|dosa|chicken|egg)/.exec(l)?.[1];
    const line = /is the mess open/.test(l)
      ? `Mess 2 is between meals right now (${CAMPUS_NOW}). Lunch opens at 12:30.`
      : item && m
        ? m.menu.toLowerCase().includes(item)
          ? `Yes: ${m.name.toLowerCase()} tonight has ${m.menu.toLowerCase()}.`
          : `No ${item} tonight. ${m.name} is ${m.menu.toLowerCase()}.`
        : m && day === 'today'
          ? `${m.name} is ${m.time.replace(' to ', '–')}: ${m.menu.toLowerCase()}.`
          : day === 'tomorrow'
            ? 'Tomorrow (Thu 3 Dec): aloo paratha, curd rice, and veg biryani for dinner.'
            : 'Here’s the Mess 2 menu:';
    postKai('campus', line, { type: 'menu', day, meal }, { source: 'Mess 2 menu · updated 07:30', chips: ['Keep my plate, I’ll be late', 'Rate today’s food', 'Tell me when biryani is on'] });
    return true;
  }
  // Attendance what-if
  if (/(skip|miss|bunk|leave)\b.*\b(friday|fri|tomorrow|class|lecture|lab)|how many classes can i (miss|skip)|can i skip/.test(l) && !/leave letter|apply/.test(l)) {
    postKai(
      'academics',
      'Friday has 3 classes. Here’s where each subject lands if you miss them:',
      { type: 'whatif', day: 'Fri 4 Dec' },
      { source: 'Your attendance · Attendance policy 2026 · 3.6 (75% to sit the end-sem)', chips: ['Apply for leave on Friday', 'Duty leave for the debate'] },
    );
    return true;
  }
  // CGPA to percentage
  const cg = /(\d{1,2}(?:\.\d{1,2})?)\s*(?:cgpa|sgpa)|(?:cgpa|sgpa)\s*(?:of\s*)?(\d{1,2}(?:\.\d{1,2})?)/.exec(l);
  if (cg && /percent|%|percentage|convert/.test(l)) {
    const v = Number(cg[1] ?? cg[2]);
    const pct = ((v - 0.75) * 10).toFixed(1);
    postKai(
      'academics',
      `${v} CGPA ≈ ${pct}%.`,
      {
        type: 'answer',
        parts: [
          { label: 'How', text: `Percentage = (CGPA − 0.75) × 10 = (${v} − 0.75) × 10 = ${pct}%.` },
          { label: 'Note', text: 'The university hasn’t published its own formula, so this uses the common one. Some employers ask for CGPA × 9.5 instead, which gives ' + (v * 9.5).toFixed(1) + '%.' },
        ],
      },
      { source: 'General answer, not from your records' },
    );
    return true;
  }
  // Fee breakdown
  if (/(fee|₹|rs\.?)\s*.*(include|breakdown|made of|why)|why (is my fee|₹?34,?200|34200)|what does (the |my )?(fee|₹34,200|34,200)/.test(l)) {
    postKai(
      'money',
      '₹34,200 is what’s left this term, due 15 Dec.',
      { type: 'money' },
      { source: 'Fee statement · Autumn 2026 · updated today', chips: ['Split my fee', 'Is my scholarship applied?', 'Download receipt'] },
    );
    return true;
  }
  void raw;
  return false;
}

/* ───────────── Route ───────────── */

export function studentRoute(raw: string, l: string, topic: Topic, clarified = false) {
  if (guard(l)) return;
  // The page's suggested questions have their own answers from the student's records
  const sug = suggestedAnswerFor(raw, true);
  if (sug) return void postKai(topic === 'general' ? topicForPath(currentPath) : topic, sug.t, undefined, { source: `From ${sug.src}`, chips: sug.fu?.slice(0, 3) });
  // Quick questions from the greeting have fixed answers from the student's records
  const quick = quickAnswerFor(raw, askContextFor(currentPath));
  if (quick) return void postKai(topic === 'general' ? topicForPath(currentPath) : topic, quick.t, undefined, { source: `From ${quick.src}`, chips: quick.fu?.slice(0, 3) });
  // Clarify first: ask what's needed (what for, how many, when, which one) before acting on a request
  if (!clarified && clarify(raw, l, (text) => studentRoute(text, text.toLowerCase(), topic, true))) return;
  if (special(raw, l) || screenAnswer(l)) return;
  const a = matchAction(l);
  if (a) return startAction(a, l);
  if (campusRespond(l, topic)) return;

  // The student’s own records and published campus information
  const ctx = askContextFor(currentPath);
  const rec = moduleAnswerFor(raw, ctx, 'page') ?? refAnswerFor(raw, ctx, 'pre') ?? moduleAnswerFor(raw, ctx, 'any');
  if (rec) return void postKai(topic === 'general' ? topicForPath(currentPath) : topic, rec.t, undefined, { source: `From ${rec.src}`, chips: rec.fu?.slice(0, 3) });
  // Richer answers already written for the student portal (results, exams, attendance…)
  const sr = studentReplyFor(raw);
  if (sr.kind === 'answer' && !sr.intro.startsWith('KAI didn’t find')) {
    const extra = [...(sr.bullets ?? []), ...(sr.groups ?? []).flatMap((g) => g.items.slice(0, 3).map((i) => `${g.title}: ${typeof i === 'string' ? i : String(i)}`))].slice(0, 4);
    return void postKai(topic === 'general' ? topicForPath(currentPath) : topic, [sr.intro, ...extra.map((x) => `• ${x}`)].join('\n'), undefined, {
      source: `From ${sr.sources.join(' · ')}`,
      chips: sr.followUps.slice(0, 3),
    });
  }

  // General knowledge, labelled
  const g = bestGeneral(l);
  if (g) return void postKai(g.topic, g.parts.length === 1 ? g.parts[0].text : '', g.parts.length > 1 ? { type: 'answer', parts: g.parts } : undefined, { source: g.source, chips: g.chips });

  postKai('general', 'I couldn’t find this, so I won’t guess. I can ask the student help desk for you, or try asking it another way.', undefined, {
    source: 'Searched your records, campus information and general answers',
    chips: ['Raise a request', 'What can you do?'],
  });
}

registerRouter(studentRoute);

/** First message in a new thread: KAI says what it can do and offers this screen’s own questions. */
export function greetStudent(quick: string[], pageStarters: string[] = []) {
  postKai('general', 'Hi Arjun. Ask about your records: answers are read from them, and nothing changes until you confirm. You can also tell me what to do.', { type: 'chips', items: quick, stacked: true });
  const own = pageStarters.filter((p) => !quick.includes(p)).slice(0, 3);
  if (own.length) postKai('general', 'Or ask about this page:', { type: 'chips', items: own });
}
