import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, IconButton } from '@/components/primitives';
import { Input, Toast } from '@/components/controls';
import {
  AgentLoader,
  AgentResult,
  AgentStats,
  AgentThread,
  AgentWorkspace,
  AnswerChips,
  KaiBullets,
  KaiMsg,
  KaiThinking,
  MeMsg,
  useKaiPace,
  type AgentOption,
} from '@/components/kai/AgentWorkspace';
import { Chip, cx, DraftsMenu, guideStyles as gs, LeaveModal } from '@/components/kai/guide/GuidePieces';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKaiLauncher } from '@/layout/KaiContext';
import { otherPlanCourses, planContent, planCourse, planReasons, planWeeks, regenerateIdeas, unitLabel, type PlanContent, type PlanWeek } from '@/data/plan.sample';
import s from './TeachingPlan.module.css';

/* ════════════ Questions ════════════ */

type QId = 'course' | 'weeks' | 'slots' | 'holidays' | 'revision' | 'quizzes';
type Q = { id: QId; label: string; ask: string; multi?: boolean; options: AgentOption[]; suggest: string[] };
type Answers = Partial<Record<QId, string[]>>;

const QUESTIONS: Q[] = [
  {
    id: 'course',
    label: 'Course',
    ask: 'Which course should I plan? I picked the one whose syllabus is ready and has no plan yet.',
    options: [
      { value: planCourse.id, label: `${planCourse.code} · ${planCourse.title}`, hint: '12 units · syllabus ready · no plan yet' },
      ...otherPlanCourses.map((c) => ({ value: c.id, label: c.label, hint: c.state === 'applied' ? 'Plan already on your timetable' : 'No syllabus uploaded' })),
    ],
    suggest: [planCourse.id],
  },
  {
    id: 'weeks',
    label: 'Weeks',
    ask: 'How many teaching weeks? The academic calendar gives 16 weeks this term, from 4 Aug to 1 Dec.',
    options: [
      { value: '16', label: '16 weeks · 4 Aug to 1 Dec', hint: 'The full term from the academic calendar' },
      { value: '15', label: '15 weeks · end on 24 Nov', hint: 'Frees the last week before exams' },
    ],
    suggest: ['16'],
  },
  {
    id: 'slots',
    label: 'Slots',
    ask: 'Which of your timetable slots should I use? I ticked the two slots this course already has.',
    multi: true,
    options: [
      { value: 'tue', label: 'Tue 10:00 lecture', hint: 'Room 204 · weekly' },
      { value: 'thu', label: `Thu 14:00 lab`, hint: `${planCourse.labRoom} · weekly` },
      { value: 'fri', label: 'Fri 11:00 tutorial', hint: 'Free in your timetable · Room 112' },
    ],
    suggest: ['tue', 'thu'],
  },
  {
    id: 'holidays',
    label: 'Holidays to skip',
    ask: 'Which calendar dates should I skip? I ticked every holiday that falls on your slots.',
    multi: true,
    options: [
      { value: 'midsem', label: 'Mid-semester break', hint: '29 Sep to 9 Oct' },
      { value: 'aug20', label: 'Thu 20 Aug public holiday', hint: 'Week 3 lab moves to Fri 21 Aug' },
      { value: 'nov14', label: 'Sat 14 Nov Diwali', hint: 'Not on your slots, skipped anyway' },
    ],
    suggest: ['midsem', 'aug20', 'nov14'],
  },
  {
    id: 'revision',
    label: 'Revision week',
    ask: 'Should I keep the last week for revision? End-semester exams start on 27 Jan.',
    options: [
      { value: 'keep', label: 'Keep the last week for revision', hint: 'No new content before the exams' },
      { value: 'none', label: 'Teach new content to the end', hint: 'Project presentations in the last week' },
    ],
    suggest: ['keep'],
  },
  {
    id: 'quizzes',
    label: 'Quizzes',
    ask: 'How should quizzes fit in? The assessment plan has 2 quizzes, each covering two course outcomes.',
    options: [
      { value: 'two-tue', label: 'Two quizzes on Tuesdays', hint: 'After Unit 4 and Unit 9' },
      { value: 'two-thu', label: 'Two quizzes on Thursdays', hint: 'Same weeks, in the lab slot' },
      { value: 'none', label: 'No quizzes in class', hint: 'Recap and discussion instead' },
    ],
    suggest: ['two-tue'],
  },
];

const labelOf = (q: Q, vals: string[]) => vals.map((v) => String(q.options.find((o) => o.value === v)?.label ?? v)).join(', ');

/* ════════════ Plan ════════════ */

type Plan = { weeks: PlanWeek[]; content: PlanContent[]; extraSlot: boolean };
type Check = { ok: boolean; text: string };
type Change = 'fieldtrip' | 'quizthu' | 'guest';
const CHANGE_IDS: Change[] = ['fieldtrip', 'quizthu', 'guest'];

