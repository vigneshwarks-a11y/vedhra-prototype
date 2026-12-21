import { HeroRoles } from './RolesForYou';
import { useCallback, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Badge } from '@/components/primitives';
import { Card, CardHeader } from '@/components/composites';
import { Chip, KaiPromptBar, PageHeader, Tabs, TextArea, Toast } from '@/components/controls';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { raiseBus } from '@/layout/raiseBus';
import { useKaiParam } from '@/layout/kaiActions';
import { CHOICE_DEADLINE, cycleDates, eligibility, notSurePrompts, optOutReasons } from '@/data/student/placements.sample';
import { ResumeTailor } from '@/screens/student/career/ResumeTailor';
import career from '../career/career.module.css';
import { counts, driveById, driveJob, placementStore, usePlacements } from './store';
import { OptInDialog, OptOutDialog } from './OptDialogs';
import { Overview } from './Overview';
import { Opportunities } from './Opportunities';
import { Applications } from './Applications';
import { Interviews } from './Interviews';
import { Offers } from './Offers';
import { Requirements } from './Requirements';
import { Cycles } from './Cycles';
import { Readiness } from './Readiness';
import { cx } from './parts';
import { KaiChat } from '@/screens/student/kai/KaiChat';

const composeProfile = (a: Record<string, string[]>) => {
  const l = a.lead ?? [];
  const parts = [l.includes('backend') ? 'Backend-focused CS student' : 'CS student', l.includes('payments') ? 'built a campus payments app' : '', l.includes('razorpay') ? 'interned at Razorpay' : ''].filter(Boolean);
  return `${parts.join('; ')}.`;
};
import s from './placements.module.css';
import { bandOf, readinessOf, studentById, STUDENT_ID } from '@/data/shared/placement';

const readinessNow = () => {
  const me = studentById(STUDENT_ID);
  return me ? readinessOf(me) : null;
};

const LAUNCHER = { context: 'About placements', suggestions: ['Am I eligible for every company?', 'Can I opt in and still apply off-campus?'] as [string, string] };
const PROFILE_DRAFT = 'Draft my placement profile summary';
const PROMPTS = ['Am I eligible for every company?', 'How does the Dream tier rule affect me?', { label: PROFILE_DRAFT, kind: 'draft' as const }];

export type TabId = 'overview' | 'readiness' | 'opportunities' | 'applications' | 'interviews' | 'offers' | 'requirements' | 'cycles';
const TAB_IDS: TabId[] = ['overview', 'readiness', 'opportunities', 'applications', 'interviews', 'offers', 'requirements', 'cycles'];
export type Notify = (msg: string) => void;
type Choice = 'in' | 'out';

/**
 * S11 Placements (Figma 178:5359, extended with the student-portal prototype and Ken42 Placements).
 * First visit: opt in / opt out. Opted out: "Selection recorded". Opted in: dashboard with 7 tabs (`?tab=`).
 * KAI explains, matches and drafts; it never applies, accepts or declines for the student.
 */
