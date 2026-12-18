import { Icon } from '@/components/Icon';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { AgentLoader, AgentResult, AgentSuccess, AgentThread, AgentWorkspace, KaiMsg, MeMsg, useKaiPace } from '@/components/kai/AgentWorkspace';
import { Chip, cx, guideStyles as gs } from '@/components/kai/guide/GuidePieces';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKaiLauncher } from '@/layout/KaiContext';
import { campusSupport, FOUNDER_COUNT, founders, ideaPicks, needs, stages, type Domain } from '@/data/student/startups.sample';
import { startups, useStartups, type StartupPlan } from './store';
import s from './startups.module.css';

const HUB = '/student/startups';
const RAIL = ['Your idea', 'Stage', 'What you need', 'Your time', 'KAI drafts', 'Confirm'];
type Phase = 'collect' | 'build' | 'review' | 'done';
type Answers = { idea?: string; domain?: Domain; stage?: string; needs?: string[]; hours?: number };
type Turn = { id: number; who: 'kai' | 'me'; node: ReactNode };

const guessDomain = (t: string): Domain =>
  /pay|upi|fin|bank|wallet|loan/i.test(t) ? 'Fintech' : /tutor|learn|study|course|edu/i.test(t) ? 'Edtech' : /solar|climate|energy|waste/i.test(t) ? 'Climate' : /health|care|clinic|fitness/i.test(t) ? 'Health' : 'SaaS';

/** Founders KAI matches: same domain first, then what the student needs (mentoring, intros, investors). */
function matchFounders(a: Answers) {
  const want = a.needs ?? [];
  return founders
    .map((f) => {
      let score = f.domain === a.domain ? 3 : 0;
      if (want.includes('mentor') && f.openTo.includes('Mentoring')) score += 1;
      if (want.includes('feedback') && f.openTo.includes('Idea feedback')) score += 1;
      if (want.includes('cofounder') && f.openTo.includes('Co-founder intros')) score += 2;
      if (want.includes('funding') && (f.openTo.includes('Angel investing') || f.openTo.includes('Pitch reviews'))) score += 2;
      if (f.fit && a.domain === 'Fintech') score += 1;
      return { f, score };
    })
    .filter((x) => x.score > 0)
    .sort((x, y) => y.score - x.score)
    .slice(0, 5);
}

function supportFor(a: Answers) {
  const want = a.needs ?? [];
  return campusSupport.filter((c) => c.id === 'ecell' || (c.id === 'incubator' && (want.includes('incubation') || a.stage !== 'idea')) || (c.id === 'grant' && want.includes('funding')) || (c.id === 'ip' && want.includes('legal')) || (c.id === 'semester' && (a.hours ?? 0) >= 10));
}

function stepsFor(a: Answers, picked: string[]): StartupPlan['steps'] {
  const first = founders.find((f) => f.id === picked[0]);
  const list: StartupPlan['steps'] = [
    { id: 's1', when: 'This week · by Sun 6 Dec', text: first ? `20-minute call with ${first.name} (${first.startup}) about your idea` : 'Write your idea in 3 lines: who it’s for, the problem, why now' },
    { id: 's2', when: 'This week · by Sun 6 Dec', text: a.domain === 'Fintech' ? 'Talk to 10 canteen and fest teams: how do they take payments today?' : 'Talk to 10 people who have the problem, before building more' },
    { id: 's3', when: 'Before mid-sems · by Thu 10 Dec', text: 'Apply to the E-Cell demo day (5-minute pitch on Sat 19 Dec)' },
    { id: 's4', when: 'End-sems · 27 Jan to 5 Feb', text: 'Pause the startup: exams first. Nothing planned these days.' },
    { id: 's5', when: 'Sat 19 Dec', text: 'Pitch at demo day; ask Ken Alumni Angels for feedback' },
  ];
  if (a.stage !== 'idea') list.push({ id: 's6', when: 'By Fri 15 Jan', text: 'Apply to Ken Incubator pre-incubation (desk, ₹50,000, faculty mentor)' });
  if ((a.needs ?? []).includes('funding')) list.push({ id: 's7', when: 'After 20 users', text: 'Apply for the Alumni Seed Grant (up to ₹2,00,000)' });
  if ((a.needs ?? []).includes('legal')) list.push({ id: 's8', when: 'Thu 7 Jan · 16:00', text: 'IP and legal clinic: company registration and founder agreement' });
  return list;
}

