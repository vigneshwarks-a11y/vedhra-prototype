import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card, CardHeader } from '@/components/composites';
import { InlinePanel } from '@/components/InlinePanel';
import { KaiPromptBar, PageHeader, SelectField, Tabs, TextArea, Toast } from '@/components/controls';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { meals, messOffs, SAT_MESS_OFF, weekMenu, type MessOff } from '@/data/student/campus.sample';
import { campus as c, KV, SampleNote } from '../campus/parts';
import s from './mess.module.css';

type Tab = 'today' | 'week' | 'off' | 'feedback';
const TABS: Tab[] = ['today', 'week', 'off', 'feedback'];
const LAUNCHER = { context: 'About the mess', suggestions: ['What’s for dinner tonight?', 'How many mess-off days do I have left?'] as [string, string] };
const ALLOWED = 6;
const DAYS = ['Thu 3 Dec', 'Fri 4 Dec', 'Sun 6 Dec', 'Mon 7 Dec'];
const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'All meals'];
const REBATE: Record<string, number> = { Breakfast: 30, Lunch: 50, Dinner: 40, 'All meals': 200 };

function Rating({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  return (
    <div className={s.rateRow}>
      <span className="label-md text-primary">{label}</span>
      <div className={s.scale} role="radiogroup" aria-label={`Rate ${label}`}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={value === n} className={`label-sm ${s.rate} ${n <= value ? s.rateOn : ''}`} onClick={() => onChange(n)}>
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

/** S13 Mess: Today (179:5372) · This week (196:17774) · Mess-off (196:18101) · Feedback (196:18406) · S13.1 KAI task (191:13058). Sample data. */
export function StudentMess() {
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();
  const [params, setParams] = useSearchParams();
  const tab = (TABS.includes(params.get('tab') as Tab) ? params.get('tab') : 'today') as Tab;
  const setTab = (t: Tab) => setParams(t === 'today' ? {} : { tab: t }, { replace: true });
  const closeTask = () => {
    setTask(false);
    if (params.get('kai')) setParams(tab === 'today' ? {} : { tab }, { replace: true });
  };

  const [offs, setOffs] = useState<MessOff[]>(messOffs);
  const [task, setTask] = useState(false);
  const [dlg, setDlg] = useState(false);
  const [day, setDay] = useState(DAYS[0]);
  const [meal, setMeal] = useState('Dinner');
  const [rates, setRates] = useState({ b: 4, l: 3 });
  const [comment, setComment] = useState('The dal was a bit too salty today.');
  const [sent, setSent] = useState(false);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const satMarked = offs.some((o) => o.id === SAT_MESS_OFF.id);
  const rebate = offs.reduce((n, o) => n + o.rebate, 0);
  const markSat = () => setTask(true);
  const kaiParam = params.get('kai');
  useEffect(() => {
    if (kaiParam === 'messoff') setTask(true);
  }, [kaiParam]);

  const side = (
    <div className={c.right}>
      {/* The mess-off suggestion lives in the KAI line at the top of the screen (one notice per screen) */}
      <Card aria-labelledby="ms-month">
        <CardHeader id="ms-month" title="This month" />
        <KV
          rows={[
            { label: 'Mess-off days', value: `${offs.length} of ${ALLOWED} allowed` },
            { label: 'Rebate due', value: `₹${rebate}` },
          ]}
        />
      </Card>
      <Card aria-labelledby="ms-rate">
        <CardHeader id="ms-rate" title="Last week’s rating" />
        <KV
          rows={[
            { label: 'Your average', value: '3.8 of 5' },
            { label: 'Mess 2 average', value: '3.6 of 5' },
          ]}
        />
      </Card>
      <SampleNote what="Mess" />
    </div>
  );

  return (
    <div className={c.page}>
      <PageHeader
        title="Mess"
        subtitle="Mess 2 · Veg plan"
        actions={
          <>
            <>
              <Button icon="calendar" onClick={() => setDlg(true)}>
                Mess-off request
              </Button>
              <Button icon="message" onClick={() => setTab('feedback')}>
                Rate today’s food
              </Button>
            </>
          </>
        }
      />
      <KaiPromptBar
        topic="the mess"
        onAsk={(q) => (/mess-off for saturday/i.test(q) ? markSat() : ask(q))}
        prompts={['What’s for dinner tonight?', 'How many mess-off days do I have left?', { label: 'Mark a mess-off for Saturday dinner', kind: 'draft' }]}
      />
      <Tabs
        label="Mess"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'today', label: 'Today' },
          { id: 'week', label: 'This week' },
          { id: 'off', label: 'Mess-off' },
          { id: 'feedback', label: 'Feedback' },
        ]}
      />
      <div className={c.columns}>
        <div className={c.left}>
          {tab === 'today' && (
            <div className={s.meals}>
              {meals.map((m) => (
                <section key={m.name} className={`${s.meal} ${m.next ? s.mealNext : ''}`} aria-label={m.name}>
                  <div className={s.mealHead}>
                    <h2 className="heading-sm text-primary">{m.name}</h2>
                    {m.next && <Badge tone="info">Next</Badge>}
                  </div>
                  <p className="body-xs text-secondary tabular">{m.time}</p>
                  <p className="body-sm text-primary">{m.menu}</p>
                </section>
              ))}
            </div>
          )}
          {tab === 'week' && (
            <Card aria-labelledby="ms-week">
              <CardHeader id="ms-week" title="Mess 2 · week of 30 Nov" />
              <table className={s.table}>
                <thead>
                  <tr className="caption-overline text-tertiary">
                    <th scope="col">Day</th>
                    <th scope="col">Breakfast</th>
                    <th scope="col">Lunch</th>
                    <th scope="col">Dinner</th>
                  </tr>
                </thead>
                <tbody className="body-sm text-primary">
                  {weekMenu.map((d) => (
                    <tr key={d.day} aria-current={d.today ? 'date' : undefined}>
                      <th scope="row" className={d.today ? 'text-link' : undefined}>
                        {d.day}
                      </th>
                      <td>{d.b}</td>
                      <td>{d.l}</td>
                      <td className={d.nightOut && satMarked ? 'text-warning body-xs' : undefined}>{d.nightOut && satMarked ? 'Mess-off (night-out)' : d.d}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
          {tab === 'off' && (
            <>
              <Card aria-labelledby="ms-off">
                <CardHeader id="ms-off" title={`Mess-off days · ${offs.length} of ${ALLOWED} used this month`} />
                <ul className={c.list}>
                  {offs.map((o) => (
                    <li key={o.id} className={c.row}>
                      <span className={c.tile}>
                        <Icon name="calendar" size={16} />
                      </span>
                      <span className={c.rowText}>
                        <span className="label-md text-primary">{o.title}</span>
                        <span className="body-xs text-tertiary">{o.meta}</span>
                      </span>
                      <Badge tone={o.id.startsWith('new') || o.id === SAT_MESS_OFF.id ? 'info' : 'success'}>{o.id.startsWith('new') || o.id === SAT_MESS_OFF.id ? 'Submitted' : 'Approved'}</Badge>
                    </li>
                  ))}
                </ul>
                <div className={s.offFoot}>
                  <Button size="sm" icon="plus" onClick={() => setDlg(true)} disabled={offs.length >= ALLOWED}>
                    Request a mess-off
                  </Button>
                </div>
              </Card>
            </>
          )}
          {tab === 'feedback' && (
            <Card aria-labelledby="ms-fb">
              <CardHeader id="ms-fb" title="Rate today’s food · anonymous" />
              {sent ? (
                <p className="body-sm text-secondary">Thanks. Sent anonymously.</p>
              ) : (
                <form
                  className={s.form}
                  onSubmit={(e) => {
                    e.preventDefault();
                    setSent(true);
                    setToast({ msg: 'Feedback sent anonymously', undo: () => setSent(false) });
                  }}
                >
                  <Rating label="Breakfast · idli, sambar" value={rates.b} onChange={(b) => setRates({ ...rates, b })} />
                  <Rating label="Lunch · dal tadka, aloo gobi" value={rates.l} onChange={(l) => setRates({ ...rates, l })} />
                  <label className={c.field}>
                    <span className="label-md text-primary">Anything else?</span>
                    <TextArea aria-label="Anything else?" rows={3} value={comment} onChange={(e) => setComment(e.target.value)} />
                  </label>
                  <div className={s.submit}>
                    <Button variant="primary" icon="send" type="submit">
                      Submit
                    </Button>
                  </div>
                </form>
              )}
            </Card>
          )}
        </div>
        {side}
      </div>

      <KaiTaskPanel
        open={task}
        onClose={closeTask}
        context="Mess · uses your night-out request"
        command="Mark mess-off for Saturday dinner."
        steps={[{ text: 'Matched it to your night-out on Sat 5 Dec' }, { text: `You have ${ALLOWED - offs.length} mess-off days left this month` }]}
        resultIcon="calendar"
        resultTitle="Mess-off · Sat 5 Dec · dinner"
        rows={[
          { label: 'Meal', value: 'Dinner · 19:30 to 21:30' },
          { label: 'Mess-off days', value: `${offs.length + 1} of ${ALLOWED} used after this` },
          { label: 'Rebate', value: `₹${rebate} → ₹${rebate + SAT_MESS_OFF.rebate}`, tone: 'success' },
        ]}
        confirmLabel="Confirm mess-off"
        onEdit={() => {
          closeTask();
          setDlg(true);
        }}
        onConfirm={() => {
          closeTask();
          setOffs((o) => [...o, SAT_MESS_OFF]);
          setToast({ msg: 'Mess-off marked for Sat 5 Dec dinner', undo: () => setOffs((o) => o.filter((x) => x.id !== SAT_MESS_OFF.id)) });
        }}
        footnote="Nothing is sent or changed until you confirm."
      />
      <InlinePanel
        open={dlg}
        onClose={() => setDlg(false)}
        title="Request a mess-off"
        description={`${ALLOWED - offs.length} of ${ALLOWED} days left this month. The mess office approves it.`}
        footer={
          <>
            <Button onClick={() => setDlg(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                const id = `new-${day}-${meal}`;
                setDlg(false);
                if (offs.some((o) => o.id === id)) return;
                setOffs((o) => [...o, { id, title: `${day} · ${meal.toLowerCase()}`, meta: `Requested today · rebate ₹${REBATE[meal]}`, rebate: REBATE[meal] }]);
                setToast({ msg: `Mess-off requested for ${day}`, undo: () => setOffs((o) => o.filter((x) => x.id !== id)) });
              }}
            >
              Request mess-off
            </Button>
          </>
        }
      >
        <div className={c.fieldGrid}>
          <label className={c.field}>
            <span className="label-md text-primary">Day</span>
            <SelectField label="Day" value={day} onChange={setDay} options={DAYS.map((d) => ({ value: d, label: d }))} />
          </label>
          <label className={c.field}>
            <span className="label-md text-primary">Meal</span>
            <SelectField label="Meal" value={meal} onChange={setMeal} options={MEALS.map((d) => ({ value: d, label: d }))} />
          </label>
        </div>
      </InlinePanel>
      {toast && <Toast tone="success" message={toast.msg} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}
