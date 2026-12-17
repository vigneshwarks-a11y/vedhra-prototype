import { useState } from 'react';
import { Button } from '@/components/Button';
import { Icon, icons, type IconName, type IconSize } from '@/components/Icon';
import { Avatar, Badge, IconButton, Kbd, Progress, type BadgeTone } from '@/components/primitives';
import { Card, KaiInsight, KaiNote } from '@/components/composites';
import { Checkbox } from '@/components/Checkbox';
import { Chip, DotStatus, EmptyState, Input, KaiPromptBar, PromptChips, RadioGroup, Stepper, Switch, Tabs } from '@/components/controls';
import { useKai } from '@/layout/KaiContext';
import s from './Foundations.module.css';

const swatchGroups: { title: string; tokens: string[] }[] = [
  { title: 'Backgrounds', tokens: ['bg-app', 'bg-surface', 'bg-subtle', 'bg-muted', 'bg-inverse', 'bg-brand', 'bg-brand-hover', 'bg-ai', 'bg-ai-subtle', 'bg-danger', 'bg-warning', 'bg-success', 'bg-info'] },
  { title: 'Text', tokens: ['text-primary', 'text-secondary', 'text-tertiary', 'text-brand', 'text-danger', 'text-warning', 'text-success'] },
  { title: 'Borders', tokens: ['border-default', 'border-subtle', 'border-strong', 'border-focus', 'border-ai'] },
  { title: 'Status', tokens: ['status-danger', 'status-warning', 'status-success', 'status-info', 'status-ai'] },
];

const typeStyles = ['display-lg', 'heading-xl', 'heading-lg', 'heading-md', 'heading-sm', 'body-md', 'body-sm', 'body-xs', 'label-md', 'label-sm', 'caption-overline', 'numeric-lg', 'numeric-md'];
const spaces = [2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64];
const radii = ['xs', 'sm', 'md', 'lg', 'xl', 'full'];
const badgeTones: BadgeTone[] = ['neutral', 'danger', 'warning', 'success', 'info', 'ai'];
const iconSizes: IconSize[] = [12, 14, 16, 20, 24];

