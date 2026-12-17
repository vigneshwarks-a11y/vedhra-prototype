import { useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Alert, KaiNote } from '@/components/composites';
import { Chip, Dialog, Input, SelectField, Tabs, TextArea } from '@/components/controls';
import t from '@/components/table.module.css';
import {
  ACCESS_CHECKS,
  LANGUAGES,
  MAKE_OPTIONS,
  REGEN_CHIPS,
  SCENE_CHIPS,
  SPEEDS,
  VOICES,
  buildCues,
  buildDraft,
  checkpoints,
  itemId,
  makeLabel,
  type Cue,
  type DraftItem,
  type MakeId,
  type PrepCourse,
  type PrepTarget,
  type PrepTemplate,
  type Voice,
} from '@/data/kaiResource.sample';
import s from './createResource.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

export type Drafts = Partial<Record<MakeId, { v: number; items: DraftItem[] }>>;
export const flagsOf = (d: Drafts) =>
  (Object.keys(d) as MakeId[]).flatMap((k) => d[k]!.items.map((x, i) => ({ k, i, x })).filter(({ x }) => x.verify && !x.verified));
const ORDER = MAKE_OPTIONS.map((o) => o.id);

type Props = {
  c: PrepCourse;
  code: string;
  target: PrepTarget;
  drafts: Drafts;
  setDrafts: (f: (d: Drafts) => Drafts) => void;
  tab: MakeId;
  setTab: (k: MakeId) => void;
  loaded: boolean;
  templates: PrepTemplate[];
  tpl: string;
  setTpl: (id: string) => void;
  voice: Voice;
  setVoice: (v: Voice) => void;
  capOk: boolean;
  setCapOk: (v: boolean) => void;
  accOk: boolean;
  setAccOk: (v: boolean) => void;
  cpSaved: boolean;
  setCpSaved: (v: boolean) => void;
  toast: (m: string) => void;
};

type DialogId = 'acc' | 'slides' | 'captions' | 'video' | 'cp' | null;

