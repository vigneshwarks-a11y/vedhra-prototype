import { facultyWatch, useFacultyWatches } from '@/layout/askKai/facultyWatch';
import { useCallback, useId, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge } from '@/components/primitives';
import { Card } from '@/components/composites';
import { Dialog, PageHeader, SegmentedControl, Switch, Tabs, Toast } from '@/components/controls';
import { ConnectorsTab, LogTab, UsageTab, WhereTab } from './AiSettingsTabs';
import { usePageBreadcrumb } from '@/layout/BreadcrumbContext';
import { useKaiLauncher } from '@/layout/KaiContext';
import {
  kaiCanUse,
  neverShared,
  permissions,
  personalise as personaliseCopy,
  writingStyles,
  type Memory,
  type Permission,
  type WritingStyle,
} from '@/data/kaiSettings.sample';
import { useKaiSettings, type KaiSettingsState } from './kaiSettingsStore';
import s from './KaiSettings.module.css';

const cx = (...c: (string | false | undefined)[]) => c.filter(Boolean).join(' ');

type ToastState = { message: string; tone?: 'neutral' | 'success'; undo?: () => void } | null;

type SettingsTab = 'kai' | 'connectors' | 'where' | 'log' | 'usage';
const TABS: { id: SettingsTab; label: string }[] = [
  { id: 'kai', label: 'Your KAI' },
  { id: 'connectors', label: 'Connectors' },
  { id: 'where', label: 'Where AI appears' },
  { id: 'log', label: 'KAI activity log' },
  { id: 'usage', label: 'Usage & policy' },
];

/** Turning a permission off is the significant direction: it gets an Undo. */
const PERMISSION_OFF: Record<string, string> = {
  draftMessages: 'KAI will no longer draft messages and announcements',
  draftMaterial: 'KAI will no longer draft course material and quizzes',
  suggestScores: 'KAI will no longer suggest scores',
};
const PERMISSION_ON: Record<string, string> = {
  draftMessages: 'KAI can draft messages and announcements',
  draftMaterial: 'KAI can draft course material and quizzes',
  suggestScores: 'KAI can suggest scores from your rubric',
};

