import { useState } from 'react';
import { Badge, IconButton } from '@/components/primitives';
import { KaiBuilder, type BuilderAnswers, type BuilderStep } from '@/components/kai/KaiBuilder';
import { generateSessionPlan } from '@/data/kaiGen.sample';
import { answersKey } from './courseTopics';
import s from './kaiBuilders.module.css';

export type PlanBlock = { title: string; mins: number; detail: string; material?: string; from: number; to: number };
export type SavedSessionPlan = { minutes: number; style: string; blocks: PlanBlock[] };
export type SessionChoice = { id: string; label: string; topic: string };

const MATERIALS = [
  { value: 'slides', label: 'Session slides', hint: 'Newest · uploaded this week' },
  { value: 'notes', label: 'Week notes', hint: 'Published' },
  { value: 'reading', label: 'Reading list', hint: 'Published' },
  { value: 'syllabus', label: 'Syllabus 2026-27', hint: 'Approved' },
];
const STYLES = [
  { value: 'lecture', label: 'Lecture' },
  { value: 'active', label: 'Active learning' },
  { value: 'flipped', label: 'Flipped' },
  { value: 'case', label: 'Case discussion' },
  { value: 'demo', label: 'Live demo' },
];

/** Recompute from–to after blocks are removed; the freed minutes go to the core block so the total still matches. */
function rebalance(blocks: PlanBlock[], removed: number[], minutes: number): PlanBlock[] {
  const kept = blocks.filter((_, i) => !removed.includes(i)).map((b) => ({ ...b }));
  if (!kept.length) return [];
  const used = kept.reduce((n, b) => n + b.mins, 0);
  const core = kept.reduce((best, b, i) => (b.mins > kept[best].mins ? i : best), 0);
  kept[core].mins += minutes - used;
  let t = 0;
  return kept.map((b) => {
    const from = t;
    t += b.mins;
    return { ...b, from, to: t };
  });
}

