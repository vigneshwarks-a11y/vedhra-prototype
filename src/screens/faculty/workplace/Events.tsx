import { useCallback, useEffect, useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { Dialog, EmptyState, Input, KaiPromptBar, PageHeader, SelectField, Tabs, TextArea, Toast } from '@/components/controls';
import { KaiTaskButton } from '@/screens/shared/kaiTask/KaiTaskButton';
import { PickBanner, pickStyles } from '@/components/kai/PickBanner';
import { KaiTaskPanel } from '@/components/kai/KaiTaskPanel';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import {
  abstractDraft,
  abstractDraftSource,
  abstractSteps,
  eventTypeLabel,
  events,
  eventsPrompts,
  scholars,
  type EventType,
  type FacultyEvent,
} from '@/data/events.sample';
import { EventRegisterDialog, type RegisterChoice } from './EventRegisterDialog';
import s from './Events.module.css';
import { useActed } from './eventActed';
import { Link } from 'react-router-dom';

type Tab = 'foryou' | 'all' | 'registered';
type TypeFilter = 'all' | EventType;
type ToastState = { message: string; tone?: 'success' | 'neutral'; undo?: () => void };
type DraftPhase = 'closed' | 'working' | 'ready';

const LAUNCHER = { context: 'About Events', suggestions: ['Which events fit my research?', 'What is on this week?'] as [string, string] };
const DRAFT_PROMPT = 'Draft an abstract for the conference';
const STEP_MS = 800;

const TYPE_OPTIONS: { value: TypeFilter; label: string }[] = [
  { value: 'all', label: 'All types' },
  ...(Object.keys(eventTypeLabel) as EventType[]).map((t) => ({ value: t, label: eventTypeLabel[t] })),
];

const words = (t: string) => (t.trim() ? t.trim().split(/\s+/).length : 0);

/** F11 Events (Figma 88:6910). Tabs, featured conference, event cards, KAI abstract draft. */
export function Events() {
  const { ask } = useKai();
  useKaiLauncher(LAUNCHER);

  const [tab, setTab] = useState<Tab>('foryou');
  const [query, setQuery] = useState('');
  const [type, setType] = useState<TypeFilter>('all');
  const [acted, setActed] = useActed();
  const [toast, setToast] = useState<ToastState | null>(null);
  const closeToast = useCallback(() => setToast(null), []);

  /* KAI abstract draft: KAI prepares, the faculty inserts, edits and saves. Nothing is submitted. */
  const [phase, setPhase] = useState<DraftPhase>('closed');
  const [step, setStep] = useState(0);
  const [mine, setMine] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  /** F11.1: the event whose Register dialog is open */
  const [registering, setRegistering] = useState<FacultyEvent | null>(null);

  useEffect(() => {
    if (phase !== 'working') return;
    if (step >= abstractSteps.length) {
      setPhase('ready');
      return;
    }
    const t = setTimeout(() => setStep((n) => n + 1), STEP_MS);
    return () => clearTimeout(t);
  }, [phase, step]);

  const startDraft = () => {
    setMine(saved);
    setStep(0);
    setPhase(saved ? 'ready' : 'working');
  };
  const closePanel = () => setPhase('closed');

  const onAsk = (q: string) => {
    if (q === DRAFT_PROMPT) startDraft();
    else ask(q);
  };

  /* ── Filtering ── */
  const isActed = (id: string) => acted.includes(id);
  const q = query.trim().toLowerCase();
  const matches = (e: FacultyEvent) =>
    (type === 'all' || e.type === type) && (!q || `${e.title} ${e.when} ${e.meta} ${eventTypeLabel[e.type]}`.toLowerCase().includes(q));
  const inTab = (e: FacultyEvent) => (tab === 'all' ? true : tab === 'foryou' ? !!e.forYou : isActed(e.id));
  const visible = events.filter((e) => inTab(e) && matches(e));
  const featured = visible.find((e) => e.featured);
  const [picked, setPicked] = useState<Record<string, boolean>>({});
  const grid = visible.filter((e) => !e.featured);
  const filtersOn = !!q || type !== 'all';

  const counts = {
    foryou: events.filter((e) => e.forYou && !e.featured).length,
    all: events.length,
    registered: acted.length,
  };

  /* ── Register / join / cancel, always with Undo. Events with a register form open the F11.1 dialog first. ── */
  const act = (e: FacultyEvent) => {
    if (e.register) setRegistering(e);
    else confirmAct(e);
  };
  const confirmAct = (e: FacultyEvent, choice?: RegisterChoice) => {
    setRegistering(null);
    const extras = choice
      ? [
          choice.abstract === 'draft' && 'abstract attached',
          choice.options.has('leave') && 'duty leave form opened',
          choice.options.has('calendar') && 'added to calendar',
          choice.options.has('scholars') && 'scholars told',
        ].filter(Boolean)
      : [];
    setActed((a) => (a.includes(e.id) ? a : [...a, e.id]));
    setToast({
      message: `${e.action.done} · ${e.title} (local)${extras.length ? `. ${extras.join(', ').replace(/^./, (c) => c.toUpperCase())}` : ''}`,
      tone: 'success',
      undo: () => {
        setActed((a) => a.filter((x) => x !== e.id));
        setToast({ message: 'Undone' });
      },
    });
  };
  const cancel = (e: FacultyEvent) => {
    setActed((a) => a.filter((x) => x !== e.id));
    setToast({
      message: `Cancelled · ${e.title}`,
      undo: () => {
        setActed((a) => (a.includes(e.id) ? a : [...a, e.id]));
        setToast({ message: `${e.action.done} again` });
      },
    });
  };

  return (
    <>
      <PageHeader
        title="Events"
        subtitle="Conferences, workshops, campus events"
        actions={
          <div className={s.headerTools}>
            <Input icon="search" aria-label="Search events" placeholder="Search events" width={240} value={query} onChange={(e) => setQuery(e.target.value)} type="search" />
            <SelectField<TypeFilter> label="Event type" value={type} onChange={setType} options={TYPE_OPTIONS} active={type !== 'all'} />
            <KaiTaskButton task="faculty-events" />
          </div>
        }
      />

      <KaiPromptBar prompts={eventsPrompts} onAsk={onAsk} topic="Events" />

      <Tabs<Tab>
        label="Events"
        value={tab}
        onChange={setTab}
        items={[
          { id: 'foryou', label: 'For you', count: counts.foryou },
          { id: 'all', label: 'All events', count: counts.all },
          { id: 'registered', label: 'Registered', count: counts.registered },
        ]}
      />

      {featured && (
        <PickBanner
          id="ev-picks"
          title="Picked for you"
          sub="From your research area, your teaching load and your next appraisal"
          cards={[
            {
              id: featured.id,
              label: 'Fits your research',
              tone: 'amber',
              icon: 'book',
              title: featured.title,
              meta: featured.when,
              why: 'A working-memory track that matches Cognitive Psychology and Priya N’s thesis.',
              foot: 'Abstract due 18 Dec',
              actions: (
                <>
                  <button type="button" className={`label-sm ${pickStyles.link}`} onClick={startDraft}>
                    {saved ? 'Open abstract' : 'Draft abstract'}
                  </button>
                  <button type="button" className={`label-sm ${pickStyles.btn} ${isActed(featured.id) ? pickStyles.btnOn : ''}`} onClick={() => (isActed(featured.id) ? cancel(featured) : act(featured))}>
                    {isActed(featured.id) ? `✓ ${featured.action.done}` : featured.action.label}
                  </button>
                </>
              ),
            },
            {
              id: 'icssr',
              label: 'Grant call',
              tone: 'coral',
              icon: 'wallet',
              title: 'ICSSR Major Research Project',
              meta: 'Up to ₹20 lakh · 2 years · apply by 31 Jan 2027',
              why: 'Fits your attention-load study; needs a co-investigator and a 5-page proposal.',
              foot: 'Rolling review',
              actions: (
                <>
                  <button type="button" className={`label-sm ${pickStyles.btn} ${picked.icssr ? pickStyles.btnOn : ''}`} aria-pressed={!!picked.icssr} onClick={() => setPicked((x) => ({ ...x, icssr: !x.icssr }))}>
                    {picked.icssr ? '✓ Saved' : 'Save'}
                  </button>
                </>
              ),
            },
            {
              id: 'fdp',
              label: 'Counts for CAS',
              tone: 'mint',
              icon: 'check',
              title: 'AICTE ATAL FDP: AI in assessment',
              meta: '14 to 18 Dec · online · 5 days, 16:00 to 18:00',
              why: 'Gives the FDP your next CAS stage still needs, and it starts after your last class each day.',
              foot: '120 seats · 38 left',
              actions: (
                <button type="button" className={`label-sm ${pickStyles.btn} ${picked.fdp ? pickStyles.btnOn : ''}`} aria-pressed={!!picked.fdp} onClick={() => setPicked((x) => ({ ...x, fdp: !x.fdp }))}>
                  {picked.fdp ? '✓ Registered' : 'Register'}
                </button>
              ),
            },
          ]}
        />
      )}
      <div className={s.columns}>
        <div className={s.col} role="tabpanel" aria-label={tab === 'foryou' ? 'For you' : tab === 'all' ? 'All events' : 'Registered'}>

          {grid.length > 0 && (
            <ul className={s.grid} aria-label="Events">
              {grid.map((e) => (
                <li key={e.id}>
                  <EventCard event={e} done={isActed(e.id)} onAct={() => act(e)} onCancel={() => cancel(e)} />
                </li>
              ))}
            </ul>
          )}

          {!featured && grid.length === 0 && (
            <Card className={s.emptyCard}>
              {filtersOn ? (
                <EmptyState
                  icon="search"
                  title="No events match"
                  body="Try another search or event type."
                  action={
                    <Button
                      size="sm"
                      onClick={() => {
                        setQuery('');
                        setType('all');
                      }}
                    >
                      Clear filters
                    </Button>
                  }
                />
              ) : (
                <EmptyState
                  icon="event"
                  title="Nothing registered yet"
                  body="Events you register for, join or add to your calendar show up here."
                  action={
                    <Button size="sm" onClick={() => setTab('all')}>
                      Browse all events
                    </Button>
                  }
                />
              )}
            </Card>
          )}
        </div>

      </div>

      <AbstractPanel
        phase={phase}
        step={step}
        mine={mine}
        setMine={setMine}
        onClose={closePanel}
        onSave={(text) => {
          const before = saved;
          setSaved(text);
          setPhase('closed');
          setToast({
            message: 'Abstract draft saved',
            tone: 'success',
            undo: () => {
              setSaved(before);
              setToast({ message: 'Save undone' });
            },
          });
        }}
      />

      {registering?.register && (
        <EventRegisterDialog
          key={registering.id}
          event={{ ...registering, register: registering.register }}
          savedAbstractWords={saved ? words(saved) : null}
          onClose={() => setRegistering(null)}
          onRegister={(choice) => confirmAct(registering, choice)}
        />
      )}
      <ShareDialog
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        onShare={(names) => {
          setShareOpen(false);
          setToast({ message: `Shared with ${names.length === 1 ? names[0] : `${names.length} scholars`} (local)`, tone: 'success' });
        }}
      />

      {toast && (
        <Toast message={toast.message} tone={toast.tone} onClose={closeToast} action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined} />
      )}
    </>
  );
}

