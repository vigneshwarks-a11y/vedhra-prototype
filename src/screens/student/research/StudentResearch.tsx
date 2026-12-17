import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import { Card, CardHeader } from '@/components/composites';
import { Dialog, EmptyState, Input, KaiPromptBar, PageHeader, SelectField, Tabs, TextArea, Toast } from '@/components/controls';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { applicationSteps, initialApplications, projects, researchCredits, type Application, type ResearchProject } from '@/data/student/research.sample';
import { OpportunityCard } from './OpportunityCard';
import s from './research.module.css';

type Tab = 'for-you' | 'all' | 'applications';
type ToastState = { message: string; undo?: () => void } | null;
const LAUNCHER = { context: 'About research', suggestions: ['Which guide fits my interests?', 'How do research credits work?'] as [string, string] };
const STATUS: Record<ResearchProject['status'], { label: string; tone: BadgeTone }> = {
  open: { label: 'Open', tone: 'info' },
  closing: { label: 'Closing soon', tone: 'warning' },
  full: { label: 'Full', tone: 'neutral' },
};
const GUIDES = ['Dr. Meera Iyer', 'Prof. Rahul Desai', 'Dr. Kavita Menon', 'Prof. Anil Shah', 'Dr. Nandini Rao'] as const;
type Guide = (typeof GUIDES)[number];
const EMAIL =
  'Dear Dr. Iyer,\n\nI’m Arjun R, Semester 6 CS, Section A. I enjoyed the balanced trees unit in Data Structures and I’m interested in your project on cache-efficient B-tree variants. Could I meet you during office hours to learn what the first few weeks would involve?\n\nThank you,\nArjun R';