/** KAI drafts the plan from the answers (sample logic: the syllabus order, the calendar and the slots). */
function draftPlan(a: Answers): Plan {
  const weeksN = a.weeks?.[0] === '15' ? 15 : 16;
  const slots = a.slots ?? ['tue', 'thu'];
  const hol = a.holidays ?? [];
  const keepRevision = a.revision?.[0] !== 'none';
  const quiz = a.quizzes?.[0] ?? 'two-tue';
  let content = planContent.map((c) => ({ ...c, units: [...c.units] }));
  if (!keepRevision) content[15] = { id: 'c16', topic: 'Project presentations', sessions: 'Tue presentations · Thu presentations', kinds: ['lecture', 'lab'], units: [12] };
  if (weeksN === 15) {
    // Research methods joins Week 14; the last week (revision or presentations) moves up to Week 15
    content = [...content.slice(0, 13), { ...content[13], topic: 'Risk perception and field methods', units: [11, 12] }, content[15]];
  }
  if (quiz === 'two-thu') content = content.map((c) => (c.kinds[0] === 'quiz' ? { ...c, sessions: 'Tue discussion · Thu quiz', kinds: ['lecture', 'quiz'] } : c));
  if (quiz === 'none') content = content.map((c) => (c.kinds[0] === 'quiz' ? { ...c, topic: c.topic.replace(/^Quiz \d and recap/, 'Recap and discussion'), sessions: 'Tue recap · Thu discussion', kinds: ['lecture', 'lecture'], note: undefined } : c));
  if (!slots.includes('thu')) content = content.map((c) => ({ ...c, sessions: c.sessions.replace(/Thu lab(: [^·]*)?/, 'Thu lecture').trim(), kinds: [c.kinds[0], c.kinds[1] === 'lab' ? 'lecture' : c.kinds[1]] }));
  if (!slots.includes('tue')) content = content.map((c) => ({ ...c, sessions: c.sessions.replace(/^Tue [^·]*· /, '') }));
  const weeks = planWeeks.slice(0, weeksN).map((w) => (w.week === 3 && !hol.includes('aug20') ? { ...w, calendarNote: undefined } : { ...w }));
  return { weeks, content: content.slice(0, weeksN), extraSlot: slots.includes('fri') };
}

function applyChanges(p: Plan, changes: Change[]): Plan {
  let content = p.content.map((c) => ({ ...c }));
  if (changes.includes('fieldtrip') && content[7]) content[7] = { ...content[7], topic: 'Field trip · place attachment in the city', sessions: 'Tue and Thu: field trip (no class on campus)', kinds: ['lab', 'lab'], note: 'Week 8 kept free for the field trip' };
  if (changes.includes('quizthu')) content = content.map((c) => (c.kinds[0] === 'quiz' ? { ...c, sessions: 'Tue discussion · Thu quiz', kinds: ['lecture', 'quiz'] } : c));
  if (changes.includes('guest') && content[9]) content[9] = { ...content[9], sessions: 'Tue guest lecture: climate communication · Thu lab', note: 'Guest lecture slot · invite to be sent by you' };
  return { ...p, content };
}

function countsOf(p: Plan) {
  const kinds = p.content.flatMap((c) => c.kinds);
  const extra = p.extraSlot ? p.content.length : 0;
  return {
    sessions: kinds.length + extra,
    lectures: kinds.filter((k) => k === 'lecture').length,
    labs: kinds.filter((k) => k === 'lab').length,
    quizzes: kinds.filter((k) => k === 'quiz').length,
    tutorials: extra,
  };
}

function checksOf(p: Plan, a: Answers): Check[] {
  const covered = new Set(p.content.flatMap((c) => c.units));
  const hol = a.holidays ?? [];
  const list: Check[] = [
    covered.size === 12 ? { ok: true, text: 'All 12 syllabus units covered' } : { ok: false, text: `${12 - covered.size} syllabus units not covered` },
    { ok: true, text: 'No clash with your other classes' },
    hol.includes('midsem') ? { ok: true, text: 'Mid-semester break skipped' } : { ok: false, text: 'Teaching through the mid-semester break: students are away' },
  ];
  let highest = 0;
  p.content.forEach((c, i) => {
    if (c.units.length > 1) return;
    const u = c.units[0];
    if (u < highest) list.push({ ok: false, text: `Unit ${u} in Week ${i + 1} now comes after Unit ${highest}` });
    highest = Math.max(highest, u);
  });
  if (hol.includes('aug20')) list.push({ ok: false, text: 'Week 3 lab moved to Friday because of the 20 Aug holiday' });
  else list.push({ ok: false, text: 'Week 3 lab is on 20 Aug, a public holiday' });
  return list;
}

/** KAI's reason for each week, for “Explain choices”. */
function weekReason(c: PlanContent, w: PlanWeek, last: boolean): string {
  if (c.note?.startsWith('Week 8 kept')) return 'Kept free for the field trip you asked for.';
  if (c.kinds.includes('quiz')) return `${c.note ?? 'Quiz'}: placed after the units it tests, so students have seen everything first.`;
  if (c.topic === 'Revision') return 'No new content: end-semester exams start on 27 Jan.';
  if (last) return 'The last teaching week, before the exams.';
  if (w.calendarNote) return `Unit ${c.units[0]}, in syllabus order. ${w.calendarNote}.`;
  if (c.units.length === 1 && planContent.filter((x) => x.units.length === 1 && x.units[0] === c.units[0]).length > 1) return `Unit ${c.units[0]} again: it carries two lab activities, so it gets two weeks.`;
  return c.units.length > 1 ? `Covers Units ${c.units.join(', ')} together.` : `Unit ${c.units[0]}, in syllabus order.`;
}

/* ════════════ Page ════════════ */

type Phase = 'collect' | 'build' | 'review' | 'change' | 'rebuild' | 'compare' | 'confirm' | 'done';
type Turn = { id: number; who: 'kai' | 'me'; node: ReactNode };
type Saved = { answers: Answers; plan: Plan | null; at: string };
let SAVED: Saved | null = null;

const nowHHMM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
};

