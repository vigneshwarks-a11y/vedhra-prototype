import { Fragment, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Checkbox } from '@/components/Checkbox';
import { Badge, Progress } from '@/components/primitives';
import { Card, CardHeader, StatStrip } from '@/components/composites';
import { EmptyState, Input, KaiPromptBar, KaiWorking, PageHeader, SelectField, Tabs, TextArea, Toast } from '@/components/controls';
import { DatePicker } from '@/components/DatePicker';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { tailorJobs } from '@/data/student/resumeTailor.sample';
import {
  activeInternship as ai,
  applications as baseApps,
  assignments,
  credits,
  documents as baseDocs,
  flipkartMatch,
  flipkartTweaks,
  INDUSTRIES,
  internResources,
  mentors,
  offerLetterFill,
  openings,
  PAY_FREQ,
  PAY_TYPES,
  pastInternships,
  requirements,
  weekLog,
  WORK_MODES,
  type Application,
} from '@/data/student/internships.sample';
import st from './internships.module.css';
import s from '../career/career.module.css';
import { ResumeTailor } from '@/screens/student/career/ResumeTailor';
import { useKaiParam } from '@/layout/kaiActions';

const LAUNCHER = { context: 'About internships', suggestions: ['Which openings match my projects?', 'Compare the Zerodha offer with my plans'] as [string, string] };
const MATCH_LAUNCHER = { context: 'About Backend Intern · Flipkart', suggestions: ['How do I close the gap on queues?', 'What does Flipkart ask in interviews?'] as [string, string] };
const LEVEL_TONE = { Strong: 'success', Some: 'info', Gap: 'warning' } as const;

type ToastState = { msg: string; undo?: () => void } | null;

/** S10 Internships (Figma 178:4720) · `?view=match` = S10.1 Job match (178:5095). */
export function StudentInternships() {
  const [params] = useSearchParams();
  const [applied, setApplied] = useState(false);
  const [apps, setApps] = useState<Application[]>(baseApps);
  if (params.get('view') === 'match')
    return (
      <JobMatch
        applied={applied}
        onApplied={(v) => {
          setApplied(v);
          setApps((a) =>
            v ? [{ id: 'flipkart', title: 'Backend Intern · Flipkart', meta: 'Applied 2 Dec · awaiting shortlist', status: { label: 'Applied', tone: 'info' } }, ...a] : a.filter((x) => x.id !== 'flipkart'),
          );
        }}
      />
    );
  return <InternshipsHome apps={apps} setApps={setApps} />;
}

type Tab = 'mine' | 'browse' | 'applications' | 'credits';
const TABS: Tab[] = ['mine', 'browse', 'applications', 'credits'];

