import { useCallback, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { Card, CardHeader, KaiNote, StatStrip } from '@/components/composites';
import { Dialog, Input, KaiPromptBar, PageHeader, SelectField, TextArea, Toast } from '@/components/controls';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { serviceRequests, type RequestRow } from '@/data/student/campus.sample';
import { campus as c, ReqRows } from '../campus/parts';
import { KaiChat } from '@/screens/student/kai/KaiChat';
import s from './services.module.css';

const LAUNCHER = { context: 'Campus services', suggestions: ['Where is my Wi-Fi ticket?', 'What’s the curfew on weekends?'] as [string, string] };
const PROMPTS = ['Where is my Wi-Fi ticket?', 'What’s the curfew on weekends?', { label: 'Request a night-out for Saturday', kind: 'draft' as const }];
const CATS = ['Electrical', 'Plumbing', 'Wi-Fi', 'Housekeeping', 'Safety', 'Something else'];

/** S14 Campus Services (Figma 179:5685) and S14.1 Night-out request (179:6038, `?view=nightout`). */
export function CampusServices() {
  const [params] = useSearchParams();
  return params.get('view') === 'nightout' ? <NightOut /> : <ServicesHome />;
}

function ServicesHome() {
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();
  const navigate = useNavigate();
  const [rows, setRows] = useState<RequestRow[]>(serviceRequests);
  const [all, setAll] = useState(false);
  const [view, setView] = useState<RequestRow | null>(null);
  const [issue, setIssue] = useState(false);
  const [cat, setCat] = useState('Electrical');
  const [desc, setDesc] = useState('');
  const loc = useLocation();
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(() => {
    const m = (loc.state as { toast?: string } | null)?.toast;
    return m ? { msg: m } : null;
  });
  const closeToast = useCallback(() => setToast(null), []);
  const active = rows.filter((r) => r.status.tone === 'warning' || r.status.tone === 'info');
  const done = rows.length - active.length;
  const goNight = () => navigate('/student/services?view=nightout');
  const [nightChat, setNightChat] = useState(false);

  const start: { icon: IconName; title: string; body: string; onClick: () => void }[] = [
    { icon: 'calendar', title: 'Night-out request', body: 'Ask permission to leave campus.', onClick: () => setNightChat(true) },
    { icon: 'alert', title: 'Report a campus issue', body: 'Electrical, plumbing, Wi-Fi and more.', onClick: () => setIssue(true) },
  ];

  return (
    <div className={c.page}>
      <PageHeader title="Permission, repairs and help without the runaround." />
      <KaiPromptBar topic="your requests" onAsk={(q) => (/night-out/i.test(q) ? setNightChat(true) : ask(q))} prompts={PROMPTS} />
      <KaiChat
        open={nightChat}
        onClose={() => setNightChat(false)}
        title="Night-out request"
        context="Campus Services · uses your timetable, hostel rules and profile"
        command="Request a night-out for Saturday."
        intro="I’ll fill the night-out request from what you told me and check it against the hostel rules. Nothing is sent until you submit."
        pulled={{ lead: 'From your message and profile:', bullets: ['Leaving Sat 5 Dec 2026 at 06:30 PM', 'Going to Indiranagar, Bengaluru: dinner with family', 'Emergency contact: Ramesh R (father)'] }}
        steps={[
          {
            id: 'back',
            ask: 'When will you be back on campus?',
            label: 'Expected return',
            options: [
              { value: '10:30 PM', label: '10:30 PM', hint: 'Before the 23:00 curfew' },
              { value: '09:30 PM', label: '09:30 PM', hint: 'An hour earlier' },
            ],
            suggest: ['10:30 PM'],
            why: 'The weekend curfew is 23:00.',
          },
        ]}
        working={(a) => [`Back by ${a.back?.[0] ?? '10:30 PM'}: before the 23:00 curfew`, 'No class or exam clash on Saturday', { text: 'Mess-off for Saturday dinner not marked yet', warn: true }]}
        resultTitle="Night-out request · to the hostel team"
        renderResult={(a) => (
          <dl className={s.chatRows}>
            {[
              ['Leaving', 'Sat 5 Dec 2026 · 06:30 PM'],
              ['Return', `Sat 5 Dec 2026 · ${a.back?.[0] ?? '10:30 PM'}`],
              ['Where', 'Indiranagar, Bengaluru'],
              ['Emergency contact', 'Ramesh R (father) · +91 98450 •••••'],
              ['Reason', 'Dinner with family in the city.'],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="body-sm text-secondary">{k}</dt>
                <dd className="body-sm text-primary">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        followUps={[
          {
            label: 'Mark mess-off too?',
            reply: (
              <>
                <p className="body-md text-primary">You’ll miss Saturday dinner. Mark a mess-off and you get the rebate.</p>
                <div>
                  <Button size="sm" variant="ai" to="/student/mess?tab=off&kai=messoff">
                    Mark mess-off with KAI
                  </Button>
                </div>
              </>
            ),
          },
          { label: 'How long does approval take?', reply: 'The hostel team usually reviews night-out requests within a few hours. You’ll see the status under My requests.' },
        ]}
        confirmLabel="Submit request"
        confirmIcon="send"
        onConfirm={() => {
          setNightChat(false);
          setToast({ msg: 'Night-out request K42-NO-018 sent to the hostel team' });
        }}
        secondary={{ label: 'Edit in the form', icon: 'edit', onClick: () => (setNightChat(false), goNight()) }}
        footnote="By submitting, you confirm the details are accurate. Nothing is sent until you submit."
      />
      <StatStrip
        label="Your requests"
        variant="compact"
        stats={[
          { label: 'Open', value: active.length, meta: 'waiting for action' },
          { label: 'Pending review', value: active.filter((r) => r.status.tone === 'warning').length, meta: 'usually within 1 working day', tone: 'warning' },
          { label: 'Completed', value: done, meta: 'this term' },
          { label: 'Quick help', value: '24/7', meta: 'security · ext 100', tone: 'danger' },
        ]}
      />
      <div className={c.columns}>
        <div className={c.left}>
          <Card aria-labelledby="cs-start">
            <CardHeader id="cs-start" title="Start a request" />
            <div className={s.starts}>
              {start.map((t) => (
                <button key={t.title} type="button" className={s.start} onClick={t.onClick}>
                  <Icon name={t.icon} size={20} />
                  <span className="heading-sm text-primary">{t.title}</span>
                  <span className="body-sm text-secondary">{t.body}</span>
                </button>
              ))}
            </div>
            <div className={s.gap}>
              <KaiNote>Or describe it to KAI and check the draft.</KaiNote>
            </div>
          </Card>
          <Card aria-labelledby="cs-req">
            <div className={s.cardHead}>
              <h2 id="cs-req" className="heading-sm text-primary">
                Your requests
              </h2>
              <button type="button" className={`label-sm text-link ${c.linkBtn}`} onClick={() => setAll(!all)} aria-expanded={all}>
                {all ? 'Show open' : `All ${rows.length}`}
              </button>
            </div>
            <ReqRows
              rows={all ? rows : active}
              action={(r) => (
                <Button size="sm" width={132} onClick={() => setView(r)} aria-label={`View ${r.title}`}>
                  View
                </Button>
              )}
            />
          </Card>
        </div>
        <div className={c.right}>
          <Card aria-labelledby="cs-how">
            <CardHeader id="cs-how" title="How it works" />
            <ol className={s.steps}>
              {[
                ['Tell us what you need', 'Add the details a warden or service team needs to act.'],
                ['Keep your reference', 'Every request gets a number you can come back to.'],
                ['Follow the status', 'See when it’s pending, in review or done.'],
              ].map(([t, b], i) => (
                <li key={t}>
                  <span className={`label-sm ${s.num}`}>{i + 1}</span>
                  <span className={c.rowText}>
                    <span className="label-md text-primary">{t}</span>
                    <span className="body-xs text-secondary">{b}</span>
                  </span>
                </li>
              ))}
            </ol>
          </Card>
        </div>
      </div>

      <Dialog
        open={!!view}
        onClose={() => setView(null)}
        title={view?.title}
        description={view?.meta}
        footer={
          <>
            {view?.status.tone === 'warning' && (
              <Button
                onClick={() => {
                  const r = view;
                  setRows((x) => x.map((y) => (y.id === r.id ? { ...y, status: { label: 'Withdrawn', tone: 'neutral' } } : y)));
                  setView(null);
                  setToast({ msg: `${r.id} withdrawn`, undo: () => setRows((x) => x.map((y) => (y.id === r.id ? r : y))) });
                }}
              >
                Withdraw request
              </Button>
            )}
            <Button variant="primary" onClick={() => setView(null)}>
              Done
            </Button>
          </>
        }
      >
        <p className="body-sm text-secondary">
          Status: <span className="label-md text-primary">{view?.status.label}</span>. You’ll get a notification when the team updates it.
        </p>
      </Dialog>

      <Dialog
        open={issue}
        onClose={() => setIssue(false)}
        title="Report a campus issue"
        footer={
          <>
            <Button onClick={() => setIssue(false)}>Cancel</Button>
            <Button
              variant="primary"
              disabled={!desc.trim()}
              onClick={() => {
                const id = 'K42-IS-045';
                setRows((x) => [{ id, icon: 'alert', title: desc.trim(), meta: `${id} · ${cat} · raised today`, status: { label: 'Pending', tone: 'warning' } }, ...x]);
                setIssue(false);
                setDesc('');
                setToast({ msg: `Issue ${id} sent`, undo: () => setRows((x) => x.filter((y) => y.id !== id)) });
              }}
            >
              Submit
            </Button>
          </>
        }
      >
        <div className={c.stack}>
          <label className={c.field}>
            <span className="label-md text-primary">Category</span>
            <SelectField label="Category" value={cat} onChange={setCat} options={CATS.map((x) => ({ value: x, label: x }))} />
          </label>
          <label className={c.field}>
            <span className="label-md text-primary">What’s wrong?</span>
            <TextArea aria-label="What’s wrong?" rows={3} value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="e.g. Room light flickering in C-214" />
          </label>
        </div>
      </Dialog>
      {toast && <Toast tone="success" message={toast.msg} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}

function FromChat() {
  return (
    <span className={`body-xs text-ai ${c.from}`}>
      <Icon name="sparkles" size={12} />
      from your chat
    </span>
  );
}

function NightOut() {
  usePageBreadcrumb('Campus Services / Night-out request');
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();
  const navigate = useNavigate();
  const [f, setF] = useState({
    leave: 'Sat 5 Dec 2026',
    depart: '06:30 PM',
    ret: 'Sat 5 Dec 2026',
    back: '10:30 PM',
    where: 'Indiranagar, Bengaluru',
    contact: 'Ramesh R (father) · +91 98450 •••••',
    reason: 'Dinner with family in the city.',
  });
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  const missing = Object.values(f).some((v) => !v.trim());
  const field = (k: keyof typeof f, label: string, chat = true) => (
    <label className={c.field}>
      <span className={c.fieldLabel}>
        <span className="label-md text-primary">{label}</span>
        {chat && <FromChat />}
      </span>
      <Input aria-label={label} value={f[k]} onChange={set(k)} />
    </label>
  );

  return (
    <div className={c.page}>
      <PageHeader
        title="Night-out request"
        subtitle="Usually reviewed by the hostel team within a few hours"
        actions={
          <Button icon="alert" to="/student/services">
            Report an issue instead
          </Button>
        }
      />
      <KaiPromptBar topic="your requests" onAsk={ask} prompts={PROMPTS} />
      <div className={c.columns}>
        <Card aria-labelledby="no-form">
          <form
            className={c.stack}
            onSubmit={(e) => {
              e.preventDefault();
              if (missing) return;
              navigate('/student/services', { state: { toast: 'Night-out request K42-NO-018 sent to the hostel team' } });
            }}
          >
            <div className={c.stack}>
              <h2 id="no-form" className="heading-sm text-primary">
                Plan your return clearly
              </h2>
            </div>
            <div className={c.fieldGrid}>
              {field('leave', 'Leaving date')}
              {field('depart', 'Departure time')}
              {field('ret', 'Return date')}
              {field('back', 'Expected return')}
            </div>
            {field('where', 'Where are you going?')}
            {field('contact', 'Emergency contact', false)}
            {field('reason', 'Reason')}
            <div className={c.formFoot}>
              <p className="body-xs text-tertiary">By submitting, you confirm the details are accurate.</p>
              <Button variant="primary" icon="send" type="submit" disabled={missing}>
                Submit request
              </Button>
            </div>
          </form>
        </Card>
        <div className={c.right}>
          <Card aria-labelledby="no-check">
            <CardHeader id="no-check" title="KAI checked" />
            <ul className={c.checks}>
              <li className="body-sm text-primary">
                <Icon name="check" size={14} className={c.ok} /> Back before the 23:00 curfew
              </li>
              <li className="body-sm text-primary">
                <Icon name="check" size={14} className={c.ok} /> No class or exam clash on Saturday
              </li>
              <li className="body-sm text-primary">
                <Icon name="alert" size={14} className={c.warn} /> Mess-off for Saturday dinner not marked yet
              </li>
            </ul>
            <div className={s.gap}>
              <Button size="sm" variant="ai" to="/student/mess?tab=off&kai=messoff">
                Mark mess-off too
              </Button>
            </div>
          </Card>
          <KaiNote>KAI filled this in. Check it, then submit.</KaiNote>
        </div>
      </div>
    </div>
  );
}
