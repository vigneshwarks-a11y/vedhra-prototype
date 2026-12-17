import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Alert } from '@/components/composites';
import { SegmentedControl } from '@/components/controls';
import { MAKE_OPTIONS, landing, makeLabel, type MakeId, type PrepTemplate, type Voice } from '@/data/kaiResource.sample';
import { SlideViewer, flagsOf, type Drafts } from './PrepReview';
import s from './createResource.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
export type Dest = 'draft' | 'pub' | 'skip';
const ORDER = MAKE_OPTIONS.map((o) => o.id);

const destText = (k: MakeId, d: Dest) => (d === 'skip' ? 'Don’t save' : k === 'practice' ? 'Save as a draft quiz' : d === 'pub' ? 'Publish to students' : 'Save draft (hidden)');
const extra = (k: MakeId, tplName: string, voice: Voice) => (k === 'slides' ? ` · ${tplName}` : k === 'video' ? ` · ${voice.v}, ${voice.lang}` : '');

/** Step 3 · Save / publish. Per material: Save draft, Publish or Don’t save (practice: Save draft quiz). */
export function PrepSave(p: {
  drafts: Drafts;
  dest: Partial<Record<MakeId, Dest>>;
  setDest: (k: MakeId, v: Dest) => void;
  ok: boolean;
  setOk: (v: boolean) => void;
  err: string;
  topic: string;
  tplName: string;
  voice: Voice;
  capOk: boolean;
  accOk: boolean;
  templates: PrepTemplate[];
  tpl: string;
  code: string;
  onReview: (k: MakeId) => void;
}) {
  const ks = ORDER.filter((k) => p.drafts[k]);
  const flags = flagsOf(p.drafts);
  const [viewer, setViewer] = useState(false);
  const anyPub = ks.some((k) => p.dest[k] === 'pub');
  return (
    <div className={s.review}>
      <p className="body-sm text-secondary">Choose what happens to each draft. Drafts are hidden from students; practice sets are saved as draft quizzes that you publish from the Assessments tab.</p>
      <ul className={s.saveList}>
        {ks.map((k) => {
          const d = p.dest[k] ?? 'draft';
          const n = p.drafts[k]!.items.length;
          const kf = flags.filter((f) => f.k === k).length;
          const items =
            k === 'practice'
              ? [
                  { id: 'draft' as Dest, label: 'Save draft quiz' },
                  { id: 'skip' as Dest, label: 'Don’t save' },
                ]
              : [
                  { id: 'draft' as Dest, label: 'Save draft' },
                  { id: 'pub' as Dest, label: 'Publish' },
                  { id: 'skip' as Dest, label: 'Don’t save' },
                ];
          return (
            <li key={k} className={cx(s.saveRow, d === 'pub' && s.saveRowPub)}>
              <div className={s.grow}>
                <span className="label-md text-primary">{makeLabel(k)}</span>
                <span className="body-xs text-tertiary">
                  {n} item{n === 1 ? '' : 's'} · {p.topic}
                  {extra(k, p.tplName, p.voice)}
                </span>
                <span className={s.saveHints}>
                  {kf > 0 && (
                    <button type="button" className={cx('label-sm', s.hintBtn)} onClick={() => p.onReview(k)}>
                      <Badge tone="warning">{kf} to verify</Badge> Review
                    </button>
                  )}
                  {k === 'video' && (p.capOk ? <Badge tone="success">Captions approved</Badge> : <Badge tone="neutral">Captions needed to publish</Badge>)}
                  {k === 'notes' && (p.accOk ? <Badge tone="success">Accessible version saved</Badge> : <Badge tone="neutral">Accessible version needed to publish</Badge>)}
                </span>
              </div>
              {k === 'slides' && (
                <Button size="sm" icon="play" onClick={() => setViewer(true)}>
                  Preview slides
                </Button>
              )}
              <SegmentedControl label={`What happens to ${makeLabel(k)}`} items={items} value={k === 'practice' && d === 'pub' ? 'draft' : d} onChange={(v) => p.setDest(k, v)} />
            </li>
          );
        })}
      </ul>

      <label className={s.checkLine}>
        <input type="checkbox" checked={p.ok} onChange={(e) => p.setOk(e.target.checked)} />
        <span className="label-md text-primary">I have reviewed these drafts and they are accurate for my students</span>
        {anyPub ? <Badge tone="warning">Required to publish</Badge> : <span className="body-xs text-tertiary">Needed only if you publish</span>}
      </label>
      {flags.length > 0 && <p className="body-xs text-secondary">Items flagged “Please verify” can be saved as drafts. To publish them, mark each one checked in Review first.</p>}
      {p.err && <Alert title="Can’t save yet">{p.err}</Alert>}

      <div className={s.summaryBox}>
        <span className="label-md text-primary">When you choose Save selected materials:</span>
        <ul className="body-sm text-primary">
          {ks.map((k) => (
            <li key={k}>
              {makeLabel(k)} ({p.drafts[k]!.items.length}){extra(k, p.tplName, p.voice)} · {destText(k, p.dest[k] ?? 'draft')}
            </li>
          ))}
        </ul>
        <span className="body-xs text-tertiary">Everything is labelled “Created with KAI, reviewed by you”. You can unpublish any time.</span>
      </div>
      <SlideViewer open={viewer} onClose={() => setViewer(false)} slides={p.drafts.slides?.items ?? []} tpl={p.templates.find((x) => x.id === p.tpl) ?? p.templates[0]} code={p.code} />
    </div>
  );
}