/**
 * Teaching plan with KAI (/timetable/plan, `?explain=1` opens with KAI's week-by-week reasons). A full-page guided
 * chat in the Study planning structure: KAI says what it pulled (syllabus units, calendar, holidays, slots) → asks
 * course, weeks, slots, holidays, revision week and quizzes one at a time → drafts → week-by-week review with checks
 * and a summary → change requests (before/after) and “Explain choices” in the chat → Save draft / Apply to timetable.
 * Nothing changes in the timetable until the faculty applies the plan.
 */
export function TeachingPlan() {
  usePageBreadcrumb('Timetable / Teaching plan with KAI');
  useKaiLauncher({ context: 'About the teaching plan', suggestions: ['Why is Week 16 kept for revision?', 'Which sessions move because of holidays?'], offset: 72 });
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const pace = useKaiPace(650);

  const [answers, setAnswers] = useState<Answers>({});
  const [at, setAt] = useState<number>(-1);
  const [pending, setPending] = useState<string[]>([]);
  const [phase, setPhase] = useState<Phase>('collect');
  const [turns, setTurns] = useState<Turn[]>([]);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [nextPlan, setNextPlan] = useState<Plan | null>(null);
  const [changes, setChanges] = useState<string[]>([]);
  const [changeNote, setChangeNote] = useState('');
  const [version, setVersion] = useState(1);
  const [editing, setEditing] = useState(false);
  const [moved, setMoved] = useState<number | null>(null);
  const [notify, setNotify] = useState(true);
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [dirty, setDirty] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [askedFollow, setAskedFollow] = useState<string[]>([]);
  const [toast, setToast] = useState<{ message: string; action?: { label: string; onClick: () => void } } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const [resumable] = useState<Saved | null>(() => SAVED);

  const say = (who: Turn['who'], node: ReactNode) => setTurns((t) => [...t, { id: t.length + 1, who, node }]);
  const kai = (node: ReactNode) => say('kai', typeof node === 'string' ? <p className="body-md text-primary">{node}</p> : node);
  const me = (text: string) => say('me', text);

  /* ── Opening: what KAI pulled ── */
  useEffect(() => {
    pace.say(() => {
      kai(
        <>
          <p className="body-md text-primary">Here’s what I pulled:</p>
          <KaiBullets
            items={[
              '12 syllabus units across 4 course outcomes, Unit 3 with 2 lab activities',
              `16 teaching weeks, ${planCourse.firstDate} to ${planCourse.lastDate}; end-semester exams from 27 Jan`,
              'Holidays: mid-semester break 29 Sep to 9 Oct, Thu 20 Aug, Sat 14 Nov',
              `Your slots: Tue 10:00 lecture (Room 204) and Thu 14:00 lab (${planCourse.labRoom}); Fri 11:00 is free`,
              'Assessment plan: 2 quizzes, each covering two course outcomes',
            ]}
          />
        </>,
      );
      setAt(0);
      setPending(QUESTIONS[0].suggest);
    }, 500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const q = phase === 'collect' && at >= 0 ? QUESTIONS[at] : undefined;
  const firstOpen = QUESTIONS.findIndex((x) => !answers[x.id]?.length);
  const ready = firstOpen === -1;

  const goTo = (i: number) => {
    setAt(i);
    setPending(answers[QUESTIONS[i].id] ?? QUESTIONS[i].suggest);
  };

  const answer = (vals: string[]) => {
    if (!q || !vals.length) return;
    // A course that cannot be planned here: say why, offer the way forward, ask again
    const other = otherPlanCourses.find((c) => c.id === vals[0]);
    if (q.id === 'course' && other) {
      me(other.label);
      pace.say(() =>
        kai(
          <>
            <p className="body-md text-primary">{other.state === 'applied' ? `${other.label.split(' · ')[0]} already has a plan on your timetable. ${other.note}.` : `I can’t plan ${other.label.split(' · ')[0]} yet. ${other.note}`}</p>
            <div className={gs.actions}>
              <Button size="sm" to={other.state === 'applied' ? '/timetable' : '/courses/psy-305l/sessions/1/prepare/upload'} icon={other.state === 'applied' ? 'calendar' : 'upload'}>
                {other.state === 'applied' ? 'Open timetable' : 'Upload syllabus'}
              </Button>
            </div>
          </>,
        ),
      );
      setPending(q.suggest);
      return;
    }
    const next = { ...answers, [q.id]: vals };
    setAnswers(next);
    setDirty(true);
    setSavedAt(null);
    me(labelOf(q, vals));
    const n = QUESTIONS.findIndex((x, i) => i > at && !next[x.id]?.length);
    const n2 = n === -1 ? QUESTIONS.findIndex((x) => !next[x.id]?.length) : n;
    setAt(-1);
    pace.say(() => {
      if (n2 === -1) {
        kai(
          <>
            <p className="body-md text-primary">That’s everything. Here’s what I’ll plan:</p>
            <KaiBullets items={QUESTIONS.map((x) => `${x.label}: ${labelOf(x, next[x.id] ?? [])}`)} />
          </>,
        );
      } else {
        setAt(n2);
        setPending(next[QUESTIONS[n2].id] ?? QUESTIONS[n2].suggest);
      }
    });
  };

  /* ── Draft ── */
  const create = () => {
    if (!ready || phase !== 'collect') return;
    pace.cancel();
    me('Create plan');
    setAt(-1);
    setPhase('build');
  };
  const built = () => {
    const p = draftPlan(answers);
    setPlan(p);
    setPhase('review');
    const c = countsOf(p);
    kai(`Done. Here’s draft ${version} for ${p.weeks.length} weeks, ${c.sessions} sessions. It’s below, week by week, with my checks. Edit any week, ask me to change something, or ask why I placed things where I did. Nothing changes in your timetable until you apply it.`);
  };

  /* ── Change requests ── */
  const startChange = (typed?: string) => {
    if (!plan) return;
    setEditing(false);
    setChanges([]);
    setChangeNote(typed ?? '');
    if (!typed) me('Regenerate with changes');
    pace.say(() => {
      setPhase('change');
      if (typed) {
        const t = typed.toLowerCase();
        const hit: Change[] = [];
        if (/field|trip|week 8/.test(t)) hit.push('fieldtrip');
        if (/quiz/.test(t) && /thu/.test(t)) hit.push('quizthu');
        if (/guest/.test(t)) hit.push('guest');
        setChanges(hit);
        kai(
          hit.length
            ? `I read that as: ${hit.map((h) => regenerateIdeas[CHANGE_IDS.indexOf(h)].toLowerCase()).join('; ')}. I ticked it below. Add anything else, then choose Continue.`
            : 'I’ll keep that as a note for the redraft. Pick any of these too, then choose Continue.',
        );
      } else kai('What should change? Pick any of these, or type it in your own words below. Regenerating replaces your manual edits; your timetable does not change.');
    });
  };
  const runChange = (vals: string[]) => {
    me(vals.length ? vals.map((v) => regenerateIdeas[CHANGE_IDS.indexOf(v as Change)]).join(', ') : changeNote || 'Redraft it');
    setPhase('rebuild');
  };
  const rebuilt = () => {
    if (!plan) return;
    const n = applyChanges(plan, changes as Change[]);
    setNextPlan(n);
    setPhase('compare');
    kai('Here’s what changes. Everything else stays as it was.');
  };
  const useVersion = () => {
    if (!nextPlan) return;
    me('Use this version');
    setPlan(nextPlan);
    setNextPlan(null);
    setVersion((v) => v + 1);
    setDirty(true);
    setSavedAt(null);
    setPhase('review');
    pace.say(() => kai(`Draft ${version + 1} is below. Your timetable has not changed.`));
  };
  const keepCurrent = () => {
    me('Keep the current plan');
    setNextPlan(null);
    setPhase('review');
    pace.say(() => kai('Kept the current draft as it was.'));
  };

  /* ── Explain ── */
  const explain = (label = 'Explain choices') => {
    if (!plan) return;
    me(label);
    setAskedFollow((x) => [...x, 'explain']);
    pace.say(() =>
      kai(
        <>
          <p className="body-md text-primary">Here’s why each week sits where it does:</p>
          <ol className={cx('body-sm text-primary', s.reasonList)}>
            {plan.weeks.map((w, i) => (
              <li key={w.week}>
                <span className="label-md">
                  Week {w.week} · {w.date} · {plan.content[i].topic}:
                </span>{' '}
                {weekReason(plan.content[i], w, i === plan.weeks.length - 1 && plan.content[i].topic !== 'Revision')}
              </li>
            ))}
          </ol>
          <p className="body-md text-primary">Overall:</p>
          <KaiBullets items={planReasons} />
        </>,
      ),
    );
  };
  const FOLLOW: { id: string; label: string; reply: () => ReactNode }[] = [
    { id: 'rev', label: 'Why is the last week kept for revision?', reply: () => (answers.revision?.[0] === 'none' ? 'You asked me to teach to the end, so the last week has project presentations instead of revision.' : 'End-semester exams start on 27 Jan. A week without new content lets students consolidate all 12 units, and your Thursday lab becomes an open clinic for questions.') },
    { id: 'hol', label: 'Which sessions move because of holidays?', reply: () => (answers.holidays?.includes('aug20') ? 'Only one: the Week 3 lab on Thu 20 Aug moves to Fri 21 Aug 11:00. The mid-semester break falls between Week 8 and Week 9, so no session lands in it.' : 'None move, because you chose not to skip 20 Aug. The Week 3 lab stays on a public holiday; I flagged it in the checks.') },
  ];
  const follow = (f: (typeof FOLLOW)[number]) => {
    me(f.label);
    setAskedFollow((x) => [...x, f.id]);
    pace.say(() => kai(f.reply()));
  };

  /* ── Edit ── */
  const move = (i: number, dir: -1 | 1) => {
    if (!plan) return;
    const j = i + dir;
    if (j < 0 || j >= plan.content.length) return;
    const next = [...plan.content];
    [next[i], next[j]] = [next[j], next[i]];
    setPlan({ ...plan, content: next });
    setDirty(true);
    setSavedAt(null);
    setMoved(j);
  };
  useEffect(() => {
    if (moved === null) return;
    const t = setTimeout(() => setMoved(null), 1600);
    return () => clearTimeout(t);
  }, [moved]);
  const rename = (i: number, topic: string) => {
    if (!plan) return;
    setPlan({ ...plan, content: plan.content.map((c, k) => (k === i ? { ...c, topic } : c)) });
    setDirty(true);
    setSavedAt(null);
  };

  /* ── Save / apply ── */
  const saveDraft = () => {
    const t = nowHHMM();
    SAVED = { answers, plan, at: t };
    setSavedAt(t);
    setDirty(false);
    setToast({ message: `Draft saved at ${t}. Your timetable has not changed.` });
  };
  const askApply = () => {
    if (!plan) return;
    setEditing(false);
    me('Apply to timetable');
    pace.say(() => setPhase('confirm'));
  };
  const counts = plan ? countsOf(plan) : null;
  const apply = () => {
    if (!plan || !counts) return;
    me(`Apply ${counts.sessions} sessions`);
    setPhase('done');
    setDirty(false);
    SAVED = null;
    kai(`Applied. ${counts.sessions} sessions are on your timetable from ${planCourse.firstDate} to ${plan.weeks[plan.weeks.length - 1].date}${notify && answers.holidays?.includes('aug20') ? `, and the ${planCourse.students} students were told about the Week 3 lab` : ''}. Students see session topics only after you publish them.`);
    setToast({
      message: `${counts.sessions} sessions added to your timetable${notify && answers.holidays?.includes('aug20') ? ` · ${planCourse.students} students notified about the Week 3 lab` : ''}`,
      action: { label: 'Undo', onClick: undoApply },
    });
  };
  const undoApply = () => {
    setPhase('review');
    setToast({ message: 'Plan removed from your timetable. It is a draft again.' });
    kai('I took the plan off your timetable. It’s a draft again, below.');
  };

  const resume = () => {
    const d = SAVED ?? resumable;
    if (!d) return;
    pace.cancel();
    setAnswers(d.answers);
    setPlan(d.plan);
    setSavedAt(d.at);
    setDirty(false);
    if (d.plan) {
      setPhase('review');
      setAt(-1);
      kai(`Welcome back. Here’s the plan you saved at ${d.at}, as you left it. Nothing is on your timetable yet.`);
    } else {
      const i = QUESTIONS.findIndex((x) => !d.answers[x.id]?.length);
      kai(`Welcome back. Your answers are as you left them at ${d.at}; let’s carry on.`);
      setPhase('collect');
      if (i >= 0) {
        setAt(i);
        setPending(QUESTIONS[i].suggest);
      }
    }
  };

  // ?explain=1: open with the plan drafted from KAI's picks and the week-by-week reasons
  useEffect(() => {
    if (params.get('explain') !== '1') return;
    const a: Answers = Object.fromEntries(QUESTIONS.map((x) => [x.id, x.suggest]));
    const p = draftPlan(a);
    setAnswers(a);
    setPlan(p);
    setPhase('review');
    setAt(-1);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (params.get('explain') === '1' && plan && !askedFollow.includes('explain') && turns.length > 0) explain('Explain choices');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, turns.length > 0]);

  /* ── Typed text ── */
  const onType = (text: string) => {
    me(text);
    const t = text.toLowerCase();
    if (phase === 'review' || phase === 'change') {
      if (/why|explain/.test(t)) {
        setTurns((x) => x.slice(0, -1));
        return explain(text);
      }
      if (phase === 'change') {
        setChangeNote(text);
        const hit = [...changes];
        if (/field|trip|week 8/.test(t) && !hit.includes('fieldtrip')) hit.push('fieldtrip');
        if (/quiz/.test(t) && /thu/.test(t) && !hit.includes('quizthu')) hit.push('quizthu');
        if (/guest/.test(t) && !hit.includes('guest')) hit.push('guest');
        setChanges(hit);
        return pace.say(() => kai(hit.length > changes.length ? 'Ticked that below. Choose Continue when you’re ready.' : 'I’ll keep that as a note for the redraft. Choose Continue when you’re ready.'));
      }
      setTurns((x) => x.slice(0, -1));
      return startChange(text);
    }
    if (q) {
      const hit = q.options.filter((o) => String(o.label).toLowerCase().includes(t) || t.includes(String(o.label).toLowerCase().split(' · ')[0]));
      if (hit.length) {
        setTurns((x) => x.slice(0, -1));
        return q.multi ? (setPending((p) => [...new Set([...p, ...hit.map((h) => h.value)])]), pace.say(() => kai(`Ticked ${hit.map((h) => h.label).join(', ')}. Choose Continue when you’re ready.`))) : answer([hit[0].value]);
      }
      return pace.say(() => kai(`I couldn’t match that to an option. Pick one above, or use my pick.`));
    }
    pace.say(() => kai(phase === 'done' ? 'This plan is on your timetable. Undo from the message above to change it, or open the timetable.' : 'I’ll keep that in mind. Choose Create plan when you’re ready.'));
  };

  /* ── Rail ── */
  const reviewing = ['review', 'change', 'rebuild', 'compare', 'confirm'].includes(phase);
  const steps = [...QUESTIONS.map((x) => x.label), 'KAI drafts it', 'Review', 'Apply to timetable'];
  const current = phase === 'collect' ? (at >= 0 ? at : ready ? QUESTIONS.length : Math.max(0, firstOpen)) : phase === 'build' ? QUESTIONS.length : reviewing ? (phase === 'confirm' ? QUESTIONS.length + 2 : QUESTIONS.length + 1) : steps.length;
  const values = [...QUESTIONS.map((x) => (answers[x.id]?.length ? labelOf(x, answers[x.id]!) : undefined)), plan && phase !== 'build' ? `Draft ${version} · ${countsOf(plan).sessions} sessions` : '', phase === 'done' ? 'Checked by you' : '', phase === 'done' && counts ? `${counts.sessions} sessions added` : ''];

  const checks = useMemo(() => (plan ? checksOf(plan, answers) : []), [plan, answers]);

  const exit = () => {
    if (dirty && phase !== 'done' && Object.keys(answers).length) setLeaving(true);
    else navigate('/timetable');
  };

  const changedWeeks = plan && nextPlan ? nextPlan.content.map((c, i) => ({ i, before: plan.content[i], after: c })).filter((x) => x.before.topic !== x.after.topic || x.before.sessions !== x.after.sessions) : [];

  return (
    <>
      <AgentWorkspace
        variant="page"
        title="Teaching plan with KAI"
        context={`Mallika K · ${planCourse.code} ${planCourse.title} · ${planCourse.source}`}
        onExit={exit}
        exitLabel="Timetable"
        exitHint="Back to your timetable"
        headerExtra={
          resumable && !Object.keys(answers).length ? (
            <DraftsMenu
              intro="Teaching plans you started that are not on your timetable yet."
              rows={[{ id: 'saved', title: `${planCourse.code} · ${planCourse.title}`, ready: !!resumable.plan, meta: `${resumable.plan ? 'Plan written, not applied yet' : 'Answers saved, plan not created yet'} · saved ${resumable.at}` }]}
              onContinue={resume}
            />
          ) : savedAt ? (
            <span className="body-xs text-secondary" role="status">
              Draft saved at {savedAt} · not applied
            </span>
          ) : undefined
        }
        steps={steps}
        current={current}
        stepValues={values}
        onStep={(i) => {
          if (phase !== 'collect' || i >= QUESTIONS.length) return;
          pace.cancel();
          goTo(i);
        }}
        railActions={
          <>
            {phase === 'collect' || phase === 'build' ? (
              <button type="button" className={cx('label-md', gs.create, ready && phase === 'collect' && gs.createReady)} disabled={!ready || phase !== 'collect'} onClick={create} title={ready ? undefined : 'Answer the questions first'}>
                <Icon name="sparkles" size={16} />
                Create plan
              </button>
            ) : phase === 'done' ? (
              <Button variant="primary" icon="calendar" className={gs.full} to="/timetable">
                Open timetable
              </Button>
            ) : (
              <Button variant="primary" icon="calendar" className={gs.full} disabled={phase !== 'review'} onClick={askApply}>
                Apply to timetable
              </Button>
            )}
            {phase !== 'done' && (
              <Button className={gs.full} disabled={!Object.keys(answers).length || phase === 'build' || phase === 'rebuild' || (!dirty && !!savedAt)} onClick={saveDraft}>
                Save as draft
              </Button>
            )}
          </>
        }
        rail={{
          source: `${planCourse.code} syllabus · academic calendar 2026-27 · your timetable`,
          tiles: [
            { label: 'Syllabus units', value: 12 },
            { label: 'Teaching weeks', value: answers.weeks?.[0] ?? 16 },
            { label: 'Holidays', value: 3 },
            { label: 'Slots a week', value: answers.slots?.length ?? 2 },
          ],
          rulesTitle: 'KAI will follow',
          rules: [
            { text: 'Units in syllabus order', tag: 'Syllabus', tone: 'ai' },
            { text: 'No sessions on holidays or in the mid-semester break', tag: 'Calendar', tone: 'neutral' },
            { text: 'Nothing changes in your timetable until you apply', tag: 'Guardrail', tone: 'success' },
          ],
          footnote: 'KAI drafts the plan. You check and apply it.',
        }}
        composer={{
          placeholder: reviewing || phase === 'done' ? 'Type what to change, e.g. “keep Week 8 free for the field trip”' : 'Type what you want, e.g. “only Tuesdays, no quizzes”',
          onSend: onType,
          disabled: pace.thinking || phase === 'build' || phase === 'rebuild',
        }}
        scrollKey={`${turns.length}-${phase}-${at}-${pace.thinking}`}
      >
        <AgentThread>
          {turns.map((t) => (t.who === 'me' ? <MeMsg key={t.id}>{t.node}</MeMsg> : <KaiMsg key={t.id}>{t.node}</KaiMsg>))}

          {q && !pace.thinking && (
            <KaiMsg>
              <p className="body-md text-primary">{q.ask}</p>
              
              <AnswerChips
                key={q.id}
                label={q.label}
                multi={q.multi}
                value={pending}
                onToggle={(v) => setPending((p) => (p.includes(v) ? p.filter((x) => x !== v) : [...p, v]))}
                onPick={answer}
                options={q.options.map((o) => ({ ...o, kai: q.suggest.includes(o.value) ? true : undefined }))}
                suggest={q.multi ? undefined : { label: labelOf(q, q.suggest), onPick: () => answer(q.suggest) }}
              />
            </KaiMsg>
          )}

          {phase === 'build' && (
            <KaiMsg>
              <p className="body-md text-primary">Starting now. I’ll place each unit in your free slots in front of you.</p>
              <AgentLoader
                title="KAI is drafting your teaching plan"
                steps={['Reading the 12 syllabus units', 'Placing them in your chosen slots', 'Skipping the holidays you picked', 'Checking clashes and room bookings']}
                seconds={3.2}
                source={planCourse.source}
                onDone={built}
              />
            </KaiMsg>
          )}

          {plan && phase !== 'build' && (
            <KaiMsg>
              <PlanReview
                plan={plan}
                version={version}
                checks={checks}
                editing={editing && phase === 'review'}
                readOnly={phase !== 'review'}
                applied={phase === 'done'}
                moved={moved}
                onEdit={() => setEditing((v) => !v)}
                onMove={move}
                onRename={rename}
              />
            </KaiMsg>
          )}

          {phase === 'review' && !pace.thinking && (
            <div className={s.followRow} role="group" aria-label="Ask KAI about the plan">
              <button type="button" className={cx('label-md', s.followChip)} onClick={() => startChange()}>
                <Icon name="sparkles" size={12} /> Regenerate with changes
              </button>
              {!askedFollow.includes('explain') && (
                <button type="button" className={cx('label-md', s.followChip)} onClick={() => explain()}>
                  <Icon name="sparkles" size={12} /> Explain choices
                </button>
              )}
              {FOLLOW.filter((f) => !askedFollow.includes(f.id)).map((f) => (
                <button key={f.id} type="button" className={cx('label-md', s.followChip)} onClick={() => follow(f)}>
                  <Icon name="sparkles" size={12} /> {f.label}
                </button>
              ))}
            </div>
          )}

          {phase === 'change' && !pace.thinking && (
            <KaiMsg>
              <p className="body-md text-primary">Suggested changes</p>
              <AnswerChips
                label="Changes to make"
                multi
                value={changes}
                onToggle={(v) => setChanges((p) => (p.includes(v) ? p.filter((x) => x !== v) : [...p, v]))}
                onPick={runChange}
                options={CHANGE_IDS.map((id, i) => ({ value: id, label: regenerateIdeas[i], hint: id === 'fieldtrip' ? 'Week 8 · 22 Sep' : id === 'quizthu' ? 'Weeks 6 and 12' : 'Week 10 · 20 Oct', kai: id === 'fieldtrip' ? 'From your Events calendar' : undefined }))}
                extra={
                  <>
                    {changeNote && <span className="body-xs text-secondary">Your note: “{changeNote}”</span>}
                    <Button size="sm" onClick={keepCurrent}>
                      Cancel
                    </Button>
                  </>
                }
              />
            </KaiMsg>
          )}

          {phase === 'rebuild' && (
            <KaiMsg>
              <p className="body-md text-primary">Redrafting the plan with your changes.</p>
              <AgentLoader title="KAI is redrafting" steps={['Reading your change request', 'Re-spreading the units across the free slots', 'Checking clashes, holidays and rooms']} seconds={2.4} source={planCourse.source} onDone={rebuilt} />
            </KaiMsg>
          )}

          {phase === 'compare' && plan && nextPlan && (
            <KaiMsg>
              <AgentResult title="Before and after" meta={`${changedWeeks.length} ${changedWeeks.length === 1 ? 'week changes' : 'weeks change'} · draft ${version} → draft ${version + 1}`}>
                {changedWeeks.length ? (
                  <ul className={s.diffList}>
                    {changedWeeks.map(({ i, before, after }) => (
                      <li key={i} className={s.diffRow}>
                        <p className="label-sm text-secondary tabular">
                          Week {plan.weeks[i].week} · {plan.weeks[i].date}
                        </p>
                        <div className={s.diffCols}>
                          <div className={s.diffBefore}>
                            <span className="caption-overline text-tertiary">Before</span>
                            <span className="label-md text-primary">{before.topic}</span>
                            <span className="body-xs text-secondary">{before.sessions}</span>
                          </div>
                          <Icon name="arrow-right" size={16} />
                          <div className={s.diffAfter}>
                            <span className="caption-overline text-ai">After</span>
                            <span className="label-md text-primary">{after.topic}</span>
                            <span className="body-xs text-secondary">{after.sessions}</span>
                          </div>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="body-sm text-secondary">No week changes{changeNote ? `. I kept your note “${changeNote}” for when you edit the plan.` : '.'}</p>
                )}
              </AgentResult>
              <div className={gs.actions}>
                <Button variant="primary" icon="check" onClick={useVersion} disabled={!changedWeeks.length}>
                  Use this version
                </Button>
                <Button onClick={keepCurrent}>Keep the current plan</Button>
              </div>
            </KaiMsg>
          )}

          {phase === 'confirm' && plan && counts && (
            <KaiMsg>
              <p className="body-md text-primary">
                Apply this plan? {counts.sessions} sessions for {planCourse.code} go on your timetable from {planCourse.firstDate} to {plan.weeks[plan.weeks.length - 1].date}
                {answers.holidays?.includes('midsem') ? ', skipping the mid-semester break' : ''}. Students see session topics only after you publish them.
              </p>
              <dl className={s.dlgRows}>
                <div className={s.sumRow}>
                  <dt className="body-sm text-secondary">Sessions added</dt>
                  <dd className="label-md text-primary tabular">{counts.sessions}</dd>
                </div>
                <div className={s.sumRow}>
                  <dt className="body-sm text-secondary">Moved because of holidays</dt>
                  <dd className="label-md text-primary">{answers.holidays?.includes('aug20') ? '1 · Week 3 lab to Fri 21 Aug' : 'None'}</dd>
                </div>
                <div className={s.sumRow}>
                  <dt className="body-sm text-secondary">Room bookings</dt>
                  <dd className="label-md text-primary">{answers.slots?.includes('thu') ? `${planCourse.labRoom} reserved for all labs` : 'No lab room needed'}</dd>
                </div>
              </dl>
              {answers.holidays?.includes('aug20') && (
                <div className={gs.chips}>
                  <Chip toggle suggested on={notify} label={`Notify the ${planCourse.students} students about the Week 3 lab change`} reason="They get one message with the new day and room" onClick={() => setNotify((v) => !v)} />
                </div>
              )}
              <div className={gs.actions}>
                <Button variant="primary" icon="calendar" onClick={apply}>
                  Apply {counts.sessions} sessions
                </Button>
                <Button
                  onClick={() => {
                    me('Not yet');
                    setPhase('review');
                    pace.say(() => kai('No problem. The plan stays a draft below.'));
                  }}
                >
                  Not yet
                </Button>
              </div>
            </KaiMsg>
          )}

          {phase === 'done' && (
            <div className={gs.actions}>
              <Button variant="primary" icon="calendar" to="/timetable">
                Open timetable
              </Button>
              <Button onClick={undoApply}>Undo apply</Button>
            </div>
          )}

          {pace.thinking && <KaiThinking />}
        </AgentThread>
      </AgentWorkspace>

      {leaving && (
        <LeaveModal
          title={plan ? 'Save this plan as a draft?' : 'Save as draft?'}
          body={plan ? 'The plan KAI wrote waits in “Your unfinished plans” until you apply it to your timetable.' : 'Keep your answers and continue this plan later from “Your unfinished plans”.'}
          onSave={() => {
            SAVED = { answers, plan, at: nowHHMM() };
            navigate('/timetable');
          }}
          onDiscard={() => navigate('/timetable')}
          onStay={() => setLeaving(false)}
        />
      )}
      {toast && <Toast tone="success" message={toast.message} action={toast.action} onClose={closeToast} />}
    </>
  );
}

/* ════════════ Review: week by week, checks, summary ════════════ */

function PlanReview({
  plan,
  version,
  checks,
  editing,
  readOnly,
  applied,
  moved,
  onEdit,
  onMove,
  onRename,
}: {
  plan: Plan;
  version: number;
  checks: Check[];
  editing: boolean;
  readOnly: boolean;
  applied: boolean;
  moved: number | null;
  onEdit: () => void;
  onMove: (i: number, dir: -1 | 1) => void;
  onRename: (i: number, topic: string) => void;
}) {
  const [showAll, setShowAll] = useState(false);
  const c = countsOf(plan);
  const visible = showAll ? plan.weeks : plan.weeks.slice(0, 6);
  return (
    <div className={s.review} id="tp-review">
      <div className={s.planHead}>
        <div className={s.planTitle}>
          <p className="heading-sm text-primary">
            Week-by-week plan <Badge tone={applied ? 'success' : 'ai'}>{applied ? 'Applied' : `Draft ${version}`}</Badge>
          </p>
          <p className="body-xs text-secondary">{applied ? 'On your timetable · undo to edit' : showAll ? `Showing all ${plan.weeks.length} weeks` : `Showing weeks 1 to 6 of ${plan.weeks.length}`}</p>
        </div>
        {!readOnly && (
          <Button size="sm" icon={editing ? 'check' : 'edit'} aria-pressed={editing} onClick={onEdit}>
            {editing ? 'Done editing' : 'Edit plan'}
          </Button>
        )}
      </div>
      <ol className={s.weeks} aria-label="Weeks">
        {visible.map((w, idx) => {
          const ct = plan.content[idx];
          const note = w.calendarNote ?? ct.note;
          return (
            <li key={w.week} className={cx(s.week, moved === idx && s.weekMoved)}>
              <p className={cx('label-sm text-secondary tabular', s.weekDate)}>
                Week {w.week} · {w.date}
              </p>
              <div className={s.weekBody}>
                {editing ? <Input aria-label={`Week ${w.week} topic`} value={ct.topic} onChange={(e) => onRename(idx, e.target.value)} /> : <p className="label-md text-primary">{ct.topic || 'Untitled topic'}</p>}
                <p className="body-xs text-secondary">
                  {ct.sessions}
                  {plan.extraSlot ? ' · Fri tutorial' : ''}
                </p>
                {note && <p className={cx('body-xs text-ai', s.kaiNoteLine)}><Icon name="sparkles" size={12} /> {note}</p>}
                {w.calendarNote && ct.note && <p className={cx('body-xs text-ai', s.kaiNoteLine)}><Icon name="sparkles" size={12} /> {ct.note}</p>}
              </div>
              <div className={s.weekSide}>
                {editing && (
                  <span className={s.moveBtns}>
                    <IconButton icon="chevron-up" iconSize={16} aria-label={`Move ${ct.topic} to week ${w.week - 1}`} disabled={idx === 0} onClick={() => onMove(idx, -1)} />
                    <IconButton icon="chevron-down" iconSize={16} aria-label={`Move ${ct.topic} to week ${w.week + 1}`} disabled={idx === plan.weeks.length - 1} onClick={() => onMove(idx, 1)} />
                  </span>
                )}
                <Badge>{unitLabel(ct.units)}</Badge>
              </div>
            </li>
          );
        })}
      </ol>
      <button type="button" className={cx('label-sm', s.textButton)} aria-expanded={showAll} onClick={() => setShowAll((v) => !v)}>
        {showAll ? 'Show weeks 1 to 6' : `Show all ${plan.weeks.length} weeks`}
      </button>

      <div className={s.reviewCols}>
        <section aria-label="Checks">
          <p className="label-md text-primary">Checks</p>
          <ul className={s.checkList}>
            {checks.map((ch) => (
              <li key={ch.text} className={s.check}>
                <span className={ch.ok ? s.ok : s.warn}>
                  <Icon name={ch.ok ? 'check' : 'alert'} size={16} label={ch.ok ? 'Passed' : 'Needs attention'} />
                </span>
                <span className="body-sm text-primary">{ch.text}</span>
              </li>
            ))}
          </ul>
        </section>
        <section aria-label="Summary">
          <p className="label-md text-primary">Summary</p>
          <AgentStats
            items={[
              { label: 'Sessions', value: c.sessions, tone: 'brand' },
              { label: 'Lectures', value: c.lectures },
              { label: 'Labs', value: c.labs },
              { label: 'Quizzes', value: c.quizzes },
              ...(c.tutorials ? [{ label: 'Tutorials', value: c.tutorials }] : []),
            ]}
          />
        </section>
      </div>
    </div>
  );
}
