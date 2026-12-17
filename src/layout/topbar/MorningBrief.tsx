import { useCallback, useEffect, useId, useMemo, useRef, useState, type RefObject } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Checkbox } from '@/components/Checkbox';
import { SegmentedControl, SidePanel, Switch, Toast } from '@/components/controls';
import { Icon } from '@/components/Icon';
import { IconButton } from '@/components/primitives';
import { usePortal } from '../PortalContext';
import { buildBrief } from '@/screens/faculty/home/homeBrief';
import { TODAY } from '@/screens/faculty/home/dateScope';
import { BRIEF_AREAS, BRIEF_FIRST_NAME, type BriefItem } from '@/data/homeBrief.sample';
import {
  closeBriefPopup,
  closeTune,
  openTune,
  saveBriefSettings,
  sourceList,
  useBriefState,
  visibleItems,
  type BriefContent,
  type BriefSettings,
} from './briefStore';
import s from './morningBrief.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

/** KAI source line under the brief: what KAI read and when. */
function sourceLine(content: BriefContent, items: BriefItem[], withRefresh: boolean) {
  const from = sourceList(items, 'your timetable');
  if (content.kind === 'past') return `Generated ${content.updated} on ${content.shortDate} · from ${from}`;
  if (content.kind === 'future') return `Briefs are prepared each morning at ${content.updated}`;
  return `Updated ${content.updated} · from ${from}${withRefresh && content.nextRefresh ? ` · next refresh ${content.nextRefresh}` : ''}`;
}

function menuTitle(content: BriefContent) {
  if (content.kind === 'today') return 'Your morning brief';
  if (content.kind === 'past') return `Brief for ${content.shortDate}`;
  return `Morning brief · ${content.shortDate}`;
}

/**
 * Morning brief in the top bar. Shown only while Home publishes a brief (Home is the only screen whose
 * frames carry the pill). Pill + dropdown (F01h), login pop-up (F01g), Tune sheet (F01i).
 */
export function MorningBrief() {
  const { content: published, settings, popup, tune } = useBriefState();
  // Pill on every screen: Home publishes the brief for its selected date; elsewhere show today's brief.
  const { phase } = usePortal();
  const fallback = useMemo(() => buildBrief(phase, TODAY), [phase]);
  const content = published ?? fallback;
  const items = visibleItems(content, settings);
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const closeToast = useCallback(() => setToast(null), []);
  const wrapRef = useRef<HTMLDivElement>(null);
  const pillRef = useRef<HTMLButtonElement>(null);
  const menuId = useId();
  const { pathname } = useLocation();

  const close = useCallback((refocus: boolean) => {
    setOpen(false);
    if (refocus) pillRef.current?.focus();
  }, []);

  // Leaving the page closes the dropdown and the pop-up (compares paths so StrictMode re-runs don't close it)
  const lastPath = useRef(pathname);
  useEffect(() => {
    if (lastPath.current === pathname) return;
    lastPath.current = pathname;
    setOpen(false);
    closeBriefPopup();
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        close(true);
      }
    };
    const onDown = (e: MouseEvent) => !wrapRef.current?.contains(e.target as Node) && close(false);
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [open, close]);

  if (!content) return null;
  const count = content.kind === 'future' ? 0 : items.length;

  return (
    <>
      <div
        ref={wrapRef}
        className={s.wrap}
        onBlur={(e) => {
          if (open && e.relatedTarget && !wrapRef.current?.contains(e.relatedTarget as Node)) close(false);
        }}
      >
        <button
          ref={pillRef}
          type="button"
          className={cx(s.pill, open && s.pillOpen)}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          aria-label={count ? `Morning brief, ${count} ${count === 1 ? 'item' : 'items'}` : 'Morning brief'}
          onClick={() => setOpen((v) => !v)}
        >
          <Icon name="sparkles" size={14} />
          <span className={cx('label-sm', s.pillLabel)}>Morning brief</span>
          {count > 0 && (
            <span className={cx('label-sm', s.count)} aria-hidden="true">
              {count}
            </span>
          )}
        </button>

        {open && (
          <div id={menuId} className={s.menu} role="dialog" aria-labelledby={`${menuId}-title`}>
            <div className={s.menuHead}>
              <Icon name="sparkles" size={14} />
              <p id={`${menuId}-title`} className="label-md text-ai">
                {menuTitle(content)}
              </p>
              <button
                type="button"
                className={cx('label-sm', s.linkButton)}
                onClick={() => {
                  setOpen(false);
                  openTune();
                }}
              >
                Tune
              </button>
            </div>
            <BriefRows content={content} items={items} settings={settings} onPick={() => setOpen(false)} />
            {content.kind !== 'future' && <p className="body-xs text-tertiary">{sourceLine(content, items, true)}</p>}
          </div>
        )}
      </div>

      {popup && content.kind === 'today' && <LoginPopup content={content} items={items} settings={settings} returnFocus={pillRef} />}
      <TunePanel
        open={tune}
        settings={settings}
        onSaved={(msg) => {
          setToast(msg);
          requestAnimationFrame(() => pillRef.current?.focus());
        }}
      />
      {toast && <Toast tone="success" message={toast} onClose={closeToast} />}
    </>
  );
}

