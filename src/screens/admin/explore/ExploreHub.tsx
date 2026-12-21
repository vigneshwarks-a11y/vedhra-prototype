import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/Button';
import { Card } from '@/components/composites';
import { Chip } from '@/components/controls';
import { Icon, type IconName } from '@/components/Icon';
import { DEPT, deptFacts, isDeptScoped, scopeCard } from './deptScope';
import { DataSource, EmptyState, registerSearch, unregisterSearch } from '@/components/dataTrust';
import { useKai } from '@/layout/KaiContext';
import { useLinkGuard } from '@/layout/linkGuard';
import { useAdminRole } from '@/screens/admin/adminRole';
import { CAMPUS, INST } from '@/data/admin/group.sample';
import { DATA_AS_OF } from '@/data/admin/institutionOps.sample';
import { NORMS, fmtRatio, schoolCapacity } from '@/store/capacityModel';
import { useIndicators, verifiedIds } from '@/store/indicators';
import { useScenarios } from '@/store/scenarios';
import { domainCards } from './domains';
import { Eyebrow, StatusNote } from './exploreKit';
import s from './explore.module.css';
import { countsByTier } from '@/store/atRisk';

/**
 * Explore (Rubina's /explore, 21 Dec 2026): a hub over the Intelligence pages. The ask box asks KAI and filters the
 * domains as you type; deep investigations open the students-at-risk, connected capacity and scenario screens; each
 * domain card opens its domain page (Budget and Rankings open their own modules). Each role sees the domains its
 * duties cover (requirements §C) and only investigations it can open. UI pass (21 Dec): compact cards with a status-tinted
 * icon, a headline figure, one line of context, the status and one action.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
const CHIPS = ['Compare Bengaluru vs Pune student risk', 'Biggest NIRF score gain for Ken42 University', 'Model +60 B.Tech CS seats against faculty capacity'];
const students = (CAMPUS as any[]).reduce((a, c) => a + c.students, 0);
type Inv = {
  title: string;
  sub: string;
  desc: string;
  icon: IconName;
  to: string;
  tone: 'danger' | 'info' | 'success' | 'warning';
  metric: string;
  metricSub: string;
  status: string;
};
/** The three deep investigations, each with a headline figure read from the store its screen uses (one source per number) */
function investigations(verified: string[], saved: number, roleKey = ''): Inv[] {
  const cs = schoolCapacity('comp', verified);
  const dept = isDeptScoped(roleKey) ? deptFacts() : null;
  const above = cs.ratio > NORMS.target;
  return [
    {
      title: 'Students at Risk',
      sub: dept ? `${DEPT.name} · ${DEPT.instName}` : `${students.toLocaleString('en-IN')} cohort · ${(INST as any[]).length} institutions`,
      desc: 'Drill from the group to institution, department, programme and individual student across attendance, academic and fee risk.',
      icon: 'users',
      to: '/admin/intel/academic?tab=risk',
      tone: 'danger',
      ...(dept
        ? { metric: dept.atRisk.toLocaleString('en-IN'), metricSub: `flagged in ${DEPT.short} · University: ${dept.kuAtRisk.toLocaleString('en-IN')}` }
        : { metric: countsByTier('group').total.toLocaleString('en-IN'), metricSub: `flagged · ${((countsByTier('group').total / students) * 100).toFixed(1)}% of cohort` }),
      status: 'KAI early warning',
    },
    {
      title: 'Connected Analysis · CS Faculty Capacity',
      sub: 'School of Computing · one dataset, every framework',
      desc: 'See how one faculty shortfall ripples through the ranking and accreditation frameworks, and what fixing it unlocks.',
      icon: 'layers',
      to: '/admin/rankings/capacity',
      tone: above ? 'warning' : 'success',
      metric: fmtRatio(cs.ratio),
      metricSub: 'students per eligible faculty',
      status: above ? `Above the ${NORMS.target}:1 norm` : `Within ${NORMS.target}:1`,
    },
    {
      title: 'Scenario Analysis',
      sub: 'Appointments · verification · intake',
      desc: 'Model hiring, record verification and intake changes before committing budget or seats.',
      icon: 'settings',
      to: '/admin/rankings/scenarios',
      tone: 'info',
      metric: `+${cs.pending + cs.vacant}`,
      metricSub: `eligible faculty without new posts · ${cs.pending} to verify, ${cs.vacant} vacant`,
      status: saved ? `${saved} saved scenario${saved === 1 ? '' : 's'}` : 'No saved scenario yet',
    },
  ];
}