/** Success: says where each material landed. */
export function PrepSuccess(p: {
  courseId: string;
  code: string;
  drafts: Drafts;
  dest: Partial<Record<MakeId, Dest>>;
  label: string;
  tplName: string;
  voice: Voice;
  recTo: string;
  onAnother: () => void;
}) {
  const ks = ORDER.filter((k) => p.drafts[k] && (p.dest[k] ?? 'draft') !== 'skip');
  const skipped = ORDER.filter((k) => p.drafts[k] && p.dest[k] === 'skip');
  const pubs = ks.filter((k) => p.dest[k] === 'pub').length;
  return (
    <section className={s.success} aria-labelledby="prep-done">
      <span className={s.successIcon} aria-hidden="true">
        <Icon name="check" size={24} />
      </span>
      <h2 id="prep-done" className="heading-lg text-primary">
        Saved {ks.length} material{ks.length === 1 ? '' : 's'} for {p.label}
      </h2>
      <p className="body-sm text-secondary">
        {pubs ? `${pubs} published to ${p.code} students, the rest saved as drafts.` : 'All saved as drafts. Students can’t see them until you publish.'} Each one is labelled “Created with KAI, reviewed by you”.
      </p>
      <ul className={s.landed}>
        {ks.map((k) => {
          const d = p.dest[k] === 'pub' ? 'pub' : 'draft';
          return (
            <li key={k}>
              <span className={s.makeIcon} aria-hidden="true">
                <Icon name={MAKE_OPTIONS.find((o) => o.id === k)!.icon} size={16} />
              </span>
              <span className={s.grow}>
                <span className="label-md text-primary">
                  {makeLabel(k)} <span className="body-xs text-tertiary">({p.drafts[k]!.items.length}{extra(k, p.tplName, p.voice)})</span>
                </span>
                <span className="body-xs text-secondary">{landing(k, d, p.code, p.label)}</span>
              </span>
              {k === 'practice' ? <Badge tone="ai">Draft quiz</Badge> : d === 'pub' ? <Badge tone="success">Published</Badge> : <Badge tone="ai">Draft</Badge>}
            </li>
          );
        })}
      </ul>
      {skipped.length > 0 && <p className="body-xs text-tertiary">Not saved: {skipped.map(makeLabel).join(', ')}.</p>}
      <div className={s.successActions}>
        <Button variant="primary" to={`/courses/${p.courseId}/lesson-planning`}>
          Back to sessions
        </Button>
        <Button icon="sparkles" onClick={p.onAnother}>
          Prepare another session
        </Button>
        <Button icon="upload" to={p.recTo}>
          Upload a session recording
        </Button>
      </div>
    </section>
  );
}
