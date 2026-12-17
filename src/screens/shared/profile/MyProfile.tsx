import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { Dialog, Input, PageHeader, Switch, Tabs, TextArea, Toast } from '@/components/controls';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKaiLauncher } from '@/layout/KaiContext';
import { facultyProfile, studentProfile, type Profile, type ProfileDoc, type ProfileField, type ProfileList, type ProfileSection } from '@/data/profile.sample';
import s from './profile.module.css';

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');
type ToastState = { message: string; undo?: () => void } | null;
type Values = Record<string, Record<string, string>>;

const DOC_BADGE = {
  verified: { tone: 'success' as const, label: 'Verified' },
  pending: { tone: 'warning' as const, label: 'Being checked' },
  missing: { tone: 'danger' as const, label: 'Missing' },
};

const initialValues = (p: Profile): Values => Object.fromEntries(p.tabs.flatMap((t) => t.sections ?? []).map((sec) => [sec.id, Object.fromEntries(sec.fields.map((f) => [f.key, f.value]))]));

const invalid = (f: ProfileField, v: string) => {
  if (!v.trim()) return null;
  if (f.type === 'email' && !/^\S+@\S+\.\S+$/.test(v)) return 'Enter an email like name@example.com';
  if (f.type === 'tel' && v.replace(/\D/g, '').length < 10) return 'Enter at least 10 digits';
  return null;
};

/** Faculty: `/profile`. */
export function FacultyProfile() {
  return <MyProfile profile={facultyProfile} />;
}
/** Student: `/student/profile`. */
export function StudentProfile() {
  return <MyProfile profile={studentProfile} />;
}

/**
 * My profile (both portals). Header with photo and IDs · KAI profile check (what is missing, one click to fix) · tabs of
 * sections. Fields the person owns edit in place (Edit → Save, with undo); fields an office owns are locked with a
 * “Request a change” link to Support. Documents upload and show their check status. Account and privacy: password,
 * 2-step verification, notifications, signed-in devices and data download.
 */
