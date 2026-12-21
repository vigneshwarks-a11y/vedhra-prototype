import { Fragment, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Dialog, SegmentedControl, Switch } from '@/components/controls';
import {
  AgentChoice,
  AgentLoader,
  AgentNote,
  AgentRuleCard,
  AgentStats,
  AgentSuccess,
  AgentThread,
  AgentWorkspace,
  AnswerChips,
  KaiBullets,
  KaiMsg,
  KaiThinking,
  MeMsg,
  useKaiPace,
  type AgentOption,
  type AgentRule,
} from '@/components/kai/AgentWorkspace';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import {
  CLASS_OVERLAPS,
  COHORTS,
  CYCLES,
  DAYS,
  EXAMS,
  FACULTY_COUNT,
  INST_RULES,
  LAST_CYCLE,
  LAST_RULES,
  OFF_REASONS,
  PRESETS,
  ROOMS,
  SEATS,
  SLOTS,
  cohortById,
  dayLabel,
  fmt,
  interpretRule,
  planStats,
  schedule,
  scopeCohorts,
  scopeLevels,
  scopedExams,
  type Level,
  type Placed,
  type Rule,
  type Scope,
} from '@/data/examTimetable.sample';
import { getTimetableState, pauseFlow, saveRecord, useTimetableStore, type Flow, type Turn } from './timetableStore';
import s from './timetable.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const CYCLE = CYCLES[0];
const STEPS = ['What to schedule', 'Last cycle’s rules', 'Your rules', 'Conflicts & preview'];
const STEP_OF: Record<Flow['step'], number> = { scope: 0, cohort: 0, prev: 1, rules: 2, busy: 3, conf: 3, gen: 3, preview: 3, saved: 4, done: 4 };
const PLACEHOLDER: Partial<Record<Flow['step'], string>> = {
  scope: 'Or type your answer, e.g. “MBA first year only”',
  cohort: 'Or describe it, e.g. “all fourth years”',
  prev: 'Or tell me what to change',
  rules: 'Type a rule in your own words, e.g. “No exams on 3 Feb · convocation”',
  conf: 'Ask about a conflict or add a rule',
  busy: 'KAI is checking…',
  gen: 'KAI is building the draft…',
};
const PRESET_CHIPS: { key: keyof typeof PRESETS; label: string; pg?: boolean }[] = [
  { key: 'firstyear', label: 'Morning for first years, afternoon for the rest' },
  { key: 'core', label: 'Core subjects in the morning, electives in the afternoon' },
  { key: 'seat', label: 'Same seat for a student in every exam' },
  { key: 'pgweek', label: 'PG exams finish in the first week', pg: true },
  { key: 'nosat', label: 'No exams on Saturdays' },
];

const PG = EXAMS.filter((e) => e.lvl === 'PG').length;
const UG = EXAMS.filter((e) => e.lvl === 'UG').length;
const ALL_STUDENTS = COHORTS.reduce((a, c) => a + c.size, 0);

function freshFlow(): Flow {
  return { step: 'scope', log: [], cycle: CYCLE.id, scope: null, scopeLabel: '', cohorts: [], kept: '', rules: [], removed: [], draftOff: {}, decisions: {}, awaitingSlots: false, fixed: {}, version: 0, nextRule: 1 };
}
const labelForScope = (kind: Scope['kind'], cohorts: string[]) =>
  kind === 'ALL' ? 'All programs' : kind === 'PG' ? 'PG programs' : kind === 'UG' ? 'UG programs' : cohorts.length === COHORTS.length ? 'All programs' : cohorts.length > 2 ? `${cohorts.length} programs` : cohorts.map((id) => cohortById(id).name).join(', ');

/**
 * Create the exam timetable with KAI (faculty · exam cell), route /exams/timetable/new. Full-screen agent workspace:
 * what to schedule → last cycle’s rules → your rules → conflicts & preview → draft → publish. KAI states what it pulled,
 * asks one question at a time, checks every rule before generating, and publishes nothing until “Confirm & publish”.
 */
