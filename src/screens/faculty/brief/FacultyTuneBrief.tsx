import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { PageHeader, SelectField, Switch } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import {
  COURSES,
  FOCUS_MODES,
  LOCKED,
  NUMBERS,
  applyBriefPrefs,
  defaultBriefPrefs,
  loadFacultyBriefPrefs,
  passingCards,
  saveFacultyBriefPrefs,
  type BriefPrefs,
  type Category,
  type ToggleId,
} from '@/data/faculty/briefPrefs';
import { facultyCandidateCards } from '@/screens/shared/kaiHome/kaiHomeData';
import s from '@/screens/student/brief/tuneBrief.module.css';

/** Sample values for the numbers row of the live preview (Dr. Mallika, Wed 2 Dec) */
const NUMBER_VALUE: Record<string, string> = {
  'Classes today': '2',
  'Scripts to grade': '5',
  'Pending approvals': '2',
  'Students below 75%': '6',
  'Free hours today': '2.5 h',
  'Next exam duty': 'Thu 10 Dec',
};

const opt = (a: string[]) => a.map((v) => ({ value: v, label: v }));
const TIMES = opt(['06:30', '07:00', '07:30', '08:00', '20:00']);
const HOURS = opt(Array.from({ length: 24 }, (_, h) => `${String(h).padStart(2, '0')}:00`));
const DAYS = opt(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']);

const ROWS: { id: ToggleId; label: string; count?: string; locked?: boolean; tip?: string }[] = [
  { id: 'grading', label: 'Grading & evaluation due', count: '5 scripts' },
  { id: 'attendance', label: 'Attendance to mark', locked: true },
  { id: 'atrisk', label: 'Students below 75%', count: '6 students' },
  { id: 'leave', label: 'Leave requests & approvals', count: '2 pending' },
  { id: 'duties', label: 'Exam duties & invigilation', locked: true },
  { id: 'plan', label: 'Teaching plan & class prep', count: '3 classes' },
  { id: 'research', label: 'Research, thesis & scholar check-ins', count: '1 scholar' },
  { id: 'events', label: 'Events, FDPs & grant calls', count: '2 open' },
  { id: 'tips', label: 'General teaching tips', tip: 'Generic teaching tips rarely help; KAI sends task-specific reminders instead.' },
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
export function FacultyTuneBrief() {
  usePageBreadcrumb('Home / Tune my brief');
  const [p, setP] = useState<BriefPrefs>(loadFacultyBriefPrefs);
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
  const preview = applyBriefPrefs(facultyCandidateCards(), p);
  const th = (patch: Partial<BriefPrefs['thresholds']>) => set({ thresholds: { ...p.thresholds, ...patch } });
  const total = facultyCandidateCards().length;
  const reaching = passingCards(facultyCandidateCards(), p).length;
  const save = () => {
    saveFacultyBriefPrefs(p);
    setSaved(true);
  };

  return (
    <div className={s.page}>
      <PageHeader
        title="Tune my brief"
        subtitle="What KAI puts on Home, and in what order"
        kaiLine={false}
        actions={
          <Button variant="primary" to="/" icon="arrow-right">
            See my brief
          </Button>
        }
      />

      <div className={s.layout}>
        <div className={s.main}>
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
                  <span className="label-md text-primary">Weekly summary</span>
                  <Switch label="Weekly summary" checked={p.weeklyReport} onChange={(v) => set({ weeklyReport: v })} />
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
              <Slider label="At-risk attendance below" min={60} max={80} unit="%" value={p.thresholds.attendance} onChange={(v) => th({ attendance: v })} />
              <Slider label="Grading heads-up (days before)" min={1} max={7} unit="" value={p.thresholds.deadlineDays} onChange={(v) => th({ deadlineDays: v })} />
              <Slider label="Low class average" min={30} max={70} unit="%" value={p.thresholds.quiz} onChange={(v) => th({ quiz: v })} />
              <Slider label="Unmarked sessions before alert" min={1} max={5} unit="" value={p.thresholds.missedTasks} onChange={(v) => th({ missedTasks: v })} />
            </div>
            <div className={s.effect} style={{ marginTop: 'var(--space-16)' }}>
              <span className="label-sm text-tertiary">Current effect</span>
              <p className="body-md text-primary" aria-live="polite">
                With these settings, <strong className={`${s.effectNum} heading-sm`}>{reaching}</strong> of {total} items reach today’s brief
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
                <span className="body-sm text-secondary">Timetable · LMS · attendance · exam duties · research</span>
              </span>
              <span className="body-xs text-tertiary">Set by your university</span>
              <Link to="/settings/kai" className={`${s.link} label-md`}>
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
              <strong className="text-primary">{reaching}</strong> of {total} items pass your settings · top {preview.length} shown
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
}