function MyProfile({ profile: p }: { profile: Profile }) {
  usePageBreadcrumb('My profile');
  useKaiLauncher({ context: 'About your profile', suggestions: ['What’s missing from my profile?', 'Who can see my profile?'] });
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = p.tabs.find((t) => t.id === params.get('tab'))?.id ?? p.tabs[0].id;
  const setTab = (id: string) => setParams(id === p.tabs[0].id ? {} : { tab: id }, { replace: true });
  const [values, setValues] = useState<Values>(() => initialValues(p));
  const [docs, setDocs] = useState<ProfileDoc[]>(() => p.tabs.find((t) => t.docs)?.docs ?? []);
  const [photo, setPhoto] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const photoRef = useRef<HTMLInputElement>(null);
  useEffect(() => () => void (photo && URL.revokeObjectURL(photo)), [photo]);

  const isDone = (c: Profile['checklist'][number]) => {
    if (c.field) return !!values[c.field[0]]?.[c.field[1]]?.trim();
    const doc = docs.find((d) => c.label.toLowerCase().startsWith(d.name.toLowerCase()));
    if (doc && /verified/.test(c.label)) return doc.status === 'verified';
    return c.done;
  };
  const done = p.checklist.filter(isDone).length;
  const pct = Math.round((done / p.checklist.length) * 100);
  const missing = p.checklist.filter((c) => !isDone(c));
  const current = p.tabs.find((t) => t.id === tab)!;
  const displayName = values.about?.preferred || p.name;

  return (
    <div className={s.page}>
      <PageHeader title="My profile" subtitle={`Your details as the college and your ${p.idLabel === 'Roll number' ? 'classmates' : 'students'} see them`} />

      {/* ── Header ── */}
      <Card className={s.hero} aria-label="Profile summary">
        <div className={s.avatarWrap}>
          {photo ? <img src={photo} alt="" className={s.avatar} /> : <span className={cx('heading-lg', s.avatar)}>{p.initials}</span>}
          <button type="button" className={s.photoBtn} aria-label="Change profile photo" onClick={() => photoRef.current?.click()}>
            <Icon name="camera" size={14} />
          </button>
          <input
            ref={photoRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              setPhoto(URL.createObjectURL(f));
              setToast({ message: 'Profile photo updated · shown across Vedhra' });
              e.target.value = '';
            }}
          />
        </div>
        <div className={s.heroText}>
          <h2 className="heading-lg text-primary">{p.tabs[0].sections?.[0].fields[0].value ?? p.name}</h2>
          <p className="body-md text-secondary">{p.role}</p>
          <p className="body-sm text-secondary">
            {p.idLabel} <span className="label-md text-primary tabular">{p.id}</span> · {p.email} · {values.reach?.phone || values.contact?.phone || p.phone}
          </p>
          <div className={s.chips}>
            {p.chips.map((c) => (
              <span key={c} className={cx('label-sm', s.chip)}>
                {c}
              </span>
            ))}
          </div>
        </div>
        <div className={s.heroActions}>
          <Button size="sm" icon="camera" onClick={() => photoRef.current?.click()}>
            Change photo
          </Button>
          <Button size="sm" icon="download" onClick={() => setToast({ message: `Digital ID card downloaded · ${displayName}` })}>
            ID card
          </Button>
        </div>
      </Card>

      {/* ── KAI profile check ── */}
      <section className={s.kai} aria-labelledby="pf-check">
        <div className={s.kaiHead}>
          <span className={cx('label-sm text-ai', s.inline)}>
            <Icon name="sparkles" size={14} /> KAI profile check
          </span>
          <span className="label-md text-primary tabular">{pct}% complete</span>
        </div>
        <div className={s.meter} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Profile complete">
          <span style={{ width: `${pct}%` }} />
        </div>
        <h2 id="pf-check" className="body-sm text-primary">
          {missing.length ? `${missing.length} ${missing.length === 1 ? 'thing' : 'things'} left: ${missing.map((m) => m.label).join(' · ')}` : 'Your profile is complete. Nice.'}
        </h2>
        {missing.length > 0 && (
          <div className={s.row}>
            {missing.map((m) => (
              <Button key={m.label} size="sm" variant="secondary" onClick={() => setTab(m.tab)}>
                {m.cta}
              </Button>
            ))}
          </div>
        )}
      </section>

      <Tabs label="Profile sections" value={tab} onChange={setTab} items={p.tabs.map((t) => ({ id: t.id, label: t.label }))} />

      <div className={s.body}>
        {current.sections?.map((sec) => (
          <SectionCard
            key={sec.id}
            section={sec}
            values={values[sec.id]}
            onSave={(next) => {
              const prev = values;
              setValues((v) => ({ ...v, [sec.id]: next }));
              setToast({ message: `${sec.title} saved`, undo: () => setValues(prev) });
            }}
            onRequest={() => navigate(p.supportPath)}
          />
        ))}
        {current.lists?.map((l) => (
          <ListCard key={l.title} list={l} onToast={(m) => setToast({ message: m })} />
        ))}
        {current.docs && <DocsCard docs={docs} setDocs={setDocs} onToast={(m, undo) => setToast({ message: m, undo })} />}
        {current.account && <AccountCard profile={p} onToast={(m) => setToast({ message: m })} />}
      </div>

      {toast && (
        <Toast
          tone="success"
          message={toast.message}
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

/* ─────────────── Section: view ⇄ edit ─────────────── */
function SectionCard({ section: sec, values, onSave, onRequest }: { section: ProfileSection; values: Record<string, string>; onSave: (v: Record<string, string>) => void; onRequest: () => void }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(values);
  const [tried, setTried] = useState(false);
  const canEdit = sec.fields.some((f) => f.editable);
  const errors = Object.fromEntries(sec.fields.map((f) => [f.key, invalid(f, draft[f.key] ?? '')]));
  const hasError = Object.values(errors).some(Boolean);

  return (
    <Card aria-labelledby={`sec-${sec.id}`}>
      <div className={s.cardHead}>
        <div className={s.headText}>
          <h3 id={`sec-${sec.id}`} className="heading-sm text-primary">
            {sec.title}
          </h3>
          {sec.owner && (
            <p className={cx('body-xs text-tertiary', s.inline)}>
              <Icon name="lock" size={12} /> Kept by the {sec.owner}. To correct something, send them a request.
            </p>
          )}
        </div>
        {sec.owner ? (
          <Button size="sm" icon="send" onClick={onRequest}>
            Request a change
          </Button>
        ) : canEdit && !editing ? (
          <Button
            size="sm"
            icon="edit"
            onClick={() => {
              setDraft(values);
              setTried(false);
              setEditing(true);
            }}
          >
            Edit
          </Button>
        ) : null}
      </div>
      <dl className={s.fields}>
        {sec.fields.map((f) => {
          const err = tried ? errors[f.key] : null;
          return (
            <div key={f.key} className={cx(s.field, f.type === 'textarea' && s.fieldWide)}>
              <dt className="body-xs text-secondary">{f.label}</dt>
              <dd>
                {editing && f.editable ? (
                  f.type === 'textarea' ? (
                    <TextArea aria-label={f.label} className={s.textarea} value={draft[f.key] ?? ''} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })} />
                  ) : (
                    <Input aria-label={f.label} type={f.type === 'email' || f.type === 'tel' ? f.type : 'text'} value={draft[f.key] ?? ''} onChange={(e) => setDraft({ ...draft, [f.key]: e.target.value })} />
                  )
                ) : values[f.key] ? (
                  <span className="body-sm text-primary">{values[f.key]}</span>
                ) : (
                  <span className="body-sm text-tertiary">Not added yet</span>
                )}
                {err && <span className="body-xs text-danger">{err}</span>}
                {f.hint && !err && <span className="body-xs text-tertiary">{f.hint}</span>}
              </dd>
            </div>
          );
        })}
      </dl>
      {editing && (
        <div className={s.row}>
          <Button
            size="sm"
            variant="primary"
            icon="check"
            onClick={() => {
              setTried(true);
              if (hasError) return;
              onSave(draft);
              setEditing(false);
            }}
          >
            Save
          </Button>
          <Button size="sm" onClick={() => setEditing(false)}>
            Cancel
          </Button>
        </div>
      )}
    </Card>
  );
}