export function StudentPlacements() {
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();
  const st = usePlacements();
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const notify: Notify = useCallback((msg) => setToast({ msg }), []);
  const [tailorFor, setTailorFor] = useState<string | null>(null);
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileText, setProfileText] = useState('');
  useKaiParam('tailor', () => setTailorFor('any'));
  useKaiParam('profile', () => setProfileOpen(true));

  const onAsk = (q: string) => (q === PROFILE_DRAFT ? setProfileOpen(true) : ask(q));
  const tailorDrive = tailorFor && tailorFor !== 'any' ? driveById(tailorFor) : undefined;

  return (
    <div className={s.page}>
      {st.participation === 'undecided' && <ChoiceScreen onAsk={onAsk} onTailor={() => setTailorFor('any')} notify={(msg, undo) => setToast({ msg, undo })} />}
      {st.participation === 'out' && <OptedOut onAsk={onAsk} onTailor={() => setTailorFor('any')} />}
      {st.participation === 'in' && <Dashboard onAsk={onAsk} notify={notify} onTailor={(id) => setTailorFor(id ?? 'any')} onApply={(id) => navigate(`/student/placements/drives/${id}/apply`)} />}

      <ResumeTailor
        open={!!tailorFor}
        jobId={tailorDrive ? `pl-${tailorDrive.id}` : undefined}
        extraJob={tailorDrive ? driveJob(tailorDrive) : undefined}
        onClose={() => setTailorFor(null)}
        onSaved={(msg) => setToast({ msg })}
      />
      <KaiChat
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        title="Placement profile summary"
        context="Placements · uses only your verified courses, projects and internships"
        command={PROFILE_DRAFT + '.'}
        intro="I’ll draft 2 or 3 lines from your verified record only. I won’t add anything you haven’t done, and you edit it into your own words before saving."
        steps={[
          {
            id: 'lead',
            ask: 'What should the summary lead with? Pick any.',
            label: 'Lead with',
            multi: true,
            options: [
              { value: 'backend', label: 'Backend focus', hint: 'From your verified DBMS and OS courses' },
              { value: 'payments', label: 'Campus payments app', hint: 'Your verified project' },
              { value: 'razorpay', label: 'Razorpay internship', hint: 'Your verified internship' },
            ],
            suggest: ['backend', 'payments', 'razorpay'],
            why: 'All three are verified and match the backend roles you’re eligible for.',
          },
        ]}
        working={(a) => ['Read your verified courses, projects and internships', `Used ${(a.lead ?? []).length} of them`, 'Kept it to 2 or 3 lines']}
        resultTitle="Profile summary"
        renderResult={(a) => <TextArea aria-label="Placement profile summary" value={profileText || composeProfile(a)} onChange={(e) => setProfileText(e.target.value)} rows={4} />}
        followUps={[{ label: 'Why only verified items?', reply: 'Recruiters see your verified record next to this summary. Anything not in it would be flagged, so I only use what the college has verified.' }]}
        confirmLabel="Save summary"
        onConfirm={(a) => {
          setProfileText(profileText || composeProfile(a));
          setProfileOpen(false);
          setToast({ msg: 'Profile summary saved to your placement profile' });
        }}
        secondary={{
          label: 'Check with KAI',
          icon: 'sparkles',
          onClick: (a) => {
            setProfileOpen(false);
            ask(`Check my placement profile summary against my verified courses and projects: ${profileText || composeProfile(a)}`);
          },
        }}
        footnote="Saved to your placement profile only when you confirm. Edit it into your own words first."
      />
      {toast && <Toast tone="success" message={toast.msg} action={toast.undo ? { label: 'Undo', onClick: () => { toast.undo?.(); setToast(null); } } : undefined} onClose={closeToast} />}
    </div>
  );
}

