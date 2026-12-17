import { useCallback, useRef, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Card, StatStrip } from '@/components/composites';
import { EmptyState, PageHeader, Tabs, Toast } from '@/components/controls';
import { Badge, IconButton } from '@/components/primitives';
import { portfolioSeed, RESUME_STATUS, resumeCards, skillsSeed, type PortfolioItem } from '@/data/student/placementsPrep.sample';
import s from './prep.module.css';

type T = 'active' | 'archived';

/** Your Resumes (Ken42 · Placements › Resume): versions with review status and ATS score, skills, portfolio. Records open as full pages. */
export function ResumeList() {
  const [tab, setTab] = useState<T>('active');
  const [skills, setSkills] = useState(skillsSeed);
  const [skill, setSkill] = useState('');
  const [portfolio, setPortfolio] = useState<PortfolioItem[]>(portfolioSeed);
  const [adding, setAdding] = useState<null | 'link' | 'cert'>(null);
  const [draft, setDraft] = useState({ title: '', meta: '' });
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const fileRef = useRef<HTMLInputElement>(null);

  const active = resumeCards.filter((r) => !r.archived);
  const archived = resumeCards.filter((r) => r.archived);
  const rows = tab === 'active' ? active : archived;
  const current = active.find((r) => r.current)!;

  const addSkill = () => {
    const v = skill.trim();
    if (!v || skills.some((x) => x.toLowerCase() === v.toLowerCase())) return;
    setSkills((l) => [...l, v]);
    setSkill('');
  };
  const removeSkill = (x: string) => {
    const prev = skills;
    setSkills((l) => l.filter((y) => y !== x));
    setToast({ msg: `${x} removed`, undo: () => setSkills(prev) });
  };
  const savePortfolio = () => {
    if (!adding || !draft.title.trim()) return;
    setPortfolio((l) => [...l, { id: `p${l.length + 1}`, kind: adding, title: draft.title.trim(), meta: draft.meta.trim() || (adding === 'link' ? 'Link' : 'Certificate'), status: 'Pending review' }]);
    setAdding(null);
    setDraft({ title: '', meta: '' });
    setToast({ msg: 'Sent to the placement office for review' });
  };
  const removePortfolio = (p: PortfolioItem) => {
    const prev = portfolio;
    setPortfolio((l) => l.filter((x) => x.id !== p.id));
    setToast({ msg: `${p.title} removed`, undo: () => setPortfolio(prev) });
  };

  return (
    <div className={s.page}>
      <PageHeader
        title="Your resumes"
        subtitle="Build a resume here or upload one. The placement office reviews each version before you can use it in applications."
        kaiLine={false}
        actions={
          <>
            <Button icon="upload" onClick={() => fileRef.current?.click()}>
              Upload
            </Button>
            <Button variant="primary" icon="plus" to="/student/resume/new">
              Create new resume
            </Button>
          </>
        }
      />
      <input ref={fileRef} type="file" accept=".pdf,.doc,.docx" hidden onChange={(e) => (e.target.files?.[0] && setToast({ msg: `${e.target.files[0].name} uploaded as a new version` }), (e.target.value = ''))} />

      <StatStrip
        label="Resume summary"
        variant="compact"
        stats={[
          { label: 'Current resume', value: 'v4', meta: current.name },
          { label: 'Review status', value: RESUME_STATUS[current.status].label, meta: 'Sent 1 h ago' },
          { label: 'Approved versions', value: active.filter((r) => r.status === 'approved').length },
          { label: 'Open feedback', value: 0 },
        ]}
      />

      <Tabs<T>
        label="Resumes"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'active', label: 'Active resumes', count: active.length },
          { id: 'archived', label: 'Archived', count: archived.length },
        ]}
      />
      {rows.length === 0 ? (
        <EmptyState icon="file" title="No archived resumes" />
      ) : (
        <div className={s.grid4}>
          {rows.map((r) => (
            <article key={r.id} className={`${s.tile} ${r.current ? s.tileOn : ''}`} aria-label={`${r.name}, ${RESUME_STATUS[r.status].label}`}>
              <div className={s.tileHead}>
                <Badge tone={RESUME_STATUS[r.status].tone}>{RESUME_STATUS[r.status].label}</Badge>
                {r.current && <Badge tone="ai">Current</Badge>}
                <Badge tone="neutral">ATS {r.ats}</Badge>
              </div>
              <h3 className={s.title}>{r.name}</h3>
              <p className={s.meta} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                {r.updated}
                {r.feedback && (
                  <InfoTip label="Placement office feedback" size={14}>
                    {r.feedback}
                  </InfoTip>
                )}
              </p>
              <div className={s.tileFoot}>
                <Button size="sm" icon="edit" to={`/student/resume/${r.id}`}>
                  Edit
                </Button>
                <Button size="sm" icon="eye" to={`/student/resume/${r.id}?preview=1`}>
                  Preview
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className={s.grid2}>
        <Card aria-labelledby="rs-skills">
          <div className={s.sectionHead}>
            <h2 id="rs-skills">Skills</h2>
            <InfoTip label="About skills">Skills here feed every resume and job match. Keep them to tools you can talk about in an interview.</InfoTip>
          </div>
          <div className={s.chips}>
            {skills.map((x) => (
              <span key={x} className={s.chip}>
                {x}
                <button type="button" className={s.chipX} aria-label={`Remove ${x}`} onClick={() => removeSkill(x)}>
                  <Icon name="close" size={14} />
                </button>
              </span>
            ))}
          </div>
          <form
            className={s.addRow}
            onSubmit={(e) => {
              e.preventDefault();
              addSkill();
            }}
          >
            <input className={s.control} value={skill} onChange={(e) => setSkill(e.target.value)} placeholder="e.g. Kubernetes, Figma" aria-label="Add a skill" />
            <Button type="submit" disabled={!skill.trim()}>
              Add
            </Button>
          </form>
        </Card>

        <Card aria-labelledby="rs-port">
          <div className={s.sectionHead}>
            <h2 id="rs-port">Portfolio and certifications</h2>
            <div className={s.rowActions}>
              <Button size="sm" icon="link" onClick={() => setAdding('link')}>
                Add link
              </Button>
              <Button size="sm" icon="star" onClick={() => setAdding('cert')}>
                Add certification
              </Button>
            </div>
          </div>
          {adding && (
            <form
              className={`${s.form} ${s.entry}`}
              onSubmit={(e) => {
                e.preventDefault();
                savePortfolio();
              }}
            >
              <div className={s.formGrid}>
                <label className={s.field}>
                  <span>{adding === 'link' ? 'Name' : 'Certification'}</span>
                  <input
                    className={s.control}
                    autoFocus
                    value={draft.title}
                    onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                    placeholder={adding === 'link' ? 'Portfolio site' : 'AWS Developer Associate'}
                  />
                </label>
                <label className={s.field}>
                  <span>{adding === 'link' ? 'Link' : 'Issued by · year'}</span>
                  <input className={s.control} value={draft.meta} onChange={(e) => setDraft({ ...draft, meta: e.target.value })} placeholder={adding === 'link' ? 'https://' : 'Amazon · 2026'} />
                </label>
              </div>
              <div className={s.formActions}>
                <Button type="submit" variant="primary" disabled={!draft.title.trim()}>
                  Send for review
                </Button>
                <Button onClick={() => setAdding(null)}>Cancel</Button>
              </div>
            </form>
          )}
          <ul className={s.rows}>
            {portfolio.map((p) => (
              <li key={p.id} className={s.row}>
                <span className={s.tileIcon} aria-hidden="true">
                  <Icon name={p.kind === 'link' ? 'link' : 'star'} size={16} />
                </span>
                <span className={s.rowText}>
                  <span>{p.title}</span>
                  <span>{p.meta}</span>
                </span>
                <Badge tone={p.status === 'Approved' ? 'success' : 'neutral'}>{p.status}</Badge>
                <span className={s.rowActions}>
                  <IconButton icon="delete" iconSize={16} aria-label={`Remove ${p.title}`} onClick={() => removePortfolio(p)} />
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      {toast && <Toast tone="success" message={toast.msg} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo?.(), setToast(null)) } : undefined} />}
    </div>
  );
}
