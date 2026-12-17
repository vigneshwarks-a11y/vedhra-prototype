import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon } from '@/components/Icon';
import { Badge, Progress } from '@/components/primitives';
import { AttentionRow, Card, CardHeader, KaiInsight, KaiNote, ScheduleItem, StatStrip } from '@/components/composites';
import { useKai } from '@/layout/KaiContext';
import { sampleHome as data } from '@/data/home.sample';
import s from './Home.module.css';

/** 01 Home (Figma 10:3) */
export function Home() {
  const { ask } = useKai();
  const [insightOpen, setInsightOpen] = useState(true);

  return (
    <>
      <header className={s.pageHeader}>
        <h1 className="heading-xl text-primary">Good morning, {data.greetingName}</h1>
        <p className="body-sm text-tertiary">{data.dateLine}</p>
      </header>

      {/* KAI daily brief */}
      <section className={s.brief} aria-labelledby="brief-title">
        <span className={s.kaiMark}>
          <Icon name="sparkles" size={16} />
        </span>
        <div className={s.briefBody}>
          <h2 id="brief-title" className="caption-overline text-ai">
            Your morning brief
          </h2>
          <p className="body-md text-primary">{data.brief.text}</p>
          <p className="body-xs text-tertiary">{data.brief.source}</p>
        </div>
      </section>

      <StatStrip stats={data.stats} label="This week at a glance" />

      <div className={s.columns}>
        <div className={s.left}>
          <Card aria-labelledby="attention-title">
            <CardHeader id="attention-title" title="Needs attention" link={{ label: 'Open all', to: '/attention' }} />
            <ul className={s.rowList}>
              {data.attention.map((item) => {
                // One Primary per view: only the top-ranked item's action is Primary.
                const isPrimary = 'primary' in item.action && item.action.primary === true;
                return (
                  <AttentionRow
                    key={item.id}
                    icon={item.icon}
                    title={item.title}
                    meta={item.meta}
                    status={item.status}
                    action={
                      <Button
                        to={item.action.to}
                        size="sm"
                        variant={isPrimary ? 'primary' : 'secondary'}
                        icon={null}
                        width={isPrimary ? undefined : 132}
                      >
                        {item.action.label}
                      </Button>
                    }
                  />
                );
              })}
            </ul>
          </Card>

          <Card aria-labelledby="pacing-title">
            <CardHeader id="pacing-title" title="Course pacing" link={{ label: 'All courses', to: '/courses' }} />
            <ul className={s.rowList}>
              {data.pacing.map((c) => (
                <li key={c.course} className={s.courseRow}>
                  <div className={s.courseText}>
                    <p className="label-md text-primary">{c.course}</p>
                    <p className="body-xs text-tertiary">{c.meta}</p>
                  </div>
                  <Badge tone={c.status.tone}>{c.status.label}</Badge>
                  <div className={s.coursePacing}>
                    <Progress value={c.covered} tone={c.tone} width={180} label={`${c.course} syllabus covered`} />
                    <p className="body-xs text-secondary tabular">
                      {c.covered}% covered · plan {c.plan}%
                    </p>
                  </div>
                </li>
              ))}
            </ul>
            <KaiNote action={{ label: 'See plan', to: '/courses/teaching-plan' }}>{data.pacingNote}</KaiNote>
          </Card>
        </div>

        <div className={s.right}>
          <Card aria-labelledby="today-title">
            <CardHeader id="today-title" title="Today" link={{ label: 'Timetable', to: '/timetable' }} />
            <ul className={s.todayList}>
              {data.today.map((item) => (
                <ScheduleItem key={item.time} {...item} />
              ))}
            </ul>
          </Card>

          {insightOpen && (
            <KaiInsight
              title={data.insight.title}
              body={data.insight.body}
              source={data.insight.source}
              action={{ label: data.insight.action, onClick: () => ask('Draft a 10-minute recap on working memory for Cognitive Psychology') }}
              onDismiss={() => setInsightOpen(false)}
            />
          )}

          <Card aria-labelledby="ask-kai-title">
            <div className={s.askHead}>
              <span className="text-ai">
                <Icon name="sparkles" size={16} />
              </span>
              <h2 id="ask-kai-title" className="heading-sm text-primary">
                Ask KAI
              </h2>
              <span className="label-sm text-tertiary" aria-hidden="true">
                ⌘K
              </span>
            </div>
            <ul className={s.prompts}>
              {data.prompts.map((p) => (
                <li key={p}>
                  <button type="button" className={s.prompt} onClick={() => ask(p)}>
                    <span className="body-sm text-primary">{p}</span>
                    <Icon name="arrow-right" size={14} />
                  </button>
                </li>
              ))}
            </ul>
          </Card>

          <TeachingWeekCard />
        </div>
      </div>
    </>
  );
}

const WEEK_OPTIONS = ['Good', 'Okay', 'Heavy'] as const;

/** Wellbeing check-in. Private to the faculty member. */
function TeachingWeekCard() {
  const [choice, setChoice] = useState<(typeof WEEK_OPTIONS)[number] | null>(null);
  return (
    <Card aria-labelledby="week-title">
      <h2 id="week-title" className="heading-sm text-primary">
        How’s your teaching week?
      </h2>
      <div className={s.weekOptions} role="radiogroup" aria-labelledby="week-title">
        {WEEK_OPTIONS.map((o) => (
          <button
            key={o}
            type="button"
            role="radio"
            aria-checked={choice === o}
            className={`label-md ${s.weekOption}`}
            onClick={() => setChoice(o)}
          >
            {o}
          </button>
        ))}
      </div>
      <p className="body-xs text-tertiary">
        Only you see this. If you pick Heavy, KAI offers to move non-urgent tasks to next week.
      </p>
    </Card>
  );
}
