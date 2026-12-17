import { useNavigate } from 'react-router-dom';
import { Icon, type IconName } from '@/components/Icon';
import { Badge, type BadgeTone } from '@/components/primitives';
import { Card, CardHeader, KaiInsight } from '@/components/composites';
import { drives, eligibility, stageGuide } from '@/data/student/placements.sample';
import career from '../career/career.module.css';
import { appDrive, driveStatus, stageShort, usePlacements } from './store';
import { Logo, cx } from './parts';
import type { TabId } from './StudentPlacements';
import s from './placements.module.css';

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

type Insight = { id: string; title: string; body: string; why: string; source: string; action: { label: string; to?: string; onClick?: () => void; kind?: 'ai' | 'plain' }; secondary?: { label: string; to?: string; onClick?: () => void } };

/** Overview: KAI insights (each with a Why and a source), what needs you, upcoming rounds, eligibility. */
export function Overview({ go }: { go: (t: TabId) => void }) {
  const st = usePlacements();
  const navigate = useNavigate();
  const upcoming = st.interviews.filter((i) => !i.past && !i.cancelled);
  const oa = st.apps.find((a) => a.id === 'app-razorpay' && a.state === 'process');
  const match = drives
    .filter((d) => d.cycle === 'main' && d.domain === 'Tech' && driveStatus(st, d).kind === 'eligible')
    .sort((a, b) => b.skills.filter((k) => k.have).length - a.skills.filter((k) => k.have).length || b.ctc - a.ctc)[0];
  const techNext = st.apps.filter((a) => a.state === 'process' && /Technical/.test(appDrive(a).process[a.at + 1] ?? appDrive(a).process[a.at]));

  const insights: Insight[] = [];
  if (oa)
    insights.push({
      id: 'oa',
      title: 'Assessment pending · Razorpay OA tomorrow at 10:00',
      body: 'Check the test window and rules.',
      why: 'You’re at stage 3 of 6 (online assessment). The HackerRank link opens at 09:45 on Thu 3 Dec.',
      source: 'from your applications and Razorpay’s invitation · updated 10:40',
      action: { label: 'View in applications', kind: 'plain', to: `/student/placements/applications/${oa.id}` },
    });
  if (match) {
    const have = match.skills.filter((k) => k.have);
    insights.push({
      id: 'match',
      title: `New match · ${match.company} ${match.role}`,
      body: `${have.length} of ${match.skills.length} skills match · ${match.deadline}`,
      why: `CGPA 8.80 clears the ${match.rule.cgpa.toFixed(1)} cutoff, and ${have.slice(0, 3).map((k) => k.name).join(', ')} are on your verified record.`,
      source: 'from the drive’s job description and your verified record',
      action: { label: 'Review drive details', kind: 'plain', to: `/student/placements/drives/${match.id}` },
    });
  }
  insights.push({
    id: 'prep',
    title: techNext.length ? 'Preparation · technical rounds are next' : 'Preparation · keep your basics warm',
    body: 'Review data structures and your projects.',
    why: techNext.length
      ? `${techNext.map((a) => appDrive(a).company).join(' and ')} ${techNext.length === 1 ? 'has a technical interview' : 'have technical interviews'} next; seniors reported DSA plus project deep-dives in both.`
      : 'Most drives open in December include a technical round.',
    source: 'from your applications and seniors’ round reports',
    action: { label: 'Make a prep plan', kind: 'plain', to: '/student/kai/placements?focus=prep' },
    secondary: { label: 'Open preparation resources', to: '/student/career' },
  });

  const needs: { id: string; icon: IconName; title: string; meta: string; badge: { label: string; tone: BadgeTone }; onClick: () => void }[] = [];
  st.offers
    .filter((o) => o.state === 'pending')
    .forEach((o) => needs.push({ id: o.id, icon: 'trophy', title: `Respond to the ${o.company} offer`, meta: `${o.role} · respond by ${o.respondBy}`, badge: { label: 'Offer', tone: 'success' }, onClick: () => go('offers') }));
  upcoming
    .filter((i) => i.needsSlot)
    .forEach((i) => {
      const a = st.apps.find((x) => x.id === i.appId)!;
      needs.push({ id: i.id, icon: 'calendar', title: `Book a slot · ${appDrive(a).company}`, meta: `${i.round} · book by ${i.bookBy}`, badge: { label: 'Slot needed', tone: 'warning' }, onClick: () => go('interviews') });
    });
  st.requirements
    .filter((r) => r.status === 'none')
    .slice(0, 1)
    .forEach((r) => needs.push({ id: r.id, icon: 'upload', title: `Submit proof · ${r.title}`, meta: `${r.duration} · due ${r.deadline}`, badge: { label: 'Requirement', tone: 'neutral' }, onClick: () => go('requirements') }));

  const active = st.apps.filter((a) => a.state === 'process');

  return (
    <>
      {/* The top 3 picks sit in the blue banner; the full list opens from its “See all” */}
      <section aria-labelledby="pl-insights" className={s.stack}>
        <div className={s.rowBetween}>
          <h2 id="pl-insights" className="heading-sm text-primary">
            Placement insights and actions
          </h2>
          <span className="body-xs text-tertiary">
            Based on {plural(drives.filter((d) => d.cycle === 'main' && driveStatus(st, d).kind === 'eligible').length, 'eligible drive')} and {plural(active.length, 'application')} in process · suggestions only
          </span>
        </div>
        <div className={s.insights}>
          {insights.map((i) => (
            <KaiInsight key={i.id} title={i.title} body={i.body} source={i.source} action={i.action} secondaryAction={i.secondary}>
              <p className="body-xs text-secondary">
                <span className="label-sm text-ai">Why · </span>
                {i.why}
              </p>
            </KaiInsight>
          ))}
        </div>
      </section>

      <div className={s.columns}>
        <div className={s.left}>
          <Card aria-labelledby="pl-needs">
            <CardHeader id="pl-needs" title={`Needs you · ${needs.length}`} />
            {needs.length === 0 ? (
              <p className="body-sm text-secondary">Nothing waiting on you right now.</p>
            ) : (
              <ul className={career.rows}>
                {needs.map((n) => (
                  <li key={n.id}>
                    <button type="button" className={`${career.row} ${career.rowBtn}`} onClick={n.onClick}>
                      <span className={career.tile}>
                        <Icon name={n.icon} size={16} />
                      </span>
                      <span className={s.grow}>
                        <span className="label-md text-primary" style={{ display: 'block' }}>
                          {n.title}
                        </span>
                        <span className="body-xs text-tertiary">{n.meta}</span>
                      </span>
                      <Badge tone={n.badge.tone}>{n.badge.label}</Badge>
                      <Icon name="chevron-right" size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card aria-labelledby="pl-inproc">
            <CardHeader id="pl-inproc" title={`In process · ${active.length}`} />
            {active.length === 0 ? (
              <p className="body-sm text-secondary">No applications in process. Explore opportunities to apply.</p>
            ) : (
              <ul className={career.rows}>
                {active.map((a) => {
                  const d = appDrive(a);
                  return (
                    <li key={a.id}>
                      <button type="button" className={`${career.row} ${career.rowBtn}`} onClick={() => navigate(`/student/placements/applications/${a.id}`)}>
                        <Logo text={d.logo} size="sm" />
                        <span className={s.grow}>
                          <span className="label-md text-primary" style={{ display: 'block' }}>
                            {d.company} · {d.role}
                          </span>
                          <span className="body-xs text-tertiary">
                            {stageShort(d.process[a.at])} · {a.at + 1} of {d.process.length} · {stageGuide(d.process[a.at]).split('.')[0]}
                          </span>
                        </span>
                        <Badge tone={a.withdraw ? 'warning' : a.tone}>{a.withdraw ? 'Withdrawal pending' : a.status}</Badge>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>

        <div className={s.right}>
          <Card aria-labelledby="pl-sched">
            <CardHeader id="pl-sched" title="Upcoming rounds" />
            {upcoming.length === 0 ? (
              <p className="body-sm text-secondary">No rounds scheduled.</p>
            ) : (
              <ul className={career.rows}>
                {upcoming.map((i) => {
                  const d = appDrive(st.apps.find((a) => a.id === i.appId)!);
                  return (
                    <li key={i.id}>
                      <button type="button" className={`${career.row} ${career.rowBtn}`} onClick={() => go('interviews')}>
                        <span className={career.tile}>
                          <Icon name={i.needsSlot ? 'calendar' : 'clock'} size={16} />
                        </span>
                        <span className={s.grow}>
                          <span className="label-md text-primary" style={{ display: 'block' }}>
                            {d.company} · {stageShort(i.round)}
                          </span>
                          <span className="body-xs text-tertiary">{i.needsSlot ? `Book a slot by ${i.bookBy}` : `${i.date} · ${i.time}`}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
          <Card aria-labelledby="pl-elig2">
            <CardHeader id="pl-elig2" title="Eligibility check" />
            <ul className={career.checks}>
              {eligibility.map((e) => (
                <li key={e.id}>
                  <Icon name="check" size={16} />
                  <span className={cx('body-sm text-primary', career.grow)}>{e.rule}</span>
                  <span className="body-sm text-primary tabular">{e.value}</span>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </>
  );
}