/** S08 Research: For you (177:4441) · All projects (195:15468) · My applications (195:15833). `?tab=` picks the tab. Sample data. */
export function StudentResearch() {
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();
  const [params, setParams] = useSearchParams();
  const tab = ((params.get('tab') as Tab) ?? 'for-you') as Tab;
  const setTab = (t: Tab) => setParams(t === 'for-you' ? {} : { tab: t }, { replace: true });

  const [apps, setApps] = useState<Application[]>(initialApplications);
  const [openApp, setOpenApp] = useState(initialApplications[0].id);
  const [applyTo, setApplyTo] = useState<ResearchProject | null>(null);
  const [applyNote, setApplyNote] = useState('');
  const [proposeOpen, setProposeOpen] = useState(false);
  const [proposal, setProposal] = useState<{ title: string; guide: Guide; summary: string }>({ title: '', guide: 'Dr. Meera Iyer', summary: '' });
  const [emailOpen, setEmailOpen] = useState(false);
  const [emailEdit, setEmailEdit] = useState(false);
  const [email, setEmail] = useState(EMAIL);
  const [toast, setToast] = useState<ToastState>(null);

  const appliedIds = new Set(apps.map((a) => a.id));
  const addApp = (p: ResearchProject, status: Application['status']) => {
    const a: Application = { id: p.id, title: p.title, guide: p.guide, dept: p.org, applied: 'Wed 2 Dec', status };
    setApps((x) => [a, ...x]);
    setOpenApp(p.id);
    setToast({
      message: status === 'review' ? `Applied to ${p.title}` : `On the waitlist for ${p.title}`,
      undo: () => setApps((x) => x.filter((y) => y.id !== p.id)),
    });
  };
  const onAsk = (q: string) => (/draft an email/i.test(q) ? setEmailOpen(true) : ask(q));

  const card = (p: ResearchProject, withReason: boolean) => {
    const done = appliedIds.has(p.id);
    const primary = done ? (
      <Button size="sm" icon="check" onClick={() => { setOpenApp(p.id); setTab('applications'); }}>
        {p.status === 'full' ? 'On waitlist' : 'Applied'}
      </Button>
    ) : p.status === 'full' ? (
      <Button size="sm" onClick={() => addApp(p, 'waitlist')}>
        Join waitlist
      </Button>
    ) : (
      <Button size="sm" onClick={() => { setApplyNote(''); setApplyTo(p); }}>
        Apply
      </Button>
    );
    return (
      <OpportunityCard
        key={p.id}
        initials={p.initials}
        title={p.title}
        organisation={`${p.guide} · ${p.details.split(' · ').slice(1).join(' · ')}`}
        status={STATUS[p.status]}
        reason={withReason ? p.reason : undefined}
        action={
          // The KAI email draft is about Dr. Iyer's B-tree project, so it sits on that card only
          p.id === 'btree' ? (
            <div className={s.oppActions}>
              <Button variant="ai" size="sm" icon="sparkles" onClick={() => setEmailOpen(true)}>
                Draft email with KAI
              </Button>
              {primary}
            </div>
          ) : (
            primary
          )
        }
      />
    );
  };

  const current = apps.find((a) => a.id === openApp) ?? apps[0];

  return (
    <div className={s.page}>
      <PageHeader
        title="Thesis Management"
        actions={<>
<Button icon="plus" onClick={() => setProposeOpen(true)}>
            Propose a project
          </Button>
</>}
      />
      <KaiPromptBar topic="research" onAsk={onAsk} prompts={['Which guide fits my interests?', 'How do research credits work?', { label: 'Draft an email to Dr. Meera Iyer', kind: 'draft' }]} />
      <Tabs<Tab>
        label="Research sections"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'for-you', label: 'For you' },
          { id: 'all', label: 'All projects', count: projects.length },
          { id: 'applications', label: 'My applications', count: apps.length },
        ]}
      />
      <div className={s.columns}>
        <div className={s.left}>
          {tab === 'for-you' && (
            <>
              {projects.filter((p) => p.forYou).map((p) => card(p, true))}
            </>
          )}
          {tab === 'all' && projects.map((p) => card(p, false))}
          {tab === 'applications' &&
            (current ? (
              <>
                <Card aria-labelledby="rs-app">
                  <CardHeader id="rs-app" title={`${current.title} · ${current.guide}`} />
                  <p className="body-sm text-secondary" style={{ margin: 0 }}>
                    Applied {current.applied} · {current.dept}
                  </p>
                  <ol className={s.steps}>
                    {(current.status === 'waitlist'
                      ? [{ label: 'Joined waitlist', meta: current.applied, state: 'done' }, { label: 'Seat opens', meta: 'We’ll tell you if one does', state: 'current' }, { label: 'Decision', meta: 'By Fri 11 Dec', state: 'todo' }]
                      : current.id === 'ura'
                        ? applicationSteps
                        : [{ label: 'Applied', meta: current.applied, state: 'done' }, { label: 'Guide reviews', meta: 'Usually within a week', state: 'current' }, { label: 'Decision', meta: 'By Fri 11 Dec', state: 'todo' }]
                    ).map((st) => (
                      <li key={st.label}>
                        <span className={`${s.dot} ${st.state === 'done' ? s.done : st.state === 'current' ? s.current : ''}`} aria-hidden="true" />
                        <span className={s.stack}>
                          <span className={`label-md ${st.state === 'todo' ? 'text-secondary' : 'text-primary'}`}>
                            {st.label}
                            {st.state === 'current' && <span className="visually-hidden"> (current step)</span>}
                          </span>
                          <span className="body-xs text-tertiary">{st.meta}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                </Card>
                <div className={s.note}>
                  <Icon name="sparkles" size={14} />
                  <p className="body-sm text-primary">
                    If you’re shortlisted, KAI can help you prepare: it will pull your {current.id === 'ura' ? 'Discrete Mathematics work and Dr. Rao’s' : `coursework and ${current.guide}’s`} recent topics.
                  </p>
                  <button type="button" className={`label-sm text-link ${s.link}`} onClick={() => ask(`Prepare me for a research interview with ${current.guide}`)}>
                    Prepare me
                  </button>
                </div>
              </>
            ) : (
              <EmptyState icon="file" title="No applications yet" body="Apply to a project and you’ll track it here." action={<Button size="sm" onClick={() => setTab('all')}>Browse projects</Button>} />
            ))}
        </div>
        <div className={s.right}>
          <Card aria-labelledby="rs-apps">
            <CardHeader id="rs-apps" title="My applications" />
            {apps.length === 0 && <p className="body-sm text-secondary" style={{ margin: 0 }}>None yet.</p>}
            {apps.map((a) => (
              <button
                key={a.id}
                type="button"
                className={s.appRow}
                style={{ border: 0, borderBottom: '1px solid var(--border-subtle)', background: 'none', width: '100%', textAlign: 'left', cursor: 'pointer', font: 'inherit' }}
                onClick={() => { setOpenApp(a.id); setTab('applications'); }}
              >
                <span className={s.tile}>
                  <Icon name="file" size={16} />
                </span>
                <span className={s.appText}>
                  <span className={`label-md text-primary ${s.trunc}`}>{a.title}</span>
                  <span className="body-xs text-tertiary">
                    {a.guide} · applied {a.applied.replace(/^\w+ /, '')}
                  </span>
                </span>
                <Badge tone={a.status === 'review' ? 'info' : 'neutral'}>{a.status === 'review' ? 'In review' : 'Waitlist'}</Badge>
              </button>
            ))}
          </Card>
          <Card aria-labelledby="rs-cred">
            <CardHeader id="rs-cred" title="Research credits" />
            <dl className={s.kv}>
              <div>
                <dt className="body-sm text-secondary">Earned</dt>
                <dd className="label-md text-primary">
                  {researchCredits.earned} of {researchCredits.needed}
                </dd>
              </div>
              <div>
                <dt className="body-sm text-secondary">Needed by</dt>
                <dd className="label-md text-primary">{researchCredits.by}</dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>

      <Dialog
        open={!!applyTo}
        onClose={() => setApplyTo(null)}
        title={applyTo ? `Apply to ${applyTo.title}` : ''}
        description={applyTo ? `${applyTo.guide} · ${applyTo.details}` : undefined}
        footer={
          <>
            <Button onClick={() => setApplyTo(null)}>Cancel</Button>
            <Button variant="primary" icon="send" onClick={() => { if (applyTo) addApp(applyTo, 'review'); setApplyTo(null); }}>
              Send application
            </Button>
          </>
        }
      >
        <div className={s.form}>
          <label className="label-sm text-primary" htmlFor="rs-note">
            Why this project? (optional, in your own words)
          </label>
          <TextArea id="rs-note" aria-label="Why this project" value={applyNote} onChange={(e) => setApplyNote(e.target.value)} />
          <p className="body-xs text-tertiary" style={{ margin: 0 }}>
            Your transcript and profile are attached. Nothing is sent until you press Send.
          </p>
        </div>
      </Dialog>

      <Dialog
        open={proposeOpen}
        onClose={() => setProposeOpen(false)}
        title="Propose a project"
        footer={
          <>
            <Button onClick={() => setProposeOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              icon="send"
              disabled={!proposal.title.trim()}
              onClick={() => {
                setProposeOpen(false);
                setToast({ message: `Proposal sent to ${proposal.guide}` });
                setProposal({ title: '', guide: 'Dr. Meera Iyer', summary: '' });
              }}
            >
              Send proposal
            </Button>
          </>
        }
      >
        <div className={s.form}>
          <label className="label-sm text-primary" htmlFor="rs-ptitle">
            Project title
          </label>
          <Input id="rs-ptitle" aria-label="Project title" value={proposal.title} onChange={(e) => setProposal({ ...proposal, title: e.target.value })} placeholder="e.g. Faster search for the campus library" />
          <label className="label-sm text-primary" htmlFor="rs-pguide">
            Guide
          </label>
          <SelectField<Guide> id="rs-pguide" label="Guide" value={proposal.guide} onChange={(g) => setProposal({ ...proposal, guide: g })} options={GUIDES.map((g) => ({ value: g, label: g }))} />
          <label className="label-sm text-primary" htmlFor="rs-psum">
            Summary
          </label>
          <TextArea id="rs-psum" aria-label="Summary" value={proposal.summary} onChange={(e) => setProposal({ ...proposal, summary: e.target.value })} />
        </div>
      </Dialog>

      <KaiTaskPanel
        open={emailOpen}
        onClose={() => { setEmailOpen(false); setEmailEdit(false); }}
        context="Research · uses your results, projects and Dr. Iyer’s open topics"
        command="Draft an email to Dr. Meera Iyer."
        steps={[{ text: 'Found Dr. Iyer’s open project: Cache-efficient B-tree variants' }, { text: 'Used your Data Structures results (your strongest subject)' }, { text: 'Kept it short and asked for a meeting, not a place' }]}
        resultTitle="Email to Dr. Meera Iyer"
        resultIcon="mail"
        rows={[{ label: 'Subject', value: 'Cache-efficient B-tree variants: interested student' }]}
        preview={emailEdit ? <TextArea aria-label="Email to Dr. Iyer" value={email} onChange={(e) => setEmail(e.target.value)} style={{ minHeight: 200 }} /> : <p className={`body-sm text-secondary ${s.email}`}>{email}</p>}
        confirmLabel="Send to Dr. Iyer"
        confirmIcon="send"
        onConfirm={() => {
          setEmailOpen(false);
          setEmailEdit(false);
          setToast({ message: 'Email sent to Dr. Meera Iyer' });
        }}
        onEdit={() => setEmailEdit((v) => !v)}
        blocked={!email.trim()}
        footnote=""
      />
      {toast && <Toast tone="success" message={toast.message} action={toast.undo ? { label: 'Undo', onClick: () => { toast.undo?.(); setToast(null); } } : undefined} onClose={() => setToast(null)} />}
    </div>
  );
}
