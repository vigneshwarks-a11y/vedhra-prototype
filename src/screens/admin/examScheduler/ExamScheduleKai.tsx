import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Checkbox } from '@/components/Checkbox';
import { BackLink, SelectField, Stepper, Switch } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { AgentChoice, AgentNote, AgentRail, AgentRuleCard, AgentStats, AnswerChips, Composer, KaiBullets, type AgentOption, type AgentRule } from '@/components/kai/AgentWorkspace';
import {
  COHORTS,
  CYCLES,
  DAYS,
  EXAMS,
  FACULTY,
  FULL_CYCLE,
  LAST_RULES,
  LOCKED_RULES,
  POLICY_RULES,
  PRESET_RULES,
  ROOMS,
  SLOTS,
  SLOT_CAP,
  TOTAL_SEATS,
  UNFIT,
  cohortOf,
  examById,
  ruleLabel,
  type Level,
  type SlotId,
} from '@/data/admin/examSchedule.sample';
import { logAudit } from '@/store/audit';
import { allPlacements, createDrafts, partOf, useExamSchedule } from '@/store/examSchedule';
import { buildSchedule, statsOf, type Placements, type SchedCfg } from './engine';
import { LevelTile } from './shared';
import tb from '@/components/table.module.css';
import s from './examScheduleKai.module.css';

/**
 * Create the exam timetable with KAI (/admin/kai/exam-schedule). A guided chat: KAI opens with the data it pulled
 * and asks which programs to schedule, then last cycle's rules, then anything else to follow, then runs a conflict
 * check and shows a preview. Nothing is created until the admin picks “Create draft”; nothing is published here.
 * `?part=PG|UG` (from Exam cycles) answers the first question.
 */

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const num = (n: number) => n.toLocaleString('en-IN');
const LEVELS: Level[] = ['PG', 'UG'];
const CYCLE = CYCLES.find((c) => c.id === FULL_CYCLE)!;
const STEPS = ['What to schedule', 'Last cycle’s rules', 'Your rules', 'Conflicts & preview'];
const EXIT = '/admin/exams/cycles';

type Step = 'scope' | 'cohort' | 'prev' | 'rules' | 'busy' | 'conf';
type Keep = 'all' | 'noday' | 'timing' | 'fresh';
type PresetId = 'years' | 'corefirst' | 'sameseat' | 'pgweek' | 'nosat';
type Strict = 'Must' | 'Prefer';
type MyRule = { id: string; key: PresetId | 'custom' | 'blackout'; text: string; applies: string; strict: Strict; removed?: boolean };
type Stats = ReturnType<typeof statsOf>;
type Unplaced = { id: string; code: string; name: string; students: number; cohort: string; reason: string };
type Plan = { st: Stats; unplaced: Unplaced[] };
type Preview = { parts: Level[]; rulesTested: number; sameSeat: boolean; multi: number; soft: number; next: Plan; allow: Plan };
type TurnBody =
  | { t: 'me'; text: string }
  | { t: 'say'; body: ReactNode }
  | { t: 'cohort' }
  | { t: 'prev'; label: string; partial: boolean; cohortNote?: string }
  | { t: 'rule'; rid: string }
  | { t: 'conf'; p: Preview };
type Turn = TurnBody & { id: number };

const KEEP_OFF: Record<Keep, string[]> = { all: [], noday: ['maxday'], timing: [], fresh: ['slots', 'perroom', 'maxday'] };
const KEEP_LABEL: Record<Keep, string> = {
  all: 'Keep all of them',
  noday: 'Keep slots, drop the 2-a-day limit',
  timing: 'Keep all, but change the slot timings',
  fresh: 'Start fresh: physical limits only',
};
const PRESET_IDS: PresetId[] = ['years', 'corefirst', 'sameseat', 'pgweek', 'nosat'];
const APPLIES: Record<PresetId, string> = { years: 'First and second years', corefirst: 'Whole cycle', sameseat: 'Every student', pgweek: 'PG programs', nosat: 'Whole cycle' };
const presetRule = (key: PresetId): Omit<MyRule, 'id'> => {
  const r = PRESET_RULES.find((x) => x.id === key)!;
  return { key, text: r.label, applies: APPLIES[key], strict: r.mode ?? 'Must' };
};

const examsIn = (parts: Level[]) => EXAMS.filter((e) => parts.includes(e.level));
const studentsIn = (parts: Level[]) => COHORTS.filter((c) => parts.includes(c.level)).reduce((n, c) => n + c.students, 0);
const PG_N = examsIn(['PG']).length;
const UG_N = examsIn(['UG']).length;

/** The slot a Prefer rule asks for (same order as the engine) */
function preferredSlot(id: string, presets: string[]): SlotId | null {
  const e = examById(id);
  if (!e) return null;
  if (presets.includes('years') && (e.year === 1 || e.year === 2)) return e.year === 1 ? 'M' : 'E';
  if (presets.includes('corefirst')) return e.core ? 'M' : 'E';
  return null;
}