/* ── First visit: opt in / opt out (kept from S11) ── */
function ChoiceScreen({ onAsk, notify }: { onAsk: (q: string) => void; onTailor: () => void; notify: (msg: string, undo?: () => void) => void }) {
  const { ask } = useKai();
  const st = usePlacements();
  const readyNow = readinessNow();
  const previous: Choice | null = st.decidedOn ? (st.cycles.main.registered ? 'in' : 'out') : null;
  const [choice, setChoice] = useState<Choice>(previous ?? 'in');
  const [reason, setReason] = useState<string | null>(st.outReason ?? null);
  const [inOpen, setInOpen] = useState(false);
  const [outOpen, setOutOpen] = useState(false);

  return (
    <>
      <PageHeader
        overline="Placement cycle 2026–27 · Dec 2026 to Apr 2027"
        title="Choose your placement participation"
        actions={<PlacementKaiButton focus="rules" />}
      />
      <KaiPromptBar topic="placements" onAsk={onAsk} prompts={PROMPTS} />
      <div className={`${career.columns} ${career.columnsWide}`}>
        <div className={career.left}>
          <div className={career.choices} role="radiogroup" aria-label="Placement participation">
            <button type="button" role="radio" aria-checked={choice === 'in'} className={`${career.choice} ${choice === 'in' ? career.choiceOn : ''}`} onClick={() => setChoice('in')}>
              <span className={`caption-overline ${choice === 'in' ? 'text-brand' : 'text-secondary'}`}>I want to participate</span>
              <span className="heading-sm text-primary">Opt in to placements</span>
              <span className="body-sm text-secondary">Campus drives and eligible roles.</span>
            </button>
            <button type="button" role="radio" aria-checked={choice === 'out'} className={`${career.choice} ${choice === 'out' ? career.choiceOn : ''}`} onClick={() => setChoice('out')}>
              <span className={`caption-overline ${choice === 'out' ? 'text-brand' : 'text-secondary'}`}>I won’t participate</span>
              <span className="heading-sm text-primary">Opt out of placements</span>
              <span className="body-sm text-secondary">Higher studies, start-up or other path.</span>
            </button>
          </div>

          {choice === 'in' ? (
            <Card aria-labelledby="pl-elig">
              <CardHeader id="pl-elig" title={<>Eligibility check <InfoTip>You meet every rule for this cycle. Operating Systems attendance doesn’t affect eligibility, only overall attendance does. From your verified record.</InfoTip></>} />
              <ul className={career.checks}>
                {eligibility.map((e) => (
                  <li key={e.id}>
                    <Icon name="check" size={16} />
                    <span className={`body-sm text-primary ${career.grow}`}>{e.rule}</span>
                    <span className="body-sm text-primary tabular">{e.value}</span>
                  </li>
                ))}
                {readyNow !== null && (
                  // Readiness from the Placement Head's model: the same score as the student's Today
                  <li>
                    <Icon name="chart" size={16} />
                    <span className={`body-sm text-primary ${career.grow}`}>Placement readiness (ready at 70%)</span>
                    <span className="body-sm text-primary tabular">{`${readyNow}% · ${bandOf(readyNow)}`}</span>
                  </li>
                )}
              </ul>
            </Card>
          ) : (
            <Card aria-labelledby="pl-out">
              <CardHeader id="pl-out" title="What’s your plan? (optional)" />
              <div className={career.reasons}>
                {optOutReasons.map((r) => (
                  <Chip key={r} selected={reason === r} onClick={() => setReason(reason === r ? null : r)}>
                    {r}
                  </Chip>
                ))}
              </div>
            </Card>
          )}

          <div className={career.confirmRow}>
            <span className="body-xs text-tertiary">{previous ? `You’ve ${previous === 'in' ? 'opted in' : 'opted out'}` : ''}</span>
            <div className={s.row}>
              <InfoTip>Your choice is shared with the placement office. You can change it until {CHOICE_DEADLINE}.</InfoTip>
              {previous && (
                <Button onClick={() => placementStore.decide(previous, st.outReason)}>
                  Keep {previous === 'in' ? 'opted in' : 'opted out'}
                </Button>
              )}
              <Button variant="primary" icon="check" onClick={() => (choice === 'in' ? setInOpen(true) : setOutOpen(true))}>
                {choice === 'in' ? 'Confirm: opt in' : 'Confirm: opt out'}
              </Button>
            </div>
          </div>
        </div>

        <div className={career.right}>
          <Card aria-labelledby="pl-unsure">
            <CardHeader id="pl-unsure" title="Not sure yet?" />
            {notSurePrompts.map((p) => (
              <button key={p} type="button" className={`body-sm ${career.prompt}`} onClick={() => ask(p)}>
                <span>{p}</span>
                <Icon name="arrow-right" size={16} />
              </button>
            ))}
          </Card>
          <Card aria-labelledby="pl-dates">
            <CardHeader id="pl-dates" title="Cycle dates" />
            <dl className={career.kvList}>
              {cycleDates.map((d) => (
                <div key={d.label} className={career.kv}>
                  <dt className="body-sm text-secondary">{d.label}</dt>
                  <dd className="body-sm text-primary">{d.value}</dd>
                </div>
              ))}
            </dl>
          </Card>
        </div>
      </div>
      <OptInDialog
        open={inOpen}
        onClose={() => setInOpen(false)}
        onConfirm={() => {
          setInOpen(false);
          placementStore.decide('in');
          notify('You’re opted in to 2026–27 Campus placements');
        }}
      />
      <OptOutDialog
        open={outOpen}
        initialReason={reason}
        onClose={() => setOutOpen(false)}
        onConfirm={(r) => {
          setOutOpen(false);
          placementStore.decide('out', r);
        }}
      />
    </>
  );
}

/* ── Opted out: Selection recorded ── */
function OptedOut({ onAsk }: { onAsk: (q: string) => void; onTailor: () => void }) {
  const st = usePlacements();
  const navigate = useNavigate();
  return (
    <>
      <PageHeader
        overline="Placement cycle 2026–27"
        title="Placements"
        subtitle="Your participation choice for this cycle."
        actions={<PlacementKaiButton />}
      />
      <KaiPromptBar topic="placements" onAsk={onAsk} prompts={['What career support can I still use?', 'Can I opt back in later?', { label: 'Draft my higher-studies plan', kind: 'draft' }]} />
      <Card aria-labelledby="pl-recorded" className={s.recorded}>
        <div className={s.stack} style={{ alignItems: 'flex-start' }}>
          <Badge tone="success">Selection recorded</Badge>
          <h2 id="pl-recorded" className="heading-lg text-primary">
            You’ve opted out of placements
          </h2>
          <p className="body-sm text-secondary">
            Recorded {st.decidedOn}
            {st.outReason ? ` · ${st.outReason}` : ''}
          </p>
        </div>
        <p className="caption-overline text-tertiary">What this means</p>
        <div className={cx(s.meaning, s.meaningPaused)}>
          <Icon name="close" size={16} />
          <div>
            <p className="label-md text-primary">Campus placements are paused for this cycle</p>
            <p className="body-sm text-secondary">No campus drives or applications.</p>
          </div>
        </div>
        <div className={cx(s.meaning, s.meaningOk)}>
          <Icon name="check" size={16} />
          <div>
            <p className="label-md text-primary">Career support is still open to you</p>
            <p className="body-sm text-secondary">Career Prep and résumé tools stay on.</p>
          </div>
        </div>
        <div className={s.rowBetween}>
          <InfoTip>You can change this until {CHOICE_DEADLINE}. After that, contact the placement office.</InfoTip>
          <div className={s.row}>
            <Button onClick={() => placementStore.reopen()}>Change selection</Button>
            <Button onClick={() => raiseBus.open('placements')}>Contact placement office</Button>
            <Button variant="primary" icon="arrow-right" onClick={() => navigate('/student/career')}>
              Continue to Career Prep
            </Button>
          </div>
        </div>
      </Card>
    </>
  );
}