/** Step 2 · Generate & review: one tab per material, every item editable, regenerate with instructions, verify flags. */
export function PrepReview(p: Props) {
  const ks = ORDER.filter((k) => p.drafts[k]);
  const k = p.drafts[p.tab] ? p.tab : ks[0];
  const d = p.drafts[k]!;
  const items = d.items;
  const flags = flagsOf(p.drafts);
  const opt = MAKE_OPTIONS.find((o) => o.id === k)!;
  const [regen, setRegen] = useState<{ k: MakeId; scene?: number } | null>(null);
  const [dialog, setDialog] = useState<DialogId>(null);
  const [cues, setCues] = useState<Cue[]>([]);
  const tplObj = p.templates.find((x) => x.id === p.tpl) ?? p.templates[0];

  const update = (key: MakeId, fn: (items: DraftItem[]) => DraftItem[]) => p.setDrafts((all) => ({ ...all, [key]: { ...all[key]!, items: fn(all[key]!.items) } }));
  const edit = (i: number, f: 'h' | 'p', v: string) => update(k, (xs) => xs.map((x, j) => (j === i ? { ...x, [f]: v, edited: true } : x)));
  const remove = (i: number) => {
    const name = items[i].h;
    update(k, (xs) => xs.filter((_, j) => j !== i));
    p.toast(`Removed “${name.length > 40 ? `${name.slice(0, 40)}…` : name}”`);
  };
  const add = () => {
    const n = items.length + 1;
    const h = k === 'slides' ? `Slide ${n}` : k === 'video' ? `Scene ${n} · New scene` : k === 'examples' ? `Example ${n}` : 'New section';
    update(k, (xs) => [...xs, { id: itemId(), h, p: '', edited: true }]);
  };
  const verify = (key: MakeId, i: number) => {
    update(key, (xs) => xs.map((x, j) => (j === i ? { ...x, verified: true } : x)));
    p.toast('Marked as checked');
  };

  const runRegen = (instr: string) => {
    if (!regen) return;
    const key = regen.k;
    const how = instr.trim() || 'Improve the draft';
    if (regen.scene !== undefined) {
      const i = regen.scene;
      update(key, (xs) =>
        xs.map((x, j) => {
          if (j !== i) return x;
          let body = x.p;
          if (/short/i.test(how)) body = `${body.split('. ')[0]}. Captions on.`;
          if (/example/i.test(how)) body = body.replace(/ Captions on\.$/, '') + ` On screen: a worked example about ${p.target.example}. Captions on.`;
          if (/simpl/i.test(how)) body = body.replace('Narration: ', 'Narration (simpler words): ');
          if (/slow/i.test(how)) body = body.replace(/ Captions on\.$/, '') + ' Read at 0.9×. Captions on.';
          return { ...x, p: `${body}\n[Please verify] Scene rewritten by KAI: “${how}”.`, verify: true, verified: false, edited: false };
        }),
      );
      p.setCapOk(false);
      p.toast(`KAI regenerated scene ${i + 1}: “${how}”`);
      setRegen(null);
      return;
    }
    p.setDrafts((all) => {
      const cur = all[key]!;
      const v = cur.v + 1;
      const fresh = buildDraft(key, p.target, p.c, v);
      const out: DraftItem[] = fresh.map((x, i) => (cur.items[i]?.edited ? cur.items[i] : x));
      cur.items.slice(fresh.length).forEach((x) => x.edited && out.push(x));
      if (key !== 'practice') {
        if (/example/i.test(how)) out.push({ id: itemId(), h: 'Worked example (new)', p: `Example: ${p.target.example}. Walk through it step by step, then name the idea it shows.\n[Please verify] New content from your instruction.`, verify: true });
        if (/short/i.test(how) && out.length > 4) out.splice(4);
        const idx = out.findIndex((x, i) => i > 0 && !x.edited && !x.verify);
        if (idx >= 0) out[idx] = { ...out[idx], p: `${out[idx].p}\n[Please verify] Rewritten by KAI from your instruction “${how}”.`, verify: true };
      }
      return { ...all, [key]: { v, items: out } };
    });
    if (key === 'video') p.setCapOk(false);
    p.toast(`KAI regenerated the ${makeLabel(key).toLowerCase()}: “${how}”. Your edits are kept.`);
    setRegen(null);
  };

  const openCaptions = () => {
    setCues(buildCues(p.drafts.video?.items ?? [], p.voice.lang));
    setDialog('captions');
  };

  return (
    <div className={s.review}>
      <KaiNote source={`From ${p.target.n ? `the S${p.target.n} session plan` : 'the unit session plans'}, your unit files and the ${p.code} question bank · sample output`}>
        {p.loaded ? 'Your saved drafts for this session are loaded. ' : ''}KAI drafted these for “{p.target.topic}”. Edit anything before saving. Items marked “Please verify” go beyond your sources.
      </KaiNote>

      <Tabs label="Drafted materials" items={ks.map((x) => ({ id: x, label: makeLabel(x), count: p.drafts[x]!.items.length }))} value={k} onChange={p.setTab} />

      <div className={s.toolbar}>
        {k === 'notes' && (
          <>
            <Button size="sm" icon="download" onClick={() => p.toast('Printable notes saved as PDF (sample file)')}>
              Printable notes (PDF)
            </Button>
            <Button size="sm" icon="eye" onClick={() => setDialog('acc')}>
              Accessible version
            </Button>
            {p.accOk ? <Badge tone="success">Accessible version saved</Badge> : <Badge tone="warning">Needed to publish</Badge>}
          </>
        )}
        {k === 'slides' && (
          <>
            <label className={s.inline}>
              <span className="label-sm text-secondary">Template</span>
              <SelectField size="sm" label="Slide template" value={p.tpl} onChange={p.setTpl} options={p.templates.map((x) => ({ value: x.id, label: x.label }))} />
            </label>
            <Button size="sm" icon="download" onClick={() => p.toast(`Slides exported as PowerPoint in the ${tplObj.label} (sample file)`)}>
              Download PPTX
            </Button>
            <Button size="sm" icon="play" onClick={() => setDialog('slides')}>
              Preview slides
            </Button>
          </>
        )}
        {k === 'practice' && (
          <Button size="sm" icon="quiz" to="/question-bank">
            Edit in the question bank
          </Button>
        )}
        <span className={s.grow} />
        <Button size="sm" variant="ai" onClick={() => setRegen({ k })}>
          Regenerate
        </Button>
      </div>

      {flags.length > 0 && (
        <Alert tone="warning" title={`${flags.length} statement${flags.length > 1 ? 's' : ''} to verify (${flags.map((f) => `${makeLabel(f.k)} ${f.i + 1}`).join(', ')})`}>
          Publishing is blocked until each is checked. Open the item, check it against your sources, then choose “Please verify · mark checked”.
          <span className={s.flagLinks}>
            {flags
              .filter((f) => f.k !== k)
              .map((f) => (
                <button key={`${f.k}${f.i}`} type="button" className="label-sm text-link" onClick={() => p.setTab(f.k)}>
                  Go to {makeLabel(f.k)} {f.i + 1}
                </button>
              ))}
          </span>
        </Alert>
      )}

      {k === 'video' && (
        <div className={s.voiceBox}>
          <div className={s.voiceRow}>
            <label className={s.fieldCol}>
              <span className="label-sm text-secondary">Voice</span>
              <SelectField label="Voice" value={p.voice.v} onChange={(v) => p.setVoice({ ...p.voice, v })} options={VOICES.map((x) => ({ value: x, label: x }))} />
            </label>
            <label className={s.fieldCol}>
              <span className="label-sm text-secondary">Language</span>
              <SelectField label="Language" value={p.voice.lang} onChange={(lang) => p.setVoice({ ...p.voice, lang })} options={LANGUAGES.map((x) => ({ value: x, label: x }))} />
            </label>
            <label className={s.fieldCol}>
              <span className="label-sm text-secondary">Speed</span>
              <SelectField label="Speed" value={p.voice.spd} onChange={(spd) => p.setVoice({ ...p.voice, spd })} options={SPEEDS.map((x) => ({ value: x, label: x }))} />
            </label>
            <Button size="sm" icon="play" onClick={() => p.toast(p.voice.v === 'My own voice' ? 'Record a 1-minute sample of your voice first (Record my voice on any scene)' : `Playing a sample of ${p.voice.v} (${p.voice.lang}, ${p.voice.spd})`)}>
              Preview voice
            </Button>
          </div>
          <div className={s.voiceRow}>
            <Button size="sm" icon="file" onClick={openCaptions}>
              Captions
            </Button>
            {p.capOk ? <Badge tone="success">Captions approved</Badge> : <Badge tone="warning">Captions needed to publish</Badge>}
            <Button size="sm" icon="play" onClick={() => setDialog('video')}>
              Preview rendered video
            </Button>
            <Button size="sm" icon="target" onClick={() => setDialog('cp')}>
              Interactive checkpoints
            </Button>
            {p.cpSaved && <Badge tone="success">3 checkpoints saved</Badge>}
          </div>
          <p className="body-xs text-tertiary">
            Have your own material? Upload a clip, image or audio for any scene below. <Badge tone="neutral">Sample output</Badge> KAI renders the narrated video with captions after you approve the storyboard.
          </p>
        </div>
      )}

      {k === 'practice' && <p className="body-xs text-secondary">These questions come from the approved question bank, so they’re read-only here. Remove any you don’t want in this practice set.</p>}

      <ol className={s.items}>
        {items.length === 0 && (
          <li className={cx('body-sm text-secondary', s.empty)}>
            {k === 'practice' ? 'No approved bank questions match this session’s outcomes. Add questions in the question bank first.' : `Nothing here yet. Add a ${opt.add} or regenerate.`}
          </li>
        )}
        {items.map((x, i) => {
          const flagged = x.verify && !x.verified;
          return (
            <li key={x.id} className={cx(s.item, flagged && s.itemFlag)}>
              <div className={s.itemHead}>
                {k === 'slides' && <Badge tone="neutral">Slide {i + 1}</Badge>}
                {k === 'video' && <Badge tone="neutral">Scene {i + 1}</Badge>}
                {k === 'practice' ? (
                  <p className={cx('label-md text-primary', s.grow)}>
                    {i + 1}. {x.h}
                  </p>
                ) : (
                  <Input aria-label={`${makeLabel(k)} ${i + 1} title`} value={x.h} onChange={(e) => edit(i, 'h', e.target.value)} className={s.titleInput} />
                )}
                {flagged && (
                  <button type="button" className={cx('label-sm', s.verifyBtn)} onClick={() => verify(k, i)} title="This statement isn’t in your sources">
                    <Icon name="alert" size={14} /> Please verify · mark checked
                  </button>
                )}
                {x.verify && x.verified && <Badge tone="success">Checked</Badge>}
                {x.edited && !x.verify && k !== 'practice' && <Badge tone="info">Edited by you</Badge>}
                <Button size="sm" icon="delete" onClick={() => remove(i)} aria-label={`Remove ${makeLabel(k)} ${i + 1}`}>
                  Remove
                </Button>
              </div>
              {k === 'video' && (
                <div className={s.sceneBar}>
                  <Button size="sm" variant="ai" onClick={() => setRegen({ k, scene: i })}>
                    Regenerate scene
                  </Button>
                  <Button
                    size="sm"
                    icon={x.own ? 'check' : 'mic'}
                    aria-pressed={!!x.own}
                    onClick={() => {
                      update(k, (xs) => xs.map((y, j) => (j === i ? { ...y, own: !y.own } : y)));
                      p.toast(x.own ? 'KAI voice is back for this scene' : 'Your narration replaces the KAI voice for this scene (sample recording)');
                    }}
                  >
                    {x.own ? 'Your voice' : 'Record my voice'}
                  </Button>
                  <Button
                    size="sm"
                    icon={x.clip ? 'check' : 'upload'}
                    onClick={() => {
                      update(k, (xs) => xs.map((y, j) => (j === i ? { ...y, clip: true } : y)));
                      p.toast('Clip attached to this scene. KAI re-renders only this scene');
                    }}
                  >
                    {x.clip ? 'Clip attached' : 'Upload clip, image or audio'}
                  </Button>
                </div>
              )}
              {k === 'practice' && x.q ? (
                <>
                  <ul className={cx('body-sm', s.options)}>
                    {x.q.o.map((o, j) => (
                      <li key={o} className={j === x.q!.a ? s.correct : undefined}>
                        {j === x.q!.a && <Icon name="check" size={14} label="Correct answer" />} {o}
                      </li>
                    ))}
                  </ul>
                  <p className="body-xs text-tertiary">
                    {x.q.co} · {x.q.bloom} · {x.q.diff} · approved in the question bank
                  </p>
                </>
              ) : (
                <TextArea aria-label={`${makeLabel(k)} ${i + 1} content`} value={x.p} rows={Math.min(6, Math.max(2, x.p.split('\n').length + 1))} onChange={(e) => edit(i, 'p', e.target.value)} />
              )}
            </li>
          );
        })}
      </ol>
      {k !== 'practice' && (
        <div>
          <Button size="sm" icon="plus" onClick={add}>
            Add {opt.add}
          </Button>
        </div>
      )}

      <RegenDialog open={!!regen} scene={regen?.scene} what={regen ? makeLabel(regen.k).toLowerCase() : ''} onClose={() => setRegen(null)} onRun={runRegen} />
      <AccessDialog
        open={dialog === 'acc'}
        onClose={() => setDialog(null)}
        onSave={() => {
          p.setAccOk(true);
          setDialog(null);
          p.toast('Accessible versions saved with the notes draft: tagged PDF and large print');
        }}
      />
      <SlideViewer open={dialog === 'slides'} onClose={() => setDialog(null)} slides={p.drafts.slides?.items ?? []} tpl={tplObj} code={p.code} />
      <CaptionsDialog
        open={dialog === 'captions'}
        lang={p.voice.lang}
        cues={cues}
        setCue={(i, v) => setCues((cs) => cs.map((cue, j) => (j === i ? { ...cue, text: v } : cue)))}
        onClose={() => setDialog(null)}
        onVtt={() => p.toast(`captions-${p.voice.lang.toLowerCase()}.vtt downloaded (${cues.length} cues)`)}
        onApprove={() => {
          p.setCapOk(true);
          setDialog(null);
          p.toast('Captions approved for the video');
        }}
      />
      <VideoPreview open={dialog === 'video'} onClose={() => setDialog(null)} scenes={p.drafts.video?.items ?? []} lang={p.voice.lang} code={p.code} />
      <CheckpointsDialog
        open={dialog === 'cp'}
        rows={checkpoints(p.target, p.c)}
        onClose={() => setDialog(null)}
        onSave={() => {
          p.setCpSaved(true);
          setDialog(null);
          p.toast('3 checkpoints saved: the interactive video is created with the video');
        }}
      />
    </div>
  );
}

