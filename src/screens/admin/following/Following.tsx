import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { KpiCards } from '@/components/KpiCards';
import { Dialog, Input, PageHeader, SegmentedControl, SelectField, SidePanel, Switch, Tabs, Toast } from '@/components/controls';
import { Badge, IconButton } from '@/components/primitives';
import { DataSource, EmptyState, Skeleton, WidgetError } from '@/components/dataTrust';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKai } from '@/layout/KaiContext';
import { useAdminRole } from '@/screens/admin/adminRole';
import { subjectsFor } from '@/data/admin/followSubjects';
import { getBriefState, prefsOf, setPrefs } from '@/screens/admin/brief/briefStore';
import { DATA_AS_OF } from '@/data/admin/institutionOps.sample';
import { scopeLabel } from '@/store/scope';
import { CADENCES, follows, useFollows, type Cadence, type Follow } from '@/store/follows';
import { savedViews, useSavedViews, type SavedView } from '@/store/savedViews';
import { blockedReason } from '@/screens/admin/roleAccess';
import { adminNavPath } from '@/layout/adminNav';
import s from './following.module.css';

/** The institution scope a saved view was asked for ('group' or an institution id in group.sample) */
const scopeName = (scope?: string) => scopeLabel(scope);
const dateOf = (at: number) => new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
type FTab = 'following' | 'noticed' | 'saved';
const TYPES = ['Indicator', 'Domain', 'Priority', 'Accreditation', 'Infrastructure', 'Student success', 'Budget & utilization', 'Outcomes', 'Other'];

/** Only link where this persona may go (roleAccess); otherwise the text stays plain */
const opens = (roleKey: string, to?: string) => !!to && !blockedReason(roleKey, to.split('?')[0], adminNavPath(to.split('?')[0]));

/**
 * Admin · Following (#/admin/following), Rubina's Command & Decision Dashboard, R-4.8. The subjects this person follows,
 * with cadence, pin to Today, Ask and Investigate; KAI's learned suggestions ("Vedhra noticed"); and saved views from
 * Ask. Personal to each admin persona; the brief's business priorities (Tune my brief) are part of the subjects.
 * UI pass (21 Dec): followed subjects as compact table rows with a From link to the report or investigation they came
 * from; suggestions and saved views as two separate sections side by side.
 */