/** F13 KAI settings (Figma 102:14491). Reached from the profile menu at the bottom of the sidebar. */
export function KaiSettings() {
  usePageBreadcrumb('Settings / KAI');
  useKaiLauncher({
    context: 'About KAI settings',
    suggestions: ['What can KAI see about my students?', 'Is my data used to train models?'],
  });

  const [settings, update] = useKaiSettings();
  const [toast, setToast] = useState<ToastState>(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const closeToast = useCallback(() => setToast(null), []);
  const [params, setParams] = useSearchParams();
  const tab: SettingsTab = (TABS.find((x) => x.id === params.get('tab'))?.id ?? 'kai') as SettingsTab;
  const setTab = (id: SettingsTab) => {
    const n = new URLSearchParams(params);
    if (id === 'kai') n.delete('tab');
    else n.set('tab', id);
    setParams(n, { replace: true });
  };

  /** Restore a snapshot of part of the settings (used by every Undo). */
  const restore = (patch: Partial<KaiSettingsState>) => () => {
    update(patch);
    setToast({ message: 'Change undone' });
  };

  const togglePersonalise = (on: boolean) => {
    update({ personalise: on });
    setToast(
      on
        ? { message: 'KAI can use your teaching data again', tone: 'success' }
        : {
            message: 'Personalisation off. KAI only answers general questions.',
            undo: restore({ personalise: true }),
          },
    );
  };

  const togglePermission = (p: Permission, on: boolean) => {
    if (p.locked) return;
    const before = settings.permissions;
    update((st) => ({ permissions: { ...st.permissions, [p.id]: on } }));
    setToast(
      on
        ? { message: PERMISSION_ON[p.id], tone: 'success' }
        : { message: PERMISSION_OFF[p.id], undo: restore({ permissions: before }) },
    );
  };

  const forget = (m: Memory) => {
    const before = settings.memories;
    update((st) => ({ memories: st.memories.filter((x) => x.id !== m.id) }));
    setToast({ message: 'KAI forgot this', undo: restore({ memories: before }) });
  };

  const clearAll = () => {
    const before = settings.memories;
    update({ memories: [] });
    setConfirmClear(false);
    setToast({
      message: `Cleared ${before.length} ${before.length === 1 ? 'memory' : 'memories'}`,
      undo: restore({ memories: before }),
    });
  };

  const pickStyle = (id: WritingStyle) => {
    if (id === settings.writingStyle) return;
    update({ writingStyle: id });
    const label = writingStyles.find((w) => w.id === id)?.label.toLowerCase();
    setToast({ message: `New drafts will use a ${label} style`, tone: 'success' });
  };

  return (
    <div className={s.page}>
      <div className={s.header}>
        <PageHeader
          title="KAI settings"
          subtitle="What KAI can use, and where"
        />
        <Tabs items={TABS} value={tab} onChange={setTab} label="AI settings sections" />
      </div>

      {tab === 'where' && <WhereTab onToast={setToast} onOpenLog={() => setTab('log')} />}
      {tab === 'connectors' && <ConnectorsTab />}
      {tab === 'log' && <LogTab />}
      {tab === 'usage' && <UsageTab onToast={setToast} />}

      {tab === 'kai' && (
      <div className={s.grid}>
        <div className={s.column}>
          <PersonaliseCard on={settings.personalise} onChange={togglePersonalise} />

          <WatchingCard onToast={setToast} />

          <Card className={s.card} aria-labelledby="kai-permissions">
            <h2 id="kai-permissions" className="heading-sm text-primary">
              Permissions
            </h2>
            {permissions.map((p) => (
              <PermissionRow
                key={p.id}
                permission={p}
                on={p.locked ? false : settings.permissions[p.id]}
                onChange={(v) => togglePermission(p, v)}
              />
            ))}
          </Card>
        </div>

        <div className={s.column}>
          <Card className={s.card} aria-labelledby="kai-memory">
            <h2 id="kai-memory" className="heading-sm text-primary">
              What KAI remembers
            </h2>
            {settings.memories.length > 0 ? (
              <ul className={s.memoryList}>
                {settings.memories.map((m) => (
                  <li key={m.id} className={s.memoryItem}>
                    <span className={cx('body-sm text-primary', s.memoryText)}>{m.text}</span>
                    <button
                      type="button"
                      className={s.forget}
                      aria-label={`Forget “${m.text}”`}
                      title="Forget this"
                      onClick={() => forget(m)}
                    >
                      <Icon name="close" size={14} />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={cx('body-sm text-secondary', s.memoryEmpty)}>
                KAI doesn’t remember anything about you yet. It learns from the drafts you edit.
              </p>
            )}
            <div className={s.memoryFooter}>
              <Button
                size="sm"
                onClick={() => setConfirmClear(true)}
                disabled={settings.memories.length === 0}
                aria-describedby={settings.memories.length === 0 ? 'kai-memory-empty' : undefined}
              >
                Clear all memory
              </Button>
              {settings.memories.length === 0 && (
                <span id="kai-memory-empty" className="body-xs text-tertiary">
                  Nothing to clear
                </span>
              )}
            </div>
          </Card>

          <Card className={s.card} aria-labelledby="kai-style">
            <h2 id="kai-style" className="heading-sm text-primary">
              Writing style for drafts
            </h2>
            <SegmentedControl
              label="Writing style for drafts"
              className={s.styleSeg}
              items={writingStyles}
              value={settings.writingStyle}
              onChange={pickStyle}
            />
          </Card>
        </div>
      </div>

      )}

      <Dialog
        open={confirmClear}
        onClose={() => setConfirmClear(false)}
        title="Clear all memory?"
        description={`KAI will forget the ${settings.memories.length} things it has learned about how you teach and write. Your courses and records are not affected.`}
        footer={
          <>
            <Button onClick={() => setConfirmClear(false)}>Cancel</Button>
            <Button variant="danger" onClick={clearAll}>
              Clear memory
            </Button>
          </>
        }
      />

      {toast && (
        <Toast
          message={toast.message}
          tone={toast.tone}
          onClose={closeToast}
          action={toast.undo ? { label: 'Undo', onClick: toast.undo } : undefined}
        />
      )}
    </div>
  );
}

function PersonaliseCard({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  const titleId = useId();
  return (
    <Card className={s.card} aria-labelledby={titleId}>
      <div className={s.row}>
        <div className={s.rowText}>
          <h2 id={titleId} className="label-md text-primary">
            {personaliseCopy.title}
          </h2>
          <p className="body-xs text-secondary">{personaliseCopy.meta}</p>
        </div>
        <Switch checked={on} onChange={onChange} label={personaliseCopy.title} />
      </div>
      <div className={s.lists}>
        <div className={cx(s.listBox, !on && s.listBoxOff)}>
          <h3 className="label-md text-primary">KAI can use</h3>
          <ul className={s.list}>
            {kaiCanUse.map((item) => (
              <li key={item} className={s.listItem}>
                <span className={cx(s.listIcon, s.iconYes)}>
                  <Icon name="check" size={14} />
                </span>
                <span className="body-sm text-secondary">{item}</span>
              </li>
            ))}
          </ul>
          {!on && (
            <p className={cx('body-xs text-secondary', s.offNote)}>
              Off. KAI does not use any of this until you turn personalisation back on.
            </p>
          )}
        </div>
        <div className={s.listBox}>
          <h3 className="label-md text-primary">Never shared with KAI</h3>
          <ul className={s.list}>
            {neverShared.map((item) => (
              <li key={item} className={s.listItem}>
                <span className={cx(s.listIcon, s.iconNo)}>
                  <Icon name="close" size={14} />
                </span>
                <span className="body-sm text-secondary">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </Card>
  );
}

function PermissionRow({ permission: p, on, onChange }: { permission: Permission; on: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className={cx(s.row, s.permRow, p.locked && s.rowLocked)}>
      <div className={s.rowText}>
        <p className={cx('label-md text-primary', s.rowTitle)}>{p.title}</p>
        <p className="body-xs text-secondary">{p.meta}</p>
      </div>
      {p.locked && <Badge>Locked</Badge>}
      <span className={s.switchWrap} title={p.locked ? 'Locked off. KAI never sends or publishes on its own.' : undefined}>
        <Switch checked={on} onChange={onChange} label={p.title} locked={p.locked} />
      </span>
    </div>
  );
}

/** What KAI is following through on (added from any “… with KAI” chat with “Now, and keep an eye on it”). */
function WatchingCard({ onToast }: { onToast: (t: { message: string; undo?: () => void }) => void }) {
  const all = useFacultyWatches();
  const live = all.filter((w) => !w.stopped);
  return (
    <Card className={s.card} aria-labelledby="kai-watching">
      <h2 id="kai-watching" className="heading-sm text-primary">
        What KAI is watching · {live.length}
      </h2>
      {live.length === 0 ? (
        <p className="body-sm text-secondary">Nothing right now. In any “… with KAI” chat, choose “Now, and keep an eye on it” and KAI follows through for you.</p>
      ) : (
        <ul className={s.watchList}>
          {live.map((w) => (
            <li key={w.id} className={s.watchRow}>
              <span className={s.watchText}>
                <span className="label-md text-primary">{w.label}</span>
                <span className="body-xs text-secondary">{w.follow}</span>
                <span className="body-xs text-tertiary">Since {w.created}</span>
              </span>
              <button
                type="button"
                className="label-sm text-link"
                style={{ border: 0, background: 'none', cursor: 'pointer' }}
                onClick={() => {
                  facultyWatch.stop(w.id);
                  onToast({ message: `Stopped watching: ${w.label}`, undo: () => facultyWatch.resume(w.id) });
                }}
              >
                Stop
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="body-xs text-tertiary">KAI tells you before it does anything new. Every follow-up is in the activity log.</p>
    </Card>
  );
}