/* ─────────────── Lists: qualifications, achievements, courses ─────────────── */
function ListCard({ list, onToast }: { list: ProfileList; onToast: (m: string) => void }) {
  const [items, setItems] = useState(list.items);
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [meta, setMeta] = useState('');
  return (
    <Card aria-label={list.title}>
      <div className={s.cardHead}>
        <h3 className="heading-sm text-primary">{list.title}</h3>
        {list.addLabel && !adding && (
          <Button size="sm" icon="plus" onClick={() => setAdding(true)}>
            {list.addLabel}
          </Button>
        )}
      </div>
      <ul className={s.list}>
        {items.map((it) => (
          <li key={it.title} className={s.listItem}>
            <span className={s.headText}>
              <span className="label-md text-primary">{it.title}</span>
              <span className="body-xs text-secondary">{it.meta}</span>
            </span>
          </li>
        ))}
      </ul>
      {adding && (
        <form
          className={s.addForm}
          onSubmit={(e) => {
            e.preventDefault();
            if (!title.trim()) return;
            setItems((x) => [...x, { title: title.trim(), meta: meta.trim() }]);
            onToast(`Added · ${title.trim()}`);
            setTitle('');
            setMeta('');
            setAdding(false);
          }}
        >
          <Input aria-label="Title" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <Input aria-label="Details" placeholder="Where and when, e.g. “IIT Madras · 2024”" value={meta} onChange={(e) => setMeta(e.target.value)} />
          <div className={s.row}>
            <Button type="submit" size="sm" variant="primary" disabled={!title.trim()}>
              Add
            </Button>
            <Button size="sm" onClick={() => setAdding(false)}>
              Cancel
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}

/* ─────────────── Documents ─────────────── */
function DocsCard({ docs, setDocs, onToast }: { docs: ProfileDoc[]; setDocs: (d: ProfileDoc[]) => void; onToast: (m: string, undo?: () => void) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [target, setTarget] = useState<string | null>(null);
  return (
    <Card aria-label="Documents">
      <div className={s.cardHead}>
        <div className={s.headText}>
          <h3 className="heading-sm text-primary">Documents</h3>
          <p className="body-xs text-secondary">PDF or image, up to 5 MB. The office that needs a document checks it, usually within 2 working days.</p>
        </div>
      </div>
      <ul className={s.list}>
        {docs.map((d) => {
          const b = DOC_BADGE[d.status];
          return (
            <li key={d.name} className={s.listItem}>
              <Icon name="file" size={16} className={s.docIcon} />
              <span className={s.headText}>
                <span className="label-md text-primary">{d.name}</span>
                <span className="body-xs text-secondary">{d.meta}</span>
              </span>
              <Badge tone={b.tone}>{b.label}</Badge>
              <Button
                size="sm"
                icon={d.status === 'missing' ? 'upload' : 'refresh'}
                onClick={() => {
                  setTarget(d.name);
                  fileRef.current?.click();
                }}
              >
                {d.status === 'missing' ? 'Upload' : 'Replace'}
              </Button>
            </li>
          );
        })}
      </ul>
      <input
        ref={fileRef}
        type="file"
        accept=".pdf,image/*"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f || !target) return;
          if (f.size > 5 * 1024 * 1024) {
            onToast(`${f.name} is over 5 MB. Try a smaller file.`);
            return;
          }
          const prev = docs;
          setDocs(docs.map((d) => (d.name === target ? { ...d, status: 'pending', meta: `${f.name} · uploaded just now · being checked` } : d)));
          onToast(`${target} uploaded · sent for checking`, () => setDocs(prev));
        }}
      />
    </Card>
  );
}

/* ─────────────── Account and privacy ─────────────── */
function AccountCard({ profile: p, onToast }: { profile: Profile; onToast: (m: string) => void }) {
  const [pwOpen, setPwOpen] = useState(false);
  const [pw, setPw] = useState({ cur: '', next: '', again: '' });
  const [tried, setTried] = useState(false);
  const [twoStep, setTwoStep] = useState(true);
  const [notes, setNotes] = useState(p.notifications);
  const [devices, setDevices] = useState(p.devices);
  const [visible, setVisible] = useState(true);
  const pwErr = !pw.cur ? 'Enter your current password' : pw.next.length < 8 ? 'Use at least 8 characters' : pw.next !== pw.again ? 'The new passwords don’t match' : null;

  return (
    <>
      <Card aria-label="Sign-in and security">
        <h3 className="heading-sm text-primary">Sign-in and security</h3>
        <div className={s.setting}>
          <span className={s.headText}>
            <span className="label-md text-primary">Password</span>
            <span className="body-xs text-secondary">Last changed 12 August 2026</span>
          </span>
          <Button size="sm" onClick={() => (setPw({ cur: '', next: '', again: '' }), setTried(false), setPwOpen(true))}>
            Change password
          </Button>
        </div>
        <div className={s.setting}>
          <span className={s.headText}>
            <span className="label-md text-primary">2-step verification</span>
            <span className="body-xs text-secondary">A code on {p.phone.replace(/\d(?=\d{4})/g, '•')} when you sign in on a new device</span>
          </span>
          <Switch label="2-step verification" checked={twoStep} onChange={(v) => (setTwoStep(v), onToast(v ? '2-step verification on' : '2-step verification off'))} />
        </div>
        <p className="label-sm text-secondary">Signed-in devices</p>
        <ul className={s.list}>
          {devices.map((d) => (
            <li key={d.name} className={s.listItem}>
              <Icon name={/iPhone|Pixel|app/.test(d.name) ? 'phone' : 'globe'} size={16} className={s.docIcon} />
              <span className={s.headText}>
                <span className="label-md text-primary">{d.name}</span>
                <span className="body-xs text-secondary">{d.meta}</span>
              </span>
              {d.current ? (
                <Badge tone="info">This device</Badge>
              ) : (
                <Button size="sm" onClick={() => (setDevices((x) => x.filter((y) => y !== d)), onToast(`Signed out of ${d.name}`))}>
                  Sign out
                </Button>
              )}
            </li>
          ))}
        </ul>
      </Card>

      <Card aria-label="Notifications">
        <h3 className="heading-sm text-primary">Notifications</h3>
        {notes.map((n) => (
          <div key={n.id} className={s.setting}>
            <span className={s.headText}>
              <span className="label-md text-primary">{n.label}</span>
              <span className="body-xs text-secondary">{n.meta}</span>
            </span>
            <Switch label={n.label} checked={n.on} onChange={(v) => setNotes((x) => x.map((y) => (y.id === n.id ? { ...y, on: v } : y)))} />
          </div>
        ))}
      </Card>

      <Card aria-label="Privacy">
        <h3 className="heading-sm text-primary">Privacy</h3>
        <div className={s.setting}>
          <span className={s.headText}>
            <span className="label-md text-primary">Show my photo and bio to {p.idLabel === 'Roll number' ? 'classmates' : 'students'}</span>
            <span className="body-xs text-secondary">Your name and email are always visible to people in your courses</span>
          </span>
          <Switch label="Show my photo and bio" checked={visible} onChange={setVisible} />
        </div>
        <div className={s.setting}>
          <span className={s.headText}>
            <span className="label-md text-primary">Download my data</span>
            <span className="body-xs text-secondary">Profile, marks, attendance and your KAI use record, as a ZIP file</span>
          </span>
          <Button size="sm" icon="download" onClick={() => onToast('Preparing your data · we’ll email a download link within 24 hours')}>
            Request download
          </Button>
        </div>
      </Card>

      <Dialog
        open={pwOpen}
        onClose={() => setPwOpen(false)}
        title="Change password"
        description="You’ll stay signed in on this device. Other devices will be signed out."
        width={440}
        footer={
          <>
            <Button onClick={() => setPwOpen(false)}>Cancel</Button>
            <Button
              variant="primary"
              onClick={() => {
                setTried(true);
                if (pwErr) return;
                setPwOpen(false);
                setDevices((x) => x.filter((d) => d.current));
                onToast('Password changed · other devices signed out');
              }}
            >
              Change password
            </Button>
          </>
        }
      >
        <div className={s.pwForm}>
          <label className={s.pwField}>
            <span className="label-sm text-secondary">Current password</span>
            <Input aria-label="Current password" type="password" value={pw.cur} onChange={(e) => setPw({ ...pw, cur: e.target.value })} />
          </label>
          <label className={s.pwField}>
            <span className="label-sm text-secondary">New password</span>
            <Input aria-label="New password" type="password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
            <span className="body-xs text-tertiary">At least 8 characters</span>
          </label>
          <label className={s.pwField}>
            <span className="label-sm text-secondary">Type the new password again</span>
            <Input aria-label="Type the new password again" type="password" value={pw.again} onChange={(e) => setPw({ ...pw, again: e.target.value })} />
          </label>
          {tried && pwErr && (
            <p className="body-sm text-danger" role="alert">
              {pwErr}
            </p>
          )}
        </div>
      </Dialog>
    </>
  );
}
