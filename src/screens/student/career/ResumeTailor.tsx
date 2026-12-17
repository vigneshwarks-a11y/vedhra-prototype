import { Fragment, useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { TextArea } from '@/components/controls';
import { AgentLoader, AgentNote, AgentResult, AgentSuccess, AgentThread, AgentWorkspace, AnswerChips, KaiBullets, KaiMsg, KaiThinking, MeMsg, useKaiPace, type AgentOption } from '@/components/kai/AgentWorkspace';
import { useKai } from '@/layout/KaiContext';
import { tailor, tailorJobs as baseJobs, tailorResumes, type TailorJob, type TailorResult } from '@/data/student/resumeTailor.sample';
import s from './resumeTailor.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
const PASTE = 'paste';

type Phase = 'job' | 'paste' | 'resume' | 'working' | 'pick' | 'preview' | 'saved';

/**
 * KAI résumé tailoring (Career Prep, Internships, Placements) in the shared agent workspace (DESIGN §2.1). KAI says
 * what it pulled, then asks one question at a time: which job (a listed role, or a pasted description), which résumé.
 * It compares them with the verified record, shows the match and honest gaps, and offers its changes as a
 * multi-select with ✦ KAI suggested pre-ticked and the reason. The preview shows the edits and format checks; nothing
 * is saved until “Save tailored version”. KAI never invents experience; the original résumé stays as it is.
 */
export function ResumeTailor({
  open,
  onClose,
  jobId,
  extraJob,
  resumeId = 'swe',
  variant = 'overlay',
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  /** Pre-select a listed role (e.g. from an internship page) */
  jobId?: string;
  /** A role from another page (e.g. a placement drive), listed first and pre-selected when jobId is its id */
  extraJob?: TailorJob;
  resumeId?: string;
  /** 'page' renders in the page flow instead of a full-screen overlay */
  variant?: 'overlay' | 'page';
  onSaved: (msg: string) => void;
}) {
  const { ask } = useKai();
  const pace = useKaiPace(650);
  const tailorJobs = useMemo(() => (extraJob ? [extraJob, ...baseJobs.filter((j) => j.id !== extraJob.id)] : baseJobs), [extraJob]);
  const suggestedJob = jobId && tailorJobs.some((j) => j.id === jobId) ? jobId : tailorJobs[0].id;
  const [phase, setPhase] = useState<Phase | null>(null);
  const [job, setJob] = useState<string | undefined>();
  const [pasted, setPasted] = useState('');
  const [company, setCompany] = useState('');
  const [resume, setResume] = useState<string | undefined>();
  const [picked, setPicked] = useState<string[]>([]);
  const [planned, setPlanned] = useState<Record<string, boolean>>({});
  const [chosen, setChosen] = useState<string[] | null>(null);
  /** Typed messages and KAI's short replies for the current question (cleared when the question changes) */
  const [typed, setTyped] = useState<{ id: number; me: string; kai: string }[]>([]);
  useEffect(() => setTyped([]), [phase]);

  useEffect(() => {
    if (!open) return;
    setPhase(null);
    setJob(undefined);
    setResume(undefined);
    setPasted('');
    setCompany('');
    setChosen(null);
    setPlanned({});
    pace.say(() => setPhase('job'), 600);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const pickedJob = job && job !== PASTE ? tailorJobs.find((j) => j.id === job) : undefined;
  const desc = job === PASTE ? pasted : (pickedJob?.description ?? '');
  const companyName = job === PASTE ? company.trim() || 'this company' : (pickedJob?.company ?? '');
  const roleName = job === PASTE ? 'the role' : (pickedJob?.role ?? '');
  const resumeTitle = tailorResumes.find((r) => r.id === resume)?.title ?? 'Software Engineer';
  const result: TailorResult | null = useMemo(() => (job && resume && desc ? tailor(desc, companyName, roleName, resume) : null), [job, resume, desc, companyName, roleName]);
  const accepted = result && chosen ? result.suggestions.filter((x) => chosen.includes(x.id)) : [];
  const score = result ? Math.round(result.before + ((result.after - result.before) * accepted.length) / Math.max(result.suggestions.length, 1)) : 0;
  const canPaste = pasted.trim().length >= 40;

  const chooseJob = (v: string) => {
    setJob(v);
    setPhase(null);
    pace.say(() => setPhase(v === PASTE ? 'paste' : 'resume'));
  };
  const chooseResume = (v: string) => {
    setResume(v);
    setPhase('working');
  };
  const afterWork = () => {
    setPicked(result ? result.suggestions.map((x) => x.id) : []);
    setPhase('pick');
  };
  const choose = (ids: string[]) => {
    setChosen(ids);
    setPhase(null);
    pace.say(() => setPhase('preview'));
  };
  const save = () => {
    const name = `${resumeTitle} · ${companyName}`;
    onSaved(`Saved “${name}” with ${accepted.length} ${accepted.length === 1 ? 'change' : 'changes'}. Your original résumé is unchanged.`);
    setPhase('saved');
  };
  const after = (p: Phase[]) => !!phase && p.includes(phase);

  /** The composer: whatever is typed answers the open question, the same as clicking an option. */
  const reply = (me: string, kai: string) => setTyped((x) => [...x, { id: Date.now(), me, kai }]);
  const onType = (text: string) => {
    const t = text.trim();
    const low = t.toLowerCase();
    if (!t) return;
    if (phase === 'job') {
      const hit = tailorJobs.find((j) => low.includes(j.company.toLowerCase()) || low.includes(j.role.toLowerCase()));
      if (hit) return chooseJob(hit.id);
      if (t.length >= 40) {
        setPasted(t);
        return chooseJob(PASTE);
      }
      if (/paste|other|own|description/.test(low)) return chooseJob(PASTE);
      return reply(t, 'I couldn’t match that to a listed role. Pick one above, name the company, or paste the whole job description here.');
    }
    if (phase === 'paste') {
      if (t.length >= 40) setPasted(t);
      else setCompany(t);
      return;
    }
    if (phase === 'resume') {
      const hit = tailorResumes.find((r) => low.includes(r.title.toLowerCase()) || low.includes(r.title.split(' ')[0].toLowerCase()));
      if (hit) return chooseResume(hit.id);
      return reply(t, `I have ${tailorResumes.length} résumés: ${tailorResumes.map((r) => r.title).join(', ')}. Which one should I start from?`);
    }
    if (phase === 'pick') {
      if (/^(ok|yes|all|continue|go|done|looks good)/.test(low)) return choose(picked);
      if (/none|no changes/.test(low)) return choose([]);
      return reply(t, 'Untick any change you don’t want above, then choose Continue, or type “continue”.');
    }
    if (phase === 'preview') {
      if (/save/.test(low) && accepted.length) return save();
      if (/change|edit|back/.test(low)) return setPhase('pick');
      return reply(t, 'Type “save” to keep this version, or “change” to pick different changes.');
    }
  };
  const placeholder =
    phase === 'job'
      ? 'Name a company, or paste a job description'
      : phase === 'paste'
        ? 'Paste the job description, or type the company name'
        : phase === 'resume'
          ? 'Type a résumé, e.g. “Frontend”'
          : phase === 'pick'
            ? 'Type “continue” to use the ticked changes'
            : phase === 'preview'
              ? 'Type “save”, or “change” to pick again'
              : 'KAI is working…';

  const steps = [
    `Read the ${job === PASTE ? 'pasted' : companyName} job description`,
    `Read your ${resumeTitle} résumé`,
    'Checked your courses, projects and Razorpay internship',
    'Matched skills and drafted suggestions',
  ];

  return (
    <AgentWorkspace
      open={open}
      variant={variant}
      title="Tailor your résumé to a job"
      context="Career Prep · uses the job description and your verified record"
      onExit={onClose}
      exitLabel={phase === 'saved' ? 'Close' : 'Save & exit'}
      steps={['Job and résumé', 'Choose changes', 'Preview and save']}
      current={phase === 'saved' ? 3 : phase === 'preview' ? 2 : phase === 'pick' || phase === 'working' ? 1 : 0}
      badge={phase === 'preview' ? <Badge tone="ai">Ready for your review</Badge> : undefined}
      scrollKey={`${phase}-${pace.thinking}-${typed.length}`}
      composer={phase === 'saved' ? false : { placeholder, onSend: onType, disabled: pace.thinking || !phase || phase === 'working' }}
      rail={{
        source: 'Your verified record, your résumés and the job description',
        tiles: [
          { value: tailorJobs.length, label: 'roles listed for you' },
          { value: tailorResumes.length, label: 'résumés' },
          { value: result ? `${result.before}%` : '–', label: 'match now' },
          { value: result && chosen ? `${score}%` : '–', label: 'match with changes' },
        ],
        scope: [
          { label: 'Job', value: job === PASTE ? `Pasted · ${companyName}` : pickedJob ? `${pickedJob.role} · ${pickedJob.company}` : undefined },
          { label: 'Résumé', value: resume ? resumeTitle : undefined },
          { label: 'Changes', value: chosen ? `${accepted.length} of ${result?.suggestions.length ?? 0}` : undefined },
        ],
        rulesTitle: 'KAI will follow',
        rules: [
          { tag: 'Always', text: 'Only suggest what your record can back up' },
          { tag: 'Never', text: 'Invent experience or skills', tone: 'success' },
          { tag: 'Always', text: 'Keep your original résumé unchanged', tone: 'ai' },
          { tag: 'Never', text: 'Send or share anything with a recruiter', tone: 'success' },
        ],
        footnote: 'Nothing is changed or shared until you save. Real gaps are listed with how to close them, never as claims.',
      }}
      footer={
        phase === 'preview' ? (
          <>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p className="label-md text-primary">Check the changes, then save</p>
            </div>
            <Button icon="edit" onClick={() => setPhase('pick')}>
              Change
            </Button>
            <Button variant="primary" icon="check" disabled={!accepted.length} onClick={save} title={!accepted.length ? 'Choose at least one change first' : undefined}>
              Save tailored version{accepted.length ? ` · ${accepted.length}` : ''}
            </Button>
          </>
        ) : undefined
      }
    >
      <AgentThread>
        {phase === 'saved' ? (
          <AgentSuccess
            title="Tailored résumé saved"
            actions={
              <>
                <Button onClick={onClose}>Done</Button>
                {result && (
                  <Button variant="ai" onClick={() => ask(`Give me 5 likely interview questions for the ${result.role} role at ${result.company}, based on my résumé`)}>
                    Practise likely interview questions
                  </Button>
                )}
              </>
            }
          >
            “{resumeTitle} · {companyName}” has {accepted.length} {accepted.length === 1 ? 'change' : 'changes'} and a {score}% match. Your original résumé is unchanged.
          </AgentSuccess>
        ) : (
          <>
            <KaiMsg>
              <p className="body-md text-primary">I’ll compare a job description with one of your résumés and your verified record. Here’s what I pulled:</p>
              <KaiBullets
                items={[
                  `${tailorJobs.length} roles listed for you on Career Prep, Internships and Placements`,
                  `${tailorResumes.length} résumés: ${tailorResumes.map((r) => r.title).join(', ')}`,
                  'Verified record: B.Tech CSE courses and marks, campus payments app, hackathon project, Razorpay internship',
                ]}
              />
            </KaiMsg>

            {job && phase !== 'job' && (
              <>
                <KaiMsg tone="quiet">
                  <p className="body-sm text-secondary">Which job is this for?</p>
                </KaiMsg>
                <MeMsg onChange={after(['resume', 'paste', 'pick', 'preview']) ? () => setPhase('job') : undefined} changeLabel="Change job">
                  {job === PASTE ? `Pasted description${company.trim() ? ` · ${company.trim()}` : ''}` : `${pickedJob?.role} · ${pickedJob?.company}`}
                </MeMsg>
              </>
            )}

            {phase === 'job' && (
              <KaiMsg>
                <p className="body-md text-primary">Which job is this for?</p>
                <AnswerChips
                  label="Job"
                  layout="list"
                  onPick={([v]) => chooseJob(v)}
                  options={[
                    ...tailorJobs.map<AgentOption>((j) => ({
                      value: j.id,
                      label: `${j.role} · ${j.company}`,
                      hint: j.meta,
                      icon: 'task',
                      badge: j.id === suggestedJob ? (jobId ? 'You opened this' : '✦ KAI suggested') : undefined,
                    })),
                    { value: PASTE, label: 'Paste a job description', hint: 'Any company, on or off campus', icon: 'copy' },
                  ]}
                />
              </KaiMsg>
            )}

            {phase === 'paste' && (
              <KaiMsg>
                <p className="body-md text-primary">Paste the job description and the company name.</p>
                <div className={s.paste}>
                  <input className={cx('body-sm', s.input)} aria-label="Company name" placeholder="Company name, e.g. Razorpay" value={company} onChange={(e) => setCompany(e.target.value)} />
                  <TextArea aria-label="Job description" rows={6} placeholder="Paste the job description or the company’s “About the role” text…" value={pasted} onChange={(e) => setPasted(e.target.value)} />
                  {!canPaste && <p className="body-xs text-tertiary">Paste at least a few lines so I have enough to compare.</p>}
                </div>
                <div>
                  <Button variant="primary" icon="check" disabled={!canPaste} onClick={() => (setPhase(null), pace.say(() => setPhase('resume')))}>
                    Continue
                  </Button>
                </div>
              </KaiMsg>
            )}

            {resume && phase !== 'resume' && phase !== 'job' && phase !== 'paste' && (
              <>
                <KaiMsg tone="quiet">
                  <p className="body-sm text-secondary">Which résumé should I start from?</p>
                </KaiMsg>
                <MeMsg onChange={phase === 'pick' || phase === 'preview' ? () => setPhase('resume') : undefined} changeLabel="Change résumé">
                  {resumeTitle}
                </MeMsg>
              </>
            )}

            {phase === 'resume' && (
              <KaiMsg>
                <p className="body-md text-primary">Which résumé should I start from?</p>
                <AnswerChips
                  label="Résumé"
                  layout="list"
                  onPick={([v]) => chooseResume(v)}
                  options={tailorResumes.map<AgentOption>((r) => ({
                    value: r.id,
                    label: r.title,
                    hint: r.id === resumeId ? 'The one you’re working on' : r.id === 'da' ? 'Best for data roles' : r.id === 'fe' ? 'Best for UI roles' : 'Best for backend roles',
                    icon: 'file',
                    badge: r.id === resumeId ? '✦ KAI suggested' : undefined,
                  }))}
                />
              </KaiMsg>
            )}

            {phase === 'working' && (
              <KaiMsg>
                <p className="body-md text-primary">Comparing. Nothing is changed until you save.</p>
                <AgentLoader title="KAI is comparing your résumé" steps={steps} seconds={2.6} source="Job description · your résumé · verified record" onDone={afterWork} />
              </KaiMsg>
            )}

            {result && (phase === 'pick' || phase === 'preview' || (!phase && chosen)) && (
              <KaiMsg>
                <p className="body-md text-primary">
                  Here’s how your {resumeTitle} résumé matches {result.role} at {result.company}.
                </p>
                <ul className={s.did} aria-label="What KAI did">
                  {steps.map((w) => (
                    <li key={w} className="body-sm text-primary">
                      <Icon name="check" size={14} />
                      {w}
                    </li>
                  ))}
                </ul>
                <ul className={s.skills}>
                  {result.skills.map((k) => (
                    <li key={k.k} className={cx(s.skill, k.status === 'gap' && s.skillGap)}>
                      <div className={s.skillHead}>
                        <span className="label-md text-primary">{k.k}</span>
                        <Badge tone={k.status === 'match' ? 'success' : k.status === 'add' ? 'info' : 'warning'}>{k.status === 'match' ? 'On your résumé' : k.status === 'add' ? 'You have it · add it' : 'Gap'}</Badge>
                      </div>
                      <p className="body-xs text-secondary">{k.evidence || 'Nothing in your record yet'}</p>
                      {k.status === 'gap' && (
                        <div className={s.gapRow}>
                          <p className="body-xs text-primary">Don’t add it yet. {k.fix}.</p>
                          <button type="button" className={cx('label-sm text-link', s.link)} onClick={() => setPlanned((p) => ({ ...p, [k.k]: !p[k.k] }))} aria-pressed={!!planned[k.k]}>
                            {planned[k.k] ? 'Added to your plan' : 'Add to my plan'}
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </KaiMsg>
            )}

            {result && phase === 'pick' && (
              <KaiMsg>
                <p className="body-md text-primary">Which changes should I make? I ticked all of them; each one is backed by your record.</p>
                <p className="body-xs text-secondary">Untick any you don’t want, then choose Continue.</p>
                <AnswerChips
                  label="Changes"
                  multi
                  doneLabel="Continue"
                  value={picked}
                  onToggle={(v) => setPicked((p) => (p.includes(v) ? p.filter((x) => x !== v) : [...p, v]))}
                  onPick={choose}
                  options={result.suggestions.map<AgentOption>((x) => ({ value: x.id, label: x.title, hint: x.kind === 'keyword' || x.kind === 'order' ? undefined : x.after, kai: x.why }))}
                />
              </KaiMsg>
            )}

            {chosen && phase !== 'pick' && phase !== 'working' && (
              <>
                <MeMsg onChange={phase === 'preview' ? () => setPhase('pick') : undefined} changeLabel="Change the picked changes">
                  {accepted.length ? `Use ${accepted.length} of ${result?.suggestions.length} changes` : 'No changes'}
                </MeMsg>
              </>
            )}

            {result && phase === 'preview' && (
              <KaiMsg>
                <p className="body-md text-primary">Here’s the tailored version. Check it, then save below.</p>
                <AgentResult title={`${resumeTitle} · ${result.company}`} meta={`${result.before}% now · ${score}% with these changes`}>
                  <div className={s.bar} aria-hidden="true">
                    <span className={s.barNow} style={{ width: `${score}%` }} />
                  </div>
                  <ul className={s.suggs}>
                    {accepted.map((x) => (
                      <li key={x.id} className={cx(s.sugg, s.suggUsed)}>
                        <span className="label-md text-primary">{x.title}</span>
                        {x.before && <p className={cx('body-sm', s.before)}>{x.before}</p>}
                        {x.kind !== 'keyword' && x.kind !== 'order' && <p className={cx('body-sm text-primary', s.after)}>{x.after}</p>}
                      </li>
                    ))}
                  </ul>
                  <p className="label-md text-primary">Format checks</p>
                  <ul className={s.checks}>
                    {result.checks.map((c) => (
                      <li key={c.label} className="body-sm text-primary">
                        <span className={c.ok ? s.ok : s.warn} aria-hidden="true">
                          <Icon name={c.ok ? 'check' : 'alert'} size={14} />
                        </span>
                        <span>
                          <span className="label-sm">{c.label}</span> <span className="text-secondary">· {c.note}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </AgentResult>
                {Object.values(planned).some(Boolean) && <AgentNote tone="success">Gaps you chose to work on are added to your plan, not to the résumé.</AgentNote>}
              </KaiMsg>
            )}

            {typed.map((m) => (
              <Fragment key={m.id}>
                <MeMsg>{m.me}</MeMsg>
                <KaiMsg>
                  <p className="body-md text-primary">{m.kai}</p>
                </KaiMsg>
              </Fragment>
            ))}

            {pace.thinking && <KaiThinking />}
          </>
        )}
      </AgentThread>
    </AgentWorkspace>
  );
}
