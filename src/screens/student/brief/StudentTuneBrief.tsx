import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { PageHeader, SelectField, Switch } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { CGPA_TARGETS, COURSES, FOCUS_MODES, GOALS, LOCKED, withGoal, NUMBERS, applyBriefPrefs, defaultBriefPrefs, loadBriefPrefs, passingCards, saveBriefPrefs, type BriefPrefs, type Category, type ToggleId } from '@/data/student/briefPrefs';
import { studentCandidateCards } from '@/screens/shared/kaiHome/kaiHomeData';
import s from './tuneBrief.module.css';

/** Sample values for the numbers row of the live preview (Arjun, Wed 2 Dec) */
const NUMBER_VALUE: Record<string, string> = {
  'Attendance %': '82%',
  'Due this week': '4',
  'Next exam': 'Wed 9 Dec',
  'Goal progress': '2 of 3',
  CGPA: '8.1',
  'Study hours this week': '6 h',
  'Free hours today': '3.5 h',
  'Fee due': '₹34,200',
};

const opt = (a: string[]) => a.map((v) => ({ value: v, label: v }));
const TIMES = opt(['06:30', '07:00', '07:30', '08:00', '20:00']);
const HOURS = opt(Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`));
const DAYS = opt(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);

const ROWS: { id: ToggleId; label: string; count?: string; locked?: boolean; tip?: string }[] = [
  { id: 'assign', label: 'Assignment & deadline reminders', count: '2 items this week' },
  { id: 'exams', label: 'Exam, hall ticket & results', locked: true },
  { id: 'attendance', label: 'Attendance warnings', count: '1 course' },
  { id: 'goals', label: 'Goal & study-plan check-ins', count: '3 goals' },
  { id: 'placements', label: 'Placement drives that match you', count: '2 open' },
  { id: 'events', label: 'Event & club picks', count: '4 this week' },
  { id: 'campus', label: 'Mess menu & hostel notices' },
  { id: 'fees', label: 'Fee reminders', locked: true },
  { id: 'tips', label: 'General study tips', tip: 'Research on student nudges finds generic study tips rarely help; KAI sends task-specific reminders instead.' },
];

function Section({ title, hint, tip, children }: { title: string; hint?: string; tip?: string; children: React.ReactNode }) {
  return (
    <section className={s.section} aria-label={title}>
      <div className={s.head}>
        <h2 className="heading-md text-primary">{title}</h2>
        {hint && <span className="body-sm text-tertiary">{hint}</span>}
        {tip && <InfoTip label={`About ${title}`}>{tip}</InfoTip>}
      </div>
      <div className={s.card}>{children}</div>
    </section>
  );
}

function Slider({ label, min, max, value, unit, onChange }: { label: string; min: number; max: number; value: number; unit: string; onChange: (v: number) => void }) {
  return (
    <div className={s.slider}>
      <span className="label-md text-primary">{label}</span>
      <input className={s.range} type="range" min={min} max={max} value={value} aria-label={label} onChange={(e) => onChange(Number(e.target.value))} />
      <div className={s.ends}>
        <span className="body-xs text-tertiary">
          {min}
          {unit}
        </span>
        <strong className="label-md text-primary">
          {value}
          {unit}
        </strong>
        <span className="body-xs text-tertiary">
          {max}
          {unit}
        </span>
      </div>
    </div>
  );
}

/** Student "Tune my brief": what KAI puts on Home and in what order. Saved to localStorage and read by studentHome(). */
export function StudentTuneBrief() {
  usePageBreadcrumb('Home / Tune my brief');
  const [p, setP] = useState<BriefPrefs>(loadBriefPrefs);
  const [saved, setSaved] = useState(false);
  const set = (patch: Partial<BriefPrefs>) => {
    setP((x) => ({ ...x, ...patch }));
    setSaved(false);
  };
  const toggle = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  // Priorities: drag a row by its grip (or focus the grip and press ↑ / ↓) to change the order
  const [dragging, setDragging] = useState<number | null>(null);
  const moveTo = (from: number, to: number) => {
    if (to < 0 || to >= p.priorities.length || from === to) return;
    const a = [...p.priorities];
    const [it] = a.splice(from, 1);
    a.splice(to, 0, it);
    set({ priorities: a });
  };
  const preview = applyBriefPrefs(studentCandidateCards(), p);
  const th = (patch: Partial<BriefPrefs['thresholds']>) => set({ thresholds: { ...p.thresholds, ...patch } });
  const reaching = passingCards(studentCandidateCards(), p).length;
  const save = () => {
    saveBriefPrefs(p);
    setSaved(true);
  };

  return (
    <div className={s.page}>
      <PageHeader
        title="Tune my brief"
        subtitle="What KAI puts on Home, and in what order"
        kaiLine={false}
        actions={
          <Button variant="primary" to="/student" icon="arrow-right">
            See my brief
          </Button>
        }
      />

      <div className={s.layout}>
        <div className={s.main}>
          <Section title="My goal this term" hint="KAI builds your brief around it">
            <div className={s.stack}>
              <div className={s.goals} role="radiogroup" aria-label="My goal this term">
                {GOALS.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    role="radio"
                    aria-checked={p.goal === g.id}
                    className={s.goal}
                    onClick={() => {
                      setP((x) => withGoal(x, g.id));
                      setSaved(false);
                    }}
                  >
                    <span className="label-md text-primary">{g.label}</span>
                    <span className="body-xs text-secondary">{g.desc}</span>
                  </button>
                ))}
              </div>
              <div className={s.goalRow}>
                <span className="label-md text-primary">Target CGPA</span>
                <SelectField label="Target CGPA" value={p.targetCgpa} onChange={(v) => set({ targetCgpa: v })} options={CGPA_TARGETS.map((v) => ({ value: v, label: v }))} />
                <span className="body-sm text-secondary">Picking a goal re-orders your priorities, focus and numbers below. You can still change any of them.</span>
              </div>
            </div>
          </Section>

          <Section title="Priorities" hint="highest first">
            <ol className={s.list} aria-label="Priorities, highest first">
              {p.priorities.map((c: Category, i) => (
                <li
                  key={c}
                  className={s.dragRow}
                  data-dragging={dragging === i || undefined}
                  draggable
                  onDragStart={(e) => {
                    setDragging(i);
                    e.dataTransfer.effectAllowed = 'move';
                    e.dataTransfer.setData('text/plain', c);
                  }}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragging !== null && dragging !== i) {
                      moveTo(dragging, i);
                      setDragging(i);
                    }
                  }}
                  onDragEnd={() => setDragging(null)}
                  onDrop={(e) => e.preventDefault()}
                >
                  <button
                    type="button"
                    className={s.grip}
                    aria-label={`${c}, position ${i + 1} of ${p.priorities.length}. Press up or down arrow to move.`}
                    onKeyDown={(e) => {
                      const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
                      if (!d) return;
                      e.preventDefault();
                      moveTo(i, i + d);
                      const btn = e.currentTarget;
                      requestAnimationFrame(() => (btn.closest('ol')?.children[i + d]?.querySelector('button') as HTMLButtonElement | null)?.focus());
                    }}
                  >
                    <Icon name="drag" size={16} />
                  </button>
                  <span className={`${s.chip} label-sm text-secondary`}>{i + 1}</span>
                  <span className="label-md text-primary">{c}</span>
                  {LOCKED.includes(c) && <span className="body-xs text-tertiary">always delivered</span>}
                </li>
              ))}
            </ol>
          </Section>

          <Section title="Focus right now" hint="KAI leans the brief toward this">
            <div className={s.stack}>
              <div className={s.pills} role="group" aria-label="Focus right now">
                {FOCUS_MODES.map((m) => (
                  <button key={m} type="button" className={`${s.pill} label-md`} aria-pressed={p.focus === m} onClick={() => set({ focus: m })}>
                    {m}
                  </button>
                ))}
              </div>
              <div className={s.sub}>
                <span className="label-md text-secondary">Focus courses · up to 3</span>
                <div className={s.pills} role="group" aria-label="Focus courses">
                  {COURSES.map((c) => {
                    const on = p.focusCourses.includes(c.id);
                    return (
                      <button key={c.id} type="button" className={`${s.pill} label-md`} aria-pressed={on} disabled={!on && p.focusCourses.length >= 3} onClick={() => set({ focusCourses: toggle(p.focusCourses, c.id) })}>
                        {c.id} {c.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </Section>

          <Section title="Numbers on my brief" hint="choose up to four">
            <div className={s.stack}>
              <div className={s.pills} role="group" aria-label="Numbers on my brief">
                {NUMBERS.map((n) => {
                  const on = p.numbers.includes(n);
                  return (
                    <button key={n} type="button" className={`${s.pill} label-md`} aria-pressed={on} disabled={!on && p.numbers.length >= 4} onClick={() => set({ numbers: toggle(p.numbers, n) })}>
                      {n}
                    </button>
                  );
                })}
              </div>
              <span className="body-sm text-secondary">{p.numbers.length} of 4 selected</span>
            </div>
          </Section>

          <Section title="Delivery">
            <div className={s.two}>
              <div className={s.col}>
                <div className={s.sub}>
                  <span className="label-md text-secondary">Brief frequency</span>
                  <div className={s.pills} role="group" aria-label="Brief frequency">
                    {(['Daily', 'Weekly'] as const).map((f) => (
                      <button key={f} type="button" className={`${s.pill} label-md`} aria-pressed={p.frequency === f} onClick={() => set({ frequency: f })}>
                        {f}
                      </button>
                    ))}
                  </div>
                </div>
                <div className={s.line}>
                  <span className="label-md text-primary">Delivery time</span>
                  <SelectField label="Delivery time" value={p.time} options={TIMES} onChange={(v) => set({ time: v })} />
                </div>
                <div className={s.sub}>
                  <span className="label-md text-secondary">Channel</span>
                  <div className={s.pills} role="group" aria-label="Channel">
                    {['In app', 'Email', 'WhatsApp'].map((c) => (
                      <button key={c} type="button" className={`${s.pill} label-md`} aria-pressed={p.channels.includes(c)} onClick={() => set({ channels: toggle(p.channels, c) })}>
                        {c}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className={s.col}>
                <div className={s.line}>
                  <span className="label-md text-primary">Quiet hours</span>
                  <Switch label="Quiet hours" checked={p.quiet} onChange={(v) => set({ quiet: v })} />
                </div>
                {p.quiet && (
                  <div className={s.inline}>
                    <SelectField label="Quiet from" value={p.quietFrom} options={HOURS} onChange={(v) => set({ quietFrom: v })} />
                    <Icon name="arrow-right" size={16} />
                    <SelectField label="Quiet until" value={p.quietTo} options={HOURS} onChange={(v) => set({ quietTo: v })} />
                  </div>
                )}
                <div className={s.line}>
                  <span className="label-md text-primary">During exams: urgent only</span>
                  <Switch label="During exams: urgent only" checked={p.examUrgentOnly} onChange={(v) => set({ examUrgentOnly: v })} />
                </div>
                <div className={s.line}>
                  <span className="label-md text-primary">Weekly progress report</span>
                  <Switch label="Weekly progress report" checked={p.weeklyReport} onChange={(v) => set({ weeklyReport: v })} />
                </div>
                {p.weeklyReport && (
                  <div className={s.line}>
                    <span className="label-md text-secondary">Day</span>
                    <SelectField label="Report day" value={p.weeklyDay} options={DAYS} onChange={(v) => set({ weeklyDay: v })} />
                  </div>
                )}
              </div>
            </div>
          </Section>

          <Section title="Alert thresholds" hint="when KAI should speak up">
            <div className={s.grid}>
              <Slider label="Attendance warning below" min={75} max={90} unit="%" value={p.thresholds.attendance} onChange={(v) => th({ attendance: v })} />
              <Slider label="Deadline heads-up (days before)" min={1} max={7} unit="" value={p.thresholds.deadlineDays} onChange={(v) => th({ deadlineDays: v })} />
              <Slider label="Low quiz score" min={30} max={70} unit="%" value={p.thresholds.quiz} onChange={(v) => th({ quiz: v })} />
              <Slider label="Study plan slipping after (missed tasks)" min={1} max={5} unit="" value={p.thresholds.missedTasks} onChange={(v) => th({ missedTasks: v })} />
            </div>
            <div className={s.effect} style={{ marginTop: 'var(--space-16)' }}>
              <span className="label-sm text-tertiary">Current effect</span>
              <p className="body-md text-primary" aria-live="polite">
                With these settings, <strong className={`${s.effectNum} heading-sm`}>{reaching}</strong> of 9 items reach today’s brief
              </p>
            </div>
          </Section>

          <Section title="What KAI brings you" hint="turn off what you don't want">
            <ul className={s.list}>
              {ROWS.map((r) => (
                <li key={r.id}>
                  <span className={s.grow}>
                    <span className={`${s.inline} label-md text-primary`}>
                      {r.label}
                      {r.tip && <InfoTip label={`About ${r.label}`}>{r.tip}</InfoTip>}
                    </span>
                    {r.count && <span className="body-xs text-tertiary">{r.count}</span>}
                  </span>
                  {r.locked && <span className="body-xs text-tertiary">always delivered</span>}
                  <Switch label={r.label} checked={r.locked ? true : p.toggles[r.id]} disabled={r.locked} onChange={(v) => set({ toggles: { ...p.toggles, [r.id]: v } })} />
                </li>
              ))}
            </ul>
          </Section>

          <Section title="My data">
            <div className={s.line}>
              <span className={s.grow}>
                <span className="label-md text-primary">Sources KAI uses</span>
                <span className="body-sm text-secondary">Timetable · LMS · attendance · results · fees · goals</span>
              </span>
              <span className="body-xs text-tertiary">Set by your university</span>
              <Link to="/student/settings/kai" className={`${s.link} label-md`}>
                KAI settings
              </Link>
            </div>
          </Section>

          <div className={s.footer}>
            <button
              type="button"
              className={`${s.link} label-md`}
              onClick={() => {
                setP(defaultBriefPrefs);
                setSaved(false);
              }}
            >
              Reset to defaults
            </button>
            <span className={s.saveArea}>
              {saved && (
                <span className={`${s.saved} label-md`} role="status">
                  <Icon name="check" size={16} /> Saved · your brief updates now
                </span>
              )}
              <Button variant="primary" onClick={save}>
                Save
              </Button>
            </span>
          </div>
        </div>

        <aside className={s.preview} aria-label="Live preview of your brief">
          <div className={s.previewHead}>
            <span className="heading-sm text-primary">Your brief</span>
            <span className="body-xs text-tertiary">Live preview</span>
          </div>
          <p className={`body-sm text-secondary ${s.goalLine}`}>
            Goal: <strong className="text-primary">{GOALS.find((g) => g.id === p.goal)?.label}</strong> · target CGPA {p.targetCgpa}
          </p>
          <div className={s.previewCard}>
            <dl className={s.nums}>
              {p.numbers.map((k) => (
                <div key={k}>
                  <dt className="body-xs text-tertiary">{k}</dt>
                  <dd className="label-md text-primary tabular">{NUMBER_VALUE[k] ?? '–'}</dd>
                </div>
              ))}
            </dl>
            <p className="label-sm text-secondary">For you today</p>
            <ol className={s.previewList}>
              {preview.map((c, i) => (
                <li key={c.id}>
                  <span className={`${s.previewN} label-sm`}>{i + 1}</span>
                  <span className={s.previewIcon} data-tone={c.tone} aria-hidden="true">
                    <Icon name={c.icon} size={16} />
                  </span>
                  <span className={s.previewText}>
                    <span className="label-md text-primary">{c.title}</span>
                    <span className="body-xs text-tertiary">{c.line}</span>
                  </span>
                </li>
              ))}
            </ol>
            <p className="body-xs text-tertiary">
              <strong className="text-primary">{reaching}</strong> of 9 items pass your settings · top {preview.length} shown
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
