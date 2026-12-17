import { useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Composer } from '@/components/kai/AgentWorkspace';
import { SegmentedControl } from '@/components/controls';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { AdminForYou } from '@/screens/admin/brief/briefActions';
import { useAdminRole } from '@/screens/admin/adminRole';
import { greetingFor, type HomeModel } from './kaiHomeData';
import { WeeklyBrief } from './WeeklyBrief';
import { ConnectSources } from './ConnectSources';
import s from './kaiHome.module.css';

export type HomeMode = 'kai' | 'overview';
const MODE_KEY = 'vedhra.home.mode.v1';
const loadMode = (): HomeMode => {
  try {
    return window.localStorage.getItem(MODE_KEY) === 'overview' ? 'overview' : 'kai';
  } catch {
    return 'kai';
  }
};

/** Home with a “KAI home | Overview” toggle: KAI home by default, the existing dashboard as Overview. */
export function HomeSwitch({ kai, overview }: { kai: React.ReactNode | ((openOverview: () => void) => React.ReactNode); overview: React.ReactNode }) {
  const [mode, setMode] = useState<HomeMode>(loadMode);
  const change = (m: HomeMode) => {
    setMode(m);
    try {
      window.localStorage.setItem(MODE_KEY, m);
    } catch {
      /* lasts for this visit only */
    }
  };
  return (
    <>
      <div className={s.toggleRow}>
        <SegmentedControl<HomeMode>
          label="Home view"
          value={mode}
          onChange={change}
          items={[
            { id: 'kai', label: 'KAI home' },
            { id: 'overview', label: 'Overview' },
          ]}
        />
      </div>
      {mode === 'kai' ? (typeof kai === 'function' ? kai(() => change('overview')) : kai) : overview}
    </>
  );
}

export type Chat = { id: string; title: string; where: string; at: number; turns: unknown[] };
export function recentChats(portal: string, limit = 3): Chat[] {
  try {
    const raw = JSON.parse(window.localStorage.getItem('vedhra.askKai.chats.v1') ?? '{}');
    return ((raw[portal]?.chats ?? []) as Chat[]).filter((c) => c.turns?.length).slice(0, limit);
  } catch {
    return [];
  }
}
export const when = (at: number) => {
  const t = new Date();
  t.setHours(0, 0, 0, 0);
  if (at >= t.getTime()) return 'Today';
  if (at >= t.getTime() - 86_400_000) return 'Yesterday';
  return new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
};

/** One brief-style card: tinted tile, title, a line under it, an InfoTip and an Open button. Same look on every KAI home. */
export function BriefCard({
  title,
  line,
  info,
  infoLabel,
  label = 'Daily brief',
  onOpen,
  openLabel = 'Open',
}: {
  title: string;
  line: string;
  info: React.ReactNode;
  infoLabel: string;
  label?: string;
  onOpen?: () => void;
  openLabel?: string;
}) {
  return (
    <div className={s.stack}>
      <section className={s.brief} aria-label={label}>
        <div className={s.briefHead}>
          <span className={s.tile} data-tone="ai" aria-hidden="true">
            <Icon name="sparkles" size={20} />
          </span>
          <div className={s.briefTitle}>
            <h2 className="heading-sm text-primary">{title}</h2>
            <p className="body-sm text-secondary">{line}</p>
          </div>
          <InfoTip label={infoLabel}>{info}</InfoTip>
          <Button variant="secondary" icon={null} onClick={onOpen}>
            {openLabel}
          </Button>
        </div>
      </section>
      <div className={s.peek} aria-hidden="true" />
    </div>
  );
}

function DailyBriefCard({ onOpen }: { onOpen?: () => void }) {
  return (
    <BriefCard
      title="Today’s brief is ready · 08:00"
      line="Support, intelligence, decisions"
      infoLabel="About the daily brief"
      info="KAI writes it from the help desk, the intelligence pages and the recommendations. Nothing is sent to anyone."
      onOpen={onOpen}
    />
  );
}