/* ── Dropdown rows: each opens its screen ── */
function BriefRows({ content, items, settings, onPick }: { content: BriefContent; items: BriefItem[]; settings: BriefSettings; onPick: () => void }) {
  const detailed = settings.length === 'detailed';
  if (content.kind === 'future') {
    return <p className={cx('body-sm text-secondary', s.empty)}>Briefs are prepared each morning at {content.updated}. Come back on {content.shortDate} to see this one.</p>;
  }
  return (
    <>
      {content.note && <p className="body-sm text-secondary">{content.note}</p>}
      {items.length === 0 ? (
        !content.note && <p className={cx('body-sm text-secondary', s.empty)}>Nothing in your focus areas needs you. Turn on more areas in Tune.</p>
      ) : (
        <ul className={s.rows}>
          {items.map((it) => (
            <li key={it.id}>
              <Link to={it.action.to} className={s.row} onClick={onPick}>
                <span className={s.rowText}>
                  <span className="label-md text-primary">{it.title}</span>
                  <span className="body-xs text-secondary">{it.meta}</span>
                  {detailed && <span className="body-xs text-secondary">{it.detail}</span>}
                  {detailed && (
                    <span className={cx('body-xs', s.itemSource)}>
                      <Icon name="sparkles" size={12} />
                      From {it.source}
                    </span>
                  )}
                </span>
                <Icon name="chevron-right" size={16} />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/* ── Focus trap for the pop-up (same behaviour as the shared Dialog) ── */
function useTrap(ref: RefObject<HTMLDivElement>, onClose: () => void, returnFocus: RefObject<HTMLElement>) {
  useEffect(() => {
    const box = ref.current;
    const els = () =>
      box ? [...box.querySelectorAll<HTMLElement>('button, [href], input, [tabindex]:not([tabindex="-1"])')].filter((el) => !el.hasAttribute('disabled')) : [];
    // Start on the main action so Enter starts the day
    (box?.querySelector<HTMLElement>('[data-autofocus]') ?? els()[0])?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'Tab') {
        const list = els();
        if (!list.length) return;
        const first = list[0];
        const last = list[list.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    document.body.dataset.overlay = String(Number(document.body.dataset.overlay ?? 0) + 1);
    const target = returnFocus.current;
    return () => {
      document.removeEventListener('keydown', onKey);
      const left = Number(document.body.dataset.overlay ?? 1) - 1;
      if (left > 0) document.body.dataset.overlay = String(left);
      else delete document.body.dataset.overlay;
      target?.focus();
    };
  }, [ref, onClose, returnFocus]);
}

/* ── F01g: pops up once per session when Home first shows today ── */
function LoginPopup({ content, items, settings, returnFocus }: { content: BriefContent; items: BriefItem[]; settings: BriefSettings; returnFocus: RefObject<HTMLElement> }) {
  const ref = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const navigate = useNavigate();
  useTrap(ref, closeBriefPopup, returnFocus);
  const n = items.length;
  const detailed = settings.length === 'detailed';
  const things = n === 0 ? 'nothing needs you yet' : `${n} ${n === 1 ? 'thing' : 'things'} ${content.firstClass ? `before your ${content.firstClass} class` : 'for today'}`;

  return (
    <div className={s.scrim} onMouseDown={(e) => e.target === e.currentTarget && closeBriefPopup()}>
      <div ref={ref} className={s.popup} role="dialog" aria-modal="true" aria-labelledby={titleId}>
        <div className={s.popupHead}>
          <span className={s.popupIcon} aria-hidden="true">
            <Icon name="sparkles" size={16} />
          </span>
          <div className={s.popupTitle}>
            <h2 id={titleId} className="heading-lg text-primary">
              Good morning, {BRIEF_FIRST_NAME}
            </h2>
            <p className="body-sm text-secondary">
              {content.longDate} · Your morning brief · {things}
            </p>
          </div>
          <IconButton icon="close" iconSize={16} aria-label="Close morning brief" onClick={closeBriefPopup} />
        </div>

        {n === 0 ? (
          <p className="body-sm text-secondary">Nothing in your focus areas needs you this morning. Turn on more areas in Tune brief.</p>
        ) : (
          <ol className={s.items}>
            {items.map((it, i) => (
              <li key={it.id} className={s.item}>
                <span className={cx('label-sm', s.num)} aria-hidden="true">
                  {i + 1}
                </span>
                <span className={s.rowText}>
                  <span className="label-md text-primary">{it.title}</span>
                  <span className="body-xs text-secondary">{it.meta}</span>
                  {detailed && <span className="body-xs text-secondary">{it.detail}</span>}
                  {detailed && (
                    <span className={cx('body-xs', s.itemSource)}>
                      <Icon name="sparkles" size={12} />
                      From {it.source}
                    </span>
                  )}
                </span>
                <Button
                  size="sm"
                  className={s.itemButton}
                  onClick={() => {
                    closeBriefPopup();
                    navigate(it.action.to);
                  }}
                >
                  {it.action.label}
                </Button>
              </li>
            ))}
          </ol>
        )}

        <p className="body-xs text-tertiary">{sourceLine(content, items, false)}</p>

        <label className={s.check}>
          <Checkbox
            aria-label="Don’t show on login, keep it in the header"
            checked={settings.show === 'header'}
            onChange={(e) => saveBriefSettings({ ...settings, show: e.target.checked ? 'header' : 'login' })}
          />
          <span className="body-sm text-secondary">Don’t show on login · keep it in the header</span>
        </label>

        <div className={s.actions}>
          <Button icon="settings" onClick={openTune}>
            Tune brief
          </Button>
          <Button variant="primary" onClick={closeBriefPopup} data-autofocus>
            Start my day
          </Button>
        </div>
      </div>
    </div>
  );
}

/* ── F01i: Tune sheet. Edits a copy; Save applies and persists in this browser. ── */
function TunePanel({ open, settings, onSaved }: { open: boolean; settings: BriefSettings; onSaved: (msg: string) => void }) {
  const [draft, setDraft] = useState(settings);
  useEffect(() => {
    if (open) setDraft(settings);
  }, [open, settings]);

  const anyArea = Object.values(draft.areas).some(Boolean);
  const save = () => {
    const changed = JSON.stringify(draft) !== JSON.stringify(settings);
    saveBriefSettings(draft);
    closeTune();
    onSaved(changed ? 'Morning brief updated' : 'No changes to your morning brief');
  };

  return (
    <SidePanel
      open={open}
      onClose={closeTune}
      width={440}
      title={
        <div className={s.tuneTitle}>
          <h2 className="heading-lg text-primary">Tune your morning brief</h2>
          <p className="body-sm text-secondary">Choose what KAI looks at each morning</p>
        </div>
      }
    >
      <div className={s.tuneBody}>
        <p className="caption-overline text-tertiary">Focus areas</p>
        {BRIEF_AREAS.map((a) => (
          <div key={a.id} className={s.areaRow}>
            <span className={s.areaText}>
              <span className="label-md text-primary">{a.label}</span>
              <span className="body-xs text-secondary">{a.description}</span>
            </span>
            <Switch
              label={a.label}
              checked={draft.areas[a.id]}
              onChange={(v) => setDraft((d) => ({ ...d, areas: { ...d.areas, [a.id]: v } }))}
            />
          </div>
        ))}

        <p className="caption-overline text-tertiary">How you see it</p>
        <p className="label-md text-primary">Show it</p>
        <SegmentedControl
          label="Show it"
          className={s.segmented}
          value={draft.show}
          onChange={(v) => setDraft((d) => ({ ...d, show: v }))}
          items={[
            { id: 'login', label: 'Pop up on login' },
            { id: 'header', label: 'Header only' },
          ]}
        />
        <p className="label-md text-primary">Length</p>
        <SegmentedControl
          label="Length"
          className={s.segmented}
          value={draft.length}
          onChange={(v) => setDraft((d) => ({ ...d, length: v }))}
          items={[
            { id: 'short', label: '3 items' },
            { id: 'detailed', label: 'Detailed' },
          ]}
        />
        <p className={cx('body-xs text-primary', s.note)}>KAI only uses your own teaching data. Turn a focus area off and it stops appearing tomorrow.</p>

        <div className={s.tuneActions}>
          {!anyArea && <p className="body-xs text-danger">Turn on at least one focus area to save.</p>}
          <Button onClick={closeTune}>Cancel</Button>
          <Button variant="primary" onClick={save} disabled={!anyArea}>
            Save
          </Button>
        </div>
      </div>
    </SidePanel>
  );
}
