import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Badge, type BadgeTone } from '@/components/primitives';
import { Card, CardHeader } from '@/components/composites';
import { PageHeader, SelectField, TextArea, Toast } from '@/components/controls';
import { useKaiLauncher } from '@/layout/KaiContext';
import type { LauncherConfig } from '@/layout/KaiContext';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { FACULTY_PROMPTS, STUDENT_PROMPTS, issueFor, kaiMatch, prefill, type Contact, type Field, type Service } from './services';
import s from './getHelp.module.css';

type CaseLite = { id: string; status: string; title: string; day: string; time: string };
type Store = { nextId: () => string; add: (c: never) => void; get: () => CaseLite[]; subscribe: (f: () => void) => () => unknown };

export type GetHelpConfig = {
  base: string; // '/student/support' | '/support'
  cats: string[];
  services: Service[];
  contacts: Contact[];
  teams: Record<string, { name: string }>;
  today: string;
  store: Store;
  nowTime: () => string;
  /** Field values the portal already knows about the person (e.g. hostel room): forms start filled, not empty. */
  known?: Record<string, string>;
};

const STATUS: Record<string, { label: string; tone: BadgeTone }> = {
  new: { label: 'New', tone: 'info' },
  progress: { label: 'In progress', tone: 'warning' },
  you: { label: 'Waiting for you', tone: 'danger' },
  resolved: { label: 'Resolved', tone: 'success' },
};

/**
 * Get help (both portals), Ken42's request catalogue with a KAI layer: search or describe the problem, pick a
 * category, open a service. The service's short form opens on this page (?service=…), never in a pop-up.
 * Free text: KAI names the best-matching service and opens it with the form already filled in.
 */