export default function Following() {
  usePageBreadcrumb('Following');
  const role = useAdminRole();
  const user = role.key;
  const list = useFollows(user);
  const views = useSavedViews(user);
  const { openPanel } = useKai();
  const [adding, setAdding] = useState(false);
  const [open, setOpen] = useState<SavedView | null>(null);
  const [toast, setToast] = useState<{ msg: string; undo?: () => void } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [updated, setUpdated] = useState(DATA_AS_OF.label);
  // Three tabs (Garima, 21 Dec): Following · Vedhra Noticed · Saved Views. ?tab= and ?view= deep-link (global search)
  const [params, setParams] = useSearchParams();
  const tab: FTab = (['following', 'noticed', 'saved'] as FTab[]).includes(params.get('tab') as FTab) ? (params.get('tab') as FTab) : 'following';
  const setTab = (t: FTab) =>
    setParams(
      (p) => {
        const n = new URLSearchParams(p);
        n.set('tab', t);
        n.delete('view');
        return n;
      },
      { replace: true },
    );
  const viewParam = params.get('view');
  useEffect(() => {
    if (!viewParam) return;
    const v = views.find((x) => x.id === viewParam);
    if (v) setOpen(v);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewParam]);

  const active = list.filter((f) => f.status === 'active');
  const learned = list.filter((f) => f.status === 'suggested');
  const pinned = active.filter((f) => f.pinnedToToday);

  const refresh = () => {
    setLoading(true);
    setError(null);
    window.setTimeout(() => {
      try {
        follows.refresh(user);
        setUpdated(`Today, ${new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`);
      } catch {
        setError('The latest changes could not be loaded.');
      }
      setLoading(false);
    }, 350);
  };

  const unfollow = (f: Follow) => {
    follows.unfollow(user, f.id);
    // A business priority from Tune my brief: unfollowing it un-picks it there too (one list)
    if (f.id.startsWith('goal:')) {
      const p = prefsOf(getBriefState(), role.id);
      setPrefs(role.id, { goals: p.goals.filter((g) => `goal:${g}` !== f.id) });
    }
    setToast({ msg: `Stopped following “${f.title}”`, undo: () => follows.add(user, f, { cadence: f.cadence, pin: f.pinnedToToday }) });
  };

  return (
    <div className={s.page}>
      <PageHeader
        title="Following"
        subtitle={<DataSource source="Your follows, KAI suggestions and saved views" updated={updated} />}
        actions={
          <>
            <Button variant="secondary" icon="refresh" onClick={refresh} disabled={loading}>
              Refresh
            </Button>
            <Button variant="primary" icon="plus" onClick={() => setAdding(true)}>
              Follow subject
            </Button>
          </>
        }
      />

      <KpiCards
        wrap
        className={s.kpiCompact}
        label="Following summary"
        items={[
          { label: 'Actively following', icon: 'eye', value: String(active.length), meta: 'Subjects you chose', onClick: () => setTab('following') },
          { label: 'Pinned to Today', icon: 'bookmark', value: String(pinned.length), meta: 'Shown on your Today', to: '/admin' },
          { label: 'Learned by Vedhra', icon: 'sparkles', value: String(learned.length), meta: 'Awaiting your decision', onClick: () => setTab('noticed') },
          { label: 'Saved analyses', icon: 'bookmark-check', value: String(views.length), meta: 'From Ask KAI', onClick: () => setTab('saved') },
        ]}
      />

      <Tabs<FTab>
        label="Following sections"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'following', label: 'Following', count: active.length },
          { id: 'noticed', label: 'Vedhra Noticed', count: learned.length },
          { id: 'saved', label: 'Saved Views', count: views.length },
        ]}
      />

      {tab === 'following' && (
      <section aria-labelledby="you-follow">
        <h2 id="you-follow" className="visually-hidden">
          You follow
        </h2>
        {loading ? (
          <Skeleton lines={4} />
        ) : error ? (
          <WidgetError message={error} onRetry={refresh} />
        ) : active.length === 0 ? (
          <div className={s.card}>
            <EmptyState title="You are not following anything yet" hint="Follow a subject to see its latest change here and, if you pin it, on Today." />
            <div className={s.actions} style={{ justifyContent: 'center' }}>
              <Button variant="secondary" icon="plus" onClick={() => setAdding(true)}>
                Follow subject
              </Button>
            </div>
          </div>
        ) : (
          <>
          <p className={s.meta} style={{ marginBottom: 8 }} data-testid="cadence-note">
            Permanent, Semester or Material change is saved with each subject and shown wherever you follow it. In this
            prototype nothing is checked or sent on that basis: use Refresh to update the latest changes.
          </p>
          <div className={s.table} role="table" aria-label="Subjects you follow">
            <div className={`${s.tr} ${s.thead}`} role="row">
              <span role="columnheader">Subject</span>
              <span role="columnheader">Latest change</span>
              <span role="columnheader">From</span>
              <span role="columnheader">Follow</span>
              <span role="columnheader">Today</span>
              <span role="columnheader" className={s.right}>
                Actions
              </span>
            </div>
            {active.map((f) => {
              const can = opens(user, f.targetRoute);
              const from = f.source ?? (f.question ? 'Ask KAI' : f.subjectType);
              return (
                <div key={f.id} className={s.tr} role="row">
                  <span role="cell" className={s.subject}>
                    {can ? (
                      <Link className={s.title} to={f.targetRoute!}>
                        {f.title}
                      </Link>
                    ) : (
                      <span className={s.title}>{f.title}</span>
                    )}
                    <Badge>{f.subjectType}</Badge>
                    {f.scope && f.scope !== 'group' && <Badge tone="neutral">{scopeName(f.scope)}</Badge>}
                  </span>
                  <span role="cell" className={s.signalCell}>
                    {f.latestSignal ? (
                      <>
                        <span className={s.dot} aria-hidden />
                        <span className={s.clamp2} title={f.latestSignal}>
                          {f.latestSignal}
                        </span>
                      </>
                    ) : (
                      <span className={s.meta}>No change yet</span>
                    )}
                  </span>
                  <span role="cell" className={s.fromCell}>
                    {can ? (
                      <Link className={s.fromLink} to={f.targetRoute!} title={`Open the ${from} this came from`}>
                        <Icon name="link" size={12} /> {from}
                      </Link>
                    ) : (
                      <span className={s.meta}>{from}</span>
                    )}
                  </span>
                  <span role="cell">
                    <SegmentedControl<Cadence>
                      label={`Follow ${f.title}: Permanent, Semester or Material change`}
                      items={CADENCES.map((c) => ({ id: c.id, label: c.label }))}
                      value={f.cadence}
                      onChange={(c) => {
                        // Saved with the subject (and audited) in the store
                        follows.setCadence(user, f.id, c);
                      }}
                    />
                  </span>
                  <span role="cell" className={s.pin}>
                    <span className={s.mobileLabel}>Pin to Today</span>
                    <Switch
                      label={`Pin ${f.title} to Today`}
                      checked={f.pinnedToToday}
                      onChange={(on) => {
                        follows.setPinned(user, f.id, on);
                        setToast({ msg: on ? 'Pinned to Today' : 'Removed from Today' });
                      }}
                    />
                  </span>
                  <span role="cell" className={s.rowActions}>
                    <IconButton icon="sparkles" aria-label={`Ask KAI about ${f.title}`} title="Ask KAI" onClick={() => openPanel(`What changed in ${f.title}, and why?`)} />
                    {can && (
                      <Link className={s.link} to={f.targetRoute!}>
                        Investigate <Icon name="arrow-right" size={14} />
                      </Link>
                    )}
                    <IconButton icon="close" aria-label={`Unfollow ${f.title}`} title="Unfollow" onClick={() => unfollow(f)} />
                  </span>
                </div>
              );
            })}
          </div>
          </>
        )}
      </section>
      )}

      {tab === 'noticed' && (
        <section aria-labelledby="noticed" className={s.panel}>
          <h2 id="noticed" className={s.eyebrow}>
            Vedhra noticed <span className={s.count}>{learned.length}</span>
          </h2>
          <p className={s.meta} style={{ marginBottom: 8 }}>
            Subjects KAI saw you return to. Keep one to follow it permanently, or dismiss it so KAI stops suggesting it.
          </p>
          {learned.length === 0 ? (
            <p className={s.meta}>No new suggestions. In this prototype the suggestions come from your role's sample subjects; learning from what you open needs the usage service (backend).</p>
          ) : (
            <div className={s.compactList}>
              {learned.map((f) => (
                <div key={f.id} className={s.compactRow}>
                  <div className={s.compactMain}>
                    <span className={s.cardTitle}>
                      <span className={s.ai}>
                        <Icon name="sparkles" size={14} />
                      </span>
                      {f.title}
                      <Badge tone="info">{f.subjectType}</Badge>
                    </span>
                    {f.latestSignal && <span className={s.muted}>{f.latestSignal}</span>}
                    {f.why && <span className={s.meta}>{f.why}</span>}
                  </div>
                  <div className={s.actions}>
                    <Button
                      variant="primary"
                      size="sm"
                      icon="check"
                      onClick={() => {
                        follows.accept(user, f.id);
                        setToast({ msg: `Following “${f.title}”` });
                      }}
                    >
                      Keep permanently
                    </Button>
                    <Button
                      variant="secondary"
                      size="sm"
                      icon={null}
                      onClick={() => {
                        follows.dismiss(user, f.id);
                        setToast({ msg: 'Dismissed. KAI will not suggest it again.' });
                      }}
                    >
                      Dismiss
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'saved' && (
        <section aria-labelledby="saved-views" className={s.panel}>
          <h2 id="saved-views" className={s.eyebrow}>
            Saved views <span className={s.count}>{views.length}</span>
          </h2>
          <p className={s.meta} style={{ marginBottom: 8 }}>
            Ask answers you kept, with the scope, period, evidence and sources they had when you saved them.
          </p>
          {views.length === 0 ? (
            <EmptyState title="No saved views yet" hint="Ask KAI a question on Today and choose Save view to keep the analysis here." />
          ) : (
            <div className={s.compactList}>
              {views.map((v) => (
                <div key={v.id} className={s.compactRow}>
                  <div className={s.compactMain}>
                    <span className={s.cardTitle}>
                      {v.title}
                      {v.pinnedToToday && (
                        <Badge tone="info">
                          <Icon name="bookmark" size={12} /> Today
                        </Badge>
                      )}
                    </span>
                    {v.summary && (
                      <span className={`${s.muted} ${s.clamp2}`} title={v.summary}>
                        {v.summary}
                      </span>
                    )}
                    <span className={s.meta}>
                      {`${scopeName(v.scope)} · ${v.period ?? v.asOf ?? dateOf(v.createdAt)} · `}
                      {v.evidence?.length ? `${v.evidence.length} evidence · ` : v.rows ? `${v.rows.length} rows · ` : ''}
                      {v.source ? `${v.source} · ` : ''}
                      saved {dateOf(v.createdAt)}
                    </span>
                  </div>
                  <button type="button" className={s.link} onClick={() => setOpen(v)}>
                    Open analysis <Icon name="arrow-right" size={14} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      <FollowSubjectDialog open={adding} onClose={() => setAdding(false)} user={user} roleId={role.id} followed={list} onDone={(msg) => setToast({ msg })} />

      <SavedViewPanel
        view={open ? (views.find((v) => v.id === open.id) ?? null) : null}
        onClose={() => setOpen(null)}
        onAsk={(q) => {
          setOpen(null);
          openPanel(q);
        }}
        user={user}
        onToast={(msg) => setToast({ msg })}
      />

      {toast && <Toast tone="success" message={toast.msg} onClose={() => setToast(null)} action={toast.undo ? { label: 'Undo', onClick: () => (toast.undo!(), setToast(null)) } : undefined} />}
    </div>
  );
}

/** "+ Follow subject": KAI's suggestions for this role, or a custom subject (R-4.8.1) */
function FollowSubjectDialog({
  open,
  onClose,
  user,
  roleId,
  followed,
  onDone,
}: {
  open: boolean;
  onClose: () => void;
  user: string;
  roleId: string;
  followed: Follow[];
  onDone: (msg: string) => void;
}) {
  const [title, setTitle] = useState('');
  const [type, setType] = useState(TYPES[0]);
  const [q, setQ] = useState('');
  const options = useMemo(() => {
    const taken = new Set(followed.filter((f) => f.status === 'active').map((f) => f.id));
    return subjectsFor(user, roleId).filter((x) => !taken.has(x.id) && x.title.toLowerCase().includes(q.trim().toLowerCase()));
  }, [user, roleId, followed, q]);
  const close = () => {
    setTitle('');
    setQ('');
    onClose();
  };
  const addCustom = () => {
    const t = title.trim();
    if (!t) return;
    follows.add(user, {
      id: `custom:${t.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      title: t,
      subjectType: type,
      latestSignal: 'Followed today. No figures are linked to this subject yet, so no change can be shown; live monitoring needs the data feeds (backend)',
      targetRoute: '/admin/explore',
    });
    onDone(`Following “${t}”`);
    close();
  };
  return (
    <Dialog
      open={open}
      onClose={close}
      title="Follow subject"
      description="Pick one of KAI's suggestions for your role, or name your own."
      footer={
        <>
          <Button variant="secondary" onClick={close}>
            Cancel
          </Button>
          <Button variant="primary" onClick={addCustom} disabled={!title.trim()}>
            Follow
          </Button>
        </>
      }
    >
      <div className={s.form}>
        <Input icon="search" placeholder="Search suggestions" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search suggestions" />
        <div>
          {options.length === 0 ? (
            <EmptyState title="No more suggestions" hint={q ? 'Nothing matches that search.' : 'You already follow every suggestion for your role.'} />
          ) : (
            options.map((o) => (
              <div key={o.id} className={s.sugg}>
                <div>
                  <div className={s.cardTitle}>{o.title}</div>
                  <p className={s.meta}>
                    {o.subjectType} · {o.signal()}
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  icon="plus"
                  onClick={() => {
                    follows.add(user, { id: o.id, title: o.title, subjectType: o.subjectType, latestSignal: o.signal(), targetRoute: o.targetRoute, source: o.source });
                    onDone(`Following “${o.title}”`);
                  }}
                >
                  Follow
                </Button>
              </div>
            ))
          )}
        </div>
        <p className={s.eyebrow} style={{ marginTop: 8 }}>
          Or follow something else
        </p>
        <Input
          placeholder="For example: Hostel waitlist at Bengaluru"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="Subject to follow"
          onKeyDown={(e) => e.key === 'Enter' && addCustom()}
        />
        <SelectField label="Type" value={type} onChange={setType} options={TYPES.map((t) => ({ value: t, label: t }))} />
      </div>
    </Dialog>
  );
}

/** Open analysis: the saved answer as it was, with Ask again for today's figures (R-4.8.9) */
/**
 * A view saved from Today keeps its full analysis as a snapshot (scope, period, evidence, table, sources). Fields the
 * view itself does not carry are filled from it, so it reopens here with its original context.
 */
type Snap = { headline?: string; body?: string; scope?: string; period?: string; sources?: string[]; table?: { columns: string[]; rows: (string | number)[][] }; metrics?: { label: string; value: string }[]; investigate?: { to: string } };
function withSnapshot(v: SavedView): SavedView {
  const sn = (v as SavedView & { snapshot?: Snap }).snapshot;
  if (!sn) return v;
  return {
    ...v,
    scope: v.scope ?? sn.scope,
    period: v.period ?? (sn.period || undefined),
    summary: v.summary ?? ([sn.headline, sn.body].filter(Boolean).join('. ') || undefined),
    evidence: v.evidence?.length ? v.evidence : sn.metrics?.map((m) => ({ label: m.label, value: m.value })),
    columns: v.columns ?? sn.table?.columns,
    rows: v.rows ?? sn.table?.rows.map((r) => r.map(String)),
    sources: v.sources?.length ? v.sources : sn.sources,
    route: v.route ?? sn.investigate?.to,
  } as SavedView;
}

function SavedViewPanel({ view: raw, onClose, onAsk, user, onToast }: { view: SavedView | null; onClose: () => void; onAsk: (q: string) => void; user: string; onToast: (m: string) => void }) {
  const view = raw ? withSnapshot(raw) : null;
  return (
    <SidePanel
      open={!!view}
      onClose={onClose}
      title={view?.title ?? ''}
      footer={
        view && (
          <>
            <Button
              variant="secondary"
              icon={null}
              onClick={() => {
                savedViews.remove(user, view.id);
                onClose();
                onToast('Saved view removed');
              }}
            >
              Remove
            </Button>
            <Button variant="primary" icon="sparkles" onClick={() => onAsk(view.question)}>
              Ask again with today’s figures
            </Button>
          </>
        )
      }
    >
      {view && (
        <div className={s.form}>
          <p className={s.meta}>You asked</p>
          <p className={s.muted}>“{view.question}”</p>
          <dl className={s.facts} aria-label="As saved">
            <div>
              <dt>Scope</dt>
              <dd>{scopeName(view.scope)}</dd>
            </div>
            <div>
              <dt>Period</dt>
              <dd>{view.period ?? view.asOf ?? dateOf(view.createdAt)}</dd>
            </div>
            <div>
              <dt>Saved</dt>
              <dd>{dateOf(view.createdAt)}</dd>
            </div>
          </dl>
          {view.summary && (
            <>
              <p className={s.meta}>Analysis</p>
              <p className={s.muted}>{view.summary}</p>
            </>
          )}
          {view.evidence && view.evidence.length > 0 && (
            <>
              <p className={s.meta}>Evidence</p>
              <ul className={s.evidence}>
                {view.evidence.map((e, i) => (
                  <li key={i}>
                    <span>{e.label}</span>
                    <b>{e.value}</b>
                    {e.to && (
                      <Link className={s.link} to={e.to}>
                        Open <Icon name="arrow-right" size={12} />
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </>
          )}
          {view.columns && view.rows && (
            <div className={s.tableWrap}>
              <table className={s.table}>
                <thead>
                  <tr>
                    {view.columns.map((c) => (
                      <th key={c}>{c}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {view.rows.map((r, i) => (
                    <tr key={i}>
                      {r.map((c, j) => (
                        <td key={j}>{c}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {view.sources && view.sources.length > 0 && (
            <>
              <p className={s.meta}>Sources</p>
              <ul className={s.sources}>
                {view.sources.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </>
          )}
          <DataSource source={view.source ?? 'Ask KAI'} updated={`${view.asOf ?? dateOf(view.createdAt)} (saved ${dateOf(view.createdAt)})`} stale={Date.now() - view.createdAt > 7 * 86400000} />
          {view.route && (
            <Link className={s.fromLink} to={view.route}>
              <Icon name="link" size={12} /> Open the report this came from
            </Link>
          )}
          <span className={s.pin}>
            <Icon name="bookmark" size={16} />
            Show on Today
            <Switch
              label="Pin this view to Today"
              checked={view.pinnedToToday}
              onChange={(on) => {
                savedViews.setPinned(user, view.id, on);
                onToast(on ? 'Pinned to Today' : 'Removed from Today');
              }}
            />
          </span>
        </div>
      )}
    </SidePanel>
  );
}