/**
 * Career · Plan my startup with KAI. Same structure as Study planning with KAI: chat with multi-select cards
 * (✦ KAI suggested pre-ticked), dark Continue, composer pinned at the bottom, and the right rail stepper with
 * “✦ Create startup plan” and Save as draft. Nothing is sent to alumni until the student confirms.
 */
export function StartupGuide() {
  usePageBreadcrumb('Startups & Alumni / Plan with KAI');
  useKaiLauncher({ context: 'About planning your startup', suggestions: ['Which alumni founders fit my idea?', 'Can I do a startup and keep my grades?'] });
  const navigate = useNavigate();
  const existing = useStartups((st) => st.plan);
  const pace = useKaiPace(650);
  const idRef = useRef(1);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [a, setA] = useState<Answers>(() => (existing ? { idea: existing.idea, domain: existing.domain as Domain } : {}));
  const [phase, setPhase] = useState<Phase>('collect');
  const [pickF, setPickF] = useState<string[]>([]);
  const [pickS, setPickS] = useState<string[]>([]);
  const [sent, setSent] = useState(0);
  const [draftNote, setDraftNote] = useState('');

  const say = (who: Turn['who'], node: ReactNode) => setTurns((t) => [...t, { id: idRef.current++, who, node }]);
  const step = !a.idea ? 0 : !a.stage ? 1 : !a.needs ? 2 : !a.hours ? 3 : 4;
  const railIdx = phase === 'collect' ? step : phase === 'build' ? 4 : phase === 'review' ? 5 : 6;
  const ideaName = a.idea && a.idea.length > 60 ? `${a.idea.slice(0, 57)}…` : a.idea;

  const answer = (patch: Answers, said: string) => {
    say('me', said);
    pace.say(() => setA((p) => ({ ...p, ...patch })));
  };

  const matches = useMemo(() => matchFounders(a), [a]);
  const support = useMemo(() => supportFor(a), [a]);
  useEffect(() => {
    if (phase === 'review') {
      setPickF(matches.slice(0, 3).map((m) => m.f.id));
      setPickS(support.map((c) => c.id));
    }
  }, [phase]); // eslint-disable-line react-hooks/exhaustive-deps

  const create = () => {
    if (step < 4 || phase !== 'collect') return;
    say('me', 'Draft my startup plan');
    setPhase('build');
  };
  const confirm = () => {
    const plan: StartupPlan = {
      idea: a.idea!,
      domain: a.domain ?? 'SaaS',
      stage: stages.find((x) => x.id === a.stage)?.label ?? 'Just an idea',
      needs: a.needs ?? [],
      hoursWeek: a.hours ?? 6,
      founders: pickF,
      support: pickS,
      steps: stepsFor(a, pickF),
      created: 'Wed 2 Dec',
    };
    startups.savePlan(plan);
    const now = Date.now();
    startups.addIntros(
      pickF.map((id, i) => ({
        id: `in-${now}-${i}`,
        founderId: id,
        ask: (a.needs ?? []).includes('cofounder') && founders.find((f) => f.id === id)?.openTo.includes('Co-founder intros') ? 'Co-founder intros' : 'Mentoring call',
        note: `Hi, I’m Arjun, a 3rd-year CS student. I’m working on: ${a.idea}. I’d value 20 minutes of your advice.`,
        sent: 'Today',
        status: 'Sent' as const,
      })),
    );
    setSent(pickF.length);
    setPhase('done');
  };

  const onType = (text: string) => {
    const t = text.trim();
    if (!t) return;
    if (phase === 'collect' && step === 0) return answer({ idea: t, domain: guessDomain(t) }, t);
    say('me', t);
    pace.say(() =>
      say(
        'kai',
        phase === 'review' ? (
          <p className="body-md text-primary">Noted. Change the founders or support above if you want, then save the plan. I’ll add “{t}” to your intro note.</p>
        ) : (
          <p className="body-md text-primary">Got it, I’ll keep that in mind. Answer the question below to carry on.</p>
        ),
      ),
    );
    setDraftNote(t);
  };

  const railActions = (
    <>
      {phase === 'review' ? (
        <Button variant="primary" className={gs.full} onClick={confirm}>
          {pickF.length ? `Save plan · send ${pickF.length} intro ${pickF.length === 1 ? 'request' : 'requests'}` : 'Save plan'}
        </Button>
      ) : phase === 'done' ? (
        <Button variant="primary" className={gs.full} to={HUB}>
          Open Startups & Alumni
        </Button>
      ) : (
        <button type="button" className={cx('label-md', gs.create, step >= 4 && phase === 'collect' && gs.createReady)} disabled={step < 4 || phase !== 'collect'} onClick={create} title={step >= 4 ? undefined : 'Answer the steps first'}>
          <Icon name="sparkles" size={16} />
          Create startup plan
        </button>
      )}
      {phase !== 'done' && (
        <Button className={gs.full} disabled={!a.idea} onClick={() => navigate(HUB)}>
          Save as draft
        </Button>
      )}
    </>
  );

  const question = (() => {
    if (phase !== 'collect' || pace.thinking) return null;
    if (step === 0) return <IdeaQ onPick={(p) => answer({ idea: p.label.split(' → ').pop()!, domain: p.domain }, p.label)} />;
    if (step === 1) return <StageQ onPick={(id, label) => answer({ stage: id }, label)} />;
    if (step === 2) return <NeedsQ domain={a.domain} onDone={(ids) => answer({ needs: ids }, ids.length ? needs.filter((n) => ids.includes(n.id)).map((n) => n.label).join(' · ') : 'Nothing yet, just exploring')} />;
    if (step === 3) return <TimeQ onPick={(h) => answer({ hours: h }, `${h} h a week`)} />;
    return (
      <KaiMsg>
        <p className="body-md text-primary">
          That’s everything. I’ll match you with alumni founders, pick the campus support that fits, and plan the next few weeks around your end-sems.
        </p>
        <div className={gs.actions}>
          <button type="button" className={cx('label-md', gs.create, gs.createReady)} onClick={create}>
            <Icon name="sparkles" size={16} />
            Create startup plan
          </button>
        </div>
      </KaiMsg>
    );
  })();

  return (
    <AgentWorkspace
      variant="page"
      title="Plan my startup with KAI"
      context={`Arjun R · B.Tech CS Semester 6 · from your projects, résumé, timetable and ${FOUNDER_COUNT} alumni founders`}
      onExit={() => navigate(HUB)}
      exitLabel="Startups & Alumni"
      exitHint="Back to Startups & Alumni"
      steps={RAIL}
      current={railIdx}
      stepValues={[ideaName, stages.find((x) => x.id === a.stage)?.label, a.needs ? `${a.needs.length} picked` : undefined, a.hours ? `${a.hours} h a week` : undefined, phase === 'review' || phase === 'done' ? `${matches.length} founders matched` : undefined, phase === 'done' ? 'Saved' : undefined]}
      railActions={railActions}
      rail={{
        source: 'Your projects and résumé · Razorpay internship · timetable · alumni who opted in to hear from students',
        tiles: [
          { label: 'Alumni founders', value: String(FOUNDER_COUNT) },
          { label: 'Your prototype', value: 'Payments app' },
          { label: 'Free a week', value: '≈ 9 h' },
          { label: 'End-sems', value: '27 Jan to 5 Feb' },
        ],
        rulesTitle: 'KAI follows',
        rules: [
          { text: 'Founders see your name, programme and note, never your marks', tag: 'Privacy', tone: 'success' },
          { text: 'No startup steps during exam weeks', tag: 'Studies first', tone: 'ai' },
          { text: 'Nothing is sent until you save the plan', tag: 'Guardrail', tone: 'success' },
        ],
        footnote: 'A starting plan. Founders reply through the alumni office, usually within a week.',
      }}
      composer={{
        placeholder: step === 0 && phase === 'collect' ? 'Describe your idea, e.g. “an app for hostel laundry slots”' : 'Tell KAI anything else about your idea',
        onSend: onType,
        disabled: pace.thinking || phase === 'build' || phase === 'done',
      }}
      scrollKey={`${turns.length}-${phase}-${step}-${pace.thinking}`}
    >
      <AgentThread>
        <KaiMsg>
          <p className="body-md text-primary">
            Hi Arjun. Let’s turn your idea into a plan, with alumni who have done it before. Four quick questions, then I’ll draft it. {existing ? 'This replaces your current plan when you save.' : ''}
          </p>
        </KaiMsg>
        {turns.map((t) => (t.who === 'me' ? <MeMsg key={t.id}>{t.node}</MeMsg> : <KaiMsg key={t.id}>{t.node}</KaiMsg>))}
        {question}
        {phase === 'build' && (
          <KaiMsg>
            <AgentLoader
              title="KAI is drafting your startup plan"
              steps={['Reading your projects and résumé', `Matching ${FOUNDER_COUNT} alumni founders`, 'Checking E-Cell, incubator and grant dates', 'Fitting steps around your mid-sems']}
              seconds={3}
              source="Projects · alumni network · campus support · timetable"
              onDone={() => setPhase('review')}
            />
          </KaiMsg>
        )}
        {phase === 'review' && (
          <KaiMsg>
            <AgentResult title={`Your startup plan · ${ideaName}`} meta={`${a.domain} · ${stages.find((x) => x.id === a.stage)?.label} · ${a.hours} h a week`}>
              <p className="label-md text-primary">Alumni to meet first</p>
              <p className="body-xs text-secondary">I ticked the 3 best fits. Each gets an intro request through the alumni office when you save.</p>
              <div className={gs.chips} role="group" aria-label="Alumni to meet">
                {matches.map(({ f }, i) => (
                  <Chip
                    key={f.id}
                    toggle
                    on={pickF.includes(f.id)}
                    suggested={i < 3}
                    label={`${f.name} · ${f.startup}`}
                    reason={f.domain === a.domain && f.fit ? f.fit : `${f.what} · open to ${f.openTo.slice(0, 2).join(' and ').toLowerCase()}`}
                    onClick={() => setPickF((p) => (p.includes(f.id) ? p.filter((x) => x !== f.id) : [...p, f.id]))}
                  />
                ))}
              </div>
              <p className="label-md text-primary">Campus support</p>
              <div className={gs.chips} role="group" aria-label="Campus support">
                {support.map((c) => (
                  <Chip key={c.id} toggle on={pickS.includes(c.id)} suggested label={c.title} reason={`${c.when}${c.why ? ` · ${c.why}` : ''}`} onClick={() => setPickS((p) => (p.includes(c.id) ? p.filter((x) => x !== c.id) : [...p, c.id]))} />
                ))}
              </div>
              <p className="label-md text-primary">Next few weeks</p>
              <ul className={s.steps}>
                {stepsFor(a, pickF).map((st) => (
                  <li key={st.id} className={s.step}>
                    <span className={s.grow}>
                      <span className="body-sm text-primary">{st.text}</span>
                      <span className="body-xs text-secondary">{st.when}</span>
                    </span>
                  </li>
                ))}
              </ul>
              {draftNote && <p className="body-xs text-secondary">Added to your intro note: “{draftNote}”</p>}
              <div className={gs.actions}>
                <Button variant="primary" onClick={confirm}>
                  {pickF.length ? `Save plan · send ${pickF.length} intro ${pickF.length === 1 ? 'request' : 'requests'}` : 'Save plan'}
                </Button>
              </div>
            </AgentResult>
          </KaiMsg>
        )}
        {phase === 'done' && (
          <AgentSuccess
            title="Your startup plan is saved"
            actions={
              <Button variant="primary" to={HUB}>
                Open Startups & Alumni
              </Button>
            }
          >
            {sent ? `${sent} intro ${sent === 1 ? 'request is' : 'requests are'} with the alumni office. You’ll see replies under Your intro requests.` : 'No intro requests were sent.'} Your next steps are on the Startups & Alumni page.
          </AgentSuccess>
        )}
      </AgentThread>
    </AgentWorkspace>
  );
}