/* ── Regenerate: tell KAI what to change ── */
function RegenDialog({ open, scene, what, onClose, onRun }: { open: boolean; scene?: number; what: string; onClose: () => void; onRun: (instr: string) => void }) {
  const [txt, setTxt] = useState('');
  useEffect(() => {
    if (open) setTxt('');
  }, [open]);
  const chips = scene !== undefined ? SCENE_CHIPS : REGEN_CHIPS;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={scene !== undefined ? `Regenerate scene ${scene + 1}` : `Regenerate the ${what}`}
      description="Tell KAI what to change. It keeps your edits where it can and flags anything new with “Please verify”."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon="sparkles" onClick={() => onRun(txt)}>
            Regenerate
          </Button>
        </>
      }
    >
      <div className={s.chips}>
        {chips.map((ch) => (
          <Chip key={ch} selected={txt === ch} onClick={() => setTxt(ch)}>
            {ch}
          </Chip>
        ))}
      </div>
      <label className={s.fieldCol}>
        <span className="label-md text-primary">Your instruction</span>
        <TextArea aria-label="Your instruction" rows={3} value={txt} onChange={(e) => setTxt(e.target.value)} placeholder="e.g. Explain the episodic buffer with a diagram-style walkthrough and fewer definitions" />
      </label>
    </Dialog>
  );
}

