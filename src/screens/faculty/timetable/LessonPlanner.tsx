import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { EmptyState, Input, KaiWorking, PageHeader, SelectField, TextArea, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { courseOrder, courses } from '@/data/attendance.sample';
import s from './LessonPlanner.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const DAILY = 60;
const PRESETS = [45, 60, 90, 120];
const LAUNCHER = { context: 'About the lesson planner', suggestions: ['What goes into a lesson plan from KAI?', 'Can I plan a lab session here?'] as [string, string] };

const COURSES = courseOrder.map((id) => ({ id, code: courses[id].code, name: courses[id].name, students: courses[id].roster.length }));
const initials = (n: string) =>
  n
    .split(/\s+/)
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

/** SAMPLE upcoming sessions per course (the "Class date" picker). */
const SESSIONS: Record<string, { value: string; label: string }[]> = {
  psy301: [
    { value: 'Thu 26 Nov · 11:00', label: 'Thu 26 Nov · 11:00 · Room 204' },
    { value: 'Mon 30 Nov · 11:00', label: 'Mon 30 Nov · 11:00 · Room 204' },
    { value: 'Thu 3 Dec · 11:00', label: 'Thu 3 Dec · 11:00 · Room 204' },
  ],
  psy512: [
    { value: 'Tue 24 Nov · 14:00', label: 'Tue 24 Nov · 14:00 · Room 210' },
    { value: 'Fri 27 Nov · 14:00', label: 'Fri 27 Nov · 14:00 · Room 210' },
  ],
  psy503: [
    { value: 'Wed 25 Nov · 09:00', label: 'Wed 25 Nov · 09:00 · Lab 2' },
    { value: 'Wed 2 Dec · 09:00', label: 'Wed 2 Dec · 09:00 · Lab 2' },
  ],
};
/** SAMPLE: courses whose syllabus / material is published (drives the checklist notes). */
const HAS_SYLLABUS = new Set(['psy301', 'psy512']);
const HAS_MATERIAL = new Set(['psy301']);

const GIVES = ['Learning objectives', 'Timed activities', 'Slide outline', 'Checks for understanding'];

type Plan = { objectives: string[]; activities: { min: number; what: string; how: string }[]; slides: string[]; checks: string[] };

type Kind = 'opening' | 'explain' | 'example' | 'practice' | 'discuss' | 'check';
const KINDS: { value: Kind; label: string }[] = [
  { value: 'opening', label: 'Opening' },
  { value: 'explain', label: 'Explain' },
  { value: 'example', label: 'Example' },
  { value: 'practice', label: 'Practice' },
  { value: 'discuss', label: 'Discuss' },
  { value: 'check', label: 'Check' },
];
type Activity = { id: string; kind: Kind; name: string; min: number; note: string };
type Slide = { id: string; title: string; bullets: string };
type Draft = { id: string; code: string; title: string; minutes: number; date: string; objectives: string[]; activities: Activity[]; slides: Slide[]; checks: string; inMaterials: boolean };

let seq = 0;
const uid = () => `x${Date.now().toString(36)}${seq++}`;
const act = (kind: Kind, name: string, min: number, note: string): Activity => ({ id: uid(), kind, name, min, note });
const fmt = (m: number) => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;

/** SAMPLE seed: the Ken42 example plan. */
const SEED_MERGE: Draft = {
  id: 'seed-merge',
  code: 'BCAG1102',
  title: 'Merge Sort',
  minutes: 45,
  date: 'Tue 24 Nov',
  inMaterials: false,
  objectives: ['Explain Merge Sort and give an example of it.'],
  activities: [
    act('opening', 'Opening and recap', 5, 'Recap sorting so far. Ask: how would you sort a shuffled deck fast?'),
    act('explain', 'Explain the ideas', 17, 'Divide, conquer, combine. Draw the recursion tree on the board.'),
    act('example', 'Worked example', 9, 'Trace [38, 27, 43, 3, 9, 82, 10] down and back up.'),
    act('practice', 'Practice in pairs', 9, 'Pairs merge two sorted lists by hand, then swap.'),
    act('check', 'Check and wrap up', 5, ''),
  ],
  slides: [
    { id: uid(), title: 'Why sorting matters', bullets: 'Search is faster on sorted data\nBubble and selection sort are O(n²)' },
    { id: uid(), title: 'Merge Sort: the idea', bullets: '' },
    { id: uid(), title: 'Worked example', bullets: 'Split [38, 27, 43, 3] into halves\nMerge [27, 38] and [3, 43] into [3, 27, 38, 43]' },
  ],
  checks: 'Exit question: why is Merge Sort O(n log n)?\nPairs swap questions and answer each other’s',
};

const KAI_MERGE = 'Split the list into two halves\nSort each half recursively\nMerge two sorted lists into one\nO(n log n) time, and stable';
const kaiBullets = (topic: string) => (/merge/i.test(topic) ? KAI_MERGE : `Key terms for ${topic}\nOne classic example\nWhere it applies and where it breaks`);
const kaiNote = (kind: Kind, topic: string) =>
  ({
    opening: `Ask one quick question that surfaces what students already know about ${topic}.`,
    explain: `Build ${topic} in three steps. Pause once to ask what comes next.`,
    example: `Trace one small input of ${topic} on the board, step by step.`,
    practice: 'Pairs try one short task, then swap and check each other.',
    discuss: 'Open question to the room. Collect two answers before you reveal yours.',
    check: 'One-line exit question. Collect answers on the way out.',
  })[kind];

/** SAMPLE plan builder: stands in for KAI. Activity minutes always add up to the class length. */
function buildPlan(topic: string, unit: string, minutes: number): Plan {
  const t = topic.trim() || `Unit ${unit}`;
  const split = [0.15, 0.3, 0.3, 0.15];
  const mins = split.map((p) => Math.round(minutes * p));
  mins.push(minutes - mins.reduce((a, b) => a + b, 0));
  return {
    objectives: [`Explain the core idea of ${t} in your own words`, `Apply ${t} to an everyday example`, `Judge the evidence for and against ${t}`],
    activities: [
      { min: mins[0], what: 'Warm-up', how: `Quick poll: where have you seen ${t}?` },
      { min: mins[1], what: 'Teach', how: `Key terms, one classic study, one diagram` },
      { min: mins[2], what: 'Pair task', how: 'Apply it to a short case, then share' },
      { min: mins[3], what: 'Discuss', how: 'Limits of the evidence, open questions' },
      { min: mins[4], what: 'Wrap-up', how: 'Exit ticket and what to read next' },
    ],
    slides: ['Title and today’s question', `What is ${t}?`, 'Classic study and findings', 'Worked example', 'Where it breaks down', 'Summary and exit ticket'],
    checks: ['Two-line definition, no notes', 'Spot it in a new example', 'One strength, one limit'],
  };
}

const KIND_BY_INDEX: Kind[] = ['opening', 'explain', 'practice', 'discuss', 'check'];
/** Turn the generated plan into an editable draft. Slides start without bullets so KAI can fill them. */
function toDraft(p: Plan, code: string, title: string, minutes: number, date: string): Draft {
  return {
    id: uid(),
    code,
    title,
    minutes,
    date,
    inMaterials: false,
    objectives: p.objectives,
    activities: p.activities.map((a, i) => act(KIND_BY_INDEX[i] ?? 'explain', a.what, a.min, a.how)),
    slides: p.slides.map((x) => ({ id: uid(), title: x, bullets: '' })),
    checks: p.checks.join('\n'),
  };
}

type ToastState = { message: string; undo?: () => void } | null;
const move = <T,>(list: T[], i: number, d: number) => {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const n = [...list];
  [n[i], n[j]] = [n[j], n[i]];
  return n;
};

/** One opened plan: a single page, no tabs. Objectives, timed class flow, slide outline, exit check. */
function PlanEditor({ initial, onBack, onSave, onDelete }: { initial: Draft; onBack: () => void; onSave: (d: Draft) => void; onDelete: (d: Draft) => void }) {
  const [d, setD] = useState<Draft>(initial);
  const [toast, setToast] = useState<ToastState>(null);
  const [hot, setHot] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const closeToast = useCallback(() => setToast(null), []);

  const total = d.activities.reduce((n, a) => n + (a.min || 0), 0);
  const off = total !== d.minutes;
  const patch = (p: Partial<Draft>) => setD((x) => ({ ...x, ...p }));
  const setAct = (id: string, p: Partial<Activity>) => setD((x) => ({ ...x, activities: x.activities.map((a) => (a.id === id ? { ...a, ...p } : a)) }));
  const setSlide = (id: string, p: Partial<Slide>) => setD((x) => ({ ...x, slides: x.slides.map((a) => (a.id === id ? { ...a, ...p } : a)) }));

  const kaiFill = (label: string, apply: (v: string) => void, value: string, prev: string) => {
    apply(value);
    setToast({ message: `KAI filled ${label}`, undo: () => apply(prev) });
  };

  let t = 0;
  const starts = d.activities.map((a) => {
    const s0 = t;
    t += a.min || 0;
    return s0;
  });
  const kindIdx = (k: Kind) => KINDS.findIndex((x) => x.value === k);

  return (
    <div className={s.page}>
      <div className={s.editor}>
        <button type="button" className={cx('label-md', s.back)} onClick={onBack}>
          <Icon name="chevron-left" size={16} />
          <span>All plans</span>
        </button>
        <PageHeader
          kaiLine={false}
          icon={false}
          title={<input className={s.titleInput} aria-label="Plan title" value={d.title} onChange={(e) => patch({ title: e.target.value })} />}
          subtitle={
            <span className={s.subRow}>
              <span>
                {d.code} · {d.minutes} min
              </span>
              <Badge tone="neutral">Draft</Badge>
              {d.inMaterials && <Badge tone="info">In materials</Badge>}
              <InfoTip label="About drafts" size={14}>
                A draft stays unpublished. Adding it to course materials keeps it unpublished until you publish it there.
              </InfoTip>
            </span>
          }
          actions={
            <>
              <Button
                icon="file"
                disabled={d.inMaterials}
                onClick={() => {
                  patch({ inMaterials: true });
                  setToast({ message: `Added to ${d.code} materials as unpublished`, undo: () => patch({ inMaterials: false }) });
                }}
              >
                Add to course materials
              </Button>
              <Button
                variant="primary"
                onClick={() => {
                  onSave(d);
                  setToast({ message: 'Plan saved' });
                }}
              >
                Save
              </Button>
            </>
          }
        />

        <Card aria-labelledby="pe-obj" className={s.step}>
          <h2 id="pe-obj" className="heading-sm text-primary">
            By the end, students can…
          </h2>
          <ol className={s.objList}>
            {d.objectives.map((o, i) => (
              <li key={i} className={s.objRow}>
                <span className={cx('label-sm text-tertiary tabular', s.num)}>{i + 1}</span>
                <Input aria-label={`Objective ${i + 1}`} value={o} onChange={(e) => patch({ objectives: d.objectives.map((x, j) => (j === i ? e.target.value : x)) })} />
                <button type="button" className={s.iconBtn} aria-label={`Remove objective ${i + 1}`} onClick={() => patch({ objectives: d.objectives.filter((_, j) => j !== i) })}>
                  <Icon name="close" size={16} />
                </button>
              </li>
            ))}
          </ol>
          <div>
            <Button size="sm" icon="plus" onClick={() => patch({ objectives: [...d.objectives, ''] })}>
              Objective
            </Button>
          </div>
        </Card>

        <Card aria-labelledby="pe-flow" className={s.step}>
          <div className={s.stepRow}>
            <h2 id="pe-flow" className="heading-sm text-primary">
              Class flow
            </h2>
            <span className={s.totalRow}>
              <Badge tone={off ? 'warning' : 'success'}>
                {total} of {d.minutes} min
              </Badge>
              {off && (
                <InfoTip label="Time check" size={14}>
                  {total > d.minutes ? `${total - d.minutes} min over the class length.` : `${d.minutes - total} min unplanned.`}
                </InfoTip>
              )}
            </span>
          </div>

          <div className={s.bar} role="group" aria-label="Minutes per activity">
            {d.activities.map((a) => (
              <button
                key={a.id}
                type="button"
                className={cx(s.seg, s[`k${kindIdx(a.kind) % 6}`], hot === a.id && s.segHot)}
                style={{ flexGrow: Math.max(a.min, 0.5) }}
                title={`${a.name} · ${a.min} min`}
                aria-label={`${a.name}, ${a.min} minutes`}
                onMouseEnter={() => setHot(a.id)}
                onMouseLeave={() => setHot(null)}
                onFocus={() => setHot(a.id)}
                onBlur={() => setHot(null)}
                onClick={() => document.getElementById(`act-${a.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })}
              >
                <span className="label-sm tabular">{a.min}</span>
              </button>
            ))}
          </div>

          <ol className={s.flow}>
            {d.activities.map((a, i) => (
              <li key={a.id} id={`act-${a.id}`} className={cx(s.flowRow, hot === a.id && s.flowHot)} onMouseEnter={() => setHot(a.id)} onMouseLeave={() => setHot(null)}>
                <span className={cx('label-md tabular text-secondary', s.time)}>{fmt(starts[i])}</span>
                <span className={cx(s.dot, s[`k${kindIdx(a.kind) % 6}`])} aria-hidden="true" />
                <div className={s.flowBody}>
                  <div className={s.flowTop}>
                    <SelectField size="sm" label="Kind" value={a.kind} onChange={(v) => setAct(a.id, { kind: v })} options={KINDS} className={s.kindSel} />
                    <Input className={s.nameIn} aria-label="Activity name" value={a.name} onChange={(e) => setAct(a.id, { name: e.target.value })} />
                    <span className={s.minWrap}>
                      <Input
                        className={s.minIn}
                        aria-label="Minutes"
                        type="number"
                        min={0}
                        value={a.min}
                        onChange={(e) => setAct(a.id, { min: Math.max(0, Number(e.target.value) || 0) })}
                        onFocus={() => setHot(a.id)}
                        onBlur={() => setHot(null)}
                      />
                      <span className="body-xs text-tertiary">min</span>
                    </span>
                    <span className={s.tools}>
                      <button type="button" className={s.iconBtn} aria-label="Move up" disabled={i === 0} onClick={() => patch({ activities: move(d.activities, i, -1) })}>
                        <Icon name="chevron-up" size={16} />
                      </button>
                      <button type="button" className={s.iconBtn} aria-label="Move down" disabled={i === d.activities.length - 1} onClick={() => patch({ activities: move(d.activities, i, 1) })}>
                        <Icon name="chevron-down" size={16} />
                      </button>
                      <button type="button" className={s.iconBtn} aria-label="Remove activity" onClick={() => patch({ activities: d.activities.filter((x) => x.id !== a.id) })}>
                        <Icon name="close" size={16} />
                      </button>
                    </span>
                  </div>
                  <div className={s.noteRow}>
                    <TextArea className={s.note} rows={2} aria-label="Teaching note" placeholder="Teaching note" value={a.note} onChange={(e) => setAct(a.id, { note: e.target.value })} />
                    {!a.note.trim() && (
                      <Button size="sm" icon="sparkles" onClick={() => kaiFill('a teaching note', (v) => setAct(a.id, { note: v }), kaiNote(a.kind, d.title), a.note)}>
                        Fill with KAI
                      </Button>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <div>
            <Button size="sm" icon="plus" onClick={() => patch({ activities: [...d.activities, act('explain', '', 5, '')] })}>
              Activity
            </Button>
          </div>
        </Card>

        <Card aria-labelledby="pe-slides" className={s.step}>
          <h2 id="pe-slides" className="heading-sm text-primary">
            Slide outline
          </h2>
          <ol className={s.slideList}>
            {d.slides.map((sl, i) => (
              <li key={sl.id} className={s.slideRow}>
                <span className={cx('label-sm text-tertiary tabular', s.num)}>{i + 1}</span>
                <div className={s.slideBody}>
                  <Input aria-label={`Slide ${i + 1} title`} placeholder="Slide title" value={sl.title} onChange={(e) => setSlide(sl.id, { title: e.target.value })} />
                  <div className={s.noteRow}>
                    <TextArea
                      className={s.note}
                      rows={3}
                      aria-label={`Slide ${i + 1} points`}
                      placeholder="Add the key points on this topic"
                      value={sl.bullets}
                      onChange={(e) => setSlide(sl.id, { bullets: e.target.value })}
                    />
                    {!sl.bullets.trim() && (
                      <Button size="sm" icon="sparkles" onClick={() => kaiFill(`slide ${i + 1}`, (v) => setSlide(sl.id, { bullets: v }), kaiBullets(d.title), sl.bullets)}>
                        Fill with KAI
                      </Button>
                    )}
                  </div>
                </div>
                <span className={s.tools}>
                  <button type="button" className={s.iconBtn} aria-label="Move slide up" disabled={i === 0} onClick={() => patch({ slides: move(d.slides, i, -1) })}>
                    <Icon name="chevron-up" size={16} />
                  </button>
                  <button type="button" className={s.iconBtn} aria-label="Move slide down" disabled={i === d.slides.length - 1} onClick={() => patch({ slides: move(d.slides, i, 1) })}>
                    <Icon name="chevron-down" size={16} />
                  </button>
                  <button type="button" className={s.iconBtn} aria-label="Remove slide" onClick={() => patch({ slides: d.slides.filter((x) => x.id !== sl.id) })}>
                    <Icon name="close" size={16} />
                  </button>
                </span>
              </li>
            ))}
          </ol>
          <div>
            <Button size="sm" icon="plus" onClick={() => patch({ slides: [...d.slides, { id: uid(), title: '', bullets: '' }] })}>
              Slide
            </Button>
          </div>
        </Card>

        <Card aria-labelledby="pe-check" className={s.step}>
          <div className={s.titleRow}>
            <h2 id="pe-check" className="heading-sm text-primary">
              Exit check
            </h2>
            <InfoTip label="Exit check" size={14}>
              One check per line.
            </InfoTip>
          </div>
          <TextArea aria-label="Exit check, one per line" rows={3} placeholder="One per line" value={d.checks} onChange={(e) => patch({ checks: e.target.value })} />
        </Card>

        <div className={s.danger}>
          {confirm ? (
            <span className={s.confirm}>
              <span className="label-md text-primary">Delete this plan?</span>
              <Button size="sm" onClick={() => setConfirm(false)}>
                Cancel
              </Button>
              <Button size="sm" variant="danger" onClick={() => onDelete(d)}>
                Delete
              </Button>
            </span>
          ) : (
            <button type="button" className={cx('label-md', s.ghostDanger)} onClick={() => setConfirm(true)}>
              <Icon name="delete" size={16} />
              <span>Delete plan</span>
            </button>
          )}
        </div>
      </div>
      {toast && <Toast tone="success" message={toast.message} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} onClose={closeToast} />}
    </div>
  );
}

/** Ken42 Lesson planner: one lesson for one class. Pick the class, say what it is about, KAI drafts the plan, then you edit it on one page. */
export function LessonPlanner() {
  usePageBreadcrumb('Academics / Lesson planner');
  useKaiLauncher(LAUNCHER);
  const [course, setCourse] = useState<string>(COURSES[0].id);
  const [unit, setUnit] = useState('');
  const [topic, setTopic] = useState('');
  const [session, setSession] = useState('none');
  const [minutes, setMinutes] = useState(60);
  const [left, setLeft] = useState(DAILY);
  const [step, setStep] = useState<number | null>(null);
  const [open, setOpen] = useState<Draft | null>(null);
  const [saved, setSaved] = useState<Draft[]>(() => [SEED_MERGE, { ...toDraft(buildPlan('Working memory', '', 45), 'PSY-301', 'Working memory', 45, 'Mon 23 Nov'), id: 'seed-wm' }]);
  const [toast, setToast] = useState<ToastState>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const c = COURSES.find((x) => x.id === course)!;
  const sessions = SESSIONS[course] ?? [];
  const running = step !== null;
  const hasDetail = !!(unit.trim() || topic.trim() || session !== 'none');
  const checks = [
    { tone: hasDetail ? 'ok' : 'fix', text: hasDetail ? 'Unit, topic or class given' : 'Give a unit, a topic or a class' },
    { tone: 'ok', text: `${minutes} minute class` },
    ...(HAS_SYLLABUS.has(course) ? [] : [{ tone: 'warn', text: 'No published syllabus', tip: 'KAI plans from the topic alone. Publish the syllabus to tie the plan to its units.' }]),
    ...(HAS_MATERIAL.has(course) ? [] : [{ tone: 'warn', text: 'No course material', tip: 'Upload slides or notes on the course page and KAI will use them.' }]),
  ] as { tone: 'ok' | 'fix' | 'warn'; text: string; tip?: string }[];
  const ready = hasDetail && minutes >= 15;

  const pickCourse = (id: string) => {
    setCourse(id);
    setSession('none');
  };

  const make = () => {
    setStep(0);
    window.setTimeout(() => setStep(1), 500);
    window.setTimeout(() => setStep(2), 1000);
    window.setTimeout(() => {
      setStep(null);
      const title = topic.trim() || `Unit ${unit || '—'}`;
      setOpen(toDraft(buildPlan(topic, unit, minutes), c.code, title, minutes, session === 'none' ? 'No class date' : session.split(' · ')[0]));
      setLeft((n) => Math.max(0, n - 1));
      window.scrollTo({ top: 0 });
    }, 1500);
  };

  if (open) {
    return (
      <PlanEditor
        key={open.id}
        initial={open}
        onBack={() => setOpen(null)}
        onSave={(d) => setSaved((list) => (list.some((x) => x.id === d.id) ? list.map((x) => (x.id === d.id ? d : x)) : [d, ...list]))}
        onDelete={(d) => {
          const idx = saved.findIndex((x) => x.id === d.id);
          setSaved((list) => list.filter((x) => x.id !== d.id));
          setOpen(null);
          setToast({ message: 'Plan deleted', undo: idx < 0 ? undefined : () => setSaved((list) => [...list.slice(0, idx), d, ...list.slice(idx)]) });
        }}
      />
    );
  }

  return (
    <div className={s.page}>
      <PageHeader
        title="Lesson planner"
        actions={
          <>
            <Button size="sm" icon="calendar" to="/timetable/plan">
              Term plan
            </Button>
            <span className={s.quota}>
              <Icon name="sparkles" size={14} />
              <span className="label-sm tabular">
                {left} of {DAILY} left today
              </span>
            </span>
          </>
        }
      />

      <div className={s.columns}>
        <div className={s.stack}>
          <Card aria-labelledby="lp-class" className={s.step}>
            <h2 id="lp-class" className={s.stepHead}>
              <span className={s.stepNum}>1</span>
              <span className="heading-sm text-primary">Class</span>
            </h2>
            <div className={s.tiles} role="radiogroup" aria-label="Class">
              {COURSES.map((x) => (
                <button key={x.id} type="button" role="radio" aria-checked={course === x.id} className={cx(s.tile, course === x.id && s.tileOn)} onClick={() => pickCourse(x.id)}>
                  <span className={s.tileMark}>{initials(x.name)}</span>
                  <span className={s.tileText}>
                    <span className="label-md text-primary">{x.name}</span>
                    <span className="body-xs text-tertiary">
                      {x.code} · {x.students} students
                    </span>
                  </span>
                </button>
              ))}
            </div>
          </Card>

          <Card aria-labelledby="lp-about" className={s.step}>
            <h2 id="lp-about" className={s.stepHead}>
              <span className={s.stepNum}>2</span>
              <span className="heading-sm text-primary">What is the class about?</span>
            </h2>
            <div className={s.grid2}>
              <label className={s.field}>
                <span className="label-sm text-secondary">Unit</span>
                <Input aria-label="Unit" placeholder="Unit number" value={unit} onChange={(e) => setUnit(e.target.value)} />
              </label>
              <label className={s.field}>
                <span className="label-sm text-secondary">Class date (optional)</span>
                <SelectField label="Class date" value={session} onChange={setSession} options={[{ value: 'none', label: 'Not tied to a class' }, ...sessions]} />
              </label>
            </div>
            <label className={s.field}>
              <span className="label-sm text-secondary">Topic</span>
              <Input aria-label="Topic" placeholder="Schema theory and recall" value={topic} onChange={(e) => setTopic(e.target.value)} />
            </label>
            <div className={s.field}>
              <span className="label-sm text-secondary">Minutes</span>
              <div className={s.minutesRow}>
                <span className={s.stepper} role="group" aria-label="Minutes">
                  <button type="button" aria-label="Five minutes less" disabled={minutes <= 15} onClick={() => setMinutes((m) => Math.max(15, m - 5))}>
                    −
                  </button>
                  <span className="label-md text-primary tabular">{minutes}</span>
                  <button type="button" aria-label="Five minutes more" disabled={minutes >= 180} onClick={() => setMinutes((m) => Math.min(180, m + 5))}>
                    +
                  </button>
                </span>
                {PRESETS.map((m) => (
                  <button key={m} type="button" aria-pressed={minutes === m} className={cx('label-sm', s.chip, minutes === m && s.chipOn)} onClick={() => setMinutes(m)}>
                    {m} min
                  </button>
                ))}
              </div>
            </div>
          </Card>
        </div>

        <div className={s.stack}>
          <Card aria-labelledby="lp-lesson" className={s.step}>
            <div className={s.summaryHead}>
              <h2 id="lp-lesson" className="heading-sm text-primary">
                Your lesson
              </h2>
              <span className="body-xs text-secondary">
                {c.name} ({c.code})
              </span>
            </div>
            <div className={s.summaryRow}>
              <span className="label-md text-primary">{session === 'none' ? 'No class date' : session}</span>
              <span className="label-md text-primary tabular">{minutes} minutes</span>
            </div>
            <div className={s.gives}>
              <span className="label-sm text-secondary">The plan will give you</span>
              <ul className={s.givesList}>
                {GIVES.map((g) => (
                  <li key={g} className="body-sm text-primary">
                    {g}
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          <Card aria-labelledby="lp-ready" className={s.step}>
            <div className={s.stepRow}>
              <h2 id="lp-ready" className="heading-sm text-primary">
                Ready to plan?
              </h2>
              <Badge tone={ready ? 'success' : 'warning'}>{ready ? 'Ready' : 'Needs a detail'}</Badge>
            </div>
            <ul className={s.checks}>
              {checks.map((x) => (
                <li key={x.text} className={s.check}>
                  <span className={x.tone === 'ok' ? 'text-success' : x.tone === 'fix' ? 'text-danger' : 'text-warning'}>
                    <Icon name={x.tone === 'ok' ? 'check' : 'alert'} size={16} />
                  </span>
                  <span className="body-sm text-primary">{x.text}</span>
                  {x.tip && (
                    <InfoTip label={x.text} size={14}>
                      {x.tip}
                    </InfoTip>
                  )}
                </li>
              ))}
            </ul>
            <Button variant="ai" className={s.full} disabled={!ready || running || left === 0} onClick={make}>
              Make the plan
            </Button>
          </Card>
        </div>
      </div>

      {running && (
        <Card aria-labelledby="lp-plan" className={s.step}>
          <h2 id="lp-plan" className="heading-sm text-primary">
            Planning your lesson
          </h2>
          <KaiWorking steps={['Reading the class and topic', 'Timing the activities', 'Writing slides and checks']} current={step ?? 0} />
        </Card>
      )}

      <Card aria-labelledby="lp-mine" className={s.step}>
        <div className={s.stepRow}>
          <h2 id="lp-mine" className="heading-sm text-primary">
            My plans
          </h2>
          <span className="body-xs text-tertiary tabular">{saved.length} saved</span>
        </div>
        {saved.length === 0 ? (
          <EmptyState icon="layers" title="No plans yet" />
        ) : (
          <table className={s.table}>
            <thead>
              <tr>
                <th className="caption-overline text-tertiary">Plan</th>
                <th className="caption-overline text-tertiary">Min</th>
                <th className="caption-overline text-tertiary">Class</th>
                <th className="caption-overline text-tertiary">Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {saved.map((p) => (
                <tr key={p.id} className={s.trow} onClick={() => setOpen(p)}>
                  <td className="label-md text-primary">
                    {p.code}: {p.title}
                  </td>
                  <td className="body-sm text-secondary tabular">{p.minutes}</td>
                  <td className="body-sm text-secondary">{p.date}</td>
                  <td>
                    <Badge tone={p.inMaterials ? 'info' : 'neutral'}>{p.inMaterials ? 'In materials' : 'Draft'}</Badge>
                  </td>
                  <td className={s.rowAct}>
                    <button type="button" className={s.iconBtn} aria-label={`Open ${p.title}`} onClick={() => setOpen(p)}>
                      <Icon name="eye" size={16} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>

      {toast && <Toast tone="success" message={toast.message} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} onClose={closeToast} />}
    </div>
  );
}
