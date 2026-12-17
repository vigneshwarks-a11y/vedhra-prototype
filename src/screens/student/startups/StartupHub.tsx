import { useCallback, useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Badge } from '@/components/primitives';
import { Card, CardHeader, KaiInsight, StatStrip } from '@/components/composites';
import { Dialog, PageHeader, RadioGroup, TextArea, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import { campusSupport, domains, FOUNDER_COUNT, founders, MENTOR_COUNT, type Domain, type Founder } from '@/data/student/startups.sample';
import { startups, useStartups } from './store';
import s from './startups.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');
const NEW = '/student/startups/new';
const LAUNCHER = { context: 'About startups and alumni', suggestions: ['Which alumni founders fit my idea?', 'How do I get into the E-Cell demo day?'] as [string, string] };
const ASKS = ['Mentoring call', 'Feedback on my idea', 'Co-founder intros', 'Internship at their startup'] as const;
type Ask = (typeof ASKS)[number];

/**
 * Career · Startups & Alumni. For students who want to start something: alumni founders who opted in to hear from
 * students (request an intro), campus startup support (E-Cell, incubator, grant, startup semester), and a startup
 * plan made with KAI (full-page chat at /student/startups/new). Nothing is sent to an alumnus until the student
 * sends the request.
 */
export function StartupHub() {
  useKaiLauncher(LAUNCHER);
  const plan = useStartups((st) => st.plan);
  const intros = useStartups((st) => st.intros);
  const [domain, setDomain] = useState<'All' | Domain>('All');
  const [open, setOpen] = useState<Founder | null>(null);
  const [ask, setAsk] = useState<Ask>('Mentoring call');
  const [note, setNote] = useState('');
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const list = useMemo(() => {
    const base = domain === 'All' ? founders : founders.filter((f) => f.domain === domain);
    // Matches for the student's own idea first
    return [...base].sort((a, b) => Number(!!b.fit) - Number(!!a.fit));
  }, [domain]);
  const introOf = (id: string) => intros.find((x) => x.founderId === id);
  const matched = plan ? founders.filter((f) => plan.founders.includes(f.id)) : founders.filter((f) => f.fit).slice(0, 3);

  const startIntro = (f: Founder) => {
    setAsk(f.openTo.includes('Hiring interns') && !f.openTo.includes('Mentoring') ? 'Internship at their startup' : 'Mentoring call');
    setNote('');
    setOpen(f);
  };
  const send = () => {
    if (!open) return;
    const id = `in-${Date.now()}`;
    startups.addIntros([{ id, founderId: open.id, ask, note: note.trim() || `Hi ${open.name.split(' ')[0]}, I’m Arjun, a 3rd-year CS student. I’d value a short ${ask.toLowerCase()}.`, sent: 'Today', status: 'Sent' }]);
    setToast({ msg: `Intro request sent to ${open.name}. The alumni office passes it on; replies usually take ${open.replies}.`, undo: () => startups.removeIntro(id) });
    setOpen(null);
  };

  return (
    <div className={s.page}>
      <PageHeader
        title="Startups & Alumni"
        subtitle="Thinking of starting something? Meet alumni who have built companies, and use the campus support for student founders."
        actions={
          <Button variant="ai" to={NEW}>
            {plan ? 'Update my plan with KAI' : 'Plan my startup with KAI'}
          </Button>
        }
      />

      <StatStrip
        label="Startup network"
        stats={[
          { label: 'Alumni founders', value: String(FOUNDER_COUNT), meta: 'opted in to hear from students' },
          { label: 'Open to mentoring', value: String(MENTOR_COUNT), meta: 'reply in about 3 days' },
          { label: 'Your intro requests', value: String(intros.length), meta: `${intros.filter((x) => x.status === 'Accepted').length} accepted` },
          { label: 'Next demo day', value: '19 Dec', meta: 'apply by Thu 10 Dec' },
        ]}
      />

      {plan ? (
        <Card aria-labelledby="su-plan">
          <div className={s.stack}>
            <CardHeader id="su-plan" title="Your startup plan" link={{ label: 'Change with KAI', to: NEW }} />
            <div className={s.planHead}>
              <span className="label-lg text-primary">{plan.idea}</span>
              <span className="body-xs text-secondary">
                {plan.domain} · {plan.stage} · {plan.hoursWeek} h a week · made {plan.created}
              </span>
            </div>
            <p className="label-sm text-secondary">Next steps</p>
            <ul className={s.steps}>
              {plan.steps.map((st) => (
                <li key={st.id} className={cx(s.step, st.done && s.stepDone)}>
                  <input type="checkbox" checked={!!st.done} onChange={() => startups.toggleStep(st.id)} aria-label={`Mark “${st.text}” ${st.done ? 'not done' : 'done'}`} />
                  <span className={s.grow}>
                    <span className="body-sm text-primary">{st.text}</span>
                    <span className="body-xs text-secondary">{st.when}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      ) : (
        <KaiInsight
          headingLevel={2}
          source="from your projects, Razorpay internship and the alumni network"
          title="Your campus payments app could be a startup"
          body="2 alumni built payments products. E-Cell demo day is Sat 19 Dec."
          action={{ label: 'Plan my startup with KAI', to: NEW }}
          secondaryAction={{ label: 'See matching founders', onClick: () => setDomain('Fintech') }}
        />
      )}

      <div className={s.columns}>
        <Card className={s.tableCard} aria-labelledby="su-founders">
          <div className={s.cardPad}>
            <CardHeader id="su-founders" title="Alumni founders" />
            <p className="body-xs text-secondary">
              Showing {list.length} of {FOUNDER_COUNT}. They agreed to hear from current students. Matches for {plan ? 'your plan' : 'your projects'} are first.
            </p>
            <div className={s.filters} role="group" aria-label="Filter by domain">
              {domains.map((d) => (
                <button key={d} type="button" aria-pressed={domain === d} className={cx('label-sm', s.filter, domain === d && s.filterOn)} onClick={() => setDomain(d)}>
                  {d}
                </button>
              ))}
            </div>
          </div>
          <div className={s.tableWrap}>
            <table className={s.table}>
              <thead>
                <tr>
                  <th className="label-sm text-secondary">Founder</th>
                  <th className="label-sm text-secondary">Startup</th>
                  <th className="label-sm text-secondary">Open to</th>
                  <th className="label-sm text-secondary">
                    <span className="visually-hidden">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((f) => {
                  const r = introOf(f.id);
                  const match = plan ? plan.founders.includes(f.id) : !!f.fit;
                  return (
                    <tr key={f.id}>
                      <td>
                        <div className={s.who}>
                          <span className={cx('label-sm', s.initials)} aria-hidden="true">
                            {f.initials}
                          </span>
                          <span className={s.grow}>
                            <span className="label-md text-primary">{f.name}</span>
                            <span className="body-xs text-secondary">
                              {f.batch} · {f.city}
                            </span>
                          </span>
                        </div>
                      </td>
                      <td>
                        <span className={s.grow}>
                          <span className="label-md text-primary">
                            {f.startup} {match && <Badge tone="ai">✦ Match</Badge>}
                          </span>
                          <span className="body-xs text-secondary">
                            {f.what} · {f.stage}
                          </span>
                          {match && f.fit && <span className="body-xs text-ai">{f.fit}</span>}
                        </span>
                      </td>
                      <td>
                        <span className={s.tags}>
                          {f.openTo.map((o) => (
                            <span key={o} className={cx('body-xs', s.tag)}>
                              {o}
                            </span>
                          ))}
                        </span>
                      </td>
                      <td className={s.actionCell}>
                        {r ? (
                          <Badge tone={r.status === 'Accepted' ? 'success' : r.status === 'Declined' ? 'neutral' : 'info'}>{r.status === 'Sent' ? 'Intro requested' : r.status}</Badge>
                        ) : (
                          <Button size="sm" onClick={() => startIntro(f)}>
                            Request intro
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>

        <div className={s.side}>
          <Card aria-labelledby="su-intros">
            <div className={s.stack}>
              <CardHeader id="su-intros" title="Your intro requests" />
              {intros.length === 0 ? (
                <p className="body-sm text-secondary">No requests yet. Pick a founder and ask for an intro.</p>
              ) : (
                <ul className={s.list}>
                  {intros.map((x) => {
                    const f = founders.find((y) => y.id === x.founderId);
                    return (
                      <li key={x.id} className={s.listRow}>
                        <span className={s.grow}>
                          <span className="label-md text-primary">{f?.name ?? 'Alumnus'}</span>
                          <span className="body-xs text-secondary">
                            {x.ask} · sent {x.sent}
                          </span>
                          {x.reply && <span className="body-xs text-primary">{x.reply}</span>}
                        </span>
                        <Badge tone={x.status === 'Accepted' ? 'success' : 'info'}>{x.status === 'Sent' ? 'Waiting' : x.status}</Badge>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </Card>

          <Card aria-labelledby="su-support">
            <div className={s.stack}>
              <CardHeader id="su-support" title="Campus support for founders" />
              <ul className={s.list}>
                {campusSupport.map((c) => (
                  <li key={c.id} className={s.listRow}>
                    <span className={s.grow}>
                      <span className="label-md text-primary">{c.title}</span>
                      <span className="body-xs text-secondary">{c.meta}</span>
                      <span className="body-xs text-primary">{c.when}</span>
                    </span>
                    <Badge tone={c.tone}>{c.tag}</Badge>
                  </li>
                ))}
              </ul>
            </div>
          </Card>

          {matched.length > 0 && !plan && <p className="body-xs text-secondary">Best first contacts for your payments idea: {matched.map((f) => f.name).join(', ')}.</p>}
        </div>
      </div>

      <Dialog
        open={!!open}
        onClose={() => setOpen(null)}
        title={open ? `Request an intro to ${open.name}` : ''}
        description={open ? `${open.startup} · ${open.batch}. The alumni office passes your request on. ${open.name.split(' ')[0]} usually replies in ${open.replies}.` : undefined}
        footer={
          <>
            <Button onClick={() => setOpen(null)}>Cancel</Button>
            <Button icon="send" variant="primary" onClick={send}>
              Send request
            </Button>
          </>
        }
      >
        {open && (
          <div className={s.stack}>
            <RadioGroup<Ask> label="What would you like?" value={ask} onChange={setAsk} options={ASKS.map((a) => ({ value: a, label: a }))} />
            <label className={s.stack}>
              <span className="label-md text-primary">Your note (optional)</span>
              <TextArea
                aria-label="Your note"
                rows={4}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={`Hi ${open.name.split(' ')[0]}, I’m Arjun, a 3rd-year CS student building a payments app for campus canteens…`}
              />
            </label>
          </div>
        )}
      </Dialog>
      {toast && <Toast message={toast.msg} tone="success" action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} onClose={closeToast} />}
    </div>
  );
}