/** One “For you” card: tinted icon tile, title, one data line, full-width secondary button (a link, or a click handler). */
export function HomeCard({ tone, icon, title, line, cta, to, onClick }: { tone: string; icon: IconName; title: string; line: string; cta: string; to?: string; onClick?: () => void }) {
  return (
    <article className={s.card}>
      <span className={s.tile} data-tone={tone} aria-hidden="true">
        <Icon name={icon} size={20} />
      </span>
      <div className={s.cardText}>
        <h3 className="label-lg text-primary">{title}</h3>
        <p className="body-sm text-secondary">{line}</p>
      </div>
      <Button variant="secondary" to={to} onClick={onClick} className={s.cardBtn}>
        {cta}
      </Button>
    </article>
  );
}

/** “Recent chats” list; the caller says what tapping one does. */
export function RecentChats({ chats, onPick, onAll }: { chats: Chat[]; onPick: (c: Chat) => void; onAll?: () => void }) {
  return (
    <section className={s.section} aria-label="Recent chats">
      <div className={s.sectionHead}>
        <h2 className="heading-sm text-primary">Recent chats</h2>
        <span className={s.spacer} />
        {onAll && (
          <button type="button" className={`label-sm ${s.link}`} onClick={onAll}>
            All chats
          </button>
        )}
      </div>
      {chats.length ? (
        <ul className={s.recents}>
          {chats.map((c) => (
            <li key={c.id}>
              <button type="button" className={s.recent} onClick={() => onPick(c)}>
                <Icon name="message" size={16} />
                <span className="label-md text-primary">{c.title}</span>
                <span className="body-xs text-tertiary">{when(c.at)}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="body-sm text-tertiary">No chats yet</p>
      )}
    </section>
  );
}

export function KaiHome({ model, onOpenBrief }: { model: HomeModel; onOpenBrief?: () => void }) {
  const { ask, openPanel } = useKai();
  const launcher = useMemo(() => ({ context: 'Home', suggestions: model.suggestions, hidden: true }), [model.suggestions]);
  useKaiLauncher(launcher);
  const chats = useMemo(() => recentChats(model.portal), [model.portal]);
  const adminRole = useAdminRole();

  return (
    <div className={s.page}>
      <header className={s.greet}>
        <h1 className="heading-lg text-primary">
          {greetingFor()}, {model.firstName}.
        </h1>
        <p className="body-md text-secondary font-insight">{model.line}</p>
      </header>

      <div className={s.ask}>
        <Composer placeholder="Ask anything" label="Ask KAI" onSend={(q) => ask(q)} />
      </div>

      {model.portal === 'admin' ? <DailyBriefCard onOpen={onOpenBrief} /> : <WeeklyBrief model={model} />}

      {model.portal === 'faculty' && <ConnectSources portal={model.portal} />}

      {model.portal === 'admin' ? (
        <AdminForYou cards={model.cards} role={adminRole} />
      ) : (
        <section className={s.section} aria-label="For you today">
          <div className={s.sectionHead}>
            <h2 className="heading-sm text-primary">For you today</h2>
            <InfoTip label="How these are ordered">Overdue, unmarked and below-75% items come first. Taken from your own records.</InfoTip>
            <Button variant="secondary" size="sm" icon="settings" to={model.portal === 'student' ? '/student/brief/tune' : '/brief/tune'} className={s.tuneBtn}>
              Tune my brief
            </Button>
          </div>
          <div className={s.grid}>
            {model.cards.map((c) => (
              <HomeCard key={c.id} tone={c.tone} icon={c.icon} title={c.title} line={c.line} cta={c.cta} to={c.to} />
            ))}
          </div>
        </section>
      )}

      <RecentChats chats={chats} onPick={(c) => ask(c.title)} onAll={() => openPanel()} />
    </div>
  );
}