/** "Plan a session with KAI" for F02.3 Sessions. Drafts a timed agenda from course material; saved only on the faculty’s OK. */
export function SessionKaiBuilder({
  open,
  onClose,
  courseTitle,
  sessions,
  start,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  courseTitle: string;
  sessions: SessionChoice[];
  /** Session picked from a row action (suggested first) */
  start?: string;
  onSave: (sessionId: string, plan: SavedSessionPlan) => void;
}) {
  const [removed, setRemoved] = useState<Record<string, number[]>>({});

  const steps: BuilderStep[] = [
    {
      id: 'session',
      label: 'Session',
      ask: 'Which session should I plan?',
      options: sessions.map((x) => ({ value: x.id, label: `${x.label} · ${x.topic}` })),
      suggest: [start ?? sessions[0]?.id].filter(Boolean) as string[],
      why: start ? 'The session you picked.' : 'Your next planned session.',
    },
    {
      id: 'materials',
      label: 'Materials',
      ask: 'Which course material should I use?',
      multi: true,
      options: MATERIALS,
      suggest: ['slides', 'notes'],
      why: 'The newest slides and notes for this topic.',
    },
    {
      id: 'minutes',
      label: 'Duration',
      ask: 'How long is the session?',
      options: ['50', '60', '90', '120'].map((v) => ({ value: v, label: `${v} min` })),
      suggest: ['60'],
      why: 'Your timetable slot is 60 minutes.',
    },
    { id: 'style', label: 'Teaching style', ask: 'How do you want to teach it?', options: STYLES, suggest: ['active'], why: 'Short input with pauses keeps a 60-minute class engaged.' },
    {
      id: 'include',
      label: 'Include',
      ask: 'What should the session include?',
      multi: true,
      options: [
        { value: 'recap', label: 'Recap' },
        { value: 'example', label: 'Worked example' },
        { value: 'pair', label: 'Think-pair-share' },
        { value: 'check', label: 'Quick check' },
        { value: 'exit', label: 'Exit ticket' },
        { value: 'homework', label: 'Homework' },
      ],
      suggest: ['recap', 'example', 'check'],
    },
    {
      id: 'level',
      label: 'Class level',
      ask: 'Is this the first time they meet the topic?',
      options: [
        { value: 'first', label: 'First time' },
        { value: 'revision', label: 'Revision' },
      ],
      suggest: ['first'],
    },
  ];

  const sessionOf = (a: BuilderAnswers) => sessions.find((x) => x.id === a.session?.[0]) ?? sessions[0];
  const minutesOf = (a: BuilderAnswers) => Number(a.minutes?.[0] ?? 60);
  const planFor = (a: BuilderAnswers) => {
    const sess = sessionOf(a);
    const names = (a.materials ?? ['slides']).map((m) => (m === 'slides' ? `${sess.label} slides` : (MATERIALS.find((x) => x.value === m)?.label ?? m)));
    const blocks = generateSessionPlan({
      topic: sess.topic,
      minutes: minutesOf(a),
      style: a.style?.[0] ?? 'lecture',
      include: a.include ?? [],
      level: a.level?.[0] ?? 'first',
      materials: names,
    });
    return rebalance(blocks, removed[answersKey(a)] ?? [], minutesOf(a));
  };

  const renderResult = (a: BuilderAnswers) => {
    const key = answersKey(a);
    const sess = sessionOf(a);
    const full = generateSessionPlan({
      topic: sess.topic,
      minutes: minutesOf(a),
      style: a.style?.[0] ?? 'lecture',
      include: a.include ?? [],
      level: a.level?.[0] ?? 'first',
      materials: [],
    });
    const gone = removed[key] ?? [];
    const blocks = planFor(a);
    const total = blocks.reduce((n, b) => n + b.mins, 0);
    // map kept blocks back to their original index so removal stays stable
    const originalIdx = full.map((_, i) => i).filter((i) => !gone.includes(i));
    return (
      <div className={s.result}>
        <div className={s.bar}>
          <p className="label-md text-primary">
            {sess.label} · {sess.topic}
          </p>
          <Badge tone={total === minutesOf(a) ? 'success' : 'warning'}>
            {total} of {minutesOf(a)} min
          </Badge>
        </div>
        <ul className={s.list}>
          {blocks.map((b, i) => (
            <li key={`${originalIdx[i]}`} className={s.item}>
              <span className={`label-md text-secondary tabular ${s.time}`}>
                {b.from}–{b.to} min
              </span>
              <div className={s.itemBody}>
                <p className="label-md text-primary">{b.title}</p>
                <p className="body-xs text-secondary">{b.detail}</p>
                {b.material && (
                  <div className={s.sources}>
                    <span className="body-xs text-tertiary">Source</span>
                    <Badge tone="ai">{b.material}</Badge>
                  </div>
                )}
              </div>
              {blocks.length > 1 && (
                <IconButton
                  icon="delete"
                  iconSize={16}
                  aria-label={`Remove ${b.title}`}
                  onClick={() => setRemoved((m) => ({ ...m, [key]: [...(m[key] ?? []), originalIdx[i]] }))}
                />
              )}
            </li>
          ))}
        </ul>
        {gone.length > 0 && (
          <button type="button" className={`label-sm ${s.textButton}`} onClick={() => setRemoved((m) => ({ ...m, [key]: [] }))}>
            Bring back removed blocks ({gone.length})
          </button>
        )}
        <p className="body-xs text-tertiary">Removed time goes to the main teaching block, so the plan still fits the slot.</p>
      </div>
    );
  };

  return (
    <KaiBuilder
      open={open}
      onClose={onClose}
      title="Plan a session"
      context={`${courseTitle} · uses your course material and timetable`}
      intro="I’ll draft a timed plan for one session from your course material. You can remove blocks before saving it."
      steps={steps}
      working={(a) => [
        `Reading ${(a.materials ?? []).length || 1} course ${(a.materials ?? []).length === 1 ? 'file' : 'files'} for ${sessionOf(a)?.topic ?? 'the session'}`,
        `Fitting the activities into ${minutesOf(a)} minutes`,
        'Linking each block to its material',
      ]}
      renderResult={renderResult}
      confirmLabel={() => 'Save plan to this session'}
      onConfirm={(a) => {
        onSave(sessionOf(a).id, { minutes: minutesOf(a), style: STYLES.find((x) => x.value === a.style?.[0])?.label ?? 'Lecture', blocks: planFor(a) });
      }}
      footnote="The plan is for you. Students see nothing from it."
      pulled={{
        lead: 'Here’s what I pulled from your course:',
        bullets: [
          `${sessions.length} planned ${sessions.length === 1 ? 'session' : 'sessions'} in ${courseTitle}${start ? `, starting with ${sessions.find((x) => x.id === start)?.label ?? 'the one you picked'}` : ''}`,
          'Session slides, week notes, the reading list and the approved syllabus 2026-27',
          'Your timetable slot: 60 minutes',
        ],
      }}
      rail={{
        source: `${courseTitle} · course material, session plans and your timetable`,
        tiles: (a) => [
          { value: sessions.length, label: 'sessions to plan' },
          { value: MATERIALS.length, label: 'course files' },
          { value: `${minutesOf(a)} min`, label: 'slot length' },
          { value: (a.include ?? []).length || '–', label: 'activities picked' },
        ],
        rules: [
          { tag: 'Always', text: 'Blocks add up to the slot length exactly' },
          { tag: 'Always', text: 'Every block links to the material it uses' },
          { tag: 'Always', text: 'Delivered sessions are never changed', tone: 'neutral' },
          { tag: 'Your OK', text: 'Saved to the session only when you confirm', tone: 'ai' },
        ],
      }}
    />
  );
}