export function GetHelpPage({ cfg }: { cfg: GetHelpConfig }) {
  const faculty = cfg.base === '/support';
  usePageBreadcrumb(faculty ? 'Support / Get help' : 'Help / Raise a request');
  // Page prompts for Ask KAI (four, though the launcher type declares a pair)
  const launcher = useMemo(() => ({ context: 'About Get help', suggestions: faculty ? FACULTY_PROMPTS : STUDENT_PROMPTS }) as unknown as LauncherConfig, [faculty]);
  useKaiLauncher(launcher);
  const [params, setParams] = useSearchParams();
  const cases = useSyncExternalStore(cfg.store.subscribe, cfg.store.get);
  const [q, setQ] = useState(params.get('q') ?? '');
  const [cat, setCat] = useState(cfg.cats[0]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [files, setFiles] = useState<string[]>([]);
  const [fromKai, setFromKai] = useState(false);
  const [errors, setErrors] = useState<Record<string, boolean>>({});
  const [toast, setToast] = useState<{ message: string; undo?: () => void } | null>(null);
  const pending = useRef<{ id: string; c: unknown } | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const issue = issueFor(cfg.services);
  const [statusOpen, setStatusOpen] = useState(false);
  const [following, setFollowing] = useState(false);

  const svc = cfg.services.find((x) => x.id === params.get('service')) ?? null;
  const match = useMemo(() => kaiMatch(q, cfg.services), [q, cfg.services]);
  const query = q.trim().toLowerCase();
  const list = useMemo(() => {
    if (query) return cfg.services.filter((x) => `${x.name} ${x.desc} ${x.cat}`.toLowerCase().includes(query) || x.kw.test(query));
    return cat === cfg.cats[0] ? cfg.services.filter((x) => x.popular) : cfg.services.filter((x) => x.cat === cat);
  }, [query, cat, cfg]);
  // A sentence (not a word or two) with a match gets KAI's suggestion
  const showKai = !!match && q.trim().split(/\s+/).length >= 3;
  const open = cases.filter((c) => c.status !== 'resolved');

  // Commit a held request if the page closes before the Undo window ends
  useEffect(
    () => () => {
      if (pending.current) cfg.store.add(pending.current.c as never);
    },
    [cfg.store],
  );

  const openService = (x: Service, text?: string) => {
    const knownHere = Object.fromEntries(x.fields.filter((f) => cfg.known?.[f.key]).map((f) => [f.key, cfg.known![f.key]]));
    setValues({ ...knownHere, ...(text ? prefill(text, x) : {}) });
    setFromKai(!!text);
    setErrors({});
    setFiles([]);
    const next = new URLSearchParams(params);
    next.set('service', x.id);
    setParams(next);
    window.scrollTo({ top: 0 });
  };
  const close = () => {
    const next = new URLSearchParams(params);
    next.delete('service');
    setParams(next);
  };

  const submit = () => {
    if (!svc) return;
    const e: Record<string, boolean> = {};
    svc.fields.forEach((f) => {
      if (!f.optional && !values[f.key]?.trim()) e[f.key] = true;
    });
    setErrors(e);
    if (Object.keys(e).length) return;
    const id = cfg.store.nextId();
    const t = cfg.nowTime();
    const summary = svc.fields
      .filter((f) => f.kind !== 'textarea' && values[f.key])
      .map((f) => `${f.label}: ${values[f.key]}`)
      .join(' · ');
    const detailsText = svc.fields.find((f) => f.kind === 'textarea') ? (values.details ?? '') : '';
    const text = [detailsText, summary].filter(Boolean).join('\n');
    const team = cfg.teams[svc.team]?.name ?? 'the office';
    const c = {
      id,
      type: svc.type,
      topic: svc.name,
      course: values.course ?? '',
      title: svc.name + (values.room || values.where ? ` · ${values.room || values.where}` : ''),
      channel: 'kai',
      status: svc.approval ? 'progress' : 'new',
      res: { state: svc.approval ? 'waiting' : 'raised', team: svc.team },
      day: cfg.today,
      time: t,
      thread: [
        { k: 'me', day: cfg.today, time: t, text: text || svc.name, files },
        svc.approval
          ? { k: 'ev', day: cfg.today, time: t, icon: 'wait', lead: 'You sent this for approval. Waiting for ', strong: svc.approval }
          : { k: 'ev', day: cfg.today, time: t, icon: 'up', lead: 'You raised this from Get help. Assigned to ', strong: team },
      ],
      approval: svc.approval ? { approver: svc.approval, state: 'waiting' } : undefined,
    };
    // Held for the Undo window, then added to My requests
    pending.current = { id, c };
    close();
    setQ('');
    setToast({
      message: svc.approval ? `${id} sent to ${svc.approval} for approval` : `${id} sent to ${team} · ${svc.sla.toLowerCase()}`,
      undo: () => {
        pending.current = null;
        setToast(null);
      },
    });
  };
  const toastClosed = () => {
    if (pending.current) {
      cfg.store.add(pending.current.c as never);
      pending.current = null;
    }
    setToast(null);
  };

  const set = (k: string, v: string) => {
    setValues((o) => ({ ...o, [k]: v }));
    if (errors[k]) setErrors((o) => ({ ...o, [k]: false }));
  };

  const fieldEl = (f: Field) => {
    const id = `gh-${f.key}`;
    const v = values[f.key] ?? '';
    return (
      <div key={f.key} className={f.kind === 'textarea' ? s.fieldWide : s.field}>
        <label htmlFor={id} className="label-md text-primary">
          {f.label}
          {f.optional && <span className="text-tertiary"> · optional</span>}
        </label>
        {f.kind === 'select' ? (
          <SelectField id={id} label={f.label} value={v} onChange={(x) => set(f.key, x)} options={[{ value: '', label: 'Choose' }, ...f.options.map((o) => ({ value: o, label: o }))]} active={!!v} />
        ) : f.kind === 'textarea' ? (
          <TextArea id={id} aria-label={f.label} rows={3} value={v} placeholder={f.placeholder} onChange={(e) => set(f.key, e.target.value)} />
        ) : (
          <input id={id} className={s.textInput} type={f.kind === 'date' ? 'date' : 'text'} value={v} placeholder={f.kind === 'text' ? f.placeholder : undefined} onChange={(e) => set(f.key, e.target.value)} />
        )}
        {errors[f.key] && <span className={s.err}>Needed</span>}
      </div>
    );
  };

  return (
    <div className={s.page}>
      <PageHeader title={faculty ? 'Get help' : 'Raise a request'} icon={false} kaiLine={false} actions={<Button to={cfg.base} icon="task">{`${faculty ? 'My requests' : 'All requests'}${open.length ? ` · ${open.length}` : ''}`}</Button>} />

      <div className={s.statusWrap}>
        <button type="button" className={s.statusPill} aria-expanded={statusOpen} onClick={() => setStatusOpen((o) => !o)}>
          <span className={s.pulse} aria-hidden="true" />
          Campus status: 1 active issue
          <Icon name="arrow-right" size={14} />
        </button>
        {statusOpen && (
          <p className={s.statusLine}>
            <span className="label-md text-primary">{issue.title}</span>
            <span className="text-secondary">
              {issue.team} is on it · since {issue.since}
            </span>
            <Link to={cfg.base} className={s.statusLink}>
              Don’t raise a duplicate — follow it
            </Link>
            <InfoTip label="About campus status">Active campus-wide issues show here. Following one gets you updates without raising a new request.</InfoTip>
          </p>
        )}
      </div>

      <div className={s.cols}>
        <div className={s.main}>
          {svc ? (
            /* ── The service's form, on this page ── */
            <Card aria-labelledby="gh-form">
              <button type="button" className={s.back} onClick={close}>
                <Icon name="chevron-left" size={16} />
                All services
              </button>
              <div className={s.formHead}>
                <span className={s.tile} aria-hidden="true">
                  <Icon name={svc.icon} size={20} />
                </span>
                <div className={s.formTitle}>
                  <h2 id="gh-form" className="heading-md text-primary">
                    {svc.name}
                  </h2>
                  <p className="body-sm text-tertiary">
                    {cfg.teams[svc.team]?.name} · {svc.sla}
                    {svc.approval && ` · Needs ${svc.approval}’s approval`}
                  </p>
                </div>
              </div>
              {fromKai ? (
                <p className={s.kaiFilled}>
                  <Icon name="sparkles" size={14} />
                  Filled by KAI. Check before sending.
                </p>
              ) : (
                svc.fields.some((f) => cfg.known?.[f.key]) && (
                  <p className={s.kaiFilled}>
                    <Icon name="sparkles" size={14} />
                    Filled in from your record. Change anything that’s different.
                  </p>
                )
              )}
              {svc.id === issue.serviceId && (
                <div className={s.known}>
                  <span className={s.knownIcon} aria-hidden="true">
                    <Icon name="alert" size={16} />
                  </span>
                  <span className="body-sm text-primary">
                    Known issue: {issue.title} · {issue.team.split(' ')[0]} is on it
                  </span>
                  <Button
                    size="sm"
                    disabled={following}
                    onClick={() => {
                      setFollowing(true);
                      setToast({ message: 'You’ll get updates on this issue', undo: () => (setFollowing(false), setToast(null)) });
                    }}
                  >
                    {following ? 'Following' : 'Follow instead'}
                  </Button>
                </div>
              )}
              <div className={s.fields}>{svc.fields.map(fieldEl)}</div>
              <div className={s.files}>
                <Button size="sm" icon="attach" onClick={() => fileRef.current?.click()}>
                  Attach a file
                </Button>
                <span className="body-sm text-tertiary">{files.length ? files.join(', ') : 'Optional'}</span>
                <input ref={fileRef} type="file" hidden multiple onChange={(e) => (setFiles(Array.from(e.target.files ?? []).map((f) => f.name)), (e.target.value = ''))} />
              </div>
              <div className={s.actions}>
                <Button onClick={close}>Cancel</Button>
                <Button variant="primary" icon="send" onClick={submit}>
                  {svc.approval ? 'Send for approval' : 'Send request'}
                </Button>
              </div>
            </Card>
          ) : (
            /* ── Catalogue ── */
            <Card aria-labelledby="gh-raise">
              <div className={s.catHead}>
                <h2 id="gh-raise" className="heading-sm text-primary">
                  Raise a request
                </h2>
                <label className={s.search}>
                  <Icon name="search" size={16} />
                  <input
                    value={q}
                    onChange={(e) => setQ(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && showKai && match && openService(match, q)}
                    placeholder="What do you need? e.g. bonafide, refund, Wi-Fi"
                    aria-label="Search services or describe the problem"
                  />
                  {q && (
                    <button type="button" className={s.clear} aria-label="Clear" onClick={() => setQ('')}>
                      <Icon name="close" size={14} />
                    </button>
                  )}
                </label>
              </div>

              {showKai && match && (
                <button type="button" className={s.kaiSuggest} onClick={() => openService(match, q)}>
                  <Icon name="sparkles" size={16} />
                  <span>
                    KAI suggests <strong>{match.name}</strong>
                  </span>
                  <Icon name="arrow-right" size={16} />
                </button>
              )}

              {!query && (
                <div className={s.chips} role="tablist" aria-label="Categories">
                  {cfg.cats.map((c) => (
                    <button key={c} type="button" role="tab" aria-selected={cat === c} className={cat === c ? `${s.chip} ${s.chipOn}` : s.chip} onClick={() => setCat(c)}>
                      {c}
                    </button>
                  ))}
                </div>
              )}

              {list.length ? (
                <ul className={s.grid}>
                  {list.map((x) => (
                    <li key={x.id}>
                      <button type="button" className={s.svc} title={x.desc} onClick={() => openService(x)}>
                        <Icon name={x.icon} size={20} className={s.svcIcon} />
                        <span className={s.svcTitle}>
                          <span className={s.svcName}>{x.name}</span>
                          <Icon name="arrow-right" size={16} className={s.svcArrow} />
                        </span>
                        <span className={s.meta}>
                          <Icon name="clock" size={14} />
                          {x.sla}
                          {x.approval && (
                            <>
                              <span aria-hidden="true">·</span>Needs approval
                            </>
                          )}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className={`body-sm text-secondary ${s.none}`}>
                  Nothing matches “{q}”.{' '}
                  <button type="button" className={s.linkBtn} onClick={() => openService(cfg.services.find((x) => x.id === 'other') ?? cfg.services[0], q)}>
                    Send it to the help desk
                  </button>
                </p>
              )}
            </Card>
          )}
        </div>

        <aside className={s.rail}>
          <Card aria-labelledby="gh-open">
            <CardHeader id="gh-open" title={`Your open requests · ${open.length}`} link={{ label: 'All', to: cfg.base }} />
            {open.length ? (
              <ul className={s.openList}>
                {open.slice(0, 3).map((c) => (
                  <li key={c.id}>
                    <Link to={`${cfg.base}/${c.id}`} className={s.openRow}>
                      <span className={s.openText}>
                        <span className="label-md text-primary">{c.title}</span>
                        <span className="body-xs text-tertiary">
                          {c.id} · {c.day === cfg.today ? `Today, ${c.time}` : c.day}
                        </span>
                      </span>
                      <Badge tone={STATUS[c.status]?.tone ?? 'neutral'}>{STATUS[c.status]?.label ?? c.status}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="body-sm text-tertiary">Nothing open.</p>
            )}
          </Card>

          <Card aria-labelledby="gh-contacts">
            <div className={s.contactsHead}>
              <h2 id="gh-contacts" className="heading-sm text-primary">
                Contacts
              </h2>
              <InfoTip label="About contacts">For anything urgent, call. Requests are the fastest way for everything else: they reach the right person and you can follow them.</InfoTip>
            </div>
            <ul className={s.contacts}>
              {cfg.contacts.map((c) => (
                <li key={c.team}>
                  <span className="label-md text-primary">{c.team}</span>
                  <a href={`mailto:${c.email}`} className={s.contactLine}>
                    <Icon name="mail" size={14} />
                    {c.email}
                  </a>
                  <a href={`tel:${c.phone.replace(/\s/g, '')}`} className={s.contactLine}>
                    <Icon name="phone" size={14} />
                    {c.phone}
                  </a>
                  <span className="body-xs text-tertiary">{c.hours}</span>
                </li>
              ))}
            </ul>
          </Card>
        </aside>
      </div>

      {toast && <Toast tone="success" message={toast.message} onClose={toastClosed} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} />}
    </div>
  );
}
