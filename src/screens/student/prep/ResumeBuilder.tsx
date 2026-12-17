import { useCallback, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Card } from '@/components/composites';
import { BackLink, PageHeader, Toast } from '@/components/controls';
import { Badge } from '@/components/primitives';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { atsChecks, BUILDER_SECTIONS, builderSeed, resumeCards, resumeInsights, type BuilderData, type BuilderEntry, type BuilderSectionId } from '@/data/student/placementsPrep.sample';
import s from './prep.module.css';

type EntryKey = 'experience' | 'projects' | 'education' | 'achievements' | 'certifications';
const ENTRY_KEYS: EntryKey[] = ['experience', 'projects', 'education', 'achievements', 'certifications'];

/** Resume builder (Ken42 · Resume Builder): sections (reorder, hide) · form · live preview, ATS checks and KAI insights that apply in one click. Full page. */
export function ResumeBuilder() {
  const { resumeId = 'new' } = useParams();
  const [params, setParams] = useSearchParams();
  const previewOnly = params.get('preview') === '1';
  const card = resumeCards.find((r) => r.id === resumeId);
  const name = card ? card.name : 'New resume';
  usePageBreadcrumb(`Resume / ${name}`);

  const [data, setData] = useState<BuilderData>(builderSeed);
  const [order, setOrder] = useState<BuilderSectionId[]>(BUILDER_SECTIONS.map((x) => x.id));
  const [hidden, setHidden] = useState<Set<BuilderSectionId>>(new Set());
  const [applied, setApplied] = useState<Set<string>>(new Set());
  const [flash, setFlash] = useState<BuilderSectionId | null>(null);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const { checks, score } = atsChecks(data);
  const label = (id: BuilderSectionId) => BUILDER_SECTIONS.find((x) => x.id === id)!.label;
  const shown = order.filter((id) => !hidden.has(id));

  const move = (i: number, d: -1 | 1) =>
    setOrder((o) => {
      const n = [...o];
      [n[i], n[i + d]] = [n[i + d], n[i]];
      return n;
    });
  const toggleHide = (id: BuilderSectionId) =>
    setHidden((h) => {
      const n = new Set(h);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  const go = (id: BuilderSectionId) => {
    document.getElementById(`rb-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setFlash(id);
    window.setTimeout(() => setFlash(null), 1200);
  };
  const setEntry = (key: EntryKey, id: string, patch: Partial<BuilderEntry>) => setData((d) => ({ ...d, [key]: d[key].map((e) => (e.id === id ? { ...e, ...patch } : e)) }));
  const addEntry = (key: EntryKey) => setData((d) => ({ ...d, [key]: [...d[key], { id: `${key}-${Date.now()}`, title: '', org: '', from: '', to: '', bullets: '' }] }));
  const removeEntry = (key: EntryKey, id: string) => {
    const prev = data;
    setData((d) => ({ ...d, [key]: d[key].filter((e) => e.id !== id) }));
    setToast({ msg: 'Entry removed', undo: () => setData(prev) });
  };
  const applyInsight = (id: string) => {
    const ins = resumeInsights.find((x) => x.id === id)!;
    const prev = data;
    setData((d) => ins.apply(d));
    setApplied((a) => new Set(a).add(id));
    go(ins.section);
    setToast({
      msg: 'KAI updated your resume',
      undo: () => {
        setData(prev);
        setApplied((a) => {
          const n = new Set(a);
          n.delete(id);
          return n;
        });
      },
    });
  };
  const open = resumeInsights.filter((x) => !applied.has(x.id));

  const preview = (
    <Card className={s.preview} aria-label="Live preview">
      <div className={s.sectionHead}>
        <h2>Live preview</h2>
        <Badge tone="neutral">One page</Badge>
      </div>
      <div className={s.paper}>
        <h3>{data.name}</h3>
        <p className={s.paperTag}>{data.tagline}</p>
        <p className={s.paperContact}>{[data.email, data.phone, data.linkedin, data.github, data.location].filter(Boolean).join(' · ')}</p>
        {shown.map((id) => (
          <div key={id} className={s.paperSec}>
            <h4>{label(id)}</h4>
            {id === 'summary' && <p>{data.summary}</p>}
            {id === 'skills' &&
              data.skills.map((g) => (
                <p key={g.id}>
                  <b>{g.group}:</b> {g.items}
                </p>
              ))}
            {(ENTRY_KEYS as string[]).includes(id) &&
              data[id as EntryKey]
                .filter((e) => e.title)
                .map((e) => (
                  <div key={e.id}>
                    <div className={s.paperRow}>
                      <span>
                        {e.title}
                        {e.org && ` — ${e.org}`}
                      </span>
                      <span>{[e.from, e.to].filter(Boolean).join(' – ')}</span>
                    </div>
                    {e.bullets && (
                      <ul>
                        {e.bullets
                          .split('\n')
                          .filter(Boolean)
                          .map((b, i) => (
                            <li key={i}>{b}</li>
                          ))}
                      </ul>
                    )}
                  </div>
                ))}
          </div>
        ))}
      </div>
    </Card>
  );

  if (previewOnly)
    return (
      <div className={s.page}>
        <BackLink to="/student/resume">Your resumes</BackLink>
        <PageHeader
          title={name}
          kaiLine={false}
          actions={
            <>
              <Button icon="download" onClick={() => window.print()}>
                Save PDF
              </Button>
              <Button variant="primary" icon="edit" onClick={() => setParams({})}>
                Edit
              </Button>
            </>
          }
        />
        <div style={{ maxWidth: 720 }}>{preview}</div>
      </div>
    );

  const entryEditor = (key: EntryKey) => (
    <div className={s.form}>
      {data[key].map((e) => (
        <div key={e.id} className={s.entry}>
          <div className={s.formGrid}>
            <label className={s.field} style={{ gridColumn: '1 / -1' }}>
              <span>Title or role</span>
              <input className={s.control} value={e.title} onChange={(ev) => setEntry(key, e.id, { title: ev.target.value })} />
            </label>
            <label className={s.field} style={{ gridColumn: '1 / -1' }}>
              <span>Organisation</span>
              <input className={s.control} value={e.org} onChange={(ev) => setEntry(key, e.id, { org: ev.target.value })} />
            </label>
            <label className={s.field}>
              <span>From</span>
              <input className={s.control} value={e.from} placeholder="Jun 2025" onChange={(ev) => setEntry(key, e.id, { from: ev.target.value })} />
            </label>
            <label className={s.field}>
              <span>To</span>
              <input className={s.control} value={e.to} placeholder="Present" onChange={(ev) => setEntry(key, e.id, { to: ev.target.value })} />
            </label>
          </div>
          <label className={s.field}>
            <span>Bullets, one per line, lead with the result</span>
            <textarea className={s.control} value={e.bullets} onChange={(ev) => setEntry(key, e.id, { bullets: ev.target.value })} />
          </label>
          <div>
            <Button size="sm" icon="delete" onClick={() => removeEntry(key, e.id)}>
              Remove
            </Button>
          </div>
        </div>
      ))}
      <div>
        <Button size="sm" icon="plus" onClick={() => addEntry(key)}>
          Add entry
        </Button>
      </div>
    </div>
  );

  return (
    <div className={s.page}>
      <BackLink to="/student/resume">Your resumes</BackLink>
      <PageHeader
        title="Resume builder"
        subtitle={`${name} · ${card?.status === 'review' ? 'in review' : 'saved'} · ATS ${score}`}
        kaiLine={false}
        actions={
          <>
            <Button icon="file" onClick={() => setToast({ msg: 'Saved as a new version' })}>
              Save version
            </Button>
            {card?.status !== 'review' && (
              <Button variant="primary" icon="send" onClick={() => setToast({ msg: 'Sent to the placement office for review' })}>
                Submit for review
              </Button>
            )}
          </>
        }
      />

      <div className={s.builder}>
        {/* Left: layout and ATS */}
        <div className={s.sticky}>
          <Card aria-labelledby="rb-layout">
            <div className={s.sectionHead}>
              <h2 id="rb-layout">Layout</h2>
              <InfoTip label="About layout">Use the arrows to reorder sections and the eye to hide one from the resume.</InfoTip>
            </div>
            <ul className={s.secList}>
              {order.map((id, i) => (
                <li key={id} className={`${s.secItem} ${hidden.has(id) ? s.secHidden : ''}`}>
                  <button type="button" onClick={() => go(id)}>
                    {label(id)}
                  </button>
                  <button type="button" className={s.mini} aria-label={`Move ${label(id)} up`} disabled={i === 0} onClick={() => move(i, -1)}>
                    <Icon name="arrow-up" size={14} />
                  </button>
                  <button type="button" className={`${s.mini} ${s.down}`} aria-label={`Move ${label(id)} down`} disabled={i === order.length - 1} onClick={() => move(i, 1)}>
                    <Icon name="arrow-up" size={14} />
                  </button>
                  <button type="button" className={s.mini} aria-pressed={hidden.has(id)} aria-label={`${hidden.has(id) ? 'Show' : 'Hide'} ${label(id)}`} onClick={() => toggleHide(id)}>
                    <Icon name={hidden.has(id) ? 'lock' : 'eye'} size={14} />
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          <Card aria-labelledby="rb-ats">
            <div className={s.atsHead}>
              <span className={s.ring} style={{ background: `conic-gradient(var(--status-success) ${score}%, var(--neutral-100) 0)` }}>
                <span style={{ display: 'grid', placeItems: 'center', width: 42, height: 42, borderRadius: '50%', background: 'var(--bg-surface)' }}>{score}</span>
              </span>
              <div className={s.sectionHead}>
                <h2 id="rb-ats">ATS score</h2>
                <InfoTip label="About the ATS score">How well an applicant tracking system can read this resume. Checks update as you type.</InfoTip>
              </div>
            </div>
            <ul className={s.checks}>
              {checks.map((c) => (
                <li key={c.label}>
                  <Icon name={c.ok ? 'check' : 'alert'} size={16} className={c.ok ? s.ok : s.warn} />
                  {c.label}
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* Middle: the form */}
        <div className={s.stack}>
          <Card aria-labelledby="rb-contact">
            <div className={s.sectionHead}>
              <h2 id="rb-contact">Contact and header</h2>
            </div>
            <div className={s.formGrid}>
              {(
                [
                  ['name', 'Name'],
                  ['tagline', 'Tagline'],
                  ['email', 'Email'],
                  ['phone', 'Phone'],
                  ['linkedin', 'LinkedIn'],
                  ['github', 'GitHub or portfolio'],
                ] as const
              ).map(([k, l]) => (
                <label key={k} className={s.field} style={k === 'tagline' ? { gridColumn: '1 / -1' } : undefined}>
                  <span>{l}</span>
                  <input className={s.control} value={data[k]} onChange={(e) => setData((d) => ({ ...d, [k]: e.target.value }))} />
                </label>
              ))}
            </div>
          </Card>
          {order.map((id) => (
            <Card key={id} aria-labelledby={`rb-h-${id}`} className={flash === id ? s.flash : undefined}>
              <div id={`rb-${id}`} className={s.sectionHead} style={{ scrollMarginTop: 'calc(var(--layout-topbar-height) + 16px)' }}>
                <h2 id={`rb-h-${id}`}>{label(id)}</h2>
                {hidden.has(id) && <Badge tone="neutral">Hidden</Badge>}
              </div>
              {id === 'summary' && (
                <label className={s.field}>
                  <span>{data.summary.length} characters · aim for 200–320</span>
                  <textarea className={s.control} value={data.summary} onChange={(e) => setData((d) => ({ ...d, summary: e.target.value }))} />
                </label>
              )}
              {id === 'skills' && (
                <div className={s.form}>
                  {data.skills.map((g) => (
                    <div key={g.id} className={s.formGrid} style={{ gridTemplateColumns: '160px 1fr' }}>
                      <input
                        className={s.control}
                        aria-label="Skill group"
                        value={g.group}
                        onChange={(e) => setData((d) => ({ ...d, skills: d.skills.map((x) => (x.id === g.id ? { ...x, group: e.target.value } : x)) }))}
                      />
                      <input
                        className={s.control}
                        aria-label={`${g.group} skills`}
                        value={g.items}
                        onChange={(e) => setData((d) => ({ ...d, skills: d.skills.map((x) => (x.id === g.id ? { ...x, items: e.target.value } : x)) }))}
                      />
                    </div>
                  ))}
                  <div>
                    <Button size="sm" icon="plus" onClick={() => setData((d) => ({ ...d, skills: [...d.skills, { id: `s${Date.now()}`, group: '', items: '' }] }))}>
                      Add group
                    </Button>
                  </div>
                </div>
              )}
              {(ENTRY_KEYS as string[]).includes(id) && entryEditor(id as EntryKey)}
            </Card>
          ))}
        </div>

        {/* Right: KAI insights and the live preview */}
        <div className={s.stack}>
          {open.length > 0 && (
            <Card aria-labelledby="rb-kai">
              <div className={s.sectionHead}>
                <Icon name="sparkles" size={16} className="text-ai" />
                <h2 id="rb-kai">KAI suggestions · {open.length}</h2>
                <InfoTip label="Where these come from">KAI only uses your verified records: internship logs, project records and your Placements profile. Nothing is invented.</InfoTip>
              </div>
              <div>
                {open.map((x) => (
                  <div key={x.id} className={s.insight}>
                    <p className={s.insightTitle}>
                      {x.title} <InfoTip label="Why">{x.why}</InfoTip>
                    </p>
                    <div className={s.formActions}>
                      <Button size="sm" icon="sparkles" onClick={() => applyInsight(x.id)}>
                        Apply
                      </Button>
                      <Button size="sm" icon={null} onClick={() => go(x.section)}>
                        Show me
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
          {preview}
        </div>
      </div>
      {toast && <Toast tone="success" message={toast.msg} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}
