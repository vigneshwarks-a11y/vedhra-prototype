import { useRef, useState } from 'react';
import { InfoTip } from '@/components/InfoTip';
import { Button } from '@/components/Button';
import { Badge, IconButton } from '@/components/primitives';
import { Card, CardHeader, KaiNote } from '@/components/composites';
import { BackLink, KaiWorking, Switch } from '@/components/controls';
import { KaiBuilder, type BuilderAnswers } from '@/components/kai/KaiBuilder';
import { useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { QUESTIONS, type Bundle } from '@/data/exams.sample';
import { kaiSteps, setKai, setKaiFile, startKai, useExamsStore, type KaiFile, type KaiFileSlot, type KaiOptions } from './examsStore';
import { nextPending, openFlags } from './kaiCheck';
import { IconTile, cx } from './parts';
import s from './KaiSetup.module.css';

const ACCEPT = '.pdf,.doc,.docx,.jpg,.jpeg,.png';
const MAX_BYTES = 20 * 1024 * 1024;
const size = (b: number) => (b >= 1024 * 1024 ? `${(b / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(b / 1024))} KB`);

const SLOTS: { id: KaiFileSlot; label: string; found: string }[] = [
  { id: 'paper', label: 'Question paper', found: `${QUESTIONS.length} questions found` },
  { id: 'model', label: 'Model answer and marking scheme', found: 'marks per point found' },
];

const CHECKS: { id: keyof KaiOptions; title: string; body: string }[] = [
  { id: 'score', title: 'Score against the model answer', body: 'Suggested mark per question; you approve or edit' },
  { id: 'similarity', title: 'Similarity between booklets', body: 'Flags answers that match another student closely' },
  { id: 'internet', title: 'Match with internet and past papers', body: 'Compares with published sources' },
  { id: 'excludeNotes', title: 'Exclude wording from course notes', body: 'Common phrases from your notes are not flagged' },
];

/** F06.5b Set up KAI checking (Figma 126:17842). A state of /exams/evaluation: `?bundle=<id>&step=setup`. */
export function KaiSetup({ bundle }: { bundle: Bundle }) {
  usePageBreadcrumb(`Exams / Evaluation / ${bundle.courseCode} / Set up checking`);
  useKaiLauncher({ context: 'About KAI checking', suggestions: ['What does KAI check in each answer?', 'How is similarity between booklets measured?'] });
  const store = useExamsStore();
  const run = store.kai[bundle.id];
  const [errors, setErrors] = useState<Partial<Record<KaiFileSlot, string>>>({});
  /** Start / Check again opens a KAI chat: KAI says what it has, asks which checks to run, then waits for Start */
  const [startChat, setStartChat] = useState<null | 'start' | 'rerun'>(null);
  const setConfirmRerun = (v: boolean) => setStartChat(v ? 'rerun' : null);
  const inputs = useRef<Partial<Record<KaiFileSlot, HTMLInputElement | null>>>({});

  const running = run.status === 'running';
  const done = run.status === 'done';
  const steps = kaiSteps(run.options, bundle.booklets.length);
  const runSteps = kaiSteps(run.ranWith ?? run.options, bundle.booklets.length);

  const pick = (slot: (typeof SLOTS)[number], f: File | undefined) => {
    if (!f) return;
    if (f.size > MAX_BYTES) {
      setErrors((e) => ({ ...e, [slot.id]: `${f.name} is ${size(f.size)}. Files must be 20 MB or smaller.` }));
      return;
    }
    setErrors((e) => ({ ...e, [slot.id]: undefined }));
    const file: KaiFile = { name: f.name, meta: `${size(f.size)} · KAI is reading it…`, status: 'reading', origin: 'upload' };
    setKaiFile(bundle.id, slot.id, file);
    window.setTimeout(() => setKaiFile(bundle.id, slot.id, { ...file, meta: `${size(f.size)} · ${slot.found}`, status: 'ready' }), 1200);
  };

  const missing = SLOTS.filter((sl) => !run.files[sl.id]);
  const reading = SLOTS.some((sl) => run.files[sl.id]?.status === 'reading');
  const startReason = missing.length
    ? `Add the ${missing.map((m) => m.label.toLowerCase()).join(' and the ')} to start.`
    : reading
      ? 'KAI is still reading a file you added.'
      : !run.options.score && !run.options.similarity
        ? 'Turn on scoring or the similarity check to start.'
        : null;

  const flags = done && run.ranWith ? openFlags(bundle, store.review, run.ranWith).length : 0;
  const first = nextPending(bundle, store.review) ?? { booklet: bundle.booklets[0].id, q: 'q1' as const };
  const reviewTo = `/exams/evaluation/${first.booklet}?view=review&q=${first.q}`;
  const optsOf = (a: BuilderAnswers): KaiOptions => {
    const on = a.checks ?? CHECKS.filter((c) => run.options[c.id]).map((c) => c.id);
    return Object.fromEntries(CHECKS.map((c) => [c.id, on.includes(c.id)])) as KaiOptions;
  };
  const optionsChanged = done && run.ranWith && CHECKS.some((c) => run.ranWith![c.id] !== run.options[c.id]);

  return (
    <>
      <BackLink to={`/exams/evaluation?bundle=${bundle.id}`}>Evaluation bundle · {bundle.courseCode}</BackLink>
      <h1 className="heading-xl text-primary">Set up KAI checking</h1>
      <InfoTip>Upload the question paper and your model answer. KAI scores each booklet against them and checks answers for similarity.</InfoTip>

      <div className={s.cols}>
        <div className={s.left}>
          <Card className={s.listCard} aria-labelledby="ks-files">
            <CardHeader id="ks-files" title="Files KAI uses" />
            <ul className={s.rows}>
              {SLOTS.map((sl) => {
                const f = run.files[sl.id];
                const err = errors[sl.id];
                return (
                  <li key={sl.id} className={cx(s.row, !f && s.rowMissing)}>
                    <IconTile icon="file" size={32} tone="subtle" />
                    <div className={s.rowText}>
                      <p className="label-md text-primary">{f ? f.name : sl.label}</p>
                      <p className="body-xs text-secondary">{f ? f.meta : 'Not added yet. PDF, Word or a photo, up to 20 MB.'}</p>
                      {err && (
                        <p className={cx('body-xs', s.fileError)} role="alert">
                          {err}
                        </p>
                      )}
                    </div>
                    <div className={s.rowActions}>
                      {!f ? <Badge tone="danger">Missing</Badge> : f.status === 'reading' ? <Badge tone="ai">Reading</Badge> : <Badge tone="success">Ready</Badge>}
                      {!running && (
                        <>
                          <input
                            ref={(el) => (inputs.current[sl.id] = el)}
                            type="file"
                            hidden
                            accept={ACCEPT}
                            aria-label={`Upload ${sl.label.toLowerCase()}`}
                            onChange={(e) => {
                              pick(sl, e.target.files?.[0]);
                              e.target.value = '';
                            }}
                          />
                          <Button size="sm" icon={f ? null : 'upload'} onClick={() => inputs.current[sl.id]?.click()}>
                            {f ? 'Replace' : 'Upload'}
                          </Button>
                          {f && f.status === 'ready' && <IconButton icon="close" iconSize={16} aria-label={`Remove ${f.name}`} onClick={() => setKaiFile(bundle.id, sl.id, null)} />}
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
              <li className={s.row}>
                <IconTile icon="file" size={32} tone="subtle" />
                <div className={s.rowText}>
                  <p className="label-md text-primary">Scanned answer booklets</p>
                  <p className="body-xs text-secondary">{bundle.kai.scans}</p>
                </div>
                <div className={s.rowActions}>
                  <Badge tone="success">Ready</Badge>
                </div>
              </li>
            </ul>
          </Card>

          <Card className={s.listCard} aria-labelledby="ks-checks">
            <CardHeader id="ks-checks" title="What KAI checks" />
            <ul className={s.rows}>
              {CHECKS.map((c) => (
                <li key={c.id} className={s.row}>
                  <div className={s.rowText}>
                    <p className="label-md text-primary">{c.title}</p>
                    <p className="body-xs text-secondary">{c.body}</p>
                  </div>
                  <Switch
                    label={c.title}
                    checked={run.options[c.id]}
                    disabled={running || (c.id === 'excludeNotes' && !run.options.similarity && !run.options.internet)}
                    onChange={(v) => setKai(bundle.id, (k) => ({ options: { ...k.options, [c.id]: v } }))}
                  />
                </li>
              ))}
            </ul>
            {running && <p className="body-xs text-tertiary">Options are locked while KAI is checking.</p>}
            {optionsChanged && <p className="body-xs text-tertiary">Changed options apply when you check again.</p>}
          </Card>
        </div>

        <div className={s.right}>
          <KaiNote source="Evaluate with KAI">KAI scores are suggestions. Marks are saved only when you approve them, and every step is logged with its source.</KaiNote>

          <Card aria-labelledby="ks-summary">
            {run.status === 'idle' && (
              <>
                <CardHeader id="ks-summary" title="Ready to start" />
                <dl className={s.facts}>
                  <Fact label="Booklets" value={bundle.booklets.length} />
                  <Fact label="Questions" value={QUESTIONS.length} />
                  <Fact label="Estimated time" value={bundle.kai.estimate} />
                </dl>
                <div className={s.actionsStack}>
                  <Button variant="ai" className={s.full} disabled={!!startReason} aria-describedby={startReason ? 'ks-reason' : undefined} onClick={() => setStartChat('start')}>
                    Start KAI checking
                  </Button>
                  {startReason && (
                    <p id="ks-reason" className="body-xs text-secondary">
                      {startReason}
                    </p>
                  )}
                </div>
              </>
            )}

            {running && (
              <>
                <CardHeader id="ks-summary" title="KAI is checking" />
                <KaiWorking
                  steps={steps}
                  current={run.step}
                  source={`Step ${Math.min(run.step + 1, steps.length)} of ${steps.length} · from your model answer and ${bundle.booklets.length} scanned booklets`}
                />
                <p className="body-xs text-secondary">You can leave this page. Checking continues and the bundle shows when scores are ready.</p>
              </>
            )}

            {done && (
              <>
                <CardHeader id="ks-summary" title="Scores ready for your review" />
                <KaiWorking steps={runSteps} current={runSteps.length} />
                <dl className={s.facts}>
                  <Fact label="Booklets scored" value={run.ranWith?.score ? `${bundle.booklets.length} of ${bundle.booklets.length}` : 'Scoring was off'} />
                  <Fact label="Flagged answers" value={flags} />
                  <Fact label="Finished" value={`Today, ${run.finishedAt}`} />
                </dl>
                <div className={s.actionsStack}>
                  <Button variant="primary" icon="arrow-right" className={s.full} to={reviewTo}>
                    Review KAI scores
                  </Button>
                  <Button className={s.full} disabled={!!startReason} title={startReason ?? undefined} onClick={() => setConfirmRerun(true)}>
                    Check again
                  </Button>
                </div>
              </>
            )}
          </Card>
        </div>
      </div>

      <KaiBuilder
        open={startChat !== null}
        onClose={() => setStartChat(null)}
        title={startChat === 'rerun' ? 'Check this bundle again' : 'Start KAI checking'}
        context={`${bundle.courseCode} · uses your question paper, model answer and ${bundle.booklets.length} scanned booklets`}
        command={startChat === 'rerun' ? 'Check this bundle again.' : `Check the ${bundle.booklets.length} booklets for ${bundle.courseCode}.`}
        intro="I have what I need to check this bundle. Here is what I’ll work from:"
        pulled={{
          bullets: [
            ...SLOTS.map((sl) => `${sl.label}: ${run.files[sl.id]?.name ?? 'missing'}`),
            `${bundle.booklets.length} scanned booklets · ${QUESTIONS.length} questions`,
            `Estimated time: ${bundle.kai.estimate}`,
          ],
        }}
        steps={[
          {
            id: 'checks',
            label: 'Checks',
            ask: 'Which checks should I run? I ticked what you set up on this page.',
            multi: true,
            options: CHECKS.map((c) => ({ value: c.id, label: c.title, hint: c.body })),
            suggest: CHECKS.filter((c) => run.options[c.id]).map((c) => c.id),
            why: 'Scoring and the similarity check are what most faculty run for an end-term bundle.',
          },
        ]}
        skipSummary
        loader="ticks"
        persist={false}
        stages={['Choose checks', 'KAI plans', 'Start checking']}
        working={(a) => {
          const o = optsOf(a);
          return [
            'Read the question paper and model answer',
            `Lined up ${bundle.booklets.length} scanned booklets`,
            ...(!o.score && !o.similarity ? [{ text: 'Turn on scoring or the similarity check to start', warn: true }] : []),
            ...(startChat === 'rerun' ? [{ text: 'Approvals you have not saved will be cleared. Saved marks stay as they are.', warn: true }] : []),
          ];
        }}
        resultTitle="Checking plan"
        renderResult={(a) => {
          const o = optsOf(a);
          return (
            <dl className={s.facts}>
              <Fact label="Booklets" value={bundle.booklets.length} />
              <Fact label="Questions" value={QUESTIONS.length} />
              <Fact label="Checks" value={CHECKS.filter((c) => o[c.id]).map((c) => c.title).join(', ') || 'None'} />
              <Fact label="Estimated time" value={bundle.kai.estimate} />
            </dl>
          );
        }}
        followUps={[
          { label: 'What does KAI check in each answer?', reply: 'Each answer is compared with the marking points in your model answer. I suggest a mark and quote the part of the answer that earned it. You approve or edit every mark.' },
          { label: 'How is similarity measured?', reply: 'I compare the wording and structure of each answer with every other booklet in the bundle. Wording from your course notes is ignored when that option is on.' },
        ]}
        confirmLabel={() => (startChat === 'rerun' ? 'Clear and check again' : 'Start checking')}
        confirmIcon="sparkles"
        confirmDisabled={(a) => {
          const o = optsOf(a);
          return !o.score && !o.similarity;
        }}
        onConfirm={(a) => {
          const o = optsOf(a);
          if (!o.score && !o.similarity) return;
          setKai(bundle.id, () => ({ options: o }));
          setStartChat(null);
          startKai(bundle.id);
        }}
        footnote="KAI scores are suggestions. Marks are saved only when you approve them, and every step is logged with its source."
      />
    </>
  );
}

function Fact({ label, value }: { label: string; value: string | number }) {
  return (
    <div className={s.fact}>
      <dt className="body-sm text-secondary">{label}</dt>
      <dd className="label-md text-primary">{value}</dd>
    </div>
  );
}