/** Living reference for the tokens and components (Figma page 01 Foundations / 02 Components). */
export function Foundations() {
  const [insight, setInsight] = useState(true);
  const [tab, setTab] = useState<'all' | 'open' | 'done'>('all');
  const [on, setOn] = useState(true);
  const [radio, setRadio] = useState<'now' | 'later'>('now');
  const [chips, setChips] = useState<string[]>(['Apply']);
  const [step, setStep] = useState(1);
  const [checks, setChecks] = useState([true, false]);
  const { ask } = useKai();
  return (
    <>
      <header>
        <h1 className="heading-xl text-primary">Foundations</h1>
        <p className="body-sm text-tertiary">Tokens and components from DESIGN.md §3–7</p>
      </header>

      <Card>
        <h2 className="heading-md">Colour</h2>
        {swatchGroups.map((g) => (
          <div key={g.title} className={s.group}>
            <h3 className="caption-overline text-tertiary">{g.title}</h3>
            <div className={s.swatches}>
              {g.tokens.map((t) => (
                <div key={t} className={s.swatch}>
                  <span className={s.chip} style={{ background: `var(--${t})` }} />
                  <code className="body-xs text-secondary">{t}</code>
                </div>
              ))}
            </div>
          </div>
        ))}
      </Card>

      <Card>
        <h2 className="heading-md">Type</h2>
        {typeStyles.map((t) => (
          <div key={t} className={s.typeRow}>
            <code className="body-xs text-tertiary">{t}</code>
            <span className={t}>Review Priya N's thesis · 83%</span>
          </div>
        ))}
      </Card>

      <div className={s.twoCol}>
        <Card>
          <h2 className="heading-md">Spacing</h2>
          {spaces.map((n) => (
            <div key={n} className={s.spaceRow}>
              <code className="body-xs text-tertiary">space-{n}</code>
              <span className={s.spaceBar} style={{ width: `var(--space-${n})` }} />
            </div>
          ))}
        </Card>
        <Card>
          <h2 className="heading-md">Radius and elevation</h2>
          <div className={s.swatches}>
            {radii.map((r) => (
              <div key={r} className={s.swatch}>
                <span className={s.radiusBox} style={{ borderRadius: `var(--radius-${r})` }} />
                <code className="body-xs text-secondary">radius-{r}</code>
              </div>
            ))}
            <div className={s.swatch}>
              <span className={s.radiusBox} style={{ boxShadow: 'var(--elevation-overlay)', border: 0 }} />
              <code className="body-xs text-secondary">elevation-overlay</code>
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <h2 className="heading-md">Icons</h2>
        <div className={s.wrapRow}>
          {iconSizes.map((sz) => (
            <span key={sz} className={s.iconCell}>
              <Icon name="sparkles" size={sz} />
              <code className="body-xs text-tertiary">{sz}</code>
            </span>
          ))}
        </div>
        <div className={s.wrapRow}>
          {(Object.keys(icons) as IconName[]).map((n) => (
            <span key={n} className={s.iconCell} title={`icon/${n}`}>
              <Icon name={n} size={20} />
              <code className="body-xs text-tertiary">{n}</code>
            </span>
          ))}
        </div>
      </Card>

      <Card>
        <h2 className="heading-md">Components</h2>
        <div className={s.wrapRow}>
          <Button variant="primary" icon="plus">Publish 5 items</Button>
          <Button variant="secondary" icon="plus">Add session</Button>
          <Button variant="ai">Draft abstract</Button>
          <Button variant="primary" disabled>Disabled</Button>
        </div>
        <div className={s.wrapRow}>
          <Button size="sm" variant="primary">Mark now</Button>
          <Button size="sm" variant="secondary" width={132}>Review scores</Button>
          <Button size="sm" variant="ai">Draft check-in</Button>
          <IconButton icon="bell" aria-label="Notifications" />
          <IconButton icon="sidebar" appearance="secondary" aria-label="Toggle sidebar" />
          <Kbd>⌘K</Kbd>
          <Avatar initials="MK" size="sm" />
          <Avatar initials="MK" />
          <Avatar initials="MK" size="lg" />
        </div>
        <div className={s.wrapRow}>
          {badgeTones.map((t) => (
            <Badge key={t} tone={t}>{t === 'ai' ? 'AI' : t[0].toUpperCase() + t.slice(1)}</Badge>
          ))}
        </div>
        <Tabs
          label="Sample tabs"
          value={tab}
          onChange={setTab}
          items={[
            { id: 'all', label: 'All', count: 6 },
            { id: 'open', label: 'Open', count: 4 },
            { id: 'done', label: 'Done', count: 2 },
          ]}
        />
        <div className={s.wrapRow}>
          <Input icon="search" aria-label="Search students" placeholder="Search students" width={280} />
          <Input aria-label="Disabled input" placeholder="Disabled" width={200} disabled />
          <Switch label="Sample switch" checked={on} onChange={setOn} />
          <Switch label="Locked switch" checked={false} locked />
          <Checkbox aria-label="Checked" checked={checks[0]} onChange={() => setChecks([!checks[0], checks[1]])} />
          <Checkbox aria-label="Unchecked" checked={checks[1]} onChange={() => setChecks([checks[0], !checks[1]])} />
          <Checkbox aria-label="Indeterminate" checked={false} indeterminate readOnly />
          <Checkbox aria-label="Disabled" checked={false} disabled readOnly />
        </div>
        <RadioGroup
          label="Release timing"
          direction="row"
          value={radio}
          onChange={setRadio}
          options={[
            { value: 'now', label: 'Release now' },
            { value: 'later', label: 'Schedule', description: 'Pick a date and time' },
          ]}
        />
        <div className={s.wrapRow}>
          {['Remember', 'Understand', 'Apply', 'Analyse'].map((c) => (
            <Chip key={c} selected={chips.includes(c)} onClick={() => setChips(chips.includes(c) ? chips.filter((x) => x !== c) : [...chips, c])}>
              {c}
            </Chip>
          ))}
        </div>
        <KaiPromptBar topic="Attendance" prompts={['Who missed two sessions in a row?', 'Compare with last term', 'Draft a note to students below 75%']} onAsk={ask} />
        <PromptChips prompts={['Who missed two sessions in a row?', 'Compare with last term']} onPick={ask} label="Follow-up chips" />
        <div className={s.wrapRow}>
          <Stepper steps={['Upload', 'KAI reads', 'Review drafts', 'Publish']} current={step} />
          <Button size="sm" onClick={() => setStep((step + 1) % 5)}>
            Next step
          </Button>
        </div>
        <div className={s.wrapRow}>
          <DotStatus tone="danger">At risk</DotStatus>
          <DotStatus tone="warning">Watch</DotStatus>
          <DotStatus tone="success">On track</DotStatus>
          <DotStatus tone="info">Scheduled</DotStatus>
        </div>
        <EmptyState title="All caught up" body="Nothing is waiting on you. New items appear here." />
        <div className={s.progressRow}>
          <Progress value={58} tone="warning" width={180} label="Sample warning progress" />
          <span className="body-xs text-secondary tabular">58% covered · plan 66%</span>
        </div>
        <KaiNote action={{ label: 'See plan', to: '/' }}>Sample KAI note with its source and one action.</KaiNote>
        {insight && (
          <KaiInsight
            title="Sample insight title"
            body="Why KAI noticed this, in one or two sentences."
            source="from sample data"
            action={{ label: 'Draft a recap' }}
            onDismiss={() => setInsight(false)}
          />
        )}
      </Card>
    </>
  );
}