function EventCard({ event: e, done, onAct, onCancel }: { event: FacultyEvent; done: boolean; onAct: () => void; onCancel: () => void }) {
  return (
    <article className={s.eventCard} aria-label={e.title}>
      <div className={s.metaRow}>
        <Badge>{eventTypeLabel[e.type].toUpperCase()}</Badge>
        {done && <Badge tone="success">{e.action.done}</Badge>}
      </div>
      <h3 className="heading-sm text-primary">
        <Link className={s.titleLink} to={`/events/${e.id}`}>
          {e.title}
        </Link>
      </h3>
      <p className={s.when}>
        <Icon name="calendar" size={14} />
        <span className="body-xs text-secondary">{e.when}</span>
      </p>
      <p className="body-xs text-secondary">{e.meta}</p>
      {e.why && (
        <p className={`body-xs ${s.why}`}>
          <Icon name="sparkles" size={12} />
          <span>{e.why}</span>
        </p>
      )}
      <div className={s.cardAction}>
        {done ? (
          <Button size="sm" onClick={onCancel}>
            {e.action.undo}
          </Button>
        ) : (
          <Button size="sm" onClick={onAct}>
            {e.action.label}
          </Button>
        )}
      </div>
    </article>
  );
}

function AbstractPanel({
  phase,
  mine,
  setMine,
  onClose,
  onSave,
}: {
  phase: DraftPhase;
  step: number;
  mine: string | null;
  setMine: (t: string | null) => void;
  onClose: () => void;
  onSave: (text: string) => void;
}) {
  const text = mine ?? abstractDraft;
  const n = words(text);
  const over = n > 250;
  const reopened = phase === 'ready' && mine !== null;
  return (
    <KaiTaskPanel
      open={phase !== 'closed'}
      onClose={onClose}
      title="Abstract draft · National Psychology Conference"
      context="Events · uses your 2025 attention-load paper and the call for papers"
      command="Draft an abstract for the conference."
      intro={reopened ? 'Here is the abstract you saved. I show what I used again; edit it below and save when ready. Nothing is submitted from here.' : undefined}
      steps={abstractSteps.map((t) => ({ text: t }))}
      resultTitle="Abstract · due 18 Dec · 250 words max"
      preview={
        <>
          <div className={s.editorHead}>
            <label htmlFor="abstract-editor" className="label-md text-primary">
              Your abstract
            </label>
            <span className={`body-xs tabular ${over ? 'text-danger' : 'text-tertiary'}`}>
              {n} of 250 words{over ? ' · too long' : ''}
            </span>
          </div>
          <TextArea id="abstract-editor" aria-label="Your abstract" className={s.editor} value={text} onChange={(e) => setMine(e.target.value)} />
          <p className="body-xs text-tertiary">{abstractDraftSource}. Edit freely.</p>
        </>
      }
      confirmLabel="Save draft"
      blocked={!text.trim() || over}
      onConfirm={() => onSave(text)}
      followUps={[
        { label: 'Why this structure?', reply: 'Calls for papers in this track ask for background, method, results and implications in that order. I kept each to two or three sentences so you stay under 250 words.' },
        { label: 'What happens when I save?', reply: 'Submit it yourself on the conference portal; KAI never submits.' },
      ]}
      footnote="Submit it yourself on the conference portal; KAI never submits."
    />
  );
}

