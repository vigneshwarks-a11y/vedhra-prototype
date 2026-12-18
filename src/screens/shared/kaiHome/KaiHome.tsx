import { useMemo, useState } from 'react';
import { Button } from '@/components/Button';
import { Icon, type IconName } from '@/components/Icon';
import { InfoTip } from '@/components/InfoTip';
import { Composer } from '@/components/kai/AgentWorkspace';
import { SegmentedControl } from '@/components/controls';
import { useKai, useKaiLauncher } from '@/layout/KaiContext';
import { AdminForYou } from '@/screens/admin/brief/briefActions';
import { useAdminRole } from '@/screens/admin/adminRole';
import { prefsOf, useBrief } from '@/screens/admin/brief/briefStore';
import { GOAL_SUGGESTIONS, PERSONA_GOALS } from '@/data/admin/goals.sample';
import { inFocus } from '@/screens/admin/roleAccess';
import { greetingFor, type HomeModel } from './kaiHomeData';
import { WeeklyBrief } from './WeeklyBrief';
import { ConnectSources } from './ConnectSources';
import s from './kaiHome.module.css';

export type HomeMode = 'kai' | 'overview';
const MODE_KEY = 'vedhra.home.mode.v1';
/** Home always opens on KAI home first (17 Dec review); Overview is one click away and is not remembered. */
const loadMode = (): HomeMode => 'kai';

/** Back to KAI home (admin role switch: every role opens on its KAI home first). */
export function resetHomeMode() {
  try {
    window.localStorage.setItem(MODE_KEY, 'kai');
  } catch {
    /* storage unavailable */
  }
}

/** Home with a “KAI home | Overview” toggle: KAI home by default, the existing dashboard as Overview. */
export function HomeSwitch({
  kai,
  overview,
  overviewLabel = 'Overview',
}: {
  kai: React.ReactNode | ((openOverview: () => void) => React.ReactNode);
  overview: React.ReactNode;
  /** Label for the dashboard view; student and faculty call it Explore (meeting, 17 Dec 2026) */
  overviewLabel?: string;
}) {
  const [mode, setMode] = useState<HomeMode>(loadMode);
  const change = (m: HomeMode) => {
    setMode(m);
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
            { id: 'overview', label: overviewLabel },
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

/** Admin home: the business goals the brief follows, with progress, instead of a bare “brief is ready” line. */
function GoalsCard({ onOpen }: { onOpen?: () => void }) {
  const role = useAdminRole();
  const st = useBrief();
  const picked = prefsOf(st, role.id).goals ?? [];
  const all = PERSONA_GOALS[role.key] ?? (GOAL_SUGGESTIONS[role.id as keyof typeof GOAL_SUGGESTIONS] ?? []).filter((g) => inFocus(role.key, g.cat));
  const goals = (picked.length ? all.filter((g) => picked.includes(g.id)) : all).slice(0, 4);
  return (
    <section className={s.goals} aria-label="Your goals">
      <div className={s.goalsHead}>
        <span className={s.tile} data-tone="ai" aria-hidden="true">
          <Icon name="target" size={20} />
        </span>
        <div className={s.briefTitle}>
          <h2 className="heading-sm text-primary">{picked.length ? 'Your goals this year' : 'Goals KAI suggests for you'}</h2>
          <p className="body-sm text-secondary">{role.key === 'super' ? 'The KAI brief on your cockpit ranks what moves these first.' : 'Your 08:00 brief ranks what moves these first.'}</p>
        </div>
        <Button variant="secondary" size="sm" icon="settings" to="/admin/settings/brief">
          {role.key === 'super' ? 'Tune KAI brief' : 'Tune your brief'}
        </Button>
        <Button variant="secondary" size="sm" icon={null} onClick={onOpen}>
          Open full brief
        </Button>
      </div>
      <ul className={s.goalRow}>
        {goals.map((g) => (
          <li key={g.id} className={s.goalItem}>
            <span className="caption-overline text-tertiary">{g.area}</span>
            <span className="label-md text-primary">{g.label}</span>
            <span className={s.goalBar} aria-hidden="true">
              <span style={{ width: `${g.pct}%` }} />
            </span>
            <span className="body-xs text-secondary">
              <b className="text-primary tabular">{g.now}</b> · target {g.target}
            </span>
          </li>
        ))}
      </ul>
    </section>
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

/** Suggested questions under the Ask box, one row per portal */
const STARTERS: Record<HomeModel['portal'], string[]> = {
  student: ['What should I do first today?', 'Plan my week around the mid-sems', 'How do I get Operating Systems above 75%?', 'What fees are due?'],
  faculty: ['What should I do first today?', 'Which students need attention this week?', 'Which course should I evaluate first?', 'What is pending in my approvals?'],
  admin: ['What needs my decision today?', 'Which requests are past SLA?', 'What is overdue in fees?', 'How is attendance this week?'],
};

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
        {/* Starter questions: one tap sends the question to KAI */}
        <div className={s.starters} role="group" aria-label="Suggested questions">
          {STARTERS[model.portal].map((q) => (
            <button key={q} type="button" className={`label-sm ${s.starter}`} onClick={() => ask(q)}>
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Student: the brief's day and delivery are set once in Tune my brief, so no weekly setup card here */}
      {model.portal === 'admin' ? <GoalsCard onOpen={onOpenBrief} /> : model.portal === 'student' ? null : <WeeklyBrief model={model} />}

      {model.portal === 'faculty' && <ConnectSources portal="faculty" />}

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
