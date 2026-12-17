/**
 * “Create timetable with KAI” (/admin/kai/exam-schedule). KAI asks which programs, which rules and what else to follow,
 * previews the conflict check, and changes nothing until the admin confirms. Then it builds draft v1 (nothing is published).
 * `?cycle=c1&part=PG` (from Exam cycles) preselects the program.
 */
import type { KaiTask, TaskQuestion } from '@/data/kaiTasks.sample';
import { COHORTS, EXAMS, FACULTY, FULL_CYCLE, ROOMS, SLOTS, TOTAL_SEATS, UNFIT, examById, ruleLabel, LOCKED_RULES, type Level } from '@/data/admin/examSchedule.sample';
import { logAudit } from '@/store/audit';
import { createDrafts } from '@/store/examSchedule';
import { buildSchedule, statsOf, type SchedCfg } from './engine';

const num = (n: number) => n.toLocaleString('en-IN');
const students = (p: Level[]) => COHORTS.filter((c) => p.includes(c.level)).reduce((n, c) => n + c.students, 0);

export function examScheduleChat(): KaiTask {
  const hash = typeof window !== 'undefined' ? window.location.hash : '';
  const qs = new URLSearchParams(hash.includes('?') ? hash.slice(hash.indexOf('?') + 1) : '');
  const part = qs.get('part') === 'PG' ? 'PG' : qs.get('part') === 'UG' ? 'UG' : 'ALL';

  // Dry run with the usual rules, so the preview numbers are real
  const base: SchedCfg = { presets: ['pgweek'], off: [], seat: 'home', overflow: 'next' };
  const both: Level[] = ['PG', 'UG'];
  const pl = buildSchedule(both, base);
  const st = statsOf(pl, both);
  const multi = Object.values(pl).filter((p) => p.rooms.length > 1).length;
  const wontFit = UNFIT.map((u) => {
    const e = examById(u.examId)!;
    return `${e.code} ${e.name}: ${u.reason}`;
  });
  const pg = EXAMS.filter((e) => e.level === 'PG').length;
  const ug = EXAMS.length - pg;

  const questions: TaskQuestion[] = [
    {
      id: 'programs',
      step: 'Programs',
      ask: 'For which programs should the exam timetable be built?',
      options: [
        { id: 'all', label: `All programs (${EXAMS.length} exams)`, kai: part === 'ALL', fill: { parts: 'PG, UG', openpart: 'PG' } },
        { id: 'pg', label: `PG (${pg} exams)`, kai: part === 'PG', fill: { parts: 'PG', openpart: 'PG' } },
        { id: 'ug', label: `UG (${ug} exams)`, kai: part === 'UG', fill: { parts: 'UG', openpart: 'UG' } },
        { id: 'pick', label: 'Choose programs or years', hint: 'Type which ones in the box below', fill: { parts: 'PG, UG', openpart: 'PG' } },
      ],
    },
    {
      id: 'keep',
      step: 'Last cycle’s rules',
      ask: 'Keep last cycle’s rules?',
      options: [
        { id: 'all', label: 'Keep all', hint: 'Two slots · 1 invigilator per room · at most 2 exams a student a day', kai: true, fill: { off: '', keepnote: 'Last cycle’s rules kept' } },
        { id: 'noday', label: 'Keep slots, drop the 2-a-day limit', fill: { off: 'maxday', keepnote: 'Last cycle’s rules kept, 2-a-day limit dropped' } },
        { id: 'timing', label: 'Change slot timings', hint: `Now ${SLOTS.map((s) => `${s.label} ${s.time}`).join(' · ')}`, fill: { off: '', keepnote: 'Slot timings to change in the draft' } },
        { id: 'fresh', label: 'Start fresh', hint: 'Physical limits only', fill: { off: 'slots, perroom, maxday', keepnote: 'Starting fresh: physical limits only' } },
      ],
    },
    {
      id: 'policy',
      step: 'Policy rules',
      ask: 'Turn off a policy rule for this timetable only?',
      options: [
        { id: 'on', label: 'Keep all three on', hint: LOCKED_RULES.length + ' locked rules always apply', kai: true, fill: { off2: '' } },
        { id: 'own', label: 'Let faculty invigilate their own course', hint: 'Needs a reason · logged', fill: { off2: 'own' } },
        { id: 'duration', label: 'Skip the exam-duration check', hint: 'Needs a reason · logged', fill: { off2: 'duration' } },
        { id: 'gap', label: 'Drop the 1 h gap between a student’s exams', hint: 'Needs a reason · logged', fill: { off2: 'gap' } },
      ],
    },
    {
      id: 'extra',
      step: 'Other rules',
      ask: 'Anything else to follow?',
      multi: true,
      options: [
        { id: 'years', label: 'First years morning, second years evening', hint: 'Prefer', fill: { presets: 'years' } },
        { id: 'corefirst', label: 'Core first slot, electives second', hint: 'Prefer', fill: { presets: 'corefirst' } },
        { id: 'sameseat', label: 'Same seat for every exam', hint: 'Must', fill: { presets: 'sameseat' } },
        { id: 'pgweek', label: 'PG exams finish in the first 5 days', hint: 'Must', kai: true, fill: { presets: 'pgweek' } },
        { id: 'nosat', label: 'No exams on Saturdays', hint: 'Must', fill: { presets: 'nosat' } },
      ],
    },
    {
      id: 'seat',
      step: 'Same seat',
      ask: 'If every exam keeps the same seat, how should it work?',
      options: [
        { id: 'home', label: 'A home room for each student', hint: 'Recommended', kai: true, fill: { seat: 'home', seatnote: 'a home room per student' } },
        { id: 'keep', label: 'Keep the seat number, the room can change', fill: { seat: 'keep', seatnote: 'seat number kept, room may change' } },
      ],
    },
    {
      id: 'overflow',
      step: 'Overflow',
      ask: 'If a preferred slot is full, what then?',
      options: [
        { id: 'next', label: 'Move to the next morning', hint: 'Recommended', kai: true, fill: { overflow: 'next', overnote: 'moves to the next morning' } },
        { id: 'allow', label: 'Allow the evening slot', fill: { overflow: 'allow', overnote: 'may use the other slot' } },
      ],
    },
  ];

  return {
    id: 'exam-schedule',
    portal: 'admin',
    title: 'Create the exam timetable with KAI',
    from: { label: 'Exam timetable', to: '/admin/exams/cycles' },
    sources: 'Salesforce exam cycles, rooms and seats, faculty availability and the class timetable',
    noticed: `The December 2026 end-term cycle has ${EXAMS.length} exams for ${num(students(both))} students in 10 days. Rooms and faculty are free, so KAI can build a draft that you review before anything is published.`,
    points: [
      `${EXAMS.length} exams · ${num(students(both))} students (PG ${pg} · UG ${ug})`,
      `${ROOMS.length} rooms · ${num(TOTAL_SEATS)} seats a slot · ${FACULTY.length} faculty for invigilation`,
      '24 class sessions fall inside the 01 to 15 Dec window and are skipped',
      `Conflict check: ${st.scheduled} would be placed · ${st.conflicts} hard clashes · ${multi} need a decision · ${wontFit.length} won’t fit`,
      ...wontFit,
    ],
    tiles: [
      { label: 'Exams', value: String(EXAMS.length) },
      { label: 'Students', value: num(students(both)) },
      { label: 'Seats a slot', value: num(TOTAL_SEATS) },
      { label: 'Won’t fit', value: String(wontFit.length) },
    ],
    actions: [
      {
        id: 'draft',
        kai: true,
        label: 'Create the draft timetable',
        why: 'Builds draft v1 for review. Nothing is published until you confirm on the Publish page',
        draft: {
          title: 'Conflict check',
          body: `Programs: {parts}\nRules: {keepnote} · locked rules always on · seats: {seatnote} · a full preferred slot {overnote}\n\nWould be placed: ${st.scheduled} of ${EXAMS.length}\nHard clashes: ${st.conflicts}\nNeed a decision: ${multi} ${multi === 1 ? 'exam uses' : 'exams use'} more than one room\nWon’t fit: ${wontFit.length}\n${wontFit.map((w) => `· ${w}`).join('\n')}\n\nNothing is published. The won’t-fit exams wait in the draft with a suggested fix each.`,
        },
        done: 'Draft v1 created for {parts} · nothing is published',
        open: { label: 'Open the draft', to: `/admin/exams/cycles/${FULL_CYCLE}/draft` },
      },
    ],
    questions,
    onConfirm: (v) => {
      const parts = (['PG', 'UG'] as Level[]).filter((p) => (v.parts ?? 'PG, UG').includes(p));
      const toks = (x?: string) =>
        (x ?? '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);
      const cfg: SchedCfg = { presets: toks(v.presets), off: [...toks(v.off), ...toks(v.off2)], seat: v.seat === 'keep' ? 'keep' : 'home', overflow: v.overflow === 'allow' ? 'allow' : 'next' };
      createDrafts(FULL_CYCLE, parts, cfg);
      logAudit({
        area: 'Examinations',
        action: 'Created a draft exam timetable with KAI',
        record: 'End-Term Examinations – December 2026',
        detail: `${parts.join(' and ')} · ${cfg.presets.map(ruleLabel).join(', ') || 'no extra rules'}`,
      });
    },
  };
}