/* ── Opted in: dashboard ── */
function Dashboard({ onAsk, notify, onApply }: { onAsk: (q: string) => void; notify: Notify; onTailor: (driveId?: string) => void; onApply: (driveId: string) => void }) {
  const st = usePlacements();
  const c = counts(st);
  const [params, setParams] = useSearchParams();
  const raw = params.get('tab') as TabId | null;
  const tab: TabId = raw && TAB_IDS.includes(raw) ? raw : 'overview';
  const go = (t: TabId) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        if (t === 'overview') n.delete('tab');
        else n.set('tab', t);
        return n;
      },
      { replace: false },
    );
  const pendingReqs = st.requirements.filter((r) => r.status === 'none').length;

  return (
    <>
      <PageHeader
        overline="Placement cycle 2026–27 · Dec 2026 to Apr 2027"
        title="Placements"
        subtitle="Find eligible drives, follow every application and decide on offers. KAI helps you prepare; every decision is yours."
        actions={
          <>
            {/* One KAI button for the whole page; the suggested job follows the tab */}
            <PlacementKaiButton focus={({ overview: 'status', readiness: 'practise', opportunities: 'drives', applications: 'status', interviews: 'practise', offers: 'offers', requirements: 'status', cycles: 'rules' } as Record<string, string>)[tab] ?? 'status'} />
          </>
        }
      />
      <KaiPromptBar topic="placements" onAsk={onAsk} prompts={PROMPTS} />

      <section className={s.hero} aria-labelledby="pl-hero">
        <div className={s.heroText}>
          <h2 id="pl-hero" className="heading-xl">
            Your placement journey starts here
          </h2>
          <HeroRoles
            onSeeAll={() =>
              setParams((p) => {
                const n = new URLSearchParams(p);
                n.set('tab', 'opportunities');
                n.set('filter', 'match');
                return n;
              })
            }
          />
          <div className={s.heroActions}>
            <button type="button" className={cx('label-md', s.heroBtn, s.heroBtnFirst)} onClick={() => go('opportunities')}>
              Explore opportunities <Icon name="arrow-right" size={16} />
            </button>
            <button type="button" className={cx('label-md', s.heroBtn)} onClick={() => placementStore.reopen()}>
              Change selection
            </button>
          </div>
        </div>
      </section>

      <Tabs<TabId>
        label="Placements sections"
        className={s.tabsScroll}
        value={tab}
        onChange={go}
        items={[
          { id: 'overview', label: 'Overview' },
          // Readiness score, prep plan and campus drives from the Placement Head (admin portal)
          { id: 'readiness', label: 'Readiness' },
          { id: 'opportunities', label: 'Opportunities', count: c.openDrives },
          { id: 'applications', label: 'My applications', count: c.active },
          { id: 'interviews', label: 'Interviews', count: c.upcoming },
          { id: 'offers', label: 'Offers', count: c.offersPending },
          { id: 'requirements', label: 'Requirements & proofs', count: pendingReqs },
          { id: 'cycles', label: 'Cycles' },
        ]}
      />

      {tab === 'overview' && <Overview go={go} />}
      {tab === 'readiness' && <Readiness notify={notify} />}
      {tab === 'opportunities' && <Opportunities onApply={onApply} />}
      {tab === 'applications' && <Applications />}
      {tab === 'interviews' && <Interviews notify={notify} />}
      {tab === 'offers' && <Offers notify={notify} />}
      {tab === 'requirements' && <Requirements />}
      {tab === 'cycles' && <Cycles notify={notify} />}
    </>
  );
}

/** The one KAI button on every Placements view: opens “Placement help with KAI”, with the job for this view pre-ticked. */
function PlacementKaiButton({ focus }: { focus?: string }) {
  return (
    <Button variant="ai" icon="sparkles" to={`/student/kai/placements${focus ? `?focus=${focus}` : ''}`}>
      Placement help with KAI
    </Button>
  );
}