function planOf(parts: Level[], cfg: SchedCfg, base: Placements): Plan {
  const pl = buildSchedule(parts, cfg, base);
  const unplaced = examsIn(parts)
    .filter((e) => !pl[e.id])
    .map((e) => ({ id: e.id, code: e.code, name: e.name, students: e.students, cohort: cohortOf(e.cohort).name, reason: UNFIT.find((u) => u.examId === e.id)?.reason ?? 'No slot left after your rules' }));
  return { st: statsOf(pl, parts), unplaced };
}

/** Typed rule → a rule card (simple keyword reading) */
function interpret(text: string): Omit<MyRule, 'id'> {
  const t = text.toLowerCase();
  if (/seat/.test(t)) return presetRule('sameseat');
  if (/core|elective/.test(t)) return presetRule('corefirst');
  if (/first.?year|1st year|second.?year|2nd year/.test(t)) return presetRule('years');
  if (/\bpg\b/.test(t) && /week|first|finish|early/.test(t)) return presetRule('pgweek');
  if (/saturday/.test(t)) return presetRule('nosat');
  const m = t.match(/(?:no exams?|holiday|convocation|avoid|block).*?(\d{1,2})\s*(jan|feb)/) ?? t.match(/(\d{1,2})\s*(jan|feb).*?(?:no exams?|holiday|convocation)/);
  if (m) {
    const d = DAYS.findIndex((x) => parseInt(x.split(' ')[1], 10) === parseInt(m[1], 10) && x.split(' ')[2].toLowerCase() === m[2]);
    if (d >= 0) return { key: 'blackout', text: `No exams on ${DAYS[d]} 2027`, applies: 'Whole cycle', strict: 'Must' };
  }
  const clean = text.trim().replace(/[.]+$/, '');
  return { key: 'custom', text: clean.charAt(0).toUpperCase() + clean.slice(1), applies: 'Whole cycle', strict: 'Prefer' };
}

/** One KAI turn: brand sparkles avatar and the message beside it */
function KaiMsg({ children, tone }: { children: ReactNode; tone?: 'quiet' }) {
  return (
    <div className={cx(s.msg, tone === 'quiet' && s.quiet)}>
      <span className={s.kaiAvatar} aria-hidden="true">
        <Icon name="sparkles" size={16} />
      </span>
      <div className={s.bubble}>
        <span className="visually-hidden">KAI: </span>
        {children}
      </div>
    </div>
  );
}
/** The admin's answer: grey bubble on the right */
function MeMsg({ children }: { children: ReactNode }) {
  return (
    <div className={s.me}>
      <p className={cx('body-md', s.meBubble)}>
        <span className="visually-hidden">You: </span>
        {children}
      </p>
    </div>
  );
}
function KaiThinking({ label }: { label: string }) {
  return (
    <div className={s.msg} role="status">
      <span className={s.kaiAvatar} aria-hidden="true">
        <Icon name="sparkles" size={16} />
      </span>
      <div className={cx(s.bubble, s.thinking)}>
        <span className={s.dots} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <span className="body-sm text-secondary">{label}</span>
      </div>
    </div>
  );
}