/* ════════════ Questions ════════════ */

function IdeaQ({ onPick }: { onPick: (p: (typeof ideaPicks)[number]) => void }) {
  return (
    <KaiMsg>
      <p className="body-md text-primary">What’s the idea? Pick one I found in your projects, or type your own below.</p>
      <div className={gs.chips} role="group" aria-label="Your idea">
        {ideaPicks.map((p) => (
          <Chip key={p.id} suggested={p.kai} label={p.label} reason={p.why} onClick={() => onPick(p)} />
        ))}
      </div>
    </KaiMsg>
  );
}

function StageQ({ onPick }: { onPick: (id: string, label: string) => void }) {
  return (
    <KaiMsg>
      <p className="body-md text-primary">How far along is it?</p>
      <div className={gs.chips} role="radiogroup" aria-label="Stage">
        {stages.map((x) => (
          <Chip key={x.id} suggested={x.kai} label={x.label} reason={x.why} onClick={() => onPick(x.id, x.label)} />
        ))}
      </div>
    </KaiMsg>
  );
}

function NeedsQ({ domain, onDone }: { domain?: Domain; onDone: (ids: string[]) => void }) {
  const [on, setOn] = useState<string[]>(needs.filter((n) => n.kai).map((n) => n.id));
  return (
    <KaiMsg>
      <p className="body-md text-primary">What do you need help with? I ticked what most student founders need first{domain ? ` in ${domain.toLowerCase()}` : ''}. Change anything.</p>
      <div className={gs.chips} role="group" aria-label="What you need">
        {needs.map((n) => (
          <Chip key={n.id} toggle on={on.includes(n.id)} suggested={n.kai} label={n.label} reason={n.why} onClick={() => setOn((p) => (p.includes(n.id) ? p.filter((x) => x !== n.id) : [...p, n.id]))} />
        ))}
      </div>
      <div className={gs.actions}>
        <Button variant="primary" onClick={() => onDone(on)}>
          Continue
        </Button>
      </div>
    </KaiMsg>
  );
}

function TimeQ({ onPick }: { onPick: (h: number) => void }) {
  const opts = [
    { h: 4, why: 'Weekends only' },
    { h: 6, why: 'About 9 h free a week; leaves room for study', kai: true },
    { h: 10, why: 'Tight before end-sems' },
    { h: 20, why: 'Only with a startup semester' },
  ];
  return (
    <KaiMsg>
      <p className="body-md text-primary">How much time can you give it each week? End-sems run 27 Jan to 5 Feb, and I won’t plan anything those days.</p>
      <div className={gs.chips} role="radiogroup" aria-label="Hours a week">
        {opts.map((o) => (
          <Chip key={o.h} suggested={o.kai} label={`${o.h} h a week`} reason={o.why} onClick={() => onPick(o.h)} />
        ))}
      </div>
    </KaiMsg>
  );
}