function ShareDialog({ open, onClose, onShare }: { open: boolean; onClose: () => void; onShare: (names: string[]) => void }) {
  const [picked, setPicked] = useState<string[]>(['s1']);
  const [note, setNote] = useState('The National Psychology Conference has a working memory track and a poster call. Abstracts are due 18 Dec. Worth a look for your thesis.');
  const names = useMemo(() => scholars.filter((x) => picked.includes(x.id)).map((x) => x.name), [picked]);
  const toggle = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title="Share with scholars"
      description="National Psychology Conference · 14–16 Jan · IIT Bombay"
      width={480}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" icon="send" disabled={!picked.length} title={picked.length ? undefined : 'Pick at least one scholar'} onClick={() => onShare(names)}>
            {picked.length ? `Share with ${picked.length} scholar${picked.length === 1 ? '' : 's'}` : 'Pick a scholar'}
          </Button>
        </>
      }
    >
      <div className={s.form}>
        <fieldset className={s.fieldset}>
          <legend className="label-md text-primary">Scholars</legend>
          {scholars.map((x) => (
            <label key={x.id} className={s.choice}>
              <Checkbox aria-label={x.name} checked={picked.includes(x.id)} onChange={() => toggle(x.id)} />
              <span className={s.rowText}>
                <span className="label-md text-primary">{x.name}</span>
                <span className="body-xs text-secondary">{x.meta}</span>
              </span>
            </label>
          ))}
        </fieldset>
        <label htmlFor="share-note" className="label-md text-primary">
          Note
        </label>
        <TextArea id="share-note" aria-label="Note to scholars" rows={3} value={note} onChange={(e) => setNote(e.target.value)} />
        <p className="body-xs text-tertiary">Sent from you, not KAI. Saved locally in this prototype.</p>
      </div>
    </Dialog>
  );
}