export function ExamScheduleKai() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const store = useExamSchedule();
  const busyPart = (p: Level) => partOf(FULL_CYCLE, p, store).state !== 'none';

  // ?part=PG|UG from Exam cycles answers the first question
  const preset = params.get('part') === 'PG' ? 'PG' : params.get('part') === 'UG' ? 'UG' : null;
  const seq = useRef(0);
  const nid = () => ++seq.current;

  const [step, setStep] = useState<Step>(preset ? 'prev' : 'scope');
  const [turns, setTurns] = useState<Turn[]>(() =>
    preset
      ? [
          { id: nid(), t: 'me', text: `${preset} programs` },
          { id: nid(), t: 'prev', label: `${preset} programs`, partial: true },
        ]
      : [],
  );
  const [parts, setParts] = useState<Level[] | null>(preset ? [preset] : null);
  const [scopeLabel, setScopeLabel] = useState<string | null>(preset ? `${preset} programs` : null);
  const [cohorts, setCohorts] = useState<string[]>(() => COHORTS.filter((c) => c.level === 'PG').map((c) => c.id));
  const [keep, setKeep] = useState<Keep | null>(null);
  const [policyOff, setPolicyOff] = useState<string[]>([]);
  const [rules, setRules] = useState<MyRule[]>([]);
  const [seat, setSeat] = useState<'home' | 'keep'>('home');
  const [overflow, setOverflow] = useState<'next' | 'allow'>('next');
  const [cycleNote, setCycleNote] = useState(false);
  const timer = useRef<number>();
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const push = (...add: TurnBody[]) => setTurns((ts) => [...ts, ...add.map((a) => ({ ...a, id: nid() }) as Turn)]);
  const me = (text: string): TurnBody => ({ t: 'me', text });
  const say = (body: ReactNode): TurnBody => ({ t: 'say', body });

  const liveRules = rules.filter((r) => !r.removed);
  const hasRule = (k: PresetId) => liveRules.some((r) => r.key === k);
  const presetsOn = PRESET_IDS.filter(hasRule);
  const offNow = [...KEEP_OFF[keep ?? 'all'], ...policyOff];
  const cfgNow = (): SchedCfg => ({ presets: presetsOn, off: offNow, seat, overflow });

  /* ── Step 1: what to schedule ── */
  const pickScope = (v: 'ALL' | 'PG' | 'UG') => {
    const p: Level[] = v === 'ALL' ? LEVELS : [v];
    const label = v === 'ALL' ? 'All programs' : `${v} programs`;
    setParts(p);
    setScopeLabel(label);
    push(me(label), { t: 'prev', label, partial: v !== 'ALL' });
    setStep('prev');
  };
  const openCohorts = () => {
    push(me('Choose programs or years'), { t: 'cohort' });
    setStep('cohort');
  };
  const confirmCohorts = () => {
    if (!cohorts.length) return;
    const picked = COHORTS.filter((c) => cohorts.includes(c.id));
    const p = LEVELS.filter((l) => picked.some((c) => c.level === l) && !busyPart(l));
    if (!p.length) return;
    const label = picked.length === COHORTS.length ? 'All programs' : picked.map((c) => c.name).join(', ');
    const whole = p.every((l) => COHORTS.filter((c) => c.level === l).every((c) => cohorts.includes(c.id)));
    setParts(p);
    setScopeLabel(label);
    push(me(`Continue with ${picked.length} selected`), {
      t: 'prev',
      label,
      partial: p.length < 2,
      cohortNote: whole ? undefined : `Drafts are built for the whole ${p.join(' and ')} part, so rooms and invigilators are shared fairly. I’ll place all ${num(examsIn(p).length)} ${p.join(' and ')} exams and you can review your cohorts first in the draft.`,
    });
    setStep('prev');
  };

  /* ── Step 2: last cycle's rules ── */
  const pickKeep = (k: Keep, said?: string) => {
    setKeep(k);
    push(
      me(said ?? KEEP_LABEL[k]),
      ...(k === 'timing' ? [say(`Noted. The slots stay at ${SLOTS.map((x) => `${x.label} ${x.time}`).join(' and ')} for now; you can change the timings in the draft before you publish.`)] : []),
      ...(k === 'fresh' ? [say('Starting fresh. Only the physical limits and your policy rules apply.')] : []),
    );
    setStep('rules');
  };

  /* ── Step 3: your rules ── */
  const addRule = (r: Omit<MyRule, 'id'>, said: string) => {
    const id = `r${nid()}`;
    setRules((rs) => [...rs, { ...r, id }]);
    push(me(said), { t: 'rule', rid: id });
    if (step === 'conf') setStep('rules');
  };
  const setStrict = (id: string, v: Strict) => setRules((rs) => rs.map((r) => (r.id === id ? { ...r, strict: v } : r)));
  const removeRule = (id: string) => setRules((rs) => rs.map((r) => (r.id === id ? { ...r, removed: true } : r)));

  /* ── Step 4: conflict check ── */
  const analyse = () => {
    if (!parts) return;
    push(me('That’s all, check for conflicts'));
    setStep('busy');
    const presets = presetsOn;
    const off = offNow;
    const nRules = LOCKED_RULES.length + POLICY_RULES.length - policyOff.length + (LAST_RULES.length - KEEP_OFF[keep ?? 'all'].length) + liveRules.length;
    timer.current = window.setTimeout(() => {
      const base = allPlacements(FULL_CYCLE);
      const next = planOf(parts, { presets, off, seat, overflow: 'next' }, base);
      const allowPl = buildSchedule(parts, { presets, off, seat, overflow: 'allow' }, base);
      const allow = planOf(parts, { presets, off, seat, overflow: 'allow' }, base);
      const soft = Object.entries(allowPl).filter(([id, p]) => {
        const want = preferredSlot(id, presets);
        return want && p.slot !== want;
      }).length;
      const multi = Object.values(allowPl).filter((p) => p.rooms.length > 1).length;
      // Recommend whichever way places more exams
      setOverflow(allow.st.scheduled > next.st.scheduled ? 'allow' : 'next');
      push({ t: 'conf', p: { parts, rulesTested: nRules, sameSeat: presets.includes('sameseat'), multi, soft, next, allow } });
      setStep('conf');
    }, 900);
  };
  const backToRules = () => {
    push(me('Go back and edit setup'), say('Sure. Change a rule above, add one below, or turn a policy rule off for this timetable. Then check for conflicts again.'));
    setStep('rules');
  };
  const lastConf = [...turns].reverse().find((t): t is Extract<Turn, { t: 'conf' }> => t.t === 'conf')?.p;
  const planNow = lastConf ? (lastConf.soft > 0 && overflow === 'allow' ? lastConf.allow : lastConf.next) : null;
  const explain = () => {
    if (!lastConf || !planNow) return;
    const st = planNow.st;
    push(
      me('Explain the numbers'),
      say(
        <>
          <p className="body-md text-primary">How I got these numbers:</p>
          <KaiBullets
            items={[
              `${st.inScope} exams are in scope for ${lastConf.parts.join(' and ')}. ${st.scheduled} have a day, a slot, rooms and invigilators.`,
              `Each slot can use about ${Math.round(SLOT_CAP * 100)}% of the ${num(TOTAL_SEATS)} seats, so at most ${num(Math.floor(TOTAL_SEATS * SLOT_CAP))} students sit at once.`,
              'Core exams of the same cohort and group never share a slot, so no student has two exams at once.',
              `That takes ${num(st.bookings)} room bookings and ${num(st.duties)} invigilator duties, one invigilator per room.`,
              `${planNow.unplaced.length} exam${planNow.unplaced.length === 1 ? '' : 's'} can’t be placed under any arrangement of your rules. Each gets a suggested fix in the draft.`,
            ]}
          />
        </>,
      ),
    );
  };
  const showWaiting = () => {
    if (!planNow) return;
    const st = planNow.st;
    push(
      me('Show the students who are waiting'),
      say(
        <>
          <p className="body-md text-primary">
            {num(st.students - st.fully)} students are waiting on {planNow.unplaced.length} exam{planNow.unplaced.length === 1 ? '' : 's'}:
          </p>
          <KaiBullets
            items={planNow.unplaced.map((u) => (
              <>
                <b>{u.code}</b> {u.name} · {num(u.students)} students in {u.cohort}
              </>
            ))}
          />
          <p className="body-sm text-secondary">Everyone else has all their exams placed.</p>
        </>,
      ),
    );
  };
  const createDraft = () => {
    if (!lastConf) return;
    const cfg = cfgNow();
    createDrafts(FULL_CYCLE, lastConf.parts, cfg);
    const placed = (overflow === 'allow' && lastConf.soft > 0 ? lastConf.allow : lastConf.next).st.scheduled;
    logAudit({
      area: 'Examinations',
      action: 'Created a draft exam timetable with KAI',
      record: CYCLE.name,
      detail: `${lastConf.parts.join(' and ')} · ${cfg.presets.map(ruleLabel).join(', ') || 'no extra rules'}${cfg.off.length ? ` · off for this timetable: ${cfg.off.map(ruleLabel).join(', ')}` : ''}`,
    });
    nav(`/admin/exams/cycles/${FULL_CYCLE}/draft`, { state: { toast: `Draft v1 created · ${placed} exams placed · nothing is published` } });
  };

  /* ── Typed answers ── */
  const onSend = (text: string) => {
    const t = text.toLowerCase();
    if (step === 'scope' || step === 'cohort') {
      if (/\b(whole|all|entire|both|everything)\b/.test(t) && !busyPart('PG') && !busyPart('UG')) return pickScope('ALL');
      if (/\bpg\b|post.?grad/.test(t) && !busyPart('PG')) return pickScope('PG');
      if (/\bug\b|under.?grad/.test(t) && !busyPart('UG')) return pickScope('UG');
      const hits = COHORTS.filter((c) => {
        const first = c.name.split(/[ /]/)[0].toLowerCase();
        const yearHit = /year\s*(\d)|(\d)(?:st|nd|rd|th) year|first|second|third|fourth/.exec(t);
        const nameHit = t.includes(first);
        if (/fourth|4th|year\s*4/.test(t) && c.id === 'ug4') return true;
        if (!nameHit) return false;
        if (!yearHit) return true;
        const y = Number(yearHit[1] ?? yearHit[2]) || ({ first: 1, second: 2, third: 3, fourth: 4 } as Record<string, number>)[yearHit[0]];
        return c.name.includes(String(y));
      });
      if (hits.length) {
        setCohorts(hits.map((c) => c.id));
        push(me(text), ...(step === 'scope' ? [{ t: 'cohort' } as TurnBody] : [say(`I ticked ${hits.map((c) => c.name).join(', ')}. Continue when it looks right.`)]));
        setStep('cohort');
        return;
      }
      push(me(text), say('I couldn’t match that to a program or year. Pick one of the options, or name one, for example “BBA year 1”.'));
      return;
    }
    if (step === 'prev') {
      if (/fresh|none|no rules/.test(t)) return pickKeep('fresh', text);
      if (/2|two|limit|per day|a day/.test(t)) return pickKeep('noday', text);
      if (/timing|time|slot/.test(t)) return pickKeep('timing', text);
      pickKeep('all', text);
      push(say('I kept last cycle’s rules. Tell me below what to change or add.'));
      return;
    }
    if (step === 'rules' || step === 'conf') return addRule(interpret(text), text);
  };

  /* ── Scroll the newest turn into view ── */
  const scroller = useRef<HTMLDivElement>(null);
  const thread = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const box = scroller.current;
    const last = thread.current?.lastElementChild as HTMLElement | null;
    if (!box || !last || turns.length === 0) return;
    const top = last.offsetTop - box.offsetTop - 16;
    const fitsBelow = last.offsetHeight < box.clientHeight - 32;
    box.scrollTo({ top: fitsBelow ? box.scrollHeight : top, behavior: 'smooth' });
  }, [turns.length, step]);

  /* ── Side panel ── */
  const railRules: AgentRule[] = [
    ...liveRules.map((r) => ({ id: r.id, text: r.text, tag: 'Added by you', tone: 'ai' as const })),
    ...LOCKED_RULES.map((r) => ({ id: r.id, text: r.label, tag: 'Always', tone: 'neutral' as const })),
    ...POLICY_RULES.map((r) => (policyOff.includes(r.id) ? { id: r.id, text: r.label, tag: 'Off', tone: 'warning' as const } : { id: r.id, text: r.label, tag: 'Always', tone: 'neutral' as const })),
    ...LAST_RULES.filter((r) => !KEEP_OFF[keep ?? 'all'].includes(r.id)).map((r) => ({ id: r.id, text: r.label, tag: 'Last cycle', tone: 'info' as const })),
  ];
  const scopeExams = parts ? examsIn(parts).length : EXAMS.length;
  const scopeStudents = studentsIn(parts ?? LEVELS);

  const stepIdx = { scope: 0, cohort: 0, prev: 1, rules: 2, busy: 3, conf: 3 }[step];
  const placeholder = {
    scope: 'Or type your answer, for example “MBA first year only”',
    cohort: 'Or describe it, for example “all fourth years”',
    prev: 'Or tell me what to change',
    rules: 'Type a rule in your own words, for example “No exams on 03 Feb, convocation”',
    conf: 'Ask about a conflict or add a rule',
    busy: 'KAI is checking…',
  }[step];

  /* ── Pieces ── */
  const scopeOptions: AgentOption[] = [
    { value: 'ALL', label: 'All programs', hint: `${EXAMS.length} exams`, disabled: busyPart('PG') || busyPart('UG') },
    { value: 'PG', label: 'PG programs', hint: busyPart('PG') ? 'Already has a draft' : `${PG_N} exams`, disabled: busyPart('PG') },
    { value: 'UG', label: 'UG programs', hint: busyPart('UG') ? 'Already has a draft' : `${UG_N} exams`, disabled: busyPart('UG') },
    { value: 'COH', label: 'Choose programs or years…', hint: 'Pick cohorts from a list' },
  ];
  const scopeChips = (
    <AnswerChips label="Programs to schedule" options={scopeOptions} onPick={([v]) => (v === 'COH' ? openCohorts() : pickScope(v as 'ALL' | 'PG' | 'UG'))} />
  );

  const quickPick = (ids: string[], said: string) => {
    setCohorts(ids);
    push(me(said), say(`I ticked ${ids.map((id) => cohortOf(id).name).join(', ')}. Continue when it looks right.`));
  };
  const cohortChips = (
    <div className={s.opts}>
      <Button variant="primary" size="sm" disabled={!cohorts.length} onClick={confirmCohorts}>
        Continue with {cohorts.length} selected
      </Button>
      <button type="button" className={cx('label-sm', s.opt)} onClick={() => quickPick(COHORTS.filter((c) => c.level === 'PG').map((c) => c.id), 'Only PG cohorts')}>
        Only PG cohorts
      </button>
      <button type="button" className={cx('label-sm', s.opt)} onClick={() => quickPick(['mba1', 'mamsc', 'bba1'], 'Only first years')}>
        Only first years
      </button>
      <button type="button" className={cx('label-sm', s.opt)} onClick={() => quickPick(['ug4'], 'Only fourth years')}>
        Only fourth years
      </button>
    </div>
  );

  const keepChips = (
    <AnswerChips
      label="Keep last cycle’s rules"
      options={[
        { value: 'all', label: 'Keep all of them', kai: 'They worked last cycle' },
        { value: 'noday', label: 'Keep slots, drop the 2-a-day limit' },
        { value: 'timing', label: 'Change the slot timings', hint: SLOTS.map((x) => `${x.label} ${x.time}`).join(' · ') },
        { value: 'fresh', label: 'Start fresh', hint: 'Physical limits only' },
      ]}
      onPick={([v]) => pickKeep(v as Keep)}
    />
  );

  const showPgWeek = !parts || parts.includes('PG');
  const ruleChips = (
    <AnswerChips
      label="Rules to add"
      options={PRESET_IDS.filter((k) => k !== 'pgweek' || showPgWeek).map((k) => ({
        value: k,
        label: PRESET_RULES.find((r) => r.id === k)!.label,
        hint: hasRule(k) ? 'Added' : PRESET_RULES.find((r) => r.id === k)!.why,
        disabled: hasRule(k),
        kai: k === 'pgweek' && !hasRule(k) ? true : undefined,
      }))}
      onPick={([k]) => addRule(presetRule(k as PresetId), PRESET_RULES.find((r) => r.id === k)!.label)}
      extra={
        <Button variant="primary" onClick={analyse} icon="check">
          That’s all, check for conflicts
        </Button>
      }
    />
  );

  const confChips = (
    <div className={s.opts}>
      <Button variant="primary" onClick={createDraft}>
        Create draft with these choices
      </Button>
      <button type="button" className={cx('label-sm', s.opt)} onClick={backToRules}>
        Go back and edit setup
      </button>
      <button type="button" className={cx('label-sm', s.opt)} onClick={explain}>
        Explain the numbers
      </button>
      <button type="button" className={cx('label-sm', s.opt)} onClick={showWaiting}>
        Show the students who are waiting
      </button>
    </div>
  );

  const pg = examsIn(['PG']);
  const intro = (live: boolean) => (
    <KaiMsg key="intro">
      <label className={s.field}>
        <span className="label-md text-primary">Exam cycle</span>
        <SelectField
          label="Exam cycle"
          value={FULL_CYCLE}
          className={s.cycleSelect}
          onChange={(v) => v !== FULL_CYCLE && setCycleNote(true)}
          options={CYCLES.map((c) => ({ value: c.id, label: c.name }))}
        />
      </label>
      {cycleNote && <AgentNote tone="warning">Only the END-ODD-26 cycle has full data in this prototype, so I’ll stay on it.</AgentNote>}
      <p className="body-md text-primary">
        For <b>{CYCLE.name}</b> I pulled this cycle’s data from Salesforce, only records dated {CYCLE.dates}:
      </p>
      <KaiBullets
        items={[
          `${EXAMS.length} exams across ${COHORTS.length} cohorts: ${pg.length} PG, ${EXAMS.length - pg.length} UG`,
          `${num(studentsIn(LEVELS))} eligible students`,
          `${ROOMS.length} rooms with ${num(TOTAL_SEATS)} seats, and ${FACULTY.length} faculty who can invigilate`,
          '24 class sessions fall inside the exam window and are skipped',
        ]}
      />
      <p className={cx('body-md text-primary', s.ask)}>For which programs should I build the exam timetable?</p>
      {live && step === 'scope' && scopeChips}
    </KaiMsg>
  );

  const cohortTable = (live: boolean, key: number) => {
    const editable = step === 'cohort';
    return (
    <KaiMsg key={key}>
      <p className="body-md text-primary">Here’s how the exams split by program and year. Tick what I should schedule now.</p>
      <div className={cx(tb.wrap, s.tableWrap)}>
        <table className={cx(tb.table, tb.dense)}>
          <thead>
            <tr>
              <th className={s.checkCol}>
                <Checkbox
                  aria-label="Select all programs"
                  checked={cohorts.length === COHORTS.length}
                  indeterminate={cohorts.length > 0 && cohorts.length < COHORTS.length}
                  disabled={!editable}
                  onChange={(e) => setCohorts(e.target.checked ? COHORTS.filter((c) => !busyPart(c.level)).map((c) => c.id) : [])}
                />
              </th>
              <th>Program · year</th>
              <th className={s.num}>Exams</th>
              <th className={s.num}>Students</th>
              <th className={s.hideS}>What I noticed</th>
            </tr>
          </thead>
          <tbody>
            {COHORTS.map((c) => (
              <tr key={c.id}>
                <td className={s.checkCol}>
                  <Checkbox
                    aria-label={c.name}
                    checked={cohorts.includes(c.id)}
                    disabled={!editable || busyPart(c.level)}
                    onChange={(e) => setCohorts((cs) => (e.target.checked ? [...cs, c.id] : cs.filter((x) => x !== c.id)))}
                  />
                </td>
                <td>
                  <span className={s.cohortName}>
                    <LevelTile level={c.level} />
                    {c.name}
                    {busyPart(c.level) && <Badge tone="warning">Draft exists</Badge>}
                  </span>
                </td>
                <td className={s.num}>{c.exams}</td>
                <td className={s.num}>{num(c.students)}</td>
                <td className={cx(s.hideS, 'text-secondary')}>{c.note ?? ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {live && step === 'cohort' && cohortChips}
    </KaiMsg>
    );
  };

  const prevMsg = (turn: Extract<Turn, { t: 'prev' }>, live: boolean) => {
    const n = examsIn(parts ?? LEVELS).length;
    const editable = step === 'prev' || step === 'rules';
    return (
      <KaiMsg key={turn.id}>
        <p className="body-md text-primary">
          Got it: <b>{turn.label}</b>, {num(n)} exams.{turn.partial ? ' The rest of the cycle stays unscheduled; you can do it later.' : ''}
        </p>
        {turn.cohortNote && <p className="body-sm text-secondary">{turn.cohortNote}</p>}
        <p className="body-md text-primary">
          Last cycle (<b>Mid-Term Examinations – October 2026</b>) used these rules:
        </p>
        <div className={s.ruleList}>
          {LAST_RULES.map((r) => (
            <div key={r.id} className={s.lastRule}>
              <Badge tone="info">Last cycle</Badge>
              <span className="body-sm text-primary">{r.label}</span>
            </div>
          ))}
        </div>
        <p className="body-md text-primary">
          I’ll also follow your overall rules. The physical limits are always on. Turn off a policy rule <b>for this timetable only</b>?
        </p>
        <ul className={s.policy}>
          {LOCKED_RULES.map((r) => (
            <li key={r.id} className={s.policyRow}>
              <span className={s.lock} aria-hidden="true">
                <Icon name="lock" size={16} />
              </span>
              <span className="body-sm text-primary">{r.label}</span>
              <Badge tone="neutral">Always on</Badge>
            </li>
          ))}
          {POLICY_RULES.map((r) => {
            const off = policyOff.includes(r.id);
            return (
              <li key={r.id} className={s.policyRow}>
                <Switch label={`Follow: ${r.label}`} checked={!off} disabled={!editable} onChange={(on) => setPolicyOff((o) => (on ? o.filter((x) => x !== r.id) : [...o, r.id]))} />
                <span className="body-sm text-primary">{r.label}</span>
                {off ? <Badge tone="warning">Off for this timetable · logged</Badge> : <span className="body-xs text-tertiary">On</span>}
              </li>
            );
          })}
        </ul>
        {live && step === 'prev' && (
          <>
            <p className={cx('body-md text-primary', s.ask)}>Keep last cycle’s rules?</p>
            {keepChips}
          </>
        )}
      </KaiMsg>
    );
  };

  const ruleMsg = (turn: Extract<Turn, { t: 'rule' }>) => {
    const r = rules.find((x) => x.id === turn.rid);
    if (!r) return null;
    if (r.removed)
      return (
        <KaiMsg key={turn.id} tone="quiet">
          <p className="body-sm text-secondary">Removed: {r.text}</p>
        </KaiMsg>
      );
    return (
      <KaiMsg key={turn.id}>
        <p className="body-md text-primary">Here’s how I understood that. Check it before I use it:</p>
        <AgentRuleCard text={r.text} applies={r.applies} strict={r.strict} onStrict={(v) => setStrict(r.id, v)} onRemove={() => removeRule(r.id)} />
        {r.key === 'custom' && <p className="body-sm text-secondary">I don’t have a built-in check for this one yet, so I’ll treat it as a preference and flag any exam that breaks it in the draft.</p>}
        {r.key === 'blackout' && <p className="body-sm text-secondary">I’ll flag any exam on that day in the draft so you can move it before you publish.</p>}
      </KaiMsg>
    );
  };

  const confMsg = (turn: Extract<Turn, { t: 'conf' }>, live: boolean) => {
    const p = turn.p;
    const plan = p.soft > 0 && overflow === 'allow' ? p.allow : p.next;
    const st = plan.st;
    const decisions = (p.sameSeat ? 1 : 0) + (p.soft > 0 ? 1 : 0);
    const active = live && step === 'conf';
    return (
      <KaiMsg key={turn.id}>
        <p className="body-md text-primary">
          I tested {p.rulesTested} rules against {st.inScope} exams before building anything:
        </p>
        <AgentStats
          items={[
            { label: 'Exams placed', value: st.scheduled, tone: 'success' },
            { label: 'Hard-rule clashes', value: st.conflicts, tone: st.conflicts ? 'danger' : 'success' },
            { label: 'Need a decision', value: decisions, tone: decisions ? 'warning' : 'neutral' },
            { label: 'Won’t fit', value: plan.unplaced.length, tone: plan.unplaced.length ? 'warning' : 'neutral' },
          ]}
        />
        <p className="body-sm text-primary">
          <b>Students:</b> {num(st.fully)} of {num(st.students)} have all their exams placed · {num(st.students - st.fully)} are waiting on the {plan.unplaced.length} exam
          {plan.unplaced.length === 1 ? '' : 's'} that won’t fit · 0 have two exams at once.
        </p>
        {p.sameSeat && (
          <AgentChoice
            name={`seat-${turn.id}`}
            title="Same seat for every exam vs. exams in different rooms"
            body={`${p.multi} exams need more than one room, so a student’s room can change between exams. A fixed seat only works if each student keeps one home room.`}
            value={seat}
            disabled={!active}
            onChange={(v) => setSeat(v as 'home' | 'keep')}
            options={[
              { value: 'home', label: 'Give each student one home room and seat', hint: 'More room bookings · 0 clashes', recommended: true },
              { value: 'keep', label: 'Keep the seat number, let the room change', hint: 'No extra bookings' },
            ]}
          />
        )}
        {p.soft > 0 && (
          <AgentChoice
            name={`overflow-${turn.id}`}
            title={`${p.soft} exam${p.soft === 1 ? '' : 's'} can’t follow your “Prefer” slot rules`}
            body="Some slots run out of seats for the exams that prefer them."
            value={overflow}
            disabled={!active}
            onChange={(v) => setOverflow(v as 'next' | 'allow')}
            options={[
              {
                value: 'next',
                label: 'Keep them in their preferred slot on a later day',
                hint: `${p.next.st.scheduled} exams placed${p.allow.st.scheduled > p.next.st.scheduled ? ` · ${p.allow.st.scheduled - p.next.st.scheduled} more wait in the backlog` : ''}`,
                recommended: p.allow.st.scheduled <= p.next.st.scheduled,
              },
              { value: 'allow', label: 'Allow them in the other slot', hint: `${p.allow.st.scheduled} exams placed`, recommended: p.allow.st.scheduled > p.next.st.scheduled },
            ]}
          />
        )}
        {plan.unplaced.length > 0 && (
          <>
            <AgentChoice
              name={`unfit-${turn.id}`}
              title={`${plan.unplaced.length} exam${plan.unplaced.length === 1 ? '' : 's'} won’t fit with any rules`}
              body={
                <ul className={s.unfit}>
                  {plan.unplaced.map((u) => (
                    <li key={u.id}>
                      <b>{u.code}</b> {u.name}: {u.reason}
                    </li>
                  ))}
                </ul>
              }
            />
            <p className="body-sm text-secondary">They’ll wait in the draft’s backlog with a suggested fix for each.</p>
          </>
        )}
        <AgentNote>This is a preview. Nothing is published.</AgentNote>
        {active && confChips}
      </KaiMsg>
    );
  };

  const last = turns[turns.length - 1];
  const owns = (t: Turn | undefined) =>
    !t ? step === 'scope' : (t.t === 'cohort' && step === 'cohort') || (t.t === 'prev' && step === 'prev') || (t.t === 'conf' && step === 'conf');

  // The current question, repeated at the end when other messages came after it
  const tail = (() => {
    if (step === 'busy') return <KaiThinking key="busy" label="Checking your rules against every exam, room and invigilator…" />;
    if (step === 'rules')
      return (
        <KaiMsg key="ask">
          <p className={cx('body-md text-primary', s.ask)}>What else should I follow for this cycle?</p>
          <p className="body-sm text-secondary">Anything about dates, slots, cohorts, seating or invigilators. Pick one or type your own.</p>
          {ruleChips}
        </KaiMsg>
      );
    if (owns(last)) return null;
    const q = {
      scope: ['For which programs should I build the exam timetable?', scopeChips],
      cohort: ['Tick the cohorts in the table above, then continue.', cohortChips],
      prev: ['Keep last cycle’s rules?', keepChips],
      conf: ['What next?', confChips],
    }[step];
    return (
      <KaiMsg key="tail">
        <p className={cx('body-md text-primary', s.ask)}>{q[0]}</p>
        {q[1]}
      </KaiMsg>
    );
  })();

  const lastIdx = turns.length - 1;
  const live = (i: number) => i === lastIdx;

  return (
    <div className={s.page}>
      <header className={s.head}>
        <BackLink to={EXIT}>Exam timetable</BackLink>
        <div className={s.headRow}>
          <div className={s.title}>
            <span className={s.avatar} aria-hidden="true">
              <Icon name="sparkles" size={20} />
            </span>
            <div className={s.titleText}>
              <h1 className="heading-md text-primary">Create the exam timetable with KAI</h1>
              <p className="body-sm text-secondary">
                {CYCLE.name} · {CYCLE.dates}
              </p>
            </div>
          </div>
          <Button size="sm" onClick={() => nav(EXIT)}>
            Save &amp; exit
          </Button>
        </div>
        <div className={s.steps}>
          <Stepper steps={STEPS} current={stepIdx} />
        </div>
      </header>

      <div className={s.body}>
        <div className={s.chat}>
          <div ref={scroller} className={s.scroll}>
            <div ref={thread} className={s.thread} role="log" aria-live="polite" aria-relevant="additions" aria-label="Conversation with KAI">
              {intro(turns.length === 0)}
              {turns.map((t, i) => {
                if (t.t === 'me') return <MeMsg key={t.id}>{t.text}</MeMsg>;
                if (t.t === 'say')
                  return (
                    <KaiMsg key={t.id}>
                      {typeof t.body === 'string' ? <p className="body-md text-primary">{t.body}</p> : t.body}
                    </KaiMsg>
                  );
                if (t.t === 'cohort') return cohortTable(live(i), t.id);
                if (t.t === 'prev') return prevMsg(t, live(i));
                if (t.t === 'rule') return ruleMsg(t);
                return confMsg(t, live(i));
              })}
              {tail}
            </div>
          </div>
          <div className={s.composer}>
            <Composer key={step} placeholder={placeholder} onSend={onSend} disabled={step === 'busy'} />
          </div>
        </div>

        <aside className={s.side} aria-label="Data KAI is using">
          <AgentRail
            source={`Only Salesforce records dated ${CYCLE.dates}`}
            tiles={[
              { label: 'Exams', value: num(scopeExams) },
              { label: 'Students', value: num(scopeStudents) },
              { label: 'Rooms', value: ROOMS.length },
              { label: 'Faculty', value: FACULTY.length },
            ]}
            scope={[{ label: 'Scope', value: scopeLabel ?? undefined }]}
            rules={railRules}
            footnote="Nothing is created until KAI has checked every rule for conflicts and you’ve seen the preview."
          />
        </aside>
      </div>
    </div>
  );
}