function AccessDialog({ open, onClose, onSave }: { open: boolean; onClose: () => void; onSave: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      width={560}
      title="Accessible version of the notes"
      description="KAI checks the notes against accessibility rules before they can be published. Sample check."
      footer={
        <>
          <Button onClick={onClose}>Close</Button>
          <Button variant="primary" icon="check" onClick={onSave}>
            Save tagged PDF and large-print version
          </Button>
        </>
      }
    >
      <div className={t.wrap}>
        <table className={t.table}>
          <thead>
            <tr>
              <th scope="col">Check</th>
              <th scope="col">Result</th>
            </tr>
          </thead>
          <tbody>
            {ACCESS_CHECKS.map((r) => (
              <tr key={r.check}>
                <td>{r.check}</td>
                <td>
                  <Badge tone={r.tone}>{r.result}</Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Dialog>
  );
}

/* ── Slide preview: big slide, thumbnails, prev / next; the flagged slide is marked ── */
export function SlideViewer({ open, onClose, slides, tpl, code }: { open: boolean; onClose: () => void; slides: DraftItem[]; tpl: PrepTemplate; code: string }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    if (open) setI(0);
  }, [open]);
  const n = slides.length;
  const cur = slides[Math.min(i, n - 1)];
  const st = tpl.style;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      width={760}
      title="Preview slides"
      description={`${tpl.label} · ${n} slides · draft`}
      footer={
        <>
          <Button icon="chevron-left" disabled={i === 0} onClick={() => setI(i - 1)}>
            Previous
          </Button>
          <span className="body-sm text-secondary tabular">
            Slide {Math.min(i + 1, n)} of {n}
          </span>
          <Button variant="primary" icon="chevron-right" disabled={i >= n - 1} onClick={() => setI(i + 1)}>
            Next
          </Button>
        </>
      }
    >
      {cur ? (
        <>
          <div className={s.bigSlide} style={{ background: st.bg, color: st.fg, fontFamily: st.font }} onKeyDown={(e) => (e.key === 'ArrowRight' ? setI(Math.min(n - 1, i + 1)) : e.key === 'ArrowLeft' && setI(Math.max(0, i - 1)))} tabIndex={0} aria-label={`Slide ${i + 1}: ${cur.h}`}>
            {cur.verify && !cur.verified && <span className={s.slideFlag}>Please verify</span>}
            <b>{cur.h}</b>
            <i style={{ background: st.ac }} />
            {cur.p
              .split('\n')
              .filter((l) => !l.startsWith('[Please verify]'))
              .map((l) => (
                <span key={l}>{l}</span>
              ))}
            <small>{code} · Created with KAI, reviewed by you</small>
          </div>
          <div className={s.thumbs} role="list" aria-label="All slides">
            {slides.map((x, j) => (
              <button key={x.id} type="button" role="listitem" className={cx(s.thumb, j === i && s.thumbOn, x.verify && !x.verified && s.thumbFlag)} style={{ background: st.bg, color: st.fg }} onClick={() => setI(j)} aria-label={`Slide ${j + 1}${x.verify && !x.verified ? ', please verify' : ''}`} aria-current={j === i}>
                <span>{j + 1}</span>
                <b>{x.h}</b>
              </button>
            ))}
          </div>
        </>
      ) : (
        <p className="body-sm text-secondary">There are no slides yet. Add a slide or regenerate.</p>
      )}
    </Dialog>
  );
}

