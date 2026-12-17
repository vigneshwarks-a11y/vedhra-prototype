import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Badge } from '@/components/primitives';
import { findKaiTask } from '@/data/kaiTasks.sample';
import { KaiReport, type ReportData } from '@/screens/shared/kaiTask/KaiReport';
import type { HomeModel } from './kaiHomeData';
import s from './kaiHome.module.css';

type Setup = { day: string; time: string; include: string[] };
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const TIMES = ['06:00', '07:00', '08:00', '09:00'];
const FULL: Record<string, string> = { Mon: 'Monday', Tue: 'Tuesday', Wed: 'Wednesday', Thu: 'Thursday', Fri: 'Friday', Sat: 'Saturday', Sun: 'Sunday' };
const key = (p: string) => `vedhra.kaiHome.brief.v1.${p}`;

function load(p: string): Setup | null {
  try {
    const raw = window.localStorage.getItem(key(p));
    return raw ? (JSON.parse(raw) as Setup) : null;
  } catch {
    return null;
  }
}

/** Weekly KAI brief: stacked card. Set up inline (day, time, what to include), then open the saved report. */
export function WeeklyBrief({ model }: { model: HomeModel }) {
  const [saved, setSaved] = useState<Setup | null>(() => load(model.portal));
  const [editing, setEditing] = useState(false);
  const [reading, setReading] = useState(false);
  const [draft, setDraft] = useState<Setup>(() => saved ?? { day: 'Mon', time: '08:00', include: model.includeOptions.slice(0, 3).map((o) => o.id) });

  const save = () => {
    setSaved(draft);
    setEditing(false);
    try {
      window.localStorage.setItem(key(model.portal), JSON.stringify(draft));
    } catch {
      /* storage unavailable: lasts for this visit only */
    }
  };
  const toggle = (id: string) => setDraft((d) => ({ ...d, include: d.include.includes(id) ? d.include.filter((x) => x !== id) : [...d.include, id] }));

  if (reading) {
    const t = findKaiTask(model.portal === 'student' ? 'student' : 'faculty', model.reportTask);
    if (t) {
      const data: ReportData = {
        t,
        who: model.firstName,
        date: new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
        jobs: t.actions.slice(0, 3).map((a) => ({ label: a.label, status: 'Planned', done: false })),
        answers: [],
        follow: [],
      };
      return (
        <div className={s.reportBox}>
          <div>
            <Button variant="secondary" size="sm" icon="chevron-left" onClick={() => setReading(false)}>
              Back
            </Button>
          </div>
          <KaiReport data={data} />
        </div>
      );
    }
  }

  const open = editing;
  return (
    <div className={s.stack}>
      <section className={s.brief} aria-label="Weekly KAI brief">
        <div className={s.briefHead}>
          <span className={s.tile} data-tone="ai" aria-hidden="true">
            <Icon name="sparkles" size={20} />
          </span>
          <div className={s.briefTitle}>
            <h2 className="heading-sm text-primary">{saved && !editing ? `${FULL[saved.day]}’s brief is ready` : 'Set up your weekly brief'}</h2>
            <p className="body-sm text-secondary">{saved && !editing ? `${saved.day} ${saved.time} · ${saved.include.length} sections` : 'One summary, every week'}</p>
          </div>
          <InfoTip label="About the weekly brief">KAI writes it from your timetable and records. Nothing is sent to anyone.</InfoTip>
          {!saved && !editing && (
            <Button variant="secondary" icon={null} onClick={() => setEditing(true)}>
              Set up
            </Button>
          )}
          {saved && !editing && (
            <>
              <Button variant="secondary" icon={null} onClick={() => setReading(true)}>
                Open
              </Button>
              <button type="button" className={s.iconBtn} aria-label="Change brief setup" onClick={() => setEditing(true)}>
                <Icon name="settings" size={16} />
              </button>
            </>
          )}
        </div>

        {open && (
          <div className={s.setup}>
            <div className={s.row}>
              <span className="label-sm text-secondary">Day</span>
              <div className={s.chips}>
                {DAYS.map((d) => (
                  <button key={d} type="button" className={s.chip} aria-pressed={draft.day === d} onClick={() => setDraft({ ...draft, day: d })}>
                    {d}
                  </button>
                ))}
              </div>
            </div>
            <div className={s.row}>
              <span className="label-sm text-secondary">Time</span>
              <div className={s.chips}>
                {TIMES.map((t) => (
                  <button key={t} type="button" className={s.chip} aria-pressed={draft.time === t} onClick={() => setDraft({ ...draft, time: t })}>
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div className={s.row}>
              <span className="label-sm text-secondary">Include</span>
              <div className={s.chips}>
                {model.includeOptions.map((o) => (
                  <button key={o.id} type="button" className={s.chip} aria-pressed={draft.include.includes(o.id)} onClick={() => toggle(o.id)}>
                    {draft.include.includes(o.id) && <Icon name="check" size={12} />}
                    {o.label}
                  </button>
                ))}
              </div>
            </div>
            <div className={s.setupFoot}>
              <Badge tone="neutral">
                {draft.day} {draft.time}
              </Badge>
              <span className={s.spacer} />
              {saved && (
                <Button variant="secondary" size="sm" onClick={() => setEditing(false)}>
                  Cancel
                </Button>
              )}
              <Button variant="primary" size="sm" disabled={!draft.include.length} onClick={save}>
                Save
              </Button>
            </div>
          </div>
        )}
      </section>
      <div className={s.peek} aria-hidden="true" />
    </div>
  );
}