export function ExamTimetableKai() {
  usePageBreadcrumb('Exams & evaluation / Exams / Create timetable with KAI');
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const store = useTimetableStore();
  const pace = useKaiPace(750);

  const [F, setF] = useState<Flow>(() => {
    const st = getTimetableState();
    if (params.get('view') === 'draft' && st.record) return { ...st.record.flow, step: 'preview' };
    if (st.paused && !params.get('scope')) return { ...st.paused, log: [...st.paused.log, { k: 'kai', text: 'Welcome back. I kept your answers and rules, so we can carry on from here.' }] };
    return freshFlow();
  });
  const [started, setStarted] = useState(F.step !== 'scope' || F.log.length > 0);
  const [offAsk, setOffAsk] = useState<{ id: string; reason: string } | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [week, setWeek] = useState<'w1' | 'w2'>('w1');
  const [openCell, setOpenCell] = useState<string | null>(null);
  const [showChat, setShowChat] = useState(false);
  const [published, setPublished] = useState<{ label: string; placed: number; rooms: number; duties: number; backlog: number; rest: Level[] } | null>(null);

  // First visit: KAI “thinks” for a moment, then says what it pulled
  useEffect(() => {
    if (started) return;
    pace.say(() => setStarted(true), 700);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Preset scope from “Schedule UG with KAI”
  useEffect(() => {
    const preset = params.get('scope');
    if ((preset === 'PG' || preset === 'UG') && started && F.step === 'scope' && !F.log.length) pickScope(preset);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [started]);

  const up = (fn: (f: Flow) => Flow) => setF(fn);
  const push = (...turns: Turn[]) => up((f) => ({ ...f, log: [...f.log, ...turns] }));
  const locked = (l: Level) => store.levels[l] !== 'none' && !(params.get('view') === 'draft');

  const activeRules = useMemo(() => F.rules.filter((r) => !F.removed.includes(r.id)), [F.rules, F.removed]);
  const baseRules = INST_RULES.filter((r) => !F.draftOff[r.id]);
  const has = (k: Rule['key']) => activeRules.some((r) => r.key === k);
  const result = useMemo(() => (F.scope ? schedule(F.scope, activeRules, F.fixed) : null), [F.scope, activeRules, F.fixed]);
  const stats = result && F.scope ? planStats(F.scope, result.plan) : null;
  const slotTimes = useMemo(() => {
    const slotRule = activeRules.find((r) => r.key === 'slots');
    const m = slotRule ? [...slotRule.text.matchAll(/(\d{1,2}[:.]\d{2})\s*[–-]\s*(\d{1,2}[:.]\d{2})/g)] : [];
    return m.length >= 2 ? [`${m[0][1]}–${m[0][2]}`, `${m[1][1]}–${m[1][2]}`] : SLOTS.map((x) => x.time);
  }, [activeRules]);

  /* ── Steps ── */
  const toPrev = (scope: Scope, label: string, meText: string) => {
    const n = scopedExams(scope).length;
    up((f) => ({ ...f, scope, scopeLabel: label, log: [...f.log, { k: 'me', text: meText }] }));
    pace.say(() => up((f) => ({ ...f, step: 'prev', log: [...f.log, { k: 'prev', label, exams: n, partial: scope.kind !== 'ALL' }] })));
  };
  function pickScope(kind: Scope['kind']) {
    if (kind === 'COH') {
      const def = COHORTS.filter((c) => c.lvl === 'PG' && !locked('PG')).map((c) => c.id);
      up((f) => ({ ...f, cohorts: def.length ? def : COHORTS.filter((c) => !locked(c.lvl)).map((c) => c.id), log: [...f.log, { k: 'me', text: 'Choose programs or years' }] }));
      pace.say(() => up((f) => ({ ...f, step: 'cohort', log: [...f.log, { k: 'cohort' }] })));
      return;
    }
    const label = labelForScope(kind, []);
    toPrev({ kind, cohorts: [] }, label, kind === 'ALL' ? `All programs · ${EXAMS.length} exams` : label);
  }
  const cohOk = () => {
    const sel = F.cohorts;
    if (!sel.length) return;
    const all = sel.length === COHORTS.length;
    const scope: Scope = all ? { kind: 'ALL', cohorts: [] } : { kind: 'COH', cohorts: sel };
    toPrev(scope, labelForScope(scope.kind, sel), all ? 'All programs' : `Continue with ${sel.length} program${sel.length > 1 ? 's' : ''}`);
  };
  const ruleFrom = (f: Flow, r: Omit<Rule, 'id' | 'kind'>, kind: Rule['kind'] = 'you'): Rule => ({ ...r, kind, id: `r${f.nextRule}` });
  const prevKeep = (v: 'all' | 'some' | 'slots' | 'none', text: string) => {
    up((f) => {
      let next = f.nextRule;
      const rules = v === 'none' ? [] : LAST_RULES.filter((r) => v !== 'some' || r.key !== 'maxday').map((r) => ({ ...r, id: `r${next++}` }));
      const kept = v === 'all' ? 'Kept all 3' : v === 'some' ? 'Kept 2 of 3' : v === 'slots' ? 'Kept all 3 · new slot times' : 'Started fresh';
      return { ...f, rules: [...rules, ...f.rules.filter((r) => r.kind === 'you')], kept, nextRule: next, log: [...f.log, { k: 'me', text }] };
    });
    pace.say(() =>
      up((f) => ({
        ...f,
        step: 'rules',
        awaitingSlots: v === 'slots',
        log: v === 'slots' ? [...f.log, { k: 'kai', text: 'Sure. Tell me the new timings, e.g. “Morning 09:00–12:00, afternoon 14:30–17:30”. I’ll update the slot rule and check every exam still fits.' }] : f.log,
      })),
    );
  };
  const addRule = (r: Omit<Rule, 'id' | 'kind'>, said: string) => {
    push({ k: 'me', text: said });
    pace.say(() =>
      up((f) => {
        const rule = ruleFrom(f, r);
        return { ...f, step: 'rules', rules: [...f.rules, rule], nextRule: f.nextRule + 1, log: [...f.log, { k: 'rule', id: rule.id }] };
      }),
    );
  };
  const analyse = () => {
    push({ k: 'me', text: 'That’s all. Check for conflicts.' });
    up((f) => ({ ...f, step: 'busy' }));
    window.setTimeout(
      () =>
        up((f) => {
          if (f.step !== 'busy' || !f.scope) return f;
          const rules = f.rules.filter((r) => !f.removed.includes(r.id));
          const { plan, soft } = schedule(f.scope, rules, {});
          const st = planStats(f.scope, plan);
          const tested = INST_RULES.filter((r) => !f.draftOff[r.id]).length + rules.length;
          const seat = rules.some((r) => r.key === 'seat');
          return {
            ...f,
            step: 'conf',
            fixed: {},
            decisions: { seat: seat ? 'home' : undefined, cap: soft > 0 ? 'move' : undefined },
            log: [...f.log, { k: 'conf', tested, soft, seat, stats: st, backlog: plan.filter((e) => e.day == null).map((e) => ({ code: e.code, why: e.nofit ?? 'No slot left after your rules' })) }],
          };
        }),
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 200 : 1300,
    );
  };
  const generate = () => {
    push({ k: 'me', text: 'Create draft with these choices' }, { k: 'gen' });
    up((f) => ({ ...f, step: 'gen' }));
  };
  const onGenerated = () => {
    const next: Flow = { ...F, step: 'preview', version: F.version + 1 };
    setF(next);
    persist(next, 'draft');
  };
  const persist = (f: Flow, status: 'draft' | 'published') => {
    if (!f.scope) return;
    const rules = f.rules.filter((r) => !f.removed.includes(r.id));
    const { plan } = schedule(f.scope, rules, f.fixed);
    const st = planStats(f.scope, plan);
    const d = new Date();
    saveRecord({
      status,
      version: Math.max(1, f.version),
      scopeLabel: f.scopeLabel,
      levels: scopeLevels(f.scope),
      stats: { placed: st.placed, total: st.total, backlog: st.backlog, rooms: st.rooms, duties: st.duties, studs: st.studs, ok: st.ok },
      rulesCount: INST_RULES.filter((r) => !f.draftOff[r.id]).length + rules.length,
      savedAt: `today ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`,
      plan,
      flow: f,
    });
  };
  const say = (me: string, turn: Turn, step?: Flow['step']) => {
    push({ k: 'me', text: me });
    pace.say(() => up((f) => ({ ...f, step: step ?? f.step, log: [...f.log, turn] })));
  };

  /** Free text in the composer */
  const onType = (t: string) => {
    const low = t.toLowerCase();
    if (F.step === 'scope' || F.step === 'cohort') {
      if (/whole|\ball\b|entire|every/.test(low) && !/year|fourth|first/.test(low)) return locked('PG') || locked('UG') ? say(t, { k: 'kai', text: 'Part of this cycle already has a timetable, so I can’t do all programs. Pick PG or UG, or choose programs.' }) : pickScopeTyped('ALL', t);
      if (/\bpg\b|post ?grad/.test(low)) return pickScopeTyped('PG', t);
      if (/\bug\b|under ?grad/.test(low)) return pickScopeTyped('UG', t);
      const hits = COHORTS.filter((c) => {
        const n = c.name.toLowerCase();
        if (/fourth|4th|year 4|final year/.test(low)) return c.id === 'ug4';
        if (/first|1st|year 1/.test(low) && c.year !== 1) return false;
        if (/\bmba\b/.test(low)) return c.id === 'mba1';
        if (/m\.?tech/.test(low)) return c.id === 'mtech';
        if (/b\.?tech/.test(low)) return (/cse|computer/.test(low) ? c.id === 'cse3' : /ece|electronic/.test(low) ? c.id === 'ece3' : c.id === 'cse3' || c.id === 'ece3');
        if (/\bma\b/.test(low) && /psych/.test(low)) return c.id === 'mapsy';
        if (/\bba\b/.test(low) || /psych/.test(low)) return c.id === 'bapsy' || (/psych/.test(low) && !/\bba\b/.test(low) && c.id === 'mapsy');
        if (/first|1st/.test(low)) return c.year === 1;
        return n.split(' ')[0].length > 2 && low.includes(n.split(' ')[0]);
      }).filter((c) => !locked(c.lvl));
      if (hits.length) {
        push({ k: 'me', text: t });
        up((f) => ({ ...f, cohorts: hits.map((c) => c.id) }));
        pace.say(() => up((f) => ({ ...f, step: 'cohort', log: [...f.log, { k: 'cohort' }] })));
        return;
      }
      return say(t, { k: 'kai', text: 'I couldn’t match that to a program or year. Pick one of the options above, or name a program, e.g. “B.Tech CSE year 3”.' });
    }
    if (F.step === 'prev') {
      up((f) => {
        let next = f.nextRule;
        return { ...f, rules: LAST_RULES.map((r) => ({ ...r, id: `r${next++}` })), nextRule: next, kept: 'Kept all 3' };
      });
      return say(t, { k: 'kai', text: 'Noted. I kept last cycle’s rules; tell me below what to change or add.' }, 'rules');
    }
    if (F.step === 'rules' || F.step === 'conf') {
      if (F.awaitingSlots) {
        const m = [...t.matchAll(/(\d{1,2}[:.]\d{2})\s*(?:[–-]|to)\s*(\d{1,2}[:.]\d{2})/gi)];
        if (m.length >= 2) {
          const text = `Two slots: Morning ${m[0][1]}–${m[0][2]} · Afternoon ${m[1][1]}–${m[1][2]} (changed for this cycle)`;
          push({ k: 'me', text: t });
          pace.say(() =>
            up((f) => {
              const slot = f.rules.find((r) => r.key === 'slots');
              return { ...f, awaitingSlots: false, step: 'rules', rules: f.rules.map((r) => (r.key === 'slots' ? { ...r, text } : r)), log: [...f.log, slot ? { k: 'rule', id: slot.id } : { k: 'kai', text }] };
            }),
          );
          return;
        }
      }
      return addRule(interpretRule(t), t);
    }
  };
  const pickScopeTyped = (kind: Scope['kind'], said: string) => {
    if ((kind === 'PG' || kind === 'UG') && locked(kind)) return say(said, { k: 'kai', text: `${kind} programs already have a timetable this cycle. Pick the other level, or choose programs.` });
    const label = labelForScope(kind, []);
    toPrev({ kind, cohorts: [] }, label, said);
  };

  /* ── Change an earlier answer ── */
  const changeFrom = (target: 'scope' | 'prev') => {
    pace.cancel();
    if (target === 'scope') {
      up((f) => ({ ...freshFlow(), draftOff: f.draftOff, nextRule: f.nextRule }));
      return;
    }
    up((f) => {
      const at = f.log.findIndex((x) => x.k === 'prev');
      return { ...f, step: 'prev', rules: [], removed: [], kept: '', awaitingSlots: false, log: f.log.slice(0, at + 1) };
    });
  };

  /* ── Exit and publish ── */
  const exit = () => {
    pace.cancel();
    if (F.step === 'preview') {
      persist(F, 'draft');
      navigate('/exams', { state: { toast: `Draft ${F.version} saved. Open it from the exam timetable card.` } });
      return;
    }
    if (F.step === 'saved' || F.step === 'done') return navigate('/exams');
    if (F.log.length || F.scope) {
      const step = F.step === 'busy' ? 'rules' : F.step === 'gen' ? 'conf' : F.step;
      pauseFlow({ ...F, step, log: F.step === 'gen' ? F.log.filter((x) => x.k !== 'gen').slice(0, -1) : F.log });
      navigate('/exams', { state: { toast: 'KAI set-up saved. Resume it from the exam timetable card.' } });
      return;
    }
    navigate('/exams');
  };
  const confirmPublish = () => {
    if (!F.scope || !stats) return;
    persist(F, 'published');
    const st = getTimetableState();
    const rest = (['PG', 'UG'] as Level[]).filter((l) => st.levels[l] === 'none');
    setPublished({ label: F.scopeLabel, placed: stats.placed, rooms: stats.rooms, duties: stats.duties, backlog: stats.backlog, rest });
    setPublishOpen(false);
    up((f) => ({ ...f, step: 'done' }));
  };
  const restart = (level: Level) => {
    setPublished(null);
    setShowChat(false);
    setF(freshFlow());
    navigate(`/exams/timetable/new?scope=${level}`, { replace: true });
    pace.say(() => pickScope(level), 300);
  };

  /* ── Rail ── */
  const railRules: AgentRule[] = [
    ...baseRules.map((r) => ({ id: r.id, tag: 'Always', tone: 'neutral' as const, text: r.text })),
    ...INST_RULES.filter((r) => F.draftOff[r.id]).map((r) => ({ id: r.id, tag: 'Off here', tone: 'warning' as const, text: `${r.text} · ${F.draftOff[r.id]}` })),
    ...activeRules.map((r) => ({ id: r.id, tag: r.kind === 'last' ? 'Last cycle' : 'Added by you', tone: r.kind === 'last' ? ('success' as const) : ('ai' as const), text: r.text })),
  ];
  const sc = F.scope;
  const scEx = scopedExams(sc);
  const rail = {
    source: `Only Vedhra records dated ${CYCLE.from} to ${CYCLE.to}: exams, enrolments, rooms and faculty timetables`,
    tiles: [
      { value: fmt(scEx.length), label: 'exams' },
      { value: fmt(scopeCohorts(sc).reduce((a, c) => a + c.size, 0)), label: 'students' },
      { value: ROOMS.length, label: 'rooms' },
      { value: FACULTY_COUNT, label: 'faculty' },
    ],
    scope: [
      { label: 'Exam cycle', value: CYCLE.short },
      { label: 'Scope', value: F.scope ? F.scopeLabel : undefined },
      { label: 'Last cycle’s rules', value: F.kept || undefined },
      { label: 'Your rules', value: activeRules.some((r) => r.kind === 'you') ? `${activeRules.filter((r) => r.kind === 'you').length} added` : F.step === 'rules' || STEP_OF[F.step] >= 3 ? 'None added' : undefined },
    ],
    rules: railRules,
    footnote:
      F.step === 'preview' || F.step === 'saved'
        ? 'Nothing is published until you choose Confirm & publish. Students and faculty see nothing before that.'
        : F.step === 'done'
          ? 'Published. Changes need a new version; this one stays live until you publish the change.'
          : 'Nothing is generated until KAI has checked every rule for conflicts and you’ve seen the preview.',
  };

  const live = !pace.thinking;
  const lastIdx = (k: Turn['k']) => F.log.map((x) => x.k).lastIndexOf(k);
  const composer =
    F.step === 'preview' || F.step === 'saved' || F.step === 'done'
      ? false
      : { placeholder: PLACEHOLDER[F.step] ?? 'Or type your answer…', onSend: onType, disabled: !started || pace.thinking || F.step === 'busy' || F.step === 'gen' };

  /* ── Conversation ── */
  const intro = (
    <KaiMsg>
      <label className={s.field}>
        <span className="label-sm text-secondary">Exam cycle</span>
        <select
          className={cx('body-sm', s.select)}
          value={F.cycle}
          disabled={F.step !== 'scope'}
          onChange={(e) => {
            const v = e.target.value;
            if (v !== CYCLE.id) push({ k: 'kai', text: v === 'new' ? 'New exam cycles are set up by the exam cell with their dates, then they appear here for me to schedule.' : 'This prototype has data for the January cycle only, so I’ll stay on End-semester examinations · January 2027.' });
          }}
        >
          {CYCLES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
          <option value="new">+ Ask the exam cell to add a cycle…</option>
        </select>
      </label>
      <p className="body-md text-primary">
        For <b>{CYCLE.name}</b> I pulled this cycle’s data from Vedhra. Only records dated {CYCLE.from} to {CYCLE.to}:
      </p>
      <KaiBullets
        items={[
          `${EXAMS.length} exams across ${COHORTS.length} cohorts · ${PG} PG, ${UG} UG`,
          `${fmt(ALL_STUDENTS)} eligible students`,
          `${ROOMS.length} rooms (${fmt(SEATS)} seats) and ${FACULTY_COUNT} qualified faculty`,
          `${fmt(CLASS_OVERLAPS)} class sessions that overlap the exam window`,
        ]}
      />
      <p className="body-md text-primary">
        <b>For which programs should I build the exam timetable?</b> Parts already scheduled are marked; you can do the rest later.
      </p>
      {F.step === 'scope' && live && (
        <AnswerChips
          label="What to schedule"
          onPick={([v]) => pickScope(v as Scope['kind'])}
          options={[
            { value: 'ALL', label: `All programs · ${EXAMS.length} exams`, disabled: locked('PG') || locked('UG') },
            { value: 'PG', label: `PG programs · ${PG} exams`, hint: locked('PG') ? (store.levels.PG === 'published' ? 'Published' : 'Has a draft') : undefined, disabled: locked('PG') },
            { value: 'UG', label: `UG programs · ${UG} exams`, hint: locked('UG') ? (store.levels.UG === 'published' ? 'Published' : 'Has a draft') : undefined, disabled: locked('UG') },
            { value: 'COH', label: 'Choose programs or years…' },
          ]}
        />
      )}
    </KaiMsg>
  );

  const renderTurn = (t: Turn, i: number): ReactNode => {
    switch (t.k) {
      case 'me': {
        const firstMe = F.log.findIndex((x) => x.k === 'me');
        const prevAt = F.log.findIndex((x) => x.k === 'prev');
        const canChange = !['busy', 'gen', 'preview', 'saved', 'done'].includes(F.step) && !pace.thinking;
        const target = i === firstMe ? 'scope' : prevAt >= 0 && i === prevAt + 1 && F.kept ? 'prev' : null;
        return <MeMsg onChange={canChange && target ? () => changeFrom(target) : undefined} changeLabel={target === 'scope' ? 'Change what to schedule' : 'Change last cycle’s rules'}>{t.text}</MeMsg>;
      }
      case 'kai':
        return <KaiMsg tone="quiet">{t.text}</KaiMsg>;
      case 'cohort':
        return <CohortTurn live={F.step === 'cohort' && i === lastIdx('cohort') && live} sel={F.cohorts} setSel={(c) => up((f) => ({ ...f, cohorts: c }))} locked={locked} onOk={cohOk} />;
      case 'prev':
        return (
          <KaiMsg>
            <p className="body-md text-primary">
              Got it. <b>{t.label}</b>, {t.exams} exams. {t.partial ? 'The rest of the cycle stays unscheduled; you can do it later.' : ''}
            </p>
            <p className="body-md text-primary">
              Last cycle (<b>{LAST_CYCLE.name}</b>) used these constraints. Do you want to keep them?
            </p>
            <ul className={s.ruleList}>
              {LAST_RULES.map((r) => (
                <li key={r.key} className={s.lastRule}>
                  <Badge tone="success">Last cycle</Badge>
                  <span className="body-sm text-primary">{r.text}</span>
                </li>
              ))}
            </ul>
            <p className="body-md text-primary">
              I’ll also follow your <b>overall rules</b>. The physical limits are always on. Do you want to turn off any policy rule <b>for this timetable only</b>?
            </p>
            <ul className={s.instList}>
              {INST_RULES.filter((r) => r.kind === 'lock').map((r) => (
                <li key={r.id}>
                  <Badge>
                    <Icon name="lock" size={12} /> Always on
                  </Badge>
                  <span className="body-sm text-primary">{r.text}</span>
                </li>
              ))}
              {INST_RULES.filter((r) => r.kind === 'policy').map((r) => {
                const off = F.draftOff[r.id];
                return (
                  <li key={r.id}>
                    <Switch
                      checked={!off}
                      label={`Follow “${r.text}” for this timetable`}
                      disabled={F.step !== 'prev'}
                      onChange={(on) => (on ? up((f) => { const d = { ...f.draftOff }; delete d[r.id]; return { ...f, draftOff: d }; }) : setOffAsk({ id: r.id, reason: OFF_REASONS[0] }))}
                    />
                    <span className="body-sm text-primary">{r.text}</span>
                    {off && <Badge tone="warning">Off · {off}</Badge>}
                  </li>
                );
              })}
            </ul>
            {F.step === 'prev' && i === lastIdx('prev') && live && (
              <AnswerChips
                label="Last cycle’s rules"
                onPick={([v]) => prevKeep(v as 'all', { all: 'Keep all of them', some: 'Keep slots, drop the 2-a-day limit', slots: 'Keep all, but change the slot timings', none: 'Start fresh · physical limits only' }[v]!)}
                options={[
                  { value: 'all', label: 'Keep all of them', primary: true },
                  { value: 'some', label: 'Keep slots, drop the 2-a-day limit' },
                  { value: 'slots', label: 'Keep all, but change the slot timings' },
                  { value: 'none', label: 'Start fresh · physical limits only' },
                ]}
              />
            )}
          </KaiMsg>
        );
      case 'rule': {
        const r = F.rules.find((x) => x.id === t.id);
        if (!r) return null;
        if (F.removed.includes(r.id)) return <KaiMsg tone="quiet">Removed. I won’t use “{r.text}”.</KaiMsg>;
        const editable = (F.step === 'rules' || F.step === 'conf') && live;
        return (
          <KaiMsg>
            <p className="body-md text-primary">Here’s how I understood that. Check it before I use it:</p>
            <AgentRuleCard
              text={r.text}
              applies={r.applies}
              strict={r.str}
              locked={!editable}
              onStrict={(v) => up((f) => ({ ...f, rules: f.rules.map((x) => (x.id === r.id ? { ...x, str: v } : x)) }))}
              onRemove={() => up((f) => ({ ...f, removed: [...f.removed, r.id], step: f.step === 'conf' ? 'rules' : f.step }))}
            />
            {r.key === 'custom' && <p className="body-xs text-secondary">I don’t have a structured check for this one yet, so I’ll treat it as a preference and flag any exam that breaks it.</p>}
          </KaiMsg>
        );
      }
      case 'conf': {
        const isLive = F.step === 'conf' && i === F.log.length - 1 && live;
        const decide = t.seat ? 1 : 0;
        return (
          <KaiMsg>
            <p className="body-md text-primary">
              I tested {t.tested} rules against {t.stats.total} exams before generating anything:
            </p>
            <AgentStats
              items={[
                { label: 'Exams placed', value: t.stats.placed, tone: 'success' },
                { label: 'Hard-rule clashes', value: 0, tone: 'success' },
                { label: 'Need a decision', value: decide + (t.soft > 0 ? 1 : 0), tone: 'warning' },
                { label: 'Won’t fit', value: t.stats.backlog, tone: 'warning' },
              ]}
            />
            <p className="body-sm text-primary">
              <b>Students:</b> {fmt(t.stats.ok)} of {fmt(t.stats.studs)} have all their exams placed · {t.stats.affected} are waiting on the {t.stats.backlog} exam{t.stats.backlog === 1 ? '' : 's'} that won’t fit · 0 have two exams at once.
            </p>
            {t.seat && (
              <AgentChoice
                name={`seat-${i}`}
                title="Same seat for every exam vs. exams in different rooms"
                body={`${Math.round(t.stats.studs * 0.05)} students would sit exams in different rooms. A fixed seat only works if each student keeps one home room.`}
                value={F.decisions.seat}
                disabled={!isLive}
                onChange={(v) => up((f) => ({ ...f, decisions: { ...f.decisions, seat: v as 'home' } }))}
                options={[
                  { value: 'home', label: 'Give each student one home room and seat', hint: 'Needs 6 more room bookings · 0 clashes', recommended: true },
                  { value: 'room', label: 'Keep the seat number, let the room change', hint: 'No extra bookings' },
                ]}
              />
            )}
            {t.soft > 0 && (
              <AgentChoice
                name={`cap-${i}`}
                title={`${t.soft} exam${t.soft > 1 ? 's' : ''} can’t follow your “Prefer” slot rules`}
                body="Some mornings run out of seats for core exams."
                value={F.decisions.cap}
                disabled={!isLive}
                onChange={(v) => up((f) => ({ ...f, decisions: { ...f.decisions, cap: v as 'move' } }))}
                options={[
                  { value: 'move', label: 'Move them to the next morning with space', recommended: true },
                  { value: 'afternoon', label: 'Allow them in the afternoon', hint: 'Keeps the dates' },
                ]}
              />
            )}
            {t.backlog.length > 0 && (
              <>
                <AgentChoice
                  name={`back-${i}`}
                  title={`${t.backlog.length} exam${t.backlog.length > 1 ? 's' : ''} won’t fit with any rules`}
                  body={
                    <ul className={s.plainList}>
                      {t.backlog.map((b) => (
                        <li key={b.code}>
                          <b>{b.code}</b> · {b.why}
                        </li>
                      ))}
                    </ul>
                  }
                />
                <p className="body-xs text-secondary">They’ll wait in the draft’s backlog with a suggested fix for each.</p>
              </>
            )}
            <AgentNote>This is a preview. Nothing has been created or published yet.</AgentNote>
            {isLive && <ConfChips onPick={confPick} />}
          </KaiMsg>
        );
      }
      case 'explain':
        return (
          <KaiMsg>
            <p className="body-md text-primary">
              “Exams placed” counts exams with a date, slot, rooms and invigilators. “Students fully scheduled” counts students whose every exam is placed; students in an unplaced exam are counted as waiting. Hard-rule clashes are always 0: I never place an exam that would break one. It goes to the backlog instead.
            </p>
            {F.step === 'conf' && i === F.log.length - 1 && live && <ConfChips onPick={confPick} only={['gen']} />}
          </KaiMsg>
        );
      case 'waiting':
        return (
          <KaiMsg>
            <ul className={s.plainList}>
              {t.rows.map((r) => (
                <li key={r.code} className="body-sm text-primary">
                  <b>{r.code}</b> ({r.cohort}) · {r.students} students, because: {r.why}
                </li>
              ))}
            </ul>
            <p className="body-sm text-primary">Each exam goes to the draft’s backlog with a suggested fix, so these students get scheduled before you publish.</p>
            {F.step === 'conf' && i === F.log.length - 1 && live && <ConfChips onPick={confPick} only={['gen', 'back']} />}
          </KaiMsg>
        );
      case 'gen':
        return (
          <KaiMsg>
            {F.step === 'gen' ? (
              <>
                <p className="body-md text-primary">Creating your draft. Placing exams, seating students and assigning invigilators…</p>
                <AgentLoader
                  title={`KAI is building Draft ${F.version + 1}`}
                  seconds={4}
                  source={`Uses ${INST_RULES.filter((r) => !F.draftOff[r.id]).length + activeRules.length} rules · ${ROOMS.length} rooms · ${FACULTY_COUNT} faculty timetables`}
                  steps={[`Placing ${stats?.total ?? 0} exams into ${DAYS.length * 2} slots`, 'Seating students room by room', 'Assigning one invigilator per room', 'Re-checking every rule']}
                  onDone={onGenerated}
                />
              </>
            ) : (
              <p className="body-md text-primary">
                Draft {F.version} is ready. Review it, then save or publish.
              </p>
            )}
          </KaiMsg>
        );
    }
  };

  function confPick(v: string) {
    if (v === 'gen') return generate();
    if (v === 'back') return say('Go back and edit setup', { k: 'kai', text: 'Sure. Add, change or remove a rule, then check for conflicts again.' }, 'rules');
    if (v === 'explain') return say('Explain the numbers', { k: 'explain' });
    if (v === 'waiting' && result && F.scope) {
      const rows = result.plan.filter((e) => e.day == null).map((e) => ({ code: e.code, cohort: cohortById(e.coh).name, students: Math.min(e.students, 40), why: e.nofit ?? 'No slot left after your rules' }));
      return say('Show the students who are waiting', { k: 'waiting', rows });
    }
  }

  const conversation = (
    <AgentThread>
      {started && intro}
      {F.log.map((t, i) => (
        <Fragment key={i}>{renderTurn(t, i)}</Fragment>
      ))}
      {F.step === 'rules' && live && (
        <KaiMsg>
          <p className="body-md text-primary">What else should I follow for this cycle? Tell me anything about dates, slots, cohorts, seating or invigilators. Pick one or type your own.</p>
          <AnswerChips
            label="Add a rule"
            onPick={([v]) => (v === 'done' ? analyse() : addRule({ ...PRESETS[v as keyof typeof PRESETS] }, PRESET_CHIPS.find((c) => c.key === v)!.label))}
            options={[
              ...PRESET_CHIPS.filter((c) => !c.pg || (F.scope && scopeLevels(F.scope).includes('PG'))).map((c): AgentOption => ({ value: c.key, label: c.label, disabled: has(c.key) })),
              { value: 'done', label: 'That’s all · check for conflicts', primary: true },
            ]}
          />
        </KaiMsg>
      )}
      {F.step === 'busy' && <KaiThinking label="Checking your rules against every exam, room and invigilator…" />}
      {pace.thinking && <KaiThinking />}
    </AgentThread>
  );

  /* ── Preview, saved, done ── */
  const plan = result?.plan ?? [];
  const preview = stats && (
    <div className={s.preview}>
      <div className={s.previewHead}>
        <div>
          <h3 className="heading-lg text-primary">
            Draft {F.version} · {CYCLE.short}
          </h3>
          <p className="body-sm text-secondary">
            {F.scopeLabel} · {INST_RULES.filter((r) => !F.draftOff[r.id]).length + activeRules.length} rules followed · {CYCLE.dates}
          </p>
        </div>
        <Badge tone="ai">Draft · not published</Badge>
      </div>
      <AgentStats
        items={[
          { label: 'Exams in scope', value: stats.total, tone: 'brand' },
          { label: 'Scheduled', value: stats.placed, tone: 'success' },
          { label: 'Backlog', value: stats.backlog, tone: stats.backlog ? 'warning' : 'success' },
          { label: 'Conflicts', value: 0, tone: 'success' },
          { label: 'Students fully scheduled', value: <>{fmt(stats.ok)} <span className="body-xs text-secondary">of {fmt(stats.studs)}</span></>, tone: 'brand' },
        ]}
      />
      <div className={s.gridHead}>
        <SegmentedControl
          label="Exam days"
          value={week}
          onChange={setWeek}
          items={[
            { id: 'w1', label: 'Wed 27 Jan – Mon 01 Feb' },
            { id: 'w2', label: 'Tue 02 – Fri 05 Feb' },
          ]}
        />
        <span className={cx('body-xs text-secondary', s.legend)}>
          <i className={s.lgPg} /> PG <i className={s.lgUg} /> UG
        </span>
      </div>
      <TimetableGrid plan={plan} days={week === 'w1' ? [0, 1, 2, 3, 4] : [5, 6, 7, 8]} slotTimes={slotTimes} openCell={openCell} setOpenCell={setOpenCell} closedDays={DAYS.map((d, i) => (has('nosat') && d.sat) || activeRules.some((r) => r.key === 'blackout' && r.day === i))} />
      {plan.some((e) => e.day == null) && (
        <section className={s.backlog} aria-labelledby="tt-backlog">
          <div className={s.backlogHead}>
            <h4 id="tt-backlog" className="heading-sm text-primary">
              Unscheduled exams
            </h4>
            <Badge tone="warning">{plan.filter((e) => e.day == null).length}</Badge>
          </div>
          {plan
            .filter((e) => e.day == null)
            .map((e) => (
              <div key={e.id} className={s.backlogRow}>
                <div className={s.grow}>
                  <p className="label-md text-primary">
                    {e.code} · {e.name} <Badge tone={e.lvl === 'PG' ? 'info' : 'success'}>{e.lvl}</Badge>
                  </p>
                  <p className="body-xs text-secondary">{e.nofit}</p>
                  {e.fix && (
                    <p className={cx('body-xs text-ai', s.fix)}>
                      <Icon name="sparkles" size={12} /> KAI’s fix: {e.fix}
                    </p>
                  )}
                </div>
                {e.fixAt && (
                  <Button size="sm" variant="ai" onClick={() => up((f) => ({ ...f, fixed: { ...f.fixed, [e.id]: e.fixAt! } }))}>
                    Apply KAI’s fix
                  </Button>
                )}
              </div>
            ))}
        </section>
      )}
      {Object.keys(F.fixed).length > 0 && (
        <AgentNote tone="success">
          Placed with KAI’s fix: {Object.keys(F.fixed).map((id) => plan.find((e) => e.id === id)?.code).join(', ')}. Every rule still holds.
        </AgentNote>
      )}
      <AgentNote>Students and faculty see nothing until you publish. Changing a rule creates Draft {F.version + 1} and keeps this one.</AgentNote>
    </div>
  );

  let main: ReactNode;
  let footer: ReactNode;
  if (F.step === 'preview') {
    main = (
      <>
        <button type="button" className={cx('label-sm', s.toggleChat)} onClick={() => setShowChat((v) => !v)} aria-expanded={showChat}>
          <Icon name={showChat ? 'chevron-up' : 'message'} size={14} />
          {showChat ? 'Hide the set-up conversation' : 'Show the set-up conversation'}
        </button>
        {showChat && <div className={s.pastChat}>{conversation}</div>}
        {preview}
      </>
    );
    footer = (
      <>
        <Button icon="chevron-left" onClick={() => (setShowChat(false), up((f) => ({ ...f, step: 'rules', log: [...f.log, { k: 'me', text: 'Change a rule' }, { k: 'kai', text: `Draft ${f.version} used the rules on the right. Tell me what to change. I’ll create Draft ${f.version + 1} and keep Draft ${f.version} as it is.` }] })))}>
          Back to set-up
        </Button>
        <span className={s.grow} />
        <Button
          onClick={() => {
            persist(F, 'draft');
            up((f) => ({ ...f, step: 'saved' }));
          }}
        >
          Save draft
        </Button>
        <Button variant="primary" icon="send" onClick={() => setPublishOpen(true)}>
          Publish…
        </Button>
      </>
    );
  } else if (F.step === 'saved' && stats) {
    main = (
      <AgentSuccess
        title={`Draft ${F.version} saved`}
        actions={
          <>
            <Button onClick={() => up((f) => ({ ...f, step: 'preview' }))}>Keep reviewing</Button>
            <Button variant="primary" onClick={() => navigate('/exams')}>
              Back to Exams
            </Button>
          </>
        }
      >
        <p>
          {stats.placed} exams, {stats.rooms} room bookings and {stats.duties} invigilator duties for {F.scopeLabel}, saved as Draft {F.version}.
        </p>
        <p>Only the exam cell can see it. Students and faculty see nothing until you publish. Open it any time from the exam timetable card on Exams.</p>
      </AgentSuccess>
    );
  } else if (F.step === 'done' && published) {
    main = (
      <AgentSuccess
        title={`${published.label} published`}
        stats={
          <AgentStats
            items={[
              { label: 'Exams', value: published.placed, tone: 'success' },
              { label: 'Room bookings', value: published.rooms, tone: 'brand' },
              { label: 'Invigilator duties', value: published.duties, tone: 'brand' },
            ]}
          />
        }
        actions={
          published.rest.length ? (
            <>
              <Button onClick={() => navigate('/exams')}>Done</Button>
              <Button variant="primary" icon="sparkles" onClick={() => restart(published.rest[0])}>
                Schedule {published.rest[0]} with KAI
              </Button>
            </>
          ) : (
            <Button variant="primary" onClick={() => navigate('/exams')}>
              Done
            </Button>
          )
        }
      >
        <p>
          {published.placed} exams, {published.rooms} room bookings and {published.duties} invigilator duties are now in Vedhra for {CYCLE.name}.
        </p>
        <p>
          Students can now see their timetable, room and seat; faculty can see their invigilation duties.
          {published.backlog ? ` ${published.backlog} exam${published.backlog > 1 ? 's' : ''} stayed in the backlog for a later version.` : ''}
          {published.rest.length ? ` ${published.rest.join(' and ')} programs aren’t scheduled yet.` : ''}
        </p>
      </AgentSuccess>
    );
  } else {
    main = conversation;
  }

  const offRule = offAsk && INST_RULES.find((r) => r.id === offAsk.id);
  const offList = INST_RULES.filter((r) => F.draftOff[r.id]);
  const rest = F.scope ? (['PG', 'UG'] as Level[]).filter((l) => !scopeLevels(F.scope).includes(l) && store.levels[l] === 'none') : [];

  return (
    <AgentWorkspace
      title="Create timetable with KAI"
      context={`${CYCLE.name} · ${CYCLE.dates}`}
      onExit={exit}
      exitLabel={F.step === 'saved' || F.step === 'done' ? 'Close' : 'Save & exit'}
      exitHint="Your answers and rules are kept"
      autosave={F.step === 'done' ? 'Published' : F.step === 'preview' || F.step === 'saved' ? `Draft ${F.version} · saved automatically` : true}
      steps={STEPS}
      current={STEP_OF[F.step]}
      badge={F.step === 'preview' ? <Badge tone="ai">Ready for your OK</Badge> : undefined}
      rail={rail}
      composer={composer}
      footer={footer}
      width={F.step === 'preview' ? 1040 : 820}
      scrollKey={F.step === 'preview' || F.step === 'saved' || F.step === 'done' ? undefined : `${F.log.length}-${F.step}-${pace.thinking}-${started}`}
    >
      {main}

      <Dialog
        open={!!offAsk}
        onClose={() => setOffAsk(null)}
        title="Turn this rule off for this timetable?"
        description={offRule ? `“${offRule.text}” stays on for every other timetable. The reason shows in the publish summary.` : undefined}
        footer={
          <>
            <Button onClick={() => setOffAsk(null)}>Keep it on</Button>
            <Button
              variant="primary"
              onClick={() => {
                if (offAsk) up((f) => ({ ...f, draftOff: { ...f.draftOff, [offAsk.id]: offAsk.reason } }));
                setOffAsk(null);
              }}
            >
              Turn off for this timetable
            </Button>
          </>
        }
      >
        <label className={s.field}>
          <span className="label-sm text-secondary">Why?</span>
          <select className={cx('body-sm', s.select)} value={offAsk?.reason ?? ''} onChange={(e) => setOffAsk((o) => (o ? { ...o, reason: e.target.value } : o))}>
            {OFF_REASONS.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
      </Dialog>

      <Dialog
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        title={`Publish ${F.scopeLabel}?`}
        width={560}
        footer={
          <>
            <Button onClick={() => setPublishOpen(false)}>Cancel</Button>
            <Button variant="primary" icon="check" onClick={confirmPublish}>
              Confirm & publish
            </Button>
          </>
        }
      >
        {stats && (
          <div className={s.publish}>
            <AgentStats
              items={[
                { label: 'Exams', value: stats.placed, tone: 'success' },
                { label: 'Room bookings', value: stats.rooms, tone: 'brand' },
                { label: 'Invigilator duties', value: stats.duties, tone: 'brand' },
              ]}
            />
            {stats.backlog ? (
              <AgentNote tone="warning">
                {stats.backlog} exam{stats.backlog > 1 ? 's' : ''} in the backlog will be left out. You can add {stats.backlog > 1 ? 'them' : 'it'} in a new version.
              </AgentNote>
            ) : (
              <AgentNote tone="success">Every exam in scope is scheduled.</AgentNote>
            )}
            {rest.length > 0 && <p className="body-sm text-secondary">{rest.join(' and ')} programs stay unscheduled in this cycle. Schedule them any time from Exams.</p>}
            {offList.length > 0 && <AgentNote tone="warning">Policy rules turned off: {offList.map((r) => `${r.text} (${F.draftOff[r.id]})`).join('; ')}.</AgentNote>}
            <p className="body-sm text-secondary">Students and faculty see their timetable, seat and duties in Vedhra as soon as it’s published.</p>
          </div>
        )}
      </Dialog>
    </AgentWorkspace>
  );
}

function ConfChips({ onPick, only }: { onPick: (v: string) => void; only?: string[] }) {
  const all: AgentOption[] = [
    { value: 'gen', label: 'Create draft with these choices', primary: true },
    { value: 'back', label: 'Go back and edit setup' },
    { value: 'explain', label: 'Explain the numbers' },
    { value: 'waiting', label: 'Show the students who are waiting' },
  ];
  return <AnswerChips label="Next step" onPick={([v]) => onPick(v)} options={only ? all.filter((o) => only.includes(o.value)) : all} />;
}

/** Programs × years table: tick what to schedule now (click anywhere on a row). */
function CohortTurn({ live, sel, setSel, locked, onOk }: { live: boolean; sel: string[]; setSel: (c: string[]) => void; locked: (l: Level) => boolean; onOk: () => void }) {
  const pickable = COHORTS.filter((c) => !locked(c.lvl));
  const chosen = COHORTS.filter((c) => sel.includes(c.id));
  const toggle = (id: string) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  const lockedLv = (['PG', 'UG'] as Level[]).filter(locked);
  return (
    <KaiMsg>
      <p className="body-md text-primary">Here’s how the exams split by program and year. Tick what I should schedule now; click anywhere on a row.</p>
      <div className={s.tableWrap}>
        <table className={s.cohTable}>
          <thead>
            <tr>
              <th scope="col">
                <input
                  type="checkbox"
                  aria-label="Select all programs"
                  checked={pickable.every((c) => sel.includes(c.id))}
                  disabled={!live}
                  onChange={(e) => setSel(e.target.checked ? pickable.map((c) => c.id) : [])}
                />
              </th>
              <th scope="col">Program · year</th>
              <th scope="col">Status</th>
              <th scope="col">Exams</th>
              <th scope="col">Students</th>
              <th scope="col" className={s.hideS}>
                What I noticed
              </th>
            </tr>
          </thead>
          <tbody>
            {COHORTS.map((c) => {
              const lk = locked(c.lvl);
              const on = sel.includes(c.id);
              return (
                <tr key={c.id} className={cx(on && s.rowOn, lk && s.rowLocked, live && !lk && s.rowPick)} onClick={(e) => live && !lk && !(e.target as HTMLElement).closest('input,label') && toggle(c.id)}>
                  <td>
                    <input type="checkbox" id={`coh-${c.id}`} checked={on} disabled={lk || !live} onChange={() => toggle(c.id)} />
                  </td>
                  <td>
                    <label htmlFor={`coh-${c.id}`} className={s.cohName}>
                      <Badge tone={c.lvl === 'PG' ? 'info' : 'success'}>{c.lvl}</Badge>
                      <span className="label-md text-primary">{c.name}</span>
                    </label>
                  </td>
                  <td>
                    <Badge tone={lk ? 'ai' : 'neutral'}>{lk ? 'Scheduled' : 'Pending'}</Badge>
                  </td>
                  <td className="tabular">{c.n}</td>
                  <td className="tabular">{fmt(c.size)}</td>
                  <td className={cx('body-xs text-secondary', s.hideS)}>{lk ? `Already has a ${c.lvl} timetable` : c.note ?? ''}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {live && lockedLv.length > 0 && <p className="body-xs text-secondary">{lockedLv.join(' and ')} programs are locked because they already have a timetable this cycle.</p>}
      {live && (
        <>
          <p className="body-sm text-primary">
            <b>{chosen.length} selected</b> · {chosen.reduce((a, c) => a + c.n, 0)} exams · {fmt(chosen.reduce((a, c) => a + c.size, 0))} students
          </p>
          <AnswerChips
            label="Programs"
            onPick={([v]) => {
              if (v === 'ok') return onOk();
              const pick = pickable.filter((c) => (v === 'PG' ? c.lvl === 'PG' : v === 'UG' ? c.lvl === 'UG' : v === 'y1' ? c.year === 1 : c.id === 'ug4'));
              setSel(pick.map((c) => c.id));
            }}
            options={[
              { value: 'ok', label: 'Continue with selected', primary: true, disabled: !sel.length },
              lockedLv.includes('PG') ? { value: 'UG', label: 'Only UG cohorts' } : { value: 'PG', label: 'Only PG cohorts' },
              { value: 'y1', label: 'Only first years' },
              { value: 'y4', label: 'Only fourth years', disabled: locked('UG') },
            ]}
          />
        </>
      )}
    </KaiMsg>
  );
}

/** Read-only week grid: slots × days, exam chips with student counts, “+N more”. */
function TimetableGrid({
  plan,
  days,
  slotTimes,
  openCell,
  setOpenCell,
  closedDays,
}: {
  plan: Placed[];
  days: number[];
  slotTimes: string[];
  openCell: string | null;
  setOpenCell: (k: string | null) => void;
  closedDays: boolean[];
}) {
  return (
    <div className={s.tableWrap}>
      <table className={s.grid}>
        <caption className="visually-hidden">Draft exam timetable, {days.map(dayLabel).join(', ')}</caption>
        <thead>
          <tr>
            <th scope="col">Slot</th>
            {days.map((d) => (
              <th key={d} scope="col">
                <span className="label-sm text-primary">{DAYS[d].dow}</span>
                <span className="body-xs text-tertiary">{DAYS[d].date}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SLOTS.map((sl, si) => (
            <tr key={sl.id}>
              <th scope="row">
                <span className="label-sm text-primary">{sl.name}</span>
                <span className="body-xs text-tertiary">{slotTimes[si]}</span>
              </th>
              {days.map((d) => {
                const ex = plan.filter((e) => e.day === d && e.slot === sl.id);
                const key = `${d}${sl.id}`;
                const open = openCell === key;
                if (closedDays[d] && !ex.length)
                  return (
                    <td key={d} className={s.closed}>
                      <span className="body-xs text-tertiary">No exams</span>
                    </td>
                  );
                return (
                  <td key={d}>
                    <span className="body-xs text-secondary">
                      {ex.length} exams · {fmt(ex.reduce((a, e) => a + e.students, 0))} seats
                    </span>
                    <ul className={s.chipList}>
                      {(open ? ex : ex.slice(0, 4)).map((e) => (
                        <li key={e.id} className={cx(s.examChip, e.lvl === 'PG' ? s.pg : s.ug)} title={`${e.code} · ${e.name} · ${e.rooms.join(', ')} · ${e.inv[0] ?? ''}`}>
                          <span className="label-sm">{e.code}</span>
                          <span className="body-xs text-tertiary tabular">{e.students}</span>
                        </li>
                      ))}
                    </ul>
                    {ex.length > 4 && (
                      <button type="button" className={cx('label-sm', s.more)} onClick={() => setOpenCell(open ? null : key)} aria-expanded={open}>
                        {open ? 'Show less' : `+${ex.length - 4} more`}
                      </button>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