export default function ExploreHub() {
  const role = useAdminRole();
  const canOpen = useLinkGuard();
  const { openPanel } = useKai();
  const [q, setQ] = useState('');
  // The HOD's cards show the department's figure with the University beside it (deptScope)
  const mine = useMemo(() => domainCards().filter((d) => d.roles.includes(role.key)).map((d) => (isDeptScoped(role.key) ? scopeCard(d) : d)), [role.key]);
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = mine.filter((d) => words.every((w) => `${d.title} ${d.desc} ${d.metric}`.toLowerCase().includes(w)));
  const ist = useIndicators();
  const saved = useScenarios(role.key).length;
  const inv = investigations(verifiedIds(ist), saved, role.key).filter((i) => canOpen(i.to));

  // Global search: the domains this role can open
  useEffect(() => {
    unregisterSearch('Domain');
    registerSearch(
      mine.map((d) => ({
        id: d.slug,
        kind: 'Domain',
        title: d.title,
        sub: d.metric,
        to: d.to,
        roles: d.roles,
      })),
    );
  }, [mine]);

  const ask = (text: string) => {
    if (text.trim()) openPanel(text.trim());
  };

  return (
    <div className={s.page}>
      <Card className={`${s.hero} ${s.heroCompact}`}>
        <div className={s.heroHead}>
          <h1 className="heading-xl text-primary" style={{ margin: 0 }}>
            Explore
          </h1>
          <span className="body-sm text-secondary">{mine.length} domains</span>
        </div>
        <form
          className={s.ask}
          onSubmit={(e) => {
            e.preventDefault();
            ask(q);
          }}
        >
          <Icon name="search" size={20} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ask any question across your institution, or filter domains…" aria-label="Ask or filter domains" />
          <Button variant="ai" size="sm" type="submit" disabled={!q.trim()}>
            Ask
          </Button>
        </form>
        <div className={s.chips}>
          {CHIPS.map((c) => (
            <Chip key={c} onClick={() => ask(c)}>
              <Icon name="sparkles" size={12} /> {c}
            </Chip>
          ))}
        </div>
      </Card>

      {inv.length > 0 && (
        <section className={s.stack} aria-labelledby="deep">
          <Eyebrow id="deep">Deep investigations</Eyebrow>
          <div className={s.grid3c}>
            {inv.map((i) => (
              <Link key={i.title} to={i.to} className={s.ccLink} aria-label={`Open investigation: ${i.title}`}>
                <Card className={s.cc}>
                  <div className={s.ccHead}>
                    <span className={`${s.ccIcon} ${s[`ccIcon_${i.tone}`]}`}>
                      <Icon name={i.icon} size={20} />
                    </span>
                    <h3 className={s.ccTitle}>{i.title}</h3>
                  </div>
                  <div className={s.ccMetric}>
                    {i.metric}
                    <span className={s.ccMetricSub}>{i.metricSub}</span>
                  </div>
                  <p className={s.ccDesc} title={`${i.sub}. ${i.desc}`}>
                    {i.sub}. {i.desc}
                  </p>
                  <div className={s.ccFoot}>
                    <StatusNote tone={i.tone}>{i.status}</StatusNote>
                    <span className={s.ccAction}>
                      Open investigation <Icon name="arrow-right" size={14} />
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className={s.stack} aria-labelledby="domains">
        <Eyebrow id="domains" hint={words.length ? `${shown.length} of ${mine.length} match` : undefined}>
          Institutional domains
        </Eyebrow>
        {mine.length === 0 ? (
          <Card>
            <EmptyState title="No domains in your area" hint="Explore covers institutional domains; your role works from its own modules." />
          </Card>
        ) : shown.length === 0 ? (
          <Card>
            <EmptyState title="No domains match" hint="Press Ask to put the question to KAI instead." />
            <div>
              <Button onClick={() => setQ('')}>Clear filter</Button>
            </div>
          </Card>
        ) : (
          <div className={s.grid3c}>
            {shown.map((d) => (
              <Link key={d.slug} to={d.to} className={s.ccLink} data-testid={`domain-${d.slug}`}>
                <Card className={s.cc}>
                  <div className={s.ccHead}>
                    <span className={`${s.ccIcon} ${s[`ccIcon_${d.noteTone}`]}`}>
                      <Icon name={d.icon} size={20} />
                    </span>
                    <h3 className={s.ccTitle}>{d.title}</h3>
                  </div>
                  <div className={s.ccMetric}>{d.metric}</div>
                  <p className={s.ccDesc} title={d.desc}>
                    {d.desc}
                  </p>
                  <div className={s.ccFoot}>
                    <StatusNote tone={d.noteTone}>{d.note}</StatusNote>
                    <span className={s.ccAction}>
                      {d.slug === 'budget' ? 'Open Budgeting' : d.slug === 'rankings' ? 'Open Rankings' : 'Open analysis'} <Icon name="arrow-right" size={14} />
                    </span>
                  </div>
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
      <DataSource source="Intelligence modules and the group’s figures (sample)" updated={DATA_AS_OF.label} />
    </div>
  );
}
