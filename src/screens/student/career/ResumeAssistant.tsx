import { useCallback, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Card, CardHeader, KaiNote } from '@/components/composites';
import { InlinePanel } from '@/components/InlinePanel';
import { KaiPromptBar, PageHeader, TextArea, Toast } from '@/components/controls';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { impactSuggestion, otherSuggestions, resumeSections, resumes } from '@/data/student/career.sample';
import s from './career.module.css';
import { ResumeTailor } from '@/screens/student/career/ResumeTailor';
import { useKaiParam } from '@/layout/kaiActions';

const LAUNCHER = { context: 'About your résumé', suggestions: ['What will a recruiter notice first?', 'Is anything missing for backend roles?'] as [string, string] };

type Impact = 'open' | 'used' | 'skipped' | 'editing';

/** S09.1 Résumé assistant (Figma 178:4429). KAI suggests from verified profile, projects and courses; the student decides. */
export function ResumeAssistant({ resumeId }: { resumeId: string }) {
  const resume = resumes.find((r) => r.id === resumeId) ?? resumes[0];
  usePageBreadcrumb(`Career Prep / Résumé · ${resume.title}`);
  useKaiLauncher(LAUNCHER);
  const { ask } = useKai();

  const [impact, setImpact] = useState<Impact>('open');
  const [custom, setCustom] = useState(impactSuggestion.after);
  const [bullet, setBullet] = useState(impactSuggestion.before);
  const [applied, setApplied] = useState<Record<string, boolean>>({});
  const [dirty, setDirty] = useState(false);
  const [preview, setPreview] = useState(false);
  const [tailorFor, setTailorFor] = useState<string | null>(null);
  useKaiParam('tailor', () => setTailorFor('any'));

  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  const applyImpact = (text: string) => {
    const prev = bullet;
    setBullet(text);
    setImpact('used');
    setDirty(true);
    setToast({
      msg: 'Suggestion added to your draft',
      undo: () => {
        setBullet(prev);
        setImpact('open');
      },
    });
  };
  const applyOther = (id: 'lead' | 'verbs') => {
    setApplied((a) => ({ ...a, [id]: true }));
    setDirty(true);
    setToast({ msg: id === 'lead' ? 'Razorpay internship moved to the top' : 'Action verbs updated', undo: () => setApplied((a) => ({ ...a, [id]: false })) });
  };

  const sections = applied.lead ? [resumeSections[1], resumeSections[0], resumeSections[2]] : resumeSections;
  const textFor = (id: string, b?: string) => {
    if (id === 'payments') return bullet;
    if (id === 'razorpay' && applied.verbs) return 'Shipped and improved features on the merchant dashboard (May to Jul 2026).';
    return b;
  };
  const open = (impact === 'open' || impact === 'editing' ? 1 : 0) + otherSuggestions.filter((o) => !applied[o.id]).length;

  const paper = (
    <>
      <h2 className="heading-md text-primary">Arjun R</h2>
      <p className="body-sm text-secondary">B.Tech Computer Science · Ken University · CGPA 8.80 · arjun.r@ken.edu</p>
      {sections.map((sec) => (
        <div key={sec.overline} className={s.resSection}>
          <span className="caption-overline text-tertiary">{sec.overline}</span>
          {sec.items.map((it) => (
            <div
              key={it.id}
              className={`${s.resItem} ${it.id === 'payments' && (impact === 'open' || impact === 'editing') ? s.resItemHi : ''} ${(it.id === 'payments' && impact === 'used') || (it.id === 'razorpay' && applied.verbs) ? s.resItemChanged : ''}`}
            >
              <span className="label-md text-primary">{it.title}</span>
              {textFor(it.id, it.bullet) && <span className="body-sm text-secondary">• {textFor(it.id, it.bullet)}</span>}
            </div>
          ))}
        </div>
      ))}
    </>
  );

  return (
    <div className={s.page}>
      <PageHeader
        title={`Résumé · ${resume.title}`}
        subtitle={`${resume.updated.split(' · ')[0]}`}
        actions={
          <>
            <Button variant="ai" onClick={() => setTailorFor('any')}>
              Tailor to a job
            </Button>
            <Button
              variant="primary"
              icon="check"
              onClick={() => {
                setDirty(false);
                setToast({ msg: dirty ? 'Résumé saved · Updated 2 Dec' : 'No new changes to save' });
              }}
            >
              Save changes
            </Button>
          </>
        }
      />
      <KaiPromptBar topic="your résumé" onAsk={ask} prompts={['What will a recruiter notice first?', 'Is anything missing for backend roles?', { label: 'Tailor it for backend roles', kind: 'draft' }]} />
      <div className={`${s.columns} ${s.columnsResume}`}>
        <Card className={`${s.paper} ${s.paperWithTools}`} aria-label="Résumé draft">
          <div className={s.paperTools}>
            <Button size="sm" icon="eye" onClick={() => setPreview(true)}>
              Preview PDF
            </Button>
          </div>
          {paper}
        </Card>
        <div className={s.right}>
          <Card aria-labelledby="ra-sugg">
            <CardHeader id="ra-sugg" title={`Suggestions · ${Math.max(open, 0)}`} />
            {(impact === 'open' || impact === 'editing') && (
              <div className={s.sugg}>
                <span className={s.suggHead}>
                  <Icon name="sparkles" size={14} />
                  <span className="label-md text-primary">Show the impact</span>
                </span>
                <span className="caption-overline text-tertiary">Before</span>
                <p className="body-sm text-secondary">{impactSuggestion.before}</p>
                <span className="caption-overline text-tertiary">Suggested</span>
                {impact === 'editing' ? (
                  <TextArea aria-label="Edit the suggested line" className={s.editArea} value={custom} onChange={(e) => setCustom(e.target.value)} />
                ) : (
                  <p className="body-sm text-primary">{impactSuggestion.after}</p>
                )}
                <span className={`body-xs text-warning ${s.warnLine}`}>
                  <Icon name="alert" size={14} />
                  Only use these numbers if they’re true. Check with your team.
                </span>
                <div className={s.btnRow}>
                  {impact === 'editing' ? (
                    <>
                      <Button size="sm" variant="ai" icon="check" onClick={() => applyImpact(custom)}>
                        Use my version
                      </Button>
                      <Button size="sm" onClick={() => setImpact('open')}>
                        Cancel
                      </Button>
                    </>
                  ) : (
                    <>
                      <Button size="sm" variant="ai" icon="check" onClick={() => applyImpact(impactSuggestion.after)}>
                        Use this
                      </Button>
                      <Button size="sm" icon="edit" onClick={() => setImpact('editing')}>
                        Edit
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setImpact('skipped');
                          setToast({ msg: 'Suggestion skipped', undo: () => setImpact('open') });
                        }}
                      >
                        Skip
                      </Button>
                    </>
                  )}
                </div>
              </div>
            )}
            <ul className={s.rows}>
              {otherSuggestions.map((o) => (
                <li key={o.id}>
                  <button type="button" className={`${s.row} ${s.rowBtn}`} onClick={() => !applied[o.id] && applyOther(o.id)} disabled={applied[o.id]}>
                    <span className={s.tile}>
                      <Icon name={applied[o.id] ? 'check' : o.icon} size={16} />
                    </span>
                    <span className={s.grow}>
                      <span className="label-md text-primary">{o.title}</span>
                      <span className="body-xs text-tertiary">{applied[o.id] ? 'Applied to your draft' : o.meta}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </Card>
          <KaiNote>Uses only your profile, projects and courses.</KaiNote>
          <Card aria-labelledby="ra-comments">
            <CardHeader id="ra-comments" title="Comments from Sarah Jenkins" />
            <p className="body-sm text-primary" style={{ margin: 0 }}>
              “Quantify the payments app. How many users? How much money moved?”
            </p>
            <p className="body-xs text-tertiary" style={{ margin: 0 }}>
              Career counsellor · 27 Nov
            </p>
            <p className="body-sm text-primary" style={{ margin: 0 }}>
              “Put Razorpay higher. It’s your strongest line.”
            </p>
            <p className="body-xs text-tertiary" style={{ margin: 0 }}>
              Career counsellor · 27 Nov
            </p>
          </Card>
        </div>
      </div>
      <InlinePanel open={preview} onClose={() => setPreview(false)} title={`Preview · ${resume.title}`} width={640} footer={<Button onClick={() => setPreview(false)}>Close</Button>}>
        <div className={s.resSection} style={{ gap: 'var(--space-12)' }}>
          {paper}
        </div>
      </InlinePanel>
      <ResumeTailor open={!!tailorFor} resumeId={resume.id} jobId={tailorFor && tailorFor !== 'any' ? tailorFor : undefined} onClose={() => setTailorFor(null)} onSaved={(msg) => setToast({ msg })} />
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