function InternshipsHome({ apps, setApps }: { apps: Application[]; setApps: (f: (a: Application[]) => Application[]) => void }) {
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab: Tab = TABS.includes(params.get('tab') as Tab) ? (params.get('tab') as Tab) : 'mine';
  const registering = params.get('register') === '1';
  const setTab = (t: Tab) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        n.delete('register');
        if (t === 'mine') n.delete('tab');
        else n.set('tab', t);
        return n;
      },
      { replace: true },
    );
  const openRegister = (on: boolean) =>
    setParams((p) => {
      const n = new URLSearchParams(p);
      if (on) n.set('register', '1');
      else n.delete('register');
      return n;
    });
  const [toast, setToast] = useState<ToastState>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const [logOpen, setLogOpen] = useState(false);
  const [tailorFor, setTailorFor] = useState<string | null>(null);
  useKaiParam('tailor', () => setTailorFor('any'));
  const [logEdit, setLogEdit] = useState(false);
  const [log, setLog] = useState(weekLog);
  const [logSubmitted, setLogSubmitted] = useState(false);
  const [docs, setDocs] = useState(baseDocs);
  const [offerOpen, setOfferOpen] = useState(false);
  const [query, setQuery] = useState('');
  useEffect(() => {
    if (registering) window.scrollTo({ top: 0 });
  }, [registering]);

  const offer = apps.find((a) => a.id === 'zerodha');
  const applied = (id: string) => apps.some((a) => a.id === id);
  const shown = openings.filter((o) => `${o.title} ${o.org}`.toLowerCase().includes(query.trim().toLowerCase()));
  const doneReqs = requirements.filter((r) => r.done).length;
  const earned = credits.filter((c) => c.status.label === 'Posted').reduce((n, c) => n + c.credits, 0);
  const total = credits.reduce((n, c) => n + c.credits, 0);
  const answerOffer = (accept: boolean) => {
    setOfferOpen(false);
    setApps((a) =>
      a.map((x) =>
        x.id === 'zerodha' ? { ...x, meta: `Offer ${accept ? 'accepted' : 'declined'} 2 Dec`, status: accept ? { label: 'Accepted', tone: 'success' } : { label: 'Declined', tone: 'neutral' }, action: undefined } : x,
      ),
    );
    setToast({ msg: `Zerodha offer ${accept ? 'accepted' : 'declined'}`, undo: () => setApps(() => baseApps) });
  };

  return (
    <div className={st.page}>
      <PageHeader
        title="Internships"
        icon={false}
        actions={
          !registering && (
            <>
              <Button variant="primary" icon="plus" onClick={() => openRegister(true)}>
                Register internship
              </Button>
            </>
          )
        }
      />

      {registering ? (
        <RegisterForm
          onCancel={() => openRegister(false)}
          onSubmit={(title, docName) => {
            const id = `reg-${Date.now()}`;
            setApps((a) => [{ id, title, meta: 'Sent 2 Dec · NOC and credits follow approval', status: { label: 'Waiting for Internship Cell', tone: 'warning' } }, ...a]);
            const prevDocs = docs;
            setDocs((d) => [...d, { id: `d-${id}`, name: docName, meta: 'Uploaded · waiting for verification' }]);
            setTab('applications');
            setToast({
              msg: 'Internship sent to the Internship Cell',
              undo: () => {
                setApps((a) => a.filter((x) => x.id !== id));
                setDocs(prevDocs);
              },
            });
          }}
        />
      ) : (
        <>
          <StatStrip
            label="Your internships"
            variant="compact"
            stats={[
              { label: 'Active internship', value: 'Razorpay', meta: `Week ${ai.week} of ${ai.weeks}` },
              { label: 'Applications', value: `${apps.length} active`, meta: offer?.status.label === 'Offer' ? '1 offer' : undefined, tone: offer?.status.label === 'Offer' ? 'warning' : undefined },
              { label: 'Academic credits', value: `${earned} of ${total}` },
              { label: 'Requirements', value: `${doneReqs} of ${requirements.length}` },
            ]}
          />
          <Tabs
            label="Internships"
            value={tab}
            onChange={setTab}
            items={[
              { id: 'mine', label: 'My internship' },
              { id: 'browse', label: 'Browse', count: openings.length },
              { id: 'applications', label: 'My applications', count: apps.length },
              { id: 'credits', label: 'Credits & requirements' },
            ]}
          />

          {tab === 'mine' && (
            <div className={st.columns}>
              <div className={st.stack}>
                <Card aria-labelledby="in-active">
                  <CardHeader id="in-active" title="Active internship" />
                  <div className={st.activeHead}>
                    <span className={st.logo}>{ai.initials}</span>
                    <span className={st.grow}>
                      <span className="label-md text-primary">{ai.title}</span>
                      <span className="body-xs text-tertiary">{ai.meta}</span>
                    </span>
                    <Badge tone="info">In progress</Badge>
                  </div>
                  <Progress value={(ai.week / ai.weeks) * 100} label="Internship progress" tone="neutral" />
                  <dl className={st.kvGrid}>
                    {[
                      ['Next review', ai.review],
                      ['Weekly logs', `${logSubmitted ? 6 : 5} of 10 sent`],
                    ].map(([k, v]) => (
                      <div key={k}>
                        <dt className="body-xs text-tertiary">{k}</dt>
                        <dd className="body-sm text-primary">{v}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className={st.logDue}>
                    <span className={st.grow}>
                      <span className="label-md text-primary">{logSubmitted ? 'Week 6 log sent' : 'Week 6 log is due today'}</span>
                      <span className="body-xs text-tertiary">{logSubmitted ? 'Visible to your mentors' : 'Drafted from your notes'}</span>
                    </span>
                    {logSubmitted ? (
                      <Button size="sm" icon="eye" onClick={() => setLogOpen(true)}>
                        View log
                      </Button>
                    ) : (
                      <Button size="sm" variant="ai" icon="edit" onClick={() => setLogOpen(true)}>
                        Write weekly log
                      </Button>
                    )}
                  </div>
                </Card>

                <Card aria-labelledby="in-assign">
                  <CardHeader id="in-assign" title={`Current assignments · ${assignments.length} open`} />
                  {assignments.length ? (
                    <ul className={st.rows}>
                      {assignments.map((a) => (
                        <li key={a.id} className={st.row}>
                          <span className={st.tile}>
                            <Icon name="task" size={16} />
                          </span>
                          <span className={st.grow}>
                            <span className="label-md text-primary">{a.title}</span>
                            <span className="body-xs text-tertiary">{a.meta}</span>
                          </span>
                          <Badge tone={a.status.tone}>{a.status.label}</Badge>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className={`body-sm text-tertiary ${st.empty}`}>No open assignments</p>
                  )}
                </Card>

                <Card aria-labelledby="in-past">
                  <CardHeader id="in-past" title="Past internships" />
                  <ul className={st.rows}>
                    {pastInternships.map((p) => (
                      <li key={p.id} className={st.row}>
                        <span className={st.tile}>
                          <Icon name="briefcase" size={16} />
                        </span>
                        <span className={st.grow}>
                          <span className="label-md text-primary">{p.title}</span>
                          <span className="body-xs text-tertiary">{p.meta}</span>
                        </span>
                        <Badge tone={p.status.tone}>{p.status.label}</Badge>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>

              <div className={st.stack}>
                <Card aria-labelledby="in-mentors">
                  <CardHeader id="in-mentors" title="Your mentors" />
                  <ul className={st.rows}>
                    {mentors.map((m) => (
                      <li key={m.id} className={st.row}>
                        <span className={st.avatar}>{m.initials}</span>
                        <span className={st.grow}>
                          <span className="label-md text-primary">{m.name}</span>
                          <span className="body-xs text-tertiary">{m.role}</span>
                        </span>
                        <a href={`mailto:${m.email}`} aria-label={`Email ${m.name}`}>
                          <Button size="sm" icon="message" tabIndex={-1}>
                            Email
                          </Button>
                        </a>
                      </li>
                    ))}
                  </ul>
                </Card>
                <Card aria-labelledby="in-res">
                  <CardHeader id="in-res" title="Resource library" link={{ label: 'All', to: '/student/resources' }} />
                  <ul className={st.rows}>
                    {internResources.map((r) => (
                      <li key={r.id} className={st.row}>
                        <span className={st.tile}>
                          <Icon name="book" size={16} />
                        </span>
                        <span className={st.grow}>
                          <span className="label-md text-primary">{r.title}</span>
                          <span className="body-xs text-tertiary">{r.meta}</span>
                        </span>
                        <Button size="sm" onClick={() => navigate('/student/resources')}>
                          Open
                        </Button>
                      </li>
                    ))}
                  </ul>
                </Card>
                <Card aria-labelledby="in-docs">
                  <CardHeader id="in-docs" title="Documents" />
                  <ul className={st.rows}>
                    {docs.map((d) => (
                      <li key={d.id} className={st.row}>
                        <span className={st.tile}>
                          <Icon name="file" size={16} />
                        </span>
                        <span className={st.grow}>
                          <span className="label-md text-primary">{d.name}</span>
                          <span className="body-xs text-tertiary">{d.meta}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
            </div>
          )}

          {tab === 'browse' && (
            <Card aria-labelledby="in-browse">
              <div className={st.toolbar}>
                <h2 id="in-browse" className="heading-sm text-primary">
                  Open to you · {openings.length}
                </h2>
                <Input icon="search" aria-label="Search openings" placeholder="Search role or company" value={query} onChange={(e) => setQuery(e.target.value)} width={260} />
              </div>
              <div className={st.tableWrap}>
                <table className={st.table}>
                  <thead>
                    <tr>
                      <th>Role</th>
                      <th>Where</th>
                      <th>Apply by</th>
                      <th>
                        <span className={st.cellRow}>
                          Why it fits
                          <InfoTip label="How openings are matched" size={14}>
                            KAI matches openings to your verified courses, projects and the Razorpay internship. It never adds skills you don’t have.
                          </InfoTip>
                        </span>
                      </th>
                      <th>
                        <span className="visually-hidden">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {shown.map((o) => (
                      <tr key={o.id}>
                        <td>
                          <span className={st.cellStack}>
                            <span className="label-md text-primary">{o.title}</span>
                            <span className="body-xs text-tertiary">{o.org.split(' · ')[0]}</span>
                          </span>
                        </td>
                        <td className="body-sm text-secondary">{o.org.split(' · ')[1]}</td>
                        <td className="body-sm text-secondary">{o.details.split('apply by ')[1]}</td>
                        <td className="body-sm text-secondary">{o.reason}</td>
                        <td className={st.actions}>
                          <span className={st.actionsRow}>
                            {tailorJobs.some((j) => j.id === o.id) && (
                              <Button size="sm" variant="ai" onClick={() => setTailorFor(o.id)}>
                                Tailor résumé
                              </Button>
                            )}
                            {o.id === 'flipkart' ? (
                              <Button size="sm" onClick={() => navigate('/student/internships?view=match')}>
                                {applied(o.id) ? 'Applied' : 'View match'}
                              </Button>
                            ) : applied(o.id) ? (
                              <Button size="sm" icon="check" disabled>
                                Applied
                              </Button>
                            ) : (
                              <Button
                                size="sm"
                                onClick={() => {
                                  setApps((a) => [{ id: o.id, title: `${o.title} · ${o.org.split(' · ')[0]}`, meta: 'Applied 2 Dec · awaiting shortlist', status: { label: 'Applied', tone: 'info' } }, ...a]);
                                  setToast({ msg: `Applied to ${o.org.split(' · ')[0]} with your current résumé`, undo: () => setApps((a) => a.filter((x) => x.id !== o.id)) });
                                }}
                              >
                                Apply
                              </Button>
                            )}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {!shown.length && <EmptyState icon="search" title="No openings match" body="Try another role or company." />}
            </Card>
          )}

          {tab === 'applications' && (
            <Card aria-labelledby="in-apps">
              <CardHeader id="in-apps" title="My applications" />
              <div className={st.tableWrap}>
                <table className={st.table}>
                  <thead>
                    <tr>
                      <th>Internship</th>
                      <th>Stage</th>
                      <th>Status</th>
                      <th>
                        <span className="visually-hidden">Actions</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {apps.map((a) => (
                      <Fragment key={a.id}>
                        <tr>
                          <td className="label-md text-primary">{a.title}</td>
                          <td className="body-sm text-secondary">{a.meta}</td>
                          <td>
                            <Badge tone={a.status.tone}>{a.status.label}</Badge>
                          </td>
                          <td className={st.actions}>
                            {a.action && (
                              <Button size="sm" icon={offerOpen ? 'chevron-up' : 'eye'} aria-expanded={offerOpen} onClick={() => setOfferOpen((o) => !o)}>
                                {offerOpen ? 'Hide offer' : a.action}
                              </Button>
                            )}
                          </td>
                        </tr>
                        {a.id === 'zerodha' && a.action && offerOpen && (
                          <tr className={st.expand}>
                            <td colSpan={4}>
                              <dl className={st.offerGrid}>
                                {[
                                  ['Dates', '1 Jun to 31 Jul 2027'],
                                  ['Location', 'Bangalore · on-site'],
                                  ['Stipend', '₹50,000 a month'],
                                  ['Answer by', 'Mon 7 Dec'],
                                ].map(([k, v]) => (
                                  <div key={k}>
                                    <dt className="body-xs text-tertiary">{k}</dt>
                                    <dd className="body-sm text-primary">{v}</dd>
                                  </div>
                                ))}
                              </dl>
                              <span className={st.actionsRow}>
                                <Button size="sm" variant="ai" onClick={() => ask('Compare the Zerodha offer with my plans')}>
                                  Compare with KAI
                                </Button>
                                <Button size="sm" onClick={() => answerOffer(false)}>
                                  Decline
                                </Button>
                                <Button size="sm" variant="primary" onClick={() => answerOffer(true)}>
                                  Accept offer
                                </Button>
                              </span>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {tab === 'credits' && (
            <div className={st.columns}>
              <Card aria-labelledby="in-reqs">
                <CardHeader id="in-reqs" title="Requirements" />
                <table className={st.table}>
                  <thead>
                    <tr>
                      <th>Requirement</th>
                      <th>Detail</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {requirements.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <span className={st.cellRow}>
                            <Icon name={r.done ? 'check' : 'clock'} size={16} />
                            <span className="label-md text-primary">{r.title}</span>
                          </span>
                        </td>
                        <td className="body-sm text-secondary">{r.id === 'q3' && logSubmitted ? '6 of 10 sent' : r.meta}</td>
                        <td>
                          <Badge tone={r.done ? 'success' : 'neutral'}>{r.done ? 'Done' : 'In progress'}</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </Card>
              <Card aria-labelledby="in-credits">
                <CardHeader id="in-credits" title={`Credits · ${earned} of ${total}`} />
                <ul className={st.rows}>
                  {credits.map((c) => (
                    <li key={c.id} className={st.row}>
                      <span className={st.grow}>
                        <span className="label-md text-primary">{c.title}</span>
                        <span className="body-xs text-tertiary">{c.credits} credits</span>
                      </span>
                      <Badge tone={c.status.tone}>{c.status.label}</Badge>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          )}
        </>
      )}

      <KaiTaskPanel
        open={logOpen}
        onClose={() => {
          setLogOpen(false);
          setLogEdit(false);
        }}
        context="Internships · uses your notes and meeting summaries"
        command="Write my week 6 log."
        resultIcon="edit"
        steps={[{ text: 'Read your 4 notes from this week' }, { text: 'Read 2 meeting summaries you shared' }, { text: 'Used the log format your faculty mentor asked for' }]}
        resultTitle="Week 6 log · Razorpay"
        rows={
          logEdit
            ? undefined
            : [
                { label: 'Done', value: log.done },
                { label: 'Learnt', value: log.learnt },
                { label: 'Blocker', value: log.blocker },
                { label: 'Hours', value: log.hours },
              ]
        }
        preview={
          logEdit ? (
            <div className={st.inline}>
              {(['done', 'learnt', 'blocker', 'hours'] as const).map((k) => (
                <label key={k} className={st.field}>
                  <span className="label-sm text-secondary">{k[0].toUpperCase() + k.slice(1)}</span>
                  <TextArea aria-label={k} value={log[k]} onChange={(e) => setLog((l) => ({ ...l, [k]: e.target.value }))} rows={k === 'hours' ? 1 : 2} />
                </label>
              ))}
            </div>
          ) : undefined
        }
        confirmLabel={logSubmitted ? 'Update log' : 'Submit log'}
        onEdit={() => setLogEdit((x) => !x)}
        footnote="Your mentor and supervisor see only what you submit."
        onConfirm={() => {
          setLogOpen(false);
          setLogEdit(false);
          const was = logSubmitted;
          setLogSubmitted(true);
          setToast({ msg: 'Week 6 log sent to Dr. Anika Rao and Karthik V', undo: was ? undefined : () => setLogSubmitted(false) });
        }}
      />

      <ResumeTailor open={!!tailorFor} jobId={tailorFor && tailorFor !== 'any' ? tailorFor : undefined} onClose={() => setTailorFor(null)} onSaved={(msg) => setToast({ msg })} />
      {toast && (
        <Toast
          tone="success"
          message={toast.msg}
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => {
                    toast.undo?.();
                    setToast(null);
                  },
                }
              : undefined
          }
          onClose={closeToast}
        />
      )}
    </div>
  );
}

/* ── Register an internship: full-width form on the page (Ken42 had a modal). KAI can fill it from the offer letter. ── */
type RegKey =
  | 'company'
  | 'website'
  | 'industry'
  | 'address'
  | 'role'
  | 'team'
  | 'desc'
  | 'skills'
  | 'mode'
  | 'location'
  | 'start'
  | 'end'
  | 'hours'
  | 'payType'
  | 'stipend'
  | 'currency'
  | 'freq'
  | 'supervisor'
  | 'supTitle'
  | 'supEmail'
  | 'supPhone';
const EMPTY_REG: Record<RegKey, string> = {
  company: '',
  website: '',
  industry: INDUSTRIES[0],
  address: '',
  role: '',
  team: '',
  desc: '',
  skills: '',
  mode: WORK_MODES[0],
  location: '',
  start: '',
  end: '',
  hours: '',
  payType: PAY_TYPES[0],
  stipend: '',
  currency: 'INR',
  freq: PAY_FREQ[0],
  supervisor: '',
  supTitle: '',
  supEmail: '',
  supPhone: '',
};
const REQUIRED: RegKey[] = ['company', 'role', 'desc', 'mode', 'start', 'end', 'payType', 'supervisor', 'supEmail'];
const KAI_STEPS = ['Read the offer letter', 'Found company and role', 'Found dates, mode and stipend', 'Found your supervisor'];

function RegisterForm({ onCancel, onSubmit }: { onCancel: () => void; onSubmit: (title: string, offerFile: string) => void }) {
  usePageBreadcrumb('Internships / Register internship');
  const [v, setV] = useState(EMPTY_REG);
  const [byKai, setByKai] = useState<Set<RegKey>>(new Set());
  const [offerFile, setOfferFile] = useState('');
  const [jdFile, setJdFile] = useState('');
  const [step, setStep] = useState(-1);
  const [confirmed, setConfirmed] = useState(false);
  const offerRef = useRef<HTMLInputElement>(null);
  const jdRef = useRef<HTMLInputElement>(null);

  // KAI reads the offer letter step by step, then fills what it found (simulated)
  useEffect(() => {
    if (step < 0) return;
    if (step < KAI_STEPS.length) {
      const t = setTimeout(() => setStep((x) => x + 1), 550);
      return () => clearTimeout(t);
    }
    const f = offerLetterFill;
    const desc = 'Build and test backend services for the mutual funds platform with the payments team.';
    setV((x) => ({ ...x, ...f, desc, skills: 'Java, Spring Boot, PostgreSQL', hours: '40' }));
    setByKai(new Set<RegKey>(['company', 'website', 'industry', 'role', 'team', 'mode', 'location', 'start', 'end', 'payType', 'stipend', 'freq', 'supervisor', 'supTitle', 'supEmail', 'desc', 'skills', 'hours']));
    setStep(-1);
  }, [step]);

  const set = (k: RegKey) => (val: string) => {
    setV((x) => ({ ...x, [k]: val }));
    setByKai((s) => {
      if (!s.has(k)) return s;
      const n = new Set(s);
      n.delete(k);
      return n;
    });
  };
  const missing = REQUIRED.filter((k) => !v[k].trim() || v[k] === EMPTY_REG[k]).length + (offerFile ? 0 : 1);
  const reading = step >= 0;

  const hint = (k: RegKey) =>
    byKai.has(k) ? (
      <span className={`body-xs ${st.kaiHint}`}>
        <Icon name="sparkles" size={12} />
        Filled by KAI · check
      </span>
    ) : null;
  const text = (k: RegKey, label: string, opts: { req?: boolean; placeholder?: string; type?: string; full?: boolean } = {}) => (
    <label className={`${st.field} ${opts.full ? st.full : ''}`}>
      <span className="label-sm text-secondary">
        {label}
        {opts.req && <span className={st.req}> *</span>}
      </span>
      <Input aria-label={label} type={opts.type} placeholder={opts.placeholder} value={v[k]} onChange={(e) => set(k)(e.target.value)} />
      {hint(k)}
    </label>
  );
  const select = (k: RegKey, label: string, options: readonly string[], req?: boolean) => (
    <label className={st.field}>
      <span className="label-sm text-secondary">
        {label}
        {req && <span className={st.req}> *</span>}
      </span>
      <SelectField label={label} value={v[k]} onChange={set(k)} options={options.map((o) => ({ value: o, label: o }))} />
      {hint(k)}
    </label>
  );
  const section = (title: string, tip: string, children: ReactNode) => (
    <section className={st.section} aria-label={title}>
      <h2 className={`heading-sm text-primary ${st.sectionHead}`}>
        {title}
        <InfoTip label={`About ${title.toLowerCase()}`} size={14}>
          {tip}
        </InfoTip>
      </h2>
      <div className={st.grid}>{children}</div>
    </section>
  );

  return (
    <div className={st.inline}>
      <div className={st.formHead}>
        <button type="button" className={`label-md ${st.back}`} onClick={onCancel}>
          <Icon name="chevron-left" size={16} />
          Internships
        </button>
        <h2 className="heading-md text-primary">Register an internship</h2>
        <InfoTip label="About registering">For an internship you found yourself. The Internship Cell verifies it, then you get an NOC, a faculty mentor and academic credits.</InfoTip>
      </div>

      {reading ? (
        <KaiWorking title="Reading your offer letter" steps={KAI_STEPS} current={step} source={offerFile} />
      ) : (
        <div className={st.kaiStart}>
          <Icon name="sparkles" size={20} />
          <span className={st.grow}>
            <span className="label-md text-primary">{byKai.size ? `KAI filled ${byKai.size} fields from ${offerFile}` : 'Start from your offer letter'}</span>
            <span className="body-xs text-secondary">{byKai.size ? 'Check each one marked “Filled by KAI”' : 'KAI fills company, role, dates, stipend and supervisor'}</span>
          </span>
          <Button variant="ai" icon="upload" onClick={() => offerRef.current?.click()}>
            {offerFile ? 'Use another letter' : 'Upload offer letter'}
          </Button>
        </div>
      )}
      <input
        ref={offerRef}
        type="file"
        accept="application/pdf,image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          setOfferFile(f.name);
          setStep(0);
        }}
      />
      <input ref={jdRef} type="file" accept="application/pdf" hidden onChange={(e) => (setJdFile(e.target.files?.[0]?.name ?? ''), (e.target.value = ''))} />

      {section(
        'Company details',
        'The organisation offering the internship.',
        <>
          {text('company', 'Legal company name', { req: true })}
          {text('website', 'Company website', { placeholder: 'company.com' })}
          {select('industry', 'Industry', INDUSTRIES)}
          {text('address', 'Registered office address')}
        </>,
      )}
      {section(
        'Internship details',
        'The position and the work you will do.',
        <>
          {text('role', 'Role title', { req: true })}
          {text('team', 'Department or team')}
          <label className={`${st.field} ${st.full}`}>
            <span className="label-sm text-secondary">
              Role description and responsibilities<span className={st.req}> *</span>
            </span>
            <TextArea aria-label="Role description and responsibilities" value={v.desc} onChange={(e) => set('desc')(e.target.value)} />
            {hint('desc')}
          </label>
          {text('skills', 'Skills or tools', { placeholder: 'Java, SQL, Excel', full: true })}
        </>,
      )}
      {section(
        'Work arrangement and dates',
        'These decide duration, attendance and credit eligibility.',
        <>
          {select('mode', 'Work mode', WORK_MODES, true)}
          {text('location', 'Work location', { placeholder: 'City, state' })}
          {text('start', 'Start date', { req: true, type: 'date' })}
          {text('end', 'End date', { req: true, type: 'date' })}
          {text('hours', 'Hours per week', { type: 'number' })}
        </>,
      )}
      {section(
        'Compensation',
        'Paid, unpaid or another benefit.',
        <>
          {select('payType', 'Compensation type', PAY_TYPES, true)}
          {text('stipend', 'Stipend amount', { type: 'number', placeholder: '₹ a month' })}
          {select('currency', 'Currency', ['INR', 'USD', 'EUR'])}
          {select('freq', 'Payment frequency', PAY_FREQ)}
        </>,
      )}
      {section(
        'Supervisor',
        'The Internship Cell may contact this person to verify the offer.',
        <>
          {text('supervisor', 'Supervisor name', { req: true })}
          {text('supTitle', 'Job title', { placeholder: 'e.g. Engineering Manager' })}
          {text('supEmail', 'Work email', { req: true, type: 'email' })}
          {text('supPhone', 'Phone number', { type: 'tel' })}
        </>,
      )}
      {section(
        'Documents',
        'Clear PDF copies. The offer letter is required.',
        <>
          <div className={st.field}>
            <span className="label-sm text-secondary">
              Offer letter<span className={st.req}> *</span>
            </span>
            <span className={st.fileRow}>
              {offerFile && <Badge tone="success">{offerFile}</Badge>}
              <Button size="sm" icon="upload" onClick={() => offerRef.current?.click()}>
                {offerFile ? 'Replace' : 'Upload offer letter'}
              </Button>
            </span>
          </div>
          <div className={st.field}>
            <span className="label-sm text-secondary">Job description (optional)</span>
            <span className={st.fileRow}>
              {jdFile && <Badge tone="neutral">{jdFile}</Badge>}
              <Button size="sm" icon="upload" onClick={() => jdRef.current?.click()}>
                {jdFile ? 'Replace' : 'Add PDF'}
              </Button>
            </span>
          </div>
        </>,
      )}

      <div className={st.footer}>
        <label className={st.confirm}>
          <Checkbox aria-label="I confirm the details and documents are accurate" checked={confirmed} onChange={(e) => setConfirmed(e.target.checked)} />
          <span className="body-sm text-primary">I confirm the details match the official offer</span>
          <InfoTip label="Before you submit" size={14}>
            The Internship Cell may verify the employer and supervisor. NOC and credits are issued only after approval.
          </InfoTip>
        </label>
        {missing > 0 && <span className="body-xs text-tertiary">{missing} required left</span>}
        <Button onClick={onCancel}>Cancel</Button>
        <Button variant="primary" icon="send" disabled={missing > 0 || !confirmed || reading} onClick={() => onSubmit(`${v.role.trim()} · ${v.company.trim().split(' (')[0]}`, offerFile)}>
          Submit for approval
        </Button>
      </div>
    </div>
  );
}

const APPLY_DRAFT = 'Draft a cover note for Flipkart';

/** S10.1 Job match (Figma 178:5095) + S10.3 Apply task (191:12380). */
function JobMatch({ applied, onApplied }: { applied: boolean; onApplied: (v: boolean) => void }) {
  usePageBreadcrumb('Internships / Backend Intern · Flipkart');
  useKaiLauncher(MATCH_LAUNCHER);
  const { ask } = useKai();
  const [toast, setToast] = useState<ToastState>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const [applyOpen, setApplyOpen] = useState(false);
  const [start, setStart] = useState('');
  const [why, setWhy] = useState('');
  const [tweaks, setTweaks] = useState<Record<string, boolean>>({});
  const [tailorOpen, setTailorOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);

  const missing = (start ? 0 : 1) + (why.trim().length >= 20 ? 0 : 1);
  const fmt = (iso: string) => new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  const onAsk = (q: string) => {
    if (q === APPLY_DRAFT) return ask('Help me prepare a cover note for Flipkart. I’ll write it; check my draft against the job description.');
    if (/apply to the flipkart/i.test(q)) return setApplyOpen(true);
    ask(q);
  };

  return (
    <div className={s.page}>
      <PageHeader
        title="Backend Intern · Flipkart"
        subtitle="Bangalore · Summer 2027 · apply by 15 Dec"
        actions={
          <>
            <Button variant="ai" onClick={() => setTailorOpen(true)}>
              Tailor résumé
            </Button>
            {applied ? (
              <Button variant="primary" icon="check" disabled>
                Applied
              </Button>
            ) : (
              <Button variant="primary" icon="send" onClick={() => setApplyOpen(true)}>
                Apply
              </Button>
            )}
          </>
        }
      />
      <KaiPromptBar topic="this role" onAsk={onAsk} prompts={['How do I close the gap on queues?', 'What does Flipkart ask in interviews?', { label: APPLY_DRAFT, kind: 'draft' }]} />
      {formOpen && (
        <Card aria-labelledby="jm-form">
          <CardHeader id="jm-form" title="Application form · 9 of 11 filled" />
          <dl className={s.kvList}>
            {[
              ['Full name', 'Arjun R'],
              ['Email', 'arjun.r@ken.edu'],
              ['Programme', 'B.Tech Computer Science · Semester 6'],
              ['CGPA', '8.80'],
              ['Graduation', 'May 2028'],
              ['Résumé', 'Software Engineer v4'],
              ['Transcript', 'Semesters 1 to 5'],
              ['Current internship', 'Razorpay · until 30 Jul'],
              ['Location preference', 'Bangalore'],
              ['Preferred start date', start ? fmt(start) : 'Needs you'],
              ['Why Flipkart?', why.trim() ? 'Written by you' : 'Needs you'],
            ].map(([k, v]) => (
              <div key={k} className={s.kv}>
                <dt className="body-sm text-secondary">{k}</dt>
                <dd className={`body-sm ${v === 'Needs you' ? 'text-warning' : 'text-primary'}`}>{v}</dd>
              </div>
            ))}
          </dl>
          <Button size="sm" onClick={() => setFormOpen(false)}>
            Hide form
          </Button>
        </Card>
      )}
      <div className={`${s.columns} ${s.columnsResume}`}>
        <Card aria-labelledby="jm-match">
          <CardHeader id="jm-match" title="How you match the job description" />
          <div className={s.reqList}>
            {flipkartMatch.map((r) => (
              <div key={r.id} className={`${s.req} ${r.level === 'Gap' ? s.reqGap : ''}`}>
                <div className={s.reqHead}>
                  <span className="label-md text-primary">{r.title}</span>
                  <Badge tone={LEVEL_TONE[r.level]}>{r.level}</Badge>
                </div>
                <p className="body-sm text-secondary">{r.evidence}</p>
                {r.level === 'Gap' && (
                  <button type="button" className={`label-sm text-link ${s.textBtn}`} onClick={() => ask('How do I close the gap on queues?')}>
                    How do I close this gap?
                  </button>
                )}
              </div>
            ))}
          </div>
        </Card>
        <div className={s.right}>
          <Card aria-labelledby="jm-sum">
            <CardHeader id="jm-sum" title="Match summary" />
            <div className={s.bigNum}>
              <span className="heading-lg text-primary">3 of 4</span>
              <span className="body-sm text-secondary">requirements covered</span>
            </div>
            <p className="body-sm text-primary" style={{ margin: 0 }}>
              Close the gap: the Operating Systems unit on message queues (Week 9) and a 1-hour Kafka starter from the career library would cover it before 15 Dec.
            </p>
          </Card>
          <Card aria-labelledby="jm-tweaks">
            <CardHeader id="jm-tweaks" title="Résumé tweaks for this role" />
            <ul className={s.rows}>
              {flipkartTweaks.map((t) => (
                <li key={t.id}>
                  <button
                    type="button"
                    className={`${s.row} ${s.rowBtn}`}
                    disabled={tweaks[t.id]}
                    onClick={() => {
                      setTweaks((x) => ({ ...x, [t.id]: true }));
                      setToast({ msg: 'Change added to your Software Engineer résumé', undo: () => setTweaks((x) => ({ ...x, [t.id]: false })) });
                    }}
                  >
                    <span className={s.tile}>
                      <Icon name={tweaks[t.id] ? 'check' : t.icon} size={16} />
                    </span>
                    <span className={s.grow}>
                      <span className="label-md text-primary">{t.title}</span>
                      <span className="body-xs text-tertiary">{tweaks[t.id] ? 'Approved · added to your résumé' : t.meta}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <KaiTaskPanel
        open={applyOpen}
        onClose={() => setApplyOpen(false)}
        context="Internships · uses your profile, résumé and documents"
        command="Apply to the Flipkart backend internship."
        resultIcon="task"
        steps={[{ text: 'Used your Software Engineer résumé with the 2 changes you approved' }, { text: 'Filled 9 of 11 application fields from your profile' }, { text: '2 fields need you', warn: true }]}
        resultTitle="Application · Backend Intern · Flipkart"
        rows={[
          { label: 'Résumé', value: 'Software Engineer v4 · 1 page' },
          { label: 'Transcript', value: 'Semesters 1 to 5 · CGPA 8.80' },
          { label: 'Fields filled', value: `${11 - missing} of 11`, tone: missing ? 'warning' : 'success' },
          { label: 'Deadline', value: '15 Dec · 13 days left' },
        ]}
        needs={
          <div className={s.needsForm}>
            <label>
              <span className="label-sm text-secondary">Preferred start date</span>
              <DatePicker
                value={start || '2027-05-10'}
                today="2026-12-02"
                min="2027-04-01"
                max="2027-07-31"
                label="Preferred start date"
                triggerText={start ? fmt(start) : 'Pick a date'}
                footerNote="Summer 2027 · April to July"
                onApply={setStart}
              />
            </label>
            <label>
              <span className="label-sm text-secondary">Why Flipkart? (your words, at least 20 characters)</span>
              <TextArea aria-label="Why Flipkart?" placeholder="Write this yourself. KAI can check your draft after." value={why} onChange={(e) => setWhy(e.target.value)} />
            </label>
            {why.trim().length >= 20 && (
              <button type="button" className={`label-sm text-link ${s.textBtn}`} onClick={() => ask(`Check my “Why Flipkart?” draft for clarity, without rewriting it: ${why.trim()}`)}>
                Ask KAI to check my draft
              </button>
            )}
          </div>
        }
        blocked={missing > 0}
        confirmLabel="Review and submit"
        editLabel="Open form"
        onEdit={() => {
          setApplyOpen(false);
          setFormOpen(true);
        }}
        footnote=""
        onConfirm={() => {
          setApplyOpen(false);
          onApplied(true);
          setToast({ msg: 'Application sent to Flipkart', undo: () => onApplied(false) });
        }}
      />

      <ResumeTailor open={tailorOpen} jobId="flipkart" onClose={() => setTailorOpen(false)} onSaved={(msg) => setToast({ msg })} />
      {toast && (
        <Toast
          tone="success"
          message={toast.msg}
          action={
            toast.undo
              ? {
                  label: 'Undo',
                  onClick: () => {
                    toast.undo?.();
                    setToast(null);
                  },
                }
              : undefined
          }
          onClose={closeToast}
        />
      )}
    </div>
  );
}