function CaptionsDialog(p: { open: boolean; lang: string; cues: Cue[]; setCue: (i: number, v: string) => void; onClose: () => void; onVtt: () => void; onApprove: () => void }) {
  return (
    <Dialog
      open={p.open}
      onClose={p.onClose}
      width={720}
      title={`Captions · ${p.lang}`}
      description={`Captions are required before publishing. Generated from the narration; edit any line.${p.lang !== 'English' ? ` Sample ${p.lang} translation of the approved English narration. Technical terms stay in English, as taught in class; a language reviewer should check before publishing.` : ''}`}
      footer={
        <>
          <Button icon="download" onClick={p.onVtt} disabled={!p.cues.length}>
            Download .vtt
          </Button>
          <Button variant="primary" icon="check" onClick={p.onApprove} disabled={!p.cues.length}>
            Approve captions
          </Button>
        </>
      }
    >
      {p.cues.length ? (
        <div className={cx(t.wrap, s.scrollBox)}>
          <table className={t.table}>
            <thead>
              <tr>
                <th scope="col" style={{ width: 200 }}>
                  Time
                </th>
                <th scope="col">Caption</th>
              </tr>
            </thead>
            <tbody>
              {p.cues.map((c, i) => (
                <tr key={c.a}>
                  <td className="tabular body-xs">
                    {c.a} → {c.b}
                  </td>
                  <td>
                    <Input aria-label={`Caption ${i + 1}`} value={c.text} onChange={(e) => p.setCue(i, e.target.value)} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="body-sm text-secondary">Generate the video storyboard first.</p>
      )}
    </Dialog>
  );
}

/* ── Rendered video preview: storyboard slideshow with captions ── */
function VideoPreview({ open, onClose, scenes, lang, code }: { open: boolean; onClose: () => void; scenes: DraftItem[]; lang: Voice['lang']; code: string }) {
  const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(!reduce);
  const cues = useMemo(() => buildCues(scenes, lang), [scenes, lang]);
  useEffect(() => {
    if (open) {
      setI(0);
      setPlaying(!reduce);
    }
  }, [open, reduce]);
  useEffect(() => {
    if (!open || !playing || !scenes.length) return;
    const id = window.setInterval(() => setI((x) => (x + 1) % scenes.length), 2800);
    return () => window.clearInterval(id);
  }, [open, playing, scenes.length]);
  const sc = scenes[i % Math.max(1, scenes.length)];
  return (
    <Dialog
      open={open}
      onClose={onClose}
      width={760}
      title="Rendered video preview"
      description={`Stitched from the storyboard with ${lang} captions. The final MP4 is rendered by the video service after you approve. Sample output.`}
      footer={
        <>
          <Button icon="chevron-left" disabled={!scenes.length} onClick={() => (setPlaying(false), setI((x) => (x - 1 + scenes.length) % scenes.length))}>
            Previous scene
          </Button>
          <Button icon={playing ? null : 'play'} disabled={!scenes.length} onClick={() => setPlaying((v) => !v)}>
            {playing ? 'Pause' : 'Play'}
          </Button>
          <Button variant="primary" onClick={onClose}>
            Close
          </Button>
        </>
      }
    >
      {sc ? (
        <div className={s.player} aria-live="polite">
          <span className={cx('label-sm', s.playerTop)}>{code} · Created with KAI, reviewed by you</span>
          <span key={`t${i}`} className={cx('heading-lg', s.playerTitle)}>
            {sc.h.replace(/\s*\(.*\)$/, '')}
          </span>
          <span key={`c${i}`} className={cx('body-md', s.playerCap)}>
            {cues[i]?.text}
          </span>
          <span className={s.playerBar} aria-hidden="true">
            <span key={`b${i}`} className={cx(playing && s.playerBarRun)} style={{ width: playing ? undefined : `${((i + 1) / scenes.length) * 100}%` }} />
          </span>
          <span className={cx('label-sm tabular', s.playerCount)}>
            Scene {i + 1} of {scenes.length}
          </span>
        </div>
      ) : (
        <p className="body-sm text-secondary">Generate the video storyboard first.</p>
      )}
    </Dialog>
  );
}

function CheckpointsDialog({ open, rows, onClose, onSave }: { open: boolean; rows: { at: string; q: string; a: string }[]; onClose: () => void; onSave: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      width={720}
      title="Interactive video checkpoints"
      description="The video pauses at each checkpoint and asks a question. Answers count towards completion only, not marks. Questions come from the approved bank."
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon="check" onClick={onSave}>
            Save checkpoints
          </Button>
        </>
      }
    >
      <div className={t.wrap}>
        <table className={t.table}>
          <thead>
            <tr>
              <th scope="col" style={{ width: 64 }}>
                At
              </th>
              <th scope="col">Question</th>
              <th scope="col">Answer</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.at}>
                <td className="tabular">{r.at}</td>
                <td>{r.q}</td>
                <td>{r.a}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <label className={s.checkLine}>
        <input type="checkbox" checked disabled /> <span className="body-sm text-secondary">Publish as an interactive video (H5P) as well as the plain video</span>
      </label>
    </Dialog>
  );
}
